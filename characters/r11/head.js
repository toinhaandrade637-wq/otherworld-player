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
  [14,37,35,3.45,-.47,6.5,0x62423a,.64,376,.65],
  [13,36,34,1.55,1.45,6.1,0x553b32,.59,396,.39],
  [14,38,34,2.32,1.83,7.4,0x493934,.72,454,.64],
  [12,40,35,1.89,-.59,7.1,0x44332e,.60,468,-.41],
  [11,42,34,3.35,.62,8.4,0x503b32,.69,516,.83],
  [14,37,35.2,3.23,-1.25,6.6,0x533e37,.63,415,-.54],
  [12,41,36,2.4,-.35,8.5,0x43332d,.67,524,-.33]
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
function glasses(parent) {
 const nickel=new T.MeshStandardMaterial({color:0xece2db,metalness:.68,roughness:.24})
 const lens=new T.MeshPhysicalMaterial({color:0xe4f6ff,transparent:true,opacity:.023,roughness:.09,specularIntensity:.12,depthWrite:false,side:T.DoubleSide})
 const rail=(p,r=.58,join=false)=>mesh(parent,'Titanium',new T.TubeGeometry(new T.CatmullRomCurve3(p,join),join?56:20,r,6,join),nickel)
 for(const s of [-1,1]){
  const p=[],shape=new T.Shape()
  for(let j=0;j<48;j++){
   const a=j*PI/24,F=x=>Math.sign(x)*abs(x)**.54
   const x=F(cos(a))*25,y=F(sin(a))*15.5
   p.push(V(s*(32+x),y+19+x*.07,81-.155*x));if(j)shape.lineTo(x,y);else shape.moveTo(x,y)
  }
  rail(p,.51,true)
  rail([V(s*8.4,17,84),V(s*8.5,17,79),V(s*8.4,14,77)],.42)
  const pad=mesh(parent,'Nose pad',new T.SphereGeometry(1,16,10),lens)
  pad.scale.set(1.6,4.8,1.7);pad.position.set(s*9.1,13,77);pad.rotation.z=-s*.21
  const o=mesh(parent,'Optical glass',new T.ShapeGeometry(shape),lens)
  o.position.set(s*32,19,81);o.rotation.y=s*.15;o.rotation.z=s*.07
  rail([V(s*56,26,77),V(s*62,27,75),V(s*68,28,48),V(s*69,28,3),V(s*69,17,-16)],.79)
 }
 rail([V(-7.5,25,84),V(0,27.5,85),V(7.5,25,84)],.73)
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

export function addHead(c,r){
 // Crown to menton on each costume plate, including headwear. Keep the
 // cranium, corneas, eyelashes, glasses and hair in one anatomical frame.
 // The hand touching A Ye's cap constrains the size of that head.
 const stature=[1.035,1.144,1.203,1.032,1.,1.072,1.164,1.062][c.id]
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
 if(c.id===6)glasses(parent)
 let face,eyes,lashes,last=0,expression={},cancelled=false
 function pose(time,options={}){
  last=time;expression=options
  if(!face)return
  const {smile,blink,gaze=0,tilt=0}=options
  const phase=(time+1.021+c.id*.36)%(3.41+.061*c.id)
  const shut=C(blink??G(phase-2.6,.073))
  const lift=C(smile??([.02,.038,.01,.025,.09,.03,.012,.058][c.id]*(1+.35*sin(time*1.41+c.id*.81))))
  face.morphTargetInfluences[0]=shut;face.morphTargetInfluences[1]=lift
  eyes(shut,lift,time,gaze,tilt);lashes(shut,lift)
 }
 shared??=dataFile('anatomy.bin').catch(err=>{shared=null;throw err})
 const ready=Promise.all([shared,dataFile('profile-'+c.id+'.bin'),...pending]).then(([base,features])=>{
  if(cancelled)return
  const {geo,centers,scale}=readGeometry(c,base,features)
  fitHair?.(geo)
  face=attachCervical(parent,c,r,geo,makeDermis(c,map,stature,r.cervical?.material.map),stature)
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
