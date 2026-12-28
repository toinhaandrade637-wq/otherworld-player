/* Independent island inspection walk: no game mutation, no shouldercam teleport,
 * preserves current camera view and input ownership. The native UI owns only
 * this first-person movement while active. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EP07IslandWalkUI=api})(globalThis,function(){'use strict';
const SCOPES={
 1:{bounds:[-40,40,18,57],label:'左右高台与真实台阶已实走；住宅内部未全验'},
 2:{bounds:[-10,10,18,59],label:'中央白屋坡道及门内已实走；其余住宅未全验'},
 3:{bounds:[-47,47,9,55],label:'中央晒网区及侧长栈桥已实走；全部网架内部未全验'},
 4:{bounds:[-6,6,19,36],label:'仅主岸台勘景；爬梯、工厂高架未开放'},
 5:{bounds:[-35,35,18,67],label:'30级石梯、上平台及一门内已实走；其余角落未全验'},
 6:{bounds:[-6,6,19,36],label:'仅主岸台勘景；四段楼梯、吊斗轨道未开放'}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function mount(api){
 const T=api.T,camera=api.camera,canvas=api.canvas,doc=api.document||document,win=api.window||window;
 const Nav=api.Nav||win.EP07IslandNav;if(!T||!camera||!canvas||!Nav)throw Error('missing actual island walk dependencies');
 const button=doc.getElementById('islandWalk'),panel=doc.getElementById('islandWalkPanel'),status=doc.getElementById('islandWalkStatus'),exitButton=doc.getElementById('islandWalkExit');
 if(!button||!panel||!status||!exitButton)throw Error('missing island walk UI');
 let active=false,pending=false,nav=null,group=null,saved=null,selection=null,yaw=0,pitch=0,drag=null,keys=new Set(),ticket=0,lastNotice=0;
 const listener=[],on=(el,type,fn,opt=true)=>{el?.addEventListener(type,fn,opt);listener.push([el,type,fn,opt]);};
 const label=()=>selection?'第'+selection.station+'岛 · '+(selection.face==='B'?'真实倒面':'水上正立')+' · '+selection.scope.label:'';
 const notice=(m)=>{status.textContent=m;api.invalidate?.();};
 const consume=(e)=>{e.preventDefault?.();e.stopImmediatePropagation?.();};
 const moveKeys=new Map([['KeyW','W'],['ArrowUp','W'],['KeyS','S'],['ArrowDown','S'],['KeyA','A'],['ArrowLeft','A'],['KeyD','D'],['ArrowRight','D']]);
 const inControls=e=>e.target===button||e.target===exitButton||panel.contains(e.target);
 function updatePose(){
  if(!active||!nav||!group)return;
  const p=nav.worldPose(),h=Math.cos(pitch),dir=new T.Vector3(Math.sin(yaw)*h,Math.sin(pitch),Math.cos(yaw)*h).transformDirection(group.matrixWorld);
  camera.position.copy(p.eye);camera.up.copy(p.up);camera.lookAt(p.eye.clone().add(dir));api.setTarget?.(p.eye.clone().add(dir));api.invalidate?.();
 }
 function activateUI(){canvas.tabIndex=0;canvas.focus({preventScroll:true});panel.classList.remove('hide');button.textContent='退出岛岸实走';button.setAttribute('aria-pressed','true');button.classList.add('active');notice(label()+' · WASD／方向键；拖动观察');}
 function resetUI(){panel.classList.add('hide');button.textContent='岛岸实走';button.removeAttribute('aria-pressed');button.classList.remove('active');button.disabled=false;}
 function exit(){
  if(!active&&!pending)return false;
  ++ticket;pending=false;active=false;keys.clear();drag=null;nav=null;group=null;selection=null;let s=saved;saved=null;resetUI();
  if(s)api.restoreView(s);api.invalidate?.();return true;
 }
 async function enter(){
  if(active||pending)return false;
  if(api.shipActive?.()){api.toast?.('请先退出船内交付实走。');return false;}
  if(api.tourActive?.()){api.toast?.('请先结束连续穿水勘景。');return false;}
  let station=Number(api.getStation()),face=api.getMode()==='lower'?'B':'A',scope=SCOPES[station];if(!scope)return false;
  let id=++ticket;saved=api.captureView();api.pauseView?.();pending=true;button.disabled=true;button.textContent='建立实体地面索引…';api.invalidate?.();
  // Allow the status to appear before constructing a bounded, one-time CPU index.
  await new Promise(r=>setTimeout(r,0));if(id!==ticket)return false;
  try{
   if(Number(api.getStation())!==station||api.shipActive?.()||api.tourActive?.())throw Error('当前勘景位置已改变，请重新进入');
   const actual=api.getIsland(station,face);if(!actual)throw Error('未找到实际岛体');
   actual.updateMatrixWorld(true);
   // No hidden pre-projected terrain or separate walk mesh. Use the actual scene.
   const candidate=Nav.create(T,actual,{bounds:scope.bounds,radius:.25,height:1.79,step:.205,maxSlope:38,extraGroups:api.getExtraGroups?.(station,face)||[]});
   const sp=candidate.spawn(0,20.6,0);if(!sp.ok)throw Error('岸台起点不满足真实脚底/碰撞：'+sp.code);
   if(id!==ticket)return false;
   selection={station,face,scope};group=actual;nav=candidate;yaw=0;pitch=0;drag=null;keys.clear();
   pending=false;active=true;api.beginView(face);camera.fov=65;camera.updateProjectionMatrix();button.disabled=false;activateUI();updatePose();return true;
  }catch(e){pending=false;active=false;const previous=saved;saved=null;nav=null;group=null;selection=null;resetUI();if(previous)api.restoreView(previous);api.toast?.('岛岸实走暂不可用：'+e.message);return false;}
 }
 function update(dt){
  if(!active||!nav)return;
  let n=Number(keys.has('W'))-Number(keys.has('S')),e=Number(keys.has('D'))-Number(keys.has('A'));
  const length=Math.hypot(n,e);if(length>0){
   const speed=2.15*clamp(dt,0,.12)/Math.max(1,length),dx=(Math.sin(yaw)*n-Math.cos(yaw)*e)*speed,dz=(Math.cos(yaw)*n+Math.sin(yaw)*e)*speed;
   const p=nav.position,[x0,x1,z0,z1]=selection.scope.bounds,margin=.25;
   // Keep session within validated / intentionally bounded route region, not a
   // fake collision wall. State the reason when scope, rather than mesh, stops travel.
   if(p[0]+dx<x0+margin||p[0]+dx>x1-margin||p[2]+dz<z0+margin||p[2]+dz>z1-margin){
    if(Date.now()-lastNotice>700){notice(label()+' · 已到当前实走范围边缘');lastNotice=Date.now();}
   }else{
    const r=nav.move(dx,dz);if(!r.ok&&Date.now()-lastNotice>700){let reason={no_climbable_support:'前方无可踏地面／坡度过大',unsupported_footprint:'前方边缘或踏面不足',excessive_step:'前方台阶过高',mesh_capsule_collision:'实体挡住人体通行'}[r.blocked?.code]||'无法通过';
     notice(label()+' · '+reason);lastNotice=Date.now();}
    else if(r.ok&&Date.now()-lastNotice>1000)notice(label()+' · WASD／方向键；拖动观察');
   }
   updatePose();
  }
 }
 on(button,'click',e=>{if(active){exit();return;}if(!pending)void enter();},false);
 on(exitButton,'click',()=>exit(),false);
 // One input owner. Block all existing scene and rule commands while island
 // inspection is active; the clock and old role-selection state remain frozen.
 on(doc,'click',e=>{if(!active&&!pending)return;if(inControls(e)||e.target.closest?.('#capture'))return;let el=e.target.closest?.('button,select,input,a');if(el){consume(e);api.toast?.('请先退出岛岸实走，再切换场景或规则。');}},true);
 for(let ev of ['input','change'])on(doc,ev,e=>{if((active||pending)&&!inControls(e)){consume(e);api.toast?.('岛岸实走中不推进规则或切换场景。');}},true);
 on(doc,'keydown',e=>{if(!active)return;let k=moveKeys.get(e.code);if(k){consume(e);keys.add(k);api.invalidate?.();}else if(e.code==='Escape'){consume(e);exit();}else if(e.code==='KeyR'||e.code==='KeyE'||e.code==='KeyH'){consume(e);}},true);
 on(doc,'keyup',e=>{let k=moveKeys.get(e.code);if(active&&k){consume(e);keys.delete(k);}},true);
 on(canvas,'pointerdown',e=>{if(!active)return;consume(e);canvas.focus({preventScroll:true});if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture?.(e.pointerId);}catch(_){}},true);
 on(canvas,'pointermove',e=>{if(!active)return;consume(e);if(!drag||drag.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.0043;pitch=clamp(pitch-(e.clientY-drag.y)*.0043,-1.35,1.35);drag.x=e.clientX;drag.y=e.clientY;updatePose();},true);
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])on(canvas,ev,e=>{if(!active)return;consume(e);if(drag?.id===e.pointerId)drag=null;},true);
 on(canvas,'wheel',e=>{if(active)consume(e);},{capture:true,passive:false});
 on(canvas,'dblclick',e=>{if(active)consume(e);},true);
 for(let b of panel.querySelectorAll('[data-island-move]')){
  const k=b.dataset.islandMove;
  on(b,'pointerdown',e=>{if(!active)return;consume(e);try{b.setPointerCapture?.(e.pointerId);}catch(_){}keys.add(k);api.invalidate?.();},false);
  for(let ev of ['pointerup','pointercancel','lostpointercapture'])on(b,ev,e=>{keys.delete(k);if(active)consume(e);},false);
 }
 on(win,'blur',()=>{keys.clear();drag=null;});on(doc,'visibilitychange',()=>{if(doc.hidden){keys.clear();drag=null;}});
 return{enter,exit,update,dispose(){exit();for(const [e,t,f,o] of listener)e?.removeEventListener(t,f,o);},get active(){return active},get pending(){return pending},getState(){return{active,pending,...(selection?{station:selection.station,face:selection.face,scope:selection.scope.label,position:nav?.position,triangles:nav?.stats.triangles}:{}),scoring:false};}};
}
return{mount,SCOPES};});
