import {cheekRadius,cheekPad,anterior,jawWidth,mandible,templeUV,pinna,rootBlend} from './skinContours.js'
import {tintMap as detailSample} from './linFace.js'
import {eyesForCast} from './castGaze.js'
// Topology in millimetres, front +Z. C1 head envelope, local anatomical
// relief and calibrated local skin sampling (private project material).
import {atlas,W,H} from './complexion.js'
function tintMap(id){
 const data=atlas[id].slice()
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
 [ 0, 0,31,1.1,8.6,1.02,-35,23,-.3,2,16],
 [-3, 2,30.7,.55,9.05,.88,-32,26,4.8,.9,19],
 [-5, 1,31.8,1.25,10.4,.93,-31,21.6,1.5,1.6,18],
 [-3,-1,31,-.2,8.5,1,-34,22,-1.2,.3,16],
 [ 3, 1,32,1.5,9.3,.96,-34,24,.7,3,15],
 [ 3,-1,32,1.9,8.3,1.04,-36,23,.2,1.6,16],
 [-6, 0,31,.65,9.85,.96,-34,21.5,.05,1.25,19],
 [ 3,-1,31.45,.72,9.1,1.08,-37,23,.15,.94,16]]
// Physical pores and pigment variation are generated in head coordinates.
function patch(parent,name,mat,n,m,fn,flip=false){
 const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(3*(n+1)*(m+1)),3)
 const rgb=new T.BufferAttribute(new Float32Array(pos.array.length),3),ix=[]
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const k=i+j*(n+1),l=k+n+1
  ix.push(k,k+1,l,l,k+1,l+1)
 }
 if(flip)ix.reverse()
 if(mat.map){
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
 const f=c.female,i=c.id,[jaw,ch,ex,tilt,ap,ns,ny,mw,sm,pitch,by]=prop[i]
 h.userData.chin=[.936,.913,.898,.914,.95,.951,.971,.994][i]
 const skin=C(c.skin),flush=C(0xb4584d)
 const tissue=mat('肤色 • 耳廓',.69),skinMat=mat('肤色 • '+c.name,.7)
 tissue.map=detailSample(1)
 skinMat.map=tintMap(i)
 const size=192,finish=new Uint8Array(size*size*4),pores=new Uint8Array(size*size)
 let state=98731+i
 for(let k=0;k<size*size;k++){
  state=(Math.imul(state,1664525)+1013904223)>>>0
  const x=(k%size+.5)/size*160-80,y=(Math.floor(k/size)+.5)*190/size-120
  pores[k]=116+(state>>>27)-((state&127)<8?44:0)
  finish[k*4+1]=229-31*ga(x/16)*ga((y-ny)/23)-53*ga(x/20)*ga((y-ny+33)/8)-17*ga(x/28)*ga((y-12)/27)-11*ga((abs(x)-41)/21)*ga((y+22)/17)+(state>>>28)
 }
 const reliefMap=new T.DataTexture(pores,size,size,T.RedFormat)
 reliefMap.wrapS=reliefMap.wrapT=T.RepeatWrapping;reliefMap.repeat.set(3.1,3.4)
 const variation=new T.DataTexture(finish,size,size,T.RGBAFormat)
 for(const m of [variation,reliefMap]){m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;m.generateMipmaps=true;m.needsUpdate=true}
 skinMat.bumpMap=reliefMap;skinMat.bumpScale=.000022;skinMat.roughnessMap=variation

 const table=[[-115,.4,58.3,58.1],[-113,11.5+jaw*.12,65,40],[-109,20+jaw*.18,70,16],[-101,31.5+jaw*.43,74,-13],[-88,44.6+jaw*.54,76,-39],[-71,55+jaw*.45,79,-68],[-51,63+jaw*.26,82,-86],[-32,68+ch,85,-98],[-14,72+ch,85,-104],[0,76,84,-105],[23,77,88,-103],[53,75,81,-94],[79,69,67,-82],[105,54,50,-67],[121,34,26,-46],[132,1,-7,-9]]
 function envelope(y){
  let j=1
  while(j<table.length-1&&table[j][0]<y)j++
  const a=table[max(0,j-2)],b=table[j-1],d=table[j],e=table[min(j+1,table.length-1)]
  const len=d[0]-b[0],t=sat((y-b[0])/len)
  function herm(k){return lerp(b[k],d[k],t*t*(3-2*t))+len*t*(1-t)*((1-t)*(d[k]-a[k])/(d[0]-a[0])-t*(e[k]-b[k])/(e[0]-b[0]))}
  return [cheekRadius(i,y,herm(1)+jawWidth(i,y)),herm(2),herm(3)]
 }
 const my=ny-33-(i===3?2:0)
 function relief(x,y){
  const a=abs(x),b=a-ex,ay=y-ny
  const socket=-(f?4.32:4.87)*ga(b/20)*ga((y-2)/12)
  const cheek=(2.78+ch*.38+(i===1?.65:0))*ga((b-8)/23)*ga((y+(i===1?19:22))/18)-(f?.42:.81)*ga((b-14)/16)*ga((y+51)/20)
  const brow=(i===7?4.8:f?2.1:3.84)*ga(b/24)*ga((y-15)/8.1)
  const bridge=(10*ga((y+13)/26)+4.5*ga((y+26)/18))*ga(x/12.3)
  const tip=11.2*ga(x/10.7)*ga(ay/9)+4.2*ga(x/4.4)*ga((ay+7)/5.1)
  const wing=6.86*ga((a-11.84)/5.6)*ga((ay+3)/6)-1.44*ga((a-17+ay*.17)/2.23)*ga((ay+3)/5.45)-1.06*ga((a-11)/5.1)*ga((ay+8)/2.65)
  const chin=(i===7?4.7:3.2)*ga(x/23)*ga((y+95)/12)-1.26*ga(x/17)*ga((y-my+13)/4)
  const muzzle=5.1*ga(x/26)*ga((y-my)/15)-1.18*ga((a-mw)/6)*ga((y-my-sm)/6)
  const t=x/mw,py=my+sm*t*t+.62*ga((abs(t)-.24)/.18)-.19*ga(t/.23)+t*.3
  const p=max(0,1-t*t),lip=2.35*p*(ga((y-py-2.4)/4.3)+1.21*ga((y-py+3.5)/4.8)-.46*ga((y-py)/1.05))
  const q=b/14.3,k=max(0,1-q*q),lid=y-q*tilt
  const eye=3.54*ga(b/10.3)*ga(lid/8.7)+k*(.58*ga((lid-ap*.52*k)/1.8)+.32*ga((lid+ap*.42*k)/1.94)-.37*ga((lid-ap*.62*k-1.8)/1.28))
  return brow*.88+socket*.91+cheek+lip+eye+ns*(bridge+tip+wing+(i===4?1.1:0)*ga((a-12)/6)*ga(ay/10))+muzzle+chin
   +.61*ga((a-4.2)/2.9)*ga((y-my-12)/7)-(i===6?1.28:.81)*ga((a-18+ay*.41)/7)*ga((ay+15)/14)
   -.6*sin(x/28)*ga((y+18)/33)
   -1.15*ga((a-10.9)/3.8)*ga((ay+7.5-.19*(a-11))/2.03)
   +.46*ga((a-6)/3.6)*ga((y-py-5)/2.68)-.41*ga(x/2.85)*ga((y-py-6)/3.4)
 }
 function surface(x,y,r=envelope(y),cs=sqrt(max(0,1-sq(x/r[0])))){
  const [w,front,back]=r,rad=(front-back)/2
  return front-rad*(1-cs)+rad*sq(x/w)*(.32-.13*ga((y+72)/40))*anterior(cs)+(cs>0?(relief(x,y)+cheekPad(i,x,y))*sat(cs*1.8)**2*(3-2*sat(cs*1.8)):0)
 }

 const eyeStrip=[],chalk=C(0xffffff)
 const skull=patch(h,'面部 • 骨相',skinMat,304,272,(u,v,ix,iy)=>{
  const t=u*2-1,a=PI*t*(.364+.636*t*t*t*t),y=-115+247*(v*.72+.28*v*v)
  const r=envelope(y),x=r[0]*sin(a),z=surface(x,y,r,cos(a))
  // The ears, temples and rear skull use unmarked edge samples. Keep
  // the projected front strictly within the anterior hemisphere.
  const front=cos(a)>.18&&y<65
  const q=(abs(x)-ex)/15.8
  if(front&&abs(q)<1.2&&abs(y)<15)eyeStrip.push([iy*305+ix,x,y,q,z])
  const ambient=1.07-.215*ga((y-61)/34)-.262*ga((y+114)/16)-.119*ga((abs(x)-66)/11)-.103*ga((y-20)/22)*ga((abs(x)-39)/32)-.19*ga((abs(x)-71)/14)*ga((z-2)/21)
  // Blend out towards the ipsilateral edge. Interpolating across the atlas
  // here would pull the eyes and mouth over the back of the jaw.
  const mapX=templeUV(a,r[0],i)
  const warm=chalk.clone().multiplyScalar(ambient*(1-.15*ga((z-11)/32)*ga((y+80)/22)))
  warm.g*=1-.042*ga((y+30)/21)*ga((abs(x)-47)/21)
  warm.b*=1-.027*ga((y+30)/21)*ga((abs(x)-47)/21)
  // The source chart for Cheng contains the lower lip twice at the
  // atlas blend. Fit its vertical extent to the actual lower vermilion.
  const lipZone=ga((abs(x)/22)**2)*sat((z-48)/15)
  const delta=y-my
  const lipFit=(i===2?.43:i===1?.135:0)*lipZone*delta*ga(delta/17)
  const eyeFit=[0,.39,.72,.3,.74,.76,.37,.4][i]*q*ga((q/1.12)**4)*ga(y/9)*sat((z-35)/20)
  return [x,mandible(x,y,z,f,i,warm),z,warm,(mapX+80)/160,min(.994,(y+lipFit+eyeFit+120)/190)]
 })
 const {position,uv}=skull.geometry.attributes
 for(const sign of [-1,1]){
  rootBlend(patch(h,'耳廓',tissue,78,49,(u,r)=>pinna(u,r,sign,i,f,envelope,T.Color),sign>0),T.BufferAttribute,envelope,h.userData.chin)
 }
 if(i===0||i===6){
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
