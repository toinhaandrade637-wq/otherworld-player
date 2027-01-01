// Node 22+. Sample the nearest surface along parallel rays across the orbits.
// The grid estimates geometric occlusion only. It does not test lighting,
// textures or unsampled views. Exclude hair and glasses so they cannot mask gaps.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../r8/three.js'
import {addHead} from '../r11/head.js'
import {eyeDepth} from '../r11/cornea.js'
import {skin} from '../r11/cast.js'

const width=824,height=140
const depth=new Float64Array(width*height),hit=new Uint8Array(width*height)
const angles=[-87,-45,0,45,87]

async function subject(id,detail){
 const head=new T.Group(),load=T.TextureLoader.prototype.load,fetch=globalThis.fetch
 globalThis.fetch=async url=>{
  assert.equal(url.protocol,'file:')
  return new Response(await readFile(url))
 }
 // Head construction in Node needs only the completion signal from the atlas.
 T.TextureLoader.prototype.load=function(url,done){
  const texture=new T.Texture()
  queueMicrotask(()=>done(texture))
  return texture
 }
 try{
  const actor=addHead({id,detail,skin:skin[id]},{head})
  await actor.ready
  return {head,actor}
 }finally{
  T.TextureLoader.prototype.load=load
  globalThis.fetch=fetch
 }
}

function surfaces(head,id){
 const names=['Face_'+id,'Lid margin','Cilia','Globe']
 const selected=[]
 head.traverseVisible(o=>{
  if(!o.isMesh||!names.includes(o.name))return
  const g=o.geometry,n=g.attributes.position.count
  assert.ok(g.index?.count&&g.index.count%3===0&&g.index.array.every(i=>i<n),o.name+' indices')
  for(const a of [...Object.values(g.attributes),...(g.morphAttributes.position??[])]){
   assert.ok(a.count===n&&a.array.every(Number.isFinite),o.name+' vertex attributes')
  }
  const tag=o.name==='Globe'?(o.parent.position.x<0?1:2):0
  selected.push({mesh:o,tag,points:Array.from({length:n},()=>new T.Vector3())})
 })
 for(const name of names){
  assert.equal(selected.filter(s=>s.mesh.name===name).length,name==='Globe'?2:1,name)
 }
 assert.ok([1,2].every(side=>selected.some(s=>s.tag===side)),'missing left or right globe')
 return selected
}

// Project the live deformed vertices in millimetres. Keep the nearest surface
// independently for each sample, respecting the material's face culling.
function visible(head,parts,yaw){
 head.rotation.y=T.MathUtils.degToRad(yaw)
 head.updateMatrixWorld(true)
 depth.fill(-Infinity)
 hit.fill(0)
 for(const {mesh,points,tag} of parts){
  const side=mesh.material.side,indices=mesh.geometry.index.array
  const transform=new T.Matrix4().makeScale(1000,1000,1000).multiply(mesh.matrixWorld)
  for(let i=0;i<points.length;i++){
   const p=mesh.getVertexPosition(i,points[i]).applyMatrix4(transform)
   p.x=(p.x+103)*4
   p.y=(p.y-3)*4
  }
  for(let i=0;i<indices.length;i+=3){
   const a=points[indices[i]],b=points[indices[i+1]],c=points[indices[i+2]]
   const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y
   const area=ux*vy-vx*uy
   if(Math.abs(area)<1e-8||(side===T.FrontSide&&area<0)||(side===T.BackSide&&area>0))continue
   const left=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)))
   const right=Math.min(width-1,Math.floor(Math.max(a.x,b.x,c.x)))
   const bottom=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)))
   const top=Math.min(height-1,Math.floor(Math.max(a.y,b.y,c.y)))
   for(let y=bottom;y<=top;y++)for(let x=left;x<=right;x++){
    const dx=x-a.x,dy=y-a.y
    const u=(dx*vy-dy*vx)/area,v=(dy*ux-dx*uy)/area
    if(u<0||v<0||u+v>1)continue
    const z=a.z+u*(b.z-a.z)+v*(c.z-a.z),k=y*width+x
    if(z>depth[k]){depth[k]=z;hit[k]=tag}
   }
  }
 }
 const counts=[0,0,0]
 for(const tag of hit)counts[tag]++
 if(!yaw){
  // A frontal ray through either orbit should meet a surface ahead of
  // the socket floor. Count both the skin and the exposed eye as surfaces.
  for(let j=29;j<=115;j++)for(let i=61;i<=195;i++){
   for(const sign of [-1,1]){
    const d=depth[j*width+width/2+sign*i]
    assert.ok(d>=44,'gap at x='+sign*i/4+' y='+(j/4+3)+' depth='+d)
   }
  }
 }
 return counts.slice(1)
}

// Inspect fitted exterior vertices in the rotating cornea's own frame.
// GNM recesses are marked during fitting and intentionally surround the
// hidden globe. Only exterior vertices in front of the eye centre count.
function orbitCandidates(parts){
 const face=parts.find(s=>s.mesh.name.startsWith('Face_')).mesh
 const {position}=face.geometry.attributes
 return parts.filter(s=>s.tag).map(({mesh})=>{
  const indices=[]
  const center=mesh.parent.position
  for(let i=0;i<position.count;i++){
   if(!face.geometry.userData.exterior[i]||position.getZ(i)<40)continue
   if(Math.abs(position.getX(i)-center.x)>22||Math.abs(position.getY(i)-center.y)>22)continue
   indices.push(i)
  }
  assert.ok(indices.length>0,'missing exterior orbital samples')
  return {face,mesh,indices}
 })
}

function clearance(orbits){
 const p=new T.Vector3()
 let min=Infinity,index=-1
 for(const {mesh,face,indices} of orbits){
  const transform=mesh.matrixWorld.clone().invert().multiply(face.matrixWorld)
  for(const i of indices){
   face.getVertexPosition(i,p).applyMatrix4(transform)
   if(p.z<=0)continue
   const r=Math.hypot(p.x,p.y)
   if(r>=14.6)continue
   const d=(p.z-eyeDepth(r))*mesh.parent.scale.x
   if(d<min){min=d;index=i}
  }
 }
 assert.ok(Number.isFinite(min),'no samples in front of cornea')
 return {min,index}
}

let worst={min:Infinity},checks=0,overlaps=0
let closed=0,open=0,cycles=0,minimum=Infinity
for(const detail of ['preview','full'])for(let id=0;id<8;id++){
 const {head,actor}=await subject(id,detail)
 const parts=surfaces(head,id),orbits=orbitCandidates(parts)
 for(const smile of [0,1]){
  const label='actor '+id+' '+detail+' smile '+smile
  let nearest={min:Infinity}
  head.rotation.y=0
  for(const blink of [0,.25,.5,.75,1])for(const gaze of [-.23,0,.23])for(const tilt of [-.13,0,.13]){
   actor.pose(3.68,{blink,smile,gaze,tilt})
   head.updateMatrixWorld(true)
   const {min,index}=clearance(orbits)
   if(min<nearest.min)nearest={min,index,blink,gaze,tilt,label}
   if(min<0)overlaps++
   checks++
  }
  if(nearest.min<worst.min)worst=nearest
  if(nearest.min<0)console.log(label,'minimum mm',nearest.min.toFixed(3),'#'+nearest.index,'blink',nearest.blink,'gaze',nearest.gaze,'tilt',nearest.tilt)
  actor.pose(3.68,{blink:0,smile})
  let front
  for(const yaw of angles){
   const counts=visible(head,parts,yaw)
   assert.ok(counts.some(n=>n>0),label+' no open eye at yaw '+yaw)
   if(yaw===0)front=counts
   open++
  }
  assert.ok(front.every(n=>n>0),label+' missing eye in front view')
  minimum=Math.min(minimum,...front)
  actor.pose(3.68,{blink:.5,smile})
  const mid=visible(head,parts,0)
  assert.ok(mid.every((n,i)=>n>0&&n<front[i]),label+' partial blink')
  actor.pose(3.68,{blink:1,smile})
  for(const {mesh,tag} of parts){
   if(!tag)assert.deepEqual(mesh.morphTargetInfluences.slice(0,2),[1,smile],label+' '+mesh.name)
  }
  for(const yaw of angles){
   assert.deepEqual(visible(head,parts,yaw),[0,0],label+' exposed globe at yaw '+yaw)
   closed++
  }
  actor.pose(3.68,{blink:0,smile})
  assert.deepEqual(visible(head,parts,0),front,label+' eyes failed to reopen')
  cycles++
 }
}
console.log({closedViews:closed,openViews:open,openHalfReopenCycles:cycles,minimumFrontSamplesPerEye:minimum,checks,overlaps,worst})

assert.equal(overlaps,0,'exterior skin inside the optical surface, see worst sample above')
