'use strict';
// Proposal: ship candidate-area dedicated receiver bypass behind sealed key
// window, ~5m not the tourist 14m gangway. Open-state geometry only; deployment
// collision and gravity switching remain unresolved. Actual support mesh
// accompanies every nav rectangle.
module.exports=function create(T,ship,station,game){
 const G=new T.Group();G.name='PROPOSED_RECEIVER_SHORT_ACCESS';ship.add(G);
 const mat=new T.MeshStandardMaterial({color:0x65736e,roughness:.72,metalness:.62});
 const railMat=new T.MeshStandardMaterial({color:0x58646b,roughness:.55,metalness:.7});
 const S=[],O=[];
 const active=()=>game.currentState().docked&&station.m.passenger.active();
 function b(name,x,y,z,w,h,d,m){let o=new T.Mesh(new T.BoxGeometry(w,h,d),m||mat);o.name=name;o.position.set(x,y,z);G.add(o);return o;}
 for(let [face,y,sgn] of [['A',1.25,1],['B',-2.45,-1]]){
  const deck=(id,x0,x1,z0,z1)=>{
   b(face+id,(x0+x1)/2,y-sgn*.09,(z0+z1)/2,x1-x0,.18,z1-z0);
   S.push({id:face+id,face,xMin:x0,xMax:x1,zMin:z0,zMax:z1,y,active:active()});
  };
  const rail=(id,x0,x1,z0,z1)=>{
   let yy=[y,y+sgn*1.08].sort((a,b)=>a-b);b(face+id,(x0+x1)/2,(yy[0]+yy[1])/2,(z0+z1)/2,x1-x0,yy[1]-yy[0],z1-z0,railMat);
   O.push({id:face+id,face,xMin:x0,xMax:x1,zMin:z0,zMax:z1,yMin:yy[0],yMax:yy[1],active:active()});
  };
  deck('receiver_gate_continuation',3.01,4.69,6.78,8.60);
  deck('behind_window_lateral_access',.62,3.78,7.10,8.60);
  rail('outside_guardrail',4.63,4.69,6.91,8.60);
  rail('inner_gate_guardrail',3.01,3.07,6.91,7.10);
  rail('behind_window_guardrail',.95,3.07,7.10,7.16);
  rail('seaward_guardrail',.95,4.63,8.54,8.60);
  // Welded triangulated ship-side brackets, solid structural underside.
  // Bearings at existing passenger deck edge and actual dock-side bridge.
  for(let z of [7.28,8.39])b(face+'lateral_box_girder',2.64,y-sgn*.29,z,4.00,.28,.13);
  for(let x of [3.18,4.50])b(face+'gate_box_girder',x,y-sgn*.29,7.60,.14,.28,1.70);
  b(face+'ship_bearing_plate',3.85,y-sgn*.21,6.84,1.58,.12,.32);
  b(face+'bridge_bearing_plate',.75,y-sgn*.21,7.86,.38,.12,1.40);
 }
 return {root:G,provider:{getWalkSurfaces:()=>S.map(q=>({...q,active:active()})),getWalkObstacles:()=>O.map(q=>({...q,active:active()}))},surfaces:S,obstacles:O};
};
