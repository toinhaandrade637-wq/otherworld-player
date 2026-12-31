/* V7.4.2 formal physical custody bridge.
 * This adapter never seeks the game clock and never writes a solved key before
 * the live nav contacts have remained valid for the complete mechanical travel.
 * It only connects the already strict state transactions to the native nav world.
 * The formal gate also requires the original ship.key_i meshes to be issued,
 * attached to verified hands and witnessed by native-key-ledger-v42. Logical
 * registry rows or derived UUIDs cannot open the clock.
 * Native key mesh rack release remains a separate browser acceptance gate.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.EP07FormalCustodyV742=api;
})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const route=v=>v==='up'||v==='upper'?'up':v==='down'||v==='lower'?'down':null;
  const side=v=>v==='mirror'?'mirror':'original';
  const arr=v=>[v.x,v.y,v.z];
  function create(opts={}){
    const walker=opts.walker,game=opts.game,getState=opts.getState||(()=>game.currentState()),canonical=opts.canonical;
    if(!walker?.nav||!walker.physical||!game)throw Error('formal custody requires mounted walker and game');
    const nav=walker.nav, physical=walker.physical;
    const nativeLedger=opts.nativeLedger, nativeTransfer=opts.nativeTransfer, physicalCustody=opts.physicalCustody;
    let connected=false, nativeConnected=false, openingToken='', transfer=null, sequence=0;
    let physicalElapsed=0, physicalReceived=false;
    const keys=new Map();
  function anchorWorld(anchor){
    const frame=nav.frames.get(anchor?.frame), p=typeof anchor?.pos==='function'?anchor.pos():anchor?.pos;
    if(!frame||!p)return null;
    const q=typeof frame.pose==='function'?frame.pose():frame.pose||{},c=Math.cos(q.yaw||0),s=Math.sin(q.yaw||0);
    return [
      (q.x||0)+c*p.x+s*p.z,
      (q.y||0)+p.y,
      (q.z||0)-s*p.x+c*p.z
    ];
  }
    const state=()=>getState();
    function refreshNative(){
      const rows=nativeLedger?.rows?.()||[];
      const transferRows=nativeTransfer?.inspect?.().keys||[];nativeConnected=rows.length===6&&rows.every(row=>{if(row.phase!=='held'||row.actualHandContact!==true||row.attached!==true)return false;const i=Number(String(row.id).replace(/^K/i,''))-1,owner=canonical?.pairs?.[i]?.[0],source=owner?`orig:${owner}`:null,done=transferRows.find(q=>q.id===row.id)?.phase==='complete';const delivered=keys.get(row.id);return !nativeTransfer||done||(delivered?.status==='delivered'&&row.holderId===delivered.recipient&&row.ok&&row.keyUUID===delivered.uuid)||(row.holderId===source&&nativeTransfer.held?.(row.id)===true);});
      return nativeConnected;
    }
    const stationState=()=>{const s=state();return canonical?.stationAt?s&&canonical.stationAt(s.elapsed):null;};
    const makeToken=(station,visit,keyId)=>`ep07-v742:${station}:${visit}:${keyId}:${++sequence}`;
    const keyRecord=(keyId)=>keys.get(String(keyId));
    function installOpening(cert){
      if(!cert||cert.physicallyCertified!==true||cert.prepared!==true)return false;
      if(!cert.token)return false;
      keys.clear();
      const pairs=canonical?.pairs||[];
      for(let i=0;i<6;i++){
        const owner=pairs[i]?.[0],recipient=pairs[i]?.[1];
        if(!owner||!recipient)return false;
        const native=opts.keyObjects?.[i],uuid=native?.uuid||`ep07-v742-key-${i+1}`;
        const original={id:`K${i+1}`,station:i+1,owner:`orig:${owner}`,recipient:`orig:${recipient}`,holder:`orig:${owner}`,status:'held',uuid};
        const mirror={id:`MK${i+1}`,station:i+1,owner:`mirror:${owner}`,recipient:`mirror:${recipient}`,holder:`mirror:${owner}`,status:'held',uuid:native?.uuid?`${native.uuid}:mirror`:`ep07-v742-mirror-key-${i+1}`};
        if(native)Object.defineProperty(original,'nativeObject',{value:native,enumerable:false});
        keys.set(original.id,original);keys.set(mirror.id,mirror);
      }
      openingToken=cert.token;
      // A registry UUID is insufficient evidence. The formal gate requires
      // the original ship.key_i meshes to be present in the native ledger and
      // currently held by their verified hands before it can open.
      refreshNative();
      connected=true;transfer=null;return true;
    }
    function disconnect(){connected=false;nativeConnected=false;openingToken='';transfer=null;physicalElapsed=0;physicalReceived=false;keys.clear();try{physical.resetAll?.('formal_custody_disconnect');}catch(_){}try{physicalCustody?.reset?.();}catch(_){}try{nativeTransfer?.reset?.();}catch(_){}try{nativeLedger?.reset?.();}catch(_){}try{opts.nativeRack?.reset?.();}catch(_){}return true;}
    function connectedState(){refreshNative();return connected&&nativeConnected&&!!openingToken&&keys.size===12;}
    function validCfg(cfg){
      const s=state(),r=route(cfg?.route),w=side(cfg?.side),n=Number(cfg?.station);
      if(!connectedState()||!s||s.complete||s.failed||!s.docked||Number(s.station)!==n)return false;
      if(!r||!cfg.sender||!cfg.receiver||!cfg.senderGrip||!cfg.receiverGrip||!cfg.slot)return false;
      if(nav.actors.get(cfg.sender)?.frame!=='ship'||nav.actors.get(cfg.receiver)?.frame!=='station'+n)return false;
      if(!nav.inReach(cfg.sender,cfg.selector||`dark:${nav.actors.get(cfg.sender).layer}:selector`))return false;
      if(!nav.inReach(cfg.sender,cfg.slot)||!nav.inReach(cfg.sender,cfg.senderGrip)||!nav.inReach(cfg.receiver,cfg.receiverGrip))return false;
      return w;
    }
    function choose(cfg){
      const w=validCfg(cfg);if(!w)return{ok:false,code:'formal_contact_required'};
      physical.setSide(w);physical.sync?.();
      if(physical.selected&&physical.selected.station===cfg.station&&physical.selected.visit===state().visit&&physical.selected.side===w&&physical.selected.route===route(cfg.route))return{ok:true,code:'selected'};
      const result=game.select({route:route(cfg.route),actor:cfg.actor,side:w});
      if(result?.ok)physical.selected={...cfg,route:route(cfg.route),side:w,station:Number(cfg.station),visit:state().visit};
      return result;
    }
    function record(cfg){
      const w=side(cfg?.side),s=state(),a=nav.actors.get(cfg?.sender);
      if(!connectedState()||!s||s.complete||s.failed||!s.docked||Number(s.station)!==Number(cfg?.station)||!a||a.frame!=='ship'||!nav.inReach(cfg.sender,cfg.recorder))return{ok:false,code:'formal_recorder_contact_required'};
      const sample=opts.recordSample?.(cfg);if(!sample)return{ok:false,code:'formal_recording_unavailable'};
      return game.record({...sample,side:w,windowSide:w});
    }
    function contactSnapshot(c){
      const a=nav.actors.get(c.sender),b=nav.actors.get(c.receiver),ag=nav.anchors.get(c.senderGrip),bg=nav.anchors.get(c.receiverGrip);
      if(!a||!b||!ag||!bg)return null;
      const A=arr(nav.world(a)),B=arr(nav.world(b)),G=anchorWorld(ag),H=anchorWorld(bg);
      if(!G||!H)return null;
      return {a,b,A,B,G,H};
    }
    function begin(cfg){
      const w=validCfg(cfg);if(!w)return{ok:false,code:'formal_contact_required'};
      const s=state(),key=keyRecord(cfg.keyId),selected=physical.selected;
      if(!selected||selected.station!==Number(cfg.station)||selected.visit!==s.visit||selected.side!==w||selected.route!==route(cfg.route))return{ok:false,code:'selection_required'};
      if(!key||key.holder!==cfg.sender||key.status!=='held'||!nav.hasHold(cfg.sender,cfg.senderGrip)||!nav.hasHold(cfg.receiver,cfg.receiverGrip))return{ok:false,code:'custody_or_grip_missing'};
      if(transfer)return{ok:false,code:'transfer_in_progress'};
      const snap=contactSnapshot(cfg);if(!snap)return{ok:false,code:'contact_snapshot_missing'};
      let nativeStarted=false,physicalStarted=false;
      if(physicalCustody?.beginNative){
        const receiverRig=opts.rigFor?.(cfg.receiver)||opts.actorFor?.(cfg.receiver)||null;
        const selector=opts.nativeSelector?.(cfg)||{route:route(cfg.route),atDetent:true};
        const started=physicalCustody.beginNative({state:s,route:route(cfg.route),receiver:receiverRig,key:key.nativeObject||opts.keyObjects?.[Number(cfg.station)-1],ledger:nativeLedger,selector,sourceFace:nav.actors.get(cfg.sender)?.layer==='lower'?'lower':'upper'});
        if(!started)return{ok:false,code:'native_physical_custody_start_failed'};
        physicalStarted=true;
      }else if(nativeTransfer){
        const ns=nativeTransfer.startTransit?.(key.id,{face:w,now:s.elapsed,selector:{route:route(cfg.route),atDetent:true},nativeOutput:(value)=>opts.onNativeOutput?.(value,cfg)});
        if(!ns?.ok)return ns||{ok:false,code:'native_shuttle_start_failed'};
        const seated=nativeTransfer.seat?.(key.id);
        if(!seated?.ok){nativeTransfer.rollback?.(key.id);return seated||{ok:false,code:'native_shuttle_seat_failed'};}
        nativeStarted=true;
      }
      const token=makeToken(cfg.station,s.visit,key.id);
      const result=game.beginObservedSubmit({
        custodyToken:token,station:Number(cfg.station),visit:s.visit,route:route(cfg.route),side:w,
        senderId:cfg.sender,receiverId:cfg.receiver,keyId:key.id,
        senderPosition:snap.A,receiverPosition:snap.B,senderGrip:snap.G,receiverGrip:snap.H,
        senderAnchor:snap.G,receiverAnchor:snap.H,senderHeld:true,receiverHeld:true,keyHeld:true,
        pushedFully:true,bothPresent:true,senderPresent:true,receiverPresent:true
      });
      if(!result?.ok){if(nativeStarted)nativeTransfer.rollback?.(key.id);if(physicalStarted)physicalCustody.reset?.();return result;}
      key.status='processing';key.transferToken=token;transfer={...cfg,side:w,route:route(cfg.route),station:Number(cfg.station),visit:s.visit,keyId:key.id,token,progress:0,duration:Math.max(.48,Number(cfg.mechanicalTravel)||.48),nativeStarted,physicalStarted,sourceHand:snap.a.layer==='lower'?'L':'R',physicalElapsed:0,committed:false,returning:false};
      return{ok:true,code:'physical_capture_started',token};
    }
    function cancel(reason='contact_lost'){
      const t=transfer;if(!t)return{ok:false,code:'no_transfer'};
      if(t.returning)return {ok:false,code:'physical_return_in_progress'};
      if(t.nativeStarted){const phase=nativeTransfer?.inspect?.().keys?.find(q=>q.id===t.keyId)?.phase;if(phase&&phase!=='complete'){const back=nativeTransfer.rollback?.(t.keyId);if(!back?.ok)return back;}}
      try{if(physicalCustody?.status?.().active){physicalCustody.returnNative?.(t.physicalElapsed||0);physicalCustody.reset?.();}}catch(_){}
      transfer=null;physicalElapsed=0;physicalReceived=false;const key=keyRecord(t.keyId);if(key){key.status='held';key.holder=key.owner;delete key.transferToken;}
      return game.cancelPending?.(t.side,reason)||{ok:true,code:'returned'};
    }
    function update(dt){
      const t=transfer;if(!t)return null;
      const a=nav.actors.get(t.sender),b=nav.actors.get(t.receiver);
      if(!t.returning&&(!a||!b||!nav.hasHold(t.sender,t.senderGrip)||!nav.hasHold(t.receiver,t.receiverGrip)||!nav.inReach(t.sender,t.slot)))return cancel('contact_lost');
      const key=keyRecord(t.keyId);if(!key||key.transferToken!==t.token)return cancel('custody_lost');
      const nativePhase=t.nativeStarted?nativeTransfer?.inspect?.().keys?.find(q=>q.id===t.keyId)?.phase:null;
      if(t.physicalStarted){
        // Mechanical time advances in bounded steps. Sample the exact detent
        // even on a slow frame. The live game clock is never advanced here.
        const end=t.physicalElapsed+clamp(Number(dt)||0,0,.25),heldAt=physicalCustody.stages.held;
        const settle=()=>game.confirmObservedSubmit({station:t.station,visit:t.visit,side:t.side,custodyToken:t.token});
        const finish=holder=>physicalCustody.shuttle.finishNative({ledger:nativeLedger,keyId:t.station,holder})&&physicalCustody.closeNative();
        let accepted=false;
        while(t.physicalElapsed<end-1e-10){
          const at=Math.min(end,t.physicalElapsed+.025,!t.committed?heldAt:Infinity);
          let q;
          try{q=t.returning?physicalCustody.returnNative(at):physicalCustody.sample(at,{acceptReceipt:true,contactAudit:true,transportAllowed:true});}
          catch(_){return cancel('native_physical_custody_failed');}
          t.physicalElapsed=t.progress=at;
          if(!q||q.phase==='blocked')return cancel('native_physical_custody_failed');
          if(!t.committed&&at===heldAt){
            if(q.phase!=='push-held'||!physicalCustody.releaseNative())return cancel('native_detent_missing');
            t.committed=true;
          }
          if(!t.returning&&q.phase==='wrong-recipient-return-required'){
            // Lock and delete the one recording tail at witnessed contact.
            // Never assign the key to the mirror, even briefly.
            if(t.receiver!==key.recipient.replace(/^orig:/,'mirror:'))return cancel('native_identity_mismatch');
            t.verdict=settle();t.returning=true;physicalCustody.returnNative(at);
          }
          if(t.returning){
            if(q.phase!=='returned-native')continue;
            if(!nativeLedger.returned(t.keyId,t.sender,t.sourceHand)||!finish(t.sender))return {ok:false,code:'source_return_unverified'};
            key.status='held';key.holder=key.owner;delete key.transferToken;transfer=null;
            opts.onCapture?.(0,t.verdict?.code||'rejected',t.side);return t.verdict;
          }
          // The recipient's left hand stays on the independent knob. The
          // right palm draws the alloy clear before the carriage is retired.
          if(q.phase==='received'){
            if(t.receiver!==key.recipient||!physicalCustody.shuttle.active?.released||
               !nativeLedger.receive(t.keyId,t.receiver,'R')||!finish(t.receiver))return cancel('native_physical_receive_failed');
            accepted=true;break;
          }
        }
        if(!accepted){
          opts.onCapture?.(clamp(t.progress/(physicalCustody.duration?.()||t.duration)),t.returning?'returning':'travelling',t.side);
          return null;
        }
      }else if(t.nativeStarted&&nativePhase==='presented'){
        const received=nativeTransfer.receive?.(t.keyId,t.receiver,'L');
        if(!received?.ok){opts.onCapture?.(1,'awaiting_recipient_contact',t.side);return null;}
      }else{
        t.progress+=Math.max(0,Math.min(.25,Number(dt)||0));
        opts.onCapture?.(clamp(t.progress/t.duration),'travelling',t.side);
        if(t.progress<t.duration){if(t.nativeStarted){const n=nativeTransfer.advance?.(t.keyId,clamp(t.progress/t.duration));if(!n?.ok)return cancel('native_shuttle_motion_failed');if(n.phase==='at-receiver'){const p=nativeTransfer.present?.(t.keyId);if(!p?.ok)return cancel('native_receiver_presentation_failed');}}return null;}
        if(t.nativeStarted){const n=nativeTransfer.advance?.(t.keyId,1);if(!n?.ok)return cancel('native_shuttle_motion_failed');const p=nativeTransfer.present?.(t.keyId);if(!p?.ok)return cancel('native_receiver_presentation_failed');const received=nativeTransfer.receive?.(t.keyId,t.receiver,'L');if(!received?.ok){opts.onCapture?.(1,'awaiting_recipient_contact',t.side);return null;}}
      }
      const result=game.confirmObservedSubmit({station:t.station,visit:t.visit,side:t.side,custodyToken:t.token});
      transfer=null;
      if(result?.ok){key.status=result.state?.keys?.[t.station-1]?.status==='delivered'?'delivered':'held';key.holder=key.status==='delivered'?key.recipient:key.owner;delete key.transferToken;}
      else{key.status='held';key.holder=key.owner;delete key.transferToken;}
      opts.onCapture?.(result?.ok?1:0,result?.code||'rejected',t.side);return result;
    }
    function held(actor,cfg){
      const a=actor||nav.actors.get(cfg?.sender),key=keyRecord(cfg?.keyId);if(!connectedState()||!a||!key||key.holder!==a.id||key.status!=='held')return false;
      const witness=nativeLedger?.verify?.(cfg?.keyId);if(!witness||witness.ok!==true||witness.holderId!==a.id||witness.actualHandContact!==true||witness.attached!==true)return false;
      if(nativeTransfer&&!nativeTransfer.held?.(cfg?.keyId))return false;
      return a.original===true&&a.id===key.owner;
    }
    function inspect(){return {connected:connectedState(),nativeConnected,openingToken,transfer:transfer&&{station:transfer.station,visit:transfer.visit,keyId:transfer.keyId,side:transfer.side,progress:transfer.progress,duration:transfer.duration},keys:[...keys.values()].map(k=>({...k})),nativeRows:nativeLedger?.rows?.()||[],nativeTransfer:nativeTransfer?.inspect?.()||null};}
    function nativeIssue(id,holder,hand='R'){const out=nativeTransfer?.issue?.(id,holder,hand)||{ok:false,code:'native_transfer_unavailable'};refreshNative();return out;}
    function nativeStep(id,dt){const out=nativeTransfer?.step?.(id,dt)||{ok:false,code:'native_transfer_unavailable'};refreshNative();return out;}
    return {installOpening,disconnect,connected:connectedState,nativePhysicalConnected:()=>refreshNative(),nativeIssue,nativeStep,nativeHeld:id=>nativeTransfer?.held?.(id)===true,nativeStart:nativeTransfer?.startTransit,nativeSeat:nativeTransfer?.seat,nativeAdvance:nativeTransfer?.advance,nativePresent:nativeTransfer?.present,nativeReceive:nativeTransfer?.receive,nativeRollback:nativeTransfer?.rollback,choose,record,begin,update,cancel,held,inspect,keys};
  }
  return {create};
});
