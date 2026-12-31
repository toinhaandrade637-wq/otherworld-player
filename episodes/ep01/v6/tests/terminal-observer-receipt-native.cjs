/* Actual R62 terminal observer source under controlled DOM/RAF/GL fixtures.
 * Optional untouched R61 real failure export used only as prior observed
 * checkpoint; no assertion about which failure branch happened in R61. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),base=path.resolve(process.env.EP01_ROOT||path.join(__dirname,'..')),qaPath=path.resolve(process.env.EP01_QA_JS||path.join(base,'src/qa-terminal-key.js')),QA=require(qaPath),qa=fs.readFileSync(qaPath,'utf8');
const actualFile=process.env.EP01_R61_FAILED_EXPORT,actual=actualFile?JSON.parse(fs.readFileSync(actualFile,'utf8')):null;
const fallback={passed:false,error:'真实绘制后未获得连续可见刷新机会',drawAudit:{count:35,frames:[{serial:35,elapsed:1.276,contextOK:true,visibleCanvas:true,paintOpportunity:true,paintRAF1:337263.4,paintRAF2:337546.7}]},clockAudit:{actualGameSeconds:1.351,manualSeconds:11.351},state:{rule:{keyReady:true,keyTakenBy:null,keyInserted:false,palmCount:0}},collision:null};
const prior=actual||fallback,last=prior.drawAudit.frames.at(-1),start=prior.clockAudit.actualGameSeconds;
assert(!prior.passed&&prior.error==='真实绘制后未获得连续可见刷新机会');assert.equal(prior.drawAudit.count,35);assert.equal(last.serial,35);assert(last.contextOK&&last.visibleCanvas&&last.paintOpportunity);assert(Math.abs(last.elapsed-1.276)<1e-9&&Math.abs(start-1.351)<1e-9);assert.equal(prior.state.rule.keyReady,true);assert.equal(prior.state.rule.keyTakenBy,null);assert.equal(prior.state.rule.keyInserted,false);assert.equal(prior.state.rule.palmCount,0);assert.equal(prior.collision,null);
const priorSHA=actualFile?crypto.createHash('sha256').update(fs.readFileSync(actualFile)).digest('hex'):null;if(actualFile)assert.equal(priorSHA,'d024dff302b477c4ebc3ed3b5eb359f08ab0c9761cd1d5710a0c00d265c77fbf');
function eventTarget(init={}){const map=new Map();return{...init,addEventListener(type,fn){if(!map.has(type))map.set(type,new Set());map.get(type).add(fn);},removeEventListener(type,fn){map.get(type)?.delete(fn);},emit(type,e={}){for(const f of [...(map.get(type)||[])])f(e);},listeners(){return [...map.values()].reduce((n,s)=>n+s.size,0);}};}
function fixture(opt={}){
 let time=337550,rafCount=0,draws=0,watchReports=0,attempt=35,serial=35,ctxLost=!!opt.preLost,contextAvailable=true,childReceipt={attempt:35,rendererAcknowledged:true,serial:35},nextId=0,timers=new Map(),canceled=new Set();
 const box={left:0,top:0,right:1363,bottom:719,width:1363,height:719},off={left:0,top:0,right:0,bottom:0,width:0,height:0};
 const doc=eventTarget({hidden:!!opt.preParentHidden,visibilityState:opt.preParentHidden?'hidden':'visible',hasFocus:()=>true}),cdoc=eventTarget({hidden:!!opt.preChildHidden,visibilityState:opt.preChildHidden?'hidden':'visible',hasFocus:()=>true});
 let rect=opt.preInvisible?off:box,canvasRect=box;
 const iframe=eventTarget({isConnected:true,getBoundingClientRect:()=>rect}),canvas=eventTarget({isConnected:true,width:1363,height:719,getBoundingClientRect:()=>canvasRect});
 const child=eventTarget({document:cdoc,innerWidth:1363,innerHeight:719,performance:{now:()=>time+15,timeOrigin:100015}});
 function changes(k){
  if(opt.childHiddenAfter===k){cdoc.hidden=true;cdoc.visibilityState='hidden';}
  if(opt.contextLostAfter===k)ctxLost=true;
  if(opt.contextUnavailableAfter===k)contextAvailable=false;
  if(opt.canvasInvisibleAfter===k)canvasRect=off;
  if(opt.iframeInvisibleAfter===k)rect=off;
  if(opt.contextTransientAt===k){ctxLost=true;canvas.emit('webglcontextlost',{statusMessage:'fixture lost'});ctxLost=false;canvas.emit('webglcontextrestored');}
  if(opt.childHiddenTransientAt===k){cdoc.hidden=true;cdoc.visibilityState='hidden';cdoc.emit('visibilitychange');cdoc.hidden=false;cdoc.visibilityState='visible';cdoc.emit('visibilitychange');}
 }
 const w=eventTarget({document:doc,innerWidth:1363,innerHeight:936,performance:{now:()=>time,timeOrigin:100000},
  setTimeout(fn,ms){assert.equal(ms,5*60*1000);const id=++nextId;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);},
  requestAnimationFrame(fn){const id=++nextId,k=++rafCount;queueMicrotask(()=>{if(canceled.has(id))return;time+=16.7;
   if(opt.timeoutAt===k){for(const fire of [...timers.values()])fire();return;}
   if(opt.parentHiddenAt===k){doc.hidden=true;doc.visibilityState='hidden';doc.emit('visibilitychange');return;}
   changes(k);const t=opt.stamps?opt.stamps[k-1]:time;fn(t);
  });return id;},cancelAnimationFrame:id=>canceled.add(id)});
 const gl={drawingBufferWidth:1363,drawingBufferHeight:719,isContextLost:()=>ctxLost};
 const api={renderer:{domElement:canvas,getContext:()=>contextAvailable?gl:null,getPixelRatio:()=>1},
  keyTerminalDraw(){draws++;attempt++;time+=108.4;if(opt.drawRejected){childReceipt={attempt,rendererAcknowledged:false,stage:'post-context-visibility',error:'fixture child rejected'};throw Error('fixture child rejected');}
   const proof={serial:++serial,drawMs:108.4,width:1363,height:719,pixelRatio:1,contextOK:true,visibleCanvas:true,elapsed:start,prepLeft:0,gapLeft:0,phase:'running',keyUUID:'fixture-key'};
   if(!opt.staleReceipt)childReceipt={attempt,rendererAcknowledged:true,serial,pre:{contextLost:false},post:{contextLost:false},timing:{photoEnd:time-2,glFinishEnd:time}};
   if(opt.afterDrawLost)ctxLost=true;
   return proof;
  },keyTerminalDrawReceipt:()=>childReceipt,renderWatch:{report(){watchReports++;return{mode:opt.watchMode,first:[{id:1}],recent:[{id:36}],contextLost:ctxLost};}}};
 const observer=QA.createObservedDraw(w,iframe,child,api,{watchMode:opt.watchMode||null});
 return {observer,w,child,canvas,api,get:()=>({draws,rafCount,watchReports,listeners:w.listeners()+child.listeners()+doc.listeners()+cdoc.listeners()+canvas.listeners(),timers:timers.size})};
}
const cases=[
 ['child-hidden-after-raf',{childHiddenAfter:2}],['context-lost-after-raf',{contextLostAfter:2}],['context-unavailable-after-raf',{contextUnavailableAfter:2}],
 ['raf-stamp-nonfinite',{stamps:[NaN,337600]}],['raf-stamp-nonfinite',{stamps:[337580,Infinity]}],['raf-stamp-not-increasing',{stamps:[337580,337580]}],['raf-stamp-not-increasing',{stamps:[337590,337580]}],
 ['observation-interrupted',{contextTransientAt:1}],['observation-interrupted',{childHiddenTransientAt:1}],['canvas-or-iframe-not-visible-after-raf',{canvasInvisibleAfter:2}],['canvas-or-iframe-not-visible-after-raf',{iframeInvisibleAfter:2}],
 ['parent-hidden-during-raf',{parentHiddenAt:1}],['raf-timeout',{timeoutAt:2}],['child-draw-rejected',{drawRejected:true}],['child-draw-receipt-stale-or-missing',{staleReceipt:true}],['parent-hidden-before-draw',{preParentHidden:true}],['child-hidden-before-draw',{preChildHidden:true}],['iframe-not-visible-before-draw',{preInvisible:true}],['context-unavailable-before-draw',{preLost:true}]
];
(async()=>{
 const positive=fixture({watchMode:'state'}),proof=await positive.observer();assert(proof.paintOpportunity&&proof.serial===36&&proof.paintRAF2>proof.paintRAF1);assert.equal(proof.observation.childDraw.rendererAcknowledged,true);assert.equal(positive.get().watchReports,0);const observed=positive.observer.report();assert(observed.lastAttempt.paintGatePassed&&observed.watcher.mode==='state');assert.equal(positive.get().watchReports,1);assert.equal(positive.get().rafCount,2);positive.observer.dispose();assert.equal(positive.get().listeners,0);
 const results=[];
 for(const [code,opt] of cases){const f=fixture(opt);await assert.rejects(()=>f.observer());const report=f.observer.report(),r=report.lastAttempt;assert.equal(r.failureCode,code,JSON.stringify(opt));assert.equal(r.paintGatePassed,false);assert.equal(report.attempts,1);assert.equal(f.get().watchReports,0);assert(f.get().draws<=1&&f.get().rafCount<=2);assert.equal(f.get().timers,0);
  if(code.startsWith('raf-stamp'))assert.equal(r.raf.length,2);if(code==='context-lost-after-raf'){assert.equal(r.rendererProof.serial,36);assert.equal(r.post.context.lost,true);assert.equal(r.childDraw.rendererAcknowledged,true);}if(code==='child-hidden-after-raf')assert.equal(r.post.child.hidden,true);
  if(code==='observation-interrupted')assert(report.events.length>=2&&r.epochEnd>r.epochStart);if(code==='child-draw-rejected')assert.equal(r.childDraw.rendererAcknowledged,false);
  f.observer.dispose();assert.equal(f.get().listeners,0);results.push({code,opt,draws:f.get().draws,raf:f.get().rafCount,failedAttempt:r.attempt,childSerial:r.rendererProof?.serial??null,stamp1:r.raf[0]?.stamp??null,stamp2:r.raf[1]?.stamp??null,contextLost:r.post?.context.lost??null,childHidden:r.post?.child.hidden??null});
 }
 // Real R61 prior successful receipt is retained; mock alternative failure
 // at same next source step demonstrates receipt retention, not causation.
 const f=fixture({contextLostAfter:2,watchMode:'async'}),game={elapsed:start,prepLeft:0,gapLeft:0,phase:'running',keyReady:true,keyTakenBy:null,keyInserted:false,palms:{}},c={C:{game},V:{key:{uuid:'fixture-key'}},keyUUID:'fixture-key',stage:prior.stage||'fixture route',manual:prior.clockAudit.manualSeconds,lastSerial:35,requireDraw:true,draw:f.observer,drawRows:actual?actual.drawAudit.frames.slice():Array.from({length:35},(_,i)=>({serial:i+1})),say(){},wallStarted:performance.now()};
 await assert.rejects(()=>QA.frame(c));const audit=QA.drawAudit(c);assert.equal(audit.count,35);assert.equal(audit.frameFailure.expected.previousSerial,35);assert.equal(audit.frameFailure.expected.elapsed,start);assert.equal(audit.frameFailure.actual.elapsed,start);assert.equal(audit.observer.lastAttempt.rendererProof.serial,36);assert.equal(audit.observer.lastAttempt.failureCode,'context-lost-after-raf');assert.equal(audit.observer.watcher.mode,'async');assert.equal(game.keyTakenBy,null);assert.equal(game.keyInserted,false);assert.equal(f.get().draws,1);assert.equal(f.get().rafCount,2);f.observer.dispose();
 const invalid={...c,draw:async()=>({...proof,serial:37,elapsed:start}),frameFailure:null,lastSerial:35,drawRows:[]};await assert.rejects(()=>QA.frame(invalid),/序号不连续/);assert.equal(invalid.drawRows.length,0);assert.equal(invalid.frameFailure.proof.serial,37);
 // Watch query propagation is exact and explicit; no ordinary default watch.
 const i=qa.indexOf(' const values=new URLSearchParams(w.location.search)'),j=qa.indexOf(' const wait=',i),qselect=new Function('w',qa.slice(i,j)+';return {mode:watchMode,query};');
 for(const [q,mode] of [['',null],['?renderWatch=state','state'],['?renderWatch=async','async'],['?renderWatch=state&renderWatch=state',null],['?renderWatch=async&renderWatch=state',null],['?renderWatch=unknown',null],['?renderProbe=1',null]]){const r=qselect({location:{search:q}});assert.equal(r.mode,mode);assert.equal(r.query.get('renderWatch'),mode);assert.equal(r.query.get('renderProbe'),null);}
 console.log(JSON.stringify({scope:'actual observer code controlled DOM/RAF/GL receipt branches only; no actual GPU or R61 causal attribution',actualPrior:{provided:!!actual,sha:priorSHA,lastSerial:last.serial,lastElapsed:last.elapsed,nextUnaccepted:start,priorClock:prior.clockAudit},positive:{serial:proof.serial,raf:[proof.paintRAF1,proof.paintRAF2]},controlledFailureCases:results,retainedUnaccepted:{previousCount:audit.count,expected:audit.frameFailure.expected,actual:audit.frameFailure.actual,childSerial:audit.observer.lastAttempt.rendererProof.serial,code:audit.observer.lastAttempt.failureCode},watchForwarding:'exact state/async only, omitted/invalid/duplicate absent'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
