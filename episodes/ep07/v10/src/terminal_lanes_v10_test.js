'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),base=path.resolve(process.argv[2]||__dirname),T=require(base+'/three.min.js');
global.window=global;global.THREE=T;
require(base+'/ship.js');const W=require(base+'/walk.js'),Game=require(base+'/state.js');
const IDS=Game.PLAYERS.map(p=>p.id);
function setup(late){
 const ship=buildShip({THREE:T});ship.group.position.set(35,0,-19);ship.group.rotation.y=.73;ship.group.updateMatrixWorld(true);
 const game=new Game({auto:false,variant:'text'});game.seek(1648,{replay:true});game.setAuto(false);assert(game.currentState().solved.every(Boolean));assert(!game.currentState().gateOpen);
 const c=W.mountProject({T,shipObj:ship,ship:ship.group,st:[],darkboxes:[],getState:()=>game.currentState(),game,camera:new T.PerspectiveCamera(),toast:()=>{}});assert(c.enterTerminal());
 const a=ship.anchors,L=a.terminalLaneAnchors;
 assert.equal(L.length,6);for(let i=1;i<L.length;i++)assert(Math.abs(L[i][2]-L[i-1][2]-.85)<1e-6);assert.equal(a.terminalClearWidth,5.4);assert(Math.abs(L[0][0]-a.terminalGate[0]-3)<1e-6);
 let frames=0;
 function go(x,z,max=2200){for(let i=0;i<max;i++){let b=c.actor,dx=x-b.foot.x,dz=z-b.foot.z;if(Math.hypot(dx,dz)<.021||b.exited)return true;b.yaw=Math.atan2(dx,dz);c.setInput('KeyW',true);c.update(1/60);c.setInput('KeyW',false);frames++;}return false;}
 function beforeLane(i){const actor=c.actor,idx=IDS.indexOf(actor.id.split(':')[1]);for(const p of a.candidatePathUpper[idx].slice(1))assert(go(p[0],p[2]),'actual room passage');for(let p of [[3.75,2.25],[3.75,5.82],[8,5.82],[9.8,5.5],[10,4.4],[10.8,L[i][2]]])assert(go(...p),'approach lane '+i+' '+p+' foot '+JSON.stringify(c.actor.foot));}
 const colors=()=>L.map((_,i)=>ship.group.getObjectByName('terminal.white_line_'+i).material.color.getHex());
 ship.animation.setTerminalState({...game.currentState(),solved:Array(6).fill(false)});beforeLane(0);assert(!go(L[0][0]+.2,L[0][2],300),'real closed gate must block');assert.equal(game.currentState().crossedCount,0);assert(!c.switchTerminalRole('mirror:aye'));
 // With all keys signed at 27:22 but no departure, current A22 inner gate
 // may open; verify whether physical route reaches line before gateOpen.
 ship.animation.setTerminalState(game.currentState());let earlyAccessible=go(L[0][0]+.25,L[0][2],500);assert.equal(game.currentState().crossedCount,0);assert(!c.actor.exited);
 // If access exists, physically walk back inside (not teleport); report issue.
 if(earlyAccessible)assert(go(10.8,L[0][2]),'return before line for actual deadline verification');
 game.advance(152);assert.equal(game.currentState().elapsed,1800);assert(game.currentState().gateOpen);ship.animation.setTerminalState(game.currentState());
 assert(go(L[0][0]+.3,L[0][2]));assert(c.actor.exited);assert.equal(game.currentState().crossedCount,1);assert(colors().every(v=>v===0xe6e9e2));
 for(let i=1;i<(late?5:6);i++){assert(c.switchTerminalRole(IDS[i]));beforeLane(i);assert(go(L[i][0]+.3,L[i][2]),'actual six-lane body');assert(c.actor.exited);assert.equal(game.currentState().crossedCount,i+1);assert(colors().every(v=>v===(i===5?0x24c876:0xe6e9e2)));}
 if(late){game.advance(1);assert(game.currentState().failed);assert(c.switchTerminalRole(IDS[5]));beforeLane(5);go(L[5][0]+.3,L[5][2]);assert(!c.actor.exited);assert.equal(game.currentState().crossedCount,5);assert(colors().every(v=>v===0xe6e9e2));}
 else{assert(game.currentState().complete);assert.equal(game.currentState().successAt,1800);assert.equal(game.currentState().crossedCount,6);}
 return{late,frames,earlyAccessible,physicalLines:L,colors:colors(),xCount:game.currentState().crossedCount,complete:game.currentState().complete,failed:game.currentState().failed,at:game.currentState().successAt};
}
const r={R07_07:setup(false),R07_02_06:setup(true)};console.log(JSON.stringify(r,null,2));if(r.R07_07.earlyAccessible||r.R07_02_06.earlyAccessible){console.error('P0: early passage to real lines is physically possible before departure; keep A22.09 inner gate distinct from departure gate');process.exitCode=2;}
