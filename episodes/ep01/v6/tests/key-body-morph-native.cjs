// Uses actual Three Mesh.getVertexPosition, including multiple/negative morph
// weights; base positions alone would miss the collision in every case.
const assert=require('node:assert/strict'),path=require('node:path');
const src=process.env.EP01_SRC||path.resolve(__dirname,'../src'),T=require(path.join(src,'three.min.js')),P=require(path.join(src,'key-drop-physics.js'));
const root=new T.Group(),key=new T.Group();root.add(key);
key.add(new T.Mesh(new T.BoxGeometry(.012,.008,.010),new T.MeshBasicMaterial()));
const actor=new T.Group();root.add(actor);
function mesh(relative,weights){
 const g=new T.BoxGeometry(.012,.008,.010),p=g.attributes.position;
 // Two relative shifts: each independently ends outside the key broad-phase;
 // sum brings the box into a partial overlap. Absolute case negative weight
 // similarly moves outside the original base/morph union.
 const baseX=relative?.030:.020;
 for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+baseX);
 const m1=new Float32Array(p.count*3),m2=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  if(relative){m1[i*3]=-.013;m2[i*3]=-.013;}
  else {m1[i*3]=p.getX(i)+.016;m1[i*3+1]=p.getY(i);m1[i*3+2]=p.getZ(i);}
 }
 g.morphTargetsRelative=relative;g.morphAttributes.position=[new T.Float32BufferAttribute(m1,3),...(relative?[new T.Float32BufferAttribute(m2,3)]:[])];
 const o=new T.Mesh(g,new T.MeshBasicMaterial());o.name=relative?'relative':'absolute';actor.add(o);o.position.set(0,.002,.001);o.morphTargetInfluences=[...weights];return o;
}
const physics=P.create(T,key,()=>[]),r=mesh(true,[0,0]);
let base=physics.bodyCrossings({fixture:actor});assert.equal(base.count,0);
r.morphTargetInfluences=[1,0];let single=physics.bodyCrossings({fixture:actor});assert.equal(single.count,0);
r.morphTargetInfluences=[1,1];let combined=physics.bodyCrossings({fixture:actor});assert(combined.count>0);assert.equal(combined.posedMorphMeshes,1);
actor.remove(r);const a=mesh(false,[0]);let absoluteBase=physics.bodyCrossings({fixture:actor});assert.equal(absoluteBase.count,0);
a.morphTargetInfluences=[-1];let negative=physics.bodyCrossings({fixture:actor});assert(negative.count>0);assert.equal(negative.posedMorphMeshes,1);
console.log(JSON.stringify({base,single,combined,absoluteBase,negative},null,2));
