'use strict';
const assert=require('node:assert/strict'),Game=require('./src/state.js'),Session=require('./src/formal-session-v39.js');
const originals=Game.PLAYERS.map(p=>'orig:'+p.id),mirrors=Game.PLAYERS.map(p=>'mirror:'+p.id),all=[...originals,...mirrors];
const row=(id,i,face='upper',frame='shore')=>({id,actorUUID:'actor:'+id,rigUUID:'rig:'+id,face,frame,position:[i*2,face==='upper'?1.25:-2.45,0],supported:true,collisionFree:true,active:true});
const trueKeys=()=>Game.PAIRS.map((p,i)=>({id:'K'+(i+1),uuid:'real-key:'+i,holderId:'orig:'+p[0],phase:'held',actualHandContact:true}));
const crossing=(list,old)=>list.map(id=>({id,count:1,fromFace:old.get(id),toFace:old.get(id)==='upper'?'lower':'upper',continuous:true,actualPlaneCrossing:true}));
const sideId=(s,p)=>(s==='mirror'?'mirror:':'orig:')+p;
function fixture(){
 const s={frame:0,actors:originals.map((id,i)=>row(id,i,id==='orig:aye'?'lower':'upper')),windows:{},publicPhone:{},returns:{},boarding:{},voiceActive:false,longCue:false};
 let begin=[],ret=[];
 const adapter={read:()=>s,beginTransfer(side,ctx){begin.push(ctx);return adapter.allowBegin!==false},requestReturn(side,ctx){ret.push(ctx);return true}};
 const sess=Session.create({Game,adapter}),tick=(dt=.1)=>{s.frame++;return sess.tick(dt)};
 function first(){
  assert.equal(sess.start().ok,true);
  const old=new Map(s.actors.map(a=>[a.id,a.face]));
  s.actors.forEach(a=>{a.face=a.face==='upper'?'lower':'upper';a.position[1]=a.face==='upper'?1.25:-2.45});
  s.actors.push(...mirrors.map((id,i)=>row(id,i+6,id==='mirror:aye'?'lower':'upper')));
  s.gate={kind:'first',serial:'first',sourceFrame:'shore',destinationFrame:'shore',completed:true,physicalCertified:true,copiedOnce:true,crossings:crossing(originals,old)};
  assert.equal(tick().ok,true);assert.equal(sess.publicState().phase,'board_blue');
 }
 function blue(){
  for(const a of s.actors)a.frame='blue';s.blueBoarding={physicalCertified:true,ids:all.slice()};
  assert.equal(tick().ok,true);assert.equal(sess.publicState().phase,'three_second_sample');
 }
 function sample(){
  for(let i=0;i<=30;i++){s.sample={serial:'lesson',running:i<30,complete:i===30,elapsedSeconds:i/10,physicalCertified:true,instructionOnly:true,usesDemoKey:true,visibleTrack:true,showsWrongReturn:true,noFormalMutation:true};assert.equal(tick().ok,true)}
  assert.equal(sess.publicState().phase,'second_blue_water_gate');
 }
 function second(){
  const old=new Map(s.actors.map(a=>[a.id,a.face]));
  for(const a of s.actors){a.face=a.face==='upper'?'lower':'upper';a.position[1]=a.face==='upper'?1.25:-2.45}
  s.gate={kind:'second',serial:'second',sourceFrame:'blue',destinationFrame:'blue',completed:true,physicalCertified:true,copiedOnce:true,crossings:crossing(all,old)};
  s.keys=trueKeys();assert.equal(tick().ok,true);assert.equal(sess.publicState().phase,'prepare');
 }
 function prep(){
  for(let i=0;i<100;i++){s.longCue=i===99;s.voiceActive=false;assert.equal(tick(.1).ok,true)}
  assert.equal(sess.publicState().phase,'running');assert.equal(sess.publicState().elapsed,0);assert.equal(sess.publicState().keysCount,0);
 }
 function boot(){first();blue();sample();second();prep();return f}
 let motionSerial=0;
 function walkTo(a,{face=a.face,frame=a.frame,position=a.position.slice(),journeySerial=null}={}){
  const start=a.position.slice(),distance=Math.hypot(...position.map((v,i)=>v-start[i]));
  const n=Math.max(1,Math.ceil(distance/.18));
  for(let k=1;k<=n;k++){
   const before={face:a.face,frame:a.frame,position:a.position.slice()};
   const after={face:k===n?face:a.face,frame:k===n?frame:a.frame,position:start.map((v,i)=>v+(position[i]-v)*k/n)};
   const changedFace=before.face!==after.face,changedFrame=before.frame!==after.frame,dt=.05;
   const sample=(x,t)=>({...x,position:x.position.slice(),t,supported:true,collisionFree:true,medium:changedFace?'water':'ground',supportKind:changedFrame?'boarding_bridge':'deck'});
   const serial='synthetic-motion-'+(++motionSerial),w={physicallyCertified:true,actorUUID:a.actorUUID,rigUUID:a.rigUUID,fromFrame:s.frame,toFrame:s.frame+1,samples:[sample(before,0),sample(after,dt)]};
   if(changedFace){Object.assign(w.samples[0],{gateUUID:'fixture-gate',planeSignedDistance:-.05});Object.assign(w.samples[1],{gateUUID:'fixture-gate',planeSignedDistance:.05});}
   if(changedFrame){w.samples.splice(1,0,{...sample(before,dt/2),position:before.position.map((v,i)=>(v+after.position[i])/2),supportKind:'boarding_bridge',supportUUID:'fixture-bridge'});}
   if(changedFace)w.gateCrossing={physicalCertified:true,actualPlaneCrossing:true,serial,gateUUID:'fixture-gate',id:a.id,actorUUID:a.actorUUID,fromFace:before.face,toFace:after.face};
   if(changedFrame)w.frameCrossing={physicallyCertified:true,serial,bridgeUUID:'fixture-bridge',actorUUID:a.actorUUID,kind:'white_boarding',journeySerial,from:before.frame,to:after.frame};
   Object.assign(a,after);s.motion={[a.id]:w};assert(tick(dt).ok);s.motion={};
   if(frame==='white'&&changedFrame)a.fixtureJourney={serial:journeySerial||serial,bridgeUUID:'fixture-bridge'};
  }
  return a;
 }
 function window(side='original',route='down',receiver='original'){
  const st=sess.publicState(),p=Game.PAIRS[st.station-1],sid=sideId(side,p[0]),rid=sideId(receiver,p[1]);
  const a=s.actors.find(a=>a.id===sid),b=s.actors.find(a=>a.id===rid);
  const face=route==='up'?'upper':'lower';if(b.face!==face)walkTo(b,{face,position:[b.position[0],face==='upper'?1.25:-2.45,b.position[2]]});
  const sg=a.position.slice(),rg=b.position.slice();sg[1]+=.7;rg[1]+=.7;
  const h={keyId:(side==='original'?'K':'MK')+st.station,keyUUID:side==='original'?'real-key:'+(st.station-1):'mirror-key:'+(st.station-1),cradleUUID:'cradle:'+side,senderId:sid,receiverId:rid,route,senderPosition:a.position.slice(),receiverPosition:b.position.slice(),senderGrip:sg,receiverGrip:rg,senderAnchor:sg.slice(),receiverAnchor:rg.slice(),senderHeld:true,receiverHeld:true,pushedFully:true,physicallyCertified:true,phase:'sender',progress:0,holderId:sid,sourceReleased:false};
  s.windows[side]={station:st.station,visit:st.visit,physicalFace:a.face,bridgeSupported:true,selector:{route,actorId:sid,contact:true,atDetent:true},view:{atEyepoint:true,aperture:true,physicalPath:true,relay:false,visible:['真实栏杆']},audio:{privateConnected:true,atMic:true,voiceAllowed:true,receivers:{[rid]:{physicalConnected:true,atMic:true,voiceAllowed:true}}},recording:{atControls:true,contact:true,sample:{serial:'recA',tag:'拟音，不是原声',waveform:[0,1,0],durationSeconds:1}},handoff:h};
  tick(0);return {sid,rid,h,w:s.windows[side]}
 }
 function carrier(h,p=.25){h.phase='carrier';h.holderId='carrier:'+h.cradleUUID;h.sourceReleased=true;h.carrierEngaged=true;h.continuousMotion=true;h.progress=p;return tick(.1)}
 function arrive(h){const wrong=h.senderId.startsWith('orig:')!==h.receiverId.startsWith('orig:');h.phase=wrong?'rejected':'receiver';h.holderId=wrong?'carrier:'+h.cradleUUID:h.receiverId;h.receiverCustody=!wrong;h.actualReceiverKeyContact=true;h.carrierEngaged=wrong;h.sourceReleased=true;h.continuousMotion=true;h.progress=1;return tick(.1)}
 function carry(h){for(const p of [.2,.4,.6,.8])carrier(h,p)}
 function returned(side,h){s.returns[side]={keyUUID:h.keyUUID,holderId:h.senderId,phase:'sender',actualHandContact:true};return tick(.1)}
 const f={s,adapter,sess,tick,first,blue,sample,second,prep,boot,window,carrier,carry,arrive,returned,begin,ret,walkTo};return f;
}
let count=0;function test(name,fn){fn();console.log('PASS',name);count++}
test('6 originals required, no fake score before gates',()=>{const f=fixture();assert.equal(f.sess.publicState().keysCount,0);f.s.actors.push(row('mirror:aye',9));assert.equal(f.sess.start().ok,false)});
test('mirrors cannot appear before native plane witness',()=>{const f=fixture();f.sess.start();f.s.actors.push(...mirrors.map((x,i)=>row(x,i+6)));assert.equal(f.tick().code,'mirrors_before_plane_crossing')});
test('blue boarding needs same 12 and actual shore→blue paths',()=>{const f=fixture();f.first();f.s.actors.forEach(a=>a.frame='blue');assert.equal(f.tick().code,'blue_boarding_path_unproven');f.s.actors[0].actorUUID='substitute';assert.equal(f.tick().code,'roster_identity_changed')});
test('sample cannot be jumped to complete or use formal key',()=>{const f=fixture();f.first();f.blue();f.s.sample={serial:'x',elapsedSeconds:3,complete:true,physicalCertified:true,instructionOnly:true,usesDemoKey:true,visibleTrack:true};assert.equal(f.tick().code,'sample_started_midway');f.s.sample.usesDemoKey=false;assert.equal(f.tick().code,'sample_unproven')});
test('second gate is physically on blue not another shore cut',()=>{const f=fixture();f.first();f.blue();f.sample();let old=new Map(f.s.actors.map(a=>[a.id,a.face]));f.s.gate={kind:'second',serial:'bad',sourceFrame:'shore',destinationFrame:'shore',completed:true,physicalCertified:true,copiedOnce:true,crossings:crossing(all,old)};assert.equal(f.tick().code,'second_gate_not_same_twelve_on_blue')});
test('second gate cannot use duplicated or swapped rig UUIDs',()=>{const f=fixture();f.first();f.blue();f.sample();f.s.actors[0].rigUUID=f.s.actors[1].rigUUID;assert.equal(f.tick().code,'roster_identity_changed')});
test('first & second water, sample and 10s preflight do not advance main clock',()=>{const f=fixture().boot();assert.equal(f.sess.publicState().actorCount,12);assert.equal(f.sess.publicState().clockStarted,true);assert.equal(f.sess.publicState().elapsed,0);assert.equal(f.sess.publicState().keysCount,0)});
test('preparation enforces fixed feet and final silence',()=>{let f=fixture();f.first();f.blue();f.sample();f.second();f.s.actors[0].position[0]+=.1;assert.equal(f.tick().code,'preparation_movement_or_signal_failure');f=fixture();f.first();f.blue();f.sample();f.second();for(let i=0;i<90;i++)assert(f.tick(.1).ok);f.s.voiceActive=true;assert.equal(f.tick(.1).ok,false)});
test('preparation blocks replaced original key UUID',()=>{const f=fixture();f.first();f.blue();f.sample();f.second();f.s.keys[0].uuid='replacement';assert.equal(f.tick().code,'key_replaced_during_prepare')});
test('virtual relay does not certify physical observation; private voice contact separate',()=>{const f=fixture().boot(),{sid,rid,w}=f.window();w.view.relay=true;f.tick(0);assert.equal(f.sess.sampleWindow('original',sid).ok,false);assert.equal(f.sess.communication(sid,'private','original').ok,true);assert.equal(f.sess.communication(rid,'private','original').ok,true);w.view.relay=false;f.tick(0);assert.deepEqual(f.sess.sampleWindow('original',sid).visible,['真实栏杆']);assert(!('correctRoute' in f.sess.actorState('original',sid)));assert.equal(f.sess.actorState('mirror',sid),null)});
test('recording needs controls/contact and one serial per physical sample',()=>{const f=fixture().boot(),{sid,w}=f.window();w.recording.contact=false;f.tick(0);assert.equal(f.sess.record('original',sid).ok,false);w.recording.contact=true;f.tick(0);assert.equal(f.sess.record('original',sid).ok,true);assert.equal(f.sess.record('original',sid).code,'sample_already_recorded')});
test('wrong actor, wrong key, no select, contact lost cannot consume attempt',()=>{const f=fixture().boot(),{sid,h,w}=f.window();assert.equal(f.sess.push('original',sid).ok,false);assert.equal(f.sess.select('original','orig:aye').ok,false);assert(f.sess.select('original',sid).ok);h.keyUUID='replacement';f.tick(0);assert.equal(f.sess.push('original',sid).ok,false);h.keyUUID='real-key:0';h.receiverGrip[0]+=.1;f.tick(0);assert.equal(f.sess.push('original',sid).ok,false);assert.equal(f.sess.actorState('original',sid).attemptUsed,false)});
test('adapter refused means no score and no attempt',()=>{const f=fixture().boot(),{sid}=f.window();f.sess.select('original',sid);f.adapter.allowBegin=false;assert.equal(f.sess.push('original',sid).code,'native_transfer_refused');assert.equal(f.sess.actorState('original',sid).attemptUsed,false);assert.equal(f.sess.actorState('original',sid).returnPending,true)});
test('elapsed time alone does not settle observed transit',()=>{const f=fixture().boot(),{sid,h}=f.window();f.sess.select('original',sid);assert(f.sess.push('original',sid).ok);f.carrier(h,.1);for(let i=0;i<60;i++)f.tick(.1);assert.equal(f.sess.publicState().keysCount,0);assert.equal(f.sess.actorState('original',sid).pending,true);assert.equal(f.sess.actorState('original',sid).attemptUsed,false)});
test('physical carrier and receipt are both mandatory; one successful transaction only',()=>{const f=fixture().boot(),{sid,h}=f.window();f.sess.select('original',sid);assert(f.sess.push('original',sid).ok);f.carry(h);assert.equal(f.sess.publicState().keysCount,0);f.arrive(h);assert.equal(f.sess.publicState().keysCount,1);assert.equal(f.sess.push('original',sid).ok,false);assert.equal(f.sess.actorState('original',sid).attemptUsed,true)});
test('receipt jump without prior real carrier is rejected and returned',()=>{const f=fixture().boot(),{sid,h}=f.window();f.sess.select('original',sid);assert(f.sess.push('original',sid).ok);f.arrive(h);assert.equal(f.sess.publicState().keysCount,0);assert.equal(f.ret.at(-1).reason,'transfer_discontinuity');assert.equal(f.sess.actorState('original',sid).returnPending,true);f.returned('original',h);assert.equal(f.sess.actorState('original',sid).returnPending,false)});
test('wrong physical recipient locks 90s, deletes only latest own recording',()=>{const f=fixture().boot(),{sid,h,w}=f.window('original','up','mirror');assert(f.sess.record('original',sid).ok);w.recording.sample={...w.recording.sample,serial:'recB',tag:'末段'};f.tick(0);assert(f.sess.record('original',sid).ok);assert(f.sess.select('original',sid).ok);assert(f.sess.push('original',sid).ok);f.carry(h);f.arrive(h);const a=f.sess.actorState('original',sid);assert.equal(f.sess.publicState().keysCount,0);assert.equal(a.lockRemaining,90);assert(a.attemptUsed);assert.equal(a.recordings.find(r=>r.station===1).sample.segments.length,1);assert.equal(a.recordings.find(r=>r.station===1).sample.segments[0].tag,'拟音，不是原声');assert(a.returnPending);f.returned('original',h);assert.equal(f.sess.select('original',sid).ok,false)});
test('mirror cannot steal original UUID or score',()=>{const f=fixture().boot(),{sid,h}=f.window('mirror','up','mirror');f.sess.select('mirror',sid);h.keyUUID='real-key:0';f.tick(0);assert.equal(f.sess.push('mirror',sid).ok,false);h.keyUUID='mirror-key:0';f.tick(0);assert(f.sess.push('mirror',sid).ok);f.carry(h);f.arrive(h);assert.equal(f.sess.publicState().keysCount,0);assert.equal(f.sess.actorState('mirror',sid).attemptUsed,true)});
test('hard 30s boundary rejects physical receipt that arrives exactly at departure',()=>{const f=fixture().boot();f.tick(29.4);const {sid,h}=f.window();assert(f.sess.select('original',sid).ok);assert(f.sess.push('original',sid).ok);f.carry(h);assert.equal(f.sess.publicState().elapsed,29.8);h.phase='receiver';h.holderId=h.receiverId;h.receiverCustody=true;h.progress=1;f.tick(.2);assert.equal(f.sess.publicState().elapsed,30);assert.equal(f.sess.publicState().keysCount,0);assert.equal(f.ret.at(-1).reason,'dock_closed')});
test('receipt strictly before 30 seconds can succeed',()=>{const f=fixture().boot();f.tick(29.4);const {sid,h}=f.window();f.sess.select('original',sid);assert(f.sess.push('original',sid).ok);f.carry(h);f.arrive(h);assert.equal(f.sess.publicState().elapsed,29.9);assert.equal(f.sess.publicState().keysCount,1)});
test('stale wall frame spends game clock but cannot move key',()=>{const f=fixture().boot(),{sid,h}=f.window();f.sess.select('original',sid);assert(f.sess.push('original',sid).ok);f.carrier(h,.1);f.sess.tick(1);assert.equal(f.sess.publicState().elapsed,1.1);assert.equal(f.sess.publicState().keysCount,0);assert.equal(f.ret.at(-1).reason,'missing_observed_frames');assert.equal(f.sess.push('original',sid).ok,false)});
test('contact loss during transfer returns without consuming attempt',()=>{const f=fixture().boot(),{sid,h}=f.window();f.sess.select('original',sid);assert(f.sess.push('original',sid).ok);f.carrier(h,.2);h.receiverHeld=false;f.tick(.1);assert.equal(f.sess.actorState('original',sid).attemptUsed,false);assert.equal(f.ret.at(-1).reason,'contact_or_custody_lost')});
test('public phone only sailing and actual handset, not visual opening',()=>{const f=fixture().boot(),{sid}=f.window();f.s.publicPhone[sid]={connected:true,handsetContact:true,atPhone:true};f.tick(0);assert.equal(f.sess.communication(sid,'public').ok,false);f.tick(30);assert.equal(f.sess.communication(sid,'public').ok,true);assert.equal(f.sess.communication(sid,'private','original').ok,false)});
test('known authored replay still separate; physical pending cannot auto resolve in engine',()=>{const a=new Game({auto:true,variant:'v3'});a.seek(1782,{replay:true});assert.equal(a.currentState().keysCount,6);assert.equal(a.currentState().complete,true);assert.equal(a.beginObservedSubmit({custodyToken:'fake'}).ok,false);assert.equal(Session.create({Game,adapter:{read:()=>({frame:0,actors:[]})}}).publicState().keysCount,0)});
test('formal terminal cannot board without six physical keys, nor mirror',()=>{const f=fixture().boot();assert.equal(f.sess.board('mirror:lin').ok,false);assert.equal(f.sess.board('orig:lin').ok,false)});
test('forward skip of carrier sample cannot certify whole rail',()=>{const f=fixture().boot(),{sid,h}=f.window();f.sess.select('original',sid);assert(f.sess.push('original',sid).ok);f.carrier(h,.8);assert.equal(f.ret.at(-1).reason,'transfer_discontinuity');assert.equal(f.sess.publicState().keysCount,0)});
test('09:21 wrong fourth window, 21:00 retained same-person playback, sealed S2',()=>{const f=fixture().boot();
 const at=t=>f.tick(t-f.sess.publicState().elapsed);
 at(180);let a=f.window('original','up','original');f.sess.select('original',a.sid);assert(f.sess.push('original',a.sid).ok);f.carry(a.h);f.arrive(a.h);
 at(540);a=f.window('original','up','mirror');a.w.recording.sample={serial:'knocks',tag:'两下敲击',waveform:[0,1,0,1,0],durationSeconds:1.2};f.tick(0);assert(f.sess.record('original',a.sid).ok);a.w.recording.sample={serial:'tail',tag:'末段',waveform:[0,.1],durationSeconds:.3};f.tick(0);assert(f.sess.record('original',a.sid).ok);
 at(560.5);f.sess.select('original',a.sid);assert(f.sess.push('original',a.sid).ok);f.carry(a.h);f.arrive(a.h);assert.equal(f.sess.publicState().elapsed,561);assert.equal(f.sess.actorState('original',a.sid).lockRemaining,90);f.returned('original',a.h);
 at(651);assert.equal(f.sess.publicState().docked,false);assert.equal(f.sess.push('original',a.sid).ok,false);
 at(1260);const s2=f.window('original','up','original');assert.equal(f.sess.actorState('original',s2.sid).sealed,true);assert.equal(f.sess.select('original',s2.sid).ok,false);
 f.s.playback={'orig:lin':{station:4,atControls:true,contact:true,connected:true},'orig:zhou':{station:4,atControls:true,contact:true,connected:true}};
 f.tick(0);const replay=f.sess.listen('orig:lin',4);assert(replay.ok);assert.equal(replay.sample.segments.length,1);assert.equal(replay.sample.segments[0].tag,'两下敲击');assert.equal(f.sess.listen('orig:zhou',4).ok,false);
});
test('synthetic contract integration: six individually witnessed keys, then same originals physically aboard',()=>{const f=fixture().boot();
 const at=t=>f.tick(t-f.sess.publicState().elapsed);
 for(const [t,r] of [[180,'up'],[360,'down'],[720,'down'],[900,'down'],[1080,'down'],[1620,'up']]){
  at(t);const a=f.window('original',r,'original');assert(f.sess.select('original',a.sid).ok);assert(f.sess.push('original',a.sid).ok);f.carry(a.h);f.arrive(a.h);
 }
 assert.equal(f.sess.publicState().keysCount,6);assert.equal(f.sess.publicState().complete,false);at(1684);
 function onWhite(id){const a=f.s.actors.find(q=>q.id===id);f.walkTo(a,{frame:'white',position:[a.position[0],a.position[1],.1]});
  f.s.boarding[id]={physicallyCertified:true,journeySerial:a.fixtureJourney.serial,bridgeUUID:a.fixtureJourney.bridgeUUID,actorUUID:a.actorUUID,rigUUID:a.rigUUID,whiteConnected:true,boardingSupported:true,destinationFrame:'white',position:a.position.slice(),previousPosition:[a.position[0],a.position[1],-.1],boardingAnchor:[a.position[0],a.position[1],0],crossingNormal:[0,0,1]};
  f.tick(0);return a;
 }
 const order=['orig:lin','orig:cheng','orig:ji','orig:zhou','orig:aye','orig:chen'];
 onWhite(order[0]);assert(f.sess.board(order[0]).ok);assert.equal(f.sess.publicState().complete,false);
 const first=f.s.actors.find(a=>a.id===order[0]);f.walkTo(first,{frame:'blue',position:[first.position[0],first.position[1],0]});onWhite(order[1]);assert.equal(f.sess.board(order[1]).code,'previous_boarder_not_aboard');onWhite(order[0]);f.tick(0);assert(f.sess.board(order[1]).ok);
 for(const id of order.slice(2,-1)){onWhite(id);assert(f.sess.board(id).ok)}
 assert.equal(f.sess.publicState().boardedCount,5);assert.equal(f.sess.publicState().complete,false);
 at(1799.85);onWhite(order.at(-1));assert(f.sess.board(order.at(-1)).ok);assert.equal(f.sess.publicState().complete,true);assert.equal(f.sess.publicState().elapsed,1799.9);
});
test('synthetic six-key fixture still rejects boarding at exactly 30:00',()=>{const f=fixture().boot();const at=t=>f.tick(t-f.sess.publicState().elapsed);for(const [t,r] of [[0,'down'],[180,'up'],[360,'down'],[540,'down'],[720,'down'],[900,'down']]){at(t);const a=f.window('original',r,'original');f.sess.select('original',a.sid);assert(f.sess.push('original',a.sid).ok);f.carry(a.h);f.arrive(a.h)}at(1800);assert.equal(f.sess.publicState().failed,true);assert.equal(f.sess.board('orig:lin').ok,false)});
test('native actor moved but stale hand flags cannot certify ongoing transfer',()=>{const f=fixture().boot(),{sid,h}=f.window();f.sess.select('original',sid);assert(f.sess.push('original',sid).ok);f.carrier(h,.2);f.s.actors.find(a=>a.id===h.receiverId).position[0]+=.2;f.tick(.1);assert.equal(f.ret.at(-1).reason,'motion_witness_missing_or_discontinuous');assert.equal(f.sess.publicState().keysCount,0)});
test('changing physical selector mid-carrier invalidates same transfer',()=>{const f=fixture().boot(),{sid,h,w}=f.window();f.sess.select('original',sid);assert(f.sess.push('original',sid).ok);f.carrier(h,.2);w.selector.route='up';f.tick(.1);assert.equal(f.ret.at(-1).reason,'contact_or_custody_lost')});
test('same UUID cannot jump into a different face or hundreds of metres without witness',()=>{const f=fixture().boot(),a=f.s.actors[0];a.face=a.face==='upper'?'lower':'upper';a.position=[123,456,789];assert.equal(f.tick(.1).code,'motion_witness_missing_or_discontinuous');assert.equal(f.sess.publicState().phase,'fault')});
test('same support flags and destination certificate cannot jump onto white',()=>{const f=fixture().boot(),a=f.s.actors[0];a.frame='white';f.s.boarding[a.id]={physicallyCertified:true,actorUUID:a.actorUUID,rigUUID:a.rigUUID,whiteConnected:true,boardingSupported:true,destinationFrame:'white',position:a.position.slice()};assert.equal(f.tick(.05).code,'motion_witness_missing_or_discontinuous');assert.equal(f.sess.board(a.id).ok,false)});
test('same original receiver on a different physical face accepts by identity, not scripted route',()=>{const f=fixture().boot(),{sid,h}=f.window('original','up','original');assert(f.sess.select('original',sid).ok);assert(f.sess.push('original',sid).ok);f.carry(h);f.arrive(h);assert.equal(f.sess.publicState().keysCount,1)});
test('mirror occupying scripted correct route still wrong; same key returned and 90s locked',()=>{const f=fixture().boot(),{sid,h}=f.window('original','down','mirror');assert(f.sess.select('original',sid).ok);assert(f.sess.push('original',sid).ok);f.carry(h);f.arrive(h);assert.equal(f.sess.publicState().keysCount,0);assert.equal(f.sess.actorState('original',sid).lockRemaining,90);assert.equal(f.ret.at(-1).keyUUID,'real-key:0');f.returned('original',h)});
test('mirror route validity also follows actual named identity, never true key score',()=>{const f=fixture().boot(),{sid,h}=f.window('mirror','up','original');assert(f.sess.select('mirror',sid).ok);assert(f.sess.push('mirror',sid).ok);f.carry(h);f.arrive(h);assert.equal(f.sess.publicState().keysCount,0);assert.equal(f.sess.actorState('mirror',sid).lockRemaining,90);assert.equal(f.ret.at(-1).keyUUID,'mirror-key:0');f.returned('mirror',h)});
test('forged pose pair with 10m displacement in one frame is denied even with motion flags',()=>{const f=fixture().boot(),a=f.s.actors[0],before={...a,position:a.position.slice(),t:0};a.position[0]+=10;f.s.motion={[a.id]:{physicallyCertified:true,actorUUID:a.actorUUID,rigUUID:a.rigUUID,fromFrame:f.s.frame,toFrame:f.s.frame+1,samples:[before,{...a,t:.1}]}};assert.equal(f.tick(.1).code,'motion_sample_jump')});

test('blue to actual gangway then white shares one journey and stable bridge UUID',()=>{const f=fixture().boot();const at=t=>f.tick(t-f.sess.publicState().elapsed);for(const [t,r] of [[0,'down'],[180,'up'],[360,'down'],[540,'down'],[720,'down'],[900,'down']]){at(t);const a=f.window('original',r,'original');f.sess.select('original',a.sid);assert(f.sess.push('original',a.sid).ok);f.carry(a.h);f.arrive(a.h)}at(1684);const a=f.s.actors.find(x=>x.id==='orig:lin'),id=a.id;f.walkTo(a,{frame:'gangway',position:[a.position[0],a.position[1],.1],journeySerial:'stable-journey'});assert.equal(f.sess.board(id).ok,false);f.walkTo(a,{frame:'white',position:[a.position[0],a.position[1],.2],journeySerial:'stable-journey'});f.s.boarding[id]={physicallyCertified:true,journeySerial:'stable-journey',bridgeUUID:'fixture-bridge',actorUUID:a.actorUUID,rigUUID:a.rigUUID,whiteConnected:true,boardingSupported:true,destinationFrame:'white',position:a.position.slice(),previousPosition:[a.position[0],a.position[1],.1],boardingAnchor:[a.position[0],a.position[1],.15],crossingNormal:[0,0,1]};f.tick(0);assert(f.sess.board(id).ok);assert.equal(f.sess.publicState().boardedCount,1)});

test('selector contact is not required during dual-hand key push after actual detent selection',()=>{const f=fixture().boot(),{sid,w}=f.window();assert(f.sess.select('original',sid).ok);w.selector.contact=false;f.tick(0);assert(!f.sess.policy('original',sid).canSelect);assert(f.sess.policy('original',sid).canPush);assert(f.sess.push('original',sid).ok);});
test('wrong endpoint cannot transfer ownership to mirror or lock on imaginary touch',()=>{for(const physical of [false,true]){const f=fixture().boot(),{sid,h}=f.window('original','up','mirror');f.sess.select('original',sid);assert(f.sess.push('original',sid).ok);f.carry(h);h.phase=physical?'rejected':'receiver';h.progress=1;h.holderId=physical?'carrier:'+h.cradleUUID:h.receiverId;h.sourceReleased=true;h.continuousMotion=true;h.receiverCustody=!physical;h.carrierEngaged=physical;h.actualReceiverKeyContact=false;f.tick(.1);assert.equal(f.sess.publicState().keysCount,0);assert.equal(f.sess.actorState('original',sid).lockRemaining,0);assert.equal(f.sess.actorState('original',sid).attemptUsed,false);assert(f.sess.actorState('original',sid).returnPending);}});
test('recording after physical stop retains scoped sample; mismatch cannot commit',()=>{const f=fixture().boot(),{sid,w}=f.window();w.recording.contact=false;const c={actorId:sid,side:'original',station:1,visit:1,physicalFace:w.physicalFace};w.recording.sample={...w.recording.sample,physicalCapture:true,captureScope:{...c,visit:2}};f.tick(0);assert(!f.sess.record('original',sid).ok);w.recording.sample.captureScope=c;f.tick(0);assert(f.sess.record('original',sid).ok);assert.equal(f.sess.record('original',sid).code,'sample_already_recorded')});
console.log('ALL',count,'independent synthetic adapter/state contract tests (not real geometry/GPU) passed');
