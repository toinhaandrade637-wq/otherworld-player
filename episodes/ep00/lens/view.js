import * as T from 'three';
import {buildStage,dieZ} from './stage.js?v=r19';
import {names,seatCenters,seatDepths,eyesAt} from './roles.js?v=r19';
import {film} from './film.js';
const $=id=>document.getElementById(id),deg=Math.PI/180,V=(...v)=>new T.Vector3(...v);
const {clamp}=T.MathUtils,params=new URLSearchParams(location.search);
const inStudio=parent!==self&&window.name==='ep00-lens';
let resting=false,confirmShow=false,lastSync='';
const notifyParent=action=>{
 if(inStudio)parent.postMessage({type:'ep00:lens:'+action,white:state.white,pure:state.mode===0},'*')
};
if(inStudio&&window.__lensInit){
 params.set('pureScene',window.__lensInit.pure?'1':'0');
 params.set('white',window.__lensInit.white?'1':'0');
}
const canvas=$('view'),renderer=new T.WebGLRenderer({canvas,preserveDrawingBuffer:true,powerPreference:'high-performance'}),gl=renderer.getContext();
const camera=new T.PerspectiveCamera(58,16/9,.014,50),render=film(renderer);
const ext=gl.getExtension('WEBGL_debug_renderer_info');
const cpu=!ext||/swiftshader|llvmpipe|software|lavapipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
const shots=[
 ['骰尖仰拍',18,[-.003,.905,1.336],null,16,[13.55,4.35],.602],
 ['三门庭全景',14,[0,1.66,4.99],[0,2.26,-1.4],0],
 ['长桌俯拍',24,[1.54,2.51,2.74],[0,.94,-.22],-4],
 ['六席对望',28,[0,1.12,1.995],[0,1.054,-.65],0],
 ['左席近景',50,[1.62,2.03,.788],[-.697,1.118,-.116],2],
 ['右席近景',50,[-1.76,2.11,.74],[.63,1.13,-.025],-3],
 ['主位视线',100,[-.16,1.275,1.62],[0,1.361,-.913],0],
 ['名册与红笔',75,[-.012,2.10,.238],[0,.81,-.957],180],
 ['八卦骰特写',85,[.49,1.155,1.79],[0,.853,dieZ],0],
 ['卦面微距',135,[-.728,1.434,1.715],[-.013,.86,.751],-6]
];
// Aim the portrait lenses at the same seated figures used in the wide view.
for(const [id,yaw,rise] of [[1,-10,-.025],[0,-26,-.036],[2,-35,.01],[6,0,-.188],[3,38,.012],[4,35,.04],[5,55,.181]]){
 const [x,y,z]=eyesAt[id],side=id<3?-1:id<6?1:0;
 const face=V(side?side*(.742+seatDepths[id]-z):x,y-(id===5?.157:id===6?.018:.034),seatCenters[id]+(side?side*x:z));
 // Leave room for the crossed arms below Ji Heng’s lifted head.
 if(id===5)face.x+=.026;
 const dir=V(side?-side*Math.cos(yaw*deg):0,rise,side?side*Math.sin(yaw*deg):1);
 shots.push([names[id],85,face.clone().addScaledVector(dir,id===5?2.92:id===6?1.54:1.53).toArray(),face.toArray(),0]);
}
shots.push(['七人平视',35,[0,1.047,2.515],[0,1.146,-.431],0]);
// Center on the seven shoulders, clear of the hanging loops at the south end.
shots.push(['七人正俯视',35,[0,6.18,-.355],[0,1.04,-.355],0]);
shots.push(['纪衡侧后',65,[2.625,1.605,3.236],[.777,.91,.52],0]);
const lenses=[14,18,24,28,35,50,65,85,100,135],state={mm:18,roll:13,ev:0,distance:.62,stop:0,quality:'auto',mode:7,light:'soft',white:false,gi:true,aspect:16/9,shot:0};
let saved=null,stage,started=false,complete=false,frameId=0,queued=false,fast=false,lock=null,delayed=null,tipTime,previousMode=7;
const pivot=V(0,1,0);
const recKey='ep00-lens-favorite-r14';
try{saved=JSON.parse(localStorage.getItem(recKey));if(!Array.isArray(saved?.position)||!Array.isArray(saved?.q)||!Array.isArray(saved?.target))saved=null}catch{}
function notice(s){const b=$('notice');b.textContent=s;b.hidden=false;clearTimeout(tipTime);tipTime=setTimeout(()=>b.hidden=true,2150)}
function fillShots(){
 const sections=['场景与道具','人物近景','比例复核'].map(label=>Object.assign(document.createElement('optgroup'),{label}));
 shots.forEach(([name],i)=>sections[i>=17?2:Number(i>=10)].append(new Option(name,i)));
 $('shotSelect').replaceChildren(...sections);
 if(saved)$('shotSelect').add(new Option('我的机位',shots.length));
}
fillShots();
for(const f of lenses){
 const b=document.createElement('button');b.textContent=f;b.title=f+' mm · '+(f<=18?'超广角':f<=35?'广角':f<=50?'标准':'中长焦');
 b.setAttribute('aria-label',b.title);b.onclick=()=>setMM(f);$('stops').append(b)
}
function sync(){
 const i=state.shot;
 $('seq').textContent=i===shots.length?'★':('0'+(i+1)).slice(-2);
 $('shotSelect').value=i;
 $('mm').textContent=$('lens').value=state.mm;
 $('lensOut').textContent=state.mm+' mm';$('roll').value=state.roll;$('rollOut').textContent=state.roll+'°';
 $('ev').value=state.ev;$('evOut').textContent=state.ev.toFixed(1)+' EV';
 $('distance').value=state.distance;$('distOut').textContent=state.distance.toFixed(2)+' m';
 $('stop').value=state.stop;$('light').value=state.light;$('actor').value=state.mode;$('aspect').value=state.aspect;$('quality').value=state.quality;
 $('gi').setAttribute('aria-pressed',state.gi);
 for(const b of $('stops').children)b.setAttribute('aria-pressed',Number(b.textContent)===state.mm);
 $('white').setAttribute('aria-pressed',state.white);
 const sig=String(state.white)+'_'+state.mode;
 if(complete&&!resting&&sig!==lastSync){lastSync=sig;notifyParent('change')}
 $('back').href='./showcase.html?v=r19'+(state.white?'&white=1':'')+(state.mode===0?'&pureScene=1':'');
}
function fit(){
 const w=$('frame').clientWidth,h=$('frame').clientHeight,a=state.aspect;
 const width=Math.min(w,h*a);
 $('gate').style.cssText='width:'+width+'px;height:'+(width/a)+'px';
}
function project(){
 camera.aspect=state.aspect;camera.fov=2*Math.atan(18/camera.aspect/state.mm)/deg;
 camera.clearViewOffset();
 // Keep the die inside the wide gate without changing lens or perspective.
 if(state.shot===0&&state.aspect>2)camera.setViewOffset(2390,1000,0,118,2390,1000);
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
function size(quick=false){
 const a=state.aspect,w=$('gate').clientWidth,h=$('gate').clientHeight;
 let l={auto:Math.min(Math.round(Math.max(w,h)*Math.max(1,devicePixelRatio)),cpu?1536:2400),low:Math.min(Math.max(w,h),1024),hd:1920,uhd:3840}[state.quality];
 if(quick)l=Math.min(l,cpu?580:1040);
 l=clamp(Math.round(l),320,Math.min(4096,renderer.capabilities.maxTextureSize));
 return a<1?[Math.round(l*a),l]:[l,Math.round(l/a)];
}
let lastFrame='';
function draw(quick){
 if(!started)return;
 project();const [w,h]=size(quick);
 const stamp=JSON.stringify([state,w,h,quick,camera.position.toArray(),camera.quaternion.toArray()]);
 if(stamp===lastFrame)return;
 lastFrame=stamp;
 render(stage.scene,camera,state,w,h,quick);
 $('pixels').textContent=w+' × '+h;
 frameId++;
}
function process(){
 queued=false;
 if(lock){
  if(gl.clientWaitSync(lock,0,0)===gl.TIMEOUT_EXPIRED){schedule();return}
  gl.deleteSync(lock);lock=null;
 }
 if(!started||document.hidden||!complete||resting)return;
 draw(fast);if(confirmShow){confirmShow=false;notifyParent('shown')}lock=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
}
function schedule(){if(!queued&&complete&&started&&!resting){queued=true;requestAnimationFrame(process)}}
function update(interactive=false){
 fast=interactive;
 if(delayed)clearTimeout(delayed);
 if(interactive)delayed=setTimeout(()=>{fast=false;schedule()},180);
 sync();project();schedule();
}
function setMM(f,quick=false){if(!Number.isFinite(f))return;state.mm=clamp(Math.round(f),12,135);update(quick)}
function changeRoll(roll){camera.rotateZ(deg*(roll-state.roll));state.roll=roll;update(true)}
function people(n){if(![0,6,7].includes(n))return;if(n)previousMode=n;state.mode=n;stage.people(n);update()}
function choose(i){
 if(i===shots.length&&saved){
  const keep=state.quality;
  Object.assign(state,saved.state,{shot:i,quality:keep});
  camera.position.fromArray(saved.position);camera.quaternion.fromArray(saved.q);pivot.fromArray(saved.target);
  if(state.mode)previousMode=state.mode;stage.people(state.mode);stage.light(state.light,state.gi,state.white);fit();update();return;
 }
 if(!shots[i])return;
 const [name,mm,p,look,roll,angles,focus]=shots[i];
 if(complete&&i>=10&&i<17){
  if(!state.mode)notice('当前是纯场景，按 H 显示人物');
  else if(state.mode===6&&i===13)notice('选择「六席与主位」可显示主位人物');
 }
 camera.position.fromArray(p);camera.up.set(0,1,0);
 if(look){pivot.fromArray(look);
  // At the zenith a world-up lookAt is singular. Keep north at the top.
  if(p[0]===look[0]&&p[2]===look[2]&&p[1]>look[1])camera.rotation.set(-Math.PI/2,0,0,'YXZ');
  else camera.lookAt(pivot);
  camera.rotateZ(roll*deg)}
 else{
  camera.rotation.set(angles[0]*deg,angles[1]*deg,roll*deg,'YXZ');
  pivot.copy(camera.position).addScaledVector(camera.getWorldDirection(V()),1.52)
 }
 Object.assign(state,{shot:i,mm,baseRoll:roll===180?180:0,roll:roll===180?0:roll,distance:focus||pivot.distanceTo(camera.position)});
 update();
}
function reset(){state.ev=state.stop=0;choose(state.shot)}
function step(d){const n=shots.length+Number(!!saved);choose((state.shot+d+n)%n)}
function snapshot(){
 return {state:{...state},position:camera.position.toArray(),q:camera.quaternion.toArray(),target:pivot.toArray(),fov:camera.fov,frame:frameId,width:canvas.width,height:canvas.height,prop:stage?.die?.userData,finish:stage?.finish,ready:complete}
}
function originValid(pos){
 return pos.y>.09&&pos.y<6.75&&Math.hypot(pos.x,pos.z-.49)<5.22&&!(Math.abs(pos.x)<.77&&pos.z>-1.25&&pos.z<4.2&&pos.y<.79);
}
function move(shift){
 const p=camera.position.clone().add(shift);
 if(!originValid(p))return;
 camera.position.copy(p);pivot.add(shift);update(true);
}
function orbit(dx,dy){
 const v=camera.position.clone().sub(pivot),s=new T.Spherical().setFromVector3(v);
 s.theta-=dx*.005;s.phi=clamp(s.phi-dy*.005,.045,Math.PI-.045);
 const p=V().setFromSpherical(s).add(pivot);
 if(!originValid(p))return;
 camera.position.copy(p);camera.lookAt(pivot);camera.rotateZ((state.roll+(state.baseRoll||0))*deg);update(true)
}
function pan(dx,dy){
 const m=2*camera.position.distanceTo(pivot)*Math.tan(camera.fov*deg*.5)/canvas.clientHeight;
 move(V(-dx*m,dy*m,0).applyQuaternion(camera.quaternion))
}
function dolly(amount){
 const dir=camera.getWorldDirection(V()),old=camera.position.distanceTo(pivot);
 const d=Math.min(old-.105,amount*old);
 const pos=camera.position.clone().addScaledVector(dir,d);
 if(!originValid(pos))return;
 camera.position.copy(pos);state.distance=clamp(state.distance-d,.08,20);update(true);
}
const pointer=new Map();let gesture=null;
const separation=()=>{const [a,b]=pointer.values();return Math.hypot(a.x-b.x,a.y-b.y)};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
 pointer.set(e.pointerId,{x:e.clientX,y:e.clientY});
 gesture={pan:e.button===2||e.shiftKey,moved:false,x:e.clientX,y:e.clientY};
 if(pointer.size===2)gesture={span:separation(),mm:state.mm,moved:true};
};
canvas.onpointermove=e=>{
 const prev=pointer.get(e.pointerId);if(!prev||!gesture)return;
 const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
 if(pointer.size===1&&!gesture.moved&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<3)return;
 gesture.moved=true;pointer.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointer.size===2){setMM(gesture.mm*separation()/Math.max(gesture.span,1),true);return}
 if(pointer.size===1)(gesture.pan?pan:orbit)(dx,dy)
};
canvas.onpointerup=e=>{
 if(!gesture?.moved&&document.body.classList.contains('clean'))clean();
 pointer.delete(e.pointerId);if(!pointer.size)gesture=null
};
canvas.onpointercancel=()=>{pointer.clear();gesture=null};
canvas.onwheel=e=>{e.preventDefault();const k=clamp(e.deltaY*(e.deltaMode===1?16:1),-185,185);if(e.shiftKey)dolly(-k*.001);else setMM(state.mm-Math.sign(k)*Math.max(1,Math.abs(k)*.001*state.mm),true)};
canvas.ondblclick=e=>{
 const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
 ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
 const hit=ray.intersectObjects(stage.scene.children,true).find(h=>{
  if(!h.object.isMesh||h.object.material.transparent)return false;
  for(let o=h.object;o;o=o.parent)if(!o.visible)return false;
  return true;
 });
 if(!hit||!complete)return;
 state.distance=clamp(-hit.point.clone().applyMatrix4(camera.matrixWorldInverse).z,.08,20);
 if(!state.stop)state.stop=5.6;update();notice('对焦  '+state.distance.toFixed(2)+' m  ·  f/'+state.stop);
};
function panel(on=$('panel').hidden){$('panel').hidden=!on;$('settings').setAttribute('aria-expanded',on)}
function clean(){panel(false);document.body.classList.toggle('clean');fit();update()}
function grid(){$('grid').hidden=!$('grid').hidden;$('guides').setAttribute('aria-pressed',!$('grid').hidden)}
function full(){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>notice('此窗口不支持全屏'))}
if(!document.fullscreenEnabled)$('full').hidden=true;
function capture(){
 if(!complete)return;
 $('save').disabled=true;fast=false;draw(false);
 const title='万界骰庭_'+(state.white?'白模_':'实景_')+$('light').selectedOptions[0].text+'_'+$('seq').textContent+'_'+state.mm+'mm_'+canvas.width+'x'+canvas.height+'.png';
 canvas.toBlob(blob=>{
  $('save').disabled=false;
  if(!blob){notice('截帧生成失败，请降低画质重试');return}
  const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=title;a.click();setTimeout(()=>URL.revokeObjectURL(u),15000);
 },'image/png')
}
$('save').onclick=capture;$('clean').onclick=clean;$('guides').onclick=grid;$('full').onclick=full;
$('settings').onclick=$('lensNumber').onclick=()=>panel();
$('close').onclick=()=>panel(false);$('prev').onclick=()=>step(-1);$('nextBtn').onclick=()=>step(1);
$('reset').onclick=$('home').onclick=reset;
$('shotSelect').onchange=e=>choose(+e.target.value);$('actor').onchange=e=>people(+e.target.value);
$('quality').onchange=e=>{state.quality=e.target.value;update()};
function lighting(){
 stage.light(state.light,state.gi,state.white);update()
}
function setWhiteModel(on){
 state.white=!!on;
 lighting();
 return state.white
}
$('white').onclick=()=>setWhiteModel(!state.white);
$('light').onchange=e=>{state.light=e.target.value;lighting()};
$('gi').onclick=()=>{state.gi=!state.gi;stage.light(state.light,state.gi,state.white);update()};
$('lens').oninput=e=>setMM(+e.target.value,true);$('roll').oninput=e=>changeRoll(+e.target.value);
for(const key of ['ev','distance','stop','aspect'])$(key).oninput=e=>{state[key]=+e.target.value;if(key==='aspect')fit();update(key==='ev'||key==='distance')};
$('remember').onclick=()=>{
 saved=snapshot();fillShots();sync();
 try{localStorage.setItem(recKey,JSON.stringify(saved));notice('已保存到机位列表 · 我的机位')}catch{notice('本次打开期间可从机位列表恢复')}
 panel(false)
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#panel,#settings,#lensNumber'))panel(false)});
addEventListener('keydown',e=>{
 if(/INPUT|SELECT/.test(e.target.tagName)&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Enter',' '].includes(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key.toLowerCase();
 if(e.key==='Escape'){
  if(document.body.classList.contains('clean'))clean();
  else if(!$('panel').hidden)panel(false);
  else if(!document.fullscreenElement)notifyParent('close');
  return
 }
 if(/^[0-9]$/.test(k))choose((Number(k)+9)%10);
 else if(k==='arrowleft')step(-1);else if(k==='arrowright')step(1);
 else if(k==='['||k===']')setMM(state.mm+(k===']'?1:-1),true);
 else if(k==='b'){if(!e.repeat)setWhiteModel(!state.white)}else if(k==='h')people(state.mode?0:previousMode);else if(k==='t')grid();else if(k==='g')$('gi').click();
 else if(k==='c')clean();else if(k==='s')capture();else if(k==='r')reset();else if(k==='f'&&document.fullscreenEnabled)full();
 else return;
 e.preventDefault()
});
function resize(){if(!resting){fit();update()}}
if(inStudio){
 $('brand').target='_top';
 $('back').onclick=e=>{e.preventDefault();notifyParent('close')};
 addEventListener('message',e=>{
  if(e.source!==parent||!e.data)return;
  if(e.data.type==='ep00:lens:hide'){
   resting=true;panel(false);clearTimeout(delayed);pointer.clear();gesture=null;
   return
  }
  if(e.data.type!=='ep00:lens:show')return;
  resting=true;
  if(!!e.data.white!==state.white)setWhiteModel(e.data.white);
  if(!!e.data.pure!==(state.mode===0))people(e.data.pure?0:previousMode);
  resting=false;confirmShow=true;resize();
 });
}
new ResizeObserver(resize).observe($('frame'));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resize()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();started=complete=false;window.failLens(Error('WebGL context lost'))});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
stage=buildStage(renderer);
if(matchMedia('(max-aspect-ratio: 4/5)').matches)state.aspect=1;
if(['low','auto','hd','uhd'].includes(params.get('quality')))state.quality=params.get('quality');
if(params.get('light')==='side')state.light='side';
setWhiteModel(params.get('white')==='1');
fit();choose(clamp(Math.trunc(Number(params.get('cam'))||1),1,shots.length)-1);
people(params.get('pureScene')==='1'?0:params.get('cast')==='6'?6:7);
if(+params.get('mm'))setMM(+params.get('mm'));
started=true;
window.__WORLD__={setPureScene:on=>people(on?0:previousMode),getPureScene:()=>state.mode===0,getLight:()=>state.light,getWhiteModel:()=>state.white,setWhiteModel,getLens:()=>state.mm,setFocalLength:setMM,setCamera:i=>choose(Number(i)-1),inspect:snapshot,capture};
$('load').querySelector('span').textContent='正在载入原版八卦骰…';
stage.ready.then(()=>{
 complete=true;$('save').disabled=false;draw(false);$('load').hidden=true;lastSync=String(state.white)+'_'+state.mode;notifyParent('ready');
}).catch(window.failLens);
