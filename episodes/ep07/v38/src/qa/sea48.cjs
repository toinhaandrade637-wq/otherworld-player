// Run in episodes/ep07/v38. The two eye positions use the same Y=0 water plane.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
global.window=global;
for(const name of ['three.min','canvas-view'])vm.runInThisContext(fs.readFileSync('src/'+name+'.js','utf8'));
let output;
const ctx={createImageData:(x,y)=>({data:new Uint8ClampedArray(x*y*4)}),putImageData:i=>output=i.data};
global.document={createElement:()=>({getContext:()=>ctx})};
const T=THREE,R=EP07CanvasView(T),C=new T.PerspectiveCamera(55,1,.025,30),world=new T.Scene();
R.setSize(160,160);
const testObject=new T.Mesh(new T.BoxGeometry(2,1,2),new T.MeshStandardMaterial({color:0xff0000}));
world.add(testObject);
const sample=(mask=true)=>{
 R.render(world,C,mask);
 const i=4*(80*160+80);
 return output[i]>100&&output[i+1]===0&&output[i+2]===0
};
for(const side of [1,-1]){
 C.position.set(0,side*5,1);C.lookAt(0,0,0);
 testObject.position.y=side;
 assert.ok(sample(),'same side');
 testObject.position.y=-side;
 assert.ok(!sample(),'opaque water');
 assert.ok(sample(false),'section or crossing');
}
console.log('PASS opaque and transparent sea from both sides');
// A near-plane intersection must not erase the entire cabin panel.
world.clear();C.position.set(0,0,0);C.lookAt(0,0,-1);
const wall=new T.BufferGeometry();
wall.setAttribute('position',new T.Float32BufferAttribute([-1,-1,-2,1,-1,-2,0,1,.5],3));
world.add(new T.Mesh(wall,testObject.material));
assert.ok(sample(false),'close camera still sees the clipped wall');
console.log('PASS near plane');
