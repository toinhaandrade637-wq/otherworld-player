const assert=require('node:assert/strict'),T=require('../src/three.min.js'),{ActorCamera}=require('../src/live-camera.js');
const stage=new T.Group(),actor=new T.Group(),world=new T.Group();world.add(stage);stage.add(actor);
const mesh=new T.Mesh(new T.BoxGeometry(.018,.030,.010),new T.MeshBasicMaterial());mesh.position.y=.015;actor.add(mesh);
const wall=new T.Mesh(new T.BoxGeometry(.09,.20,.012),new T.MeshBasicMaterial());wall.position.set(0,.1,-.040);world.add(wall);world.updateMatrixWorld(true);
const row={o:wall,box:new T.Box3().setFromObject(wall)},cam=new ActorCamera(T,[row],stage,null),p={p:[0,0],y:0,yaw:0};
let a=cam.frame(actor,p);assert(a&&a.angle!==0&&a.distance>.03,'view should choose around actual blocker');assert.equal(actor.position.length(),0);
wall.visible=false;let b=cam.frame(actor,p);assert.equal(b.angle,0);assert(b.distance>.10);
actor.position.x=.06;actor.updateMatrixWorld(true);const c=cam.frame(actor,{...p,p:[.06,0]});assert(Math.abs(c.at.x-.06)<1e-9);assert.equal(actor.position.x,.06);
console.log('PASS real Three box ray detour/actor tracking; no actor state changed. Isolated fixture.');
