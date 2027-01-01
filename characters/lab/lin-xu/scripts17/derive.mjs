// Lin Xu alone. Read the project's bind pose, without any viewer or plate.
import * as T from '../../../r8/three.js'
import {build} from '../../../r11/cast.js'
import fs from 'node:fs'
T.TextureLoader.prototype.load=function(url,done){const tex=new T.Texture();queueMicrotask(()=>done(tex));return tex}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
const a=build({id:0,detail:'full'})
await a.ready
const list=[]
a.root.traverse(o=>{
 if(!o.isMesh)return
 const g=o.geometry,at=g.attributes
 const fields={}
 const name=o.name
 const isHead=name==='Face_0'
 console.log(name,at.position.count,o.parent.name,o.material.name,o.position.toArray().map(x=>x.toFixed(2)).join('/'))
 if(!(isHead||o.parent===a.torso||name==='Brow fibres'||name==='Cilia'))return
 const arrays={p:at.position,n:at.normal,uv:at.uv,col:at.color,w:at.skinWeight,b:g.morphAttributes.position?.[0],s:g.morphAttributes.position?.[1],ix:g.index}
 for(const [k,attr] of Object.entries(arrays)){
  if(!attr)continue
  const code='part'+list.length+'-'+k
  const data=new Float32Array(attr.array)
  fs.writeFileSync('data17/'+code,Buffer.from(data.buffer))
  fields[k]=[code,attr.itemSize]
 }
 list.push({name,fields,color:o.material.color?.getHex(),matrix:o.matrix.toArray()})
})
fs.writeFileSync('data17/parts.json',JSON.stringify(list))
