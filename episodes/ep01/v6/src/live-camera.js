/* Camera-only near-person framing: inspect the actual actor in the same room.
 * No actor coordinates, game clock, judgement, or meshes are changed. */
(function(root){
'use strict';
function visible(o){for(let a=o;a;a=a.parent)if(!a.visible)return false;return true}
function desc(o,g){for(let a=o;a;a=a.parent)if(a===g)return true;return false}
function solid(o){if(o.userData?.nonSolidDecal||!visible(o))return false;return (Array.isArray(o.material)?o.material:[o.material]).some(m=>m&&(!m.transparent||m.opacity>.45));}
class ActorCamera{
 constructor(T,staticMeshes,stage,cat){this.T=T;this.staticMeshes=staticMeshes;this.stage=stage;this.cat=cat;this.ray=new T.Raycaster();this.last=null;}
 frame(actor,p,distanceXZ=.095,rise=.052){
  if(!actor||!p?.p)return null;
  const T=this.T,V=(...x)=>new T.Vector3(...x),at=V(p.p[0],p.y+.018,p.p[1]),yaw=p.yaw||0;
  const ext=[],tmp=V(0,0,0);
  // The stage list is local to the actual subject, not a virtual proxy.
  // Actual glass remains transparent; opaque objects, other people, and
  // actual cat mesh can occlude the camera. The visible subject is excluded.
  for(const group of [this.stage,this.cat])group?.traverse(o=>{if(o.isMesh&&!desc(o,actor)&&solid(o)&&o.getWorldPosition(tmp).distanceTo(at)<.45)ext.push(o)});
  let best=null;
  for(const angle of [0,.68,-.68,1.57,-1.57,2.35,-2.35,Math.PI]){
   const a=yaw+angle,wanted=V(at.x-Math.sin(a)*distanceXZ,at.y+rise,at.z-Math.cos(a)*distanceXZ);
   const vector=wanted.clone().sub(at),len=vector.length();this.ray.set(at,vector.normalize());this.ray.near=.004;this.ray.far=len;
   const bounded=this.staticMeshes.filter(x=>solid(x.o)&&this.ray.ray.intersectsBox(x.box)).map(x=>x.o);
   const hits=this.ray.intersectObjects([...bounded,...ext],false),distance=hits.length?Math.max(0,hits[0].distance-.005):len;
   if(distance<.030)continue;
   const pos=at.clone().add(vector.multiplyScalar(distance)),score=distance-.009*Math.abs(angle);
   if(!best||score>best.score)best={pos,at,score,angle,distance,occluded:!!hits.length};
   if(!hits.length&&angle===0)break;
  }
  if(!best)return null;
  this.last={position:best.pos.toArray(),target:best.at.toArray(),distance:best.distance,occluded:best.occluded,angle:best.angle};
  return best;
 }
}
const api={ActorCamera,solid};
if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ActorCamera=api;
})(typeof globalThis!=='undefined'?globalThis:this);
