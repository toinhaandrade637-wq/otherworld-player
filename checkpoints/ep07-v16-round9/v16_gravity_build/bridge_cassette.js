'use strict';
// Isolated source bridge cassette. All actual segment meshes, marks, board,
// rivet retain UUIDs. No production integration.
module.exports=function(T,m,face,parent){
 const cfg=face==='A'?m.upper:m.lower,sign=face==='A'?1:-1,V=(...a)=>new T.Vector3(...a);
 const G=new T.Group();G.name='candidate_persistent_bridge_cassette_'+face;parent.add(G);G.position.set(0,face==='A'?1.25:-2.45,13.5);G.rotation.z=face==='A'?0:Math.PI;
 const pins=[],rests=[],pieces=cfg.pieces.slice(),rails=[];
 m.group.updateMatrixWorld(true);G.updateMatrixWorld(true);
 for(let i=0;i<pieces.length;i++){
  let p=pieces[i];G.attach(p); // one physical ownership conversion; transform unchanged
  let sidePivots=[];
  for(let sg of [-1,1]){
   let hinge=new T.Group();hinge.name='actual_foldable_guard_hinge_'+sg;p.add(hinge);const x=1.30-.10*i;hinge.position.set(sg*x,.12,0);p.updateMatrixWorld(true);
   let move=[];for(let o of p.children.slice()){if(!o.isMesh||o===hinge)continue;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();o.updateMatrix();let bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);if(Math.sign(o.position.x)!==sg||Math.abs(o.position.x)<.90||bb.max.y<.30||bb.min.y<-.02)continue;move.push(o);}
   for(let o of move)hinge.attach(o);sidePivots.push({sg,hinge,count:move.length});
   // Hinge barrel and pin actually affixed to deck-side hinge axis.
   for(let z of [-1.56,0,1.56]){let b=new T.Mesh(new T.CylinderGeometry(.038,.038,.14,12),new T.MeshStandardMaterial({color:0x4a5b61,metalness:.72,roughness:.62}));b.name='actual_guard_hinge_pin';b.rotation.x=Math.PI/2;b.position.set(sg*x,.12,z);p.add(b);pins.push(b);}
  }
  rails.push(sidePivots);rests.push({z:p.position.z,y:p.position.y,root:p,uuid:p.uuid});
 }
 function fold(f){for(let a of rails)for(let r of a)r.hinge.rotation.z=r.sg*Math.PI/2*f;G.updateMatrixWorld(true);}
 // Actual source board on piece2 has .69m underside depth. Store it at
 // lowermost end of cassette; maintain positive vertical gap to next panel.
 function stack(f){for(let i=0;i<pieces.length;i++){let p=pieces[i];p.position.z=rests[i].z*(1-f);p.position.y=rests[i].y*(1-f)+[.60,.01,-.58][i]*f;}G.updateMatrixWorld(true);if(f>=.999){const b=new T.Box3().setFromObject(G,true);const centre=G.worldToLocal(b.getCenter(V()));for(let p of pieces)p.position.y-=centre.y;G.updateMatrixWorld(true);}}
 function setPose(x,y,z,yaw,roll){G.position.set(x,y,z);G.quaternion.setFromEuler(new T.Euler(0,yaw,roll,'YXZ'));G.updateMatrixWorld(true);}
 return {group:G,pieces,rails,rests,fold,stack,setPose,face,pins};
}
