import {survey} from './plan.js';
import {K,batch} from './kit.js';
import {stage} from './light.js';
import {finish,polish} from './finish.js';
import {readyArt} from './doors.js';
import {side,world,local,sector,support,travel,tours,audit} from './walk.js';
import {approaches,originalDie} from './props.js';
import {OrbitControls} from '../../assets/props/vendor/three-r170/controls/OrbitControls.js';
import {build as court} from './court.js';
import {build as garden} from './garden.js';
import {build as museum} from './museum.js';
const T=K.T,$=id=>document.getElementById(id),canvas=$('view'),params=new URLSearchParams(location.search);
K.eco=params.has('eco')||matchMedia('(max-width:700px)').matches;
const {scene,camera,renderer,light,resize,exposure}=stage(canvas);
const paint=finish(renderer,scene,camera,K),controls=new OrbitControls(camera,canvas);
controls.minDistance=.19;controls.maxDistance=55;controls.zoomSpeed=.7;controls.rotateSpeed=.47;
const rooms={},labels={court:'万界骰庭',garden:'万象花园',museum:'地狱遗失博物馆'},shots=[];
let active='court',area='court',mode='orbit',modified=false,dirty=true,isReady=false;
const V=p=>new T.Vector3(...p),clamp=(v,a,b)=>Math.min(Math.max(v,a),b);
const gray=new T.MeshStandardMaterial({color:0xaaa49b,roughness:.79,side:T.DoubleSide});
let noteTime;
function notify(message,ms=3200){
 clearTimeout(noteTime);$('note').textContent=message;$('note').hidden=false;
 noteTime=setTimeout(()=>$('note').hidden=true,ms);
}
for(const [id,build] of Object.entries({court,garden,museum})){
 const r=rooms[id]=build(K);r.lamps=batch(r.root);
 r.root.rotation.y=-side[id]*Math.PI/2;r.root.position.x=side[id]*11;r.root.name=labels[id];
 scene.add(r.root);r.root.updateMatrixWorld(true);
 for(const [key,label,pos,look,fov] of r.shots)shots.push({key,label,pos:world(id,pos),look:world(id,look),fov,id});
}
const hall=rooms.court,reflection=polish(hall.root,K),landings=approaches(K,hall.root);
// Keep the backs of the two working doors visible from their respective halls.
const portals=['garden','museum'].map(id=>{const g=hall.root.getObjectByName('portal-'+id);scene.attach(g);return {id,g}});
const helpers=[];
scene.traverse(o=>{if(o.visible&&(o.isSprite||o.isPoints||o.material?.transparent&&!o.material?.depthWrite))helpers.push(o)});
const guides=tours(rooms),open={garden:0,museum:0,main:0},want={...open},keys=new Set();
const waitForArt=readyArt().catch(e=>notify(e.message+'，请重载场景',9000));
const smooth=x=>x*x*(3-2*x);
let subject=0,chair=0,slots=0,grade=1,die=null,diePending=false,feet=[0,0,5],eye=1.63;
let yaw=0,pitch=0,path=null,metres=0,dir=1,pace=1,pause=false,time=0,prev=0,lastDraw=-1,drag=null;
const drawPlan=survey(rooms,$('plan'));
let planOpen=false;
function togglePlan(){planOpen=!planOpen;sync()}
$('planToggle').onclick=$('plan').onclick=togglePlan;
const stateZone=()=>{const [x,y,z]=local(area,feet);return rooms[area].zone(x,z,y)};
const current=()=>shots.find(s=>s.key===active);
function focus(){window.focus();canvas.focus({preventScroll:true})}
function sync(){
 const t=mode==='tour',w=mode==='walk';
 $('plan').hidden=mode==='orbit'||!planOpen;$('planToggle').setAttribute('aria-pressed',String(planOpen));
 $('tray').hidden=mode==='orbit';$('pad').hidden=!w||!matchMedia('(pointer:coarse)').matches;
 for(const id of ['pause','seek','pace','reverse','meter','take'])$(id).hidden=!t;
 $('walk').textContent=w?'退出步行':'步行';$('help').hidden=t;
 $('route').value=t?String(path.id):'';$('shot').value=active;controls.enabled=mode==='orbit';
 $('pause').textContent=pause?'继续':'暂停';$('pace').textContent=pace+'×';
 if(t||w)$('where').textContent=stateZone();
 dirty=true;
}
function show(id,instant=true){
 const shot=shots.find(s=>s.key===id);if(!shot)return false;
 active=id;area=shot.id;mode='orbit';keys.clear();drag=null;pause=false;path=null;
 for(const d of ['garden','museum','main']){
  want[d]=0;if(instant){open[d]=0;hall.doors[d](0)}
 }
 camera.position.set(...shot.pos);controls.target.set(...shot.look);camera.fov=shotFov(shot);
 camera.updateProjectionMatrix();controls.update();modified=false;
 renderer.shadowMap.needsUpdate=true;sync();return true;
}
function shotFov(shot){
 if(shot.key==='court')return clamp(Math.atan(1.348/camera.aspect)*360/Math.PI,51,99);
 return camera.aspect<1.18?Math.min(98,shot.fov*1.29):shot.fov
}
function layout(){
 resize();camera.fov=mode==='orbit'?shotFov(current()):camera.aspect<1?82:66;
 camera.updateProjectionMatrix();dirty=true;
}
function togglePortal(id){
 if(mode!=='orbit')return false;
 const target=id==='garden'?'cGarden':id==='museum'?'cMuseum':'cMain';
 if(active!==target)show(target);
 want[id]=1-want[id];dirty=true;return true;
}
function autoDoors(snap=false){
 const [x,,z]=feet;
 for(const id of ['garden','museum']){
  const d=side[id]*x-11;
  if(d>=-4.2&&d<=6.3&&Math.abs(z)<3.5)want[id]=1;
  else if(d< -5||d>7||Math.abs(z)>4.5)want[id]=0;
  if(snap){renderer.shadowMap.needsUpdate=true;open[id]=want[id];hall.doors[id](open[id])}
 }
}
function updateRig(dt){
 for(const k of Object.keys(open)){
  const f=open[k],v=want[k];
  if(f===v)continue;
  open[k]=f+clamp(v-f,-dt*(k==='main'?.48:1.22),dt*(k==='main'?.48:1.22));
  hall.doors[k](smooth(open[k]));dirty=true;
  if(open[k]===v)renderer.shadowMap.needsUpdate=true;
 }
 if(chair!==subject){chair+=clamp(subject-chair,-dt*1.6,dt*1.6);hall.seats(smooth(chair));dirty=true;if(subject===chair)renderer.shadowMap.needsUpdate=true}
}
function manual(reset=false){
 if(mode==='walk')return show(active);
 if(chair!==subject){chair=subject;hall.seats(chair);renderer.shadowMap.needsUpdate=true}
 if(mode==='orbit'||reset){
  const [x,y,z]=camera.position.toArray();
  let h=support(rooms,x,y-1.63,z);
  const aim=camera.getWorldDirection(new T.Vector3());
  if(sector(x)===area&&h!==null)feet=[x,h,z];
  else{
   let best=Infinity,found=null;
   for(const route of guides)for(const q of route.points){
    if(sector(q[0])!==area)continue;
    const score=(q[0]-x)**2+(q[2]-z)**2+2.3*(q[1]+1.63-y)**2;
    if(score<best){found=q;best=score}
   }
   if(!found)return false;
   feet=found.slice();aim.copy(controls.target).sub(V(feet)).sub(new T.Vector3(0,1.63,0)).normalize();
   if(best>3)notify('已移到这个机位附近的可行走地面')
  }
  yaw=Math.atan2(-aim.x,-aim.z);pitch=clamp(Math.asin(aim.y),-.65,.52);
 }else{
  const aim=camera.getWorldDirection(new T.Vector3());yaw=Math.atan2(-aim.x,-aim.z);pitch=Math.asin(aim.y);
 }
 mode='walk';area=sector(feet[0]);path=null;want.main=0;eye=feet[1]+1.63;autoDoors(true);keys.clear();layout();sync();focus();return true;
}
function walk(dt){
 const down=(a,b)=>+(keys.has(a)||keys.has(b));
 const forward=down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),strafe=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
 const speed=dt*(keys.has('ShiftLeft')?3.55:1.85)/Math.max(1,Math.hypot(forward,strafe));
 autoDoors();
 const dx=(Math.cos(yaw)*strafe-Math.sin(yaw)*forward)*speed,dz=(-Math.sin(yaw)*strafe-Math.cos(yaw)*forward)*speed;
 const next=travel(rooms,feet,dx,dz,open);
 eye+=(next[1]+1.63-eye)*(1-Math.exp(-dt*13));
 if(forward||strafe||Math.abs(eye-next[1]-1.63)>.001)dirty=true;
 feet=next;area=sector(feet[0]);camera.position.set(feet[0],eye,feet[2]);camera.rotation.set(pitch,yaw,0,'YXZ');
}
function tourPose(snap=false){
 feet=path.at(metres);area=sector(feet[0]);autoDoors(snap);
 const a=path.at(metres-dir*.95),b=path.at(metres+dir*2.02),next=path.at(metres+dir*.25),last=path.at(metres-dir*.25);
 const y=1.63+.5*feet[1]+.25*(last[1]+next[1]);camera.position.set(feet[0],y,feet[2]);
 const x=b[0]-a[0],z=b[2]-a[2],d=Math.hypot(x,z)||1;
 const lift=area==='museum'&&stateZone().includes('钟表')?.21:area==='garden'&&stateZone().includes('白玉')?.1:-.065;
 camera.lookAt(feet[0]+x,y+.65*(b[1]-a[1])+d*lift,feet[2]+z);
 $('seek').value=Math.round(1000*metres/path.length);$('meter').textContent=Math.round(metres)+' / '+Math.round(path.length)+' m';dirty=true;
}
function start(id){
 if(!guides[id])return false;
 path=guides[id];metres=0;dir=1;pause=false;mode='tour';want.main=0;keys.clear();tourPose(true);layout();sync();focus();return true;
}
function tick(now){
 const dt=Math.min(.1,(now-prev)*.001)||.001;prev=now;time+=dt;
 if(mode==='tour'&&!pause){
  autoDoors();
  const portal=feet[0]<0?'garden':'museum';
  if(Math.abs(Math.abs(feet[0])-11)>.95||open[portal]>.997)metres=clamp(metres+dt*dir*pace*1.85,0,path.length);
  tourPose();
  if((dir>0&&metres===path.length)||(dir<0&&!metres)){pause=true;sync();notify('已抵达 · 可折返或接手步行')}
 }else if(mode==='walk')walk(dt);
 updateRig(dt);
 if(mode!=='orbit')$('where').textContent=stateZone();
 if(dirty||((area!=='court'||die?.visible)&&now-lastDraw>(K.eco?65:35))){render();lastDraw=now}
 requestAnimationFrame(tick);
}
function render(){
 const [x,y,z]=camera.position.toArray();
 for(const [id,r] of Object.entries(rooms)){
  r.root.visible=id===area||(id==='court'?open[area]>.001||Math.abs(x)<18&&Math.abs(z)<8:open[id]>.001&&area==='court');
  if(r.root.visible)r.tick?.(time,.03,V(local(id,[x,y,z])));
 }
 for(const {id,g} of portals)g.visible=area==='court'||id===area;
 if(die?.visible)die.rotation.y=time*.35;
 reflection.visible=area==='court'&&!K.eco&&!scene.overrideMaterial&&z<24.1&&y>.03;
 if(!$('plan').hidden)drawPlan(feet,camera.getWorldDirection(new T.Vector3()),path,metres,chair);
 camera.updateMatrixWorld();light(rooms[area],area);paint(area,mode==='orbit'&&active==='court'&&camera.aspect>1.26);dirty=false
}
async function toggleDie(){
 if(diePending)return false;
 if(area!=='court'||mode!=='orbit')show('court');
 if(die){die.visible=!die.visible;dirty=true;return true}
 diePending=true;notify('正在读取公共道具 · 八卦骰',12000);
 try{die=await originalDie(hall.root);dirty=true;notify('原版八卦骰 · 对顶 3.2 米');return true}
 catch(e){notify(e.message);return false}
 finally{diePending=false}
}
function invoke(id,value){
 const [type,name]=id.split(':');
 if(type==='tour')return start(Number(name));
 if(type==='door')return togglePortal(name);
 if(type==='light'){grade=Number(name);exposure(grade);dirty=true;return true}
 switch(id){
  case 'space:walk':return manual();
  case 'space:die':return toggleDie();
  case 'space:land':if(area!=='court'||mode!=='orbit')show('cHigh');landings.visible=!landings.visible;break;
  case 'space:seats':if(mode!=='orbit')return false;if(area!=='court')show('cHigh');subject=1-subject;break;
  case 'space:slots':slots=clamp(Math.round(Number(value)||0),0,7);if(active!=='cMain'||mode!=='orbit')show('cMain');hall.doors.slots(slots);break;
  case 'settings:gray':scene.overrideMaterial=scene.overrideMaterial?null:gray;for(const o of helpers)o.visible=!scene.overrideMaterial;renderer.shadowMap.needsUpdate=true;break;
  case 'settings:eco':K.eco=!K.eco;layout();break;
  case 'settings:reset':return show(active);
  case 'settings:entry':return show('court');
  default:return false;
 }
 dirty=true;return true
}
function snapshot(){
 const button=(id,label,active=false,disabled=false)=>({id,label,active,disabled,type:'button'});
 const cameras=shots.map(s=>({id:s.key,label:s.label,active:s.key===active,group:labels[s.id],thumb:'episodes/ep00/stills/'+s.key+'.webp'}));
 return {cameras,activeCamera:active,cameraModified:modified,nativePanel:{available:false,open:false},
  readout:{canFreeWalk:true,walking:mode!=='orbit',freeWalking:mode==='walk',walkLocation:mode==='walk'?stateZone():'',touring:mode==='tour'},
  groups:[
   {id:'route',label:'连续步行 · 可中途折返',items:guides.map(p=>button('tour:'+p.id,p.name+' · '+Math.round(p.length)+' m',p===path))},
   {id:'space',label:'三门庭 · 陈设与机构',items:[
    ...['garden','museum','main'].map((k,i)=>button('door:'+k,['左门 · 花园','右门 · 博物馆','正门 · 试开'][i],!!want[k],mode!=='orbit')),
    button('space:seats','六椅后拉 65 厘米',!!subject,mode!=='orbit'),
    button('space:land','六路落点与 1.64 米视高',landings.visible),
    button('space:die',diePending?'载入原版骰…':'悬空八卦骰',!!die?.visible,diePending),
    {id:'space:slots',type:'range',min:0,max:7,step:1,value:slots,label:'门楣试灯 · '+slots+' / 7'},
    {type:'info',label:'开门与试灯供勘景。七槽初始全暗，试灯不改变比赛进度。'}]},
   {id:'light',label:'光照',items:[[1,'实景'],[.73,'低照'],[1.43,'提亮']].map(([n,s])=>button('light:'+n,s,n===grade))},
   {id:'settings',label:'构图与材质',items:[button('settings:reset','复位当前机位'),button('settings:entry','回三门庭'),button('settings:gray','灰模对照',!!scene.overrideMaterial),button('settings:eco','兼容画质',K.eco)]}
  ]};
}
const capture=()=>{render();return canvas.toDataURL('image/png')};
Object.assign(window,{EP00:{get ready(){return isReady},getStudioState:snapshot,setCamera:show,invoke,capture,
 inspect:()=>({active,area,mode,feet:feet.slice(),doors:{...open},chair,slots,die:!!die?.visible,zone:mode==='orbit'?current().label:stateZone(),metres,dir,pace,pause,eye:camera.position.toArray()}),
 verify:()=>{if(mode!=='orbit'||chair||subject)throw Error('请先复位桌椅');return audit(rooms,guides)}},
 __OWCapture:{kind:'ep00',ready:()=>isReady,capture}});
controls.addEventListener('change',()=>{modified=true;dirty=true});
canvas.addEventListener('pointerdown',e=>{focus();if(mode==='walk'){drag=[e.clientX,e.clientY,e.pointerId];canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener('pointermove',e=>{
 if(!drag||mode!=='walk'||e.pointerId!==drag[2])return;
 yaw-=(e.clientX-drag[0])*.004;pitch=clamp(pitch-(e.clientY-drag[1])*.004,-1.4,1.4);
 drag=[e.clientX,e.clientY,e.pointerId];dirty=true
});
canvas.addEventListener('lostpointercapture',()=>drag=null);
for(const e of ['pointerup','pointercancel'])canvas.addEventListener(e,()=>drag=null);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();notify('图形上下文已中断，请刷新场景。',60000)});
for(const b of $('pad').children){
 b.onpointerdown=e=>{keys.add(b.dataset.k);b.setPointerCapture(e.pointerId)};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.k)
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||/INPUT|SELECT/.test(e.target.tagName))return;
 if(e.key==='Escape'&&mode!=='orbit')show(active);
 if(e.code==='KeyM'&&mode!=='orbit'&&!e.repeat)togglePlan();
 if(e.code==='KeyH'&&top===self)document.body.classList.toggle('clean');
 if(e.code==='Space'&&mode==='tour'){e.preventDefault();$('pause').click();return}
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'].includes(e.code)){
  e.preventDefault();if(mode!=='walk'&&e.code!=='ShiftLeft')manual();keys.add(e.code)
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();drag=null});
window.addEventListener('resize',layout);
$('reverse').onclick=()=>{dir*=-1;pause=false;tourPose();sync()};
$('pause').onclick=()=>{if(pause&&((dir>0&&metres>=path.length)||(dir<0&&metres<=0)))dir*=-1;pause=!pause;sync()};
$('pace').onclick=()=>{pace=pace===1?2:pace===2?4:1;sync()};
$('seek').oninput=()=>{pause=true;metres=path.length*Number($('seek').value)/1000;tourPose(true);sync()};
$('end').onclick=()=>show(active);$('take').onclick=$('walk').onclick=()=>manual();
$('png').onclick=()=>{const a=document.createElement('a');a.href=capture();a.download='万界骰庭-'+current().label+'.png';a.click()};
if(top===self){
 for(const [id,label] of Object.entries(labels)){const g=document.createElement('optgroup');g.label=label;shots.filter(s=>s.id===id).forEach(s=>g.append(new Option(s.label,s.key)));$('shot').append(g)}
 for(const p of guides)$('route').add(new Option(p.name,p.id));
 $('action').add(new Option('空间与设置',''));
 for(const group of snapshot().groups.slice(1))for(const a of group.items)if(a.type==='button')$('action').add(new Option(a.label,a.id));
 for(let n=0;n<=7;n++)$('action').add(new Option('试灯 · '+n+' / 7','slots'+n));
 $('action').onchange=e=>{const k=e.target.value;if(k.startsWith('slots'))invoke('space:slots',+k.at(-1));else if(k)invoke(k);e.target.value=''};
 $('shot').onchange=e=>show(e.target.value);$('route').onchange=e=>{if(e.target.value!=='')start(+e.target.value)};
}
await waitForArt;layout();show(params.get('shot')||'court')||show('court');render();
$('load').hidden=true;$('menu').hidden=top!==self;isReady=true;
requestAnimationFrame(tick);

