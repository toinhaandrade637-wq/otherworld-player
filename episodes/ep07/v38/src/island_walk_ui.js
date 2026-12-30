/* Independent island inspection walk: no game mutation, no shouldercam teleport,
 * preserves current camera view and input ownership. The native UI owns only
 * this first-person movement while active. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EP07IslandWalkUI=api})(globalThis,function(){'use strict';
const SCOPES={
 1:{bounds:[-32,32,18,58],label:'七户、上院、后山坡道及沿海渔棚连续实走；自然陡坡不可攀爬'},
 2:{bounds:[-35,35,18,55],label:'五白屋窄街、坡道、各门与中央阁楼连续实走'},
 3:{bounds:[-66,66,9,75],label:'接驳岸至晒网维修、8屋及2后仓、两艇连续实走'},
 4:{bounds:[-68,68,19,75],label:'厂街、48级钢梯与8米平台、80级高架维修廊、后厂仓连续实走；竖梯不作为通路'},
 5:{bounds:[-35,35,18,67],label:'双石梯与四房后室、维修工作区及倒面背梯连续实走'},
 6:{bounds:[-57,57,9,75],label:'主岸、源装载与卸货操作区、货仓门和四段维修梯至弯轨连续实走（机器暂停）'}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function mount(api){
 const T=api.T,camera=api.camera,canvas=api.canvas,doc=api.document||document,win=api.window||window;
 const Nav=api.Nav||win.EP07IslandNav;if(!T||!camera||!canvas||!Nav)throw Error('missing actual island walk dependencies');
 const shipButton=doc.getElementById('shipWalk'),button=doc.getElementById('islandWalk'),panel=doc.getElementById('islandWalkPanel'),status=doc.getElementById('islandWalkStatus'),exitButton=doc.getElementById('islandWalkExit'),gateButton=doc.getElementById('islandWalkWatergate');
 if(!button||!panel||!status||!exitButton)throw Error('missing island walk UI');
 let active=false,pending=false,nav=null,group=null,saved=null,selection=null,yaw=0,pitch=0,drag=null,keys=new Set(),ticket=0,lastNotice=0,crossCache=null,watergate=null;
 const listener=[],on=(el,type,fn,opt=true)=>{el?.addEventListener(type,fn,opt);listener.push([el,type,fn,opt]);};
 const label=()=>{if(!selection)return '';const face=selection.face==='B'?'真实倒面':'水上正立',link=!!api.getPassengerLink?.(selection)?.provider?.active?.(),route=link?'人行接驳桥已开 · 可原路返回':'船岸未接通 · 不可跨海';return selection.kind==='ship'?'船舱与甲板 · '+face+' · 自由实走（不计分） · '+route:'第'+selection.station+'岛 · '+face+' · '+selection.scope.label+' · '+route+' · 钥匙窗不是通行门';};
 const notice=(m)=>{if(status.textContent!==m){status.textContent=m;api.invalidate?.();}};
 const consume=(e)=>{e.preventDefault?.();e.stopImmediatePropagation?.();};
 const moveKeys=new Map([['KeyW','W'],['ArrowUp','W'],['KeyS','S'],['ArrowDown','S'],['KeyA','A'],['ArrowLeft','A'],['KeyD','D'],['ArrowRight','D']]);
 const inControls=e=>e.target===button||e.target===shipButton||e.target===exitButton||e.target===gateButton||panel.contains(e.target);
 // The inverted ship frame is reflected (negative determinant), while the
 // inverted island is a real 180-degree rotation (positive determinant).
 // Horizontal controls must follow the SCREEN axes, not fixed mesh X.
 const handedness=()=>group?.matrixWorld?.determinant()<0?-1:1;
 function gateControl(){if(!gateButton)return;const eligible=active&&selection?.kind==='ship'&&!pending&&!!api.canWatergate?.(selection);gateButton.hidden=!eligible&&!watergate;gateButton.disabled=!!watergate;gateButton.textContent=watergate?'水幕移动中':'水幕换面 E';}
 function beginWatergate(){
  if(!active||pending||watergate||selection?.kind!=='ship'||nav?.actor?.frame!=='ship'||!api.canWatergate?.(selection))return false;
  const p=nav.worldPose(),plan=api.prepareWatergate?.(selection,p,camera);
  if(!plan?.ok){api.toast?.('请步行至航行母船右舷门内的真实水幕接驳位。');return false;}
  const dest=api.createShipNav?.(plan.toFace,{...selection,face:plan.toFace,kind:'ship'}),dstGroup=api.getShipGroup?.(plan.toFace);
  if(!dest||!dstGroup||!dest.spawnAtWorld?.(plan.endWorld)?.ok||dest.worldPose().position.distanceTo(plan.endWorld)>.025){plan.dispose();api.toast?.('另一面没有实际安全脚点，水幕暂不可用。');return false;}
  watergate={plan,dest,dstGroup,frame:null};keys.clear();drag=null;exitButton.disabled=true;button.disabled=true;gateControl();return true;
 }
 function updateWatergate(dt){
  if(!watergate)return false;
  const w=watergate,delta=Math.min(.05,Math.max(0,dt)),p=w.aborting?w.plan.sample(Math.max(0,(w.frame?.t??0)-delta)):w.plan.advance(delta);if(!p){if(!w.aborting){w.aborting=true;api.toast?.('本段实体换面未通过，沿已走路径安全返回起点。');}else api.toast?.('无法继续验证水幕逆向动作，保持当前真实画面。');return false;}
  w.frame=p;camera.position.copy(p.eye);camera.quaternion.copy(p.quaternion);camera.up.copy(p.up);camera.updateMatrixWorld(true);api.setTarget?.(p.target);api.onWatergateView?.(p.eye.y<0?'B':'A');
  notice((w.aborting?'真实母船水幕 · 安全返回 · ':'真实母船水幕 · ')+({opening:'承台与门正在展开',approach:'沿实际承台接近水幕',crossing:'连续换面',return:'沿另一面承台返回',closing:'承台与门收回'}[p.phase]||p.phase)+' · 不计时不计分');
  api.invalidate?.();
  if(w.aborting&&w.plan.elapsed<=1e-7){w.plan.dispose();watergate=null;exitButton.disabled=button.disabled=false;api.onWatergateView?.(selection.face);gateControl();updatePose();if(w.exitAfter)return exit();notice(label()+' · 已原路回到真实脚点。');return true;}
  if(!w.aborting&&w.plan.elapsed>=w.plan.total-1e-7){
   const actual=w.dest.spawnAtWorld(p.foot);if(!actual?.ok||w.dest.worldPose().position.distanceTo(p.foot)>.025){w.aborting=true;api.toast?.('另一面脚点更新失败，沿水幕原路返回。');return false;}w.plan.dispose();
   nav=w.dest;group=w.dstGroup;group.updateWorldMatrix(true,false);const worldDir=camera.getWorldDirection(new T.Vector3()),d=worldDir.transformDirection(group.matrixWorld.clone().invert());yaw=Math.atan2(d.x,d.z);pitch=clamp(Math.atan2(d.y,Math.hypot(d.x,d.z)),-1.35,1.35);
   selection={...selection,face:w.plan.toFace,entrySight:null};crossCache={station:selection.station,face:selection.face,ship:{nav,group},island:null};watergate=null;
   exitButton.disabled=button.disabled=false;api.onWatergateView?.(selection.face);gateControl();updatePose();notice(label()+' · 已沿真实水幕抵达另一面，可继续步行。');api.onWatergateComplete?.(selection);return true;
  }
  return true;
 }
 function updatePose(){
  if(!active||!nav||!group||watergate)return;
  const p=nav.worldPose(),h=Math.cos(pitch),dir=new T.Vector3(Math.sin(yaw)*h,Math.sin(pitch),Math.cos(yaw)*h).transformDirection(group.matrixWorld);
  camera.position.copy(p.eye);camera.up.copy(p.up);camera.lookAt(p.eye.clone().add(dir));api.setTarget?.(p.eye.clone().add(dir));api.invalidate?.();gateControl();
 }
 // Two visible inspection walk controls share one controller but keep their
 // launch intent explicit. The host decides which real footprint to enter.
 if(shipButton){shipButton.hidden=false;shipButton.style.display='';shipButton.textContent='船内／甲板实走';shipButton.title='船内和甲板自由勘景，不参与计分';}
 button.hidden=false;button.style.display='';button.textContent='岛岸实走';button.title='真实岛岸独立实走，不参与计分';
 function activateUI(){canvas.tabIndex=0;canvas.focus({preventScroll:true});panel.classList.remove('hide');button.disabled=false;button.textContent=selection?.kind==='island'?'退出岛岸实走':'岛岸实走';button.setAttribute('aria-pressed',selection?.kind==='island'?'true':'false');button.classList.toggle('active',selection?.kind==='island');if(shipButton){shipButton.disabled=false;shipButton.textContent=selection?.kind==='ship'?'退出船内／甲板实走':'船内／甲板实走';shipButton.setAttribute('aria-pressed',selection?.kind==='ship'?'true':'false');shipButton.classList.toggle('active',selection?.kind==='ship');}exitButton.textContent='退出实走';notice(label()+' · WASD／方向键；拖动观察；可切换地点');}
 function resetUI(){panel.classList.add('hide');button.textContent='岛岸实走';button.removeAttribute('aria-pressed');button.classList.remove('active');button.disabled=false;if(shipButton){shipButton.textContent='船内／甲板实走';shipButton.removeAttribute('aria-pressed');shipButton.classList.remove('active');shipButton.disabled=false;}exitButton.textContent='退出实走';}
 function exit(){if(watergate){watergate.aborting=true;watergate.exitAfter=true;api.toast?.('正在沿实际水幕原路返回，回到脚点后退出。');return false;}if(!active&&!pending)return false;++ticket;const was=active,prev=selection,s=saved;pending=false;active=false;keys.clear();drag=null;nav=null;group=null;selection=null;saved=null;crossCache=null;resetUI();
  if(was){if(api.leaveWalkView)api.leaveWalkView(prev,s);else api.invalidate?.();}else if(s)api.restoreView(s);api.invalidate?.();return true;
 }
 function specFrom(input={}){const base=api.getWalkSpec?.()||{};let x={...base,...input};x.station=Number(x.station??api.getStation());x.face=x.face==='B'||x.face==='lower'?'B':x.face==='A'||x.face==='upper'?'A':api.getMode()==='lower'?'B':'A';x.kind=x.kind==='ship'?'ship':'island';if(!Array.isArray(x.eye))x.eye=camera.position.toArray();if(!Array.isArray(x.target))x.target=camera.position.clone().add(camera.getWorldDirection(new T.Vector3())).toArray();return x;}
 function viewAngles(spec,actual){let v=new T.Vector3(...spec.target).sub(new T.Vector3(...spec.eye));if(v.lengthSq()<1e-9)return{yaw:spec.kind==='ship'?Math.PI/2:0,pitch:0};let inv=actual.matrixWorld.clone().invert();v.transformDirection(inv);const horizontal=Math.hypot(v.x,v.z);return{yaw:horizontal>.01?Math.atan2(v.x,v.z):(spec.kind==='ship'?Math.PI/2:0),pitch:clamp(Math.atan2(v.y,horizontal),-.65,.65)};}
 // A valid foot point is not sufficient if the initial look direction is
 // directly into a railing. Keep requested heading when physically clear;
 // otherwise rotate, without moving the body, to the closest usable heading.
 function reachableHeading(candidate,requested,kind){
  const p=candidate.position;if(!p)return requested;
  const clearance=angle=>{let y=p[1],ok=0;for(let d=.03;d<=1.05+.001;d+=.03){const x=p[0]+Math.sin(angle)*d,z=p[2]+Math.cos(angle)*d;let r=kind==='island'?candidate.legal(x,y,z):candidate.legalLocal?.(x,z,'ship');if(!r?.ok)break;if(r.position)y=r.position[1];else if(r.foot)y=r.foot.y;ok=d;}return ok;};
  let best={a:requested,c:clearance(requested)};if(best.c>=.75)return requested;
  for(let i=1;i<=16;i++)for(let side of [1,-1]){let a=requested+side*i*Math.PI/16,c=clearance(a);if(c>=.75)return a;if(c>best.c+.03)best={a,c};}
  return best.a;
 }
 // The outside director composition aims at a landmark, often through a
 // wall that is appropriate at a distance. A nearby legal interior footpoint
 // cannot inherit that heading blindly. Choose ONLY once, at explicit entry:
 // true eye/FOV rays plus a realistic forward walk. No auto-turn after input.
 function entryView(candidate,ang,actual,spec){
  if(spec.kind!=='island'||typeof candidate.trace!=='function')return{yaw:reachableHeading(candidate,ang.yaw,spec.kind),pitch:ang.pitch,sight:null};
  const p=candidate.position,pose=candidate.worldPose?.();if(!p||!pose?.eye)return{...ang,sight:null};
  const eyeY=actual.worldToLocal(pose.eye.clone()).y-p[1],coarse=!spec.freeView&&['dock','dock-lower','overview','hero','horizon','aerial'].includes(spec.cameraKey);
  const wantedPitch=coarse?clamp(ang.pitch,-.14,.14):ang.pitch,vt=Math.tan(65*Math.PI/360),ht=vt*Math.max(.4,camera.aspect||1),far=30;
  function visible(at,a,b){
   const sy=Math.sin(a),cy=Math.cos(a),sp=Math.sin(b),cp=Math.cos(b),f=[sy*cp,sp,cy*cp],r=[-cy,0,sy],u=[-sy*sp,cp,-cy*sp],eye=[at[0],at[1]+eyeY,at[2]],hits=[];
   for(const x of [-.80,-.40,0,.40,.80])for(const y of [-.65,0,.65]){const q=f.map((v,i)=>v+r[i]*x*ht+u[i]*y*vt),n=Math.hypot(...q),h=candidate.trace(eye,q.map(v=>v/n),far);hits.push(h?.t??far);}
   const mid=hits[7],sorted=hits.slice().sort((a,b)=>a-b);return{center:mid,median:sorted[7],near:hits.filter(v=>v<1.65).length,samples:hits.length};
  }
  function walk(a,limit){let q=p.slice(),distance=0,preview=q;const dx=Math.sin(a),dz=Math.cos(a),step=.10;
   for(let d=step;d<=limit+.0001;d+=step){const hit=candidate.legal(p[0]+dx*d,q[1],p[2]+dz*d);if(!hit?.ok)break;q=hit.position;distance=d;if(d<=1.8+.0001)preview=q;}
   return{length:distance,preview};
  }
  function assess(a,b,delta){const now=visible(p,a,b),path=walk(a,coarse?3.2:1.1),ahead=path.length>=1.7?visible(path.preview,a,b):now;
   // A whole rendered view of a nearby surface is not a useful starting
   // composition. At coarse entries leave space for roughly a second's W
   // movement, with actual geometry tested again at its future eye.
   const open=coarse?path.length>=2.35&&now.center>=3.0&&now.near<=6&&ahead.center>=1.65&&ahead.near<=9
    :path.length>=.70&&(now.center>=1.2||now.near<=8);
   const score=Math.min(3.2,path.length)*1.35+Math.min(now.center,5)*.52+Math.min(ahead.center,4)*.40+(15-now.near)*.14+(15-ahead.near)*.08-delta*.30;
   return{a,b,delta,now,ahead,path,open,score};
  }
  const requested=assess(ang.yaw,wantedPitch,0);let chosen=requested,best=requested,bestWalk=requested.path.length>=.70?requested:null;
  if(!requested.open){
   let found=null;
   for(let i=1;i<=16&&!found;i++){let d=i*Math.PI/16,ring=[];
    // At each angular distance test both genuine directions before choosing.
    for(const sign of [1,-1]){const q=assess(ang.yaw+sign*d,wantedPitch,d);ring.push(q);if(q.score>best.score)best=q;if(q.path.length>=.70&&(!bestWalk||q.score>bestWalk.score))bestWalk=q;}
    const good=ring.filter(q=>q.open).sort((a,b)=>b.score-a.score);if(good.length)found=good[0];
   }
   chosen=found||bestWalk||best;
  }
  const changed=Math.abs(chosen.a-ang.yaw)>.0001||Math.abs(chosen.b-ang.pitch)>.0001;
  return{yaw:chosen.a,pitch:chosen.b,sight:{changed,coarse,requested:{yaw:ang.yaw,pitch:ang.pitch,center:requested.now.center,near:requested.now.near,walk:requested.path.length,ahead:requested.ahead.center},chosen:{yaw:chosen.a,pitch:chosen.b,center:chosen.now.center,near:chosen.now.near,walk:chosen.path.length,ahead:chosen.ahead.center,open:chosen.open},rays:15}};
 }
 function localDefaultSpawn(candidate,actual,spec){if(typeof candidate.findSpawn==='function'){let eye=actual.worldToLocal(new T.Vector3(...spec.eye)),target=actual.worldToLocal(new T.Vector3(...spec.target)),q=candidate.findSpawn([eye.x,eye.y-1.66,eye.z],[[target.x,target.y,target.z],[0,.0235,20.6]]);if(q?.ok)return q;}
  const q=actual.worldToLocal(new T.Vector3(...spec.eye));for(let [x,y,z] of [[q.x,q.y-1.66,q.z],[0,.0235,20.6]]){let a=candidate.legal(x,y,z,true);if(a.ok)return a;}return {ok:false,code:'no_climbable_support'};
 }
 function buildIslandNav(actual,station,face){actual.updateWorldMatrix(true,false);const seaY=actual.worldToLocal(new T.Vector3(0,0,0)).y;const provider=actual.userData?.ep07WalkProvider||api.getIslandWalkProvider?.(station,face)||null;return Nav.create(T,actual,{minHeight:seaY+.035,radius:.25,height:1.79,step:.205,maxSlope:38,provider,extraGroups:api.getExtraGroups?.(station,face)||[]});}
 async function relocate(input={},first=false){
  if(api.canInspect?.()===false){api.toast?.('正式试炼不能进入普通勘景步行。');return false;}if(watergate){api.toast?.('水幕连续换面完成后才可定位其他机位。');return false;}if(pending||(!active&&!first))return false;if(api.shipActive?.()||api.tourActive?.()){api.toast?.('请先结束剧情交接或连续穿水，再自由步行。');return false;}
  const spec=specFrom(input),station=spec.station,face=spec.face,kind=spec.kind,scope=kind==='ship'?{bounds:[-18.75,18.75,-2.15,7.05],label:'船内、实际舱门及甲板'}:SCOPES[station];if(!scope)return false;
  const old=active?{nav,group,selection,yaw,pitch,saved,crossCache}:null;if(!old)saved=api.captureView();const id=++ticket;keys.clear();drag=null;api.pauseView?.();pending=true;button.disabled=true;notice('正在定位真实可站脚点…');api.invalidate?.();
  await new Promise(r=>setTimeout(r,0));if(id!==ticket)return false;
  try{
   const actual=kind==='ship'?api.getShipGroup?.(face):api.getIsland(station,face);if(!actual)throw Error('未找到该地点实际场景');actual.updateMatrixWorld(true);
   const candidate=kind==='ship'?api.createShipNav?.(face,spec):buildIslandNav(actual,station,face);if(!candidate)throw Error('未加载实际动线');
   let found=kind==='ship'?candidate.findSpawn?.(spec):api.findIslandSpawn?await api.findIslandSpawn(candidate,actual,spec):localDefaultSpawn(candidate,actual,spec);if(!found?.ok)throw Error(found?.code||'没有满足真实地面与人体碰撞的脚点');
   if(kind==='island'&&!candidate.position){let p=found.position;if(!Array.isArray(p))throw Error('找不到合法脚点坐标');let sp=candidate.spawn(p[0],p[2],p[1]);if(!sp.ok)throw Error(sp.code);}
   if(kind==='ship'&&!candidate.position)throw Error('船体脚点未初始化');if(id!==ticket)return false;
   // Actual ship/shore geometry stays at this frozen director time while
   // walking. Prepare both legitimate navigation meshes during the explicit
   // entry/loading state, NOT when the player first reaches the seam.
   // The world point is still independently validated on EVERY crossing.
   const cache={station,face,ship:null,island:null};cache[kind]={nav:candidate,group:actual};
   if(api.getPassengerLink?.({station,face,kind})?.provider?.active?.()){
    notice('正在核验真实船岸接驳与岛面支撑…');await new Promise(r=>setTimeout(r,0));if(id!==ticket)return false;
    if(kind==='ship'){const island=api.getIsland(station,face);if(island)cache.island={group:island,nav:buildIslandNav(island,station,face)};}
    else{const ship=api.getShipGroup(face),v=api.createShipNav(face,spec);if(ship&&v)cache.ship={group:ship,nav:v};}
   }
   crossCache=cache;
   selection={station,face,scope,kind,cameraKey:spec.cameraKey||null};group=actual;nav=candidate;const ang=entryView(candidate,viewAngles(spec,actual),actual,spec);yaw=ang.yaw;pitch=ang.pitch;selection.entrySight=ang.sight;drag=null;keys.clear();
   // Only a committed destination changes scene and preserves the one active walk mode.
   api.beginView(face,kind,spec);if(spec.ordinaryView)saved=spec.ordinaryView;pending=false;active=true;camera.fov=65;camera.updateProjectionMatrix();activateUI();if(ang.sight?.changed)notice(label()+(ang.sight.chosen.open?' · 同一真实脚点已选开阔入场朝向':' · 同一真实脚点已调整初始朝向')+'；可自由拖动观察');else if(found.connectedEntry&&!found.exact)notice(label()+' · 已定位到与靠岸相连的真实步道；可继续自由步行');updatePose();return true;
  }catch(e){pending=false;if(old){nav=old.nav;group=old.group;selection=old.selection;yaw=old.yaw;pitch=old.pitch;saved=old.saved;crossCache=old.crossCache;active=true;try{api.rollbackRelocation?.(spec,old.selection);if(!api.rollbackRelocation)api.beginView(selection.face,selection.kind,selection);}catch(_){}activateUI();updatePose();api.toast?.('该机位无合法落脚点，保留原实走地点：'+e.message);}
    else{active=false;const previous=saved;saved=null;nav=null;group=null;selection=null;crossCache=null;resetUI();if(previous)api.restoreView(previous);api.toast?.('步行定位暂不可用：'+e.message);}return false;}
 }
 function enterAtCamera(spec={}){if(active)return Promise.resolve(false);return relocate(spec,true);}
 // Legacy callers remain compatible; all launch the same controller.
 function enter(kind){return enterAtCamera(typeof kind==='string'?{kind}:kind||{});}
 // Continuously transfer the same physical footpoint across the dedicated gangway,
 // not across the sealed key exchange glass. A director camera relocation is separate.
 let lastCross=0;
 function crossPassenger(){
  if(!active||pending||!selection||Date.now()-lastCross<350)return false;
  const link=api.getPassengerLink?.(selection);if(!link||!link.provider?.active?.()||Number(link.station)!==Number(selection.station)||!link.frame)return false;
  const oldPose=nav.worldPose();if(!oldPose)return false;const foot=oldPose.position.clone(),local=link.frame.worldToLocal(foot.clone());
  const lane=link.provider[selection.face==='B'?'lower':'upper'],start=lane?.start||[3.85,local.y,6.70],end=lane?.end||[3.85,local.y,20.65],dx=end[0]-start[0],dz=end[2]-start[2],len=Math.hypot(dx,dz);if(len<.1)return false;const rx=local.x-start[0],rz=local.z-start[2],along=(rx*dx+rz*dz)/len,across=(-rx*dz+rz*dx)/len;
  const toIsland=selection.kind==='ship'&&nav.actor?.frame==='passenger'&&along>=len-.40&&along<=len+.60;
  const toShip=selection.kind==='island'&&along<=1.10&&along>=-.25;
  if((!toIsland&&!toShip)||Math.abs(across)>.68)return false;
  let next,actual,kind=toIsland?'island':'ship';try{
    const cached=crossCache?.station===selection.station&&crossCache?.face===selection.face?crossCache[kind]:null;
    if(toIsland){actual=cached?.group||api.getIsland(selection.station,selection.face);if(!actual)return false;actual.updateWorldMatrix(true,false);const q=actual.worldToLocal(foot.clone());next=cached?.nav||buildIslandNav(actual,selection.station,selection.face);if(crossCache)crossCache.island={group:actual,nav:next};let legal=next.legal(q.x,q.y,q.z,true);if(!legal.ok||Math.abs(legal.position[1]-q.y)>.035)return false;if(!next.resumeAtWorld?.(foot)?.ok)return false;}
    else{actual=cached?.group||api.getShipGroup(selection.face);next=cached?.nav||api.createShipNav(selection.face,{...selection,kind:'ship'});if(actual&&next&&crossCache)crossCache.ship={group:actual,nav:next};if(!actual||!next?.spawnAtWorld?.(foot).ok)return false;}
    const actualFoot=next.worldPose()?.position;if(!actualFoot||actualFoot.distanceTo(foot)>.036)return false;
    // Maintain world yaw/pitch even when the underside island group mirrors its local X axis.
    const worldDir=camera.getWorldDirection(new T.Vector3());actual.updateWorldMatrix(true,false);let v=worldDir.transformDirection(actual.matrixWorld.clone().invert());yaw=Math.atan2(v.x,v.z);pitch=clamp(Math.atan2(v.y,Math.hypot(v.x,v.z)),-1.35,1.35);group=actual;nav=next;selection={...selection,kind,scope:kind==='island'?SCOPES[selection.station]:{label:'船内、实际舱门及甲板'},cameraKey:'passenger'};lastCross=lastNotice=Date.now();api.onContinuousCross?.(selection);notice(label()+' · 已沿真实人行接驳桥进入'+(kind==='island'?'岸上':'船体'));updatePose();return true;
  }catch(e){api.toast?.('当前接驳未能形成安全步行连通：'+e.message);return false;}
 }
 function update(dt){
  if(!active||pending||!nav)return;
  if(watergate){updateWatergate(dt);return;}gateControl();
  let n=Number(keys.has('W'))-Number(keys.has('S')),rawE=Number(keys.has('D'))-Number(keys.has('A'));
  const length=Math.hypot(n,rawE);if(length>0){
   // Ship nav caps each movement at .12s while land nav can be fed .25s.
   // Use uniform short physical steps on both, checking the real frame seam
   // after each movement. Low FPS no longer changes speed by route side or
   // hops across the mouth of the bridge; camera commits once per UI update.
   let left=clamp(dt,0,.25),r={ok:true};
   while(left>1e-7){const e=rawE*handedness(),step=Math.min(.03,left),speed=2.15*step/Math.max(1,length),dx=(Math.sin(yaw)*n-Math.cos(yaw)*e)*speed,dz=(Math.cos(yaw)*n+Math.sin(yaw)*e)*speed;
    r=nav.move(dx,dz);const didCross=crossPassenger();if(!r.ok&&!didCross)break;left-=step;
   }if(!r.ok&&Date.now()-lastNotice>700){let reason={no_climbable_support:'前方无可踏地面／坡度过大',unsupported_footprint:'前方边缘或踏面不足',excessive_step:'前方台阶过高',mesh_capsule_collision:'实体挡住人体通行',waterline:'水边没有可步行地面'}[r.blocked?.code]||'无法通过';notice(label()+' · '+reason);lastNotice=Date.now();}
   else if(r.ok&&Date.now()-lastNotice>1000){notice(label()+' · WASD／方向键；拖动观察');lastNotice=Date.now();}
   updatePose();
  }
 }
 // The host binds the two visible launch buttons after the controller is
 // mounted. Keeping this optional avoids two competing handlers in production.
 if(api.bindButtons!==false){
  on(button,'click',e=>{if(active){exit();return;}if(!pending)void enter('island');},false);
  on(shipButton,'click',e=>{if(active){exit();return;}if(!pending)void enter('ship');},false);
 }
 on(exitButton,'click',()=>exit(),false);if(gateButton)on(gateButton,'click',e=>{consume(e);beginWatergate();},false);
 // One input owner. Block all existing scene and rule commands while island
 // inspection is active; the clock and old role-selection state remain frozen.
 on(doc,'click',e=>{if(!active&&!pending)return;if(inControls(e)||e.target.closest?.('#capture'))return;if(active&&!pending&&e.target.closest?.('[data-cam],[data-station],[data-mode],#interior,#overview'))return;let el=e.target.closest?.('button,select,input,a');if(el){consume(e);api.toast?.('请先退出自由实走，再切换场景或规则。');}},true);
 for(let ev of ['input','change'])on(doc,ev,e=>{if((active||pending)&&!inControls(e)){consume(e);api.toast?.('自由实走中不推进规则或切换场景。');}},true);
 on(doc,'keydown',e=>{if(!active)return;if(watergate){consume(e);if(e.code==='Escape')exit();return;}if(e.code==='KeyE'&&api.canWatergate?.(selection)){consume(e);beginWatergate();return;}let k=moveKeys.get(e.code);if(k){consume(e);keys.add(k);api.invalidate?.();}else if(e.code==='Escape'){consume(e);exit();}else if(e.code==='KeyR'||e.code==='KeyE'||e.code==='KeyH'){consume(e);}},true);
 on(doc,'keyup',e=>{let k=moveKeys.get(e.code);if(active&&k){consume(e);keys.delete(k);}},true);
 on(canvas,'pointerdown',e=>{if(!active)return;consume(e);if(watergate)return;canvas.focus({preventScroll:true});if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture?.(e.pointerId);}catch(_){}},true);
 on(canvas,'pointermove',e=>{if(!active)return;consume(e);if(watergate)return;if(!drag||drag.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.0043*handedness();pitch=clamp(pitch-(e.clientY-drag.y)*.0043,-1.35,1.35);drag.x=e.clientX;drag.y=e.clientY;updatePose();},true);
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])on(canvas,ev,e=>{if(!active)return;consume(e);if(drag?.id===e.pointerId)drag=null;},true);
 on(canvas,'wheel',e=>{if(active)consume(e);},{capture:true,passive:false});
 on(canvas,'dblclick',e=>{if(active)consume(e);},true);
 for(let b of panel.querySelectorAll('[data-island-move]')){
  const k=b.dataset.islandMove;
  on(b,'pointerdown',e=>{if(!active)return;consume(e);try{b.setPointerCapture?.(e.pointerId);}catch(_){}keys.add(k);api.invalidate?.();},false);
  for(let ev of ['pointerup','pointercancel','lostpointercapture'])on(b,ev,e=>{keys.delete(k);if(active)consume(e);},false);
 }
 on(win,'blur',()=>{keys.clear();drag=null;});on(doc,'visibilitychange',()=>{if(doc.hidden){keys.clear();drag=null;}});
 return{enter,enterShip:()=>enter('ship'),enterAtCamera,relocate:(spec)=>relocate(spec,false),exit,update,dispose(){if(watergate){watergate.plan.dispose();watergate=null;}exit();for(const [e,t,f,o] of listener)e?.removeEventListener(t,f,o);},beginWatergate,get watergateActive(){return !!watergate},get active(){return active},get pending(){return pending},getState(){return{active,pending,watergate:watergate?{phase:watergate.frame?.phase||'opening',t:watergate.plan.elapsed,total:watergate.plan.total,from:watergate.plan.sourceFace,to:watergate.plan.toFace,foot:watergate.frame?.foot?.toArray()??null}:null,...(selection?{kind:selection.kind,station:selection.station,face:selection.face,cameraKey:selection.cameraKey,entrySight:selection.entrySight||null,frame:nav?.actor?.frame||selection.kind,scope:selection.scope.label,position:nav?.position,heading:yaw,blocked:nav?.last?.code||nav?.last?.blocked?.code||null,triangles:nav?.stats.triangles}:{}),scoring:false};}};
}
return{mount,SCOPES};});
