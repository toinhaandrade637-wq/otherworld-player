'use strict';
// Reconstructed from previously inspected source design, not a claim of
// byte-identical recovery. Existing source evidence retains actual UUID.
module.exports=function(T,m,root){
 const V=(...a)=>new T.Vector3(...a),steel=new T.MeshStandardMaterial({color:0x65736f,metalness:.66,roughness:.65}),dry=new T.MeshStandardMaterial({color:0x697b76,metalness:.45,roughness:.72});
 const g=new T.Group();g.name='ship_owned_twin_bridge_head_assembly';root.add(g);
 const source={original:m.routePhysicalMarkers.original,mirror:m.routePhysicalMarkers.mirror,seatA:m.routePhysicalMarkers.seats.A.group,seatB:m.routePhysicalMarkers.seats.B.group,board:m.group.getObjectByName('dry_board_support'),rivet:m.group.getObjectByName('lower_exit_loose_rivet')};
 source.seatA.add(source.original);source.original.position.set(-.025,0,0);source.seatB.add(source.mirror);source.mirror.position.set(.025,0,0);
 const tongues={};for(let face of ['A','B']){let a=new T.Group();a.name='persistent_ship_bridge_head_'+face;g.add(a);function box(name,size,p,mat=steel){let o=new T.Mesh(new T.BoxGeometry(...size),mat);o.name=name;o.position.copy(V(...p));a.add(o);return o}
 let deck=box('ship_head_actual_walk_plate',[1.64,.14,1.12],[0,-.07,0],dry);
 for(let x of [-.73,.73]){let channel=box('ship_head_underside_channel',[.11,.15,1.12],[x,-.205,0]);a.updateWorldMatrix(true,true);for(let z of [-.425,.4567]){require('./cut_box')(T,channel,a,[x-.065,-.229,z-.024],[x+.065,-.181,z+.024]);let collar=new T.Mesh(new T.TorusGeometry(.028,.006,8,18),steel);collar.name='actual_head_lock_socket';collar.rotation.y=Math.PI/2;collar.position.set(x+(x>0?.06:-.06),-.205,z);a.add(collar);}}
 for(let z of [-.46,.46])box('ship_head_cross_member',[1.36,.10,.09],[0,-.17,z]);
 let seat=face==='A'?source.seatA:source.seatB;a.add(seat);seat.position.set(face==='A'?-.825:.825,-.18,-.32);seat.quaternion.identity();seat.scale.set(1,1,1);
 if(face==='A'){a.add(source.board);source.board.position.set(0,.16,.28);let shutter=source.board.getObjectByName('occluding_dry_board');if(shutter){shutter.position.z=-.28;let hinge=new T.Group();hinge.name='physical_dry_board_shutter_hinge';source.board.add(hinge);hinge.position.set(.49,shutter.position.y,shutter.position.z);source.board.updateWorldMatrix(true,true);hinge.attach(shutter);source.shutterHinge=hinge;for(let z of [-.64,.08]){let guide=new T.Mesh(new T.BoxGeometry(1.0,.035,.035),steel);guide.name='actual_dry_board_shutter_slide_rail';guide.position.set(0,shutter.position.y,z);source.board.add(guide);(source.shutterGuides??=[]).push(guide);}}
 a.add(source.rivet);source.rivet.position.set(0,0,0);let stud=source.rivet.children.find(o=>o.isMesh&&o.geometry.type==='CylinderGeometry'),plate=source.rivet.children.find(o=>o.isMesh&&o.geometry.type==='BoxGeometry');stud.position.set(.40,-.023,.35);plate.position.set(.40,-.065,.35);a.userData.hole=require('./drill_socket')(T,a,[deck,plate],.40,.35,0).out;}
 let collar=new T.Mesh(new T.CylinderGeometry(.075,.075,.14,16),steel);collar.name='compact_axial_shaft_housing';collar.rotation.x=Math.PI/2;collar.position.set(0,-.080,-.46);a.add(collar);let shaft=new T.Mesh(new T.CylinderGeometry(.05,.05,.18,16),steel);shaft.name='actual_retractable_roll_trunnion';shaft.rotation.x=Math.PI/2;shaft.position.set(0,-.07,-.43);a.add(shaft);tongues[face]=a;}
 function pose(face,x,y,z,roll,yaw=0){let a=tongues[face];a.position.set(x,y,z);a.quaternion.setFromEuler(new T.Euler(0,yaw,roll,'YXZ'));a.updateWorldMatrix(true,true);return a;}
 pose('A',0,1.25,7.26,0);pose('B',0,-2.45,7.26,Math.PI);
 m.routePhysicalMarkers.shipHeadOwned=true;source.original.visible=source.mirror.visible=true;
 return{group:g,tongues,source,pose,setDryReveal(v){if(source.shutterHinge){source.shutterHinge.rotation.z=0;source.shutterHinge.position.x=.49+.96*Math.max(0,Math.min(1,v));for(let guide of source.shutterGuides||[]){let q=Math.max(0,Math.min(1,v));guide.scale.x=1+.95*q;guide.position.x=.48*q;}source.shutterHinge.updateWorldMatrix(true,true);source.board.updateWorldMatrix(true,true);}}};
};
