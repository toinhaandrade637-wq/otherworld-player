'use strict';
// Actual doors and ramp geometry for internal prototype. No score/action.
module.exports=function(T,c){
 const V=(...a)=>new T.Vector3(...a),mat=new T.MeshStandardMaterial({color:0x48575d,metalness:.52,roughness:.76,side:T.DoubleSide}),frameMat=new T.MeshStandardMaterial({color:0x6a797d,metalness:.64,roughness:.72,side:T.DoubleSide});
 const gates=[],ramps=[];
 function box(p,n,size,xyz,m=mat){let o=new T.Mesh(new T.BoxGeometry(...size),m);o.position.copy(V(...xyz));o.name=n;p.add(o);return o}
 function ramp(p){const L=.28,W=.80,H=.046,verts=[-W/2,0,-.23-L,W/2,0,-.23-L,-W/2,H,-.23,W/2,H,-.23,-W/2,0,-.23,W/2,0,-.23],idx=[0,1,2,1,3,2,2,3,5,2,5,4,0,2,4,1,5,3,0,4,5,0,5,1];let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();let o=new T.Mesh(geo,frameMat);o.name='actual_46mm_boarding_ramp';p.add(o);return o;}
 for(let lane=0;lane<2;lane++)for(let a of ['upper','lower']){
  const q=c.sample(lane,a==='upper'?0:c.total,a==='upper'?1:1),inward=a==='upper'?q.forward:q.forward.clone().negate();
  let root=new T.Group();root.name='opaque_twin_cell_gate_'+lane+'_'+a;root.position.copy(q.foot);root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(q.up,inward).normalize(),q.up,inward));c.group.add(root);
  const door=new T.Group();door.name='physical_roller_gate';root.add(door);
  const slats=[];for(let i=0;i<20;i++)slats.push(box(door,'real_opaque_shutter_slat_'+i,[.79,.107,.018],[0,.054+i*.108,0]));
  for(let side of [-1,1])box(root,'shutter_run_guide',[.035,2.20,.053],[side*.415,1.10,0],frameMat);
  // Top roller housing remains below the original 2.48m overhead.
  box(root,'opaque_roller_housing',[.88,.25,.31],[0,2.26,.035],frameMat);
  const ra=ramp(root);ramps.push(ra);
  const gate={lane,face:a,root,slats,open:false,set(t){t=Math.min(1,Math.max(0,t));for(let i=0;i<slats.length;i++){let u=i*.108+.054+2.16*t;if(u<=2.16){slats[i].position.set(0,u,0);slats[i].rotation.x=0;}else{let d=u-2.16,theta=d/.12;let R=.12+.007*Math.floor(theta/(2*Math.PI));slats[i].position.set(0,2.16+R*Math.sin(theta),.12-R*Math.cos(theta));slats[i].rotation.x=theta;}}gate.open=t>=.999;root.updateMatrixWorld(true);return gate.open;}};gate.set(0);gates.push(gate);
 }
 const get=(lane,face)=>gates.find(a=>a.lane===lane&&a.face===face);
 return {gates,ramps,get};
}
