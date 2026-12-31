import {sculptProfile,facialRow,palate,fairSkin} from './profile.js'
import {cheekRadius,cheekPad,anterior,jawWidth,mandible,templeUV,pinna,rootBlend} from './skinContours.js'
import {tintMap as detailSample} from './linFace.js'
import {eyesForCast} from './castGaze.js'
import {identityDeformation,featuresFor,frontFitFor} from './landmarks.js'
// Topology in millimetres, front +Z. C1 head envelope, local anatomical
// relief and calibrated local skin sampling (private project material).
import {atlas,W,H} from './complexion.js'
function tintMap(id){
 const source=atlas[id],data=source.slice(),w=W,h=H
 // The source atlas contains painted eye lines, nostril shadows and a lip
 // silhouette. Those marks were previously layered under geometric eyes and
 // lips, creating a flat second face that broke the profile. Locally soften
 // only those feature zones toward neighbouring skin pixels. Low-frequency
 // complexion remains, while the physical shells become the feature geometry.
 const [,,ex,,ap,,ny,,mw]=prop[id],my=ny-33
 const smoothFeature=(x,y)=>{
  const eye=ga((abs(x)-ex)/15)*ga(y/9)
  const brow=ga((abs(x)-ex*.82)/18)*ga((y-16)/7)
  const nose=ga(x/13)*ga((y-ny)/14)
  const mouth=ga(x/(mw*1.08))*ga((y-my)/9)
  return sat(.80*eye+.26*brow+.42*nose+.88*mouth)
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let r=0,g=0,b=0,n=0
  for(let oy=-5;oy<=5;oy++)for(let ox=-5;ox<=5;ox++){
   const xx=max(0,min(w-1,x+ox)),yy=max(0,min(h-1,y+oy)),k=4*(xx+w*yy)
   r+=source[k];g+=source[k+1];b+=source[k+2];n++
  }
  const k=4*(x+w*y),u=(x+.5)/w,v=(y+.5)/h
  const localX=u*160-80,localY=v*190-120,m=smoothFeature(localX,localY)*.96
  data[k]=Math.round(data[k]*(1-m)+r/n*m)
  data[k+1]=Math.round(data[k+1]*(1-m)+g/n*m)
  data[k+2]=Math.round(data[k+2]*(1-m)+b/n*m)
  data[k+3]=255
 }
 // The source atlas carries broad cheek blocks that become visible as a
 // triangular UV patch in profile. Keep its fine complexion variation while
 // bringing the low-frequency albedo back toward the cast's measured tone.
 const base=[[222,176,148],[238,188,163],[237,185,164],[219,169,141],[193,142,110],[225,169,130],[224,175,156],[199,148,125]][id]||[224,175,156]
 const atlasMix=id===6?.10:id===0?.30:.16
 for(let k=0;k<data.length;k+=4){
  data[k]=Math.round(data[k]*atlasMix+base[0]*(1-atlasMix))
  data[k+1]=Math.round(data[k+1]*atlasMix+base[1]*(1-atlasMix))
  data[k+2]=Math.round(data[k+2]*atlasMix+base[2]*(1-atlasMix))
 }
 const a=new T.DataTexture(data,W,H,T.RGBAFormat)
 a.magFilter=T.LinearFilter;a.minFilter=T.LinearMipmapLinearFilter
 a.generateMipmaps=true;a.anisotropy=4;a.colorSpace=T.SRGBColorSpace;a.needsUpdate=true
 a.name='局部肤色 • '+id;return a
}
import * as T from './three.js'
const {exp,sin,cos,abs,sqrt,pow,PI,max,min}=Math, sq=x=>x*x, ga=x=>exp(-x*x), sat=x=>max(0,min(1,x))
const V=(...a)=>new T.Vector3(...a),C=x=>new T.Color(x)
const lerp=(a,b,t)=>a+t*(b-a)
const tone=(a,b,t)=>a.clone().lerp(b,t)
const prop=[
 // jaw, cheeks, eye spacing, eye rise, opening, nose, nose tip y, mouth half, smile, brow pitch, brow elevation
 // Slightly tighter eye spacing/aperture with a touch more nasal projection
 // keeps the facial ratios human at the close portrait distance.
 [ 0, 0,30.6,1.1,8.15,1.07,-35,22.6,-.3,2,16],
 // Zhou's first fitted mouth was too wide and too elevated at the corners,
 // which made the neutral bind pose read as a doll smile. Keep the nasal
 // bridge and eye line intact while returning the vermilion to a quieter,
 // adult proportion.
 [-1, 1.2,30.2,.35,10.1,1.02,-34.0,21.2,.45,.9,18.5],
 [-5, 1,31.3,1.25,9.8,.97,-31,21.2,1.5,1.6,18],
 [-3,-1,30.6,-.2,8.05,1.05,-34,21.5,-1.2,.3,16],
 [ 3, 1,31.5,1.5,8.83,1.00,-34,23.5,.7,3,15],
 // Ji Heng has a tighter lower face and a clear brow line in his identity
 // plate. Keep his eye opening compact while separating him from Lin.
 [ 2.0,-1.4,31.5,1.9,7.88,1.08,-36,22.5,.2,1.6,16],
 // Xu's front plate has a composed, slightly hooded eye opening.
 [-6, 0,30.6,.65,9.25,.90,-34,21.0,.05,1.25,19],
 [ 3,-1,30.95,.72,8.65,1.12,-37,22.5,.15,.94,16]]
// Physical pores and pigment variation are generated in head coordinates.
function patch(parent,name,mat,n,m,fn,flip=false){
 const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(3*(n+1)*(m+1)),3)
 const rgb=new T.BufferAttribute(new Float32Array(pos.array.length),3),ix=[]
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const k=i+j*(n+1),l=k+n+1
  ix.push(k,k+1,l,l,k+1,l+1)
 }
 if(flip)ix.reverse()
 if(mat.map||mat.bumpMap||mat.roughnessMap){
  const uv=new T.BufferAttribute(new Float32Array(2*pos.count),2);g.setAttribute('uv',uv)
 }
 g.setAttribute('position',pos);g.setAttribute('color',rgb);g.setIndex(ix)
 const mesh=new T.Mesh(g,mat);mesh.name=name;parent.add(mesh)
 mesh.castShadow=mesh.receiveShadow=true
 function update(){
  for(let j=0,k=0;j<=m;j++)for(let i=0;i<=n;i++,k++){
   const [x,y,z,c,s,t]=fn(i/n,j/m,i,j)
   if(g.attributes.uv)g.attributes.uv.setXY(k,s??(x+.38*z)/58,t??y/58)
   pos.setXYZ(k,x,y<0?y*(parent.userData.chin||1):y,z);rgb.setXYZ(k,c.r,c.g,c.b)
  }
  g.computeVertexNormals();pos.needsUpdate=rgb.needsUpdate=true
 }
 update();return mesh
}
function mat(name,roughness=.65,metalness=0){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide})
 m.name=name;return m
}
function curve(parent,name,m,points,r,color,closed=false){
 const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p)),closed),max(points.length*2,18),r,8,closed)
 const a=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
 for(let i=0;i<a.count;i++)a.setXYZ(i,color.r,color.g,color.b)
 const pos=g.attributes.position;for(let i=0;i<pos.count;i++)if(pos.getY(i)<0)pos.setY(i,pos.getY(i)*(parent.userData.chin||1));g.setAttribute('color',a);g.computeVertexNormals();const mesh=new T.Mesh(g,m)
 mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
}
const sample=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)))
export function addFace(c,head){
 const h=new T.Group();h.scale.setScalar(.001);head.add(h);h.name='头面 · '+c.name
 const f=c.female,i=c.id
 let [jaw,ch,ex,tilt,ap,ns,ny,mw,sm,pitch,by]=prop[i]
 // Apply identity ratios to the actual facial geometry. These values used to
 // live only in the gaze layer, so lips, nose wings and the mandible still
 // shared one generic cast even when their identity record differed.
 const fit=featuresFor(i)
 const plate=frontFitFor(i)
 // Blend the cast's authored plate into the legacy sculpt controls. The
 // plate values are now a live constraint instead of documentation only.
 ex=ex*.55+plate.eyeOuter*.45
 mw=mw*.55+plate.mouthHalf*.45
 tilt+=plate.eyeRise*.055
 ns*=1+.12*(plate.noseWing/12.8-1)
 ny=ny*.85+plate.noseY*.15
 ex*=1+fit.eyeSpacing*.032
 ap*=fit.eyeOpen
 mw*=fit.lipWidth
 ns*=fit.noseWing
 jaw+=(fit.mandible-1)*5.2
 h.userData.chin=[.936,.913,.898,.914,.95,.946,.936,.994][i]
 const identityAt=(x,y)=>{
  const q=identityDeformation?.(i,Number.isFinite(x)?x:0,Number.isFinite(y)?y:0)
  return q&&Number.isFinite(q.x)&&Number.isFinite(q.z)?q:{x:0,z:0}
 }
 const skin=C(c.skin).lerp(C(f?0xf2cec4:0xf0c3b7),f?.18:0),flush=C(0xb4584d)
 const tissue=mat('肤色 • 耳廓',.60)
 // The face is the hero surface. Keep a physical clearcoat and a restrained
 // red sheen on the epidermis so a broad key produces a soft, moist rolloff
 // instead of the dry Lambert highlight used by the utility meshes.
 const skinMat=new T.MeshPhysicalMaterial({
  name:'肤色 • '+c.name,vertexColors:true,roughness:.72,metalness:0,
  side:T.DoubleSide,clearcoat:.006,clearcoatRoughness:.52,ior:1.39,
  specularIntensity:.12,sheen:.028,sheenRoughness:.72
 })
 // The hero atlas is intentionally disabled to remove its broad UV cheek blocks.
 // warm vertex pigment carries the measured cast tone once. Keep material
 // color white so Three.js does not multiply the complexion twice.
 skinMat.color.setRGB(.88,.86,.84)
 skinMat.sheenColor?.setRGB(.40,.11,.08)
 tissue.map=detailSample(1)
 // Atlas color charts are disabled for the hero skin. Their baked cheek blocks
 // become a visible planar patch at yaw 90. Vertex pigment plus physical
 // roughness/bump maps gives every cast a continuous complexion.
 skinMat.map=null
 const size=192,finish=new Uint8Array(size*size*4),pores=new Uint8Array(size*size),albedo=new Uint8Array(size*size*4)
 let state=98731+i
 const byte=v=>Math.max(0,Math.min(255,Math.round(v)))
 for(let k=0;k<size*size;k++){
  state=(Math.imul(state,1664525)+1013904223)>>>0
  const x=(k%size+.5)/size*160-80,y=(Math.floor(k/size)+.5)*190/size-120
  const noise=((state>>>24)&255)-127
  // Neutral low-frequency albedo keeps the c.skin vertex pigment intact and
  // breaks the plastic sheen without reintroducing atlas cheek blocks.
  const eyeShade=-24*ga((abs(x)-ex)/12)*ga(y/7.2),noseShade=-15*ga(x/10.5)*ga((y-ny)/10),mouthShade=-22*ga(x/(mw*.88))*ga((y-(ny-33))/6.6),cheekGlow=6.5*ga((abs(x)-25)/27)*ga((y+27)/25); const drift=noise*.12+3.8*ga(x/23)*ga((y+34)/28)-1.55*ga((abs(x)-44)/19)*ga((y+20)/20)+eyeShade+noseShade+mouthShade+cheekGlow
  albedo[k*4]=byte(238+drift*.72)
  albedo[k*4+1]=byte(230+drift*.64)
  albedo[k*4+2]=byte(224+drift*.56)
  albedo[k*4+3]=255
  pores[k]=116+(state>>>27)-((state&127)<8?44:0)
  const roughness=229-31*ga(x/16)*ga((y-ny)/23)-53*ga(x/20)*ga((y-ny+33)/8)-17*ga(x/28)*ga((y-12)/27)-11*ga((abs(x)-41)/21)*ga((y+22)/17)+(state>>>28)
  // MeshStandard/Physical roughness maps read the red channel. The old
  // generator wrote only green, collapsing the face into a near-zero-
  // roughness plastic highlight at close range.
  finish[k*4]=finish[k*4+1]=finish[k*4+2]=roughness
 }
 const complexionMap=new T.DataTexture(albedo,size,size,T.RGBAFormat)
 complexionMap.colorSpace=T.SRGBColorSpace
 const reliefMap=new T.DataTexture(pores,size,size,T.RedFormat)
 reliefMap.wrapS=reliefMap.wrapT=T.RepeatWrapping;reliefMap.repeat.set(3.1,3.4)
 const variation=new T.DataTexture(finish,size,size,T.RGBAFormat)
 for(const m of [complexionMap,variation,reliefMap]){m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;m.generateMipmaps=true;m.needsUpdate=true}
 // Pores and neutral albedo variation preserve skin grain without a planar
 // cheek color boundary.
 // Reintroduce only Xu's softened atlas at low mix for a reversible detail
 // experiment. Every other cast stays on procedural neutral albedo.
 // Keep every cast on the procedural albedo. The atlas charts carry baked
 // eye/cheek blocks that become planar seams in profile.
 skinMat.map=(i===1||i===2)?tintMap(i):complexionMap
 skinMat.bumpMap=reliefMap;skinMat.bumpScale=.00028;skinMat.roughnessMap=variation

 const table=[[-115,.4,58.3,58.1],[-113,11.5+jaw*.12,65,40],[-109,20+jaw*.18,70,16],[-101,31.5+jaw*.43,74,-13],[-88,44.6+jaw*.54,76,-39],[-71,55+jaw*.45,79,-68],[-51,63+jaw*.26,82,-86],[-32,68+ch,85,-98],[-14,72+ch,85,-104],[0,76,84,-105],[23,77,88,-103],[53,75,81,-94],[79,69,67,-82],[105,54,50,-67],[121,34,26,-46],[132,1,-7,-9]]
 function envelope(y){
  let j=1
  while(j<table.length-1&&table[j][0]<y)j++
  const a=table[max(0,j-2)],b=table[j-1],d=table[j],e=table[min(j+1,table.length-1)]
  const len=d[0]-b[0],t=sat((y-b[0])/len)
  function herm(k){return lerp(b[k],d[k],t*t*(3-2*t))+len*t*(1-t)*((1-t)*(d[k]-a[k])/(d[0]-a[0])-t*(e[k]-b[k])/(e[0]-b[0]))}
  const cheek=cheekRadius(i,y,herm(1)+jawWidth(i,y))
  const narrow=i===6?.94+.025*sat((-y-8)/82):i===5?.965+.015*sat((-y-8)/82):i===1?.92-.04*sat((-y-8)/84):i===2?.90-.065*sat((-y-8)/84):i===3?.95-.03*sat((-y-8)/84):1
  return [cheek*narrow,herm(2),herm(3)]
 }
 const my=ny-33-(i===3?2:0)
 function relief(x,y){
  const a=abs(x),b=a-ex,ay=y-ny
  const socket=-(f?4.32:4.87)*ga(b/20)*ga((y-2)/12)
  const cheek=(2.78+ch*.38+(i===1?.65:0))*ga((b-8)/23)*ga((y+(i===1?19:22))/18)-(f?.42:.81)*ga((b-14)/16)*ga((y+51)/20)
  const brow=(i===7?4.8:f?2.1:3.84)*ga(b/24)*ga((y-15)/8.1)
  // Xu's supplied profile has a compact bridge and a soft, rounded tip.
  // Reduce the generic anterior wedge only for this cast.
  const bridge=((i===6?7.2:10)*ga((y+13)/26)+(i===6?3.1:4.5)*ga((y+26)/18))*ga(x/12.3)
  // Xu's reference has a short, rounded nasal tip. The generic relief was
  // projecting a sharp triangular wedge in profile, so keep the bridge while
  // lowering only the tip and alar lobe for this cast.
  const tip=(i===6?3.9:i===1?7.6:11.2)*ga(x/10.7)*ga(ay/9)+(i===6?2.0:3.1)*ga(x/4.4)*ga((ay+7)/5.1)
  const wing=(i===6?3.6:6.86)*ga((a-11.84)/5.6)*ga((ay+3)/6)-1.44*ga((a-17+ay*.17)/2.23)*ga((ay+3)/5.45)-1.06*ga((a-11)/5.1)*ga((ay+8)/2.65)
  const chin=(i===7?4.7:i===1?2.15:3.2)*ga(x/23)*ga((y+95)/12)-1.26*ga(x/17)*ga((y-my+13)/4)
  const muzzle=(i===1?3.85:5.1)*ga(x/26)*ga((y-my)/15)-1.18*ga((a-mw)/6)*ga((y-my-sm)/6)
  const t=x/mw,py=my+sm*t*t+.62*ga((abs(t)-.24)/.18)-.19*ga(t/.23)+t*.3
  const p=max(0,1-t*t),lip=2.35*p*(ga((y-py-2.4)/4.3)+1.21*ga((y-py+3.5)/4.8)-.46*ga((y-py)/1.05))
  const q=b/14.3,k=max(0,1-q*q),lid=y-q*tilt
  const eye=3.54*ga(b/10.3)*ga(lid/8.7)+k*(.58*ga((lid-ap*.52*k)/1.8)+.32*ga((lid+ap*.42*k)/1.94)-.37*ga((lid-ap*.62*k-1.8)/1.28))
  const featureVolume=(i===1||i===2)?1.38:i===6?1.22:(i===3||i===4||i===5||i===7)?1.12:1
  return brow*.88+socket*.91+cheek+lip+eye+ns*(featureVolume*bridge+tip+featureVolume*wing+(i===4?1.1:0)*ga((a-12)/6)*ga(ay/10))+muzzle+chin
   +.61*ga((a-4.2)/2.9)*ga((y-my-12)/7)-(i===6?1.28:.81)*ga((a-18+ay*.41)/7)*ga((ay+15)/14)
   -.6*sin(x/28)*ga((y+18)/33)
   -1.15*ga((a-10.9)/3.8)*ga((ay+7.5-.19*(a-11))/2.03)
   +.46*ga((a-6)/3.6)*ga((y-py-5)/2.68)-.41*ga(x/2.85)*ga((y-py-6)/3.4)
 }
 const profile=sculptProfile(i,h.userData.chin,my,sm,ex,mw,relief)
 function surface(x,y,r=envelope(y),cs=sqrt(max(0,1-sq(x/r[0])))){
  const [w,front,back]=r,rad=(front-back)/2
  const identity=identityAt(x,y)
  const faceWeight=cs>0?sat(cs*1.8)**2*(3-2*sat(cs*1.8)):0
  // The relief is continuous, but a front-facing key can still wash out the
  // nose bridge on a neutral expression. Add a restrained, front-only tissue
  // volume so the bridge and alar wings remain readable at 0/45 degrees
  // while the 90-degree silhouette stays governed by the fitted profile.
  const noseVolume=((i===1||i===2)?5.0:i===6?2.65:3.8)*ga(x/10.5)*ga((y-ny)/16)
    +((i===1||i===2)?1.82:i===6?1.12:1.52)*ga((abs(x)-10.2)/5.2)*ga((y-ny+1)/8)
  return profile(x,y,front,cs)+front-rad*(1-cs)+rad*sq(x/w)*(.32-.13*ga((y+72)/40))*anterior(cs)+identity.z+(relief(x,y)+cheekPad(i,x,y)+noseVolume)*faceWeight
 }

 const eyeStrip=[],chalk=C(0xffffff)
 const skull=patch(h,'面部 • 骨相',skinMat,304,272,(u,v,ix,iy)=>{
  const t=u*2-1,a=PI*t*(.364+.636*t*t*t*t),y=facialRow(v)
  const r=envelope(y)
  let x=r[0]*sin(a)
  x+=identityAt(x,y).x
  const z=surface(x,y,r,cos(a))
  // The ears, temples and rear skull use unmarked edge samples. Keep
  // the projected front strictly within the anterior hemisphere.
  const front=cos(a)>.18&&y<65
  const q=(abs(x)-ex)/15.8
  if(front&&abs(q)<1.2&&abs(y)<15)eyeStrip.push([iy*305+ix,x,y,q,z])
  const ambient=.78-.16*ga((y-61)/34)-.262*ga((y+114)/16)-.119*ga((abs(x)-66)/11)-.103*ga((y-20)/22)*ga((abs(x)-39)/32)-.19*ga((abs(x)-71)/14)*ga((z-2)/21)
  // Blend out towards the ipsilateral edge. Interpolating across the atlas
  // here would pull the eyes and mouth over the back of the jaw.
  const mapX=templeUV(a,r[0],i)*(1-.049*ga((y-my)/10)*ga((abs(x)-mw)/10)*sat((z-42)/21))
  const warm=skin.clone().multiplyScalar(ambient*(1-.15*ga((z-11)/32)*ga((y+80)/22)))
  warm.g*=1-.042*ga((y+30)/21)*ga((abs(x)-47)/21)
  warm.b*=1-.027*ga((y+30)/21)*ga((abs(x)-47)/21)
  // The source chart for Cheng contains the lower lip twice at the
  // atlas blend. Fit its vertical extent to the actual lower vermilion.
  const lipZone=ga((abs(x)/22)**2)*sat((z-48)/15)
  const delta=y-my
  const lipFit=(i===2?.43:i===1?.135:0)*lipZone*delta*ga(delta/17)
  const eyeFit=[0,.39,.72,.3,.74,.76,.37,.4][i]*q*ga((q/1.12)**4)*ga(y/9)*sat((z-35)/20)
  return [x,mandible(x,palate(i,x,y,z,h.userData.chin),z,f,i,warm),z,warm,(mapX+80)/160,min(.994,(y+lipFit+eyeFit+120)/190)]
 })
 // Xu's side reference has a clean continuous cheek plane. The generic
 // fairing pass creates a visible triangular normal break under the ear when
 // the narrowed head depth is applied, so keep her cheek on the sculpted
 // surface and reserve fairing for the other casts.
 if(i!==6)fairSkin(skull.geometry,i,304,272,h.userData.chin,my)
 const {position,uv}=skull.geometry.attributes

 // Give the mouth a small, continuous volume. The old relief-only lips were
 // readable from the front, yet collapsed into a painted stripe at close
 // range. These two thin vermilion shells follow the same facial surface as
 // the head, so they remain registered when the jaw and cheeks are fitted.
 const lipMat=new T.MeshPhysicalMaterial({
  name:'唇部 · 真实体积',vertexColors:true,side:T.DoubleSide,
  roughness:.43,metalness:0,clearcoat:.10,clearcoatRoughness:.22,
  ior:1.42,specularIntensity:.30,sheen:.08,sheenRoughness:.48
 })
 lipMat.color.set(f?0xb46b73:0x955257)
 lipMat.sheenColor?.setRGB(.56,.12,.13)
 const lipTone=C(f?0xb86d76:0xa95b62),lipShadow=C(f?0x743d45:0x6d353d)
 const lipCentre=t=>my+sm*t*t+.62*ga((abs(t)-.24)/.18)-.19*ga(t/.23)+t*.3
 const mouthHalf=mw*.98
 const lipShell=(name,upper)=>patch(h,name,lipMat,48,7,(u,v)=>{
  const t=u*2-1,edge=Math.sqrt(max(0,1-t*t)),x0=t*mouthHalf
  const centre=lipCentre(t),thickness=upper?(i===2?2.65:3.0):(i===2?2.95:3.45)
  const y=centre+(upper?(v-.58)*thickness:(v-.46)*thickness)
  const x=x0+identityAt(x0,y).x
  const z=surface(x,y)+(i===2?.95:i===1||i===6?1.35:.92)+.52*sin(PI*v)*edge
  const fullness=(upper?.78:1.0)*edge*(.72+.28*sin(PI*v))
  const c=lipTone.clone().lerp(lipShadow,upper?.22:.36+.12*v).multiplyScalar(.86+.15*fullness)
  c.r*=1+.08*ga(t/.56);c.b*=1-.06*ga(t/.56)
  return [x,y,z,c]
 })
 lipShell('上唇 · 唇峰',true)
 lipShell('下唇 · 唇珠',false)
 // Continuous nasal tissue volumes keep the bridge, alar wings and tip readable
 // from 0/45/90 degrees. Boundaries collapse into the same head surface.
 const noseMat=skinMat
 const noseTint=skin.clone().lerp(C(f?0xd9938c:0xb56d67),.18)
 patch(h,'鼻梁 · 连续体积',noseMat,22,34,(u,v)=>{
  const a=u*2-1,b=v*2-1
  const x=a*(i===2?3.8:5.4+(1.18*(1-b*b))),y=ny-18.5+b*24.5
  const dome=Math.sqrt(max(0,1-a*a))*Math.sin(PI*v)
  const z=surface(x,y)+.42*dome*dome
  return [x,y,z,noseTint.clone().multiplyScalar(.96+.08*dome)]
 })
 patch(h,'鼻尖 · 鼻翼体积',noseMat,28,16,(u,v)=>{
  const a=u*2-1,b=v*2-1
  const x=a*(i===2?7.8:9.2),y=ny-1.6+b*5.4
  const dome=Math.sqrt(max(0,1-a*a))*Math.sqrt(max(0,1-b*b))
  const z=surface(x,y)+1.02*dome
  const c=noseTint.clone().multiplyScalar(.93+.12*dome)
  c.r*=1+.06*(1-b);c.b*=1-.05*(1-b)
  return [x,y,z,c]
 })
 const mouthLine=mat('口裂 · 湿润阴影',.37)
 curve(h,'口裂 · 湿润阴影',mouthLine,Array.from({length:25},(_,k)=>{
  const t=k/24*2-1,x0=t*mouthHalf*.92,y=lipCentre(t)+.11,x=x0+identityAt(x0,y).x
  return [x,y,surface(x,y)+(i===2?1.0:(i===1||i===6)?1.45:.88)]
 }),.34,C(0x4b252b))
 // Two shallow nostril openings break the unbroken nose highlight and keep
 // the alar wings legible under a soft key light.
 const nostril=mat('鼻孔 · 湿润阴影',.40);nostril.transparent=true;nostril.opacity=f?.72:.82;nostril.depthWrite=false;nostril.forceSinglePass=true
 const nostrilTone=C(f?0x86565c:0x43272a)
 // The fitted female albedo already carries a soft alar occlusion. A second
 // dark insert made the nostrils read as two painted bars in the frontal view,
 // so retain the geometric opening only on the casts that need the extra
 // depth cue.
 for(const side of [-1,1])patch(h,'鼻孔 · '+(side<0?'右':'左'),nostril,12,4,(u,v)=>{
  const q=u*2-1,nx=f?8.9:9.5,nw=f?1.85:3.15,x=side*(nx+q*nw),y=ny-2.4+(v-.5)*(f?1.75:2.45)
  const z=surface(x,y)+(f?1.12:.43)+.24*sin(PI*v)*(1-q*q)
  const edge=.62+.38*(1-q*q)*sin(PI*v)
  return [x,y,z,nostrilTone.clone().multiplyScalar((f?.38+.16*v:.56+.22*v)*edge)]
 },side<0)

 for(const sign of [-1,1]){
  rootBlend(patch(h,'耳廓',tissue,78,49,(u,r)=>pinna(u,r,sign,i,f,envelope,T.Color),sign>0),T.BufferAttribute,envelope,h.userData.chin)
 }
 if(i===6){
  // All values in head millimetres. Construct the pads against the same
  // nasal surface as the face, before its common vertical calibration.
  const metal=mat('钛银 · 镜架',.28,.57),steel=C(0xb7bfc4),joint=C(0x787773)
  const pad=mat('柔性硅胶 · 鼻托',.49),clear=C(0xd5bba6)
  pad.transparent=true;pad.opacity=.54;pad.depthWrite=false;pad.forceSinglePass=true
  const glass=mat('防反射镜片',.18),coating=C(0xb1c6cf)
  glass.transparent=true;glass.depthWrite=false;glass.opacity=.033;glass.forceSinglePass=true
  const rim=(s,a,r=1)=>{
   const p=r*Math.sign(cos(a))*pow(abs(cos(a)),.66),q=r*Math.sign(sin(a))*pow(abs(sin(a)),.79)
   return [s*(32+21.8*p),-2.4+12.6*q+.88*p,97.3-4.55*p+.42*q+1.35*(1-r*r)]
  }
  for(const s of [-1,1]){
   const ring=sample(72,u=>rim(s,2*PI*u*71/72))
   curve(h,'银边镜框',metal,ring,.62,steel,true)
   const lens=patch(h,'透明镜片',glass,56,5,(u,v)=>[...rim(s,u*2*PI,v),coating],s>0)
   lens.castShadow=lens.receiveShadow=false
   lens.renderOrder=1
   // The soft contact face conforms to the inclined bridge. The head
   // pivot is captured by the convex outer face, 2.16 mm above the skin.
   const padAt=(u,v)=>{
    const a=2*PI*u,b=PI*(v-.5),t=sin(a)*cos(b)
    const x=s*(8.65-1.12*t+2.54*cos(a)*cos(b)),y=-10.4+5.32*t
    return [x,y,surface(x,y)+1.08*(1+sin(b)),clear]
   }
   const cushion=patch(h,'硅胶鼻垫',pad,22,10,padAt,s<0)
   cushion.castShadow=false
   const [x,y,z]=padAt(0,1)
   curve(h,'鼻托',metal,[rim(s,PI),[s*9.9,-3.5,99.2],[s*11.15,-6.4,z+2.74],[x,y,z-.28]],.73,joint)
   // Build a flared endpiece, a working-height pivot and a separate
   // curved temple. The earpiece clears the top of the helix and then
   // returns into the groove between the pinna and the skull.
   const end=rim(s,.31),hinge=[s*62.0,end[1]+.4,86.75]
   curve(h,'镜腿',metal,[end,[s*58.0,end[1]+.13,91.85],[s*61.0,hinge[1],89.52],hinge],1.08,steel)
   const pin=patch(h,'镜铰',metal,14,6,(u,v)=>{
    const a=u*2*PI,k=Math.round(6*v),r=[.01,1.12,1.23,1.24,1.23,1.12,.01][k]
    return [hinge[0]+r*cos(a),hinge[1]+[-2.24,-2.23,-1.98,0,1.98,2.23,2.24][k],hinge[2]+r*sin(a),k===1||k===5?joint:steel]
   },true)
   pin.castShadow=false
   // The temple follows the superior helix instead of lifting into empty
   // space behind the brow. The old 20mm rise read as a floating silver
   // line in profile. Keep the arm at the ear's physical height, then let
   // the soft end return into the hair at the occiput.
   const top=[s*74.2,8.2,-7.5]
   curve(h,'镜腿',metal,[hinge,[s*65.0,hinge[1]+.2,81.5],[s*70.5,6.2,58],[s*74.6,7.4,22],[s*74.3,8.1,4.5],top],.97,steel)
   curve(h,'镜腿',metal,[top,[s*73.9,8.45,-13.3],[s*73.3,7.7,-20.8],[s*72.8,5.8,-26],[s*71.8,2.6,-29.6],[s*70.2,-1.8,-31.2]],1.33,C(0x584d48))
  }
  curve(h,'双镜鼻梁',metal,[rim(-1,PI-.35),[-5,4.9,103.2],[0,5.94,103.9],[5,4.9,103.2],rim(1,PI-.35)],.91,steel)
 }else if(i===0){
  const chrome=mat('拉丝银 • 镜框',.26,.56),silver=C(0xb6bdc2)
  for(const s of [-1,1]){
   const ring=sample(69,u=>{
    const a=2*PI*u*68/69,p=Math.sign(cos(a))*pow(abs(cos(a)),i===6?.66:.78),q=Math.sign(sin(a))*pow(abs(sin(a)),.79)
    return [s*(34+25.7*p),-2.4+(i===6?15.3:18)*q+p,100-5.8*p]
   })
   curve(h,'银边镜框',chrome,ring,i===6?.59:.81,silver,true)
   curve(h,'镜腿',chrome,[[s*59,5,94],[s*69,5,87],[s*77,6,42],[s*79,8,-7],[s*80,-7,-26]],1.06,silver)
   curve(h,'鼻托',chrome,[[s*9,-3,105],[s*11,-3,97],[s*10,-7,93]],1.35,C(0xaa9b88))
  }
  curve(h,'双镜鼻梁',chrome,[[-9,3,105],[0,6,106],[9,3,105]],.94,silver)
 }

 return eyesForCast(h,skull,skinMat,surface,patch,mat,curve,i,ex,tilt,ap)
}
