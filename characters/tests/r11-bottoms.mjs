// Run with Node 22.7+ from the repository root.
// This covers the bind and stride. It cannot verify fabric collisions or likeness.
import assert from 'node:assert/strict'
import {Vector3} from '../r8/three.js'
import {makeRig} from '../r11/rig.js'
import {addBottoms} from '../r11/bottoms.js'
import {design} from '../r8/design.js'

const point=new Vector3(),twin=new Vector3()
const trouserPanels=['plain','denim',null,'cord','denim','plain',null,'plain']
let worstContact=0,worstSeam=0,worstWeight=0,poses=0
for(const detail of ['preview','full'])for(let id=0;id<8;id++){
 const c={...design(id,0),detail}
 const r=makeRig(c),feet=[[],[]],seam=new Map()
 addBottoms(c,r)
 r.root.traverse(mesh=>{
  if(!mesh.name.startsWith('Tailored lower'))return
  const attr=mesh.geometry.attributes
  const {position:p,skinWeight:w,skinIndex:b}=attr
  for(const a of Object.values(attr))assert(a.array.every(Number.isFinite))
  for(let i=0;i<p.count;i++){
   let total=0
   for(let j=0;j<4;j++){
    assert(b.getComponent(i,j)<mesh.skeleton.bones.length)
    const x=w.getComponent(i,j)
    assert(x>=0 && x<=1)
    total+=x
   }
   worstWeight=Math.max(worstWeight,Math.abs(total-1))
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   assert(y>=-1e-7)
   if(y<=1e-7)feet[x<0?0:1].push([mesh,i])
   // Check paired centreline vertices on both sides of the trouser rise.
   if(mesh.material.name===trouserPanels[id]&&y>.65&&y<.952&&Math.abs(x)<1e-8){
    const key=Math.round(1e6*y)+','+Math.round(1e6*z)
    if(!seam.has(key))seam.set(key,[])
    seam.get(key).push([mesh,i])
   }
  }
 })
 for(const side of feet)assert(side.length>8)
 if(trouserPanels[id]){
  assert(seam.size>12)
  for(const match of seam.values())assert(match.length>=2)
 }
 for(let step=0;step<64;step++){
  r.pose(step/48,step===0?'idle':'walk')
  r.root.updateMatrixWorld(true)
  let low=Infinity
  for(const side of feet)for(const [mesh,i] of side){
   mesh.getVertexPosition(i,point)
   low=Math.min(low,point.y)
  }
  worstContact=Math.max(worstContact,Math.abs(low))
  for(const matches of seam.values()){
   const [mesh,first]=matches[0]
   mesh.getVertexPosition(first,point)
   for(const [piece,i] of matches){
    piece.getVertexPosition(i,twin)
    worstSeam=Math.max(worstSeam,point.distanceTo(twin))
   }
  }
  poses++
 }
}
assert(worstContact<1e-6)
assert(worstSeam<1e-6)
assert(worstWeight<1e-6)
console.log({poses,worstContactMetres:worstContact,worstSeamMetres:worstSeam,worstWeight})
