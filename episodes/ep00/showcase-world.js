// The studio and the lens viewer use one set of meshes, moving doors and floors.
// This module owns no canvas, event listeners, frame loop or page navigation.
import {K,batch} from './kit.js';
import {RoomEnvironment} from '../../assets/props/vendor/three-r170/environments/RoomEnvironment.js';
import {finish} from './finish.js?v=r11';
import {garden} from './showcase-garden.js?v=r13';
import {vault} from './showcase-vault.js?v=r21';
import {court} from './showcase-court.js?v=r20';

const {sin,cos,PI,min,max,abs,sign,hypot}=Math,T=K.T,clamp=T.MathUtils.clamp;
export const D=24.5,gate=11;
export async function makeWorld(renderer,camera,progress=async()=>{}){
 const scene=new T.Scene(),shadow=renderer.shadowMap;
 let lite;
const exposure={value:1};
const vertex=`
varying vec2 st;
varying vec3 n,p,tint;
uniform mat3 uvMat;
void main(){
 vec4 v=vec4(position,1.);
 vec3 norm=normal;
 tint=vec3(1.);
 #ifdef USE_INSTANCING
  v=instanceMatrix*v;
  mat3 r=mat3(instanceMatrix);
  norm=r*(norm/max(vec3(.000000001),vec3(dot(r[0],r[0]),dot(r[1],r[1]),dot(r[2],r[2]))));
 #endif
 #ifdef USE_INSTANCING_COLOR
  tint*=instanceColor;
 #endif
 #ifdef USE_COLOR
  tint*=color;
 #endif
 n=normalize(normalMatrix*norm)*mat3(viewMatrix);
 p=(modelMatrix*v).xyz;
 st=(uvMat*vec3(uv,1.)).xy;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const fragment=`
varying vec2 st;
varying vec3 p,n,tint;
uniform float sheen,amount,ev,clay;
uniform vec3 ink,emission;
uniform sampler2D pigment;
void main(){
 vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
 vec3 v=normalize(cameraPosition-p);
 vec3 k=normalize(vec3(-.45,.86,-.28));
 vec3 texel=texture2D(pigment,st).rgb;
 vec3 c=tint*texel*ink;
 float d=max(0.,dot(N,k));
 float l=max(0.,dot(N,normalize(v+k)));
 float spec=l*l;spec*=spec;spec*=spec;spec*=spec;
 vec3 key=vec3(.98,.87,.72);
 if(p.x<-11.){
  vec2 q=p.xz+vec2(24.5,0.);
  float shadow=mix(.49,1.,smoothstep(1.2,4.6,length(q-vec2(1.8,.9))));
  shadow=mix(shadow,1.,smoothstep(.5,3.,p.y));
  c=c*(vec3(.32,.39,.39)+key*(1.14*d+.12))*shadow;
 }else if(p.x>11.){
  float f=clamp(1.+p.y*.055,.17,1.);
  vec2 q=p.xz-vec2(24.5,0.);
  float s=clamp(1.2-dot(q,q)*.006,.25,1.);
  c*=vec3(.61,.81,.93)*f*(.26+d*.74)*s;
  c+=vec3(.004,.006,.008)*f+vec3(.022,.009,.003)*smoothstep(9.,11.,length(q));
 }else{
  float lantern=1./(1.+.038*dot(p.xz,p.xz));
  c*=vec3(.94,.73,.61)*(.42+1.14*lantern)*(.52+.61*d);
  c*=mix(1.,.51+.32*l,clamp(sheen*1.4,0.,1.));
  c+=vec3(.005,.001,.00045);
 }
 c+=texel*emission+key*spec*(.005+.21*sheen)*clamp(.98+.066*p.y,.04,1.);
 if(p.y<-.7&&p.x<11.)c*=.36;
 if(clay>.5){
  float keyLight=pow(max(0.,dot(N,normalize(vec3(-.58,.88,.31)))),1.12);
  float fill=.185+.115*max(0.,N.y)+.25*max(0.,dot(N,normalize(vec3(.68,.72,-.34))));
  c=ink*tint*(fill+.76*keyLight+.055*pow(1.-clamp(dot(v,N),0.,1.),3.));
 }
 c*=ev;
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),amount);
}`;
const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
white.needsUpdate=true;
const simple=new Map(),pairs=[];
function simplify(m){
 if(simple.has(m))return simple.get(m);
 if(m.map)m.map.updateMatrix();
 const fast=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
  vertexColors:m.vertexColors,side:m.side,transparent:m.transparent,depthWrite:m.depthWrite,
  polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits,
  uniforms:{clay:{value:m.userData.clay?1:0},pigment:{value:m.map||white},uvMat:{value:m.map?.matrix||new T.Matrix3()},
   ink:{value:m.color},emission:{value:m.emissive.clone().multiplyScalar(m.emissiveIntensity)},
   amount:{value:m.opacity},sheen:{value:m.metalness},ev:exposure}
 });
 simple.set(m,fast);return fast;
}
function configureLighting(fast){
 if(fast===lite)return;
 lite=fast;
 clayItems=null;
 if(!lite&&!scene.environment){
  const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
  scene.environment=pm.fromScene(env,.034).texture;scene.environmentIntensity=.205;
  env.dispose();pm.dispose();
 }
 if(!pairs.length)scene.traverse(o=>{
  if(o.isMesh&&o.material?.isMeshStandardMaterial)pairs.push([o,o.material]);
 });
 for(const [o,m] of pairs)o.material=lite?simplify(m):m;
}

// The clay pass draws the very same instanced geometry, completely replacing
// the source shading. The only vertex colour we retain is the cast's baked AO.
// No original albedo, normal, metallic, emissive, fog or environment is sampled.
const clayBackground=new T.Color(0x494949);
const clayFragment=`
 varying vec3 p,n,tint;
 uniform float illumination,propPresent;
 void main(){
  vec3 V=normalize(cameraPosition-p),N=normalize(n)*(gl_FrontFacing?1.:-1.);
  float keyLight=max(dot(N,normalize(vec3(-.55,.86,.32))),0.);
  float fill=max(dot(N,normalize(vec3(.64,.5,-.57))),0.);
  float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
  float hemi=clamp(.5+.5*N.y,0.,1.);
  float value=.072+.105*hemi+.56*keyLight+.19*fill+.075*edge;
  float distanceFade=smoothstep(6.,68.,length(cameraPosition-p));
  value*=mix(.45,1.,smoothstep(-15.,.3,p.y));
  value*=1.-.11*distanceFade;
  // Local contact falloff on the central courtyard floor and table. The
  // die cannot occlude the surface until its complete model is mounted.
  if(abs(p.x)<11.&&abs(p.z)<11.){
   float deck=1.-smoothstep(.015,.52,abs(p.y));
   float perimeter=smoothstep(6.2,10.7,length(p.xz));
   float under=1.-smoothstep(.6,1.64,length(max(abs(p.xz)-vec2(.82,2.5),vec2(0.))));
   value*=1.-deck*(.25*perimeter+.38*under);
   if(abs(p.y-.765)<.0015&&N.y>.93){
    vec2 q=p.xz*vec2(9.5,13.);
    value*=1.-propPresent*.55*exp(-dot(q,q));
   }
  }
  #ifdef USE_COLOR
   value*=clamp(tint.r,.21,1.);
  #endif
  gl_FragColor=vec4(vec3(value*illumination),1.);
 }`;
const whiteSurface=vertexColors=>new T.ShaderMaterial({
 name:'全白模 · 哑光',vertexShader:vertex,fragmentShader:clayFragment,vertexColors,
 uniforms:{uvMat:{value:new T.Matrix3()},illumination:exposure,propPresent:{value:0}},side:T.DoubleSide,toneMapped:false
});
const whiteStone=whiteSurface(false),whiteFigure=whiteSurface(true);
const omit=new T.MeshBasicMaterial({visible:false});
let clayItems=null;
function collectClay(){
 const items=[];
 scene.traverse(o=>{
  if(!o.isMesh&&!o.isSprite)return;
  const m=o.material;
  const figure=m.userData?.clay||m.uniforms?.clay?.value;
  // The nonphysical overlays are planar shadows, fog sheets, distant
  // scenery, sprites and emissive halos. Keep real glass and the pool.
  const overlay=o.isSprite||m.transparent&&(m.isMeshBasicMaterial||m.isShaderMaterial&&!m.uniforms?.pigment);
  items.push([o,overlay?omit:figure&&o.geometry.attributes.color?whiteFigure:whiteStone]);
 });
 return items;
}
// Screen-space contact shading from the depth of the current shot. Keep a
// separate render target so the regular HDR finish and water continue untouched.
const clayRT=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)});
const clayScreen=new T.Scene(),clayCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
const claySize=new T.Vector2();
const clayPost=new T.ShaderMaterial({
 toneMapped:false,depthTest:false,depthWrite:false,
 uniforms:{surface:{value:clayRT.texture},depthField:{value:clayRT.depthTexture},
  inv:{value:camera.projectionMatrixInverse},px:{value:new T.Vector2()}},
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 st;
 uniform sampler2D surface,depthField;
 uniform mat4 inv;
 uniform vec2 px;
 vec3 xyzAt(vec2 uv){
  vec4 p=inv*vec4(uv*2.-1.,texture2D(depthField,uv).r*2.-1.,1.);
  return p.xyz/p.w;
 }
 void main(){
  vec2 u=(floor(st/px)+.5)*px,dx=vec2(px.x,0.),dy=vec2(0.,px.y);
  vec3 p=xyzAt(u);
  vec3 l=p-xyzAt(u-dx),r=xyzAt(u+dx)-p,b=p-xyzAt(u-dy),t=xyzAt(u+dy)-p;
  vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
  float pixelSize=max(.0001,-2.*p.z*px.y*inv[1][1]);
  float radius=clamp(.085*(-p.z),.13,2.7);
  float span=clamp(radius/pixelSize,5.,36.);
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  vec2 d=vec2(sin(seed*6.28),cos(seed*6.28));
  float occlusion=0.;
  for(int i=0;i<14;i++){
   d=mat2(-.737,-.675,.675,-.737)*d;
   float f=float(i)/14.;
   vec3 q=xyzAt(u+px*d*(1.35+span*f*f))-p;
   float len=length(q);
   occlusion+=max(0.,dot(q,n)/(len+.0003)-.105)*max(0.,1.-len/radius);
  }
  float c=texture2D(surface,st).r;
  vec2 g=vec2(texture2D(surface,st+dx).r-texture2D(surface,st-dx).r,
              texture2D(surface,st+dy).r-texture2D(surface,st-dy).r);
  vec2 axis=px*vec2(-g.y,g.x)*.76/(length(g)+.001);
  c=mix(c,.5*(texture2D(surface,st+axis).r+texture2D(surface,st-axis).r),.42);
  c*=max(.28,1.-.185*occlusion);
  gl_FragColor=vec4(vec3(c),1.);
  #include <colorspace_fragment>
 }`
});
clayScreen.add(new T.Mesh(new T.PlaneGeometry(2,2),clayPost));
function drawClay(){
 exposure.value=Math.pow(renderer.toneMappingExposure/1.12,.58);
 clayItems??=collectClay();
 const saved=renderer.getRenderTarget(),enabled=shadow.enabled,background=scene.background;
 renderer.getDrawingBufferSize(claySize);
 claySize.multiplyScalar(K.motionScale).round();
 const x=max(1,claySize.x),y=max(1,claySize.y);
 clayRT.setSize(x,y);clayPost.uniforms.px.value.set(1/x,1/y);
 try{
  for(const row of clayItems){row[2]=row[0].material;row[0].material=row[1]}
  shadow.enabled=false;scene.background=clayBackground;
  renderer.setRenderTarget(clayRT);renderer.render(scene,camera);
  renderer.setRenderTarget(saved);renderer.render(clayScreen,clayCamera);
 }finally{
  for(const [o,,m] of clayItems)o.material=m;
  shadow.enabled=enabled;scene.background=background;renderer.setRenderTarget(saved);
 }
}

const exterior=new T.Color(0x201c1c),sky=new T.Color(0x9dcacc);
scene.background=exterior;
const hemi=new T.HemisphereLight(0xdceaff,0x9a7168,.92);
const sun=new T.DirectionalLight(0xffecd0,1.48);
sun.position.set(-21,48,-18);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-42,right:42,top:33,bottom:-33,near:.5,far:120});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00014;sun.shadow.normalBias=.035;
scene.add(hemi,sun);
function bulb(x,y,z,c,i,r){
 const l=new T.PointLight(c,i,r);l.position.set(x,y,z);scene.add(l);return l;
}
bulb(0,5.8,1,0xffbd84,65,14);
bulb(-25,9,-5,0xfff7b6,77,19);
bulb(24,4,0,0x99e7ff,41,16);
const paint=finish(renderer,scene,camera,K);
const areas=[];
function compact(fn){
 const before=K.compact;
 try{K.compact=true;return fn()}finally{K.compact=before}
}
function build(fn,x){
 const root=K.group(scene,x);
 const part=compact(()=>fn(K,root)),live=[];
 root.updateWorldMatrix(true,true);
 root.traverse(o=>{if(o.userData.live&&o.isGroup)live.push(o)});
 for(const g of live){const visible=g.visible;g.visible=true;g.userData.live=false;batch(g);g.userData.live=true;g.visible=visible}
 batch(root);
 part.roof?.traverse(o=>{o.castShadow=false});
 areas.push({...part,root});
 return part;
}
const foyer=build(court,0);
await progress('正在连接花园和石桥…');
const west=build(garden,-D),east=build(vault,D);
await progress('正在准备光照…');
build(surround,0);
const doors=[1,1];
function door(side,value){
 doors[side>0?1:0]=value;foyer.setDoor(side,value);
 if(!value||value===1)shadow.needsUpdate=true;
}
door(-1,1);door(1,1);

function mount(die){
 scene.add(die);clayItems=null;whiteStone.uniforms.propPresent.value=1;
 foyer.dieContact.visible=true;
 shadow.needsUpdate=true;
}
function present(foot,t,whiteModel){
 const walking=!!foot;
 for(const a of areas)if(a.roof)a.roof.visible=walking;
 // Avoid drawing the outer masonry through the three rooms during a walk.
 areas[3].root.visible=!foot;
 areas[1].root.visible=!foot||foot.x< -4||doors[0]>0;
 areas[2].root.visible=!foot||foot.x>4||doors[1]>0;
 areas[0].root.visible=!foot||foot.h> -2;
 scene.background=foot&&foot.x< -7?sky:exterior;
 for(const a of areas)a.update?.(t);
 if(whiteModel)drawClay();
 else if(lite){exposure.value=renderer.toneMappingExposure;renderer.render(scene,camera)}
 else paint(foot?.x>gate?'museum':foot?.x< -gate?'garden':'court',false,foot&&abs(foot.x)>gate?1:0);
}
// A step is accepted only on the same floor or an adjacent tread.
function floorAt(x,z,h){
 if(x>gate)return east.ground(x-D,z,h);
 if(x< -gate)return west.ground(x+D,z,h);
 if(abs(x)>8.65&&abs(z)<2.48&&doors[x>0?1:0]<.999)return null;
 return foyer.ground(x,z,h);
}
function advance(foot,x,z){
 const h=floorAt(x,z,foot.h);
 if(!Number.isFinite(h)||abs(foot.h-h)>.19)return false;
 Object.assign(foot,{x,z,h});return true;
}
function move(foot,dx,dz){
 let n=Math.ceil(hypot(dx,dz)/.044);
 if(!n)return true;
 dx/=n;dz/=n;
 let clear=true;
 while(n--){
  const x=foot.x+dx,z=foot.z+dz;
  if(advance(foot,x,z))continue;
  clear=false;
  if(dx)advance(foot,x,foot.z);
  if(dz)advance(foot,foot.x,z);
 }
 return clear;
}
function tickDoors(foot,dt){
 let changed=false;
 [-1,1].forEach((side,index)=>{
  const u=foot?side*foot.x:0,t=doors[index];
  const want=(!foot||u>4.55&&(u>=8.3||abs(foot.z)<4.6))?1:0;
  if(want===t)return;
  door(side,clamp(t+sign(want-t)*dt*1.05,0,1));changed=true;
 });

 return changed;
}
function zone(foot){
 const span=east.ruin;
 return foot.x< -gate?(foot.x<-21?'蟠桃仙树 · 百鸟长廊':'白玉桥'):foot.x>gate?(foot.h<-.02?'螺旋石阶  '+foot.h.toFixed(1)+' m':span.onSpan(foot.x-D,foot.z)?(foot.z>0?'断桥 · 南段':'断桥 · 北段'):foot.x<17?'右门石桥 · 钟廊':'博物馆 · 环廊'):foot.z>11?'入口走廊':'三门庭';
 
}
return {scene,areas,foyer,west,east,doors,door,tickDoors,advance,move,zone,hemi,mount,configureLighting,present};
}
// Continuous cutaway base, with a full opening through the library foundation.
function surround(K,root){
 const {T,box,mat,group,rod,mesh}=K;
 const slate=mat('footing',0x233139,.83,.08,'brick',1.5);
 const stone=mat('facing',0x445256,.79,.06,'stone',1.25);
 const glass=mat('glazing',0x48877c,.17,.55,'marble',1.8);
 const band=mat('flashing',0x957453,.42,.56,'metal');
 const casing=mat('cedar',0x482820,.68,.04,'wood');
 const tau=2*PI;
 const base=new T.Shape();
 base.moveTo(-45,-22);base.lineTo(44,-22);base.lineTo(44,22);base.lineTo(-45,22);base.closePath();
 const hole=new T.Path();hole.absarc(D,0,11.87,0,tau,true);base.holes.push(hole);
 const bed=mesh(root,new T.ExtrudeGeometry(base,{depth:1.2,bevelEnabled:false,curveSegments:48}),slate,0,-2.47,0);
 bed.rotation.x=-PI/2;
 const wing=group(root,-D),library=group(root,D);
 for(const s of [-1,1]){
  for(let i=0;i<19;i++){
   const x=-12.9+1.59*i;
   const span=19-Math.sqrt(max(0,13*13-x*x));
   const z=s*(19-span/2);
   box(library,stone,x,-.87,z,1.58,.64,span);
   box(library,slate,x,-.43,z,1.46,.3,span-.13);
   box(library,stone,x,.02,s*18.95,1.56,1.7,.96);
   box(library,band,x,.89,s*18.95,1.57,.044,.18);
   if(i%2===1){
    box(library,stone,x,.37,s*17.22,1.07,2.5,2);
    box(library,slate,x,1.68,s*17.22,1.28,.25,2.17);
    box(library,band,x,1.82,s*17.22,1.03,.045,1.88);
   }
  }
  for(let j=0;j<8;j++){
   const x=3.66+j*1.04,z=s*(Math.sqrt(max(0,11.96**2-x*x))+1.58);
   box(root,casing,x,-.55,z,.99,.4,3.08);
   box(root,band,x,-.33,z,.05,.065,2.95);
   box(root,slate,-x,-.55,z,1.01,.4,3.08);
  }
 }
 for(const [center,r,count] of [[wing,13.25,80],[library,12.92,80]]){
  for(let i=0;i<count;i++){
   const a=tau*i/count;
   if(sin(a)*(center===wing?1:-1)>.76)continue;
   const sector=group(center,0,0,0,a);
   box(sector,stone,0,-.07,r,tau*r/count-.014,1.4,.84);
   box(sector,band,0,.65,r-.32,tau*(r-.32)/count,.05,.14);
   if(center===wing){
    for(let j=0;j<5;j++){
     const radius=r+.94+1.04*j,y=.52-.23*j;
     box(sector,glass,0,y,radius,tau*radius/count-.04,.07,1.05).rotation.x=.228;
     box(sector,band,0,y-.063,radius+.508,tau*(radius+.52)/count,.063,.038);
    }
    rod(sector,band,[.53,.708,r+.33],[.934,-.48,r+5.74],.044,.044,5);
   }else{
    box(sector,slate,0,.05,r+.69,tau*(r+.69)/count-.015,.74,.51);
    if(i%4===0){
     box(sector,stone,0,.96,r+.93,.96,3.14,1.92);
     box(sector,slate,0,2.57,r+.93,1.16,.19,2.11);
     box(sector,stone,0,2.7,r+.93,.84,.15,1.82);
    }
   }
  }
 }
 return {};
}
