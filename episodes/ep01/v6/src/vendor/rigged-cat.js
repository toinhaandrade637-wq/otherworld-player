import * as T from './three.module.min.js';
import {GLTFLoader} from './loaders/GLTFLoader.js';
// CC0 model source: grab3d.com/models/animals/maine-coon-cat/.
// Real skinned mesh with the original animation rig. White clay study per author direction.
export async function loadCat(){
 // Byte-exact original CC0 GLB, losslessly split for repository transport.
 const base='assets/models/',manifest=await fetch(base+'cat-rigged-parts.json').then(r=>{if(!r.ok)throw Error('cat asset manifest '+r.status);return r.json()});
 const buffers=await Promise.all(manifest.parts.map(async p=>{let r=await fetch(base+p.file);if(!r.ok)throw Error('cat asset '+p.file+' '+r.status);let b=await r.arrayBuffer();if(b.byteLength!==p.bytes)throw Error('cat asset truncated '+p.file);return b;}));
 const merged=new Uint8Array(manifest.bytes);let ofs=0;for(const b of buffers){merged.set(new Uint8Array(b),ofs);ofs+=b.byteLength;}if(ofs!==manifest.bytes)throw Error('cat asset length mismatch');
 const gltf=await new GLTFLoader().parseAsync(merged.buffer,base);
 return {build(Three){
  const group=new Three.Group();group.name='A29_riggedCat';
  const holder=new T.Group(),root=gltf.scene;holder.rotation.y=-Math.PI/2;holder.scale.setScalar(.50);
  holder.position.set(.168889,-.004733,0);holder.add(root);group.add(holder);
  const bones={};
  // Retain the real sculpted silhouette and articulation but intentionally
  // remove the scan's painted fur, colour patches, and gloss. Matte clay.
  const clay=new T.MeshStandardMaterial({name:'EP01_cat_white_clay',color:0xe7e5df,roughness:.86,metalness:0,envMapIntensity:.38,vertexColors:false});
  root.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.material=Array.isArray(o.material)?o.material.map(()=>clay):clay;}});
  const mix=new T.AnimationMixer(root),actions=Object.fromEntries(gltf.animations.map(a=>[a.name,mix.clipAction(a)]));
  let mode='';
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const thirdPressCalibration=new Map();let pressMesh=null,pressVertices=null,lastPressProof=null;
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
  function soleAtThirdChip(){
    if(!pressMesh){root.traverse(o=>{if(o.isSkinnedMesh&&!pressMesh)pressMesh=o});if(!pressMesh)return null;
      const ids=new Set(pressMesh.skeleton.bones.map((b,i)=>/frontToeL|frontFootL/.test(b.name)?i:-1).filter(i=>i>=0)),ix=pressMesh.geometry.attributes.skinIndex,w=pressMesh.geometry.attributes.skinWeight;
      pressVertices=[];for(let i=0;i<ix.count;i++){const a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],b=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(ids.has(k)?b[j]:0),0)>.5)pressVertices.push(i);}
    }
    group.updateMatrixWorld(true);pressMesh.skeleton.update();
    const p=v(),center=toe.getWorldPosition(v());let y=Infinity,n=0;
    for(const idx of pressVertices){pressMesh.getVertexPosition(idx,p);p.applyMatrix4(pressMesh.matrixWorld);if(p.distanceTo(center)<.07&&Math.hypot(p.x-1.20,p.z-1.68)<.012){y=Math.min(y,p.y);n++;}}
    if(!n)return null;return {y,n};
  }
  function thirdToeHeight(q){
    const base=q.cat.thirdPressY,orientation=Math.round((q.cat.yaw||0)*100),paw=q.paw||0;
    let calibrated=thirdPressCalibration.get(orientation);
    if(calibrated==null&&paw<.001&&Math.hypot(q.cat.p[0]-1.216,q.cat.p[1]-1.690)<.003){
      let current=base,goal=group.getWorldPosition(v()).y+.003-.00012,probe=null;
      for(let i=0;i<5;i++){aimFoot(group.localToWorld(v(0,current,0)));probe=soleAtThirdChip();if(!probe)break;const e=goal-probe.y;if(Math.abs(e)<.00010)break;current=Math.max(base-.009,Math.min(base+.005,current+e));}
      if(probe){calibrated=current;thirdPressCalibration.set(orientation,current);lastPressProof={orientation,base,current,sole:probe.y,target:goal,vertices:probe.n};}
    }
    // A seek into a fully lifted pose before any press frame keeps the
    // conservative measured offset. The next real idle press calibrates.
    return (calibrated??Math.max(.005,base-.0032))+paw*.041;
  }
  function update(q){
    const walking=!!q.cat?.moving;
    const m=walking?'walk':'idle';if(mode!==m){mix.stopAllAction();actions[m].play();mode=m;}
    // Set absolute state for scrubbing. Idle uses one weight-bearing pose,
    // avoiding sliding feet from an uncontrolled looping animation.
    mix.setTime(walking?q.cat.reverse?1000-q.t*1.15:q.t*1.15:0);
    group.updateMatrixWorld(true);
    if(!walking&&toe){
      const target=group.localToWorld(v(0,q.cat?.thirdPressY!=null?thirdToeHeight(q):(q.cat?.pressRise ? .0206 : .0148)+(q.paw||0)*.041,0));
      aimFoot(target);
      const attention=!!q.cat?.attention||!q.live&&(q.t>=58&&q.t<403||q.t>=1390&&q.t<1618);
      if(attention){bones.head.rotateY(.055*Math.sin(q.t*.48));bones.earL_01?.rotateZ(.09*Math.sin(q.t*1.6));}
    }
    group.updateMatrixWorld(true);
  }
  update({t:0,paw:0});return {group,update,bones,toe,pressToeY:.0206,pressProof:()=>lastPressProof,scale:.50};
 }};
}
