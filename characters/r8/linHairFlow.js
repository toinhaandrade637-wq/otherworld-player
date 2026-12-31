import {lightHair} from './hairLight.js'
// 林序 · asymmetric side part. All control points in mm, eye line y=0.
// A close cut follows the cranial table. Longer hair grows out of it as
// layered, independently combed ribbons, with sub-millimetre tip breakup.
// Geometry, hair coverage and shaft variation are procedural. Tones at
// the 3D vertices and short longitudinal samples come from Lin's own
// fitting sheet. There is no view-dependent portrait or billboard.
import * as T from './three.js'
import {vertices,strips} from './linHairPigment.js'
const {PI,sin,cos,pow,sqrt,abs,max,min,exp}=Math,TAU=2*PI
const v=(...a)=>new T.Vector3(...a)
const mix=(a,b,t)=>a+(b-a)*t,sat=t=>min(1,max(0,t))
function smooth(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const rng=s=>(a=0,b=1)=>mix(a,b,(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
const gauss=x=>exp(-x*x)

// Decode the custom palette in scene-linear space. Retaining RGB vertex
// attributes keeps all colour controls and animated GLB exports intact.
const palette=Array.from({length:256},(_,i)=>{
 const y=7+(i&63)/.96
 const [r,g,b]=[[-.3,-1.1,2.7],[1,-1.2,1.1],[2,-1.05,-.2],[4.4,-1.25,-2]][i>>6]
 return new T.Color().setRGB((y+r)/255,(y+g)/255,(y+b)/255,T.SRGBColorSpace)
})
function dye(tint,order){
 const data=atob(vertices[order])
 if(data.length*3>tint.length)return
 for(let i=0;i<data.length;i++){
  const t=i*3,chip=palette[data.charCodeAt(i)]
  const strength=(tint[t]+tint[t+1]+tint[t+2])/(order===1?.048:.082)
  const gain=order===0?.59:1.68*pow(max(.24,min(6.3,strength)),order===3?.69:.52)
  const relief=order===3?.2:.092
  tint[t]=chip.r*gain+tint[t]*relief
  tint[t+1]=chip.g*gain+tint[t+1]*relief
  tint[t+2]=chip.b*gain+tint[t+2]*relief
 }
}
function cuticles(){
 // Each sixteenth is a different sample of curving, partially overlapping
 // fibres. The alpha envelope is continuous across both axes and survives
 // minification without the dotted mask left by alpha clipping.
 const width=512,height=256,data=new Uint8ClampedArray(width*height*4),r=rng(54289)
 const bands=atob(strips)
 const average=Array.from({length:16},(_,slot)=>{
  let y=0
  for(let i=0;i<1920;i++)y+=7+(bands.charCodeAt(slot*1920+i)&63)/.96
  return y/1920
 })
 const stations=Array.from({length:width},()=>[r(),r(),r(0,TAU),r(.57,.92)])
 for(let y=0;y<height;y++)for(let i=0;i<width;i++){
  const x=i%32/31,t=y/(height-1),j=(y*width+i)*4
  const wave=1.55*sin(t*6.2+i*.072)+1.36*sin(t*9.8+i*.19)
  const [depth,chroma,phase,stop]=stations[(width+i+Math.round(wave))%width]
  const slot=i>>5
  const code=bands.charCodeAt(slot*1920+Math.round(79*t)*24+Math.round(23*x))
  const streak=(7+(code&63)/.96)/average[slot]
  const pigment=151+68*chroma+57*(streak-1)+15*cos(phase+9*t)+7*cos(26*t+i*.58)+r(-5,5)
  const edge=pow(4*x*(1-x),.68)
  const coverage=smooth(0,.17,t)*smooth(stop+.079,stop-.14,t)
  data[j]=pigment;data[j+1]=pigment;data[j+2]=pigment
  data[j+3]=255*coverage*edge*(.29+.7*depth)
 }
 const m=new T.DataTexture(new Uint8Array(data.buffer),width,height,T.RGBAFormat)
 m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter
 m.anisotropy=4;m.colorSpace=T.SRGBColorSpace;m.needsUpdate=true;m.name='林序 · 发丝密度'
 return m
}
function geometry(){
 const p=[],n=[],uv=[],tint=[],ix=[]
 function put(q,normal,c,gain,u,v){
  p.push(.001*q.x,.001*q.y,.001*q.z)
  n.push(normal.x,normal.y,normal.z)
  tint.push(c.r*gain,c.g*gain,c.b*gain)
  uv.push(u,v)
 }
 function strip(count,jump=2){
  const end=p.length/3
  for(let j=end-count;j<end-1;j++)ix.push(j-jump,j,j+1,j-jump,j+1,j+1-jump)
 }
 function attach(group,name,material,order,shadow=false){
  dye(tint,order)
  const g=new T.BufferGeometry()
  g.setIndex(ix)
  for(const [id,a,size] of [['position',p,3],['normal',n,3],['color',tint,3],['uv',uv,2]])g.setAttribute(id,new T.Float32BufferAttribute(a,size))
  const mesh=new T.Mesh(g,material)
  mesh.name=name;mesh.castShadow=shadow;mesh.receiveShadow=shadow;mesh.renderOrder=order
  group.add(mesh)
 }
 return {put,strip,attach}
}
const cranium=[[-96,42,78,-27],[-71,59,81,-68],[-51,67,83,-86],[-32,72,85,-98],[-14,75,85,-104],[0,76,84,-105],[23,77,88,-103],[53,75,81,-94],[79,69,67,-82],[105,54,50,-67],[121,34,26,-46],[132,1,-7,-9]]
function contour(y){
 let i=1
 while(i<cranium.length-1&&cranium[i][0]<y)i++
 const a=cranium[i-1],b=cranium[i],f=sat((y-a[0])/(b[0]-a[0]))
 const blend=(x,y)=>sqrt(mix(x*x,y*y,f))
 return [blend(a[1],b[1]),.5*blend(a[2]-a[3],b[2]-b[3]),.5*mix(a[2]+a[3],b[2]+b[3],f)]
}
function hairline(a){
 const x=abs(Math.atan2(sin(a),cos(a)))
 return 68+3*sin(a*6+.5)+1.3*cos(12*a)-20*smooth(.49,1.04,x)
  -53*smooth(1.03,1.28,x)+21*smooth(1.37,1.56,x)
  -57*smooth(1.68,2.34,x)-35*smooth(2.1,2.86,x)
}
function scalp(a,t,lift=0){
 const angle=t*Math.acos((hairline(a)-20)/112),q=sin(angle)
 const axis=v(sin(a)*q+.175*(1-t)**2,cos(angle),cos(a)*q-.25*(1-t)**2).normalize()
 const b=Math.atan2(axis.x,axis.z),y=20+112*axis.y
 const [w,d,center]=contour(y)
 const z=center+d*cos(b)*(1+.31*sin(b)**2*smooth(-.1,.14,cos(b)))
 const h=1.9+5.3*smooth(1,.22,t)+.78*sin(b*11+5*t)
 return v(w*sin(b),y,z).addScaledVector(axis,h+lift)
}
function tuck(p,phase,offset){
 // Below the parietal ridge locks bend inward behind the exposed ear.
 // Restrain the outer roll to an ovoid at the back of the head.
 const nape=smooth(-20,-76,p.y)
 const ear=smooth(-28,-2,p.z)*smooth(15,4,p.z)*smooth(21,-7,p.y)
 p.x*=1-.24*ear
 const crown=smooth(48,145,p.y)
 const radius=Math.hypot(p.x/(90-32*nape-31*crown),(p.z+9)/(110-30*nape-36*crown))
 const fold=smooth(3,-34,p.z)*smooth(.91,1.22,radius)
 const radiusLimit=.5*(1+radius+sqrt((1-radius)**2+.03))
 const ratio=mix(1,1/radiusLimit,fold)
 p.x*=ratio;p.z=(p.z+9)*ratio-9
 const occiput=smooth(-33,-71,p.y)*smooth(-27,-65,p.z)
 p.y+=occiput*(12.54+3.4*sin(phase)+2.7*offset)
 p.z+=occiput*(2.7+2.8*cos(phase*1.41))
 // Clip in the direction of growth. Variance belongs to a guide and
 // therefore stays attached to it through turns and camera transitions.
 if(p.y<29&&p.z>-17&&p.z<67){
  const clip=smooth(-11,10,p.z)*smooth(29,-10,p.y)*smooth(67,36,p.z)
  const arc=sin(phase*2.15+1.7*offset)
  const curve=p.z+clip*(.18*(23-p.z)+2.5*arc)
  const [w,d,zc]=contour(p.y)
  const s=sat((curve-zc)/(1.28*d))
  const r=w*sqrt(1-s*s)
  p.x=mix(p.x,Math.sign(p.x)*(r+.19+1.64*offset),.76*clip)
  p.z=curve
  p.y+=clip*(9.48+6.2*cos(1.32*phase)+4.1*offset+abs(curve-23)*.17)
 }
 // A rightward turn at the part leaves the broad side free to rise.
 const front=smooth(-15,58,p.z),lift=smooth(-29,-67,p.x)*front*gauss((p.y-55)/38)
 const part=gauss((p.x-28)/27)*smooth(32,80,p.y)*front
 p.x+=6.2*part-2.1*lift
 p.y+=6.6*lift+1.55*part
 p.z-=front*(smooth(54,100,p.z)*smooth(5,60,p.y)*3.2+4*lift)
 return p
}
function outward(p){
 return v(1.24*p.x,max(-65,p.y-18)*.76,p.z+9).normalize()
}

export function linHair(head){
 const group=new T.Group();group.name='林序 · 自然七三分';head.add(group)
 const dense=geometry(),body=geometry(),veil=geometry(),filaments=geometry()
 const r=rng(562833),base=new T.Color(0x171418)
 const layerCount=23,steps=150
 for(let j=0;j<=layerCount;j++){
  const t=j/layerCount
  for(let k=0;k<=steps;k++){
   const a=(k/steps-.5)*TAU
   const edge=smooth(.66,1.21,abs(a))
   // Keep the crown cap slightly proud of the skull so the dense root layer
   // cannot collapse into a bald-looking dark shell between the visible locks.
   // The lift fades before the hairline, preserving a believable forehead gap.
   const crownLift=2.35*(1-smooth(.68,.94,t))
   const p=scalp(a,t,crownLift-(5+3*edge)*smooth(.76,1,t))
   p.y+=edge*9.5*smooth(.76,1,t)
   const shade=.67+.22*cos(a*5+t*3)+r(-.09,.11)
   dense.put(p,outward(p),base,shade,0,0)
  }
  if(j)dense.strip(steps+1,steps+1)
 }
 // Transport a local frame along the actual growth direction. Each shaft
 // has an independent bend, drift, twist and termination, but shares the
 // broad direction and curvature of the guide.
 function comb(guide,width,count,settings={}){
  const {n=19,thick=1,brightness=1,spread=.32,sheen=.43,fly=0,haze=false}=settings
  const spline=new T.CatmullRomCurve3(guide.map(p=>p.isVector3?p:v(...p)),false,'centripetal')
  spline.arcLengthDivisions=64
  const rib=[]
  for(let j=0;j<=n;j++){
   const f=j/n,p=spline.getPointAt(f)
   const d=spline.getTangentAt(f),normal=outward(p)
   const side=v().crossVectors(d,normal).normalize()
   if(j){
    const prev=rib[j-1].side
    if(prev.dot(side)<0)side.negate()
    side.lerp(prev,.63).addScaledVector(d,-.63*prev.dot(d)).normalize()
   }
   const out=v().crossVectors(side,d).normalize()
   if(out.dot(normal)<0)out.negate()
   rib.push({f,p,d,normal,side,out})
  }
  for(let m=0;m<count+fly;m++){
   const stray=m>=count||haze,outer=m>=count*.61||haze,buf=stray?filaments:outer?veil:body
   const slot=Math.floor(r(0,16)),phi=r(0,TAU)
   const offset=r(-1,1),drift=r(-1,1)*spread
   const lift=(stray?r(2.2,6.2):outer?r(.9,3.9):r(-3.9,.69))*thick
   const half=(stray?r(.16,.52):outer?r(.83,2.6):r(2.2,4.7))*thick
   const bend=(stray?r(3,8):r(1.4,4.2))*thick
   const twist=r(-.84,.84),yaw=r(-.56,.56)
   const pigment=new T.Color(r()<.63?0x2d2c2f:0x342e2e)
   const lum=r(.68,1.58)*brightness*(outer?1.19:.78)
   const crest=sheen+r(-.082,.082)+.036*offset,fall=r(.055,.139),peak=r(.36,1.86)
   const end=r(.74,.985)
   for(let j=0;j<=n;j++){
    const {f,p,d,side,out,normal}=rib[j]
    const back=sin(f*PI),phase=f*5.9+phi
    const curl=f*f*thick*(1.8*sin(phase*1.16+3.1*offset)+1.47*cos(phase*.55))
    const u=width*(offset*(.42+.52*f+.32*back)+drift*(f-.32))+bend*(.66*sin(phase)+.38*sin(.49*phase+1.4))+curl
    const h=lift*(.42+.58*back)+bend*.56*cos(phase)-1.1*offset*offset
    const driftLength=smooth(.49,.93,f)*(4.2*offset+4.5*sin(phi))
    const q=p.clone().addScaledVector(side,u).addScaledVector(out,h+curl*.24).addScaledVector(d,driftLength)
    const slit=side.clone().applyAxisAngle(d,yaw+twist*f+.11*sin(phase))
    // An anisotropic lobe travels with each curved fibre. Its strength
    // is modulated by neighbouring fibres and the depth of this layer.
    const glint=peak*gauss((f-crest)/fall)
    const tangent=abs(d.x*.47+d.y*.72+d.z*.52)
    const lobe=.21+.82*gauss((tangent-.24)/.24)
    const pale=outer&&m%5===0?1.54:1
    const strand=gauss((offset-.47)/.21)+gauss((offset+.33)/.35)*.49
    const luma=lum*pale*(.51+.29*back+1.27*glint*lobe)*(.82+.18*sin(phase)+.17*normal.y)*(.93+.68*strand)
    const brow=smooth(38,13,q.y)*smooth(66,89,q.z)*gauss((q.x-20)/42)
    const size=half*(1-.28*brow)*(.4+.69*smooth(0,.24,f))*(1-.93*smooth(.58,1,f))*(1+.18*sin(phase*2.1))
    for(const dir of [-1,1]){
     const pt=tuck(q.clone().addScaledVector(slit,size*dir),phi,offset)
     // Keep only a few strays above the skull where a part lifts.
     if(stray&&pt.x>25){
      const radial=Math.hypot(pt.x/91,max(0,pt.y-42)/94)
      const pull=.61*smooth(.975,1.065,radial)
      pt.x*=1-.065*pull
      pt.y-=5.8*pull
     }
     buf.put(pt,normal,pigment,luma*(1+.61*brow),(slot+.5+.47*dir)/16,min(.999,f*end+.129*brow))
    }
    if(j)buf.strip(2)
   }
  }
 }
 // Occipital taper, sideburns and a broken hairline. Ears are deliberately
 // uncovered. The long nape blends into a much shorter temple cut.
 for(let k=0;k<109;k++){
  const a=TAU*((k+r(-.28,.28))/109-.5),x=abs(a)
  const long=x>1.81,front=x<1.03
  const b=r(-.11,.15),pts=[]
  for(let i=0;i<=7;i++){
   const f=i/7,t=.16+.84*f
   const turn=a+.36*(1-f)+b*sin(TAU*f)*.49
   const lift=(long?7:6)*sin(f*PI)+1.1*f-.41
   pts.push(scalp(turn,t,lift))
  }
  const tip=pts.at(-1).clone()
  tip.y-=r(6,long?12:9)
  tip.x+=r(-1.6,1.9)+2.1*sin(a)
  tip.z+=cos(a)*r(.7,3.1)
  pts.push(tip)
  comb(pts,front?6.2:7.1,8,{n:14,thick:.93,brightness:.89,fly:1})
 }
 for(let k=0;k<47;k++){
  const a=1.01+(TAU-2.02)*k/46,x=abs(sin(a)),drift=r(-.22,.15)
  const pts=[]
  for(let i=0;i<=6;i++){
   const t=i/6
   pts.push(scalp(a+drift*t+.34*(1-t),.04+.92*t,(7.5+3*x)*sin(PI*t)-1.8))
  }
  comb(pts,10.2,8,{n:16,fly:2,brightness:.94})
 }
 // Crown: flattened drape over the small right part, with an irregular
 // ridge rising on its left side. Guides overlap rather than ending on a
 // shared central seam.
 for(const s of [-1,1]){
  const left=s<0
  for(let j=0;j<11;j++){
   const f=j/10,z=mix(-49,51,f),h=7*sin(PI*f)-6-16*(1-f)**2
   const path=[[18,100+h,z*.8],[21+s*17,(left?129:123)+h,z*.92],
    [18+s*41,(left?139:119)+h,z-5],[13+s*66,(left?124:96)+h,z-16],
    [s*(51+24*f),88+h,z-20],[s*(53+32*f),56+h,z-26],[s*(46+32*f),20+h,z-31]]
   comb(path,10,10,{n:19,brightness:left?1.13:1,fly:1})
  }
 }
 // Side sweeps behind the part and curved temple tresses.
 for(const s of [-1,1]){
  comb([[s*13,119,27],[s*42,112,43],[s*68,88,42],[s*84,60,23],[s*88,36,2],[s*84,16,-28],[s*76,4,-48]],13,29,{fly:6})
  comb([[s*31,100,35],[s*62,81,56],[s*77,45,39],[s*81,19,29],[s*79,-5,25],[s*76,-14,24]],5,19,{thick:.86,fly:4})
 }
 for(const s of [-1,1]){
  // Short over-ear tracks grow into the narrow point of each sideburn.
  for(let i=0;i<8;i++){
   const u=i/7,a=1.11+.55*u
   comb([scalp(a*s,.55),scalp(a*s,.68,4),scalp(a*s,.81,5),scalp(a*s,1,2.7),
    [s*76, -16+32*smooth(0,.78,u),28-35*u]],
      4.8,8,{n:14,thick:.73,brightness:.83,fly:1})
  }
 }
 // Back-combed sections contour the occiput down to the nape.
 for(let i=0;i<25;i++){
  const a=mix(1.73,TAU-1.73,i/24)
  const end=scalp(a,1,4)
  end.y-=r(7,9)
  comb([scalp(a+.08,.41),scalp(a-.07,.63,6),scalp(a,.78,7),scalp(a,.94,6),end],
    7.7,8,{n:12,thick:.94,brightness:.85})
 }
 // The right section curves out and back over the ear.
 comb([[23,104,29],[45,117,49],[70,91,59],[85,63,44],[89,41,14],[85,21,-21]],15,37,{fly:6})
 comb([[27,98,43],[44,101,76],[58,75,81],[72,55,70],[84,41,49],[94,37,15]],14,33,{fly:7,sheen:.34})
 comb([[28,81,54],[43,73,83],[53,49,79],[69,36,67],[82,29,35]],12,34,{fly:5,sheen:.61})
 comb([[27,91,46],[37,71,85],[42,46,87],[54,28,81],[68,19,67]],6.1,16,{thick:.71,fly:3})
 comb([[23,96,48],[29,78,73],[36,58,84],[51,42,86],[65,37,76],[73,38,60]],9,21,{thick:.86,fly:5})
 comb([[27,99,45],[19,88,81],[19,73,89],[26,52,92],[27,41,94]],9,17,{thick:.57,fly:4})
 // Long fringe, grown from the right towards the viewer's left. Build
 // from the soft undersides upward, leaving an opening above the right eye.
 comb([[24,97,31],[4,109,64],[-23,89,86],[-49,59,84],[-67,34,70],[-75,19,40]],15,42,{fly:7})
 comb([[22,101,36],[14,98,71],[-5,77,90],[-15,43,96],[-33,25,90],[-51,13,81]],14,48,{fly:8})
 comb([[26,103,34],[18,92,73],[8,68,92],[.5,38,96],[-10,23,95],[-24,12,94]],9.3,31,{fly:7,thick:.89})
 comb([[21,101,43],[21,87,77],[12,58,96],[4,32,99],[-4,19,96],[.4,12,96]],5.4,17,{thick:.56,fly:6})
 comb([[17,114,35],[-10,119,75],[-31,95,89],[-55,66,86],[-72,54,70],[-90,50,38]],16,37,{fly:7})
 comb([[24,108,41],[8,119,72],[-10,96,91],[-34,72,97],[-59,55,89],[-87,43,52]],13,34,{fly:7})
 comb([[21,107,41],[10,105,78],[-7,81,96],[-24,49,101],[-47,30,92],[-74,26,74]],14,41,{fly:8})
 comb([[14,109,52],[-6,98,86],[-29,66,95],[-47,36,93],[-57,29,79],[-63,21,71]],11,22,{fly:6})
 comb([[21,100,44],[26,81,72],[14,59,88],[8,37,94],[2,21,94],[-7,9,95]],6.9,13,{thick:.64,fly:4})
 comb([[23,95,42],[14,71,82],[3,44,91],[-14,19,91],[-25,12,92]],7,13,{thick:.68,fly:4})
 // Wavy overlapping ends leave soft horizontal folds on the broad side.
 comb([[19,101,49],[6,88,90],[-21,54,102],[-49,42,97],[-72,44,78],[-86,52,53]],7.8,23,{n:23,fly:5,sheen:.62,brightness:1.18})
 comb([[26,108,48],[9,99,87],[-23,78,100],[-53,75,91],[-73,68,68],[-85,61,48]],8.2,23,{n:23,fly:5,sheen:.43,brightness:1.16})
 comb([[22,115,52],[-6,127,75],[-30,108,92],[-52,87,89],[-80,83,61]],8.3,21,{n:22,fly:4,sheen:.36,brightness:1.34})
 comb([[28,94,42],[49,78,82],[71,64,76],[83,62,55],[93,53,42]],9,26,{n:21,fly:3,sheen:.28,brightness:1.31})
 // Loose rolled crest and single separated brow curl.
 comb([[28,114,35],[8,132,54],[-19,129,64],[-44,107,72],[-60,88,67],[-85,73,40]],12,38,{fly:7,brightness:1.27})
 comb([[28,108,46],[16,119,70],[-9,111,87],[-33,99,86],[-58,95,71],[-69,91,56]],8,23,{fly:5,brightness:1.32})
 comb([[26,95,42],[27,83,79],[29,65,92],[35,40,93],[34,24,93],[30,13,94]],2.4,16,{thick:.59,fly:4,spread:.41})
 comb([[23,95,38],[21,78,80],[23,57,92],[29,37,95],[32,29,95]],3,9,{thick:.39,fly:4})
 comb([[29,118,41],[17,135,38],[-2,141,34],[-27,136,30],[-53,121,34],[-66,107,33]],4.3,9,{thick:.6,brightness:1.53,fly:4})
 comb([[30,117,33],[42,121,37],[60,110,34],[76,88,31],[85,59,18]],4.3,7,{thick:.53,brightness:1.31,fly:3})
 // Separated rim filaments trace small reflected lines from crown to fringe.
 comb([[27,114,53],[11,115,74],[-8,102,89],[-38,89,93],[-61,90,81]],6.3,16,{thick:.68,haze:true,brightness:3.5,sheen:.37})
 comb([[23,115,49],[16,129,63],[-4,132,71],[-28,116,83],[-49,101,86],[-65,98,76]],5.7,12,{thick:.81,haze:true,brightness:2.5,sheen:.4})
 comb([[31,105,51],[38,100,78],[56,77,83],[79,64,64],[91,54,49]],6.4,13,{thick:.77,haze:true,brightness:2.1,sheen:.4})
 comb([[30,112,42],[16,103,78],[-6,83,98],[-37,60,101],[-59,59,93],[-76,68,71]],7,12,{thick:.81,haze:true,brightness:2.36,sheen:.52})
 // Short, dense clips behind the ear conceal the transition where the
 // helix meets the skull. Leave the front edge of the pinna unobstructed.
 for(const s of [-1,1]){
  for(let i=0;i<9;i++){
   const u=i/8,mid=55*u
   const path=[[65*s,51,6-mid],[79*s,39,-2-mid],[s*(81-7*u),22,-14-mid],
    [s*(78-13*u),2,-17-mid],[s*(75-15*u),-14-25*u,-21-mid],[s*(68-22*u),-30-46*u,-32-mid]]
   comb(path,6.7,16,{n:13,thick:.88,brightness:.72,fly:1})
  }
  for(let j=0;j<7;j++){
   const x=j/6
   comb([[58*s,15,-51],[s*(70-14*x),-9,-39-39*x],[s*(68-14*x),-38,-44-42*x],
    [s*(58-15*x),-53,-53-34*x],[s*(46-14*x),-74-4*x,-65-25*x]],8,11,{n:11,thick:.96,brightness:.67})
  }
  comb([[s*65,63,32],[s*78,48,35],[s*81,29,28],[s*80,13,23],[s*77,-8,24],[s*76,-17,24]],
   9,25,{n:15,thick:.86,brightness:.67})
  comb([[s*49,80,51],[s*67,61,58],[s*77,35,51],[s*81,17,40],[s*77,-8,27],[s*76,-16,24]],
   7,21,{n:15,thick:.92,brightness:.72})
 }
 // Fine infill laid under the crest. At the forehead the ends break
 // in small curtains beside each temple instead of a broad cut line.
 comb([[-16,91,61],[-32,72,86],[-51,48,81],[-61,28,74],[-66,15,60],[-68,9,52]],9.2,26,{n:17,brightness:.52,thick:.93})
 comb([[-43,85,47],[-60,71,67],[-70,43,65],[-75,28,51],[-79,14,37]],9,22,{n:17,brightness:.68})
 comb([[42,76,49],[54,64,71],[62,41,72],[71,24,56],[78,14,34]],8.1,28,{n:16,brightness:.6,thick:1.1})
 comb([[32,81,56],[39,67,78],[49,46,83],[58,35,77],[69,23,62]],6,17,{n:16,brightness:.6,thick:.84})
 // The part rises in three short staggered waves, then turns back across
 // the forehead. Thin highlights sit between dark overlapping sections.
 comb([[28,103,59],[17,116,74],[-4,131,73],[-26,124,69],[-49,104,78],[-76,92,67]],10,35,{n:22,brightness:1.37,sheen:.33,fly:5})
 comb([[34,116,52],[25,132,51],[8,141,50],[-13,145,43],[-31,135,36],[-53,118,41]],4.1,12,{n:24,brightness:1.48,thick:.51,fly:3})
 comb([[24,105,57],[9,111,87],[-10,110,90],[-32,96,93],[-48,92,89],[-73,98,70]],10,39,{n:23,brightness:.63,sheen:.19,fly:6})
 comb([[28,98,60],[20,102,85],[4,96,99],[-17,91,101],[-45,95,96],[-69,88,71]],7.5,30,{n:23,brightness:1.61,sheen:.23,fly:5})
 comb([[27,98,62],[17,93,88],[-2,84,99],[-26,83,101],[-51,87,94],[-71,77,71]],5,23,{n:22,brightness:.67,thick:.85,fly:4})
 comb([[24,89,65],[14,79,96],[-9,69,102],[-33,62,105],[-59,68,93],[-83,63,64]],8,24,{n:22,brightness:.76,sheen:.68,fly:4})
 comb([[19,84,74],[8,71,98],[-13,57,103],[-31,42,101],[-52,42,96],[-79,52,68]],8.6,24,{n:22,brightness:.63,sheen:.57,fly:5})
 comb([[5,81,65],[-15,61,95],[-33,40,99],[-52,32,98],[-74,34,79],[-86,48,52]],6.2,20,{n:22,brightness:.96,thick:.84,fly:6})
 comb([[30,99,52],[33,92,78],[53,85,87],[69,74,73],[78,55,53],[86,53,42]],6.7,23,{n:22,brightness:1.24,sheen:.29,fly:5})
 comb([[29,94,59],[41,81,83],[53,63,85],[69,48,81],[85,42,64],[93,47,54]],8.1,25,{n:22,brightness:.72,sheen:.49,fly:6})
 comb([[26,84,71],[30,71,86],[42,57,90],[60,49,82],[78,52,66],[88,64,45]],5.2,19,{n:22,brightness:.71,sheen:.26,fly:4})
 comb([[30,94,65],[31,84,84],[44,70,92],[69,46,80],[85,38,53]],3.7,10,{n:21,brightness:2.23,thick:.64,haze:true})
 comb([[24,83,51],[26,69,84],[33,57,94],[37,36,95],[35,21,95],[30,14,94]],1.52,11,{n:19,thick:.7,brightness:.78,fly:2})
 // The tips of two loose waves turn up at the temples. Keep the larger
 // curve near the part, then scatter narrower pieces over the outer turn.
 comb([[26,98,64],[22,100,83],[7,86,99],[-18,81,102],[-45,88,95],[-60,91,86],[-72,83,71]],6.7,25,{n:24,sheen:.17,brightness:.69,fly:4})
 comb([[25,99,62],[18,97,87],[0,90,100],[-28,89,104],[-51,95,94],[-70,93,66]],3,13,{n:24,sheen:.17,brightness:1.67,thick:.76,fly:2})
 comb([[-13,73,86],[-37,53,102],[-55,53,95],[-69,67,82],[-84,64,64]],6.2,17,{n:16,sheen:.55,brightness:.87,thick:.94,fly:6})
 comb([[-40,65,71],[-62,56,88],[-71,42,75],[-83,43,58],[-88,54,43]],4.3,13,{n:17,brightness:1.64,thick:.76,fly:5})
 comb([[29,106,61],[37,97,86],[49,84,89],[67,82,79],[81,66,60]],4.2,15,{n:19,sheen:.28,brightness:.7,thick:.82,fly:4})
 comb([[35,92,57],[43,78,83],[59,70,87],[74,63,68],[86,68,54]],5.8,11,{n:17,sheen:.38,brightness:1.6,thick:.68,fly:4})
 comb([[10,64,83],[5,46,99],[-12,25,99],[-24,14,97],[-30,5,95]],4.3,10,{n:16,brightness:.66,thick:.5,fly:3})
 comb([[3,67,90],[1,42,101],[-6,26,99],[-12,9,96]],3.1,7,{n:16,brightness:.73,thick:.47,fly:2})
 comb([[-4,71,86],[-8,48,98],[-20,30,99],[-38,27,98],[-59,23,87]],7,11,{n:18,brightness:.78,thick:.8,fly:4})
 // Flyaway hooks on the left break the outline in small uneven
 // intervals. Adjacent returns merge into the underside of each roll.
 comb([[32,110,63],[19,113,81],[0,115,88],[-24,102,96],[-45,85,94],[-63,81,83],[-80,88,70]],8.7,19,{n:21,brightness:1.27,sheen:.38,fly:5})
 comb([[31,107,66],[21,120,76],[0,119,85],[-26,102,97],[-42,82,96],[-62,77,86]],4.7,14,{n:23,brightness:1.77,sheen:.31,fly:4})
 comb([[-16,87,87],[-32,64,99],[-53,59,98],[-74,65,77],[-80,80,59]],7.4,18,{n:19,brightness:1.62,sheen:.47,fly:7})
 comb([[-43,85,68],[-59,69,85],[-74,58,62],[-84,63,46],[-86,70,37]],4.6,12,{n:17,thick:.75,brightness:1.36,sheen:.54,fly:6})
 comb([[-17,67,77],[-39,47,98],[-60,43,92],[-75,50,75],[-82,63,54]],6.1,18,{n:21,brightness:.68,sheen:.43,fly:3})
 comb([[-31,68,75],[-47,48,97],[-64,43,91],[-81,47,71],[-91,57,51]],5.4,11,{n:17,brightness:1.53,sheen:.51,fly:6})
 comb([[21,90,66],[11,69,94],[3,42,99],[-8,25,98],[-28,13,98],[-49,15,87]],7.8,13,{n:22,brightness:.81,thick:.77,fly:4})
 comb([[28,101,67],[32,81,92],[48,61,91],[69,56,83],[85,62,59]],7.4,17,{n:19,brightness:1.09,thick:.87,fly:5})
 // The crest throws small warm highlights across the darker front roll.
 comb([[31,107,64],[25,108,85],[13,102,94],[-11,94,99],[-33,96,98],[-53,101,94]],6.1,27,{n:21,brightness:.57,sheen:.34,thick:1.01,fly:5})
 comb([[28,109,56],[18,114,83],[3,116,97],[-20,111,101],[-51,91,94],[-61,88,81]],6.7,17,{n:21,brightness:1.96,sheen:.19,thick:.87,fly:4})
 comb([[34,104,61],[25,105,83],[9,97,103],[-10,93,109],[-21,94,106]],3.9,16,{n:21,brightness:2.21,sheen:.31,thick:.63,fly:3})
 comb([[22,100,53],[17,91,87],[8,78,102],[-10,67,104],[-32,64,102],[-53,71,101]],6.8,17,{n:20,brightness:.69,sheen:.54,thick:.94,fly:5})
 comb([[34,110,43],[49,116,69],[65,96,72],[79,78,59],[87,43,45]],6.4,17,{n:18,brightness:1.34,sheen:.41,fly:4})
 comb([[31,124,21],[9,137,25],[-12,145,21],[-31,139,29],[-48,134,33]],4.6,11,{n:21,brightness:1.62,sheen:.53,thick:.44,fly:3})
 // Independent sheets crossing the part, followed by lifted baby hair.
 // Append after all sampled guides to keep the colour lookup stable.
 comb([[22,112,45],[16,124,67],[1,117,89],[-6,92,97],[-12,63,103],[-22,39,102],[-44,21,95]],5.4,12,{n:25,thick:.63,brightness:1.41,fly:7})
 comb([[21,104,63],[24,100,83],[19,81,98],[8,41,103],[-5,20,100],[-11,10,97]],3.7,10,{n:24,thick:.51,brightness:.88,fly:4})
 comb([[22,109,50],[32,105,83],[33,81,97],[29,51,101],[21,23,95],[14,12,97]],2.9,8,{n:20,thick:.5,fly:5})
 comb([[27,95,64],[41,91,90],[51,66,91],[56,41,87],[69,20,72],[83,17,55]],4.9,13,{n:22,thick:.63,fly:6})
 comb([[24,117,49],[32,126,67],[49,115,72],[69,85,68],[84,72,53],[92,65,32]],3.2,9,{n:24,thick:.43,brightness:1.18,fly:7})
 comb([[19,115,43],[2,137,57],[-21,138,61],[-44,125,66],[-62,101,68],[-75,87,67]],5.1,9,{n:26,thick:.57,fly:9})
 comb([[13,107,71],[-8,95,100],[-33,73,104],[-55,65,98],[-77,61,81],[-94,66,56]],5.6,10,{n:26,thick:.67,fly:5})
 comb([[-21,106,80],[-38,86,101],[-54,52,95],[-61,36,87],[-76,28,70],[-93,33,46]],3.6,10,{n:23,thick:.49,fly:7})
 comb([[-28,97,76],[-63,78,84],[-82,50,53],[-88,35,39],[-95,22,20]],3.4,8,{n:21,thick:.54,fly:6})
 // Taper the hair down in front of the helix. The last guides
 // remain on the skull surface as the camera crosses the profile.
 for(const s of [-1,1])for(let j=0;j<7;j++){
  const z=12+3.7*j
  comb([[s*59,60,z+6],[s*74,46,z+7],[s*81,24,z+2],
    [s*(80-.27*j),7,z],[s*(78-.2*j),-4-j,z+2],
    [s*(76-.25*j),-12-11*Math.sin(Math.PI*j/6),z+2+j*.43]],
   3.3,9,{n:17,thick:.53,brightness:.74+(.08*j),fly:1})
 }
 // The clipped undergrowth follows the cranium. Scatter short tips
 // across the temple, continuing behind the top of the helix.
 const border=rng(25913)
 for(const s of [-1,1]){
  for(let i=0;i<119;i++){
   const a=mix(.89,1.66,(i+border())/119)
   const y=24-33*smooth(.88,1.26,a)+25*smooth(1.34,1.546,a)
   const tip=y+border(-6,6)+2.1*cos(47*a)+1.87*sin(29*a+s)
   const drift=border(.009,.079),rise=border(23,42),bend=border(-.04,.03)
   const slot=Math.floor(border(0,16)),width=border(.37,1.69),gain=border(.54,1.6)
   for(let k=0;k<=8;k++){
    const t=k/8,h=tip+rise*(1-t)
    const [w,d,zc]=contour(h)
    const lift=1.14+2.5*sin(PI*t)
    for(const dir of [-1,1]){
     const b=a+drift*(1-t)+bend*sin(PI*t)+dir*width/d*(1-.53*t)
     const q=v(s*(w+lift)*sin(b),h,zc+(d+lift)*cos(b)*(1+.31*sin(b)**2*smooth(-.1,.14,cos(b))))
     veil.put(q,outward(q),base,gain,(slot+.5+.46*dir)/16,.109+.866*t)
    }
    if(k)veil.strip(2)
   }
  }
 }
 // A few tapered locks break the undercut where it meets the cheek.
 for(const s of [-1,1]){
  comb([[s*45,79,56],[s*64,59,71],[s*74,37,63],[s*79,19,51],[s*80,11,42],[s*79,4,38]],3.7,9,{n:17,thick:.5,fly:3})
  comb([[s*63,74,32],[s*79,58,39],[s*84,26,34],[s*81,10,28],[s*79,-8,23],[s*77,-16,19]],2.4,8,{n:15,thick:.49,fly:3})
 }
 // The light side of the part separates into a pair of soft S-curves.
 // Leave the forehead visible beneath the fine centre loop.
 comb([[26,94,59],[34,80,82],[46,63,92],[55,42,92],[65,26,83],[77,19,62],[82,16,38]],
  5.2,18,{n:21,thick:.65,fly:4,sheen:.66,brightness:.81})
 comb([[24,86,63],[30,62,94],[40,45,97],[52,31,92],[63,20,80],[75,12,62]],
  3.9,11,{n:19,thick:.51,fly:4,sheen:.41,brightness:.95})
 comb([[27,88,69],[26,73,91],[28,52,97],[35,33,97],[47,24,93],[54,19,88]],
  2.2,8,{n:21,thick:.49,fly:4,brightness:1.08})
 comb([[19,95,60],[22,87,88],[20,52,98],[13,32,100],[6,22,102],[3,14,98]],
  2.5,8,{n:20,thick:.49,fly:2,brightness:.95})
 comb([[22,100,65],[24,82,92],[19,57,101],[6,33,101],[-6,16,99],[-13,11,96]],
  3.8,10,{n:22,thick:.61,fly:4,brightness:.83})
 comb([[31,110,42],[57,116,60],[74,95,58],[87,74,48],[89,53,29],[84,34,9]],
  6.1,9,{n:21,thick:.75,fly:3,sheen:.42,brightness:.88})
 const black=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.91,specularIntensity:.19})
 black.name='林序 · 发根'
 dense.attach(group,'枕骨与鬓角',black,0,true)
 const tex=cuticles()
 const fibre=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,map:tex,transparent:true,depthWrite:false,roughness:.56,clearcoat:.08,clearcoatRoughness:.28,specularIntensity:.34})
 fibre.forceSinglePass=true;fibre.name='林序 · 发丝'
 body.attach(group,'底层发束',fibre,1)
 veil.attach(group,'表层发束',fibre,2)
 const grazing=new T.MeshPhysicalMaterial({vertexColors:true,map:tex,transparent:true,side:T.DoubleSide,depthWrite:false,roughness:.62,specularIntensity:.29})
 grazing.name='林序 · 发丝掠光';grazing.forceSinglePass=true
 filaments.attach(group,'碎发',grazing,3)
 lightHair(group)
 return group
}
