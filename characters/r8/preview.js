// Software preview only. Install once on a fresh performer, before tissue()
// captures the skin. The export and full-detail construction paths remain
// independent. No changes to bone transforms, materials or animation clips.
import * as T from './three.js'

const prepared=new WeakSet()
const locks=/^(Locks|Lengths|Filaments|Flyaways|Edges|Wisps|底层发束|表层发束|碎发)$/
const {abs,round,min,max}=Math

function sample(n,step){
 const a=[]
 for(let i=0;i<n;) {a.push(i);i+=typeof step==='function'?step(i):step}
 a.push(n)
 return a
}
function install(mesh,ids,indices){
 const src=mesh.geometry,g=new T.BufferGeometry()
 for(const [name,attr] of Object.entries(src.attributes)){
  const n=attr.itemSize,a=new attr.array.constructor(n*ids.length)
  for(let j=0;j<ids.length;j++)for(let k=0;k<n;k++)a[j*n+k]=attr.array[n*ids[j]+k]
  g.setAttribute(name,new T.BufferAttribute(a,n,attr.normalized))
 }
 g.setIndex(indices)
 g.computeBoundingSphere()
 mesh.geometry=g
 src.dispose()
}
function grid(o,w,h,xStep,yStep,scalp=false){
 const src=o.geometry
 if(src.attributes.position.count!==(w+1)*(h+1))return
 const xs=sample(w,xStep),ys=sample(h,yStep),pitch=xs.length
 const ids=[],indices=[]
 for(const y of ys)for(const x of xs){
  const i=ids.length
  ids.push(y*(w+1)+x)
  if(y&&x)indices.push(i-pitch-1,i-pitch,i-1,i-1,i-pitch,i)
 }
 if((src.index.getX(0)!==0)!==scalp)indices.reverse()
 install(o,ids,indices)
 return ids
}
function skin(o,head,id){
 const w=id===0?344:304,h=id===0?292:272
 const uv=o.geometry.attributes.uv
 // Keep fine samples across the eyes. Give the lips and the malar area
 // intermediate density. The rear cranium is concealed by the scalp.
 // A 7-column step spanned up to 26 mm on the cheek in three-quarter
 // view. Respect the nonuniform angular spacing at the temples and jaw.
 function faceStep(i){
  const t=abs((i+1)*2/w-1)
  return t<.50?2:t<.83?1:t<.9?2:5
 }
 const row=j=>j<17||abs(j-h*.54)<11||abs(j-h*.235)<h*.079||abs(j-h*.36)<h*.036?1:j<h*.59?2:6
 const ids=grid(o,w,h,faceStep,row)
 if(!ids)return 0
 const {uv:target,position:p}=o.geometry.attributes
 const pairs=[]
 for(let i=0;i<ids.length;i++){
  if(p.getZ(i)>45&&abs(p.getY(i))<9&&abs(abs(p.getX(i))-32)<19)pairs.push(i,ids[i])
 }
 target.setUsage(T.DynamicDrawUsage)
 const previous=head.userData.lidFit
 head.userData.lidFit=()=>{
  previous?.()
  for(let i=0;i<pairs.length;i+=2){
   const k=pairs[i+1]
   target.setXY(pairs[i],uv.getX(k),uv.getY(k))
  }
  target.needsUpdate=true
 }
 // Preserve the established hair budget when increasing cheek detail.
 const oldColumns=sample(w,i=>abs(i-w*.5)<60?2:7).length
 const oldTriangles=2*(oldColumns-1)*(sample(h,row).length-1)
 return max(0,o.geometry.index.count/3-oldTriangles)
}
// Keep each alpha strand distinct. Its two ends, cross section, atlas cells
// and comb direction are invariant. Distribute rounding across strands to
// avoid dropping fine flyaways or creating periodic gaps in the fringe.
function strands(o,ratio){
 if(ratio>=1)return
 if(o.userData.silkLOD)return o.userData.silkLOD(o,ratio,install)
 const ix=o.geometry.index.array,ids=[],indices=[]
 let carry=0
 for(let i=0;i<ix.length;){
  const base=ix[i],span=ix[i+1]-base
  if(span<2||span>200)return
  const stride=6*(span-1)
  let rows=0
  do{rows++;i+=stride}while(i<ix.length&&ix[i]===base+rows*span&&ix[i+1]-ix[i]===span)
  if(i>ix.length)return
  const keep=max(1,min(rows,round(rows*ratio+carry)))
  carry=rows*ratio+carry-keep
  for(let j=0;j<=keep;j++){
   const a=base+round(rows*j/keep)*span
   for(let x=0;x<span;x++){
    const k=ids.length
    ids.push(a+x)
    if(x&&j)indices.push(k-span-1,k-1,k,k-span-1,k,k-span)
   }
  }
 }
 install(o,ids,indices)
}

export function preview(actor){
 const {head,c}=actor
 if(prepared.has(head))return actor
 const fibres=[]
 let fixed=0,available=0,extraSkin=0
 head.traverse(o=>{
  if(!o.isMesh)return
  if(o.name.includes('骨相'))extraSkin+=skin(o,head,c.id)
  else if(o.name==='耳廓')grid(o,78,49,2,3)
  else if(o.name==='Hairline'||o.name==='枕骨与鬓角')grid(o,c.id===0?150:148,23,2,2,true)
  else if(locks.test(o.name)&&o.geometry.index){
   fibres.push(o);available+=o.geometry.index.count/3
   return
  }
  fixed+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
 })
 const ratio=min(1,max(.255,((c.id===1||c.id===3||c.id===4?122000:85000)+extraSkin-fixed)/max(1,available)))
 for(const o of fibres)strands(o,ratio)
 prepared.add(head)
 return actor
}
