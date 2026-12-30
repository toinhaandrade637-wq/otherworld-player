// A single shaded pass for machines that rasterize in software.
// Same transforms, textures, animated parts, walk surfaces and depth test.
import * as T from 'three';
const vertexShader=`
 varying vec2 coords;
 varying vec3 world,dir,tint;
 uniform vec4 st;
 void main(){
  vec4 p=vec4(position,1.);
  vec3 n=normal;
  tint=vec3(1.);
  #ifdef USE_INSTANCING
   p=instanceMatrix*p;
   mat3 a=mat3(instanceMatrix);
   n=a*(n/max(vec3(1e-10),vec3(dot(a[0],a[0]),dot(a[1],a[1]),dot(a[2],a[2]))));
  #endif
  #ifdef USE_INSTANCING_COLOR
   tint*=instanceColor;
  #endif
  #ifdef USE_COLOR
   tint*=color;
  #endif
  coords=uv*st.xy+st.zw;
  dir=normalize(normalMatrix*n)*mat3(viewMatrix);
  world=(modelMatrix*p).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
const fragmentShader=`
 varying vec2 coords;
 varying vec3 world,dir,tint;
 uniform vec3 ink,selfLit,sky,ground,sun,sunDir,mist,glint;
 uniform vec4 spots[4],details;
 uniform sampler2D image;
 uniform float haze,exposure,stone;
 void main(){
  vec4 texel=texture2D(image,coords);
  if(texel.a<details.w)discard;
  vec3 albedo=ink*tint*texel.rgb;
  vec3 N=normalize(dir)*(gl_FrontFacing?1.:-1.);
  vec3 eye=cameraPosition-world;
  vec3 V=normalize(eye);
  vec3 R=reflect(-V,N);
  float metal=details.x;
  float gloss=1.-details.y;
  float fresnel=1.-clamp(dot(N,V),0.,1.);
  fresnel*=fresnel;
  vec3 beam=sun*max(0.,dot(N,sunDir));
  vec3 light=mix(ground,sky,.5+.5*N.y)+beam;
  vec3 highlights=sun*pow(max(0.,dot(R,sunDir)),20.)*.30;
  vec3 bounce=mix(vec3(.07,.045,.033),sky,.55+.45*R.y);
  for(int i=0;i<4;i++){
   vec3 ray=spots[i].xyz-world;
   float rad=dot(ray,ray);
   vec3 L=ray*inversesqrt(rad+.0001);
   float fall=spots[i].w/(.42+rad);
   float h=max(0.,dot(R,L));
   h*=h;h*=h;h*=h;h*=h;
   light+=glint*(fall*(.074+max(0.,dot(N,L))));
   highlights+=glint*fall*h*(.44+2.*gloss);
  }
  vec3 col=albedo*(light*(1.-.44*metal)+bounce*metal*.72)+selfLit*texel.rgb;
  col+=highlights*mix(vec3(.012+.094*fresnel),albedo,metal)*(.46+gloss);
  col+=fresnel*(.025*gloss*sky+albedo*.14);
  if(stone>.5&&world.z<11.5&&abs(world.y)<.025){
   // Local reflection on the wine-coloured floor. Project the reflected ray
   // onto the ring of sconces, widening the highlights at a grazing angle.
   vec2 v=normalize(R.xz+vec2(.00001));
   vec2 p=world.xz;
   float q=dot(v,p);
   float t=sqrt(max(.0,q*q-dot(p,p)+129.))-q;
   vec2 hit=p+v*t;
   float h=R.y*t/max(.01,length(R.xz));
   float f=(h-1.38)*.93;
   vec2 v2=hit*.088;
   v2=vec2(v2.x*v2.x-v2.y*v2.y,2.*v2.x*v2.y);
   v2=vec2(v2.x*v2.x-v2.y*v2.y,2.*v2.x*v2.y);
   float lobes=1.-abs(2.*v2.x*v2.y);
   float band=1./(1.+13.*f*f);
   float radius=length(p);
   float rim=min(abs(radius-3.505),min(abs(radius-9.695),abs(radius-5.76)));
   float width=max(.001,fwidth(radius));
   float brass=clamp(min(.025,.0125+.5*width-rim)/width,0.,1.);
   col=col*.73+vec3(.26,.112,.049)*(.05+fresnel)*(.07+.43*band+1.6/(1.+lobes*67.+f*f*2.));
   col=mix(col,vec3(.31,.119,.027),brass*.57);
  }
  col*=exposure;
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);
  col=mix(col,mist,clamp(dot(eye,eye)*haze,0.,.97));
  gl_FragColor=vec4(sqrt(max(vec3(0.),col)),texel.a*details.z);
 }`;
export function lightweight(scene,renderer,lights){
 const {hemi,sun,crown,rakes,bulbs}=lights;
 const flat=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
 flat.needsUpdate=true;
 const col=()=>({value:new T.Color()});
 const shared={sky:col(),ground:col(),sun:col(),mist:col(),glint:col(),haze:{value:0},
  sunDir:{value:new T.Vector3()},exposure:{value:1},spots:{value:Array.from({length:4},()=>new T.Vector4())}};
 const materials=new WeakMap(),meshes=new WeakMap();
 function build(m){
  const shader=new T.ShaderMaterial({
   uniforms:{...shared,stone:{value:m.name==='court_polished'?1:0},st:{value:new T.Vector4()},ink:{value:m.color},selfLit:col(),image:{value:m.map||flat},details:{value:new T.Vector4(m.metalness||0,m.roughness??.78,m.opacity,m.alphaTest)}},
   name:m.name,vertexShader,fragmentShader,side:m.side,depthWrite:m.depthWrite,depthTest:m.depthTest,
   vertexColors:m.vertexColors,blending:m.blending,transparent:m.transparent,forceSinglePass:true,
   polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits
  });
  materials.set(m,shader);return shader
 }
 function replace(o){
  if(!o.isMesh)return;
  let rec=meshes.get(o);
  if(!rec){
   const m=o.material;
   if(!m?.isMeshStandardMaterial&&!m?.isMeshLambertMaterial)return;
   rec={m,shader:materials.get(m)||build(m)};meshes.set(o,rec);
  }
  const {m,shader}=rec,s=shader.uniforms;
  s.selfLit.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity);
  s.details.value.z=m.opacity;
  if(m.map){
   const {offset,repeat}=m.map;s.st.value.set(repeat.x,repeat.y,offset.x,offset.y)
  }
  o.material=shader;
 }
 function restore(o){
  const rec=meshes.get(o);
  if(rec)o.material=rec.m
 }
 let was=false;
 return function(active){
  if(!active){if(was)scene.traverse(restore);was=false;return}
  was=true;
  const s=shared;
  s.sky.value.copy(hemi.color).multiplyScalar(hemi.intensity*.45);
  s.ground.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity*.36);
  s.sun.value.copy(sun.color).multiplyScalar(sun.intensity*.30);
  s.sunDir.value.subVectors(sun.position,sun.target.position).normalize();
  s.exposure.value=renderer.toneMappingExposure;
  s.mist.value.copy(scene.fog.color);s.haze.value=scene.fog.density**2;
  s.glint.value.set(crown.intensity>1?0xffbb78:0xffdfb8);
  const pool=[crown,...rakes,...bulbs].filter(l=>l.intensity>.01);
  const list=crown.intensity>1?[crown,...bulbs]:pool;
  s.spots.value.forEach((v,i)=>{
   const l=list[i];if(!l){v.set(0,0,0,0);return}
   v.set(l.position.x,l.position.y,l.position.z,Math.min(l.intensity,78)*.235)
  });
  scene.traverseVisible(replace);
 };
}
