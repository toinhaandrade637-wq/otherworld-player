import {K,batch} from './kit.js';
import {RoomEnvironment} from '../../assets/props/vendor/three-r170/environments/RoomEnvironment.js';
import {finish} from './finish.js?v=r11';
import {garden} from './showcase-garden.js?v=r13';
import {vault} from './showcase-vault.js?v=r13';
import {court} from './showcase-court.js?v=r13';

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
uniform float sheen,amount,ev;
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
  c*=vec3(.94,.67,.52)*(.46+1.35*lantern)*(.65+.52*d);
  c+=vec3(.005,.001,.00045);
 }
 c+=texel*emission+key*spec*(.005+.13*sheen)*clamp(.98+.066*p.y,.04,1.);
 if(p.y<-.7&&p.x<11.)c*=.36;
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
  uniforms:{pigment:{value:m.map||white},uvMat:{value:m.map?.matrix||new T.Matrix3()},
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
function pose(){
 if(foot){
  camera.fov=clamp(79-15*aspect,50,79);camera.near=.04;
  camera.position.set(foot.x,foot.eye+1.64,foot.z);
  camera.rotation.set(foot.pitch,-foot.yaw,0,'YXZ');
 }else{
  camera.fov=30;camera.near=.16;
  const d=framing()/(2*Math.tan(PI/12)*view.zoom);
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
 for(const a of areas)a.update?.(t);
 if(lite){exposure.value=renderer.toneMappingExposure;renderer.render(scene,camera)}
 else paint(foot?.x>gate?'museum':foot?.x< -gate?'garden':'court',false,foot&&abs(foot.x)>gate?1:0);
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
 $('caption').textContent=walking?'WASD 移动 · 拖动转头 · Esc 返回':'拖动环视 · 滚轮缩放 · 右键平移';
 for(const b of document.querySelectorAll('[data-focus],#overview,#top'))b.setAttribute('aria-pressed',String(!walking&&(b.dataset.focus||b.id)===focus));
 dirty=true;
}
function preset(id){
 opening=0;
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
 if(!foot){goal.zoom=clamp(goal.zoom*factor,.65,max(7,framing()/7));dirty=true}
}
$('plus').onclick=()=>zoom(1.28);
$('minus').onclick=()=>zoom(1/1.28);
$('light').onchange=()=>{
 const mode=$('light').value;
 renderer.toneMappingExposure={neutral:1.12,dim:.69,bright:1.74}[mode];
 hemi.intensity={neutral:.92,dim:.66,bright:1.91}[mode];dirty=true;
};
$('quality').onchange=()=>{configureLighting();resize()};
$('clean').onclick=()=>{$('interface').hidden=!$('interface').hidden};
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
};

const pointer=e=>({x:e.clientX,y:e.clientY});
const distance=([a,b])=>hypot(b.x-a.x,b.y-a.y);
let dragged=0;
function pan(dx,dy){
 const u=framing()/innerHeight/view.zoom;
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
  if(route&&dragged>3)route.looking=true;
  foot.yaw+=dx*.004;foot.pitch=clamp(foot.pitch-dy*.004,-1.49,1.48);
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
  if(dragged<4)$('interface').hidden=false;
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
 if(e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLSelectElement&&e.key.startsWith('Arrow'))return;
 if(foot&&/^(Arrow|Key[WASD]|Shift)/.test(e.code)){e.preventDefault();keys.add(e.code)}
 if(e.repeat)return;
 if(e.key==='Escape'){
  if($('interface').hidden)$('interface').hidden=false;
  else if($('cameras').open)$('cameras').open=false;
  else if(foot)preset(focus);
 }
 const id=({KeyF:'full',KeyH:'clean',Digit0:'reset',Equal:'plus',Minus:'minus'})[e.code];
 if(id)$(id).click();
 if(['1','2','3'].includes(e.key))preset(['garden','court','museum'][+e.key-1]);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('resize',()=>{
 resize();
 if(!foot&&!['overview','top'].includes(focus))preset(focus);
});

let previous=0,lastPaint=0,movingUntil=0,average=.017;
function frame(ms){
 requestAnimationFrame(frame);
 if(document.hidden){previous=0;return}
 // Keep at most one graphics submission outstanding. Inputs still run between frames.
 if(waiting){
  if(gl.clientWaitSync(waiting,0,0)===gl.TIMEOUT_EXPIRED)return;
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
   $('stage').classList.toggle('magnified',view.zoom>1.15);
  }
 }
 if(dirty)movingUntil=ms+260;
 const motion=ms<movingUntil,activeWater=!foot||foot.x< -5;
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
requestAnimationFrame(frame);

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
