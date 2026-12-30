import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'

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
 const u={frame:{value:dst.texture},zbuffer:{value:depth},pixel:{value:new T.Vector2()},
          optics:{value:new T.Vector4()},grade:{value:new T.Vector3()},bare:{value:0}}
 const fx=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,
 vertexShader:`varying vec2 tc;
 void main(){ tc=uv; gl_Position=vec4(position.xy,0.,1.); }`,
 fragmentShader:`
 varying vec2 tc;
 uniform vec2 pixel;
 uniform vec4 optics;
 uniform vec3 grade;
 uniform float bare;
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
      occlusion+=max(0.,dot(n,delta)/max(.001,len)-.118)*(1.-smoothstep(.08*r,r,len));
      ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
   }
   return 1.-min(.46,.189*occlusion)*(1.-smoothstep(36.,64.,z));
 }
 void main(){
  vec3 col=texture2D(frame,tc).rgb;
  float z=linearZ(tc),dither=interleave(gl_FragCoord.xy);
  float visibilityTerm=visibility(z,dither);
  vec3 mid=vec3(0.),bright=vec3(0.);
  for(int j=0;j<4;j++){
    float a=float(j)*1.570796+.785398;
    vec2 d=vec2(cos(a),sin(a))*pixel;
    mid+=texture2D(frame,tc+d*1.65).rgb*.25;
    vec3 sampleCol=texture2D(frame,tc+d*6.).rgb;
    bright+=min(max(sampleCol-vec3(.92),vec3(0.)),vec3(2.4))*.25;
  }
  col=max(vec3(0.),col+clamp(col-mid,-col*.15,col*.13)*.34);
  col*=visibilityTerm;
  if(bare<.5){
   vec2 v=tc*2.-1.;
   col+=bright*.059;
   col*=1.-.14*smoothstep(.32,1.75,dot(v,v));
   col=mix(vec3(lum(col)),col,grade.z);
   col*=mix(vec3(grade.x,1.,grade.y),vec3(1.04,1.,.978),smoothstep(.02,.86,lum(col)));
  }
  gl_FragColor=vec4(max(col,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(bare<.5)gl_FragColor.rgb+=.009*(dither-.5);
 }`})
 const geo=new T.PlaneGeometry(2,2);quad.add(new T.Mesh(geo,fx))
 return {
  draw(scene,season){
   const {width:w,height:h}=renderer.domElement
   dst.setSize(w,h)
   u.pixel.value.set(1/w,1/h)
   u.optics.value.set(cam.near,cam.far,1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
   u.grade.value.set(...[[.96,1.035,.94],[.86,1.13,.89],[.978,1.11,.8],[.94,1.09,.84]][season])
   u.bare.value=scene.userData.gray?1:0
   renderer.setRenderTarget(dst)
   try {renderer.render(scene,cam)} finally {renderer.setRenderTarget(null)}
   renderer.render(quad,orth)
  },
  dispose(){dst.dispose();geo.dispose();fx.dispose()}
 }
}
