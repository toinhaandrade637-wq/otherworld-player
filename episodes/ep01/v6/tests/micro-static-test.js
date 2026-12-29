'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const BASE=process.env.EP01_SRC||'/tmp/otherworld-publish/episodes/ep01/v6/src';
const T=require(path.join(BASE,'three.min.js')),L=require(path.join(BASE,'layout.js')),D=require(path.join(BASE,'story.js'));
const A=require('../src/micro-contact.js'),M=require('../src/micro-look.js'),g=L.GREEN_MAT,P=L.POD,X=D.anchors.lever[0],Z=D.anchors.lever[1];
const e=(x,y,label)=>assert.ok(Math.abs(x-y)<1e-9,label+': '+x+' != '+y);
e(A.supportAt(D,L,g.x,g.z,{}),g.h+.0023,'pad actual top');
e(A.supportAt(D,L,g.x+.179,g.z,{}),g.h+.00025+.00205*(.001/.003),'beveled pad lip');
e(A.supportAt(D,L,g.x,g.z,{},'padBase'),g.h,'shadow under pad base');
e(A.supportAt(D,L,P.x,P.z,{}),.005,'pod plinth');
e(A.supportAt(D,L,P.x-.075,P.z+.020,{}),.0025,'pod exit ramp');
e(A.supportAt(D,L,X-.02175,Z,{}),.0025,'pressure-board ramp');
e(A.supportAt(D,L,X,Z,{}),.005,'pressure-board top');
e(A.supportAt(D,L,...D.anchors.slot[0],{},'slot0'),g.h+.001225,'true recessed token bottom');
let sofa={live:{pawPressed:true,beltPath:[[0,0]]},flip:.95};e(A.supportAt(D,L,-3.825,.35,sofa),D.floorHeight([-3.825,.35])+.0013+.0022,'central cloth support');
let p=[0,0],floor=D.floorHeight(p),verts=h=>[[-.004,floor+h,-.003],[.004,floor+h,-.003],[.004,floor+h,.003],[-.004,floor+h,.003],[0,floor+h+.003,0]];
let pr=A.project(D,L,verts(.0003),{},'actor');assert.equal(pr.poly.length,4);e(pr.gap,.0003,'near-sole gap');
assert.equal(A.projectDetailed(D,L,verts(.010),{},'actor').reason,'lifted');
assert.equal(A.projectDetailed(D,L,verts(-.0018),{},'actor').reason,'penetration');
assert.ok(A.strength(.0001)>A.strength(.004));assert.equal(A.strength(.008),0);
// Real Three BufferGeometry and world matrices, no renderer/browser needed.
let s=new T.Scene(),world={root:new T.Group(),hooks:{}},stage=new T.Group();s.add(world.root);world.root.add(stage);
const actor=new T.Group(),fL=new T.Group(),fR=new T.Group(),shoe=new T.Mesh(new T.BoxGeometry(.006,.002,.009),new T.MeshBasicMaterial());
shoe.name='real test shoe';fL.add(shoe);fL.position.set(.002,floor+.0013,0);fR.add(shoe.clone());fR.position.set(-.004,floor+.014,0);actor.add(fL,fR);world.root.add(actor);
const spool=new T.Group(),barrel=new T.Mesh(new T.CylinderGeometry(.003,.003,.037,32),new T.MeshBasicMaterial());barrel.rotation.x=Math.PI/2;spool.position.set(.03,floor+.0037,0);spool.add(barrel);stage.add(spool);
let q={t:0,players:{aye:{p:[0,0],kind:'idle'}},chips:[false,false,false],key:'hidden'};
const view={stage,actors:{aye:actor},cast:{native:()=>({footL:fL,footR:fR})},spool,chipGroups:[null,null,null],last:()=>q};
s.updateMatrixWorld(true);
const originalFoot=fL.position.clone(),layer=A.create(T,s,world,view,D,L),oldHook=s.onBeforeRender,l=layer.attach(),camera=new T.PerspectiveCamera();camera.position.set(.15,.1,.15);
let r=l.update(camera,q);assert.equal(r.soles,1,'only planted foot projects');assert.equal(r.lifted,1,'lifted foot diagnosed');assert.equal(r.props,1,'actual shaft projects');assert.ok(r.vertices>0&&r.vertices<=15000);
assert.ok(fL.position.equals(originalFoot),'no source transform changed');assert.equal(layer.mesh.userData.nonSolidDecal,true);
const ray=new T.Raycaster(new T.Vector3(0,.1,0),new T.Vector3(0,-1,0));assert.equal(ray.intersectObject(layer.mesh,false).length,0,'visual AO cannot block gameplay rays');
for(let i=0;i<layer.mesh.geometry.drawRange.count;i++){let attr=layer.mesh.geometry.attributes.position;assert.ok(Math.abs(attr.getY(i)-(floor+.00006))<1e-6,'contact projection on actual support');}
l.detach();assert.ok(!layer.mesh.parent);assert.equal(s.onBeforeRender,oldHook);
// Deterministic original texture fields. Unequal rows and colors, no UV/mesh edits.
for(const [name,fn] of Object.entries(M.fields)){let vals=[];for(let i=0;i<20;i++)for(let j=0;j<20;j++){const f=fn(i/20,j/20,i,j);assert.ok(f.every(Number.isFinite),name+' finite');vals.push(f[0]);}assert.ok(Math.max(...vals)-Math.min(...vals)>7,name+' material variation');}
console.log(JSON.stringify({pass:true,geometry:T.REVISION,supportCases:9,feet:r.soles,lifted:r.lifted,propContacts:r.props,combinedVertices:r.vertices,rayHits:0,textureFields:Object.keys(M.fields),scope:'pure Node + actual Three geometry/matrices; no WebGL shader or image test'},null,2));
