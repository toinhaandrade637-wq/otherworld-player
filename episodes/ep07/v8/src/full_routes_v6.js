const assert=require('node:assert/strict'),T=require('./three.min.js');global.window=global;global.THREE=T;require('./materials.js');require('./ship.js');require('./hero.js');require('./darkbox.js');require('./return.js');const W=require('./walk.js'),Game=require('./state.js');
const shipObj=buildShip({THREE:T}),ship=shipObj.group,whiteObj=buildReturnShip({THREE:T}),white=whiteObj.group,base=1.25;
const hero=upgradeShipProps({THREE:T},shipObj);for(let name of ['hero.storage_cabinet','ship.cabinet_bird']){let o=hero.group.getObjectByName(name);if(o)o.position.x-=.5;}const contact=hero.fitDeckSupports();assert.equal(contact.missing,0);
const yaw=.63,origin=new T.Vector3(35,0,-19);ship.position.copy(origin);ship.rotation.y=yaw;ship.updateMatrixWorld(true);
const dockZ=shipObj.anchors.returnGate[2]-(whiteObj.anchors.gangwayBase[2]+2.25);white.position.copy(ship.localToWorld(new T.Vector3(0,0,dockZ)));white.rotation.y=yaw;whiteObj.animation.setGangwayLength(2.20);whiteObj.animation.setGangwayVisible(true);whiteObj.animation.setBoardingDoor(true);white.updateMatrixWorld(true);
const nav=new W.NavWorld();W.bindGeometry(nav,{id:'ship',object:ship,provider:shipObj});
function arr(v){return [v.x,v.y,v.z]}
function boxOf(o,root){const inv=root.matrixWorld.clone().invert(),b=new T.Box3();o.traverse(x=>{if(!x.isMesh)return;x.geometry.computeBoundingBox();b.union(x.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,x.matrixWorld)));});return b;}
for(let nm of ['hero.storage_cabinet','hero.key_table','hero.table','hero.stool']){let o=hero.group.getObjectByName(nm);if(o){let b=boxOf(o,ship);nav.obstacle('hero:'+nm,'ship','upper',{x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,y0:b.min.y,y1:b.max.y});}}
let supportRays=0;const deck=white.getObjectByName('returnShip.deck.walk'),gang=whiteObj.gangway;
const gb={min:{x:-.80,z:whiteObj.anchors.gangwayBase[2]},max:{x:.80,z:whiteObj.anchors.gangwayTip[2],y:1.25}};
assert(Math.abs(gb.min.z-3.25)<1e-5&&Math.abs(gb.max.z-5.45)<1e-5,'gangway dimension');
nav.frame('white',()=>({x:white.position.x,y:white.position.y,z:white.position.z,yaw:white.rotation.y}));nav.surface('actual_white_gangway','white','upper',{x0:gb.min.x,x1:gb.max.x,z0:gb.min.z,z1:gb.max.z,y:gb.max.y});
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
for(let z=3.26;z<=5.44;z+=.065)for(let x of [-.65,0,.65]){let p=white.localToWorld(new T.Vector3(x,2.3,z));ray.set(p,down);let h=ray.intersectObject(gang,true)[0];assert(h&&Math.abs(white.worldToLocal(h.point.clone()).y-1.25)<.03,'actual white gangway floor at '+x+','+z);supportRays++;}
for(let z=-.1;z<=3.25+.0001;z+=.095)for(let x of [-.65,0,.65]){const p=white.localToWorld(new T.Vector3(x,2.2,z));ray.set(p,down);let h=ray.intersectObject(deck,true)[0];assert(h&&Math.abs(white.worldToLocal(h.point.clone()).y-1.25)<.005,'white deck real support at '+x+','+z);supportRays++;}
nav.surface('ray_verified_white_central_deck','white','upper',{x0:-.65,x1:.65,z0:-.1,z1:3.25,y:1.25});
// White legacy meshes are batched into disjoint surfaces. Use actual swept radial rays
// along the sole intended central boarding trajectory instead of broad combined AABBs.
let obs=0;for(let z=1.68;z<=5.44;z+=.035)for(let h of [.15,.45,.85,1.24,1.58,1.70])for(let k=0;k<8;k++){
 let p=white.localToWorld(new T.Vector3(0,1.25+h,z)),a=k*2*Math.PI/8+yaw,d=new T.Vector3(Math.cos(a),0,-Math.sin(a));ray.set(p,d);ray.near=.006;ray.far=.252;
 let q=ray.intersectObject(white,true)[0];assert(!q,'white actual swept body hit '+q?.object?.name+' offset z '+z+' h '+h);obs++;
}
ray.near=0;ray.far=Infinity;
let transferOverlap=shipObj.getWalkSurfaces().find(s=>s.id==='return_extension').zMin-(dockZ+gb.max.z);
console.log('white actual gangway root tip',dockZ+gb.max.z,'blue actual extension min',shipObj.getWalkSurfaces().find(s=>s.id==='return_extension').zMin,'overlap',-transferOverlap,'white rays',supportRays,'white swept clear rays',obs);
assert(-transferOverlap>.07);
function go(a,frame,x,z,watch=null){let f=nav.frames.get(frame),goal=W.localToWorld(f,W.vec(x,a.foot.y,z));for(let n=0;n<2500;n++){let p=nav.world(a),dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);if(d<.025)return n;nav.move(a.id,dx/d,dz/d,1/60);let q=nav.world(a);if(watch)watch(p,q,a);}let p=nav.world(a);throw Error('route blocked '+a.id+' at '+JSON.stringify(a.foot)+' frame '+a.frame+' to '+frame+' '+x+','+z+' obstructed '+nav.obstructed(p,a.layer));}
shipObj.animation.setSternGate(true);nav.refreshGeometry();let surf=shipObj.getWalkSurfaces().find(s=>s.id==='actual_stern_boarding_apron');assert(surf.active);
const b=nav.actor('board-test','ship','upper',W.vec(-18.78,surf.y,shipObj.anchors.physicalCenterLocal[2]));
for(let pt of [[-17.65,2.25],[-17.25,2.25],[-17.25,3.48],[-17.25,2.25],[-12.35,2.25]])go(b,'ship',...pt);console.log('PASS actual open stern apron→key table approach→real corridor');
shipObj.animation.setSternGate(false);nav.refreshGeometry();assert(!shipObj.getWalkSurfaces().find(s=>s.id==='actual_stern_boarding_apron').active);let closedActor=nav.actor('stern-closed-test','ship','upper',W.vec(-17.65,shipObj.deckHeightAt(-17.65),2.25)),blocked=false;try{go(closedActor,'ship',-18.78,2.25);}catch(e){blocked=true;}assert(blocked&&closedActor.foot.x> -18.32,'closed actual stern did not stop real body');console.log('PASS closed stern no walk support and actual body rejected');
shipObj.animation.setReturnGate(true);nav.refreshGeometry();
const game=new Game({variant:'v3',auto:false});game.seek(1700,{replay:true});game.setAuto(false);assert(game.currentState().solved.every(Boolean));assert.equal(game.currentState().boardedCount,0);
const ids=['aye','zhou','cheng','ji','chen','lin'],boardAnchor=white.localToWorld(new T.Vector3(...whiteObj.anchors.boardingDoor)),normal=new T.Vector3(0,0,-1).applyAxisAngle(new T.Vector3(0,1,0),yaw);
for(let i=0;i<6;i++){const id='orig:'+ids[i],a=nav.actor(id,'ship','upper',W.vec(...shipObj.anchors.candidateUpper[i]));for(let p of shipObj.anchors.candidatePathUpper[i].slice(1))go(a,'ship',p[0],p[2]);for(let p of shipObj.anchors.returnPath.slice(1))go(a,'ship',p[0],p[2]);let accepted=false;
 go(a,'white',0,1.70,(prev,next)=>{if(accepted)return;let p=new T.Vector3(prev.x,prev.y,prev.z),q=new T.Vector3(next.x,next.y,next.z);if(p.clone().sub(boardAnchor).dot(normal)<0&&q.clone().sub(boardAnchor).dot(normal)>=0){let r=game.board({id,side:'original',present:true,position:arr(q),previousPosition:arr(p),boardingAnchor:arr(boardAnchor),crossingNormal:arr(normal)});assert(r.ok,JSON.stringify(r));accepted=true;}});assert(accepted&&a.frame==='white');console.log('PASS actual blue→white gangway→boarding door for',id);}
assert.equal(game.currentState().boardedCount,6);assert(!game.currentState().complete);game.advance(100);assert(game.currentState().complete);console.log('PASS actual six bodies board before cutoff and 30:00 rule');
