'use strict';
// Source correspondence correction AT ASSET BUILD, never in runtime update.
// The original A cassette carries marker+dry board+rivet to lower output.
module.exports=function(T,m){
 const V=(...a)=>new T.Vector3(...a),original=m.routePhysicalMarkers.original,mirror=m.routePhysicalMarkers.mirror,board=m.group.getObjectByName('dry_board_support'),rivet=m.group.getObjectByName('lower_exit_loose_rivet'),seatA=m.routePhysicalMarkers.seats.A,seatB=m.routePhysicalMarkers.seats.B,upper=m.upper.pieces[2],lower=m.lower.pieces[2];
 const before={original:original.parent.name,mirror:mirror.parent.name,board:board.parent.name,rivet:rivet.parent.name,uuid:[original,mirror,board,rivet].map(o=>o.uuid)};
 // Explicit editorial mounting: assign original input to physically upper A
 // and mirror input to B, NOT final receiver layer. Freeze this association.
 seatA.group.add(original);original.position.set(seatA.side*.025,0,0);seatB.group.add(mirror);mirror.position.set(seatB.side*.025,0,0);
 if(board.parent!==upper)throw Error('dry panel must belong to original A cassette at start');
 const stud=rivet.children.find(o=>o.isMesh&&o.geometry.type==='CylinderGeometry'),plate=rivet.children.find(o=>o.isMesh&&o.geometry.type==='BoxGeometry');if(!stud||!plate)throw Error('original physical rivet and mount missing');
 const beforeStud=stud.uuid;
 // Existing loose-rivet geometry physically mounted to A third deck:
 // upper side is foot-facing even after A cassette rolls to lower world gravity.
 upper.add(rivet);rivet.position.set(0,0,0);rivet.rotation.set(0,0,0);rivet.scale.set(1,1,1);upper.updateWorldMatrix(true);
 let x=.40,z=-1.56;
 const originalDeckMeshes=upper.children.filter(o=>o.isMesh),w=upper.localToWorld(V(x,.50,z)),down=V(0,-1,0).transformDirection(upper.matrixWorld),ray=new T.Raycaster(w,down,0,1.0);
 const surface=ray.intersectObjects(originalDeckMeshes,false)[0];if(!surface)throw Error('no physical deck under rivet');
 let local=upper.worldToLocal(surface.point.clone()),surfaceY=local.y;
 // Keep same source cylinder, plate. Move physical mount below top and leave
 // actual head proud by 7mm; plate has no false protruding block.
 stud.position.set(x,surfaceY+.007-.03,z);
 plate.position.set(x,surfaceY-.065,z);
 // Visible recessed socket collar around the same rivet. The actual source
 // deck steel/wood hole must be cut before production; this is a mount proof.
 const collar=new T.Mesh(new T.TorusGeometry(.031,.008,8,24),new T.MeshStandardMaterial({color:0x61584b,metalness:.65,roughness:.6}));collar.name='candidate_actual_rivet_socket_collar';collar.rotation.x=Math.PI/2;collar.position.set(x,surfaceY-.005,z);rivet.add(collar);
 upper.updateWorldMatrix(true,true);
 const hole=require('./drill_socket')(T,upper,[...originalDeckMeshes,plate],x,z,surfaceY);
 const point=upper.localToWorld(V(x,surfaceY+.08,z)),axis=V(0,-1,0).transformDirection(upper.matrixWorld);
 let inside=new T.Raycaster(point,axis,0,.12).intersectObjects([...originalDeckMeshes,plate],false);
 let proud=new T.Raycaster(point,axis,0,.12).intersectObject(stud,true)[0];
 const after={original:original.parent.name,mirror:mirror.parent.name,board:board.parent.name,rivet:rivet.parent.name,surfaceMesh:surface.object.name||surface.object.parent.name,surfaceY,holeCuts:hole.out,deckHoleEmpty:!inside.length,studProudHeight:proud?surfaceY+.08-proud.distance-surfaceY:null,studUUIDSame:stud.uuid===beforeStud,uuid:[original,mirror,board,rivet].map(o=>o.uuid)};
 return {before,after,original,mirror,board,rivet,stud,plate,collar,upper,lower};
};
