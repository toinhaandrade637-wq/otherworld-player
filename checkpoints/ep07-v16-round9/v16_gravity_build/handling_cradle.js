'use strict';
// Visible twin-clamp handling yoke; experimental, no structural/load rating.
// Contact geometry is derived from actual source segment side beams.
module.exports=function(T,c,scene,sideBase=[2.96,-.60,6.45]){
 const V=(...a)=>new T.Vector3(...a),metal=new T.MeshStandardMaterial({color:0x63737a,metalness:.70,roughness:.62}),padMat=new T.MeshStandardMaterial({color:0x2b363b,metalness:.35,roughness:.8});
 const yoke=new T.Group();yoke.name='positive_clamp_cassette_handling_yoke';scene.add(yoke);
 function box(p,n,size,xyz,mat=metal){let o=new T.Mesh(new T.BoxGeometry(...size),mat);o.name=n;o.position.copy(V(...xyz));p.add(o);return o}
 let beams=[],jaw=[],mounts=[];
 // Find actual wide source deck side structural beam (not folded rails).
 const src=c.pieces[0];
 for(let sg of [-1,1]){
  let b=src.children.filter(o=>o.isMesh&&Math.sign(o.position.x)===sg&&Math.abs(o.position.x)>1.1&&o.position.y<0).sort((a,b)=>{let A=new T.Box3().setFromObject(a,true),B=new T.Box3().setFromObject(b,true);return B.getSize(V()).length()-A.getSize(V()).length()})[0];if(!b)throw Error('source structural side beam missing');
  let bb=b.geometry.boundingBox||new T.Box3().setFromBufferAttribute(b.geometry.attributes.position);let local=bb.clone().applyMatrix4(b.matrix);const x=sg>0?local.max.x:local.min.x,y=(local.min.y+local.max.y)/2,z=(local.min.z+local.max.z)/2;
  for(let dz of [-1.50,1.50]){let g=new T.Group();g.name='physical_clamp_jaw_group_'+sg+'_'+dz;yoke.add(g);let pad=box(g,'actual_source_beam_contact_pad',[.06,.15,.18],[0,0,0],padMat);let jawLink=box(g,'clamp_reaction_arm',[.32,.14,.20],[sg*.19,0,0]);jaw.push({g,pad,jawLink,beam:b,sg,local:V(x,y,z+dz)});}
  beams.push(b);
 }
 const support=new T.Group();support.name='visible_telescoping_bridge_service_arms';scene.add(support);
 const base=V(...sideBase),anchor=box(support,'bolted_service_mount',[.46,.40,.30],base.toArray());
 let arms=[];for(let sg of [-1,1]){let g=new T.Group();g.name='nested_box_telescope_'+sg;support.add(g);let stages=[];for(let i=0;i<4;i++)stages.push(box(g,'actual_telescoping_beam_stage_'+i,[.24-i*.03,.23-i*.025,1],[0,0,0]));arms.push({sg,g,stages});}
 function update(){
  c.group.updateWorldMatrix(true,true);yoke.position.copy(c.group.getWorldPosition(V()));yoke.quaternion.copy(c.group.getWorldQuaternion(new T.Quaternion()));yoke.updateMatrixWorld(true,true);
  for(let a of jaw){let w=src.localToWorld(a.local.clone()),out=V(a.sg,0,0).transformDirection(src.matrixWorld),centre=w.clone().addScaledVector(out,.03);a.g.position.copy(yoke.worldToLocal(centre));a.g.updateMatrixWorld(true,true);}
  for(let a of arms){let point=jaw.filter(q=>q.sg===a.sg)[0].jawLink.getWorldPosition(V()),start=base.clone().add(V(a.sg*.12,0,0)),d=point.clone().sub(start),len=d.length(),unit=d.normalize();a.g.position.copy(start);a.g.quaternion.setFromUnitVectors(V(0,0,1),unit);let size=Math.max(.20,(len+3*.22)/4);for(let i=0;i<4;i++){let o=a.stages[i];o.scale.z=size;o.position.z=size*.5+i*(size-.22);}a.g.updateMatrixWorld(true,true);}
  return jaw.map(a=>{let p=a.pad.getWorldPosition(V()),d=V(-a.sg,0,0).transformDirection(src.matrixWorld);let h=new T.Raycaster(p,d,0,.064).intersectObject(a.beam,false)[0];return h?.distance??null;});
 }
 return {yoke,support,base,beams,jaw,arms,update};
};
