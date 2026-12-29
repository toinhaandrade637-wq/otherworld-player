/* V40: physically independent ship-owned receiving toe deck for canonical
   late receipts at S1/S5. All coordinates are ship-root metres. The original
   island bridge starts at z8.40 after its existing outer tip is shortened.
   This deck is not an evidence surface; its heel is seated on the real
   ship bearing plate z6.295..7.015 and supports the receiver after 26s.
   No player state, score or rule timer is changed here. */
(function(){
window.EP07ShipReceiverShortTongue={build(T,host){
 const group=new T.Group();group.name='V40 ship-owned receiver short toe platform';host.add(group);
 const plate=new T.MeshStandardMaterial({name:'V40 receiver deck marine nonslip',color:0x657d81,roughness:.79,metalness:.42});
 const steel=new T.MeshStandardMaterial({name:'V40 ship receiver truss galvanized steel',color:0x40565c,roughness:.72,metalness:.61});
 const toe=new T.MeshStandardMaterial({name:'V40 worn anti-skid receiver nose',color:0x9e9c87,roughness:.83,metalness:.32});
 const leaves=[];
 function part(parent,name,x,y,z,w,h,d,mat){const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.name=name;o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
 function girder(parent,name,a,b,w,mat){const A=new T.Vector3(...a),B=new T.Vector3(...b),C=A.clone().lerp(B,.5),D=B.clone().sub(A);const m=part(parent,name,C.x,C.y,C.z,w,D.length(),w,mat);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());return m;}
 for(const sign of [1,-1]){
  const face=sign===1?'A':'B',h=sign===1?1.25:-2.45,deck=new T.Group();deck.name='V40 ship receiver '+face;deck.position.y=h;deck.scale.y=sign;group.add(deck);
  // 2.29 x 1.345 m. Heel overlaps steel ship bearing plate by 20mm.
  // Nose is 60mm short of the rigid shore leaf, its surface level within 2mm.
  const walking=part(deck,'receiver short tongue walk plate',.105,-.052,7.6675,2.29,.120,1.345,plate);
  walking.userData.ep07ShipReceiverSupport={face,limits:[-1.04,1.25,6.995,8.34],top:.008};
  for(const x of [-.76,.27,.98]){
    part(deck,'receiver welded cantilever stringer',x,-.157,7.385,.12,.14,1.79,steel);
    girder(deck,'receiver triangulated knee brace',[x,-.44,6.67],[x,-.15,8.15],.083,steel);
    part(deck,'receiver heel connection shoe',x,-.13,6.885,.23,.10,.27,steel);
  }
  // Side edge has permanently guarded port. Starboard opens to existing
  // real 1.16 m edge of the right receiving balcony.
  for(const z of [7.12,8.18]){
    part(deck,'receiver fixed outside stanchion',-.985,.525,z,.05,1.05,.06,steel);
    part(deck,'receiver bolted upright shoe',-.985,.026,z,.12,.035,.15,steel);
  }
  for(const y of [.50,1.0])part(deck,'receiver fixed outside rail',-.985,y,7.66,.048,.048,1.18,steel);
  // Narrow low-profile traction ribs, no raised .1m threshold.
  for(let i=0;i<7;i++)part(deck,'receiver physical traction strip',.11,.01,7.10+i*.17,2.10,.004,.018,toe);
  // Gate slides vertically OUTSIDE toe plate. It never sweeps onto the
  // receiver's legal stance at z7.55 or walking centre z8.05.
  const gate=new T.Group();gate.name='V40 ship-owned outward toe safety gate';gate.position.z=8.365;deck.add(gate);
  for(const x of [-.986,1.13])part(deck,'receiver safety slide upright',x,.54,8.32,.048,1.08,.04,steel);
  for(const x of [-.96,-.43,.10,.63,1.105])part(gate,'receiver sliding gate vertical',x,.52,0,.036,1.04,.034,steel);
  for(const y of [.10,.54,1.00])part(gate,'receiver sliding gate cross rail',.075,y,0,2.11,.045,.034,steel);
  // Real sliding closure strip bridges the 60mm seam only at full seating.
  // 7mm steel overlaps existing deck top without coincident surfaces.
  const seam=part(deck,'receiver actual sliding seam closure',0,.016,8.38,1.98,.008,.18,toe);
  // Only S1's actual lower dry-timber saddle can complete this ship-side
  // bearing. A slim steel tongue retracts clear before the island leaf moves.
  // It is a structural clue, not an identity indicator or walk surface.
  let acousticCoupling=null;
  if(sign<0){
    const housing=part(deck,'S1 hull sound bearing guide',.31,-.22,8.185,.10,.064,.19,steel);
    const slider=part(deck,'S1 retractable sound bearing contact shoe',.31,-.22,8.205,.060,.046,.15,steel);
    acousticCoupling={housing,slider};housing.visible=slider.visible=false;
  }
  leaves.push({face,deck,walking,gate,seam,acousticCoupling});
 }
 const clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
 const api={group,faces:leaves,
 getWalkSurfaces(){return leaves.flatMap(({face,seam})=>{const d=face==='A'?1:-1,y=(d===1?1.25:-2.45)+d*.008,sy=y+d*.012;return[{face,id:'V40_receiver_toe',active:group.visible,xMin:-1.04,xMax:1.25,zMin:6.995,zMax:8.34,y,yMin:y-.008,yMax:y+.008},{face,id:'V40_receiver_real_seam',active:group.visible&&seam.position.z>8.36,xMin:-.99,xMax:.99,zMin:seam.position.z-.09,zMax:seam.position.z+.09,y:sy,yMin:sy-.008,yMax:sy+.008}];});},
 getWalkObstacles(){return leaves.flatMap(({face,gate})=>{const d=face==='A'?1:-1,h=d===1?1.25:-2.45,yr=(a,b)=>[h+d*a,h+d*b].sort((a,b)=>a-b),port=yr(0,1.04),out=yr(gate.position.y+.055,gate.position.y+1.045);
  return[{face,id:'V40_receiver_portguard',active:group.visible,xMin:-1.01,xMax:-.96,zMin:7.07,zMax:8.24,yMin:port[0],yMax:port[1]},
  {face,id:'V40_receiver_outward_gate',active:group.visible&&gate.position.y>-.72,xMin:-.99,xMax:1.15,zMin:8.348,zMax:8.382,yMin:out[0],yMax:out[1]}];});},
 update(variant,station,localTime){
   const active=variant==='v3'&&(station===1||station===5);group.visible=active;
   // Fully raised by 29.10s, long before the 30s departure. During approach,
   // retract ahead of the actual descending leaf near 4.25s.
   const t=Number(localTime),p=Number.isFinite(t)?Math.max(1-smooth((t-1.10)/1.50),smooth((t-27.40)/1.70)):1;
   const seamOpen=Number.isFinite(t)?smooth((t-4.00)/.25)*(1-smooth((t-25.70)/.25)):0;
   for(const g of leaves){g.gate.position.y=-1.62+1.62*p;g.seam.position.z=8.23+.15*seamOpen;
    if(g.acousticCoupling){const on=active&&station===1,e=on&&Number.isFinite(t)?smooth((t-3.9)/.35)*(1-smooth((t-25.55)/.40)):0;
      const {housing,slider}=g.acousticCoupling;housing.visible=slider.visible=on;slider.position.z=8.205+.12*e;slider.userData.extension=e;}
   }
   return {active,gateProgress:p,shipOwned:true};
 }};
 api.update('text',0,0);return api;
}};
})();
