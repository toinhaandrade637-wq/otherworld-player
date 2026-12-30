'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..'),T=require(path.join(ROOT,'src','three.min.js'));
// Mechanisms station 6 paints a real chart into a canvas. The QA only needs a
// deterministic 2D sink, never browser rendering or a texture fetch.
const noop=()=>{};global.document={createElement(type){if(type!=='canvas')return{};const ctx=new Proxy({fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop,strokeRect:noop,closePath:noop,fill:noop,setLineDash:noop,fillText:noop,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:noop}, {get:(o,k)=>k in o?o[k]:noop});return{width:0,height:0,getContext:()=>ctx};}};
global.window=global;global.THREE=T;global.Image=undefined;
for(const file of ['island_walk_manifest.js','shore_connection.js','terrain_clip.js','coast-material-data.js','islands.js'])vm.runInThisContext(fs.readFileSync(path.join(ROOT,'src',file),'utf8'),{filename:file});
const Walk=require(path.join(ROOT,'src','walk.js'));
const IslandNav=require(path.join(ROOT,'src','island_nav.js'));
require(path.join(ROOT,'src','mechanisms.js'));
const Contract=global.EP07ShoreConnection;
const summary=[];
const near=(a,b,eps=1e-6)=>Math.abs(Number(a)-Number(b))<=eps;
function worldFrame(lane){const q=lane.worldFrame();return{position:new T.Vector3(q.x,q.y,q.z),rotation:{y:q.yaw}};}
for(let station=1;station<=6;station++){
 const mech=global.buildMechanisms({THREE:T},station);mech.passenger.setAuthorized(true);mech.update({station,docked:true,dockProgress:1,authorized:true},0);assert.equal(mech.passenger.active(),true,`station ${station} passenger bridge inactive`);
 const pair=[];
 for(const face of ['A','B']){
  const lane=mech.passenger[face==='A'?'upper':'lower'],actual=global.buildIsland({THREE:T},station,face),contract=actual.shoreConnection||Contract.attachIsland(actual.group,station,face,actual.anchors);
  const landing=IslandNav.create(T,actual.group,{provider:actual.walkProvider,minHeight:-99}).legal(3.85,0,20.65,true);
  const result=Contract.validate(contract,lane,landing);assert.equal(result.ok,true,`${station}${face} ${result.errors.join(',')}`);
  actual.group.updateWorldMatrix(true,true);
  const assemblies=[];actual.group.traverse(o=>{if(o.isGroup&&o.userData?.shoreFender&&o.userData?.collisionRole==='quay-contact'&&o.userData?.entityId)assemblies.push(o);});
  assert.equal(assemblies.length,contract.fender.count,`${station}${face} physical fender count`);
  const byId=new Map(assemblies.map(o=>[o.userData.entityId,o]));
  for(const row of contract.fender.entities){
   const assembly=byId.get(row.id);assert.ok(assembly,`${station}${face} missing assembly ${row.id}`);
   const pad=assembly.getObjectByName(row.fender.meshName);assert.ok(pad?.isMesh,`${station}${face} missing rubber pad ${row.id}`);
   assert.equal(pad.userData?.navExclude,true,`${station}${face} fender must stay outside pedestrian nav`);
   const d=[pad.scale.x,pad.scale.y,pad.scale.z];for(let i=0;i<3;i++)assert.ok(near(d[i],Contract.FENDER.dimensions[i]),`${station}${face} ${row.id} pad dimension ${i}`);
   assert.ok(near(pad.position.y,row.fender.center[1])&&near(pad.position.z,row.fender.center[2]),`${station}${face} ${row.id} pad mount datum`);
   assert.deepEqual(assembly.userData.collision?.dimensions,Contract.FENDER.dimensions,`${station}${face} ${row.id} collision dimensions`);
  }
  const rows=lane.localWalkSurfaces().filter(x=>x.active!==false&&((x.id||'').includes('_bridge')||(x.id||'').includes('shoreLanding')));
  const laneObstacles=lane.localWalkObstacles();
  assert.ok(laneObstacles.filter(x=>String(x.id).includes('rail')).length>=2,`${station}${face} bridge lacks paired handrails`);
  assert.equal(laneObstacles.some(x=>String(x.id).includes('closed_shore_gate')),false,`${station}${face} active bridge still has shore gate`);
  assert.ok(near(lane.start[2],Contract.LANE.shipZ)&&near(lane.end[2],Contract.LANE.shoreZ),`${station}${face} bridge opening/landing datum`);
  const frame=worldFrame(lane),nav=new Walk.NavWorld(),frameId='passenger-'+station+face;
  Walk.bindGeometry(nav,{id:frameId,object:frame,provider:{getWalkSurfaces:()=>lane.localWalkSurfaces(),getWalkObstacles:()=>lane.localWalkObstacles()}});
  const layer=face==='B'?'lower':'upper';
  for(const row of rows){const z=(row.zMin+row.zMax)/2,w=Walk.localToWorld(nav.frames.get(frameId),Walk.vec(0,row.y??0,z));assert.ok(nav.support(w,layer,frameId,.20),`${station}${face} unsupported bridge row ${row.id}`);}
  assert.ok(contract.fender.count>0,`${station}${face} lacks semantic fender rows`);
  assert.equal(contract.fender.entities.every(x=>x.fender.role==='black-contact-bumper'),true);
  pair.push({face,rows:rows.length,obstacles:laneObstacles.length,rails:laneObstacles.filter(x=>String(x.id).includes('rail')).length,width:result.bridgeWidth,length:Math.hypot(lane.end[0]-lane.start[0],lane.end[2]-lane.start[2]),fenders:contract.fender.count,landing:landing.position});
 }
 summary.push({station,pair});
}
console.log('PASS shore connection',JSON.stringify({version:Contract.VERSION,summary}));
