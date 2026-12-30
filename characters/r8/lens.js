import * as T from './three.js'

// Everything in this pass is reconstructed from the current view's colour and depth.
// Scene-linear highlights are kept until the last pass, including the atmosphere.
export function makeLens(renderer,cam,software){
 const ready=renderer.extensions.has('EXT_color_buffer_float')
 if(!ready)return null
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 depth.minFilter=depth.magFilter=T.NearestFilter
 const dst=new T.WebGLRenderTarget(1,1,{
   type:T.HalfFloatType,format:T.RGBAFormat,depthTexture:depth,
   minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,
   samples:software?0:Math.min(4,renderer.capabilities.maxSamples)
 })
 const quad=new T.Scene(),orth=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={gi:{value:1},eyeY:{value:0},feet:{value:Array.from({length:12},()=>new T.Vector3())},nFeet:{value:0},atlas:{value:null},intoSun:{value:new T.Matrix4()},rayGain:{value:0},worldUp:{value:new T.Vector3()},frame:{value:dst.texture},zbuffer:{value:depth},pixel:{value:new T.Vector2()},
          lensFocus:{value:new T.Vector2()},optics:{value:new T.Vector4()},grade:{value:new T.Vector3()},bare:{value:0}}
 const fx=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,
 vertexShader:`varying vec2 tc;
 void main(){ tc=uv; gl_Position=vec4(position.xy,0.,1.); }`,
 fragmentShader:`
 varying vec2 tc;
 uniform vec2 pixel,lensFocus;
 uniform vec4 optics;
 uniform vec3 grade;
 uniform float bare,rayGain,gi,eyeY;
 uniform mat4 intoSun;
 uniform vec3 worldUp,feet[12];
 uniform int nFeet;
 uniform sampler2D atlas;
 #include <packing>
 uniform sampler2D frame;
 uniform highp sampler2D zbuffer;
 float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 float linearZ(vec2 p){
   float z=texture2D(zbuffer,p).x;
   return (optics.x*optics.y)/(optics.y+z*(optics.x-optics.y));
 }
 float interleave(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 reconstruct(vec2 uv,float z){return vec3((2.*uv-1.)*optics.zw,-1.)*z;}
 // Reject discontinuities using the closer of the two candidate tangents.
 vec3 tangentAt(vec2 stepUV,vec3 center){
   vec3 left=center-reconstruct(tc-stepUV,linearZ(tc-stepUV));
   vec3 right=reconstruct(tc+stepUV,linearZ(tc+stepUV))-center;
   return abs(left.z)<abs(right.z)?left:right;
 }
 // Estimate diffuse transport in scene-linear colour. Depth normals reject
 // donors behind the receiving surface. A short second radius carries
 // near-field light across a corner without forming a screen-space halo.
 vec3 irradiance=vec3(0.);
 float visibility(float z,float rand){
   if(z>64.)return 1.;
   vec3 center=reconstruct(tc,z);
   vec3 n=normalize(cross(tangentAt(vec2(pixel.x,0.),center),tangentAt(vec2(0.,pixel.y),center)));
   float r=clamp(.084*z,.18,1.56);
   vec2 unit=pixel*clamp(r/(2.*optics.w*pixel.y*z),3.,38.);
   float phi=rand*6.2831853;
   vec2 ray=vec2(cos(phi),sin(phi));
   float occlusion=0.;
   for(int i=0;i<12;i++){
      float t=(float(i)+.71)/12.;
      vec2 st=tc+ray*unit*t*(.63+.37*t);
      vec3 delta=reconstruct(st,linearZ(st))-center;
      float len=length(delta);
      float cosine=max(0.,dot(n,delta)/max(.001,len)-.07);
      float hit=cosine*(1.-smoothstep(.08*r,r,len));
      occlusion+=hit;
      if(gi>.5 && cosine>.0 && len<r*2.2 && all(greaterThan(st,vec2(.0))) && all(lessThan(st,vec2(1.)))){
        vec3 donor=texture2D(frame,st).rgb;
        float w=cosine*smoothstep(.006,.04,len)*(1.-smoothstep(.24*r,2.2*r,len));
        irradiance+=min(donor,vec3(1.6))*w;
      }
      ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
   }
   return 1.-min(.46,.189*occlusion)*(1.-smoothstep(36.,64.,z));
 }
 float canopyLight(vec3 ray,float d,float jitter){
  if(rayGain<.00001)return 0.;
  vec3 eye=intoSun[3].xyz,stepRay=(intoSun*vec4(ray,0.)).xyz;
  float dt=min(43.,d)/24.,path=0.;
  for(int i=0;i<24;i++){
   float z=(float(i)+jitter)*dt;
   vec3 p=eye+stepRay*z;
   if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))continue;
   float hit=unpackRGBAToDepth(texture2D(atlas,p.xy));
   path+=smoothstep(p.z-.0021,p.z+.0007,hit)*dt*exp(-z*.049)*smoothstep(.57,4.,z);
  }
  return path*rayGain;
 }
 vec3 riverReflection(vec3 p,vec3 col,float mask,float jitter){
  // Alpha below one is written only by the opaque water pass. Reflected
  // rays sample the current scene, terminating at banks and the frame edge.
  if(mask<.01||mask>.94||p.z< -46.)return col;
  vec3 v=normalize(p),dir=reflect(v,worldUp);
  float glancing=pow(1.-abs(dot(v,worldUp)),3.);
  vec2 q=tc;
  for(int k=1;k<14;k++){
   float t=float(k)+jitter;
   vec3 point=p+dir*(.29*t+.169*t*t);
   if(point.z>-.3)break;
   q=.5-.5*point.xy/(point.z*optics.zw);
   q+=vec2(mask-.51,jitter-.5)*vec2(.053,.016);
   if(any(lessThan(q,vec2(.003)))||any(greaterThan(q,vec2(.997))))break;
   float z=linearZ(q);
   if(z> -point.z||z< -p.z-.15)continue;
   vec4 sampleCol=texture2D(frame,q);
   if(sampleCol.a>.98)return mix(col,min(sampleCol.rgb,vec3(1.26)),.13+.38*glancing);
  }
  return col;
 }

 // Thin lens, 24 mm sensor height. radii in pixels, capped at one
 // percent of the visible frame to keep out-of-focus edges stable.
 float radiusAt(float z){
   float f=.012/optics.w;
   return min(.013,abs(z-lensFocus.x)*f*f/(2.*max(z,.01)*lensFocus.y*max(.001,lensFocus.x-f)*.024))/pixel.y;
 }
 vec3 focusDisk(vec3 source,float z,float radius){
   if(radius<.58)return source;
   vec3 sum=source;float total=1.;
   vec2 angle=vec2(.985,.173);
   // Stable Vogel disk. Never pick up the in-focus silhouette when
   // softening distant foliage, even if the shutter is moving.
   for(int i=0;i<32;i++){
    float h=sqrt((float(i)+.5)/32.);
    vec2 p=clamp(tc+pixel*angle*(h*radius),vec2(.001),vec2(.999));
    float dz=linearZ(p),coc=radiusAt(dz);
    float w=smoothstep(h*radius-.85,h*radius+.35,coc);
    w*=smoothstep(.52,.89,dz/max(z,.001))+.15*(1.-smoothstep(.58,.86,dz/max(z,.001)));
    vec3 sampleL=min(texture2D(frame,p).rgb,vec3(3.8));
    w*=1.+min(.6,lum(sampleL)*.4);
    sum+=sampleL*w;total+=w;
    angle=mat2(-.73737,.67549,-.67549,-.73737)*angle;
   }
   return mix(source,sum/total,smoothstep(.58,1.68,radius));
 }
 void main(){
  vec4 object=texture2D(frame,tc);
  vec3 col=object.rgb;
  float z=linearZ(tc),dither=interleave(gl_FragCoord.xy);
  float visibilityTerm=visibility(z,dither);
  vec3 here=reconstruct(tc,z);
  for(int j=0;j<12;j++){
    if(j>=nFeet)break;
    vec3 delta=here-feet[j];
    float h=dot(worldUp,delta),d=dot(delta,delta);
    if(h>.049||h<-.27||d>.136)continue;
    float q=exp(-40.*d-69.*h*h);
    visibilityTerm*=1.-.35*q-.22*q*q*q;
  }
  vec3 mid=vec3(0.),bright=vec3(0.);
  for(int j=0;j<4;j++){
    float a=float(j)*1.570796+.785398;
    vec2 d=vec2(cos(a),sin(a))*pixel;
    mid+=texture2D(frame,tc+d*1.65).rgb*.25;
    vec3 sampleCol=texture2D(frame,tc+d*6.).rgb;
    bright+=min(max(sampleCol-vec3(.92),vec3(0.)),vec3(2.4))*.25;
  }
  // Edge-directed reconstruction at native pixel size. High-contrast
  // grass tips and silhouettes need coverage, fine cloth must stay sharp.
  vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
  vec3 a=texture2D(frame,tc+dx).rgb,b=texture2D(frame,tc-dx).rgb;
  vec3 c=texture2D(frame,tc+dy).rgb,e=texture2D(frame,tc-dy).rgb;
  float l=lum(col),ax=lum(a),bx=lum(b),cy=lum(c),ey=lum(e);
  float across=max(max(abs(l-ax),abs(l-bx)),max(abs(l-cy),abs(l-ey)));
  float edge=smoothstep(.27,.92,across/(.04+l+.16*lum(mid)));
  float horiz=abs(ax-bx),vert=abs(cy-ey);
  vec3 along=mix(a+b,c+e,(horiz+.005)/(horiz+vert+.01))*.5;
  col=mix(col,clamp(along,vec3(0.),col*1.55+.15),edge*.295);
  col=max(vec3(0.),col+clamp(col-mid,-col*.15,col*.13)*.22*(1.-edge));
  col*=visibilityTerm;
  if(bare<.5){
   vec2 v=tc*2.-1.;
   vec3 ray=reconstruct(tc,1.);
   col=riverReflection(ray*z,col,object.a,dither);
   if(lensFocus.x>0.)col=focusDisk(col,z,radiusAt(z));
   vec3 receiver=sqrt(clamp(col,.018,.7));
   col+=receiver*irradiance*(.126*(1.-smoothstep(26.,60.,z)));
   float wy=eyeY+dot(here,worldUp);
   float humidity=exp(-max(wy-3.,0.)*.051);
   float haze=(.115+.184*humidity)*smoothstep(14.,95.,z);
   col=mix(col,mix(vec3(lum(col)),vec3(.145,.205,.259),.37),haze);
   col+=bright*.045+vec3(1.,.93,.71)*canopyLight(ray,z,dither);
   col*=1.-.14*smoothstep(.32,1.75,dot(v,v));
   col=mix(vec3(lum(col)),col,grade.z);
   col*=mix(.83,1.047,smoothstep(.012,.24,lum(col)));
   col*=mix(vec3(grade.x,1.,grade.y),vec3(1.04,1.,.978),smoothstep(.02,.86,lum(col)));
  }
  gl_FragColor=vec4(max(col,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(bare<.5)gl_FragColor.rgb+=.009*(dither-.5);
 }`})
 const geo=new T.PlaneGeometry(2,2);quad.add(new T.Mesh(geo,fx))
 return {
  draw(scene,season,focus=0,fStop=3.6){
   u.eyeY.value=cam.position.y;u.gi.value=scene.userData.gi===false||scene.userData.gray?0:1
   u.lensFocus.value.set(focus,Math.max(1.2,fStop))
   const {width:w,height:h}=renderer.domElement
   dst.setSize(w,h)
   u.pixel.value.set(1/w,1/h)
   u.optics.value.set(cam.near,cam.far,1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
   u.grade.value.set(...[[.96,1.035,.94],[.86,1.13,.89],[.978,1.11,.8],[.94,1.09,.84]][season])
   u.nFeet.value=Math.min(12,scene.userData.contacts?.length||0)
   for(let i=0;i<u.nFeet.value;i++)u.feet.value[i].copy(scene.userData.contacts[i])
   u.bare.value=scene.userData.gray?1:0
   renderer.setRenderTarget(dst)
   try {renderer.render(scene,cam)} finally {renderer.setRenderTarget(null)}
   const sun=scene.children.find(o=>o.isDirectionalLight)
   const available=renderer.shadowMap.enabled&&sun?.shadow.map&&cam.position.y<18
   u.rayGain.value=available?[.00218,.00055,.00195,.0007][season]:0
   if(available){
    u.atlas.value=sun.shadow.map.texture
    u.intoSun.value.multiplyMatrices(sun.shadow.matrix,cam.matrixWorld)
   }else u.atlas.value=null
   u.worldUp.value.set(0,1,0).transformDirection(cam.matrixWorldInverse)
   renderer.render(quad,orth)
  },
  releaseShadow(){u.atlas.value=null},
  get bytes(){return dst.width*dst.height*12*(1+dst.samples)},
  dispose(){dst.dispose();geo.dispose();fx.dispose()}
 }
}
