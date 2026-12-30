// Garment pattern tools. Parametric seams live on the same mould as the
// fabric. Index separate folds instead of placing flat decals over a chest.
import * as T from './three.js'
import {nap} from './shirtYarn.js'
const {sin,cos,PI,sqrt,abs,atan2,floor,min,max}=Math
const tau=PI*2
export const V=(...p)=>new T.Vector3(...p)
export const lerp=(a,b,t)=>a+(b-a)*t
export const clamp=x=>max(0,min(1,x))
export const ease=t=>clamp(t)**2*(3-2*clamp(t))
export const dye=(a,k)=>new T.Color(a).multiplyScalar(k)
export const blend=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t)
export function spline(rows,y){
 const l=rows.length-1
 if(y<=rows[0][0])return rows[0].slice(1)
 if(y>=rows[l][0])return rows[l].slice(1)
 let j=1
 while(rows[j][0]<y)j++
 const r=rows[j-1],s=rows[j],a=rows[max(0,j-2)],d=rows[min(l,j+1)]
 const w=s[0]-r[0], k=(y-r[0])/w
 return r.slice(1).map((x,i)=>{
   const u=i+1,t=s[u]
   const left=(s[u]-a[u])/(s[0]-a[0])*w
   const right=(d[u]-r[u])/(d[0]-r[0])*w
   return lerp(x,t,ease(k))+k*(1-k)*((1-k)*left-k*right)
 })
}
// UVs are in physical metres, multiplied by the weave frequency. A shared
// 1.2 cm repeat and diagonal warp keep thread density stable while zooming.
function twill(id){
 const n=64,pixel=new Uint8Array(n*n*4)
 for(let v=0;v<n;v++)for(let u=0;u<n;u++){
  const twill=.5+.5*sin(tau*(u+v)/16),h=sin(tau*(v+u%2)/4)*twill+cos(tau*u/4)*(1-twill)
  const value=Math.round(Math.min(255,233+11*h+4*cos(tau*(3*v-u)/32)+27*nap(id,u,v)))
  const j=4*(v*n+u)
  pixel[j]=pixel[j+1]=pixel[j+2]=value;pixel[j+3]=255
 }
 const tex=new T.DataTexture(pixel,n,n,T.RGBAFormat)
 tex.name='Cloth · twill'
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
 tex.anisotropy=4;tex.needsUpdate=true
 return tex
}
// Thread-scale relief in linear channels. Use the garment UV gauge for
// plaid and prints as well as solids. Height is never baked into albedo.
function fibreResponse(m){
 const n=128,px=new Uint8Array(n*n*4)
 const knit=m.map.name==='罗纹 · 套针'
 let seed=72461
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const fleck=seed/4294967296-.5
  const h=i*tau/8,v=j*tau/8
  const loop=knit?(.6*sin(v+2.8*cos(h))-.4*cos(h)):(.51*cos(h+v)+.32*sin(h-v)+.17*cos(2*v+h))
  const cloud=cos(h/8+.6*sin(v/4))*sin(v/16)+.46*sin(h/16+v/8)
  const k=4*(j*n+i)
  px[k]=126+68*loop+91*fleck+6*cloud
  px[k+1]=211+11*cloud+13*loop+27*fleck
  px[k+2]=px[k+3]=255
 }
 const tex=new T.DataTexture(px,n,n,T.RGBAFormat)
 tex.name='织物纱线 · 高度与粗糙度'
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.anisotropy=4;tex.needsUpdate=true
 tex.repeat.setScalar((knit?16:33)/(m.repeat||72))
 m.bumpMap=m.roughnessMap=tex
 m.bumpScale=knit?.00046:.00029
 m.roughness=min(1,m.roughness*1.166)
}
export function textiles(id){
 const mk=(name,opts)=>{
  const m=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,...opts})
  m.name=name
  return m
 }
 const cloth=mk('梭织面料',{roughness:.86,map:twill(id),sheen:.075,sheenRoughness:.72,specularIntensity:.18,clearcoat:.018,clearcoatRoughness:.52})
 cloth.sheenColor?.setRGB(.68,.61,.55)
 return {cloth,
  trim:mk('皮革与包边',{roughness:.53,clearcoat:.16,clearcoatRoughness:.28,specularIntensity:.34}),
  metal:mk('拉丝五金',{roughness:.29,metalness:.72,clearcoat:.08,clearcoatRoughness:.24})}
}
export function tailor(group,materials,name){
 const bins={}
 let active='cloth'
 function grid(n,m,fn,col,close=false,kind=active){
  const batch=bins[kind]??={pos:[],rgb:[],uv:[],index:[],seams:[]}
  const {pos,rgb,uv,index,seams}=batch
  const start=pos.length/3
  let last,prev=[],dist=0,along=0
  const c=new T.Color(col),binding=materials[kind].repeat
  let circumference=0
  for(let j=0;j<=m;j++){
   for(let k=0;k<=n;k++){
    const value=fn(k/n,j/m,k,j)
    const p=value.isVector3?value:value[0],v=value.isVector3?1:value[1]
    const src=value[2]??c
    dist=k?dist+p.distanceTo(last):0
    if(!k)along=j?along+p.distanceTo(prev[k]):0
    pos.push(p.x,p.y,p.z);rgb.push(src.r*v,src.g*v,src.b*v)
    const freq=materials[kind].repeat||72
    if(!j && k===n)circumference=dist
    if(value[3])uv.push(...value[3])
    else uv.push((j&&binding?lerp(dist,circumference*k/n,.91):dist)*freq,along*freq)
    last=p;prev[k]=p
    const t=start+j*(n+1)+k
    if(close&&!k)seams.push([t,t+n])
    if(k&&j)index.push(t-n-2,t-n-1,t-1,t-1,t-n-1,t)
   }
  }
  if(n>=26&&m>=7&&['cloth','print','stripe','条纹府绸'].includes(kind)){
   // A narrow crease sees less diffuse light than its two facing banks.
   // Evaluate the opening angle once on the actual panel, never on the
   // colour map. The result bends with the sleeve and needs no extra pass.
   for(let j=1;j<m;j++)for(let k=1;k<n;k++){
    const t=3*(start+j*(n+1)+k),x=pos[t],y=pos[t+1],z=pos[t+2]
    const radius=sqrt(x*x+z*z)
    if(radius<.022)continue
    let curvature=0
    for(let axis=0;axis<2;axis++){
     const h=axis?3*(n+1):3
     const ax=pos[t+h]-x,az=pos[t+h+2]-z,ay=pos[t+h+1]-y
     const bx=pos[t-h]-x,bz=pos[t-h+2]-z,by=pos[t-h+1]-y
     const ab=sqrt(ax*ax+ay*ay+az*az),ba=sqrt(bx*bx+by*by+bz*bz)
     if(min(ab,ba)<.0008||max(ab,ba)>.032)continue
     curvature+=max(0,((ax*x+az*z)/ab+(bx*x+bz*z)/ba)/radius)
    }
    const cavity=1-.36*clamp(curvature*1.15)
    rgb[t]*=cavity;rgb[t+1]*=cavity;rgb[t+2]*=cavity
   }
  }
 }
 // Parallel-transported frame for piping, cords and chain strands.
 function cord(col,r,points,kind='trim',sides=5){
  const list=points.filter((p,j)=>!j||points[j-1].distanceToSquared(p)>1e-13)
  if(list.length<2)return
  let x=V(0,0,1)
  const frames=list.map((p,i)=>{
   const t=list[min(list.length-1,i+1)].clone().sub(list[max(0,i-1)]).normalize()
   if(abs(x.dot(t))>.98)x=abs(t.y)<.92?V(0,1,0):V(1,0,0)
   x=x.clone().addScaledVector(t,-x.dot(t)).normalize()
   return [x,t.clone().cross(x)]
  })
  grid(sides,list.length-1,(u,v,k,j)=>{
   const [a,b]=frames[j]
   const width=typeof r==='function'?r(v):r
   return list[j].clone().addScaledVector(a,cos(u*tau)*width).addScaledVector(b,sin(u*tau)*width)
  },col,true,kind)
 }
 function bead(col,point,width,height=width,depth=width,kind='metal',n=9){
  grid(n,5,(u,v)=>{
   const a=u*tau,b=v*PI-PI/2,k=cos(b)
   return V(point.x+sin(a)*k*width,point.y+sin(b)*height,point.z+cos(a)*k*depth)
  },col,true,kind)
 }
 function shell(mould,bottom,top,color,{a=-PI,b=PI,off=0,n=52,m=20,kind='cloth',shade}={}){
  grid(n,m,(u,v)=>{
   const angle=lerp(a,b,u)
   const y=lerp(typeof bottom==='function'?bottom(angle):bottom,typeof top==='function'?top(angle):top,v)
   const p=mould(angle,y,typeof off==='function'?off(angle,y):off)
   return [p,shade?shade(angle,y,v):1]
  },color,abs(b-a-tau)<.0001,kind)
 }
 function finish(){
  const meshes=[]
  for(const [type,{pos,rgb,uv,index,seams}] of Object.entries(bins)){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(index);g.computeVertexNormals()
   const normals=g.attributes.normal
   for(const [a,b] of seams){
    const v=V().fromBufferAttribute(normals,a).add(V().fromBufferAttribute(normals,b)).normalize()
    normals.setXYZ(a,v.x,v.y,v.z);normals.setXYZ(b,v.x,v.y,v.z)
   }
   const mat=materials[type]
   if(mat.map&&!mat.bumpMap&&type!=='skin'&&(type==='cloth'||type==='print'||type==='stripe'||type==='条纹府绸'))fibreResponse(mat)
   const mesh=new T.Mesh(g,mat)
   mesh.name=name+' · '+materials[type].name
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);meshes.push(mesh)
  }
  return meshes
 }
 return {finish,grid,cord,bead,shell}
}

// Thread-coloured warp and weft. Checks are woven in material space,
// independent of the number of vertices in a sleeve or turned collar.
export function printCloth(mats,id){
 const n=256,rgba=new Uint8Array(4*n*n)
 const moss=id===3,daisy=id===1,charcoal=id===6
 const yarn=u=>{
  const x=u/n
  if(charcoal){
   const t=abs(x-.5)
   return t<.011?0x989391:t<.048?0x303034:t<.053?0x656669:t<.156?0x3a393f:t<.229?0x26252a:t<.317?0x333238:t<.339?0x4c4a4c:0x242329
  }
  if(id===5){
   const u=abs(x-.5)
   return u<.024?0xededf2:u<.081?0x222132:u<.141?0x343446:u<.164?0xeee9e5:u<.297?0x181b2c:u<.343?0xb7b5bf:u<.366?0x2b2b3a:0xefedf2
  }
  if(moss)return x<.09||x>.815?0xc1b6a8:x<.31?0x504e48:x<.61?0x393932:0x504e48
  const f=abs(x-.5)
  return f<.023?0x392029:f<.105?0x862f42:f<.145?0x482c33:f<.231?0x985466:
   f<.28?0x2c242c:f<.292?0xad9497:f<.437?0x1f1b22:0x504148
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=4*(n*j+i),a=yarn(charcoal?(i+j)%n:i),b=yarn(charcoal?(i-j+n)%n:j)
  const grain=(cos((i-j)*tau/8)*.033+sin(i*2+j*2)*.037+.095*nap(id,i,j)+.042*nap(id,(i>>1)+9,(j>>1)+7))
  const t=(i+j)%4<2?.406:.594
  for(let c=0;c<3;c++){
   const q=(2-c)*8
   rgba[k+c]=min(255,(daisy?246:lerp((a>>q)&255,(b>>q)&255,t))*(1+grain))
  }
  rgba[k+3]=255
 }
 if(daisy){
  const dot=(x,y,r,colour)=>{
   for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(i*i+j*j<=r*r){
    const k=4*((n+Math.round(x+i))%n+n*((n+Math.round(y+j))%n))
    for(let ch=0;ch<3;ch++)rgba[k+ch]=colour>>((2-ch)*8)&255
   }
  }
  for(let i=0;i<24;i++){
   const x=n*((i%5)+.21+.24*sin(9*i))/5,y=n*(floor(i/5)+.64+.22*cos(7*i))/5
   for(let l=0;l<5;l++){
    const a=i+l*tau/5;dot(x+3*cos(a),y+3*sin(a),2,i%3?0xd4c3b1:0xd6a5a2)
   }
   dot(x,y,2,0xa7885a);dot(x+6,y+6,2,0x8cb592)
  }
 }
 const tex=new T.DataTexture(rgba,n,n,T.RGBAFormat)
 tex.name=daisy?'Ditsy floral':'Woven check'
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
 tex.anisotropy=4;tex.needsUpdate=true
 mats.print=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84,map:tex,sheen:.055,sheenRoughness:.76,specularIntensity:.17,clearcoat:.014,clearcoatRoughness:.54})
 mats.print.sheenColor?.setRGB(.64,.58,.53)
 mats.print.name=charcoal?'斜织格纹':daisy?'纱罗碎花':moss?'双色大格纹':'细格斜纹'
 mats.print.repeat=id===5?9.8:charcoal?4.7:moss?5.85:daisy?6.7:15.6
 if(daisy){
  mats.voile=mats.print.clone()
  mats.voile.name='半透纱';mats.voile.transparent=true;mats.voile.opacity=.74
  mats.voile.depthWrite=false;mats.voile.repeat=4.2
 }
}

// Needle loops at a fixed physical gauge. Ribbed facings use the same
// fibre-scale roughness as the body, including on folded sleeves.
export function knitYarn(mats,id){
 const n=128,data=new Uint8Array(n*n*4)
 const plush=[0,2,3].includes(id)
 let state=1253+id
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const a=i*tau/8,b=j*tau/8
  state=(Math.imul(1664525,state)+1013904223)>>>0
  const fleck=state/4294967296-.5
  const loop=sin(b+2.3*cos(a))
  const weave=plush?.47*loop-.68*cos(a)+.22*sin(a*2+b):.29*cos(a+b)+.245*sin(a-b)
  const cloud=cos(a/8+.6*sin(b/4))*sin(b/8)
  const L=min(255,239+23*weave+22*fleck+5*cloud+24*nap(id,i%64,j%64))
  const k=4*(j*n+i)
  data[k]=data[k+1]=data[k+2]=L;data[k+3]=255
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
 tex.name=plush?'罗纹 · 套针':'水洗 · 棉纱'
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;tex.anisotropy=4;tex.needsUpdate=true
 mats.cloth.map.dispose();mats.cloth.map=tex;mats.cloth.repeat=plush?15.61:21.1
 mats.cloth.roughness=plush?.911:.796
}
