// Episode 02 • Saturday streetwear. All measurements in metres. The shirting,
// club stripes and dot jacquard are woven in UV space at fixed thread counts.
import * as T from './three.js'
import {tailor,textiles,knitYarn,printCloth,V,spline,lerp,ease,clamp,blend,dye} from './tailor.js'
import {retroPlaid} from './lower.js'
const {sin,cos,exp,abs,max,min,PI}=Math,tau=PI*2
const sides=[-1,1],seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i)),G=(v,w)=>exp(-((v/w)**2))
const brass=0xb19a7e,ink=0x17151b,cream=0xf1e4cd
function silk(m,name,repeat,base,paint){
 const N=128,data=new Uint8Array(N*N*4)
 let seed=49
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const k=(x+y*N)*4,a=x/N,b=y/N
  const col=paint(a,b)||base
  seed=(seed*16807)%2147483647
  const value=.956+.088*seed/2147483647+.039*cos((x+y)*tau/4)+.032*sin(tau*(x/4-y/8))
  for(let j=0;j<3;j++)data[k+j]=min(255,((col>>(16-j*8))&255)*value)
  data[k+3]=255
 }
 const tex=new T.DataTexture(data,N,N,T.RGBAFormat)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter
 tex.anisotropy=4;tex.needsUpdate=true
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,map:tex,roughness:.74,vertexColors:true})
 mat.repeat=repeat;mat.name=name
 m[name]=mat
}
function materials(id){
 const m=textiles()
 knitYarn(m,id===1||id===3?3:5)
 if(id===0||id===4)silk(m,'条纹府绸',id===0?20.5:16,id===0?0xf4d7da:0xeee3d6,(x,y)=>{
  const t=(x*(id===0?8:4))%1
  return id===0?t<.28?0xd8afb3:t<.35?0xe9b8bd:0:t<.088?0x865f58:0
 })
 if(id===0||id>=4)silk(m,'斜纹丝领带',1,id===4?0x702e39:0x202132,(x,y)=>{
  if(id===4)return Math.hypot(((x+.25*Math.floor(y*2))%0.5)-.25,(y%.5)-.25)<.041?0xe8c8a5:0
  const u=(y-x+2)%1
  return id===0?u<.041?0xfbd2ca:u<.104?0x713942:0:u<.089?0xd7ba98:u<.14?0xa37754:u<.18?0xe6cda1:0
 })
 if(id===2){
  printCloth(m,2)
  m.print.map.dispose();m.print.map=retroPlaid(2)
  m.print.repeat=1/.052
 }
 return m
}
function arms(c,rig,m){
 const {id:i,base:B,trim:C}=c
 const col=i===3||i===5?C:i===0?0xffffff:B
 const kind=i===0?'条纹府绸':'cloth'
 const fit=c.female?.9:i===4?1.08:1,short=i===3
 if(i===2)return
 for(const {upper,lower,side:d} of rig.arms){
  const b=tailor(upper,m,'过肩与袖山'),f=tailor(lower,m,'袖克夫')
  // The shared deltoid is needed in sleeveless costumes. Remove only its
  // hidden cap for these dropped sleeves. Keep the elbow and lower bicep.
  if(!c.female)for(const mesh of upper.children){
   if(!mesh.isMesh||!mesh.name.startsWith(upper.name+' / surface '))continue
   const g=mesh.geometry,idx=g.index.array,pos=g.attributes.position,keep=[]
   for(let j=0;j<idx.length;j+=3)
    if(max(pos.getY(idx[j]),pos.getY(idx[j+1]),pos.getY(idx[j+2]))<-.103)
     keep.push(idx[j],idx[j+1],idx[j+2])
   g.setIndex(keep)
  }
  const head=[[-.365,.044],[-.331,.054],[-.273,.06],[-.19,.065],[-.124,.068],[-.04,.075],[.012,.071],[.034,.055],[.048,.027],[.053,.002]]
  const elbow=[[-.207,.041],[-.179,.042],[-.151,.055],[-.11,.057],[-.068,.055],[-.023,.052],[.014,.052],[.034,.044],[.055,.006]]
  const sleeve=up=>(a,y,r=0)=>{
   const size=spline(up?head:elbow,y)[0]
   const offset=up?y+.317:y
   const bunched=G(offset,i===0?.089:.094)
   // Fold under tension on the inner elbow and release at the outer bend.
   const crease=offset-.033-.026*sin(a+.55*d)+.008*sin(a*3-.4)
   const bias=offset-.085+.031*cos(a-.31*d)
   const fold=bunched*(i===0?1:.74)*(.009*G(crease,.016)-.0057*G(crease+.018,.013)
     +.0067*G(bias,.018)-.0046*G(bias-.018,.014)+.0031*sin(a*3+62*y))
   const linen=G(y+.168,.19)*(.0031*sin(a*7+sin(a*3+y*17))+.0019*cos(14*a+y*11))
   const wide=short?.035*ease(-y/.27):i>=4?(up?.013*ease(-y/.142):.009*G(y+.081,.101)):0
   const R=fit*size+fold+linen+wide+r-(i===0?.005*G(y+.099,.116):0)
   const x=sin(a)*R
   const point=V(x,y-(up?.119*ease((y+.06)/.107)*x*d:0),cos(a)*1.077*R)
   if(up&&!c.female){
    // Remove crown fullness above the natural shoulder. A little more ease
    // stays behind the armhole for the rolled, tucked-in forearm.
    const t=ease((y+.111)/.153),turn=(i===0?.028:i===3?.025:.021)
    point.y-=t*(turn+.27*x*d)
    point.x-=t*d*.007
    point.z*=1-.053*t
   }
   return point
  }
  const u=sleeve(true),l=sleeve(false)
  const shade=(a,y,v)=>.945+.071*cos(a*6+sin(y*17))-.142*G(v,.06)
  const topEnd=short?-.273:i===0?-.341:-.354
  b.shell(u,topEnd,.053,col,{kind,n:52,m:56,shade})
  b.grid(52,1,(t,v)=>u(t*tau,.053).lerp(u(0,.052,-.003),v),col,true,kind)
  b.cord(dye(i===0?B:col,.76),.00124,seq(41,t=>u(d*2.31,lerp(topEnd,.026,t),.0014)))
  b.cord(dye(i===0?B:col,.88),.00123,seq(45,t=>u(t*tau,-.051-.018*cos(t*tau),.0016)))
  if(short){
   b.shell(u,topEnd,topEnd+.017,dye(col,.938),{n:45,m:3,off:.002})
   b.cord(dye(col,.84),.00115,seq(53,t=>u(t*tau,topEnd+.009,.003)))
  }
  b.finish()
  if(short)continue
  const end=i===0?-.102:-.194
  f.shell(l,end+(i===0?.014:0),.055,col,{kind,n:48,m:40,shade})
  const band=(y,depth,c,off=.004)=>{
   f.shell(l,y,y+depth,c,{off,n:46,m:8,shade:(a,y,v)=>.94-.106*cos(a*22)-.163*G(v,.052)})
   f.cord(dye(c,.83),.00126,seq(51,t=>l(t*tau,y,off)))
  }
  if(i===0){
   const cuff=(t,v)=>{
    const A=lerp(-PI,PI,t),outer=G(sin(A)-d,.311)
    return l(A,end+.056*v-.009*outer,.009+(.009+.011*v)*outer)
   }
   f.grid(60,8,cuff,C,true)
   for(const t of [0,1])f.grid(60,4,(u,v)=>{
    const a=lerp(-PI,PI,u)
    return cuff(u,t).lerp(l(a,end+.022+t*.031,-.001),v)
   },dye(C,t?.93:.785),true)
   f.cord(dye(C,.875),.001,seq(64,t=>cuff(t,.954)),'cloth')
   f.cord(dye(C,.894),.00124,seq(66,t=>cuff(t,.043)))
   f.bead(cream,l(d*.595,end+.026,.011),.005)
  }else{
   if(i===4)band(end-.009,.032,C)
   const start=end+(i===4?.015:0)
   band(start,i===1?.075:.063,B,.006)
   if(i===5)for(const j of [0,1])band(start+.011+j*.023,.009,C,.008)
  }
  f.finish()
 }
}
export function retro(c,rig,bodice){
 const {id:i,base:B,trim:C}=c,m=materials(i)
 const {shell,cord,grid,bead,finish}=tailor(rig.torso,m,'倒置城市 · '+['条纹衬衫','双排扣开衫','花边背心裙','针织背心','飞行夹克','校队夹克'][i])
 const hem=[.063,.099,.111,-.126,.067,-.137][i]
 const s={i,w:2,hem,is:(...names)=>names.includes(i===0?'traveller':i===1||i===2?'tailored':'vest')}
 const mould=bodice(c,s)
 const p=(a,y,r=0)=>{
  const q=mould(a,y,r),ca=cos(a),sa=sin(a)
  if(i<3||i===4){
   const w=[.173,.154,.147,0,.185][i],z=[.119,.111,.108,0,.125][i]
   const taper=ease((hem+.046-y)/.041)
   q.x=lerp(q.x,sa*(w+r),taper);q.z=lerp(q.z,ca*(z+r),taper)
  }
  if(i===2){
   const pinch=.018*G(y-.178,.109)+.012*G(y-.303,.102)
   q.x-=sa*pinch
  }
  if(i===3||i===5){
   q.y+=ease(-y/.152)*(.075*sa*sa+(i===5?.125*ease((.067-sa)*2)*max(ca,0):0))
   q.z+=ca*.015*ease(-y/.158)
  }
  if(y>.476){
   const direct=c.female?.058:.065
   const turn=ease((y-.477)/.07)
   q.lerp(V(sa*(direct+r),y-.026*max(0,ca)**3,ca*(.067+r)-.007),turn)
  }
  q.y+=(c.female?.012:.007)*G(y-.507,.046)*G(abs(sa)-.969,.186)
  if(!c.female)q.y-=(i===0?.007:.003)*G(y-.485,.039)*sa**4
  if(i===0){
   // Gentle gathering above the high waist, and a pressed centre placket.
   const slack=(.0049*sin(24*a+13*y)+.0031*cos(11*a-15*y))*G(y-.119,.055)
   q.x+=slack*sa
   q.z+=slack*ca
   const mid=G(a,.329)
   q.z=lerp(q.z,.004+ca*(spline([[.063,.115],[.085,.128],[.121,.125],[.215,.122],[.34,.135],[.402,.127],[.465,.107],[.49,.093],[.52,.076],[.545,.056]],y)[0]+r),mid)
  }
  return q
 }
 const base=i===0||i===4?0xffffff:i===5?0x97abc8:C
 const stripe=i===0||i===4?'条纹府绸':'cloth'
 const shade=(a,y)=>{
  const cut=i===0||i===4
  const silk=cut?.214*G(a-.019*sin((y-.063)*13),.213)*ease((.515-y)/.059):0
  const collar=cut?.194*G(y-.49+.088*abs(a),.021)*G(a,.54):0
  return .974-silk-collar-.202*G(y-.525,.021)+.03*sin(a*11+sin(y*17))-.129*G(y-hem,.01)
 }
 if(i===0){
  // The collar stand and shirt have one common seam. Pinstripes stop at
  // the seam and cannot poke through a separate white insert.
  const standLine=a=>.539-.053*max(0,cos(a))**13
  shell(p,hem,standLine,base,{n:122,m:82,kind:stripe,shade})
  shell(p,standLine,.546,C,{n:122,m:10,shade:(a,y)=>.938+.052*cos(a*4)})
  cord(dye(C,.9),.0014,seq(102,t=>p(t*tau,.546,.0008)),'cloth')
  for(const d of sides)cord(dye(B,.85),.00077,seq(53,t=>p(d*.067,lerp(.083,.482,t),.0014)),'cloth')
 }else{
  // Shirt meets the collar at the neckline instead of filling in the V.
  const neckLine=a=>.542-.054*max(0,cos(a))**4
  shell(p,hem,i===4?.483:i===1?.545:neckLine,base,{n:112,m:73,kind:stripe,shade})
  if(i===4)shell(p,.482,neckLine,C,{n:112,m:16,off:.001})
 }
 const line=(col,r,start,end,h=.004,kind='trim')=>cord(col,r,seq(32,t=>p(lerp(start[0],end[0],t),lerp(start[1],end[1],t),h)),kind)
 const snap=(a,y,col,h=.012,r=.0074)=>{
  bead(dye(col,.59),p(a,y,h),r,r,.0037)
  bead(col,p(a,y,h+.0026),.826*r,.826*r,.0041)
 }
 
 function collar(col,wide=.088,h=.431,off=0){
  const wideTurn=off>.01
  const stand=(a,v)=>V(sin(a)*lerp(wideTurn?.127:.093,wideTurn?.091:.066,v),.491+.061*v-(wideTurn?.043:.029)*max(cos(a),0),cos(a)*lerp(wideTurn?.139:.096,wideTurn?.103:.077,v)-.009)
  const start=wideTurn?.869:i===0?.046:.091
  grid(64,9,(u,v)=>stand(lerp(start,tau-start,u),v),col)
  if(!wideTurn)grid(24,7,(u,v)=>{
   const a=(u-.5)*.82
   return stand(a,v)
  },col)
  for(const d of sides){
   const leaf=(u,v)=>{
    const tip=V(d*lerp(wideTurn?.074:i===0?.005:.008,wide,u),lerp(wideTurn?.459:i===0?.503:.508,h,u),lerp(i===0?.106:.113,i===0?.121:.116,u)+off)
    const pt=tip.lerp(stand(d*lerp(start,1.411,u),1),v)
    pt.z+=(i===0?.006:.011)*sin(PI*u)+(i===0?.013+.014*u*u:.017)*sin(PI*v)
    return pt
   }
   grid(18,18,(u,v)=>[leaf(d>0?u:1-u,v),.88+.104*sin(3*u)],col)
   for(const edge of [0,1]){
    const at=(u,w)=>edge?leaf(1-w,u):leaf(u,w)
    cord(dye(col,.75),.00115,seq(23,t=>at(t,0)),'cloth')
    cord(dye(col,1.116),.00074,seq(23,t=>at(t,.054).add(V(0,0,.0012))),'cloth')
   }
  }
 }
 if(i!==1)collar(i===0?C:i===4?C:base,i===0?.092:i===5?.069:.074,i===0?.416:.441)
 if(i===0||i>=4){
  const low=i===5?-.017:i===4?.076:.054,high=i===5?.43:.459
  const stripeSize=i===5?.065:i===4?.039:.059
  const necktie=(u,v)=>{
   const y=lerp(low,high,v),x=u*2-1,w=(.039-.012*v-.008*ease((v-.84)/.16))*(i===4?1.11:1)
   // Trace the actual mould at each point including the mitred tip.
   const yCut=y+abs(x)*.029*ease((.143-v)/.143)+(i===5?.012:0)
   const angle=.019*sin(6*v)+x*w/.183
   const pt=p(angle,yCut,.0042+.0047*G(v-.992,.061))
   if(i===0||i===4){
    const buckle=(i===0?.14:.147)-.0037*x*x
    pt.z=max(pt.z,buckle-.025*ease((yCut-.081)/.043))
   }
   pt.z+=.0037*cos(2*x)+.0012*sin(12*v)-.0033*G(x,.27)*G(v-.941,.099)
   return [pt,.968+.078*cos(4*x)-.239*G(v-1,.075)-.186*G(x,.27)*G(v-.94,.092),undefined,[x*w/stripeSize,(y-low)/stripeSize]]
  }
  grid(18,81,necktie,0xffffff,false,'斜纹丝领带')
  for(const edge of [0,1])cord(ink,.00112,seq(81,t=>necktie(edge,t)[0]))
  const knot=i===4?0x702e39:0x222339
  // The underside turns back onto the blade. A flattened seam also closes
  // the side view when the wearer raises the watch and the neck rotates.
  const tiePoint=(u,v)=>{
   const a=u*tau,h=lerp(high-.002,i===0?.501:.512,v)
   const width=.0184+.008*v+.0011*sin(PI*v)
   const z=i===0?p(0,h).z+.0004:lerp(p(0,high).z+.004,.099,v)
   return V(sin(a)*width,h,z+cos(a)*(.013+.0024*sin(v*PI)))
  }
  grid(34,16,(u,v)=>[tiePoint(u,v),.948+.057*sin(u*tau*6+v)],knot,true)
  for(const cap of [0,1]){
   const h=tiePoint(0,cap).y
   const pin=p(0,h,.0031)
   grid(34,4,(u,v)=>tiePoint(u,cap).lerp(pin,v),dye(knot,.918),true)
  }
  if(i===0)cord(0x272836,.00138,seq(25,t=>tiePoint(t,.068)),'cloth')
  if(i===5)cord(cream,.00195,[V(-.016,.458,.136),V(.019,.471,.134)])
 }
 if(i===1){
  for(let j=0;j<3;j++){
   const y=.507+.021*j
   const roll=(a,v)=>{
    const r=.081-.006*j+.0032*sin(PI*v)-v*.006
    return V(sin(a)*r,y+v*.024-.022*max(cos(a),0)**2,cos(a)*r-.007)
   }
   grid(88,9,(u,v)=>[roll(u*tau,v),.86+.131*sin(PI*v)-.05*cos(49*tau*u)],C,true)
  }
  // Folded ribbing turns into the interior along a 3 mm radius.
  grid(92,10,(u,v)=>{
   const a=tau*u,r=.063-.0028*(1-cos(PI*v))
   return [V(sin(a)*r,.573-.022*max(0,cos(a))**2+.003*sin(PI*v),cos(a)*r-.007),.92-.17*v]
  },C,true)
  for(const d of sides)line(0xeee3d2,.0017,[.226*d,.445],[0,.381])
  line(0xe4d9c5,.00176,[0,.38],[0,.299])
  snap(0,.368,cream,.008,.005)
 }
 if(i===1||i===3||i>=4){
  const bottom=i===1?.102:i===3?-.041:i===4?.024:-.092
  const gap=y=>i===1?max(0,(y-.302)*2.3)+.126*ease((.16-y)/.061):i===3?.461*ease((y-.417)/.089):i===4?.285+.048*sin(y*14)+.392*ease((y-.438)/.09):.315+.067*sin(y*8+.744)+.59*ease((y-.427)/.096)
  const round=(a,y)=>.014+.009*G(y-.117,.177)+.004*sin(11*a+sin(19*y))-.009*G(y-bottom,.031)
  const outer=(a,y,r=0)=>{
   const q=p(a,y,round(a,y)+r)
   if(i===3||i===5)q.y+=.003*ease((y-.469)/.056)-ease(-y/.152)*(.075*sin(a)*sin(a)+(i===5?.125*ease((.067-sin(a))*2)*max(cos(a),0):0))
   return q
  }
  grid(99,65,(u,v)=>{
   const y=lerp(bottom,i===1?.501+.013*ease(min(u,1-u)*11):i===3?.51:i===5?.499:.537,v),a=lerp(gap(y),tau-gap(y),u)
   return [outer(a,y),.923+.056*cos(14*a+sin(4*v))-.111*G(v,.013)]
  },B)
  const dh=i===1?.067:.052
  const welt=(y,h,col,r,e)=>shell(outer,y,y+h,col,{a:e,b:tau-e,n:130,m:7,off:r,shade:(a,y,v)=>.95-.115*cos(59*a)-.118*G(v,.12)})
  welt(bottom,dh,dye(B,.863),.0037,gap(bottom))
  if(i===5)for(const j of [0,1])welt(bottom+.009+j*.021,.009,C,.0059,.459)
  for(const d of sides){
   const lip=t=>{const y=lerp(bottom,i===1?.501:i===5?.499:.537,t);return outer(d*gap(y),y,.002)}
   if(i!==3)cord(dye(B,.68),.004,seq(64,lip))
   if(i===4){
    cord(0x877362,.00126,seq(59,lip),'metal')
    for(let j=0;j<78;j++){
     const x=lip(j/80)
     cord(0x877362,.00104,[x.clone().add(V(-.0019,0,.002)),x.clone().add(V(.0025,.0001,.002))],'metal')
    }
   }
   if(i===5){
    for(let j=0;j<6;j++){
     const h=bottom+.03+.097*j,a=d*(gap(h)+.064)
     snap(a,h,0x65514d,round(a,h)+.004,.0068)
    }
   }
   if(i>=4){
    const at=t=>outer(d*(.762+.107*t),lerp(bottom+.094,bottom+.228,t),.004)
    cord(dye(B,.61),.009,seq(26,at))
    cord(i===5?C:dye(B,1.35),.007,seq(26,t=>at(t).add(V(.002*d,0,.003))),'cloth')
   }
   if(i===3){
    const rib=t=>{
     const a=d*lerp(.867,2.3,t),y=.247+.233*sin(t*PI)
     return outer(a,y,-.003)
    }
    cord(dye(B,.828),.007,seq(36,rib),'cloth',10)
    for(let k=0;k<31;k++){
     const pt=rib((k+.5)/31)
     cord(dye(B,1.13),.00086,[pt.clone().add(V(-.006*d,.002,.007)),pt.clone().add(V(.006*d,.003,.007))])
    }
   }
  }
  if(i===1){
   for(const d of sides)for(const y of [.195,.265])snap(.098*d,y,0xcfb284,.029,.0084)
   const logo=[[.525,.36],[.576,.373],[.671,.336],[.541,.329],[.753,.359],[.631,.329],[.737,.329]]
   for(let k=1;k<logo.length;k++)line(0xdfc79d,.00135,logo[k-1],logo[k],.025)
  }
  if(i===4){
   collar(0x312725,.149,.425,.022)
   cord(0xb9b1aa,.00132,seq(39,t=>p(.418*(2*t-1),.462-.059*sin(t*PI),.033)),'metal')
   snap(0,.389,0xbfaf96,.036,.011)
   line(cream,.0017,[.699,.351],[.774,.356],.024)
  }
  if(i===5){
   // Re-use the entire upper body edge as the bottom ring. Knit two
   // stripes into the same surface, with no displaced duplicate layers.
   const top=.499,open=gap(top)
   const rib=(u,v)=>{
    const a=lerp(open,tau-open,u),foot=outer(a,top)
    const b=lerp(.713,tau-.713,u)
    const end=V(.091*sin(b),.564-.031*cos(b),.101*cos(b)-.01)
    const pt=foot.lerp(end,v)
    const swell=.0042*sin(PI*v)
    pt.x+=swell*sin(a);pt.z+=swell*cos(a)
    return pt
   }
   const edges=[0,.212,.352,.564,.704,1]
   for(let k=0;k<5;k++)grid(99,5,(u,t)=>{
    const v=lerp(edges[k],edges[k+1],t)
    return [rib(u,v),.93+.055*cos(92*PI*u)-.109*G(v,.093)]
   },k%2?C:B)
   cord(dye(B,.86),.0014,seq(100,u=>rib(u,1)))
   const patch=[[.519,.37],[.526,.421],[.705,.427],[.762,.415],[.746,.34],[.849,.341],[.854,.309],[.539,.315],[.519,.37]]
   for(let j=1;j<patch.length;j++)line(C,.00165,patch[j-1],patch[j],.032)
   line(0x424455,.012,[.578,.382],[.616,.329],.038)
   for(let j=0;j<6;j++)snap(.7+.097*sin(j*PI/3),.341+.014*cos(j*PI/3),0x4c4f5b,.034,.0062)
  }
 }
 if(i===2){
  // Scooped front and back, covering the bias join of the skirt.
  const depth=a=>.252+.277*ease((abs(sin(a))-.14)/.649)-.17*ease((abs(sin(a))-.804)/.196)
  grid(172,51,(u,v)=>{
   const a=lerp(-PI,PI,u),y=lerp(.117,depth(a),v)
   return [p(a,y,.007),shade(a,y),undefined,[u*17,(y-.117)/.052]]
  },0xffffff,true,'print')
  cord(0x30201f,.0033,seq(166,t=>p(t*tau,depth(t*tau),.009)),'cloth')
  for(let j=0;j<4;j++)snap(0,.284+.051*j,0xeee0d4,.006,.0046)
  for(const d of sides){
   for(let j=0;j<5;j++)line(0xe1cdbc,.0013,[d*(.078+j*.042),.268],[d*(.069+j*.05),.471])
   const flounce=(t,v)=>{
    const a=t*PI
    const wave=sin(16*a+.25*sin(a*6)+.44*v)
    const y=.304+.216*sin(a)+v*(.021+.008*wave)
    const x=.113+.044*sin(a)+v*(.046+.009*wave)
    const z=.129*cos(a)+v*.009*sin(a*15)
    return V(d*x,y,z)
   }
   for(const layer of [0,1]){
    const hem=(t,v)=>flounce(t,v*(1-.35*layer)).add(V(d*.003*layer,.011*layer,0))
    grid(12,103,(u,v)=>[hem(v,u),.86+.14*cos(v*PI*16),undefined,[u*.98,v*11]],0xffffff,false,'print')
    cord(0x312025,.00173,seq(122,t=>hem(t,1)),'cloth')
   }
   // Velvet bow loops wrap behind the jewel. Lower ribbons rest on the bib.
   const loop=(a,t)=>{
    const x=d*(.016+.052*t)
    const y=.462+(.004+.013*t)*sin(a)
    return V(x,y,.142+.006*cos(a)+.002*sin(6*t+2*a))
   }
   grid(26,12,(u,v)=>[loop(u*tau,v),.814+.19*cos(u*4*PI)],0x5c1528,true,'trim')
   cord(0x77223e,.00147,seq(28,t=>loop(t*tau,1)),'trim')
   grid(8,21,(u,v)=>p(d*(.052+.244*v+.134*(u-.5)),.46-.057*v+.016*(u-.5),.02+.003*sin(u*PI)),0x520d24)
  }
  bead(0xd0ab80,V(0,.462,.15),.017,.021,.009)
  bead(0xf6e8d6,V(0,.462,.158),.009,.013,.005,'trim')
  for(let j=0;j<14;j++)bead(0xe9dccf,V(.014*sin(j*PI/7),.462+.018*cos(j*PI/7),.159),.0032)
 }
 if(i===3){
  const scarf=(a,t)=>{
   const mid=abs(cos(a))
   const r=.116+.033*(1-t)+.005*sin(t*11+sin(a*3))
   return V(sin(a)*r,.486+.057*t-.048*mid*(1-t)-.029*max(cos(a),0),cos(a)*(r+.011)-.008)
  }
  grid(71,16,(u,v)=>[scarf(lerp(.803+.14*v,tau-.803-.14*v,u),v),.91+.102*sin(v*14)],0x16161e,false)
  for(const d of sides){
   grid(9,20,(u,v)=>{
    const tip=V(d*.009,.455+.017*(u-.5),.161)
    const rim=V(d*(.116-.029*u),.486+.042*u,.081-.029*u)
    const point=tip.lerp(rim,v)
    point.z+=.009*sin(u*PI)+.009*sin(PI*v)
    return [point,.845+.134*sin(u*6+v)]
   },0x1e1c21)
   const end=(u,v)=>{
    const x=d*(.061*sin(v*1.64)+(.011+.061*sin(PI*v))*(u-.5))
    return V(x,.455-.153*v+.026*(u-.5)*v,.154+.019*v+.009*sin(PI*u)+.005*sin(v*9+d))
   }
   grid(19,24,(u,v)=>[end(u,v),.921-.111*cos(u*PI*3)],0x1d1c23)
   cord(ink,.00131,seq(26,t=>end(.033,t)))
  }
  bead(0x212129,V(0,.458,.154),.028,.019,.021,'cloth')
 }
 finish()
 arms(c,rig,m)
}
