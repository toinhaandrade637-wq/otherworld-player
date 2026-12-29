/* V6.1 physical-session contract. Independent from director/track38.
 * Local simulation, not a server-side anti-cheat boundary. The adapter is the
 * trusted actual scene integration, never a UI event or test-fixture answer.
 * A missing certificate, physical sample or geometry witness fails closed. */
(function(G,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(G)G.EP07FormalSessionV39=api;
})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
 const SIDES=['original','mirror'],FACES=['upper','lower'],EPS=1e-6,MAX_STEP=.25,PREP=10;
 const pos=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 const dist=(a,b)=>pos(a)&&pos(b)?Math.hypot(...a.map((x,i)=>x-b[i])):Infinity;
 const validId=s=>typeof s==='string'&&s.length>0;
 const own=(side,id)=>(side==='mirror'?'mirror:':'orig:')+id;
 const ok=(code='ok',extra={})=>({ok:true,code,...extra}),bad=(code,message=code)=>({ok:false,code,message});
 function create({Game,adapter}={}){
  if(typeof Game!=='function'||!adapter||typeof adapter.read!=='function')throw Error('formal session requires actual scene adapter');
  const game=new Game({auto:false,variant:'v3'});
  if(typeof game.beginObservedSubmit!=='function'||typeof game.confirmObservedSubmit!=='function')throw Error('observed transaction state patch required');
  const originals=Game.PLAYERS.map(p=>own('original',p.id)),mirrors=Game.PLAYERS.map(p=>own('mirror',p.id)),allIds=[...originals,...mirrors];
  const ids=new Set(allIds),sideOk=s=>SIDES.includes(s);
  let phase='await_start',fault=null,clockBefore=0,prepElapsed=0,sampleElapsed=0,sampleSerial=null,firstSerial=null,secondSerial=null,frame=-Infinity,snapshotUsable=false,clockStarted=false;
  let motionRoster=null; const boardedJourney=new Map(),usedMotionCrossings=new Set();
  let roster=null,initialFace=new Map(),blueFaces=null,prepPositions=new Map(),lastSnapshot=null,transferSerial=0;
  const keys=new Map(),mirrorKeys=new Map(),transits=new Map(),returns=new Map(),recordedSerials=new Set();
  // Read only committed native-simulation samples; no renderer camera pose.
  function read(){const s=adapter.read();if(!s||!Number.isFinite(s.frame)||s.frame<frame||!Array.isArray(s.actors))return null;return s;}
  function actors(s){return s.actors.filter(a=>a.active!==false);}
  function records(s,count){
   const list=actors(s);if(list.length!==count)return null;
   const map=new Map(),actorRefs=new Set(),rigRefs=new Set();
   for(const a of list){
    if(!ids.has(a.id)||!validId(a.actorUUID)||!validId(a.rigUUID)||!FACES.includes(a.face)||!validId(a.frame)||!pos(a.position)||map.has(a.id)||actorRefs.has(a.actorUUID)||rigRefs.has(a.rigUUID))return null;
    map.set(a.id,a);actorRefs.add(a.actorUUID);rigRefs.add(a.rigUUID);
   }
   const expected=count===6?originals:allIds;
   return expected.every(id=>map.has(id))?map:null;
  }
  function sameRoster(m,subset=allIds){
   return !!roster&&subset.every(id=>{const a=m?.get(id),r=roster.get(id);return a&&r&&a.actorUUID===r.actorUUID&&a.rigUUID===r.rigUUID;});
  }
  function stableFoot(a){return a&&a.supported===true&&a.collisionFree===true;}
  function onFrame(m,place){return !!m&&[...m.values()].every(a=>a.frame===place&&stableFoot(a));}
  function keyRows(s,m){
   if(!Array.isArray(s.keys))return null;
   const trueKeys=s.keys.filter(k=>/^K[1-6]$/.test(k.id));if(trueKeys.length!==6)return null;
   const out=new Map(),uuids=new Set();
   for(const [i,pair] of Game.PAIRS.entries()){
    const key=trueKeys.find(k=>k.id==='K'+(i+1)),owner=own('original',pair[0]);
    if(!key||!validId(key.uuid)||uuids.has(key.uuid)||key.holderId!==owner||key.phase!=='held'||key.actualHandContact!==true||!m.has(owner))return null;
    uuids.add(key.uuid);out.set(key.id,{uuid:key.uuid,holderId:owner});
   }
   // If mirror demonstration objects also exist, they may not alias true keys.
   if(s.keys.some(k=>!/^K[1-6]$/.test(k.id)&&uuids.has(k.uuid)))return null;
   return out;
  }
  function gateProof(g,kind,src,list,before){
   if(!g||g.kind!==kind||!validId(g.serial)||g.sourceFrame!==src||g.destinationFrame!==src||
      g.completed!==true||g.physicalCertified!==true||!Array.isArray(g.crossings))return false;
   if(g.crossings.length!==list.length)return false;
   return list.every(id=>{
    const x=g.crossings.find(q=>q.id===id);
    return x&&x.count===1&&x.fromFace===before.get(id)&&FACES.includes(x.toFace)&&x.toFace!==x.fromFace&&x.continuous===true&&x.actualPlaneCrossing===true;
   });
  }
  function invalidate(code){fault=code;phase='fault';for(const side of [...transits.keys()])returnTransit(side,code);return bad(code);}
  function start(){
   if(phase!=='await_start')return bad('already_started');
   const s=read(),m=s&&records(s,6);if(!onFrame(m,'shore'))return bad('need_six_real_shore_actors');
   roster=new Map([...m].map(([id,a])=>[id,{actorUUID:a.actorUUID,rigUUID:a.rigUUID}]));
   initialFace=new Map([...m].map(([id,a])=>[id,a.face]));lastSnapshot=s;frame=s.frame;snapshotUsable=true;phase='first_water_gate';return ok(phase);
  }
  function prepRest(s,m){
   // Preparation is wall-clock and fixed-stance. The final one second is
   // quiet; both the speech meter and physical actor positions are required.
   if(!onFrame(m,'blue')||!sameRoster(m)||!keyRows(s,m)||[...m.values()].some(a=>dist(a.position,prepPositions.get(a.id))>.03))return false;
   if(prepElapsed>=PREP-1-EPS&&s.voiceActive!==false)return false;
   return true;
  }
  function preflight(s,dt){
   clockBefore+=dt;
   const list=actors(s);
   if(phase==='first_water_gate'){
    const m=records(s,list.length);if(list.length!==6&&list.length!==12)return invalidate('invalid_first_roster');
    if(!sameRoster(m,originals))return invalidate('original_identity_replaced');
    const g=s.gate;
    if(list.length===12&&!roster.has(mirrors[0])){
     // Physical crossing proof is available before mirror activation. The
     // complete flag also requires the eventual dry bank support.
     if(!g||g.kind!=='first'||g.sourceFrame!=='shore'||g.copiedOnce!==true||
       !originals.every(id=>g.crossings?.some(q=>q.id===id&&q.count===1&&q.actualPlaneCrossing===true)))return invalidate('mirrors_before_plane_crossing');
     for(const id of mirrors){const a=m.get(id);roster.set(id,{actorUUID:a.actorUUID,rigUUID:a.rigUUID});}
    }
    if(list.length===12&&!sameRoster(m))return invalidate('mirror_identity_replaced');
    if(roster.has(mirrors[0])&&list.length!==12)return invalidate('mirror_disappeared');
    if(g?.completed===true){
     if(!gateProof(g,'first','shore',originals,initialFace)||!g.copiedOnce||!onFrame(m,'shore')||list.length!==12||!originals.every(id=>m.get(id).face!==initialFace.get(id)))return invalidate('first_gate_not_physical');
     firstSerial=g.serial;phase='board_blue';
    }
    return ok(phase);
   }
   const m=records(s,12);if(!sameRoster(m))return invalidate('roster_identity_changed');
   if(phase==='board_blue'){
    if(onFrame(m,'blue')){
     const blue=s.blueBoarding;if(!blue||blue.physicalCertified!==true||!Array.isArray(blue.ids)||blue.ids.length!==12||!allIds.every(id=>blue.ids.includes(id)))return bad('blue_boarding_path_unproven');
     blueFaces=new Map([...m].map(([id,a])=>[id,a.face]));phase='three_second_sample';
    }
    return ok(phase);
   }
   if(phase==='three_second_sample'){
    if(!onFrame(m,'blue'))return invalidate('sample_off_blue');
    const q=s.sample;
    if(!q||!validId(q.serial)||q.running!==true&&q.complete!==true||q.physicalCertified!==true||q.instructionOnly!==true||q.usesDemoKey!==true||q.visibleTrack!==true){sampleElapsed=0;sampleSerial=null;return bad('sample_unproven');}
    if(dt>MAX_STEP+EPS||!Number.isFinite(q.elapsedSeconds)){sampleElapsed=0;sampleSerial=null;return bad('sample_frame_gap');}
    if(q.serial!==sampleSerial){if(q.elapsedSeconds>MAX_STEP+EPS||q.elapsedSeconds<0)return bad('sample_started_midway');sampleSerial=q.serial;sampleElapsed=0;}
    const d=q.elapsedSeconds-sampleElapsed;
    if(d<0||d>dt+.03){sampleElapsed=0;sampleSerial=null;return bad('sample_discontinuity');}
    sampleElapsed=q.elapsedSeconds;
    if(q.complete===true&&sampleElapsed>=3-EPS){
     if(q.showsWrongReturn!==true||q.noFormalMutation!==true)return invalidate('instructional_sample_missing');
     phase='second_blue_water_gate';
    }
    return ok(phase);
   }
   if(phase==='second_blue_water_gate'){
    const g=s.gate;
    if(g?.kind==='second'&&g.completed===true){
     if(g.serial===firstSerial||!gateProof(g,'second','blue',allIds,blueFaces)||g.copiedOnce!==true||
       !onFrame(m,'blue')||!allIds.every(id=>m.get(id).face!==blueFaces.get(id)))return invalidate('second_gate_not_same_twelve_on_blue');
     secondSerial=g.serial;
     const k=keyRows(s,m);if(!k)return bad('true_key_custody_unproven');
     keys.clear();for(const [id,v] of k)keys.set(id,v);
     prepPositions=new Map([...m].map(([id,a])=>[id,a.position.slice()]));prepElapsed=0;phase='prepare';
    }
    return ok(phase);
   }
   if(phase==='prepare'){
    if(dt>MAX_STEP+EPS||!prepRest(s,m)||!allIds.every(id=>m.get(id).face!==blueFaces.get(id)))return invalidate('preparation_movement_or_signal_failure');
    // Check that even in the step crossing the quiet interval the actual
    // scene reports no speech and the final long cue has really occurred.
    const next=Math.min(PREP,prepElapsed+dt);
    if(next>PREP-1+EPS&&s.voiceActive!==false){return invalidate('preparation_final_second_not_quiet');}
    const k=keyRows(s,m);if([...keys].some(([id,v])=>k.get(id)?.uuid!==v.uuid))return invalidate('key_replaced_during_prepare');
    prepElapsed=next;
    if(prepElapsed>=PREP-EPS){if(s.longCue!==true)return bad('waiting_for_long_cue');phase='running';clockStarted=true; motionRoster=motionCopy(m);}
    return ok(phase);
   }
   return bad('not_preflight');
  }
  function getOwn(side,actorId,s=lastSnapshot){
   if(!sideOk(side)||phase!=='running'||!s||!snapshotUsable)return null;
   const state=game.publicState(),pair=Game.PAIRS[state.station-1],id=own(side,pair[0]);
   if(actorId!==id)return null;const m=records(s,12),a=m?.get(id),w=s.windows?.[side];
   if(!a||!sameRoster(m)||!w||w.station!==state.station||w.visit!==state.visit||w.physicalFace!==a.face||a.frame!=='blue'||!stableFoot(a))return null;
   return {state,pair,id,a,w,m};
  }
  function dockAvailable(side,o){
   return o&&o.state.docked&&!o.state.complete&&!o.state.failed&&o.state.elapsed<o.state.dockEnd&&
     !game.actorState(side).sealed&&game.windowLockRemaining(side)===0&&!game.windowAttemptUsed(side)&&!game.isPending(side)&&!returns.has(side);
  }
  function policy(side,actorId){
   const o=getOwn(side,actorId);if(!o)return {canObserve:false,canSpeak:false,canRecord:false,canSelect:false,canPush:false};
   const idle=dockAvailable(side,o),w=o.w;
   const physicalView=w.view?.atEyepoint===true&&w.view?.aperture===true&&w.view?.physicalPath===true&&w.view?.relay===false;
   const canObserve=!!(idle&&physicalView),canSpeak=!!(idle&&w.audio?.privateConnected===true&&w.audio?.atMic===true&&w.audio?.voiceAllowed===true);
   const canRecord=!!(canSpeak&&w.recording?.atControls===true&&w.recording?.contact===true);
   const canSelect=!!(idle&&w.selector?.actorId===o.id&&w.selector?.contact===true&&w.selector?.atDetent===true);
   const h=w.handoff,detent=w.selector?.actorId===o.id&&w.selector?.atDetent===true&&w.selector?.route===game.actorState(side).selectedRoute,canPush=!!(idle&&detent&&w.bridgeSupported===true&&h?.physicallyCertified===true&&h.senderHeld===true&&h.receiverHeld===true&&h.pushedFully===true&&h.phase==='sender');
   return {canObserve,canSpeak,canRecord,canSelect,canPush};
  }
  function sampleWindow(side,actorId){
   if(!policy(side,actorId).canObserve)return bad('observation_not_physical');
   const o=getOwn(side,actorId); // do not return hidden identity, route or camera feed.
   const visible=(Array.isArray(o.w.view.visible)?o.w.view.visible:[]).filter(v=>typeof v==='string'&&v.length<160&&!/orig:|mirror:|correctRoute|正确(路线|答案)/i.test(v));
   return ok('physical_observation',{visible});
  }
  function communication(actorId,kind,side){
   if(!originals.includes(actorId)&&!mirrors.includes(actorId))return bad('unknown_actor');
   if(!snapshotUsable)return bad('no_fresh_physical_frame');
   if(phase==='prepare')return prepElapsed<PREP-1-EPS?ok('prep_public_voice'):bad('quiet_before_long_cue');
   if(phase!=='running')return bad('not_running');
   if(kind==='private'){
    if(policy(side,actorId).canSpeak)return ok('window_voice');
    if(!sideOk(side))return bad('private_voice_unavailable');
    const st=game.publicState(),pair=Game.PAIRS[st.station-1],w=lastSnapshot?.windows?.[side],m=records(lastSnapshot,12),a=m?.get(actorId),p=w?.audio?.receivers?.[actorId];
    const sender=getOwn(side,own(side,pair[0]));
    return dockAvailable(side,sender)&&[own('original',pair[1]),own('mirror',pair[1])].includes(actorId)&&stableFoot(a)&&p?.physicalConnected===true&&p?.atMic===true&&p?.voiceAllowed===true?ok('window_voice'):bad('private_voice_unavailable');
   }
   if(kind!=='public')return bad('unknown_voice_channel');
   const p=lastSnapshot?.publicPhone?.[actorId],a=records(lastSnapshot,12)?.get(actorId);
   // Public phones work during sailing, physically at the handset. No view
   // or receiver identity is opened to repair a missing sound channel.
   return !game.publicState().docked&&a&&p?.connected===true&&p?.handsetContact===true&&p?.atPhone===true?ok('public_phone'):bad('public_phone_unavailable');
  }
  function select(side,actorId){
   const o=getOwn(side,actorId);if(!o||!policy(side,actorId).canSelect)return bad('selection_not_contact');
   const r=o.w.selector.route;if(!['up','down'].includes(r))return bad('selector_not_at_route');
   const out=game.select(r,o.pair[0],side);
   return out.ok?ok(out.code,{route:r}):bad(out.code,out.message);
  }
  function record(side,actorId){
   const o=getOwn(side,actorId);if(!o)return bad('recording_not_contact');
   const q=o.w.recording?.sample,cs=q?.captureScope;
   const captured=!!(q?.physicalCapture===true&&cs&&cs.actorId===o.id&&cs.side===side&&cs.station===o.state.station&&cs.visit===o.state.visit&&cs.physicalFace===o.a.face&&dockAvailable(side,o));
   if(q?.physicalCapture===true&&!captured)return bad('recording_scope_mismatch');
   if(!captured&&!policy(side,actorId).canRecord)return bad('recording_not_contact');
   if(!q||!validId(q.serial)||!Array.isArray(q.waveform)||!q.waveform.length||!q.waveform.every(Number.isFinite)||!Number.isFinite(q.durationSeconds)||q.durationSeconds<=0||!validId(q.tag))return bad('no_actual_record_sample');
   const rid=[side,o.state.station,o.state.visit,q.serial].join('|');if(recordedSerials.has(rid))return bad('sample_already_recorded');
   // Preserve source label e.g. native voice or mechanism foley; never
   // fabricate a person's voice from arbitrary button input.
   const r=game.record({side,tag:q.tag,waveform:q.waveform.map(x=>Math.max(-1,Math.min(1,x))),durationSeconds:q.durationSeconds,description:q.description||''});
   if(r.ok)recordedSerials.add(rid);
   return r.ok?ok(r.code):bad(r.code,r.message);
  }
  function listen(actorId,station){
   if(phase!=='running'||!snapshotUsable||!Number.isInteger(station)||station<1||station>6||!ids.has(actorId))return bad('no_playback_access');
   const side=actorId.startsWith('orig:')?'original':'mirror',w=snapshotUsable&&lastSnapshot?.playback?.[actorId],m=records(lastSnapshot,12),a=m?.get(actorId);
   // A stored recording belongs to its own named sender/window, not every
   // actor who later enters that physical deck. This also allows Lin to
   // replay his retained S4 knocks at 21:00, with S2's window still sealed.
   if(actorId!==own(side,Game.PAIRS[station-1][0])||!stableFoot(a)||!w||w.station!==station||w.atControls!==true||w.contact!==true||w.connected!==true)return bad('private_playback_contact_required');
   const sample=game.actorState(side).recordings.find(r=>r.station===station)?.sample;
   if(!sample)return bad('no_retained_recording');
   return ok('retained_own_recording',{sample});
  }
  function contact(h,o,side,r){
   if(!h||h.physicallyCertified!==true||o.w.bridgeSupported!==true||h.route!==r||h.senderId!==o.id||
     !validId(h.keyUUID)||!validId(h.cradleUUID)||h.keyId!==(side==='original'?'K':'MK')+o.state.station||h.senderHeld!==true||h.receiverHeld!==true||h.pushedFully!==true||
     ![own('original',o.pair[1]),own('mirror',o.pair[1])].includes(h.receiverId))return false;
   const a=o.m.get(h.receiverId);
   // Actual receiver on selected layer, from physical scene roster; do not
   // infer a person's authenticity from their appearance or hand gesture.
   if(!a||a.face!==(r==='up'?'upper':'lower')||!stableFoot(a))return false;
   if(side==='original'&&(keys.get(h.keyId)?.uuid!==h.keyUUID||keys.get(h.keyId)?.holderId!==o.id))return false;
   if(side==='mirror'&&([...keys.values()].some(k=>k.uuid===h.keyUUID)||
     [...mirrorKeys].some(([id,v])=>id!==h.keyId&&v.uuid===h.keyUUID)||
     mirrorKeys.has(h.keyId)&&(mirrorKeys.get(h.keyId).uuid!==h.keyUUID||mirrorKeys.get(h.keyId).holderId!==o.id)))return false;
   return ['senderPosition','receiverPosition','senderGrip','receiverGrip','senderAnchor','receiverAnchor'].every(k=>pos(h[k]))&&
    dist(h.senderPosition,o.a.position)<.05&&dist(h.receiverPosition,a.position)<.05&&
    dist(h.senderGrip,h.senderAnchor)<=.035&&dist(h.receiverGrip,h.receiverAnchor)<=.035&&
    dist(h.senderPosition,h.senderAnchor)<=1.20&&dist(h.receiverPosition,h.receiverAnchor)<=1.20;
  }
  function push(side,actorId){
   const o=getOwn(side,actorId);if(!o||!policy(side,actorId).canPush)return bad('push_not_physical');
   const w=o.w,h=w.handoff,r=game.actorState(side).selectedRoute;
   if(!r||w.selector.route!==r||!contact(h,o,side,r)||h.phase!=='sender'||h.holderId!==o.id||h.sourceReleased!==false)return bad('source_or_contact_not_verified');
   if(typeof adapter.beginTransfer!=='function'||typeof adapter.requestReturn!=='function')return bad('physical_adapter_unconnected');
   const token='observed-'+(++transferSerial),context={side,station:o.state.station,visit:o.state.visit,route:r,keyId:h.keyId,keyUUID:h.keyUUID,cradleUUID:h.cradleUUID,senderId:h.senderId,receiverId:h.receiverId,token};
   const result=game.beginObservedSubmit({...h,side,station:o.state.station,visit:o.state.visit,route:r,keyHeld:true,custodyToken:token});
   if(!result.ok)return bad(result.code,result.message);
   transits.set(side,{...context,acceptedAt:game.elapsed,sourceFrame:lastSnapshot.frame,lastProgress:0,sawCarrier:false,carrierSamples:0,departAt:o.state.dockEnd});
   if(side==='original')keys.get(h.keyId).holderId='carrier:'+h.cradleUUID;
   else mirrorKeys.set(h.keyId,{uuid:h.keyUUID,holderId:'carrier:'+h.cradleUUID});
   try{
    // Refusal could happen after a partial mechanical stroke. Never assume
    // source custody has been restored; require the same physical return.
    if(adapter.beginTransfer(side,{...context})!==true){returnTransit(side,'native_transfer_refused');return bad('native_transfer_refused');}
   }catch(e){returnTransit(side,'native_transfer_error');return bad('native_transfer_error');}
   return ok('physical_transit_started');
  }
  function returnTransit(side,reason,settled=false){
   const p=transits.get(side);if(!p)return false;transits.delete(side);
   if(!settled)game.cancelPending(side,reason);
   returns.set(side,{...p,reason});
   (side==='original'?keys:mirrorKeys).get(p.keyId).holderId='returning:'+p.cradleUUID;
   try{adapter.requestReturn?.(side,{...p,reason});}catch{}
   return true;
  }
  function progressReturn(side,s){
   const p=returns.get(side),h=s.windows?.[side]?.handoff;
   // A dedicated return witness permits completion after the ship leaves its
   // previous window. Require same original object and actual grip.
   const v=s.returns?.[side]||h;
   if(!p||!v||v.keyUUID!==p.keyUUID||v.holderId!==p.senderId||v.phase!=='sender'||v.actualHandContact!==true)return false;
   (side==='original'?keys:mirrorKeys).get(p.keyId).holderId=p.senderId;returns.delete(side);return true;
  }
  function transferStep(side,s){
   const p=transits.get(side);if(!p)return;
   const st=game.publicState(),w=s.windows?.[side],h=w?.handoff,m=records(s,12);
   if(!st.docked||st.station!==p.station||st.visit!==p.visit||st.elapsed>=p.departAt){returnTransit(side,'dock_closed');return;}
   if(!h||w.station!==p.station||w.visit!==p.visit||h.route!==p.route||h.keyUUID!==p.keyUUID||h.keyId!==p.keyId||h.cradleUUID!==p.cradleUUID||h.senderId!==p.senderId||h.receiverId!==p.receiverId||h.physicallyCertified!==true||w.bridgeSupported!==true||
      h.senderHeld!==true||h.receiverHeld!==true||!Number.isFinite(h.progress)||!stableFoot(m?.get(p.senderId))||!stableFoot(m?.get(p.receiverId))||
      w.selector?.route!==p.route||w.selector?.atDetent!==true||
      dist(h.senderPosition,m?.get(p.senderId)?.position)>=.05||dist(h.receiverPosition,m?.get(p.receiverId)?.position)>=.05||
      dist(h.senderGrip,h.senderAnchor)>.035||dist(h.receiverGrip,h.receiverAnchor)>.035||
      dist(h.senderPosition,h.senderAnchor)>1.20||dist(h.receiverPosition,h.receiverAnchor)>1.20||
      m?.get(p.receiverId)?.face!==(p.route==='up'?'upper':'lower')){
     returnTransit(side,'contact_or_custody_lost');return;
   }
   if(s.frame<=p.sourceFrame||h.progress+EPS<p.lastProgress||h.progress<0||h.progress>1+EPS||h.progress-p.lastProgress>.251){returnTransit(side,'transfer_discontinuity');return;}
   if(h.phase==='carrier'){
    if(h.carrierEngaged!==true||h.sourceReleased!==true||h.continuousMotion!==true||h.holderId!=='carrier:'+p.cradleUUID||h.progress>=1){returnTransit(side,'invalid_carrier');return;}
    p.sawCarrier=true;if(h.progress>p.lastProgress+EPS)p.carrierSamples++;p.lastProgress=h.progress;return;
   }
   if(h.phase==='sender'&&h.progress===0&&!p.sawCarrier)return;
   if(h.phase==='rejected'){
    // Wrong recipient physically contacted the same carrier-held key. Never
    // require or permit handing the true key to a mirror to prove rejection.
    const wrong=p.receiverId!==own(side,Game.PAIRS[p.station-1][1]);
    if(!wrong||!p.sawCarrier||p.carrierSamples<3||h.continuousMotion!==true||h.sourceReleased!==true||h.carrierEngaged!==true||h.receiverCustody!==false||h.actualReceiverKeyContact!==true||h.holderId!=='carrier:'+p.cradleUUID||h.progress<1-EPS){returnTransit(side,'wrong_endpoint_not_observed');return;}
    const result=game.confirmObservedSubmit({side,station:p.station,visit:p.visit,custodyToken:p.token});
    returnTransit(side,result.code,true);return;
   }
   if(h.phase==='receiver'){
    if(p.receiverId!==own(side,Game.PAIRS[p.station-1][1])){returnTransit(side,'wrong_receiver_cannot_hold_key');return;}
    if(!p.sawCarrier||p.carrierSamples<3||h.continuousMotion!==true||h.sourceReleased!==true||h.receiverCustody!==true||h.holderId!==p.receiverId||h.progress<1-EPS||!pos(h.receiverGrip)||!pos(h.receiverAnchor)||dist(h.receiverGrip,h.receiverAnchor)>.035){returnTransit(side,'endpoint_not_observed');return;}
    const result=game.confirmObservedSubmit({side,station:p.station,visit:p.visit,custodyToken:p.token});
    if(!result.ok){returnTransit(side,result.code,true);return;}
    if(side==='original'&&result.code==='accepted'){transits.delete(side);keys.get(p.keyId).holderId=p.receiverId;}
    else if(side==='mirror'&&result.code==='mirror_closed'){
     // Mirror outcome remains private. Selected real original counterpart
     // is the mirror's wrong recipient; the very same mirror key must return.
     if(p.receiverId.startsWith('orig:'))returnTransit(side,'mirror_return',true);
     else{transits.delete(side);mirrorKeys.get(p.keyId).holderId=p.receiverId;}
    }else returnTransit(side,'state_rejected',true);
    return;
   }
   returnTransit(side,'unknown_transfer_phase');
  }

  // Trusted adapter must assemble these from actual continuous native motion,
  // rather than from destination poses or camera frames. Every moving sample
  // is bounded in metres and wall-clock time. A stationary fresh observation
  // needs no motion certificate; a gap never grants a new physical location.
  const motionCopy=m=>new Map([...m].map(([id,a])=>[id,{...a,position:a.position.slice()}]));
  const samePoint=(p,a)=>p&&a&&p.face===a.face&&p.frame===a.frame&&dist(p.position,a.position)<=.015;
  const supportedPoint=p=>p&&pos(p.position)&&FACES.includes(p.face)&&validId(p.frame)&&p.collisionFree===true&&(p.supported===true||p.medium==='water');
  function motionProof(s,m,dt){
   if(!motionRoster)return 'missing_motion_baseline';
   const journeys=[],crossings=[];
   for(const [id,a] of m){
    const old=motionRoster.get(id);if(!old)return 'missing_motion_actor';
    const moved=dist(old.position,a.position)>1e-6||old.face!==a.face||old.frame!==a.frame;
    if(!moved)continue;
    const w=s.motion?.[id],points=w?.samples;
    if(!(dt>0&&dt<=MAX_STEP+EPS)||!w||w.physicallyCertified!==true||
      w.actorUUID!==a.actorUUID||w.rigUUID!==a.rigUUID||w.fromFrame!==frame||w.toFrame!==s.frame||
      !Array.isArray(points)||points.length<2||!samePoint(points[0],old)||!samePoint(points.at(-1),a)||
      !points.every(supportedPoint)||points[0].t!==0||Math.abs(points.at(-1).t-dt)>.001)return 'motion_witness_missing_or_discontinuous';
    let layerChanges=0,frameChanges=0;
    for(let i=1;i<points.length;i++){
     const p=points[i-1],q=points[i],delta=q.t-p.t;
     if(!Number.isFinite(delta)||delta<=0||delta>MAX_STEP+EPS||dist(p.position,q.position)>Math.min(.35,12*delta+.002))return 'motion_sample_jump';
     if(p.face!==q.face)layerChanges++;
     if(p.frame!==q.frame)frameChanges++;
    }
    if(layerChanges){
     const g=w.gateCrossing;
     if(layerChanges!==1||!g||g.physicalCertified!==true||g.actualPlaneCrossing!==true||!validId(g.serial)||!validId(g.gateUUID)||g.id!==id||g.actorUUID!==a.actorUUID||g.fromFace!==old.face||g.toFace!==a.face||g.fromFace===g.toFace)return 'running_face_change_without_native_gate';
     const wet=points.filter(p=>p.medium==='water'&&p.gateUUID===g.gateUUID&&Number.isFinite(p.planeSignedDistance)),k=id+'|gate|'+g.serial;
     if(usedMotionCrossings.has(k)||wet.length<2||!wet.some(p=>p.planeSignedDistance<0)||!wet.some(p=>p.planeSignedDistance>0))return 'running_face_plane_crossing_unproven';
     crossings.push(k);
    }
    if(frameChanges){
     const b=w.frameCrossing;
     if(!b||b.physicallyCertified!==true||!validId(b.serial)||!validId(b.bridgeUUID)||b.actorUUID!==a.actorUUID||b.from!==old.frame||b.to!==a.frame)return 'frame_change_without_supported_bridge';
     const interior=points.slice(1,-1),k=id+'|bridge|'+b.serial;
     if(usedMotionCrossings.has(k)||!interior.some(p=>p.supportKind==='boarding_bridge'&&p.supportUUID===b.bridgeUUID&&p.supported===true))return 'bridge_contact_not_observed';
     crossings.push(k);
     if(old.frame==='blue'&&a.frame==='gangway'&&b.kind==='white_boarding'){
      if(layerChanges||!stableFoot(a)||game.publicState().keysCount!==6||frameChanges!==1||!validId(b.journeySerial))return 'white_boarding_journey_unproven';
      journeys.push([id,{stage:'gangway',serial:b.journeySerial,bridgeUUID:b.bridgeUUID,actorUUID:a.actorUUID,rigUUID:a.rigUUID}]);
     }
     if(a.frame==='white'){
      if(layerChanges||!stableFoot(a)||game.publicState().keysCount!==6||frameChanges!==1||b.kind!=='white_boarding')return 'white_boarding_journey_unproven';
      const j=boardedJourney.get(id);
      if(old.frame==='gangway'){
       if(!j||j.stage!=='gangway'||j.serial!==b.journeySerial||j.bridgeUUID!==b.bridgeUUID||j.actorUUID!==a.actorUUID||j.rigUUID!==a.rigUUID)return 'white_boarding_journey_unproven';
       journeys.push([id,{...j,stage:'white'}]);
      }else if(old.frame==='blue'){
       // A short bridge traversal entirely in one commit may be validated
       // only when its actual intermediate support point is present.
       journeys.push([id,{stage:'white',serial:b.journeySerial||b.serial,bridgeUUID:b.bridgeUUID,actorUUID:a.actorUUID,rigUUID:a.rigUUID}]);
      }else return 'white_boarding_journey_unproven';
     }
    }
    if(a.frame==='white'&&old.frame==='white'&&!boardedJourney.has(id))return 'white_boarding_journey_unproven';
   }
   for(const [id,value] of journeys)boardedJourney.set(id,value);
   for(const [id,a] of m)if(a.frame!=='white'&&a.frame!=='gangway')boardedJourney.delete(id);
   for(const k of crossings)usedMotionCrossings.add(k);
   motionRoster=motionCopy(m);return null;
  }
  function tick(dt){
   if(!Number.isFinite(dt)||dt<0)throw RangeError('nonnegative wall seconds required');
   if(['await_start','fault','complete','failed'].includes(phase))return bad(phase);
   const s=read(),fresh=s&&s.frame>frame;snapshotUsable=!!fresh;
   if(phase!=='running'){
    if(!fresh)return bad('no_fresh_physical_frame');
    lastSnapshot=s;frame=s.frame;return preflight(s,dt);
   }
   // Elapsed formal clock always advances. A stalled renderer cannot grant
   // an imaginary transfer or movement sample.
   if(dt>MAX_STEP+EPS||!fresh)for(const side of [...transits.keys()])returnTransit(side,'missing_observed_frames');
   game.advance(dt);
   if(fresh){
    const m=records(s,12);if(!sameRoster(m))return invalidate('roster_identity_changed');
    const violation=motionProof(s,m,dt);if(violation)return invalidate(violation);
    lastSnapshot=s;frame=s.frame;
    for(const side of [...returns.keys()])progressReturn(side,s);
    if(dt<=MAX_STEP+EPS)for(const side of [...transits.keys()])transferStep(side,s);
   }
   if(game.publicState().complete)phase='complete';
   else if(game.publicState().failed)phase='failed';
   return ok(phase);
  }
  function board(actorId){
   if(phase!=='running'||!originals.includes(actorId)||!snapshotUsable)return bad('only_real_original_or_fresh_contact');
   const m=records(lastSnapshot,12),a=m?.get(actorId),b=lastSnapshot?.boarding?.[actorId],journey=boardedJourney.get(actorId);
   if(!sameRoster(m)||!a||!b||!journey||journey.stage!=='white'||b.journeySerial!==journey.serial||b.bridgeUUID!==journey.bridgeUUID||journey.actorUUID!==a.actorUUID||journey.rigUUID!==a.rigUUID||!stableFoot(a)||a.frame!=='white'||b.physicallyCertified!==true||b.actorUUID!==a.actorUUID||b.rigUUID!==a.rigUUID||b.whiteConnected!==true||b.boardingSupported!==true||b.destinationFrame!=='white'||!pos(b.position)||dist(a.position,b.position)>.05)return bad('physical_boarding_unproven');
   // Verify distinct physical original bodies remain on the white boat;
   // do not count a character who already left it.
   if(game.boarded.some(id=>{const q=m.get('orig:'+id);return q?.frame!=='white'||!stableFoot(q);}))return bad('previous_boarder_not_aboard');
   const r=game.board(actorId,b);
   if(r.ok&&game.publicState().complete)phase='complete';
   return r.ok?ok(r.code):bad(r.code,r.message);
  }
  function publicState(){
   const s=game.publicState();
   return {...s,rulePhase:s.phase,phase,clockStarted,preflightElapsed:clockBefore,prepElapsed,
    sampleElapsed,actorCount:roster?.size||0,fault,formalPhysicallyConnected:phase==='running'||phase==='complete'};
  }
  function actorState(side,actorId){
   const o=getOwn(side,actorId);if(!o)return null;
   const s=game.actorState(side);s.recordings=s.recordings.filter(r=>actorId===own(side,Game.PAIRS[r.station-1][0]));return {...s,policy:policy(side,actorId),returnPending:returns.has(side)};
  }
  return Object.freeze({start,tick,publicState,actorState,policy,sampleWindow,communication,select,record,listen,push,board});
 }
 return {create};
});
