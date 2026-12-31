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



const origin=[3.5045991767941946, 0.009, 1.2854560548272],oldPair={"before": {"x": 3.5120991767941945}, "after": {"x": 3.5125991767941946}};
const id='aye',i=1,G=new EP01FirstLive.FirstLive({chipSafetyPlan:(...a)=>V.chipSafetyPlan(...a),chipSafetyContact:(...a)=>V.chipSafetyContact(...a),chipSafetySignature:(...a)=>V.chipSafetySignature(...a),chipNativePosition:i=>V.chipGroups[i-1].getWorldPosition(new T.Vector3()).toArray()});
G.reset('local');G.spool.p=[oldPair.before.x,origin[2]];G.spool.yaw=0;V.render(G.sample());W.root.updateMatrixWorld(true,true);
const d=V.chipGroups[0],uuid=d.uuid;d.position.set(...origin);W.root.updateMatrixWorld(true,true);
const beforeSig=V.chipSafetySignature(i,id,origin),firstPlan=V.chipSafetyPlan(i,id,origin);
assert.equal(firstPlan,null,'intersecting initial actual disc envelope must reject all straight paths immediately');
G.first.owner=id;G.first.state='held';G.enterHazard(id,[origin[0],origin[2]],{clearance:-.0001});
assert.equal(G.first.state,'returning');assert.equal(G.first.safety.plan,null);assert.equal(G.first.safety.scanCount,1);assert.equal(G.first.owner,null);
const obs=[];function renderStep(dt){const prev=G.game.elapsed;G.tick(dt);V.render(G.sample());W.root.updateMatrixWorld(true,true);G.afterRender();assert(Math.abs(G.game.elapsed-prev-dt)<1e-9);obs.push({pos:d.getWorldPosition(new T.Vector3()).toArray(),state:G.first.state,plan:!!G.first.safety.plan,scanCount:G.first.safety.scanCount,rays:34-(G.chipSafetyRayBudget?.remaining??34)});}
for(let k=0;k<12;k++)renderStep(.075);
assert.equal(G.first.safety.scanCount,1,'no retry on unchanged actual geometry');
G.spool.p=[oldPair.after.x,origin[2]];renderStep(.075);
const afterSig=V.chipSafetySignature(i,id,origin);assert.notEqual(beforeSig,afterSig,'sub2mm actual obstruction move must change signature');
for(let k=0;k<10&&G.first.state==='returning';k++)renderStep(.075);
assert.equal(G.first.state,'dropped','actual sub-mm obstacle release must recover');assert.equal(d.uuid,uuid);assert.equal(G.game.getState().chipsIn,0);assert(G.game.out[id]);assert(G.first.safety.plan&&G.probes.chipSafetyContact(i,G.first.safety.plan,id,[]));
assert(obs.every(r=>r.rays<=34));
console.log(JSON.stringify({scope:'actual native R57 finished chip and actual spool geometry; explicit blocked-return checkpoint, 0.5mm obstacle move and actual controller retry/tick, not whole game',beforeSig,afterSig,move:oldPair.after.x-oldPair.before.x,obs,final:G.first.state,plan:G.first.safety.plan,uuidSame:d.uuid===uuid,score:G.game.getState().chipsIn},null,2));
