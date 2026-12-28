/* Geometry + navigable surfaces regression (not an actual multiplayer NavWorld extension). */
const T=require('./three.min.js'),fs=require('fs'),vm=require('vm'),assert=require('assert');global.window=global;global.THREE=T;require('./scan_rocks.js');
const baseline=process.argv[2]||'../../v5/src/islands.js';vm.runInThisContext(fs.readFileSync(baseline,'utf8'));const old=buildIsland;require('./islands.js');let n=0,results=[];
for(let st=1;st<=6;st++)for(const side of ['A','B']){
 let a=old({THREE:T},st,side),b=buildIsland({THREE:T},st,side);b.group.updateMatrixWorld(true);
 const fixed=['dock','landing','paths','interfaceBounds','clearMechanism','buildingDoors','primaryClearWidth','boatSide','groundBounds'];
 for(const k of fixed){if(st===5&&k==='buildingDoors'){const cx=side==='A'?24:21;assert.deepStrictEqual(b.anchors[k],[[-cx-6,5.2,57.01],[-cx+6,5.2,57.01],[cx-6,5.2,57.01],[cx+6,5.2,57.01]],'new actual station 5 service doors');}else assert.deepStrictEqual(b.anchors[k],a.anchors[k],st+' '+side+' '+k);}
 let count=0,tri=0,invalid=0;b.group.traverse(o=>{if(!o.isMesh)return;count++;const g=o.geometry;for(const v of g.attributes.position.array)if(!Number.isFinite(v))invalid++;if(o.instanceMatrix)for(const v of o.instanceMatrix.array)if(!Number.isFinite(v))invalid++;if(!o.matrixWorld.elements.every(Number.isFinite))invalid++;tri+=(g.index?.count??g.attributes.position.count)/3*(o.count??1)});
 assert.strictEqual(invalid,0);n++;results.push({st,side,mesh:count,tri,invalid,doorCount:b.anchors.buildingDoors?.length??0,servicePaths:b.anchors.servicePaths?.length??0})
}
console.log(JSON.stringify({checked:n,results},null,2))
