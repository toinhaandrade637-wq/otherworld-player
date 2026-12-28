'use strict';
// Lower-deck anchored transfer carriage, external gantry hands off before outer gate closes.
// Prototype external/internal pad ownership separated; not a load certification.
module.exports=function(T,c,scene){
 const V=(...a)=>new T.Vector3(...a),metal=new T.MeshStandardMaterial({color:0x57696c,metalness:.68,roughness:.65}),padM=new T.MeshStandardMaterial({color:0x29393e,roughness:.8,metalness:.3});
 const railRoot=new T.Group(),moving=new T.Group();railRoot.name='actual_internal_longitudinal_transfer_rails';moving.name='actual_inboard_twin_lift_carriage';scene.add(railRoot,moving);
 function box(parent,name,size,p,mat=metal){let o=new T.Mesh(new T.BoxGeometry(...size),mat);o.name=name;o.position.copy(V(...p));parent.add(o);return o}
 // Actual rail positions near original packed cassette side beams, inside
 // service bay, clear of player chamber and central key guide.
 const trackTongues=[];
 for(let z of [2.15,4.85]){
  for(let [a,b] of [[-4.5,.31],[.73,5.1]])box(railRoot,'floor_anchored_skid_rail',[b-a,.045,.09],[(a+b)/2,-2.425,z]);
  box(railRoot,'nested_rail_pocket_floor',[.24,.010,.09],[.61,-2.4425,z]);
  for(let sg of [-1,1])box(railRoot,'nested_rail_pocket_side',[.24,.045,.012],[.61,-2.425,z+sg*.039]);
  let piece=box(railRoot,'actual_inner_gate_cut_rail_tongue',[.18,.025,.064],[.40,-2.415,z]);trackTongues.push(piece);
 }
 function openRail(open){for(let p of trackTongues)p.position.x=open?.40:.61;railRoot.updateMatrixWorld(true,true);}
 openRail(false);
 let clamps=[],posts=[],source=c.pieces[0];
 for(let sg of [-1,1]){
 let b=source.children.filter(o=>o.isMesh&&Math.sign(o.position.x)===sg&&Math.abs(o.position.x)>1.1&&o.position.y<0).sort((a,b)=>new T.Box3().setFromObject(b,true).getSize(V()).length()-new T.Box3().setFromObject(a,true).getSize(V()).length())[0];
 if(!b)throw Error('source beam missing');if(!b.geometry.boundingBox)b.geometry.computeBoundingBox();let bb=b.geometry.boundingBox.clone().applyMatrix4(b.matrix),x=sg>0?bb.max.x:bb.min.x,y=(bb.min.y+bb.max.y)/2,z=(bb.min.z+bb.max.z)/2;
 for(let dz of [-.78,.78]){let pad=box(moving,'internal_positive_grip_pad',[.06,.15,.18],[0,0,0],padM),post=box(moving,'telescopic_internal_lift_post',[.12,1,.12],[0,0,0]),foot=box(moving,'rail_engaged_support_shoe',[.28,.055,.13],[0,0,0]);clamps.push({b,sg,local:V(x,y,z+dz),pad,post,foot});}
 }
 function update(){
 c.group.updateWorldMatrix(true,true);
 for(let q of clamps){let point=source.localToWorld(q.local.clone()),dir=V(q.sg,0,0).transformDirection(source.matrixWorld),centre=point.clone().addScaledVector(dir,.03);
 q.pad.position.copy(centre);q.pad.quaternion.copy(source.getWorldQuaternion(new T.Quaternion()));
 let railZ=Math.abs(centre.z-2.15)<Math.abs(centre.z-4.85)?2.15:4.85;let base=V(centre.x,-2.38,railZ),mid=base.clone().add(centre).multiplyScalar(.5),d=centre.clone().sub(base);
 q.post.position.copy(mid);q.post.scale.y=d.length();q.post.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());q.foot.position.copy(base);moving.updateMatrixWorld(true,true);
 }return clamps.map(q=>{let p=q.pad.getWorldPosition(V()),d=V(-q.sg,0,0).transformDirection(source.matrixWorld);return new T.Raycaster(p,d,0,.065).intersectObject(q.b,false)[0]?.distance??null;});
 }
 return {railRoot,moving,clamps,update,openRail,trackTongues};
};
