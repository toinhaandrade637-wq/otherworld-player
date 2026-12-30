// Entity-level QA for the reusable ship quality pass. It checks names,
// finite geometry, boarding-door animation and nav-exclusion boundaries.
'use strict';
const assert=require('node:assert/strict');
const T=require('../three.min.js');
global.window=global;global.THREE=T;
global.EP07CabinFittings=require('../cabin-fittings.js');
require('../ship.js');
const blue=global.buildShip({THREE:T});
const white=require('../return-ship-v61.js').build(T);
function has(root,name){assert.ok(root.getObjectByName(name),`missing ${name}`);}
for(const name of ['wheelhouse.actual_instrument_cluster','cabin.safety_station.forward','cabin.safety_station.midship','cabin.ceiling_service_panel.forward','cabin.continuous_corridor_handrail'])has(blue.group,name);
for(const name of ['returnShip.helm.instrument_cluster','returnShip.enclosed_passenger_cabin','returnShip.cabin.safety_locker','returnShip.boarding_door_1','returnShip.boarding_vestibule','returnShip.boarding_service_panel'])has(white.group,name);
const door=white.group.getObjectByName('returnShip.boarding_door_1');
assert.equal(door.rotation.y,0);
assert.equal(white.animation.setBoardingDoor(true),true);
assert.ok(door.rotation.y<-.4,'boarding door should swing open');
white.animation.setBoardingDoor(false);assert.equal(door.rotation.y,0);
let meshes=0,bad=0,excluded=0;
for(const scene of [blue.group,white.group])scene.traverse(o=>{if(!o.isMesh)return;meshes++;const p=o.geometry?.attributes?.position?.array||[];for(const v of p)if(!Number.isFinite(v)){bad++;break;}if(o.userData?.navExclude)excluded++;});
assert.equal(bad,0,'finite geometry required');
assert.ok(excluded>=1,'white visual cabin shell must not alter boarding collision contract');
assert.equal(typeof blue.animation.setCabinetDoor,'function');
assert.equal(typeof white.animation.setGangwayLength,'function');
console.log(JSON.stringify({ok:true,meshes,navExcluded:excluded,blueObstacles:blue.getWalkObstacles().length,blueSurfaces:blue.getWalkSurfaces().length}));
