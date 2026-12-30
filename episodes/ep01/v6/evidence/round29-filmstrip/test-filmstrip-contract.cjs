const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');
const root=process.argv[2]||path.join(__dirname,'candidate'), original=path.join(__dirname,'base');
const get=(p)=>fs.readFileSync(path.join(root,p),'utf8'), sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const files=['episodes/ep01/v6/src/main.js','episodes/ep01/v6/src/layout.js','tools/studio-bridge.js'];
const L=require(path.join(path.resolve(root),files[1])), initial=require(path.join(original,files[1]));
assert.deepStrictEqual(L.CAMERAS,initial.CAMERAS);
assert.deepStrictEqual(L.REVIEW_STATIONS.map(({studioReview,...r})=>r),initial.REVIEW_STATIONS);
const src=get(files[0]), shared=get(files[2]);
const exact=(a,b)=>src.slice(src.indexOf('  function '+a+'('),src.indexOf('  function '+b+'('));
const code=exact('reviewStation','startWholePlayback');
assert(code.includes('function selectStudioCamera'));
const adapter=shared.slice(shared.indexOf('function episodeAdapter('),shared.indexOf('function baguaAdapter('));
let counts={directorMarked:0,directorOrdinary:0,guarded:0,unknown:0,otherScenes:0,fallbackOldEP01:0},results=[];
for(const mode of [{storyMode:true,liveMode:false,walking:false},{storyMode:true,liveMode:false,walking:true},{storyMode:false,liveMode:true,walking:false},{storyMode:false,liveMode:true,walking:true},{storyMode:false,liveMode:false,walking:false}]){
  for(const c of [...L.CAMERAS,{id:'unknown-probe'}]){
    const calls=[],nodes={};let w={active:mode.walking};let baseT=1599.25;
    let ctx={L,CAMERAS:L.CAMERAS, ...mode,walkView:w,activeReviewId:'old',storyActor:'aye',playWhole:true,storyPlaying:false,coldOpen:false,storyEnd:1777,storyT:baseT, $:key=>nodes[key]??=( {value:'unmodified',textContent:'nonempty'}),seekStory:t=>calls.push(['seek',t]),applyCameraPreset:id=>calls.push(['camera',id])};
    vm.createContext(ctx);vm.runInContext(code,ctx);
    const api={selectStudioCamera:ctx.selectStudioCamera,setCamera:id=>{throw Error('wrong camera route '+id)}}; const bridgeCtx={api};vm.createContext(bridgeCtx);vm.runInContext(adapter,bridgeCtx);
    const actualAdapter=bridgeCtx.episodeAdapter({win:{EP01:api}},'ep01'),out=actualAdapter.setCamera(c.id);
    const r=L.REVIEW_STATIONS.find(r=>r.studioReview&&r.camera===c.id);
    if(c.id==='unknown-probe'){assert.strictEqual(out,false);assert.deepStrictEqual(calls,[]);counts.unknown++;}
    else if(r&&mode.storyMode&&!mode.walking&&!mode.liveMode){
      assert.strictEqual(out,true);
      assert(calls.filter(a=>a[0]==='seek').every(a=>a[1]===r.time));
      assert(calls.some(a=>a[0]==='seek'));assert(calls.some(a=>a[0]==='camera'&&a[1]===c.id));assert.equal(ctx.activeReviewId,r.id);
      counts.directorMarked++;
      if(c.id==='cat_portrait')results.push({camera:c.id,station:r.id,time:r.time,calls});
    }else{
      assert.strictEqual(out,true);assert.deepStrictEqual(calls,[['camera',c.id]]);assert.equal(ctx.activeReviewId,'old');assert.equal(ctx.storyActor,'aye');assert.equal(ctx.playWhole,true);assert.equal(ctx.storyEnd,1777);assert.equal(ctx.storyT,baseT);
      if(mode.storyMode&&!mode.walking&&!mode.liveMode)counts.directorOrdinary++;else counts.guarded++;
    }
  }
}
let ctx={};vm.createContext(ctx);vm.runInContext(adapter,ctx);
for(const s of ['ep00','ep03','ep05','ep06','ep08','ep01']){
 const obj={setCamera:x=>x,selectStudioCamera:x=>{throw Error('wrong shared routing '+s)}};
 if(s==='ep01')delete obj.selectStudioCamera;
 const api=ctx.episodeAdapter({win:{[s.toUpperCase()]:obj}},s);
 assert.equal(api.setCamera('ordinary'),'ordinary');
 s==='ep01'?counts.fallbackOldEP01++:counts.otherScenes++;
}
assert(src.includes('setCamera: id => { if (!CAMERAS.some(c => c.id === id)) return false; applyCameraPreset(id); return true; }'));
assert.equal(new Set(L.REVIEW_STATIONS.filter(r=>r.studioReview).map(r=>r.camera)).size,L.REVIEW_STATIONS.filter(r=>r.studioReview).length);
console.log(JSON.stringify({scope:'Source-extracted native controller + studio adapter fixture; actual production reviewStation and selectStudioCamera; camera/seek side effects instrumented, not live browser or GPU acceptance.',passed:true,counts,results,noTimelineOrCameraCoordinatesChanged:true,rawSetCameraPreserved:true,hashes:Object.fromEntries(files.map(f=>[f,sha(get(f))]))},null,2));
