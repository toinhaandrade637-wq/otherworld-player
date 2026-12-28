'use strict';
// Alternative short receiver connector attaches to existing passenger bridge
// near the ship end, not to the evidence-bearing key bridge. Two hinged
// plates fold into the existing passenger rail gap; no clue prop relocation.
module.exports=function build(T,station){
 const mat=new T.MeshStandardMaterial({color:0x65736e,metalness:.60,roughness:.73}),steel=new T.MeshStandardMaterial({color:0x55656b,metalness:.67,roughness:.61});
 let ends=[],ready=false,accepting=false,last=0;
 function panel(parent,name,poly){const shape=new T.Shape();poly.forEach((q,i)=>i?shape.lineTo(q.x,q.z):shape.moveTo(q.x,q.z));shape.closePath();let geo=new T.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:false});geo.rotateX(Math.PI/2);let m=new T.Mesh(geo,mat);m.name=name;parent.add(m);return m;}
 function box(parent,name,x,y,z,w,h,d){let m=new T.Mesh(new T.BoxGeometry(w,h,d),steel);m.position.set(x,y,z);m.name=name;parent.add(m);return m;}
 for(let [face,side,sign] of [['A','upper',-1],['B','lower',1]]){
  const lane=station.m.passenger[side],host=lane.pieces[2];host.updateWorldMatrix(true,false);station.mg.updateWorldMatrix(true,false);
  // Actual open-state piece required at initialization to configure the
  // adapter endpoints. Caller verifies before creating.
  if(Math.abs(host.position.z-9.02)>.02)throw Error('must build adapter with actual open bridge geometry');
  const band=station.id===2?[7.50,8.85]:station.id===3||station.id===5?[7.12,8.30]:[7.10,8.60],midZ=(band[0]+band[1])/2,half=(band[1]-band[0])/2-.085;const pivot=new T.Group();pivot.name='receiver_fold_primary_'+face;pivot.position.set(sign*.832,.045,midZ-9.02);host.add(pivot);host.updateWorldMatrix(true,true);
  const base=lane.base;
  let q0=station.mg.localToWorld(new T.Vector3(1.15,base,band[0]+.085)),q1=station.mg.localToWorld(new T.Vector3(1.15,base,band[1]-.085));
  let Q0=pivot.worldToLocal(q0),Q1=pivot.worldToLocal(q1);Q0.y=0;Q1.y=0;
  const P0=new T.Vector3(0,0,-half),P1=new T.Vector3(0,0,half);
  const angleVariant=station.id===4&&face==='B';
  // For the angled lower passenger bridge use parallel rectangular major
  // leaves. Only the small far tip is a custom trapezoid, avoiding a skew
  // secondary hinge cutting through the original rail during fold.
  if(angleVariant){let far=sign*(Math.min(Math.abs(Q0.x),Math.abs(Q1.x))-.12);Q0.set(far,0,-half);Q1.set(far,0,half);}

  const M0=P0.clone().lerp(Q0,.5),M1=P1.clone().lerp(Q1,.5),mid=M0.clone().add(M1).multiplyScalar(.5),d=M1.clone().sub(M0);
  const primary=panel(pivot,'primary_structural_deck_'+face,[P0,M0,M1,P1]);
  // The secondary hinge follows the actual midpoint edge, including the
  // angled station-4 lower connector; its two end plates are custom-cut.
  const hinge=new T.Group();hinge.name='receiver_fold_secondary_'+face;hinge.position.set(mid.x,.025,mid.z);hinge.rotation.y=Math.atan2(d.x,d.z);pivot.add(hinge);station.mg.updateMatrixWorld(true,true);
  const outerLocal=v=>{let q=pivot.localToWorld(v.clone());let z=hinge.worldToLocal(q);z.y=0;return z;};
  const poly=[M0,Q0,Q1,M1].map(outerLocal),secondary=panel(hinge,'secondary_structural_deck_'+face,poly);
  const T0=pivot.worldToLocal(station.mg.localToWorld(new T.Vector3(station.id===3?.985:angleVariant?.99:.90,base,band[0]+(angleVariant?.24:.16)))),T1=pivot.worldToLocal(station.mg.localToWorld(new T.Vector3(station.id===3?.985:angleVariant?.99:.90,base,band[1]-(angleVariant?.24:.16))));
   const U0=pivot.worldToLocal(station.mg.localToWorld(new T.Vector3(1.30,base,band[0]+.16))),U1=pivot.worldToLocal(station.mg.localToWorld(new T.Vector3(1.30,base,band[1]-.16)));
   let tipPoly=(angleVariant?[Q0.clone().lerp(Q1,.10),T0,T1,Q1.clone().lerp(Q0,.10)]:[U0,T0,T1,U1]).map(outerLocal);const tipRoot=new T.Group();tipRoot.name='sliding_key_side_bearing';tipRoot.position.y=angleVariant?.010:.008;
   if(angleVariant){let baseCenter=tipPoly[0].clone().add(tipPoly[3]).multiplyScalar(.5);tipRoot.position.x=baseCenter.x;tipRoot.position.z=baseCenter.z;tipPoly=tipPoly.map(v=>v.clone().sub(baseCenter));}
   hinge.add(tipRoot);const tip=panel(tipRoot,'actual_sliding_tip_bearing_'+face,tipPoly);
   const span=d.length()/2-.045,jointPoly=[new T.Vector3(-.14,0,-span),new T.Vector3(.14,0,-span),new T.Vector3(.14,0,span),new T.Vector3(-.14,0,span)];
  const jointRoot=new T.Group();jointRoot.name='actual_fold_hinge_cover';jointRoot.position.y=.009;hinge.add(jointRoot);const joint=panel(jointRoot,'hinge_joint_cover_plate_'+face,jointPoly);

  // Two underside structural beams follow each plate's actual long edges.
  // Their end plates form the keyed docking bearing at the opposite bridge.
  function stiff(parent,poly){const k=angleVariant?.18:0;for(let [u,v] of [[poly[0].clone().lerp(poly[3],k),poly[1].clone().lerp(poly[2],k)],[poly[3].clone().lerp(poly[0],k),poly[2].clone().lerp(poly[1],k)]]){let l=u.distanceTo(v),mid=u.clone().add(v).multiplyScalar(.5),m=box(parent,'fold_box_beam',mid.x,-.10,mid.z,Math.max(.2,l-(angleVariant?.72:.46)),.13,.09);m.rotation.y=Math.atan2(-(v.z-u.z),v.x-u.x);}}
  stiff(pivot,[P0,M0,M1,P1]);stiff(hinge,poly);
  const rails=[];
  // Hinged/telescoping rails belong to both leafs and deploy after their
  // foot panels lock; support geometry never exists only in navigation.
  for(let [parent,pp] of [[pivot,[P0,M0,M1,P1]],[hinge,poly]])for(let [u,v] of [[pp[0],pp[1]],[pp[3],pp[2]]]){
   const g=new T.Group();g.name='fold_rail_'+face;parent.add(g);
   let length=u.distanceTo(v),center=u.clone().add(v).multiplyScalar(.5),beam=box(g,'top_guard_rail',center.x,0,center.z,length*(parent===pivot?.75:.93),.055,.055);beam.rotation.y=Math.atan2(-(v.z-u.z),v.x-u.x);
   let posts=[];for(let k of (parent===pivot?[.32,.88]:[.10,.90])){let pos=u.clone().lerp(v,k);let stages=[];for(let j=0;j<8;j++){let r=.036-j*.003,ob=new T.Mesh(new T.CylinderGeometry(r,r,.15,10,1,true),steel);ob.name='nested_guard_post';parent.add(ob);stages.push(ob);}posts.push({pos,stages});}
   rails.push({g,posts});
  }
  ends.push({face,side,sign,angleVariant,pivotZ:midZ-9.02,host,pivot,hinge,primary,secondary,tipRoot,tipPoly,tip,jointRoot,jointPoly,joint,rails,pp:[P0,M0,M1,P1],poly});
 }
 function update(t,occupied=false){
  let p=t<1.4?0:t<3.8?(t-1.4)/2.4:t<26.6?1:t<28.65?1-(t-26.6)/2.05:0;
  p=Math.max(0,Math.min(1,p));
  if(p<last&&occupied){accepting=false;return{ok:false,ready,accepting,departureUnsafe:true,reason:'occupied fold connector; physical support remains, no new entry or fabricated relocation'};}
  last=p;ready=p>=.999;accepting=ready&&t<26.6;
  // Main leaf folds down first; then outer leaf unfolds, finally rails lift.
  let slide=Math.min(1,p/.15),open1=Math.max(0,Math.min(1,(p-.15)/.33)),open2=Math.max(0,Math.min(1,(p-.48)/.38)),rail=Math.max(0,Math.min(1,(p-.86)/.14)),gateShift=Math.max(0,Math.min(1,(p-.86)/.025)),gateTravel=Math.max(0,Math.min(1,(p-.885)/.065)),tipOpen=Math.max(0,Math.min(1,(p-.95)/.05));
  for(let e of ends){
   e.pivot.position.x=e.sign*(.832+.68*(1-slide));e.pivot.position.z=e.pivotZ+(e.angleVariant?.75*(1-slide):0);e.pivot.rotation.z=e.sign*Math.PI/2*(1-open1);
   e.hinge.rotation.z=e.sign*Math.PI*(1-open2);if(e.angleVariant){e.tipRoot.rotation.z=e.sign*Math.PI*(1-tipOpen);e.tipRoot.position.y=.035-.025*tipOpen;}else e.tipRoot.position.x=-e.sign*.33*(1-tipOpen);
   const gate=station.m[e.side].receiverAccessGate;
   // Slide the physical safety leaf parallel to the key bridge instead of
   // sweeping through the folding connector. The rail stays present, then
   // moves inward .16m into its docking track and slides rearward.
   gate.rotation.y=0;gate.position.x=gate.userData.side*(gate.userData.rail-.17*gateShift);
   gate.position.z=gate.userData.gateHi+(gate.userData.gateHi-gate.userData.gateLo)*gateTravel;
   gate.userData.open=tipOpen>=.999;
   for(let r of e.rails){r.g.position.y=.045+1.035*rail;for(let p of r.posts)p.stages.forEach((o,i)=>o.position.set(p.pos.x,.075+.13*i*rail,p.pos.z));}
  }return{ok:true,ready,accepting,p};
 }
 function provider(){
  // Generate a conservative support tessellation from the actual polygon in
  // station coordinates. For angled leaves, rectangles are INSIDE each
  // polygon's intersection; no AABB-only fake corner supports.
  station.mg.updateMatrixWorld(true,true);
  let S=[],O=[];
  for(let e of ends)for(let [k,p,poly] of [[0,e.pivot,e.pp],[1,e.hinge,e.poly],[2,e.jointRoot,e.jointPoly],[3,e.tipRoot,e.tipPoly]]){
   let points=poly.map(v=>station.mg.worldToLocal(p.localToWorld(v.clone()))),zs=points.map(v=>v.z),xs=points.map(v=>v.x);
   S.push({face:e.face,id:'fold'+e.face+k,xMin:Math.min(...xs),xMax:Math.max(...xs),zMin:Math.min(...zs),zMax:Math.max(...zs),polygon:points.map(v=>[v.x,v.z]),y:points.reduce((n,p)=>n+p.y,0)/points.length,active:ready});
  }
  function localBounds(mesh){mesh.geometry.computeBoundingBox();return mesh.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(station.mg.matrixWorld.clone().invert(),mesh.matrixWorld));}
  for(let e of ends){
   let base=station.m.passenger[e.side].base,sign=e.face==='A'?1:-1,y0=Math.min(base,base+sign*1.08),y1=Math.max(base,base+sign*1.08);
   for(let [i,r] of e.rails.entries()){let bb=localBounds(r.g.children[0]);O.push({id:'actual_fold_guard_'+e.face+i,face:e.face,xMin:bb.min.x,xMax:bb.max.x,zMin:bb.min.z,zMax:bb.max.z,yMin:y0,yMax:y1,active:ready});}
   let gate=station.m[e.side].receiverAccessGate;
   for(let [i,o] of gate.children.entries())if(o.isMesh){let bb=localBounds(o);O.push({id:'actual_fold_key_gate_'+e.face+i,face:e.face,xMin:bb.min.x,xMax:bb.max.x,zMin:bb.min.z,zMax:bb.max.z,yMin:bb.min.y,yMax:bb.max.y,active:true});}
  }
  return{getWalkSurfaces:()=>S,getWalkObstacles:()=>O};
 }
 // Angled lower guards must NOT use broad station-axis AABBs: bind the
 // actual oriented horizontal guard beam as a frame-local capsule obstacle.
 // The conservative full-height rail plane remains, just correctly rotated.
 function bindOrientedGuards(nav){
  for(let e of ends.filter(e=>e.angleVariant))for(let [i,r] of e.rails.entries()){
   const m=r.g.children[0],id='actualOrientedFoldGuard:'+station.id+':'+e.face+':'+i;
   nav.frame(id,()=>{m.updateWorldMatrix(true,false);let p=m.getWorldPosition(new T.Vector3()),d=new T.Vector3(1,0,0).transformDirection(m.matrixWorld);return{x:p.x,y:p.y,z:p.z,yaw:Math.atan2(-d.z,d.x)};});
   m.geometry.computeBoundingBox();let b=m.geometry.boundingBox;
   nav.obstacle(id,id,'lower',()=>{let p=m.getWorldPosition(new T.Vector3());return{x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,y0:-2.45-1.08-p.y,y1:-2.45-p.y};},{enabled:()=>ready});
  }
 }
 return{ends,update,provider,bindOrientedGuards,get ready(){return ready},get accepting(){return accepting}};
};
