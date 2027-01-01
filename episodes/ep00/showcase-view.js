import {K,batch} from './kit.js';
import {loadBagua} from './lens/die.js';
import {RoomEnvironment} from '../../assets/props/vendor/three-r170/environments/RoomEnvironment.js';
import {finish} from './finish.js?v=r11';
import {garden} from './showcase-garden.js?v=r13';
import {vault} from './showcase-vault.js?v=r13';
import {court} from './showcase-court.js?v=r19';

const $=id=>document.getElementById(id),canvas=$('view'),T=K.T;
const {sin,cos,PI,hypot,min,max,abs,sign}=Math,clamp=T.MathUtils.clamp;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.12,650);
const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:true});

// A single light pass for software rasterizers and small screens. Use the same
// meshes, UVs, hinge transforms and walks as the HDR pass.
const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
const limited=!debug||/swiftshader|llvmpipe|software|lavapipe|softpipe/i.test(debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'')||
 (navigator.hardwareConcurrency||8)<=4||matchMedia('(pointer:coarse)').matches;
let lite=limited,waiting=null,drawScale=1;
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
function configureLighting(){
 lite=$('quality').value==='low'||limited&&$('quality').value!=='high';
 if(!lite&&!scene.environment){
  const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
  scene.environment=pm.fromScene(env,.034).texture;scene.environmentIntensity=.205;
  env.dispose();pm.dispose();
 }
 if(!pairs.length)scene.traverse(o=>{
  if(o.isMesh&&o.material?.isMeshStandardMaterial)pairs.push([o,o.material]);
 });
 for(const [o,m] of pairs)o.material=lite?simplify(m):m;
 shadow.enabled=!lite;shadow.needsUpdate=!lite;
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

const shadow=renderer.shadowMap;
shadow.enabled=true;shadow.type=T.PCFSoftShadowMap;shadow.autoUpdate=false;shadow.needsUpdate=true;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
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
const D=24.5,gate=11,areas=[];
K.compact=true;K.motionScale=1;
function build(fn,x){
 const root=K.group(scene,x);
 const part=fn(K,root),live=[];
 root.updateWorldMatrix(true,true);
 root.traverse(o=>{if(o.userData.live&&o.isGroup)live.push(o)});
 for(const g of live){const visible=g.visible;g.visible=true;g.userData.live=false;batch(g);g.userData.live=true;g.visible=visible}
 batch(root);
 part.roof?.traverse(o=>{o.castShadow=false});
 areas.push({...part,root});
 return part;
}
function progress(text){
 $('message').textContent=text;
 return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
}
const foyer=build(court,0);
await progress('正在连接花园和石桥…');
const west=build(garden,-D),east=build(vault,D);
await progress('正在准备光照…');
build(surround,0);
configureLighting();
const doors=[1,1];
function door(side,value){
 doors[side>0?1:0]=value;foyer.setDoor(side,value);
 if(!value||value===1)shadow.needsUpdate=true;
}
door(-1,1);door(1,1);
let focus='overview',foot=null,route=null,dirty=true,slow=0,aspect,opening=0;
// Keep the three-room scene usable while the public prop loads. Only
// publish a successful result, and allow a failed request to be retried.
let loadingBagua=false,submitted=null,rendered=null,frameNumber=0;
async function mountBagua(){
 if(loadingBagua||foyer.dieContact.visible)return;
 loadingBagua=true;
 $('propStatus').hidden=false;
 $('propRetry').hidden=true;
 $('propMessage').textContent='正在载入八卦骰…';
 try{
  const die=await loadBagua(renderer);
  die.position.x=0;die.position.z=0;
  scene.add(die);clayItems=null;whiteStone.uniforms.propPresent.value=1;
  foyer.dieContact.visible=true;
  shadow.needsUpdate=true;dirty=true;
  $('propMessage').textContent='正在绘制八卦骰…';
 }catch(e){
  console.error(e);
  $('propMessage').textContent='八卦骰未能载入';
  $('propRetry').hidden=false;
 }finally{loadingBagua=false}
}
$('propRetry').onclick=mountBagua;
mountBagua();
const keys=new Set(),stick={x:0,z:0},pointers=new Map();
const view={x:0,z:0,az:0,tilt:.24,zoom:1},goal={...view};
function resize(scale=1){
 drawScale=scale;
 const w=innerWidth,h=innerHeight,q=$('quality').value;
 aspect=camera.aspect=w/h;
 const budget=q==='high'?3950000:q==='low'?360000:lite?760000:1770000;
 const ratio=min(q==='high'?max(1.35,devicePixelRatio):devicePixelRatio,Math.sqrt(budget/w/h));
 renderer.setDrawingBufferSize(w,h,ratio*scale);dirty=true;
}
function framing(){return max(31,63.6/aspect)}
// Keep focal length independent of the dolly. The gate is always 36 mm across.
// Reconstruct the old field of view for each mode until the operator picks a lens.
const sensor=36,stops=Array.from($('focal').options,o=>Number(o.value)).filter(n=>n>0);
const minimum=stops[0],maximum=stops.at(-1),focal={walk:null,aerial:null};
const mode=()=>foot?'walk':'aerial';
function normalLens(walk=!!foot){
 const vertical=walk?clamp(79-15*aspect,50,79):30;
 return clamp(sensor/(2*aspect*Math.tan(vertical*PI/360)),minimum,maximum);
}
const focalLength=()=>focal[mode()]??normalLens();
function syncLens(){
 const mm=focalLength(),nominal=normalLens(),preset=focal[mode()];
 const rounded=Math.round(mm);
 $('measured').textContent='默认 · '+Math.round(nominal)+' mm';
 $('intermediate').textContent='当前 · '+rounded+' mm';
 $('focal').value=preset===null?'':stops.includes(mm)?String(mm):'custom';
 $('focalText').textContent=rounded+' mm';
 $('focal').setAttribute('aria-label','镜头焦距 '+rounded+' 毫米');
 $('minus').disabled=mm<=minimum;
 $('plus').disabled=mm>=maximum;
 $('stage').classList.toggle('magnified',!foot&&view.zoom*mm/nominal>1.15);
}
function setLens(value){
 if(value!==null&&!Number.isFinite(value))return false;
 focal[mode()]=value===null?null:clamp(value,minimum,maximum);
 pose();syncLens();dirty=true;return true;
}
function stepLens(direction){
 const mm=focalLength();
 setLens((direction>0?stops:stops.slice().reverse()).find(f=>(f-mm)*direction>.001)??mm);
}
function pose(){
 camera.fov=360/PI*Math.atan(sensor/(2*aspect*focalLength()));
 if(foot){
  camera.near=.04;
  camera.position.set(foot.x,foot.eye+1.64,foot.z);
  camera.rotation.set(foot.pitch,-foot.yaw,0,'YXZ');
 }else{
  camera.near=.16;
  const d=framing()*aspect*normalLens(false)/(sensor*view.zoom);
  camera.position.set(view.x+sin(view.az)*sin(view.tilt)*d,cos(view.tilt)*d,view.z+cos(view.az)*sin(view.tilt)*d);
  camera.rotation.set(view.tilt-PI/2,view.az,0,'YXZ');
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
function draw(t=0){
 // Avoid drawing the outer masonry through the three rooms during a walk.
 areas[3].root.visible=!foot;
 areas[1].root.visible=!foot||foot.x< -4||doors[0]>0;
 areas[2].root.visible=!foot||foot.x>4||doors[1]>0;
 areas[0].root.visible=!foot||foot.h> -2;
 pose();scene.background=foot&&foot.x< -7?sky:exterior;
 // Only cut away the pendant for a near-vertical detail of the table.
 // Use the field width at the tabletop so both dolly and focal length count.
 const overTable=!foot&&view.tilt<PI/18&&abs(view.x)<2.2&&abs(view.z)<3.2;
 const cutaway=overTable&&(camera.position.y-.765)*sensor/(cos(view.tilt)*focalLength())<10;
 if(foyer.pendant.visible===cutaway){
  foyer.pendant.visible=!cutaway;
  shadow.needsUpdate=true;
 }
 for(const a of areas)a.update?.(t);
 if(whiteModel)drawClay();
 else if(lite){exposure.value=renderer.toneMappingExposure;renderer.render(scene,camera)}
 else paint(foot?.x>gate?'museum':foot?.x< -gate?'garden':'court',false,foot&&abs(foot.x)>gate?1:0);
 submitted={frame:++frameNumber,white:whiteModel,light:$('light').value,mode:mode(),mm:focalLength(),position:camera.position.toArray(),pure:!foyer.people.visible,prop:foyer.dieContact.visible,quality:$('quality').value,width:canvas.width,height:canvas.height};
 dirty=false;
}
resize();

// A step is accepted only on the same floor or an adjacent tread.
function floorAt(x,z,h){
 if(x>gate)return east.ground(x-D,z,h);
 if(x< -gate)return west.ground(x+D,z,h);
 if(abs(x)>8.65&&abs(z)<2.48&&doors[x>0?1:0]<.999)return null;
 return foyer.ground(x,z,h);
}
function advance(x,z){
 const h=floorAt(x,z,foot.h);
 if(!Number.isFinite(h)||abs(foot.h-h)>.19)return false;
 Object.assign(foot,{x,z,h});dirty=true;return true;
}
function move(dx,dz){
 let n=Math.ceil(hypot(dx,dz)/.044);
 if(!n)return true;
 dx/=n;dz/=n;
 let clear=true;
 while(n--){
  const x=foot.x+dx,z=foot.z+dz;
  if(advance(x,z))continue;
  clear=false;
  if(dx)advance(x,foot.z);
  if(dz)advance(foot.x,z);
 }
 return clear;
}
function tickDoors(dt){
 [-1,1].forEach((side,index)=>{
  const u=foot?side*foot.x:0,t=doors[index];
  const want=(!foot||u>4.55&&(u>=8.3||abs(foot.z)<4.6))?1:0;
  if(want===t)return;
  door(side,clamp(t+sign(want-t)*dt*1.05,0,1));dirty=true;
 });
}
const rad=4.8,head=D-rad,begin=3.25;
function station(s,side){
 if(side===-1){
  const a=max(0,s-(D-begin-2.12))/2.12;
  if(!a){
   const u=clamp((s-(D-begin-4.24))/2.12,0,1);
   return [-(begin+s),0,-PI/2*(1-u*u*(3-2*u)),.078];
  }
  return [-D+2.12*cos(a),-2.12*sin(a),-a,.078];
 }
 if(s<head-begin){
  const u=clamp(1-(head-begin-s)/2.45,0,1);
  return [begin+s,0,PI/2*(1-u*u*(3-2*u)),-.12-.47*u];
 }
 const a=(s-head+begin)/rad;
 return [D-rad*cos(a),-rad*sin(a),a+.15*min(1,a*3),-.59];
}
function follow(dt){
 const r=route;
 if(r.paused)return;
 const ds=dt*(r.s+begin<head-2?2.85:2.22);
 const end=r.side>0?head-begin+rad*8.51:D-begin-2.12+2.12*PI/2;
 let left=min(ds,r.reverse?r.s:end-r.s);
 while(left>1e-7){
  const step=min(.04,left),next=r.s+(r.reverse?-step:step);
  const [x,z,yaw,pitch]=station(next,r.side);
  if(!advance(x,z))break;
  r.s=next;left-=step;
  if(!r.looking){foot.yaw=yaw+(r.reverse?PI:0);foot.pitch=r.reverse?(foot.h<-.1?.12:-.07):pitch}
 }
 if(r.reverse?r.s<.001:r.s>=end-.001){
  if(!r.reverse)foot.back={side:r.side,s:r.s,reverse:true};
  route=null;controls();
 }
}
function updateFeet(dt){
 tickDoors(dt);
 if(!foot)return;
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 const f=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')-stick.z;
 const s=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+stick.x;
 if(f||s){
  if(foot.back){delete foot.back;controls()}
  if(route){route=null;controls()}
  const d=(down('ShiftLeft','ShiftRight')?4.2:2.5)*dt/max(1,hypot(f,s));
  move((f*sin(foot.yaw)+s*cos(foot.yaw))*d,(-f*cos(foot.yaw)+s*sin(foot.yaw))*d);
 }else if(route)follow(dt);
 if(abs(foot.eye-foot.h)>.0001){foot.eye+=(foot.h-foot.eye)*(1-Math.exp(-dt*15));dirty=true}
 const location=foot.x< -gate?(foot.x<-21?'蟠桃仙树 · 百鸟长廊':'白玉桥'):foot.x>gate?(foot.h<-.02?'螺旋石阶  '+foot.h.toFixed(1)+' m':foot.x<17?'右门石桥 · 钟廊':'博物馆 · 环廊'):foot.z>11?'入口走廊':'三门庭';
 const info=(route?(route.paused?'已暂停':'引导中')+'  ·  ':'')+location;
 if($('hud').textContent!==info)$('hud').textContent=info;
}
function controls(){
 const walking=!!foot;
 $('cameras').open=false;
 document.body.classList.toggle('foot',walking);
 for(const a of areas)if(a.roof)a.roof.visible=walking;
 $('hud').hidden=!walking;
 $('walk').textContent=route?'接手步行':walking?'退出步行':'进入步行';
 $('guide').textContent=route?(route.paused?'继续走':'暂停'):foot?.back?'原路返回':focus==='garden'?'走左桥':'走右桥';
 $('guide').title=route?'暂停或继续引导':focus==='garden'?'从三门庭穿左门过白玉桥':'从三门庭穿右门过石桥至旋梯';
 $('caption').textContent=walking?'WASD 移动 · 滚轮变焦 · Esc 返回':'拖动环视 · 滚轮推拉 · 右键平移';
 pose();syncLens();
 for(const b of document.querySelectorAll('[data-focus],#overview,#top'))b.setAttribute('aria-pressed',String(!walking&&(b.dataset.focus||b.id)===focus));
 dirty=true;
}
function preset(id){
 opening=0;
 if(id==='overview'||id==='top')focal.aerial=null;
 foot=route=null;focus=id;
 const side=id==='garden'?-1:id==='museum'?1:0;
 const wide=id==='top'||id==='overview';
 Object.assign(goal,{x:side*D,z:0,tilt:id==='top'?0:wide?.24:.56,az:0,zoom:wide?1:framing()/max(side?24:21,(side?29:25)/aspect)});
 view.az-=2*PI*Math.round(view.az/(2*PI));
 controls();
}
function enter(guided){
 opening=0;
 const side=focus==='garden'?-1:1,wing=focus==='garden'||focus==='museum';
 foot={x:guided?side*begin:wing?side*13.3:0,z:guided||wing?0:8.2,h:0,eye:0,yaw:guided||wing?side*PI/2:0,pitch:side<0?.078:-.09};
 route=guided?{side,s:0,paused:false,looking:false}:null;
 for(const s of [-1,1])door(s,foot.x*s>8?1:0);
 controls();canvas.focus({preventScroll:true});
}
$('guide').onclick=()=>{
 if(foot?.back&&!route){route=foot.back;delete foot.back;controls()}
 else if(!route)enter(true);
 else{route.paused=!route.paused;controls()}
};
$('walk').onclick=()=>{
 if(route){route=null;controls()}
 else if(foot)preset(focus);
 else enter(false);
};
for(const b of document.querySelectorAll('[data-focus],#overview,#top,#reset'))b.onclick=()=>preset(b.dataset.focus||(b.id==='top'?'top':'overview'));
function zoom(factor){
 opening=0;
 if(foot)setLens(focalLength()*factor);
 else{goal.zoom=clamp(goal.zoom*factor,.65,max(7,framing()/7));dirty=true}
}
$('plus').onclick=()=>stepLens(1);
$('minus').onclick=()=>stepLens(-1);
$('focal').onchange=e=>{setLens(e.target.value?Number(e.target.value):null);canvas.focus({preventScroll:true})};
function setPureScene(value,notifyLens=true){
 const pure=!!value;
 foyer.people.visible=!pure;
 shadow.needsUpdate=true;dirty=true;
 $('cast').setAttribute('aria-pressed',String(pure));
 $('cast').setAttribute('aria-label',pure?'显示人物':'纯场景');
 $('cast').title=(pure?'显示人物':'纯场景')+'（H）';
 syncTableLink();
 if(notifyLens&&lensView==='lens')sendLens('show');
 return pure;
}
$('cast').onclick=()=>setPureScene(foyer.people.visible);
window.__WORLD__={
 getView:()=>lensView,openLens,closeLens,
 setPureScene,getPureScene:()=>!foyer.people.visible,getLight:()=>$('light').value,
 setWhiteModel,getWhiteModel:()=>whiteModel,
 getLens:()=>({mm:focalLength(),width:sensor,horizontal:360/PI*Math.atan(sensor/(2*focalLength())),vertical:camera.fov,position:camera.position.toArray(),mode:mode()}),
 setFocalLength:setLens,
 getRenderedFrame:()=>rendered?{...rendered,position:[...rendered.position]}:null
};
function syncTableLink(){
 const p=new URLSearchParams();
 if(whiteModel)p.set('white','1');
 if(!foyer.people.visible)p.set('pureScene','1');
 $('tableCam').href='./lens.html'+(p.size?'?'+p:'');
 for(const a of document.querySelectorAll('#cameras a')){
  const dest=new URL(a.href);
  if(whiteModel)dest.searchParams.set('white','1');else dest.searchParams.delete('white');
  a.setAttribute('href','index.html'+dest.search);
 }
}
const query=new URLSearchParams(location.search);
let whiteModel=false;
function setWhiteModel(value,notifyLens=true){
 whiteModel=!!value;
 $('clay').setAttribute('aria-pressed',String(whiteModel));
 $('clay').title=whiteModel?'恢复实景材质（B）':'全白模（B）';
 syncTableLink();dirty=true;
 if(notifyLens&&lensView==='lens')sendLens('show');
 return whiteModel;
}
// Each view keeps its camera and controls. Only the two scene switches cross
// this boundary. The iframe stays mounted between visits, including offline.
let lensFrame=null,lensView='showcase',lensReady=false,lensRequest=0,frameRequest=0;
let noticeTimer,loadTimer,pendingSize=false;
// file: documents report an opaque origin for srcdoc. Accept messages only
// from the single WindowProxy created here, including when the origin is null.
const lensOrigin=location.protocol==='file:'||location.origin==='null'?'*':location.origin;
function sendLens(action){
 lensFrame?.contentWindow?.postMessage({
  type:'ep00:lens:'+action,white:whiteModel,pure:!foyer.people.visible
 },lensOrigin);
}
function clearNotice(){
 clearTimeout(noticeTimer);clearTimeout(loadTimer);$('lensNotice').hidden=true;
}
function revealLens(){
 if(lensView!=='loading'||!lensReady)return;
 clearNotice();
 lensView='lens';lensFrame.inert=false;
 lensFrame.contentWindow.focus();
}
function closeLens(){
 if(lensView==='showcase'){clearNotice();return}
 ++lensRequest;clearNotice();
 if(document.fullscreenElement===lensFrame)document.exitFullscreen().catch(()=>{});
 lensView='showcase';
 if(lensReady){
  sendLens('hide');
  lensFrame.inert=true;lensFrame.hidden=true;
 }else{
  lensFrame?.remove();lensFrame=null;
 }
 $('interface').inert=$('stage').inert=false;
 previous=0;dirty=true;
 if(pendingSize){pendingSize=false;resize();pose();syncLens()}
 canvas.focus({preventScroll:true});
 frameRequest=requestAnimationFrame(frame);
}
function lensFailure(){
 lensReady=false;closeLens();
 $('lensMessage').textContent='桌面取景未能载入。';
 $('lensCancel').textContent='重试';$('lensNotice').hidden=false;
 noticeTimer=setTimeout(clearNotice,5500);
}
async function openLens(){
 if(lensView!=='showcase')return;
 const request=++lensRequest;
 lensView='loading';clearNotice();
 cancelAnimationFrame(frameRequest);keys.clear();pointers.clear();release();
 $('stage').classList.remove('drag');$('cameras').open=false;
 $('interface').inert=$('stage').inert=true;
 noticeTimer=setTimeout(()=>{
  $('lensMessage').textContent='正在准备桌面取景…';
  $('lensCancel').textContent='取消';$('lensNotice').hidden=false;
 },250);
 loadTimer=setTimeout(lensFailure,90000);
 if(lensReady){
  lensFrame.hidden=false;
  sendLens('show');
  return;
 }
 try{
  const params=new URLSearchParams({v:'20270101-r19'});
  if(whiteModel)params.set('white','1');
  if(!foyer.people.visible)params.set('pureScene','1');
  const source=window.__lensURL?await window.__lensURL(params):'./lens.html?'+params;
  if(request!==lensRequest)return;
  const frame=document.createElement('iframe');
  frame.name='ep00-lens';frame.id='lensFrame';frame.title='万界骰庭 · 桌面取景';
  frame.allowFullscreen=true;frame.inert=true;
  if(typeof source?.srcdoc==='string')frame.srcdoc=source.srcdoc;
  else{
   const url=new URL(source,document.baseURI);
   if(url.origin!==location.origin||!['http:','https:','file:','blob:'].includes(url.protocol))throw Error('无效的桌面取景地址');
   frame.src=url.href;
  }
  lensFrame=frame;document.body.append(frame);
 }catch(error){
  if(request===lensRequest){console.warn(error);lensFailure()}
 }
}
$('tableCam').onclick=e=>{e.preventDefault();openLens()};
$('lensCancel').onclick=()=>lensView==='showcase'?openLens():closeLens();
addEventListener('message',e=>{
 if(!lensFrame||e.source!==lensFrame.contentWindow||lensView==='showcase')return;
 if(lensOrigin!=='*'&&e.origin!==lensOrigin)return;
 const {type,white,pure}=e.data||{};
 if(type==='ep00:lens:error'){lensFailure();return}
 if(type==='ep00:lens:ready'){
  lensReady=true;
  revealLens();return;
 }
 if(type==='ep00:lens:shown'){revealLens();return}
 if(type!=='ep00:lens:change'&&type!=='ep00:lens:close')return;
 if(lensView!=='lens')return;
 if(type==='ep00:lens:close')closeLens();
 if(typeof white==='boolean'&&whiteModel!==white)setWhiteModel(white,false);
 if(typeof pure==='boolean'&&pure===foyer.people.visible)setPureScene(pure,false);
});
setPureScene(query.get('pureScene')==='1');
setWhiteModel(query.get('white')==='1');
$('light').onchange=()=>{
 const mode=$('light').value;
 renderer.toneMappingExposure={neutral:1.12,dim:.69,bright:1.74}[mode];
 hemi.intensity={neutral:.92,dim:.66,bright:1.91}[mode];dirty=true;
};
$('clay').onclick=()=>setWhiteModel(!whiteModel);
$('quality').onchange=()=>{configureLighting();clayItems=null;resize()};
function clean(value){$('interface').hidden=value;document.body.classList.toggle('clean',value)}
$('clean').onclick=()=>clean(!$('interface').hidden);
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
};

const pointer=e=>({x:e.clientX,y:e.clientY});
const distance=([a,b])=>hypot(b.x-a.x,b.y-a.y);
let dragged=0;
function pan(dx,dy){
 const u=framing()/innerHeight/view.zoom*normalLens(false)/focalLength();
 goal.x=clamp(goal.x-(dx*cos(view.az)+dy*sin(view.az))*u,-36,36);
 goal.z=clamp(goal.z+(dx*sin(view.az)-dy*cos(view.az))*u,-14,21);
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 opening=0;
 $('cameras').open=false;
 canvas.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,pointer(e));dragged=0;
 $('stage').classList.add('drag');
};
canvas.onpointermove=e=>{
 const p=pointers.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 const before=[...pointers.values()];
 dragged+=hypot(dx,dy);
 pointers.set(e.pointerId,pointer(e));
 if(foot){
  if(pointers.size===2){zoom(distance([...pointers.values()])/max(1,distance(before)));return}
  if(route&&dragged>3)route.looking=true;
  const speed=.004*clamp(normalLens(true)/focalLength(),.14,1.45);
  foot.yaw+=dx*speed;foot.pitch=clamp(foot.pitch-dy*speed,-1.49,1.48);
 }else if(pointers.size===2){
  zoom(distance([...pointers.values()])/max(1,distance(before)));pan(dx/2,dy/2);
 }else if(e.buttons>1||e.shiftKey)pan(dx,dy);
 else {goal.az-=dx*.006;goal.tilt=clamp(goal.tilt+dy*.005,0,1.37)}
 dirty=true;
};
canvas.onpointerup=canvas.onpointercancel=e=>{
 pointers.delete(e.pointerId);
 if(!pointers.size){
  $('stage').classList.remove('drag');
  if(dragged<4)clean(false);
 }
};
canvas.addEventListener('wheel',e=>{
 e.preventDefault();zoom(Math.exp(clamp(-e.deltaY*(e.deltaMode?.033:.0012),-.38,.38)));
},{passive:false});
canvas.ondblclick=e=>{
 if(foot)return;
 const ray=new T.Raycaster(),target=new T.Vector3();
 ray.setFromCamera(new T.Vector2(e.clientX*2/innerWidth-1,1-2*e.clientY/innerHeight),camera);
 if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),target)){
  goal.x=clamp(target.x,-36,36);goal.z=clamp(target.z,-14,20);zoom(1.65);
 }
};
const joy=$('joy');
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);joy.onpointermove(e)};
joy.onpointermove=e=>{
 if(!joy.hasPointerCapture(e.pointerId))return;
 const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2;
 const d=max(r.width*.3,hypot(dx,dz));
 stick.x=dx/d;stick.z=dz/d;
 joy.firstElementChild.style.transform='translate('+stick.x*25+'px,'+stick.z*25+'px)';
};
function release(){stick.x=stick.z=0;joy.firstElementChild.style.transform=''}
joy.onlostpointercapture=release;
addEventListener('blur',()=>{keys.clear();pointers.clear();release()});
addEventListener('keydown',e=>{
 if(lensView!=='showcase'){
  if(e.key==='Escape'&&!e.repeat){e.preventDefault();closeLens()}
  return;
 }
 if(e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLSelectElement&&/^(Arrow|Digit|Numpad)/.test(e.code))return;
 if(foot&&/^(Arrow|Key[WASD]|Shift)/.test(e.code)){e.preventDefault();keys.add(e.code)}
 if(e.repeat)return;
 if(e.key==='Escape'){
  if($('interface').hidden)clean(false);
  else if($('cameras').open)$('cameras').open=false;
  else if(foot)preset(focus);
 }
 if(e.code==='KeyB')e.preventDefault();
 const id=({KeyB:'clay',KeyF:'full',KeyH:'cast',KeyC:'clean',Digit0:'reset',Equal:'plus',Minus:'minus',NumpadAdd:'plus',NumpadSubtract:'minus'})[e.code];
 if(id)$(id).click();
 if(['1','2','3'].includes(e.key))preset(['garden','court','museum'][+e.key-1]);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('resize',()=>{
 if(lensView!=='showcase'){pendingSize=true;return}
 resize();pose();syncLens();
 if(!foot&&!['overview','top'].includes(focus))preset(focus);
});

let previous=0,lastPaint=0,movingUntil=0,average=.017;
function frame(ms){
 if(lensView!=='showcase')return;
 frameRequest=requestAnimationFrame(frame);
 if(document.hidden){previous=0;return}
 // Keep at most one graphics submission outstanding. Inputs still run between frames.
 if(waiting){
  const result=gl.clientWaitSync(waiting,0,0);
  if(result===gl.TIMEOUT_EXPIRED)return;
  if(result===gl.CONDITION_SATISFIED||result===gl.ALREADY_SIGNALED){
   rendered=submitted;
   if(rendered.prop)$('propStatus').hidden=true;
  }
  gl.deleteSync(waiting);waiting=null;
 }
 const dt=previous?min(route&&!route.paused ? .36 : .16,(ms-previous)/1000):.016;
 previous=ms;
 updateFeet(dt);
 if(!foot){
  opening=max(0,opening-dt);
  for(const key in view){
   const delta=goal[key]-view[key];
   if(delta===0)continue;
   view[key]+=abs(delta)<.00045?delta:delta*(1-Math.exp(-(opening?2.6:11)*dt));
   dirty=true;
  }
  const value=Math.round(view.zoom*100)+'%';
  if($('ratio').textContent!==value){
   $('ratio').textContent=value;
   $('stage').classList.toggle('magnified',view.zoom*focalLength()/normalLens(false)>1.15);
  }
 }
 if(dirty)movingUntil=ms+260;
 const motion=ms<movingUntil,activeWater=!whiteModel&&(!foot||foot.x< -5);
 if(motion&&lastPaint)average+=.2*(dt-average);
 const scale=!lite&&$('quality').value==='auto'&&motion?(average>.055 ? .56 : average>.029 ? .76 : 1):1;
 const density=lite&&motion&&average>.046?(limited ? .58 : .78):1;
 if(!dirty&&K.motionScale===scale&&drawScale===density&&(!activeWater||ms-lastPaint<(lite?640:slow>1?650:84)))return;
 if(drawScale!==density)resize(density);
 if(ms-lastPaint<12&&!dirty)return;
 K.motionScale=scale;
 const before=performance.now();
 draw(ms/1000);lastPaint=ms;
 waiting=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
 slow=performance.now()-before>32?min(3,slow+1):max(0,slow-1);
}
canvas.addEventListener('webglcontextlost',event=>{
 event.preventDefault();$('feedback').hidden=false;$('retry').hidden=false;
 $('message').textContent='三维渲染已暂停，请重新载入。';
});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
T.DefaultLoadingManager.onLoad=()=>{dirty=true};
const arrival=new URLSearchParams(location.search).get('walk');
if(arrival==='right'||arrival==='left'){
 focus=arrival==='right'?'museum':'garden';enter(true);
}else{
 if(!limited&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  Object.assign(view,{tilt:.57,zoom:1.12,az:-.075});
  door(1,0);door(-1,0);opening=1.6;
 }
 controls();
}
draw();
waiting=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
$('feedback').hidden=true;
frameRequest=requestAnimationFrame(frame);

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
