const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');global.window=global;global.THREE=require('./three.min.js');const T=THREE;
for(const f of ['islands.js','mechanisms.js'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,f),'utf8'));
const island=buildIsland({THREE:T},4,'B'),m=buildMechanisms({},4);const root=new T.Group();island.group.rotation.z=Math.PI;island.group.position.y=-2.45;root.add(island.group,m.group);
m.update({station:4,variant:'text',visit:2,elapsed:1648,dockStart:1620,dockProgress:1,docked:true,solved:true,keys:[{},{},{},{confirmedAt:1642}],auto:true},1648);root.updateMatrixWorld(true);
const S=m.getWalkSurfaces().filter(x=>x.id.startsWith('mirror')),ray=new T.Raycaster(),D=new T.Vector3(0,1,0);let hits=0,checks=0,max=0,fail=[];
for(const s of S)for(const u of [.15,.5,.85])for(const v of [.15,.5,.85]){let x=s.xMin+(s.xMax-s.xMin)*u,z=s.zMin+(s.zMax-s.zMin)*v,y=s.y;checks++;ray.set(new T.Vector3(x,y-.12,z),D);ray.near=0;ray.far=.22;let h=ray.intersectObject(root,true).find(h=>Math.abs(h.point.y-y)<.055);if(h){hits++;max=Math.max(max,Math.abs(y-h.point.y));}else fail.push({id:s.id,x,y,z});}
for(const o of m.mirrorEgress.footPads){let q=o.getWorldPosition(new T.Vector3());checks++;ray.set(q.clone().add(new T.Vector3(0,-.05,0)),D);ray.far=.12;let hs=ray.intersectObject(root,true).filter(h=>h.object!==o&&Math.abs(h.point.y-q.y)<.02);if(hs.length){hits++;max=Math.max(max,Math.abs(hs[0].point.y-q.y));}else fail.push({foot:q.toArray()});}
console.log(JSON.stringify({checks,hits,max,fail},null,2));assert.equal(checks,hits);
