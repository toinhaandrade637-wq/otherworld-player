const assert=require('node:assert/strict');
const C=require('../canonical-v742.js');
const Game=require('../state.js');

assert.equal(C.version,'V7.4.2');
assert.deepEqual(C.pairs,[
  ['chen','aye'],['zhou','cheng'],['aye','zhou'],
  ['lin','chen'],['cheng','ji'],['ji','lin']
]);
assert.deepEqual(C.routes,['down','up','down','down','down','down']);
assert.equal(C.validate().ok,true);
assert.equal(Game.CANONICAL,C);
assert.equal(C.bridgeSwapEachDocking,true);
assert.equal(C.positionProvesIdentity,false);

const docks=C.dockWindows;
assert.equal(docks.length,10);
assert.deepEqual(docks.slice(0,6).map(x=>[x.station,x.visit,x.dockStart,x.dockEnd]),[
  [1,1,0,30],[2,1,180,210],[3,1,360,390],[4,1,540,570],[5,1,720,750],[6,1,900,930]
]);
assert.deepEqual(docks.slice(6).map(x=>[x.station,x.visit,x.dockStart,x.dockEnd]),[
  [1,2,1080,1110],[2,2,1260,1290],[3,2,1440,1470],[4,2,1620,1650]
]);
assert.equal(docks.filter(x=>x.station===5).length,1);
assert.equal(docks.filter(x=>x.station===6).length,1);
assert.equal(C.expectedRoute(4,1),'down');
assert.equal(C.expectedRoute(4,2),'up');
assert.equal(C.wrongHandoff.lockUntil,C.wrongHandoff.time+C.lockSeconds);
assert.equal(C.boarding.allKeysAt,1644);
assert.equal(C.boarding.allOriginalsAt,1782);
assert.deepEqual(C.boarding.order,['lin','cheng','ji','zhou','aye','chen']);

const game=new Game({auto:true,variant:'v3'});
const end=game.seek(1800,{replay:true});
assert.equal(end.complete,true);
assert.equal(end.successAt,1782);
assert.deepEqual(end.boarded,['lin','cheng','ji','zhou','aye','chen']);
assert.equal(end.keysCount,6);
assert.equal(Object.hasOwn(game.publicState(),'correctRoute'),false);
assert.equal(Game.correctAt(2,1,'text'),'up');
assert.equal(Game.correctAt(3,1,'text'),'down');
assert.equal(Game.correctAt(4,2,'text'),'up');

const wrong=new Game({auto:false,variant:'v3'});
wrong.seek(561,{replay:false});
wrong.select('up','lin','original');
const contact={senderPosition:[0,0,0],receiverPosition:[0,0,0],senderGrip:[0,0,0],receiverGrip:[0,0,0],senderAnchor:[0,0,0],receiverAnchor:[0,0,0],senderHeld:true,receiverHeld:true,keyHeld:true,pushedFully:true};
const rejected=wrong.submit({route:'up',side:'original',station:4,visit:1,senderId:'orig:lin',receiverId:'mirror:chen',keyId:'K4',...contact});
assert.equal(rejected.code,'wrong');
wrong.advance(6);
assert.equal(wrong.currentState().lastResult.code,'wrong');
assert.equal(wrong.currentState().locks[3],651);
assert.equal(wrong.currentState().recordings[3].original,null);

console.log('PASS V7.4.2 canonical manifest, dock windows, lock/delete branch, and authored boarding order');
