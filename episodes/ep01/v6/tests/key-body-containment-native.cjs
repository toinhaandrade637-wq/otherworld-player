const assert=require('node:assert/strict'),path=require('node:path');
const src=process.env.EP01_SRC||path.resolve(__dirname,'../src'),T=require(path.join(src,'three.min.js')),P=require(path.join(src,'key-drop-physics.js')),m=new T.MeshBasicMaterial({side:T.DoubleSide});
function audit(keyMesh,actorMesh){
 const root=new T.Group(),key=new T.Group(),actor=new T.Group();root.add(key,actor);key.add(keyMesh);actor.add(actorMesh);actorMesh.name='test';return P.create(T,key,()=>[]).bodyCrossings({fixture:actor});
}
const box=(size)=>new T.Mesh(new T.BoxGeometry(size,size,size),m);
const inward=audit(box(.010),box(.002));assert.equal(inward.surfaceCount,0);assert.equal(inward.containmentCount,1);
const inverse=audit(box(.002),box(.010));assert.equal(inverse.surfaceCount,0);assert.equal(inverse.containmentCount,1);
const outside=box(.002);outside.position.x=.009;const disjoint=audit(box(.010),outside);assert.equal(disjoint.count,0);
const plane=new T.Mesh(new T.PlaneGeometry(.002,.002),m);const open=audit(box(.010),plane);assert.equal(open.count,0);
const doubled=new T.BufferGeometry();doubled.setAttribute('position',new T.Float32BufferAttribute([-.001,-.001,0,.001,-.001,0,0,.001,0,-.001,-.001,0,0,.001,0,.001,-.001,0],3));const double=audit(box(.010),new T.Mesh(doubled,m));assert.equal(double.count,0);
// Two oppositely-oriented closed shells form a cavity, not solid material.
const shell=new T.BufferGeometry(),v=[],idx=[];for(let [size,reverse] of [[.010,false],[.006,true]]){const g=new T.BoxGeometry(size,size,size),p=g.attributes.position,base=v.length/3;for(let i=0;i<p.count;i++)v.push(p.getX(i),p.getY(i),p.getZ(i));for(let i=0;i<g.index.count;i+=3){const q=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)];if(reverse)q.reverse();idx.push(...q.map(x=>x+base));}}
shell.setAttribute('position',new T.Float32BufferAttribute(v,3));shell.setIndex(idx);
const cavity=audit(new T.Mesh(shell,m),box(.002));assert.equal(cavity.count,0);
const inWall=box(.0005);inWall.position.x=.004;const wall=audit(new T.Mesh(shell,m),inWall);assert.equal(wall.containmentCount,1);
const morphBox=box(.002),g=morphBox.geometry,p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+.020);const motion=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)motion[i*3]=-.020;g.morphTargetsRelative=true;g.morphAttributes.position=[new T.Float32BufferAttribute(motion,3)];morphBox.updateMorphTargets();morphBox.morphTargetInfluences[0]=1;const morph=audit(box(.010),morphBox);assert.equal(morph.surfaceCount,0);assert.equal(morph.containmentCount,1);
console.log(JSON.stringify({inward,inverse,disjoint,open,double,cavity,wall,morph},null,2));
