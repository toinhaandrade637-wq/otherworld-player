const assert=require('assert'),T=require('./three.min.js');
global.window=global;global.THREE=T;require('./ship.js');require('./mechanisms.js');require('./darkbox.js');
const A=require('./walk.js'),Game=require('./state.js'),s=buildShip({THREE:T}),m=buildMechanisms({THREE:T},1),mg=new T.Group();mg.add(m.group);
m.update({station:1,docked:true,dockProgress:1,route:'lower',active:true,activeStation:1,visit:2},10);
const darkboxes=[];for(let [i,y] of [[0,1.25],[1,-2.45]]){let d=buildDarkBox({THREE:T,darkboxBackWall:false});d.group.position.set(-2.4,y,5.9);d.group.rotation.y=Math.PI;if(i)d.group.scale.y=-1;s.group.add(d.group);darkboxes.push(d);}
const g=new Game({auto:false,variant:'v3'}),w=A.mountProject({T,shipObj:s,ship:s.group,st:[{id:1,m,mg}],darkboxes,getState:()=>g.currentState(),game:g,camera:new T.PerspectiveCamera(),toast:console.log});
const n=w.nav;assert(w.enter('sender'));
function go(x,z){let a=w.actor,steps=0;for(;steps<2500;steps++){let p=n.world(a),dx=x-p.x,dz=z-p.z,dd=Math.hypot(dx,dz);if(dd<.035)break;n.move(a.id,dx/dd,dz/dd,1/60);}let p=n.world(a);assert(Math.hypot(x-p.x,z-p.z)<.09,'route blocked at '+p.x+','+p.z+' for '+x+','+z);return steps;}
const seedRoom=s.anchors.candidateUpper.find(a=>Math.abs(a[0]-w.actor.foot.x)<.02&&Math.abs(a[2]-w.actor.foot.z)<.02);assert(seedRoom,"sender actual start anchor is unknown");const door=s.anchors.candidateDoorsUpper[s.anchors.candidateUpper.indexOf(seedRoom)];assert(door);let frames=0;for(let pt of [[door[0],Math.sign(door[2])*2.0],[door[0],0],[-3.09,0],[-3.09,2.2],[-2.4,3.5],[-2.4,5.23]])frames+=go(...pt);
assert(n.inReach(w.actor.id,'dark:upper:selector'));assert(n.inReach(w.actor.id,'dark:upper:keySlot'));assert(n.inReach(w.actor.id,'dark:upper:senderGrip'));console.log('PASS actual sender room to darkbox route',frames,'movement frames');
assert(w.select('down'));assert(w.interact());const old={...w.actor.foot};assert(w.switchRole('lower'));frames=go(-.45,7.4);assert(n.inReach(w.actor.id,'station1:lowerOriginalGrip'));console.log('PASS actual lower-gravity shore to receiver handle',frames,'movement frames');
assert(w.interact());assert(w.switchRole('sender'));assert.deepEqual(w.actor.foot,old);assert(w.submit());for(let i=0;i<40;i++)w.update(1/60);assert(g.currentState().pending.length===1);g.advance(1);assert(g.currentState().solved[0]);console.log('PASS strict game accepted real dual-contact project fixture');
console.log('PASS public role labels do not include original/mirror IDs',JSON.stringify(w.getRoles()));assert(w.getRoles().every(r=>!('id' in r)));
