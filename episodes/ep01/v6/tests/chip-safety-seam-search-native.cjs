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


const worst=[{"p":[-5.834275549893539,2.304735636315323],"n":[-0.9238795325112867,0.3826834323650899],"q":[-5.847472495735908,2.2885541462592878],"dist":0.02088061301782119,"h":{"y":0,"spread":0,"mesh":"floor12cmBoards"}},{"p":[3.875437935041227,-0.2156691522790849],"n":[0.9238795325112865,-0.3826834323650904],"q":[3.886338780289406,-0.20503093941811745],"dist":0.01523154621172775,"h":{"y":0,"spread":0,"mesh":"floor12cmBoards"}},{"p":[3.875437935041227,1.0356691522790848],"n":[0.9238795325112867,0.3826834323650898],"q":[3.886338780289406,1.0250309394181174],"dist":0.01523154621172775,"h":{"y":0,"spread":0,"mesh":"floor12cmBoards"}},{"p":[2.3249999999999993,-2.5749999999999997],"n":[0,1],"q":[2.3109999999999995,-2.569],"dist":0.015231546211727539,"h":{"y":0,"spread":0,"mesh":"floor12cmBoards"}}],tests=[];
const choices=[worst[0],worst[1],worst[2],worst[3],worst.find(x=>x.h.mesh==='rug')].filter(Boolean);
for(const [k,row] of choices.entries())for(const id of ['aye','ji']){
 const G=new EP01FirstLive.FirstLive({footCrossing,chipSafetyPlan:(...a)=>V.chipSafetyPlan(...a),chipSafetyContact:(...a)=>V.chipSafetyContact(...a),chipSafetySignature:(...a)=>V.chipSafetySignature(...a),chipNativePosition:i=>V.chipGroups[i-1].getWorldPosition(new T.Vector3()).toArray()});
 const {p,n}=row,start=p.map((x,j)=>x+n[j]*.025),end=p.map((x,j)=>x-n[j]*.020);
 G.actors[id].p=start.slice();G.actors[id].lastSafe=start.slice();G.actors[id].yaw=Math.atan2(end[0]-start[0],end[1]-start[1]);G.first.state='held';G.first.owner=id;
 const budget=[];const render=()=>{V.render(G.sample());W.root.updateMatrixWorld(true,true);G.afterRender();if(G.chipSafetyRayBudget)budget.push(34-G.chipSafetyRayBudget.remaining);};
 render();const uuid=V.chipGroups[0].uuid,action=G.clickWalk(id,end);if(!action.ok){tests.push({k,id,blocked:action.reason||G.message});continue;}
 for(let j=0;j<60&&!G.game.out[id]&&G.actors[id].path.length;j++){G.tick(.075);render();}
 if(!G.game.out[id]){tests.push({k,id,blocked:G.message});continue;}
 for(let j=0;j<180&&G.first.state==='returning'&&!G.first.safety?.plan&&G.first.safety?.searching;j++){G.tick(.075);render();}
 const plan=G.first.safety?.plan,scanCount=G.first.safety?.scanCount||0;
 if(plan)for(let j=0;j<12&&G.first.state==='returning';j++){G.tick(.075);render();}
 const outcome={k,id,position:row.p,actualHazard:G.lastHazard.foot,plan:plan?{from:plan.from,to:plan.to,searchRadius:plan.searchRadius,distance:Math.hypot(plan.to[0]-plan.from[0],plan.to[2]-plan.from[2]),mesh:plan.mesh,spread:plan.supportSpread,scanCount}:null,maxRayBudget:budget.length?Math.max(...budget):null,final:G.first.state,uuidSame:V.chipGroups[0].uuid===uuid,score:G.game.getState().chipsIn,blocked:G.first.state==='returning'?G.message:null};tests.push(outcome);
}
const expected=[{"k":0,"id":"aye","to":[-5.8457461377161275,1.2631062442183295e-12,2.312560343126191],"radius":0.007,"oldScans":54},{"k":0,"id":"ji","to":[-5.845622968230672,1.2631062442183295e-12,2.3127223794655256],"radius":0.007,"oldScans":53},{"k":1,"id":"aye","to":[3.885979772770648,1.2631062442183295e-12,-0.22249765522203932],"radius":0.006,"oldScans":35},{"k":1,"id":"ji","to":[3.885856603285192,1.2631062442183295e-12,-0.22265969156137405],"radius":0.006,"oldScans":35},{"k":2,"id":"aye","to":[3.886477980035065,1.2631062442183295e-12,1.0340522358002924],"radius":0.003,"oldScans":9},{"k":2,"id":"ji","to":[3.886505463051006,1.2631062442183295e-12,1.0338505648275491],"radius":0.003,"oldScans":9},{"k":3,"id":"aye","to":[2.332478533146161,1.2631062442183295e-12,-2.5618233101701926],"radius":0.007,"oldScans":49},{"k":3,"id":"ji","to":[2.332675370125052,1.2631062442183295e-12,-2.5618750953143303],"radius":0.007,"oldScans":49}];
assert.equal(tests.length,expected.length);for(let i=0;i<expected.length;i++){const a=tests[i],e=expected[i];assert.equal(a.k,e.k);assert.equal(a.id,e.id);assert(a.plan&&a.final==='dropped'&&a.uuidSame&&a.score===0);assert(Math.hypot(...a.plan.to.map((v,j)=>v-e.to[j]))<1e-9);assert.equal(a.plan.searchRadius,e.radius);assert(a.plan.scanCount<=e.oldScans);assert(a.maxRayBudget<=34);}
console.log(JSON.stringify({scope:'actual R57 normal clickWalk from isolated held-carrier station at worst sampled static supports, max observed .075s step; actual production safety probes and native geometry, no GPU',tests},null,2));
