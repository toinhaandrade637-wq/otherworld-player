/* V43 isolated, geometry-bound private-window audio transport.
 * Not voice recognition or an answer table. No browser microphone permission,
 * no speaker impersonation, no automatic score or formal certification.
 * Audio inputs must be existing AudioNodes (native foley, authorized speech,
 * or test source); recording taps the same private bus that is heard.
 */
(function(G){'use strict';
const FACES=['upper','lower'], circuit=f=>f==='upper'?'original':'mirror',
  key=(source,destination)=>source+':'+destination;
function bindGeometry(T,{ship,rooms,transfer,recipientGrips,cast,readClock,readActor,actorProof}={}){
 if(!ship?.group||rooms?.length!==2||!transfer?.group||!recipientGrips?.get||!cast?.native||typeof readClock!=='function'||typeof readActor!=='function'||typeof actorProof!=='function')return null;
 const root=ship.group,V=(...a)=>new T.Vector3(...a);
 const valid=o=>!!o?.isObject3D&&o.uuid&&o.parent;
 const world=o=>o?.getWorldPosition?.(V())||null;
 const senderPorts={},receiverPorts={};
 for(const f of FACES){
  const d=rooms[f==='upper'?0:1],rec=d.parts?.recorder,button=d.parts?.recordKey,shutter=d.parts?.curtains?.[1],foot=d.anchors?.cellOperator;
  if(!valid(rec)||!valid(button)||!valid(shutter)||!valid(foot))return null;
  // Existing recorder front panel, native window shutter and foot-mark are
  // separate physical objects; not a new invisible interaction volume.
  senderPorts[f]={rec,button,shutter,foot,room:d,id:rec.uuid};
  for(const dst of FACES){
   const r=recipientGrips.get(dst,circuit(f));
   if(!valid(r?.flange)||!valid(r?.anchor)||!valid(r?.knob))return null;
   receiverPorts[key(f,dst)]={...r,id:r.flange.uuid};
  }
 }
 if(new Set(Object.values(receiverPorts).map(x=>x.id)).size!==4)return null;
 const under=(object,parent)=>{for(let q=object;q;q=q.parent)if(q===parent)return true;return false;};
 function row(id,f,station,isSource){
  const q=readActor(id),proof=q&&actorProof(q);
  if(!q||typeof q.actorUUID!=='string'||q.id!==id||q.face!==f||!(isSource?['blue','ship'].includes(q.frame):['blue','ship','station'+station].includes(q.frame))||!proof?.supported||!proof?.collisionFree||!valid(q.rig)||q.rigUUID!==q.rig.uuid||q.rig.visible===false||!Array.isArray(q.position)||q.position.length!==3||!q.position.every(Number.isFinite))return null;
  const p=world(q.rig);if(!p||p.distanceTo(V(...q.position))>.025)return null;
  const native=cast.native(q.rig),head=world(native?.head);if(!head)return null;
  return{...q,p,head};
 }
 function measure(f,dst){
  const c=readClock(),a=senderPorts[f],b=receiverPorts[key(f,dst)];
  const deny=reason=>({ok:false,reason,sourceFace:f,destinationFace:dst,physicallyCertified:false});
  if(!a||!b||!c?.docked||!Number.isFinite(c.elapsed)||!Number.isFinite(c.dockEnd)||c.elapsed>=c.dockEnd||!Number.isInteger(c.station)||!Number.isInteger(c.visit))return deny('not_current_dock');
  if(!under(a.rec,root)||!under(a.shutter,root)||!under(b.flange,root))return deny('physical_terminal_missing');
  // The communication flap, not the authorial answer or key-route lever,
  // controls whether this independent private circuit may carry sound.
  if(a.shutter.scale.y>.060)return deny('communication_shutter_closed');
  const sourceId=c.sources?.[f],receiverId=c.receivers?.[dst];
  if(!sourceId||!receiverId||sourceId===receiverId)return deny('actual_named_occupants_missing');
  const source=row(sourceId,f,c.station,true),receiver=row(receiverId,dst,c.station,false);if(!source||!receiver||source.rigUUID===receiver.rigUUID)return deny('unsupported_or_replaced_actor');
  const side=source.id.startsWith('orig:')?'original':source.id.startsWith('mirror:')?'mirror':null;
  if(!side||c.locked?.[side]||c.closed?.[side])return deny('window_locked_or_closed');
  // Match the existing physical receipt-grip interaction radius (.78m); opposite
  // windows are still tested independently and never inferred by answer.
  const srcFoot=world(a.foot),rx=world(b.flange);
  if(!srcFoot||!rx)return deny('physical_port_point_absent');const distances={sourceFoot:source.p.distanceTo(srcFoot),sourceHead:source.head.distanceTo(world(a.rec)),receiverHorizontal:Math.hypot(receiver.p.x-rx.x,receiver.p.z-rx.z),receiverHead:receiver.head.distanceTo(rx)};
  if(distances.sourceFoot>.95||distances.sourceHead>1.65||distances.receiverHorizontal>.78||distances.receiverHead>1.65)return {...deny('not_at_real_port'),distances};
  return{ok:true,sourceFace:f,destinationFace:dst,sourceId,receiverId,sourceRig:source.rigUUID,receiverRig:receiver.rigUUID,sourceActorUUID:source.actorUUID,receiverActorUUID:receiver.actorUUID,sourceUUID:a.id,receiverUUID:b.id,side,station:c.station,visit:c.visit,elapsed:c.elapsed,dockEnd:c.dockEnd,
    // Real electrical routing can be audited independently. Actual speech,
    // the physical wired transducers and complete formal input are not certified.
    physicallyCertified:false};
 }
 return{measure,senderPorts,receiverPorts,physicallyCertified:false};
}
function createGraph({audioContext:ac,measure}={}){
 if(!ac?.createGain||typeof measure!=='function')return null;
 const nodes=new Set(),inputs={},heard={},record={},gates={},attached=new Map();
 let closed=false,stamp=0;
 const g=(gain=1)=>{const n=ac.createGain();n.gain.value=gain;nodes.add(n);return n;};
 for(const f of FACES){inputs['sender:'+f]=g();heard['sender:'+f]=g();record[f]=g();
  heard['sender:'+f].connect(record[f]);
  // The outgoing microphone is also tapped into the same private recorder mixer.
  const local=g(0);inputs['sender:'+f].connect(local);local.connect(record[f]);gates['record:'+f]={local};}
 for(const f of FACES)for(const dst of FACES){const k=key(f,dst),port='receiver:'+k;
  inputs[port]=g();heard[port]=g();
  const forward=g(0),reverse=g(0);
  inputs['sender:'+f].connect(forward);forward.connect(heard[port]);
  inputs[port].connect(reverse);reverse.connect(heard['sender:'+f]);gates[k]={forward,reverse,proof:null};
 }
 function same(a,b){return !!(a&&b&&a.sourceId===b.sourceId&&a.receiverId===b.receiverId&&a.sourceRig===b.sourceRig&&a.receiverRig===b.receiverRig&&a.sourceActorUUID===b.sourceActorUUID&&a.receiverActorUUID===b.receiverActorUUID&&a.sourceUUID===b.sourceUUID&&a.receiverUUID===b.receiverUUID&&a.station===b.station&&a.visit===b.visit);}
 function valid(p,f,d){return !!(p?.ok===true&&p.sourceFace===f&&p.destinationFace===d&&typeof p.sourceId==='string'&&typeof p.receiverId==='string'&&p.sourceId!==p.receiverId&&typeof p.sourceRig==='string'&&typeof p.receiverRig==='string'&&typeof p.sourceActorUUID==='string'&&typeof p.receiverActorUUID==='string'&&p.sourceRig!==p.receiverRig&&typeof p.sourceUUID==='string'&&typeof p.receiverUUID==='string'&&Number.isFinite(p.elapsed)&&Number.isFinite(p.dockEnd)&&p.elapsed<p.dockEnd&&Number.isInteger(p.station)&&Number.isInteger(p.visit));}
 function identity(port,p){return port.startsWith('sender:')?{actor:p.sourceId,rig:p.sourceRig,identity:p.sourceActorUUID,station:p.station,visit:p.visit}:{actor:p.receiverId,rig:p.receiverRig,identity:p.receiverActorUUID,station:p.station,visit:p.visit};}
 function drop(port){const a=attached.get(port);if(!a)return;try{a.node.disconnect(inputs[port]);}catch{}attached.delete(port);}
 function refresh(){
  if(closed)return false;stamp++;
  const active={upper:false,lower:false},proofs={};
  for(const f of FACES)for(const d of FACES){const k=key(f,d),x=gates[k],p=measure(f,d),ok=valid(p,f,d);
   if(x.proof&&!same(x.proof,p))drop('receiver:'+k);
   x.proof=ok?{...p}:null;x.forward.gain.value=x.reverse.gain.value=ok?.80:0;
   if(ok){active[f]=true;proofs[k]={sourceId:p.sourceId,receiverId:p.receiverId,station:p.station,visit:p.visit,sourceUUID:p.sourceUUID,receiverUUID:p.receiverUUID};}
  }
  for(const f of FACES){gates['record:'+f].local.gain.value=active[f]?.8:0;const port='sender:'+f,old=attached.get(port)?.scope,next=proofFor(port);if(old&&(!next||old.actor!==next.sourceId||old.rig!==next.sourceRig||old.identity!==next.sourceActorUUID||old.station!==next.station||old.visit!==next.visit))drop(port);}
  for(const [port,a] of attached){const p=proofFor(port),want=p&&identity(port,p);if(!want||Object.keys(want).some(k=>want[k]!==a.scope[k]))drop(port);}
  return{stamp,proofs,active,physicallyCertified:false};
 }
 function proofFor(port){
  if(port.startsWith('sender:')){const f=port.slice(7);return FACES.map(d=>gates[key(f,d)]?.proof).find(Boolean)||null;}
  if(port.startsWith('receiver:'))return gates[port.slice(9)]?.proof||null;return null;
 }
 function attach(port,node,id,rigUUID,actorUUID){
  refresh();const p=proofFor(port),expect=p&&identity(port,p);
  if(!p||!inputs[port]||!node||node.context!==ac||typeof node.connect!=='function'||expect.actor!==id||expect.rig!==rigUUID||expect.identity!==actorUUID)return false;
  drop(port);node.connect(inputs[port]);attached.set(port,{node,scope:expect});return true;
 }
 function recipientBus(source,destination){return heard['receiver:'+key(source,destination)]||null;}
 function senderBus(source){return heard['sender:'+source]||null;}
 function recordBus(source){return record[source]||null;}
 function close(){if(closed)return;closed=true;for(const p of [...attached.keys()])drop(p);for(const n of nodes){try{n.disconnect()}catch{}}}
 return{refresh,attach,drop,recipientBus,senderBus,recordBus,close,physicallyCertified:false};
}
const api={bindGeometry,createGraph};G.EP07PrivateAcousticsV43=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
