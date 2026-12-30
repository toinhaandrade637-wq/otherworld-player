import {performer} from '../r8/ensemble.js'
export function verify(){
const report=[]
for(let ep=0;ep<3;ep++)for(let id=0;id<(ep?6:8);id++){
 const r=performer(id,ep)
 const seen=new Set()
 for (const arm of r.arms){
  const m=arm.upper.children.find(n=>n.armBinding)
  const {indices,weights,chains}=m.armBinding
  const n=m.geometry.attributes.position.count,faces=m.geometry.index.array
  if(chains.length!==17||seen.has(m))throw Error("arm rig")
  seen.add(m)
  const edges=new Set()
  for(let i=0;i<n;i++){
   const w=weights.slice(4*i,4*i+4).reduce((x,y)=>x+y,0)
   if(Math.abs(w-1)>1e-6)throw Error("weight "+w)
  }
  for(let i=0;i<faces.length;i++){
   const a=faces[i],b=faces[i%3===2?i-2:i+1]
   if(a===b||edges.has(a*n+b))throw Error("invalid edge")
   edges.add(a*n+b)
  }
  for(let edge of edges)if(!edges.has((edge%n)*n+Math.floor(edge/n)))throw Error("unpaired edge")
  if(n-edges.size/2+faces.length/3!==2)throw Error("topology")
 }
 const start=r.arms.map(arm=>arm.upper.children.find(n=>n.armBinding).geometry.attributes.position)
 r.pose(.33,'idle')
 const reference=start.map(v=>v.array.slice())
 for(const a of ['walk','point','watch','grip','idle']){
  r.pose(.33,a)
  for(const v of start)if(!v.array.every(Number.isFinite))throw Error('nonfinite '+id+' '+a)
 }
 for(const [k,v] of start.entries())if(v.array.some((p,i)=>Math.abs(p-reference[k][i])>.000001))throw Error('unstable '+id+' '+ep)
 const tests={}
 function measure(n){
  let y=Infinity
  n.traverse(o=>{if(!o.isMesh)return
   const a=o.geometry.attributes.position.array,m=o.matrixWorld.elements
   for(let j=0;j<a.length;j+=3){
    const v=m[1]*a[j]+m[5]*a[j+1]+m[9]*a[j+2]+m[13]
    y=Math.min(y,v)
   }
  });return y
 }
 for(const a of ['idle','walk']){
  let high=-1,low=1,both=0
  for(let j=0;j<97;j++){
   const t=j/(a==='idle'?16:60);r.pose(t,a);r.root.updateMatrixWorld(true)
   const yy=r.legs.map(l=>measure(l.foot)),minimum=Math.min(...yy)
   const current=a==='idle'?Math.max(...yy):minimum
   high=Math.max(current,high);low=Math.min(low,minimum)
   if(current>.001)both++
  }
  tests[a]=[low,high,both].map(x=>+(x*1000).toFixed(3))
 }
 for(const b of Object.values(tests))if(b.some(k=>Math.abs(k)>.1))throw Error("foot "+JSON.stringify(tests))
 r.dispose()
 report.push({ep,id,tests})
 console.log(''+ep+id,JSON.stringify(tests))
}

return report
}
