// From episodes/ep07/v38: node src/qa/rules49.cjs
// EP07 locked game rules and 07-01..12, using public state actions and the
// actual scene data. No renderer, network, wall clock or replay-only hooks.
'use strict';
const assert = require('node:assert/strict');
const Game = require('../state.js');
const {PLAN, START} = require('../voyage-series-v42.js');
require('../opening-route-data.js');
require('../actor-route-data.js');

const fresh = () => new Game({variant:'v3', auto:false});
const game = fresh();
const pairs = [
  ['chen','aye'], ['zhou','cheng'], ['aye','zhou'],
  ['lin','chen'], ['cheng','ji'], ['ji','lin']
];
const routes = ['down','up','down','down','down','down'];
assert.deepEqual(Game.PAIRS, pairs);
assert.equal(Game.CANONICAL.version, 'V7.4.2');
for(const k of ['senderAfterHandoff','receiverAfterHandoff']){
 assert.equal(Game.CANONICAL.mobility[k],'return-to-assigned-blue-ship-cabin');
}
const roster = Game.PLAYERS.map(p => p.id);
const flip = face => face === 'lower' ? 'upper' : 'lower';
const faces = {...START};
const cabins = new Set();
for (const who of roster) {
  for (const side of ['orig','mirror']) {
    const id = side + ':' + who;
    const {face, points} = EP07OpeningRouteData[id];
    assert.equal(side === 'orig' ? flip(face) : face, START[who], id);
    const endpoint = points.at(-1);
    cabins.add(JSON.stringify(endpoint));
    for (const kind of ['sender','receiver']) {
      const path = EP07ActorRouteData[[kind, face === 'upper' ? 'A' : 'B', roster.indexOf(who)].join('-')];
      assert.deepEqual(path[0], endpoint, id+' '+kind+' must start inside its berth');
    }
  }
}
assert.equal(cabins.size,12);

// Docking is half-open. Neither the 90 s unlock nor the 30:00 departure
// creates a bonus visit. The original receiver can change decks on return.
assert.equal(PLAN.length,10);
for (const [stop,[station,visit,roles,swaps]] of PLAN.entries()) {
  const t = stop*180;
  assert.deepEqual([station,visit],[1+stop%6,1+Math.floor(stop/6)]);
  for (const offset of [0,29.999999,30,179.999999]) {
    const q = Game.stationAt(t+offset);
    assert.deepEqual([q.station,q.visit,q.docked],[station,visit,offset<30]);
  }
  const s = game.seek(t);
  assert.equal(s.correctRoute, stop === 9 ? 'up' : routes[station-1]);
  if (stop === 7 || stop === 8) {
    assert.deepEqual(roles,[]);
    for (const side of ['original','mirror']) {
      assert.equal(game.actorState(side).sealed,true);
      assert.equal(game.select({side,route:'up'}).code,'sealed');
      assert.equal(game.record({side,tag:'revisit'}).code,'sealed');
    }
  } else {
    assert.deepEqual(roles,pairs[station-1]);
    const [sender,recipient] = roles;
    const assignment = game.privateAssignment(station,visit);
    assert.equal(faces[sender],assignment.original.senderLayer);
    assert.equal(faces[recipient],assignment.original.recipientLayer);
    assert.equal(flip(faces[recipient]),assignment.mirror.recipientLayer);
  }
  assert.equal(swaps.length,new Set(swaps).size);
  for (const who of swaps) {
    assert.ok(roster.includes(who));
    faces[who] = flip(faces[who]);
  }
}
assert.ok(Object.values(faces).every(face => face === 'upper'));
assert.equal(Game.stationAt(1800).docked,false);

// Unit-level physical contact fixtures; never pass a bare sender or use
// the route alone to mark the key delivered.
function grip(station,visit,route,side='original') {
  const [from,to] = pairs[station-1];
  const sender = side === 'mirror' ? 'mirror:' : 'orig:';
  const recipient = route === Game.correctAt(station,visit,'v3') ? 'orig:' : 'mirror:';
  const a = [0,1,0], b = [0,1,1];
  return {
    station,visit,route,side,senderId:sender+from,receiverId:recipient+to,
    keyId:(side==='mirror'?'MK':'K')+station,
    senderPosition:[0,0,0],receiverPosition:[0,0,1],
    senderGrip:a,senderAnchor:a,receiverGrip:b,receiverAnchor:b,
    senderHeld:true,receiverHeld:true,keyHeld:true,pushedFully:true
  };
}
const physical = fresh();
for (let station=1; station<=6; station++) {
  physical.advance(station===1?0:180);
  const right = routes[station-1];
  const contact = grip(station,1,right);
  assert.equal(physical.submit({...contact,senderId:'mirror:'+pairs[station-1][0]}).code,'wrong_sender');
  assert.equal(physical.submit({...contact,receiverId:'mirror:'+pairs[station-1][1]}).code,'wrong_recipient');
  assert.equal(physical.submit({...contact,receiverHeld:false}).code,'not_held');
  assert.equal(physical.submit({...contact,pushedFully:false}).code,'not_pushed_to_bottom');
  assert.equal(physical.submit({...contact,receiverGrip:[9,1,1]}).code,'out_of_reach');
  assert.equal(physical.windowAttemptUsed(),false);
  assert.equal(physical.submit(grip(station,1,right==='up'?'down':'up','mirror')).code,'mirror_closed');
  assert.equal(physical.currentState().keysCount,station-1);
  assert.equal(physical.submit(contact).code,'accepted');
  const state = physical.currentState();
  assert.equal(state.keysCount,station);
  assert.equal(state.keys[station-1].holder,pairs[station-1][1]);
}
assert.equal(physical.currentState().complete,false);

const bad = fresh();
bad.seek(559);
bad.record({side:'mirror',tag:'keep'});
assert.equal(bad.currentState().recordings[3].original.segments.length,2);
bad.advance(2);
bad.submit(grip(4,1,'up'));
let q = bad.currentState();
assert.equal(q.keysCount,2);
assert.equal(q.keys[3].holder,'lin');
assert.equal(q.recordings[3].original.savedAt,548);
assert.equal(q.recordings[3].mirror.tag,'keep');
assert.equal(q.recordings[0].original.savedAt,29);
assert.equal(q.lockRemaining,90);
assert.equal(bad.windowLockRemaining('mirror',4),0);
assert.equal(bad.select('down').code,'locked');
assert.equal(bad.windowAttemptUsed('original',4,1),true);
bad.advance(90);
assert.equal(bad.windowLockRemaining('original',4),0);
assert.equal(bad.select('down').code,'not_docked');
bad.advance(1620-651);
assert.equal(bad.windowAttemptUsed('original',4,2),false);
assert.equal(bad.submit(grip(4,1,'up')).code,'wrong_visit');
assert.equal(bad.submit(grip(4,2,'up')).code,'accepted');

// A win needs both the six keys and six distinct originals on white.
for (const [at,keys] of [[30,0],[210,1],[390,2],[570,2],[745.99,2],[746,3],[930,4],[1110,5],[1638,5],[1643.99,5],[1644,6]]) {
  q = game.seek(at);
  assert.equal(q.keysCount,keys,at+' s');
  assert.equal(q.whiteShipReady,keys===6);
  assert.equal(q.complete,false);
}
assert.equal(q.keys[3].deliveredAt,1638);
assert.equal(q.keys[3].confirmedAt,1644);
const cross = {position:[0,0,.1],previousPosition:[0,0,-.1],
  boardingAnchor:[0,0,0],crossingNormal:[0,0,1],
  whiteConnected:true,boardingSupported:true,destinationFrame:'white'};
assert.equal(game.board('mirror:ji',cross).code,'mirror_cannot_board');
assert.equal(game.board('orig:ji',{...cross,whiteConnected:false}).code,'no_physical_boarding');
assert.equal(game.board('orig:ji',{...cross,previousPosition:cross.position}).code,'not_crossed_plane');
const order = ['lin','cheng','ji','zhou','aye','chen'];
for (const [index,id] of order.entries()) {
  const t = Game.BOARD_CUES[id];
  assert.deepEqual(game.seek(t-.000001).boarded,order.slice(0,index));
  assert.deepEqual(game.seek(t).boarded,order.slice(0,index+1));
}
assert.equal(game.currentState().successAt,1782);
game.seek(1781.999);
assert.equal(game.board('orig:lin',cross).code,'already_boarded');
assert.equal(game.advance(18.001).failed,true);
assert.equal(game.board('orig:chen',cross).code,'boarding_closed');
console.log('EP07 V7.4.2 OK: twelve cabins, ten dockings, six pairs, missed handoff, sealed revisits, white boarding and departure.');
