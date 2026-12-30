const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto');const main=fs.readFileSync(process.env.MAIN,'utf8'),old=fs.readFileSync(process.env.BASE,'utf8');
const a=main.indexOf('  // Transport callbacks are informational only.'),b=main.indexOf('  async function loadRiggedCat(){',a);assert(a>=0&&b>a);
const helper=main.slice(a,b);const log=[],bootStage=async(id,label)=>{log.push({id,label});};
const ctx=new Function('bootStage',helper+';return {catBootProgress,setActive:v=>{catProgressActive=v},latest:()=>latestCatProgress};')(bootStage);
(async()=>{
 const events=[{phase:'manifest',state:'start'},{phase:'manifest',state:'verified'},{phase:'parts',state:'start',done:0,total:11},{phase:'parts',state:'verified',done:4,total:11},{phase:'packed-checksum',state:'start'},{phase:'decompress',state:'start'},{phase:'lane-restore',state:'complete',done:3,total:6},{phase:'decoded-checksum',state:'verified'},{phase:'gltf-parse',state:'start'},{phase:'gltf-parse',state:'verified'}];
 for(const e of events.slice(0,4))await ctx.catBootProgress(e);assert.equal(log.length,0);assert.deepEqual(ctx.latest(),events[3]);
 ctx.setActive(true);await ctx.catBootProgress(ctx.latest());assert.equal(log.length,1);assert.match(log[0].label,/4\/11/);
 for(const e of events.slice(4))await ctx.catBootProgress(e);assert.equal(log.at(-1).id,'cat-gltf-parse');assert.match(log.at(-1).label,/校验完成/);
 ctx.setActive(false);await ctx.catBootProgress(events[0]);assert.equal(log.length,7);
 assert(main.includes('catProgressActive=true;\n  if(earlyCatLoad&&latestCatProgress)await catBootProgress(latestCatProgress);'));assert(main.includes('finally{catProgressActive=false;}'));
 const restored=main.replace(helper,'').replace('.loadCat(useDomesticCat&&new URLSearchParams(location.search).get("catProgress")!=="0"?catBootProgress:null);}', '.loadCat();}').replace("  catProgressActive=true;\n  if(earlyCatLoad&&latestCatProgress)await catBootProgress(latestCatProgress);\n",'').replace('finally{catProgressActive=false;}','');assert.equal(restored,old);
 console.log(JSON.stringify({scope:'Actual isolated R27 bootStage glue, overlap and active labels only; DOM callback fixture; removing helper, activation and callback exactly restores root R27 existing staged code. No browser.',log,baseSHA:crypto.createHash('sha256').update(old).digest('hex'),candidateSHA:crypto.createHash('sha256').update(main).digest('hex')},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
