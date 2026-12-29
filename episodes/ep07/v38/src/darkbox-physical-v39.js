/* V39 candidate: physical darkbox inspection and native-key interlock.
 * No inferred answers, no RenderTarget, no clone, no gameplay certification.
 * Measurements use actual Object3D transforms; failed geometry remains fail-closed.
 * This file deliberately does not alter the state engine or the director timeline. */
(function(G){'use strict';
function build(T,{ship,rooms,transfer,cast,scene}){
 const root=ship.group||ship,V=(...p)=>new T.Vector3(...p),W=o=>o.getWorldPosition(V()),tol=.028;
 const existing=new Map();root.traverse(o=>{if(/^ship\.key_[1-6]$/.test(o.name))existing.set(o.userData.keyIndex,o);});
 const nativeAsset=(o)=>o?.isObject3D&&existing.get(o.userData.keyIndex)===o;
 const world=o=>o?.isObject3D?W(o):null,arr=v=>v?.toArray()||null;
 const clamp=v=>Math.max(0,Math.min(1,v));
 const getroom=face=>rooms[face==='lower'?1:0];
 function opaque(o){return o.isMesh&&o.geometry&&(!Array.isArray(o.material)?o.material?.opacity>.55&&!o.material.transparent:o.material.some(m=>m.opacity>.55&&!m.transparent));}
 function meshList(base=scene||root,exclude=[]){let m=[];base.updateWorldMatrix(true,true);base.traverseVisible(o=>{if(!opaque(o))return;for(let p=o;p;p=p.parent)if(exclude.includes(p)||p.name.startsWith('paired inspection relay '))return;m.push(o);});return m;}
 function pointThroughPane(eye,target,pane){const e=pane.worldToLocal(eye.clone()),d=pane.worldToLocal(target.clone()).sub(e);if(Math.abs(d.z)<1e-9)return null;const p=-e.z/d.z;if(p<=0||p>=1)return null;const q=e.clone().addScaledVector(d,p);if(!pane.geometry.boundingBox)pane.geometry.computeBoundingBox();const b=pane.geometry.boundingBox;if(q.x<b.min.x||q.x>b.max.x||q.y<b.min.y||q.y>b.max.y)return null;return pane.localToWorld(q);}
 function hitsSegment(a,b,m){const d=b.clone().sub(a),len=d.length();if(len<1e-5)return[];const rc=new T.Raycaster(a,d.normalize(),.003,len-.003);return rc.intersectObjects(m,false);}
 function traceSlit({face,eye,target,slot=0,exclude=[],worldMeshes}={}){const room=getroom(face),pane=room?.parts?.observationPanes?.[slot];if(!pane||!eye?.isVector3||!target?.isVector3)return {physicalPath:false,reason:'invalid eye/target/pane'};
  const local=room.group.worldToLocal(eye.clone());if(local.x<-1.19||local.x>1.19||local.y<.82||local.y>2.25||local.z<.38||local.z>1.83)return{physicalPath:false,reason:'eye outside private booth'};
  const slit=pointThroughPane(eye,target,pane);if(!slit)return{physicalPath:false,reason:'ray misses real finite slit'};
  const hits=hitsSegment(eye,target,worldMeshes||meshList(scene||root,exclude)),hit=hits[0];return{physicalPath:!hit,aperture:!hit,relay:false,atEyepoint:true,slit:arr(slit),blocker:hit?{name:hit.object.name,parent:hit.object.parent?.name,distance:hit.distance}:null};}
 // Return only real in-room camera placements. They are director framings, never player optical evidence.
 function cameraPose(face,shot='controls'){const b=getroom(face);if(!b)return null;const specs={entry:{eye:[.87,1.57,1.65],target:[.05,1.04,.15],fov:63},controls:{eye:[.65,1.9,1.12],target:[.03,.94,.10],fov:43},key:{eye:[.56,1.39,.92],target:[.24,.9,.09],fov:35},keyAction:{eye:[.84,1.58,.57],target:[.19,1.03,.10],fov:43},selector:{eye:[.55,1.85,.86],target:[0,1.11,.115],fov:35},recorder:{eye:[.57,1.52,1.13],target:[.818,1,.235],fov:38},slit:{eye:[-.55,1.18,.52],target:[-.3,.975,-.358],fov:43}};const p=specs[shot];if(!p)return null;return{eye:b.group.localToWorld(V(...p.eye)),target:b.group.localToWorld(V(...p.target)),up:V(0,face==='lower'?-1:1,0),fov:p.fov,kind:'director-only actual booth'};}
 // Marine-grade engraved plaques; real controls, no answers/no route indicators.
 const fitted=new WeakSet();function fitControlLabels(){if(typeof document==='undefined')return 0;let count=0;
  for(const {group:g} of rooms){if(fitted.has(g))continue;fitted.add(g);const desk=g.getObjectByName('continuous_steel_counter');if(!desk)continue;
   for(let [x,z,w,h,txt] of [[-.73,.253,.28,.060,'握柄'],[0,.287,.16,.051,'上 / 下'],[.24,.286,.18,.061,'推钥到底'],[.838,.284,.36,.057,'REC · 录音']]){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const cx=cv.getContext('2d');cx.fillStyle='#3d484a';cx.fillRect(0,0,512,128);cx.strokeStyle='#758180';cx.lineWidth=6;cx.strokeRect(5,5,502,118);cx.fillStyle='#d7d4c6';cx.font='bold 54px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(txt,256,64);const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const mat=new T.MeshStandardMaterial({map:tx,roughness:.84,metalness:.15});const plate=new T.Mesh(new T.PlaneGeometry(w,h),mat);plate.name='physical control engraved plaque: '+txt;plate.rotation.x=-Math.PI/2;plate.position.set(x,.0015,z);desk.add(plate);count++;}}
  return count;}
 // Actual actor and palm identities, rather than user-supplied coordinates.
 function measureHandoff({face,side,station,visit,route,key,sender,receiver,receiverAnchor,senderHand='R',receiverHand='R',handleHand='L',stroke=0,holderId,phase='sender',cradle=null,carrierEngaged=false,sourceReleased=false,receiverCustody=false}={}){
  const d=getroom(face),sg=face==='lower'?-1:1,slot=d?.anchors?.keySlot,under=d?.anchors?.keyUnder,grip=nativeAsset(key)?key.getObjectByName('key.grip'):null,handle=d?.group.getObjectByName('grip_0');
  const anchor=world(slot),rAnchor=world(receiverAnchor),kGrip=world(grip),sHand=sender&&cast.handWorld(sender,senderHand),sOther=sender&&cast.handWorld(sender,handleHand),rHand=receiver&&cast.handWorld(receiver,receiverHand),hGrip=world(handle),spos=world(sender),rpos=world(receiver);
  const senderHeld=!!(sHand&&kGrip&&sOther&&hGrip&&sHand.distanceTo(kGrip)<=tol&&sOther.distanceTo(hGrip)<=tol&&senderHand!==handleHand);
  const receiverHeld=!!(rHand&&rAnchor&&rHand.distanceTo(rAnchor)<=tol);
  const receipt=slot&&under&&grip?d.group.worldToLocal(kGrip.clone()):null;
  const align=receipt&&d.group.worldToLocal(anchor.clone());const slotDepth=align?align.y-receipt.y:null,offset=align?Math.hypot(align.x-receipt.x,align.z-receipt.z):null;
  // Key ring reaches slot plane; no numerical slider alone counts as a fully seated grip.
  const pushedFully=Number.isFinite(slotDepth)&&slotDepth>=-.008&&slotDepth<=.025&&offset<=.008&&d.parts.interlock61.lid.userData.closed===false;
  const id=o=>o?.name?.replace(/^original:/,'orig:')||null;
  return {station,visit,physicalFace:face,side,keyId:nativeAsset(key)?'K'+key.userData.keyIndex:null,keyUUID:nativeAsset(key)?key.uuid:null,cradleUUID:cradle?.isObject3D?cradle.uuid:null,
   senderId:id(sender),receiverId:id(receiver),route,senderPosition:arr(spos),receiverPosition:arr(rpos),senderGrip:arr(sHand),receiverGrip:arr(rHand),senderAnchor:arr(anchor),receiverAnchor:arr(rAnchor),senderHeld,receiverHeld,pushedFully,physicallyCertified:false,phase,progress:clamp(stroke),holderId,sourceReleased:!!(sourceReleased&&nativeAsset(key)&&cradle&&key.parent===cradle),receiverCustody:!!(receiverCustody&&nativeAsset(key)&&rHand&&kGrip&&rHand.distanceTo(kGrip)<=tol),carrierEngaged:!!(carrierEngaged&&nativeAsset(key)&&cradle&&key.parent===cradle),slotDepth,offset,handError:sHand&&kGrip?sHand.distanceTo(kGrip):null,handleError:sOther&&hGrip?sOther.distanceTo(hGrip):null,receiverError:rHand&&rAnchor?rHand.distanceTo(rAnchor):null,signedSlot:sg};}
 // Actual full curve center sample. A cleared centerline is necessary, NOT a volume collision certificate.
 function auditTransit(face,route,{step=.025,exclude=[]}={}){const k=(face==='lower'?'mirror':'original')+':'+route,r=transfer.routes[k];if(!r)throw Error('missing physical route '+k);const meshes=meshList(root,exclude.concat(transfer.carriers||[]));const N=Math.ceil(r.curve.getLength()/step);let prev=root.localToWorld(r.curve.getPointAt(0)),hits=[];
  for(let i=1;i<=N;i++){const next=root.localToWorld(r.curve.getPointAt(i/N)),d=next.clone().sub(prev),l=d.length(),rc=new T.Raycaster(prev,d.normalize(),.00005,l+.00005);for(const h of rc.intersectObjects(meshes,false))hits.push({i,object:h.object.name,parent:h.object.parent?.name,point:arr(root.worldToLocal(h.point.clone()))});prev=next;}
  return{route:k,length:r.curve.getLength(),samples:N,hits,clear:!hits.length,certified:false};}
 // Conservative occupied volume sweep of the actual native cut key envelope
 // or cradle envelope. Real triangle intersections in moving-key coordinates.
 // A hit proves envelope interference, not necessarily the exact key teeth.
 function auditVolume(face,route,{step=.05,envelope='key',keyIndex=1,exclude=[]}={}){const code=(face==='lower'?'mirror':'original')+':'+route,r=transfer.routes[code],key=existing.get(keyIndex),blade=key?.getObjectByName('Key.unique_cut_alloy');if(!r||!blade)throw Error('actual curve/key required');if(!blade.geometry.boundingBox)blade.geometry.computeBoundingBox();
  const original=blade.geometry.boundingBox.clone();let size=original.getSize(V());if(envelope==='cradle')size=V(.116,.15,.09);
  const box=new T.Box3(size.clone().multiplyScalar(-.5),size.clone().multiplyScalar(.5));const m=meshList(root,exclude.concat(transfer.carriers||[]).concat([key])).map(o=>{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();return {o,box:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)};});
  const N=Math.ceil(r.curve.getLength()/step),hit=[];for(let i=0;i<=N;i++){let p=r.curve.getPointAt(i/N),t=r.curve.getTangentAt(i/N).normalize(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),t),xf=new T.Matrix4().compose(p,q,V(1,1,1)).premultiply(root.matrixWorld),inv=xf.clone().invert(),b=box.clone().applyMatrix4(xf);
   for(let row of m){if(!b.intersectsBox(row.box))continue;let geo=row.o.geometry,a=geo.attributes.position,ix=geo.index,n=ix?ix.count:a.count,M=new T.Matrix4().multiplyMatrices(inv,row.o.matrixWorld),v=[V(),V(),V()],tri=new T.Triangle(...v);for(let j=0;j<n;j+=3){for(let k=0;k<3;k++)v[k].fromBufferAttribute(a,ix?ix.getX(j+k):j+k).applyMatrix4(M);if(box.intersectsTriangle(tri)){hit.push({i,object:row.o.name,parent:row.o.parent?.name,position:p.toArray(),obstaclePosition:root.worldToLocal(row.o.getWorldPosition(V())).toArray(),obstacleSize:row.box.getSize(V()).toArray(),uuid:row.o.uuid});break;}}}}
  return{route:code,envelope,dimensions:size.toArray(),samples:N+1,hits:hit,clear:!hit.length,certified:false};}
 // Same native key and exact authored cradle; access only after an external
 // independently validated physical sweep. This coupon explicitly refuses.
 function beginTransfer(){return{ok:false,code:'uncertified_physical_keyway',reason:'actual closed route, aperture, cradle and handoff clearance not certified; no key moved'};}
 function requestReturn(){return{ok:false,code:'uncertified_physical_return',reason:'actual reverse route not certified; no key moved'};}
 return {traceSlit,cameraPose,fitControlLabels,measureHandoff,auditTransit,auditVolume,beginTransfer,requestReturn,nativeAsset,status(){return{certified:false,reason:'native physical slit and end-to-end keyway verification incomplete'};}};
}
G.EP07DarkboxPhysicalV39={build};if(typeof module==='object'&&module.exports)module.exports=G.EP07DarkboxPhysicalV39;
})(typeof window!=='undefined'?window:globalThis);
