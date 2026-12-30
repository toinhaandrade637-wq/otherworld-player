import * as T from './three.module.min.js';
import {GLTFLoader} from './loaders/GLTFLoader.js';
import {createCatWalkSupport} from './cat-walk-support.js';
import {applyShortcoatMorph} from './cat-shortcoat.js?v=20261229-physical6';
// CC0 model source: grab3d.com/models/animals/maine-coon-cat/.
// Actual articulated CC0 native mesh, optional reversible bind-space short coat.
// Final coat shading is supplied by cat-tabby-grade, not a replacement collider.
export async function loadCat(){
 // Byte-exact original CC0 GLB, losslessly split for repository transport.
 const base='assets/models/',manifest=await fetch(base+'cat-rigged-parts.json').then(r=>{if(!r.ok)throw Error('cat asset manifest '+r.status);return r.json()});
 const buffers=await Promise.all(manifest.parts.map(async p=>{let r=await fetch(base+p.file);if(!r.ok)throw Error('cat asset '+p.file+' '+r.status);let b=await r.arrayBuffer();if(b.byteLength!==p.bytes)throw Error('cat asset truncated '+p.file);return b;}));
 const merged=new Uint8Array(manifest.bytes);let ofs=0;for(const b of buffers){merged.set(new Uint8Array(b),ofs);ofs+=b.byteLength;}if(ofs!==manifest.bytes)throw Error('cat asset length mismatch');
 let gltf=await new GLTFLoader().parseAsync(merged.buffer,base);
 let morphProof=null;
 const catQuery=new URLSearchParams(location.search);
 const nativeMaine=catQuery.get('catAsset')!=='v37'&&catQuery.get('catShape')!=='v37';
  if(new URLSearchParams(location.search).get('catShape')!=='original'){
  try{morphProof=await applyShortcoatMorph(gltf);}catch(e){console.warn('Short coat candidate rejected; restore clean native cat',e);gltf=await new GLTFLoader().parseAsync(merged.buffer,base);}
 }
 return {build(Three){
  const group=new Three.Group();group.name='A29_riggedCat';group.userData.shortcoatMorph=morphProof;
  const holder=new T.Group(),root=gltf.scene;holder.rotation.y=-Math.PI/2;holder.scale.setScalar(.50);
  holder.position.set(.168889,-.004733,0);holder.add(root);group.add(holder);
  const bones={};
  // Retain the real sculpted silhouette and articulation but intentionally
  // remove the scan's painted fur, colour patches, and gloss. Matte clay.
  const clay=new T.MeshStandardMaterial({name:'EP01_cat_white_clay',color:0xe7e5df,roughness:.86,metalness:0,envMapIntensity:.38,vertexColors:false});
  const sourceCoat=nativeMaine&&new URLSearchParams(location.search).get('catMaterial')!=='clay';
  root.traverse(o=>{
   if(o.isBone)bones[o.name]=o;
   if(!o.isMesh)return;
   o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
   if(sourceCoat){
    const mats=Array.isArray(o.material)?o.material:[o.material];
    mats.forEach(m=>{m.metalness=0;m.roughness=Math.max(.82,m.roughness??.82);m.envMapIntensity=.35;m.needsUpdate=true;});
   } else o.material=Array.isArray(o.material)?o.material.map(()=>clay):clay;
  });
  const mix=new T.AnimationMixer(root),actions=Object.fromEntries(gltf.animations.map(a=>[a.name,mix.clipAction(a)]));
  let mode='';
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const thirdPressCalibration=new Map(),directorPressCalibration=new Map();let pressMesh=null,pressVertices=null,lastPressProof=null,idleChainBase=null,thirdWasActive=false;
  const idleBones=Object.values(bones);
  const toe=bones.frontToeL,chain=['frontFootL','frontHorselinkL','frontLwrL','frontUprL'].map(n=>bones[n]).filter(Boolean);
  function aimFoot(target){
    if(!toe)return;
    for(let i=0;i<12;i++){for(const b of chain){
      root.updateMatrixWorld(true);const at=b.getWorldPosition(v()),cur=toe.getWorldPosition(v()).sub(at).normalize(),des=target.clone().sub(at).normalize();
      if(cur.dot(des)>.999999)continue;
      const rot=new T.Quaternion().setFromUnitVectors(cur,des),pq=b.parent.getWorldQuaternion(new T.Quaternion());
      b.quaternion.premultiply(pq.clone().invert().multiply(rot).multiply(pq)).normalize();
    }}
  }
  // Third chip contact is a physical skin-surface constraint.  The
  // original toe bone is above the visible sole; a bone target alone left
  // the printed chip visibly floating 3.2mm under the paw.  Calibrate only
  // this third-chip idle stance, never the earlier cloth-ramp contact.
  function soleAtThirdChip(ground=false){
    if(!pressMesh){root.traverse(o=>{if(o.isSkinnedMesh&&!pressMesh)pressMesh=o});if(!pressMesh)return null;
      const ids=new Set(pressMesh.skeleton.bones.map((b,i)=>/frontToeL|frontFootL/.test(b.name)?i:-1).filter(i=>i>=0)),ix=pressMesh.geometry.attributes.skinIndex,w=pressMesh.geometry.attributes.skinWeight;
      pressVertices=[];for(let i=0;i<ix.count;i++){const a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],b=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(ids.has(k)?b[j]:0),0)>.5)pressVertices.push(i);}
    }
    group.updateMatrixWorld(true);pressMesh.skeleton.update();
    const p=v(),center=toe.getWorldPosition(v());let y=Infinity,n=0;
    for(const idx of pressVertices){pressMesh.getVertexPosition(idx,p);p.applyMatrix4(pressMesh.matrixWorld);if(p.distanceTo(center)<.07&&(ground||Math.hypot(p.x-1.20,p.z-1.68)<.012)){y=Math.min(y,p.y);n++;}}
    if(!n)return null;return {y,n};
  }
  // The shared mesh/mesh projection is also used by third-view's
  // gameplay gate. No separate wider 'near paw' proxy is accepted here.
  const discReaders=new WeakMap();
  function contactDisc({chip,chipXZ,paw=0}={}){
    if(!chip||!globalThis.EP01PawContact?.create)return null;
    let reader=discReaders.get(chip);
    if(!reader){reader=globalThis.EP01PawContact.create(T,{group,toe,bones},chip);if(!reader)return null;discReaders.set(chip,reader);}
    chip.updateWorldMatrix(true,true);const center=chip.getWorldPosition(v());
    return reader.measure(chipXZ||[center.x,center.z],paw);
  }
  // A completed route could leave a different preceding walking/idle
  // bone state than the independent third rehearsal.  A bone target alone
  // therefore is not a support constraint. Solve from one restored native
  // idle chain and verify the real skinned sole in the chip footprint.
  // First-chip press and ordinary walk/idle never enter this function.
  function thirdContactAim(q,chipGroup){
    const paw=q.paw||0,orientation=Math.round((q.cat.yaw||0)*10000),base=q.cat.thirdPressY,
      at=q.cat.p||[0,0],near=Math.hypot(at[0]-1.216,at[1]-1.690)<.004,chip=q.props?.chips?.[2],
      present=!chip||Math.hypot(chip[0]-1.20,chip[1]-1.68)<.014,
      restKey=[orientation,...at.map(x=>Math.round(x*10000)),Math.round(group.getWorldPosition(v()).y*10000)].join(':'),
      key0=(present?'disc:':'floor:')+restKey,key=key0+':'+Math.round(paw*1000),store=q.live?thirdPressCalibration:directorPressCalibration,
      footBone=bones.frontFootL,floor=group.getWorldPosition(v()).y,goal=paw*.041-.00010,scope=q.live?'live-exact-disc':'director-exact-disc';
    const restore=()=>{if(idleChainBase)idleBones.forEach((b,i)=>{b.quaternion.copy(idleChainBase[i].q);b.position.copy(idleChainBase[i].p);});group.updateMatrixWorld(true);};
    const apply=(h,offset=0,shift=[0,0])=>{restore();aimFoot(group.localToWorld(v(shift[0],h,shift[1])));group.updateMatrixWorld(true);
      // Residual compression is limited to 1.5mm at the real pad/wrist.
      if(footBone&&offset){const p=footBone.getWorldPosition(v());p.y+=offset;footBone.position.copy(footBone.parent.worldToLocal(p));group.updateMatrixWorld(true);}};
    const pressed=store.get(key0+':0'),discPressed=store.get('disc:'+restKey+':0'),cached=store.get(key);
    let h=cached?.h??(pressed?.h??Math.max(.005,base-(q.live?.0031:.0013)))+paw*.041,
      best=null,measurement=null,attempts=0,settle=cached?.settle??0,
      shift=(cached?.shift||pressed?.shift||(present?discPressed?.shift:discPressed?.shift?.map(x=>x*Math.min(1,paw/.3)))||[0,0]).slice();
    function measure(){
      if(present){
       if(!chipGroup)return null;
       const m=contactDisc({chip:chipGroup,chipXZ:chip||[1.20,1.68],paw});
       if(!m)return null;const gap=m.discGap??m.minGap??null;
       return {...m,gap:Number.isFinite(gap)?gap:null,y:m.minSkinY??m.point?.[1]??null};
      }
      const exact=chipGroup?contactDisc({chip:chipGroup,chipXZ:chip,paw}):null,m=exact&&Number.isFinite(exact.groundMin)?{...exact,y:exact.groundMin,n:exact.count}:soleAtThirdChip(true);
      return m?{...m,gap:m.y-floor,groundMin:m.y,covered:true}:null;
    }
    function trial(x,o=0,s=shift){
      x=Math.max(base-.010,Math.min(base+.055,x));o=Math.max(-.0015,Math.min(.0015,o));apply(x,o,s);const m=measure();attempts++;
      if(!m||!Number.isFinite(m.gap))return {h:x,settle:o,shift:s.slice(),error:null,m};
      const e=goal-m.gap;if(!best||Math.abs(e)<Math.abs(best.error))best={h:x,settle:o,shift:s.slice(),error:e,m};
      return {h:x,settle:o,shift:s.slice(),error:e,m};
    }
    function towardDisc(m,s){
      const p=toe.getWorldPosition(v()),a=m?.nearestPoint||[p.x,p.y,p.z],center=chip||[1.20,1.68],delta=v(center[0]-a[0],0,center[1]-a[2]);
      if(delta.lengthSq()<1e-10)return s;delta.setLength(Math.min(.003,Math.max(.0015,(m?.nearestXZ??.006)-.0035)));
      const w=group.getWorldPosition(v()),d=group.worldToLocal(w.clone().add(delta)).sub(group.worldToLocal(w.clone()));
      const result=[s[0]+d.x,s[1]+d.z],n=Math.hypot(...result);return n>.006?result.map(x=>x*.006/n):result;
    }
    if(paw<=.18&&near){
      let r=trial(h,settle,shift);
      // If the actual paw triangles do not overlap the physical 9.8mm
      // chip, guide the toe horizontally only as far as needed. The cat
      // root and all game/collision anchors stay unchanged.
      if(present&&!Number.isFinite(r.error)){for(let j=0;j<3;j++){shift=towardDisc(r.m,shift);r=trial(r.h,r.settle,shift);if(Number.isFinite(r.error))break;}}
      if(Number.isFinite(r.error)&&Math.abs(r.error)>.00010){
       for(let i=0;i<6;i++){let n=trial(r.h+r.error*.80,0,r.shift);if(!Number.isFinite(n.error))break;r=n;if(Math.abs(n.error)<.00006)break;}
       if(best&&Math.abs(best.error)>.00035){const c=best.h,s=best.shift;for(let d of [-.0015,-.00075,.00075,.0015]){trial(c+d,0,s);if(Math.abs(best.error)<.00008)break;}}
       if(best&&Math.abs(best.error)>.00006){r=trial(best.h,best.settle,best.shift);for(let i=0;i<5&&Number.isFinite(r.error)&&Math.abs(r.error)>.000055;i++){const n=trial(r.h,r.settle+r.error*1.10,r.shift);if(!Number.isFinite(n.error))break;r=n;}}
      }
      if(best){h=best.h;settle=best.settle;shift=best.shift;store.set(key,{h,settle,shift});apply(h,settle,shift);measurement=measure();lastPressProof={scope,key,present,orientation,base,current:h,settle,shift,targetGap:goal,actualGap:measurement?.gap??null,actual:measurement?.y??null,contact:measurement?.contact??null,contactPatchArea:measurement?.contactPatchArea??null,covered:measurement?.covered??null,discTop:measurement?.discTop??null,groundMin:measurement?.groundMin??null,attempts,paw};return;}
      if(present){lastPressProof={scope,key,present,orientation,base,current:h,settle,shift,targetGap:goal,actualGap:null,contact:false,attempts,paw,reason:'no actual projected chip/paw triangle intersection'};}
    }
    apply(h,cached?.settle??0,shift);
  }
  // FIRST LIVE only: restore native idle limb pose for every trial, then
  // solve the existing articulated leg to actual projected cloth triangles.
  // The cat root, source skin, bone lengths, third-chip solver and clips
  // are untouched. A previous solution is merely a numerical seed; only
  // the fresh render geometry may approve real contact.
  let firstPressProof=null,firstWasActive=false,firstSeed=null;
  function firstClothAim(q,ramp){
    if(!ramp||!idleChainBase){firstPressProof=null;return;}
    const amount=Math.max(0,Math.min(1,q.live?.pawPressAmount||0)),target=-.00010,nominal=.02314-.01035*Math.min(amount,.61256),footBone=bones.frontFootL;
    const rootBefore=group.getWorldPosition(v()),restore=()=>{idleBones.forEach((b,i)=>{b.quaternion.copy(idleChainBase[i].q);b.position.copy(idleChainBase[i].p)});group.updateMatrixWorld(true);};
    let best=null,attempts=0;const apply=(h,offset=0)=>{restore();aimFoot(group.localToWorld(v(0,h,0)));group.updateMatrixWorld(true);if(footBone&&offset){let p=footBone.getWorldPosition(v());p.y+=offset;footBone.position.copy(footBone.parent.worldToLocal(p));group.updateMatrixWorld(true);}};
    function trial(h,o=0){h=Math.max(.014,Math.min(.027,h));o=Math.max(-.0015,Math.min(.0015,o));apply(h,o);const m=contactDisc({chip:ramp,paw:0});attempts++;const e=Number.isFinite(m?.discGap)?target-m.discGap:null;let r={h,o,m,e};if(Number.isFinite(e)&&(!best||Math.abs(e)<Math.abs(best.e)))best=r;return r;}
    // Stable deterministic joint height trajectory; a small residual at the
    // existing paw pad is solved continuously from the actual contact gap.
    // Prefer this pose over jumping between numerically equivalent height
    // solutions near the flex limit of the original CCD chain.
    let r=trial(nominal,firstSeed?.o??0);
    function settle(x){for(let i=0;i<8&&Number.isFinite(x.e)&&Math.abs(x.e)>.000045;i++){let o=Math.max(-.0015,Math.min(.0015,x.o+x.e));if(Math.abs(o-x.o)<.00001)break;x=trial(x.h,o);}return x;}
    r=settle(r);
    if(!best||Math.abs(best.e)>.00015){for(let dh of [-.0004,.0004,-.0008,.0008])settle(trial(nominal+dh,r.o));}
    if(best){if(r!==best)r=trial(best.h,best.o);firstSeed={h:r.h,o:r.o,amount};}
    const m=r.m,actualToe=toe.getWorldPosition(v());firstPressProof={scope:'current V3 actual native paw triangles on actual cloth triangles',amount,actualGap:m?.discGap??null,contact:!!m?.contact&&m.penetrationArea<=1e-12,contactPatchArea:m?.contactPatchArea??null,penetrationArea:m?.penetrationArea??null,point:m?.point??null,chipPoint:m?.chipPoint??null,covered:m?.covered??false,toe:actualToe.toArray(),toeHeight:r.h,settle:r.o,attempts,rootShift:rootBefore.distanceTo(group.getWorldPosition(v()))};
  }
  const walkSupport=createCatWalkSupport(T,{group,root,bones});
  function update(q,chipGroup,floorAt,firstRampGroup){
    walkSupport.beforeFrame();
    const walking=!!q.cat?.moving,third=q.cat?.thirdPressY!=null&&!walking,first=!!q.live&&!!q.cat?.pressRise&&!walking&&!third;
    if(thirdWasActive&&!third&&idleChainBase)idleBones.forEach((b,i)=>b.position.copy(idleChainBase[i].p));
    if(firstWasActive&&!first&&idleChainBase){idleBones.forEach((b,i)=>b.position.copy(idleChainBase[i].p));firstSeed=null;firstPressProof=null;}firstWasActive=first;thirdWasActive=third;
    const m=walking?'walk':'idle';if(mode!==m){mix.stopAllAction();actions[m].play();mode=m;}
    // Set absolute state for scrubbing. Idle uses one weight-bearing pose,
    // avoiding sliding feet from an uncontrolled looping animation.
    mix.setTime(walking?q.cat.reverse?1000-q.t*1.15:q.t*1.15:0);
    group.updateMatrixWorld(true);
    if(walking)walkSupport.solve(q,floorAt);
    if(!walking&&toe){
      if(!idleChainBase)idleChainBase=idleBones.map(b=>({q:b.quaternion.clone(),p:b.position.clone()}));
      if(q.cat?.thirdPressY!=null)thirdContactAim(q,chipGroup);
      else if(first)firstClothAim(q,firstRampGroup);
      else {const target=group.localToWorld(v(0,(q.cat?.pressRise ? .0206 : .0148)+(q.paw||0)*.041,0));aimFoot(target);}
      const attention=!!q.cat?.attention||!q.live&&(q.t>=58&&q.t<403||q.t>=1390&&q.t<1618);
      if(attention){bones.head.rotateY(.055*Math.sin(q.t*.48));bones.earL_01?.rotateZ(.09*Math.sin(q.t*1.6));}
    }
    group.updateMatrixWorld(true);
  }
  update({t:0,paw:0});return {group,update,bones,toe,pressToeY:.0206,pressProof:()=>lastPressProof,firstPressProof:()=>firstPressProof,scale:.50,contactDisc,walkProof:()=>walkSupport.proof(),setWalkSupportEnabled:v=>walkSupport.setEnabled(v)};
 }};
}
