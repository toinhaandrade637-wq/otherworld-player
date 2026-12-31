const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const base=process.env.EP01_ROOT||path.resolve(__dirname,'..'),T=require(path.join(base,'src/three.min.js'));global.window=global;global.THREE=T;global.self=global;global.location={search:'?qa=1&physicalSnagDiagnostic=1&snagDiagnosticDraw=observed'+(process.env.EP01_SNAG_PAIR_QUERY||'')};global.Path2D=class {constructor(d){this.d=d;}};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)}}
global.document={addEventListener(){},createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
const C={group:new T.Group(),update:()=>{}}; /* Cat is outside this test scope; no collision or rendering claim. */global.EP01RiggedCat={build:()=>C};
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
for(const [,file] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)){
 if(file==='src/main.js'||file==='src/three.min.js')continue;
 const candidate=path.join(__dirname,path.basename(file));const use=process.env.CANDIDATE&&fs.existsSync(candidate)?candidate:path.resolve(base,file);
 const source=process.env.EP01_SNAG_MODULE&&file==='src/third-chen-snag-diagnostic-held.js'?process.env.EP01_SNAG_MODULE:process.env.CANDIDATE_PROP_FINISHES&&file==='src/prop-finishes.js'?process.env.CANDIDATE_PROP_FINISHES:use;
 vm.runInThisContext(fs.readFileSync(source,'utf8'),{filename:file});
}
const L=EP01Layout,D=EP01Story,R=EP01ActorRealism,TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.Texture({width:512,height:320}))});
const W=buildEP01World(T,L,TX),V=EP01StageView.create(T,L,D,W,TX);V.thirdView.bind(V,W);EP01SofaGlass.mount(T,W,V.foil);EP01Residence.fitOut(T,W,V,TX);EP01MicroLook?.apply(T,V);const finalFinish=EP01PropConstruction.apply(T,W,V,D);assert(finalFinish.finish,'production final chip construction required');assert(V.chipGroups.every(c=>c.children.some(m=>m.name==='silver_burnished_bezel')),'actual die strike geometry required');W.root.updateMatrixWorld(true);

// Full production stage, world and actual finish render wrapper; texture/DOM
// stubs only. The unrelated live cat is not evaluated, and no GPU claim.
const c=new EP01FirstLive.FirstLive({contact:()=>0,visible:()=>true,...Object.fromEntries(['physicalSnagEnabled','physicalSnagBegin','physicalSnagPlan','physicalSnagAfterRender','physicalSnagCancel','physicalSnagReset'].map(n=>[n,(...args)=>V.thirdView[n](...args)]))});
const F=new EP01FinalLive.FinalStage(c,{}),actor=V.actors.chen,rig=V.cast.native(actor),key=V.key;
const station=c.thirdMechanism.physicalSnagStation(),p=[station[0]-.009,station[1]-.005*Math.sqrt(3)-.004];
const available=x=>c.available('chen',x);
let timing=null;function draw(runtime=true){const begin=performance.now(),q=F.decorate(c.sample());if(runtime)V.render(q,{physicalSnagAvailable:available});else V.render(q);W.root.updateMatrixWorld(true);const render=performance.now();c.afterRender();const end=performance.now();timing={stageMs:render-begin,feedbackMs:end-render,totalMs:end-begin};return q;}
function keySnapshot(){return key&&{uuid:key.uuid,visible:key.visible,p:key.getWorldPosition(new T.Vector3()).toArray(),q:key.getWorldQuaternion(new T.Quaternion()).toArray()};}
function state(){return JSON.stringify({hook:c.third.hook,chips:c.game.getState().chips,keyInserted:c.game.keyInserted,key:keySnapshot()});}
function approach(){c.reset('third');F.reset();c.third.lightEver=true;const a=c.actors.chen;a.p=p.slice();a.yaw=Math.PI/6;a.path=[];a.moving=false;a.walkDistance=0;a.lastSafe=p.slice();a.routeOutcome={status:'arrived',target:p.slice(),error:0,reason:null};
 draw();assert(c.moveTo('chen','thirdHook').ok);draw();let n=0;while(a.path.length||a.moving){assert(n++<100);c.tick(.01);draw();}
 assert.equal(a.moving,false);assert.deepEqual(a.p,station);assert(Math.abs(a.yaw-Math.PI/6)<1e-9);return n;}
const sourceTicks=approach(),baseline=state(),r=c.request('chen','testSnag');
if(process.env.EXPECT_ORIGINAL_FAILURE==='1'){assert.equal(r.ok,false);assert.match(c.message,/缺少当帧原鞋带实体诊断源/);assert.equal(state(),baseline);console.log(JSON.stringify({sourceTicks,station,reason:c.message,unchanged:true}));process.exit(0);}
assert(r.ok,c.message);const proofs=[],timings=[],meshes=[];function meshDigest(m){const h=crypto.createHash('sha256');h.update(JSON.stringify([m.name,m.visible,m.matrixWorld.elements,m.material.name,m.material.color?.toArray(),m.material.roughness,m.material.metalness]));for(const [k,a]of Object.entries(m.geometry.attributes)){h.update(k);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}const ix=m.geometry.index;h.update(Buffer.from(ix.array.buffer,ix.array.byteOffset,ix.array.byteLength));return h.digest('hex');}
for(let i=0;i<61;i++){c.tick(.01);draw();const h=c.third.physicalSnagDiagnostic,proof=V.thirdView.physicalSnagObservedProof();assert(proof,JSON.stringify(h));assert.equal(h.verified,i+1);assert.equal(proof.actualHardPairs,0);assert.equal(proof.identity,'chen-left-lace');assert.equal(state(),baseline);proofs.push(proof);timings.push(timing);const mesh=V.thirdView.physicalSnagObservedMesh();assert(mesh?.uuid===proof.actualMeshUuid);meshes.push({index:i,positionCount:mesh.geometry.attributes.position.count,indexCount:mesh.geometry.index.count,digest:meshDigest(mesh)});
 if(process.env.EP01_PAIR_BENCH==='1'){
  const old=fs.readFileSync(path.join(base,'src/third-chen-snag-diagnostic-held.js'),'utf8'),candidate=fs.readFileSync(process.env.EP01_SNAG_MODULE||path.join(base,'src/third-chen-snag-diagnostic-held.js'),'utf8');
  function factory(src,stamp){const l=src.indexOf('function tri(g,m='),r=src.indexOf('let fixtureCache=',l);assert(l>=0&&r>l);return new Function('T','ray','dv','hit','cell','stampPairBins',src.slice(l,r)+';return {tri,bin,pairs};')(T,new T.Ray(),new T.Vector3(),new T.Vector3(),.0006,stamp);}
  const A=factory(old,false),B=factory(candidate,true),fallback=factory(candidate,false),R=A.bin(A.tri(mesh.geometry,mesh.matrixWorld)),keeper=W.root.getObjectByName('bored source keeper');
  assert(keeper?.geometry,'actual bored keeper missing');keeper.updateWorldMatrix(true,false);
  const K=A.bin(A.tri(keeper.geometry,keeper.matrixWorld)),run=(fn,a,b,self)=>{const t=performance.now(),count=fn.pairs(a,b,self);return{count,ms:performance.now()-t};};
  const warm=[run(A,R,R,true),run(B,R,R,true)];assert.equal(warm[0].count,warm[1].count);
  const rows=[];for(let j=0;j<6;j++){const order=j%2?['B','A']:['A','B'],results={};for(const mode of order)results[mode]=run(mode==='A'?A:B,R,R,true);assert.equal(results.A.count,results.B.count);rows.push({order,...results});}
  const fallbackResult=run(fallback,R,R,true);assert.equal(fallbackResult.count,warm[0].count);
  const crossings=[];for(const shift of [[0,0,0],[.0002,0,0],[-.0002,0,0],[0,0,.0002],[0,0,-.0002],[0,.0002,0],[0,-.0002,0],[.0005,0,.0005],[-.0005,0,-.0005],[.001,0,0]]){
   const M=mesh.matrixWorld.clone();M.elements[12]+=shift[0];M.elements[13]+=shift[1];M.elements[14]+=shift[2];
   const Q=A.bin(A.tri(mesh.geometry,M)),x=run(A,Q,K,false),y=run(B,Q,K,false);assert.equal(x.count,y.count);crossings.push({shift,old:x,stamp:y});
  }assert(crossings.some(q=>q.old.count>0),'actual rope/keeper shifted crossing not obtained');
  const gate=candidate.match(/const pairBinValues=.*?;\n const stampPairBins=.*?;/s)[0],select=q=>new Function('globalThis',gate+';return stampPairBins;')({location:{search:q}}),cases=['','?snagPairBins=bad','?snagPairBins=stamp&snagPairBins=stamp','?snagPairBins=stamp&snagPairBins=bad','?snagPairBins=stamp'].map(query=>({query,selected:select(query)}));assert.deepEqual(cases.map(x=>x.selected),[false,false,false,false,true]);
  assert.equal(meshDigest(mesh),meshes.at(-1).digest);assert.equal(state(),baseline);
  console.log(JSON.stringify({scope:'Actual R67 native verified first source rope mesh and actual native keeper. Same-frame exact pair algorithm A/B CPU only; shifted rope matrix is a controlled physical negative, not gameplay state.',providerSha:crypto.createHash('sha256').update(candidate).digest('hex'),meshDigest:meshes.at(-1),ropeTriangles:R.out.length,keeperTriangles:K.out.length,warm,rows,fallbackResult,crossings,cases,sourceMeshAndRuleUnchanged:true},null,2));process.exit(0);
 }
}
assert.equal(c.third.physicalSnagDiagnostic.status,'diagnostic-complete');assert.equal(new Set(proofs.map(x=>x.actualMeshUuid)).size,1);
const oldStatus=c.third.physicalSnagDiagnostic.status;
approach();let negativeBaseline=state();draw(false);assert.equal(c.request('chen','testSnag').ok,false);assert.match(c.message,/缺少当帧原鞋带实体诊断源/);assert.equal(state(),negativeBaseline);
draw();rig.footL.position.x+=.001;W.root.updateMatrixWorld(true);assert.equal(c.request('chen','testSnag').ok,false);assert.equal(state(),negativeBaseline);
draw();assert(c.request('chen','testSnag').ok,c.message);c.tick(.01);draw();assert.equal(c.third.physicalSnagDiagnostic.verified,1);c.release('chen');draw();assert.equal(c.third.physicalSnagDiagnostic.status,'interrupted');assert.equal(state(),negativeBaseline);
c.reset('third');F.reset();assert.equal(c.third.physicalSnagDiagnostic,undefined);
const ordinary=D.sample(100),plain=()=>{V.render(ordinary);W.root.updateMatrixWorld(true);const sh=V.stage.getObjectByName('palm_sliding_shield');return JSON.stringify({actor:V.actors.chen.getWorldPosition(new T.Vector3()).toArray(),key:keySnapshot(),shutter:sh?.position.toArray(),last:V.last().t});};
const normal=plain();assert.equal(plain(),normal);assert.equal(V.last().t,100);assert.equal(V.thirdView.physicalSnagObservedProof(),null);
console.log(JSON.stringify({scope:'Current full production stage/world/finish wrapper; actual native cast and keeper geometry; DOM/texture stubs; isolated assumed reflection, no optical or GPU proof',sourceTicks,station,providerSha:crypto.createHash('sha256').update(fs.readFileSync(process.env.EP01_SNAG_MODULE||path.join(base,'src/third-chen-snag-diagnostic-held.js'))).digest('hex'),query:global.location.search,positive:{status:oldStatus,proofs,unchanged:true,timings,meshes},negative:{omittedRuntime:true,staleNativeFoot:true,interruption:true,reset:true},ordinary:{normal,repeatExact:true}},null,2));
