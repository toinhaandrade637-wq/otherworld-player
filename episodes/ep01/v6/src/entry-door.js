/* The residence door is normally CLOSED. It is not a puzzle or a game-state
 * shortcut. Optional inspection uses the actual two hinge pivots and
 * rejects a swept leaf when the walking camera represents a person there. */
(function(root){
'use strict';
class EntryDoor{
 constructor(T,hook,entry,rescan){this.T=T;this.hook=hook;this.entry=entry;this.rescan=rescan;this.degrees=entry?.openDegrees??0;this.last=null;}
 state(){return{degrees:this.degrees,open:this.degrees>90,center:this.hook?.group.position.toArray(),metrics:this.hook?.group.userData.entryMetrics,last:this.last};}
 change(open,observer){
  if(!this.hook)return false;
  const target=open?92:0,from=this.degrees;
  if(target===from){this.last={ok:true,unchanged:true};return true;}
  const T=this.T,box=new T.Box3(),steps=Math.ceil(Math.abs(target-from)/2);
  // Actual leaf AABBs including handles, bracket and trim, swept at ≤2°.
  // A conservative observer check doesn't pretend to calculate hinge force.
  if(observer?.active&&observer.mode==='human'){
   const p=observer.p,r=observer.radius;
   for(let i=0;i<=steps;i++){
    this.hook.setDegrees(from+(target-from)*i/steps);
    for(const leaf of this.hook.leaves){
     box.setFromObject(leaf,true);if(box.max.y<.03||box.min.y>1.74)continue;
     const d=Math.hypot(Math.max(box.min.x-p[0],0,p[0]-box.max.x),Math.max(box.min.z-p[1],0,p[1]-box.max.z));
     // Max leaf-tip travel between two samples <26mm. Add half this as
     // conservative margin so no person can sit between sweep samples.
     if(d<r+.013){this.hook.setDegrees(from);this.last={ok:false,reason:'请退出门扇开启范围',angle:from+(target-from)*i/steps};return false;}
    }
   }
  }
  this.hook.setDegrees(target);this.degrees=target;this.rescan?.();this.last={ok:true,from,to:target};return true;
 }
}
const api={EntryDoor};
if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01EntryDoor=api;
})(typeof globalThis!=='undefined'?globalThis:this);
