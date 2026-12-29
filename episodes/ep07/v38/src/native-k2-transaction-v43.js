/* Native original-key operation adapter. V44 permits each actual station and source face. Local actual Game transaction only;
 * does not certify the full preflight, all six keys, or open formal UI.
 * Receiver is determined from actual current physical booth/actor pose.
 * No correctRoute, director seek, scripted assignment or score injection. */
(function(G){'use strict';
function create(T,{game,ship,transfer,rooms,actors,cast,ledger,key,station:stationObject,readActor,verifyBody,auditMotion,wallClock,flow:provided,requireAllInventory=false,requireRackRelease=false,rackWitness=null}={}){
 if(!game||game.auto||game._replay||!key||!ledger||typeof readActor!=='function'||typeof verifyBody!=='function'||typeof auditMotion!=='function'||typeof wallClock!=='function')throw Error('actual scene and local clock adapter required');
 const root=ship.group||ship,V=(...p)=>new T.Vector3(...p),initial=game.currentState(),stationId=initial.station,visit=initial.visit,pair=G.EP07Game.PAIRS[stationId-1],keyId='K'+stationId;
 if(!pair||key.name!=='ship.key_'+stationId||key.userData.keyIndex!==stationId)throw Error('current native key ID must match actual docking station');
 const sender=actors.find(a=>a.name==='orig:'+pair[0]),expected='orig:'+pair[1],mirror='mirror:'+pair[1],sourceRow=sender&&readActor(sender.name),sourceFace=sourceRow?.face;
 if(!['upper','lower'].includes(sourceFace))throw Error('actual current source face missing');
 const sourceHand=sourceFace==='upper'?'R':'L',holderHand=sourceHand==='R'?'L':'R',sourceCircuit=sourceFace==='upper'?'original':'mirror',room=rooms[sourceFace==='upper'?0:1],lever=room.parts.selector,mark=room.anchors.selector,knob=lever.children.find(o=>o.isMesh&&o.geometry.type==='SphereGeometry');
 if(!sender||!knob)throw Error('actual native original source missing');
 const selectorTest=EP07KeyContactV40.create(T,knob),grips=EP07RecipientGripsV41.install(T,{ship,transfer}),sourceKnob=room.parts.handles[1].getObjectByName('physical_grip_knob_1'),sourceAnchor=room.parts.handles[1].getObjectByName('grip_1');
 const flow=provided||EP07KeyCustodyV40.create(T,{ship,transfer,rooms,cast,actors,station:stationObject});
 let phase='idle',selected=null,receiver=null,lastWall=wallClock(),elapsed=0,token=null,observedAt=null,slotWitness=null,lastReceipt=null,blocked=null,carrierSamples=0,lastProgress=0,sourceFoot=null,receiverFoot=null,releasePending=false,serial=0;
 const allInventory=except=>{if(requireRackRelease&&!(rackWitness?.matchesLedger?.(ledger)===true&&rackWitness?.allReleased?.()===true))return false;const ok=ledger.inventoryValid?.(except,{requireAll:requireAllInventory});return requireAllInventory?ok===true:ok!==false;};
 const good=(code,extra={})=>({ok:true,code,...extra}),bad=(code)=>({ok:false,code});
 function row(id){const r=readActor(id),rig=actors.find(o=>o.name===id),p=rig?.getWorldPosition(V());if(!r||r.id!==id||!rig||r.rigUUID!==rig.uuid||!p||!Array.isArray(r.position)||V(...r.position).distanceTo(p)>.02||!['upper','lower'].includes(r.face)||(r.face==='upper'?V(0,1,0).transformDirection(rig.matrixWorld).y<.99:V(0,1,0).transformDirection(rig.matrixWorld).y>-.99)||!verifyBody(r,rig))return null;return {r,rig,p};}
 function station(){const s=game.currentState();return s.station===stationId&&s.visit===visit&&s.docked&&s.elapsed<s.dockEnd&&!s.complete&&!s.failed?s:null;}
 function measurePalm(actor,hand=holderHand){const n=cast.native(actor),p=n[hand==='L'?'handL':'handR'].parent,parts=p.children.filter(o=>o.isMesh&&/ palm$| fingers$/.test(o.name));let q=parts.map(o=>selectorTest.measure(o));return {ok:q.length===2&&q.some(x=>x.gap<=.003)&&q.every(x=>Math.max(x.maxPenetration,x.reversePenetration)<=.0025),parts:q,knobUUID:knob.uuid,hand,actorUUID:actor.uuid};}
 function detent(){const angle=lever.rotation.x;return {atDetent:Math.abs(Math.abs(angle)-.29)<.001,route:angle<0?'up':'down',angle};}
 function select(){const s=station(),a=row(sender.name),d=detent(),touch=measurePalm(sender);
  if(!s||!allInventory()||phase!=='idle'||a?.r.face!==sourceFace||!d.atDetent||!touch.ok||!ledger.verify(keyId).ok||ledger.verify(keyId).hand!==sourceHand||ledger.handOccupied?.(sender.name,holderHand))return bad('actual_selector_contact_required');
  const res=game.select(d.route,pair[0],'original');if(!res.ok)return res;selected=d.route;return good('physical_detent_selected',{route:selected,touch});
 }
 // Physical input: a small continuous knob stroke with actual skin contact
 // at both ends. poseHand may drive the real IK in response to the knob, but
 // cannot award the state selection or alter the witness thresholds.
 function turnSelector(actorId,route,poseHand){const now=wallClock(),dt=now-lastWall;lastWall=now;
  if(!Number.isFinite(dt)||dt<0)return bad('invalid_wall_clock');game.advance(dt);
  if(actorId!==sender.name||!['up','down'].includes(route)||typeof poseHand!=='function'||dt<=0||dt>.025||phase!=='idle'||!station()||!allInventory()||!ledger.verify(keyId).ok||ledger.verify(keyId).hand!==sourceHand||ledger.handOccupied?.(sender.name,holderHand))return bad('selector_input_unavailable');
  const a=row(sender.name),before=lever.rotation.x;if(a?.r.face!==sourceFace||!measurePalm(sender).ok)return bad('selector_hand_not_touching');
  const target=route==='up'?-.29:.29,delta=T.MathUtils.clamp(target-before,-.30*dt,.30*dt);lever.rotation.x=before+delta;lever.updateWorldMatrix(true,true);
  poseHand({knob:mark,angle:lever.rotation.x,actor:sender});const b=row(sender.name);
  if(!b||b.p.distanceTo(a.p)>.005||!ledger.verify(keyId).ok||!measurePalm(sender).ok){lever.rotation.x=before;lever.updateWorldMatrix(true,true);poseHand({knob:mark,angle:before,actor:sender});return bad('selector_contact_lost_during_stroke');}
  const d=detent();if(d.atDetent&&Math.abs(lever.rotation.x-target)<.001)return select();return good('physical_knob_moving',{angle:lever.rotation.x});
 }
 function physicalReceiver(route){const face=route==='up'?'upper':'lower',hw=grips.get(face,sourceCircuit),p=hw?.anchor?.getWorldPosition(V());if(!p)return null;
  const found=[expected,mirror].map(row).filter(o=>o&&o.r.face===face&&p.distanceTo(o.p)<1.20&&cast.contactError(o.rig,p,'L')<=.035);
  if(found.length!==1)return null;return {actor:found[0],hw};
 }
 function push(){const s=station(),a=row(sender.name),d=detent(),r=physicalReceiver(selected);
  if(!s||phase!=='idle'||!a||a.r.face!==sourceFace||!r||d.route!==selected||!d.atDetent||!ledger.verify(keyId).ok||ledger.verify(keyId).hand!==sourceHand||ledger.handOccupied?.(sender.name,holderHand)||ledger.handOccupied?.(r.actor.rig.name,'L')||ledger.handOccupied?.(r.actor.rig.name,'R')||!allInventory(keyId))return bad('actual_source_receiver_or_detent_missing');
  receiver=r.actor.rig;sourceFoot=a.p.clone();receiverFoot=r.actor.p.clone();elapsed=0;lastProgress=0;carrierSamples=0;observedAt=null;slotWitness=null;lastReceipt=null;
  if(!flow.beginNative({state:s,route:selected,receiver,key,ledger,selector:d,sourceFace}))return bad('actual_two_grips_and_key_required');
  token='native-'+keyId+'-'+visit+'-'+(++serial)+'-'+key.uuid+'-'+flow.shuttle.swivel.uuid;phase='pushing';return good('native_push_started');
 }
 function sourceSlot(){const n=cast.native(sender),blade=key.getObjectByName('Key.unique_cut_alloy'),a=blade.geometry.attributes.position,slot=room.anchors.keySlot.getWorldPosition(V()),localSlot=room.group.worldToLocal(slot.clone()),inv=room.group.matrixWorld.clone().invert().multiply(blade.matrixWorld);
  let yMin=Infinity,yMax=-Infinity,near=0,out=0;
  for(let i=0;i<a.count;i++){const q=V().fromBufferAttribute(a,i).applyMatrix4(inv);yMin=Math.min(yMin,q.y);yMax=Math.max(yMax,q.y);if(Math.abs(q.y-localSlot.y)<.013){near++;if(Math.abs(q.x-localSlot.x)>.056||Math.abs(q.z-localSlot.z)>.012)out++;}}
  const grip=key.getObjectByName('key.grip'),g=room.group.worldToLocal(grip.getWorldPosition(V())),depth=localSlot.y-yMin,ringAbove=g.y-localSlot.y,side=Math.hypot(g.x-localSlot.x,g.z-localSlot.z);
  const h=flow.contact().hand(n,sourceHand),marker=cast.contactError(sender,grip.getWorldPosition(V()),sourceHand);
  // Calibrate actual K2 blade and slot in the native room, not screen pixels.
  return {pushedFully:depth>=.055&&depth<=.090&&ringAbove>=0&&ringAbove<=.065&&side<.004&&near>0&&out===0&&h.ok&&marker<=.012&&room.parts.interlock61.lid.userData.closed===false,depth,ringAbove,side,near,out,actualRightKeyContact:h.ok,marker,slotUUID:room.anchors.keySlot.uuid,lidOpen:room.parts.interlock61.lid.userData.closed===false};
 }
 function beginObserved(){const s=station(),a=row(sender.name),r=row(receiver.name),d=detent(),sp=sourceSlot(),g=flow.currentGrips(),h=grips.get(selected==='up'?'upper':'lower',sourceCircuit),sourcePos=sender.getWorldPosition(V()),rxPos=receiver.getWorldPosition(V());
  if(!s||!a||!r||!sp.pushedFully||!g.sender.ok||!g.receiver.ok||!d.atDetent||d.route!==selected)return bad('actual_full_slot_not_proven');
  const res=game.beginObservedSubmit({side:'original',station:stationId,visit,route:selected,actor:pair[0],senderId:sender.name,receiverId:receiver.name,keyId,keyUUID:key.uuid,cradleUUID:flow.shuttle.swivel.uuid,custodyToken:token,senderPosition:sourcePos.toArray(),receiverPosition:rxPos.toArray(),senderGrip:cast.handWorld(sender,holderHand).toArray(),receiverGrip:cast.handWorld(receiver,'L').toArray(),senderAnchor:sourceAnchor.getWorldPosition(V()).toArray(),receiverAnchor:h.anchor.getWorldPosition(V()).toArray(),senderHeld:g.sender.ok,receiverHeld:g.receiver.ok,keyHeld:sp.actualRightKeyContact,pushedFully:true});
  if(!res.ok)return res;if(!flow.releaseNative()){game.cancelPending('original','native_release_refused');return bad('native_release_refused');}
  observedAt=game.elapsed;slotWitness=sp;phase='transit';return good('physical_slot_transaction_started',{slot:sp});
 }
 function fail(reason){blocked=reason;if(observedAt!==null&&game.currentState().docked)game.cancelPending('original',reason);
  // Prior to mechanical release the same true key can remain in its actual
  // original hand; no restore/teleport from a hidden backup object.
  if(flow.shuttle.active&&!flow.shuttle.active.seated&&flow.shuttle.active.progress<=1e-7&&ledger.cancelBeforeRelease(keyId,sender.name,sourceHand)&&flow.shuttle.finishNative({ledger,keyId:stationId,holder:sender.name})){phase='aborted-in-own-hand';return bad(reason);}
  phase='blocked-return-required';return bad(reason);
 }
 function occupiedDuring(){return ledger.handOccupied?.(sender.name,sourceHand,keyId)||ledger.handOccupied?.(sender.name,holderHand,keyId)||receiver&&(ledger.handOccupied?.(receiver.name,'L',keyId)||ledger.handOccupied?.(receiver.name,'R',keyId));}
 function proofFrame(previous,current,dt){return auditMotion({key,flow,sender,receiver,previous,current,dt,stage:phase})===true;}
 function step(dt,controls){game.advance(dt);
  if(phase==='idle'||phase==='accepted'||phase==='returned'||phase==='blocked-return-required')return good(phase);
  if(phase==='accepted-clearing'){
   const r=row(receiver.name);if(!r||r.p.distanceTo(receiverFoot)>.025){phase='accepted-clearance-unverified';blocked='recipient_left_before_clearance';return bad(blocked);}
   const previous=key.getWorldPosition(V());elapsed+=dt;const st=flow.sample(elapsed,{transportAllowed:true,acceptReceipt:true,contactAudit:true});
   if(st.phase==='blocked'||!proofFrame(previous,key.getWorldPosition(V()),dt)||!ledger.verify(keyId).ok){phase='accepted-clearance-unverified';blocked='post_receipt_clearance_unproven';return bad(blocked);}
   if(st.phase==='received'){if(!flow.shuttle.finishNative({ledger,keyId:stationId,holder:receiver.name})){phase='accepted-clearance-unverified';blocked='native_receipt_cleanup_unproven';return bad(blocked);}phase='accepted';}return good(phase);
  }
  if(phase==='wrong-return'){
   const a=row(sender.name);if(!a||a.p.distanceTo(sourceFoot)>.025)return fail('original_holder_left_before_return');
   elapsed+=dt;const old=key.getWorldPosition(V()),s=flow.returnNative(elapsed);if(!proofFrame(old,key.getWorldPosition(V()),dt))return fail('wrong_return_motion_unproven');if(s.phase==='returned-native'){if(!ledger.returned(keyId,sender.name,sourceHand))return fail('wrong_return_grip_unproven');if(!flow.shuttle.finishNative({ledger,keyId:stationId,holder:sender.name}))return fail('native_return_cleanup_unproven');phase='returned';}return good(phase);
  }
  const s=station(),a=row(sender.name),r=row(receiver.name),d=detent(),g=flow.currentGrips();
  if(!s||dt>.02500001||!a||!r||a.p.distanceTo(sourceFoot)>.025||r.p.distanceTo(receiverFoot)>.025||d.route!==selected||!d.atDetent||controls.sourceHeld!==true||controls.receiverHeld!==true||!g.sender.ok||!g.receiver.ok)return fail('actual_contact_or_dock_lost');
  // Never jump across the held-slot endpoint. A single native frame may
  // end exactly there; carry remaining time in the next wall sample.
  const next=phase==='pushing'?Math.min(flow.stages.held,elapsed+dt):elapsed+dt,previous=key.getWorldPosition(V());const st=flow.sample(next,{transportAllowed:true,acceptReceipt:true,contactAudit:true});elapsed=next;
  if(st.phase==='blocked')return fail('native_motion_unproven:'+st.blocked);if(!proofFrame(previous,key.getWorldPosition(V()),dt))return fail('native_motion_unproven');
  if(phase==='pushing'&&elapsed>=flow.stages.held-1e-7){const r=beginObserved();if(!r.ok){blocked=r.code;phase='blocked-return-required';}return r;}
  if(st.progress>lastProgress+1e-7&&st.progress<1&&key.parent===flow.shuttle.swivel){carrierSamples++;lastProgress=st.progress;}
  if(st.phase==='pull-out'||st.phase==='received'||st.phase==='wrong-recipient-return-required'){
   if(observedAt===null||carrierSamples<3||st.progress<1-1e-6||!st.proof?.receiverContact?.ok||st.keyUUID!==key.uuid)return fail('actual_endpoint_missing');
   const wrong=receiver.name!==expected;
   if(wrong&&key.parent!==flow.shuttle.swivel)return fail('wrong_endpoint_key_left_carrier');
   if(!wrong&&!ledger.receive(keyId,receiver.name,'R'))return fail('actual_recipient_native_ownership_missing');
   const res=game.confirmObservedSubmit({side:'original',station:stationId,visit,custodyToken:token});lastReceipt={ok:res.ok,code:res.code,message:res.message,...(Number.isFinite(res.lockUntil)?{lockUntil:res.lockUntil}:{}),...(Number.isFinite(res.count)?{count:res.count}:{})};
   if(wrong){if(res.code!=='wrong')return fail('identity_rejection_state_mismatch');phase='wrong-return';flow.returnNative(elapsed);}
   else{if(!res.ok||res.code!=='accepted')return fail('identity_acceptance_state_mismatch');
    // Score is now atomically tied to the actual original receiving hand.
    // Subsequent pull-out/cover clearance is physical housekeeping, not a
    // second chance to invalidate an already completed lawful receipt.
    phase='accepted-clearing';}
   return good(phase,{result:lastReceipt});
  }
  return good(phase);
 }
 function tick(controls={sourceHeld:true,receiverHeld:true}){const now=wallClock(),dt=now-lastWall;if(!Number.isFinite(dt)||dt<0)return fail('invalid_wall_clock');lastWall=now;if(dt>.02500001&&['pushing','transit','wrong-return','accepted-clearing'].includes(phase)){game.advance(dt);if(phase==='accepted-clearing'){phase='accepted-clearance-unverified';blocked='native_post_receipt_frame_gap';return bad(blocked);}return fail('native_wall_frame_gap');}
  if(!['pushing','transit','wrong-return','accepted-clearing'].includes(phase)){game.advance(dt);return good(phase);}
  if(!allInventory(keyId)||occupiedDuring()){game.advance(dt);if(phase==='accepted-clearing'){phase='accepted-clearance-unverified';blocked='other_original_key_custody_or_hand_unproven';return bad(blocked);}return fail('other_original_key_custody_or_hand_unproven');}
  let remaining=dt,r=good(phase);while(remaining>1e-8){
   const critical=phase==='wrong-return'||phase==='accepted-clearing'||elapsed>=.415&&elapsed<.825||elapsed>=flow.stages.travelEnd-.27&&elapsed<flow.stages.receive+.01||(selected==='down')!==(sourceFace==='lower')&&elapsed>=flow.stages.clampEnd&&elapsed<flow.stages.travelEnd,
     boundary=phase==='pushing'?Math.max(0,flow.stages.held-elapsed):Infinity,
     d=Math.min(remaining,critical?.001:.005,boundary);
   if(d<1e-8){r=beginObserved();if(!r.ok){game.advance(remaining);return fail(r.code);}continue;}
   r=step(d,controls);remaining-=d;if(!r.ok||['accepted','returned','blocked-return-required','accepted-clearance-unverified'].includes(phase)){game.advance(remaining);break;}
  }return r;
 }
 // Public controls never disclose the receiver identity, private result of
 // the other window, or Game's hidden authorial route table. The diagnostic
 // actual frame proof is retained separately for engineering tests.
 const publicState=()=>({phase,clock:game.publicState().clock,elapsed:game.elapsed,dockRemaining:game.publicState().dockRemaining,selected,localKeyCount:game.publicState().keysCount,lockRemaining:game.actorState('original').lockRemaining,blocked,receipt:lastReceipt,requiresAllInventory:requireAllInventory,requiresRackRelease:requireRackRelease,formalPhysicallyConnected:false});
 const snapshot=()=>({phase,elapsed,station:stationId,visit,keyId,sourceFace,sourceHand,sourceCircuit,selected,receiverId:receiver?.name||null,keyUUID:key.uuid,clock:game.elapsed,observedAt,slotWitness,carrierSamples,blocked,receipt:lastReceipt,requiresAllInventory:requireAllInventory,requiresRackRelease:requireRackRelease,formalPhysicallyConnected:false,proof:flow.status().proof});
 return Object.freeze({select,turnSelector,push,tick,publicState,snapshot,selectorTouch:()=>measurePalm(sender),detent,sourceSlot,flow,physicallyCertified:false});
}
G.EP07NativeKeyTransactionV44={create};G.EP07NativeK2TransactionV43=G.EP07NativeKeyTransactionV44;if(typeof module==='object'&&module.exports)module.exports=G.EP07NativeK2TransactionV43;
})(typeof window!=='undefined'?window:globalThis);
