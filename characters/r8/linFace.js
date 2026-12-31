import {sculptProfile,facialRow,palate,fairSkin} from './profile.js'
import {cheekRadius,cheekPad,anterior,jawWidth,mandible,templeUV,pinna,rootBlend} from './skinContours.js'
import {gaze} from './gaze.js'
import {identityDeformation,frontFitFor} from './landmarks.js'
// Topology in millimetres, front +Z. C1 head envelope, local anatomical
// relief and calibrated local skin sampling (private project material).
import {atlas,W,H,EW,EH} from './linSkin.js'
function neutralizeFeatures(source,w,h){
 const data=source.slice(),radius=5
 const ga=x=>Math.exp(-x*x)
 const sample=(x,y)=>{
  let r=0,g=0,b=0,n=0
  for(let oy=-radius;oy<=radius;oy++)for(let ox=-radius;ox<=radius;ox++){
   const xx=Math.max(0,Math.min(w-1,x+ox)),yy=Math.max(0,Math.min(h-1,y+oy)),k=4*(xx+w*yy)
   r+=source[k];g+=source[k+1];b+=source[k+2];n++
  }
  return [r/n,g/n,b/n]
 }
 // Geometry owns eyes, brows, nose and lips. Keep broad complexion but remove
 // the second, flat face that was baked into the lead albedo chart.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const lx=(x+.5)/w*224-112,ly=(y+.5)/h*218-122
  const eye=ga((Math.abs(lx)-31.8)/17)*ga((ly+38.8)/10)
  const brow=ga((Math.abs(lx)-25)/20)*ga((ly-5)/8)
  const nose=ga(lx/16)*ga((ly+36)/16)
  const mouth=ga(lx/27)*ga((ly+68)/11)
  const m=Math.min(1,.96*Math.max(eye,.72*brow,.82*nose,.96*mouth))
  if(m<.012)continue
  const k=4*(x+w*y),q=sample(x,y)
  data[k]=Math.round(source[k]*(1-m)+q[0]*m)
  data[k+1]=Math.round(source[k+1]*(1-m)+q[1]*m)
  data[k+2]=Math.round(source[k+2]*(1-m)+q[2]*m)
 }
 return data
}
export function tintMap(id){
 const w=id?EW:W,h=id?EH:H,data=neutralizeFeatures(atlas[id],w,h)
 const base=[222,176,148]
 for(let k=0;k<data.length;k+=4){
  data[k]=Math.round(data[k]*.42+base[0]*.58)
  data[k+1]=Math.round(data[k+1]*.42+base[1]*.58)
  data[k+2]=Math.round(data[k+2]*.42+base[2]*.58)
 }
 const a=new T.DataTexture(data,w,h,T.RGBAFormat)
 a.magFilter=T.LinearFilter;a.minFilter=T.LinearMipmapLinearFilter
 a.generateMipmaps=true;a.anisotropy=1;a.colorSpace=T.SRGBColorSpace;a.needsUpdate=true
 a.name='局部肤色 • '+id;return a
}
import * as T from './three.js'
const {exp,sin,cos,abs,sqrt,pow,PI,max,min}=Math, sq=x=>x*x, ga=x=>exp(-x*x), sat=x=>max(0,min(1,x))
const V=(...a)=>new T.Vector3(...a),C=x=>new T.Color(x)
const lerp=(a,b,t)=>a+t*(b-a)
const tone=(a,b,t)=>a.clone().lerp(b,t)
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
 mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh
}
const sample=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)))
export function addFace(c,head){
 const h=new T.Group();h.scale.setScalar(.001);head.add(h);h.name='头面 · '+c.name
 // Keep the lead male's eye line slightly tighter than the source chart and
 // return a little projection to the nose. This is a restrained ratio pass,
 // enough to remove the wide-eyed mannequin read without changing identity.
 // Lin Xu has a narrow, long lower face in the reference plate. Keep his
 // profile independent from the generic cast ratios instead of compensating
 // with a camera crop or a global head scale.
 const f=false,i=0
 let ex=30.4,tilt=.72,ap=6.9,ns=1.16,ny=-38.8,mw=19.8,sm=-.20
 const plate=frontFitFor(0)
 ex=ex*.82+plate.eyeOuter*.18
 mw=mw*.82+plate.mouthHalf*.18
 tilt+=plate.eyeRise*.025
 ns*=1+.06*(plate.noseWing/12.8-1)
 ny=ny*.9+plate.noseY*.1
 h.userData.chin=.965
 const skin=C(c.skin),flush=C(0xb4584d)
 const tissue=mat('肤色 • 耳廓',.56)
 const skinMat=new T.MeshPhysicalMaterial({
  name:'肤色 • '+c.name,vertexColors:true,roughness:.72,metalness:0,
  side:T.DoubleSide,clearcoat:.008,clearcoatRoughness:.52,ior:1.39,
  specularIntensity:.12,sheen:.028,sheenRoughness:.72
 })
 skinMat.sheenColor?.setRGB(.40,.11,.08)
 tissue.map=tintMap(1)
 skinMat.map=tintMap(0)
 // Stochastic pore relief and regional sheen. No lights in the normal map.
 const dim=256,noise=new Uint8Array(dim*dim)
 let seed=39582
 for(let i=0;i<noise.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const n=seed/4294967296
  noise[i]=119+34*n-57*(n<.073)
 }
 const pores=new T.DataTexture(noise,dim,dim,T.RedFormat)
 pores.wrapS=pores.wrapT=T.RepeatWrapping;pores.repeat.set(3.7,3.6)
 pores.magFilter=T.LinearFilter;pores.minFilter=T.LinearMipMapLinearFilter;pores.generateMipmaps=true
 pores.needsUpdate=true;skinMat.bumpMap=pores;skinMat.bumpScale=.00012
 const rough=new Uint8Array(dim*dim*4)
 for(let i=0;i<dim*dim;i++){
   const x=(i%dim+.5)*224/dim-112, y=(Math.floor(i/dim)+.5)*218/dim-122
   const nose=ga(x/13)*ga((y+32)/27),lip=ga(x/16)*ga((y+70)/7)
   const Tzone=ga(x/29)*ga((y-12)/19)
   const roughness=Math.round(210-45*nose-71*lip-24*Tzone-11*ga((abs(x)-41)/21)*ga((y+22)/17)+(.32*noise[i]-41))
   // RoughnessTexture is sampled from red in Three.js. Keep all channels
   // coherent so the face does not fall back to a zero-roughness plastic coat.
   rough[4*i]=rough[4*i+1]=rough[4*i+2]=roughness
 }
 const gloss=new T.DataTexture(rough,dim,dim,T.RGBAFormat)
 gloss.magFilter=T.LinearFilter;gloss.minFilter=T.LinearMipMapLinearFilter;gloss.generateMipmaps=true;gloss.needsUpdate=true
 skinMat.roughnessMap=gloss;skinMat.roughness=.875
 const table=[[-115,1,58,57],[-113,12,65,39],[-108,22,70,12],[-99,32.8,74,-14],[-89,42.4,75.6,-35],[-78,48.6,75.8,-52],[-64,56,79,-70],[-52,60.5,81.4,-84],[-33,66.4,83.6,-96],[-14,71.8,84,-104],[0,72.6,84,-105],[23,73.9,87,-103],[53,74.5,81,-94],[79,68,67,-81],[105,53,50,-67],[121,33,26,-46],[132,1,-7,-9]]
 function envelope(y){
  let j=1
  while(j<table.length-1&&table[j][0]<y)j++
  const a=table[max(0,j-2)],b=table[j-1],d=table[j],e=table[min(j+1,table.length-1)]
  const len=d[0]-b[0],t=sat((y-b[0])/len)
  function herm(k){return lerp(b[k],d[k],t*t*(3-2*t))+len*t*(1-t)*((1-t)*(d[k]-a[k])/(d[0]-a[0])-t*(e[k]-b[k])/(e[0]-b[0]))}
  const midFace=sat((y+108)/103)*sat((-y+8)/78)
  const width=cheekRadius(i,y,herm(1)+jawWidth(i,y))*(1-.062*midFace)
  return [width,herm(2),herm(3)]
 }
 const my=-68
 function relief(x,y){
  const a=abs(x),b=a-ex,ay=y-ny
  const socket=-(f?5.1:4.65)*ga(b/20)*ga((y-2)/12)
  const cheek=(3.01)*ga((b-8)/23)*ga((y+(i===1?19:22))/18)-(f?.42:.81)*ga((b-14)/16)*ga((y+51)/20)
  const brow=(i===7?4.8:f?2.1:3.84)*ga(b/24)*ga((y-15)/8.1)
  const bridge=(10.5*ga((y+17)/29)+5.24*ga((y+26)/22))*ga(x/12.3)
  const tip=11.3*ga(x/10.08)*ga(ay/10.82)+4.4*ga(x/4.4)*ga((ay+7)/5.1)
  const wing=6.9*ga((a-12.14)/5.23)*ga((ay+3)/6)-.62*ga((a-17+ay*.17)/2.23)*ga((ay+3)/5.45)-1.06*ga((a-11)/5.1)*ga((ay+8)/2.65)
  const chin=(i===7?4.7:2.34)*ga(x/23)*ga((y+95)/12)-1.26*ga(x/17)*ga((y-my+13)/4)
  const muzzle=5.30*ga(x/25)*ga((y-my)/16)-1.18*ga((a-mw)/6)*ga((y-my-sm)/6)
  const t=x/mw,py=my+sm*t*t+.62*ga((abs(t)-.24)/.18)-.19*ga(t/.23)+t*.3
  const p=max(0,1-t*t),lip=2.88*p*(ga((y-py-2.4)/4.3)+1.21*ga((y-py+3.5)/4.8)-.165*ga((y-py)/1.05))
  const q=b/14.3,k=max(0,1-q*q),lid=y-q*tilt
  const eye=3.1*ga(b/11)*ga(lid/8.8)+k*(.58*ga((lid-ap*.52*k)/1.8)+.32*ga((lid+ap*.42*k)/1.94)-.37*ga((lid-ap*.62*k-1.8)/1.28))
  return brow*.81+socket*.97+cheek+lip+eye+ns*(bridge+tip+wing*.84+(i===4?1.1:0)*ga((a-12)/6)*ga(ay/10))+muzzle+chin
   +.61*ga((a-4.2)/2.9)*ga((y-my-12)/7)-(i===6?1.28:.81)*ga((a-18+ay*.41)/7)*ga((ay+15)/14)
   -.6*sin(x/28)*ga((y+18)/33)
   -1.15*ga((a-10.9)/3.8)*ga((ay+7.5-.19*(a-11))/2.03)
   +.46*ga((a-6)/3.6)*ga((y-py-5)/2.68)-.41*ga(x/2.85)*ga((y-py-6)/3.4)
 }
 const profile=sculptProfile(i,h.userData.chin,my,sm,ex,mw,relief)
 function surface(x,y,r=envelope(y),cs=sqrt(max(0,1-sq(x/r[0])))){
  const [w,front,back]=r,rad=(front-back)/2
  const identity=identityDeformation(i,x,y)
  return profile(x,y,front,cs)+front-rad*(1-cs)+rad*sq(x/w)*(.311-.157*ga((y+80)/28))*anterior(cs)+identity.z+(cs>0?(relief(x,y)+cheekPad(i,x,y))*(sat(cs*1.72)**2*(3-2*sat(cs*1.72))):0)
 }


 const chalk=C(0xffffff)
 const skull=patch(h,'面部 • 骨相',skinMat,344,292,(u,v,ix,iy)=>{
  const t=u*2-1,a=PI*t*(.377+.623*t*t*t*t),y=facialRow(v)
  const r=envelope(y)
  let x=r[0]*sin(a)
  x+=identityDeformation(i,x,y).x
  const z=surface(x,y,r,cos(a))
  const X=abs(x),q=X-ex,cs=cos(a)
  const ambient=(1.09-.21*ga((y+69)/25)*ga((z+24)/34))-.199*ga((y-53)/34)-.055*ga((y+115)/8)+.009*ga((X-69)/11)-.12*ga((z+4)/15)*ga((y+12)/24)*ga((X-70)/10)
  const sx=templeUV(a,r[0],i)*(1-.05*ga((y-my)/10)*ga((abs(x)-mw)/10)*sat((z-42)/21))
  const under=ga(q/23)*ga((y+2)/9)
  const pigment=chalk.clone().multiplyScalar(ambient*(1+.049*under-.23*ga((X-66)/10)*ga((y+7)/19)*ga((z-41)/26)-.19*ga((x+20)/30)*ga((y-17)/14)-.072*ga((y+76)/8)*ga(x/18)-.061*ga((X-33)/18)*ga((y-12)/8)))
  const eyeFit=.57*(q/14.15)*ga((q/16)**4)*ga(y/9)*sat((z-35)/20)
  return [x,mandible(x,palate(i,x,y,z,h.userData.chin),z,f,i,pigment),z,pigment,(sx+112)/224,min(.995,(y+eyeFit+122)/218)]
 })
 fairSkin(skull.geometry,i,344,292,h.userData.chin,my)
 for(const sign of [-1,1]){
  rootBlend(patch(h,'耳廓',tissue,78,49,(u,r)=>pinna(u,r,sign,i,f,envelope,T.Color),sign>0),T.BufferAttribute,envelope,h.userData.chin)
 }
 const frames=new T.Group()
 frames.name='银边眼镜';frames.userData.chin=h.userData.chin;h.add(frames)
 if(i===0||i===6){
  const chrome=mat('拉丝银 • 镜框',.26,.56),silver=C(0xb6bdc2)
  for(const s of [-1,1]){
   const ring=sample(69,u=>{
    const a=2*PI*u*68/69,p=Math.sign(cos(a))*pow(abs(cos(a)),i===6?.66:.78),q=Math.sign(sin(a))*pow(abs(sin(a)),.79)
    return [s*(33+24.7*p),-2.4+(i===6?15.3:18)*q+p,98-5.6*p]
   })
   curve(frames,'银边镜框',chrome,ring,i===6?.59:.66,silver,true)
   curve(frames,'镜腿',chrome,[[s*57,4,92],[s*68,5,86],[s*73,6,42],[s*75,10,-8],[s*68,-4,-24]],.86,silver)
   curve(frames,'鼻托',chrome,[[s*9,-3,103],[s*10,-3,95],[s*9,-9,86]],.91,C(0xaa9b88))
  }
  curve(frames,'双镜鼻梁',chrome,[[-9,3,103],[0,5,104],[9,3,103]],.94,silver)
 }

 
 frames.visible=false
 return gaze(h,skull,skinMat,surface,patch,mat,curve)
}
