const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
// Run from episodes/ep07/v38. Exercise transferable buffers and cache reads
// in actual Node workers. The in-memory store models structured cloning only.
const run=f=>vm.runInThisContext(fs.readFileSync(f.split('?')[0],'utf8'),{filename:f});
if(!isMainThread){
 global.self=global;global.importScripts=(...names)=>names.forEach(f=>run('src/'+f));global.postMessage=(x,tx)=>parentPort.postMessage(x,tx);
 if(workerData?.cache){
  const data=new Map();
  const store={get(k){const r={};setImmediate(()=>{r.result=structuredClone(data.get(k));r.onsuccess()});return r},
   put(v,k){data.set(k,structuredClone(v))}};
  const db={transaction:()=>({objectStore:()=>store}),close(){}};
  global.indexedDB={open(){const r={result:db};setImmediate(()=>r.onsuccess());return r}};
 }
 run('src/stream48.js');
 parentPort.on('message',data=>onmessage({data}));return;
}
function Harness(){
 global.fetch=async uri=>{const data=fs.readFileSync(uri);return {ok:true,arrayBuffer:()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.length)}};
 global.document.currentScript={src:'src/stream48.js'};
 global.Worker=class{
  constructor(){let w=this.thread=new Worker(__filename);w.on('message',data=>{console.log('worker',data.key,data.error||data.data?.pos?.length||data.data?.w,Math.round(performance.now()));this.onmessage({data})});w.on('error',e=>{console.error('worker',e);this.onerror(e)})}
  postMessage(x){this.thread.postMessage(x)}
  terminate(){this.thread.terminate()}
 };
}
module.exports=Harness;
if(require.main===module){
 const {once}=require('node:events');
 const w=new Worker(__filename,{workerData:{cache:true}});
 (async()=>{
  for(const key of ['pbr','hull','coast',...Array.from({length:6},(_,i)=>[1+i+'A',1+i+'B']).flat()]){
   const sample=async()=>{w.postMessage({key});const [r]=await once(w,'message');assert.equal(r.error,undefined);return r};
   const cold=await sample(),warm=await sample();
   assert.equal(cold.cached,false);assert.equal(warm.cached,true);assert.deepEqual(cold.data,warm.data);console.log('PASS',key)
  }
 })().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.terminate())
}
