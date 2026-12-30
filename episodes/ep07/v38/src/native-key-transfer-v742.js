/* V7.4.2 native key transfer mesh.
 * One immutable ship.key_i travels from its actual cradle to the named source
 * hand, through the real shuttle seat, and into the recipient hand. Every
 * transition is witnessed against the ledger and the actual object UUID.
 * This adapter has no logical fallback and never clones a key.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.EP07NativeKeyTransferV742=api;
})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const handName=h=>h==='L'?'handL':h==='R'?'handR':null;
  const idOf=v=>typeof v==='number'?`K${v}`:String(v||'');
  function create(T,opts={}){
    const G=typeof globalThis!=='undefined'?globalThis:{};
    const ledger=opts.ledger,shuttle=opts.shuttle,rack=opts.rack;
    const actors=new Map((opts.actors||[]).map(a=>[a.name,a]));
    const cast=opts.cast,scene=opts.scene;
    if(!ledger||typeof ledger.verify!=='function'||!shuttle||!rack||!cast)throw Error('native transfer requires ledger, shuttle, rack and cast');
    const events=[],active=new Map();
    const keyFor=id=>{const n=Number(String(id).replace(/^K/i,''));return (opts.keys||[]).find(k=>k?.userData?.keyIndex===n&&k.name===`ship.key_${n}`)||null;};
    const rigFor=id=>actors.get(String(id))||null;
    const audit=(event,id,details={})=>{const row={at:Date.now(),event,id:idOf(id),...details};events.push(row);opts.onEvent?.(row);return row;};
    const fail=(code,id,details={})=>{audit('rejected',id,{code,...details});return {ok:false,code,id:idOf(id),...details};};
    const keyUUID=id=>{const k=keyFor(id);return k?.uuid||null;};
    function row(id){const r=ledger.verify(idOf(id));return r?.keyUUID===keyUUID(id)?r:null;}
    function contact(id,hand,key=keyFor(id)){
      const rig=rigFor(id), side=handName(hand), native=rig&&side&&cast.native(rig), mark=native?.[side], fold=native?.[hand==='L'?'foldL':'foldR'];
      if(!rig||!mark||!fold||!key)return {ok:false,code:'missing_native_rig_or_key'};
      const grip=key.getObjectByName?.('key.grip'), blade=key.getObjectByName?.('Key.unique_cut_alloy');
      if(!grip||!blade)return {ok:false,code:'native_key_grip_missing'};
      const keyContact=G.EP07KeyContactV40?.create?.(T,blade)?.hand?.(native,hand);
      const kp=grip.getWorldPosition(new T.Vector3()), hp=mark.getWorldPosition(new T.Vector3());
      const markerError=kp.distanceTo(hp);
      const attached=(()=>{for(let p=key;p;p=p.parent)if(p===mark.parent)return true;return false;})();
      return {ok:!!(keyContact?.ok&&markerError<=.012),keyUUID:key.uuid,holderId:rig.name,hand,attached,markerError,surface:keyContact||null};
    }
    function issue(id,actorId,hand='R'){
      const kid=idOf(id),key=keyFor(kid),rig=rigFor(actorId);if(!key||!rig)return fail('native_actor_or_key_missing',kid);
      if(key.uuid!==ledger.verify(kid)?.keyUUID)return fail('native_uuid_mismatch',kid,{keyUUID:key.uuid});
      if([...active.values()].some(a=>['rack-lift','transit','seated','running','at-receiver','presented','received'].includes(a.phase)))return fail('native_transfer_busy',kid);
      const r=rack.begin(kid,actorId,hand);if(!r?.ok){return fail(r?.code||'actual_rack_release_not_started',kid,{keyUUID:key.uuid});}
      active.set(kid,{id:kid,key,source:actorId,sourceHand:hand,phase:'rack-lift',frames:0});
      audit('rack-begin',kid,{keyUUID:key.uuid,holderId:actorId,hand});
      return {ok:true,code:r.code||'same_original_rack_key_in_hand',id:kid,keyUUID:key.uuid,phase:'rack-lift'};
    }
    function step(id,dt){
      const kid=idOf(id),a=active.get(kid);if(!a)return fail('native_transfer_not_active',kid);
      if(a.phase!=='rack-lift')return fail('native_rack_release_not_in_progress',kid,{phase:a.phase});
      const r=rack.sample(kid,a.source,a.sourceHand,dt);if(!r?.ok){a.phase='blocked';return fail(r?.code||'actual_rack_release_failed',kid,{keyUUID:a.key.uuid});}
      a.frames=r.frames||a.frames+1;
      if(r.code==='actual_original_key_cleared_rack'||r.code==='same_original_already_released'){a.phase='held';a.rackResult=r;a.witness=row(kid);audit('rack-cleared',kid,{keyUUID:a.key.uuid,frames:a.frames});}
      return {ok:true,id:kid,keyUUID:a.key.uuid,phase:a.phase,frames:a.frames,ledger:a.witness||row(kid),rack:r};
    }
    function held(id){const kid=idOf(id),a=active.get(kid),w=row(kid);return !!(a&&['held','complete'].includes(a.phase)&&w?.ok===true&&w.actualHandContact===true&&w.attached===true&&w.keyUUID===a.key.uuid);}
    function startTransit(id,cfg={}){
      const kid=idOf(id),a=active.get(kid),key=keyFor(kid),w=row(kid),selector=cfg.selector;
      if(!a||a.phase!=='held')return fail('native_key_not_held',kid);
      if(!key||w?.ok!==true||w.holderId!==a.source||w.keyUUID!==key.uuid)return fail('native_held_witness_missing',kid,{keyUUID:key?.uuid||null});
      if(!selector||selector.route!=='up'&&selector.route!=='down'||selector.atDetent!==true)return fail('native_shuttle_detent_required',kid);
      const started=shuttle.startNative({face:cfg.face||'original',route:selector.route,key,ledger,keyId:Number(kid.slice(1)),holder:a.source,now:Number(cfg.now)||0,selector,nativeOutput:cfg.nativeOutput});
      if(!started)return fail('actual_shuttle_start_rejected',kid,{keyUUID:key.uuid});
      if(!ledger.begin(kid,a.source,shuttle)){shuttle.cancel?.();return fail('native_ledger_begin_rejected',kid,{keyUUID:key.uuid});}
      a.phase='transit';a.route=selector.route;a.face=cfg.face||'original';a.startedAt=cfg.now||0;a.progress=0;a.selector={...selector};a.nativeOutput=cfg.nativeOutput;a.witness=row(kid);audit('shuttle-begin',kid,{keyUUID:key.uuid,holderId:a.source,route:a.route,face:a.face});
      return {ok:true,code:'native_shuttle_started',id:kid,keyUUID:key.uuid,phase:a.phase,route:a.route,face:a.face};
    }
    function seat(id){const kid=idOf(id),a=active.get(kid);if(!a||a.phase!=='transit')return fail('native_shuttle_not_in_transit',kid);if(!shuttle.seat?.())return fail('actual_shuttle_seat_alignment_missing',kid,{keyUUID:a.key.uuid});if(!shuttle.setJaws?.(1))return fail('actual_shuttle_jaw_clamp_missing',kid,{keyUUID:a.key.uuid});a.phase='seated';audit('shuttle-seated',kid,{keyUUID:a.key.uuid,jaws:'clamped'});return {ok:true,code:'actual_shuttle_key_seated',id:kid,keyUUID:a.key.uuid,phase:a.phase};}
    function advance(id,p){const kid=idOf(id),a=active.get(kid);if(!a||!['seated','running'].includes(a.phase))return fail('native_shuttle_not_seated',kid);const q=clamp(Number(p));if(!a.phase||!shuttle.active)return fail('actual_shuttle_missing',kid);try{const sample=shuttle.sample(q);a.progress=q;a.phase=q>=1?'at-receiver':'running';audit('shuttle-sample',kid,{keyUUID:a.key.uuid,progress:q});return {ok:true,code:a.phase==='at-receiver'?'actual_shuttle_at_receiver':'actual_shuttle_running',id:kid,keyUUID:a.key.uuid,phase:a.phase,progress:q,sample};}catch(e){return fail('actual_shuttle_sample_rejected',kid,{message:e.message});}}
    function present(id){const kid=idOf(id),a=active.get(kid);if(!a||a.phase!=='at-receiver')return fail('native_shuttle_not_at_receiver',kid);if(!shuttle.extendReceiver?.(shuttle.stroke)||!shuttle.orientReceiver?.(1)||!shuttle.setJaws?.(0))return fail('actual_receiver_presentation_incomplete',kid);a.phase='presented';audit('receiver-presented',kid,{keyUUID:a.key.uuid});return {ok:true,code:'actual_receiver_presented',id:kid,keyUUID:a.key.uuid,phase:a.phase};}
    function receive(id,actorId,hand='R'){
      const kid=idOf(id),a=active.get(kid),key=keyFor(kid);if(!a||a.phase!=='presented')return fail('native_receiver_not_presented',kid);if(actorId!==a.key.userData?.recipientId&&actorId!==a.recipient&&actorId!==opts.recipientFor?.(kid)){
        const expected=ledger.rows?.().find(r=>r.id===kid)?.receiverId; if(expected&&expected!==actorId)return fail('native_wrong_recipient',kid,{expected,actorId});
      }
      const c=contact(actorId,hand,key);if(!c.ok)return fail('actual_recipient_hand_contact_missing',kid,{markerError:c.markerError,surface:c.surface});
      if(!shuttle.receiveByHand?.(cast.native(rigFor(actorId))?.[handName(hand)]))return fail('actual_shuttle_hand_release_rejected',kid);
      if(!ledger.receive(kid,actorId,hand)){return fail('native_ledger_receive_rejected',kid,{keyUUID:key.uuid});}
      a.recipient=actorId;a.recipientHand=hand;a.witness=row(kid);a.phase='received';audit('recipient-received',kid,{keyUUID:key.uuid,holderId:actorId,hand});
      if(!shuttle.finishNative?.({ledger,keyId:Number(kid.slice(1)),holder:actorId}))return fail('actual_shuttle_finish_rejected',kid,{keyUUID:key.uuid});
      a.phase='complete';audit('shuttle-finished',kid,{keyUUID:key.uuid,holderId:actorId});return {ok:true,code:'native_transfer_complete',id:kid,keyUUID:key.uuid,phase:a.phase,witness:row(kid)};
    }
    function rollback(id){const kid=idOf(id),a=active.get(kid);if(!a||!['transit','seated','running','at-receiver','presented'].includes(a.phase)||shuttle.active?.released)return fail('native_rollback_not_available',kid,{phase:a?.phase||null});
      // A carrier that has not yet seated still owns the source hand. Cancel
      // that staged start in place and let the ledger restore held custody.
      if(a.phase==='transit'&&!shuttle.active?.seated){if(!ledger.cancelBeforeRelease?.(kid,a.source,a.sourceHand))return fail('native_ledger_cancel_rejected',kid);shuttle.cancel?.();a.phase='held';a.progress=0;a.witness=row(kid);return {ok:true,code:'native_transfer_rolled_back',id:kid,keyUUID:a.key.uuid,phase:a.phase,witness:a.witness};}
      // A presented receiver has an extended yoke. Retract the same rigid
      // hardware before requesting reverse travel. This keeps a lost-contact
      // failure from leaving the original key suspended at the outlet.
      if(a.phase==='presented'){if(!shuttle.orientReceiver?.(0)||!shuttle.extendReceiver?.(0))return fail('actual_receiver_retract_rejected',kid);}
      if(!shuttle.requestNativeReturn?.())return fail('actual_shuttle_return_request_rejected',kid);
      // sampleNativeReturn receives normalized return progress. A single
      // explicit 1.0 sample reaches the source detent. Repeated fractional
      // samples would only re-sample the same returnFrom value and can leave
      // a real shuttle parked short of the hand.
      try{shuttle.sampleNativeReturn?.(1);}catch(e){return fail('actual_shuttle_return_sample_rejected',kid,{message:e.message});}
      if(shuttle.active?.progress>1e-7)return fail('actual_shuttle_return_incomplete',kid);if(!shuttle.setJaws?.(0))return fail('actual_shuttle_return_jaw_open_rejected',kid);const parent=cast.native(rigFor(a.source))?.[handName(a.sourceHand)]?.parent;if(!parent||!shuttle.extractFromSeat?.(parent))return fail('actual_shuttle_source_reclaim_rejected',kid);if(!ledger.returned(kid,a.source,a.sourceHand))return fail('native_ledger_rollback_rejected',kid,{keyUUID:a.key.uuid});a.phase='held';a.progress=0;a.witness=row(kid);audit('rollback',kid,{keyUUID:a.key.uuid,holderId:a.source});return {ok:true,code:'native_transfer_rolled_back',id:kid,keyUUID:a.key.uuid,phase:a.phase,witness:a.witness};
    }
    function reset(){try{if(shuttle.active)shuttle.cancel?.();}catch(_){}active.clear();rack.reset?.();ledger.reset?.();events.length=0;return true;}
    function inspect(){return {keys:[...active.values()].map(a=>({id:a.id,keyUUID:a.key.uuid,source:a.source,sourceHand:a.sourceHand,recipient:a.recipient||null,phase:a.phase,progress:a.progress??null,witness:row(a.id)})),ledger:ledger.rows?.()||[],events:events.slice(-40)};}
    return Object.freeze({issue,step,held,startTransit,seat,advance,present,receive,rollback,reset,contact,inspect,active:()=>[...active.values()].map(a=>({...a,key:undefined}))});
  }
  return {create};
});
