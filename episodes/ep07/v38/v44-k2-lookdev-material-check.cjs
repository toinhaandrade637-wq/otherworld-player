'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('child_process'),path=require('path');
const here=process.env.EP07_DIR||process.cwd(),root=process.env.EP07_REPO||path.resolve(here,'../../..'),src=path.join(here,'src');
global.window=global;global.THREE=require(path.join(src,'three.min.js'));const T=THREE,V=(...a)=>new T.Vector3(...a);
vm.runInThisContext(fs.readFileSync(path.join(src,'hero.js'),'utf8'),{filename:'hero.js'});
const baseline=cp.execFileSync('git',['show','6d97220:episodes/ep07/v38/src/darkbox.js'],{cwd:root,encoding:'utf8'});vm.runInThisContext(baseline,{filename:'old-darkbox.js'});const a=window.buildDarkBox({darkboxBackWall:true});
vm.runInThisContext(fs.readFileSync(path.join(src,'darkbox.js'),'utf8'),{filename:'new-darkbox.js'});const b=window.buildDarkBox({darkboxBackWall:true});
function physicalTriangles(box){const list=[];box.group.updateMatrixWorld(true);box.group.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count;for(let i=0;i<n;i+=3){const tri=[];for(let j=0;j<3;j++){const q=V().fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld);tri.push(q.toArray().map(n=>Math.round(n*1e6)).join(','));}list.push(tri.sort().join('|'));}});list.sort();return {n:list.length,sha:crypto.createHash('sha256').update(list.join('\n')).digest('hex')}}
assert.deepEqual(physicalTriangles(a),physicalTriangles(b),'all actual darkbox world triangles unchanged to one micrometre');
for(let [name,old] of Object.entries(a.anchors)){assert(b.anchors[name]);assert(old.getWorldPosition(V()).distanceTo(b.anchors[name].getWorldPosition(V()))<1e-8)}
const slot=b.group.getObjectByName('actual machined recessed key-slot face');assert(slot?.material?.map&&slot.material.roughnessMap&&slot.material.normalMap);
const desk=b.group.getObjectByName('continuous_steel_counter'),counter=desk.children.find(o=>o.isMesh&&Array.isArray(o.material))?.material[0];assert(counter?.map&&counter.map!==slot.material.map);
const both={};
for(const sign of [1,-1]){
 b.group.scale.y=sign;b.group.updateMatrixWorld(true);
 const eye=b.group.localToWorld(V(.84,1.58,.57)),aim=b.group.localToWorld(V(.19,1.03,.10)),cam=new T.PerspectiveCamera(43,16/9,.001,10);cam.position.copy(eye);cam.up.set(0,sign,0);cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 const meshes=[];b.group.traverseVisible(o=>{if(o.isMesh&&!o.material?.transparent)meshes.push(o)});const ray=new T.Raycaster(),p=slot.geometry.attributes.position,ix=slot.geometry.index,n=ix?ix.count:p.count,stats={n:0,visible:0};
 for(let i=0;i<n;i+=3){let a=V().fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(slot.matrixWorld),c=V().fromBufferAttribute(p,ix?ix.getX(i+1):i+1).applyMatrix4(slot.matrixWorld),d=V().fromBufferAttribute(p,ix?ix.getX(i+2):i+2).applyMatrix4(slot.matrixWorld),q=a.clone().add(c).add(d).multiplyScalar(1/3),normal=c.clone().sub(a).cross(d.clone().sub(a)).normalize();if(normal.y<.6)continue;const proj=q.clone().project(cam);if(Math.max(Math.abs(proj.x),Math.abs(proj.y))>.95)continue;let dir=q.clone().sub(eye),len=dir.length();ray.set(eye,dir.normalize());ray.near=.002;ray.far=len+.002;let h=ray.intersectObjects(meshes,false)[0];stats.n++;if(h?.object===slot)stats.visible++}
 assert(stats.n>0&&stats.visible>stats.n*.40,'new source eye sees real slot surface on both physical faces, no fake cutaway');both[sign===1?'upper':'lower']=stats;
}
b.group.scale.y=1;b.group.updateMatrixWorld(true);
console.log(JSON.stringify({triangles:physicalTriangles(b),allAnchorsUnchanged:true,slotMaterial:{color:slot.material.color.getHexString(),roughnessMap:!!slot.material.roughnessMap,metalness:slot.material.metalness},counterMaterial:{color:counter.color.getHexString(),metalness:counter.metalness},sourceActualSlotRays:both,scope:'actual darkbox geometry independent of rendering, empty booth camera visibility only; actor and key in user portal screenshots'}));
