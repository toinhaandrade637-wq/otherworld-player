import {K} from './kit.js';
import {loadBagua} from './lens/die.js';
import {makeWorld,gate,D} from './showcase-world.js?v=r27';

const $=id=>document.getElementById(id),canvas=$('view'),T=K.T;
const {sin,cos,PI,hypot,min,max,abs,sign}=Math,clamp=T.MathUtils.clamp;
const camera=new T.PerspectiveCamera(30,1,.12,650);
const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:true});

// A single light pass for software rasterizers and small screens. Use the same
// meshes, UVs, hinge transforms and walks as the HDR pass.
const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
const limited=!debug||/swiftshader|llvmpipe|software|lavapipe|softpipe/i.test(debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'')||
 (navigator.hardwareConcurrency||8)<=4||matchMedia('(pointer:coarse)').matches;
let lite=limited,waiting=null,drawScale=1;
const shadow=renderer.shadowMap;
shadow.enabled=true;shadow.type=T.PCFSoftShadowMap;shadow.autoUpdate=false;shadow.needsUpdate=true;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
function progress(text){
 $('message').textContent=text;
 return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
}
K.compact=true;K.motionScale=1;
const world=await makeWorld(renderer,camera,progress);
const {scene,hemi,foyer,west,east,areas,doors,door}=world;
function configureLighting(){
 lite=$('quality').value==='low'||limited&&$('quality').value!=='high';
 world.configureLighting(lite);
 shadow.enabled=!lite;shadow.needsUpdate=!lite;
}
configureLighting();
let focus='court',foot=null,route=null,dirty=true,slow=0,aspect;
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
  world.mount(die);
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
 pose();
 // Only cut away the pendant for a near-vertical detail of the table.
 // Use the field width at the tabletop so both dolly and focal length count.
 const overTable=!foot&&view.tilt<PI/18&&abs(view.x)<2.2&&abs(view.z)<3.2;
 const cutaway=overTable&&(camera.position.y-.765)*sensor/(cos(view.tilt)*focalLength())<10;
 if(foyer.pendant.visible===cutaway){
  foyer.pendant.visible=!cutaway;
  shadow.needsUpdate=true;
 }
 world.present(foot,t,whiteModel);
 submitted={station:focus,frame:++frameNumber,white:whiteModel,light:$('light').value,mode:mode(),mm:focalLength(),position:camera.position.toArray(),pure:!foyer.people.visible,prop:foyer.dieContact.visible,quality:$('quality').value,width:canvas.width,height:canvas.height};
 dirty=false;
}
resize();

function advance(x,z){
 if(!world.advance(foot,x,z))return false;
 dirty=true;return true
}
function move(dx,dz){dirty=true;return world.move(foot,dx,dz)}
function tickDoors(dt){if(world.tickDoors(foot,dt))dirty=true}
const rad=4.8,head=D-rad,begin=3.25;
// Follow the outer gallery to the south abutment. A return retraces the
// same supported positions. Neither direction attempts to jump the break.
const span=east.ruin,arcRadius=9,arcStart=D-arcRadius-begin;
const turn=Math.acos(-span.axis/arcRadius),arcEnd=arcStart+arcRadius*turn;
const cornerZ=arcRadius*sin(turn),spanEnd=arcEnd+cornerZ-span.stop;
function approach(s){
 const ease=t=>{const u=clamp(t,0,1);return u*u*(3-2*u)};
 if(s<arcStart)return [begin+s,0,PI/2*(1+ease((s-arcStart+2.4)/2.4)),-.09];
 const a=min(turn,(s-arcStart)/arcRadius);
 if(s<arcEnd)return [D-arcRadius*cos(a),arcRadius*sin(a),(PI-a)*(1-ease((s-arcEnd+2.8)/2.8)),-.09];
 return [D+span.axis,cornerZ-(s-arcEnd),0,-.09-.55*ease((s-arcEnd)/5.65)];
}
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
 const end=r.rift?spanEnd:r.side>0?head-begin+rad*8.51:D-begin-2.12+2.12*PI/2;
 let left=min(ds,r.reverse?r.s:end-r.s);
 while(left>1e-7){
  const step=min(.04,left),next=r.s+(r.reverse?-step:step);
  const [x,z,yaw,pitch]=r.rift?approach(next):station(next,r.side);
  if(!advance(x,z))break;
  r.s=next;left-=step;
  if(!r.looking){foot.yaw=yaw+(r.reverse?PI:0);foot.pitch=r.reverse?(foot.h<-.1?.12:-.07):pitch}
 }
 if(r.reverse?r.s<.001:r.s>=end-.001){
  if(!r.reverse)foot.back={side:r.side,s:r.s,reverse:true,rift:r.rift};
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
 const location=world.zone(foot);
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
 $('guide').textContent=route?(route.paused?'继续走':'暂停'):foot?.back?'原路返回':focus==='rift'?'走到断桥':focus==='garden'?'走左桥':'走右桥';
 $('guide').title=route?'暂停或继续引导':foot?.back?'沿来路折返':focus==='rift'?'经右门、环廊走到南侧断口':focus==='garden'?'从三门庭穿左门过白玉桥':'从三门庭穿右门过石桥至旋梯';
 $('caption').textContent=walking?'WASD 移动 · 滚轮变焦 · Esc 返回':focus==='rift'?'南北两段断开 · 沿环廊可到另一端':'拖动环视 · 滚轮推拉 · 右键平移';
 pose();syncLens();
 for(const b of document.querySelectorAll('[data-focus],#overview,#top'))b.setAttribute('aria-pressed',String(!walking&&(b.dataset.focus||b.id)===focus));
 dirty=true;
}
function preset(id,keepLens=false){
 if(!keepLens)focal.aerial=null;
 foot=route=null;focus=id;
 const side=id==='garden'?-1:id==='museum'?1:0;
 const wide=id==='top'||id==='overview';
 Object.assign(goal,{x:side*D,z:0,tilt:id==='top'?0:wide?.24:.56,az:0,zoom:wide?1:framing()/max(side?24:21,(side?29:25)/aspect)});
 if(id==='rift')Object.assign(goal,{x:D+.45,z:0,tilt:.43,az:-.32,zoom:framing()/max(18.7,17.8/aspect)});
 view.az-=2*PI*Math.round(view.az/(2*PI));
 controls();
}
function enter(guided){
 const side=focus==='garden'?-1:1,wing=focus==='garden'||focus==='museum';
 foot={x:guided?side*begin:wing?side*13.3:0,z:guided||wing?0:8.2,h:0,eye:0,yaw:guided||wing?side*PI/2:0,pitch:side<0?.078:-.09};
 if(!guided&&focus==='rift')Object.assign(foot,{x:D+span.axis,z:5.82,yaw:0,pitch:-.43});
 route=guided?{side,s:0,paused:false,looking:false,rift:focus==='rift'}:null;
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
 else if(foot)preset(focus,true);
 else enter(false);
};
for(const b of document.querySelectorAll('[data-focus],#overview,#top,#reset'))b.onclick=()=>preset(b.dataset.focus||(b.id==='reset'?'court':b.id));
function zoom(factor){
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
  const params=new URLSearchParams({v:'20270102-r27'});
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
$('quality').onchange=()=>{configureLighting();resize()};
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
  else if(foot)preset(focus,true);
 }
 if(e.code==='KeyB')e.preventDefault();
 const id=({KeyB:'clay',KeyF:'full',KeyH:'cast',KeyC:'clean',Digit0:'reset',Equal:'plus',Minus:'minus',NumpadAdd:'plus',NumpadSubtract:'minus'})[e.code];
 if(id)$(id).click();
 if(['1','2','3','4','5'].includes(e.key))preset(['garden','court','museum','rift','top'][+e.key-1]);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('resize',()=>{
 if(lensView!=='showcase'){pendingSize=true;return}
 resize();pose();syncLens();
 if(!foot&&!['overview','top'].includes(focus))preset(focus,true);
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
  for(const key in view){
   const delta=goal[key]-view[key];
   if(delta===0)continue;
   view[key]+=abs(delta)<.00045?delta:delta*(1-Math.exp(-11*dt));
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
const arrival=query.get('walk');
if(['right','left','rift'].includes(arrival)){
 focus={right:'museum',left:'garden',rift:'rift'}[arrival];enter(true);
}else{
 const wanted=query.get('view');
 preset(['court','garden','museum','overview','top','rift'].includes(wanted)?wanted:'court');
 Object.assign(view,goal);
}
$('snap').onclick=()=>{
 draw(performance.now()/1000);
 canvas.toBlob(blob=>{
  if(!blob)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='万界骰庭-'+focus+'.png';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 });
};
draw();
waiting=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
$('feedback').hidden=true;
frameRequest=requestAnimationFrame(frame);
