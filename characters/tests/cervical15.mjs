import {readFile} from 'node:fs/promises'
import * as T from '../r8/three.js'
import {build} from '../r11/cast.js'
T.TextureLoader.prototype.load=function(url,done){let tex=new T.Texture();queueMicrotask(()=>done(tex));return tex}
globalThis.fetch=async url=>new Response(await readFile(url))
for(let id of [5,0,1,2,3,4,6,7])for(const detail of ['full','preview']){
 const actor=build({id,detail});await actor.ready
 const a=actor.root.getObjectByName('Face_'+id)
 let b;actor.root.traverse(n=>{if(n.name.startsWith('颈肩'))b=n})
 const ring=[],dim=detail==='full'?220:110
 for(let j=0;j<a.geometry.attributes.position.count;j++)if(a.geometry.attributes.skinWeight.getX(j)>.9999999)ring.push(j)
 let worst=0
 for(const [time,name] of [[0,'idle'],[.38,'walk'],[1.28,'point'],[2.4,'watch'],[3.61,'grip']]){
  actor.pose(time,name);actor.root.updateMatrixWorld(true)
  const arr=[]
  for(let j=b.geometry.attributes.position.count-dim-1;j<b.geometry.attributes.position.count;j++)arr.push(b.getVertexPosition(j,new T.Vector3()).applyMatrix4(b.matrixWorld))
  for(let k of ring){
   const point=a.getVertexPosition(k,new T.Vector3()).applyMatrix4(a.matrixWorld)
   worst=Math.max(worst,Math.min(...arr.map(j=>j.distanceTo(point))))
  }
 }
 console.log(id,detail,ring.length,worst*1e3)
 if(worst>.000005||ring.length<dim)process.exitCode=1
 actor.dispose()
}
