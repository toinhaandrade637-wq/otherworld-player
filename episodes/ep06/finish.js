import * as T from 'three';

// A single scene-linear camera pass. All distances, including focus, use camera metres.
// The focus plane is flat across the frame. Near brasswork must not blur a document
// behind it, and high contrast neighbours must remain separated across the glass.
export function finish(renderer,bounce){
 const hdr=renderer.extensions.has('EXT_color_buffer_float');
 const rt=new T.WebGLRenderTarget(8,8,{type:hdr?T.HalfFloatType:T.UnsignedByteType,
   depthTexture:new T.DepthTexture(8,8,T.UnsignedIntType),generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter});
 const screen=new T.Scene(),quad=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const u={...bounce.uniforms,shadowTex:{value:null},sunUV:{value:new T.Matrix4()},cameraPose:{value:new T.Matrix4()},
  lite:{value:0},shafts:{value:0},film:{value:rt.texture},bufferZ:{value:rt.depthTexture},inverse:{value:new T.Vector2()},
  lens:{value:new T.Vector4()},limits:{value:new T.Vector2()},up:{value:new T.Vector3()},
  altitude:{value:0},sun:{value:0},haze:{value:1},aspect:{value:1}};
 const geo=new T.PlaneGeometry(2,2);
 const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,
  vertexShader:`varying vec2 v;
   void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:bounce.glsl+`varying vec2 v;
   #include <packing>
   uniform sampler2D film,bufferZ,shadowTex;
   uniform mat4 sunUV,cameraPose;
   uniform float shafts,lite;
   uniform vec2 inverse,limits;uniform vec4 lens;
   uniform vec3 up;uniform float altitude,sun,haze,aspect;
   float metres(vec2 p){return 1./max(.003,limits.x-limits.y*texture2D(bufferZ,p).r);}
   float Y(vec3 c){return dot(c,vec3(.243,.662,.095));}
   float hash(vec2 p){return fract(52.982*fract(.06711*p.x+.005837*p.y));}
   float thickness(float z,float d,float r){return (z-d)/r*(1.-smoothstep(.62,1.57,abs(z-d)/r));}
   vec3 soft(vec2 v,float lod){return textureLod(film,v,lod).rgb;}
   void main(){
    float z=metres(v);
    vec2 delta=v-.5;
    float y=altitude+dot(vec3(delta*vec2(aspect,1.)*lens.x,-1.),up)*z;
    float cell=hash(gl_FragCoord.xy);
    // Thin lens CoC on a 24 mm image gate. lens.z is the chosen
    // iris diameter in mm, lens.w converts sensor millimetres to pixels.
    float focalMM=24./lens.x;
    float aperture=clamp(.5*abs(1.-lens.y/z)*lens.z*focalMM/
     max(42.,lens.y*1000.-focalMM)*lens.w,0.,8.);
    vec3 base=soft(v,0.);
    // Point highlights spread across the aperture only where out of focus.
    if(aperture>.37){
     float d=log2(1.+aperture*.44);
     vec3 col=base;float sum=1.;
     vec2 p=vec2(0.,1.);
     for(int i=0;i<12;i++){
      p=mat2(-.73737,.67549,-.67549,-.73737)*p;
      vec2 q=v+p*inverse*aperture*sqrt((float(i)+.38)/12.);
      float m=metres(q);
      float front=smoothstep(z*.79,z*.987,m);
      float back=1.-smoothstep(z*1.02,z*1.36,m);
      float w=max(.004,(z<lens.y?back:front));
      vec3 c=soft(q,max(0.,d-.65));
      w*=1.+min(Y(c)*.61,.85);
      col+=w*c;sum+=w;
     }
     base=mix(base,col/sum,smoothstep(.37,1.46,aperture));
    }
    // Sample opposed depth pairs so that a flat sloping counter contributes no AO.
    // Gather visible diffuse return in view space. Geometry from
    // opposite depth taps rejects parallel coplanar samples and distant
    // background. Mips filter the radiance of adjacent lit surfaces.
    float ao=0.;
    vec3 P=vec3(delta*vec2(aspect,1.)*lens.x,-1.)*z;
    vec3 n0=cross(dFdx(P),dFdy(P));
    vec3 receiver=n0*inversesqrt(max(1.e-24,dot(n0,n0)));
    vec3 incoming=vec3(0.);

    if(z<38.){
     vec2 dir=vec2(cos(cell*3.14),sin(cell*3.14));
     int rings=lite>.5?3:6;
     for(int j=0;j<6;j++){
      if(j>=rings)break;
      float f=(float(j)+1.)/float(rings);
      dir=mat2(.36236,.93204,-.93204,.36236)*dir;
      float r=.035+.313*f*f;
      vec2 tap=dir*min(r/(lens.x*z),.046)*vec2(1./aspect,1.);
      float a=metres(v+tap),b=metres(v-tap);
      if(giEnabled>.5&&lite<.5){
       vec2 h=tap*vec2(aspect,1.)*lens.x;
       vec3 l=P*(a/z-1.)+vec3(a*h,0.);
       vec3 r2=P*(b/z-1.)-vec3(b*h,0.);
       vec2 W=max(vec2(0.),vec2(dot(l,receiver),dot(r2,receiver))-.004);
       W*=r/(.72*r*r+vec2(dot(l,l),dot(r2,r2)));
       W*=1.-smoothstep(vec2(.34),vec2(.84),abs(vec2(a,b)-z));
       incoming+=min(vec3(1.2),soft(v+tap,2.7))*W.x+min(vec3(1.2),soft(v-tap,2.7))*W.y;
      }
      ao+=clamp(thickness(z,a,r)+thickness(z,b,r)-.04,0.,.8);
     }
    }
    vec3 returnLight=incoming*(.13+.53*sqrt(clamp(base,0.,1.)))*.104;
    base+=min(vec3(.062)+.091*base,returnLight);
    base*=1.-min(.47,ao*(lite>.5?.242:.144));
    vec3 bloom=soft(v,2.8)*.42+soft(v,4.3)*.33+soft(v,5.8)*.25;
    float fog=(1.-exp(-max(0.,min(46.,z)-2.)*.023))*exp(-abs(y-.33)*.296)*haze;
    vec3 mist=mix(vec3(.033,.060,.087),vec3(.38,.442,.48),sun);
    base=mix(base,vec3(Y(base)),.29*smoothstep(9.,41.,z));
    vec3 c=mix(base,mist,.49*fog)+bloom*(.072+.133*fog)+max(vec3(0.),bloom-.24)*.19;
    float vignette=1.-smoothstep(.06,.51,dot(delta,delta))*mix(.386,.24,sun);
    // Integrate the light that reaches the mist along the camera ray. Stop
    // at the visible surface. Roofs, foliage and posts cut into the beam.
    vec3 dir=(cameraPose*vec4(delta*vec2(aspect,1.)*lens.x,-1.,0.)).xyz;
    vec3 eye=cameraPose[3].xyz;
    if(shafts>.5){
     float extent=min(z,32.);
     vec4 start=sunUV*vec4(eye,1.);
     vec4 stepUV=sunUV*vec4(dir*extent/16.,0.);
     float lit=0.;
     for(int k=0;k<16;k++){
      float i=float(k)+cell;vec4 pt=start+i*stepUV;
      vec3 s=pt.xyz/pt.w;
      if(s.x<=0.||s.y<=0.||s.x>=1.||s.y>=1.)continue;
      float d=unpackRGBAToDepth(texture2D(shadowTex,s.xy));
      float hh=eye.y+dir.y*i*extent/16.;
      lit+=smoothstep(-.0004,.0008,d-s.z)*exp(-abs(hh-1.25)*.455);
     }
     float mu=clamp(dot(normalize(dir),normalize(vec3(-25.,29.,13.))),0.,1.);
     float phase=.41+.58*mu*mu;
     c+=vec3(1.,.865,.646)*(extent/16.)*lit*phase*.0064;
    }
    // Integrate local scatter to the first opaque surface, including
    // reflected spill below the eaves. Uneven light only where a lamp exists.
    if(sun<.5){
     float extent=min(z,19.);
     float air=0.;
     int samples=lite>.5?4:8;
     for(int j=0;j<8;j++){
      if(j>=samples)break;
      float u=(float(j)+cell)/float(samples);
      vec3 p=eye+dir*extent*u;
      float e=lanternField(p).w;
      air+=e/(1.+.91*e);
     }
     c+=vec3(1.,.426,.152)*air*(extent/float(samples))*.009;
     // A shallow layer of moist air beyond the water gate. Analytic
     // interval along the world-space ray, clipped by the current depth.
     float toWest=clamp(-dir.x,0.,1.);
     float startX=max(0.,(eye.x+12.6)/max(.001,toWest));
     float span=max(0.,min(z,54.)-startX);
     vec3 mid=eye+dir*(startX+span*.5);
     float layer=exp(-abs(mid.y-1.12)*.58)*smoothstep(0.,3.,mid.z)*
      (1.-smoothstep(13.,17.,mid.z))*smoothstep(.14,.56,toWest);
     c+=vec3(.044,.031,.026)*layer*(1.-exp(-.119*span));
    }
    if(sun<.5&&eye.z<4.&&eye.x>23.){
     // Bounded dust cone in the pawnshop, with depth occlusion.
     vec3 n=normalize(dir);vec3 centre=vec3(28.,1.68,-5.124);
     float start=max(0.,dot(centre-eye,n)-1.44);
     float end=min(z*length(dir),start+2.88);
     float sum=0.;
     if(end>start)for(int i=0;i<9;i++){
      vec3 q=eye+n*mix(start,end,(float(i)+cell)/9.)-centre;
      float radius=.153+(.55-q.y)*.466;
      sum+=(1.-smoothstep(.39,1.,length(q.xz)/max(.09,radius)))*smoothstep(-.85,-.47,q.y)*(1.-smoothstep(.46,.56,q.y));
     }
     c+=sum*max(0.,end-start)*vec3(.0039,.0027,.0017);
     // Integrate a short oblique shaft from the seven transom lights.
     // Test against the first surface, even when walking right up to the jar.
     vec3 pw=vec3(28.,3.051,-6.967);
     float lo=max(0.,dot(pw+vec3(-.42,-.57,.92)-eye,n)-1.79);
     float hi=min(z*length(dir),lo+3.58);
     float dust=0.;
     if(hi>lo)for(int k=0;k<10;k++){
      vec3 q=eye+n*mix(lo,hi,(float(k)+cell)/10.)-pw;
      vec2 slot=q.xy+vec2(.51,.64)*q.z;
      float feather=.044+.14*max(q.z,0.);
      float windowLight=(1.-smoothstep(.13,.19+feather,abs(slot.y)))*
                        (1.-smoothstep(.64,2.15,abs(slot.x)));
      float bars=smoothstep(.001,.088,abs(fract(slot.x/.64+.5)-.5));
      dust+=windowLight*mix(.46,1.,bars)*smoothstep(0.,.22,q.z)*(1.-smoothstep(.42,2.31,q.z));
     }
     c+=vec3(.014,.062,.089)*dust*.1*max(0.,hi-lo);
     vec3 hit=eye+z*dir-pw;
     float cool=(1.-smoothstep(.46,2.6,abs(hit.x)))*smoothstep(-.13,.24,hit.z+.21)
               *(1.-smoothstep(.16,1.92,hit.z))*smoothstep(-2.55,-.19,hit.y)*(1.-smoothstep(.19,.47,hit.y));
     c=mix(c,c*vec3(.63,.94,1.12)+vec3(.006,.026,.031),.61*cool);
    }
    c=mix(vec3(Y(c)),c,mix(.938,.93,sun))*vignette;
    // Preserve paper and brass whites. Cooler bounce in the dark painted timber.
    c+=vec3(.0018,.0036,.0066)*(1.-sun)*(1.-smoothstep(.002,.11,Y(c)));
    c*=mix(vec3(1.043,1.004,1.008),vec3(1.),sun);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(cell-.5)*.007;
   }`});
 screen.add(new T.Mesh(geo,mat));
 function render(scene,camera,s,detail,moving,fast){
  const {width:w,height:h}=renderer.domElement;
  if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
  const {near:n,far:f}=camera,tm=camera.matrixWorld.elements;
  u.inverse.value.set(1/w,1/h);u.sun.value=Number(s.day);u.up.value.set(tm[1],tm[5],tm[9]);
  u.aspect.value=camera.aspect;u.altitude.value=camera.position.y;
  u.limits.value.set(1/n,1/n-1/f);
  const field=2/camera.projectionMatrix.elements[5],focal=24/field;
  // Limit the opening on document inserts and travelling shots.
  const focus=detail?.[0]||6,art=detail?.[1]||0;
  const iris=Math.min(focal/1.85,art*2*Math.max(42,focus*1000-focal)/focal*(24/585));
  u.lens.value.set(field,focus,iris,fast?0:(moving?.51:1)*h/24);
  u.lite.value=fast?1:0;
  u.haze.value=(s.closed?1.27:1)*(s.day?.39:1);
  try{renderer.setRenderTarget(rt);renderer.render(scene,camera)}finally{renderer.setRenderTarget(null)}
  const light=scene.userData.keyLight;
  u.cameraPose.value.copy(camera.matrixWorld);
  u.shafts.value=(s.day&&renderer.shadowMap.enabled&&light?.shadow.map)?1:0;
  if(u.shafts.value){u.shadowTex.value=light.shadow.map.texture;u.sunUV.value.copy(light.shadow.matrix)}
  renderer.render(screen,quad)
 }
 return {render,hdr,dispose(){mat.dispose();geo.dispose();rt.dispose()}}
}
