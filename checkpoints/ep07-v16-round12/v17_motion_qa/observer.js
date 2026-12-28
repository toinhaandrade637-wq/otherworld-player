/* Test-only runtime observation. Does not edit packed source or production UI. */
()=>{
 const e=window.ep07,R=e.renderer,C=e.cam,S=e.scene,gl=R.getContext(),canvas=R.domElement;
 let next=null,result=null,error=null,captureCount=0,mainCount=0,reflectCount=0,waterTime=null,tourTime=null,plan=null,sequence=null;
 const oldRender=R.render,oldUpdate=e.water.update,oldCreate=EP07MirrorTour.create,oldAdvance=EP07MirrorTour.advance;
 const V=()=>Array.from(C.position.toArray()),Q=()=>Array.from(C.quaternion.toArray());
 function state(){const U=e.water.sea.material.uniforms,s=e.getState();e.ship.updateWorldMatrix(true,false);
  return {camera:V(),quat:Q(),fov:C.fov,ship:e.ship.position.toArray(),shipQuat:e.ship.quaternion.toArray(),shipMatrix:e.ship.matrixWorld.toArray(),elapsed:s.elapsed,station:s.station,variant:s.variant,solved:s.solved,keys:s.keys?.map(k=>[k.id,k.holder,k.status]),tour:e.mirrorTourState(),waterTime:U.uTime.value,reflectionWeight:U.uReflectionWeight.value,membranePresence:U.uMembranePresence.value,cross:U.uCross.value,eyeSide:U.uEyeSide.value,hasReflection:U.uHasReflection.value,reflectionMatrix:U.uTex.value.toArray(),waterVisible:e.water.sea.visible,reflection:e.water.stats(),native:[canvas.width,canvas.height],dpr:R.getPixelRatio(),viewportRevision:e.getBootStatus().viewportRevision,adaptive:e.getAdaptiveResolutionState?.(),mainCount,reflectCount};}
 function fence(){
  if(!gl.fenceSync||!gl.clientWaitSync){gl.finish();return Promise.resolve({method:'gl.finish'});}
  const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!f)return Promise.reject(Error('no GPU fence available'));gl.flush();
  return new Promise((resolve,reject)=>{const at=performance.now();function poll(){let r;try{if(gl.isContextLost())throw Error('context lost');r=gl.clientWaitSync(f,0,0);if(r===gl.WAIT_FAILED)throw Error('real GPU wait failed');if(r===gl.ALREADY_SIGNALED||r===gl.CONDITION_SATISFIED){gl.deleteSync(f);resolve({method:'fence'});return;}if(performance.now()-at>120000)throw Error('real GPU wait >120s');setTimeout(poll,16);}catch(err){gl.deleteSync(f);reject(err);}}poll();});
 }
 e.water.update=function(t,...args){return oldUpdate.call(this,waterTime===null?t:waterTime,...args)};
 EP07MirrorTour.create=function(...args){plan=oldCreate.apply(this,args);return plan;};
 EP07MirrorTour.advance=function(tour,now){
  if(tourTime===null)return oldAdvance.call(this,tour,now);
  if(tourTime<0||tourTime>tour.plan.total)throw Error('test sample outside actual continuous plan');
  tour.time=tourTime;tour.lastNow=now;return tour.plan.sample(tourTime);
 };
 R.render=function(sc,cam,...args){
  const main=sc===S&&cam===C&&R.getRenderTarget()===null;
  if(sc===S&&R.getRenderTarget()===e.water.target)reflectCount++;
  const started=performance.now(),ret=oldRender.call(this,sc,cam,...args),submitted=performance.now();
  if(!main)return ret;mainCount++;
  if(!next)return ret;
  const job=next;next=null;captureCount++;const meta=state();meta.started=started;meta.submitted=submitted;meta.event=job.event||null;meta.label=job.label;meta.captureIndex=captureCount;
  try{
   // For input latency don't force a readback before fence or presentation.
   // For visual sequence, capture exactly this native drawing buffer before discard.
   meta.img=job.readback?canvas.toDataURL('image/png'):null;meta.readbackEnd=performance.now();
   const completed=fence().then(info=>{meta.fenceMethod=info.method;meta.gpuComplete=performance.now();});
   if(sequence){
    sequence.remaining--;sequence.frames.push(meta);sequence.fences.push(completed);
    completed.catch(err=>{e.pauseRender=true;error=err.message;});
    if(sequence.remaining>0){next={label:'native-live-'+(sequence.frames.length),readback:true};return ret;}
   }
   e.pauseRender=true; // Uninstrumented next draw is not allowed to replace this presented frame.
   (sequence?Promise.all(sequence.fences):completed).then(async ()=>{
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     if(gl.isContextLost())throw Error('context lost before presentation opportunity');
     meta.doubleRAF=performance.now();meta.after2RAF={native:[canvas.width,canvas.height],viewportRevision:e.getBootStatus().viewportRevision};
     if(meta.after2RAF.viewportRevision!==meta.viewportRevision||meta.after2RAF.native.some((v,i)=>v!==meta.native[i]))throw Error('viewport changed before sampled presentation opportunity');
     if(!sequence)result=meta;
     else{result=sequence.frames;sequence=null;}
   }).catch(err=>error=err.message);
  }catch(err){e.pauseRender=true;error=err.message;}
  return ret;
 };
 function prep(label,readback){
  if(next||sequence)throw Error('another QA frame pending');if(error)throw Error(error);
  e.pauseRender=true;result=null;const job={label,readback};return job;
 }
 function sample(label,opt={}){
  const job=prep(label,opt.readback!==false);waterTime=opt.waterTime??null;tourTime=opt.tourTime??null;next=job;
  e.pauseRender=false; // one native actual frame; observer pauses synchronously after submission.
 }
 function live(count){
  if(!Number.isInteger(count)||count<2||count>6)throw Error('2–6 actual adjacent live frames required');
  const job=prep('native-live-0',true);waterTime=null;tourTime=null;sequence={remaining:count,frames:[],fences:[]};next=job;e.pauseRender=false;
 }
 function input(kind){
  const job=prep(kind,false);waterTime=null;tourTime=null;
  const fn=ev=>{
   if(kind==='pointermove'&&ev.buttons!==1)return;
   canvas.removeEventListener(kind,fn);job.event={trusted:ev.isTrusted,type:ev.type,eventTimestamp:ev.timeStamp,observed:performance.now(),camera:V(),quat:Q(),buttons:ev.buttons,deltaY:ev.deltaY??null};
   next=job;e.pauseRender=false; // only real trusted DOM event arms the next draw
  };canvas.addEventListener(kind,fn);
 }
 function crossing(){
  if(!plan?.ok)throw Error('actual native mirror plan not created');let lo=plan.approach,hi=plan.total;
  const sgn=Math.sign(plan.sample(lo).position.y);if(!sgn)throw Error('unexpected zero start');
  for(let i=0;i<54;i++){const mid=(lo+hi)/2;if(Math.sign(plan.sample(mid).position.y)===sgn)lo=mid;else hi=mid;}
  return {approach:plan.approach,duration:plan.total,crossTime:(lo+hi)/2,reverse:plan.reverse,start:plan.sample(0).position.toArray(),end:plan.sample(plan.total).position.toArray()};
 }
 window.motionQA={state,sample,live,input,crossing,get result(){return result},get error(){return error},restore(){e.pauseRender=true;R.render=oldRender;e.water.update=oldUpdate;EP07MirrorTour.create=oldCreate;EP07MirrorTour.advance=oldAdvance;}};
 return state();
}
