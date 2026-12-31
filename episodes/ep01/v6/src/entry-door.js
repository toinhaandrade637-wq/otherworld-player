/* The residence door is normally CLOSED. It is not a puzzle or a game-state
 * shortcut. Optional inspection uses the actual two hinge pivots and
 * rejects a swept leaf at both human and miniature exploration scales. */
(function(root){
'use strict';
class EntryDoor{
 constructor(T,hook,entry,rescan){this.T=T;this.hook=hook;this.entry=entry;this.rescan=rescan;this.degrees=entry?.openDegrees??0;this.last=null;}
 state(){return{degrees:this.degrees,open:this.degrees>90,center:this.hook?.group.position.toArray(),metrics:this.hook?.group.userData.entryMetrics,last:this.last};}
 change(open,observer){
  if(!this.hook)return false;
  const target=open?92:0,from=this.degrees;
  if(target===from){this.last={ok:true,unchanged:true};return true;}
  const T=this.T,steps=Math.ceil(Math.abs(target-from)/2);
  // Both real exploration bodies must remain outside the physical sweep.
  // At this bare-board doorway, use the same 2–39mm miniature body
  // band as static occupancy, retaining the existing 30mm human lower bound.
  // Cache each visible solid's bounds in its vertical pivot frame. Testing
  // the disc against the rotated local rectangles is conservative at mesh
  // corners, but avoids rejecting the whole diagonal leaf's world AABB.
  if(observer?.active&&(observer.mode==='human'||observer.mode==='micro')){
   const p=observer.p,r=observer.radius,micro=observer.mode==='micro',low=micro?.002:.03,high=micro?.039:1.74;
   if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||!Number.isFinite(r)||r<=0){this.last={ok:false,reason:'观察位置无效'};return false;}
   const inv=new T.Matrix4(),local=new T.Matrix4(),eye=new T.Vector3(),floor=new T.Vector3(),ceil=new T.Vector3(),scale=new T.Vector3();
   const leaves=this.hook.leaves.map(leaf=>{
    leaf.updateWorldMatrix(true,true);inv.copy(leaf.matrixWorld).invert();
    const bounds=[];leaf.traverseVisible(o=>{
     if(!o.isMesh||!o.geometry?.attributes.position)return;
     if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
     const b=o.geometry.boundingBox.clone().applyMatrix4(local.multiplyMatrices(inv,o.matrixWorld));
     if(b.isEmpty())return;
     const reach=Math.hypot(Math.max(Math.abs(b.min.x),Math.abs(b.max.x)),Math.max(Math.abs(b.min.z),Math.abs(b.max.z)));
     bounds.push({b,reach});
    });return {leaf,bounds};
   });
   const stepRadians=Math.abs(target-from)*Math.PI/(180*steps);
   for(let i=0;i<=steps;i++){
    const angle=from+(target-from)*i/steps;
    this.hook.setDegrees(angle);
    for(const {leaf,bounds} of leaves){
     inv.copy(leaf.matrixWorld).invert();
     eye.set(p[0],0,p[1]).applyMatrix4(inv);
     floor.set(p[0],low,p[1]).applyMatrix4(inv);ceil.set(p[0],high,p[1]).applyMatrix4(inv);
     leaf.getWorldScale(scale);
     const localR=r/Math.min(Math.abs(scale.x),Math.abs(scale.z));
     for(const {b,reach} of bounds){
      if(b.max.y<Math.min(floor.y,ceil.y)||b.min.y>Math.max(floor.y,ceil.y))continue;
      const d=Math.hypot(Math.max(b.min.x-eye.x,0,eye.x-b.max.x),Math.max(b.min.z-eye.z,0,eye.z-b.max.z));
      // The nearest sampled angle is at most half a step away. Bound the
      // unsampled chord travel by this part's actual maximum pivot reach.
      const margin=2*reach*Math.sin(stepRadians/4)+1e-6;
      if(d<localR+margin){this.hook.setDegrees(from);this.last={ok:false,reason:'请退出门扇开启范围',angle,mode:observer.mode};return false;}
     }
    }
   }
  }
  this.hook.setDegrees(target);this.degrees=target;this.rescan?.();this.last={ok:true,from,to:target};return true;
 }
}
const api={EntryDoor};
if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01EntryDoor=api;
})(typeof globalThis!=='undefined'?globalThis:this);
