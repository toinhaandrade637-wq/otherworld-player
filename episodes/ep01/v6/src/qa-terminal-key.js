/* Standalone explicit terminal checkpoints, never loaded by index.html.
 * No production shortcut or probe replacement. Normal named UI commands,
 * actual production geometry/controller and observed manual clock steps. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports){module.exports=api;return;}api.mount(root);
})(globalThis,function(){
'use strict';
const assert=(ok,msg)=>{if(!ok)throw Error(msg)},clone=x=>JSON.parse(JSON.stringify(x)),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),eps=1e-7;
const ids=['zhou','lin','cheng','ji','aye','chen'];
function makeContext(w,api,io={}){
 const I=api.firstLive,C=I?.controller,F=I?.final,V=api.story?.view,D=w.EP01Story,T=w.THREE,K=F?.probes?.keyPhysics;
 assert(I&&C&&F&&V&&D&&T&&K&&F.probes.palmSurface&&F.probes.keySeated&&F.probes.palmBlocked,'实际终端候选 API 未就绪，禁止建立检查点');
 assert(typeof C.probes.visible==='function'&&typeof C.probes.contact==='function'&&typeof F.probes.keyBodyClear==='function'&&w.EP01MechanicalContact,'实际光线／实体探针缺失');
 return {w,api,I,C,F,V,D,T,K,draw:io.draw||(()=>Promise.resolve()),say:io.say||(()=>{}),manual:0,manualGame:0,maxClockError:0,timings:[],events:[],requireDraw:io.requireDraw===true,drawRows:[],lastSerial:null,wallStarted:performance.now(),keyUUID:V.key.uuid,stage:'boot'};
}
function makeDenseMeetProbe(c){
const {T,V,K:phy}=c,W=c.api.world,L=c.w.EP01Layout;assert(W?.root&&W?.hooks?.greenMat&&c.w.EP01KeyDropPhysics?.create,'实际场景全身／脚底探针缺失');
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
const worldBox=o=>{const b=new T.Box3(),v=new T.Vector3(),p=o.geometry.attributes.position;if(o.isSkinnedMesh)o.skeleton.update();for(let i=0;i<p.count;i++){o.getVertexPosition(i,v);b.expandByPoint(v.applyMatrix4(o.matrixWorld));}return b;};
const meshProxy=o=>{let g=o.geometry;if(o.isSkinnedMesh){g=g.clone();const a=g.attributes.position,v=new T.Vector3();for(let i=0;i<a.count;i++){o.getVertexPosition(i,v);a.setXYZ(i,v.x,v.y,v.z);}g.morphAttributes={};}let m=new T.Mesh(g,o.material);if(!o.isSkinnedMesh&&o.morphTargetInfluences)m.morphTargetInfluences=o.morphTargetInfluences.slice();m.name=(()=>{let a=[];for(let p=o;p;p=p.parent)a.unshift(p.name||p.type);return a.slice(-5).join('/')+'@'+o.geometry.type;})();m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);m.updateMatrixWorld(true);return m;};
const actorSet=new Set(Object.values(V.actors)),underActor=o=>{for(let p=o;p;p=p.parent)if(actorSet.has(p))return true;return false;};
const supportNames=new Set(['greenMat','rug','floor12cmBoards','floorSupport']);const underSupport=o=>{for(let p=o;p;p=p.parent)if(supportNames.has(p.name)||p===W.hooks.greenMat||p===W.root.getObjectByName('rug')||p===W.root.getObjectByName('floor12cmBoards')||p===W.root.getObjectByName('floorSupport'))return true;return false;};
const ancestry=(o,target)=>{for(let p=o;p;p=p.parent)if(p===target)return true;return false;};
const sceneStatic=[];W.root.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position&&!underActor(o)&&!ancestry(o,V.stage)&&!underSupport(o)&&!o.userData.nonSolidDecal){o.updateWorldMatrix(true,false);sceneStatic.push(o);}});
return (c,moving,donor)=>{
 const actor=V.actors[moving],proxy=new T.Group(),ab=new T.Box3();actor.traverse(o=>{if(o.isMesh&&visible(o)&&o.geometry?.attributes.position){ab.union(worldBox(o));proxy.add(meshProxy(o));}});proxy.updateMatrixWorld(true);
 const others={};for(const [id,a] of Object.entries(V.actors))if(id!==moving){const group=new T.Group();a.traverse(o=>{if(o.isMesh&&visible(o)&&o.geometry?.attributes.position&&worldBox(o).intersectsBox(ab))group.add(meshProxy(o));});if(group.children.length)others[id]=group;}
 const canOverlap=o=>{if(!visible(o))return false;if(o.isInstancedMesh){if(new T.Box3().setFromObject(o).intersectsBox(ab))throw Error('真实实例几何可能相交，须单独核验 '+o.name);return false;}return (o.isSkinnedMesh||new T.Box3().setFromObject(o).intersectsBox(ab))&&worldBox(o).intersectsBox(ab);};
 const sceneCandidates=[];for(const o of sceneStatic)if(canOverlap(o))sceneCandidates.push(o);
 V.stage.traverse(o=>{if(o.isMesh&&visible(o)&&o.geometry?.attributes.position&&!underActor(o)&&!underSupport(o)&&!ancestry(o,V.key)&&!o.userData.nonSolidDecal&&canOverlap(o))sceneCandidates.push(o);});
 const solidScene=new T.Group();for(const o of sceneCandidates)solidScene.add(meshProxy(o));if(solidScene.children.length)others.scene=solidScene;
 const generic=c.w.EP01KeyDropPhysics.create(T,proxy,()=>[]),body=generic.bodyCrossings(others,[]),key=phy.bodyCrossings(V.actors,[donor]);
 const rig=V.cast.native(actor),feet={};for(const side of ['L','R']){const foot=rig['foot'+side],points=[];foot.traverse(o=>{if(o.isMesh&&visible(o)&&o.geometry?.attributes.position){const a=o.geometry.attributes.position,v=new T.Vector3();for(let j=0;j<a.count;j++){o.getVertexPosition(j,v);points.push(v.applyMatrix4(o.matrixWorld).clone());}}});let sole=Infinity;for(const v of points)sole=Math.min(sole,v.y);const low=points.filter(v=>v.y<=sole+.0001);let gap=Infinity,penetration=0,samples=0;const ray=new T.Raycaster();for(const v of low){ray.ray.origin.set(v.x,v.y+.025,v.z);ray.ray.direction.set(0,-1,0);ray.far=.05;const hits=ray.intersectObjects([W.hooks.greenMat,V.keyPad],true).filter(h=>h.point.y<=v.y+.01&&visible(h.object));if(hits.length){gap=Math.min(gap,v.y-hits[0].point.y);penetration=Math.min(penetration,v.y-hits[0].point.y);samples++;}}feet[side]={sole,maxLowRadius:Math.max(...points.filter(v=>v.y<L.GREEN_MAT.h+.004).map(v=>Math.hypot(v.x-actor.position.x,v.z-actor.position.z)),0),gap:Number.isFinite(gap)?gap:null,penetration,samples};}
 const p=c.C.actors[moving].p,centerClear=c.C.available(moving,p),cross=c.C.probes.footCrossing(moving,p,c.C.actors[moving].yaw);return {t:c.C.game.elapsed,p:p.slice(),bodyCount:body.count,bodyByMesh:body.byMesh,keyCount:key.count,keyByMesh:key.byMesh,sceneCandidates:sceneCandidates.map(o=>({name:o.name,parent:o.parent?.name,type:o.geometry.type,color:o.material?.color?.getHexString?.(),box:[worldBox(o).min.toArray(),worldBox(o).max.toArray()]})),otherCandidates:Object.keys(others).filter(id=>id!=='scene'),feet,centerClear,brownCross:cross};
};

}

function setStage(c,name){c.stage=name;c.say(name);}
function state(c){return c.C.game.getState()}
function clockAudit(c){return {manualSeconds:c.manual,actualGameSeconds:c.C.game.elapsed,manualGameSeconds:c.manualGame,maxError:c.maxClockError};}
const stageWallLimit=45*60*1000; // Safety only; original bounded simulation steps remain authoritative.
function drawAudit(c){
 let observer=null;try{observer=c.draw.report?.()||null;}catch(e){observer={reportError:String(e?.message||e)};}
 return {scope:c.requireDraw?'actual photo renderer + WebGL finish, then two visible compositor RAF opportunities; not measured display pixels/FPS':'native controller/geometry only; no GPU draw claim',count:c.drawRows.length,wallMs:performance.now()-c.wallStarted,frames:c.drawRows,...(observer?{observer}:{}),...(c.frameFailure?{frameFailure:c.frameFailure}:{})};
}
function pose(c){const p=c.K.capture();assert(p&&p.uuid===c.keyUUID,'同一实体钥匙身份丢失');return p}
function noPalms(c){assert(ids.every(id=>c.C.game.palms[id]===null),'检查点意外授予掌印');}
async function frame(c){
 const before=c.C.game.elapsed,prep=c.C.game.prepLeft,gap=c.C.game.gapLeft,phase=c.C.game.phase;let proof=null;
 try{
  proof=await c.draw();
  assert(Math.abs(c.C.game.elapsed-before)<eps&&Math.abs(c.C.game.prepLeft-prep)<eps&&Math.abs(c.C.game.gapLeft-gap)<eps&&c.C.game.phase===phase,'真实绘制等待中有额外时钟推进');
  if(c.requireDraw){
   assert(proof?.contextOK===true&&proof.visibleCanvas===true&&Number.isInteger(proof.serial)&&proof.serial>0&&Number.isFinite(proof.drawMs)&&proof.drawMs>=0&&proof.width>0&&proof.height>0&&proof.paintOpportunity===true,'缺少实际已完成的 WebGL 绘制证据');
   assert(c.lastSerial===null||proof.serial===c.lastSerial+1,'实际绘制帧序号不连续');
   assert(proof.elapsed===before&&proof.prepLeft===prep&&proof.gapLeft===gap&&proof.phase===phase&&proof.keyUUID===c.keyUUID,'实际绘制不是当前同一终端状态');
   c.lastSerial=proof.serial;c.drawRows.push({stage:c.stage,manual:c.manual,...proof});
   c.say(c.stage+' · 已观察帧 '+c.drawRows.length+' · 实体局钟 '+before.toFixed(3)+'s · 实际等待 '+((performance.now()-c.wallStarted)/1000).toFixed(1)+'s');
  }
 }catch(e){
  // Preserve the actual unaccepted simulation checkpoint. No retry,
  // rewind, fabricated receipt, additional tick or contact credit.
  c.frameFailure={stage:c.stage,manual:c.manual,expected:{elapsed:before,prepLeft:prep,gapLeft:gap,phase,keyUUID:c.keyUUID,previousSerial:c.lastSerial},actual:{elapsed:c.C.game.elapsed,prepLeft:c.C.game.prepLeft,gapLeft:c.C.game.gapLeft,phase:c.C.game.phase,keyUUID:c.V.key.uuid},proof,error:String(e?.message||e)};
  throw e;
 }
}
async function step(c,dt,draw=true){
 assert(dt>0&&dt<=.075+1e-12,'只允许观察到的 ≤75ms 手动步长');
 const game=c.C.game,before=game.elapsed,prep=game.phase==='prep'?game.prepLeft:0,gap=game.phase==='gap'?game.gapLeft:game.phase==='prep'?game.options.gapSeconds:0,phase=game.phase;
 const want=['prep','gap','running'].includes(phase)?Math.max(0,dt-prep-gap):0,started=performance.now();
 c.I.step(dt);c.timings.push(performance.now()-started);c.manual+=dt;c.manualGame+=want;
 const err=Math.abs(game.elapsed-before-want);c.maxClockError=Math.max(c.maxClockError,err);
 assert(err<eps,'实际手动时钟步长错误 '+JSON.stringify({dt,before,after:game.elapsed,want,phase,stage:c.stage}));
 assert(Math.abs(game.elapsed-c.manualGame)<eps,'手动观察累计时钟不一致');
 assert(game.phase!=='failed','实体局失败：'+c.C.message);
 if(draw)await frame(c);
}
function command(c,id,op,to){
 assert(c.api.invoke('ep01:live:actor',id),'当前人物选择失败');
 if(to)assert(c.api.invoke('ep01:live:receiver',to),'接收人选择失败');
 const before=c.C.game.elapsed,ok=c.api.invoke('ep01:live:'+op);
 assert(Math.abs(c.C.game.elapsed-before)<eps,'操作命令额外推进时钟');
 const row={t:before,id,op,to:to||null,ok:!!ok,message:c.C.message,block:c.C.lastBlock?clone(c.C.lastBlock):null};
 c.events.push(row);return row;
}
function must(c,row){assert(row.ok,'真实命令拒绝 '+row.id+' '+row.op+' '+row.message+' '+JSON.stringify(row.block));}
function checkNoCredit(c,id){assert(c.C.game.palms[id]===null,'未完成连续本人接触却计分 '+id);}
async function begin(c){
 assert(c.I.start('full'),'原入口起局失败');c.keyUUID=c.V.key.uuid;c.manual=0;c.manualGame=0;c.maxClockError=0;
 assert(c.C.game.phase==='prep'&&c.C.game.elapsed===0,'不是原准备期');
 const early=command(c,'zhou','takePhysicalKey');assert(!early.ok,'准备期提前取钥成功');
 // Real observed preparation. A render opportunity is given at each bounded
 // visible batch; no contact or movement is credited during preparation.
 setStage(c,'实际准备期：无额外自动计时');
 let n=0;
 while(['prep','gap'].includes(c.C.game.phase)){
  const left=c.C.game.phase==='prep'?c.C.game.prepLeft:c.C.game.gapLeft;
  assert(left>0&&n++<200,'准备期不能按原规则结束');
  await step(c,Math.min(.075,left),n%8===0);
 }
 await frame(c);assert(c.C.game.phase==='running'&&Math.abs(c.C.game.elapsed)<eps,'原准备期未严格结束于零');
 noPalms(c);assert(c.C.game.getState().chipsIn===0&&!c.C.game.keyReady&&!c.C.game.keyInserted,'原起局已有得分');
 const early2=command(c,'zhou','takePhysicalKey'),earlyPalm=command(c,'chen','pressOwnPalm');assert(!early2.ok&&!earlyPalm.ok,'未归芯／未插钥的动作错误通过');
 return {prepManualSeconds:c.manual,early,early2,earlyPalm};
}
async function prerequisite(c){
 // Explicit checkpoint: ONLY three distinct chips. Preserve every original actor position and no key/palm credit.
 assert(c.C.game.getState().chipsIn===0&&!c.C.game.keyReady,'检查点不是空局');
 const actorStartPositions=Object.fromEntries(ids.map(id=>[id,c.C.actors[id].p.slice()]));
 for(let i=1;i<=3;i++)assert(c.C.game.deliverChip(i,'aye').ok,'人工三芯检查点建立失败');
 c.C.first.state=c.C.second.state=c.C.third.state='slotted';noPalms(c);
 await step(c,.001);for(let i=0;i<10;i++)await step(c,.075);
 assert(c.C.game.keyReady&&!c.C.game.keyInserted&&c.V.key.visible&&ids.every(id=>dist(actorStartPositions[id],c.C.actors[id].p)<eps),'原位／实际钥匙检查点异常');
 return {kind:'explicit-three-chips-only',actorPositionsInjected:[],actorStartPositions,keyUUID:pose(c).uuid,t:c.C.game.elapsed,score:{chips:3,keyInserted:false,palms:0}};
}
function arrived(c,id){const a=c.C.actors[id];return a.routeOutcome?.status==='arrived'&&!a.moving&&!a.path.length;}
async function walk(c,id,where,to=null,moving=id){
 c.say('真实步行 '+moving+' · '+where);const start=c.C.actors[moving].p.slice(),cmd=command(c,id,where,to);must(c,cmd);
 const goal=c.C.actors[moving].routeOutcome?.target?.slice(),started=performance.now(),meet=where==='finalMeet',path=clone(c.C.actors[moving].path),held=meet?pose(c):null,donor=meet?c.F.holder:null,fixed=donor?c.C.actors[donor].p.slice():null,dense=[];
 for(let k=0;k<480&&!arrived(c,moving);k++){
  assert(performance.now()-started<stageWallLimit,'真实路线观察超时（不替代／不授予） '+moving);
  assert(c.C.can(moving)&&(c.C.actors[moving].moving||c.C.actors[moving].path.length),'人物已不能继续实际路线 '+moving+' '+c.C.message);
  assert(c.C.actors[moving].routeOutcome?.status!=='blocked','实际路线被阻塞 '+moving+' '+c.C.message);
  await step(c,meet?.025:.075);if(meet){assert(dist(fixed,c.C.actors[donor].p)<1e-10&&pose(c).uuid===held.uuid,'dense donor/key identity changed');const proof=(c.denseMeetProbe??=makeDenseMeetProbe(c))(c,moving,donor);dense.push(proof);assert(proof.bodyCount===0&&proof.keyCount===0&&proof.centerClear&&!proof.brownCross&&Object.values(proof.feet).every(f=>f.samples>0&&Number.isFinite(f.gap)&&f.gap>=0)&&Math.min(proof.feet.L.gap,proof.feet.R.gap)<=.00025,'实际接收者全身／脚底实体证明失败 '+JSON.stringify(proof));}if(c.F.holder&&!c.C.game.keyInserted&&c.F.holdInvalid){c.collision={t:c.C.game.elapsed,moving,holder:c.F.holder,key:pose(c),actors:Object.fromEntries(ids.map(id=>[id,c.C.actors[id].p.slice()])),body:c.K.bodyCrossings(c.V.actors,[c.F.holder])};throw Error('持钥实体与人物交叉，停止观察：'+JSON.stringify(c.collision.body.byMesh));}
 }
 assert(arrived(c,moving),'真实路线未抵达 '+moving+' '+c.C.message);
 assert(goal&&dist(goal,c.C.actors[moving].p)<1e-6,'人物未到实际指定路线终点');
 return {id,moving,where,start,goal,end:c.C.actors[moving].p.slice(),t:c.C.game.elapsed,...(meet?{path,dense,donor,fixed}: {})};
}
function contact(c,o){
 assert(o&&o.target,'实际动作缺少接触目标');
 const {id,to,action,target,receiverTarget}=o,contacts=[{id,p:target}];if(to)contacts.push({id:to,p:receiverTarget});
 const measured=contacts.map(({id,p})=>{
  const marker=c.C.probes.contact(id,p,'R'),visible=c.C.probes.visible(id,p,action),solid=c.w.EP01MechanicalContact.check(c.T,c.V.stage,c.V.cast,c.V.actors[id],p,'R');
  return {id,marker,visible,solid:!!solid.ok,reason:solid.reason||null};
 });
 assert(measured.every(x=>x.marker<=.002&&x.visible&&x.solid),'实际手部距离／视线／实体穿越拒绝 '+JSON.stringify(measured));
 if(action==='pressOwnPalm'){
  const skin=c.F.probes.palmSurface(id,target);
  assert(skin?.ok&&skin.central&&skin.skinGap>=0&&skin.skinGap<=.00002&&skin.clearance>=0&&!c.F.probes.palmBlocked(id,target),'实际本人掌面／鞋挡证明失败 '+JSON.stringify(skin));
  return {measured,skin};
 }
 const body=c.K.bodyCrossings(c.V.actors,[id,...(to?[to]:[])]);
 assert(body.count===0&&c.F.probes.keyBodyClear([id,...(to?[to]:[])]),'实际钥匙与人物实体穿越');
 return {measured,bodyCount:body.count,identity:pose(c).uuid};
}
async function duration(c,action,dt=.05,max=240){
 const rows=[],o0=c.F.op,started=performance.now();assert(o0?.action===action,'实际动作未建立 '+action+' '+c.C.message);
 await frame(c);let verifiedAt=null,priorElapsed=0;
 for(let k=0;k<max&&c.F.op;k++){
  assert(performance.now()-started<stageWallLimit,'实体连续动作观察超时（不替代／不授予） '+action);
  const o=c.F.op;assert(o.action===action,'动作身份改变');
  if(o.verified){if(verifiedAt===null)verifiedAt=c.C.game.elapsed-o.elapsed;priorElapsed=o.elapsed;rows.push({t:c.C.game.elapsed,elapsed:o.elapsed,...contact(c,o)});}
  const left=o.verified?Math.max(0,o.duration-o.elapsed):Infinity;
  assert(left>1e-9||!o.verified,'动作到时却没有结算');
  await step(c,Math.min(dt,left));
 }
 assert(!c.F.op,'连续动作未完成 '+c.C.message);
 assert(verifiedAt!==null&&c.C.game.elapsed-verifiedAt>=o0.duration-eps,'实际接触持续时间不足 '+action);
 return {verifiedAt,end:c.C.game.elapsed,duration:o0.duration,priorElapsed,rows};
}
async function palm(c,id,{releaseFirst=false,route=true}={}){
 const routes=[];if(route&&dist(c.C.actors[id].p,c.D.palmFeet[id])>.001)routes.push(await walk(c,id,'finalPalm'));
 checkNoCredit(c,id);
 if(releaseFirst){
  const req=command(c,id,'pressOwnPalm');must(c,req);assert(c.F.op?.verified,'实体本人掌未建立');contact(c,c.F.op);await frame(c);await step(c,.05);await step(c,.05);
  checkNoCredit(c,id);const stop=command(c,id,'release');assert(!c.F.op,'解除本人掌动作失败 '+stop.message);checkNoCredit(c,id);await frame(c);
 }
 const at=c.C.game.elapsed,req=command(c,id,'pressOwnPalm');must(c,req);assert(c.F.op?.verified,'本人掌面未通过真实接触');
 const wrong=c.F.probes.palmSurface(ids.find(x=>x!==id),c.F.op.target);
 assert(!wrong?.ok,'他人掌面被错误认可');await frame(c);
 const rows=[];for(let k=0;k<6;k++){
  checkNoCredit(c,id);assert(c.F.op?.verified&&c.F.op.id===id,'连续掌面接触中断 '+c.C.message);
  rows.push({t:c.C.game.elapsed,...contact(c,c.F.op)});await step(c,.05);
  if(k<5)checkNoCredit(c,id);
 }
 const credit=c.C.game.palms[id];assert(credit!==null&&Math.abs(credit-at-.30)<eps&&!c.F.op,'本人掌印不是实际连续 .30 秒后计分');
 return {id,at,credit,rows,routes,wrongOwnerRejected:true,releaseFirst};
}
async function keyChain(c){
 const prep=await begin(c),checkpoint=await prerequisite(c),routes=[],attempts=[];
 setStage(c,'真实钥匙：四人到本人掌印旁，清出取钥路线');
 for(const id of ['chen','aye','ji','cheng'])routes.push(await walk(c,id,'finalPalm'));
 noPalms(c);const keyBefore=pose(c); // FinalStage's actual request/afterRender verifies support; no duplicate QA audit.
 routes.push(await walk(c,'zhou','finalKey'));const take=command(c,'zhou','takePhysicalKey');must(c,take);assert(c.F.op?.verified&&!c.F.holder,'取钥不应瞬间授予');
 const pickup=await duration(c,'takePhysicalKey',.025);assert(c.F.holder==='zhou'&&pose(c).uuid===keyBefore.uuid,'真实取钥失败');
 for(let i=0;i<34;i++){await step(c,.05);assert(!c.F.holdInvalid,'实际提钥穿越人物');}
 setStage(c,'真实钥匙：双金属环缘，接收者取消后再次交接');
 const donor='zhou',receiver='lin';let established=false;
 for(let i=0;i<16&&!established;i++){
  const stationary=c.C.actors[donor].p.slice(),keyStart=pose(c);routes.push(await walk(c,receiver,'finalMeet',donor,receiver));assert(dist(stationary,c.C.actors[donor].p)<1e-9,'持钥者交接中被搬动');
  const r=command(c,donor,'handoffPhysicalKey',receiver);established=!!(r.ok&&c.F.op?.verified);attempts.push({i,r,established,keyUUID:pose(c).uuid,keyStart:keyStart.position});
 }
 assert(established,'真实双金属环缘交接未建立；不替代／不授予钥匙');
 const firstProof=contact(c,c.F.op);assert(dist(c.F.op.target,c.F.op.receiverTarget)>.004,'双方没有不同实际金属环缘');await frame(c);
 await step(c,.05);await step(c,.05);const cancelBefore=pose(c),cancel=command(c,receiver,'release');const cancelAfter=pose(c);
 assert(!c.F.op&&c.F.holder===donor&&!c.F.drop&&dist(cancelBefore.position,cancelAfter.position)<.0001,'接收者取消没有保留原钥匙');await frame(c);
 const stationary=c.C.actors[donor].p.slice();routes.push(await walk(c,donor,'finalMeet',receiver,receiver));assert(dist(stationary,c.C.actors[donor].p)<1e-9,'持钥者重试时被搬动');
 const retry=command(c,donor,'handoffPhysicalKey',receiver);must(c,retry);assert(c.F.op?.verified,'真实重新接触失败');
 const held=pose(c),handoff=await duration(c,'handoffPhysicalKey',.02);assert(c.F.holder===receiver&&pose(c).uuid===held.uuid&&dist(pose(c).position,held.position)<.0001,'实际交接身份／位置跳变');
 const wrongInsert=command(c,donor,'insertPhysicalKey');assert(!wrongInsert.ok,'旧持有人错误插钥');
 setStage(c,'真实钥匙：公共锁芯路线与实际座入');
 const initialLock=command(c,receiver,'finalLock');if(!initialLock.ok){routes.push(await walk(c,donor,'finalPalm'));routes.push(await walk(c,receiver,'finalLock'));}else{
  const goal=c.C.actors[receiver].routeOutcome.target?.slice(),started=performance.now();for(let k=0;k<480&&!arrived(c,receiver);k++){assert(performance.now()-started<stageWallLimit&&c.C.can(receiver)&&(c.C.actors[receiver].moving||c.C.actors[receiver].path.length),'实际锁芯路线停止／观察超时');assert(c.C.actors[receiver].routeOutcome.status!=='blocked','实际锁芯路线阻塞');await step(c,.025);assert(!c.F.holdInvalid,'实际持钥路线穿越人物');}
  assert(arrived(c,receiver)&&goal&&dist(goal,c.C.actors[receiver].p)<1e-6,'实际锁芯路线未抵达');routes.push({id:receiver,where:'finalLock',goal,end:c.C.actors[receiver].p.slice()});
 }
 const pre=pose(c),insert=command(c,receiver,'insertPhysicalKey');must(c,insert);assert(c.F.op&&!c.C.game.keyInserted,'插钥不应瞬间生效');
 const first=pose(c);assert(dist(pre.position,first.position)<1e-10&&Math.abs(1-Math.abs(pre.quaternion.reduce((v,x,i)=>v+x*first.quaternion[i],0)))<1e-12,'插钥首帧跳变');
 const insertion=await duration(c,'insertPhysicalKey',.02,240);assert(c.C.game.keyInserted&&c.F.probes.keySeated(),'真实锁座未形成');
 const inserted=pose(c);const repeated=command(c,receiver,'insertPhysicalKey');assert(!repeated.ok,'重复插钥错误通过');noPalms(c);
 setStage(c,'真实本人掌印：每人连续 0.30 秒，鞋底不计分');
 const palms=[];for(const id of ['lin','zhou','cheng','ji','aye','chen']){c.say('本人掌印 '+id);palms.push(await palm(c,id,{releaseFirst:id==='lin'}));}
 assert(c.C.game.phase==='success'&&ids.every(id=>c.C.game.palms[id]!==null),'六名本人掌印未完整确认');
 const after=pose(c);assert(after.uuid===inserted.uuid&&dist(after.position,inserted.position)<1e-10,'完成掌印后锁中的实际钥匙改变');
 await step(c,.05);assert(c.C.game.phase==='success','终局未停止');
 return {prep,checkpoint,routes,attempts,pickup,firstProof,cancel, cancelDelta:dist(cancelBefore.position,cancelAfter.position),handoff,wrongInsert,initialLock,pre,first,insertion,inserted,repeated,palms,after,phase:c.C.game.phase};
}
async function execute(c,which){
 let out;try{assert(which==='key','仅本页三芯独立检查点');out=await keyChain(c);
  return {passed:true,requested:which,result:out,events:c.events,clockAudit:clockAudit(c),drawAudit:drawAudit(c),cpuStepMs:{scope:'actual manual tick/geometry/probes only, not GPU FPS',count:c.timings.length,median:c.timings.slice().sort((a,b)=>a-b)[Math.floor(c.timings.length/2)],max:Math.max(...c.timings)}};
 }catch(e){return {passed:false,requested:which,error:String(e.message||e),stage:c.stage,events:c.events,clockAudit:clockAudit(c),drawAudit:drawAudit(c),keyUUID:c.keyUUID,collision:c.collision||null,state:c.I.state()};}
}
/* The parent observer records the actual failed draw attempt rather than
 * silently retaining only successful paint gates. No additional frame,
 * retry, game step, GL error consumption or pixel read is introduced. */
function createObservedDraw(w,frame,child,api,{watchMode=null}={}){
 let attempts=0,epoch=0,last=null,closed=false;const events=[],listeners=[],canvas=api.renderer.domElement;
 const num=v=>Number.isFinite(v)?v:null,now=win=>{try{return num(win.performance?.now?.());}catch(_){return null;}};
 const rect=o=>{const r=o?.getBoundingClientRect?.();return r?{left:num(r.left),top:num(r.top),right:num(r.right),bottom:num(r.bottom),width:num(r.width),height:num(r.height)}:null;};
 const doc=win=>({hidden:win.document.hidden===true,visibilityState:win.document.visibilityState??null,hasFocus:typeof win.document.hasFocus==='function'?win.document.hasFocus():null,now:now(win),timeOrigin:num(win.performance?.timeOrigin),viewport:[num(win.innerWidth),num(win.innerHeight)]});
 const intersects=(r,win)=>!!r&&r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<win.innerHeight&&r.left<win.innerWidth;
 function snapshot(){
  const unavailable=e=>({available:false,lost:null,error:String(e?.message||e)});
  let parent,inner,box,surface,context,iframe,canvasState;
  try{parent=doc(w);}catch(e){parent={hidden:null,error:String(e?.message||e)};}
  try{inner=doc(child);}catch(e){inner={hidden:null,error:String(e?.message||e)};}
  try{box=rect(frame);iframe={rect:box,intersectsViewport:intersects(box,w),connected:frame.isConnected!==false};}catch(e){iframe={intersectsViewport:false,connected:false,error:String(e?.message||e)};}
  try{surface=rect(canvas);canvasState={rect:surface,intersectsViewport:intersects(surface,child),connected:canvas?.isConnected!==false,intrinsic:[num(canvas?.width),num(canvas?.height)],pixelRatio:num(api.renderer.getPixelRatio?.())};}catch(e){canvasState={intersectsViewport:false,connected:false,error:String(e?.message||e)};}
  try{const gl=api.renderer.getContext();context={available:!!gl,lost:gl?gl.isContextLost():null,drawingBuffer:[num(gl?.drawingBufferWidth),num(gl?.drawingBufferHeight)]};}
  catch(e){context=unavailable(e);}
  return {parent,child:inner,iframe,canvas:canvasState,context,eventEpoch:epoch};
 }
 function event(type,source,e,interrupt){if(closed)return;if(interrupt)epoch++;let parentHidden=null,childHidden=null;try{parentHidden=w.document.hidden===true;}catch(_){}try{childHidden=child.document.hidden===true;}catch(_){}events.push({type,source,at:now(w),childAt:now(child),epoch,parentHidden,childHidden,...(e?.statusMessage?{statusMessage:String(e.statusMessage).slice(0,200)}:{})});if(events.length>48)events.shift();}
 function listen(target,type,fn){target?.addEventListener?.(type,fn);listeners.push([target,type,fn]);}
 listen(w.document,'visibilitychange',e=>event('visibilitychange','parent',e,w.document.hidden===true));
 listen(child.document,'visibilitychange',e=>event('visibilitychange','child',e,child.document.hidden===true));
 listen(canvas,'webglcontextlost',e=>event('webglcontextlost','canvas',e,true));
 listen(canvas,'webglcontextrestored',e=>event('webglcontextrestored','canvas',e,true));
 listen(w,'pagehide',e=>event('pagehide','parent',e,true));
 listen(child,'pagehide',e=>event('pagehide','child',e,true));
 function fail(receipt,code,msg){receipt.failureCode=code;throw Error(msg+' ['+code+']');}
 function rafVisible(receipt,label){return new Promise((resolve,reject)=>{
  const row={label,requestedAt:now(w),requested:snapshot(),status:'requested'};receipt.raf.push(row);
  const rejectAt=(code,msg)=>{row.status=code;row.finishedAt=now(w);row.after=snapshot();receipt.failureCode=code;reject(Error(msg+' ['+code+']'));};
  if(w.document.hidden){rejectAt('parent-hidden-before-raf','观察页已隐藏，停止真实绘制');return;}
  let id,timer,settled=false;const cleanup=()=>{w.clearTimeout(timer);w.document.removeEventListener('visibilitychange',hidden);};
  const stop=(code,msg)=>{if(settled)return;settled=true;w.cancelAnimationFrame(id);cleanup();rejectAt(code,msg);};
  const hidden=()=>{if(w.document.hidden)stop('parent-hidden-during-raf','观察页已隐藏，停止真实绘制');};
  w.document.addEventListener('visibilitychange',hidden);
  timer=w.setTimeout(()=>stop('raf-timeout','观察页未获得可见绘制机会'),5*60*1000);
  id=w.requestAnimationFrame(t=>{if(settled)return;settled=true;cleanup();row.stamp=num(t);row.stampFinite=Number.isFinite(t);row.stampType=typeof t;if(!row.stampFinite)row.stampRaw=String(t).slice(0,40);row.finishedAt=now(w);row.after=snapshot();
   if(w.document.hidden){rejectAt('parent-hidden-at-raf','观察页已隐藏，停止真实绘制');return;}row.status='callback';resolve(t);
  });
 });}
 function childReceipt(){try{return api.keyTerminalDrawReceipt?.()??null;}catch(e){return{receiptError:String(e?.message||e)};}}
 const observedDraw=async()=>{
  const receipt={attempt:++attempts,startedAt:now(w),epochStart:epoch,paintGatePassed:false,stage:'pre-draw',raf:[]};last=receipt;
  try{
   const pre=receipt.pre=snapshot();
   if(pre.parent.hidden!==false)fail(receipt,'parent-hidden-before-draw','真实场景嵌入页不可见');
   if(pre.child.hidden!==false)fail(receipt,'child-hidden-before-draw','真实场景嵌入页不可见');
   if(!pre.iframe.intersectsViewport||!pre.iframe.connected)fail(receipt,'iframe-not-visible-before-draw','真实场景嵌入页不可见');
   if(!pre.context.available||pre.context.lost!==false)fail(receipt,'context-unavailable-before-draw','实际绘制上下文不可用');
   receipt.stage='child-renderer';
   receipt.previousChildAttempt=childReceipt()?.attempt??null;
   const proof=api.keyTerminalDraw(); // synchronous actual photo draw + GL finish; no dirty-flag fallback
   receipt.rendererProof=clone(proof);receipt.childDraw=childReceipt();receipt.afterRenderer=snapshot();
   if(!receipt.childDraw?.rendererAcknowledged||receipt.childDraw.serial!==proof.serial||!Number.isInteger(receipt.childDraw.attempt)||receipt.previousChildAttempt!==null&&receipt.childDraw.attempt<=receipt.previousChildAttempt)fail(receipt,'child-draw-receipt-stale-or-missing','真实绘制缺少当前子页回执');

   receipt.stage='paint-raf-1';const paintRAF1=await rafVisible(receipt,'raf1');
   receipt.stage='paint-raf-2';const paintRAF2=await rafVisible(receipt,'raf2');
   receipt.stage='post-paint';const post=receipt.post=snapshot();
   // These are the exact original failure alternatives, now separated.
   if(post.child.hidden!==false)fail(receipt,'child-hidden-after-raf','真实绘制后未获得连续可见刷新机会');
   if(!post.context.available)fail(receipt,'context-unavailable-after-raf','真实绘制后未获得连续可见刷新机会');
   if(post.context.lost!==false)fail(receipt,'context-lost-after-raf','真实绘制后未获得连续可见刷新机会');
   if(!Number.isFinite(paintRAF1)||!Number.isFinite(paintRAF2))fail(receipt,'raf-stamp-nonfinite','真实绘制后未获得连续可见刷新机会');
   if(!(paintRAF2>paintRAF1))fail(receipt,'raf-stamp-not-increasing','真实绘制后未获得连续可见刷新机会');
   // Additional fail-closed continuity checks: a temporary hidden/lost
   // state cannot be redeemed by becoming visible again before the final
   // callback. No additional RAF is requested to salvage a failed step.
   if(post.parent.hidden!==false||epoch!==receipt.epochStart||receipt.raf.some(r=>r.after?.child.hidden!==false||r.after?.context.lost!==false)||receipt.afterRenderer.child.hidden!==false||receipt.afterRenderer.context.lost!==false)fail(receipt,'observation-interrupted','真实绘制观察连续性中断');
   if(!post.iframe.intersectsViewport||!post.iframe.connected||!post.canvas.intersectsViewport||!post.canvas.connected)fail(receipt,'canvas-or-iframe-not-visible-after-raf','真实绘制后场景画布不可见');
   receipt.paintGatePassed=true;receipt.stage='paint-gate-passed';
   return {...proof,paintOpportunity:true,paintRAF1,paintRAF2,observerAttempt:receipt.attempt,observation:{pre:receipt.pre,afterRenderer:receipt.afterRenderer,raf:receipt.raf,post:receipt.post,childDraw:receipt.childDraw}};
  }catch(e){receipt.error=String(e?.message||e);if(!receipt.failureCode)receipt.failureCode=receipt.stage==='child-renderer'?'child-draw-rejected':'observer-exception';if(!receipt.childDraw&&receipt.stage!=='pre-draw')receipt.childDraw=childReceipt();if(receipt.childDraw?.attempt!=null&&receipt.previousChildAttempt!=null&&receipt.childDraw.attempt<=receipt.previousChildAttempt)receipt.childReceiptStale=true;try{receipt.post=receipt.post||snapshot();}catch(_){}throw e;}
  finally{receipt.finishedAt=now(w);receipt.epochEnd=epoch;receipt.totalMs=receipt.finishedAt-receipt.startedAt;}
 };
 observedDraw.report=()=>{let watcher=null;if(watchMode){try{watcher=api.renderWatch?.report?.()??null;}catch(e){watcher={reportError:String(e?.message||e)};}}return {scope:'QA parent receipt; actual WebGL return and visible RAF opportunities, not displayed pixel proof',attempts,lastAttempt:last,events:events.slice(),watchMode,...(watchMode?{watcher}: {})};};
 observedDraw.dispose=()=>{if(closed)return;closed=true;for(const [target,type,fn] of listeners)target?.removeEventListener?.(type,fn);};
 return observedDraw;
}
function mount(w){
 const frame=w.document.getElementById('stage'),status=w.document.getElementById('status'),details=w.document.getElementById('details'),buttons=[...w.document.querySelectorAll('[data-run]')],save=w.document.getElementById('save');
 let running=false,result=null;
 const values=new URLSearchParams(w.location.search),isExact=(name,want)=>{const v=values.getAll(name);return v.length===1&&v[0]===want;};
 const query=new URLSearchParams({v:'ep01-r63-20261231',qa:'1',livePalmSurfaceFit:'1',keySupportRay:'bounded',keyMeetClear:'1',keyTerminalDraw:'observed'});
 const watchMode=isExact('renderWatch','state')?'state':isExact('renderWatch','async')?'async':null;
 if(watchMode)query.set('renderWatch',watchMode);
 const wait=ms=>new Promise(r=>w.setTimeout(r,ms));
 const say=(msg,obj)=>{status.textContent=msg;if(obj!==undefined)details.textContent=JSON.stringify(obj,null,2)};
 if(!isExact('keySupportRay','bounded')||!isExact('keyMeetClear','1')){say('须明确选择两个独立真实候选参数：keySupportRay=bounded&keyMeetClear=1');return;}frame.src='index.html?'+query;
 async function ready(){for(let i=0;i<2400;i++){const child=frame.contentWindow,api=child?.EP01,boot=child?.EP01Boot;if(boot?.firstDrawFailed)throw Error(boot.firstDrawFailure||'实际场景首帧失败');if(api?.ready&&boot?.firstFrameRendered){assert(typeof api.keyTerminalDraw==='function'&&typeof api.keyTerminalDrawReceipt==='function','当前页面缺少真实终端绘制握手／失败回执；不自动改用 RAF');if(watchMode)assert(typeof api.renderWatch?.report==='function','明确选择的渲染监视未加载');makeContext(child,api);return{child,api};}await wait(250);}throw Error('实际场景初始化超时');}
 async function run(which){if(running)return;running=true;buttons.forEach(b=>b.disabled=true);save.disabled=true;
  const scope='Standalone explicit terminal prerequisite QA. Production iframe actual controller/renderer/probes; never full ordinary progression. No fallback or score grants except labelled checkpoint.';
  let observer=null;try{const {child,api}=await ready();observer=createObservedDraw(w,frame,child,api,{watchMode});const ctx=makeContext(child,api,{draw:observer,say,requireDraw:true});result={scope,started:new Date().toISOString(),childUrl:child.location.href,sourceEntries:[...child.document.querySelectorAll('script[src]')].map(e=>e.getAttribute('src')).filter(v=>/stage-view|first-live|final-live|palm-surface|main\.js/.test(v)),...await execute(ctx,which)};
   say(result.passed?'独立终端 QA 通过（非全流程验收）':'独立终端 QA 失败／停止：'+result.error,{requested:which,stage:result.stage,clockAudit:result.clockAudit,phase:result.result?.phase,proofCount:result.result?.palms?.length,drawCount:result.drawAudit?.count,wallMs:result.drawAudit?.wallMs,failedObservation:result.drawAudit?.observer?.lastAttempt?.failureCode??null});
  }catch(e){result={scope,requested:which,passed:false,error:String(e.message||e),...(observer?{observer:observer.report()}: {})};say('独立终端 QA 失败／停止：'+result.error);}
  finally{observer?.dispose();result.finished=new Date().toISOString();w.QA_TERMINAL_KEY_RESULT=clone(result);running=false;buttons.forEach(b=>b.disabled=false);save.disabled=false;}
 }
 buttons.forEach(b=>b.onclick=()=>run('key'));
 save.onclick=()=>{if(!result)return;const a=w.document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));a.download='ep01-terminal-key-qa.json';a.click();w.setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
 ready().then(()=>{buttons.forEach(b=>b.disabled=false);say('实际场景已就绪，请明确选择独立人工检查点。');const q=queryRun();if(q==='key')run(q);}).catch(e=>say('无法启动：'+e.message));
 function queryRun(){return new URLSearchParams(w.location.search).get('run');}
}
return {makeContext,execute,createObservedDraw,frame,drawAudit,mount};
});
