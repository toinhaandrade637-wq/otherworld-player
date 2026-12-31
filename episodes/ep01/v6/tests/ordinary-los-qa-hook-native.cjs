const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const base=process.env.EP01_ROOT||path.resolve(__dirname,'..'),T=require(path.join(base,'src/three.min.js'));global.window=global;global.THREE=T;global.self=global;global.location={search:''};global.Path2D=class {constructor(d){this.d=d;}};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)}}
global.document={addEventListener(){},createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
const catFixture={group:new T.Group(),update:()=>{}}; /* Cat is outside this test scope; no collision or rendering claim. */global.EP01RiggedCat={build:()=>catFixture};
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
for(const [,file] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)){
 if(file==='src/main.js'||file==='src/three.min.js')continue;
 const use=path.resolve(file.startsWith('../')?path.dirname(fs.realpathSync(path.join(base,'index.html'))):base,file);
 vm.runInThisContext(fs.readFileSync(use,'utf8'),{filename:file});
}
const L=EP01Layout,D=EP01Story,R=EP01ActorRealism,TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.Texture({width:512,height:320}))});
const W=buildEP01World(T,L,TX),V=EP01StageView.create(T,L,D,W,TX);V.thirdView.bind(V,W);EP01PropConstruction.apply(T,W,V,D);EP01SofaGlass.mount(T,W,V.foil);EP01Residence.fitOut(T,W,V,TX);W.root.updateMatrixWorld(true);
const main=fs.readFileSync(process.env.EP01_CANDIDATE_MAIN||path.join(base,'src/main.js'),'utf8');
const src=main.slice(main.indexOf('  function opaqueHit('),main.indexOf('  // First mechanism geometric local optics'));
const qaURL='https://example.test/episodes/ep01/v6/qa-ordinary-los.html?ordinaryLosQA=1',childURL='https://example.test/episodes/ep01/v6/index.html?qa=1&ordinaryLosQA=1';
const listenerCounts={},renderer={domElement:{addEventListener:(name,fn)=>{listenerCounts[name]=fn;},getBoundingClientRect:()=>({width:100,height:100})},getContext:()=>({isContextLost:()=>false}),getDrawingBufferSize:v=>v.set(100,100),getPixelRatio:()=>1,info:{render:{calls:1,frame:1}}};
document.hidden=false;document.visibilityState='visible';document.addEventListener=(name,fn)=>listenerCounts[name]=fn;window.EP01Boot={firstFrameRendered:true,at:1};window.parent={location:{href:qaURL}};window.top=window.parent;
const game=new EP01Game(),live={lastBlock:{tag:'keep-existing-blocker'},game:new EP01Game()},liveRay=new T.Raycaster(new T.Vector3(1,2,3),new T.Vector3(0,1,0),.123,4.56),camera=new T.PerspectiveCamera();
const names=['T','stageView','scene','world','hooks','live','liveRay','worldV','renderer','graphicsQuality','game','Story','storyT','storyMode','storyPlaying','liveMode','clockOn','walkView','preview','dirty','camera','rendererRecovery','qaManual','finishQuery'];
function factory(child=childURL,parent=qaURL,self=false){
 global.location=new URL(child);window.parent={location:{href:parent}};window.top=self?window:window.parent;
 const args=[T,V,W.root,W,W.hooks,live,liveRay,p=>new T.Vector3(...p),renderer,{state:()=>({mode:'standard'})},game,D,1766.84,true,false,false,false,{active:false},null,false,camera,null,true,new URL(child).searchParams];
 return new Function(...names,src+';return {enabled:qaOrdinaryLOS,state:losQAState,query:losQAQuery,inventory:losQAInventory};')(...args);
}
V.render(D.sample(1766.84));W.root.updateMatrixWorld(true);
const q=factory();assert(q.enabled);const inventory=q.inventory(),before=q.state(),rayBefore=[liveRay.ray.origin.toArray(),liveRay.ray.direction.toArray(),liveRay.near,liveRay.far],point=[D.anchors.lock[0],D.floorHeight(D.anchors.lock)+.003,D.anchors.lock[1]];
const a=q.query('lin',point,'insertPhysicalKey','original'),b=q.query('lin',point,'insertPhysicalKey','bounded');
const proof=x=>({ok:x.ok,block:x.block,hits:x.hits,origin:x.origin,point:x.point});
assert.deepEqual(proof(a),proof(b));assert.equal(a.path,'original-full-tree');assert.equal(b.path,inventory.unknown.length?'unknown-custom-full-tree':'bounded-native');
const sa=q.query('lin',point,'cupSight','original'),sb=q.query('lin',point,'cupSight','bounded');assert.deepEqual(proof(sa),proof(sb));assert.equal(sa.path,'special-full-tree');assert.equal(sb.path,'special-full-tree');
assert.deepEqual(q.state(),before);assert.deepEqual([liveRay.ray.origin.toArray(),liveRay.ray.direction.toArray(),liveRay.near,liveRay.far],rayBefore);
const negative=[
 [childURL.replace('ordinaryLosQA=1','ordinaryLosQA=1&ordinaryLosQA=1'),qaURL,false],
 [childURL.replace('ordinaryLosQA=1','ordinaryLosQA=bad'),qaURL,false],
 [childURL,qaURL.replace('qa-ordinary-los.html','qa-terminal-key.html'),false],
 [childURL,qaURL.replace('example.test','other.test'),false],
 [childURL,qaURL,true],[childURL+'&renderProbe=1',qaURL,false],[childURL+'&ordinaryLOS=bounded',qaURL,false],
 [childURL,qaURL+'&ordinaryLosQA=1',false]
];
for(const [c,p,s] of negative){const f=factory(c,p,s);assert(!f.enabled);assert.throws(()=>f.query('lin',point,'insertPhysicalKey','bounded'));}
// Exercise the exact standalone browser suite's real source poses/anchors too.
const page=fs.readFileSync(process.env.EP01_QA_PAGE||path.join(base,'src/qa-ordinary-los.js'),'utf8');
const groupCode=page.slice(page.indexOf('const groups='),page.indexOf('function resolvePoint'));
const groups=new Function(groupCode+';return groups;')(),rows=[];
for(const group of groups){V.render(D.sample(group.t));W.root.updateMatrixWorld(true);const f=factory();const state=f.state();for(const [id,tag,k] of group.rows){const pos=state.actors.find(x=>x.id===id).position,xz=k==='palm'?D.palms[id]:k==='slot2'?D.anchors.slot[2]:D.anchors[k];const p=k==='near'?[pos[0]+.018,pos[1]+.023,pos[2]+.012]:k==='down'?[pos[0],-.045,pos[2]]:[xz[0],D.floorHeight(xz)+.003,xz[1]];const a=f.query(id,p,tag,'original'),b=f.query(id,p,tag,'bounded');assert.deepEqual(proof(a),proof(b));assert.equal(a.path===b.path,['notch','cupSight','loopAbility'].includes(tag));rows.push({t:group.t,id,tag,k,hitCount:a.hits.length,ok:a.ok,firstBlock:a.block,originalPath:a.path,boundedPath:b.path});}}
const normal=rows.filter(x=>x.originalPath==='original-full-tree'),special=rows.filter(x=>x.originalPath==='special-full-tree');assert(normal.some(x=>x.ok)&&normal.some(x=>!x.ok)&&special.length===3);
console.log(JSON.stringify({scope:'Actual current native room/stage ray geometry and source hook, mock browser renderer/context gate only; not an observed browser receipt.',candidateSha:crypto.createHash('sha256').update(main).digest('hex'),gateNegative:negative.length,exactBrowserSuiteNative:rows,actualSceneInventory:inventory,actualOriginal:{path:a.path,hits:a.hits.length},actualBounded:{path:b.path,hits:b.hits.length},specialOriginalPath:sa.path,specialBoundedPath:sb.path,allSortedHitFieldsEqual:true,stateAndRayRestored:true},null,2));
