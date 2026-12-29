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
 function native(e,id,hand){const rig=roster.get(id),n=rig&&cast.native(rig),mark=n?.[hand==='L'?'handL':'handR'],fold=n?.[hand==='L'?'foldL':'foldR'];if(!e||!rig||!mark||!fold||!['L','R'].includes(hand))return null;
   const parent=mark.parent,valid=below(parent,rig)&&below(e.key,scene),marker=mark.getWorldPosition(V()),grip=e.grip.getWorldPosition(V()),surface=e.test.hand(n,hand),markerError=marker.distanceTo(grip);return{rig,parent,fold,mark,valid,markerError,surface,contact:valid&&surface.ok&&markerError<=.012,attached:below(e.key,parent)};
 }
 function setHeld(e,id,hand,{attach=false}={}){const w=native(e,id,hand);if(!w?.contact)return false;if(attach&&!w.attached){const p=e.key.getWorldPosition(V()),q=e.key.getWorldQuaternion(new T.Quaternion());w.parent.attach(e.key);if(e.key.getWorldPosition(V()).distanceTo(p)>.00001||e.key.getWorldQuaternion(new T.Quaternion()).angleTo(q)>.0001)return false;}
   const n=native(e,id,hand);if(!n?.contact||!n.attached)return false;
   e.holder=id;e.rig=n.rig;e.hand=hand;e.phase='held';e.frame={p:e.key.position.clone(),q:e.key.quaternion.clone(),s:e.key.scale.clone(),fold:n.fold.quaternion.clone()};return true;}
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
 function verify(id){const e=entries.get(id);if(!e||e.phase!=='held')return{ok:false,phase:e?.phase||'unknown'};const w=native(e,e.holder,e.hand);const stable=!!w&&e.key.parent===w.parent&&e.rig===w.rig&&e.key.position.distanceTo(e.frame.p)<1e-6&&e.key.quaternion.angleTo(e.frame.q)<1e-5&&e.key.scale.distanceTo(e.frame.s)<1e-6;
  return{ok:!!(stable&&w?.contact&&w.attached),phase:e.phase,keyUUID:e.key.uuid,holderId:e.holder,rigUUID:e.rig.uuid,hand:e.hand,actualHandContact:!!w?.contact,attached:!!w?.attached,stable,markerError:w?.markerError,surface:w?.surface};}
 // Use after actual actor animation update to preserve the physical closed
 // hand while walking/riding. No world reparent, position or key teleport.
 // Refuse if actor was replaced, hold changed or its contact is invalid.
 function maintain(id){const e=entries.get(id);if(!e||e.phase!=='held')return false;const n=cast.native(e.rig),fold=n?.[e.hand==='L'?'foldL':'foldR'];if(!fold)return false;fold.quaternion.copy(e.frame.fold);e.rig.updateWorldMatrix(true,true);return verify(id).ok;}
 function rows(){return [...entries.keys()].map(id=>({id,...verify(id),uuid:entries.get(id).key.uuid}));}
 return Object.freeze({issue,begin,receive,returned,cancelBeforeRelease,verify,maintain,rows,physicallyCertified:false});}
G.EP07NativeKeyLedgerV42={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07NativeKeyLedgerV42;
})(typeof window!=='undefined'?window:globalThis);
