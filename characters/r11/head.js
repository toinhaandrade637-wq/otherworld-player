// GNM v4 fitted profiles. Mesh data is in millimetres relative to the ear axis.
import * as T from '../r8/three.js'
import {addCorneas} from './cornea.js'
import {makeDermis} from './dermis.js'
import {addCilia} from './cilia.js'
import {groom} from './groom.js'
const {sin,cos,abs,min,max,exp,PI,sqrt}=Math
const V=(...p)=>new T.Vector3(...p),C=t=>max(0,min(1,t)),G=(x,w)=>exp(-x*x/w/w)
function mesh(g,name,geo,mat){
 const o=new T.Mesh(geo,mat);o.name=name;g.add(o);return o
}
async function dataFile(name){
 const response=await fetch(new URL(name,import.meta.url))
 if(!response.ok)throw Error('缺少头部数据 '+name)
 return new Response(response.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
}
let shared
// Portrait corrections in cranial mm, sampled in the neutral mesh before
// subdivision. Do not translate a whole eye, attachment, or neck seam.
//    cheek, gonion, chin drop, chin depth, nasal bridge, tip depth, alar,
//    lip height, lip depth, corner, brow shelf, outer canthus, lid exposure
const proportions=[
 null,
 [ 1.75, 1.04, 3.30, 2.85,-.76,-.93,-.58,-1.43, 1.41, 1.75,-.38, .12, .58], // Zhou
 [-1.86,-2.24,-1.58, 1.71,-.61,-.55,-.82, -.75, 1.82,-.71,-.70, .78, .42], // Cheng
 [-1.71,-2.75, 1.41, 1.78, .61,-.67,-.74,-1.85, 1.37,-.16, .34, .31,-.13], // Chen
 [ -.75, 1.27, 4.04, 2.13,-.39, .36, .76,-1.13,  .61, .51, .86,-.49,-.22], // A Ye
 [ 1.45, 2.46,-4.78, 1.28,1.36,-.72, .64, -.82,  .57,-.35,1.24, .12, .36], // Ji
 [-1.12,-1.03, 3.41, 1.76,1.27, .56,-.61,-2.01, 1.32,-.28, .62, .36, .46], // Xu
 [  .32, 2.69,-2.16, 1.78, .77,-1.56, .38, -.52, 1.58,-.78,1.54, .27, .35]  // Lin, elder
]
// Cubic Hermite interpolation with shared first derivatives in mm.
function hermite(t,l,r,a,b,da,db){
 const u=C((t-l)/(r-l)),v=1-u
 return (1+2*u)*v*v*a+(1+2*v)*u*u*b+u*v*(r-l)*(v*da-u*db)
}
// Below the gonion keep the back and sides of the neck on a continuous
// taper. The photos constrain its width at the collar, not at the hyoid.
// Each fitted profile has its own collar height in this millimetre space.
function lowerProfile(id,[p,,,tint,,outside],scale){
 const s=T.MathUtils.smoothstep,slim=id===1||id===2||id===6
 const base=-118/scale
 for(let k=0;k<p.length;k+=3){
  const x=p[k],y=p[k+1],z=p[k+2],a=abs(x)
  if(!outside[k/3]||y<base+.02||y>-23)continue
  const end=s(y,base,base+17),neck=s(-y,26,58)*end
  const under=G(z-(slim?20:26),12)*G(x,26)*neck
  // Open the angle under the jaw. Facial tissue rolls down and back
  // towards the throat instead of ending on a horizontal ledge.
  const hyoid=G(y+[0,73,70,80,82,77,71,77][id],11)*under
  p[k+2]+=[0,4.1,5.3,3.6,3.1,3.64,5.4,3.85][id]*hyoid
  p[k+1]-=[0,2.1,3.2,2.5,1.8,7.1,4.6,5.8][id]*hyoid*(id===5?G(z-26,9):1)
  if(id===5||id===7){
   // The oblique coordinate u is monotone around the corner of the
   // throat, where a simple height field would be multivalued.
   const lift=G(x,36)*s(-y,55,86)*s(z,27,48)
   p[k+1]+=lift*(id===5?3.08:3.06)
   p[k+2]+=G(x,23)*G(y+76,12)*s(z,45,66)*(id===5?2.29:-.81)
   p[k]-=Math.sign(x)*1.24*G(y+55,15)*s(a,25,46)*G(z-12,30)
   if(a<34&&y<-48&&z>5){
    const H=(id===5?89.35:87.16)-x*x*.0146
    const throat=(id===5?30.3:30.7)-x*x*.0135
    const chin=(id===5?52.5:56.6)-x*x*.0124
    const u=p[k+2]+.68*(p[k+1]+H)
    const A=throat-4.9,B=throat+8.4
    const t=u<A?(u-A)*1.54-7.2:u<B?hermite(u,A,B,-7.2,1.55,1.54,-.032)
     :u<chin?hermite(u,B,chin,1.55,0,-.032,0)
     :hermite(u,chin,chin+20,0,id===5?5.5:5.95,0,.57)
    const w=s(-y,49,69)*(1-s(a,16,34))*s(y,base,base+13)*
     (1-s(u,chin+7,chin+20))*s(z,5,18)
    const delta=(t-H-p[k+1])*w
    p[k+1]+=delta
    p[k+2]-=.68*delta
   }
  }
  if(!neck)continue
  // Fill the hollow between sternomastoid and nape. Preserve the last
  // several rows at the clavicle, with a zero slope at the shared edge.
  if(slim){
   // Interpolate the cervical sections themselves, removing the
   // pinched row across the sternomastoid in the fitted source mesh.
   const r=53/scale,y0=base+24
   const rx=y<y0?hermite(y,base,y0,r,.89*r,0,0):hermite(y,y0,-31,.89*r,1.13*r,0,.41)
   const shape=s(y,base,y0),center=-14/scale-2.2*shape
   const rz=(z>center?48:60)*(1-shape)/scale+(54/scale-.9)*shape
   const rho=Math.hypot(x/rx,(z-center)/rz)
   const mask=.98*s(-y,28,63)*s(y,base,base+2)*(1-s(z,-1,25))
   const bias=(1/max(.19,rho)-1)*mask
   p[k]+=bias*x
   p[k+2]+=bias*(z-center)
  }else{
   const band=G(y-(base+18),21)*s(y,base,base+18)
   const side=G(z+12,38)*s(a,6,29)*band
   p[k]+=Math.sign(x)*side*[0,0,0,2.8,2.1,2.47,0,2.12][id]
   p[k+2]-=G(z+57,22)*band*1.81
  }
  // The old baked occlusion was measured inside the displaced fold.
  const fill=(slim?.96:.72)*neck*(1.-s(z,16,48))
  for(let j=0;j<3;j++)tint[k+j]+=fill*(1-tint[k+j])
 }
}
function individualize(id,fields){
 const shape=proportions[id]
 if(!shape)return
 const [malar,jaw,drop,chin,bridge,nose,ala,mouth,lip,corner,brow,tilt,lid]=shape
 const [p,blink]=fields, s=T.MathUtils.smoothstep
 for(let k=0;k<p.length;k+=3){
  const x=p[k],y=p[k+1],z=p[k+2],a=abs(x),side=Math.sign(x)
  const head=s(y,-96,-71),front=s(z,16,49)*head
  if(y< -96 || z< -34 || y>67)continue
  const mandible=G(y+44,25)*s(a,16,47)*s(z,-34,10)*head
  const chinAxis=G(y+69,23)*G(x,28)*s(z,31,56)*head
  const cheek=G(y+2,17)*G(a-49,14)*s(z,0,40)
  const pillar=G(x,6.6)*G(y-9,16)*front
  const tip=G(x,9.5)*G(y+16,8)*front
  const wing=G(y+21,8)*G(a-14,5)*front
  const cup=G(y+42,12)*G(x,21)*front
  const commissure=G(y+43,8)*G(a-19,8)*front
  const arch=G(y-37,7)*G(a-31,19)*front
  p[k]+=side*(malar*cheek+jaw*mandible+ala*wing)
  p[k+1]+=-drop*chinAxis+.31*malar*cheek+mouth*cup+corner*commissure
  p[k+2]+=chin*chinAxis+.43*malar*cheek+bridge*pillar+nose*tip+
     lip*cup+brow*arch-.66*commissure-.52*G(x,3.1)*G(y+31,5.1)*front
  if(id===1){
   // Malar fat rises into a smiling lower lid and forms a short dimple.
   p[k]+=.92*side*commissure
   p[k+2]+=1.55*G(a-33,15)*G(y+9,16)*front-1.06*G(a-25,5)*G(y+38,6)*front
  }
  if(id===2)p[k+2]+=.96*G(x,11)*G(y+49,4)*front
  if(id===3)p[k+2]-=.87*G(a-37,11)*G(y+26,12)*front
  if(id===4)p[k]-=1.49*G(y+14,11)*G(x-2,10)*front
  if(id===5)p[k+2]-=1.42*G(a-41,12)*G(y+29,17)*front
  if(id===6)p[k+2]+=.81*G(x,4)*G(y+1,12)*front
  if(id===7)p[k+2]+=1.37*G(x,14)*G(y+53,9)*front
  // Rest exposure tapers at the corners. Its inverse is baked into
  // the closure delta so the two rims still meet on a full blink.
  const rim=G(a-31,8.8)*G(y-20,7.3)*s(z,51,62)
  const open=lid*rim*Math.tanh((y-18.7)/2.45)
  p[k+1]+=open+tilt*G(a-43,6.4)*G(y-18,9)*s(z,48,58)
  blink[k+1]-=open
 }
}
function readGeometry(c,base,features){
 const [count,n,unique,version]=new Uint32Array(base,0,4)
 const params=new Float32Array(features,0,8)
 if(version!==13||params[7]!==version||unique!==12466||count!==12608||n!==74460||
  features.byteLength!==32+unique*22||base.byteLength!==16+count*6+n*2)throw Error('头部数据版本不一致')
 const ids=new Uint16Array(base,16,count),uv=new Uint16Array(base,16+count*2,count*2)
 const src=new Int16Array(features,32,9*unique),colors=new Uint8Array(features,32+18*unique,unique*3),ao=new Uint8Array(features,32+21*unique)
 let ix=Array.from(new Uint16Array(base,16+count*6,n))
 const fields=[[],[],[],[],[],[]]
 for(let k=0;k<count;k++){
  const o=ids[k]*3
  for(let j=0;j<3;j++){
   for(let m=0;m<3;m++)fields[m].push(src[o+j+unique*3*m]*.01)
   fields[3].push(colors[o+j]/255*ao[ids[k]]/255)
  }
  fields[5].push(colors[o+1]===255?1:0)
  fields[4].push(uv[k*2]/65535,uv[k*2+1]/65535)
 }
 individualize(c.id,fields)
 if(c.id)lowerProfile(c.id,fields,headScale[c.id])
 if(c.detail==='full'){
  // Four children per triangle, preserving the artist's UV seams and eye indices.
  const edges=new Map(),next=[],opposite=new Map()
  const split=(a,b,d)=>{
   const key=min(a,b)*65536+max(a,b),old=edges.get(key)
   if(old!==undefined){
    for(let k=0;k<3;k++){
     const f=fields[k]
     for(let j=0;j<3;j++)f[old*3+j]+=(f[d*3+j]+f[opposite.get(old)*3+j]-2*f[old*3+j])*.106
    }
    return old
   }
   const mid=fields[0].length/3;edges.set(key,mid);opposite.set(mid,d)
   for(let k=0;k<6;k++){
    const M=k===5?1:k===4?2:3,f=fields[k]
    for(let j=0;j<M;j++){
     const avg=(f[a*M+j]+f[b*M+j])*.5
     f.push(avg)
    }
   }
   return mid
  }
  for(let j=0;j<n;j+=3){
   const a=ix[j],b=ix[j+1],d=ix[j+2]
   const e=split(a,b,d),f=split(b,d,a),h=split(d,a,b)
   next.push(a,e,h,e,b,f,h,f,d,e,f,h)
  }
  ix=next
 }
 const geo=new T.BufferGeometry()
 for(const [name,i] of [['position',0],['color',3],['uv',4]])
  geo.setAttribute(name,new T.Float32BufferAttribute(fields[i],i===4?2:3))
 geo.userData.exterior=Uint8Array.from(fields[5]);geo.setIndex(ix);geo.computeVertexNormals()
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=[1,2].map((k,j)=>{
  const a=new T.Float32BufferAttribute(fields[k],3)
  a.name=j?'smile':'blink';return a
 })
 // Animate the vertex normals alongside the lids and cheeks in WebGL.
 const shape=new T.BufferGeometry()
 shape.setIndex(geo.index)
 geo.morphAttributes.normal=geo.morphAttributes.position.map(a=>{
  const p=geo.attributes.position.clone()
  for(let i=0;i<p.array.length;i++)p.array[i]+=a.array[i]
  shape.setAttribute('position',p);shape.computeVertexNormals()
  const normal=shape.attributes.normal.clone()
  for(let i=0;i<normal.array.length;i++)normal.array[i]-=geo.attributes.normal.array[i]
  return normal
 })
 return {geo,centers:[Array.from(params.slice(0,3)),Array.from(params.slice(3,6))],scale:params[6]}
}
// Project each follicle onto the fitted supraorbital surface. Individual
// arches are in head-local mm, with denser roots and tapered lateral ends.
function brows(c,parent,face){
 const [start,span,base,rise,tail,thick,tone,peak,density,asym]=[
  [12,39,33.85,1.27,1.42,6.8,0x41312b,.64,502,.49],
  [14,36,35.5,2.95,-.80,6.1,0x5b3934,.65,391,.72],
  [12,35,33.6,1.47,1.76,5.5,0x473332,.61,407,.57],
  [12,38,33.5,1.37,2.07,7.6,0x392f2b,.71,465,.78],
  [11,41,35.4,1.94,-1.15,7.5,0x43302b,.60,472,-.41],
  [10,42,33.6,3.54,1.04,8.2,0x42332e,.71,523,.97],
  [13,36,36.4,3.87,-.87,6.35,0x49332f,.66,410,-.54],
  [11,42,35.32,2.47,.42,8.5,0x3b302b,.66,551,-.74]
 ][c.id]
 const g=face.geometry,v=g.attributes.position,p=[],colors=[],index=[]
 // The fitted supraorbital rim anchors both height and curvature.
 const rim=[1549,961,1542,1446,1508].map((a,i)=>v.getY(a)-[41.4,41,40,37.5,30][i])
 const patches=[]
 for(let i=0;i<g.index.count;i+=3){
  const [a,b,d]=[0,1,2].map(k=>V().fromBufferAttribute(v,g.index.getX(i+k)))
  if(Math.max(a.y,b.y,d.y)<25||Math.min(a.y,b.y,d.y)>49||a.z<22)continue
  const A=b.sub(a),B=d.sub(a),det=A.x*B.y-B.x*A.y
  if(det>1e-4)patches.push([a,A,B,det])
 }
 function height(x,y){
  for(const [a,A,B,det] of patches){
   const u=((x-a.x)*B.y-(y-a.y)*B.x)/det
   const t=((y-a.y)*A.x-(x-a.x)*A.y)/det
   if(u>=-.0001&&t>=-.0001&&u+t<=1.0001)return a.z+u*A.z+t*B.z
  }
 }
 let seed=c.id+9975
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const count=Math.ceil(density*(c.detail==='preview'?.64:1))
 const skin=new T.Color(c.skin??0xd5a995)
 const smooth=T.MathUtils.smoothstep
 // The inner follicles grow upwards. Above the pupil they flatten into
 // overlapping fans, then follow the orbital rim down towards the temple.
 for(const side of [-1,1])for(let j=0;j<count;j++){
  const u=(j+.95*rnd())/count
  const r=(rnd()+rnd()*.28)/1.28,flow=smooth(u,.04,.45)
  const tip=smooth(u,peak-.04,1)
  const s=start+span*u+side*asym*.42
  const t=(r-.5)*thick*(.76+.24*sin(PI*u)-.34*tip)
  const arch=u<peak?u/peak:(1-u)/(1-peak)
  const k=Math.min(3,Math.floor(u*4)),correction=rim[k]+(rim[k+1]-rim[k])*(u*4-k)
  const y=base-1.1+correction*.65+tail*u+rise*arch*(1.43-.43*arch)+t+side*asym*(.4+.6*arch)
  // The short interruption in Ji Heng's left brow follows the scar.
  if(c.id===5&&side>0&&abs(s-34+(y-37)*.92)<1.55)continue
  const depth=smooth(u,0,.15)*(1-.69*tip)
  const col=new T.Color(tone).multiplyScalar(.72+rnd()*.67)
  const strand=[],dx=(2.6+2.4*rnd())*(.22+.9*flow)*(1-.36*tip)
  const dy=(1-flow)*(2.5+1.75*rnd())+.55-2.35*tip+(.46-r)*3.22+.75*(rnd()-.5)
  for(let n=0;n<=4;n++){
   const f=n/4,X=side*(s+f*dx),Y=y+f*dy+sin(PI*f)*(.31+.22*(1-flow))
   const z=height(X,Y)
   if(z===undefined)break
   strand.push([X,Y,z+.065+sin(PI*f)*.24+f*.15])
  }
  if(strand.length<4)continue
  for(let k=0;k<strand.length;k++){
   const [x,h,z]=strand[k],o=p.length/3,f=k/4
   // Widen subpixel shafts and store their integrated coverage instead
   // of rasterizing the brow as a screen of binary dark fragments.
   const taper=1-.91*f**1.45
   const radius=(.062+.018*r)*taper*(.55+.45*depth)
   const w=.136+.071*taper
   const coverage=Math.min(.61,radius/w*(c.detail==='preview'?1.46:1.09))
   const d=Math.hypot(dx,dy),xx=side*w*dy/d,yy=w*dx/d
   p.push(x+xx,h-yy,z,x-xx,h+yy,z)
   const color=col.clone().lerp(skin,.11*(1-depth)+.13*f*f).toArray()
   colors.push(...color,coverage,...color,coverage)
   if(k)index.push(o-2,o-1,o,o,o-1,o+1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 geo.setIndex(index);geo.computeVertexNormals()
 const brow=mesh(parent,'Brow fibres',geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.82,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}))
 brow.userData.follicles=true
 brow.userData.sparseRoots=true
}

// Fit Ji Heng's adhesive strip to the actual cheek, in the same coordinate
// system and with the same morph basis. Every sample follows one triangle.
function dressing(parent,face){
 const g=face.geometry,rest=g.attributes.position,basis=g.morphAttributes.position
 const triangles=[]
 for(let k=0;k<g.index.count;k+=3){
  const ids=[0,1,2].map(i=>g.index.getX(k+i))
  const [a,b,c]=ids.map(i=>V().fromBufferAttribute(rest,i))
  if(a.x<14||a.x>66||a.y>25||a.y< -15||a.z<24)continue
  const u=b.sub(a),v=c.sub(a),d=u.x*v.y-u.y*v.x
  if(d>1e-4)triangles.push({a,u,v,d,ids})
 }
 const surface=(x,y)=>{
  for(const {a,u,v,d,ids} of triangles){
   const j=((x-a.x)*v.y-(y-a.y)*v.x)/d,k=((y-a.y)*u.x-(x-a.x)*u.y)/d
   if(j<-.00001||k<-.00001||j+k>1.00001)continue
   return [rest,...basis].map(arr=>ids.reduce((p,idx,n)=>p.addScaledVector(V().fromBufferAttribute(arr,idx),[1-j-k,j,k][n]),V()))
  }
  throw Error('敷贴超出颊部')
 }
 const n=36,m=14,fields=[[],[],[]],colors=[],idx=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const v=(j/m-.5)*10,s=max(0,abs(v)-2.8)
  const u=(i/n*2-1)*(10.5+sqrt(2.2*2.2-s*s))
  const q=surface(41+u*.913-v*.406,3.8+u*.406+v*.913)
  const pad=C((6.2-abs(u))*1.5)*C((3.7-abs(v))*1.5)
  q[0].z+=.48+pad*.32
  q.forEach((p,l)=>fields[l].push(...p.toArray()))
  const pigment=new T.Color(0xb58970).lerp(new T.Color(0xe0b999),pad)
  colors.push(...pigment.multiplyScalar(.99+.042*sin(i*27.4+j*85)).toArray())
  const d=i+j*(n+1)
  if(i&&j)idx.push(d-n-2,d-n-1,d,d-n-2,d,d-1)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(fields[0],3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals();geo.morphTargetsRelative=true
 geo.morphAttributes.position=fields.slice(1).map((a,k)=>{
  const v=new T.Float32BufferAttribute(a,3);v.name=k?'smile':'blink';return v
 })
 const strip=mesh(parent,'Cheek dressing',geo,new T.MeshStandardMaterial({roughness:.73,vertexColors:true}))
 strip.morphTargetInfluences=face.morphTargetInfluences
}
// Rim, lens and hinge share the same wrapped rectangle. The old planar
// shape used a separate mirrored transform and left a slit at one corner.
function glasses(parent,face){
 const nickel=new T.MeshStandardMaterial({color:0xe3dcd5,metalness:.79,roughness:.23})
 const hinge=new T.MeshStandardMaterial({color:0xb4b4af,metalness:.82,roughness:.33})
 const acetate=new T.MeshPhysicalMaterial({color:0x393638,roughness:.34,clearcoat:.36})
 const lens=new T.MeshPhysicalMaterial({color:0xe7f4ff,transparent:true,opacity:.033,roughness:.079,ior:1.54,
  specularIntensity:.33,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 const resin=new T.MeshPhysicalMaterial({color:0xe9dbcd,roughness:.36,transparent:true,opacity:.27,depthWrite:false})
 const rail=(points,r=.53,loop=false,mat=nickel)=>mesh(parent,'Titanium',
  new T.TubeGeometry(new T.CatmullRomCurve3(points,loop),loop?96:24,r,8,loop),mat)
 const count=96,segments=9,F=x=>Math.sign(x)*abs(x)**.55
 const plane=(x,y)=>78.65-.136*x-.0018*x*x-.0011*y*y-.105*y
 const surface=(side,x,y)=>V(side*(32.1+x),19.3+y+x*.056,plane(x,y))
 const p=face.geometry.attributes.position,tri=face.geometry.index
 function skin(x,y){
  let depth=-100
  for(let i=0;i<tri.count;i+=3){
   const a=tri.getX(i),b=tri.getX(i+1),c=tri.getX(i+2)
   if(p.getZ(a)<54 || abs(p.getX(a)-x)>12 || abs(p.getY(a)-y)>12)continue
   const x0=p.getX(a),y0=p.getY(a)
   const dx=p.getX(b)-x0,dy=p.getY(b)-y0,ex=p.getX(c)-x0,ey=p.getY(c)-y0
   const det=dx*ey-dy*ex
   if(abs(det)<1e-7)continue
   const u=((x-x0)*ey-(y-y0)*ex)/det,v=(dx*(y-y0)-dy*(x-x0))/det
   if(u>=-.0001&&v>=-.0001&&u+v<1.0001)depth=max(depth,(1-u-v)*p.getZ(a)+u*p.getZ(b)+v*p.getZ(c))
  }
  return depth
 }
 for(const side of [-1,1]){
  const outline=(a,r)=>surface(side,r*24.65*F(cos(a)),r*15.06*F(sin(a)))
  const ring=Array.from({length:count},(_,k)=>outline(2*PI*k/count,1))
  rail(ring,.355,true)
  const v=surface(side,0,0).toArray(),ix=[]
  for(let row=1;row<=segments;row++)for(let k=0;k<count;k++){
   const j=1+(row-1)*count+k,next=j-k+(k+1)%count
   v.push(...outline(2*PI*k/count,row/segments).toArray())
   if(row>1)ix.push(j-count,j,next,next,next-count,j-count)
   else ix.push(0,j,next)
  }
  if(side<0)for(let k=0;k<ix.length;k+=3)[ix[k+1],ix[k+2]]=[ix[k+2],ix[k+1]]
  const optical=new T.BufferGeometry().setIndex(ix)
  optical.setAttribute('position',new T.Float32BufferAttribute(v,3));optical.computeVertexNormals()
  mesh(parent,'Optical glass',optical,lens)
  // The pad seats on the actual ala. Its live end rests in the saddle and
  // the other end contacts the lens exactly at the inner edge.
  const h=skin(side*8.35,13.2)
  const foot=V(side*8.35,13.2,h+1.93)
  const pad=mesh(parent,'Nose pad',new T.SphereGeometry(1,20,12),resin)
  pad.scale.set(2.06,4.63,1.05);pad.position.copy(foot)
  const normal=V(skin(side*7.35,13.2)-skin(side*9.35,13.2),
    skin(side*8.35,12.2)-skin(side*8.35,14.2),2).normalize()
  normal.x*=side
  const short=V().crossVectors(V(0,1,0),normal).normalize()
  pad.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(short,V().crossVectors(normal,short),normal))
  rail([outline(PI-.035,1),V(side*9.2,18,79.5),V(side*9.6,15,h+3.25),foot],.37)
  const joint=ring[2]
  rail([joint,V(side*60.1,joint.y,72.5),V(side*65.3,25.2,68.8)],.74)
  const pivot=mesh(parent,'Hinge',new T.CylinderGeometry(.97,1.03,3.1,16),hinge)
  pivot.position.set(side*65.3,25.2,68.8)
  const bend=V(side*68.25,25.35,14)
  rail([pivot.position.clone(),V(side*67.7,26.8,58),V(side*69.3,28.65,29),bend],.51)
  // The temple descends onto the top of the helix and turns inwards
  // around the back of the ear, finishing against the mastoid.
  rail([bend,V(side*67.54,23.2,8),V(side*66.22,21.95,3),V(side*65,18.5,-2.7),
    V(side*64.4,9.6,-6.1),V(side*63.1,1.9,-7.9),V(side*60.44,-8,-9.6)],1.11,false,acetate)
 }
 const x=-24.65*F(cos(.2)),y=15.06*F(sin(.2))
 rail([surface(-1,x,y),V(-3,25.9,81.5),V(3,25.9,81.5),surface(1,x,y)],.56)
}
// Shoulder chart shared by all body sizes. Face coordinates are local mm,
// the garment uses torso-local metres. The last row is shared, including
// the two UV corners at the nape. No detached neck shell under the jaw.
function attachCervical(parent,c,r,geo,material,scale){
 const band=r.cervical
 if(!band)return mesh(parent,'Face_'+c.id,geo,material)
 const {position:p,normal:n}=geo.attributes
 const a=band.geometry.attributes,dim=c.detail==='full'?220:110
 const first=a.position.count-dim-1,ring=Array.from({length:dim},()=>[])
 const indices=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4)
 const millimetres=new T.Vector3(),normal=new T.Vector3()
 for(let k=0;k<p.count;k++){
  const x=p.getX(k)*scale,z=p.getZ(k)*scale+14,y=p.getY(k)*scale+1625
  const seam=Math.abs(y-1507)<.010
  if(seam){
   const az=Math.atan2(x/([1,2,6].includes(c.id)?53:58),z/(z>0?48:60))
   const j=Math.round((az+Math.PI)*dim/(2*Math.PI))%dim
   ring[j].push(k)
  }
  // Keep the jaw attached to the skull and let the back bend over a
  // longer arc. Cervical and clavicular influence meet at the same value.
  const jaw=T.MathUtils.smoothstep(z,35,66)
  const lift=seam?0:T.MathUtils.smoothstep(y,1507,1591-34*jaw)
  const w=lift+(1-lift)*jaw*T.MathUtils.smoothstep(y,1511,1522)
  weights[4*k]=1-w;weights[4*k+1]=w;indices[4*k+1]=1
 }
 const positions=a.position
 for(let j=0;j<=dim;j++){
  const row=ring[j%dim],k=first+j
  if(!row.length)throw Error('颈缘缺点 '+j)
  millimetres.fromBufferAttribute(p,row[0]).multiplyScalar(scale)
  positions.setXYZ(k,millimetres.x*.001,(millimetres.y+665)*.001,(millimetres.z+14)*.001)
  a.skinWeight.setXYZW(k,1,0,0,0)
 }
 band.geometry.computeVertexNormals()
 for(let j=0;j<dim;j++){
  const row=ring[j],idx=first+j
  normal.fromBufferAttribute(a.normal,idx)
  if(!j)normal.add(V().fromBufferAttribute(a.normal,first+dim)).normalize()
  for(const k of row)normal.addScaledVector(V().fromBufferAttribute(n,k),1/row.length)
  normal.normalize()
  for(const k of row){
   n.setXYZ(k,...normal.toArray())
   for(const v of Object.values(geo.morphAttributes))for(const target of v)target.setXYZ(k,0,0,0)
  }
  a.normal.setXYZ(idx,...normal.toArray())
  if(!j)a.normal.setXYZ(first+dim,...normal.toArray())
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const face=new T.SkinnedMesh(geo,material)
 face.name='Face_'+c.id
 const bind=new T.Matrix4().makeScale(scale*.001,scale*.001,scale*.001).setPosition(0,1.625,.014)
 face.bind(band.skeleton,bind)
 face.frustumCulled=false
 parent.add(face)
 return face
}

const headScale=[1.035,1.144,1.203,1.032,1.,1.072,1.164,1.062]
export function addHead(c,r){
 // Crown to menton on each costume plate, including headwear. Keep the
 // cranium, corneas, eyelashes, glasses and hair in one anatomical frame.
 // The hand touching A Ye's cap constrains the size of that head.
 const stature=headScale[c.id]
 const parent=new T.Group();parent.scale.setScalar(.001*stature);parent.name='Cranium';r.head.add(parent)
 const pending=[]
 function atlas(name){
  let ready,fail
  pending.push(new Promise((a,b)=>{ready=a;fail=b}))
  const tex=new T.TextureLoader().load(new URL(name,import.meta.url).href,ready,undefined,fail)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
 }
 const map=atlas('dermis-'+c.id+'.webp')
 const fitHair=groom(c,parent,atlas)
 let face,eyes,lashes,last=0,expression={},cancelled=false
 function pose(time,options={}){
  last=time;expression=options
  if(!face)return
  const {smile,blink,gaze=0,tilt=0}=options
  const phase=(time+1.021+c.id*.36)%(3.41+.061*c.id)
  const shut=C(blink??G(phase-2.6,.073))
  const lift=C(smile??([.02,.197,.006,.021,.086,.017,.008,.034][c.id]*(1+.35*sin(time*1.41+c.id*.81))))
  face.morphTargetInfluences[0]=shut;face.morphTargetInfluences[1]=lift
  eyes(shut,lift,time,gaze,tilt);lashes(shut,lift)
 }
 shared??=dataFile('anatomy.bin').catch(err=>{shared=null;throw err})
 const ready=Promise.all([shared,dataFile('profile-'+c.id+'.bin'),...pending]).then(([base,features])=>{
  if(cancelled)return
  const {geo,centers,scale}=readGeometry(c,base,features)
  fitHair?.(geo)
  face=attachCervical(parent,c,r,geo,makeDermis(c,map,stature,r.cervical?.material.map),stature)
  if(c.id===6)glasses(parent,face)
  brows(c,parent,face)
  if(c.id===5)dressing(parent,face)
  eyes=addCorneas(c,parent,centers,scale)
  lashes=addCilia(c,parent,face)
  parent.traverse(o=>{if(o.isMesh){o.castShadow=o.name!=='Optical glass'&&o.name!=='Nose pad'&&o.name!=='Cheek dressing'&&!o.userData.sparseRoots;o.receiveShadow=true}})
  pose(last,expression)
  parent.updateWorldMatrix(true,true)
 })
 return {ready,pose,cancel(){cancelled=true;if(!face)map.dispose()}}
}
