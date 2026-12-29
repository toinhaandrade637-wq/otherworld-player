const assert=require('node:assert/strict'),T=require('../src/three.min.js'),{EntryDoor}=require('../src/entry-door.js');
const group=new T.Group(),leaves=[];
for(const s of [-1,1]){
 const pivot=new T.Group();pivot.position.set(0,0,s*.75);group.add(pivot);
 const leaf=new T.Mesh(new T.BoxGeometry(.047,2.24,.71),new T.MeshStandardMaterial());leaf.position.set(0,1.13,-s*.355);pivot.add(leaf);leaves.push(pivot);
}
let degrees=0,refresh=0;
const hook={group,leaves,setDegrees(d){degrees=d;for(let k=0;k<leaves.length;k++)leaves[k].rotation.y=(k===0?-1:1)*d*Math.PI/180;group.updateMatrixWorld(true);}};
const d=new EntryDoor(T,hook,{openDegrees:0},()=>refresh++);
assert.equal(d.state().degrees,0);
assert.equal(d.change(true,{active:true,mode:'human',p:[-.35,-.75],radius:.19}),false);
assert.equal(degrees,0);assert.equal(refresh,0);
assert(d.change(true,{active:true,mode:'human',p:[-1.4,0],radius:.19}));
assert.equal(degrees,92);assert.equal(refresh,1);
assert(d.change(false,{active:false}));assert.equal(degrees,0);assert.equal(refresh,2);
console.log('PASS real leaf mesh swept-AABB observer block, open/close and rescan; isolated fixture.');
