// Bake the omitted parts in Spine coordinates. No environment or renderer.
import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import path from 'node:path'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const cast=[process.env.LINXU_CHARACTERS,path.resolve(root,'../../'),path.resolve(root,'../repo/characters'),path.resolve(root,'repo/characters')].find(p=>p&&fs.existsSync(path.join(p,'r11/cast.js')))
if (!cast) throw Error('Set LINXU_CHARACTERS to the directory containing r11/cast.js')
const T=await import(pathToFileURL(path.join(cast,'r8/three.js')))
const {build}=await import(pathToFileURL(path.join(cast,'r11/cast.js')))
T.TextureLoader.prototype.load=function(url,done){const tex=new T.Texture();if(done)queueMicrotask(()=>done(tex));return tex}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
const actor=build({id:0,detail:'full'})
await actor.ready
// Lin Xu's idle uses the articulated pocket grip and palm-dependent
// pocket morph. Keep both when sampling his planted lower-body stance.
actor.pose(0,'idle')
const arms=[],bags=[]
for(const arm of actor.arms)arm.upper.traverse(o=>{
  if(o.isBone)arms.push([o,o.position.clone(),o.quaternion.clone()])
})
actor.root.traverse(o=>{
  if(o.name.startsWith('Tailored lower · pocket'))bags.push([o,o.morphTargetInfluences[0]])
})
actor.pose(0,'watch')
for(const [o,pos,rot] of arms){o.position.copy(pos);o.quaternion.copy(rot)}
for(const [o,load] of bags)o.morphTargetInfluences[0]=load
// Ease the rear elbow into the static sleeve. Both bones share the
// same displacement field. The wrist, palms, bracelet and grip stay put.
const easeElbow=p=>{
 const y=p.y
 if(y>0&&y<478)p.z+=31*Math.pow(Math.sin(Math.PI*y/478),1.26)
 return p
}
actor.torso.rotation.set(0,0,0)
actor.root.updateMatrixWorld(true)
const inv=actor.torso.matrixWorld.clone().invert(), out=path.join(root,'data18')
fs.mkdirSync(out,{recursive:true})
const local=o=>{
 const p=new T.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv).multiplyScalar(1000)
 return (o.name.endsWith('ForeArm')?easeElbow(p):p).toArray()
}
const rows=[],pieces=[]
let bytes=0
function store(a){
 const result=[bytes,a.length];bytes+=a.byteLength
 pieces.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength));return result
}
actor.root.traverse(o=>{
 if(!o.isMesh|| !/素体 · 肩腕掌指|^Tailored lower|^手链 · /.test(o.name))return
 const g=o.geometry,at=g.attributes,m=inv.clone().multiply(o.matrixWorld)
 const fields={},p=new T.Vector3(),xyz=new Float32Array(at.position.count*3)
 o.skeleton?.update()
 for(let i=0;i<at.position.count;i++){
   o.getVertexPosition(i,p).applyMatrix4(m).multiplyScalar(1000)
   if(o.name.includes('肩腕'))easeElbow(p)
   p.toArray(xyz,i*3)
 }
 for(const [name,a] of Object.entries({p:xyz,bind:at.position.array,col:at.color?.array,uv:at.uv?.array,ix:g.index.array})){
    if(a)fields[name]=store(new Float32Array(a))
 }
 rows.push({name:o.name,fields})
})
if(rows.length!==11)throw Error('Incomplete Lin Xu parts')
const joints={}
for(const leg of actor.legs)for(const node of [leg.upper,leg.shin,leg.foot])joints[node.name]=local(node)
for(const arm of actor.arms)for(const node of [arm.upper,arm.fore,arm.hand])joints[node.name]=local(node)
fs.writeFileSync(path.join(out,'lower-source.bin'),Buffer.concat(pieces))
fs.writeFileSync(path.join(out,'lower-source.json'),JSON.stringify({rows,joints,height:actor.height*1000,head:local(actor.head)}))
console.log(joints)
actor.dispose()
