// Outer pattern ease from the front and side of each fitting, in the bind pose.
// Each record adjusts breadth, depth, idle stance, free elbow offset and
// trouser ease around thigh and shin. No axes depend on the camera.
// Non-frontal poses (11/21/06) are excluded from the depth correction.
const cuts=[
 [[.982,.995,1.052,-.006,1.049,1.034],
  [.935,.958,1.001,-.014,1.026,.975],
  [.893,.967,.90,-.036,1,1],
  [.985,1.019,1.016,-.001,1.033,1.061],
  [.986,.991,1.042,-.002,1.026,1.059],
  [.996,.955,1.014,0,1.03,.947],
  [.899,1,.96,-.014,1,1],
  [.939,.988,.982,-.01,.995,.987]],
 [[.944,.968,.986,-.005,1.007,1.045],
  [.927,1,.974,-.009,1,1],
  [.932,.965,.997,-.01,1,1],
  [.964,.963,1.008,0,1.014,1.04],
  [.956,.966,.976,0,1.012,1.052],
  [.952,1,1.036,-.009,1.04,.997]],
 [[.957,.983,1.036,0,1.03,1.025],
  [.925,1,.96,-.013,1,1],
  [.91,.958,.971,-.02,1,1],
  [.956,.97,.984,0,1.02,1.032],
  [.969,.966,1.008,0,1.015,.995],
  [.986,.989,.977,0,1.002,.982]]
]
export const cut=c=>cuts[c.episode]?.[c.id]??[1,1,1,0,1,1]
export function fitLegs(c,legs){
 const [,depth,,,wide,thick]=cut(c)
 if(!legs||wide===1&&thick===1)return
 for(const leg of legs){
  // Tune the actual seam rings, including their piping. Avoid the pelvis,
  // the shoe, the last centimetres of the hem and the underlying joints.
  for(const [section,offset] of [[leg.upper,0],[leg.lower,.409]]){
   for(const o of section.children){
    if(!o.isMesh)continue
    const g=o.geometry,p=g.attributes.position
    for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=offset-p.getY(i),z=p.getZ(i)
     const t=Math.min(1,Math.max(0,(y-.045)/.18),Math.max(0,(.812-y)/.078))
     if(t===0)continue
     const f=t*t*(3-2*t)
     p.setX(i,x*(1+f*(wide-1)))
     p.setZ(i,z*(1+f*(thick/depth-1)))
    }
    p.needsUpdate=true;g.boundingBox=g.boundingSphere=null
   }
  }
 }
}
