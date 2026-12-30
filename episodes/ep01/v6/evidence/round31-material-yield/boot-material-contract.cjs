const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const root=process.argv[2]||path.join(__dirname,'../../otherworld-player');
const base=path.join(root,'episodes/ep01/v6/src');
const read=p=>fs.readFileSync(path.join(base,p),'utf8'), sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const s=read('main.js'), start=s.indexOf('  const finishQuery='),end=s.indexOf('  const envelopeProvider=',start);assert(start>=0&&end>start);
const code=s.slice(start,end);
const mainFunction=new Function('window','location','bootStage','setBootLabel','globalThis','setTimeout','T','world','scene','renderer','return (async()=>{'+code+'\nreturn {referenceFinish,referenceTextiles};})()');
async function run({query='',scheduler='available',fail='',moduleMissing='',methodMissing='',reportBad=''}){const events=[];const check=kind=>({applyAsync:async (T,world,scene,renderer,opt,yieldTask)=>{events.push([kind,'begin',opt]);await yieldTask();events.push([kind,'yielded']);if(fail===kind)throw Error('intentional-'+kind);events.push([kind,'end']);if(reportBad===kind)return {ok:false};return {ok:true,kind};}});
 const w={EP01ReferenceFinish5:check('finish'),EP01ReferenceTextiles6:check('textiles')};if(moduleMissing)delete w[moduleMissing];if(methodMissing)w[methodMissing]={apply:()=>{throw Error('legacy API must not run')}};
 let out=null,error=null;
 try{out=await mainFunction(w,{search:query},async(id,label)=>events.push(['stage',id]),(id,label)=>events.push(['failureLabel',id,label]),scheduler==='available'?{scheduler:{yield:async()=>events.push(['scheduler-yield'])}}:{},(fn)=>{events.push(['timer-yield']);fn();},{},{},{},{});}
 catch(e){error=String(e);}
 return {query,scheduler,fail,moduleMissing,methodMissing,reportBad,out,error,events};
}
(async()=>{const results=[];
for(const scheduler of ['available','fallback']){const good=await run({scheduler,query:'?cabinet=1'});assert.deepEqual(good.out,{referenceFinish:{ok:true,kind:'finish'},referenceTextiles:{ok:true,kind:'textiles'}});assert.deepEqual(good.events.filter(x=>x[0]==='stage').map(x=>x[1]),['materials','textiles']);assert(good.events.findIndex(x=>x[0]==='finish'&&x[1]==='end')<good.events.findIndex(x=>x[0]==='textiles'&&x[1]==='begin'));assert.equal(good.events.filter(x=>x[0]=== (scheduler==='available'?'scheduler-yield':'timer-yield')).length,2);assert(good.events.some(x=>x[0]==='textiles'&&x[1]==='begin'&&x[2].cabinet===true));results.push(good);}
const off=await run({query:'?finish=0&cabinet=1'});assert.deepEqual(off.out,{referenceFinish:null,referenceTextiles:null});assert(!off.events.some(x=>x[1]==='begin'||x[0].endsWith('-yield')));results.push(off);
for(const stage of ['finish','textiles']){
 const expected=stage==='finish'?'materials':'textiles', module=stage==='finish'?'EP01ReferenceFinish5':'EP01ReferenceTextiles6';
 for(const f of [await run({fail:stage}),await run({reportBad:stage}),await run({moduleMissing:module}),await run({methodMissing:module})]){
  assert(f.error);assert.equal(f.out,null);
  assert.deepEqual(f.events.filter(x=>x[0]==='failureLabel').map(x=>x[1]),[expected+'-failed']);
  if(stage==='finish')assert(!f.events.some(x=>x[0]==='textiles'||x[0]==='stage'&&x[1]==='textiles'));
  results.push(f);
 }
}
const ignored=await run({query:'?finish=0',moduleMissing:'EP01ReferenceFinish5',methodMissing:'EP01ReferenceTextiles6'});assert.deepEqual(ignored.out,{referenceFinish:null,referenceTextiles:null});assert(!ignored.events.some(x=>x[0]==='failureLabel'));results.push(ignored);
// Actual current child-to-portal text-only relay; explicitly verify no failed stage marks ready.
const index=fs.readFileSync(path.join(root,'index.html'),'utf8'), x=index.indexOf(' function ep01BootProgress(e){'),y=index.indexOf(" window.addEventListener('message',ep01BootProgress);",x);assert(x>=0&&y>x);
const relayCode=index.slice(x,y), portalCases=[];
for(const [scenario,opts] of Object.entries({normal:{},spoofSource:{wrongSource:true},wrongOrigin:{origin:'https://wrong.test'},wrongScene:{scene:'ep02'},alreadyReady:{ready:true},errorState:{error:true},hiddenPoster:{posterHidden:true},falseStatusType:{type:'ready'}})){
 const frame={dataset:{worldId:'ep01'},contentWindow:{}}, studio={scene:opts.scene||'ep01',ready:!!opts.ready,error:!!opts.error}, poster={hidden:!!opts.posterHidden}, text={textContent:'before'};
 const factory=new Function('row','studio','location','epFrame','$','posterLabel',"let loadLabel48='';"+relayCode+'\nreturn ep01BootProgress;');
 const handle=factory({id:studio.scene},studio,{origin:'https://example.test'},()=>frame,id=>id==='stage-poster'?poster:text,()=> 'static · ');
 const originalReady=studio.ready,originalHidden=poster.hidden;
 const accepted=handle({data:{type:opts.type||'ep01:boot-progress',stage:'materials-failed',text:'木纹与墙面材质未能载入，请刷新后重试。',ready:true},origin:opts.origin||'https://example.test',source:opts.wrongSource?{}:frame.contentWindow});
 assert.equal(accepted,scenario==='normal'||scenario==='hiddenPoster');
 assert.equal(studio.ready,originalReady);assert.equal(poster.hidden,originalHidden);
 if(scenario==='normal')assert(text.textContent.includes('木纹与墙面材质未能载入'));
 else assert.equal(text.textContent,'before');
 portalCases.push({scenario,accepted,ready:studio.ready,posterHidden:poster.hidden,text:text.textContent});
}
const a=read('visual-grade5-reference.js'),b=read('visual-grade6-textiles.js');
assert(a.includes('root.EP01ReferenceFinish5={apply,applyAsync}'));assert(b.includes('root.EP01ReferenceTextiles6={apply,applyAsync}'));assert(a.includes('return drain(applySteps('));assert(b.includes('return drain(applySteps('));
console.log(JSON.stringify({scope:'Current actual production main stage extracted and native instrumented asynchronous execution; no full world, shader or browser claims. Real candidate module hashes match independently tested source and synchronous API remains available.',main:sha(s),grade5:sha(a),grade6:sha(b),results,portalCases},null,2));})().catch(e=>{console.error(e);process.exitCode=1});
