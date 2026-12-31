// Lin Xu, grey wrap shirt. Garment dimensions use true metres: the neckline,
// chain, shirt front and collar stand share one set of body-space landmarks.
import * as T from './three.js'
import {nap} from './shirtYarn.js'
import {tailor,textiles,V,spline,lerp,clamp,ease,dye,blend} from './tailor.js'
const {sin,cos,sqrt,max,min,PI,abs,exp,asin}=Math,tau=2*PI
const ga=(x,w)=>exp(-((x/w)**2))
const seq=(n,f)=>Array.from({length:n+1},(_,j)=>f(j/n,j))
const white=0xfaf9f8,grey=0x4b484f,thread=0x454348
const sides=[-1,1]
function cloth(seed,pattern){
 const n=192,data=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const fleck=(seed>>>16)/65536-.5
  const warp=cos(tau*(i+j)/6)*cos(tau*j/12)
  const grain=sin(tau*(i-j)/8)*cos(tau*i/24)
  const w=abs((i%48)-24)
  const stripe=pattern==='stripe'?w<=1?77:w<5?112:w===5?39:0:0
  const fibre=sin(tau*(i-j)/16)*sin(tau*(i+j)/24)+.51*cos(tau*(i+2*j)/32)
  const pore=(fleck+.5)**11
  const tint=sin(tau*i/32+sin(j*tau/24))*sin(j*tau/48)
  const c=pattern==='skin'?249+fleck*8-18*pore+1.9*tint:237+warp*8+grain*9+fleck*22+5*fibre-stripe+nap(0,i,j)*34+nap(0,i>>1,j>>1)*19
  const k=4*(n*j+i)
  data[k]=data[k+1]=min(255,c);data[k+2]=min(255,c+.056*stripe);data[k+3]=255
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;tex.generateMipmaps=true
 tex.anisotropy=4;tex.needsUpdate=true;tex.name='Lin · '+pattern
 const m=new T.MeshPhysicalMaterial({map:tex,roughness:pattern==='skin'?.63:.86,side:T.DoubleSide,vertexColors:true,
  sheen:pattern==='skin'?0:.07,sheenRoughness:.74,specularIntensity:pattern==='skin'?.16:.18,
  clearcoat:pattern==='skin'?.012:.018,clearcoatRoughness:.52})
 if(pattern!=='skin')m.sheenColor?.setRGB(.66,.60,.55)
 if(pattern==='skin')tex.repeat.set(.186,.186)
 if(pattern==='wool')tex.repeat.set(.281,.281)
 m.name=({wool:'炭灰精纺 · 斜纹',stripe:'细条纹 · 府绸',skin:'肤色 · 锁骨颈肩'})[pattern]
 return m
}
const rise=(x,y,z)=>{
 const shoulder=1-ease((abs(x)-.079)/.132)
 const chest=1-ease((z-.031)/.068)
 return (.022*chest+.001)*ease((y-.235)/.245)*shoulder*(1-ease((y-.539)/.068))
}
function anatomy(c,b){
 const rows=[
  // Bring the upper anterior neck a few millimetres toward the submandibular
  // plane. A small, graded shift closes the visible jaw-to-neck gap while
  // preserving the original collar perimeter and lower shoulder pattern.
  [.31,.146,.122,.107,-.006],[.395,.158,.122,.111,-.005],[.449,.152,.116,.107,-.009],
  [.475,.137,.105,.101,-.012],[.501,.094,.090,.091,-.014],[.518,.067,.077,.080,-.014],
  [.542,.057,.067,.075,-.011],[.573,.054,.062,.071,-.005],[.595,.055,.063,.071,.001],
  [.619,.056,.066,.076,.004],[.652,.061,.078,.074,.006]
 ]
 // Keep the neck in the same calibrated skin family as the face. The former
 // dark mix made the jaw-to-neck join read as a hard triangular seam in side
 // view under the studio key light.
 const skin=blend(c.skin,0xa9655f,.12)
 function surface(a,y){
  const [rx,rz,bz,move]=spline(rows,y)
  const q=cos(a),wing=ga(y-.528,.037)*ga(q+.29,.47)
  const x=(rx+.006*wing)*sin(a),side=abs(x)
  // Paired mastoid heads sink into the manubrium, with a shallow cleft
  // before the clavicular head joins them. The larynx sits between them.
  const muscle=.009+.046*ease((y-.456)/.145)
  const tendon=ga(side-muscle,.0086+.003*ease((.543-y)/.06))*ga(y-.528,.076)
  const split=ga(side-muscle-.014,.007)*ga(y-.49,.04)
  const notch=ga(y-.471,.012)*ga(x-.001,.011)
  const hollow=ga(side-.043,.018)*ga(y-.496,.021)
  const clavicle=ga(y-.464-side*.179-.002*sin(37*x),.006)*ease((side-.006)/.028)
  const adam=ga(y-.526+.31*side,.012)*ga(x-.001,.012)
  const throat=ga(y-.503,.016)*ga(x,.013)
  const crease=ga(y-.511+.042*x+.002*sin(47*x),.0025)*ga(x,.044)
  const relief=.0046*tendon+.0026*split+.0058*adam+.0015*throat-.0053*notch-.0044*hollow+.0051*clavicle-.0018*ga(side-.016,.007)*ga(y-.51,.027)-.00029*crease
  const z=move+q*(q>0?rz:bz*.76)+relief*max(0,q)
  const underJaw=ease((y-.49-.298*side)/.063)*ease((q+.33)*1.02)
  const nape=ga(y-.6,.045)*ease((.556-q)*1.31)
  const occlusion=ga(side-.052+.67*max(0,.49-y),.014)*ga(y-.492,.041)*ease((q+.08)*1.6)
  const sternum=ga(side-.012,.007)*ga(y-.487,.024)
  const pulse=.011*cos(97*y+11*a)*cos(83*y+13*a)+.008*sin(67*y+a*41)+.006*sin(751*y+28*a)*cos(149*y-33*a)
  const backlight=ga(x-.024,.038)*ga(y-.531,.057)*max(0,q)
  const ear=ga(y-.61,.035)*ga(q-.08,.47)
  const line=ga(y-.543-.359*side,.018)*ga(x-.016,.031)*ease(q*1.26)
  const shade=max(.266,.979+pulse+.19*ear-.089*line-.462*occlusion-.346*underJaw-.285*notch-.158*hollow+.12*tendon+.154*clavicle-.125*ease((y-.538)/.066)-.327*nape-.065*sternum-.025*crease-.269*backlight)
  const warm=ga(y-.55,.06)*(.01+.011*cos(a*4))+.021*ga(y-.474,.019)+.029*nape+.011*sin(43*y+a*11)*ga(y-.501,.056)+.038*underJaw
  return [V(x,y,z),shade,new T.Color(skin.r*(1+warm),skin.g*(1-warm),skin.b*(1-.8*warm))]
 }
 b.grid(165,143,(u,v)=>surface(lerp(-PI,PI,u),lerp(.359,.652,v)),skin,true,'skin')
 return (x,y,off=0)=>{
  const a=asin(max(-.999,min(.999,x/spline(rows,y)[0])))
  const pt=surface(a,y)[0];pt.z+=off
  return pt
 }
}
function silver(b,neck){
 const path=u=>{
  const x=u*.062,y=.454+.063*((.035+u*u)**.715-.035**.715)
  return neck(x,y,.0027)
 }
 b.cord(0x855b48,.00142,seq(56,t=>{const q=path(2*t-1);q.y-=.0019;q.z-=.0026;return q}),'skin',6)
 const count=39
 for(let j=0;j<count;j++){
  const u=(j+.5)*2/count-1,pt=path(u)
  const axial=path(u+1/count).sub(path(u-1/count)).multiplyScalar(.72)
  const along=axial.clone().normalize()
  const radial=V(-along.y,along.x,0).normalize().applyAxisAngle(along,(j%2?1:-1)*.65+.28*cos(j*4.1))
  const reflected=j%3===1?0xa99e95:0xd2cbc5
  b.cord(reflected,.00058,seq(12,t=>pt.clone().addScaledVector(axial,cos(t*tau)).addScaledVector(radial,.00162*sin(t*tau))),'metal',6)
 }
}
function shirtSurface(){
 const form=[
  [.02,.147,.117,.12],[.032,.16,.134,.139],[.048,.171,.147,.153],
  [.082,.172,.14,.149],[.149,.168,.134,.139],[.244,.174,.131,.126],
  [.318,.183,.135,.12],[.394,.189,.132,.113],[.432,.219,.124,.112],
  [.465,.208,.113,.108],[.486,.178,.1,.099],[.504,.139,.08,.089],
  [.521,.096,.061,.074],[.537,.047,.038,.054]
 ]
 const cache=new Map()
 const surface=(a,y,off=0)=>{
  if(!cache.has(y))cache.set(y,spline(form,y))
  const [rx,rz,back]=cache.get(y)
  const x=sin(a),q=cos(a)
  const loose=ga(y-.169,.18)
  // Bias-cut folds from the diagonal facing and soft gathers at the waist.
  const crease=ga(a+.332-.479*(y-.278),.029)*ga(y-.156,.126)
  const drape=.0029*sin(10*a+3.7*y+1.65*sin(4*a+y*9))+.0018*sin(17*a-7*y+.66*sin(a*3+11*y))
  const arm=ga(abs(a)-1.021+.137*sin(y*9)+.035*sin(a),.107)*ga(y-.328,.107)
  const lift=ga(y-.053+.012*sin(a*7),.022)
  const pleat=.0063*sin(23*a+18*y+sin(a*6))*lift+.0036*ga(y-.093,.064)*sin(17*a+51*y+.5*sin(8*a))
  const bias=.0036*ga(a+.49-1.75*(y-.139),.126)*ga(y-.133,.173)-.0043*ga(a+.593-1.808*(y-.139),.072)*ga(y-.176,.099)
  const yoke=.0032*ga(y-.447+.074*(abs(a)-1.03),.011)*ga(abs(a)-1.027,.278)
   -.0034*ga(y-.439+.058*(abs(a)-1.03),.01)*ga(abs(a)-.979,.302)
  const crimp=.0034*ga(abs(a)-.617+.7*(y-.239),.111)*ga(y-.276,.164)
    -.0028*ga(abs(a)-.698+.82*(y-.239),.09)*ga(y-.275,.166)
  const pinch=ga(y-.092,.093)*ga(abs(a)-.568,.42)
  const diagonal=.0061*sin(y*87+3.7*a+1.7*sin(4*a))*pinch
  const tension=ga(y-.396,.096)*ga(abs(a)-1.01,.271)
  const dart=.0043*sin(y*91+13*abs(a)+.67*sin(3*a))*tension
  const tensionLine=abs(a)-.827-.64*(y-.353)-.082*sin(29*y+3*a)
  const shoulderFold=ga(y-.388,.114)*(.0051*ga(tensionLine,.084)-.0042*ga(tensionLine-.081,.057))
  const radius=off+shoulderFold+drA(a,y)+bias+yoke+crimp+diagonal+dart+.53*pleat+drape*(.44+.65*loose)-.005*crease-.013*arm
  const h=y+.0069*ga(y-.039,.048)*(.46*sin(7*a+.23)+.49*sin(3*a)+.59*sin(a*4.6))
  return V(x*(rx+radius),h,q*((q>0?rz:back)+radius)-.002-.008*ease((y-.458)/.093))
 }
 function drA(a,y){
  const fold=ga(a+.52-.39*sin(6*y),.062)*ga(y-.261,.148)
  const small=ga(a+.625-.39*sin(6*y),.066)*ga(y-.214,.141)
  return .006*fold-.0027*small+.0007*sin(a*32+sin(16*y+5*a))*ga(y-.131,.181)
 }
 return surface
}
const cut=[
 [.249,-.051,-.05],[.29,-.039,-.029],[.326,-.025,-.009],[.359,-.016,.012],
 [.387,-.029,.026],[.422,-.049,.047],[.46,-.069,.068],[.485,-.081,.079],[.522,-.07,.067],[.537,-.06,.06]
]
const throat=[[.413,.0001],[.437,.011],[.456,.025],[.473,.048],[.484,.069],[.509,.068],[.534,.058]]
function bodyPanels(b,p){
 const {grid,cord}=b,shoulders=new Map()
 const at=(d,y)=>asin(max(-.989,min(.989,spline(cut,y)[d===1?1:0]/p(PI/2,y).x)))
 const opening=(d,y)=>y<.249?-.288:at(d,y)
 for(const d of sides){
  const edge=(u,y,r=0)=>{
   const a=lerp(opening(d,y)+.083*d*ease((y-.511)/.017)+.095*d*ga(y-.503,.018),PI*d,u)
   const pt=p(a,y,r+.0017*ga(u,.019)-.021*ease((y-.492)/.028)*ga(u,.177)-.034*ga(y-.500,.022)*ga(u,.078))
   // Return the facing underneath the collar stand at the nape.
   const tuck=ease((y-.511)/.021)*ease((.086-abs(pt.x))/.021)
   pt.x*=1-.26*tuck
   pt.z-=.005*tuck
   return pt
  }
  shoulders.set(d,edge)
  grid(87,84,(u,v)=>{
   const y=lerp(.026,.537,v),t=d===1?u:1-u
   const pt=edge(t,y),x=abs(pt.x)
   const arm=ga(x-.154,.021)*ga(y-.326,.128)
   const seam=ga(t-.02,.01)*ga(y-.295,.172)
   const shadow=ga(y-.455+.58*(x-.096),.015)*ease(pt.z/.059)*ease((x-.051)/.016)*ease((.133-x)/.016)
   const facing=ga(t-.026,.012)*ga(y-.306,.127)
   const stretch=ga(x+.176*(y-.362)-.135,.012)*ga(y-.35,.108)
   const gathering=ga(x-.034*sin(y*12+d*.5)-.082,.02)*ga(y-.176,.158)
   const pull=x-.108-.094*(y-.357)-.01*sin(y*25+d*.32)
   const contact=(.269*ga(pull,.0075)-.146*ga(pull-.012,.012))*ga(y-.355,.089)
   const roll=.312*ga(x-.039,.021)*ga(y-.383,.063)*ga(t,.127)
   // Keep the tailored fold map, but prevent the narrow armhole and seam
   // cavities from combining into broad painted-looking vertical bands.
   return [pt,1.072-contact-roll-.18*arm-.21*seam+.163*facing+.182*stretch-.105*gathering-.42*shadow-.11*ga(y-.035,.012)]
  },grey)
  // Topstitched shoulder follows the seam, even at grazing angles.
  const seamPath=(t,dy)=>{
   const h=lerp(.51,.466,t)+dy
   return p(d*(1.275+.273*t),h,.00112-.0036*ga(t,.104))
  }
  cord(dye(grey,.83),.00146,seq(36,t=>seamPath(t,.001)),'cloth',7)
  cord(dye(grey,1.28),.00069,seq(36,t=>seamPath(t,-.0023)),'cloth')
  cord(dye(grey,.82),.0011,seq(64,t=>edge(.004,lerp(.247,.49,t),.001)),'cloth')
  cord(dye(grey,1.06),.00059,seq(64,t=>edge(.015,lerp(.247,.49,t),.001)),'cloth')
 }
 const insert=(d,u,y,off=0)=>{
  const x0=y<.413?spline(cut,y).reduce((a,b)=>(a+b)*.5):d*spline(throat,y)[0]
  const x1=spline(cut,y)[d===1?1:0]+d*.002
  const x=lerp(x0,x1,u)
  const a=asin(x/p(PI/2,y).x)
  const pt=p(a,y,.001+off)
  pt.z+=.003*sin(u*PI)*ease((y-.347)/.097)+.006*ga(u,.128)*ease((y-.405)/.056)
  return pt
 }
 for(const d of sides){
  grid(41,75,(u,v)=>{
   const t=d===1?u:1-u,y=lerp(.25,.487,v),pt=insert(d,t,y)
   return [pt,1.024-.33*ga(t-1,.109)-.323*ease((y-.438)/.037),undefined,[(pt.x-.044*(y-.417)+.003*d*sin(26*y)*t)/.042,y/.042]]
  },white,false,'stripe')
  cord(0xf5f2ee,.0009,seq(38,t=>insert(d,.002,lerp(.412,.414,t),.001)),'cloth')
 }
 const button=insert(1,0,.404,.002)
 b.bead(0x403b3f,button,.0047,.0047,.0024,'trim',13)
 b.bead(0xded4cb,button.clone().add(V(-.001,.001,.0024)),.0012,.0007,.0004,'trim')
 return shoulders
}
function collar(b,shoulders){
 // Roll line is continuous from centre back to the tip. The stripe travels
 // across both slopes, turning up around the nape like a cut shirt pattern.
 const cuts=[
  [0,0,.522,-.069,0,.557,-.084,0,.515,-.092],
  [.19,.047,.525,-.056,.051,.556,-.064,.064,.513,-.079],
  [.36,.058,.522,-.022,.067,.55,-.028,.093,.51,-.043],
  [.51,.059,.519,.018,.069,.546,.016,.107,.507,.012],
  [.65,.051,.506,.061,.068,.531,.064,.105,.495,.069],
  [.78,.035,.472,.093,.068,.516,.098,.112,.481,.092],
  [.91,.014,.437,.121,.066,.494,.117,.118,.464,.113],
  [1,0,.413,.133,.066,.482,.121,.125,.45,.12]
 ]
 for(const d of sides){
  const values=new Map()
  const fold=(u,v,k=0)=>{
   if(!values.has(v))values.set(v,spline(cuts,v))
   const r=values.get(v)
   const [x,y,z]=spline([[0,...r.slice(0,3)],[.493,...r.slice(3,6)],[1,...r.slice(6,9)]],u)
   const tip=ga(1-u,.113)*ga(1-v,.055)
   const turn=ga(u-.51,.1),j=(d===1?1:-1)*ease(v)
   // Keep the stand's lower roll just above the trapezius.
   const shoulder=.0091*ga(v-.451,.211)*ease((u-.372)/.401)
   const axis=(v-.03)*PI
   const relax=.0048*sin(u*PI*2.3+.3)*sin(v*PI)*ease(v/.43)
   const bump=k+.0031*turn+relax-.0019*ga(u-.949,.022)*ease(v)
   return V(d*(x+.003*j*u*v+sin(axis)*bump-.0046*tip),y+shoulder+.0039*j*u*v+.0037*turn*ease(v/.7)+.0028*tip+.001*sin(u*PI+v*16)*ease(v),z-cos(axis)*bump+.002*j*u*v)
  }
  const face=(u,v)=>{
   const t=d>0?1-u:u,pt=fold(t,v)
   const stand=pt.y+rise(pt.x,pt.y,pt.z)
   const flat=lerp(.091+pt.z,.716-stand+.047*(pt.z-.085),ease((v-.343)/.313))
   const uv=[flat/.0389+.015*sin(7.6*t+5.9*v)*v,t*2.5]
   const light=1.146-.389*ga(t,.315)-.196*ga(t-.399,.162)-.122*ga(v-.382,.189)+.121*sin(t*7.6+v*4.52)
   return [pt,light,undefined,uv]
  }
  b.grid(43,73,face,white,false,'stripe')
  // Cut the yoke to the same three-dimensional neckline as the fold.
  // Its upper edge sits just within the turned cotton; the other edge
  // continues into the wrap, closing the seam even in a profile view.
  const seam=shoulders.get(d)
  const yoke=(u,v)=>{
   const y=lerp(.444,.522,v)
   const a=seam(.034,y,-.001)
   const b=fold(.814,lerp(.974,.449,v),-.0016)
   const arc=sin(PI*u)
   return a.lerp(b,u).add(V(.0035*d*arc,-.004*arc,.005*arc))
  }
  b.grid(17,65,(u,v)=>[yoke(u,v),1.03-.328*ease(u)+.08*cos(4*v)],grey)
  // Thin welt along the rolled leaf. Bring the outer curve back into
  // the stand without duplicating the fabric across its exposed face.
  b.grid(54,3,(u,v)=>{
   const pt=fold(.997,u)
   return [pt.add(V(-.0021*d*v,-.0006*v,-.0028*v*cos((1-u)*PI))),.744]
  },0xd2cece)
  const binding=(fn,n)=>{
   b.cord(0xe3dedc,.00125,seq(n,fn),'cloth',7)
   b.cord(0xaaa4a0,.00049,seq(n,t=>fn(t).add(V(0,-.0011,-.0006))),'cloth')
  }
  binding(t=>fold(1,t),70)
  binding(t=>fold(t,1),47)
  binding(t=>fold(.001,t),70)
  b.cord(0xc4c1bf,.00032,seq(71,t=>fold(.966,t,.0004)),'cloth')
  b.cord(0xf8f3ed,.00044,seq(48,t=>fold(t,.985,.0003)),'cloth')
 }
}
function sleeve(arm,mats){
 const {side:d,upper}=arm
 // The shared body has a full deltoid for its sleeveless looks. Its crown
 // sits above this dropped cut. Cull only the concealed portion, in the
 // sleeve's own bone space, keeping the elbow and the arm inside the cuff.
 // Filtering indices also removes those faces from exported GLBs.
 for(const mesh of upper.children){
  if(!mesh.isMesh||!mesh.name.startsWith(upper.name+' / surface '))continue
  const g=mesh.geometry,idx=g.index.array,pos=g.attributes.position
  const keep=[]
  for(let j=0;j<idx.length;j+=3){
   if(Math.max(pos.getY(idx[j]),pos.getY(idx[j+1]),pos.getY(idx[j+2]))<-.113)
    keep.push(idx[j],idx[j+1],idx[j+2])
  }
  g.setIndex(keep)
 }
 const b=tailor(upper,mats,'落肩短袖 · 反折条纹')
 const form=[
  [-.342,.057,.057,0],[-.302,.061,.064,.001],[-.259,.068,.073,.002],[-.214,.072,.076,.003],
  [-.125,.077,.081,.004],[-.069,.081,.086,.003],[-.016,.081,.086,.001],
  [.009,.075,.078,.001],[.025,.066,.068,-.003],[.041,.048,.055,-.006],[.052,.027,.033,-.008],[.056,.002,.003,-.01]
 ]
 const cache=new Map()
 const p=(a,y,off=0)=>{
  if(!cache.has(y))cache.set(y,spline(form,y))
  const [rx,rz,shift]=cache.get(y),x=sin(a),q=cos(a)
  const top=ease((y+.029)/.083)
  const h=y-.231*rx*x*d*top-.019*top
  const hang=ga(y+.156,.156)
  const taper=ga(y+.231,.085)
  const notch=ga(sin(a)*d+.357+.38*(y+.194),.128)*ga(y+.147,.127)
  const fold=(.0042*sin(5*a+7*y)+.0035*sin(9*a-y*2.9+sin(a*3)))*hang-.008*notch+.0026*sin(a*6+25*y)*taper
  const shear=sin(3*a+1.4*d)+.32*sin(6*a+1.6*y)
  const tucks=(.0056*ga(y+.221+.026*shear,.018)-.0038*ga(y+.234+.026*shear,.009)
   +.0024*ga(y+.166+.033*sin(a*2),.013))*ga(sin(a)*d+.255,.707)
  const seam=.0015*ga(y+.052+.022*cos(a),.009)
  const lip=.0021*ga(y+.248-.013*cos(a*2),.019)
  const r=fold+lip+tucks+seam+off
  const pt=V(x*(rx+r)+d*shift,h,q*(rz+r))
  if(y>-.113){
   // Take ease into the back scye. This bias keeps the dropped shoulder
   // tangent to the clavicle instead of raising a second shoulder peak.
   const height=.915*h-.403*pt.z+.087*d*pt.x
   const slope=.029-.473*d*pt.x-.55*pt.x*pt.x
   const surplus=.5*(height-slope+sqrt((height-slope)**2+.000396))
   pt.y-=surplus*.596;pt.z+=surplus*.29
   pt.y+=.0061*ga(pt.x*d-.039,.022)*ga(h-.004,.036)
   pt.x-=d*surplus*.216*ease((d*pt.x-.018)/.05)
  }
  return pt
 }
 const bottom=a=>-.315-.007*sin(a)*d+.012*cos(a)+.0014*cos(2*a)
 b.shell(p,a=>bottom(a)+.038,.056,grey,{n:83,m:68,shade:(a,y)=>.944+.047*sin(a*6+11*y)-.27*ga(sin(a)*d+.714,.38)*ga(y+.142,.148)-.212*ga(y+.26,.018)})
 b.grid(83,1,(u,v)=>p(u*tau,.056).lerp(p(0,.055,-.002),v),grey,true)
 const rim=(a,v,off=0)=>{
  const out=ga(d*sin(a)-1,.229)
  const y=bottom(a)+.048*v-.001*sin(a*2)*v
  const r=.007+.013*out*(.27+.73*v**1.28)+.0008*sin(3*a)*v+off
  const pt=p(a,y,r)
  pt.z-=.002*cos(a)*out*v
  return pt
 }
 b.grid(105,17,(u,v)=>{
  const a=u*tau,pt=rim(a,v)
  return [pt,.931-.148*ga(v,.074)-.131*ga(d*sin(a)+.885,.127),undefined,[1.214*v+.038*sin(3*a),9.81*u]]
 },white,true,'stripe')
 b.grid(105,7,(u,v)=>{
  const a=u*tau
  return [rim(a,1).lerp(p(a,bottom(a)+.044,-.003),v),.855-.12*v,undefined,[1.214+.038*sin(3*a),9.81*u]]
 },white,true,'stripe')
 b.grid(105,4,(u,v)=>{
  const a=u*tau
  return [rim(a,0).lerp(p(a,bottom(a)+.041,-.003),v),.897-.33*v]
 },0xe1dddb,true)
 for(const v of [0,1])b.cord(v?0xfaf5f1:0xd8d3d3,.00136,seq(107,t=>rim(t*tau,v)),'cloth',6)
 for(const v of [.063,.924])b.cord(0xd9d6d4,.0004,seq(107,t=>rim(t*tau,v,.0001)),'cloth')
 for(const [off,col] of [[0,.8],[.0021,1.12]]){
  b.cord(dye(grey,col),.00096,seq(64,t=>{
   const a=d*lerp(.355,2.84,t)
   return p(a,-.045-.026*cos(a)+off,.00134)
  }),'cloth')
 }
 b.cord(thread,.00086,seq(44,t=>p(d*2.17,lerp(-.251,.019,t),.0009)),'cloth')
 // Soften the shading transition over the curved sleeve head. Its seam
 // still has a stitched edge and retains local folds in arm space.
 const shell=b.finish().find(m=>m.material===mats.cloth)
 const {position,normal}=shell.geometry.attributes
 const n=V(),hint=V()
 for(let j=0;j<84*69;j++){
  const x=position.getX(j),y=position.getY(j),z=position.getZ(j)
  const blendWeight=.225*ease((y+.134)/.09)*ease((.074-d*x)/.044)
  if(!blendWeight)continue
  n.fromBufferAttribute(normal,j)
  hint.set(.39*d+2.1*x,.51+2.7*y+3.32*z,13.4*z-.176).normalize()
  n.lerp(hint,blendWeight).normalize()
  normal.setXYZ(j,n.x,n.y,n.z)
 }
}
export function linShirt(c,rig){
 const mats=textiles()
 mats.cloth=cloth(131,'wool');mats.stripe=cloth(79,'stripe');mats.skin=cloth(922,'skin')
 mats.metal.metalness=.44;mats.metal.roughness=.254
 const torso=rig.torso
 const old=torso.children.find(o=>o.name==='neck base')
 if(old)old.visible=false
 const top=new T.Group();top.name='林序 · 斜襟短衫'
 top.scale.x=1/torso.scale.x;torso.add(top)
 const b=tailor(top,mats,'过肩与衬衫')
 const neck=anatomy(c,b)
 const p=shirtSurface()
 const shoulders=bodyPanels(b,p);collar(b,shoulders);silver(b,neck)
 // The collarbone and collar stand rise together. Ease the cloth out
 // at the deltoid so this does not move the sleeve attachment or jaw.
 for(const mesh of b.finish()){
  const {position,normal}=mesh.geometry.attributes
  const n=V()
  for(let j=0;j<position.count;j++){
   const x=position.getX(j),y=position.getY(j)
   const z=position.getZ(j),h=rise(x,y,z)
   if(!h)continue
   position.setY(j,y+h)
   const dx=(rise(x+.0001,y,z)-rise(x-.0001,y,z))/.0002
   const dy=(rise(x,y+.0001,z)-rise(x,y-.0001,z))/.0002
   const dz=(rise(x,y,z+.0001)-rise(x,y,z-.0001))/.0002
   n.fromBufferAttribute(normal,j)
   n.y/=1+dy;n.x-=dx*n.y;n.z-=dz*n.y;n.normalize()
   normal.setXYZ(j,n.x,n.y,n.z)
  }
 }
 for(const arm of rig.arms)sleeve(arm,mats)
 // A shared rest-pose normal field on both sides of the armscye keeps the
 // front panels and sleeves continuous on the sloping shoulder line.
 const jackets=[]
 torso.traverse(o=>{
  if(o.material!==mats.cloth)return
  const a=o.geometry.attributes
  jackets.push({mesh:o,a,src:a.normal.array.slice(),pig:a.color.array.slice()})
 })
 let last=null
 return (t,action)=>{
  const relax=action==='idle'
  if(last===relax)return
  last=relax
  torso.updateWorldMatrix(true,true)
  const fromWorld=top.matrixWorld.clone().invert()
  const pt=V(),n=V(),axis=V(),natural=new T.Color(grey)
  for(const {mesh,a,src,pig} of jackets){
   const {position,normal,color}=a
   normal.array.set(src);color.array.set(pig)
   normal.needsUpdate=color.needsUpdate=true
   if(!relax)continue
   const loc=fromWorld.clone().multiply(mesh.matrixWorld)
   const dir=new T.Matrix3().getNormalMatrix(loc).invert()
   for(let j=0;j<normal.count;j++){
    pt.fromBufferAttribute(position,j).applyMatrix4(loc)
    const x=abs(pt.x),y=pt.y,z=pt.z
    if(x<.105||y<.24)continue
    const near=ease((x-.119)/.043)*ease((y-.252)/.082)*ease((.525-y)/.042)
    const crease=.014*sin(y*9+x*7+.4)+.0034*sin(83*y+x*19)
    const seam=x-.171-crease
    const fold=.011*ga(seam+.011,.009)*ga(y-.374,.089)
    const drape=.289*ga(seam-.005,.008)*ga(y-.341,.076)
    const cap=.492-.425*(x-.169)-.68*(x-.172)**2
    const l=ease((y-cap+.089)/.089)
    const nx=.32+.38*l+.54*ease((x-.172)/.058)-3.9*fold+.105*sin(x*150+y*18)
    const ny=1.46*l-.06+.055*sin(x*80-13*y)
    const nz=(1-.56*l)*z/.081
    axis.set(Math.sign(pt.x)*nx,ny,nz).normalize().applyMatrix3(dir).normalize()
    n.fromBufferAttribute(normal,j)
    if(n.dot(axis)<-.25)axis.negate()
    n.lerp(axis,.929*near).normalize()
    normal.setXYZ(j,n.x,n.y,n.z)
    const spread=ga(seam+.019,.012)*ga(y-.369,.115)
    const gather=ga(x-.201+.2*(y-.345),.009)*ga(y-.37,.092)
    const sheen=ga(y-.473+.35*(x-.179),.016)
    const shade=ga(x-.109,.029)*ga(y-.446,.026)*ease(z/.069)
    const lum=1.03-.316*ga(seam,.013)*ga(y-.362,.093)-drape+.112*sin(x*133-18*y)*ga(y-.331,.091)+.226*sheen+.169*spread-.123*gather-.47*shade
    const w=near*.875
    color.setXYZ(j,lerp(pig[3*j],natural.r*lum,w),lerp(pig[3*j+1],natural.g*lum,w),lerp(pig[3*j+2],natural.b*lum,w))
   }
  }
 }

}
