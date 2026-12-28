/* Experimental physical telescoping / hull-pad assembly. No game state, no
   rendering, no production wiring. Deploy only after future approval. */
(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.EP07S6Deployment=api})(globalThis,function(){'use strict';
const TOP=[-2.96,2.12,6.98],END=[-3.204278690187515,-3.2292058775167054,7.231026720167896],EXIT=[-2.4,2.325,6.378],MOUNTS=[[-2.1,6.643259645847992,.05608199640617914,.998426166363391],[-1.3,6.572037998565067,.25504974918045303,.9669279318765118],[-.5,6.3906222979227705,-.06146863729242006,.9981090154033342],[.3,6.59566524480445,-.0714445544058447,.9974445727185799]];
function create(T,ship,hull){
 const V=(a)=>new T.Vector3(...a),top=V(TOP),end=V(END),exit=V(EXIT),axis=end.clone().sub(top).normalize(),length=top.distanceTo(end),unitY=V([0,1,0]),unitZ=V([0,0,1]),metal=new T.MeshStandardMaterial({color:0x34464a,metalness:.75,roughness:.48}),g=new T.Group();ship.add(g);g.name='experimental EP07 fitted telescoping relay mechanism';
 const sections=[],supports=[],lens=new T.Group();g.add(lens);const radii=[.027,.0235,.020,.0165,.013],L=1.25;
 function cyl(r,l,mat=metal){return new T.Mesh(new T.CylinderGeometry(r,r,l,24),mat)}
 function segment(a,b,r){const d=b.clone().sub(a),o=cyl(r,d.length());o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(unitY,d.normalize());g.add(o);return o;}
 for(let r of radii){const p=[[r,0],[r,L],[r-.002,L],[r-.002,0],[r,0]].map(([x,y])=>new T.Vector2(x,y));let o=new T.Mesh(new T.LatheGeometry(p,24),metal);o.quaternion.setFromUnitVectors(unitY,axis);g.add(o);sections.push(o);}
 segment(top,exit,.027);
 // Actual camera housing and pupil carried by the leading section. Same
 // rigid direction as tested original RT. Front pupil is offset from trunk end.
 const eye=V([-3.2,-3.25,7.45]),aim=V([-3.005514110279483,-4.195187304669177,17.403330909690073]),sight=aim.clone().sub(eye).normalize();
 lens.quaternion.setFromUnitVectors(unitZ,sight);const body=new T.Mesh(new T.BoxGeometry(.16,.16,.20),metal);body.position.z=-.117;lens.add(body);let lensPupil=new T.Object3D();lens.add(lensPupil);
 ship.updateWorldMatrix(true,true);hull.updateWorldMatrix(true,false);
 // Pad back follows actual curved hull triangles, sampled in tangent space.
 // 1mm outside skin = contact tolerance, 12mm pad thickness. No material
 // is drilled or removed. This is a spatial fit, not engineering strength data.
 for(let [y,z,ny,nz] of MOUNTS){let pipe=top.clone().lerp(end,(y-top.y)/(end.y-top.y)),h=V([pipe.x,y,z]),n=V([0,ny,nz]),u=V([1,0,0]),v=n.clone().cross(u).normalize(),pivot=h.clone().addScaledVector(n,.055),dir=pipe.clone().sub(pivot),span=dir.length(),padPoints=[];
  for(let j=0;j<7;j++)for(let i=0;i<7;i++){let p=h.clone().addScaledVector(u,(i-3)*.014).addScaledVector(v,(j-3)*.014),src=ship.localToWorld(p.clone().addScaledVector(n,.1)),d=n.clone().negate().transformDirection(ship.matrixWorld),ray=new T.Raycaster(src,d,.001,.2),hit=ray.intersectObject(hull,false)[0];if(!hit)throw Error('No real hull contact for pad '+y);padPoints.push(ship.worldToLocal(hit.point.clone()));}
  const verts=[],faces=[];for(let layer of [1,12])for(let p of padPoints)verts.push(...p.clone().addScaledVector(n,layer/1000).toArray());
  for(let j=0;j<6;j++)for(let i=0;i<6;i++){let q=j*7+i;faces.push(q,q+7,q+1,q+1,q+7,q+8,49+q,49+q+1,49+q+7,49+q+1,49+q+8,49+q+7)}
  for(let j=0;j<6;j++){for(let pair of [[j,j+1],[42+j,43+j],[j*7,(j+1)*7],[j*7+6,(j+1)*7+6]]){let [a,b]=pair;faces.push(a,b,b+49,a,b+49,a+49)}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(faces);geo.computeVertexNormals();const pad=new T.Mesh(geo,metal);pad.name='actual hull-fitted weld shoe';g.add(pad);
  segment(h.clone().addScaledVector(n,.012),pivot,.032);
  const dAlong=pipe.clone().sub(top).dot(axis),sectionPitch=(length-L)/4,outer=radii.find((r,i)=>dAlong>=i*sectionPitch&&dAlong<=i*sectionPitch+L);
  const rad=pivot.clone().sub(pipe);rad.addScaledVector(axis,-rad.dot(axis)).normalize();const tangent=axis.clone().cross(rad).normalize();
  // A 100-degree curved saddle, with actual outer tube radius +1mm
  // clearance, at the correct nested segment (not a rod into its center).
  const vv=[],ff=[],W=.056,arc=Math.PI*100/180,N=12;
  for(let layer of [outer+.001,outer+.010])for(let z of [-W/2,W/2])for(let i=0;i<=N;i++){let a=-arc/2+arc*i/N;vv.push(...pipe.clone().sub(pivot).addScaledVector(axis,z).addScaledVector(rad,layer*Math.cos(a)).addScaledVector(tangent,layer*Math.sin(a)).toArray())}
  const stride=N+1;for(let i=0;i<N;i++){for(let k of [0,2*stride])ff.push(k+i,k+i+1,k+stride+i,k+i+1,k+stride+i+1,k+stride+i);for(let k of [0,stride])ff.push(k+i,k+i+2*stride,k+i+1,k+i+1,k+i+2*stride,k+i+2*stride+1)}
  for(let i of [0,N])ff.push(i,i+stride,i+2*stride,i+stride,i+3*stride,i+2*stride);
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(vv,3));sg.setIndex(ff);sg.computeVertexNormals();const saddle=new T.Mesh(sg,metal);saddle.name='tube diameter matched support saddle';saddle.position.copy(pivot);g.add(saddle);
  const armEnd=pipe.clone().addScaledVector(rad,outer+.010),armDir=armEnd.clone().sub(pivot),armSpan=armDir.length();const arm=cyl(.035,armSpan);g.add(arm);supports.push({pipe,h,n,pivot,dir:armDir,span:armSpan,pad,padPoints,arm,saddle,armEnd,outer});
 }
 function pose(progress){let x=Math.max(0,Math.min(1,progress)),extension=Math.min(1,x/.75),fold=Math.max(0,Math.min(1,(x-.75)/.18)),seat=Math.max(0,Math.min(1,(x-.93)/.07));let effective=L+(length-L)*extension;
 for(let i=0;i<sections.length;i++)sections[i].position.copy(top).addScaledVector(axis,i*(effective-L)/(sections.length-1));
 lens.position.copy(top).addScaledVector(axis,effective).add(eye.clone().sub(end));
 for(let s of supports){let d=s.dir.clone().applyAxisAngle(unitY,(1-fold)*Math.PI/2),retract=.08*(1-seat),unit=d.clone().normalize();d.addScaledVector(unit,-retract);s.arm.position.copy(s.pivot).addScaledVector(d,.5);s.arm.scale.y=d.length()/s.span;s.arm.quaternion.setFromUnitVectors(unitY,unit);s.saddle.rotation.y=(1-fold)*Math.PI/2;s.saddle.position.copy(s.pivot).addScaledVector(unit,-retract);}
 g.updateMatrixWorld(true);return {extension,fold,seat,effective,stowed:x===0,deployed:x===1};}
 pose(0);return{group:g,sections,supports,lens,lensPupil,pose,top,end,axis,length,dispose(){g.removeFromParent();g.traverse(o=>o.geometry?.dispose());metal.dispose();}};
}
return{create};
});
