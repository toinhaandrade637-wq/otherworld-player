// Pigment in corneal coordinates, millimetres. The old brow chart included
// the photographed lid AND the iris. Translating both would move the outer
// canthus, and a photographed eyelid would slice through a turning iris.
// Sample the local pigment of each eye, preserve the tear film and
// the inner canthus. Blend striations only within the corneal aperture.
// Reflection and the occlusion by the lids stay on separate geometry.
import * as T from './three.js'
const {abs,min,max,exp,cos,sin,hypot,atan2,PI}=Math
function smooth(t){t=max(0,min(1,t));return t*t*(3-2*t)}
export function irisTex(id,skin,ex){
 // Hero skin can intentionally omit the painted atlas to avoid a profile UV block.
 // Keep the iris generator deterministic with a neutral fallback complexion.
 const image=skin?.image||(()=>{
  const width=160,height=190,data=new Uint8Array(width*height*4)
  for(let i=0;i<data.length;i+=4){data[i]=224;data[i+1]=178;data[i+2]=156;data[i+3]=255}
  return {data,width,height}
 })()
 const {data,width,height}=image
 const w=768,h=192,a=new Uint8Array(w*h*4)
 const R=[5.85,7.05,7.70,6.15,5.93,5.7,6.10,5.76][id]
 const pupil=[2.62,2.55,2.95,2.58,2.46,2.37,2.58,2.34][id]
 const depth=[.87,1.1,1.03,.85,.94,.86,.98,1][id]
 for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i+=4){
  const d=k<w/2?-1:1
  const x=(k+.5)*80/w-40-d*20,y=(j+.5)*20/h-10
  const sx=x+d*ex
  const tx=id===0?.5+(sx+d*max(0,Math.asin(abs(sx)/72.4)-.595)*19)/224:.5+sx/160
  const ty=id===0?(y+122)/218:(y+120)/190
  const fx=tx*width-.5,fy=ty*height-.5,ix=fx|0,iy=fy|0
  const point=(ix+width*iy)*4,u=fx-ix,q=fy-iy
  const r=hypot(x,y),t=atan2(y,x),v=r/R
  const edge=smooth((r-R+.29)/.64)
  const wave=sin(13*t+id)+.4*cos(t*36-id)
  const streaks=.44*sin(86*t+wave*3+.65*r)+.31*sin(57*t+.13*r)+.25*cos(143*t+wave-.58*r)
  const ring=exp(-((r-pupil-.85-.12*wave)**2)/.097)
  const radial=(.8+.2*sin(PI*v))*(1-.22*y/R)
  const body=depth*smooth((r-pupil+.18)/.39)*(.27+.73*smooth((R-r)/.85))
  const iris=(radial*(.91+.165*streaks+.073*wave)+.14*ring)*body*(id===1||id===2?1.18:1)
  const sclera=1-.16*smooth((r-R)/7)-.15*exp(-(((r-R)/1.08)**2))
  a[i]=Math.round((20+53*iris)*(1-edge)+edge*193*sclera)
  a[i+1]=Math.round((16+30*iris)*(1-edge)+edge*181*sclera)
  a[i+2]=Math.round((20+17*iris)*(1-edge)+edge*177*sclera)
  // The reference pigment is dominant. Smooth out isolated flash
  // highlights on the pupil, keeping the real asymmetric corners.
  const limbus=1-smooth((v-.82)/.34)
  const zone=(1-smooth((abs(y-.23)-2.45)/2.15))*(1-smooth((abs(x)-7.3)/4.1))
  const texture=zone*(.035+.12*limbus)
  for(let c=0;c<3;c++){
   const n=point+c
   const L=data[n]*(1-u)+data[n+4]*u
   const H=data[n+width*4]*(1-u)+data[n+width*4+4]*u
   const ref=L+(H-L)*q
   const chartBlend=id===2?.16:.90
   const clean=texture+chartBlend*limbus*zone*smooth((ref-90)/90)
   a[i+c]=Math.round(ref+(a[i+c]-ref)*clean)
  }
  a[i+3]=255
 }
 const map=new T.DataTexture(a,w,h,T.RGBAFormat)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.name='瞳孔与角膜缘 · '+id
 map.generateMipmaps=true;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 return map
}

// Tapered follicles emerging from the lid margin. The shafts lift away from
// the corneal surface. Sample the same moving roots for the entire blink.
export function lashes(h,id,d,line){
 const n=[55,73,80,51,52,53,71,55][id],m=3
 const geo=new T.BufferGeometry(),idx=[],paths=[]
 const pos=new T.BufferAttribute(new Float32Array(n*(m+1)*6),3)
 const dye=new T.BufferAttribute(new Float32Array(pos.count*3),3)
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.69,depthWrite:false})
 mat.name='睫毛 · 角蛋白';mat.forceSinglePass=true
 const node=new T.Mesh(geo,mat);h.add(node);node.name='上睫毛'
 const long=id===1||id===2||id===6
 let seed=4137+id*37+d
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 for(let i=0;i<n;i++){
  const u=.097+.866*(i+random())/n
  const az=u*.89+random()*.31-.3
  const L=(long?6.67:5.25)*(.35+.65*sin(2.66*u))*(.72+.37*random())
  paths.push([u,L,az,.054+.039*random(),.34+.4*random()])
  for(let j=0;j<=m;j++){
   const k=2*(i*(m+1)+j),c=.013+.009*random()
   dye.setXYZ(k,c,c*.69,c*.58);dye.setXYZ(k+1,c,c*.69,c*.58)
   if(j<m)idx.push(k,k+1,k+2,k+1,k+3,k+2)
  }
 }
 geo.setAttribute('position',pos);geo.setAttribute('color',dye);geo.setIndex(idx)
 let old=-1
 function update(lid){
  if(lid===old)return
  old=lid
  let k=0
  for(const [u,L,az,r,curve] of paths){
   const [x,y,z]=line(u,.4)
   for(let j=0;j<=m;j++){
    const t=j/m,w=r*(1-.94*t),dx=x+d*az*L*t
    const dy=y+L*t*(curve*t-.21-lid*.4),dz=z+.13+L*t*(.92-.2*t)
    pos.setXYZ(k++,dx-w,dy<0?dy*h.userData.chin:dy,dz)
    pos.setXYZ(k++,dx+w,dy<0?dy*h.userData.chin:dy,dz)
   }
  }
  pos.needsUpdate=true
 }
 update(0)
 geo.computeVertexNormals()
 return update
}
