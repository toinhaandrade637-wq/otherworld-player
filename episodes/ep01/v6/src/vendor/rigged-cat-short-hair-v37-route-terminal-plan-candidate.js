import {felineReach} from './tabby-joints.mjs';
import * as T from './three.module.min.js';
import {GLTFLoader} from './loaders/GLTFLoader.js';
import {createCatWalkSupport,directorGait,directorTerrainHeight,renderedTerrainFloor} from './cat-retarget-support-route-terminal-plan.js?v=149f4582d1ef';
import {createCatWalkSupport as createLegacySupport} from './cat-retarget-support.js';
import {loadCatRetargetTransport,reportCatRetargetProgress} from './cat-retarget-transport.js?v=3c4320a9cd24';
// CC0 model source: grab3d.com/models/animals/maine-coon-cat/.
// Actual articulated CC0 native mesh, optional reversible bind-space short coat.
// Final coat shading is supplied by cat-tabby-grade, not a replacement collider.
export async function loadCat(observer=null){
 // Independent optional preview: the authorized CC0 domestic
 // short-haired geometry is the only rendered/queried skin. Native semantic rig with source-adapted rest anatomy,
 // rest-relative translations and gently constrained clip rotations retain original motion timing.
 const base='assets/models/';
 const payload=observer?await loadCatRetargetTransport(base,fetch,observer):await loadCatRetargetTransport(base);
 if(observer)await reportCatRetargetProgress(observer,'gltf-parse',{state:'start',decodedBytes:payload.byteLength});
 // Retain only the scene and clips required by the rig factory.
 const {scene:catScene,animations:catAnimations}=await new GLTFLoader().parseAsync(payload,base);
 let native=null;catScene.traverse(o=>{if(o.isSkinnedMesh){if(native)throw Error('preview duplicate skin');native=o}});
 if(!native||native.skeleton.bones.length!==55||native.geometry.attributes.position.count!==83336||native.geometry.index.count!==369423)throw Error('short hair preview native topology mismatch');
 if(observer)await reportCatRetargetProgress(observer,'gltf-parse',{state:'verified',vertices:native.geometry.attributes.position.count,triangles:native.geometry.index.count/3,bones:native.skeleton.bones.length});
 const morphProof={source:'Grab3D CC0 domestic short-haired cat + native Maine Coon 55-bone animation rig',nativeVertices:83336,triangles:123141,bones:55,experimental:true,exactPawMesh:true,allMotionRetargetVerified:false,all65NativePoseAudit:true,compactProtectedDecimation:true,correctiveMorphs:5,physicalEyelids:true,exactLosslessAssetTransport:true,sourceAnatomyRetarget:true,animatedNativeSemanticBones:55};
 return {build(Three){
  const group=new Three.Group();group.name='A29_riggedCat';group.userData.shortHairRetargetPreview=true;group.userData.shortcoatMorph=morphProof;
  const holder=new T.Group(),root=catScene;holder.rotation.y=-Math.PI/2;holder.scale.setScalar(.50);
  holder.position.set(.168889,-.004733,0);holder.add(root);group.add(holder);
  const holderBasePosition=holder.position.clone(),holderBaseQuaternion=holder.quaternion.clone(),terrainPivot=new T.Vector3(.089,.185,0);let terrainWasActive=false;
  const bones={};
  // Keep the actual source PBR textures, eye details and normal map.
  // The old Maine Coon UV grade must not be applied to this new atlas.
  root.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;for(const mat of Array.isArray(o.material)?o.material:[o.material]){mat.envMapIntensity=.38;mat.metalness=0;mat.roughness=Math.max(.82,mat.roughness??.95);}}});
  const mix=new T.AnimationMixer(root),actions=Object.fromEntries(catAnimations.map(a=>[a.name,mix.clipAction(a)]));
  const gaitQuery=new URLSearchParams(globalThis.location?.search||''),exactRoute=gaitQuery.getAll('catGait').length===1&&gaitQuery.get('catGait')==='continuous';
  let mode='',routeGaitEnabled=exactRoute,routeTerrainEnabled=exactRoute&&gaitQuery.getAll('catTerrain').length===0;
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const thirdPressCalibration=new Map(),directorPressCalibration=new Map();let pressMesh=null,pressVertices=null,lastPressProof=null,idleChainBase=null,thirdWasActive=false;
  const idleBones=Object.values(bones);
  const toe=bones.frontToeL,chain=['frontFootL','frontHorselinkL','frontLwrL','frontUprL'].map(n=>bones[n]).filter(Boolean);
  const reachLeft=felineReach(T,group,bones);
  function aimFoot(target,limitLift=false){
    // Preserve the low contact solve. Start any high lift from the same
    // pad-down configuration, before the short toe links can invert.
    if(limitLift && target.y-group.getWorldPosition(v()).y>.019) {
      const low=target.clone();low.y=group.getWorldPosition(v()).y+.019;
      aimFoot(low);
      reachLeft(target);
      return;
    }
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
  function contactDisc({chip,chipXZ,paw=0,readerStore=discReaders}={}){
    if(!chip||!globalThis.EP01PawContact?.create)return null;
    let reader=readerStore.get(chip);
    if(!reader){reader=globalThis.EP01PawContact.create(T,{group,toe,bones},chip);if(!reader)return null;readerStore.set(chip,reader);}
    chip.updateWorldMatrix(true,true);const center=chip.getWorldPosition(v());
    return reader.measure(chipXZ||[center.x,center.z],paw);
  }
  // A completed route could leave a different preceding walking/idle
  // bone state than the independent third rehearsal.  A bone target alone
  // therefore is not a support constraint. Solve from one restored native
  // idle chain and verify the real skinned sole in the chip footprint.
  // First-chip press and ordinary walk/idle never enter this function.
  function thirdContactAim(q,chipGroup,preview=null){
    const paw=q.paw||0,easeLift=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},lift=paw<=.5?.0045*easeLift(paw/.5):.0045+(.041-.0045)*easeLift((paw-.5)/.5),orientation=Math.round((q.cat.yaw||0)*10000),base=q.cat.thirdPressY,
      at=q.cat.p||[0,0],near=Math.hypot(at[0]-1.216,at[1]-1.690)<.004,chip=q.props?.chips?.[2],
      present=!chip||Math.hypot(chip[0]-1.20,chip[1]-1.68)<.014,
      restKey=[orientation,...at.map(x=>Math.round(x*10000)),Math.round(group.getWorldPosition(v()).y*10000)].join(':'),
      key0=(present?'disc:':'floor:')+restKey,key=key0+':'+Math.round(paw*1000),store=preview?.calibration||(q.live?thirdPressCalibration:directorPressCalibration),
      footBone=bones.frontFootL,floor=group.getWorldPosition(v()).y,goal=lift-.00010,scope=q.live?'live-exact-disc':'director-exact-disc';
    const restore=()=>{if(idleChainBase)idleBones.forEach((b,i)=>{b.quaternion.copy(idleChainBase[i].q);b.position.copy(idleChainBase[i].p);});group.updateMatrixWorld(true);};
    const apply=(h,offset=0,shift=[0,0])=>{restore();aimFoot(group.localToWorld(v(shift[0],h,shift[1])),true);group.updateMatrixWorld(true);
      if(footBone){const localAxis=new T.Vector3(.09,0,-.09),worldAxis=localAxis.clone().applyQuaternion(group.getWorldQuaternion(new T.Quaternion())),angle=worldAxis.length(),rot=new T.Quaternion().setFromAxisAngle(worldAxis.normalize(),angle),pq=footBone.parent.getWorldQuaternion(new T.Quaternion());footBone.quaternion.premultiply(pq.clone().invert().multiply(rot).multiply(pq)).normalize();group.updateMatrixWorld(true);}
      // Residual compression is limited to 1.5mm at the real pad/wrist.
      if(footBone&&offset){const p=footBone.getWorldPosition(v());p.y+=offset;footBone.position.copy(footBone.parent.worldToLocal(p));group.updateMatrixWorld(true);}};
    const pressed=store.get(key0+':0'),discPressed=store.get('disc:'+restKey+':0'),cached=store.get(key);
    let h=cached?.h??(pressed?.h??Math.max(.005,base-(q.live?.0031:.0013)))+lift,
      best=null,measurement=null,attempts=0,settle=cached?.settle??0,
      shift=(cached?.shift||pressed?.shift||(present?discPressed?.shift:discPressed?.shift?.map(x=>x*Math.min(1,paw/.3)))||[0,0]).slice();
    function measure(){
      if(present){
       if(!chipGroup)return null;
       const m=contactDisc({chip:chipGroup,chipXZ:chip||[1.20,1.68],paw,readerStore:preview?.readers||discReaders});
       if(!m)return null;const gap=m.discGap??m.minGap??null;
       return {...m,gap:Number.isFinite(gap)?gap:null,y:m.minSkinY??m.point?.[1]??null};
      }
      const exact=chipGroup?contactDisc({chip:chipGroup,chipXZ:chip,paw,readerStore:preview?.readers||discReaders}):null,m=exact&&Number.isFinite(exact.groundMin)?{...exact,y:exact.groundMin,n:exact.count}:soleAtThirdChip(true);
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
    if(paw<=.75&&near){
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
  function paperContactAim(q,chipGroup){
    const pp=q.cat.paperPress,paw=Math.max(0,Math.min(1,pp.amount??0)),ease=x=>x*x*(3-2*x),lift=.024*ease(paw),orientation=Math.round((q.cat.yaw||0)*10000),base=.0173,
      at=q.cat.p||[0,0],center=chipGroup.getWorldPosition(v()),chip=[center.x,center.z],near=Math.hypot(at[0]-chip[0],at[1]-chip[1])<.045,present=!!chipGroup.visible&&Math.hypot(chip[0]-pp.anchor[0],chip[1]-pp.anchor[1])<.001,
      restKey=[orientation,...at.map(x=>Math.round(x*10000)),...chip.map(x=>Math.round(x*10000)),Math.round(group.getWorldPosition(v()).y*10000)].join(':'),key0='paper:'+restKey,key=key0+':'+Math.round(paw*1000),store=paperPressCalibration,
      footBone=bones.frontFootL,floor=group.getWorldPosition(v()).y,goal=lift-.00010,scope='director-actual-paper-paw';
    const restore=()=>{if(idleChainBase)idleBones.forEach((b,i)=>{b.quaternion.copy(idleChainBase[i].q);b.position.copy(idleChainBase[i].p);});group.updateMatrixWorld(true);};
    const apply=(h,offset=0,shift=[0,0])=>{restore();aimFoot(group.localToWorld(v(shift[0],h,shift[1])),true);group.updateMatrixWorld(true);
      if(footBone){const localAxis=new T.Vector3(.09,0,-.09),worldAxis=localAxis.clone().applyQuaternion(group.getWorldQuaternion(new T.Quaternion())),angle=worldAxis.length(),rot=new T.Quaternion().setFromAxisAngle(worldAxis.normalize(),angle),pq=footBone.parent.getWorldQuaternion(new T.Quaternion());footBone.quaternion.premultiply(pq.clone().invert().multiply(rot).multiply(pq)).normalize();group.updateMatrixWorld(true);}
      // Residual compression is limited to 1.5mm at the real pad/wrist.
      if(footBone&&offset){const p=footBone.getWorldPosition(v());p.y+=offset;footBone.position.copy(footBone.parent.worldToLocal(p));group.updateMatrixWorld(true);}};
    const pressed=store.get(key0+':0'),discPressed=store.get('disc:'+restKey+':0'),cached=store.get(key);
    let h=cached?.h??(pressed?.h??Math.max(.005,base-(q.live?.0031:.0013)))+lift,
      best=null,measurement=null,attempts=0,settle=cached?.settle??0,
      shift=(cached?.shift||pressed?.shift||(present?discPressed?.shift:discPressed?.shift?.map(x=>x*Math.min(1,paw/.3)))||[0,0]).slice();
    function measure(){
      if(present){
       if(!chipGroup)return null;
       const m=contactDisc({chip:chipGroup,chipXZ:chip,paw});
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
      const p=toe.getWorldPosition(v()),a=m?.nearestPoint||[p.x,p.y,p.z],center=chip,delta=v(center[0]-a[0],0,center[1]-a[2]);
      if(delta.lengthSq()<1e-10)return s;delta.setLength(Math.min(.003,Math.max(.0015,(m?.nearestXZ??.006)-.0035)));
      const w=group.getWorldPosition(v()),d=group.worldToLocal(w.clone().add(delta)).sub(group.worldToLocal(w.clone()));
      const result=[s[0]+d.x,s[1]+d.z],n=Math.hypot(...result);return n>.006?result.map(x=>x*.006/n):result;
    }
    if(near&&present){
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
      if(best){h=best.h;settle=best.settle;shift=best.shift;store.set(key,{h,settle,shift});apply(h,settle,shift);measurement=measure();paperPressProof={scope,key,present,orientation,base,current:h,settle,shift,targetGap:goal,actualGap:measurement?.gap??null,actual:measurement?.y??null,contact:measurement?.contact??null,contactPatchArea:measurement?.contactPatchArea??null,covered:measurement?.covered??null,discTop:measurement?.discTop??null,groundMin:measurement?.groundMin??null,attempts,paw};return;}
      if(present){paperPressProof={scope,key,present,orientation,base,current:h,settle,shift,targetGap:goal,actualGap:null,contact:false,attempts,paw,reason:'no actual projected paper/paw triangle intersection'};}
    }
    apply(h,cached?.settle??0,shift);
  }
  let firstPressProof=null,firstWasActive=false,firstSteady=null,paperPressProof=null,paperWasActive=false;const paperPressCalibration=new Map();
  function rotateFrontPadFixedToe(pitch,roll){
    const foot=bones.frontFootL,originalToe=toe.getWorldPosition(v()),axis=new T.Vector3(pitch,0,roll),angle=axis.length();
    if(!foot||angle<1e-8)return {translation:0,toeError:0};
    axis.applyQuaternion(group.getWorldQuaternion(new T.Quaternion())).normalize();const rot=new T.Quaternion().setFromAxisAngle(axis,angle),targetRotation=rot.multiply(foot.getWorldQuaternion(new T.Quaternion())).normalize();
    const keepRotation=()=>{foot.quaternion.copy(foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(targetRotation)).normalize();group.updateMatrixWorld(true)};
    keepRotation();const target=foot.getWorldPosition(v()).add(originalToe.clone().sub(toe.getWorldPosition(v())));
    // Preserve authentic long limb lengths; aim the ankle through the
    // original upper chain while holding the paw orientation fixed.
    for(let i=0;i<16;i++){if(foot.getWorldPosition(v()).distanceTo(target)<.00004)break;for(const b of chain.filter(b=>b!==foot)){group.updateMatrixWorld(true);const at=b.getWorldPosition(v()),cur=foot.getWorldPosition(v()).sub(at).normalize(),want=target.clone().sub(at).normalize();if(cur.dot(want)>.9999995)continue;const q=new T.Quaternion().setFromUnitVectors(cur,want),pq=b.parent.getWorldQuaternion(new T.Quaternion());b.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq)).normalize();keepRotation();}}
    keepRotation();const residual=originalToe.clone().sub(toe.getWorldPosition(v())),translation=Math.min(.0015,residual.length());if(translation>0){residual.setLength(translation);foot.position.copy(foot.parent.worldToLocal(foot.getWorldPosition(v()).add(residual)));group.updateMatrixWorld(true);}
    return {translation,toeError:originalToe.distanceTo(toe.getWorldPosition(v()))};
  }
  const firstPitchCache=new Map();
  function firstPressAim(q,rampGroup){
    const base=.0206,target=-.0001,raw=rampGroup?.geometry?.attributes?.position;let top=0;
    if(raw)for(let i=0;i<raw.count;i++)top=Math.max(top,raw.getY(i));
    const key=[q.cat.p[0],q.cat.p[1],q.cat.yaw,Math.round(top*10000)].join(':');
    function trial(pitch,roll=.08,h=base){
      if(idleChainBase)idleBones.forEach((b,i)=>{b.quaternion.copy(idleChainBase[i].q);b.position.copy(idleChainBase[i].p)});group.updateMatrixWorld(true);
      aimFoot(group.localToWorld(v(0,h,0)));group.updateMatrixWorld(true);
      const fixed=rotateFrontPadFixedToe(pitch,roll),m=rampGroup?contactDisc({chip:rampGroup,paw:0}):null;return {pitch,roll,h,fixed,m,error:Number.isFinite(m?.discGap)?target-m.discGap:null};
    }
    const comp=Math.max(0,Math.min(1,q.live?.pawPressAmount??(.0167-top)/.0048)),cache=firstPitchCache.get(key);
    const nominalPitch=.12+.4712269211886908*comp,nominalHeight=.02285-.00225*comp;
    let r=trial(cache?.pitch??nominalPitch,cache?.roll??.08,cache?.h??nominalHeight),best=r;
    function better(a){if(Number.isFinite(a.error)&&(!Number.isFinite(best.error)||Math.abs(a.error)<Math.abs(best.error)))best=a;return a;}
    if(Number.isFinite(r.error)&&Math.abs(r.error)>.00006){
      for(let i=0;i<6;i++){const next=Math.max(-.22,Math.min(.76,r.pitch-r.error*140));if(Math.abs(next-r.pitch)<.002)break;r=better(trial(next,r.roll,r.h));if(Math.abs(r.error)<.00006)break;}
      if(Math.abs(best.error)>.00006){r=best;for(let i=0;i<6;i++){let h=Math.max(base-.0028,Math.min(base+.0028,r.h+r.error*.92));if(Math.abs(h-r.h)<.00002)break;r=better(trial(r.pitch,r.roll,h));if(Math.abs(r.error)<.00006)break;}}
      if(Math.abs(best.error)>.00010){const b=best;for(const roll of [-.12,-.04,.16,.24])better(trial(b.pitch,roll,b.h));}
    }
    if(Number.isFinite(best.error)){r=trial(best.pitch,best.roll,best.h);firstPitchCache.set(key,{pitch:best.pitch,roll:best.roll,h:best.h});}
    return {pitch:r.pitch,roll:r.roll,toeHeight:r.h,top,...r.fixed};
  }
  const walkSupport=createCatWalkSupport(T,{group,root,bones}),previewSupport=createLegacySupport(T,{group,root,bones}),hoverPreviewCache=new WeakMap();
  const easeTerminal=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  let initialIdleMorph=null;
  function terminalHoverPose(state,chipGroup){
   if(!chipGroup?.visible||!idleChainBase)return null;
   const story=globalThis.EP01Story,final=story?.sample?.(536);if(!final?.cat||!final.props?.chips?.[2])return null;
   chipGroup.updateWorldMatrix(true,true);const target=final.props.chips[2],at=chipGroup.getWorldPosition(v());if(Math.hypot(at.x-target[0],at.z-target[1])>.001)return null;
   const p=state.final.p,fy=state.floorAt?.(p)??story.floorHeight(p),sig=[...p,state.final.yaw,fy,...target,...chipGroup.matrixWorld.elements];
   chipGroup.traverse(o=>{if(o.isMesh)sig.push(o.uuid,o.geometry?.uuid,o.geometry?.attributes?.position?.version??o.geometry?.attributes?.position?.data?.version??0,o.geometry?.index?.version??0,...o.matrixWorld.elements);});
   const cached=hoverPreviewCache.get(chipGroup);if(cached&&cached.sig.length===sig.length&&sig.every((x,i)=>x===cached.sig[i]))return cached.pose;
   const rootP=group.position.clone(),rootQ=group.quaternion.clone(),saved=idleBones.map(b=>({q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()})),savedMorph=native.morphTargetInfluences?.slice(),savedProof=lastPressProof;
   const preview={calibration:new Map(),readers:new WeakMap()};let result=null;
   try{
    group.position.set(p[0],fy,p[1]);group.rotation.y=state.final.yaw;
    idleBones.forEach((b,i)=>{b.quaternion.copy(idleChainBase[i].q);b.position.copy(idleChainBase[i].p);});
    group.updateMatrixWorld(true);const q={...final,paw:.2}; // true hovering pad, ~1.5mm above the actual chip
    thirdContactAim(q,chipGroup,preview);
    previewSupport.beforeFrame();previewSupport.solve(q,state.floorAt,{idleSupport:true,exclude:['frontL']});
    group.updateMatrixWorld(true);
    const witness=contactDisc({chip:chipGroup,chipXZ:target,paw:q.paw,readerStore:preview.readers});
    if(witness&&Number.isFinite(witness.discGap)&&witness.discGap>.0008&&!witness.contact&&(witness.penetrationArea??0)<=1e-12){
     const anchors={};for(const id of ['frontL','frontR','rearL','rearR']){const pre=id.slice(0,-1),tag=id.at(-1),bone=bones[pre+'Foot'+tag];anchors[id]={p:bone.getWorldPosition(v()).toArray(),q:bone.getWorldQuaternion(new T.Quaternion()).toArray(),toe:bones[pre+'Toe'+tag].quaternion.toArray(),floorGap:previewSupport.proof()?.after?.[id]?.gap??0};}
     result={bones:idleBones.map(b=>({q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()})),anchors,hoverGap:witness.discGap};
    }
   }finally{
    previewSupport.beforeFrame();group.position.copy(rootP);group.quaternion.copy(rootQ);idleBones.forEach((b,i)=>{b.quaternion.copy(saved[i].q);b.position.copy(saved[i].p);b.scale.copy(saved[i].s);});if(savedMorph)for(let i=0;i<savedMorph.length;i++)native.morphTargetInfluences[i]=savedMorph[i];lastPressProof=savedProof;group.updateMatrixWorld(true);
   }
   hoverPreviewCache.set(chipGroup,{sig,pose:result});return result;
  }

  function terminalPlan(q,gait,chipGroup,floorAt){
   if(!gait||q.live||q.t<=534.6||q.t>=536)return null;
   const story=globalThis.EP01Story,final=story?.catAt?.(536),start=story?.catAt?.(534.6),g0=directorGait({t:534.6,cat:start}),gNear=directorGait({t:534.61,cat:story.catAt(534.61)}),gEnd=directorGait({t:535.99,cat:story.catAt(535.99)});
   if(!final||!g0||!gNear||!gEnd)return null;
   const hover=terminalHoverPose({final,floorAt},chipGroup);if(!hover)return null;
   const finish=Math.floor(gEnd.cycle)+.82,duration=536-534.6,u=Math.max(0,Math.min(1,(q.t-534.6)/duration)),u2=u*u,u3=u2*u,
    startSpeed=(gNear.cycle-g0.cycle)/.01,cycle=(2*u3-3*u2+1)*g0.cycle+(u3-2*u2+u)*duration*startSpeed+(-2*u3+3*u2)*finish;
   const offsets={frontL:0,rearL:.25,frontR:.5,rearR:.75};
   for(const [id,a] of Object.entries(hover.anchors)){const step=Math.floor(finish+offsets[id])+(id==='frontL'?1:0);a.step=step;}
   gait.cycle=cycle;gait.blend=1;gait.finalPhase=finish;gait.finalAnchors=hover.anchors;
   return {hover,bodyWeight:easeTerminal((cycle-(finish-1.4))/1.4)};
  }

  // Pose reuse is permitted only for identical current live physical state.
  // Fresh actual projected mesh measurement still supplies each frame's
  // proof, and main's real actor obstruction is never cached here.
  function firstSig(q,ramp){group.updateWorldMatrix(true,true);ramp.updateWorldMatrix(true,true);const g=ramp.geometry,a=g.attributes.position,ix=g.index,ng=native.geometry;return [q.cat.p[0],q.cat.p[1],q.cat.yaw,q.live.pawPressAmount,ramp,g,a,a?.version,ix,ix?.version,...ramp.matrixWorld.elements,...group.matrixWorld.elements,...native.matrixWorld.elements,...native.bindMatrix.elements,...native.bindMatrixInverse.elements,native,ng,ng.attributes.position,ng.attributes.position.version,ng.attributes.skinIndex,ng.attributes.skinIndex.version,ng.attributes.skinWeight,ng.attributes.skinWeight.version,ng.index,ng.index.version,...(native.morphTargetInfluences||[]),...Object.values(ng.morphAttributes).flatMap(attrs=>attrs.flatMap(a=>[a,a.version,a.count])),...idleBones.flatMap(b=>[b,...b.position.toArray(),...b.quaternion.toArray(),...b.scale.toArray(),...b.matrixWorld.elements])];}
  const sameSig=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
  function finishFirst(q,ramp,pose,rootBefore){const m=contactDisc({chip:ramp,paw:0}),amount=q.live?Math.max(0,Math.min(1,Number(q.live.pawPressAmount))):Math.max(0,Math.min(1,(.0167-pose.top)/.0048));return {scope:q.live?"current V37 actual native paw triangles on actual cloth triangles":"director V37 actual paw triangles on actual cloth",amount,actualGap:m?.discGap??null,contact:!!m?.contact&&m.penetrationArea<=1e-12,contactPatchArea:m?.contactPatchArea??null,penetrationArea:m?.penetrationArea??null,point:m?.point??null,chipPoint:m?.chipPoint??null,covered:m?.covered??false,toe:toe.getWorldPosition(v()).toArray(),rootShift:rootBefore.distanceTo(group.getWorldPosition(v())),...pose};}
  function update(q,chipGroup,floorAt,firstRampGroup,paperGroup){
    if(terrainWasActive){holder.position.copy(holderBasePosition);holder.quaternion.copy(holderBaseQuaternion);terrainWasActive=false;group.updateMatrixWorld(true);}
    const mayReuse=!!q.live&&!!q.cat?.pressRise&&!q.cat?.moving&&q.cat?.thirdPressY==null&&!q.cat?.attention&&!q.cat?.paperPress&&!!firstRampGroup?.visible&&firstWasActive&&firstSteady;
    if(mayReuse&&sameSig(firstSteady.sig,firstSig(q,firstRampGroup))){const proof=finishFirst(q,firstRampGroup,firstSteady.pose,group.getWorldPosition(v()));if(proof.contact&&proof.rootShift<1e-9){firstPressProof=proof;return;}}
    firstSteady=null;walkSupport.beforeFrame();
    const walking=!!q.cat?.moving,third=q.cat?.thirdPressY!=null&&!walking,paper=!!q.cat?.paperPress&&!q.live&&!walking&&!third&&!!paperGroup?.visible,first=!!q.cat?.pressRise&&!walking&&!third&&!paper&&!!firstRampGroup?.visible;
    const rootBefore=group.getWorldPosition(v());let firstPose=null;
    if(firstWasActive&&!first&&idleChainBase){idleBones.forEach((b,i)=>{b.quaternion.copy(idleChainBase[i].q);b.position.copy(idleChainBase[i].p)});firstPitchCache.clear();}
    firstWasActive=first;firstPressProof=null;if(paperWasActive&&!paper&&idleChainBase){idleBones.forEach((b,i)=>{b.quaternion.copy(idleChainBase[i].q);b.position.copy(idleChainBase[i].p)});paperPressCalibration.clear();}paperWasActive=paper;paperPressProof=null;
    if(thirdWasActive&&!third&&idleChainBase)idleBones.forEach((b,i)=>b.position.copy(idleChainBase[i].p));
    thirdWasActive=third;
    const m=walking?'walk':'idle';if(mode!==m){mix.stopAllAction();actions[m].play();mode=m;}
    // Set absolute state for scrubbing. Idle uses one weight-bearing pose,
    // avoiding sliding feet from an uncontrolled looping animation.
    const gait=walking&&routeGaitEnabled?directorGait(q):null;let walkingFloor=floorAt;
    if(gait&&routeTerrainEnabled){walkingFloor=renderedTerrainFloor(T,group,floorAt);const terrain=directorTerrainHeight(gait,q.cat,walkingFloor);if(terrain){gait.terrain=terrain;group.position.y=terrain.height;
      // Small physical support-plane body tilt about the measured torso
      // midpoint; actual four leg IK still anchors the individual paws.
      if(Math.abs(terrain.pitch)>1e-10||Math.abs(terrain.roll)>1e-10){const Q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),terrain.pitch).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),terrain.roll));
      holder.position.copy(holderBasePosition).sub(terrainPivot).applyQuaternion(Q).add(terrainPivot);holder.quaternion.copy(Q).multiply(holderBaseQuaternion);terrainWasActive=true;}
    }}
    const plannedTerminal=terminalPlan(q,gait,chipGroup,floorAt);
    const legacyTime=q.cat?.reverse?1000-q.t*1.15:q.t*1.15;
    let clipTime=walking?legacyTime:0;
    if(gait&&gait.blend>0){
      const duration=actions.walk.getClip().duration,base=legacyTime/duration%1,phase=gait.cycle%1;
      const delta=Math.atan2(Math.sin((phase-base)*Math.PI*2),Math.cos((phase-base)*Math.PI*2))/(Math.PI*2);
      // Match the original native clip exactly at surveyed contact
      // boundaries, using the shortest circular phase transition.
      clipTime=((base+delta*gait.blend+1)%1)*duration;
    }
    mix.setTime(clipTime);
    if(plannedTerminal){
      const w=plannedTerminal.bodyWeight,target=plannedTerminal.hover.bones;
      idleBones.forEach((b,i)=>{b.quaternion.slerp(target[i].q,w);b.position.lerp(target[i].p,w);b.scale.lerp(target[i].s,w);});
      if(initialIdleMorph&&native.morphTargetInfluences)for(let i=0;i<initialIdleMorph.length;i++)native.morphTargetInfluences[i]+=(initialIdleMorph[i]-native.morphTargetInfluences[i])*w;
    }
    group.updateMatrixWorld(true);
    if(walking)walkSupport.solve(q,walkingFloor,{gait});
    if(plannedTerminal){
      const neutral=new T.Quaternion(),w=plannedTerminal.bodyWeight;
      ['tail1','tail2','tail3','tail4','tail_05'].forEach((n,i)=>{const b=bones[n],wave=Math.sin((q.t||0)*1.34-i*.52);b.quaternion.slerp(neutral,w*(.87+.026*wave));b.rotateY(w*(.045+.011*i)*wave);});
      group.updateMatrixWorld(true);
    }
    if(!walking&&toe){
      if(!idleChainBase){idleChainBase=idleBones.map(b=>({q:b.quaternion.clone(),p:b.position.clone()}));initialIdleMorph=native.morphTargetInfluences?.slice();}
      if(q.cat?.thirdPressY!=null)thirdContactAim(q,chipGroup);
      else if(first)firstPose=firstPressAim(q,firstRampGroup);
      else if(paper)paperContactAim(q,paperGroup);
      else {
        // Three skips unchanged keys at idle time zero. Reset before IK,
        // otherwise rewinding can reuse the preceding frame's wrist pose.
        idleBones.forEach((bone,i)=>{
          bone.quaternion.copy(idleChainBase[i].q);
          bone.position.copy(idleChainBase[i].p);
        });
        group.updateMatrixWorld(true);
        const target=group.localToWorld(v(0,(q.cat?.pressRise ? .0206 : .0148)+(q.paw||0)*.041,0));
        aimFoot(target,true);
      }
      walkSupport.solve(q,floorAt,{idleSupport:true,exclude:third||first||paper?['frontL']:[]});
      const attention=!!q.cat?.attention||!q.live&&(q.t>=58&&q.t<403||q.t>=1390&&q.t<1618);
      if(attention){bones.head.rotateY(.055*Math.sin(q.t*.48));bones.earL_01?.rotateZ(.09*Math.sin(q.t*1.6));}
    }
    group.updateMatrixWorld(true);
    // The current, post-support/post-attention visible skin and actual fabric
    // furnish the R13 proof; no trial/pre-support value can grant contact.
    if(paper){const m=contactDisc({chip:paperGroup,paw:q.cat.paperPress.amount??0});paperPressProof={...paperPressProof,scope:"director-actual-paper-paw-post-support",actualGap:m?.discGap??null,contact:!!m?.contact&&m.penetrationArea<=1e-12,penetrationArea:m?.penetrationArea??null,contactPatchArea:m?.contactPatchArea??null,clear:!!m?.clear,point:m?.point??null,chipPoint:m?.chipPoint??null,rootShift:rootBefore.distanceTo(group.getWorldPosition(v()))};}
    if(first&&firstPose){firstPressProof=finishFirst(q,firstRampGroup,firstPose,rootBefore);if(q.live&&!q.cat?.attention&&firstPressProof.contact&&firstPressProof.rootShift<1e-9)firstSteady={pose:firstPose,sig:firstSig(q,firstRampGroup)};}
  }
  // Local isolated GPU audition only: sample the actual packaged clip and
  // corrective shape, never used by gameplay/contact proof.
  function previewNativeClip(name,t){if(!['idle','walk','run','sleep','act-cute'].includes(name)||!actions[name])throw Error('invalid isolated native clip');walkSupport.beforeFrame();firstSteady=null;firstPressProof=null;firstWasActive=false;thirdWasActive=false;mix.stopAllAction();actions[name].play();mix.setTime(t);mode='diagnostic';group.updateMatrixWorld(true);native.skeleton.update();return{clip:name,time:t,duration:actions[name].getClip().duration,morph:native.morphTargetInfluences?.slice(),oneActualSkin:true};}
  update({t:0,paw:0});return {group,update,bones,toe,reachLeft,previewNativeClip,pressToeY:.0206,pressProof:()=>lastPressProof,firstPressProof:()=>firstPressProof,paperPressProof:()=>paperPressProof,scale:.50,contactDisc,walkProof:()=>walkSupport.proof(),terrainComputeCacheStats:()=>walkSupport.cacheStats(),setWalkSupportEnabled:v=>walkSupport.setEnabled(v),setRouteGaitEnabled:v=>{routeGaitEnabled=!!v;},setRouteTerrainEnabled:v=>{routeTerrainEnabled=!!v;}};
 }};
}
