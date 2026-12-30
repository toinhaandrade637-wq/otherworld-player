// V37. Solve the elbow on one side of the shoulder–carpus line.
// The pad stays aligned with the wrist when the carpus lifts. Unconstrained
// CCD used to swivel the last two very short bones through a half-turn.
export function felineReach(T, group, bones) {
  const {frontUprL:arm, frontLwrL:fore, frontHorselinkL:wrist,
    frontToeL:toe, clavicleL:blade}=bones;
  const V=(...a)=>new T.Vector3(...a), Q=()=>new T.Quaternion();
  const p=b=>b.getWorldPosition(V()), q=b=>b.getWorldQuaternion(Q());
  function pose(b,world) {
    b.quaternion.copy(q(b.parent).invert().multiply(world)).normalize();
  }
  function align(b,child,point) {
    const origin=p(b);
    const from=p(child).sub(origin).normalize(), to=point.clone().sub(origin).normalize();
    pose(b,Q().setFromUnitVectors(from,to).multiply(q(b)));
  }
  return (goal,reach=0)=>{
    const global=q(group), side=V(0,0,1).applyQuaternion(global);
    const lift=Math.min(1,Math.max(0,(goal.y-p(toe).y)/.046));
    const angle=-.17*lift-.52*reach;
    const pitch=Q().setFromAxisAngle(side,angle);
    const handQ=pitch.clone().multiply(q(wrist));
    const carpus=goal.clone().sub(p(toe).sub(p(wrist)).applyQuaternion(pitch));
    const shoulder=p(arm), elbow=p(fore);
    const a=shoulder.distanceTo(elbow), b=elbow.distanceTo(p(wrist));
    const normal=carpus.clone().sub(shoulder).normalize();
    const slack=shoulder.distanceTo(carpus)-(a+b-.0022);
    // A reaching cat protracts its mobile scapula instead of stretching
    // its humerus. Only permitted in the untimed forepaw strike.
    if(reach>0 && slack>0) {
      const d=Math.min(.047*reach,slack);
      blade.position.copy(blade.parent.worldToLocal(p(blade).addScaledVector(normal,d)));
      shoulder.copy(p(arm));
    }
    const d=Math.max(Math.abs(a-b)+.00005,Math.min(a+b-.00015,shoulder.distanceTo(carpus)));
    const x=(a*a-b*b+d*d)/(2*d);
    // Caudal elbow, with a small natural outboard component.
    const pole=V(1,0,.045+lift*.17).applyQuaternion(global);
    pole.addScaledVector(normal,-pole.dot(normal)).normalize();
    const hinge=shoulder.clone().addScaledVector(normal,x)
      .addScaledVector(pole,Math.sqrt(Math.max(0,a*a-x*x)));
    align(arm,fore,hinge);
    align(fore,wrist,shoulder.addScaledVector(normal,d));
    pose(wrist,handQ);
    group.updateMatrixWorld(true);
  };
}
