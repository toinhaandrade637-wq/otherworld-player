const assert=require('assert'),T=require('./three.min.js');
global.window=global;global.THREE=T;require('./ship.js');
const A=require('./walk.js'),Game=require('./state.js'),ship=buildShip({THREE:T});
ship.group.position.set(35,0,-19);ship.group.rotation.y=.73;ship.group.updateMatrixWorld(true);
const game=new Game({auto:false,variant:'text'});game.seek(1648,{replay:true});game.setAuto(false);assert(game.currentState().solved.every(Boolean));assert(!game.currentState().gateOpen);
const ctrl=A.mountProject({T,shipObj:ship,ship:ship.group,st:[],darkboxes:[],getState:()=>game.currentState(),game,camera:new T.PerspectiveCamera(),toast:console.log});
assert(ctrl.enterTerminal());const nav=ctrl.nav;
function go(x,z,max=2000){let a=ctrl.actor;for(let n=0;n<max;n++){let dx=x-a.foot.x,dz=z-a.foot.z;if(Math.hypot(dx,dz)<.03||a.exited)return true;a.yaw=Math.atan2(dx,dz);ctrl.setInput('KeyW',true);ctrl.update(1/60);ctrl.setInput('KeyW',false);}return false;}
const returnZ=ship.anchors.returnGate[2], cabinZ=ship.anchors.returnGateCabin[2], prior=cabinZ+.55, target=returnZ-.08;
function toCorridor(){let a=ctrl.actor,i=['aye','zhou','cheng','ji','chen','lin'].indexOf(a.id.split(':')[1]),route=ship.anchors.candidatePathUpper[i];for(let p of route.slice(1))assert(go(p[0],p[2]),'actual compact room exit path');}
toCorridor();assert(go(0,prior));ship.animation.setReturnGate(false);assert(!go(0,target,250));assert.equal(game.currentState().crossedCount,0);assert(ctrl.actor.foot.z>cabinZ);console.log('PASS actual closed door collision and no cross');
assert(!ctrl.switchTerminalRole('mirror:aye'));let failure=game.cross({id:'mirror:aye',position:[0,1.25,-6.65],previousPosition:[0,1.25,-6.55],boardingAnchor:[0,1.25,-6.6],crossingNormal:[0,0,-1]});assert(!failure.ok);assert.equal(game.currentState().crossedCount,0);console.log('PASS mirror cannot enter terminal UI or strict state');
game.advance(2);assert(game.currentState().gateOpen);ship.animation.setReturnGate(true);assert(go(0,target));assert(ctrl.actor.exited);assert.equal(game.currentState().crossedCount,1);console.log('PASS first actual walk crossed real moving ship-local boundary');
assert(!ctrl.switchTerminalRole('aye'));for(let key of ['zhou','cheng','ji','chen','lin']){assert(ctrl.switchTerminalRole(key));toCorridor();assert(go(0,target));assert(ctrl.actor.exited);}
assert(game.currentState().complete);assert.equal(game.currentState().crossedCount,6);assert(ctrl.getRoles().every(x=>x.label.includes('已越界')));console.log('PASS all six original bodies crossed via actual distinct rooms; complete');
const v3=new Game({auto:false,variant:'v3'});v3.seek(1648,{replay:true});const v3ctrl=A.mountProject({T,shipObj:ship,ship:ship.group,st:[],darkboxes:[],getState:()=>v3.currentState(),game:v3,camera:new T.PerspectiveCamera()});assert(!v3ctrl.enterTerminal());console.log('PASS V3 white boat not conflated with written exit');
