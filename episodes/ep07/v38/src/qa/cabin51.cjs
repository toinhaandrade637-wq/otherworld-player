// Run on a real, assembled blue vessel in progressive48.cjs after first frame.
const assert=require('node:assert/strict');
module.exports=(E,T)=>{
 const ship=E.shipObj,deck=ship.anchors,meta=ship.cabin49;
 assert.equal(meta.rooms,12);assert.equal(meta.rails,12);assert.equal(meta.wipers,4);
 assert.equal(meta.safety,4);assert.equal(meta.batches,8);
 assert.equal(deck.roomCount,12);assert.ok(deck.corridorClearWidth>1.78);
 assert.deepEqual(deck.roomClearSize.map(n=>Math.round(n*100)),[239,210,235]);
 const hull=ship.group.getObjectByName('ship.v6.physical_hull_center');
 const obstacles=ship.getWalkObstacles();
 assert.equal(obstacles.filter(o=>/\.grip\./.test(o.id)).length,12);
 for(const [name,id] of [['upper','A'],['lower','B']]){
  const root=ship[name].layer,ls=root.getObjectByName(name+'.wheelhouse');
  assert.ok(ls.getObjectByName('cabin49.helm'));
  const backs=[],doors=[],arms=[],dials=[];
  ls.traverse(o=>{
   if(o.name==='wheelhouse.driver_seat_back')backs.push(o);
   if(o.name==='wheelhouse.windshield_wiper_arm')arms.push(o);
   if(o.name==='helm.analogue_gauge_face')dials.push(o);
  });
  assert.equal(backs.length,2);assert.equal(arms.length,2);assert.equal(dials.length,4);
  for(const o of arms)assert.ok(Math.abs(o.position.x-(11.48-.16*Math.abs(o.position.z)/1.38))<.035);
  for(const o of dials)assert.ok(Math.sin(o.rotation.y)<-.99);
  root.traverse(o=>{if(/candidate_door_\d+$/.test(o.name)&&o.isGroup)doors.push(o)});
  assert.ok(doors.length>=6,'missing doors '+doors.length);
  const rails=obstacles.filter(o=>o.face===id&&/\.grip\./.test(o.id));
  assert.equal(rails.length,6);
  for(const x of [-10.75,-8.10,-5.45]){
   const center=x+.74;
   for(const o of rails)assert.ok(o.xMax<=center-.46||o.xMin>=center+.46,'rail crosses door');
  }
  const sign=id==='A'?1:-1,b=sign>0?1.25:-2.45;
  for(const [x,z,label] of [[8.02,-.13,'helm'],[-9.1,-2.94,'cabin'],[-8,0,'corridor'],[0,3.5,'handoff'],[-15,0,'outside']]){
   const point=hull.localToWorld(new T.Vector3(x,b+sign*1.57,z));
   const at=EP07Cabin49.roomAt(hull.worldToLocal(point));
   assert.equal(at.label,label);
  }
 }
 console.log('PASS vessel',meta,deck.roomClearSize,deck.corridorClearWidth);
};
