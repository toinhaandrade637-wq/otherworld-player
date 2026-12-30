// Cross-entity QA. Character rigs, hand sockets and fabricated key props must
// remain real Three.js meshes with finite geometry and stable interaction names.
'use strict';
const assert=require('node:assert/strict');
const T=require('../three.min.js');
global.window=global;global.THREE=T;
global.EP07CabinFittings=require('../cabin-fittings.js');
require('../characters.js');require('../ship.js');require('../hero.js');
const shipObj=global.buildShip({THREE:T});
const hero=global.upgradeShipProps({THREE:T},shipObj);
assert.equal(hero.keys.length,6);assert.equal(hero.holders.length,6);
let cast=global.EP07Characters.create(T),actors=[],meshes=0,bad=0;
for(const id of cast.ids){const rig=cast.make('orig:'+id);actors.push(rig);assert.ok(rig.getObjectByName('handL'));assert.ok(rig.getObjectByName('handR'));const portrait=rig.getObjectByName(id+'/portrait'),hair=rig.getObjectByName(id+'/hair');assert.ok(portrait);assert.ok(portrait.material.isMeshPhysicalMaterial&&portrait.material.clearcoat>.04,'skin should retain an oily physical highlight');assert.ok(hair?.material?.userData?.ep07Hair&&hair.material.bumpMap,'hair should carry strand relief');assert.ok(rig.userData.characterHeight>1.1);rig.traverse(o=>{if(!o.isMesh)return;meshes++;if(o.userData.jointShell)assert.ok(o.userData.rings>=4&&o.userData.radial>=8,'clothing shell needs articulated rings');for(const a of Object.values(o.geometry.attributes||{}))for(const v of a.array)if(!Number.isFinite(v)){bad++;break;}});}
assert.equal(bad,0,'character geometry must be finite');
for(let i=0;i<6;i++){const key=hero.keys[i];assert.equal(key.name,'ship.key_'+(i+1));assert.equal(key.userData.keyIndex,i+1);assert.ok(key.getObjectByName('Key.unique_cut_alloy')?.isMesh);assert.ok(key.getObjectByName('key.grip'));assert.ok(hero.holders[i].getObjectByName('actual key cradle bearing shelf'));}
const named=hero.group.getObjectByName('ship.upper.aft_key_station');assert.ok(named);assert.ok(named.getObjectByName('hero.open_ledger'));
console.log(JSON.stringify({ok:true,actors:actors.length,characterMeshes:meshes,keys:hero.keys.length,holders:hero.holders.length,shipMeshes:(()=>{let n=0;shipObj.group.traverse(o=>{if(o.isMesh)n++;});return n;})()}));
