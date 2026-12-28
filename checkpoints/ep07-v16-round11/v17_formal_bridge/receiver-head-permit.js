'use strict';
// Candidate mechanical contact admission only; not a puzzle proof or score.
// Actual plate belongs to the ship, so frames must remain unchanged. Only
// current dock's real fixed/locked tongue surface may substitute old station
// support for the recipient-side local grip check.
module.exports=function make({T,game,nav,ship,bridge,C,rigs}){
 const firstRefs=new Map(nav.actors),rigUUID=new Map([...rigs].map(([id,r])=>[id,r.uuid]));
 return function permit(a,station,grip){
  const s=game.currentState(),face=a.layer==='upper'?'A':a.layer==='lower'?'B':null;
  if(!face||a.frame!=='ship'||a.exited||a!==firstRefs.get(a.id)||rigs.get(a.id)?.uuid!==rigUUID.get(a.id)||!s.docked||+station!==+s.station||bridge.state.active||!bridge.state.lastSafe||bridge.state.lastDock!==station-1||!bridge.navRefs[station-1].state[face]||!grip.startsWith('station'+station+':'+a.layer))return false;
  if(!nav.inReach(a.id,grip))return false;
  const w=nav.world(a),support=nav.support(w,a.layer,'ship');if(!support?.s?.id?.includes('actual_ship_head_plate_'+face))return false;
  const sign=face==='A'?1:-1,head=Object.values(C.tongues).find(t=>Math.abs(t.position.y-a.foot.y)<.035);
  if(!head)return false;
  const deck=head.getObjectByName('ship_head_actual_walk_plate');deck.updateWorldMatrix(true,false);
  const hit=new T.Raycaster(new T.Vector3(w.x,w.y+sign*.04,w.z),new T.Vector3(0,-sign,0),0,.08).intersectObject(deck,false)[0];
  return !!hit&&Math.abs(hit.point.y-w.y)<.025;
 };
};
