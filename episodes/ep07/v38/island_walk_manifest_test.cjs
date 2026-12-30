'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=__dirname, SRC=x=>path.join(ROOT,'src',x);
const T=require('./src/three.min.js');
const Walk=require('./src/walk.js'),IslandNav=require('./src/island_nav.js');
global.window=global;global.THREE=T;global.document=undefined;
for(const file of ['island_walk_manifest.js','terrain_clip.js','coast-material-data.js','islands.js']){
  vm.runInThisContext(fs.readFileSync(SRC(file),'utf8'),{filename:file});
}
assert.equal(typeof global.EP07IslandWalkManifest.makeManifest,'function');
const M=global.EP07IslandWalkManifest,ctx={THREE:T};
const snapshots=new Map(),summary=[];
for(let station=1;station<=6;station++){
  let pair=[];
  for(const face of ['A','B']){
    const built=global.buildIsland(ctx,station,face),m=built.walkManifest,p=built.walkProvider;
    assert.equal(m.schema,M.VERSION);
    assert.equal(m.station,station);assert.equal(m.face,face);
    assert.deepEqual(m.landmarks.dock.point,[0,0,20]);
    assert.equal(p.getWalkNavSpec().terrain,built.group);
    const nav=new Walk.NavWorld(),frameId=`island${station}${face}`;Walk.bindIslandProvider(nav,{id:frameId,group:built.group,provider:p});assert.ok(nav.surfaces.length>0);assert.equal(nav.frames.has(frameId),true);
    const support=nav.support({x:0,y:0,z:20.5},face==='B'?'lower':'upper',frameId);assert.ok(support,`station ${station}${face} provider interface is not navigable`);
    assert.ok(p.getWalkSurfaces().length>0,`station ${station}${face} has no walk surfaces`);
    assert.ok(m.landmarks.outerRing.length>0,`station ${station}${face} has no outer ring`);
    if(station===1){
      const meshNav=IslandNav.create(T,built.group,{provider:p,minHeight:-99});
      assert.equal(meshNav.walkProvider,p);assert.equal(meshNav.walkSurfaces.length,p.getWalkSurfaces().length);
      assert.equal(typeof meshNav.routeAt,'function');assert.ok(meshNav.routeAt(0,20,0));
    }
    snapshots.set(`${station}${face}`,M.stableSnapshot(m));pair.push(m);
  }
  const result=M.compare(pair[0],pair[1]);assert.equal(result.ok,true,`A/B semantic IDs differ at station ${station}`);
  assert.deepEqual(pair[0].correspondence.semanticIds,pair[1].correspondence.semanticIds);
  summary.push({station,landmarks:pair[0].all.length,outer:pair[0].landmarks.outerRing.length,serviceA:pair[0].landmarks.servicePaths.length,serviceB:pair[1].landmarks.servicePaths.length,doors:pair[0].landmarks.buildingDoors.length});
}
// Rebuilding a face from the same deterministic source must not change the
// manifest, even when the shared material cache is already populated.
for(const face of ['A','B']){
  const built=global.buildIsland(ctx,2,face);
  assert.equal(M.stableSnapshot(built.walkManifest),snapshots.get('2'+face));
}
console.log('PASS island walk manifest stability',JSON.stringify({version:M.VERSION,summary}));
