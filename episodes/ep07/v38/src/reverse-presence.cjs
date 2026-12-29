/* Actual same Game, same original actor map, real mesh. Isolated local
 * roster fixture from actual blue deck points, known prior six keys. */
const assert=require('node:assert/strict'),B='./',T=require(B+'three.min.js');global.window=global;global.THREE=T;require(B+'ship.js');
const Game=require(B+'state.js'),Nav=require('./walk'),N=require(B+'island_nav.js'),WB=require('./white-boarding'),Y=require('./return-ship-v61');
let world=new T.Group(),blue=buildShip({THREE:T}),white=Y.build(T);world.add(blue.group,white.group);
let nav=new Nav.NavWorld();Nav.bindGeometry(nav,{id:'ship',object:blue.group,provider:blue});let game=new Game({auto:false,variant:'v6.1'});game.seek(1684,{replay:true});game.setAuto(false);
const W=WB.create(T,{blue,white,nav,IslandNav:N,game});W.tick(game.elapsed,{solved:true,sourceSelected:true});
const ids=['lin','cheng','ji','zhou','aye','chen'];const actors=new Map();
for(let [i,id] of ids.entries())actors.set(id,nav.actor('orig:'+id,'ship','upper',Nav.vec(...blue.anchors.candidateUpper[i]),{original:true,eye:1.55}));
let V=(...a)=>new T.Vector3(...a),d=W.inspect(),total=0;
function go(id,x,z,expectFailure=null){if(game.complete)return true;let a=actors.get(id),target=blue.group.localToWorld(V(x,1.25,z));for(let i=0;i<2500;i++){let p=nav.world(a),dx=target.x-p.x,dz=target.z-p.z,L=Math.hypot(dx,dz);if(L<.001)return true;let dt=Math.min(1/60,L/nav.speed);game.advance(dt);let r=W.move(a.id,dx/L,dz/L,dt);total++;if(!r.ok){if(expectFailure){assert.equal(r.reason,expectFailure,JSON.stringify(r));return false;}throw Error(JSON.stringify({id,x,z,r}));}if(game.complete)return true;}throw Error('unreached '+id);}
function fromRoom(id){let idx=ids.indexOf(id);for(let p of blue.anchors.candidatePathUpper[idx].slice(1))go(id,p[0],p[2]);go(id,0,-2.1);}
function whiteIn(id){go(id,0,d.dockZ+1.5);go(id,0,d.dockZ);}
function park(id,x,z=0){go(id,x+d.dockX,d.dockZ);if(z)go(id,x+d.dockX,d.dockZ+z);}
fromRoom('lin');whiteIn('lin');assert.equal(game.boarded.length,1);assert.equal(actors.get('lin').frame,'white');
// Physically retrace same plane and deck. Game receipt remains once; actual
// actor frame must stop claiming white as soon as it goes back.
go('lin',0,-2.1);assert.equal(actors.get('lin').frame,'ship');assert.equal(game.boarded.length,1);go('lin',-.92,-2.05);go('lin',-.92,-1.4);
for(let [id,x,z] of [['cheng',-1.35,0],['ji',-2.75,0],['zhou',-3.85,-.8],['aye',-6.35,0]]){fromRoom(id);whiteIn(id);park(id,x,z);}
assert.equal(game.boarded.length,5);assert.equal(game.complete,false);
fromRoom('chen');assert.equal(go('chen',0,d.dockZ+1.5,'prior_boarder_not_currently_white'),false);assert.equal(game.complete,false);assert.equal(game.boarded.length,5);
// Chen retreats through the real bridge; Lin then actually reboards.
go('chen',0,-2.1);go('chen',0,-1.4);go('chen',.92,-1.4);
go('lin',0,-1.4);go('lin',0,-2.1);whiteIn('lin');park('lin',-4.0,1.0);
assert.equal(game.boarded.length,5,'returning original must not gain second receipt');
go('chen',0,-1.4);go('chen',0,-2.1);whiteIn('chen');
assert.equal(game.complete,true);assert.equal(game.boarded.length,6);assert.ok(ids.every(id=>actors.get(id).frame==='white'));assert.ok(game.successAt<1800);
assert.equal(W.move('orig:lin',0,1,1/60).ok,false);
console.log(JSON.stringify({ok:true,moves:total,previousBoarderActuallyReturned:true,sixthBlockedUntilAllPhysicallyAboard:true,noDuplicateReceipt:true,successAt:game.successAt,boarded:game.boarded,allPhysicalWhite:true,scoreFrozenMovementRejected:true},null,2));
