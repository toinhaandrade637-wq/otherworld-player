'use strict';const assert=require('node:assert/strict'),path=require('path'),base=path.resolve(__dirname,process.argv[2]||'.'),T=require(base+'/three.min.js');
global.window=global;global.THREE=T;require(base+'/ship.js');const A=require(base+'/walk.js'),Game=require(base+'/state.js');
function setup(lastLate=false){const ship=buildShip({THREE:T});ship.group.position.set(35,0,-19);ship.group.rotation.y=.73;ship.group.updateMatrixWorld(true);
const game=new Game({auto:false,variant:'text'});game.seek(1648,{replay:true});game.setAuto(false);assert(game.currentState().solved.every(Boolean));assert(!game.currentState().gateOpen);
const ctrl=A.mountProject({T,shipObj:ship,ship:ship.group,st:[],darkboxes:[],getState:()=>game.currentState(),game,camera:new T.PerspectiveCamera(),toast:()=>{}});assert(ctrl.enterTerminal());let frames=0;
function go(x,z,max=2200){let a=ctrl.actor;for(let n=0;n<max;n++){let dx=x-a.foot.x,dz=z-a.foot.z;if(Math.hypot(dx,dz)<.03||a.exited)return true;a.yaw=Math.atan2(dx,dz);ctrl.setInput('KeyW',true);ctrl.update(1/60);ctrl.setInput('KeyW',false);frames++;}return false;}
const returnZ=ship.anchors.returnGate[2],cabinZ=ship.anchors.returnGateCabin[2],prior=cabinZ+.55,target=returnZ-.08;
function toCorridor(){let a=ctrl.actor,i=['aye','zhou','cheng','ji','chen','lin'].indexOf(a.id.split(':')[1]),route=ship.anchors.candidatePathUpper[i];for(let p of route.slice(1))assert(go(p[0],p[2]));}
toCorridor();assert(go(0,prior));ship.animation.setReturnGate(false);assert(!go(0,target,250));assert.equal(game.currentState().crossedCount,0);assert(!ctrl.switchTerminalRole('mirror:aye'));
game.advance(152);assert.equal(game.currentState().elapsed,1800);assert(game.currentState().gateOpen);ship.animation.setReturnGate(true);assert(go(0,target));assert(ctrl.actor.exited);
let ids=lastLate?['zhou','cheng','ji','lin']:['zhou','cheng','ji','chen','lin'];for(let id of ids){assert(ctrl.switchTerminalRole(id));toCorridor();assert(go(0,target));assert(ctrl.actor.exited);}
if(lastLate){assert.equal(game.currentState().crossedCount,5);game.advance(1);assert(game.currentState().failed);assert(ctrl.switchTerminalRole('chen'));toCorridor();go(0,target);assert(!ctrl.actor.exited);assert.equal(game.currentState().crossedCount,5);assert(!game.currentState().complete);}
else{assert(game.currentState().complete);assert.equal(game.currentState().crossedCount,6);assert.equal(game.currentState().successAt,1800);}
return{lastLate,frames,crossed:game.currentState().crossedCount,complete:game.currentState().complete,failed:game.currentState().failed,successAt:game.currentState().successAt};}
console.log(JSON.stringify({R07_07:setup(false),R07_02_06:setup(true),note:'actual capsule/rooms/gate; local paused single-operator verification, not multiplayer performance'}));
