/* Native custody registry, not an authority to award game score.
 * IDs are immutable original mesh references, never lookup by visual label
 * after a key leaves the table. A hand must touch the actual mesh, and the
 * same object must be attached below the actual named rig hand. */
(function(G){'use strict';
function create(T,{keys,actors,cast,Game,scene}={}){
 const entries=new Map(),roster=new Map(),V=(...x)=>new T.Vector3(...x);
 if(!scene?.isObject3D||!Array.isArray(keys)||keys.length!==6||!cast||!Game?.PAIRS)throw Error('native key inventory missing');
 const below=(o,p)=>{for(let q=o;q;q=q.parent)if(q===p)return true;return false;};
 for(const a of actors||[]){if(!a?.isObject3D||roster.has(a.name))throw Error('duplicate or invalid native rig');roster.set(a.name,a);}
 const uuid=new Set();
 for(let i=1;i<=6;i++){const k=keys.find(o=>o.name==='ship.key_'+i&&o.userData.keyIndex===i),blade=k?.getObjectByName('Key.unique_cut_alloy'),grip=k?.getObjectByName('key.grip');if(!k||!blade?.isMesh||!grip||uuid.has(k.uuid)||!below(k,scene))throw Error('missing or duplicate native key K'+i);uuid.add(k.uuid);
  entries.set('K'+i,{key:k,blade,grip,test:G.EP07KeyContactV40.create(T,blade),source:'orig:'+Game.PAIRS[i-1][0],receiver:'orig:'+Game.PAIRS[i-1][1],holder:null,hand:null,rig:null,phase:'unissued',frame:null});}
 const initial=new Map([...entries].map(([id,e])=>[id,{parent:e.key.parent,p:e.key.position.clone(),q:e.key.quaternion.clone(),s:e.key.scale.clone(),visible:e.key.visible}]));
 function reset(){for(const [id,e] of entries){const c=initial.get(id);if(!c)continue;if(e.key.parent!==c.parent)c.parent.add(e.key);e.key.position.copy(c.p);e.key.quaternion.copy(c.q);e.key.scale.copy(c.s);e.key.visible=c.visible;e.key.updateWorldMatrix(true,true);e.holder=null;e.hand=null;e.rig=null;e.phase='unissued';e.frame=null;delete e.shuttle;delete e.transferToken;delete e.keeper;e.storageSafe=false;}return true;}
 function native(e,id,hand){const rig=roster.get(id),n=rig&&cast.native(rig),mark=n?.[hand==='L'?'handL':'handR'],fold=n?.[hand==='L'?'foldL':'foldR'];if(!e||!rig||!mark||!fold||!['L','R'].includes(hand))return null;
   const parent=mark.parent,valid=below(parent,rig)&&below(e.key,scene),marker=mark.getWorldPosition(V()),grip=e.grip.getWorldPosition(V()),surface=e.test.hand(n,hand),markerError=marker.distanceTo(grip);return{rig,parent,fold,mark,valid,markerError,surface,contact:valid&&surface.ok&&markerError<=.012,attached:below(e.key,parent)};
 }
 function handOccupied(id,hand,except=null){const rig=roster.get(id),n=rig&&cast.native(rig),mark=n?.[hand==='L'?'handL':'handR'];if(!mark||!['L','R'].includes(hand))return true;
  // Physical ownership is exclusive even if a stale logical row has not yet
  // cleared; another original key cannot occupy the same hand parent.
  for(const [kid,e] of entries)if(kid!==except&&(below(e.key,mark.parent)||(e.phase==='held'&&e.holder===id&&e.hand===hand)))return true;
  return false;}
 // Capture the exact object-parent/local transform and every custody row
 // field. Rollback restores the actual original object, not a replacement.
 function checkpoint(e){return{parent:e.key.parent,p:e.key.position.clone(),q:e.key.quaternion.clone(),s:e.key.scale.clone(),fields:{...e}};}
 function restore(e,c){if(e.key.parent!==c.parent)c.parent.add(e.key);e.key.position.copy(c.p);e.key.quaternion.copy(c.q);e.key.scale.copy(c.s);e.key.updateWorldMatrix(true,true);for(const k of Object.keys(e))if(!(k in c.fields))delete e[k];Object.assign(e,c.fields);}
 function setHeld(e,id,hand,{attach=false}={}){const kid='K'+e.key.userData.keyIndex;if(handOccupied(id,hand,kid))return false;const w=native(e,id,hand);if(!w?.contact)return false;const before=checkpoint(e);try{
   if(attach&&!w.attached){const p=e.key.getWorldPosition(V()),q=e.key.getWorldQuaternion(new T.Quaternion());w.parent.attach(e.key);if(e.key.getWorldPosition(V()).distanceTo(p)>.00001||e.key.getWorldQuaternion(new T.Quaternion()).angleTo(q)>.0001){restore(e,before);return false;}}
   const n=native(e,id,hand);if(!n?.contact||!n.attached){restore(e,before);return false;}
   e.holder=id;e.rig=n.rig;e.hand=hand;e.phase='held';e.storageSafe=false;e.frame={p:e.key.position.clone(),q:e.key.quaternion.clone(),s:e.key.scale.clone(),fold:n.fold.quaternion.clone()};return true;
 }catch{restore(e,before);return false;}}
 function issue(id,holder,hand){const e=entries.get(id);return !!(e&&e.phase==='unissued'&&holder===e.source&&setHeld(e,holder,hand,{attach:true}));}
 // Start only from the registry's actual original hand. May be invoked before
 // the existing shaft removes the key from that hand; formal state must still
 // independently prove full slot stroke, both grips, and every carrier frame.
 function begin(id,holder,shuttle){const e=entries.get(id);if(!e||e.phase!=='held'||e.holder!==e.source||e.holder!==holder||!verify(id).ok||!shuttle?.swivel?.isObject3D||!shuttle.active||shuttle.key!==e.key||shuttle.active.uuid!==e.key.uuid)return false;
  e.phase='transit';e.shuttle=shuttle;e.frame=null;return true;}
 // Physical receipt cannot transfer custody to mirror. Same original key
 // must already have completed the actual jaw/rotation/release mechanism.
 function receive(id,actor,hand){const e=entries.get(id),s=e?.shuttle;if(!e||e.phase!=='transit'||actor!==e.receiver||!s?.active?.released||s.key!==e.key||s.active.progress<1-1e-6||s.active.jaws>.00001||s.active.extension<s.stroke-.0001||s.active.presentation<.9999)return false;
  return setHeld(e,actor,hand);}
 function returned(id,actor,hand){const e=entries.get(id),s=e?.shuttle;if(!e||e.phase!=='transit'||actor!==e.source||!s?.active?.returning||s.active.seated||s.active.released||s.active.progress>1e-6||s.key!==e.key)return false;return setHeld(e,actor,hand,{attach:true});}
 function cancelBeforeRelease(id,actor,hand){const e=entries.get(id),s=e?.shuttle;if(!e||e.phase!=='transit'||actor!==e.source||!s?.active||s.active.seated||s.active.released||s.active.progress>1e-7||s.key!==e.key)return false;return setHeld(e,actor,hand);}
 function stow(id,actor,keeper){const e=entries.get(id);if(!e||e.phase!=='held'||e.holder!==actor||!verify(id).ok||keeper?.rig!==e.rig||!below(keeper.group,e.rig)||!keeper.closeWitness(e.key)?.ok)return false;
  const before=checkpoint(e),p=e.key.getWorldPosition(V()),q=e.key.getWorldQuaternion(new T.Quaternion());
  const ok=keeper.admit(e.key,()=>{keeper.group.attach(e.key);if(e.key.getWorldPosition(V()).distanceTo(p)>.00001||e.key.getWorldQuaternion(new T.Quaternion()).angleTo(q)>.0001)return false;
   e.phase='stowed';e.storageSafe=false;e.hand=null;e.keeper=keeper;e.frame={p:e.key.position.clone(),q:e.key.quaternion.clone(),s:e.key.scale.clone()};return verify(id).ok;});
  if(!ok)restore(e,before);return ok;
 }
 function abortStowStep(id,actor,keeper,q){const e=entries.get(id);if(!e||e.phase!=='held'||e.holder!==actor||keeper?.rig!==e.rig||keeper.pendingKey!==e.key||keeper.occupied||!verify(id).ok)return false;
  return keeper.abortCaptureStep(e.key,q,()=>verify(id).ok);}
 // V45 stationary two-stage storage. A seated but unsecured key is
 // physically present and retained, but must never satisfy inventory.
 function restingWitness(id){const e=entries.get(id);if(!e||e.phase!=='resting')return{ok:false,phase:e?.phase||'unknown'};const w=e.keeper?.restWitness(e.key),still=e.restPose&&e.rig.position.distanceTo(e.restPose.p)<.003&&e.rig.quaternion.angleTo(e.restPose.q)<.02,stable=still&&e.key.parent===e.keeper?.group&&below(e.rig,scene)&&below(e.keeper.group,e.rig)&&roster.get(e.holder)===e.rig&&e.key.position.distanceTo(e.frame.p)<1e-6&&e.key.quaternion.angleTo(e.frame.q)<1e-5&&e.key.scale.distanceTo(e.frame.s)<1e-6;
  return{ok:!!(stable&&w?.ok),phase:'resting',keyUUID:e.key.uuid,holderId:e.holder,rigUUID:e.rig.uuid,storageWitness:w,attached:stable};}
 function beginStow(id,actor,keeper){const e=entries.get(id);if(!e||e.phase!=='held'||e.holder!==actor||!verify(id).ok||keeper?.rig!==e.rig||!below(keeper.group,e.rig))return false;
  const before=checkpoint(e),p=e.key.getWorldPosition(V()),q=e.key.getWorldQuaternion(new T.Quaternion()),ok=keeper.beginRest(e.key,()=>{keeper.group.attach(e.key);if(e.key.getWorldPosition(V()).distanceTo(p)>.00001||e.key.getWorldQuaternion(new T.Quaternion()).angleTo(q)>.0001)return false;e.phase='resting';e.storageSafe=false;e.restPose={p:e.rig.position.clone(),q:e.rig.quaternion.clone()};e.hand=null;e.keeper=keeper;e.frame={p:e.key.position.clone(),q:e.key.quaternion.clone(),s:e.key.scale.clone()};return restingWitness(id).ok;});
  if(!ok)restore(e,before);return ok;}
 function beginUnseal(id,actor){const e=entries.get(id);if(!e||e.phase!=='stowed'||e.storageSafe!==true||e.holder!==actor||!verify(id).ok)return false;const before=checkpoint(e),ok=e.keeper.beginUnseal(e.key,()=>{e.phase='resting';e.restPose={p:e.rig.position.clone(),q:e.rig.quaternion.clone()};return restingWitness(id).ok;});if(!ok)restore(e,before);return ok;}
 function restingStep(id,actor,q){const e=entries.get(id);return !!(e&&e.holder===actor&&restingWitness(id).ok&&e.keeper.restingStep(e.key,q));}
 function finishStow(id,actor){const e=entries.get(id);if(!e||e.holder!==actor||!restingWitness(id).ok)return false;const before=checkpoint(e),ok=e.keeper.finishRest(e.key,()=>{e.phase='stowed';e.storageSafe=true;e.restPose=null;return verify(id).ok;});if(!ok)restore(e,before);return ok;}
 function retrieve(id,actor,hand){const e=entries.get(id);if(!e||!['stowed','resting'].includes(e.phase)||e.phase==='resting'&&!restingWitness(id).ok||e.holder!==actor||e.keeper?.occupied!==e.key||e.keeper.progress>1e-8||e.key.parent!==e.keeper.group||handOccupied(actor,hand,id)||!native(e,actor,hand)?.contact)return false;
  const k=e.keeper,before=checkpoint(e),ok=k.release(e.key,()=>setHeld(e,actor,hand,{attach:true}));
  if(!ok){restore(e,before);return false;}e.keeper=null;return true;
 }
 function verify(id){const e=entries.get(id);if(e?.phase==='resting')return{...restingWitness(id),ok:false,inventoryReady:false};if(e?.phase==='stowed'){
  const stable=e.key.parent===e.keeper?.group&&below(e.keeper.group,e.rig)&&below(e.rig,scene)&&roster.get(e.holder)===e.rig&&e.keeper.occupied===e.key&&e.key.position.distanceTo(e.frame.p)<1e-6&&e.key.quaternion.angleTo(e.frame.q)<1e-5&&e.key.scale.distanceTo(e.frame.s)<1e-6,w=e.keeper.closeWitness(e.key);
  return {ok:!!(stable&&w.ok),phase:'stowed',keyUUID:e.key.uuid,holderId:e.holder,rigUUID:e.rig.uuid,hand:null,actualHandContact:false,storageWitness:w,storageSafe:e.storageSafe===true,attached:!!stable};}
 if(!e||e.phase!=='held')return{ok:false,phase:e?.phase||'unknown'};const w=native(e,e.holder,e.hand);const stable=!!w&&e.key.parent===w.parent&&e.rig===w.rig&&e.key.position.distanceTo(e.frame.p)<1e-6&&e.key.quaternion.angleTo(e.frame.q)<1e-5&&e.key.scale.distanceTo(e.frame.s)<1e-6;
  return{ok:!!(stable&&w?.contact&&w.attached),phase:e.phase,keyUUID:e.key.uuid,keyParentUUID:e.key.parent?.uuid||null,handParentUUID:w?.parent?.uuid||null,holderId:e.holder,rigUUID:e.rig.uuid,hand:e.hand,actualHandContact:!!w?.contact,attached:!!w?.attached,stable,markerError:w?.markerError,surface:w?.surface};}
 // Use after actual actor animation update to preserve the physical closed
 // hand while walking/riding. No world reparent, position or key teleport.
 // Refuse if actor was replaced, hold changed or its contact is invalid.
 function maintain(id){const e=entries.get(id);if(!e||e.phase!=='held')return false;const n=cast.native(e.rig),fold=n?.[e.hand==='L'?'foldL':'foldR'];if(!fold)return false;fold.quaternion.copy(e.frame.fold);e.rig.updateWorldMatrix(true,true);return verify(id).ok;}
 // Any previously issued original key must remain physically under its
 // recorded holder; another unresolved transit can never be ignored.
 function inventoryValid(except=null,{requireAll=false}={}){for(const [id,e] of entries){if(id===except)continue;if(e.phase==='unissued'&&!requireAll){if(!below(e.key,scene))return false;continue;}if(!verify(id).ok)return false;if(requireAll){if(e.phase==='stowed'&&e.storageSafe!==true)return false;for(let p=e.key;p;p=p.parent){if(!p.visible)return false;if(p===scene)break;}}}return true;}
 function rows(){return [...entries.keys()].map(id=>({id,...verify(id),uuid:entries.get(id).key.uuid}));}
 return Object.freeze({issue,begin,receive,stow,retrieve,beginStow,beginUnseal,restingStep,finishStow,restingWitness,abortStowStep,handOccupied,inventoryValid,returned,cancelBeforeRelease,verify,maintain,rows,reset,physicallyCertified:false});}
G.EP07NativeKeyLedgerV42={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07NativeKeyLedgerV42;
})(typeof window!=='undefined'?window:globalThis);
