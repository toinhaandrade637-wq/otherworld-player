const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const base=process.env.EP01_ROOT||path.resolve(__dirname,'..'),T=require(path.join(base,'src/three.min.js'));global.window=global;global.THREE=T;global.self=global;global.location={search:''};global.Path2D=class {constructor(d){this.d=d;}};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)}}
global.document={addEventListener(){},createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
const C={group:new T.Group(),update:()=>{}}; /* Cat is outside this test scope; no collision or rendering claim. */global.EP01RiggedCat={build:()=>C};
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
for(const [,file] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)){
 if(file==='src/main.js'||file==='src/three.min.js')continue;
 const candidate=path.join(__dirname,path.basename(file));const use=process.env.CANDIDATE&&fs.existsSync(candidate)?candidate:path.resolve(base,file);
 vm.runInThisContext(fs.readFileSync(use,'utf8'),{filename:file});
}
const L=EP01Layout,D=EP01Story,R=EP01ActorRealism,TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.Texture({width:512,height:320}))});
const W=buildEP01World(T,L,TX),V=EP01StageView.create(T,L,D,W,TX);V.thirdView.bind(V,W);EP01SofaGlass.mount(T,W,V.foil);EP01Residence.fitOut(T,W,V,TX);EP01MicroLook?.apply(T,V);const finalFinish=EP01PropConstruction.apply(T,W,V,D);assert(finalFinish.finish,'production final chip construction required');assert(V.chipGroups.every(c=>c.children.some(m=>m.name==='silver_burnished_bezel')),'actual die strike geometry required');W.root.updateMatrixWorld(true);
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
function pose(t){let q=D.sample(t);V.render(q);W.root.updateMatrixWorld(true);return q;}
function feetSnapshot(t){let q=pose(t),out=[];for(let id of D.ids){let f=actualFeet(id,t),p=q.players[id],r=R.inspect(V.actors[id]);for(let side of ['L','R'])out.push({t,id,side,kind:p.kind,moving:p.moving,plant:r?.feet?.[side]?.plant??false,marked:r?.feet?.[side]?.sole??null,contact:r?.feet?.[side]?.floor??null,fit:r?.feet?.[side]?.solve??null,...f[side]});}return out;}
const main=fs.readFileSync(process.env.CANDIDATE&&fs.existsSync(path.join(__dirname,'main.js'))?path.join(__dirname,'main.js'):path.join(base,'src/main.js'),'utf8'),source=main.slice(main.indexOf('function actualFootCrossing'),main.indexOf('function actualPalmBlock')),S=EP01Space,footCrossing=new Function('T','stageView','Story','Space',source+';return actualFootCrossing')(T,V,D,S);
const visSource=main.slice(main.indexOf('function opaqueHit'),main.indexOf('// First mechanism geometric local optics'));
function productionContact(C){
 C.probes.visible=new Function('T','stageView','scene','world','hooks','live','liveRay','worldV',visSource+';return actualVisible')(T,V,W.root,W,W.hooks,C,new T.Raycaster(),p=>new T.Vector3(...p));
 C.probes.handoffSolid=(from,to,target,tag)=>{const M=EP01MechanicalContact;if(!M)return false;for(const id of [from,to]){let r=M.check(T,V.stage,V.cast,V.actors[id],target,'R');if(!r.ok){C.lastBlock={tag,id,...r};return false;}}return true;};
}
const supports=['rug','floor12cmBoards','floorSupport','greenMat'].map(n=>W.root.getObjectByName(n)).filter(Boolean),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
for(let o of supports)o.updateWorldMatrix(true,true);
function contact(p,r=.0046){let ys=[];for(let d of [0,r*.55,r])for(let k=0;k<(d?8:1);k++){let th=k*Math.PI/4,x=p[0]+d*Math.cos(th),z=p[1]+d*Math.sin(th);ray.set(new T.Vector3(x,D.floorHeight([x,z])+.03,z),down);ray.far=.06;const h=ray.intersectObjects(supports,false)[0];if(!h)return null;ys.push({x,z,y:h.point.y,name:h.object.name});}return{min:Math.min(...ys.map(p=>p.y)),max:Math.max(...ys.map(p=>p.y)),ys};}
function sample(C){V.render(C.sample());W.root.updateMatrixWorld(true,true);}
const result=[],perf=[];function measuredPlan(...args){const t=performance.now(),r=V.chipSafetyPlan(...args);perf.push({ms:performance.now()-t,pending:!!r?.pending,candidates:r?.candidates??null,bearing:r?.bearingTests??null});return r;}
for(let i=1;i<=3;i++){
 const id='aye',C=new EP01FirstLive.FirstLive({footCrossing,chipSafetyPlan:measuredPlan,chipSafetyContact:(...a)=>V.chipSafetyContact(...a),chipSafetySignature:(...a)=>V.chipSafetySignature(...a),chipNativePosition:i=>V.chipGroups[i-1].getWorldPosition(new T.Vector3()).toArray(),contact:(id,t,side)=>V.auditContact(id,t,side),hand:(id,side)=>V.cast.handWorld(V.actors[id],side)?.toArray()});
 if(i===3)C.reset('third');productionContact(C);
 const chip=C.chip(i),obj=V.chipGroups[i-1],uuid=obj.uuid;
 // Explicit isolated held-carrier checkpoint, not prior gameplay proof.
 C.actors.lin.p=[3.5,1.340];C.actors.lin.lastSafe=C.actors.lin.p.slice();C.actors.zhou.p=[3.56,1.340];C.actors.zhou.lastSafe=C.actors.zhou.p.slice();C.actors[id].p=S.P.safeToe.slice();C.actors[id].lastSafe=C.actors[id].p.slice();C.actors[id].yaw=Math.PI;chip.state='held';chip.owner=id;sample(C);
 assert(C.walk(id,[S.P.dangerToe.slice()],true).ok,C.message);
 let before=null;
 for(let k=0;k<200&&!C.game.out[id];k++){
  C.tick(.008);sample(C);if(obj.visible){before=obj.getWorldPosition(new T.Vector3()).toArray();}
  C.afterRender();
 }
 assert(C.game.out[id],C.message);
 const plan=chip.safety?.plan,frames=[];let blockedMotion=null;
 if(process.env.CANDIDATE||process.env.VERIFY_SAFETY){
  assert(plan,'actual safe plan '+JSON.stringify(chip.safety));assert.equal(chip.state,'returning');
  sample(C);assert.equal(obj.uuid,uuid);assert(obj.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(...before))<1e-6);
  assert.equal(C.request('lin',['','takeChip','takeSecond','takeThird'][i]).ok,false,'pickup during relocation rejected');
  if(i===1){
   const oldSpool=C.spool.p.slice();C.spool.p=[plan.to[0],plan.to[2]];
   let prior=before.slice();
   for(let k=0;k<8&&chip.safety.plan;k++){C.tick(.025);sample(C);const rendered=obj.getWorldPosition(new T.Vector3()).toArray();C.afterRender();if(!chip.safety.plan){assert(Math.hypot(...rendered.map((x,j)=>x-prior[j]))<1e-6);blockedMotion={lastClear:prior,retained:rendered};}prior=rendered;}
   assert(blockedMotion,'moving actual spool must halt before entering swept chip envelope');
   assert.equal(chip.state,'returning');assert.equal(C.game.getState().chipsIn,0);
   C.spool.p=oldSpool;C.tick(.025);sample(C);C.afterRender();
   assert(chip.safety.plan,'clear actual new path re-planned');
  }
  for(let k=0;k<10&&chip.state==='returning';k++){C.tick(.025);sample(C);frames.push(obj.getWorldPosition(new T.Vector3()).toArray());C.afterRender();}
  assert.equal(chip.state,'dropped',JSON.stringify(chip.safety));
 }
 sample(C);
 assert.equal(chip.state,'dropped');assert.equal(chip.owner,null);assert.equal(obj.uuid,uuid);
 const center=obj.getWorldPosition(new T.Vector3()).toArray(),bounds=new T.Box3().setFromObject(obj,true),floor=contact([center[0],center[2]]);
 let custody=null;
 if(process.env.CANDIDATE||process.env.VERIFY_SAFETY){
  // Native isolated receiver checkpoint, not an asserted walk from prior scene.
  const actor='lin',other='zhou',take=['','takeChip','takeSecond','takeThird'][i],pass=['','passChip','passSecond','passThird'][i];
    function walkToFinish(id){for(let k=0;k<240&&(C.actors[id].path.length||C.actors[id].moving);k++){C.tick(.025);sample(C);C.afterRender();}assert(!C.actors[id].path.length&&C.actors[id].routeOutcome.status==='arrived',JSON.stringify(C.actors[id].routeOutcome));}
  const move=['','chip','secondChip','thirdChip'][i];assert(C.moveTo(actor,move).ok,C.message);walkToFinish(actor);
  sample(C);assert(C.request(actor,take).ok,C.message);sample(C);
  let firstError=V.auditContact(actor,C.pending.target,'R');C.afterRender();
  assert.equal(chip.owner,actor,C.message+' '+JSON.stringify(C.lastBlock));assert.equal(chip.safety,null);assert.equal(obj.uuid,uuid);assert(firstError<=.002);
    let route=null;for(const [dx,dz] of [[.028,0],[0,.028],[.022,.022],[-.028,0]]){const p=C.actors[actor].p.map((x,j)=>x+[dx,dz][j]);route=C.localPath(other,C.actors[other].p,p);if(route?.length)break;}
  assert(route?.length);assert(C.walk(other,route).ok,C.message);walkToFinish(other);
  sample(C);assert(C.request(actor,pass,{to:other}).ok,C.message);sample(C);
  let target=C.pending.target,handErrors=[V.auditContact(actor,target,'R'),V.auditContact(other,target,'R')];const productionVisible=[C.probes.visible(actor,target,pass),C.probes.visible(other,target,pass)],productionSolid=C.probes.handoffSolid(actor,other,target,pass);assert(productionVisible.every(Boolean)&&productionSolid,'production LOS/solid gate');C.afterRender();
  for(let step=0;step<9&&chip.owner===actor;step++){C.tick(.05);sample(C);C.afterRender();}
  assert.equal(chip.owner,other,C.message+' '+JSON.stringify(C.lastBlock));assert(handErrors.every(v=>v<=.002));assert.equal(obj.uuid,uuid);assert.equal(C.game.getState().chipsIn,0);
  assert.equal(C.request(actor,pass,{to:other}).ok,false,'old owner cannot re-handoff');
  custody={firstError,handErrors,productionVisible,productionSolid,owner:chip.owner,score:C.game.getState().chipsIn};
 }
 result.push({i,uuid,plan,frames,blockedMotion,custody,from:before,drop:center,last:C.lastHazard.lastSafe,attempt:C.lastHazard.attempt,foot:C.lastHazard.foot,clearance:S.beltClearance(chip.p),floor:floor&&{min:floor.min,max:floor.max,mesh:floor.ys[0].name},bottom:bounds.min.y,gap:floor&&bounds.min.y-floor.max,displacement:Math.hypot(center[0]-before[0],center[2]-before[2]),chips:C.game.getState().chipsIn,eligible:C.can(id)});
}
console.log(JSON.stringify(result,null,2));

if(process.env.CANDIDATE||process.env.VERIFY_SAFETY){
 const d=V.chipGroups[0],id='aye';
 d.position.set(3.5,.02,1.276);W.root.updateMatrixWorld(true,true);
 const origin=d.getWorldPosition(new T.Vector3()).toArray();let alternate=measuredPlan(1,id,origin);let scans=1;while(alternate?.pending){alternate=measuredPlan(1,id,origin,[],false,alternate.cursor);scans++;}assert(scans<=100);
 assert(alternate&&alternate.searchRadius>=.004&&alternate.searchRadius<=.006,JSON.stringify(alternate));
 assert(S.beltClearance([alternate.to[0],alternate.to[2]])>=alternate.radius+.0001);
 const near=V.chipSafetyPlan(1,id,origin,[],true);assert.equal(near,null);
 d.position.set(-5.65,.02,1.07);W.root.updateMatrixWorld(true,true);
 const impossible=measuredPlan(1,id,d.getWorldPosition(new T.Vector3()).toArray());
 assert.equal(impossible,null);
 const blocked=new EP01FirstLive.FirstLive({chipNativePosition:i=>V.chipGroups[i-1].getWorldPosition(new T.Vector3()).toArray(),chipSafetyPlan:measuredPlan,chipSafetyContact:(...a)=>V.chipSafetyContact(...a),chipSafetySignature:(...a)=>V.chipSafetySignature(...a)});
 blocked.first.owner=id;blocked.first.state='held';blocked.enterHazard(id,[-5.65,1.07],{clearance:-.001});
 assert.equal(blocked.first.state,'returning');assert.equal(blocked.first.safety.plan,null);assert.equal(blocked.first.owner,null);
 assert.equal(blocked.request('lin','takeChip').ok,false);assert.equal(blocked.game.getState().chipsIn,0);assert(blocked.game.out[id]);
 sample(blocked);for(let j=0;j<8;j++){blocked.tick(.075);sample(blocked);blocked.afterRender();}
 const scanCount=blocked.first.safety.scanCount;for(let j=0;j<20;j++){blocked.tick(.075);sample(blocked);blocked.afterRender();}
 assert.equal(blocked.first.safety.scanCount,scanCount,'stationary exhausted local search must not repeat');
 console.error('alternate',JSON.stringify(alternate),'no unsafe fallback',impossible===null,'blocked controller',blocked.first.state);
}

if(process.env.CANDIDATE||process.env.VERIFY_SAFETY){
 const d=V.chipGroups[0],robot=W.hooks.robot,id='aye';d.position.set(3.5,.10,1.310);const oldRobot=robot.position.clone();robot.position.set(3.5,.006,1.310);W.root.updateMatrixWorld(true,true);
 const origin=d.getWorldPosition(new T.Vector3()).toArray();let cursor=null,seq=[],answer;
 for(let j=0;j<180;j++){const t=performance.now();answer=V.chipSafetyPlan(1,id,origin,[],false,cursor);seq.push({ms:performance.now()-t,candidates:answer?.candidates??null,rays:answer?.rayTests??null});if(!answer?.pending)break;cursor=answer.cursor;}
 assert.equal(answer,null);assert(seq.length>1&&seq.length<=180);assert(seq.every(x=>x.candidates===null||x.candidates<=128));assert(seq.every(x=>x.rays===null||x.rays<=34));robot.position.copy(oldRobot);W.root.updateMatrixWorld(true,true);
 console.error('worst robot performance',JSON.stringify({scans:seq.length,median:seq.map(x=>x.ms).sort((a,b)=>a-b)[Math.floor(seq.length/2)],max:Math.max(...seq.map(x=>x.ms)),maxRays:Math.max(...seq.map(x=>x.rays||0))}));
}
