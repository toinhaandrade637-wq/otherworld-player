/* Real original-key rack release witness. This is a preflight subsystem,
 * not a completed opening, game score, or identity oracle. The actor drives
 * native hands; the same official mesh leaves its actual front tray. No
 * key cloning, hand teleport, hidden reserve, or manufactured score. */
(function(G){'use strict';
function create(T,{shipObj,actors,keys,cast,ledger,allowed,verifyBody}={}){
 const ship=shipObj?.group||shipObj,V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),game=G.EP07Game,meshRoot=ship?.getObjectByName('ship.upper.aft_key_station');
 if(!ship?.isObject3D||!meshRoot||!game?.PAIRS||!Array.isArray(keys)||keys.length!==6||!ledger||typeof allowed!=='function'||typeof verifyBody!=='function'||!G.EP07KeyLimbV40)return null;
 const roster=new Map(actors.map(a=>[a.name,a])),records=new Map();if(roster.size!==actors.length)return null;
 const below=(obj,p)=>{for(let o=obj;o;o=o.parent)if(o===p)return true;return false;},rendered=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
 const meshes=(root,opt=()=>true)=>{const list=[];root.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry?.attributes?.position&&!o.material?.transparent&&opt(o))list.push(o);});return list;};
 function localBox(o,root){o.updateWorldMatrix(true,false);root.updateWorldMatrix(true,false);if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(root.matrixWorld.clone().invert().multiply(o.matrixWorld));}
 function extent(r){r.key.updateWorldMatrix(true,true);return localBox(r.blade,r.holder);}
 for(let i=1;i<=6;i++){
  const key=keys.find(o=>o.name==='ship.key_'+i&&o.userData.keyIndex===i),blade=key?.getObjectByName('Key.unique_cut_alloy'),holder=meshRoot.getObjectByName(key?.userData.holderName),shelf=holder?.getObjectByName('actual key cradle bearing shelf'),lips=holder?.children.filter(o=>o.isMesh&&/actual low key cradle/.test(o.name)),owner='orig:'+game.PAIRS[i-1][0];
  if(!key?.userData.pickupVerticalRelease||!blade?.isMesh||!holder||!shelf||lips.length!==4||!roster.has(owner)||!below(key,meshRoot))return null;
  const r={id:'K'+i,key,blade,holder,shelf,lips,owner,uuid:key.uuid,phase:'seated',home:holder.worldToLocal(key.getWorldPosition(V())),homeQ:holder.getWorldQuaternion(Q()).invert().multiply(key.getWorldQuaternion(Q())),frames:0,maxStep:0,reason:null};
  r.cradle=localBox(shelf,holder);r.clearY=Math.max(...lips.map(o=>localBox(o,holder).max.y))+.002;
  records.set(r.id,r);
 }
 if(new Set([...records.values()].map(r=>r.uuid)).size!==6)return null;
 let active=null;
 const fail=(code,r,details={})=>({ok:false,code,id:r?.id||null,...details});
 function nativeReady(r,actorId,hand){const rig=roster.get(actorId);return allowed()===true&&r.owner===actorId&&rig?.isObject3D&&rendered(r.key)&&rendered(rig)&&rig.uuid===r.rigUUID&&['L','R'].includes(hand)&&verifyBody(rig,hand,r.key)===true;}
 function inspect(r,kind){
  const rig=roster.get(r.owner),p=r.holder.worldToLocal(r.key.getWorldPosition(V())),e=extent(r),collide=[...r.audit.test(r.blade).hits.map(h=>({...h,part:'key'}))];
  for(const o of meshes(rig,o=>/arm|sleeve|cuff|palm|fingers|jacket/i.test(o.name)&&!below(o,r.key)))collide.push(...r.audit.test(o).hits.map(h=>({...h,part:o.name})));
  // Initial intended bearing shelf alone may contact the lower key tip.
  const hits=collide.filter(h=>!(kind==='initial'&&h.part==='key'&&h.mesh===undefined&&h.uuid===r.shelf.uuid&&e.min.y>=r.cradle.max.y-.0002));
  return {p,e,hits};
 }
 function begin(id,actorId,hand){
  const r=records.get(id),rig=roster.get(actorId);if(!r||active||r.phase!=='seated'||actorId!==r.owner||!rig||!below(r.key,meshRoot))return fail('not_actual_unissued_rack_key',r);
  r.rigUUID=rig.uuid;
  const p=r.holder.worldToLocal(r.key.getWorldPosition(V())),q=r.holder.getWorldQuaternion(Q()).invert().multiply(r.key.getWorldQuaternion(Q()));
  if(!nativeReady(r,actorId,hand)||p.distanceTo(r.home)>.0005||q.angleTo(r.homeQ)>.001)return fail('actual_rack_home_or_body_missing',r);
  const shipP=ship.worldToLocal(r.key.getWorldPosition(V())),clip=new T.Box3(shipP.clone().add(V(-1,-1,-1.3)),shipP.clone().add(V(1,1.2,.9)));
  r.audit=G.EP07KeyLimbV40.create(T,{root:ship,meshes:meshes(meshRoot,o=>!below(o,r.key)),clip,step:.05});
  const c=inspect(r,'initial');
  if(c.hits.length||c.e.min.y<r.cradle.max.y-.0002||c.e.min.y>r.cradle.max.y+.0005)return fail('actual_rack_bearing_or_contact_blocked',r,{hits:c.hits});
  if(!ledger.issue(r.id,actorId,hand))return fail('actual_named_original_hand_contact_missing',r);
  r.phase='lifting';r.hand=hand;r.last=c.p;r.rigUUID=rig.uuid;r.frames=0;active=r;return{ok:true,code:'same_original_rack_key_in_hand',id:r.id,keyUUID:r.uuid};
 }
 function sample(id,actorId,hand,dt){
  const r=records.get(id);
  if(!r||actorId!==r.owner||hand!==r.hand)return fail('wrong_actual_rack_owner',r);
  if(r.phase==='released')return{ok:ledger.verify(id).ok,code:'same_original_already_released',id,idempotent:true};
  if(r!==active||r.phase==='blocked')return fail('rack_release_not_active',r);
  const abort=(reason,d={})=>{r.phase='blocked';r.reason=reason;return fail(reason,r,d);};
  if(!Number.isFinite(dt)||dt<=0||dt>.025||!nativeReady(r,actorId,hand)||!ledger.verify(id).ok)return abort('actual_continuous_rack_grasp_lost');
  const c=inspect(r,'moving'),delta=r.last.distanceTo(c.p),q=r.holder.getWorldQuaternion(Q()).invert().multiply(r.key.getWorldQuaternion(Q()));
  if(delta>.009||q.angleTo(r.homeQ)>.012||c.hits.length)return abort('actual_rack_clearance_unproven',{delta,hits:c.hits});
  if(c.e.min.y<r.clearY-1e-6&&Math.abs(c.p.z-r.home.z)>.002)return abort('blade_not_above_retaining_lips');
  if(c.p.z>r.home.z+.002||Math.abs(c.p.x-r.home.x)>.003)return abort('rack_outward_axis_departure');
  r.last=c.p;r.frames++;r.maxStep=Math.max(r.maxStep,delta);
  if(c.e.min.y>=r.clearY-1e-6)r.phase='withdrawing';
  if(r.phase==='withdrawing'&&c.e.max.z<r.cradle.min.z-.025){r.phase='released';r.audit=null;active=null;return{ok:true,code:'actual_original_key_cleared_rack',id,keyUUID:r.uuid,frames:r.frames};}
  return{ok:true,code:r.phase,id,keyUUID:r.uuid,frames:r.frames};
 }
 const reset=()=>{active=null;for(const r of records.values()){r.holder.add(r.key);r.key.position.copy(r.home);r.key.quaternion.copy(r.homeQ);r.key.scale.set(1,1,1);r.key.visible=true;r.key.updateWorldMatrix(true,true);r.phase='seated';r.hand=null;r.rigUUID=null;r.frames=0;r.maxStep=0;r.reason=null;r.last=null;r.audit=null;}ledger.reset?.();return true;};
 const snapshot=()=>[...records.values()].map(r=>({id:r.id,uuid:r.uuid,owner:r.owner,rigUUID:r.rigUUID||null,phase:r.phase,frames:r.frames,maxStep:r.maxStep,reason:r.reason}));
 return Object.freeze({begin,sample,snapshot,reset,matchesLedger:other=>other===ledger,allReleased:()=>!active&&[...records.values()].every(r=>r.phase==='released'),inventoryReady:()=>!active&&[...records.values()].every(r=>r.phase==='released')&&ledger.inventoryValid(null,{requireAll:true})===true,physicallyCertified:false});
}
G.EP07NativeRackV45={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07NativeRackV45;
})(typeof window!=='undefined'?window:globalThis);
