import {lightweight,preferLightPass,visibleParts} from './draft.js';
import {wings,gateAt,caption,occupied,clearOfGate} from './passage.js';
import {checkBlocking,blockLens,createFigures,phase,duration} from './blocking.js';
import {survey} from './plan.js';
import {K,batch} from './kit.js';
import {stage} from './light.js';
import {finish,polish} from './finish.js';
import {readyArt,prepareRelief,reliefCount} from './doors.js';
import {side,world,local,sector,support,travel,tours,audit,framing,guidedStep,verifyView} from './walk.js';
import {approaches,originalDie} from './props.js';
import {OrbitControls} from '../../assets/props/vendor/three-r170/controls/OrbitControls.js';
import {stands,standFov} from './serpent.js?v=r29';
import {build as court} from './court.js';
import {build as garden,layout as gardenLayout} from './garden.js';
import {build as museum,layout as museumLayout} from './museum.js';
export {stands};
const standalone=!document.body.classList.contains('embed');
const startup={modules:Math.round(performance.now())};
const T=K.T,$=id=>document.getElementById(id),canvas=$('view'),params=new URLSearchParams(location.search);
K.eco=params.has('eco')||matchMedia('(max-width:700px)').matches;
// Tabs opened in the background can fetch the module graph without
// allocating a second GPU context or building geometry before first use.
if(document.hidden)await new Promise(resolve=>{
 const resume=()=>{if(!document.hidden){document.removeEventListener('visibilitychange',resume);resolve()}};
 document.addEventListener('visibilitychange',resume);
});
const {scene,camera,renderer,light,resize,exposure,lights}=stage(canvas);
// A rapid navigation can discard the frame even during the hardware probe.
let disposed=false,loopID=null,shutdown=()=>{};
function dispose(){
 if(disposed)return;
 disposed=true;
 try{shutdown()}finally{
  renderer.dispose();
  renderer.forceContextLoss();
 }
}
window.addEventListener('ep00:dispose',dispose,{once:true});
window.addEventListener('pagehide',e=>{if(!e.persisted)dispose()});
K.fast=K.compact=await preferLightPass(renderer);
function checkOpen(){if(disposed)throw new DOMException('场景已经关闭','AbortError')}
checkOpen();
startup.device=Math.round(performance.now())-startup.modules;
const simplify=lightweight(scene,renderer,lights),submit=visibleParts();
K.motionScale=1;
const paint=finish(renderer,scene,camera,K),controls=new OrbitControls(camera,canvas);
controls.minDistance=.19;controls.maxDistance=55;controls.zoomSpeed=.7;controls.rotateSpeed=.47;
const rooms={court:null,garden:gardenLayout(),museum:museumLayout()},labels={court:'万界骰庭',garden:'万象花园',museum:'地狱遗失博物馆'},shots=[];
let stand=Object.hasOwn(stands,params.get('stand'))?params.get('stand'):'table';
let active='court',area='court',mode='orbit',modified=false,dirty=true,isReady=false;
const V=p=>new T.Vector3(...p),clamp=(v,a,b)=>Math.min(Math.max(v,a),b);
const gray=new T.MeshStandardMaterial({color:0xaaa49b,roughness:.79,side:T.DoubleSide});
// The override also covers late-loaded rooms, moving figures and the public die.
// Ignore per-instance pigment, which Three would otherwise multiply into white.
const white=new T.MeshStandardMaterial({color:0xe6e6e6,roughness:.87,side:T.DoubleSide});
white.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','')};
const whiteBackdrop=new T.Color(0x424242),whiteFog=new T.FogExp2(0xa9a9a9);
const whiteLight=new T.Color(0xffffff),whiteBounce=new T.Color(0xaaaaaa);
function setSurface(material){
 scene.overrideMaterial=material;
 $('white').setAttribute('aria-pressed',String(material===white));
 renderer.shadowMap.needsUpdate=true;
}
// Keep the source rig and all material references intact between frames.
function drawSurface(draw){
 if(!scene.overrideMaterial)return draw();
 const hidden=helpers.filter(o=>o.visible);
 for(const o of hidden)o.visible=false;
 try{
  if(scene.overrideMaterial===white)drawWhite(draw);else draw();
 }finally{for(const o of hidden)o.visible=true}
}
function drawWhite(draw){
 const {background,environment,fog}=scene,restore=[];
 scene.background=whiteBackdrop;scene.environment=null;
 whiteFog.density=fog?.density||0;scene.fog=whiteFog;
 for(const o of scene.children)if(o.isLight){
  restore.push([o,o.color,o.groundColor,o.intensity]);
  o.color=whiteLight;
  if(o.isHemisphereLight){o.groundColor=whiteBounce;o.intensity+=.43}
 }
 try{draw()}finally{
  Object.assign(scene,{background,environment,fog});
  for(const [o,color,ground,intensity] of restore){
   o.color=color;o.intensity=intensity;
   if(o.isHemisphereLight)o.groundColor=ground;
  }
 }
}
let noteTime;
function notify(message,ms=3200){
 clearTimeout(noteTime);$('note').textContent=message;$('note').hidden=false;
 noteTime=setTimeout(()=>$('note').hidden=true,ms);
}
// Walk surfaces are available before geometry, water or lighting is allocated.
const builders={court,garden,museum},helpers=[];
const cameraIndex={"garden": [["gGate", "入园 · 一树三桥"], ["gTree", "蟠桃仙树"], ["gOrb", "玻璃球"], ["gGallery", "百鸟长廊"], ["gPavilion", "六角亭"], ["gFruit", "亭中果盘"], ["gDeer", "白鹿饮水"], ["gMountain", "远山瀑影"], ["gPlan", "穹顶下的园路"]], "museum": [["mClock", "钟表大厅"], ["mDial", "天文钟芯"], ["mShaft", "螺旋石阶"], ["mRail", "石阶扶手"], ["mGallery", "遗物走廊"], ["mPhone", "旧电话"], ["mTheatre", "无人剧场"], ["mBasin", "沉没展厅"]]};
function collectHelpers(root){
 root.traverse(o=>{
  if(o.visible&&(o.isSprite||o.isPoints||o.material?.transparent&&!o.material?.depthWrite)){
   helpers.push(o);
  }
 });
}
function ensureRoom(id){
 if(rooms[id]?.root)return rooms[id];
 const r=builders[id](K,batch);r.lamps??=batch(r.root);r.root.visible=false;
 rooms[id]=r;
 r.root.rotation.y=-side[id]*Math.PI/2;r.root.position.x=side[id]*11;r.root.name=labels[id];
 scene.add(r.root);r.root.updateMatrixWorld(true);
 collectHelpers(r.root);
 for(const [key,label,pos,look,fov] of r.shots){
  const item={key,label,pos:world(id,pos),look:world(id,look),fov,id};
  const existing=shots.find(s=>s.key===key);
  if(existing)Object.assign(existing,item);else shots.push(item);
 }
 return r;
}
let autoTier=!params.has('full')&&!params.has('fast');
const building=performance.now();
const hall=ensureRoom('court');
// Survey views share the walkable geometry. No extra wing, target or
// shader is allocated on the normal entry path.
shots.splice(1,0,
 {key:'cSky',label:'三域俯视',id:'court',pos:[0,62,0],look:[0,0,0],span:63.6,depth:31,cut:true},
 {key:'mRift',label:'断桥',id:'court',pos:[24.95,36,0],look:[24.95,0,0],span:20,depth:19,cut:true},
 {key:'cAtlas',label:'原比例俯瞰',id:'court',pos:[0,156,10.5],look:[0,0,10.5],span:127,depth:81.5},
 {key:'cZenith',label:'三门庭 · 垂直俯视',id:'court',pos:[0,40,0],look:[0,0,0],span:31,depth:40});
let section,request=0;
// The compressed cutaway is an ordinary shot on this renderer. No other
// page, canvas or render loop is created. Its coordinates never enter the
// original-scale tours, which keep their own continuous floor solver.
let model=null,loadingModel=null,walker=null;
const compact=()=>!!model&&(mode==='walk'?!!walker:mode==='orbit'&&!!current()?.cut);
async function loadModel(id,seq){
 const live=()=>!disposed&&request===seq;
 notify('正在准备三域机位…',15000);
 try{
  const {makeWorld}=await import('./showcase-world.js?v=r29');
  if(!live())return false;
  loadingModel??=makeWorld(renderer,camera,async()=>{
   await new Promise(r=>requestAnimationFrame(r));checkOpen();
  }).then(value=>model=value).finally(()=>loadingModel=null);
  await loadingModel;
  return live()&&show(id);
 }catch(e){
  if(live()){console.error(e);notify('三域机位未能载入，请重新选择。')}
  return false
 }
}
function drawModel(){
 const shadow=renderer.shadowMap,old=shadow.enabled,ev=renderer.toneMappingExposure;
 const dpr=K.pixelRatio*(K.fast?K.motionScale:1);
 if(renderer.getPixelRatio()!==dpr)renderer.setDrawingBufferSize(innerWidth,innerHeight,dpr);
 try{
  model.configureLighting(K.fast);
  shadow.enabled=!K.fast&&!K.eco;
  renderer.toneMappingExposure=1.12*grade;
  model.hemi.intensity=.92*grade;
  model.scene.overrideMaterial=scene.overrideMaterial===gray?gray:null;
  const footprint=camera.position.y*Math.tan(camera.fov*Math.PI/360)*2*camera.aspect;
  model.foyer.pendant.visible=!!walker||footprint>10||Math.abs(camera.position.x)>2.2;
  model.present(walker,time,scene.overrideMaterial===white);
 }finally{shadow.enabled=old;renderer.toneMappingExposure=ev}
}
function enterModel(){
 const bridge=active==='mRift';
 walker={x:bridge?24.5+model.east.ruin.axis:0,z:bridge?5.82:8.2,h:0};
 for(const sign of [-1,1])model.door(sign,walker.x*sign>8?1:0);
 mode='walk';yaw=0;pitch=bridge?-.43:-.09;eye=1.64;keys.clear();
 lensLimits(false);walk(0);layout();sync();focus();return true
}

const overhead=()=>mode==='crane'||mode==='orbit'&&!!current()?.span;
function lensLimits(top){
 if(!top)section?.release();
 controls.maxDistance=top?180:55;controls.minDistance=top?20:.19;
 camera.near=top?2:.083;camera.far=top?260:204;
 controls.maxPolarAngle=top?0:Math.PI;
 controls.minAzimuthAngle=top?0:-Infinity;controls.maxAzimuthAngle=top?0:Infinity;
 controls.mouseButtons.LEFT=top?T.MOUSE.PAN:T.MOUSE.ROTATE;
 controls.touches.ONE=top?T.TOUCH.PAN:T.TOUCH.ROTATE;
 controls.enableRotate=!top;
}
async function loadSurvey(id,seq){
 const live=()=>seq===request&&!disposed;
 const intro=!isReady&&$('introStatus');
 if(!intro)notify('正在准备俯视机位…',15000);
 try{
  const lib=await import('./atlas.js?v=r20');
  if(!live())return false;
  section??=lib.createSection(K,renderer,scene,camera,batch,hall);
  for(const wing of wings){
   if(rooms[wing].root)continue;
   if(intro)intro.textContent='静态预览 · 正在准备'+labels[wing];
   await new Promise(r=>requestAnimationFrame(r));
   if(!live())return false;
   ensureRoom(wing);
  }
  if(!live())return false;
  if(intro)intro.textContent='静态预览 · 正在绘制俯视画面';
  $('note').hidden=true;
  return show(id)
 }catch(e){
  if(live()){console.error(e);notify('俯视载入失败，请重新选择机位。')}
  return false
 }
}
if(autoTier&&performance.now()-building>1100)K.fast=true;
for(const [id,list] of Object.entries(cameraIndex))for(const [key,label] of list)shots.push({key,label,id});
const reflection=polish(hall.root,K,hall.polished),landings=approaches(K,hall.root);
// Keep the backs of the two working doors visible from their respective halls.
const portals=['garden','museum'].map(id=>{const g=hall.root.getObjectByName('portal-'+id);scene.attach(g);return {id,g}});

const guides=tours(rooms),open={garden:0,museum:0,main:0},want={...open},keys=new Set();
startup.build=Math.round(performance.now())-startup.device-startup.modules;
const waitForArt=readyArt().catch(e=>notify(e.message+'，请重载场景',9000));
const smooth=x=>x*x*(3-2*x);
let subject=0,chair=0,slots=0,grade=1,die=null,diePending=false,feet=[0,0,5],eye=1.63;
let yaw=0,pitch=0,path=null,metres=0,dir=1,pace=1,pause=false,time=0,prev=0,lastDraw=-1,drag=null;
const drawPlan=survey(rooms,$('plan'));
// A camera above a void never supplies a walking position.
let filmTime=0;
function cranePose(){
 $('where').textContent=section.frame(filmTime,current());
 $('meter').textContent=filmTime.toFixed(1)+' / '+section.length+' s';
 $('seek').value=Math.round(filmTime*1000/section.length);
 dirty=true;
}
async function playCrane(){
 if(!await show('cAtlas')||active!=='cAtlas'||!overhead()||disposed)return false;
 mode='crane';keys.clear();drag=null;dir=1;pace=1;pause=false;filmTime=0;
 prev=0;cranePose();sync();focus();return true;
}
let figures,playhead=0,restoreSeat=0,oldMarks=false;
function endBlocking(){
 if(mode!=='blocking')return;
 figures.group.visible=false;landings.visible=oldMarks;
 chair=subject=restoreSeat;hall.seats(chair);renderer.shadowMap.needsUpdate=true;
 mode='orbit';path=null;
}
function blockPose(){
 const {pull,label}=figures.frame(playhead);
 if(chair!==pull){chair=subject=pull;hall.seats(pull);if(pull===0||pull===1)renderer.shadowMap.needsUpdate=true}
 blockLens(camera,playhead);
 $('seek').value=Math.round(playhead*1000/duration);
 $('meter').textContent=playhead.toFixed(1)+' / '+duration+' s';$('where').textContent=label;dirty=true
}
function blocking(){
 if(mode==='blocking')return show(active);
 show('cHigh');
 figures??=createFigures(K,hall.root);figures.group.visible=true;
 oldMarks=landings.visible;landings.visible=true;restoreSeat=subject;
 chair=subject=0;hall.seats(0);playhead=0;pause=false;mode='blocking';dir=1;pace=1;
 layout();sync();focus();return true
}
let planOpen=false;
function togglePlan(){planOpen=!planOpen;sync()}
$('planToggle').onclick=$('plan').onclick=togglePlan;
const stateZone=()=>{if(compact()&&walker)return model.zone(walker);const [x,y,z]=local(area,feet);return rooms[area].zone(x,z,y)};
const current=()=>shots.find(s=>s.key===active);
function focus(){window.focus();canvas.focus({preventScroll:true})}
function sync(){
 window.syncEp00Shots?.(active,mode,stand);
 const t=mode==='tour',w=mode==='walk',b=mode==='blocking'||mode==='crane';
 $('plan').hidden=!!walker||b||mode==='orbit'||!planOpen;$('planToggle').hidden=b||!!walker;$('planToggle').setAttribute('aria-pressed',String(planOpen));
 $('tray').hidden=mode==='orbit';$('pad').hidden=!w||!matchMedia('(pointer:coarse)').matches;
 for(const id of ['pause','seek','pace','reverse','meter'])$(id).hidden=!t&&!b;$('take').hidden=!t;
 gateButton();
 $('walk').textContent=w?'退出步行':'步行';$('help').hidden=t||b;
 $('route').value=t?String(path.id):mode==='crane'?'crane':'';$('shot').value=active;controls.enabled=mode==='orbit';
 $('reverse').textContent=mode==='crane'?(dir>0?'倒放':'正放'):'折返';
 $('seek').setAttribute('aria-label',mode==='crane'?'俯视长镜头进度':'路线进度');
 $('pause').textContent=pause?'继续':'暂停';$('pace').textContent=pace+'×';
 if(t||w)$('where').textContent=stateZone();
 dirty=true;
}
function show(id,instant=true){
 const shot=shots.find(s=>s.key===id);if(!shot)return false;
 request++;
 if(shot.cut&&!model)return loadModel(id,request);
 if(!shot.cut&&shot.span&&(!section||wings.some(k=>!rooms[k].root)))return loadSurvey(id,request);
 $('note').hidden=true;
 walker=null;
 if(shot.cut){
  section?.release();
  for(const sign of [-1,1])model.door(sign,1);
 }
 lensLimits(!!shot.span);
 if(shot.cut){controls.minDistance=4;controls.maxDistance=shot.pos[1]}
 rooms.museum.wakes?.clear();
 endBlocking();ensureRoom(shot.id);active=id;area=shot.id;mode='orbit';keys.clear();drag=null;pause=false;path=null;
 for(const d of ['garden','museum','main']){
  want[d]=0;if(instant){open[d]=0;hall.doors[d](0)}
 }
 const view=id==='cSnake'?stands[stand]:shot;
 camera.position.set(...view.pos);controls.target.set(...view.look);camera.fov=shotFov(shot);
 if(id!=='cSnake')stand='table';
 camera.updateProjectionMatrix();controls.update();modified=false;
 renderer.shadowMap.needsUpdate=true;sync();return true;
}
function shotFov(shot){
 if(shot.span)return Math.atan(Math.max(shot.depth,shot.span/camera.aspect)/(2*shot.pos[1]))*360/Math.PI;
 if(shot.key==='cSnake'){
  // The right-hand tools occupy proportionally more width in portrait.
  const width=standalone?1:Math.max(.57,1-128/innerWidth);
  const height=Math.min(1,Math.max(.52,(innerHeight-184)/(innerHeight*.73)));
  return standFov(stands[stand],camera.aspect,width,height);
 }
 if(shot.key==='court')return clamp(Math.atan(1.348/camera.aspect)*360/Math.PI,51,99);
 return camera.aspect<1.18?Math.min(98,shot.fov*1.29):shot.fov
}
function layout(){
 resize();
 if(mode==='crane')return cranePose();
 if(mode==='blocking')return blockPose();
 camera.fov=mode==='orbit'?shotFov(current()):camera.aspect<1?82:66;
 camera.updateProjectionMatrix();dirty=true;
}
function togglePortal(id){
 if(!walker&&mode==='walk'&&gateAt(feet)===id)return requestDoor();
 if(mode!=='orbit')return false;
 const target=id==='garden'?'cGarden':id==='museum'?'cMuseum':'cMain';
 if(active!==target&&!overhead())show(target);
 want[id]=1-want[id];dirty=true;return true;
}
// Looking down in the flooded hall must not replace the arrival view.
const watch=$('waterView');
let previousPitch=null;
watch.onclick=()=>{
 if(mode!=='walk'||!inPool())return;
 if(previousPitch==null){previousPitch=pitch;pitch=-1.09}
 else{pitch=previousPitch;previousPitch=null}
 camera.rotation.set(pitch,yaw,0,'YXZ');
 dirty=true;gateButton();focus()
};
function inPool(){return area==='museum'&&rooms.museum.wakes?.wet(local('museum',feet))}
function gateButton(){
 const wet=!walker&&mode==='walk'&&inPool();
 if(!wet&&previousPitch!=null){if(mode==='walk'){pitch=previousPitch;dirty=true}previousPitch=null}
 if(watch.hidden===wet)watch.hidden=!wet;
 const viewLabel=previousPitch==null?'看脚下':'抬头';
 if(watch.textContent!==viewLabel)watch.textContent=viewLabel;
 const b=$('pushDoor'),id=!walker&&mode==='walk'&&gateAt(feet);
 const label=id?caption(feet,open,want):'';
 if(b.textContent!==label)b.textContent=label;
 b.hidden=!label;b.disabled=!!(id&&want[id]);
}
function requestDoor(){
 if(walker)return false;
 const id=!walker&&mode==='walk'&&gateAt(feet);
 if(!id||want[id])return false;
 want[id]=1;gateButton();dirty=true;focus();return true;
}
$('pushDoor').onclick=requestDoor;
function autoDoors(snap=false){
 const near=gateAt(feet);
 for(const id of wings){
  if(near===id&&(mode==='tour'||(snap&&occupied(feet)))){
   want[id]=1;
   if(snap)ensureRoom(id)
  }else if(clearOfGate(feet,id))want[id]=0;
  if(snap){
   renderer.shadowMap.needsUpdate=true;
   open[id]=want[id];hall.doors[id](open[id])
  }
 }
}
function updateRig(dt){
 for(const k of Object.keys(open)){
  const f=open[k],v=want[k];
  if(k!=='main'&&v&&!rooms[k].root){
   // Raise the latch before building the wing. Until then the leaves are sealed.
   if(f+dt*.72>.18)ensureRoom(k);
  }
  if(f===v)continue;
  open[k]=f+clamp(v-f,-dt*(k==='main'?.48:.72),dt*(k==='main'?.48:.72));
  hall.doors[k](smooth(open[k]));dirty=true;
  if(open[k]===v)renderer.shadowMap.needsUpdate=true;
 }
 if(mode==='walk')gateButton();
 if(chair!==subject){chair+=clamp(subject-chair,-dt*1.6,dt*1.6);hall.seats(smooth(chair));dirty=true;if(subject===chair)renderer.shadowMap.needsUpdate=true}
}
function manual(reset=false){
 if($('note').textContent.startsWith('正在准备'))$('note').hidden=true;
 request++;
 if(mode==='blocking')return false;
 if(mode==='walk')return show(active);
 if(compact())return enterModel();
 if(chair!==subject){chair=subject;hall.seats(chair);renderer.shadowMap.needsUpdate=true}
 if(mode==='orbit'||mode==='crane'||reset){
  // Some tripods sit on furniture, over water, or above the canopy.
  // Select a nearby standing mark on the same connected floor for hero views.
  // An orbit the operator moved by hand still uses the actual lens location.
  const marks={cSofa:[-9.18,1.63,36.07],cHorn:[3.62,1.34,36],cPaper:[1.71,1.63,2.65],
   gPlan:[-21.4,2.59,0],gOrb:[-24.64,2.59,-.87],mShaft:[45.914,1.63,0],mDial:[28.9,1.63,0]};
  const mark=overhead()?[0,1.63,5]:!modified&&marks[active];
  const [x,y,z]=mark||camera.position.toArray();
  let h=support(rooms,x,y-1.63,z);
  // A high/low tripod is not a floor. Project to the same deck before
  // falling back to a known connected sample, never through museum slabs.
  if(h===null&&sector(x)===area){
   const deck=area==='museum'?clamp(Math.round((y-1.63)/13.44),-2,0)*13.44:0;
   const [a,,b]=local(area,[x,deck,z]),floor=rooms[area].ground(a,b,deck);
   if(floor!=null)h=support(rooms,x,floor,z);
  }
  const aim=camera.getWorldDirection(new T.Vector3());
  if(sector(x)===area&&h!==null)feet=[x,h,z];
  else{
   let best=Infinity,found=null;
   for(const route of guides)for(const q of route.points){
    if(sector(q[0])!==area||support(rooms,...q)===null)continue;
    const score=(q[0]-x)**2+(q[2]-z)**2+2.3*(q[1]+1.63-y)**2;
    if(score<best){found=q;best=score}
   }
   if(!found)return false;
   feet=found.slice();aim.copy(controls.target).sub(V(feet)).sub(new T.Vector3(0,1.63,0)).normalize();
   if(best>3)notify('已移到这个机位附近的可行走地面')
  }
  if(!modified||overhead()){
   const target=overhead()?V([0,1.35,-1]):active==='gPlan'?V([-32,5.7,0]):active==='mShaft'?V([47.39,.36,4.17]):controls.target;
   aim.copy(target).sub(V(feet)).sub(new T.Vector3(0,1.63,0)).normalize();
  }
  yaw=Math.atan2(-aim.x,-aim.z);pitch=clamp(Math.asin(aim.y),-1.12,1.12);
  if(active==='mBasin'&&!modified){
   pitch=-.13;notify('点击「看脚下」观察涉水，再点「抬头」看展厅。',3500);
  }
 }else{
  const aim=camera.getWorldDirection(new T.Vector3());yaw=Math.atan2(-aim.x,-aim.z);pitch=Math.asin(aim.y);
 }
 const handoff=mode==='tour';
 if(overhead()){lensLimits(false);want.garden=want.museum=0}
 mode='walk';pause=false;area=sector(feet[0]);ensureRoom(area);path=null;want.main=0;eye=handoff?camera.position.y:feet[1]+1.63;autoDoors(!handoff&&occupied(feet)&&Math.abs(feet[0])>10.35&&Math.abs(feet[0])<13.65);keys.clear();walk(0);layout();sync();focus();return true;
}
function disturb(from,to,dt){
 const wakes=rooms.museum.wakes;
 if(!wakes||dt<=0||area!=='museum')return;
 wakes.advance(local('museum',from),local('museum',to),dt);
}
function walk(dt){
 const down=(a,b)=>+(keys.has(a)||keys.has(b));
 const forward=down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),strafe=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
 const speed=dt*(keys.has('ShiftLeft')?3.55:1.85)/Math.max(1,Math.hypot(forward,strafe));
 if(!walker)autoDoors();
 const dx=(Math.cos(yaw)*strafe-Math.sin(yaw)*forward)*speed,dz=(-Math.sin(yaw)*strafe-Math.cos(yaw)*forward)*speed;
 if(walker){
  if(model.tickDoors(walker,dt))dirty=true;
  model.move(walker,dx,dz);
  eye+=(walker.h+1.64-eye)*(1-Math.exp(-dt*13));
  if(forward||strafe||Math.abs(eye-walker.h-1.64)>.001)dirty=true;
  feet=[walker.x,walker.h,walker.z];
  camera.position.set(walker.x,eye,walker.z);camera.rotation.set(pitch,yaw,0,'YXZ');
  return;
 }
 const next=travel(rooms,feet,dx,dz,open);
 disturb(feet,next,dt);
 eye+=(next[1]+1.63-eye)*(1-Math.exp(-dt*13));
 if(forward||strafe||Math.abs(eye-next[1]-1.63)>.001)dirty=true;
 feet=next;area=sector(feet[0]);camera.position.set(feet[0],eye,feet[2]);camera.rotation.set(pitch,yaw,0,'YXZ');
}
function tourPose(snap=false,dt=0){
 const before=feet;
 feet=path.at(metres);area=sector(feet[0]);ensureRoom(area);autoDoors(snap);
 if(snap)rooms.museum.wakes?.clear();else disturb(before,feet,dt);
 const {yaw,tilt,y}=framing(path,metres,dir,feet);
 camera.position.set(feet[0],y,feet[2]);
 camera.rotation.set(tilt,-yaw,0,'YXZ');
 $('seek').value=Math.round(1000*metres/path.length);$('meter').textContent=Math.round(metres)+' / '+Math.round(path.length)+' m';dirty=true;
}
function start(id){
 if(!guides[id])return false;
 request++;
 $('note').hidden=true;
 walker=null;lensLimits(false);endBlocking();

 path=guides[id];metres=0;dir=1;pause=false;mode='tour';want.main=0;keys.clear();tourPose(true);layout();sync();focus();return true;
}
// Measure consecutive, actively rendered frames. Idle time, background tabs,
 // first launch and scene changes must never count against moving quality.
let adaptive=true,moving=false,budget=1,streak=0,quick=0,lastMotion=0,lastArea='',lastWhere='';
function paceMotion(now){
 const elapsed=now-lastMotion;
 const active=((mode==='tour'||mode==='blocking'||mode==='crane')&&!pause)||(mode==='walk'&&(keys.size>0||drag!==null||dirty));
 if(active&&moving&&lastArea===area&&elapsed>0&&elapsed<2200){
  if(elapsed>48){streak++;quick=0}
  else if(elapsed<25){quick++;streak=0}
  else streak=quick=0;
  if(autoTier&&adaptive&&!K.fast&&streak>=2&&elapsed>240){
   K.fast=true;layout();notify('移动较慢，已开启流畅走位。可在顶部「画质」切换。')
  }
  // Another burst of slow frames must never raise the raster size.
  if(streak>=3){budget=Math.min(budget,elapsed>110?.62:Math.max(.72,budget-.14));streak=0}
  if(quick>45){budget=Math.min(1,budget+.10);quick=0}
 }else {streak=quick=0;if(lastArea!==area)budget=1}
 lastArea=area;lastMotion=now;moving=active;
 const reduced=active&&adaptive;
 const walkScale=K.fast?(budget<.7 ? .46 : .65):(K.eco?1:budget);
 const scale=reduced?walkScale:1;
 if(K.motionScale!==scale){K.motionScale=scale;dirty=true}
}
function stopFrames(){
 if(loopID!==null)cancelAnimationFrame(loopID);
 loopID=null;
}
function queueFrame(){
 if(!disposed&&isReady&&!document.hidden&&loopID===null)loopID=requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{
 keys.clear();drag=null;moving=false;prev=0;dirty=true;
 if(document.hidden)stopFrames();else queueFrame();
});
// Keep a single in-flight motion frame on software renderers. Never make
// the UI wait synchronously for a GPU fence, including at the two portals.
const gl=renderer.getContext();
let pendingFrame=null;
shutdown=()=>{
 isReady=false;stopFrames();keys.clear();clearTimeout(noteTime);
 if(pendingFrame)gl.deleteSync(pendingFrame);
 pendingFrame=null;
 section?.dispose();controls.dispose();
};
function tick(now){
 loopID=null;
 if(disposed||document.hidden)return;
 if(pendingFrame){
  if(K.fast&&gl.clientWaitSync(pendingFrame,0,0)===gl.TIMEOUT_EXPIRED){
   queueFrame();return
  }
  gl.deleteSync(pendingFrame);pendingFrame=null;
 }
 const elapsed=Math.max(.001,(now-(prev||now-16))*.001);
 const limit=mode==='crane'?Math.min(.30,.4/pace):K.fast&&mode==='tour'?Math.min(.32,.66/pace):.1;
 const dt=Math.min(limit,elapsed);prev=now;time+=dt;
 if(mode==='crane'){
  if(!pause){
   filmTime=clamp(filmTime+dt*dir*pace,0,section.length);cranePose();
   if(dir>0?filmTime===section.length:filmTime===0){pause=true;sync()}
  }
 }else if(mode==='blocking'){
  if(!pause){
   playhead=clamp(playhead+dt*dir*pace,0,duration);blockPose();
   if(dir>0?playhead===duration:playhead===0){pause=true;sync()}
  }
 }else if(mode==='tour'&&!pause){
  autoDoors();
  const portal=feet[0]<0?'garden':'museum';
  const atSubject=path.id===6&&((feet[0]<-30&&feet[2]>6.5)||feet[0]>22.8);
  const target=guidedStep(path,metres,clamp(metres+dt*dir*pace*(atSubject?.87:1.85),0,path.length),dir);
  const ahead=path.at(target),distance=Math.abs(Math.abs(ahead[0])-11);
  const waiting=gateAt(ahead)&&distance<(Math.abs(ahead[0])>11?3.6:2.55)&&open[portal]<.997;
  if(!waiting)metres=target;
  tourPose(false,dt);
  if((dir>0&&metres===path.length)||(dir<0&&!metres)){pause=true;sync();notify('已抵达 · 可折返或接手步行')}
 }else if(mode==='walk')walk(dt);
 updateRig(K.fast?Math.min(.32,elapsed):dt);
 if(mode==='tour'||mode==='walk'){
  const id=gateAt(feet);
  const zone=mode==='tour'&&id&&want[id]&&open[id]<.997?caption(feet,open,want):stateZone();
  if(lastWhere!==zone||$('where').textContent!==zone){lastWhere=zone;$('where').textContent=zone}
 }
 paceMotion(now);
 // Update ripples only while the compact pool can be in frame.
 const ripples=compact()&&!scene.overrideMaterial&&(walker?walker.x< -5:active==='cSky')&&now-lastDraw>(K.fast?640:K.eco?165:90);
 const animate=!overhead()&&(!K.fast||(!pause&&mode!=='orbit'));
 if(dirty||ripples||(animate&&(area!=='court'||die?.visible)&&now-lastDraw>(K.fast?125:K.eco?65:35))){
  render();lastDraw=now;
  if(K.fast){pendingFrame=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}
 }
 queueFrame();
}
// Clip the far side only when the complete portal and its reflected sill
// are outside the current lens. The door leaves stay in the current room.
const sight=new T.Frustum(),lensVP=new T.Matrix4();
const apertures=Object.fromEntries(['garden','museum'].map(id=>{
 const u=11*side[id];
 return [id,new T.Box3(new T.Vector3(u-.45,-5.6,-2.65),new T.Vector3(u+.45,5.6,2.65))]
}));
// Test both the archway and its reflected opening before the first draw
// that can see the lounge. The corridor and all walkable floors are live.
const rearArch=new T.Box3(new T.Vector3(-2.56,-6.25,23.74),new T.Vector3(2.56,6.25,24.65));
// Static world extents for culling wings only in a top-down view.
const bounds={
 court:new T.Box3(V([-13,-3,-21]),V([13,12,49])),
 garden:new T.Box3(V([-60,-4,-28]),V([-11,14,28])),
 museum:new T.Box3(V([11,-32,-12]),V([61,5,12]))};
let furnished=false;
function render(full=false){
 if(compact()){
  const scale=K.motionScale;
  if(full)K.motionScale=1;
  try{drawModel()}finally{K.motionScale=scale}
  dirty=false;return;
 }
 const survey=overhead();
 if(!K.fast&&!survey)prepareRelief();
 const scale=K.motionScale; if(full)K.motionScale=1;
 const [x,y,z]=camera.position.toArray();
 camera.updateMatrixWorld();
 sight.setFromProjectionMatrix(lensVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 for(const [id,r] of Object.entries(rooms)){
  if(!r.root)continue;
  const portal=id==='court'?area:id;
  r.root.visible=survey?sight.intersectsBox(bounds[id]):id===area||((id==='court'||area==='court')&&open[portal]>.001&&sight.intersectsBox(apertures[portal]));
  if(r.root.visible)r.tick?.(time,.03,V(survey&&id==='museum'?[0,1.63,0]:local(id,[x,y,z])));
 }
 if(!furnished&&hall.root.visible&&(z>20||sight.intersectsBox(rearArch))){
  const room=hall.furnish();
  hall.lamps.push(...room.lamps);collectHelpers(room.hall);
  room.hall.updateMatrixWorld(true);renderer.shadowMap.needsUpdate=true;
  furnished=true;
 }
 // From inside either wing the far door still closes the sight line across the table.
 for(const {id,g} of portals)g.visible=survey||hall.root.visible||id===area;
 if(die?.visible)die.rotation.y=time*.35;
 if(survey){
  reflection.visible=false;
  simplify(false);
  // Limit the depth-resolve pass too on slower devices. Pause and
  // capture always go back to the selected resolution.
  const dpr=K.pixelRatio*(K.fast?K.motionScale:1);
  if(renderer.getPixelRatio()!==dpr)renderer.setDrawingBufferSize(innerWidth,innerHeight,dpr);
  section.draw(grade,smooth(chair),scene.overrideMaterial===white);
  K.motionScale=scale;dirty=false;return
 }
 reflection.visible=!K.fast&&area==='court'&&K.motionScale!==.62&&!K.eco&&!scene.overrideMaterial&&z<24.1&&y>.03;
 if(!$('plan').hidden)drawPlan(feet,camera.getWorldDirection(new T.Vector3()),path,metres,chair,open);
 const key=x<0?'garden':'museum';
 // The two thresholds are transition zones, not a cut to another camera.
 const weight=smooth(clamp((Math.abs(x)-6.5)/9.5,0,1));
 const blend=(area==='court'?0:1)*(1-open[key])+weight*open[key];
 // Ease out of the close-up exposure as a walker turns away or
 // steps back towards a door. The orbit-to-walk handoff has no flash.
 let focusSnake=mode==='orbit'&&active==='cSnake'?1:0;
 if(mode==='walk'&&area==='court'){
  const toSnake=hall.pendant.position.clone().sub(camera.position);
  const distance=toSnake.length(),gaze=camera.getWorldDirection(new T.Vector3());
  focusSnake=smooth(clamp((gaze.dot(toSnake.normalize())-.78)/.18,0,1))
   *smooth(clamp((10-distance)/2.4,0,1))*smooth(clamp(gaze.y/.13,0,1));
 }
 // Restore the original Standard materials before assigning reflections
 // when a compact device switches to full lighting for the first time.
 const reduced=K.fast&&scene.overrideMaterial!==white;
 if(!reduced)simplify(false);
 light(rooms[area],area,false,blend,key,rooms,open[key],focusSnake);
 if(reduced)simplify(true);
 drawSurface(()=>{
  if(K.fast){
   const dpr=K.pixelRatio*K.motionScale;
   if(renderer.getPixelRatio()!==dpr)renderer.setDrawingBufferSize(innerWidth,innerHeight,dpr);
   if(K.motionScale<1)submit(scene,camera,sight,()=>renderer.render(scene,camera));
   else renderer.render(scene,camera)
  }else paint(key,mode==='orbit'&&active==='court'&&camera.aspect>1.26,blend);
 });
 K.motionScale=scale;dirty=false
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
 if(id.startsWith('serpent:')){
  const name=id.slice(8);
  if(!Object.hasOwn(stands,name))return false;
  stand=name;return show('cSnake');
 }
 if(compact()&&/^(door:|space:(die|seats|land|slots)$)/.test(id))show('court');
 const [type,name]=id.split(':');
 if(type==='tour')return start(Number(name));
 if(type==='door')return togglePortal(name);
 if(type==='light'){grade=Number(name);exposure(grade);dirty=true;return true}
 switch(id){
  case 'space:crane':return playCrane();
  case 'space:walk':return manual();
  case 'space:push':return requestDoor();
  case 'space:block':return blocking();
  case 'space:die':return toggleDie();
  case 'space:land':if(area!=='court'||mode!=='orbit')show('cHigh');landings.visible=!landings.visible;break;
  case 'space:seats':if(mode!=='orbit')return false;if(area!=='court')show('cHigh');subject=1-subject;break;
  case 'space:slots':slots=clamp(Math.round(Number(value)||0),0,7);if(active!=='cMain'||mode!=='orbit')show('cMain');hall.doors.slots(slots);break;
  case 'settings:gray':setSurface(scene.overrideMaterial===gray?null:gray);break;
  case 'settings:white':setSurface((typeof value==='boolean'?value:scene.overrideMaterial!==white)?white:null);break;
  case 'settings:adaptive':adaptive=!adaptive;break;
  case 'settings:fast':
   autoTier=false;K.fast=!K.fast;layout();notify(K.fast?'流畅走位 · 简化细节和反射':'实景光照 · 首次切换可能稍慢');break;
  case 'settings:eco':K.eco=!K.eco;layout();break;
  case 'settings:reset':return show(active);
  case 'settings:entry':return show('court');
  default:return false;
 }
 dirty=true;return true
}
// Exercise the production collision solver without moving the current camera.
function verifyCircle(){
 const hall=rooms.court,{R,arcs}=hall.rotunda,closed={museum:0,garden:0};
 const require=(ok,msg)=>{if(!ok)throw Error('圆庭 · '+msg)};
 const rim=hall.outline.filter(([x,z])=>Math.abs(Math.hypot(x,z)-R)<1e-6);
 require(rim.length===arcs.length*33,'弧段端点未共圆');
 let sag=0,steps=0;
 for(let i=0;i<rim.length;i++){
  if(!(i%33))continue;
  const [x,z]=rim[i],[a,b]=rim[i-1];
  sag=Math.max(sag,R-Math.hypot(x+a,z+b)*.5);
 }
 for(const r of [4.1,-6.4]){
  let cur=[0,0,Math.abs(r)];
  for(let i=1;i<=1440;i++){
   const a=i*Math.PI/720;
   cur=travel(rooms,cur,r*Math.sin(a)-cur[0],Math.abs(r)*Math.cos(a)-cur[2],closed,false);
   require(cur,'环行受阻 '+r+' / '+i);
   steps++;
  }
  require(Math.hypot(cur[0],cur[2]-Math.abs(r))<1e-6,'环行未闭合');
 }
 const can=(x,z,dx,dz)=>travel(rooms,[x,0,z],dx,dz,closed,false);
 for(const s of [-1,1]){
  require(!can(s*9,0,s*3,0),'可穿越关闭的侧门');
  require(!can(0,5,s*13,0),'可穿越外墙');
  require(can(s*1,9,0,4)&&can(s*1,13,0,-4),'走廊交界断开');
  require(can(s*1,-6,0,-8.7)&&!can(s*1,-6,0,-10),'正门边界错误');
 }
 return {radius:R,vertices:rim.length,sag,steps}
}
function snapshot(){
 const button=(id,label,active=false,disabled=false)=>({id,label,active,disabled,type:'button'});
 const cameras=shots.map(s=>({id:s.key,label:s.label,active:s.key===active,group:labels[s.id],thumb:'episodes/ep00/stills/'+s.key+'.webp?v='+(['court','cHigh','cBack','cSnake'].includes(s.key)?'r29':s.cut?'r21':'r11')}));
 return {cameras,activeCamera:active,cameraModified:modified,nativePanel:{available:false,open:false},
  readout:{canFreeWalk:mode!=='blocking'&&mode!=='crane',walking:mode!=='orbit',freeWalking:mode==='walk',walkLocation:mode==='walk'?stateZone():'',touring:mode==='tour'},
  groups:[
   {id:'route',label:'连续步行 · 可中途折返',items:guides.map(p=>button('tour:'+p.id,p.name+' · '+Math.round(p.length)+' m',p===path))},
   {id:'space',label:'三门庭 · 陈设与机构',items:[
    ...(active==='cSnake'?Object.entries(stands).map(([name,view])=>
     button('serpent:'+name,'衔尾蛇 · '+view.label,mode==='orbit'&&name===stand)):[]),
    button('space:crane','俯视长镜头 · 三域连拍',mode==='crane'),
    ...['garden','museum','main'].map((k,i)=>button('door:'+k,['左门 · 花园','右门 · 博物馆','正门 · 试开'][i],!!want[k],mode!=='orbit'&&!(mode==='walk'&&gateAt(feet)===k&&!want[k]))),
    button('space:block',mode==='blocking'?'结束六人排演':'六人走位 · 到桌与离场',mode==='blocking'),
    button('space:seats','六椅后拉 65 厘米',!!subject,mode!=='orbit'),
    button('space:land','六路落点与 1.64 米视高',landings.visible),
    button('space:die',diePending?'载入原版骰…':'悬空八卦骰',!!die?.visible,diePending),
    {id:'space:slots',type:'range',min:0,max:7,step:1,value:slots,label:'门楣试灯 · '+slots+' / 7'},
    {type:'info',label:'开门与试灯供勘景。七槽初始全暗，试灯不改变比赛进度。'}]},
   {id:'light',label:'光照',items:[[1,'实景'],[.73,'低照'],[1.43,'提亮']].map(([n,s])=>button('light:'+n,s,n===grade))},
   {id:'settings',label:'构图与材质',items:[button('settings:reset','复位当前机位'),button('settings:entry','回三门庭'),button('settings:white','白模',scene.overrideMaterial===white),button('settings:gray','灰模对照',scene.overrideMaterial===gray),button('settings:fast','流畅走位',K.fast),button('settings:adaptive','移动时自动调节画质',adaptive,K.eco&&!K.fast),button('settings:eco','兼容画质',K.eco,K.fast),
    {type:'info',label:K.fast?'流畅走位已开 · 共用同一套模型与碰撞，简化曲面、光照和反射。再点一次恢复实景光照。':'移动时若卡顿，可开启流畅走位。'}]}
  ]};
}
const capture=()=>{render(true);return canvas.toDataURL('image/png')};
Object.assign(window,{EP00:{get ready(){return isReady},getStudioState:snapshot,setCamera:show,invoke,capture,
 inspect:()=>({active,area,mode,stand:active==='cSnake'?stand:null,compact:compact(),white:scene.overrideMaterial===white,furnished,startup:{...startup},relief:reliefCount(),wading:rooms.museum.wakes?.report()??null,blocking:mode==='blocking'?{time:playhead,...phase(playhead)}:null,motionScale:K.motionScale??1,built:Object.keys(rooms).filter(k=>rooms[k].root),fast:K.fast,buffer:[canvas.width,canvas.height],feet:feet.slice(),doors:{...open},atDoor:!walker&&mode==='walk'?gateAt(feet):null,chair,slots,die:!!die?.visible,crane:mode==='crane'?filmTime:null,zone:mode==='crane'?$('where').textContent:mode==='orbit'?current().label:stateZone(),metres,dir,pace,pause,eye:camera.position.toArray(),looking:camera.getWorldDirection(new T.Vector3()).toArray()}),
 verifyCircle,verifyView:()=>verifyView(guides),
 verifyBlocking:()=>{if(mode!=='orbit'||chair||subject)throw Error('请先复位桌椅');return checkBlocking(rooms)},
 verify:()=>{if(mode!=='orbit'||chair||subject)throw Error('请先复位桌椅');return audit(rooms,guides)}},
 __OWCapture:{kind:'ep00',ready:()=>isReady,capture}});
controls.addEventListener('change',()=>{
 if(mode==='orbit'&&overhead()){
  const v=controls.target,boundX=compact()?32:51,boundZ=compact()?14:40;
  const dx=clamp(v.x,-boundX,boundX)-v.x,dz=clamp(v.z,compact()?-14:-19,boundZ)-v.z;
  v.x+=dx;v.z+=dz;camera.position.x+=dx;camera.position.z+=dz;
 }
 modified=true;dirty=true
});
canvas.addEventListener('dblclick',()=>{if(mode==='orbit'&&overhead())show(active)});
canvas.addEventListener('pointerdown',e=>{focus();if(mode==='walk'){drag=[e.clientX,e.clientY,e.pointerId];canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener('pointermove',e=>{
 if(!drag||mode!=='walk'||e.pointerId!==drag[2])return;
 if(e.clientY!==drag[1])previousPitch=null;
 yaw-=(e.clientX-drag[0])*.004;pitch=clamp(pitch-(e.clientY-drag[1])*.004,-1.4,1.4);
 drag=[e.clientX,e.clientY,e.pointerId];dirty=true
});
canvas.addEventListener('lostpointercapture',()=>drag=null);
for(const e of ['pointerup','pointercancel'])canvas.addEventListener(e,()=>drag=null);
canvas.addEventListener('webglcontextlost',e=>{if(disposed)return;e.preventDefault();notify('图形上下文已中断，请刷新场景。',60000)});
for(const b of $('pad').children){
 b.onpointerdown=e=>{keys.add(b.dataset.k);b.setPointerCapture(e.pointerId)};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.k)
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.code==='KeyB'&&!e.repeat){e.preventDefault();invoke('settings:white');return}
 if(/INPUT|SELECT/.test(e.target.tagName))return;
 if(e.code==='KeyE'&&mode==='walk'&&!e.repeat){requestDoor();return}
 if(e.key==='Escape'&&mode!=='orbit')show(active);
 if(e.code==='KeyM'&&!walker&&mode!=='orbit'&&!e.repeat)togglePlan();
 if(e.code==='KeyH'&&standalone)document.body.classList.toggle('clean');
 if(e.code==='Space'&&['tour','blocking','crane'].includes(mode)){e.preventDefault();$('pause').click();return}
 if(mode!=='blocking'&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'].includes(e.code)){
  e.preventDefault();if(mode!=='walk'&&e.code!=='ShiftLeft')manual();keys.add(e.code)
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();drag=null});
window.addEventListener('resize',layout);
$('reverse').onclick=()=>{dir*=-1;pause=false;if(mode==='tour')tourPose();sync()};
$('pause').onclick=()=>{const b=mode==='blocking',film=mode==='crane',pos=film?filmTime:b?playhead:metres,len=film?section.length:b?duration:path.length;if(pause&&(dir>0?pos>=len:pos<=0))dir*=-1;pause=!pause;sync()};
$('pace').onclick=()=>{pace=pace===1?2:pace===2?4:1;sync()};
$('seek').oninput=()=>{pause=true;if(mode==='crane'){filmTime=section.length*Number($('seek').value)/1000;cranePose();sync();return}if(mode==='blocking'){playhead=duration*Number($('seek').value)/1000;blockPose();sync();return}metres=path.length*Number($('seek').value)/1000;tourPose(true);sync()};
$('end').onclick=()=>show(active);$('take').onclick=$('walk').onclick=()=>manual();
$('png').onclick=()=>{const a=document.createElement('a');a.href=capture();a.download='万界骰庭-'+current().label+'.png';a.click()};
if(params.get('white')==='1')setSurface(white);
$('white').onclick=()=>{invoke('settings:white');focus()};
if(standalone){
 for(const [id,label] of Object.entries(labels)){const g=document.createElement('optgroup');g.label=label;shots.filter(s=>s.id===id).forEach(s=>g.append(new Option(s.label,s.key)));$('shot').append(g)}
 $('route').add(new Option('俯视长镜头 · 34 秒','crane'));
 for(const p of guides)$('route').add(new Option(p.name,p.id));
 $('action').add(new Option('空间与设置',''));
 // Only direct visits have a local toolbar. The studio supplies its own in an iframe.
 const initial={fast:K.fast,eco:K.eco},quality=$('quality'),lighting=$('lighting');
 quality.value=autoTier?'auto':K.fast?'fast':K.eco?'eco':'high';
 quality.onchange=()=>{
  const level=quality.value;
  autoTier=adaptive=level==='auto';
  K.fast=autoTier?initial.fast:level==='fast';
  K.eco=autoTier?initial.eco:level==='eco';
  budget=1;quick=streak=0;
  layout();renderer.shadowMap.needsUpdate=true;dirty=true;
  focus();
 };
 for(const group of snapshot().groups.slice(1))for(const a of group.items){
  if(a.type!=='button')continue;
  if(group.id==='light')lighting.add(new Option('光照 · '+a.label,a.id,false,a.active));
  else if(!a.id.startsWith('serpent:')&&!['space:crane','settings:white','settings:fast','settings:adaptive','settings:eco'].includes(a.id))$('action').add(new Option(a.label,a.id));
 }
 lighting.onchange=()=>{invoke(lighting.value);focus()};
 for(let n=0;n<=7;n++)$('action').add(new Option('试灯 · '+n+' / 7','slots'+n));
 $('action').onchange=e=>{const k=e.target.value;if(k.startsWith('slots'))invoke('space:slots',+k.at(-1));else if(k)invoke(k);e.target.value=''};
 $('shot').onchange=e=>show(e.target.value);$('route').onchange=e=>{if(e.target.value==='crane')playCrane();else if(e.target.value!=='')start(+e.target.value)};
}
// Build the wings while the four door maps are decoding on direct survey entry.
const surveyEntry=['cZenith','cAtlas'].includes(params.get('shot'));
if(!surveyEntry)await waitForArt;
checkOpen();
const firstDraw=performance.now();
startup.images=Math.round(firstDraw)-startup.build-startup.device-startup.modules;
layout();
const preview=params.get('shot')==='cAtlas'&&params.has('crane');
(await (preview?playCrane():show(params.get('shot')||'court')))||show('court');
if(surveyEntry)await waitForArt;
checkOpen();render();
await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
checkOpen();
startup.draw=Math.round(performance.now()-firstDraw);
$('load').hidden=true;
if($('introStatus'))$('load').replaceChildren();
$('menu').hidden=!standalone;isReady=true;
if(top!==self)parent.postMessage({type:'ep00-ready'},location.origin);
queueFrame();
