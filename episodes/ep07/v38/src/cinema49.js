/* EP07 · coastal daylight, depth-aware lens, contact shading and single
   scattering. Every scene sample is from this frame's geometry. */
(function(G){
'use strict';
const skyShader=`
varying vec3 v;
float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float field(vec2 p){
 float r=0.,amp=.54;for(int j=0;j<6;j++){r+=amp*noise(p);p=mat2(1.72,1.25,-1.25,1.72)*p+vec2(31.4,6.1);amp*=.493;}
 return r;
}
void main(){
 vec3 d=normalize(v);d.y=abs(d.y);
 vec3 sun=normalize(vec3(-.80,.50,-.34));
 float mu=max(dot(d,sun),0.),h=d.y;
 vec2 p=d.xz/(.119+h)*vec2(1.23,2.15)+vec2(8.53,14.3);
 float bank=field(p+vec2(.28*field(p.yx*.72),.36*field(p*.54))),cover=smoothstep(.43,.76,bank)*smoothstep(.008,.125,h);
 float edge=clamp((field(p-sun.xz*.11)-bank)*3.4+.60,0.,1.);
 vec3 sky=mix(vec3(.51,.68,.74),vec3(.047,.18,.336),pow(h,.45));
 vec3 cloud=mix(vec3(.11,.194,.268),vec3(1.03,.94,.82),edge);
 sky=mix(sky,cloud,cover*.91);
 sky+=vec3(1.,.72,.40)*(.22*pow(mu,5.)+.66*pow(mu,42.)+9.*pow(mu,2100.))*(1.-cover*.86);
 sky=mix(vec3(.44,.57,.63),sky,smoothstep(.0,.105,h));
 gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const postShader=`
#include <common>
#include <packing>
varying vec2 uv49;
uniform sampler2D film, zBuffer, shade;
uniform vec2 pixelSize, limits;
uniform float focusDist, aperture, air, shadowOn, reach;
uniform vec3 key, keyColor, mist;
uniform mat4 invProj, world, lightSpace;
float meters(vec2 p){return -perspectiveDepthToViewZ(texture2D(zBuffer,p).x,limits.x,limits.y);}
float sunlit(vec3 p){
 vec3 s=(lightSpace*vec4(p,1.)).xyz;
 if(s.x<=0.||s.y<=0.||s.z<=0.||s.x>=1.||s.y>=1.||s.z>=1.)return 1.;
 float z=unpackRGBAToDepth(texture2D(shade,s.xy));return smoothstep(-.00012,.00004,z-s.z);
}
float rand49(vec2 xy){return fract(52.982*fract(.06711056*xy.x+.00583715*xy.y));}
void main(){
 vec2 uv=uv49;float z=meters(uv);
 vec4 ray=invProj*vec4(uv*2.-1.,1.,1.);
 vec3 d=mat3(world)*(ray.xyz/-ray.z);
 float dist=min(z*length(d),1450.);
 vec3 origin=world[3].xyz,dir=normalize(d);
 vec3 col=texture2D(film,uv).rgb;
 float seed=rand49(floor(gl_FragCoord.xy));
 // Paired opposite samples reject smooth planar gradients (including the
 // sea plane). Only nearby discontinuities contribute contact darkening.
 float occlusion=0.;
 if(air>.0&&z<138.){
  float r=clamp(reach*.24/z,1.35,16.);
  vec2 spoke=vec2(cos(seed*1.35),sin(seed*1.35));
  for(int i=0;i<6;i++){
   float radius=r*(.21+.142*float(i));vec2 dp=spoke*pixelSize*radius;
   vec2 dz=z-vec2(meters(uv+dp),meters(uv-dp));
   float hold=max(.024,z*radius/reach);
   vec2 contact=smoothstep(vec2(.006+z*.00006),vec2(.011+hold*.44),dz)*(1.-smoothstep(vec2(hold*2.),vec2(hold*6.),dz));
   float convex=1.-smoothstep(0.,hold*.45,-dz.x-dz.y);
   occlusion+=max(contact.x,contact.y)*convex;
   spoke=mat2(-.73737,.67549,-.67549,-.73737)*spoke;
  }
  col*=1.-min(.41,occlusion*.092)*(1.-smoothstep(65.,138.,z));
 }
 // Thin-lens approximation. CoC diameter in pixels follows inverse
 // depth. Compare sampled depths before gathering, so an in-focus eye
 // never bleeds into the background or vice versa.
 float coc=clamp(aperture*abs(1./max(.12,z)-1./max(.20,focusDist)),0.,8.);
 if(coc>.53){
  vec3 sum=col;float weight=1.;vec2 spoke=vec2(cos(seed*2.),sin(seed*2.));
  for(int j=0;j<16;j++){
   vec2 q=uv+pixelSize*spoke*sqrt((float(j)+.5)/16.)*coc;float t=meters(q);
   float w=smoothstep(.04,.45,aperture*abs(1./max(.12,t)-1./focusDist));
   if(z>focusDist&&t<z*.87)w*=.02;
   sum+=texture2D(film,q).rgb*w;weight+=w;spoke=mat2(-.73737,.67549,-.67549,-.73737)*spoke;
  }
  col=mix(col,sum/weight,smoothstep(.53,1.5,coc));
 }
 if(air>.0){
  float lengthM=min(dist,112.),stepM=lengthM/14.;
  float lit=0.,gas=0.;
  if(shadowOn>.5){
   for(int i=0;i<14;i++){
    float t=(float(i)+seed)*stepM;
    vec3 point=origin+dir*t;
    float mistAtHeight=exp(-abs(point.y)*.048-t*.012)*stepM;
    gas+=mistAtHeight;lit+=mistAtHeight*sunlit(point);
   }
  }
  // Forward scattering through partially shadowed harbour air. Very
  // short viewing paths and the lower gravity face follow the same law.
  float phase=.25+.92*pow(max(dot(key,dir),0.),3.)+1.34*pow(max(dot(key,dir),0.),13.);
  col+=keyColor*max(0.,lit-.68*gas)*phase*.0026;
  float optical=.00056*min(dist,340.)*(1.-smoothstep(400.,1300.,dist));
  col=mix(col,mist,1.-exp(-optical));
 }
 gl_FragColor=vec4(max(vec3(0.),col),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(seed-.5)/310.;
}`;
G.EP07Cinema49=function({T,scene,cam,renderer:r,sun,underside,hemi,hemiB,sky,water}){
 const V=(...v)=>new T.Vector3(...v),stat={frames:0,shadow:false,focus:'off',distance:0,active:false};
 const original=sky.material,dir=V(-.80,.50,-.34).normalize(),size=new T.Vector2();
 const available=!r.isSoftware38&&!!r.capabilities?.isWebGL2&&r.extensions.has('EXT_color_buffer_float');
 let quad,frame,pass,uniforms,failed=false,priorSide=0;
 if(!r.isSoftware38){
  original.fragmentShader=skyShader;original.needsUpdate=true;
  if(!underside.target.parent)scene.add(underside.target);
  scene.fog.color.setRGB(.44,.57,.63);scene.fog.density=.00148;
  const u=water.sea.material.uniforms;u.uHorizon.value.setRGB(.44,.57,.63);u.uWater.value.setHex(0x123741);
  for(const l of [sun,underside]){l.color.setHex(0xffdfb5);l.shadow.mapSize.set(2048,2048);l.shadow.bias=-.00013;l.shadow.normalBias=.018;}
  for(const l of [hemi,hemiB]){l.color.setHex(0xbed6ee);l.groundColor.setHex(0x657169)}
 }
 function prepare(quality,mode,selected,camKey,hdr){
  if(r.isSoftware38||G.ep07?.renderer!==r)return;
  if(sky.material===original&&!hdr){
   const side=cam.position.y<0?-1:1,near=mode!=='section'&&!['dock','overview','hero','waterline','aerial','horizon','vessel'].includes(camKey);
   const up=mode==='section'?.5:T.MathUtils.smoothstep(cam.position.y,-1.3,1.3);
   const fill=quality==='fast'?1.62:.65;
   sun.intensity=.09+3.38*up;underside.intensity=.09+3.38*(1-up);hemi.intensity=fill*(.18+.82*up);hemiB.intensity=fill*(1-.82*up);
   sun.castShadow=side>0;underside.castShadow=side<0;
   const extent=near?25:86;
   const center=near?cam.position.clone().addScaledVector(cam.getWorldDirection(V()),9):G.ep07.st[selected-1].up.position.clone().add(V(0,6*side,43).applyAxisAngle(V(0,1,0),G.ep07.st[selected-1].yaw));
   if(side!==priorSide||sun.target.position.distanceToSquared(center)>.55||sun.shadow.camera.right!==extent){
    for(const [l,sign] of [[sun,1],[underside,-1]]){
     l.target.position.copy(center);l.position.copy(center).add(V(dir.x,dir.y*sign,dir.z).multiplyScalar(172));l.target.updateMatrixWorld();
     const c=l.shadow.camera;Object.assign(c,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:375});c.updateProjectionMatrix();
    }
    priorSide=side;r.shadowMap.needsUpdate=true;
   }
   r.toneMappingExposure=quality==='fast'?1.09:.97;
  }
  const l=cam.position.y<0?underside:sun,u=water.sea.material.uniforms;
  u.uSun49?.value.subVectors(l.position,l.target.position).normalize();
  u.uLight49?.value.copy(l.color).multiplyScalar(l.intensity*.32);
  stat.active=false;stat.shadow=false;stat.focus='off';
 }
 function setup(){
  const depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  frame=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture,depthBuffer:true,stencilBuffer:false});
  frame.texture.name='EP07 linear HDR photography';frame.texture.colorSpace=T.LinearSRGBColorSpace;
  uniforms={};for(const name of ['film','zBuffer','shade','pixelSize','limits','key','keyColor','mist','world','lightSpace','invProj','focusDist','aperture','air','shadowOn','reach'])uniforms[name]={value:null};
  const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:'varying vec2 uv49;void main(){uv49=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:postShader});
  pass=new T.Scene();quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;pass.add(quad);
 }
 function draw({quality,people,actors,cast,target,air,focus,camKey}){
  if(!available||failed||(!air&&!focus)||r!==G.ep07.renderer||!G.ep07.ready||G.ep07.photoState==='canvas')return false;
  if(camKey==='overview'||Math.abs(cam.position.y)<.13)return false;
  try{
   if(!frame)setup();
   r.getDrawingBufferSize(size);
   if(size.x*size.y>10500000)return false;
   const samples=quality==='high'&&size.x*size.y<3500000&&r.capabilities.maxSamples>=2?2:0;
   if(samples!==frame.samples){frame.dispose();frame.samples=samples;}
   frame.setSize(size.x,size.y);
   const v=uniforms;
   r.setRenderTarget(frame);r.render(scene,cam);const info={...r.info.render};r.setRenderTarget(null);
   const light=sun.castShadow?sun:underside,sh=light.shadow,shadow=!!(light.castShadow&&r.shadowMap.enabled&&sh.map);
   let dist=Math.max(.35,-target.clone().applyMatrix4(cam.matrixWorldInverse).z),best=.55,eye=false;
   if(focus&&people)for(const a of actors){
    if(!a.visible||!a.parent?.visible)continue;
    const head=cast.native(a)?.head;if(!head)continue;
    const pt=head.localToWorld(V(0,.105,.093)).applyMatrix4(cam.matrixWorldInverse),z=-pt.z;
    if(z<.36||z>9)continue;
    pt.applyMatrix4(cam.projectionMatrix);const d=pt.x*pt.x+pt.y*pt.y+.008*z;
    if(d<best){best=d;dist=z;eye=true}
   }
   v.film.value=frame.texture;v.zBuffer.value=frame.depthTexture;v.shade.value=shadow?sh.map.texture:null;
   v.key.value=V().subVectors(light.position,light.target.position).normalize();v.keyColor.value=light.color.clone().multiplyScalar(light.intensity*.38);
   v.pixelSize.value=new T.Vector2(1/size.x,1/size.y);v.limits.value=new T.Vector2(cam.near,cam.far);
   v.reach.value=.5*size.y*cam.projectionMatrix.elements[5];v.air.value=air?1:0;
   v.world.value=cam.matrixWorld;v.invProj.value=cam.projectionMatrixInverse;v.mist.value=scene.fog.color;
   v.shadowOn.value=shadow?1:0;v.lightSpace.value=sh.matrix;
   v.focusDist.value=dist;v.aperture.value=focus&&dist<12?size.y*.009:0;
   r.render(pass,cam);
   // Keep profiler and first-presentation validation tied to the actual scene.
   Object.assign(r.info.render,{calls:info.calls+1,triangles:info.triangles+2,points:info.points,lines:info.lines});
   Object.assign(stat,{frames:stat.frames+1,active:true,shadow:shadow&&air,focus:v.aperture.value?(eye?'eyes':'target'):'off',distance:dist});
   return true;
  }catch(e){
   failed=true;console.warn('EP07: optical pass unavailable',e.message);
   return false;
  }finally{r.setRenderTarget(null);}
 }
 return {available,prepare,draw,stats:()=>({...stat,available,failed})};
};
})(window);
