import {lightHair} from './hairLight.js'
// Fibre directions, parting, flyaways and hardware are modelled in the
// head's local space. All pattern dimensions below are mm; the indexed
// geometry is emitted in metres so its transforms survive GLB export.
import * as T from './three.js'

const {PI,sin,cos,abs,pow,sqrt,atan2,acos,min,max}=Math
const TAU=PI*2,V=(...q)=>new T.Vector3(...q),color=h=>new T.Color(h)
const mix=(a,b,f)=>a+(b-a)*f,lim=x=>min(1,max(0,x))
const ease=(a,b,x)=>{const f=lim((x-a)/(b-a));return f*f*(3-2*f)}
const seed=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
const profile=[[-92,49,59,-59],[-64,62,80,-74],[-35,73,85,-97],[0,77,84,-106],[25,78,89,-104],[55,76,81,-94],[80,70,68,-81],[105,56,51,-68],[122,36,26,-46],[132,0,-8,-8]]
function ringAt(y){
 let j=1
 while(y>profile[j][0]&&j<profile.length-1)j++
 const [y1,w1,f1,b1]=profile[j-1],[y2,w2,f2,b2]=profile[j],t=lim((y-y1)/(y2-y1))
 const r=sqrt(mix(w1*w1,w2*w2,t)),d=sqrt(mix((f1-b1)**2,(f2-b2)**2,t))*.5
 return [r,d,.5*mix(f1+b1,f2+b2,t)]
}
function batch(fit){
 const xyz=[],rgb=[],uv=[],ix=[]
 function dot(p,tint,level,u=0,v=0,fitted=false){
  if(fit&&!fitted)p=fit(p)
  xyz.push(p.x*.001,p.y*.001,p.z*.001)
  rgb.push(tint.r*level,tint.g*level,tint.b*level)
  uv.push(u,v)
 }
 function join(k,span){ix.push(k-span,k,k+1,k-span,k+1,k+1-span)}
 function finish(head,mat,label,reverse=false){
  if(!ix.length)return
  if(reverse)for(let i=0;i<ix.length;i+=3){let k=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=k}
  const g=new T.BufferGeometry()
  g.setIndex(ix)
  for(const [id,data,n] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(id,new T.Float32BufferAttribute(data,n))
  g.computeVertexNormals()
  const m=new T.Mesh(g,mat);m.name=label;m.castShadow=!mat.transparent&&!mat.userData.filament;m.receiveShadow=true;head.add(m)
 }
 return {dot,join,finish,count:()=>xyz.length/3}
}
// A single tile of fine alternating pigments. Coordinates across a lock
// follow its actual width, while Y follows the length of its guide curve.
function surface(rgba,w,h){
 const map=new T.DataTexture(new Uint8Array(rgba.buffer),w,h,T.RGBAFormat,T.UnsignedByteType)
 map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.flipY=false;map.needsUpdate=true
 return map
}
function fibreMap(fringe=false){
 const w=256,h=256,r=seed(9172)
 const im=new Uint8ClampedArray(w*h*4)
 const thread=Array.from({length:w},()=>[.28+.86*r(),TAU*r(),.16+.11*r(),r(),r()])
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const [base,q,d,extent,fuzz]=thread[x],j=4*(y*w+x),a=TAU*y/h
  const f=base+d*sin(a+q)+.111*sin(4*a+.36*q)+.057*r()
  im[j]=im[j+1]=im[j+2]=Math.round(255*pow(lim(f),1/2.2))
  // Short broken tips and a more open second layer. The opacity data
  // travels in the same texture as the fibre pigments for glTF BLEND.
  const v=y/h
  const alpha=fringe?(1-ease(.29+extent*.43,.73+extent*.27,v))*ease(0,.15,v):1
  im[j+3]=255*alpha*(fringe?(.17+.69*fuzz):1)
 }
 const tex=surface(im,w,h)
 tex.name='Combed cortex · fibre pigment';tex.wrapS=T.RepeatWrapping
 tex.anisotropy=4
 return tex
}

// A root layer needs a quiet, directional grain instead of a completely
// uniform black cap. This is deliberately lower contrast than the strand
// texture so the scalp never reads as a plastic helmet when a lock lifts.
function rootMap(){
 const w=256,h=128,rand=seed(73119),data=new Uint8ClampedArray(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h
  const grain=.84+.095*sin(u*TAU*19.5+sin(v*TAU*2.7)*.8)+.035*sin(u*TAU*47+v*11.3)+.018*(rand()-.5)
  const i=(y*w+x)*4,pig=Math.round(255*lim(grain))
  data[i]=data[i+1]=data[i+2]=pig;data[i+3]=255
 }
 const tex=surface(data,w,h)
 tex.wrapS=T.RepeatWrapping;tex.wrapT=T.ClampToEdgeWrapping;tex.anisotropy=4
 tex.name='头皮根部 · 微细纤维纹理'
 return tex
}

// Each UV cell contains a small family of differently bent fibres. Strands
// sharing a guide neither terminate at one point nor have a hard outer edge.
function silkMap(){
 const n=512,m=192,rand=seed(39281),data=new Uint8ClampedArray(n*m*4)
 const line=Array.from({length:n},()=>[rand(),rand(),rand()*TAU,.72+rand()*.25])
 for(let y=0;y<m;y++)for(let x=0;x<n;x++){
  const u=(x%32)/31,v=y/(m-1),i=(y*n+x)*4
  const wobble=1.42*sin(6.1*v+x*.146)+.74*sin(11.3*v+x*.09)
  const [alpha,dye,phase,end]=line[(n+x+Math.round(wobble))%n]
  const pigment=169+73*dye+18*cos(v*8.8+phase)+9*sin(v*23+phase*.63)+10*rand()
  data[i]=data[i+1]=data[i+2]=pigment
  data[i+3]=255*(.32+.66*alpha)*pow(4*u*(1-u),.49)*ease(.0,.12,v)*ease(end+.071,end-.121,v)
 }
 const map=surface(data,n,m);map.anisotropy=4;map.name='发束 · 层间密度'
 return map
}
function silkGuide(spline,options,n,width,depth,tone,level,random){
 const {locks,loose,filaments}=options
 const rand=(a,b)=>mix(a,b,random()),ribs=[],len=spline.getLength()
 const long=len>275,delicate=width<1.41
 const amount=min(1.4,width/8+.3)
 const total=delicate?3:Math.round(5+width*.58+(long?2:0)),veil=Math.ceil(total*.64)
 const power=level*(.87+.07*rand(0,2))
 for(let j=0;j<=n;j++){
  const t=j/n,p=spline.getPointAt(t),axis=spline.getTangentAt(t)
  const radial=V(p.x*1.14,max(-27,p.y-27),p.z+7).normalize()
  const side=V().crossVectors(axis,radial).normalize()
  if(j){
   const prev=ribs[j-1].side
   if(prev.dot(side)<0)side.negate()
   side.lerp(prev,.59).addScaledVector(axis,-.59*prev.dot(axis)).normalize()
  }
  const normal=V().crossVectors(side,axis).normalize()
  if(normal.dot(radial)<0)normal.negate()
  ribs.push({axis,t,p,normal,side})
 }
 // Separated ribbons let a side view see through to the layers behind.
 // Glints follow the bend of each individual shaft in the local frame.
 for(let m=0;m<total+2;m++){
  const thin=m>=total,outer=m>=veil,target=thin?filaments:outer?loose:locks
  const slot=Math.floor(rand(0,16)),phase=rand(0,TAU)
  const offset=m<veil?((m+random())/veil-.5)*1.76:rand(-1.04,1.04)
  const depthScale=thin?rand(.81,1.7):outer?rand(.4,1.11):rand(-.82,.72)
  const spread=rand(-.27,.27),wave=rand(.67,1.95)*amount*(long?1.9:1)
  const angle=rand(-.47,.47),twist=rand(-.79,.79)
  const radius=delicate?(thin?.117:rand(.19,.6))*min(1,width+.41):thin?rand(.16,.44):outer?rand(.79,1.98)*amount:rand(2,4.34)*amount
  const length=delicate?rand(.71,.88):rand(.76,1),bend=rand(-.064,.064)*min(len,173)
  const crest=rand(.31,.59),fall=rand(.072,.14),shiny=rand(.48,1.7)
  const intensity=power*(thin?1.23:outer?1.47:.89)*rand(.66,1.38)
  for(let j=0;j<=n;j++){
   const {axis,t,p,normal,side}=ribs[j],arc=sin(PI*t)
   const a=t*5.8+phase
   const x=width*(offset*(.49+.43*t+.23*arc)+spread*(t-.26))+wave*sin(a)
   const lift=depth*(depthScale*(.47+.51*arc)-.26*offset*offset)+wave*.74*cos(a)
   const q=p.clone().addScaledVector(side,x).addScaledVector(normal,lift).addScaledVector(axis,bend*t*t)
   const direction=side.clone().applyAxisAngle(axis,angle+twist*t+.13*cos(a))
   const glint=Math.exp(-(((t-crest)/fall)**2))
   const dot=abs(.46*axis.x+.72*axis.y+.52*axis.z)
   const lobe=.31+.69*Math.exp(-(((dot-.22)/.34)**2))
   const lum=intensity*(.72+.33*arc+.13*cos(a)+1.21*glint*lobe*shiny)
   const size=radius*(.49+.55*ease(0,.21,t))*(1-.87*ease(long?.75:.59,1,t))
   for(const dir of [-1,1]){
    target.dot(q.clone().addScaledVector(direction,size*dir),tone,lum,(slot+.5+.472*dir)/16,t*length)
    if(j&&dir<0)target.join(target.count()-1,2)
   }
  }
 }
}

export function addHair(c,head,torso){
 const id=c.id,world=c.world,r=seed(5909+6128*id),R=(a,b)=>mix(a,b,r())
 const alt=c.alternate===true&&world===7&&id<6
 const retro=world===2&&id>0&&id<6
 const studio=id>0&&(world===0||c.episode===1&&alt||retro||c.forestSilk===true)
 const home=world===0||alt,cap=(home&&id===4)||(world===0&&id===1),twins=world===0&&id===2,crop=(home||retro)&&id===5
 const hair=color(retro?[0,0x302223,0x1e191c,0x201d22,0x1b171e,0x471b1c][id]:studio?[0,0x241d20,0x19181b,0x201e21,0x1b181a,0x391b1e,0x1d1b20,0x151517][id]:crop?0x58111e:home&&[2,3].includes(id)?0x19181c:c.hair),warm=hair.clone().lerp(color([0x544d46,0xa36a45,0x764249,0x415d75,0x80583b,0xff853e,0x766b67,0x52443f][id]),studio?[0,.011,.017,.009,.012,.013,.012,.011][id]:crop?.019:id===5?.055:id===1?.045:.041)
 // Beneath headwear, compress the outer layers progressively into the
 // sweatband's inner ellipse. This leaves strands free below the brim.
 const fit=cap?p=>{
  const z0=id===1?17:9,x=p.x,z=p.z+z0,a=atan2(x,z)
  const end=id===1?16+31*cos(a):alt?-2+29*cos(a):34+11*cos(a)
  const radial=Math.hypot(x/87,z/103)
  const k=mix(1,1/max(1,radial),ease(end-24,end-12,p.y))
  if(studio){
   // Keep all short growth under the top of the hat, including
   // the far temple where the hat tilts steeply away from the scalp.
   const cover=ease(end+12,end+82,p.y)*(alt?1:.75)
   return V(x*k*(1-.3*cover),p.y-9*cover,z*k*(1-.32*cover)-z0-11*cover)
  }
  return V(x*k,p.y,z*k-z0)
 }:studio?p=>{
  // Behind the ears, narrow the lower hairline and open a small gap for
  // the upper edge of the helix. The long lengths have independent roots.
  const ear=ease(12,-4,p.y)*ease(-78,-28,p.y)*ease(-40,-8,p.z)*ease(19,3,p.z)
  p.x*=1-.141*ear
  if(id===6){
   const pull=ease(21,-28,p.y)*ease(-84,-41,p.y)*ease(28,-14,p.z)
   p.x*=1-.055*pull
   const swept=ease(-4,28,p.y)*ease(84,48,p.y)*ease(35,67,abs(p.x))
   p.z-=3.6*swept
   const part=ease(51,77,p.y)*ease(35,71,p.z)*ease(27,4,abs(p.x+6))
   p.x-=(p.x+6)*.32*part
   p.z+=1.7*part
   // A flyaway lies closer to the cheek on the fine side of the part.
   if(p.x<0&&p.z>41){
    const fall=ease(8,-113,p.y)
    p.x+=fall*4.5
    p.y+=fall*12
    p.z-=fall*13
   }
  }
  if(id===7){
   const ear=ease(30,4,p.y)*ease(45,23,p.z)*ease(-48,4,p.z)
   p.x*=1-.041*ear
   const front=ease(23,70,p.z)
   p.z-=front*(ease(65,99,p.z)*4.3)
   const tilt=ease(29,-17,p.x)*ease(60,122,p.y)
   p.y+=front*(2.7*tilt-1.6*ease(14,58,p.x)*ease(71,104,p.y))
   const part=ease(41,78,p.z)*ease(51,78,p.y)*ease(30,2,abs(p.x-19))
   p.x-=(p.x-19)*.27*part
   p.z+=2.2*part
  }
  if(id===1){
   const part=8-.038*(p.y-63)
   p.x-=(p.x-part)*.75*ease(29,6,abs(p.x-part))*ease(32,75,p.z)*ease(57,68,p.y)
   const headside=ease(20,69,abs(p.x))*ease(43,-2,p.y)*ease(-64,-29,p.y)*ease(-50,5,p.z)
   p.z-=17*headside
   p.x*=1-.031*headside
   p.z+=2.2*ease(20,6,abs(p.x-part))*ease(41,78,p.z)*ease(58,69,p.y)
  }
  if(id===2){
   // Guide the long face-framing locks out and over the cheek, and
   // turn the lighter tips back towards the jaw below the cheekbone.
   const cheek=ease(15,42,p.z)*ease(31,49,abs(p.x))*ease(21,-33,p.y)
   p.z+=cheek*(24-3*ease(-59,-97,p.y))
   p.x+=Math.sign(p.x)*cheek*(3.5+1.1*sin(.12*p.y))
  }
  if(id===3){
   const front=ease(42,77,p.z)
   const brow=ease(62,12,p.y)*ease(-54,-12,p.y)*front
   p.x+=brow*(p.x<0?1:4)
   p.y+=brow*(p.x<0?8+6*ease(15,36,abs(p.x)):11)
  }
  if(retro&&id===4){
   const front=ease(42,82,p.z)*ease(95,47,p.y)
   p.z-=front*5.3;p.y+=front*6.8
   p.x*=1-.09*ease(-2,-65,p.y)*ease(3,-47,p.z)
  }
  if(id===5){
   const trim=ease(57,14,p.y)
   p.x*=1-.032*trim;p.z*=1-.016*trim
   const fold=ease(11,34,p.z)*ease(67,82,abs(p.x))*ease(45,8,p.y)
   p.x*=1-.012*fold
   p.z-=6*fold
   p.y+=8*fold
   const notch=ease(28,13,p.y)*ease(-36,-16,p.y)*ease(-4,12,p.z)*ease(43,30,p.z)
   p.y+=notch*2;p.x*=1-.021*notch
   p.x*=1-.13*ease(26,9,p.y)*ease(8,24,p.z)*ease(60,77,abs(p.x))
   const front=ease(47,75,p.z)
   p.z-=front*ease(90,48,p.y)*4
   p.y+=front*(5*ease(85,46,p.y)+3.16*sin(.122*p.x)+1.72*cos(.256*p.x))
  }
  return p
 }:null
 const shell=batch(fit),locks=batch(fit),filaments=batch(fit),loose=batch(fit),fineSeed=seed(221+id*32)

 const fixed={locks,filaments,loose}
 const tails=[]
 // A rigid pivot per tie keeps the hair secured at its roots while the
 // lengths continue falling over the shoulders when the head turns.
 function tieAt(x,y,z){
  const tail={pivot:V(x,y,z).multiplyScalar(.001),locks:batch(),filaments:batch(),loose:batch()}
  tails.push(tail)
  return tail
 }
 const group=new T.Group()
 group.name=['林序 · 偏分','周之之 · 水波','程希 · 短切','陈默 · 狼尾','阿野 · 短寸','纪衡 · 乱卷','徐主任 · 银丝低马尾','哥哥 · 偏分侧背'][id]
 if(twins)group.name="程希 · 缎带双马尾"
 if(crop)group.name="纪衡 · 酒红短碎发"
 if(cap&&id===4)group.name=alt?"阿野 · 橄榄针织帽":"阿野 · 乱卷"
 if(alt&&id===2)group.name="程希 · 波点发箍"
 if(retro)group.name=['','周之之 · 大波浪','程希 · 酒红缎带双编发','陈默 · 披发','阿野 · 复古卷发','纪衡 · 短碎发'][id]
 head.add(group)
 const sidePart=retro&&id===2?.015:home&&id===0?.24:twins?.025:[-.27,.079,.29,-.07,.028,.18,-.056,.21][id]
 const backPart=[-.17,-.21,-.08,-.16,-.34,-.11,-.27,-.25][id]
 const crownHeight=retro?[0,11.1,8.6,13.2,17.2,7.2][id]:studio?[0,9.7,8,15.2,3,9.3,3.8,8.2][id]:crop?7.4:cap?3:[10.9,10.2,10.2,14.3,5.8,10.8,4.6,10.6][id]
 const fade=id===4&&!cap&&!retro,tidy=id===6,curly=id===5&&!crop||id===4&&retro,wild=id===3||curly
 const tied=id===1&&[3,4,5].includes(world)
 const lineY=a=>{
  const v=abs(atan2(sin(a),cos(a)))
  const h=studio?[0,65,66,74,66,79,73,76][id]:crop?68:[68,66,63,66,70,68,73,72][id]
  const scallop=studio?3*sin(5.13*a+.72)+cos(11*a)-6*ease(.1,.64,v):id===7?3*cos(a*6.7+.84)-6*ease(.1,.64,v):0
  // A shallow widow's peak, temporal recess, swept sideburn, ear notch and nape.
  return h+scallop+3.8*sin(4*a)*sin(4*a)-18*ease(.57,1.04,v)
   -(fade?42:tidy?51:63)*ease(.99,1.29,v)
   +(fade?9:tidy?13:25)*ease(1.3,1.58,v)-60*ease(1.62,2.23,v)
   -[22,23,34,29,15,20,18,29][id]*ease(2.12,3.02,v)
   +1.1*cos(12*a)+.8*sin(19*a)
 }
 function point(a,f,over=0){
  const end=acos(max(-.999,min(.999,(lineY(a)-20)/112))),theta=end*f
  const part=pow(lim(1-f),2.1)
  const n=V(sin(a)*sin(theta)+sidePart*part,cos(theta),cos(a)*sin(theta)+backPart*part).normalize()
  const y=20+112*n.y,theta2=atan2(n.x,n.z)
  const [w,d,z]=ringAt(y)
  const lift=1.9+(fade?2:3.4)*ease(0,.44,1-f)
  const temple=max(0,cos(theta2))*sin(theta2)**2*.27
  return V(w*sin(theta2),y,z+d*(cos(theta2)+temple)).addScaledVector(n,over+lift)
 }
 // Dark continuous root layer. Behind the ear it follows the occipital
 // profile rather than descending onto the neck as a vertical cylinder.
 const circumference=148,steps=23
 for(let j=0;j<=steps;j++)for(let k=0;k<=circumference;k++){
  const a=(k/circumference-.5)*TAU,t=j/steps
  // A small outward crown lift keeps the root cap seated over the skull.
  // Without it the top layer can sink into the head and read as exposed scalp
  // from profile, especially on the darker studio looks.
  const crownLift=2.1*(1-ease(.66,.94,t))
  const at=point(a,t,crownLift+(fade?-.6:1.7)*sin(t*PI)-(studio?8:2.6)*ease(studio?.77:.9,1,t))
  const edge=ease(.8,1,t)
  const tint=hair.clone().lerp(color(c.skin),.085*ease(.91,1,t))
  if(fade)tint.lerp(color(c.skin),.115*ease(.4,1,t)*ease(.65,1.2,abs(a)))
  shell.dot(at,tint,R(.62,.91)+edge*.074,k/circumference*5,lim(1-(1-t)*6.6))
  if(j&&k<circumference)shell.join(shell.count()-1,circumference+1)
 }
 // Each lock has its own curved, tapered cross-section and separate
 // silhouette fibres. A transported frame prevents twisting at the crown.
 function lock(points,width,depth,opt={}){
  const {locks,filaments,loose}=opt.bundle||fixed
  const {tone=hair,power=1,fine=2,tail=.84,around=8,n=15,twist=0}=opt
  // Expand guide knots into quadratic B-spline corners. This makes
  // specular flow continuous across the part and the crown.
  const guide=points.map(q=>q.isVector3?q:V(...q))
  if(studio){
   // The long studio locks on Zhou's side view were stacking into opaque
   // ribbon-like bands. Keep the guide flow and reduce only the cross-section
   // of this cast's locks so the scalp and the separated lengths remain
   // legible from profile.
   if(id===1){width*=.61;depth*=.70}
   // Director Xu's profile was still reading as a few opaque plastic ribbons.
   // Keep her groom flow while shrinking the broad lock cross-section and depth.
   if(id===6){width*=.56;depth*=.62}
   // Xu's silver side plate still read as a few opaque plastic ribbons.
   // Keep the guide flow and root coverage, but split the visible locks into
   // finer layers so the scalp, flyaways and rear strands remain legible.
   if(id===6){width*=.38;depth*=.46}
   const spline=new T.CatmullRomCurve3(guide,false,'centripetal')
   spline.arcLengthDivisions=66
   silkGuide(spline,opt.bundle||fixed,n,width,depth,tone,power,fineSeed)
   return
  }
  const curve=[guide[0]]
  for(let i=1;i<guide.length;i++){
   const a=guide[i-1],b=guide[i]
   curve.push(a.clone().lerp(b,.23),a.clone().lerp(b,.77))
  }
  curve.push(guide.at(-1))
  const spline=new T.CatmullRomCurve3(curve,false,'centripetal')
  spline.arcLengthDivisions=72
  const rib=[],initial=R(0,TAU),offset=R(0,10),gamma=R(.41,.86)
  let last
  for(let j=0;j<=n;j++){
   const t=1-pow(1-j/n,1.12),p=spline.getPointAt(t),tangent=spline.getTangentAt(t)
   const outward=opt.up?V(...opt.up):V(1.22*p.x,max(p.y-18,-18),p.z+10).normalize()
   const side=V().crossVectors(tangent,outward)
   if(side.lengthSq()<1e-6)side.copy(last||V(1,0,0))
   side.normalize()
   if(last){
    if(side.dot(last)<0)side.negate()
    side.lerp(last,.68).addScaledVector(tangent,-.68*last.dot(tangent)).normalize()
   }
   last=side.clone()
   side.applyAxisAngle(tangent,t*twist+.07*sin(initial+4*t))
   const normal=V().crossVectors(side,tangent).normalize()
   const under=.038+.962*ease(0,.24,t)
   const taper=.007+.993*pow(max(0,1-pow(t,2.44)),tail+.35)
   const w=width*taper*under*(1+.075*cos(t*8+initial)),d=depth*taper*under*.79
   const v=power*(.65+.43*ease(0,.47,t))*(1-.21*ease(.75,1,t))
   rib.push({p,w,d,side,normal,t,v})
   for(let k=0;k<=around;k++){
    const a=(k/around-.25)*TAU
    const q=p.clone().addScaledVector(side,w*cos(a)).addScaledVector(normal,d*sin(a))
    const shade=.78+.18*sin(a)+.08*cos(a*3+initial+t*gamma)
    locks.dot(q,tone,shade*v,offset+k/around*width*.029,t)
    if(j&&k<around)locks.join(locks.count()-1,around+1)
   }
  }
  // Disordered shorter fibres part away from the main body, following
  // separate contours. Their root is buried under the parent lock.
  for(let m=0;m<(fine>2?5:3);m++){
   const sign=m%2?1:-1
   const ripple=fineSeed()*TAU,reach=.43+.58*fineSeed(),lift=fineSeed()*1.65
   const spread=.16+fineSeed()*.59,shade=.63+fineSeed()*1.67
   const size=min(width*(.37+.089*fineSeed()),3.7)
   const start=Math.floor(n*fineSeed()*.34)
   for(let j=start;j<=n;j++){
    const {p,w,d,normal,side,t,v}=rib[j]
    const f=(j-start)/(n-start)
    const x=sign*(reach*w+width*spread*f*(.74+.35*cos(ripple+4.9*f)))
    const q=p.clone().addScaledVector(side,x).addScaledVector(normal,d*(1-.38*reach)+lift*sin(PI*f)-.86*cos(PI*f))
    const k=size*(.55+sin(PI*f*.9)*.54)*(1-pow(f,3.3))
    for(const dir of [-1,1]){
     loose.dot(q.clone().addScaledVector(side,k*dir),tone,shade*v,ripple+.011*size*dir,f)
     if(dir<0&&j>start)loose.join(loose.count()-1,2)
    }
   }
  }
  // Loose strands lie along the contour. They cross the end of their main
  // lock at different rates, which keeps the outer edge from reading as spikes.
  for(let m=0;m<fine;m++){
   const a=R(-1.43,1.43),phi=R(0,TAU),diameter=R(.068,.165),out=R(.11,m?1.2:3.8)
   const sway=R(.32,1.74),tint=m===0?warm:tone,value=R(.73,1.47)
   const start=Math.floor(R(.035,.27)*n)
   for(let j=start;j<=n;j++){
    const {p,w,d,normal,side,t,v}=rib[j]
    const fuzz=sin((t-.25)*PI)*out
    const u=w*sin(a+.172*sin(5*t+phi))+sway*sin(t*5.3+phi)*t
    const q=p.clone().addScaledVector(side,u).addScaledVector(normal,d*cos(a)+fuzz)
    const size=diameter*(.24+.76*pow(sin(t*PI),.48))
    for(const sign of [-1,1]){
     filaments.dot(q.clone().addScaledVector(side,size*sign),tint,v*value)
     if(sign===-1&&j>start)filaments.join(filaments.count()-1,2)
    }
   }
  }
 }
 // A radial whorl displaced from the centre and two overlapping fields
 // running obliquely to the hairline. Low-amplitude side travel is used on
 // clipped areas, longer S bends on the copper curls and the wolf cut.
 function rake(layer,count){
  for(let j=0;j<count;j++){
   const a=TAU*((j+R(-.4,.4))/count-.5),front=1-ease(.67,1.6,abs(a))
   const side=1-front,amp=fade?1-.88*side:1
   const fullness=amp*(layer?.93:.69)*crownHeight*R(.8,1.18)
   const start=layer?R(.04,.22):R(.0,.16)
   const stop=(id>=6||retro&&id===4?1-.36*front:studio&&id===1?1-.36*front:1)*(layer?R(.58,.95):R(.91,1))*(tidy?1-.21*front:1)
   const drift=(id===0?(home?.57:-.48):id===7?.37:tidy?-.22:id===2?.32:.225)+R(-.13,.13)
   const curl=crop?.051:curly?.078:wild?.084:fade?.044:tidy?.016:.043,phase=R(0,TAU)
   let ys=[]
   for(let k=0;k<=8;k++){
    const t=k/8,f=mix(start,stop,t)
    const b=a+drift*(1-t)+curl*sin(t*6.3+phase)
    const w=sin(PI*t)*(1+curl*1.34*cos(t*9+phase))
    const over=fullness*(.38+(.46+.21*front)*w)-4.7*ease(.31,0,t)
    ys.push(point(b,f,over))
   }
   if(!layer&&!(tidy||fade)){
    const tip=ys.at(-1).clone()
    const down=front*R(1,4)+side*R(6,14)
    tip.y-=down
    tip.z+=front*.19*down
    tip.x+=R(-2,2)+(curly?4*sin(phase):0)
    ys.push(tip)
   }
   lock(ys,(layer?R(5,9):R(7,12))*(fade?.8:1),(fade?R(1.3,3):R(2.6,5.1))*amp**.42,{
    tone:r()<.34?warm:hair,power:R(.81,1.32),fine:2,n:layer?13:16,tail:1.15,twist:R(-.18,.18),around:8})
  }
 }
 rake(0,retro?[0,45,48,61,51,59][id]:studio&&id===1?49:tidy?21:cap?28:home&&id===2?49:id===7?61:65)
 if(!cap)rake(1,retro?[0,16,19,27,17,26][id]:studio&&id===1?19:tidy?9:home&&id===2?25:id===1?37:id===7?22:41)
 // Shaped front locks are sculpted independently of the scalp field.
 // The roots overlap, and a few thinner wisps follow a finer variation
 // of each root-to-tip path, never a rotated copy around the head.
 function fan(path,width=10,depth=4,count=4,opt={}){
  for(let j=0;j<count;j++){
   const x=(j-(count-1)/2)*width*.78
   const tip=R(-7,6)
   const guide=path.map(([a,b,d],k)=>{
    const f=k/(path.length-1)
    const inset=id===0||id===3?ease(14,64,b)*ease(133,105,b)*ease(45,83,d):0
    return [a+x*(.43+.48*f)+R(-1,1),b+f*tip+R(-1.3,1.3)-3*inset,d-abs(x)*.18+R(-1.46,1.46)-8.7*inset]
   })
   lock(guide,width*R(.63,1.08),depth*R(.64,1.23),{power:R(.93,1.42),tone:r()<.46?warm:hair,fine:3,n:20,twist:R(-.31,.31),...opt})
  }
 }
 function forelock(sign,length,width,volume=1){
  const x=sign
  const contour=[[x*25,122,31],[x*51,105,62],[x*68,73,70],[x*75,39,56],[x*73,5,46]]
  if(length>0)contour.push([x*77,-length*.6,41],[x*71,-length,36])
  else contour.at(-1)[1]=-length
  fan(contour,width,4.5*volume,3)
 }
 if(home&&id===0){
  fan([[23,117,19],[14,130,55],[-12,106,84],[-31,80,96],[-47,47,85],[-68,27,63]],11,4.8,6)
  fan([[30,114,35],[19,109,78],[-3,83,96],[-18,48,101],[-34,21,92],[-44,11,85]],9.6,4.5,5)
  fan([[23,103,57],[18,88,87],[11,57,101],[2,29,99],[-10,10,98]],5.6,3,3)
  fan([[36,105,45],[48,91,77],[63,66,76],[76,40,58],[77,18,30]],9.4,4.3,4)
  fan([[17,112,57],[11,80,94],[-3,62,106],[-28,31,100],[-54,16,81]],8,3.8,4)
  fan([[24,101,50],[37,82,84],[38,52,92],[28,15,92]],4.3,2.5,3)
  forelock(1,-19,4.5);forelock(-1,-16,6.5)
 }else if(id===0){
  // Lin — reserved side part, clean temple opening above the frame arms.
  fan([[-33,113,24],[-11,120,58],[18,106,81],[38,79,93],[52,48,82],[60,29,69]],12,5,5)
  fan([[-25,117,34],[-5,112,71],[16,94,86],[29,65,96],[38,38,89],[35,28,87]],8,4,4)
  fan([[-23,111,42],[-23,97,77],[-9,75,91],[6,59,99],[14,35,93]],4.1,2.3,3)
  fan([[-29,114,42],[-16,102,70],[4,80,92],[25,52,97],[43,33,84]],5.1,2.2,4)
  fan([[-31,113,32],[-44,102,70],[-59,76,81],[-67,44,68],[-71,25,51]],9,4.2,4)
  fan([[-28,104,52],[-33,88,78],[-42,63,89],[-47,39,79]],3.8,2.1,2)
  forelock(1,-19,5.7);forelock(-1,-16,5.5)
 }else if(id===1){
  // Zhou — warm layers parted just off centre. On the three practical
  // costumes the back sections feed directly into the high ponytail.
  for(const sign of [-1,1]){
   const x=sign
   if(!cap&&!studio)fan([[7,110,35],[x*22,104,62],[x*45,87,74],[x*68,59,64],[x*79,36,37],[x*78,23,8]],8.5,3.9,5)
   if(!cap&&!studio)fan([[9,111,41],[x*15,97,74],[x*31,72,84],[x*51,55,78],[x*73,29,56]],5.8,2.8,4)
   if(!cap&&!alt&&!retro)fan([[x*11,104,51],[x*41,88,81],[x*59,62,81],[x*68,29,66],[x*72,8,48],[x*66,-26,48],[x*72,-54,55]],4.4,2.4,2)
   if(cap)fan([[x*45,91,34],[x*63,52,50],[x*72,20,41],[x*71,-8,41],[x*67,-40,51],[x*71,-58,44]],2.5,1.4,2)
   if(!tied&&!cap&&!alt&&!retro)fan([[x*51,93,39],[x*72,53,52],[x*83,11,47],[x*76,-31,45],[x*79,-73,49],[x*85,-111,56],[x*77,-137,62],[x*66,-161,53]],6,3,3)
  }
  if(studio&&!cap)for(const s of [-1,1]){
   // A narrow asymmetric part is anchored above the brow and combed
   // around the ear, not into a row of short vertical bangs.
   for(let i=0;i<14;i++){
    const u=i/13
    lock([[7+R(-2,2),55+58*u,76-25*u],[7+s*5,65+54*u,85-21*u],
     [5+s*28,64+44*u,83-19*u],[s*57,53+33*u,75-26*u],
     [s*71,32+27*u,56-26*u],[s*80,20+16*u,32-38*u],
     [s*86,6+16*u,-5-43*u],[s*92,-28+14*u,-53-26*u],
     [s*89,-104,-80-18*u]],R(4,7),2.6,{n:23,power:R(.8,1.17),tone:hair})
   }
   for(let j=0;j<4;j++){
    const z=R(-1,1)
    lock([[6,65+7*j,77-5*j],[8+s*6,66+6*j,85-3*j+z],[5+s*16,70+6*j,84-2*j+z],
     [s*33,64+j*6,82-3*j],[s*58,45+5*j,71-j*2],[s*78,19+j*5,40-3*j]],4.1,1.8,{n:16,power:.82})
   }
   for(let i=0;i<3;i++){
    const u=R(0,1)
    lock([[9+s*6,76+u,74],[5+s*17,75+u,81],[5+s*36,62+i,80],[s*52,46,76],
      [s*65,25+3*i,64],[s*75,15+2*i,41]],2.1,1.5,{n:18,power:R(.73,1.44)})
   }
   fan([[s*67,46,33],[s*79,23,25],[s*95,-19,3],[s*100,-60,-19],[s*91,-101,-49],[s*115,-157,-77],[s*128,-212,-94]],6,3,3)
  }
  if(alt&&!studio)for(const s of [-1,1]){
   fan([[7,84,53],[s*25,78,75],[s*51,65,70],[s*68,43,57],[s*79,28,24],[s*86,12,-32],[s*93,-57,-65],[s*85,-137,-81]],5.2,2.9,5)
  }
  if(retro){
   // Long, irregular waves. The front section falls over one shoulder,
   // the other sweeps behind the ear, exposing the cream collar.
   for(const s of [-1,1]){
    fan([[4,103,55],[s*15,95,70],[s*30,81,78],[s*40,58,80],[s*54,38,76],[s*65,26,67]],8.7,5,4)
    fan([[4,106,56],[s*12,104,82],[s*31,85,93],[s*36,57,94],[s*52,35,89],[s*66,20,71],[s*75,-11,65],[s*72,-29,62]],8,4,3)
    fan([[s*9,92,69],[s*17,75,89],[s*19,51,94],[s*23,34,99],[s*32,21,97]],2.4,1.7,2)
    fan([[s*18,118,45],[s*45,109,74],[s*69,83,77],[s*73,51,67],[s*88,9,56],[s*91,-25,28],[s*80,-58,21],[s*96,-94,-4],[s*97,-120,10]],8,4.5,4)
   }
   const bundle=tieAt(0,8,-47)
   for(let j=0;j<45;j++){
    const a=TAU*(.196+.62*j/44)+R(-.018,.018),x=sin(a),z=cos(a)
    const ahead=x<-.85&&j>34,end=R(341,450)-34*abs(x)
    const phase=R(-.82,.82)+x*3.7,drift=R(14,18)
    const pts=[point(a-.06,.27),point(a,.48,9),V(87*x,26,z*104-13)]
    for(let k=0;k<=16;k++){
     const t=k/16,q=phase+drift*t
     const reach=ahead?109+35*abs(z): -134+26*z
     const swell=(ahead?23:27)*sin(PI*t)+31*t
     const px=x*(91+swell)+sin(q)*(10+5*t)+7*sin(q*.53)
     const pz=mix(z*107-17,reach,ease(0,ahead?.59:.39,t))+15*cos(q)+R(-2.1,2.1)
     pts.push(V(px,-13-(end-13)*t,pz))
    }
    lock(pts,R(9.8,14.3),R(4.2,7.8),{n:28,bundle,power:R(.83,1.46),tone:j%4===1?warm:hair})
   }
  }else if(tied){
   const bundle=tieAt(0,57,-108)
   for(let j=0;j<30;j++){
    const a=TAU*j/30,d=cos(a),b=sin(a),y=R(201,286)
    lock([[17*d,54,-81],[19*d,57+19*b,-113],[29*d,48+18*b,-134],[35*d,8,-146+29*b],
     [39*d,-66,-149+35*b],[37*d-9,-142,-137+27*b],[24*d+7,-y*.9,-149+20*b],[16*d+20,-y,-141+19*b]],
      R(7,12),R(4,7),{bundle,tone:j%4?hair:warm,n:21,power:R(.78,1.16)})
   }
  }else{
   const bundle=tieAt(0,14,-69)
   for(let j=0;j<44;j++){
    const a=TAU*(.209+.582*j/43)+R(-.023,.023),x=sin(a),z=cos(a)
    const phase=R(-.68,.68)+x*2.4,end=R(315,423)-31*abs(x)
    const side=abs(x),deep=36+112*ease(.22,-.76,z)
    const pts=[point(a-.08,.29),point(a,.57,7),V(85*x,14,z*101-16)]
    for(let k=0;k<=7;k++){
     const u=k/7
     pts.push(V(x*(90+(studio?41:12)*u)+sin(phase+u*6.4)*(6+9*u),-25-(end-25)*u,
       mix(z*104-16,-deep-92*side,ease(.015,.52,u))+15*cos(phase+5.1*u)+R(-3,3)))
    }
    lock(pts,R(9,14),R(5,8),{bundle,tone:j%3?hair:warm,n:23,power:R(.71,1.31),twist:R(-.54,.62),tail:.73})
   }
  }
 }else if(twins||(alt||retro)&&id===2){
  // The bands gather low, just behind the upper ear. Slightly different
  // tip lengths and bend radii keep each tail from ending in one spike.
  for(const s of [-1,1]){
   if(retro){
    const bundle=tieAt(s*82,-49,-39)
    bundle.sash=s
    // Three sections alternate above and below their neighbours while
    // following the curve from the parting down behind each ear.
    const centre=new T.CatmullRomCurve3([[s*8,127,34],[s*36,124,32],[s*65,106,25],
     [s*81,76,14],[s*88,47,-2],[s*88,20,-26],[s*87,-11,-39],[s*82,-49,-39]].map(q=>V(...q)))
    const plait=batch()
    for(let j=0;j<3;j++){
     const pts=[]
     for(let k=0;k<=60;k++){
      const t=k/60,p=centre.getPointAt(t),d=centre.getTangentAt(t)
      const out=V(1.3*p.x,max(0,p.y-8),p.z).normalize(),side=V().crossVectors(out,d).normalize()
      const wave=TAU*(t*3.87+j/3),spread=.48+.52*sin(PI*t)**.5
      p.addScaledVector(side,9.4*cos(wave)*spread).addScaledVector(out,3.98*sin(2*wave)*spread)
      pts.push(p)
      for(let m=0;m<=8;m++){
       const angle=m*PI*.25,r=6.65*spread
       const at=p.clone().addScaledVector(side,r*cos(angle)).addScaledVector(out,r*sin(angle))
       plait.dot(at,hair,.53+.62*ease(-3,3,3.98*sin(2*wave)),m/12,t)
       if(k&&m<8)plait.join(plait.count()-1,9)
      }
     }
     lock(pts,7.8,6.9,{n:56,power:1.7})
    }
    plait.finish(group,new T.MeshStandardMaterial({map:fibreMap(),roughness:.82,side:T.DoubleSide,vertexColors:true}),'程希 · 三股编发')
    for(let j=0;j<16;j++){
     const a=j*TAU/16,x=cos(a),z=sin(a),end=R(309,387)
     lock([[s*(70+9*x),0,-58+8*z],[s*(82+11*x),-48,-38+12*z],
      [s*(92+15*x),-82,-9+13*z],[s*(101+19*x),-118,32+16*z],
      [s*(111+17*x),-153,76+13*z],[s*(118+19*x),-207,102+11*z],
      [s*(122+21*x),-261,122+14*z],[s*(123+14*x)+R(-6,6),-end,122+9*z]],
     R(8.2,13.7),R(4.4,7.3),{n:23,bundle,power:R(.83,1.37)})
    }
   }else if(alt){
    const bundle=tieAt(s*43,39,-70)
    for(let j=0;j<22;j++){
     const a=mix(1.46,PI,j/21),x=s*sin(a),z=cos(a),end=R(305,404)-34*abs(x)
     lock([point(a*s,.24),point(a*s,.52,6),[x*86,30,z*104-14],[x*86,-28,z*105-31],
      [x*88,-77,z*87-53],[x*94,-142,z*64-92],[x*103,-214,z*54-119],
      [x*126+R(-7,7),-end+40,z*60-105],[x*117+R(-9,8),-end,z*61-108]],
      R(8,13),R(4.7,7.6),{bundle,n:22,tail:.56,power:R(.89,1.28)})
    }
   }else{
   const bundle=tieAt(s*80,46,-58)
   for(let j=0;j<26;j++){
    const front=j<16
    const a=TAU*(front?j/16:(j-16)/10),q=cos(a),v=sin(a),end=R(350,441)
    const over=v*15-q*19
    const mid=front?
     [[s*(57+7*q),58+9*v,-51],[s*(80+13*q),46+10*v,-58],[s*(104+19*q),13,-45+15*v],
     [s*(106+23*q),-52,-11+21*v],[s*(107+24*q),-97,26+19*v],
     [s*(113+24*q),-150,64+16*v-7*q],[s*(117+26*q),-229,89+14*v-12*q],
     [s*(122+24*q),-306,112+over],[s*(124+25*q)+R(-5,5),-end,105+over+R(-6,6)]]:
     [[s*(55+7*q),65+13*v,-46],[s*(77+11*q),46+12*v,-58],[s*(98+21*q),22+14*v,-63],
     [s*(98+17*q),-43,-69+14*v],[s*(96+19*q),-108,-94+15*v],
     [s*(94+18*q),-162,-119+15*v],[s*(101+19*q),-266,-128+14*v],
     [s*(104+18*q),-end*.87,-124+17*v],[s*(103+21*q)+R(-5,5),-end,-119+16*v+R(-6,6)]]
    for(let k=2;k<mid.length;k++){
     const p=mid[k],u=k/(mid.length-1)
     p[0]+=sin(9*u+2*a)*7*u
     p[2]+=cos(7*u+a)*6*u
    }
    lock(mid,R(8.8,13.6),R(5.8,8.7),{bundle,n:24,fine:2,power:R(.83,1.43),tail:.44,twist:R(-.33,.57)})
   }
   }
   fan([[s*14,111,44],[s*42,95,74],[s*60,62,75],[s*69,26,65],[s*70,-8,50],[s*61,-44,58],[s*48,-81,61]],6,3.3,4)
   fan([[s*19,112,43],[s*49,89,70],[s*64,59,69],[s*73,26,52],[s*70,-20,42],[s*60,-69,42],[s*47,-95,48]],3.2,1.6,2)
  }
  if(studio){
   // A few widely spaced splits reveal the forehead through the dense fringe.
   for(let j=0;j<29;j++){
    const x=mix(-53,53,j/28)+R(-1.2,1.2),z=x*x*.0057,tip=R(12,21)+4.1*sin(.19*x+.58)-2.1*sin(.34*x)+x*x*.00029+(retro?5:0)
    const sway=3.2*sin(x*.122)+2.8*sin(x*.23)+x*.071+.95*cos(x*.55)
    lock([[x*.45,117,42],[x*.61+3,97,77-z*.53],[x*.84-1,70,90-z*.82],
     [x-4.2+sway*.3,38+2.4*cos(x*.27),94-z],[x+sway*.78,tip+6,96-z],[x+sway+R(-4,3),tip-3,90-z]],
     R(2.9,5.7),R(1.8,3.1),{n:18,power:R(.69,1.29)})
   }
   for(const s of [-1,1]){
    fan([[s*26,104,44],[s*56,85,63],[s*69,57,55],[s*77,31,37],[s*83,14,8],[s*82,5,-32]],9,3.6,3)
    fan([[s*18,124,32],[s*35,86,79],[s*51,64,80],[s*60,39,76],[s*66,8,66],[s*65,-33,59],[s*58,-75,61],[s*54,-99,48]],7,4,3)
   }
  }else for(let j=0;j<18;j++){
   const x=mix(-59,59,j/17),z=x*x*.0049+(alt?2:0)
   lock([[x*.41,111,36],[x*.7,99,71-.51*z],[x*.82,67,93-z],
    [x-2,40,98-z],[x+R(-2,2),21,97-z],[x+R(-3,3)+(alt?6:0),R(7,14)+.0024*x*x,92-z]],
    R(3.8,6.3),R(1.9,3.2),{power:R(.79,1.47),tail:.42,fine:3,around:6})
  }
 }else if(id===2){
  // Cheng — oblique razor bob, oxblood undersides and cropped fringe.
  for(let j=0;j<36;j++){
   const a=mix(1.06,TAU-1.09,j/35)+R(-.021,.021),x=sin(a),z=cos(a)
   const end=R(53,71)+(.5+.5*x)*49+9*cos(a*3),tip=1-.09*ease(0,.81,abs(x))
   const oxblood=j%7===0||j===2||j===33
   lock([point(a+.04,.25),point(a+.08,.45,8),V(x*84,36,z*98-7),V(x*90,-8,z*97-9),
    V(x*88,-end*.62,z*94-5),V(x*84,-end*.9,z*85+2),V(x*83*tip,-end,z*75+14)],R(8.5,12.5),R(3.3,6.3),
    {n:19,tail:.39,tone:oxblood?color(0x6e1826):hair,power:R(.9,1.35)})
  }
  for(let j=0;j<15;j++){
   const u=j/14,x=mix(-62,62,u)
   const depth=x*x*.0043
   lock([[x*.25+18,113,34],[x*.55+7,103,67-.3*depth],[x*.87-4,75,90-depth],
    [x-5,48,98-depth],[x-4,30,95-depth],[x+2,R(22,30)+6*u,89-depth]],R(5.8,8.8),R(2.4,4.8),
     {tone:j===3?color(0x4f1824):hair,fine:3,power:R(.89,1.36),tail:.39})
  }
  forelock(1,107,6);forelock(-1,53,5.3)
 }else if(id===3){
  for(let j=0;j<28;j++){
   const a=mix(1.78,TAU-1.78,j/27),x=sin(a),z=cos(a)
   const end=retro?R(62,91)+10*abs(z):home?R(69,108)+12*abs(z):R(94,166)+31*abs(z)
   lock([point(a,.32),point(a,.68,8),[81*x,-29,94*z-17],[72*x,home||retro?-51:-71,84*z-15],
    [77*x,-end*.78,71*z-18],[79*x,-end*.92,84*z-15],[68*x+R(-8,8),-end,107*z-26]],
    R(7.1,12),R(4,6),{n:17,tone:j%4?hair:warm,power:R(.68,1.26),tail:.92})
  }
  if(studio){
   // Split layers, lower return curls and one eye-grazing centre piece.
   fan([[6,103,50],[-3,119,78],[-27,92,98],[-46,66,94],[-57,30,87],[-73,9,69],[-91,12,51]],11,5.1,5)
   fan([[9,106,43],[2,108,78],[-17,75,99],[-22,39,103],[-36,9,92],[-51,-3,83]],8.2,4.1,4)
   fan([[6,88,56],[-3,80,96],[-9,54,103],[-11,20,103],[-18,-13,99]],4.7,2.7,2)
   fan([[14,105,50],[5,96,84],[-5,77,97],[-17,43,102],[-21,14,95],[-31,-9,88]],6.1,2.9,3)
   fan([[10,111,39],[22,121,77],[42,98,88],[65,69,81],[78,41,58],[91,34,34]],10.3,5.1,6)
   fan([[6,113,52],[18,91,92],[31,63,98],[48,29,91],[67,9,66],[75,15,44]],10,4.8,5)
   fan([[7,101,55],[16,81,91],[21,48,101],[31,19,98],[49,1,87],[67,-1,74]],4.7,2.9,4)
   fan([[10,95,52],[24,87,89],[39,66,89],[57,46,82],[71,27,61],[82,18,27]],9,3.5,4)
   fan([[21,107,44],[41,102,81],[62,85,81],[72,54,72],[84,35,49],[80,19,30]],9,4.1,3)
   fan([[-12,109,51],[-29,101,77],[-43,75,87],[-54,38,90],[-75,0,74],[-84,11,59]],6,3.9,2)
   fan([[1,82,64],[7,76,95],[19,48,98],[23,27,101],[32,10,95]],3,1.4,2)
   for(const k of [-1,1]){
    fan([[6,127,36],[36*k,128,56],[63*k,94,60],[82*k,66,44],[88*k,41,9],[97*k,45,-23]],9,4.7,4)
    fan([[44*k,108,39],[69*k,81,70],[82*k,39,49],[87*k,17,15],[88*k,22,-37],[80*k,24,-69]],8.2,4.9,4)
    fan([[53*k,74,-42],[78*k,11,-65],[79*k,-35,-57],[71*k,-66,-59],[82*k,-85,-78],[95*k,-77,-90]],8.5,5,4)
   }
  }else if(home){
   fan([[13,109,31],[-6,122,71],[-21,97,92],[-43,58,100],[-61,27,75],[-77,12,59],[-86,10,46]],11,5.3,6)
   fan([[12,107,43],[15,91,86],[6,52,104],[-3,20,103],[-14,4,96]],4.2,2.1,3)
   fan([[9,113,42],[2,99,71],[-11,67,104],[-23,43,101],[-46,23,88],[-63,15,68]],7.4,3.5,4)
   fan([[-16,108,51],[-36,82,93],[-54,53,87],[-63,19,74],[-61,-8,62],[-49,-25,67]],7.9,3.7,4)
   fan([[21,116,25],[33,115,66],[52,85,83],[62,57,78],[75,34,67],[86,30,40]],10.5,4.6,5)
   fan([[24,104,38],[30,83,89],[41,59,95],[52,28,83],[60,-2,65]],7.1,3.4,4)
  }else{
  fan([[-9,119,42],[20,108,78],[39,78,95],[42,52,88],[31,30,94],[22,14,90]],10,5,5)
  fan([[-45,109,40],[-37,97,82],[-31,74,96],[-41,51,94],[-53,20,81]],10,5,5)
  fan([[-6,109,46],[-10,94,84],[0,66,101],[8,46,103],[7,23,97],[-2,5,98]],7.5,3.1,3)
  }
  forelock(-1,studio?22:38,6.4);forelock(1,studio?14:45,7)
 }else if(retro&&id===4){
  // Short brushed waves, an open forehead and curled ends at the nape.
  for(const s of [-1,1]){
   for(let i=0;i<12;i++){
    const u=i/11,top=R(-4,4),low=s===1?-7:1
    lock([[-8,63+35*u,65-11*u],[s*11-8,89+33*u,83-31*u],
     [s*27-7,106+25*u+top,85-32*u],[s*42-4,107+22*u+top,82-36*u],
     [s*58,88+16*u,78-41*u],[s*65,69+23*u+low,76-48*u],
     [s*82,51+17*u+low,61-52*u],[s*93,55+12*u,44-51*u],[s*95,68+17*u,36-53*u]],
     R(7.4,12.3),R(4.2,7.9),{n:21,power:R(.88,1.51)})
   }
   fan([[-9,90,59],[s*10-8,98,78],[s*31,92,83],[s*42,72,79],[s*56,52,76],[s*73,36,60],[s*84,35,44],[s*90,43,26]],9.4,4.6,4)
   fan([[s*43,92,43],[s*66,78,63],[s*79,48,46],[s*76,27,35],[s*82,16,25],[s*86,19,13]],7.6,4.1,3)
   fan([[-8,82,61],[s*12-7,88,86],[s*34,76,88],[s*47,46,92],[s*67,31,77],[s*83,37,56],[s*88,54,47]],8.7,4.8,4)
   fan([[s*44,97,52],[s*73,83,49],[s*85,62,42],[s*80,39,39],[s*85,19,32],[s*96,14,21],[s*105,22,14]],8.7,4.3,4)
   fan([[s*64,64,-36],[s*83,31,-51],[s*78,-9,-60],[s*69,-38,-61],[s*79,-56,-73],[s*92,-53,-75]],8.3,5.5,4)
   fan([[s*54,10,-69],[s*62,-29,-72],[s*67,-51,-75],[s*71,-69,-74],[s*80,-80,-81],[s*89,-74,-93]],8.7,4.9,4)
   for(let j=0;j<8;j++){
    const x=s*(15+j*6)
    lock([[x,6,-86],[x,-31,-99],[x,-54,-94],[x+s*7,-81,-91],[x+s*14,R(-96,-79),-106]],8.3,5.6,{n:14})
   }
  }
  fan([[-10,94,55],[5,95,87],[24,81,96],[32,58,99],[27,37,102],[20,20,99]],3.4,2.6,2)
  fan([[-11,76,61],[14,85,86],[31,73,94],[39,47,97],[34,26,94]],2.8,1.8,2)
 }else if(cap&&id===4){
  for(let j=0;j<60;j++){
   const a=TAU*(j/60-.5),x=sin(a),z=cos(a),front=ease(-.09,.75,z)
   const end=(studio?R(19,36):R(16,35))*front-(1-front)*(R(20,49)+58*max(-z,0))
   const pts=[point(a,.37),point(a,.68,5)]
   for(let k=0;k<6;k++){
    const t=k/5,b=a+sin(7.3*t+1.4*j)*.095
    const radius=.96+sin(7*t+.75*j)*.072+ease(.6,1,t)*R(.01,world===0?.107:.175)
    pts.push([sin(b)*86*radius,mix(55,end,t),cos(b)*102*radius-5])
   }
   lock(pts,R(6.2,10.3),R(3.1,5.1),{n:17,power:R(.89,1.52),fine:3,twist:R(-.44,.49)})
  }
  if(studio&&!alt)for(const k of [-1,1]){
   // The cap presses the roots in. Let curls unfurl below the sweatband,
   // returning upwards at the temple rather than hanging in a vertical tuft.
   fan([[58*k,44,49],[67*k,27,59],[76*k,19,61],[87*k,16,51],[98*k,23,37]],6.5,4.2,3,{n:14})
   fan([[65*k,42,29],[78*k,26,42],[87*k,13,33],[94*k,11,24],[104*k,20,8]],6.2,3.7,3,{n:14})
   fan([[59*k,43,-21],[77*k,19,-11],[84*k,3,-16],[94*k,-3,-25],[98*k,9,-33]],6.4,4,2,{n:14})
   fan([[65*k,22,-44],[76*k,-21,-46],[81*k,-43,-48],[91*k,-47,-53],[94*k,-41,-67]],6.4,4,2,{n:14})
   fan([[53*k,21,-51],[71*k,-24,-56],[76*k,-56,-67],[80*k,-68,-68],[91*k,-60,-73]],6.8,4,2,{n:14})
   fan([[16*k,54,78],[23*k,42,88],[36*k,32,92],[50*k,27,85],[66*k,28,69]],5.1,3.2,2,{n:15})
  }
  if(studio&&alt)for(const k of [-1,1]){
   fan([[66*k,31,-23],[78*k,-15,-39],[75*k,-47,-44],[87*k,-62,-47],[98*k,-55,-52]],7.1,4.3,5)
   fan([[61*k,-15,-51],[79*k,-37,-48],[76*k,-59,-46],[79*k,-72,-52],[92*k,-75,-59]],6.5,4.2,4)
   fan([[57*k,-2,-57],[68*k,-49,-71],[66*k,-70,-59],[76*k,-95,-72],[85*k,-99,-84]],8.6,5.1,5)
  }
 }else if(id===4){
  // Aye — a dense cropped top over shorter, softer temples.
  for(let j=0;j<22;j++){
   const x=mix(-60,60,j/21),w=abs(x/60)
   lock([[x*.68,108,29],[x*.86+3,96,72-18*w],[x,79,87-23*w],[x+R(-7,5),R(52,69)-12*w,87-22*w]],
    R(3.2,6.1),R(1.5,3.8),{n:9,around:6,power:R(.83,1.35),fine:2})
  }
  for(let k=0;k<53;k++){
   const a=R(-1.18,1.18),f=R(.26,.88)
   lock([point(a+.12,f-.18,1),point(a+.074,f,8),point(a,f+.11,R(7,11)),point(a-.033,min(1.1,f+.21),5)],
    R(3.5,7.6),R(1.9,4),{n:9,around:6,power:R(.88,1.53),fine:2})
  }
 }else if(crop){
  if(studio){
   for(let j=0;j<44;j++){
    const x=mix(-63,63,j/43),w=abs(x/65),travel=R(-17,16)+9*sin(x*.23)
    const y=R(49,78)+8*cos(x*.147)-5*w+(retro?6:0)
    lock([[x*.51,123,12],[x*.69,124-16*w,57-15*w],[x*.88,105-16*w,81-19*w],
     [x+travel*.23,92-19*w,83-19*w],[x+travel*.66,74-13*w,92-25*w],
     [x+travel,y,93-24*w+R(-4,9)]],R(4.9,7.8),R(2.6,4.9),{n:17,power:R(.7,1.32),tone:r()<.21?color(0x56212b):hair})
   }
   for(const s of [-1,1]){
    for(let i=0;i<8;i++){
     const u=i/7
     lock([[s*36,101,37],[s*56,84,59],[s*66,65,60-u*27],[s*72,45,55-u*36],
      [s*75,32-6*u,47-u*34],[s*78,R(14,29),34-u*36]],
      R(3.8,6.1),2.6,{n:13,power:R(.72,1.18)})
    }
   }
   for(let j=0;j<35;j++){
    const a=R(-PI,PI),h=R(.36,.68)
    const p=point(a,h,12)
    p.y+=R(2,12);p.x+=R(-10,10)
    lock([point(a-.18,.12,1),point(a-.23,h*.55,8),point(a-.15,h*.8,12),p],R(3.3,7.7),3.6,{n:12,power:R(.91,1.52)})
   }
  }
  for(let j=0;j<(studio?26:75);j++){
   const a=R(-1.42,1.42),f=R(.25,.86)
   const p=point(a,min(1.11,f+.18),R(6,14))
   p.x+=R(-8,8);p.y+=R(-9,6)
   lock([point(a-.056,f-.21,3),point(a+.04,f-.07,9),point(a,f+.06,R(9,13)),p],
    R(2.3,6.6),R(1.8,3.9),{n:9,around:6,power:R(.77,1.46),fine:3})
  }
 }else if(id===5){
  // Ji — short brushed burgundy layers. The forward pieces lie
  // against the forehead; two offset passes break up the front edge.
  for(let j=0;j<34;j++){
   const x=mix(-69,69,j/33)+R(-3,3),w=abs(x)/69,s=R(-14,11),y=R(46,66)-w*13
   lock([[x*.48,119,23],[x*.7,118-w*17,65-16*w],[x*.84+s,100-21*w,88-24*w],
     [x+s*.51,78-17*w,97-33*w],[x+R(-7,5),y,93-36*w]],
    R(4.4,7.8),R(2.2,4.7),{tone:j%4?hair:warm,n:14,around:6,fine:3,twist:R(-.44,.53),power:R(.81,1.32)})
  }
  forelock(1,-10,4.8);forelock(-1,-13,5)
 }else if(id===6){
  // The silver is carried by individual swept fibres on the top layer.
  // A narrow off-centre part leads into a low tie beneath the occiput.
   // Keep the silver streaks in the graphite family. The previous near-white
   // pigment plus directional cards read as lacquered ribbons in profile.
   const ash=color(0x9b9aa4),pewter=color(0x66656c)
  for(const s of [-1,1]){
   for(let j=0;j<19;j++){
    const u=j/18,theta=mix(1.067,-.73,u),z=sin(theta),y=cos(theta)
    const path=[[-6+R(-1.8,1.8),15+110*y,-9+95*z],
     [s*9-6,20+118*y,-9+104*z],
     [s*31-5,20+111*y,-8+101*z],
     [s*54-3,20+93*y,-9+89*z],
     [s*72,17+65*y,-13+68*z],
     [s*82,18+25*y,-21+42*z],
     [s*78,14-10*u,-51+5*z],[s*(60-9*u),-10+6*z,-82],
     [s*35,-42+7*z,-95],[s*13,-58,-107]]
    // Keep the crown in real clumps rather than broad laminated ribbons.
    // The fine bridge pass below fills the inter-lock gaps at the scalp.
    lock(path,R(5.0,7.2),R(1.7,2.65),{tone:hair,n:25,fine:2,around:7,power:R(.84,1.3)})
    if([1,2,4,5,6,7,10,13].includes(j)&&(s>0||j===2||j===6||j===13)){
     for(let k=0;k<(s>0&&(j===5||j===6)?6:2);k++){
      const amount=R(4.6,7.1),tilt=R(-2.3,2.3)
      const stripe=path.map(([x,y,z],n)=>{
       const t=n/(path.length-1),lift=amount*sin(t*PI)**.58
       return [x+s*lift*ease(.05,.56,t),y+lift*(1-t)+tilt,z+lift*(1.05-t)-tilt*.44]
      })
      lock(stripe,R(.32,.94),.34,{tone:k===0||k===3?ash:pewter,n:23,around:4,fine:1,power:R(.79,1.24)})
     }
    }
   }
   // Narrow curved face-framing sections lie inside the glasses' temples.
   // Keep the face-framing sections on the temporal plane. The previous
   // guides stayed anterior through the whole cheek and read as a floating
   // black wire in profile. They now tuck behind the helix at jaw height.
   const front=[[-6,84,61],[14*s-6,80,74],[33*s-3,63,69],[48*s,43,57],[56*s,22,43],
    [59*s,2,32],[58*s,-18,22],[53*s,-31,18]]
   const count=s>0?8:4
   for(let j=0;j<count;j++){
    const w=j-(count-1)*.5
    const silver=s>0?j===2||j===6:j===2
    const pts=front.map(([x,y,z],k)=>[x+s*w*(.77+.12*sin(k))*(1-.86*ease(5,9,k))+s*2.3*sin(.9*k)*ease(1,6,k),
     y+w*k*.33,z+R(-.51,.51)+(silver?1.73:0)])
    lock(pts,silver?.77:j%3||s<0?1.14:1.54,.78,{tone:silver?ash:j===5?pewter:hair,n:32,power:silver?.71:1.03})
    if(silver){
     const frontLight=pts.slice(0,6).map(([x,y,z],k)=>[x-.8,y,z+1.87])
     lock(frontLight,.86,.5,{tone:ash,n:24,power:1.28})
    }
   }
   // The finer hair at the parting curves back over the temple. A few
   // silver fibres follow the same path, mostly on the larger section.
   for(let j=0;j<8;j++){
    const u=j/7
    const p=[[-6+s*1.6,64+15*u,76-8*u],[s*10-6,71+17*u,82-9*u],
     [s*28-5,67+17*u,82-7*u],[s*48,51+15*u,74],
     [s*66,34+13*u,55],[s*80,19+10*u,18],[s*82,9,-24]]
    lock(p,R(4.6,6.4),2.5,{tone:hair,n:17,power:R(.7,1.18)})
    if(j===3||s>0&&j===5){
     lock(p.map(([x,y,z],i)=>[x+s*3,y+1.6,z+3.7]),.7,.4,{tone:ash,n:19,power:.8})
    }
   }
   fan([[-4,90,60],[s*26,83,72],[s*51,65,72],[s*69,43,55],[s*79,25,27],[s*77,18,-20]],5.2,2.4,4)
   fan([[-4,85,64],[s*24,76,78],[s*48,55,76],[s*66,36,60],[s*75,22,43]],4.7,2.5,3)
   lock([[-5,83,67],[s*26,79,79],[s*52,66,77],[s*69,44,58],[s*78,28,40],[s*80,17,6]],1.1,.73,
    {tone:ash,n:22,around:5,fine:1,power:s>0?1:.6})
  }
  // A second, very fine pass bridges the gaps between the broad swept locks.
  // These shafts stay close to the crown and carry little highlight, so the
  // part reads as layered hair with visible roots instead of a bald cap or a
  // row of glossy ribbons in three-quarter view.
  for(const s of [-1,1]){
   for(let j=0;j<16;j++){
    const u=j/15,theta=mix(1.02,-.64,u),z=sin(theta),y=cos(theta)
    const path=[[-5+s*R(-.7,.7),15+108*y,-9+92*z],
     [s*(7+9*u)-5,20+113*y,-9+97*z],
     [s*(21+21*u)-4,20+104*y,-9+91*z],
     [s*(38+23*u)-2,17+84*y,-13+77*z],
     [s*(55+18*u),14+53*y,-20+55*z],
     [s*(68+9*u),8+21*y,-34+26*z]]
    lock(path,R(.62,1.18),R(.42,.74),{tone:j%6===2?pewter:hair,n:20,around:4,fine:1,power:R(.44,.78)})
   }
  }
  const bundle=tieAt(0,-57,-108)
  for(let j=0;j<26;j++){
   const a=j*TAU/26,q=cos(a),v=sin(a),end=R(337,441)
   const path=[[12*q,-36,-89+13*v],[15*q,-58,-108+13*v],[23*q,-89,-126+19*v],
    [33*q,-133,-146+22*v],[36*q+4,-193,-157+24*v],[37*q-3,-255,-163+26*v],
    [37*q+12,-end*.82,-166+24*v],[30*q+R(-2,12),-end,-165+26*v]]
   if(j===7||j===14||j===18)lock(path.map(([x,y,z],i)=>[x+2,y+1,z-5*ease(0,3,i)]),.73,.59,{bundle,n:24,tone:ash,power:.8})
   lock(path,R(5.3,8.4),R(2.6,4.8),{bundle,n:20,fine:2,tail:.68,tone:hair,power:R(.75,1.17)})
  }
 }else{
  // The older brother has a generous swept back crown, with one broken
  // S-shaped section dropping forward on the viewer's left.
  for(const s of [-1,1]){
   const left=s<0
   for(let j=0;j<17;j++){
    const u=j/16,f=left?1:.93,h=R(-3.5,4.5)
    const path=[[19+h,70+41*u,60-34*u],[19+s*12,85+39*u,76-32*u],
     [16+s*29,(105+27*u)*f+h,82-35*u],[14+s*46,(115+23*u)*f+h,74-46*u],
     [11+s*60,(109+13*u)*f+h,60-53*u],
     [s*73,85+11*u,35-52*u],[s*84,49+12*u,3-45*u],
     [s*78,30+9*u,-44-16*u],[s*57,-7,-79]]
    lock(path,R(6.7,9.7),R(3.1,4.9),{n:25,around:7,fine:2,power:R(.81,1.39),twist:R(-.18,.24)})
   }
   for(let j=0;j<13;j++){
    const a=mix(0,1,j/12),w=left?59:38,x=19+s*w*a,y=78-15*a*a+(left?1.7:3)*sin(a*6.85)+R(-1.8,1.8)
    lock([[x,y-2,67-12*a*a],[x+s*2,y+4,82-11*a*a],[x+s*8,y+12,86-16*a*a],
     [x+s*21,y+21,78-26*a*a],[x+s*34,y+18,67-26*a*a]],
     R(3.6,6.2),R(1.9,3.2),{n:13,around:6,fine:1,power:R(.76,1.21)})
   }
  }
  for(const s of [-1,1]){
   for(let j=0;j<9;j++){
    const y=R(-22,-8),z=R(16,35)
    lock([[53*s,76,39],[70*s,58,z+24],[77*s,31,z+8],[78*s,7,z],[76*s,y,z-2]],R(2.1,4.5),2.1,{n:16,power:R(.84,1.26)})
   }
  }
  fan([[22,90,57],[6,111,75],[-27,107,89],[-51,81,84],[-63,47,77],[-70,22,52],[-75,1,34]],9.1,4,5)
  fan([[20,88,51],[42,92,66],[60,73,68],[71,53,50],[79,35,31],[76,14,32]],7.2,3.5,5)
  fan([[16,78,44],[32,83,69],[47,76,72],[63,56,61],[73,29,51],[75,11,38]],7.2,3.3,4)
  fan([[14,82,53],[4,93,79],[-14,93,80],[-38,85,80],[-58,69,66]],6.8,3.9,4)
  fan([[4,106,53],[-22,99,88],[-42,72,92],[-42,43,92],[-35,26,92],[-22,21,92]],2.65,1.54,3)
  fan([[-4,96,59],[-23,86,89],[-35,66,95],[-33,40,99],[-27,35,97],[-16,28,95]],1.02,.76,2)
  fan([[12,87,54],[-4,100,82],[-25,87,93],[-41,61,95],[-39,41,94],[-31,30,92]],3.5,2.1,3)
  fan([[-20,93,61],[-42,81,88],[-56,56,87],[-55,32,85],[-51,18,82]],2.75,1.3,2)
  fan([[15,88,60],[4,90,87],[-15,87,95],[-39,76,92],[-42,56,99],[-35,35,101],[-18,27,94]],2.45,1.8,2)
  fan([[17,101,48],[13,118,72],[-8,129,77],[-31,116,80],[-56,91,81],[-77,74,52]],6.4,3.3,3)
  fan([[13,100,55],[9,114,75],[-11,120,84],[-35,107,85],[-46,82,91],[-39,74,94]],4.4,2.4,3)
  fan([[19,99,49],[39,106,71],[57,90,78],[69,69,71],[79,55,55],[86,56,42]],7.6,3.9,4)
  fan([[14,91,63],[7,127,56],[-16,136,59],[-41,122,58],[-67,97,52]],4.8,2.9,3)
 }
 // Curved roots follow the actual exposed hairline and overlap the main
 // sweep. The pigment darkens gradually above the temples and then flows
 // around the head. This prevents an abrupt edge at the two-part seam.
 if(id>=6||retro&&id===4){
  const part=tidy||retro?-6:19
  // Lay the translucent root field downward, so the opacity of each
  // fibre falls to zero against the skin, rather than ending at a cut.
  for(let i=0;i<139;i++){
   const x=mix(-61,61,(i+R(-.49,.49))/138),dir=x<part?-1:1,w=x/60,edge=w*w
   const folded=(tidy?2.32*sin(x*.107):2.48*cos(.166*x)+1.92*sin(x*.234))+1.23*sin(.47*x)
   const y=(tidy?65:70)-edge*(tidy?20:17)+folded+R(-2.06,1.86)
   const travel=dir*R(8.1,15.8)*ease(.53,20,abs(x-part)),slot=Math.floor(R(0,16))
   const lum=R(.79,1.23),extent=R(4.5,9.8),width=R(1.59,2.54)
   for(let j=0;j<=10;j++){
    const t=j/10,v=y+mix(26,-extent,t)
    const px=x+travel*(1-t)**1.17+1.79*sin(3.7*t+x*.11)+1.3*sin(2.7*t+x*.219)
    const [r,d,z]=ringAt(v),s=lim(abs(px/r)),f=sqrt(1-s*s)
    const pz=z+d*f*(1+.328*s*s)+5.35+2.3*sin(PI*t)
    for(const sign of [-1,1]){
     const q=V(px+sign*width*(1-.31*t),v,pz)
     locks.dot(q,hair,lum*(1+6.4*ease(.49,.99,t)),(slot+.5+.43*sign)/16,.175+.853*t)
     if(j&&sign===-1)locks.join(locks.count()-1,2)
    }
   }
  }
  if(tidy){
   // Broad moonlit streak split into a few ash and charcoal fibres.
   for(let j=0;j<8;j++){
    const f=j*.95
    lock([[-5,84+f,65],[10,99+f,72],[29,107+f,70],[55,95+f,58],[75,69+f,31],[84,39+f,-7],[80,12,-53]],
     R(.42,1.1),.45,{n:21,power:R(.58,1.12),tone:j%3===1?color(0xbababf):color(0x88878c)})
   }
  }
 }
 // Combed baby hairs soften the transition to exposed skin. They are
 // oriented along the local scalp, not sheets facing the camera.
 const border=seed(8141+id)
 for(let j=0;j<173;j++){
  const a=TAU*((j+border())/173-.5)
  const outer=abs(a)>1.02,dir=sin(a)>0?1:-1
  // Cheng's front fringe already occupies the hairline. A second field
  // of scalp wisps there would make angular strokes below the bangs.
  if(studio&&(id===1||id===2||id>=6||retro&&id===4)&&!outer)continue
  const over=id>=6?2+border()*(outer?9:5):outer?4+border()*13:3+border()*10
  const lean=dir*(.016+.09*border())
  const tint=border()<.19?warm:hair
  const lum=.7+border()*.97
  const size=.67+1.6*border()
  const u=border()
  for(let k=0;k<=8;k++){
   const v=k/8,b=a+lean*v
   const p=point(b,.81+.19*v,3.5*sin(PI*v)+.3)
   p.y-=over*v*v
   p.z+=over*.29*cos(b)*v
   p.x+=over*.21*sin(b)*v
   const tangent=V(cos(b),0,-sin(b))
   for(const sign of [-1,1]){
    loose.dot(p.clone().addScaledVector(tangent,size*sign),tint,lum,u+.017*sign,v)
    if(k&&sign<0)loose.join(loose.count()-1,2)
   }
  }
 }
 if(studio&&id===5){
  // Extend the fade under the cropped red layers and blend the short
  // outer pieces into the skin in front of each ear.
  for(const side of [-1,1]){
   for(let k=0;k<16;k++){
    const a=k/15
    lock([[side*42,86,49],[side*59,71,54-a*16],[side*68,49,53-a*31],
     [side*73,33,46-a*32],[side*(71+3*a),R(1,18),43-a*30]],
     R(1.3,3.2),1.73,{n:11,power:R(.79,1.38)})
   }
  }
 }
 if(studio&&id===5){
  // Barbers cut across the grain here. Grow the shorter layer directly
  // from the skull surface so the ear notch does not cut a hole in it.
  const clip=seed(76523),rnd=(a,b)=>mix(a,b,clip())
  for(const side of [-1,1])for(let i=0;i<300;i++){
   const a=mix(.8,2.41,(i+clip())/300)
   const y=54-35*ease(.84,1.2,a)-26*ease(1.12,1.32,a)
    +20*ease(1.33,1.526,a)-57*ease(1.696,2.24,a)
   const end=y+rnd(-3,3)+1.6*sin(26*a)+1.3*cos(41*a)
   const slot=Math.floor(rnd(0,16)),radius=rnd(.93,2.16),dye=rnd(.65,1.34)
   const drift=.045*cos(3.7*a)+rnd(-.043,.035),rise=rnd(29,42)
   for(let j=0;j<=8;j++){
    const t=j/8,v=end+(1-t)*rise
    const [r,d,z]=ringAt(v),height=rnd(.66,1.13)+2.2*sin(t*PI)+ease(1.774,2.042,a)*2.5
    for(const sign of [-1,1]){
     const b=a+drift*(1-t)+sign*radius*(1-.33*t)/d
     const c=cos(b),s=sin(b)
     const q=V(side*(r+height)*s,v,z+c*(d+height)*(c>0?1+.32*s*s:1))
     locks.dot(q,hair,dye*(1.6-.47*t),(slot+.5+.435*sign)/16,.09+.913*t,true)
     if(j&&sign<0)locks.join(locks.count()-1,2)
    }
   }
  }
  // Broken exterior tufts lift off the crown against the grain.
  for(let i=0;i<44;i++){
   const a=mix(-PI,PI,(i+clip())/44),f=rnd(.18,.57)
   const k=rnd(-.14,.29),height=rnd(14,23)
   const tip=point(a-k,f+.11,height)
   tip.y+=rnd(.5,4);tip.x+=rnd(-5,6)
   lock([point(a,.08,0),point(a+k*.5,f*.59,8),point(a,f,13),tip],
    rnd(2.4,5.9),rnd(1.3,2.9),{n:9,tone:clip()<.5?color(0x59202b):hair,power:rnd(.82,1.26)})
  }
 }
 // Narrow outer guides begin under the denser locks and taper past
 // the brow in silhouette. Their asymmetry stays fixed as the head turns.
 if(studio&&id===2){
  for(const [x,y,drift] of [[-43,11,4],[-27,7,6],[-16,12,3],[5,11,-3],[13,8,6],[37,15,7],[49,5,8]]){
   const z=x*x*.0057
   lock([[x*.41,114,44],[x*.51,97,79-z*.52],[x-3,66,94-z],[x-4,37,98-z],[x,24,98-z],[x+drift,y,92-z]],1.79,.91,{n:17,power:1.17})
  }
 }
 if(studio&&id===3){
  for(const [x,offset,width] of [[5,-18,2.6],[7,-8,1.8],[10,13,1.54],[1,-21,1.16]]){
   const s=Math.sign(offset)
   lock([[4,99,65],[x,89,92],[x+s*2,68,103],[x+s*3,39,107],
    [x+offset*.55,14,103],[x+offset,3,98]],width,1.69,{n:18,power:R(.77,1.15)})
  }
  lock([[8,112,49],[26,112,78],[39,83,98],[46,48,96],[66,23,78],[81,12,64]],3.43,1.4,{n:21,power:1.23})
 }
 if(studio&&id===1){
  for(const s of [-1,1])for(let i=0;i<5;i++){
   const x=i*.25
   lock([[s*32,67,51],[s*58,51,69],[s*(63+9*x),24,54+x*6],[s*(68+7*x),-9,47+11*x],
    [s*(73-3*x),-45+17*x,46+8*x],[s*(63-4*x),-69+22*x,51+6*x]],R(.7,1.43),R(.44,.76),{n:17,power:R(.78,1.31)})
  }
 }
 if(id===7){
  lock([[12,87,62],[-2,102,86],[-21,88,94],[-27,68,91],[-22,48,94],[-11,36,96]],1.68,.63,{n:18,power:1.15})
  lock([[4,90,59],[-14,99,82],[-28,80,92],[-36,56,97],[-30,41,98],[-17,31,98]],2.3,1.21,{n:18,power:1.11})
  lock([[27,93,51],[35,91,82],[44,80,87],[56,63,77],[63,42,74]],1.56,.91,{n:18,power:1.25})
 }
 if(id===6){
  for(const s of [-1,1]){
   lock([[-4,95,55],[7*s,79,86],[21*s,68,91],[47*s,46,88],[57*s,29,84],[61*s,16,83]],1.57,.59,{n:19,power:1.12})
   lock([[-9,78,64],[3*s,72,86],[24*s,61,91],[45*s,49,86],[56*s,31,84],[59*s,14,81]],.84,.47,{n:18,power:1.6})
  }
 }
 const tex=studio?silkMap():fibreMap()
 const shellInk=studio?new T.MeshPhysicalMaterial({vertexColors:true,map:rootMap(),roughness:.95,specularIntensity:.1}):null
 const filament={vertexColors:true,map:tex,transparent:true,alphaTest:.42,alphaToCoverage:true,depthWrite:true,side:T.DoubleSide}
 // The previous studio preset made every lock read like lacquered plastic.
 // A rougher, lower-clearcoat cuticle keeps directional highlights while
 // preserving the dry breakup of real hair under a soft key light.
 const cuticle=studio?new T.MeshPhysicalMaterial({...filament,alphaTest:.12,roughness:.78,clearcoat:.012,clearcoatRoughness:.52,specularIntensity:.15}):new T.MeshStandardMaterial({vertexColors:true,roughness:.77,map:tex})
 const rootMat=shellInk||new T.MeshStandardMaterial({vertexColors:true,roughness:.8,map:tex})
 const strays=studio?new T.MeshPhysicalMaterial({...filament,roughness:.80,specularIntensity:.12}):new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide})
 strays.userData.filament=true
 // A groom needs a visible root-to-tip shaft layer in addition to the
 // coverage cards. These narrow tubes are rooted on the same scalp field as
 // `point()` and give the profile a real directional break-up at the part,
 // temples and nape. Keep the count bounded so the browser preview remains
 // lightweight. The wide cards below provide density while these curves
 // provide strand scale and a stable root.
 const strandMaterial=new T.MeshPhysicalMaterial({
  name:'头皮发丝 · 根部曲线',color:hair,roughness:.82,metalness:0,
  clearcoat:.012,clearcoatRoughness:.55,specularIntensity:.10,side:T.FrontSide
 })
 const strandCount=studio?(id===6?72:24):retro?18:12
 for(let k=0;k<strandCount;k++){
  const a=(k/strandCount-.5)*TAU+R(-.035,.035)
  const drift=(id===1?.18:id===6?-.12:id===7?.14:.07)*sin(a)
  const points=[]
  for(let j=0;j<6;j++){
   const t=.035+j*.172
   const turn=a+drift*t+.018*sin(k*2.41+t*7.2)
   const over=2.1+1.4*sin(PI*t)*(.7+.3*R(0,1))
   const p=point(turn,t,over)
   if(j>3&&((id===1&&abs(a)>1.35)||(id===6&&a<-.6)))p.y-=2.2*(j-3)
   points.push(p)
  }
  const curve=new T.CatmullRomCurve3(points,false,'centripetal')
  curve.arcLengthDivisions=24
  const geometry=new T.TubeGeometry(curve,18,.082+R(0,.028),5,false)
  // Hair guides are authored in millimetres, while the batch fibre layers
  // already emit metres. Keep the root-to-tip shafts in the same metric
  // space or they become 1000x too large and disappear from the scalp.
  geometry.scale(.001,.001,.001)
  const mesh=new T.Mesh(geometry,strandMaterial)
  mesh.name='头皮根部发丝 '+(k+1)
  mesh.castShadow=true;mesh.receiveShadow=true
  group.add(mesh)
 }
 shell.finish(group,rootMat,'Hairline')
 locks.finish(group,cuticle,'Locks')
 filaments.finish(group,strays,'Filaments')
 const fringe=studio?new T.MeshBasicMaterial(filament):new T.MeshStandardMaterial({vertexColors:true,roughness:.73,map:fibreMap(true),side:T.DoubleSide,transparent:true,alphaTest:.42,alphaToCoverage:true,depthWrite:true})
 if(studio)cuticle.forceSinglePass=fringe.forceSinglePass=strays.forceSinglePass=true
 loose.finish(group,fringe,'Wisps')
 const joints=tails.map((t,i)=>{
  const joint=new T.Group(),hair=new T.Group()
  joint.position.copy(t.pivot)
  joint.name='发束根部 '+(i+1)
  hair.position.copy(t.pivot).negate()
  joint.add(hair);group.add(joint)
  t.locks.finish(hair,cuticle,'Lengths')
  t.filaments.finish(hair,strays,'Flyaways')
  t.loose.finish(hair,fringe,'Edges')
  if(t.sash)wineRibbon(hair,t.sash)
  return joint
 })
 if(studio)group.traverse(o=>{
  if(o.isMesh&&o.material.transparent)o.renderOrder=o.material===cuticle?1:o.material===fringe?2:3
 })
 if(studio&&!c.forestSilk)lightHair(group)
 if(joints.length){
  const upright=new T.Quaternion()
  group.userData.follow=()=>{
   upright.copy(head.quaternion).invert()
   for(const joint of joints)joint.quaternion.identity().slerp(upright,twins?.94:.82)
  }
 }
 adorn(c,group,tied,torso)
 return group
}

// A small rigid-part combiner keeps the earbuds, earpads, rivets and
// stage-specific ornaments inexpensive to draw. Cups remain poseable.
function fittings(parent){
 const matte=[],metal=[]
 function part(g,c,p,rotation=[0,0,0],shine=true){
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)))
  g.translate(...p)
  ;(shine?metal:matte).push([g,color(c)])
 }
 function ring(c,p,r,d,rot,shine=true){part(new T.TorusGeometry(r,d,7,32),c,p,rot,shine)}
 function coin(c,p,r,d,rot,shine=true){
  part(new T.CylinderGeometry(r,r,d,32).rotateX(PI*.5),c,p,rot,shine)
 }
 function pin(c,p,s,shine=true){
  const [x,y,z]=Array.isArray(s)?s:[s,s,s]
  part(new T.SphereGeometry(1,10,7).scale(x,y,z),c,p,undefined,shine)
 }
 function cable(c,d,pts,shine=true,n=14){
  part(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(k=>V(...k))),n,d,7,false),c,[0,0,0],undefined,shine)
 }
 function box(c,p,w,h,d,rot,shine=true){part(new T.BoxGeometry(w,h,d),c,p,rot,shine)}
 function finish(label){
  for(const parts of [matte,metal]){
   if(!parts.length)continue
   const xyz=[],rgb=[],normal=[],ix=[]
   for(const [g,t] of parts){
    const base=xyz.length/3,storage=g.attributes
    for(const q of storage.position.array)xyz.push(q*.001)
    normal.push(...storage.normal.array)
    for(let i=0;i<storage.position.count;i++)rgb.push(t.r,t.g,t.b)
    if(g.index)for(const k of g.index.array)ix.push(k+base)
    else for(let k=0;k<storage.position.count;k++)ix.push(k+base)
    g.dispose()
   }
   const merged=new T.BufferGeometry()
   merged.setIndex(ix)
   for(const [name,ar] of [['position',xyz],['color',rgb],['normal',normal]])merged.setAttribute(name,new T.Float32BufferAttribute(ar,3))
   const alloy=parts===metal
   const m=new T.Mesh(merged,new T.MeshStandardMaterial({vertexColors:true,roughness:alloy?.36:.71,metalness:alloy?.53:0}))
   m.name=label+(alloy?' · metal':' · lining');m.receiveShadow=m.castShadow=true;parent.add(m)
  }
 }
 return {ring,coin,pin,cable,box,finish}
}
// Both bow loops and hanging ends are sewn to the low ponytail anchor.
function wineRibbon(parent,s){
 const silk=batch(),wine=color(0x80132b),hem=color(0xa5203a),tie=fittings(parent)
 tie.ring(0x571025,[s*82,-49,-39],15.3,4.8,[1.09,0,0],false)
 tie.pin(0x861833,[s*95,-46,-25],[8,7,9],false)
 tie.finish('程希 · 缎结')
 for(const dir of [-1,1]){
  const path=dir<0?[[94,-46,-26],[91,-40,-12],[81,-35,1],[77,-39,6],[83,-46,-3],[94,-46,-25]]:
   [[94,-46,-26],[107,-36,-30],[124,-36,-39],[128,-41,-42],[119,-47,-39],[94,-46,-25]]
  for(const loop of [false,true]){
   const pts=loop?path:dir<0?[[94,-46,-24],[100,-69,3],[104,-110,45],[108,-151,94],[119,-216,126],[120,-262,140]]:
    [[94,-46,-28],[111,-78,4],[128,-110,32],[133,-142,72],[144,-179,88],[147,-231,114]]
   const curve=new T.CatmullRomCurve3(pts.map(([x,y,z])=>V(s*x,y,z)))
   for(let j=0;j<=26;j++){
    const t=j/26,p=curve.getPointAt(t),tangent=curve.getTangentAt(t)
    const axis=V().crossVectors(tangent,V(.68*s,0,1)).normalize().applyAxisAngle(tangent,.62*sin(t*TAU+dir))
    for(let k=0;k<=4;k++){
     const u=k*.5-1,q=p.clone().addScaledVector(axis,u*(loop?6.2:4.5))
     q.z+=.77*(1-u*u)
     if(!loop&&t===1)q.y-=abs(u)*3
     silk.dot(q,abs(u)===1?hem:wine,.93+.135*sin(t*15+u))
     if(j&&k<4)silk.join(silk.count()-1,5)
    }
   }
  }
 }
 silk.finish(parent,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.49}),'程希 · 双尾酒红缎带')
}
function adorn(c,group,tied,torso){
 const {id,world}=c,hardware=fittings(group),{coin,pin,cable,ring,box}=hardware
 const brass=0xb28b56,nickel=0xb4b9be,rubber=0x181b21,garnet=0x9f2036
 const accent=world===5?brass:world===8?0xe0dbd1:0x709bb1
 if(world===2&&id>0&&id<6)return
 if(world===7&&c.alternate===true){
  if(id===2)confettiBow(group)
  if(id===3&&c.episode===1)houseHeadphones(group)
  if(id===4)watchCap(group)
  return
 }
 if(world===0&&id<6){
  if(id===1||id===4)headwear(group,id===1)
  if(id===2)bows(group)
  if(id===3)headset(group,torso)
  return
 }
 if(id===3){
  const arch=[]
  for(let j=0;j<=16;j++){
   const a=PI*j/16
   arch.push([104*cos(a),31+126*sin(a),-8.5+6*sin(a)])
  }
  cable(rubber,7.5,arch,false,39)
  for(const side of [-1,1])cable(0x313844,4.1,arch.map(([x,y,z])=>[x,y,z+side*7]),false,39)
  cable(accent,1.2,arch.map(([x,y,z])=>[x*1.064,6+y,z+3]),true,37)
  for(const s of [-1,1]){
   const cup=new T.Group()
   cup.name=s>0?'右耳罩':'左耳罩'
   cup.position.set(.103*s,.04,-.007);group.add(cup)
   const f=fittings(cup),rot=[0,s*PI*.5,0],pt=(x,y=0,z=0)=>[(x-103)*s,-58+y,7+z]
   f.box(0x46515e,[0,-13,1],11,36,13,[0,0,0])
   for(let j=0;j<5;j++)f.box(nickel,[6*s,-6-j*3.8,1],1,.8,7,[0,0,0])
   f.ring(rubber,pt(92),29.5,9.7,rot,false)
   f.coin(0x252a35,pt(103),37,13,rot,false)
   f.ring(0x3d4754,pt(109),35,2.4,rot)
   f.coin(0x3c4b5f,pt(113),32,7,rot)
   f.ring(accent,pt(116),29,.97,rot)
   f.coin(rubber,pt(117),24,2.3,rot,false)
   f.ring(0x60707a,pt(119),20,1.5,rot)
   for(let k=-3;k<=3;k++){
    const radius=14*Math.sqrt(1-(k/4)**2)
    f.box(0x343e4d,pt(119,k*3.8),1.1,1.35,2*radius,[0,0,0],false)
   }
   for(const sign of [-1,1]){
    f.cable(nickel,2.1,[[0,-22,0],pt(113,29,sign*19),pt(116,15,sign*32),pt(116,0,sign*36)])
    f.pin(accent,pt(116,0,sign*36),3.9)
   }
   f.box(accent,pt(109,-14,34),5,7,3,[.23,0,0])
   f.finish('陈默 · 机能耳机')
  }
 }
 if(id===2){
  const rot=[-.1,-.89,-.27],p=[-71,43,68]
  const gold=world===5||world===6?brass:nickel
  cable(0x4a2127,3.7,[[-57,56,75],p,[-82,32,46],[-86,26,30]])
  coin(rubber,p,15,4,rot,false)
  ring(garnet,[-72,44,69],13.5,2,rot)
  ring(gold,[-73,44,70],8.4,1,rot)
  const axis=new T.Euler(...rot)
  for(let k=0;k<12;k++){
   const a=TAU*k/12
   const q=V(15*cos(a),15*sin(a),.6).applyEuler(axis).add(V(...p))
   box(k%3?0x63434b:gold,q.toArray(),4,2.4,3,[rot[0],rot[1],rot[2]+a])
  }
  pin(garnet,[-75,44,71],4.4)
  cable(gold,.85,[[-81,42,63],[-87,26,47],[-93,15,27],[-91,23,4]])
  if([1,5,6].includes(world)){
   for(let k=0;k<9;k++)pin(k%2?garnet:gold,[-91,24-4.1*k,48],1.6)
   pin(garnet,[-91,-15,48],[2.6,6,2.6])
  }
 }
 if(id===1){
  if(tied){
   for(let k=0;k<3;k++)ring(k===1?0x94715a:c.trim,[0,57,-108-k*4],19.3,3.5,[.19,0,0],false)
  }else{
   cable(brass,1.4,[[72,52,57],[82,45,42],[86,42,16],[88,42,-5]])
   for(let j=0;j<5;j++)pin(0xe9dbbd,[80+1.9*j,49-1.9*j,55-5.7*j],j===2?3.2:2.1)
  }
  if([1,6].includes(world)){
   cable(brass,1.6,[[94,49,50],[82,42,45],[64,31,26]])
   for(let j=0;j<5;j++)pin(j===0?brass:0xe6d2b7,[89+5*sin(TAU*j/5),49+5*cos(TAU*j/5),53],3.9)
   for(let j=0;j<13;j++)pin(0xe6d2b7,[92,44-j*4.1,50],1.2)
   pin(0x6e9990,[92,-11,50],[2.8,7,2.8])
  }
 }
 if(id===6){
  for(let k=-1;k<=1;k++)ring(0x141316,[0,-57+3*k,-108+2*k],16.8,3.1,[1.05,0,0],false)
 }
 if(id===5&&world!==4){
  ring(world===6?brass:0x626364,[74,-43.5,7],5.8,1,[0,.61,0])
  pin(world===6?brass:0x626364,[74,-37.7,7],1.8)
 }
 hardware.finish('发饰')
}

// The hat and visor use separate curves. The eight panel newsboy is
// gathered into a narrower sweatband, the six-panel cap has a rigid bill.
function headwear(group,news){
 const shell=batch(),hardware=fittings(group),{pin,cable,ring,box}=hardware
 const cloth=new T.Color(news?0xeadfd0:0x1e2338),stitch=new T.Color(news?0xbba993:0x42465a)
 const count=news?8:6,r=seed(1135),N=96
 const crown=(a,t,off=0)=>{
  const b=t*PI*.5,h=news?153:150
  const edge=news?16+31*cos(a):33+15*cos(a)
  const dent=pow(.5+.5*cos(count*a),6)
  const ripple=news?1.8*sin(4*a+b)+.8*sin(17*a+b):.4*sin(4*a+b)
  const sag=news?25*pow(sin(PI*pow(t,2.35)),1.24):3.4*sin(PI*t)
  const width=(news?94:92)+sag+ripple-(news?3.3:1.15)*dent
  const radial=sin(b)*(news?1+.145*(1-t):1)+off*.0092
  return V((width+1)*radial*sin(a),mix(edge,h,cos(b))+off*cos(b)+(news?5.8*sin(a+.4)*sin(b)+1.2*sin(11*a)*sin(PI*t):0),
    (width+17)*radial*cos(a)-9-(news?8:0)*sin(b))
 }
 const band=(a,t,off=0)=>{
  const q=crown(a,1)
  q.y+=3-15*t
  const d=1.013+(.012+.007*sin(PI*t))+off*.01
  q.x*=d;q.z*=d
  return q
 }
 const bill=(a,t)=>{
  const p=band(a,1),w=cos(a/.99*PI*.5)
  p.x*=1+t*.09*w
  p.z+=t*(news?46:56)*pow(max(0,w),.71)
  p.y+=4+3*w*w-(news?12:7)*t*w+2.2*sin(PI*t)*w-(news?7:15)*t*(1-w*w)
  return p
 }
 const patch=(w,h,fn,tint,lum)=>{
  for(let j=0;j<=h;j++){
   const t=j/h
   for(let k=0;k<=w;k++){
    const u=k/w
    const p=fn(u,t)
    shell.dot(p,tint,lum(u,t)*(.944+.107*r()),u,t)
    if(j&&k<w)shell.join(shell.count()-1,w+1)
   }
  }
 }
 patch(N,25,(u,t)=>crown(u*TAU,t),cloth,(u,t)=>1-.105*pow(.5+.5*cos(u*count*TAU),5)-.095*ease(.94,1,t))
 patch(N,6,(u,t)=>band(u*TAU,t),cloth,(u,t)=>(news?.81:.91)+.049*sin(u*64*TAU))
 patch(48,8,(u,t)=>bill(mix(-.99,.99,u),t),cloth,()=>1)
 const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n).toArray())
 for(let j=0;j<count;j++){
  const a=j/count*TAU
  cable(stitch,.65,sample(14,t=>crown(a,t,.7)),false,17)
  if(!news){
   const v=a+PI/count
   const p=crown(v,.48,.53)
   ring(0x44465a,p.toArray(),2.72,.93,[0,v,0,'YXZ'],false)
   pin(0x111323,p.toArray(),2.2,false)
  }
 }
 for(const t of [0,.89])cable(stitch,.7,sample(55,u=>band(u*TAU,t,.49)),false,67)
 cable(cloth,1.68,sample(36,u=>bill(mix(-.99,.99,u),1)),false,42)
 for(const t of [.89,.82])cable(stitch,.47,sample(36,u=>bill(mix(-.99,.99,u),t)),false,41)
 pin(cloth,crown(0,0,1.6).toArray(),[7.5,4.8,7.5],false)
 if(!news){
  const chalk=0xf8f6f3
  // Original woven angular ligature on the raised front panels.
  for(const line of [[[-20,61],[-8,94],[3,60],[16,93]], [[-13,62],[-2,92],[10,62],[20,80]], [[-17,76],[1,76],[19,76]]]){
   const pts=line.map(([x,y])=>{
    const t=acos((y-48)/102)/(PI*.5)
    return [x,y,crown(Math.asin(x/(93*sin(t*PI*.5))),t,1.9).z]
   })
   cable(chalk,1.63,pts,false,13)
  }
  box(0x262c40,[0,31,-121],41,15,3,[0,0,0],false)
  box(0xb8bac2,[21,31,-119],5,17,4,[0,-.15,0])
 }
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide})
 {
  const w=128,data=new Uint8ClampedArray(w*w*4)
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
   const tilt=sin((i+j)*TAU/16)
   const v=154+tilt*14+48*sin(i*TAU/8+tilt)*sin(j*TAU/8)+r()*31
   const q=4*(j*w+i)
   data[q]=data[q+1]=data[q+2]=v;data[q+3]=255
  }
  const tex=surface(data,w,w)
  tex.colorSpace=T.NoColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(17,5);tex.anisotropy=4
  material.bumpMap=tex;material.bumpScale=news?.00065:.00037
  material.roughnessMap=surface(Uint8ClampedArray.from(data,v=>v*1.14),w,w)
  material.roughnessMap.colorSpace=T.NoColorSpace;material.roughness=1
  material.roughnessMap.wrapS=material.roughnessMap.wrapT=T.RepeatWrapping
  material.roughnessMap.repeat.copy(tex.repeat);material.roughnessMap.anisotropy=4
  const weave=Uint8ClampedArray.from(data,q=>q===255?255:211+.21*q)
  material.map=surface(weave,w,w)
  material.map.wrapS=material.map.wrapT=T.RepeatWrapping
  material.map.repeat.copy(tex.repeat);material.map.anisotropy=4
 }
 shell.finish(group,material,news?'周之之 · 八片软呢帽':'阿野 · 棒球帽')
 hardware.finish('帽线')
}

function bows(group){
 const f=fittings(group),bow=batch(),black=0x151419,dye=color(black)
 for(const s of [-1,1]){
  const pivot=V(88*s,45,-59)
  f.pin(black,pivot.toArray(),[14,13,14],false)
  for(const shift of [-1,0,1]){
   const a=shift*.81+(s<0?.13:.54),len=shift===0?52:41+3*shift*s
   for(let j=0;j<=24;j++){
    const t=j/24
    const ribbon=t*len,w=pow(max(0,sin(PI*(.024+.976*t))),.61)
    for(let k=0;k<=6;k++){
     const u=k/3-1
     const twist=2.7*t-.95+shift*.47,pleat=cos(4.57*u+1.8*t)
     const lift=w*(8*u*cos(twist)+2.4*pleat+4.2*sin(t*5+s*shift))
     const p=V((cos(a)*ribbon-lift*sin(a))*s,sin(a)*ribbon+lift*cos(a),
      12*w+2.7*pleat+u*8*w*sin(twist)).add(pivot)
     bow.dot(p,dye,.88+.46*pleat)
     if(j&&k<6)bow.join(bow.count()-1,7)
    }
   }
  }
 }
 bow.finish(group,new T.MeshStandardMaterial({vertexColors:true,roughness:.73,side:T.DoubleSide}),'程希 · 蝶结')
 f.finish('缎结')
}

// EP01, first floor. One ear stays under its cushion while the other
// cup has been slid behind the pinna to listen. The whole accessory is
// opt-in, including the cable. The quiet costume keeps its original hair.
function houseHeadphones(group){
 const assembly=new T.Group()
 assembly.name='住宅耳机'
 assembly.visible=false
 group.add(assembly)
 const ink=0x17191c,pad=0x222327,satin=0xc6c9cf,trim=0x858c97,face=0x31363e
 const band=fittings(assembly)
 // The left temple has a fuller curl. Arch clearance follows the swept
 // profile of this particular wolf cut, including the slanted parting.
 const guide=[[-110,43,-5],[-107,69,-6],[-99,92,-8],[-84,115,-12],
  [-66,130,-16],[-44,140,-21],[-19,145,-26],[5,146,-31],
  [32,144,-35],[55,135,-40],[76,118,-45],[92,97,-49],[103,72,-53],[106,43,-55]]
 const crest=(height,z)=>guide.map(([x,y,b])=>[x+height*x/107,y+height*(y-43)/103,b+z])
 band.cable(ink,5.18,guide,false,64)
 for(const side of [-1,1]){
  band.cable(pad,4.47,crest(-.39,side*5.27),false,64)
  band.cable(satin,1.6,crest(3.57,side*7.26),true,64)
  band.cable(trim,.47,crest(4.16,side*5.62),true,64)
 }
 for(const s of [-1,1]){
  const aside=s>0,anchor=aside?[106,43,-55]:[-110,43,-5]
  band.box(ink,anchor,12.2,21.7,20,[0,0,0],false)
  band.box(trim,[anchor[0],34,anchor[2]],12.4,3.9,20.4,[0,0,0])
  const cup=new T.Group()
  cup.name=aside?'拨开的耳罩':'贴耳耳罩'
  const x=aside?106:-108,y=aside?-3:-8,z=aside?-56:-4
  cup.position.set(x*.001,y*.001,z*.001)
  cup.rotation.y=aside?.195:-.037
  assembly.add(cup)
  const f=fittings(cup),r=[0,PI/2,0],at=(d,h=0,b=0)=>[s*d,h,b]
  f.ring(ink,at(-9),27.5,9.4,r,false)
  f.ring(0x414244,at(-11),34.6,.63,r,false)
  f.coin(pad,at(-1),35.2,9,r,false)
  f.ring(0x111315,at(2),34.4,1.8,r,false)
  f.coin(trim,at(6),34.3,6.2,r)
  f.ring(satin,at(8),31.5,2.67,r)
  f.coin(satin,at(10),30.7,3.1,r)
  f.ring(0x494c50,at(11.52),26.6,.92,r)
  f.coin(ink,at(12),24.7,3.2,r,false)
  f.ring(trim,at(13.91),21.6,.67,r)
  f.coin(face,at(14.1),19.2,1.9,r,false)
  // The brushed metal yoke attaches to the front and rear of the
  // capsule. Its pivot stays visible when the cup is displaced.
  for(const sign of [-1,1]){
   f.cable(satin,2.17,[at(0,42),at(3,35,18*sign),at(3,22,32*sign),at(3,4,36*sign)],true,16)
   f.pin(ink,at(3,4,36*sign),4.22,false)
   f.pin(satin,at(4,4,39*sign),2.8)
  }
  for(let j=-5;j<=5;j++){
   const len=2*Math.sqrt(16**2-(j*2.8)**2)
   f.box(0x0e1013,at(15.12,j*2.8),.55,1.13,len,[0,0,0],false)
  }
  for(let j=0;j<3;j++){
   const a=2*PI*j/3
   f.coin(trim,at(12.1,28.62*sin(a),28.62*cos(a)),.84,1.5,r)
  }
  if(!aside){
   f.box(ink,at(5,-34,1),6,14,7,[0,0,0],false)
   for(let j=0;j<3;j++)f.box(trim,at(5,-39+2.1*j,1),6.42,1,7.4,[0,0,0])
  }
  f.finish('银黑耳罩')
 }
 band.finish('包覆头梁')
 // The jack follows the earcup. Toward the neckline the slack follows
 // the torso, so tilting the head never lifts cable through the chin.
 const cable=fittings(assembly)
 cable.cable(ink,1.15,[[-113,-47,-3],[-113,-71,3],[-108,-95,23],[-95,-116,39],
  [-75,-129,53],[-56,-138,56],[-44,-145,52],[-37,-154,43]],false,36)
 cable.finish('耳机线')
 const line=assembly.children.at(-1),pos=line.geometry.attributes.position
 const rest=pos.array.slice(),temp=V(),anchored=V(),inverse=new T.Quaternion()
 line.frustumCulled=false
 group.userData.follow=()=>{
  if(!assembly.visible)return
  inverse.copy(group.parent.quaternion).invert()
  for(let i=0;i<pos.count;i++){
   temp.fromArray(rest,i*3)
   temp.lerp(anchored.copy(temp).applyQuaternion(inverse),ease(-.057,-.146,temp.y))
   pos.setXYZ(i,temp.x,temp.y,temp.z)
  }
  pos.needsUpdate=true
 }
}

function headset(group,torso){
 const g=new T.Group()
 g.name='陈默 · 银边有线耳机'
 if(torso)torso.add(g)
 else {group.add(g);g.position.set(0,-.68,-.018)}
 const f=fittings(g),silver=0xc2c3c9,ebony=0x141519
 const path=[]
 for(let j=0;j<=32;j++){
  const a=4.68*(j/32-.5)
  path.push([77*sin(a),548+25*cos(a),-87*cos(a)-2])
 }
 f.cable(silver,5.7,path,true,43)
 for(const k of [-1,1])f.cable(ebony,2.9,path.map(([x,y,z])=>[x,y+k*5,z]),false,43)
 for(const s of [-1,1]){
  const rot=[0,s*.91,0]
  const p=(d,y=0)=>[s*(29+sin(.91)*d),508+y,104+cos(.91)*d]
  // Hinged yoke from the actual headband endpoint to the centre
  // of the cup's outer shell. No separate floating cap.
  const hinge=path[s>0?path.length-1:0]
  f.pin(0x36373e,hinge,[6.1,7.8,6.1],false)
  f.cable(0x8e8f92,4.15,[hinge,[s*55,527,76],[s*52,526,90],[s*48,525,100],p(8,23)])
  f.cable(0xd0d1d6,1.18,[[s*55,530.8,76],[s*52,529.8,90],[s*48,528.8,100],p(8,26.6)])
  f.pin(0x3c3c40,p(8,23),[4.9,5.2,4.6],false)
  f.coin(silver,p(12,23),3,1.8,rot)
  f.coin(0x262629,p(13,23),1.1,.6,rot,false)
  f.coin(ebony,p(-5),29,17,rot,false)
  f.ring(ebony,p(-10),23.6,6,rot,false)
  f.coin(silver,p(5),28,10,rot)
  f.ring(0xd9dcde,p(9),24.5,3,rot)
  f.coin(ebony,p(10),20,2.8,rot,false)
  f.ring(0x484855,p(12),17,.8,rot)
  f.cable(ebony,1.07,[p(4,-22),[s*29,459,117],[s*19,388,148],[s*12,338,160],[0,293,157]],false,33)
 }
 f.box(0x242326,[0,276,155],6,33,5,[.15,0,0],false)
 f.cable(ebony,1.2,[[0,269,154],[1,222,142],[5,167,139],[30,96,140],[64,38,141],[72,-14,146],[80,-34,124]],false,47)
 f.finish('颈挂式耳机')
}

// A pair of gathered, padded fabric loops carried on a narrow headband.
// UV distances track the increasing fabric width from knot to outer edge.
function confettiBow(group){
 const band=fittings(group),bow=batch(),white=color(0xfffdfa)
 const base=0xeee5df
 for(const s of [-1,1]){
  band.cable(base,4.4,[[0,134,39],[47*s,118,44],[76*s,77,38],[85*s,29,13],[83*s,9,1]],false,21)
  for(let j=0;j<=28;j++){
   const t=j/28,span=sin(t*PI*.5),height=13+67*span**.82-4*ease(.82,1,t)
   const middle=136-28*span**1.15+5*s
   for(let k=0;k<=44;k++){
    const a=TAU*k/44,w=sin(a),fold=sin(8.4*w+2.7*t+s*.48)*sin(PI*t)**.6
    const x=s*(6+span*(113-11*w*w-5*w**8)+10*w*span+3*fold)
    const z=62-37*span*span+(1.8+18.2*sin(PI*t)**.51)*cos(a)+fold*(10-6*t)-3*w-9*w*w*span
    const q=V(x,middle+height*w+5*fold,z)
    bow.dot(q,white,.93+.12*fold-.13*ease(.9,1,t),span*1.14+.36*s+.022*fold,w*height/101+.062*span-.025*cos(a))
    if(j&&k<44)bow.join(bow.count()-1,45)
   }
  }
 }
 for(let j=0;j<=12;j++)for(let k=0;k<=20;k++){
  const a=TAU*k/20,x=j/6-1,r=16+2.9*x*x+1.7*cos(6*x)
  bow.dot(V(17*x,136+sin(a)*r+2*x,62+cos(a)*r),white,.95+.07*cos(8*x),.17*x, .33*sin(a))
  if(j&&k<20)bow.join(bow.count()-1,21)
 }
 const ink=[[219,73,94],[92,168,211],[248,140,183],[92,205,165],[245,190,109],[162,126,204],[65,116,193],[231,157,175],[181,212,135]]
 const n=320,data=new Uint8ClampedArray(n*n*4),rnd=seed(732)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const row=Math.floor(y/32),col=(x+(row%2)*16)%n
  const dye=ink[(row*7+Math.floor(col/32)*4+row%3)%ink.length]
  const blend=ease(10.2,8.6,Math.hypot(col%32-16,y%32-16))
  const index=4*(y*n+x)
  for(let u=0;u<3;u++)data[index+u]=mix(246,dye[u],blend)+rnd()*15-7
  data[index+3]=255
 }
 const tex=surface(data,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 bow.finish(group,new T.MeshStandardMaterial({vertexColors:true,map:tex,roughness:.86,side:T.DoubleSide}),'程希 · 彩点双褶蝴蝶结')
 band.finish('缎面发箍')
}

// The turned cuff has independent rounded edges and stands proud of
// the recessed, six-gore knit crown. Both share a ribbed yarn texture.
function watchCap(group){
 const knit=batch(),olive=color(0x64573b)
 const N=130
 for(const cuff of [false,true]){
  const steps=cuff?14:27
  for(let j=0;j<=steps;j++){
   const t=j/steps,b=t*PI*.5
   for(let k=0;k<=N;k++){
    const a=TAU*k/N,h=-7+34*cos(a)+1.5*sin(3*a)
    const dent=pow(.5+.5*cos(6*a-.12),9)*sin(PI*t)
    const fold=4.2*sin(11*t+1.45*cos(a)+.2*sin(6*a))*sin(PI*t)
    const w=cuff?95+3.7*sin(PI*t)-3.5*(cos(PI*t)**12):
     (91+fold-3.9*dent+2.2*sin(3*a+4*t))*sin(b)**.78
    const y=cuff?h+58*(1-t):mix(h+30,158,cos(b))-6*dent+5.7*sin(a-.2)*sin(PI*t)
    const q=V(w*sin(a)+(cuff?0:12*cos(b)**3),y,w*1.147*cos(a)-10-(cuff?0:28*cos(b)**2))
    knit.dot(q,olive,cuff?1.02-.084*sin(TAU*t)+.24*ease(.1,0,t):.94-.34*dent+.033*fold-.23*ease(.58,.85,t),k/N*24,t*(cuff?1.53:4.4))
    if(j&&k<N)knit.join(knit.count()-1,N+1)
   }
  }
 }
 const n=192,data=new Uint8ClampedArray(n*n*4),rnd=seed(961)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=TAU*x/24,v=TAU*y/12
  const p=cos(u+.17*sin(v)),twist=cos(v-3.8*abs(sin(u)))
  const f=215+25*p+11*twist+27*(rnd()-.5)
  const offset=4*(y*n+x)
  data[offset]=data[offset+1]=data[offset+2]=f
  data[offset+3]=255
 }
 const tex=surface(data,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8
 const bump=tex.clone();bump.colorSpace=T.NoColorSpace
 knit.finish(group,new T.MeshStandardMaterial({vertexColors:true,map:tex,bumpMap:bump,bumpScale:.00078,roughness:.96,side:T.DoubleSide}),'阿野 · 橄榄色罗纹毛帽')
}
