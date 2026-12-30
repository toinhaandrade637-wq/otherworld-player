const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(process.env.ROOT||'.'),candidate=path.resolve(process.env.CANDIDATE),main=fs.readFileSync(path.join(candidate,'episodes/ep01/v6/src/main.js'),'utf8'),portal=fs.readFileSync(path.join(candidate,'index.html'),'utf8'),bridge=fs.readFileSync(path.join(root,'tools/studio-bridge.js'),'utf8'),capture=fs.readFileSync(path.join(root,'portal-capture.js'),'utf8');
const cut=(s,a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i);return s.slice(i,j)},hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const childLabel=cut(main,'  function setBootLabel','  await bootStage(\'room-textures\'');
const drawCode=cut(main,'  function failInitialDraw','  /* ---------- 对外 API');
const portalCode=cut(portal,' function ep01BootProgress(e){',' window.addEventListener(\'message\',ep01BootProgress);');
const episodeAdapter=new Function(bridge.match(/^function episodeAdapter\(where,scene\)\{.*\}$/m)[0]+';return episodeAdapter;')();
const inspect=new Function(cut(capture,'function inspect(frame){','function backgroundOf(doc)')+';return inspect;')();
const origin='https://example.test',iframeChild={},poster={hidden:false},posterText={textContent:'static initial'},messages=[];
const portalCtx=new Function('$','frame0','location','posterLabel',[
 "let row={id:'ep01'},studio={scene:'ep01',ready:false},f=frame0,loadLabel48='';const epFrame=()=>f;",portalCode,
 "return {accept:ep01BootProgress,set:(row0,studio0,frame)=>{row=row0;studio=studio0;f=frame;loadLabel48=''},label:()=>loadLabel48,ready:v=>studio.ready=v,error:v=>studio.error=v};"
].join('\n'))(id=>id==='stage-poster'?poster:posterText,{dataset:{worldId:'ep01'},contentWindow:iframeChild},{origin},()=> '历史参考 · ');
const valid=(text='模型处理中…')=>({origin,source:iframeChild,data:{type:'ep01:boot-progress',stage:'cat-parts',text}});
assert(portalCtx.accept(valid()));assert.equal(posterText.textContent,'历史参考 · 模型处理中…');assert.equal(portalCtx.label(),'模型处理中…');
for(const e of [{...valid(),origin:'https://evil.test'},{...valid(),source:{}},{...valid(),data:{type:'unrelated',text:'spoof'}},{...valid(),data:{type:'ep01:boot-progress',text:123}},{...valid('  ')}]){assert.equal(portalCtx.accept(e),false);assert.equal(posterText.textContent,'历史参考 · 模型处理中…');}
portalCtx.ready(true);assert.equal(portalCtx.accept(valid('stale after ready')),false);assert.equal(portalCtx.label(),'模型处理中…');assert.equal(posterText.textContent,'历史参考 · 模型处理中…');
portalCtx.set({id:'ep01'},{scene:'ep01',ready:false,error:'actual error'},{dataset:{worldId:'ep01'},contentWindow:iframeChild});assert.equal(portalCtx.accept(valid()),false);
portalCtx.set({id:'ep02'},{scene:'ep02',ready:false},{dataset:{worldId:'ep02'},contentWindow:{}});assert.equal(portalCtx.accept(valid()),false);assert.equal(portalCtx.label(),'');
const replacement={};portalCtx.set({id:'ep01'},{scene:'ep01',ready:false},{dataset:{worldId:'ep01'},contentWindow:replacement});assert.equal(portalCtx.accept(valid()),false);assert.equal(portalCtx.accept({...valid('<b>'+('a'.repeat(150))),source:replacement}),true);assert.equal(portalCtx.label().length,100);assert(posterText.textContent.startsWith('历史参考 · <b>'));
portalCtx.set({id:'ep01'},{scene:'ep01',ready:false},{dataset:{worldId:'ep01'},contentWindow:iframeChild});poster.hidden=true;let before=posterText.textContent;assert(portalCtx.accept(valid('hidden preview')));assert.equal(posterText.textContent,before);poster.hidden=false;
assert(portal.includes("if(becameReady)loadLabel48=''"));assert(portal.includes("endPath();loadLabel48=''"));assert(portal.includes("window.addEventListener('message',ep01BootProgress)"));
function fixture(mode,embedded=true){
 const loading={dataset:{bootStage:'first-draw'},style:{display:'grid'}},status={textContent:'正在准备首个真实三维画面…'},w={EP01:{ready:false},__OWCapture:{kind:'ep01',ready:()=>!!w.EP01.ready,capture:()=>null},EP01Boot:{ready:true,firstFrameRendered:false,firstRenderedAt:null,firstRenderMs:null,firstDrawFailed:false,firstDrawFailure:null},document:{}};
 const queue=[],metrics={draws:0,records:0,consoleErrors:0,contact:0,timers:0},context={mode},out=[];
 w.parent=embedded?{postMessage:(data,target)=>out.push({data,target})}:w;
 const renderer={getContext:()=>context.mode==='missing'?null:{isContextLost:()=>context.mode==='lost'}},photo={draw(){metrics.draws++;if(context.mode==='throw')throw Error('fixture photo.draw exception')}},quality={beforeFrame:()=>false,recordFrame(){metrics.records++}};
 const body=["let lastNow=0,liveMode=false,qaManual=false,storyMode=false,storyPlaying=false,preview=null,clockOn=false,walkView=null,dirty=true,renderMs=0;",childLabel,drawCode,"return {frame,finishInitialDraw,bootStage,setBootLabel,dirty:()=>dirty,redraw:()=>{dirty=true}};"].join('\n');
 const f=new Function('renderer','$','performance','window','document','requestAnimationFrame','graphicsQuality','updateNativeContact','photo','location','console','setTimeout',body)(renderer,id=>id==='loading'?loading:status,{now:()=>100},w,{hidden:false},cb=>queue.push(cb),quality,()=>{metrics.contact++},photo,{origin,search:''},{error:()=>metrics.consoleErrors++},cb=>{metrics.timers++;cb()});
 const adapter=episodeAdapter({win:w},'ep01'),frame={contentWindow:w};
 assert(!adapter.ready()&&!inspect(frame).ready,'public readiness held until first healthy draw');
 return {w,loading,status,queue,metrics,context,f,adapter,inspect:()=>inspect(frame),out};
}
(async()=>{
 let label=fixture('ok');await label.f.bootStage('cat-parts','正在读取 3/11');assert.equal(label.metrics.timers,1);assert.deepEqual(label.out[0],{data:{type:'ep01:boot-progress',stage:'cat-parts',text:'正在读取 3/11'},target:origin});assert.equal(label.status.textContent,'正在读取 3/11');
 let standalone=fixture('ok',false);await standalone.f.bootStage('cat-parts','standalone');assert.equal(standalone.out.length,0);assert.equal(standalone.status.textContent,'standalone');
 let lost=fixture('lost');lost.f.frame(10);assert.equal(lost.loading.style.display,'grid');assert.equal(lost.w.EP01Boot.firstDrawFailure,'context-lost');assert.match(lost.status.textContent,/丢失/);assert.equal(lost.out.at(-1).data.stage,'first-draw-failed');lost.context.mode='ok';lost.queue[0](20);assert.equal(lost.metrics.draws,1);assert.equal(lost.queue.length,1);assert(!lost.adapter.ready()&&!lost.inspect().ready);
 let missing=fixture('missing');missing.f.frame(10);assert.equal(missing.w.EP01Boot.firstDrawFailure,'context-unavailable');missing.queue[0](20);assert.equal(missing.metrics.draws,1);assert(!missing.adapter.ready());
 let err=fixture('throw');err.f.frame(10);assert.equal(err.w.EP01Boot.firstDrawFailure,'draw-exception');assert.equal(err.metrics.consoleErrors,1);assert.equal(err.loading.style.display,'grid');err.queue[0](20);assert.equal(err.metrics.draws,1);assert.equal(err.queue.length,1);assert(!err.adapter.ready()&&!err.inspect().ready);assert.equal(err.out.at(-1).data.stage,'first-draw-failed');
 let healthy=fixture('ok');healthy.f.frame(10);assert(healthy.adapter.ready()&&healthy.inspect().ready);assert.equal(healthy.w.EP01Boot.firstFrameRendered,true);assert.equal(healthy.loading.style.display,'none');assert.equal(healthy.metrics.records,1);
 healthy.context.mode='throw';healthy.f.redraw();assert.throws(()=>healthy.queue[0](20),/photo.draw exception/);assert.equal(healthy.w.EP01Boot.firstDrawFailed,false);assert(healthy.adapter.ready());assert.equal(healthy.metrics.draws,2);
 assert(main.includes('if(qaManual&&finishQuery.get("stills")==="1")'));assert(main.indexOf('window.EP01.ready=true;',main.indexOf('if(qaManual&&finishQuery.get("stills")==="1")'))>main.indexOf('buildCams(); buildActions(); initGraphicsQuality();'));
 console.log(JSON.stringify({scope:'Exact candidate EP01 child and shared portal progress/first-draw helpers, actual shared ready bridge/capture functions, native DOM+renderer fixtures only. Tests same-origin/active iframe/row/studio/error/ready gating, scene-switch and replacement, safe text length, standalone no relay, initial context lost/missing/throw one draw only and healthy ready, post-ready throw unchanged.',mainSHA:hash(main),portalSHA:hash(portal),spoofRejectionCount:5,sceneSwitchRejected:true,readyOverrideRejected:true,childRelay:label.out,contextLost:lost.w.EP01Boot,missing:missing.w.EP01Boot,initialException:err.w.EP01Boot,healthy:healthy.w.EP01Boot,drawCounts:{lost:lost.metrics.draws,missing:missing.metrics.draws,thrown:err.metrics.draws,postReady:healthy.metrics.draws},manualStillsRetained:true},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
