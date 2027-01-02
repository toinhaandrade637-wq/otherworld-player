// Material generation for Lin Xu. Independent periodic height field in skin
// coordinates. Each valley has corresponding slopes, cavity and ridge data.
// Informed by hidoba/claudia.actor 1c082d5, studio/pack.py and skin.wgsl.
// Requires no external skin maps. The tile is about 9 mm at the cheek.
const size=1024, count=size*size, mask=size-1
const {exp,abs,sqrt,max,min,floor,round}=Math
const byte=x=>max(0,min(255,round(x)))
const ease=t=>t*t*(3-2*t)
function bake(){
 let seed=0x4fa15da1
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const field=k=>{
   let table=Float32Array.from({length:k*k},()=>rand()*2-1)
   return (x,y)=>{
     x*=k/size;y*=k/size
     let i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j)
     let a=i&(k-1),b=i+1&(k-1),c=(j&(k-1))*k,d=(j+1&(k-1))*k
     return (1-v)*((1-u)*table[a+c]+u*table[b+c])+v*((1-u)*table[a+d]+u*table[b+d])
   }
 }
 // The stratum corneum breaks into plates separated by curved furrows,
 // stretched preferentially along local skin tension lines.
 const e=field(8),f=field(16),g=field(32),h=field(64),j=field(128),k=field(256)
 const H=new Float32Array(count)
 const bell=x=>exp(-x*x)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const X=x+12*e(x,y)+4*f(y,x)+1.6*h(x,y)
   const Y=y+10*f(x,y)+2.4*g(x+128,y)+1.5*j(x,y)
   const a=g(X,Y),b=g(Y+86,-X+49),c=h(X,Y),d=j(X-13,Y)
   const fold=bell((a+.13*c)*4.8)*(.68+.34*b)+.72*bell((b+.11*d)*5.1)*(.72-.36*a)
   H[y*size+x]=.31*c+.066*d+.036*k(X,Y)+.28*a+.22*b-.53*fold
 }
 for(let t=0;t<830;t++){
   let x=rand()*size,y=rand()*size,r=2.45+rand()*5.0,aspect=.66+.73*rand(),tilt=(rand()-.5)*.74
   const amp=.36+rand()*.54
   for(let v=floor(y-2*r);v<y+2*r;v++)for(let u=floor(x-2*r);u<x+2*r;u++){
     const a=(u-x+tilt*(v-y))/r,b=aspect*(v-y)/r,q=a*a+b*b
     H[(u&mask)+(v&mask)*size]+=amp*(.15*bell((q-1.21)*2.3)-exp(-2.1*q))
   }
 }
 const layer=[0,1,2,3].map(()=>new Float32Array(count))
 let sum=0
 const at=(x,y)=>H[(x&mask)+(y&mask)*size]
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=x+y*size
   const dx=layer[0][i]=.5*(at(x-1,y)-at(x+1,y))
   const dy=layer[1][i]=.5*(at(x,y+1)-at(x,y-1))
   sum+=dx*dx+dy*dy
   let curve=0
   for(const r of [3,6,11])curve+=.25*(at(x-r,y)+at(x+r,y)+at(x,y-r)+at(x,y+r))-H[i]
   layer[2][i]=max(0,curve)
   layer[3][i]=max(0,-curve)
 }
 const gain=25/sqrt(sum/(2*count))
 return layer.map((a,id)=>{
   const data=Buffer.alloc(count)
   for(let i=0;i<count;i++) data[i]=id<2?byte(128+gain*a[i]):byte((id===2?348:245)*a[i])
   return data
 })
}
module.exports={bake,size}
