/* Formal native witness assembly candidate. The actual scene supplies objects
 * and committed mechanical frame events; never use authorial route answers
 * to assign an actor to a face. Missing evidence stays false.
 * This module is deliberately incapable of opening the formal gate.
 */
(function(G){'use strict';function create(T,{ship,rooms,transfer,cast,recipientGrips,nav,rigFor,readClock,bodyCertificate,observation,acoustics,keyCustody,nativeKeyLedger,keys}={}){
 const root=ship?.group||ship,V=(...a)=>new T.Vector3(...a),W=o=>o?.isObject3D?o.getWorldPosition(V()):null,arr=p=>p?.toArray()||null;
 const room=face=>rooms?.[face==='lower'?1:0],valid=o=>!!o?.isObject3D;
 const byName=id=>typeof rigFor==='function'?rigFor(id):null;
 const knownKeys=new Map();if(Array.isArray(keys)){for(const o of keys)if(/^ship\.key_[1-6]$/.test(o.name)&&!knownKeys.has(o.userData.keyIndex))knownKeys.set(o.userData.keyIndex,o);}else root?.traverse(o=>{if(/^ship\.key_[1-6]$/.test(o.name))knownKeys.set(o.userData.keyIndex,o);});
 const objectIds=new WeakMap();let seq=0,frame=-1,last=null;
 const uid=o=>{if(!objectIds.has(o))objectIds.set(o,'native-nav-object-'+(++seq));return objectIds.get(o);};
 const below=(o,parent)=>{if(!o||!parent)return false;for(let q=o;q;q=q.parent)if(q===parent)return true;return false;};
 const metrics=new WeakMap();
 function contactMesh(mesh){if(!mesh?.isMesh||!mesh.geometry||!G.EP07KeyContactV40)return null;let q=metrics.get(mesh);if(!q){q=EP07KeyContactV40.create(T,mesh);metrics.set(mesh,q);}return q;}
 function meshGrip(rig,hand,hardware){
  const native=rig&&cast.native(rig),mesh=hardware?.knob,anchor=hardware?.anchor;
  if(!native||!mesh?.isMesh||!valid(anchor)||!below(anchor,mesh)&&anchor.parent!==mesh.parent)return {contact:false,reason:'not_actual_handle'};
  const h=cast.handWorld(rig,hand),a=W(anchor),measure=contactMesh(mesh)?.hand(native,hand);
  return{contact:!!(measure?.ok&&h&&a&&h.distanceTo(a)<=.035),knobUUID:mesh.uuid,anchorUUID:anchor.uuid,rigUUID:rig.uuid,hand,marker:arr(h),anchor:arr(a),markerError:h?.distanceTo(a),surface:measure||null};
 }
 function senderHandle(face){const d=room(face),pivot=d?.parts?.handles?.[1],knob=pivot?.getObjectByName('physical_grip_knob_1')||pivot?.children.find(o=>o.isMesh&&o.geometry.type==='LatheGeometry'),anchor=pivot?.getObjectByName('grip_1');return{knob,anchor};}
 function actualSelector(face,rig,which='R'){const d=room(face),lever=d?.parts?.selector,knob=lever?.children.find(o=>o.isMesh&&o.geometry.type==='SphereGeometry'),anchor=d?.anchors?.selector,angle=lever?.rotation.x;
  const contact=meshGrip(rig,which,{knob,anchor}),route=angle<0?'up':'down';
  return {route:Math.abs(Math.abs(angle)-.29)<.008?route:null,actorId:rig?.name,contact:contact.contact,atDetent:Number.isFinite(angle)&&Math.abs(Math.abs(angle)-.29)<.008,angle,geometry:contact};
 }
 function actualKeyHand(rig,key,which='R'){
  const known=key?.isObject3D&&knownKeys.get(key.userData.keyIndex)===key,n=rig&&cast.native(rig),blade=known?key.getObjectByName('Key.unique_cut_alloy'):null,w=n?contactMesh(blade)?.hand(n,which):null,h=n?.[which==='L'?'handL':'handR'];
  return {keyId:known?'K'+key.userData.keyIndex:null,keyUUID:known?key.uuid:null,actualHandContact:w?.ok===true,parentedToActualHand:known&&below(key,h?.parent),geometry:w||null,rigUUID:rig?.uuid||null};
 }
 function slotProof(face,key){const d=room(face),slot=d?.anchors?.keySlot,blade=key?.getObjectByName('Key.unique_cut_alloy');if(!slot||!blade?.isMesh||knownKeys.get(key.userData.keyIndex)!==key)return{pushedFully:false,reason:'missing_native_slot_or_key'};
  d.group.updateWorldMatrix(true,false);blade.updateWorldMatrix(true,false);
  const s=d.group.worldToLocal(W(slot)),inv=d.group.matrixWorld.clone().invert().multiply(blade.matrixWorld),a=blade.geometry.attributes.position;let minY=Infinity,maxY=-Infinity,near=0,out=0;
  for(let i=0;i<a.count;i++){const p=V().fromBufferAttribute(a,i).applyMatrix4(inv);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);if(Math.abs(p.y-s.y)<=.012){near++;if(Math.abs(p.x-s.x)>.056||Math.abs(p.z-s.z)>.012)out++;}}
  const grip=d.group.worldToLocal(W(key.getObjectByName('key.grip'))),depth=s.y-minY,ringAbove=grip.y-s.y;
  // The ring must stay above the plate. Actual blade tip insertion, not
  // forcing the entire ring through the aperture. Full-stroke range requires
  // calibration on the native throat/seat, so no formal flag is exported.
  return {pushedFully:depth>=.055&&depth<=.090&&ringAbove>=0&&ringAbove<=.065&&near>0&&out===0&&d.parts.interlock61?.lid?.userData.closed===false,depth,ringAbove,near,out,slotUUID:slot.uuid,minY,maxY,certified:false};
 }
 function actualRecorder(face,rig,which='R'){const d=room(face),button=d?.parts?.recordKey,n=rig&&cast.native(rig),p=n?.[which==='L'?'handL':'handR']?.parent?.children.find(o=>o.isMesh&&/palm$/.test(o.name));const m=p?contactMesh(button)?.measure(p):null;
  const contact=!!(m&&m.gap<=.003&&Math.max(m.maxPenetration,m.reversePenetration)<=.0025&&button.position.z<=.2215);
  return{atControls:contact,contact,buttonUUID:button?.uuid||null,stroke:button?Math.max(0,.227-button.position.z):0,sample:null,geometry:m||null,reason:'no authenticated microphone PCM sample'};
 }
 function actorRows(){let out=[];for(const [id,a] of nav?.actors||[]){const r=byName(id);if(!r||r.name!==id)continue;const p=nav.world(a),q=W(r),cert=bodyCertificate?.(a,r);const position=[p?.x,p?.y,p?.z];const agree=q&&position.every(Number.isFinite)&&q.distanceTo(V(...position))<.02;
   out.push({id,actorUUID:uid(a),rigUUID:r.uuid,face:a.layer,frame:a.frame==='ship'?'blue':a.frame,position,active:r.visible!==false,supported:!!(agree&&cert?.supported===true),collisionFree:!!(agree&&cert?.collisionFree===true),poseAgrees:!!agree});}
  return out;
 }
 function resolveWindows(st,m){const pair=G.EP07Game.PAIRS[st.station-1];if(!pair)return{};const rows={};for(const side of ['original','mirror']){
   const senderId=(side==='original'?'orig:':'mirror:')+pair[0],src=m.find(a=>a.id===senderId),rig=byName(senderId),face=src?.face,circuit=face==='lower'?'mirror':face==='upper'?'original':null;
   // Route derives from physical lever detent. Actual partner on selected
   // layer, never Game.correctRoute/privateAssignment used to pick identity.
   const sourceGripHand=face==='lower'?'R':'L',sourceKeyHand=face==='lower'?'L':'R',selector=face?actualSelector(face,rig,sourceKeyHand):{route:null,contact:false,atDetent:false};
   const dest=selector.route==='up'?'upper':selector.route==='down'?'lower':null;
   const matches=m.filter(a=>(a.id==='orig:'+pair[1]||a.id==='mirror:'+pair[1])&&a.face===dest&&a.active);
   const rx=matches.length===1?matches[0]:null,receiver=rx?byName(rx.id):null,hardware=dest&&circuit?recipientGrips?.get(dest,circuit):null;
   const sg=face?meshGrip(rig,sourceGripHand,senderHandle(face)):{contact:false},rg=meshGrip(receiver,'L',hardware);
   const k=knownKeys.get(st.station),kh=side==='original'?actualKeyHand(rig,k,sourceKeyHand):{actualHandContact:false,keyUUID:null},sp=face&&side==='original'?slotProof(face,k):{pushedFully:false};
   const view=observation?.measure?.({actor:rig,physicalFace:face,station:st.station,visit:st.visit})||{atEyepoint:false,aperture:false,physicalPath:false,relay:false,visible:[]};
   const audio=acoustics?.measure?.({actor:rig,physicalFace:face,station:st.station,visit:st.visit,receiver})||{privateConnected:false,atMic:false,voiceAllowed:false,receivers:{}};
   const recording=face?actualRecorder(face,rig):{atControls:false,contact:false,sample:null};
   rows[side]={station:st.station,visit:st.visit,physicalFace:face||null,sourceCircuit:circuit,bridgeSupported:false,selector,view,audio,recording,handoff:{keyId:kh.keyId,keyUUID:kh.keyUUID,cradleUUID:null,senderId,receiverId:rx?.id||null,route:selector.route,senderPosition:src?.position||null,receiverPosition:rx?.position||null,senderGrip:sg.marker||null,receiverGrip:rg.marker||null,senderAnchor:sg.anchor||null,receiverAnchor:rg.anchor||null,senderHeld:sg.contact===true,receiverHeld:rg.contact===true,pushedFully:sp.pushedFully===true,physicallyCertified:false,phase:'sender',progress:0,holderId:kh.parentedToActualHand&&kh.actualHandContact?senderId:null,sourceReleased:false,sourceKeyContact:kh,sourceGripWitness:sg,receiverGripWitness:rg,slotWitness:sp,blocking:'full continuous physical custody/bridge/observation/audio unproven'}};
  }
  if(rows.original?.physicalFace===rows.mirror?.physicalFace){for(const w of Object.values(rows))w.handoff.blocking='two source identities incorrectly occupy same physical booth';}
  return rows;
 }
 function commitNativeFrame(){let s=readClock?.(),a=actorRows();if(!s||!Number.isFinite(s.elapsed)||!Number.isInteger(s.station)||s.station<1||s.station>6)return false;last={frame:++frame,actors:a,windows:resolveWindows(s,a),keys:nativeKeyLedger?.rows?.().filter(k=>k.ok===true)||[],gate:null,blueBoarding:null,sample:null,voiceActive:null,longCue:false,boarding:{},returns:{}};return true;}
 return{commitNativeFrame,read:()=>last,beginTransfer:()=>false,requestReturn:()=>false,measureGrip:meshGrip,actualKeyHand,slotProof,actualRecorder,actualSelector,actorRows,physicallyCertified:false};
}
G.EP07FormalPhysicalWitnessV41={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07FormalPhysicalWitnessV41})(typeof window!=='undefined'?window:globalThis);
