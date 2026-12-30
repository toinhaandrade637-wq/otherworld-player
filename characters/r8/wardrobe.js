import {retro} from './retro.js'
// Costume department. Metres in torso space, yaw 0 at the sternum.
// Garments are stitched onto the rig, never added to the face or wrist.
import * as T from './three.js'
import {knitYarn} from './tailor.js'
import {motif} from './yarn.js'
import {tailor,textiles,printCloth,V,spline,lerp,clamp,ease,dye,blend} from './tailor.js'
const {sin,cos,abs,max,min,exp,PI}=Math,TAU=2*PI
const sides=[-1,1],dark=0x22222a,ivory=0xf1e6cc,steel=0xa6abb2,brass=0xd5a45c
function style(c){
 const i=c.id,w=c.world
 if(c.alternate===true && w===7 && i<6){
  const g=['stripe','rose','stars','vest','hoodie','studs'][i]
  const is=(...args)=>args.includes(g)
  return {i,w,g,is,short:is('rose','vest'),rolled:false,skirt:is('rose','stars'),
   hem:[-.08,.116,-.091,-.078,-.077,.026][i],fit:c.female?.9:i===4?1.08:1,alternate:true}
 }
 const garments=[
 ['linen','daisy','plaid','check','rugby','lemon','director','traveller'],
 ['chinese','blossom','frog','chinese','kungfu','chinese'],
 ['bowling','varsity','moto','varsity','jersey','bowling'],
 ['trail','trail','trail','trail','trail','trail'],
 ['school','school','school','school','school','school'],
 ['steam','steam','steam','steam','steam','steam'],
 ['robe','robe','robe','robe','robe','robe'],
 ['island','island','island','island','island','island'],
 ['future','future','future','future','future','future']]
 const g=garments[w][i],is=(...args)=>args.includes(g)
 const short=is('linen','plaid','jersey','kungfu','bowling')||is('island')&&[0,3,4,5].includes(i)||is('trail')&&i===4
 const rolled=is('traveller')||is('steam')&&i!==1&&i!==2||is('island')&&i===1
 const skirt=is('daisy','plaid')||i===6||i===1&&[1,4,6].includes(w)||i===2&&[4,6].includes(w)
 const hem=w===0?[.041,.12,-.115,.041,.048,-.091,.029,.044][i]:skirt||is('steam','robe')?-.021:
  is('chinese','school')?-.103:is('frog','jersey','varsity')?-.044:-.071
 return {i,w,g,is,short,rolled,skirt,hem,fit:c.female?.9:i===4?1.08:1}
}
const span=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n,j))
const sq=x=>x*x
const weight=(x,w)=>exp(-sq(x/w))
function bodice(c,s){
 const {i,w,is,hem}=s
 const lady=c.female,loose=is('stripe','hoodie','studs','stars','vest','linen','rugby','lemon','trail','varsity','traveller','island')
 const easeOut=loose?.014:0
 const width=lady?.168:i===4?.201:i===0?.185:.19
 const shape=[
  [-.12,lady?.213:.211,.151,.158],
  [-.035,lady?.211:.209,.145,.159],
  [.018,lady?.193:.204,.137,.143],
  [.05,lady?.178:.19,.128,.129],
  [.112,lady?.145:.171,.11,.103],
  [.196,width*.91,.112,.106],
  [.272,width*.98,.126,.116],
  [.339,width*1.02,lady?.139:.135,.114],
  [.403,width*1.045,.122,.106],
  [.456,width*1.1,.098,.097],
  [.49,width*1.10,.084,.084],
  [.511,width*1.032,.077,.078],
  [.523,width*.896,.071,.075],
  [.535,.095,.069,.071],
  [.548,.069,.059,.061],
  [.59,.064,.055,.059]
 ]
 const shapeCache=new Map()
 const p=(a,y,r=0)=>{
  if(!shapeCache.has(y))shapeCache.set(y,spline(shape,y))
  const [rx,front,back]=shapeCache.get(y),sn=sin(a),cs=cos(a)
  const fit=easeOut*(1-ease((y-.42)*10))+(is('rugby','linen','stars','stripe','hoodie','studs','vest')?.02*weight(y-.16,.133):0)
  const drape=(.0029*sin(a*14+i*.3+1.9*sin(y*21+a*3))+.002*sin(a*23-24*y+1.3*sin(a*7+23*y)))*(.36+.76*weight(y-.058,.14))
  const shoulder=((s.alternate||w===2)?.00075:.0033)*weight(y-.417+.052*abs(sn),.017)
  // Long gravity folds break at the armhole and gather near the waistband.
  // Cloth at the pressed front and in a lined jacket stays quieter.
  const seasons=s.alternate||w===2
  const pleat=seasons?0:sin(y*128+4*sn+2*sin(3*a))*.004*weight(y-.094,.082)+sin(y*86+8*sn)*.002*weight(y-.244,.078)
  const flare=is('plaid')?.023*ease(-y*11):is('lemon')?.028*ease(-y*11)*max(0,cs):0
  const neckline=cs>0&&(w===0||s.alternate)?.022*ease((y-.467)/.088)*cs:0
  const gathers=is('linen','traveller')?.0036*sin(19*a+3*sin(4*a)+2.7*y)*weight(y-.125,.144):0
  const tucked=is('linen','traveller')?.011*weight(y-hem,.029):0
  const offset=r+fit+flare+drape+shoulder+pleat-neckline+gathers-tucked
  const lobe=cs>0&&lady?(.012*weight(abs(sn)-.43,.23)-.008*weight(sn,.26))*weight(y-.328,.069):0
  const pt=V(sn*(rx+offset),y+.0026*weight(y-hem,.046)*sin(7*a+1.6*i),cs*((cs>=0?front:back+.026*ease((y-.417)*12))+offset+lobe)+.004)
  if(is('traveller','director')){
   const suit=is('director'),waist=weight(y-.125,.127)
   const dart=abs(sn)-(.643-.05*sin(y*15)),press=(suit?.003:.0017)*weight(dart,.044)*weight(y-.272,.158)
   const fold=suit?-.68*(pleat+drape)-press:
    (.0044*sin(8*a+1.6*y+.44*sin(23*y))+.0032*cos(17*a+11*y))*weight(y-.236,.174)
    +.0036*sin(89*y+sin(6*a)+a*3)*weight(y-.091,.065)-press
   const pinch=suit?.018*weight(y-.048,.091):.012*ease((.121-y)/.076)
   pt.x+=sn*(fold-pinch)
   pt.z+=cs*(fold-(suit?.005:.011)*waist)
   pt.y-=(suit?.004:.0045)*ease((y-.47)/.079)*abs(sn)**5
   if(y>.516){
    const cap=V(sn*((suit?.056:.061)+r),y,cs*(.062+r)-.009)
    pt.lerp(cap,ease((y-.516)/.029))
    // Match the neck tangent at the last row to soften the clavicle.
    pt.z+=cs*.0043*weight(y-.531,.016)*ease((.545-y)/.015)*ease((y-.516)/.01)
   }
  }
  if(s.alternate){
   const rim=ease((y-.511)/.034),bias=ease((y-.424)/.121)
   pt.x=lerp(pt.x,sn*((lady?.068:.073)+r),rim)
   pt.z=lerp(pt.z,cs*(.072+r)-.004,rim)
   pt.y-=bias*(is('stripe')?.047:.038)*max(0,cs)**3
   const rise=is('vest','stripe')?.025:0
   pt.y+=rise*ease((.063-y)/.148)*sq(sn)
   const bunch=weight(y-.141,.194)*(.0052*sin(a*9+2.8*y+1.7*sin(y*9))+ .0022*cos(a*17-5*y))
   const tension=.0057*weight(abs(sn)-.816,.125)*weight(y-.32,.126)
   pt.x+=sn*(bunch-tension);pt.z+=cs*(bunch-tension)
  }
  // Load-bearing folds extend down from the shoulder seam. Distinct
  // amplitudes on the loose outerwear and the fitted waistcoat.
  const seam=abs(sn)-.744+.115*(y-.32)+.035*sin(13*y+sn)
  const fall=weight(y-.327,.147)*ease((.512-y)/.07)
  const bias=sin(9*y+.4*i)+sin(3*a+5*y)
  const tuck=.0031*weight(seam+.096,.056)-.0056*weight(seam,.052)+.005*weight(seam-.12,.077)
  const long=.0035*cos(14*a+bias)-.002*sin(23*a+1.3*bias)
  const stress=y-.338-.083*(abs(sn)-.51)-.013*sin(2*a+i)
  const cross=(.0049*weight(stress,.015)-.0035*weight(stress+.021,.013))*weight(seam-.04,.164)
  if(seasons){
   const panel=abs(sn),volume=is('stripe','studs','hoodie','vest')?1:.74
   const aim=panel-.565+.385*(y-.31)+.026*sin(19*y+sn*3.4+i)
   const dart=(.007*weight(aim+.088,.081)-.006*weight(aim,.053)+.005*weight(aim-.138,.087))*weight(y-.247,.139)
   const drag=y-.105+.114*(panel-.37)+.048*sn+.02*sin(3*sn+i)
   const press=(.008*weight(drag,.022)-.007*weight(drag-.026,.016)+.0035*weight(drag-.061,.022))*weight(panel-.55,.281)
   const valley=y-.145-.107*(panel-.63)-.024*sn
   const crest=(.008*weight(valley,.024)-.005*weight(valley+.024,.016))*weight(panel-.793,.192)
   const slack=(.007*weight(y-.198,.126)+dart+press+crest)*volume*ease((y-hem)/.068)*ease((.481-y)/.089)
   pt.x+=sn*slack*.71;pt.z+=cs*slack
  }
  const relief=((loose?.96:.51)*long+tuck+cross)*fall
  pt.z+=cs*relief
  pt.x+=sn*relief*.37
  pt.y-=.005*ease((y-.41)/.104)*ease((abs(pt.x)-.062)/.144)
  return pt
 }
 return p
}
function sleeves(c,rig,s,mats){
 const {i,is,short,rolled,fit}=s,{base:B,trim:C,accent:A}=c
 const bare=is('jersey')&&i===4||is('kungfu')
 const shirt=is('steam')||is('varsity')
 const robe=is('robe'),jacket=is('trail')
 if(is('daisy'))return
 const check=is('plaid','check')
 const base=is('vest','stars')?C:check?0xffffff:shirt?C:B
 const stripes=(piece,mould,up,d)=>{
  const lo=up?-.357:-.135,hi=up?.075:.055
  if(is('lemon')){
   for(const k of [-1,0,1]){
    const angle=d*PI/2+k*.226
    piece.shell(mould,up?lo:-.052,up?.049:hi,0x252024,{n:3,m:up?26:16,a:angle-.066,b:angle+.066,off:.0039})
   }
  }
 }
 for(const {side:d,upper,lower} of rig.arms){
  const upperEnd=is('stripe')?-.341:is('rose')?-.251:is('vest')?-.25:is('linen')?-.313:is('plaid')?-.114:bare?-.091:short?-.206:-.357
  // The shoulder joint rotates inside the sleeve crown. Cull the hidden
  // portion of the original sleeveless deltoid, preserving the bicep.
  if((s.w===0||s.alternate)&&!is('daisy')){
   for(const o of upper.children){
    if(!o.isMesh||!o.name.startsWith(upper.name+' / surface '))continue
    const g=o.geometry,idx=g.index.array,ys=g.attributes.position,keep=[]
    for(let j=0;j<idx.length;j+=3){
     if(max(ys.getY(idx[j]),ys.getY(idx[j+1]),ys.getY(idx[j+2]))<-.065)
      keep.push(idx[j],idx[j+1],idx[j+2])
    }
    g.setIndex(keep)
   }
  }
  const cuff=is('director')?-.242:is('traveller')?-.085:is('lemon')?-.106:rolled?-.07:robe?-.174:-.194
  const shapeU=[[-.365,.048],[-.337,.056],[-.310,.055],[-.26,.064],[-.198,.067],[-.09,.074],[-.024,.077],[.02,.067],[.042,.056],[.065,.029],[.075,.005]]
  const shapeL=[[-.202,.043],[-.17,.046],[-.154,.052],[-.124,.052],[-.083,.056],[-.019,.051],[.008,.054],[.041,.038],[.055,.009]]
  function form(up){
   return (a,y,r=0)=>{
    const [f]=spline(up?shapeU:shapeL,y)
    const fullness=is('linen')?.011*ease(-y*7):is('rugby')?(up?.003+.006*ease(-y*10):.006):is('check')?(up?.003+.017*ease(-y*9):.012+.003*cos(y*28)):is('lemon')?(up?.008:.013):robe?(up?.011+.028*ease(-y*4):.024+.028*ease(-y*5)):is('blossom','chinese')?.007:0
    const tuck=weight(y+(up?.286:.109),up?.056:.08)
    const bend=y+(up?.268:.074)+.024*sin(a+.77*d)+.013*sin(3*a+.54)
    const fold=.0058*weight(bend,.014)-.0039*weight(bend-.018,.009)+.0046*weight(bend+.043,.017)
    const crease=.0021*sin(a*7+5*y)+tuck*(fold+.0019*sin(3*a-65*y))
    const taper=up?1:1-ease((cuff+.108-y)/.059)
    const loose=is('hoodie','studs','stripe','vest')?(up?.019*ease(-y*8):.019*weight(y+.072,.099)):is('stars')?.006:0
    const puff=is('rose')?(.031+.009*sin(a*11+y*24)+.005*sin(85*y+5*sin(a)))*ease((y+.207)/.099)*ease((.074-y)/.089)
      +.039*ease((-.188-y)/.066)*(.73+.26*cos(a*14))-.007*weight(y+.191,.024):0
    const slack=s.alternate?.0034*sin(5*a+y*14+sin(11*y))+.0027*sin(11*a+8*y)*weight(y+.128,.11):0
    const twist=a*d+.365+1.5*(y+.143)+.089*sin(y*12+d)
    const drape=(.0038*weight(twist-.283,.176)-.0045*weight(twist,.16)+.0024*sin(11*a+sin(y*11+3*a)))*weight(y+.124,.099)
    const radius=f*fit+fullness+crease+loose+puff+slack+(up?drape:0)
    const shoulder=up?1-.092*ease((y+.176)/.115)-.054*ease((y+.05)/.062)+.105*ease((y-.012)/.038):1
    const roll=is('stripe')&&up?.013*ease((-y-.309)/.032):0
    const rad=lerp((is('lemon')||rolled?.057:.041)*fit,radius*shoulder,taper)+r-roll
    // Slope down from the clavicle. The sleeve head turns into the armhole,
    // and falls five centimetres to the outside of the shoulder.
    const h=up&&y>0?y*.511-d*sin(a)*rad*.221*ease(y/.044):y
    if(is('traveller','director')){
     const suit=is('director')
     const bent=weight(y+(up?.308:.012),suit?.065:.096)
     const seam=.0019*sin(a*3+12*y+sin(a+y*5))
     const crush=bent*(.0041*cos(91*y-4*cos(a+.4*d)+.5*sin(a*4))+.0022*sin(a*2+115*y))
     const bias=(suit?.68:1)*(crush+seam)
     const hem=up?ease((y+.065)/.089):0
     const r1=rad+bias+(suit?.003*hem:.0031)+(!up&&suit?.0027:0)
     return V(sin(a)*r1,h+hem*.0019,cos(a)*r1*1.07)
    }
    return V(sin(a)*rad,h,cos(a)*rad*1.055)
   }
  }
  const up=form(true),down=form(false)
  const a=tailor(upper,mats,'肩缝与上袖')
  const ridge=(t,y,v)=>.95+.046*cos(8*t+13*y)-.067*weight(y+.319,.021)
  function cutSleeve(piece,mould,lo,hi,steps){
   // Each rugby band is a section of the same sleeve, with no overlapping
   // stripe shells. Leave a yellow fold over both sides of the elbow hinge.
   if(is('stripe','stars')){
    const striped=is('stripe'),interval=striped?.098:.0173,phase=striped?(mould===up?.032:.074):.0017
    const offset=mould===up?.475:.158
    for(let j=Math.floor((lo+offset-phase)/interval);j*interval+phase-offset<hi;j++){
     const edge=j*interval+phase-offset
     for(const k of [0,1]){
      const mid=edge+interval*(striped?.317:.51)
      const low=max(lo,k?mid:edge),high=min(hi,k?edge+interval:mid)
      if(high-low<1e-7)continue
      piece.shell(mould,low,high,striped?(k||(mould===up&&(low>.01||low<-.287))?B:C):(k?C:0xf6f5d9),{n:32,m:Math.ceil((high-low)/.009),shade:ridge})
     }
    }
    return
   }
   const rings=is('rugby')?(mould===up?[lo,-.271,-.189,-.107,-.032,hi]:[lo,-.137,-.057,hi]):[lo,hi]
   for(let j=1;j<rings.length;j++){
    const m=Math.max(3,Math.ceil(steps*(rings[j]-rings[j-1])/(hi-lo)))
    piece.shell(mould,rings[j-1],rings[j],j%2?base:C,{n:32,m,shade:ridge,kind:check?'print':'cloth'})
   }
  }
  cutSleeve(a,up,upperEnd,.075,short?24:32)
  a.grid(32,1,(u,v)=>up(TAU*u,.075).lerp(V(0,.075*.511,0),v),base,true,check?'print':'cloth')
  stripes(a,up,true,d)
  function cuffBand(b,p,y,depth,col){
   b.shell(p,y,y+depth,col,{n:32,m:4,off:.0038,shade:(t,h,v)=>.94+.046*cos(t*16)-.14*sq(v*2-1)})
   for(const h of [y+.0022,y+depth-.002])b.cord(dye(col,1.16),.00122,span(22,t=>p(t*TAU,h,.0044)))
  }
  if(is('rose')){
   cuffBand(a,up,-.202,.022,dye(B,.96))
   a.cord(0xe9b8bd,.00167,span(84,t=>up(TAU*t,upperEnd+.005,.0016)))
  }else if(is('stars')){
   const cap=(t,y,off=0)=>up(t,y,.009+off+.025*ease(-y*4.4))
   a.shell(cap,-.208,.075,B,{n:48,m:32,shade:ridge})
   cuffBand(a,cap,-.208,.029,dye(B,.847))
  }else if(is('linen')){
   const end=(t,y)=>up(t,y,.004+.019*weight(abs(t)-PI/2,.51)*ease((y-upperEnd)/.052)*(sin(t)*d>0))
   a.shell(end,upperEnd,upperEnd+.049,C,{n:62,m:8})
   for(let k=0;k<5;k++)a.cord(0x584f53,.00116,span(68,t=>end(lerp(-PI,PI,t),upperEnd+.005+k*.0096)))
  }else if(is('plaid'))a.shell(up,upperEnd,upperEnd+.028,base,{off:.0045,kind:'print',n:28,m:5})
  else if(short)cuffBand(a,up,upperEnd,is('vest')?.009:bare?.018:.033,bare?A:is('bowling')?C:dye(base,is('vest')?.994:.8))
  if(is('jersey','varsity','island','bowling')||is('trail')&&i===4){
   const band=bare?-.053:short?-.153:-.176
   for(const [h,dy,col] of [[band,.018,A],[band+.025,.005,C]])a.shell(up,h,h+dy,col,{off:.0025,n:25,m:2})
  }
  if(jacket||is('moto','future')){
   a.shell(up,short?-.111:-.159,.025,C,{a:d*PI/2-.7,b:d*PI/2+.72,n:10,m:12,off:.003,shade:ridge})
   const line=span(14,t=>up(d*PI/2-.59,lerp(short?-.103:-.137,.018,t),.005))
   a.cord(A,.0021,line)
   if(d===-1&&!short){
    a.shell(up,-.113,-.062,dye(B,.49),{a:-2.08,b:-1.11,n:10,m:4,off:.008,kind:'trim'})
    for(let k=0;k<3;k++){
     const start=-1.82+.178*k
     a.cord(A,.0025,[up(start,-.102,.010),up(start+.129,-.073,.010)])
    }
   }
  }
  function spikes(piece,mould,levels){
   if(!is('studs'))return
   for(const y of levels){
    const ctr=mould(d*1.533,y,.003)
    piece.grid(11,4,(u,v)=>{
     const r=.016*(1-v**1.41)
     return ctr.clone().add(V(d*.036*v,r*cos(TAU*u)+.004*v,d*r*sin(TAU*u)))
    },C,true,'trim')
    piece.cord(dye(C,.61),.0021,span(16,t=>ctr.clone().add(V(0,.016*sin(t*TAU),.016*cos(t*TAU)))))
   }
  }
  spikes(a,up,[-.069,-.143,-.217,-.291])
  a.cord(dye(base,.59),.0015,span(17,t=>up(d*2.3,lerp(upperEnd,.043,t),.001)))
  a.finish()
  if(short)continue
  const b=tailor(lower,mats,'前臂与袖克夫')
  cutSleeve(b,down,cuff,.055,22)
  stripes(b,down,false,d)
  spikes(b,down,[-.051,-.126,-.173])
  if(is('studs')){
   b.grid(24,24,(u,v)=>[down(d*.141+(u-.5)*1.69,lerp(-.135,-.042,v),.005),1,undefined,[u,v]],0xffffff,false,d<0?'pose':'wing')
  }
  if(s.alternate){
   if(is('stripe')){
    cuffBand(b,down,cuff,.026,0xf9f8f5)
    const tip=(u,v)=>{
     const a=d*(.63+u*1.68)
     const pt=down(a,cuff,.004)
     const spread=v*(.009+.016*sin(u*PI))
     return pt.add(V(d*spread,-v*(.019+.031*sin(u*PI)),.019*v*cos(PI*u)+.007*v*sin(2*PI*u)))
    }
    b.grid(25,11,(u,v)=>tip(d>0?1-u:u,v),0xfcfbfa)
    b.cord(0xf4eeed,.0013,span(27,u=>tip(u,1)),'cloth')
   }
   const low=cuff+(is('stripe')?.027:0)
   cuffBand(b,down,low,is('stars')?.019:.048,dye(base,.965))
   if(!is('stars'))for(let k=0;k<38;k++){
    const q=TAU*k/38
    b.cord(dye(B,.87),.00103,span(6,t=>down(q,low+.004+.04*t,.0041)),'cloth',4)
   }
   }else if(is('traveller')){
   // Rolled shirting is compressed at the inner elbow, with a slanted lap.
   for(let j=0;j<2;j++){
    const edge=a=>cuff+.028*j+.0045*sin(a*3+.32)+j*.007*cos(a)
    const face=(a,v)=>down(a,edge(a)+.035*v,.0056+.004*sin(PI*v)+j*.003)
    b.grid(55,9,(u,v)=>[face(TAU*u,v),.85+.22*sin(PI*v)+.077*cos(19*u)],dye(B,1.23),true)
    b.cord(dye(B,.64),.0015,span(48,t=>face(t*TAU,0)))
    b.cord(dye(B,1.91),.00081,span(48,t=>face(t*TAU,.103)))
   }
   b.grid(38,3,(u,v)=>down(TAU*u,cuff+.0045*sin(TAU*u*3+.32)+v*.005,.0056-.024*v),dye(B,.681),true)
   const face=d*1.45
   b.cord(B,.0071,span(10,t=>down(face-.085*t,cuff+.008+.047*t,.011)))
   b.bead(0x363439,down(face,cuff+.017,.019),.004,.005,.005)
  }else if(is('director')){
   cuffBand(b,down,cuff-.008,.009,C)
   b.grid(38,3,(u,v)=>down(TAU*u,cuff-.008+v*.004,.0038-.017*v),dye(C,.422),true)
   b.shell(down,cuff,cuff+.088,dye(B,1.06),{n:18,m:9,a:d*1.49-.35,b:d*1.49+.35,off:.0039})
   b.cord(dye(B,1.79),.00093,span(42,t=>down(t*TAU,cuff+.004,.002)))
   b.cord(dye(B,.5),.00128,span(14,t=>down(d*1.26,cuff+.003+.127*t,.0048)))
   for(let k=0;k<4;k++){
    const at=down(d*1.51,cuff+.019+.013*k,.006)
    b.bead(0x363439,at,.003,.0059,.0059)
    b.bead(0x17171a,at.clone().add(V(d*.0016,0,0)),.002,.0041,.0041)
   }
  }else if(rolled){
   for(let j=0;j<3;j++)cuffBand(b,down,cuff+.023*j,.023,blend(C,B,.14+j*.04))
  }else{
   const bind=is('rugby')?0xf8f5ed:is('lemon','school','future')?C:is('steam','robe','frog','blossom')?A:dye(base,.76)
   if(is('check'))b.shell(down,cuff,cuff+.05,base,{off:.0039,n:32,m:5,kind:'print'})
   else cuffBand(b,down,cuff,is('rugby','lemon')?.052:.034,bind)
   if(robe||is('chinese','blossom','school','varsity')){
    b.shell(down,cuff+.041,cuff+.047,robe?C:A,{n:26,m:1,off:.0022})
   }
   b.cord(dye(base,.69),.00127,span(11,t=>down(d*2.3,lerp(cuff+.036,.012,t),.0017)))
   if(!robe)b.bead(is('steam')?brass:steel,down(d*.98,cuff+.016,.0055),.0058,.0058,.003)
  }
  b.finish()
 }
}
function tailorTop(c,rig,s,mats){
 const {i,w,is,hem}=s,{base:B,trim:C,accent:A}=c
 const silk=is('blossom','chinese','robe','frog'),leather=is('steam','moto')
 const uniform=is('school'),white=is('future')
 const ink=dye(B,.49),edge=blend(B,ivory,.2),pin=white?0xd8dcdb:silk||i===1||is('steam','school')?brass:steel
 const p=bodice(c,s),b=tailor(rig.torso,mats,'上装')
 const {grid,shell,cord,bead}=b
 const home=(a,y,v)=>.96+.046*sin(a*7+y*11+i)+.029*cos(19*a+6*sin(y*21+a))-.16*weight(y-hem,.007)-.10*weight(y-.535,.017)
 const personal=w===0||s.alternate
 const exposed=personal&&!is('check')
 const neckCut=a=>is('rugby')?.465+.063*ease((abs(a)-.11)/1.13):is('plaid')?
    lerp(.395,.531,ease(abs(a)/.978)):.489+.045*ease((abs(a)-.419)/.389)
 if(exposed){
  // Swap the covered-neck insert for one continuous neck and shoulder yoke.
  const insert=rig.torso.children.find(o=>o.name==='neck base')
  if(insert)insert.visible=false
 }
 const topPattern=is('rugby')?(a,y,r)=>{
  if(y<.455)return p(a,y,r)
  const f=ease((y-.455)/.073)
  const anchor=V(.079*sin(a),y,.077*cos(a)-.012)
  const pt=p(a,y,r).lerp(anchor,f*f*lerp(1,f*f*f,ease((abs(sin(a))-.53)/.37)))
  pt.x+=sin(a)*.007*sin(f*PI)
  return pt
 }:p
 if(!is('daisy','traveller','director'))shell(topPattern,hem,s.alternate?.545:exposed?neckCut:is('check')?a=>.504+.005*max(0,cos(a))**4:.534,is('stripe')?0xf6f5f4:is('vest','stars')?C:is('daisy')?c.skin:is('check','lemon','director')?C:is('plaid')?0xffffff:B,{
   n:112,m:70,shade:is('daisy')?undefined:home,kind:is('plaid')?'print':is('daisy')?'skin':leather?'trim':'cloth'})
 function seam(color,r,coords,off=.004,kind='trim',samples=5){
  const points=[]
  for(let j=1;j<coords.length;j++){
   const [a,y,q=off]=coords[j-1],[e,h,z=off]=coords[j]
   for(let k=j>1?1:0;k<=samples;k++){
    const f=k/samples;points.push(p(lerp(a,e,f),lerp(y,h,f),lerp(q,z,f)))
   }
  }
  cord(color,r,points,kind)
 }
 function panel(color,rows,off=.006,kind='cloth',ridge=0,n=9){
  // Rows from bottom to top. Each row is one transverse dart.
  const den=max(4,...rows.slice(1).map((row,j)=>Math.ceil(abs(row[0]-rows[j][0])/.016)))
  grid(n,(rows.length-1)*den,(u,v,k,j)=>{
   const i=min(rows.length-2,Math.floor(j/den)),q=j/den-i
   const [y,a,e,z=off]=rows[i],[Y,A,E,Z=off]=rows[i+1]
   const angle=lerp(lerp(a,A,q),lerp(e,E,q),u)
   return [p(angle,lerp(y,Y,q),lerp(z,Z,q)+sin(u*PI)*ridge),.86+.14*sin(u*PI)]
  },color,false,kind)
 }
 function band(color,y,wide,off=.004,kind='trim'){
  shell(p,y,y+wide,color,{n:72,m:max(4,Math.ceil(wide/.008)),off,kind,shade:(a,h,v)=>.97+.058*sin(a*36)-.13*sq(2*v-1)})
 }
 function stud(a,y,r=.007,color=pin,h=.012){
  const pt=p(a,y,h)
  bead(dye(color,.52),pt,r*1.02,r*1.02,r*.544,'metal')
  bead(color,pt.clone().add(V(sin(a)*.0021,0,cos(a)*.0021)),r*.83,r*.83,r*.6,'metal')
 }
 function clasp(y,center=0,size=1){
  for(const side of sides){
   const a=center+side*.113*size
   const points=span(17,t=>p(a+side*.092*size*cos(TAU*t),y+.005*size*sin(TAU*t),.015))
   cord(dye(A,.8),.0028*size,points)
   bead(A,p(a,y,.016),.008*size,.005*size,.004)
  }
  stud(center,y,.0065*size,pin,.014)
 }
 function pockets(d,y,h=.09,angle=.654,flap=true){
  const a=d*angle
  panel(blend(B,C,.124),[[y,a-.202,a+.202],[y+.014,a-.284,a+.284],[y+h,a-.282,a+.282]],.006,'cloth',.003)
  seam(ink,.00118,[[a-.253,y+h-.006],[a-.253,y+.018],[a-.185,y+.008],[a+.192,y+.008],[a+.254,y+.018],[a+.254,y+h-.006]],.009)
  if(flap){
   panel(dye(B,1.13),[[y+h-.023,a-.052,a+.052],[y+h-.014,a-.304,a+.304],[y+h+.018,a-.299,a+.299]],.013,'cloth',.003)
   seam(ink,.00125,[[a-.27,y+h-.01],[a,y+h-.019],[a+.27,y+h-.01]],.016)
   stud(a,y+h-.006,.005,pin,.018)
  }else seam(C,.0037,[[a-.288,y+h],[a+.285,y+h]],.009)
 }
 function zip(start,end,y0=hem+.009,y1=.504){
  const n=68
  for(const d of sides)seam(dye(B,.37),.0039,[[start+d*.03,y0],[end+d*.036,y1]],.009,'trim',33)
  seam(pin,.00164,[[start,y0],[end,y1]],.012,'metal',28)
  for(let j=0;j<n;j++){
   const u=j/n,a=lerp(start,end,u),y=lerp(y0,y1,u)
   cord(pin,.00116,[p(a-.022,y,.012),p(a+.022,y+.001,.012)],'metal',4)
  }
  seam(pin,.003,[[end-.034,y1],[end+.044,y1],[end+.04,y1-.021],[end-.033,y1-.02],[end-.034,y1]],.016,'metal',2)
  seam(A,.0035,[[end,y1-.019],[end-.025,y1-.054]],.018)
 }
 function badge(a,y,r=.021,off=.022){
  const hub=p(a,y,off)
  function disk(t,q,k=1){
   return hub.clone().add(V(cos(a)*sin(t)*r*q+k*.003*sin(a),cos(t)*r*q,-sin(a)*sin(t)*r*q+k*.003*cos(a)))
  }
  cord(pin,r*.091,span(24,t=>disk(t*TAU,1)),'metal')
  for(let j=0;j<10;j++)cord(pin,r*.113,[disk(TAU*j/10,.91),disk(TAU*j/10,1.19)],'metal')
  for(let j=0;j<5;j++)cord(pin,r*.069,[disk(TAU*j/5,.13),disk(TAU*j/5+.21,.9)],'metal')
  bead(A,hub.clone().add(V(0,0,.004)),r*.27,r*.27,r*.28,'trim')
 }
 function chain(a1,a2,y,drop){
  const point=t=>p(lerp(a1,a2,t),y-4*t*(1-t)*drop,.018+.003*sin(PI*t))
  const total=max(13,Math.round(point(0).distanceTo(point(1))/.0074))
  for(let j=0;j<total;j++){
   const a=point(j/total),u=point((j+1)/total).sub(a)
   const nn=V(-u.y,u.x,0).normalize().multiplyScalar(.0025)
   const vv=j%2?nn:V(0,.001,.0026)
   cord(pin,.00082,span(8,t=>a.clone().addScaledVector(u,.5+.71*cos(TAU*t)).addScaledVector(vv,sin(TAU*t))),'metal',4)
  }
  for(const a of [a1,a2])stud(a,y,.0046,pin,.018)
 }
 if(personal){
  daywear(c,s,b,p,{seam,panel,band,stud,chain,zip,topPattern,neckCut})
  b.finish()
  return
 }
 // Collar stand, yoke topstitching, and back dart seam.
 const standing=silk||is('moto','trail','future')
 const standColor=standing?blend(B,C,.34):uniform?ivory:C
 const collarTop=standing?.565:.552
 const neck=(a,y,r=0)=>{
  const dip=(standing?.016:.011)*max(0,cos(a))**2
  const pt=p(a,y,.007+r);pt.y-=dip*clamp((y-.528)/(collarTop-.528))
  return pt
 }
 shell(neck,.529,collarTop,standColor,{n:45,m:8})
 cord(standing?A:edge,.0018,span(48,t=>neck(TAU*t,collarTop)))
 cord(edge,.00178,span(54,t=>p(TAU*t,hem+.01,.0025)))
 for(const d of sides){
  seam(ink,.00164,[[1.39*d,hem+.005],[1.35*d,.162],[1.18*d,.327],[1.36*d,.435],[1.62*d,.5]],.0019)
  seam(ink,.0013,[[2.05*d,.457],[2.47*d,.442],[PI*d,.426]],.0027)
  seam(edge,.0011,[[2.05*d,.46],[2.47*d,.445],[PI*d,.429]],.0025)
 }
 if(!is('jersey','island'))seam(ink,.00127,[[PI,hem+.011],[PI,.218],[PI,.427]],.0023,'trim',18)
 if(is('school','bowling','steam','island')){
  const shirt=uniform?0xf2efdf:is('steam')?C:blend(C,ivory,.36)
  const low=is('island')?.035:is('bowling')?.26:.21
  panel(shirt,[[low,-.032,.032],[.342,-.31,.31],[.448,-.479,.479],[.53,-.83,.83]],.008,'cloth',.005)
  if(is('school','steam')){
   const tie=is('steam')?A:i===1||i===2?0x903948:i===3?0x243c50:0x5b2632
   panel(tie,[[low+.012,-.004,.004],[low+.038,-.147,.147],[.436,-.089,.089],[.486,-.124,.124]],.017,'cloth',.004)
   panel(dye(tie,1.17),[[.464,-.103,.103],[.493,-.184,.184],[.504,-.147,.147]],.023,'cloth',.006)
   if(is('school'))for(let j=0;j<3;j++){
    const h=.295+.051*j
    seam(j===1?brass:ivory,.00188,[[-.092,h],[.093,h+.014]],.022)
   }
   if(i===1&&is('school')){
    for(const d of sides)panel(tie,[[.448,d*.31,d*.536],[.475,d*.06,d*.56],[.497,d*.36,d*.47]].map(([y,a,b])=>[y,min(a,b),max(a,b)]),.024,'cloth',.007)
   }
  }
  for(const d of sides){
   const pair=rows=>rows.map(([y,a,b])=>[y,d===1?a:-b,d===1?b:-a])
   panel(shirt,pair([[.422,.417,.438],[.483,.116,.522],[.53,.421,.781]]),.021,'cloth',.004)
   const lapel=is('steam')?blend(ink,brass,.17):is('bowling')?C:is('island')?dye(B,1.12):blend(B,dark,.1)
   panel(lapel,pair([[low,0,.028],[.31,.201,.408],[.408,.395,.735],[.438,.419,.576],[.447,.439,.748],[.512,.558,.679]]),.016,'cloth',.006)
   seam(uniform?blend(B,ivory,.67):dye(lapel,.75),.0019,[[d*.028,low],[d*.408,.31],[d*.735,.408],[d*.576,.438],[d*.748,.447],[d*.679,.512]],.017)
   if(low>.22||is('school'))pockets(d,uniform?.071:.031,.043,.694,false)
  }
  for(let y=low-.021;y>hem+.024;y-=.073)stud(.05,y,.0074,uniform?pin:ink)
  if(is('school'))badge(.687,.344,.0195)

 }
 if(is('varsity','jersey')){
  band(C,hem,.049)
  band(B,hem+.009,.008,.005)
  band(B,hem+.032,.006,.005)
  const dip=is('jersey')?.102:.074
  shell(p,a=>.52-dip*weight(a,.42),a=>.55-dip*.85*weight(a,.42),C,{n:52,m:6,off:.009})
  cord(A,.003,span(41,t=>{const a=lerp(-PI,PI,t);return p(a,.528-dip*weight(a,.42),.012)}))
  if(is('varsity')){
   panel(dye(B,.8),[[hem+.04,-.06,.06],[.444,-.07,.07]],.005)
   for(let j=0;j<6;j++)stud(0,.036+j*.072,.0086,steel)
  }
  for(const d of sides){
   seam(C,is('jersey')?.012:.008,[[d*.462,.038],[d*.889,.141]],.007)
   if(is('jersey'))panel(C,[[hem+.046,d*1.27-.146,d*1.27+.146],[.324,d*1.39-.114,d*1.39+.114],[.467,d*1.23-.051,d*1.23+.051]])
  }
  for(let j=0;j<3;j++)seam(A,.0032,[[.434+.084*j,.35],[.567+.084*j,.364+.003*j]],.006)
 }
 if(silk){
  const robe=is('robe'),straight=is('kungfu','chinese')&&i!==5
  const gold=blend(A,ivory,.34)
  if(!straight){
   const y=robe?.127:.176
   panel(C,[[.316,-.039,.033],[.413,-.236,.236],[.535,-.614,.614]],.009,'cloth')
   for(const side of [1,-1]){
    const verts=[[side*.626,.527],[side*.324,.428],[0,.346]]
    if(side===-1)verts.push([.517,.249],[1.03,y])
    const h=side>0?.014:.024
    const rows=verts.map(([a,y])=>[y,a-.111,a+.111]).reverse()
    panel(side===1?C:blend(B,C,.3),rows,h,'cloth',.002)
    for(const j of [-1,1])seam(j===-1?gold:ink,.0021,verts.map(([a,y])=>[a+j*.111,y]),h+.002)
   }
   if(is('frog'))for(let n=0;n<4;n++)clasp(.33-.048*n,.139+.176*n,.91)
  }else{
   panel(C,[[hem+.013,-.036,.047],[.52,-.056,.056],[.58,-.078,.083]],.009)
   for(let k=0;k<6;k++)clasp(.485-.079*k)
  }
  const y=robe?.07:.074
  if(!straight||is('kungfu')){
   band(ink,y-.023,.093,.027)
   band(A,y-.013,.044,.031)
   band(gold,y-.016,.004,.032)
   band(gold,y+.029,.004,.032)
   badge(i%2?.54:-.46,y+.008,.025,.041)
   for(const d of sides){
    const a=i%2?.54:-.46
    const start=p(a,y+.005,.043)
    const end=p(a+d*.13,hem-.086,.041)
    const cp=p(a+d*.028,.001,.049)
    cord(gold,.0025,[start,cp,end])
    bead(0x698a7e,end,.007,.015,.007,'trim')
    for(let j=0;j<6;j++){
     const target=end.clone().add(V(.005*sin(4*j),-.077+.006*cos(j),.01*cos(j)))
     cord(A,.00157,[end,target])
    }
   }
  }
  // Embroidered ginkgo sprays, articulated around the shoulder rather than floating emblems.
  if(!is('kungfu','frog')){
   for(let j=0;j<(is('blossom')?7:4);j++){
    const a=-.73-.06*j+.085*sin(j*2),y=.274+.026*j
    seam(gold,.0015,[[a,y],[a-.084,y+.009],[a-.142,y+.028]],.009)
    for(let k=0;k<5;k++){
     seam(k%2?gold:A,.00136,[[a-.142,y+.028],[a-.164+.054*cos(k*1.257),y+.029+.009*sin(k*1.257)]],.01)
    }
   }
  }
 }
 if(is('trail','moto')){
  const coat=is('trail')
  const zipAngle=is('moto')?.61:i===3?.21:0
  if(coat){
   const high=(a)=>[
    .405-.031*cos(a*2),
    .375-.052*cos(2*a)+.007*sin(4*a),
    .416+.084*sin(a),
    .378-.042*cos(a*1)+.068*sin(a),
    .422-.097*cos(a)*cos(a),
    .38+.022*sin(a*3)-.014*cos(a),
    .407,.417-.053*cos(a*2)
   ][i]
   shell(p,high,.511,C,{n:58,m:11,off:.006,shade:home})
   cord(ink,.0026,span(58,t=>{const a=TAU*t;return p(a,high(a),.007)}))
   cord(A,.00172,span(58,t=>{const a=TAU*t;return p(a,high(a)+.009,.008)}))
   // Empty hood. Cascade folds into the back yoke.
   grid(43,15,(u,v)=>{
    const a=lerp(1.72,TAU-1.72,u),f=sin(u*PI)
    const y=lerp(.451-.173*f,.546+.011*f,v)+.011*sin(4*a+12*v)
    return [p(a,y,.022+.045*f+.041*sin(PI*v)*f+.007*sin(v*25+3*a)),.86+.17*sin(PI*v)+.095*sin(25*v+3*a)]
   },B)
   for(const d of sides){
    const a=d*.532
    const pts=[p(a,.503,.023),p(d*.394,.476,.021),p(d*.421,.411,.024)]
    cord(ink,.0023,pts)
    bead(pin,pts[0],.005,.005,.004)
    bead(A,pts[2],.0037,.01,.004,'trim')
   }
  }
  zip(is('moto')?-.275:0,zipAngle)
  for(const d of sides){
   pockets(d,.025,.089)
   const a=d*.665
   if(is('trail')&&[1,2,5].includes(i)){
    const slant=i===1?-.042:i===2?.127*d:.007
    const top=.383+.022*d+(i===1?-.027:.015)
    const h=top-.119
    if(i===1||i===5&&d===-1){
     pockets(d,h,i===1?.081:.11,.611,true)
     if(i===1)seam(ink,.0025,[[.39*d,h-.006],[.47*d,.178],[.556*d,.144]],.003)
    }else{
     const line=[[d*.382,h],[d*.829,h+.057+slant]]
     seam(ink,.0083,line,.011,'trim',12)
     seam(C,.00196,line,.019,'trim',12)
     stud(d*.406,h+.002,.006,pin,.019)
     seam(A,.00374,[[d*.41,h],[d*.376,h-.029]],.019)
    }
   }else if(is('trail')){
    panel(ink,[[.137,a-.108,a+.108],[.352,a-.109,a+.109],[.485,d*.864-.124,d*.864+.124],[.511,d*.88-.098,d*.88+.098]],.014,'trim',.002)
    for(const j of [-1,1]){
     seam(edge,.0014,[[a+.083*j,.146],[a+.083*j,.354],[d*.87+j*.096,.5]],.017)
    }
    for(let j=0;j<4;j++)seam(C,.0025,[[a-.083,.208+j*.023],[a+.083,.208+j*.023]],.018)
    seam(pin,.004,[[a-.111,.295],[a-.111,.331],[a+.111,.331],[a+.111,.295],[a-.111,.295]],.022,'metal')
    seam(A,.0047,[[a-.083,.311],[a+.083,.311]],.025)
   }else{
    seam(ink,.006,[[a-d*.187,.27],[a+d*.29,.331]],.012)
    seam(pin,.0016,[[a-d*.187,.27],[a+d*.29,.331]],.018)
    stud(a-d*.18,.27,.0056,pin,.019)
   }
  }
  band(ink,hem,.031,.005)
  if(is('trail')){
   if(i===1||i===2){
    band(ink,.119,.041,.013)
    seam(steel,.0036,[[-.097,.119],[-.097,.16],[.143,.16],[.143,.119],[-.097,.119]],.02,'metal')
   }
   if(i===4||i===0){
    const h=i===4?.201:.343
    const width=i===4?.504:.675
    panel(ink,[[h,-width,width],[h+.022,-width,width]],.025,'trim')
    seam(pin,.0032,[[-.062,h-.003],[-.062,h+.024],[.083,h+.024],[.083,h-.003],[-.062,h-.003]],.03,'metal')
   }
   if(i===5){
    const line=[[-1.265,.484],[-.74,.352],[-.196,.248],[.258,.164],[.834,.078],[1.44,.04]]
    panel(ink,line.map(([a,h])=>[h,a-.195,a+.195]).reverse(),.031,'trim',.002)
    seam(steel,.00161,line.map(([a,h])=>[a-.13,h]),.032,'metal',9)
    seam(pin,.0039,[[-.625,.296],[-.523,.324],[-.201,.27],[-.32,.239],[-.625,.296]],.034,'metal')
   }
  }
  if(i===2)chain(-.992,-.246,.19,.079)

 }
 if(is('steam')){
  const strap=blend(B,0x683c29,.49)
  band(strap,.015,.078,.014)
  band(ink,.016,.009,.016)
  band(ink,.085,.007,.017)
  seam(pin,.0046,[[-.181,.026],[-.181,.079],[.181,.079],[.181,.026],[-.181,.026]],.022,'metal')
  for(let j=0;j<6;j++)stud(.36+j*.261,.051,.0052,pin,.019)
  for(const d of sides){
   const rows=[[.097,.54,.75],[.271,.641,.863],[.382,.746,.941],[.493,.87,1.095],[.525,1.09,1.34]]
   panel(strap,rows.map(([h,a,b])=>[h,d===1?a:-b,d===1?b:-a]),.017,'trim',.003)
   for(const q of [.136,.189,.241]){
    stud(.256*d,q,.0093,pin,.021)
   }
   for(const j of [1,2])seam(brass,.00114,rows.map(row=>[row[j]*d,row[0]]),.019,'metal')
   seam(pin,.003,[[.676*d,.331],[.68*d,.364],[.934*d,.364],[.919*d,.331],[.676*d,.331]],.024,'metal')
  }
  chain(-.68,.632,.172,.075)
  badge(-.741,.188,.028)
  badge(-.584,.221,.016)
 }
 if(is('future')){
  const porcelain=blend(B,0xffffff,.47)
  const turn=i%2?-1:1
  const line=[[.12*turn,hem+.01],[.12*turn,.286],[.162*turn,.415],[.552*turn,.51],[.65*turn,.552]]
  seam(C,.0086,line,.009)
  seam(steel,.0016,line,.018,'metal')
  for(const d of sides){
   seam(porcelain,.007,[[d*.72,.04],[d*.68,.204],[d*.808,.342],[d*1.146,.434]],.006)
   seam(C,.0036,[[d*.674,.042],[d*.65,.207],[d*.761,.341],[d*1.106,.428]],.006)
  }
  band(porcelain,.016,.018,.005)
  for(let k=0;k<=i;k++)stud(-turn*(.375+.043*k),.389,.0027,steel)
 }
 if(i===2){
  badge(-.691,.391,.018)
  if(!is('future','steam'))chain(-.697,-1.116,.375,.041)
 }
 b.finish()
}
function skirtPanels(c,rig,s,mats){
 const {i,is,skirt}=s
 const split=!skirt&&(is('robe')||is('chinese')&&i===0)
 if(!skirt&&!split)return ()=>{}
 const half=is('school'),still=is('director'),ancient=is('robe')
 const y0=s.alternate?-.246:is('daisy')?-.557:is('plaid')?-.267:half?-.37:still?-.761:ancient?(split?-.554:-.665):-.477
 const y1=is('rose')?.141:is('stars')?.004:is('daisy')?-.138:is('plaid')?-.077:still?.036:.043
 const colour=is('rose')?c.trim:is('stars')?0x832a44:still?0xffffff:is('daisy')?c.trim:is('plaid')||half?c.pants:c.base
 const swingGroup=new T.Group()
 swingGroup.name=split?'侧开衩袍摆':'叠褶裙摆'
 rig.torso.add(swingGroup)
 const b=tailor(swingGroup,mats,swingGroup.name)
 const density=is('plaid')?26:half?22:still?12:18
 const t0=split?.286:0
 const v0=split?TAU-t0:TAU
 const p=(angle,y,offset=0)=>{
  const v=clamp((y1-y)/(y1-y0)),spread=ease(v)
  const a=angle+.046*v*sin(angle*3+v*1.5)
  if(is('rose')){
   const gather=.0026*sin(8*a+27*y)+.003*weight(y+.016,.072)*sin(87*y+1.4*cos(7*a))+offset
   const radius=.151+.06*ease(v/.55)+gather
   return V(sin(a)*radius,y+.0019*sin(a*5),cos(a)*(.126+.051*ease(v/.78)+gather))
  }
  const pleat=sin(density*a)+.4*sin(2*density*a)
  const r=offset+((still?.0017:.003)+spread*(still?.0021:half?.012:.008))*pleat
  const x=lerp(is('daisy')?.229:is('plaid')?.18:.192,is('plaid')?.218:is('daisy')?.286:still?.213:half?.292:ancient?.32:.276,is('daisy')?v:spread)+r+.016*weight(y+.065,.072)
  const z=lerp(is('daisy')?.196:.143,is('daisy')?.253:is('plaid')?.185:still?.201:half?.229:ancient?.278:.26,ease(v*(still?2.25:1.43)))+r+.021*weight(y+.052,.091)
  return V(sin(a)*x,y+spread*.005*sin(5*a),cos(a)*z+(is('daisy')?.009+.017*v:-.009))
 }
 if(is('rose')){
  for(let k=0;k<6;k++){
   const y=.11-.062*k,n=k===0?14:k===1?16:18
   for(let j=0;j<n;j++){
    const a=(j+.5*(k%2))*TAU/n
    b.grid(16,4,(u,v)=>p(a+sin(TAU*u)*v*(k===0?.094:.077),y+.0145*cos(TAU*u)*v,.0037),0xfffdfa,true)
   }
  }
  b.shell(p,.124,y1,c.trim,{off:.0034,n:82,m:3})
 }
 if(is('stars')){
  for(let k=0;k<2;k++){
   const y=y0+.093*k
   const frill=(a,t,off=0)=>{
    const h=y+.107*t+.011*(1-t)*sin(9*a+k*3)
    return p(a+.096*(1-t)*sin(a*4+k*3.7),h,off+.012+(.042-.025*t)*(.86+.37*sin(a*17-1.22*k+1.21*t)))
   }
   for(let j=0;j<76;j++){
    b.grid(4,12,(u,v)=>{
     const a=TAU*(u+j)/76
     return [frill(a,v),.94-.226*v+.08*cos(a*17)]
    },j%2?0x364775:0x9c3246)
   }
   b.cord(0x4d233f,.0014,span(220,t=>frill(t*TAU,.021,.0011)))
  }
 }
 if(is('plaid')){
  for(let l=0;l<3;l++){
   const h=y0+l*.051
   const frill=(a,y)=>p(a,y,.006+(.025+.005*sin(49*a))*ease((h+.104-y)/.10))
   b.shell(frill,a=>h+.003*sin(42*a),h+.071,0x19171f,{n:180,m:10,shade:(a,y,v)=>.9-.122*sin(a*26)-.46*v})
   b.cord(0x322b32,.00178,span(192,t=>frill(TAU*t,h+.004+.003*sin(t*TAU*42))))
  }
 }
 if(is('daisy')){
  b.shell(p,-.316,-.304,0xf7eee3,{n:156,m:3,off:.003})
  b.shell(p,a=>y0-.006*cos(a*48),y0+.018,0xf7eee3,{n:192,m:3,off:.0025,kind:'voile'})
 }
 if(still){
  // Bias-cut panels. Exactly six repeats meet on the centre-back seam.
  b.grid(108,65,(u,v)=>{
   const a=lerp(-PI,PI,u),y=lerp(y0,y1,v)
   const ripple=.0032*weight(y+.077,.097)*cos(86*y+5*sin(a-.43))
   const panel=p(a,y,ripple)
   return [panel,.927-.073*cos(a*density)+.044*sin(3*a+v*5)-.156*v,undefined,[u*6,3.88*v+sin(a*3)*.022+sin(a*2)*.081*weight(y+.07,.136)]]
  },0xffffff,true,'print')
  for(const d of sides)b.cord(0x2d292e,.00135,span(45,v=>p(1.57*d,lerp(y0,y1,v),.002)))
 }else b.shell(p,y0,y1,colour,{a:t0,b:v0,n:density*7,m:is('rose')?47:21,kind:is('daisy')?'voile':still?'print':'cloth',shade:(a,y,v)=>.97-.112*cos(a*density)+.029*sin(a*3+6*v)-.165*v})
 if(!s.alternate)for(const [y,h,col] of [[y0+.003,.008,still?c.pants:blend(colour,c.trim,.61)],[y0+.022,.003,still?c.pants:dye(colour,.59)]]){
  b.shell(p,y,y+h,col,{a:t0,b:v0,n:density*7,m:1,off:.0023})
 }
 if(still){
  // The overlap and the inset behind the centre-back vent.
  b.grid(8,24,(u,v)=>p(PI+(u-.5)*(.234*(1-v)+.009),lerp(y0,-.435,v),.004),0x16161a)
  for(const d of sides)b.cord(0x34343a,.00135,span(24,t=>p(PI+d*(.117*(1-t)+.005),lerp(y0,-.435,t),.005)))
 }
 if(split)for(const a of [t0,v0]){
  b.cord(c.trim,.004,span(24,t=>p(a,lerp(y0,y1,t),.003)))
 }
 if(!s.alternate&&!ancient&&!split&&!is('plaid','daisy','director'))b.shell(p,.014,.047,dye(colour,.7),{n:64,m:3,off:.0038,kind:'trim'})
 const meshes=b.finish().map(mesh=>[mesh,mesh.geometry.attributes.position,mesh.geometry.attributes.position.array.slice()])
 // Wind and stride are reversible. No cloth state leaks across cue changes.
 return (t,action)=>{
  const walking=action==='walk',wind=sin(t*1.73+i)*.004
  const angles=rig.legs?.map(l=>l.upper.rotation.x)||[0,0]
  // Knee excursion drives the hem on both screen and glTF joint tracks.
  const reach=max(...rig.legs.map(l=>l.lower.position.clone().applyQuaternion(l.upper.quaternion).z))
  const lift=clamp((reach-.047)/.212)
  const swing=walking?min(.046,abs(angles[0]-angles[1])*.068):0
  swingGroup.position.z=lift*(is('daisy')?.062:.023)
  swingGroup.scale.z=1+lift*(is('daisy')?.282:is('plaid')?.256:still?.235:.145)
  for(const [mesh,pos,rest] of meshes){
   for(let j=0;j<pos.count;j++){
    const x=rest[3*j],y=rest[3*j+1],z=rest[3*j+2],v=ease(clamp((y1-y)/(y1-y0)*1.38))
    const halfAngle=(x>0?angles[1]:angles[0])||0
    const front=max(0,z)
    const adjust=is('daisy')?-.119*lift*(1-ease((v+.11)*2.1)):is('plaid')?-.072*lift*(1-v):-.048*lift*(1-v)
    const knee=still?.097*lift*weight(y+.364,.215)*clamp(front*8):0
    const stretch=knee+adjust*clamp(front*9)+v*swing*Math.sign(z)*(.6+min(.5,abs(z)*2.7))-.063*halfAngle*v
    pos.setXYZ(j,x+wind*v+v*swing*x*.42,y+.083*swing*v,z+stretch+wind*v*.5)
   }
   pos.needsUpdate=true
  }
 }
}
export function dress(c,rig){
 if(c.world===2&&c.id<6)return retro(c,rig,bodice)
 const s=style(c),mats=textiles(c.id)
 if(s.is('check','plaid','daisy','director'))printCloth(mats,c.id)
 if(s.is('studs')){
  printCloth(mats,5)
  for(const name of ['shield','move','pose','wing'])motif(mats,name)
 }
 if(s.alternate||s.is('director','traveller'))knitYarn(mats,c.id)
 if(s.is('traveller'))watchAndBelt(rig,mats)
 if(s.is('stars'))motif(mats,'stars')
 if(s.is('hoodie'))motif(mats,'letter')
 if(s.w===0||s.alternate)mats.skin=new T.MeshStandardMaterial({name:'锁骨',vertexColors:true,side:T.DoubleSide,roughness:.64})
 tailorTop(c,rig,s,mats)
 sleeves(c,rig,s,mats)
 if(s.is('check')){
  // Seat the ear cups in front of both lapels. Move the hinge and its
  // housing as one, then let the leads hang back on the tee.
  const phones=rig.torso.getObjectByName('陈默 · 银边有线耳机')
  phones?.traverse(o=>{
   if(!o.isMesh)return
   const g=o.geometry,p=g.attributes.position
   for(let j=0;j<p.count;j++){
    const y=p.getY(j),z=p.getZ(j)
    const seat=ease((z-.024)/.054)*ease((y-.39)/.085)
    p.setZ(j,z+.022*seat)
    p.setY(j,y+.007*seat)
   }
   g.computeBoundingSphere()
  })
 }
 if((s.w===0||s.alternate)&&!s.is('daisy')){
  const torso=rig.torso
  torso.updateWorldMatrix(true,true)
  const inverse=torso.matrixWorld.clone().invert()
  // In the rest frame a common normal field spans the two sewn panels.
  // Preserve the respective UV directions across the armscye.
  torso.traverse(o=>{
   if(!o.isMesh||(o.material!==mats.cloth&&o.material!==mats.print))return
   const local=inverse.clone().multiply(o.matrixWorld)
   const axis=new T.Matrix3().getNormalMatrix(local).invert()
   const point=V(),n=V(),field=V(),{position,normal}=o.geometry.attributes
   for(let j=0;j<position.count;j++){
    point.fromBufferAttribute(position,j).applyMatrix4(local)
    const x=abs(point.x),z=point.z,y=point.y
    if(y<.291||x<.117)continue
    const cap=.504-.41*(x-.17)
    const mask=ease((x-.117)/.047)*ease((y-.291)/.111)*ease((.53-y)/.027)
    const arch=ease((y-cap+.105)/.119)
    field.set(Math.sign(point.x)*(.319+.259*arch+.464*ease((x-.169)/.058)),1.51*arch-.063,(1-.512*arch)*z/.088).normalize().applyMatrix3(axis).normalize()
    n.fromBufferAttribute(normal,j)
    if(n.dot(field)<-.3)field.negate()
    n.lerp(field,.86*mask).normalize()
    normal.setXYZ(j,n.x,n.y,n.z)
   }
  })
 }
 return skirtPanels(c,rig,s,mats)
}

// The original heirloom and buckle belong to the limb and waist rigs.
// Component details are in the instrument's own frame, including watch poses.
function watchAndBelt(rig,mats){
 const band=rig.arms.find(arm=>arm.wear)?.wear?.band
 if(band){
  const w=tailor(band,mats,'旧银表 · 包边与分刻')
  const dial=(a,r,z)=>V(sin(a)*r,cos(a)*r,.037+z)
  for(const [r,z,col] of [[.0224,.0045,0xbcb6af],[.0194,.0059,0x88817a],[.0185,.0061,0x594f43]]){
   w.cord(col,.00061,span(68,t=>dial(TAU*t,r,z)),'metal',6)
  }
  for(let i=0;i<60;i++){
   const a=TAU*i/60
   if(i%5)w.cord(0x564733,.00024,[dial(a,.017,.0063),dial(a,.018,.0063)])
   w.cord(i%4?0xaea9a1:0x8b867f,.00033,[dial(a,.024,0),dial(a,.024,.0035)],'metal')
  }
  w.cord(0x774135,.00032,[dial(-.873,.004,.0078),dial(PI-.873,.017,.0078)],'metal')
  w.cord(0xf5e4bd,.00031,[dial(.394,.004,.0079),dial(.394,.012,.0079)],'metal')
  w.bead(0xd3c8ac,dial(0,0,.009),.0012,.0012,.0007)
  w.finish()
 }
 const b=tailor(rig.torso,mats,'皮带 · 压线与带尾套')
 const yoke=(a,y,off=0)=>V(sin(a)*(.188-.31*(y-.011)+off),y,cos(a)*(.138-.3*(y-.011)+off))
 for(const y of [.016,.039]){
  b.cord(0x433e3b,.00072,span(101,t=>yoke(TAU*t,y,.0012)))
 }
 for(const a of [.241,.316,.392,.465]){
  b.cord(0x433f3e,.00068,span(12,t=>yoke(-a+.014*sin(t*TAU),.029+.0024*cos(t*TAU),.002)))
 }
 b.shell(yoke,.011,.044,0x171415,{n:5,m:4,a:.213,b:.27,off:.0035,kind:'trim'})
 b.bead(0xb6b1a9,V(.021,.029,.140),.0029,.0029,.0026)
 b.finish()
}
// Six day outfits, each constructed around the actor's original pattern.
function daywear(c,s,b,p,helpers){
 const {i,is,hem}=s,{base:B,trim:C,skin}=c
 const {seam,panel,band,stud,chain}=helpers
 const {shell,grid,bead,cord}=b
 const white=0xf9f7ef,black=0x16151b
 const pair=(d,rows)=>rows.map(([y,a,h])=>[y,d>0?a:-h,d>0?h:-a])
 function collar(col,kind='cloth',width=.72,h=.439){
  // A turned collar overlaps the placket at the clavicle. Keep the
  // underside, back stand, roll and topstitch on one pattern.
  if(is('plaid','rugby','check','lemon')){
   // One continuous collar leaf rolls from the neckband over the
   // shoulder into a tapered point. Avoid the old clipped slab at the V.
   const check=is('check'),polo=is('rugby'),plaid=is('plaid')
   const low=polo?.423:check?.437:plaid?.425:.452
   const tip=polo?.104:check?.128:plaid?.108:.089
   const inner=polo?.022:check?.067:plaid?.042:.051
   const offset=check?.015:polo?.012:plaid?.015:.032
   const levels=[
    [0,0,.521,-.089,0,.565,-.082,0,.507,-.121],
    [.28,.055,.526,-.031,.064,.562,-.037,.095,.511,-.057],
    [.49,.064,.511,.023,.072,.556,.016,.111,.517,.009],
    [.66,polo?.053:.043,.493,.067,.067,.541,.064,is('lemon')?.097:.113,.503,.072],
    [.82,inner+.007,check?.493:.486,.119+offset,.058,.516,.102+offset,.116,.476,.103+offset],
    [1,inner,polo?.472:plaid?.463:.474,.125+offset,.063,polo?.473:.476,.124+offset,tip,low,.116+offset]
   ]
   for(const d of sides){
    const rows=new Map()
    const fold=(u,v,r=0)=>{
     if(!rows.has(v))rows.set(v,spline(levels,v))
     const a=rows.get(v)
     const [x,y,z]=spline([[0,...a.slice(0,3)],[.48,...a.slice(3,6)],[1,...a.slice(6)]],u)
     const arc=sin(PI*u)*sin(PI*v),roll=.0044*weight(u-.52,.128)+.0032*arc+r
     return V(d*(x+roll*sin(v*PI)+.0028*d*u*v),y+.0025*d*u*v+.0017*sin(PI*u)*v+.0019*arc,z-roll*cos(v*PI)+.0024*d*v)
    }
    const trim=dye(kind==='print'?B:col,.71)
    grid(29,54,(u,v)=>[fold(u,v),.91+.139*sin(PI*u)-.29*weight(u,.22)-.137*weight(v-.3,.145)],col,false,kind)
    for(const fn of [t=>fold(t,1),t=>fold(1,t),t=>fold(0,t)])cord(trim,.00116,span(54,fn),'cloth',6)
    for(const fn of [t=>fold(t,.986,.00054),t=>fold(.954,t,.00054)])cord(dye(kind==='print'?B:col,.912),.00056,span(54,fn),'cloth')
    // A separate collar stand supports the rolled edge and closes the
    // narrow view into the back neck below a raised chin.
    grid(18,32,(u,v)=>{
     const a=lerp(1.421,PI,u)
     const bottom=V(.072*d*sin(a),.515,.079*cos(a)-.009)
     const top=V(.069*d*sin(a),.549-.028*max(0,cos(a)),.074*cos(a)-.009)
     return [bottom.lerp(top,v),.76+.08*sin(v*PI)]
    },col,false,kind)
    if(plaid){
     const join=(u,v)=>{
      const y=lerp(.347,.483,v)
      const start=lerp(.005,.237,v)
      const a=d*lerp(start,lerp(.009,.48,v),u)
      const pt=p(a,y,.006+.009*v+.002*sin(PI*u))
      return [pt,.973-.341*weight(v-.82,.204)-.117*weight(u,.055)]
     }
     grid(16,31,join,col,false,kind)
    }
    grid(29,2,(u,v)=>fold(u,1,-.0026*v),trim)
    grid(4,54,(u,v)=>fold(1,v,-.0023*u),trim)
   }
   return
  }
  const soft=is('linen','traveller','stripe','studs')
  const tall=soft?.554:.547
  const back=(a,y,r=0)=>{
   const t=(y-.51)/(tall-.51)
   return V(sin(a)*(.123-.049*t+r),y,cos(a)*(.115-.022*t+r)-.002)
  }
  shell(back,.51,tall,col,{a:.92,b:TAU-.92,kind,n:44,m:6})
  if(is('linen'))for(let j=0;j<34;j++){
   const a=lerp(.92,TAU-.92,j/33)
   cord(0x514849,.0011,[back(a,.51,.001),back(a,tall,.001)])
  }
  for(const d of sides){
   const tip=width*.195,tuck=is('lemon')?.013:is('check','rugby')?.022:0
   const lapel=(u,v,extra=0)=>{
    const turn=soft?sin(v*PI):0
    const outer=lerp(tip,.081,v)-.014*turn,inner=lerp(.043,.039,v)+.006*turn
    const y=lerp(lerp(.48,h,u),tall,v)-.011*u*v+(soft?.0035*sin(u*PI)*(1-v)-.0021*turn*d:0)
    const x=lerp(inner,outer,u)
    const roll=soft?.006*sin((u+.12)*PI)*turn-.004*u*sin(PI*v):0
    const z=lerp(.116+tuck-.012*u,.049-.011*u,v)+.008*sin(v*PI)+.006*sin(u*PI)+extra+roll
    return V(d*x,y,z)
   }
   grid(16,18,(u,v)=>lapel(d>0?u:1-u,v),col,false,kind)
   const facing=dye(kind==='print'?B:col,.78)
   cord(facing,.00114,span(16,t=>lapel(1,t)))
   if(soft){
    const thread=dye(col,is('linen')?.8:1.51)
    cord(facing,.0012,span(22,t=>lapel(t,0)))
    cord(thread,.00065,span(24,t=>lapel(.958,t,.00072)))
    cord(thread,.00069,span(24,t=>lapel(t,.039,.0007)))
   }
   if(is('linen')){
    for(let j=0;j<11;j++){
     const y=lerp(h+.005,tall-.004,j/10),start=clamp((.48-y)/(.48-h))
     cord(0x4a4142,.00116,span(19,t=>{
      const u=lerp(start,min(1,(tall-y)/.011),t),lo=lerp(.48,h,u)
      return lapel(u,(y-lo)/(tall-.011*u-lo),.001)
     }))
    }
   }
  }
 }
 // Blend the collarbone into the rig's neck section. A bare yoke and
 // an open shirt use the same throat contour, without overlapping end caps.
 function Vneck(rows,z=.01){
  const bare=is('daisy'),f=c.female?.9:i===4?1.07:1
  const shape=[
   [.25,.146,.103,.103,0,1],[.36,.17,.119,.105,.003,1],
   [.415,.174,.111,.104,.002,1],[.467,.177,.089,.095,-.004,1],
   [.486,.177,.083,.092,-.006,1],[.499,.164,.08,.088,-.008,1],
   [.513,.138,.074,.08,-.011,.998],[.526,.098,.067,.069,-.014,.977],
   [.54,.064*f,.063,.064,-.015,.95],
   [.55,.056*f,.059,.059,-.015,.922],
   [.563,.053*f,.057,.057,-.014,.89],[.596,.051*f,.056,.056,-.009,.76],
   [.632,.056*f,.063,.063,-.005,.64],[.653,.06*f,.062,.062,-.007,.5]
  ]
  const track=is('lemon','rugby','plaid')
  // For opened shirt fronts, keep the covered shoulder underneath the
  // placket and preserve a continuous natural profile beneath the ear.
  if(track)shape.splice(3,7,
   [.467,.112,.099,.091,-.006,1],[.486,.088,.088,.086,-.009,.983],
   [.499,.076,.081,.08,-.011,.976],[.513,.066,.073,.072,-.012,.969],
   [.526,.059,.067,.067,-.014,.95],[.54,.056,.063,.064,-.014,.926],
   [.55,.054,.059,.059,-.015,.913])
  if(is('rugby','plaid'))for(let k=3;k<=9;k++){
   shape[k][1]*=f
   shape[k][2]*=.958
  }
  const start=bare?.239:rows[0][0]
  const contact=(a,y)=>{
   const [width,front,back,shift,shade]=spline(shape,y)
   const x=sin(a)*width,q=cos(a)
   let depth=q*(q>0?front:back)+shift
   if(q>0){
    const centre=.029+(y-.56)*.39
    depth+=.0038*weight(abs(x)-centre,.01)*ease((y-.501)/.046)
    if(!c.female)depth+=.0035*weight(y-.566,.015)*weight(x,.011)
    if(!bare)depth+=(is('rugby','plaid')?.009:.022)*ease((.554-y)/.062)*weight(x,.076)
    if(bare){
     const arch=y-.478-.182*abs(x)-.003*sin(38*x)
     depth+=(.0056*weight(arch,.006)-.0038*weight(arch-.012,.009))*ease((abs(x)-.007)/.026)
     depth-=.0048*weight(x,.015)*weight(y-.485,.015)
    }
   }
   const underJaw=weight(y-.586,.043)*ease((q+.184)/.733)
   const mastoid=weight(abs(x)-.031-(y-.566)*.481,.009)*weight(y-.535,.054)
   const notch=weight(x,.013)*weight(y-.482,.012)
   const hollow=weight(abs(x)-.054,.02)*weight(y-.493,.024)
   return [V(x,y,depth),shade*(1-.321*underJaw+max(q,0)*(.132*mastoid-.185*notch-.123*hollow))]
  }
  // With the shirt open, the front of this same mesh rises through the
  // placket. The neckline thus has shared vertices and unbroken normals.
  const sections=bare?114:93
  grid(bare?144:162,sections,(u,v)=>{
   const phi=lerp(-PI,PI,u)
   const a=bare?phi:phi-.657*sin(phi)
   const y=lerp(start,.653,v)
   const [pt,shade]=contact(a,y)
   if(bare||y>=.509)return [pt,shade]
   const angle=spline(rows,y)[0]
   const opening=ease((angle-abs(a)+.024)/.046)*(is('rugby')?ease((y-.463)/.024):1)
   const surface=p(a,y,lerp(-.027,z,opening))
   return [surface.lerp(pt,ease((y-.46)/.049)),shade]
  },skin,true,'skin')
  return shape
 }
 function pendant(heart){
  const y=heart?.477:.385,d=heart?.018:.096
  if(heart){
   cord(black,.0022,span(52,t=>{const a=lerp(-.645,.645,t);return p(a,y+.034*Math.sin(Math.abs(a)*2.2),.018-.037*ease(abs(a)/.584))}))
  }else seam(black,.0027,[[-.418,y+d,.003],[-.269,y+d*.871,.019],[0,y,.018],[.269,y+d*.871,.019],[.418,y+d,.003]],.018,'trim',13)
  const hub=p(0,y-.023,.019)
  cord(steel,.00144,span(16,t=>hub.clone().add(V(.004*sin(TAU*t),.015+.006*cos(TAU*t),0))),'metal')
  if(heart){
   grid(44,8,(u,v)=>{
    const a=u*TAU,r=sin(v*PI/2)
    return hub.clone().add(V(.013*sin(a)**3*r,.00086*r*(13*cos(a)-5*cos(a*2)-2*cos(a*3)-cos(a*4)),.008*cos(v*PI/2)))
   },0xe6e8e8,true,'metal')
  }else{
   bead(0xcfaa70,hub,.0184,.02,.006,'metal',18)
   bead(0x549c95,hub.clone().add(V(0,0,.004)),.015,.017,.007,'trim',18)
   bead(0xa1d4c4,hub.clone().add(V(-.004,.006,.010)),.003,.004,.001,'trim')
  }
 }
 if(s.alternate){
  // Construct the throat from the cut edge of the garment. The lower
  // ring is sewn into the neckline, not intersected with a capped torso.
  const f=c.female?.917:i===4?1.06:1
  const neck=[[.484,.073,.065,.068,-.005],[.524,.061,.060,.065,-.008],[.553,.055,.056,.059,-.009],[.585,.053,.055,.056,-.005],[.62,.054,.061,.062,-.003],[.653,.059,.065,.065,-.003]]
  grid(94,47,(u,v)=>{
   const a=lerp(-PI,PI,u),q=cos(a),rim=p(a,.545,-.0012)
   const y=lerp(rim.y-.0024,.653,v),[w,front,back,shift]=spline(neck,y)
   const x=sin(a)*f*w,side=abs(x),line=.015+.039*ease((y-.476)/.133)
   const tendon=weight(side-line,.0095)*weight(y-.544,.069)
   const throat=weight(y-.54,.013)*weight(x,.011)
   const z=shift+q*(q<0?back:front+.0037*tendon+(c.female?.001:.0039)*throat)
   const pt=V(x,y,z).lerp(rim,1-ease((y-rim.y+.003)/.027))
   pt.y=y
   const shade=.981-.256*weight(y-rim.y,.014)-.38*ease((y-.538)/.06)-.086*weight(side-.02,.021)*weight(y-.538,.037)+.055*tendon
   return [pt,shade]
  },skin,true,'skin')
  secondLook(c,s,b,p,{...helpers,collar})
  return
 }
 // Shaped open collars over an inner stand. Part the leaves at the throat
 // and continue their curved roll around to a single centre-back seam.
 function openCollar(col,suit){
  // The two fronts, exposed sternum and neckline use the same edge nodes.
  // Never project a second skin patch through the jacket at high angles.
  const base=suit?.306:.391
  const edge=y=>spline(suit?
   [[base,0],[.395,.132],[.473,.28],[.51,.302],[.545,.934]]:
   [[base,0],[.461,.189],[.51,.232],[.545,.888]],y)[0]
  const core=(a,y)=>{
   const [w,z,shift,shade]=spline([[.545,suit?.056:.061,.062,-.009,.946],[.563,suit?.051:.055,.056,-.011,.86],[.592,suit?.048:.052,.054,-.008,.696],[.626,suit?.053:.057,.061,-.004,.62],[.653,.059,.064,-.003,.46]],y)
   const x=w*sin(a),q=cos(a),tendon=weight(abs(x)-.028-(y-.545)*.36,.008)
   return [V(x,y,shift+q*(z+(.0028*tendon+.0037*weight(x,.009)*(suit?.23:1))*weight(y-.568,.025))),shade-.095*weight(x,.041)*weight(y-.596,.036)+.042*tendon]
  }
  shell(p,hem,base,col,{n:124,m:48,shade:(a,y)=>.96+.028*sin(a*7+y*11)+.029*cos(19*a+6*sin(y*21+a))-.12*weight(y-hem,.007)})
  const chest=(a,y)=>{
   const g=p(a,y)
   const x=g.x,clavicle=weight(y-.493-.149*abs(x),.008)
   const hollow=weight(x,.015)*weight(y-.49,.017)
   const tendon=weight(abs(x)-.012-(y-.483)*.235,.008)
   const relax=ease((y-base)/.031)*ease((.545-y)/.024)
   const mid=1-sq(a/max(edge(y),.0001))
   g.z+=mid*relax*(-.009+.004*clavicle-.005*hollow+.003*tendon)
   if(y>.50){
    const target=V((suit?.056:.061)*sin(a),y,(.062+.31*(.545-y))*cos(a)-.009)
    g.lerp(target,ease((y-.50)/.044)*mid)
   }
   return [g,.985-(.149*(1-mid)+.13*hollow-.046*clavicle+.052*tendon)*ease((.545-y)/.025)-.05*weight(y-.544,.017)]
  }
  const open=(u,v,bare)=>{
   const y=lerp(base,.545,v),a=edge(y)
   const phi=lerp(a,TAU-a,u)
   const behindLapel=suit&&y>.486&&min(phi,TAU-phi)>.426
   return bare?chest(lerp(-a,a,u),y):[p(phi,y),.923+.048*cos(u*29+v),behindLapel?dye(B,1.22):undefined]
  }
  grid(124,59,(u,v)=>open(u,v,false),col)
  grid(41,104,(u,v,k,j)=>j<=59?open(u,j/59,true):core(lerp(-edge(.545),edge(.545),u),lerp(.545,.653,(j-59)/45)),skin,false,'skin')
  grid(86,45,(u,v)=>core(lerp(edge(.545),TAU-edge(.545),u),lerp(.545,.653,v)),skin,false,'skin')
  for(const d of sides){
   const seam=(v,r)=>{const y=lerp(base,.525,v);return p(d*edge(y),y,r)}
   cord(dye(col,suit?.82:1.36),.0021,span(62,t=>seam(t,.0008)),'cloth')
   cord(dye(col,suit?.96:1.92),.00085,span(62,t=>{const y=lerp(base,.491,t);return p(d*(edge(y)+.022),y,.0009)}),'cloth')
  }

  const rim=(a,t)=>{
   const f=cos(a),sn=sin(a)
   return V(sn*lerp(.086,.066,t),lerp(.498,.561,t)-.015*max(0,f),f*lerp(.098,.074,t)-.009)
  }
  const leaf=(d,u,v)=>{
   const low=V(lerp(suit?.036:.032,suit?.096:.109,u),lerp(.476,suit?.458:.443,u)-.002*sin(PI*u),lerp(.126,suit?.128:.109,u))
   const top=rim(.791+u*.497,1)
   const pt=low.lerp(top,v)
   pt.x=d*(pt.x+.0045*sin(PI*v)*sin(PI*u)-.0037*sin(PI*v)*(1-u))
   pt.z+=.006*sin(PI*u)+.021*sin(PI*v)+(suit?.013:0)*sin(PI*v)*ease(u/.456)
   return pt
  }
  grid(60,12,(u,v)=>[rim(lerp(1.28,TAU-1.28,u),v),.76+.19*v],col)
  const roll=(a,v)=>rim(a,1).lerp(rim(a,.983).add(V(-sin(a)*.014,-.006,-cos(a)*.015)),v)
  grid(65,4,(u,v)=>roll(lerp(1.01,TAU-1.01,u),v),dye(col,.87))
  for(const d of sides){
   grid(17,19,(u,v)=>{
    const pt=leaf(d,0,v)
    return pt.lerp(p(d*edge(.476+.069*v),.476+.069*v,-.003),u)
   },dye(col,.753))
   grid(12,25,(u,v)=>leaf(d,1,v).lerp(rim(d*1.284,v),u),dye(col,.917))
   grid(24,21,(u,v)=>[leaf(d,d>0?u:1-u,v),.86+.163*sin((v+.12)*PI)],col)
   const thread=dye(col,suit?.83:1.85)
   cord(dye(col,.68),.00166,span(33,u=>leaf(d,u,0)),'cloth')
   cord(dye(col,.69),.00151,span(33,v=>leaf(d,1,v)),'cloth')
   for(const k of [0,1])cord(thread,.00071,span(33,t=>leaf(d,k?.95:t,k?t:.049).add(V(0,0,.001))))
  }
 }
 if(is('traveller')){
  openCollar(B,false)
  panel(dye(B,1.1),[[hem,-.067,.065],[.386,-.078,.073]],.005)
  for(let j=0;j<4;j++){
   const y=.368-j*.092
   stud(0,y,.0062,0x484549,.009)
   for(const a of [-.008,.008])bead(B,p(a,y,.014),.001,.001,.0008,'trim')
   seam(dye(B,.5),.0019,[[0,y+.003],[0,y+.011]],.007)
  }
  shell(p,.044,.052,B,{n:66,m:2,off:-.001})
  for(const d of sides){
   seam(dye(B,.66),.00132,[[d*.079,.383],[d*.216,.456],[d*.26,.481]],.008)
   seam(dye(B,1.54),.00091,[[d*.092,.391],[d*.223,.456],[d*.274,.479]],.009)
   seam(dye(B,.55),.00141,[[d*2.43,.429],[d*2.59,.293],[d*2.67,.104]],.002)
  }
  panel(dye(B,1.16),[[.262,.328,.332],[.275,.11,.574],[.354,.106,.606]],.003,'cloth',.002)
  seam(dye(B,1.95),.00114,[[.124,.343],[.589,.343]],.007)
  for(const d of sides){
   seam(0x171619,.0015,[[d*.071,hem],[d*.074,.387],[d*.26,.495]],.007,'trim',17)
   seam(0x242225,.0018,[[d*1.28,hem],[d*1.12,.257],[d*1.277,.476]],.004,'trim',16)
   seam(dye(B,1.42),.0014,[[d*2.067,.438],[d*PI,.421]],.003,'trim',12)
  }
  seam(dye(B,1.56),.0012,[[.13,.348],[.16,.277],[.301,.266],[.555,.277],[.591,.348],[.13,.348]],.006)

   // Small childhood drawing on the pocket facing.
   const dino=[[-.18,.009],[-.131,.004],[-.084,.011],[-.047,.02],[.008,.018],[.083,.021],[.087,.027],[.046,.029],[.045,.034],[.089,.037],[.127,.031],[.142,.017],[.102,.004],[.061,.001],[.066,-.006],[.037,-.006],[.026,.001],[-.042,.001],[-.051,-.005],[-.08,-.005],[-.082,.001],[-.133,.002],[-.174,.006]]
   seam(0x514f50,.00109,dino.map(([a,y])=>[a+.319,y+.303]),.011,'trim',2)
   bead(0x514f50,p(.413,.335,.011),.0017,.0017,.0013,'trim')
 }
 if(is('director')){
  const opening=(y,d)=>.001+.418*ease((y-.157)/.321)+.331*ease((y-.49)/.055)+(d<0?.24:.946)*ease((.139-y)/.222)
  const fall=y=>.015+.005*ease((.094-y)/.148)
  grid(93,55,(u,v)=>{
   const cutaway=.035*weight(u-.007,.047)-.013*weight(u-.985,.05)
   const y=lerp(-.099+.018*sin(u*PI)+cutaway,.545-.029*weight(min(u,1-u),.087),v),a=lerp(opening(y,1),TAU-opening(y,-1),u)
   const pt=p(a,y,fall(y))
   pt.z+=.015*cos(a)*ease((.08-y)/.157)
   pt.x*=1-.041*ease((.026-y)/.132)
   return [pt,.942+.048*sin(9*a)]
  },B)
  openCollar(C,true)
  for(const d of sides){
   const rows=[[.137,.001,.024],[.241,.112,.348],[.368,.241,.633],[.439,.393,.763],[.444,.425,.629],[.465,.427,.722],[.51,.614,.888]]
   panel(dye(B,1.31),pair(d,rows),.029,'cloth',.004)
   seam(dye(B,1.78),.0015,rows.map(([y,a,q])=>[q*d,y]),.031)
   seam(dye(B,.66),.0013,[[d*.6,.319],[d*.565,.195],[d*.669,.087]],.016)
   panel(dye(B,1.32),pair(d,[[.025,.824,1.255],[.063,.726,1.214]]),.027,'cloth',.003)
   seam(dye(B,.69),.00158,[[d*.824,.025],[d*1.255,.025]],.03)
  }
  shell(p,.028,.072,0xca8ca7,{n:48,m:11,off:.006,a:-.546,b:.763,shade:(a,y)=>.982+.081*sin(539*y+sin(a*3))})
  for(let j=0;j<3;j++)seam(0xd8a8b9,.0013,[[-.446,.033+j*.01],[.667,.035+j*.01]],.007)
  seam(dye(B,1.72),.00133,[[PI,-.073],[PI,.151],[PI,.395],[PI,.521]],.017,'cloth',19)
  for(const d of sides){
   seam(dye(B,.68),.00123,[[d*2.32,-.076],[d*2.534,.127],[d*2.2,.414]],.017,'cloth',16)
   seam(dye(B,1.42),.00119,[[d*.014,.139],[d*.121,.235],[d*.27,.386],[d*.451,.449]],.031)
  }
  stud(0,.132,.0094,steel,.018)
  for(let j=0;j<3;j++){
   const neckPoint=(v)=>{
    const a=lerp(-1.326,1.326,v),y=.555-j*.005-(.028+.0032*j)*sin(v*PI)
    return V((.063+j*.0026)*sin(a),y,(.079+.009*j)*cos(a)-.008)
   }
   cord(0xc1ab90,.0011,span(40,neckPoint))
   for(const [n,pt] of span(27+j*2,neckPoint).entries()){
    const r=.0039+.00012*sin(n*4)
    bead(n%4?0xeee0cc:0xf7ebd8,pt,r,r,r,'trim',10)
    bead(0xfffefa,pt.clone().add(V(-.001,.0019,.0029)),.00095,.00081,.0008,'trim',6)
   }
  }
  cord(brass,.001,[V(0,.516,.089),V(0,.49,.106),V(0,.475,.112)],'metal')
  for(let j=0;j<4;j++)bead(ivory,V(0,.51-.008*j,.094+.005*j),.0018,.0018,.0017,'trim')
  bead(ivory,V(0,.474,.112),.0044,.006,.004,'trim')
 }
 if(is('linen')){
  const rows=[[.204,-.196,-.192],[.334,-.086,.203],[.465,-.352,.398],[.494,-.43,.43]]
  panel(C,rows,.009,'cloth')
  for(let j=-7;j<=7;j++){
   const a=.0125*j,points=[]
   for(let k=0;k<57;k++){
    const y=lerp(.204,.494,k/56)
    let h=1;while(y>rows[h][0])h++
    const f=(y-rows[h-1][0])/(rows[h][0]-rows[h-1][0])
    const left=lerp(rows[h-1][1],rows[h][1],f),right=lerp(rows[h-1][2],rows[h][2],f)
    const yaw=Math.asin(clamp(abs(a)/p(PI/2,y,.01).x))*Math.sign(a)
    if(yaw>left&&yaw<right&&(y<.386||abs(yaw)>.012+(y-.397)*2.93))points.push(p(yaw,y,.0101))
   }
   cord(0x555255,.00115,points)
  }
  seam(0x27262d,.0032,[[-.212,.2],[.225,.334],[.439,.468]],.012)
  Vneck([[.397,0],[.469,.172],[.55,.604]],.014)
  collar(C,'cloth',.852,.421)
  chain(-.325,.325,.497,.059)
  stud(-.004,.381,.0043,steel,.014)
  band(B,hem,.014,.001,'cloth')
 }
 if(is('daisy')){
  const body=Vneck([])
  const gather=(a,y,off=0)=>{
   const v=clamp((.236-y)/.414),r=(.007+.007*(1-v))*sin(20*a+sin(a*3+v))+.003*sin(39*a+2*v)
   return V(sin(a)*(.157+.091*v+r+off),y+.005*cos(5*a)*v,cos(a)*(.136+.107*v+r+off))
  }
  shell(gather,-.176,.236,B,{n:144,m:17,kind:'print',shade:(a,y,v)=>.94+.094*sin(20*a)-.11*v})
  cord(dye(B,.9),.0017,span(144,t=>gather(TAU*t,-.17,.001)))
  shell(p,.219,a=>.399+.016*sin(a)**2,B,{n:96,m:18,off:(a,y)=>.013+.002*sin(a*46+y*23),kind:'print'})
  shell(p,.22,.236,dye(B,.92),{n:92,m:2,off:.018})
  shell(p,.393,a=>.414+.004*sin(a*31),B,{n:150,m:5,off:(a,y)=>.015+.005*sin(a*36)})
  for(const d of sides){
   const strap=(u,v)=>{
    // Each point is fitted to the shoulder section directly beneath the
    // seam. The ruffled selvage can lift while the centre stays supported.
    const q=v*PI,dy=sin(q),dz=cos(q),k=abs(u-.5)*2
    const ruffle=(.5+.5*cos(29*q+.7*d))*k*k
    const x=.105+.046*(u-.5)+.006*dy+.0016*ruffle
    let l=0,h=.177
    for(let j=0;j<12;j++){
     const r=(l+h)*.5,y=.399+r*dy,z=-.009+r*dz
     const [w,front,back,mid]=spline(body,y)
     if(sq(x/w)+sq((z-mid)/(z>mid?front:back))<1)l=r
     else h=r
    }
    const r=h+.0019+.0026*k*k+.0047*ruffle+.0029*weight(.399+h*dy-.497,.013)+.0027*weight(dy-.57,.18)
    const pt=V(d*x,.399+r*dy,-.009+r*dz)
    const topY=.399+.097*dy
    const seam=p(Math.asin(x/.19)+(v>.5?PI-2*Math.asin(x/.19):0),topY,.016)
    seam.x=d*x
    if(v>.5)seam.z=min(seam.z,-.096)
    return pt.lerp(seam,1-ease(dy/.64))
   }
   grid(18,156,(u,v)=>[strap(u,v),.90+.084*cos(v*PI*28)],B,false,'print')
   for(const u of [.26,.56])cord(dye(B,.81),.00137,span(83,t=>strap(u,t)))
   for(const u of [.02,.98])cord(dye(B,1.08),.00089,span(135,t=>strap(u,t)),'cloth')
   cord(B,.00264,span(32,t=>V(.042*d*sin(PI*t),.226+.012*sin(TAU*t),.157+.004*sin(PI*t))))
   cord(dye(B,.87),.00212,span(17,t=>V(d*(.013*t+.007*sin(5*t)),.226-(d<0?.146:.103)*t,.158+.029*t)))
  }
  bead(B,V(0,.226,.159),.008,.006,.007,'cloth')
 }
 if(is('plaid')){
  shell(p,.181,.294,C,{off:.009,n:63,m:11})
  for(const d of sides){
   const rows=[[.293,0,1.66],[.341,.112,1.21],[.444,.347,.886],[.511,.581,1.14]]
   panel(C,pair(d,rows),.009,'cloth',.003,21)
   seam(black,.0033,rows.map(([y,a,q])=>[d*a,y]),.013)
   seam(black,.0033,rows.map(([y,a,q])=>[d*q,y]),.013)
  }
  for(const y of [.207,.267,.321])stud(.023,y,.0063,steel,.017)
  shoulderStand(0xffffff,'print')
  Vneck([[.347,0],[.468,.241],[.55,.582]],.005)
  collar(0xffffff,'print',.65,.457)
  pendant(true)
  const belt=(d,y)=>y+.019*sin(d)
  for(const [j,y] of [.089,.014].entries()){
   const f=d=>belt(j?d:-d,y)
   shell(p,d=>f(d)-.021,d=>f(d)+.021,black,{off:.011,kind:'trim',n:76,m:7})
   const q=j?-.49:.04
   seam(steel,.0028,[[q-.163,f(q)-.021],[q-.163,f(q)+.021],[q+.169,f(q)+.021],[q+.169,f(q)-.021],[q-.163,f(q)-.021]],.017,'metal')
   for(let k=0;k<50;k++){
    const a=k*TAU/50-PI
    if(abs(q-a)<.197)continue
    for(const z of [-.009,.009])bead(j?steel:0x77777b,p(a,f(a)+z,.014),.0042,.0042,.0042,'metal',5)
   }
  }
 }
 if(is('check')){
  const rib=(a,v)=>p(a,lerp(.484,.505,v)+.004*max(0,cos(a))**4,.0009+.0013*sin(PI*v))
  grid(128,9,(u,v)=>[rib(u*TAU,v),.94+.046*sin(u*TAU*57)],C,true)
  for(const v of [.04,.97])cord(dye(C,.81),.00119,span(108,t=>rib(t*TAU,v)),'cloth')
  const edge=y=>.211+.064*ease((.118-y)/.239)+.459*ease((y-.415)/.115)
  const drape=y=>.012+.019*weight(y-.203,.172)+.013*ease(-y*9)
  grid(136,74,(u,v)=>{
   const y=lerp(-.097-.026*sin(u*PI),.541,v)
   const a=lerp(edge(y),TAU-edge(y),u)
   const pt=p(a,y,drape(y)+.004*sin(14*a+y*7))
   pt.z+=.031*max(0,cos(a))*ease(-y*9)
   const contact=weight(abs(pt.x)-.082,.057)*weight(y-.45,.027)*ease(pt.z/.091)
   const hang=weight(abs(pt.x)-.131+.072*(y-.31)+.008*cos(a*3+y*16),.016)*weight(y-.329,.14)
   return [pt,.948-.44*contact-.194*hang+.064*sin(14*a)-.24*weight(abs(sin(a))-.83,.078)*weight(y-.36,.127)]
  },0xffffff,false,'print')
  for(const d of sides){
   cord(0x4d463e,.0032,span(42,t=>{const y=lerp(-.097,.538,t);const pt=p(edge(y)*d,y,drape(y)+.004);pt.z+=.031*cos(edge(y))*ease(-y*9);return pt}))
  }
  for(let k=0;k<6;k++){
   const y=.427-.092*k
   stud(-edge(y)-.087,y,.0064,ivory,drape(y)+.007+.031*ease(-y*9))
  }
  seam(0x373632,.00147,[[.491,.343],[.504,.238],[.619,.222],[1.093,.234],[1.036,.348],[.491,.343]],.042)
  collar(0xffffff,'print',.723,.447)
 }
 function shoulderStand(fabric,kind='cloth'){
  // The shirt stand connects into the shoulder beneath the collar roll.
  grid(87,31,(u,v)=>{
   const angle=.506+.718*ease((v-.434)/.566)
   const a=lerp(angle,TAU-angle,u)
   const bottom=p(a,.465,.005)
   const top=V(.069*sin(a),.544,.076*cos(a)-.006)
   const pt=bottom.lerp(top,v)
   pt.z+=.006*sin(PI*v)*cos(a)
   return [pt,.836-.168*v]
  },fabric,false,kind)
 }
 if(is('rugby')){
  for(const d of sides){
   grid(18,31,(u,v)=>{
    const a=d*lerp(.15,1.43,u)
    const y=lerp(.431,helpers.neckCut(a),v)
    const low=helpers.topPattern(a,y,-.001)
    const high=V(d*lerp(.039,.072,u),.476+.046*u,.097-.079*u)
    return [low.lerp(high,ease((v-.6)/.4)*(1-ease((u-.55)/.45))),.952-.197*v]
   },B)
  }
  for(let h=hem;h<.51;h+=.161)shell(p,h,min(.494,h+.081),C,{n:112,m:13,off:.0027})
  // V-shaped overlap. Nothing behind the opening projects through the shirt.
  panel(white,[[.383,-.012,.012],[.448,-.173,.18],[.468,-.182,.184],[.481,-.24,.235],[.49,-.24,.051]],.014)
  seam(0xc5bcb1,.00085,[[-.018,.385],[-.024,.45],[-.041,.467]],.015)
  stud(.019,.441,.0048,0xf3ede5,.016)
  Vneck([[.424,0],[.469,.046],[.536,.41],[.548,.565]],.005)
  collar(white,'cloth',.691,.432)
  // Two chains follow the belt line at different depths.
  chain(.565,1.86,.033,.168)
  chain(.562,1.86,.036,.117)
  const anchor=p(.566,.029,.016)
  cord(steel,.0023,[anchor,anchor.clone().add(V(0,-.189,.04))],'metal')
  for(const [k,r] of [.03,.018].entries()){
   const center=anchor.clone().add(V(0,-.131-.055*k,.043))
   grid(10,2,(u,v,j)=>center.clone().add(V(sin(u*TAU),cos(u*TAU),.15).multiplyScalar((j%2?.46:1)*r*v)),k?steel:0x8997ad,true,'metal')
  }
 }
 if(is('lemon')){
  Vneck([[.193,0],[.309,.157],[.452,.23],[.55,.65]],.008)
  const gap=y=>.336*ease((y-.075)/.151)+.846*ease((y-.41)/.154)
  grid(79,41,(u,v)=>{
   const y=lerp(.009,.549,v),a=lerp(gap(y),TAU-gap(y),u)
   return [p(a,y,.014+.017*ease((y-.471)/.074)),.95+.052*cos(16*a)]
  },B)
  shoulderStand(C)
  collar(C,'cloth',.524,.451)
  shell(p,.522,.567,B,{a:1.19,b:TAU-1.19,n:44,m:10,off:.039})
  band(dye(B,.91),.006,.043,.018)
  for(const d of sides){
   cord(dye(B,.81),.0042,span(51,t=>{const y=lerp(.015,.549,t);return p(gap(y)*d,y,.018+.017*ease((y-.471)/.074))}))
   for(const k of [-1,0,1]){
    const a=d*1.57+k*.164
    seam(black,.0045,[[a,.485],[a,.517],[a,.535]],.033)
   }
   seam(dye(B,.65),.0027,[[d*.706,.067],[d*1.06,.162]],.018)
  }
  for(let k=0;k<4;k++)stud(-.239,.196+.073*k,.005,white,.011)
  stud(0,.096,.007,brass,.021)
  pendant(false)
 }
}

// Optional fittings share the daily outfit's collarbone, but each outer
// layer has its own armholes, waist and pattern. Artwork is stitched to the
// curved front, so that no labels or 2D cards hang in camera space.
function secondLook(c,s,b,p,helpers){
 const {is,hem}=s,{base:B,trim:C}=c
 const {seam,panel,band,stud,zip}=helpers
 const {grid,shell,cord,bead}=b
 const milk=0xf9f6ef,ink=0x211d2b
 const rib=(start,h,col,off=.006)=>{
  shell(p,start,start+h,col,{n:236,m:6,off:(a,y)=>off+.00091*cos(108*a),
   shade:(a,y,v)=>.953+.041*cos(108*a)-.09*sq(2*v-1)})
 }
 const ellipse=(col,a,y,rx,ry,off=.01,roll=0)=>{
  grid(24,5,(u,v)=>{
   const x=v*rx*sin(u*TAU),h=v*ry*cos(u*TAU)
   return p(a+(x*cos(roll)-h*sin(roll))/.2,y+h*cos(roll)+x*sin(roll),off)
  },col,true)
 }
 const crew=(col,w=.013,off=.005)=>{
  shell(p,.545-w,.545,col,{off,n:156,m:6,shade:(a,y,v)=>.968-.063*cos(61*a)-.11*sq(2*v-1)})
  cord(dye(col,.78),.0011,span(96,t=>p(TAU*t,.545-w,off+.001)))
  cord(dye(col,1.05),.0019,span(96,t=>p(TAU*t,.545,off*.38)))
 }
 for(const d of sides)seam(dye(B,.69),.0014,[[d*1.54,hem+.018],[d*1.42,.28],[d*1.51,.478]],.0023,'cloth',20)
 function collar(color,kind){
  const data=[
   [0,0,.561,-.083,0,.514,-.103],
   [.26,.064,.56,-.041,.088,.519,-.068],
   [.43,.077,.555,-.007,.108,.516,.002],
   [.66,.068,.549,.041,.114,.489,.069],
   [.81,.044,.532,.062,.093,.462,.094],
   [1,.003,.501,.076,.058,.439,.124]]
  for(const d of sides){
   const pt=(u,v,r=0)=>{
    const [x,y,z,X,Y,Z]=spline(data,v)
    return V(d*(lerp(x,X,u)+.006*sin(u*PI)),lerp(y,Y,u)+.0042*sin(u*PI),lerp(z,Z,u)+r+.007*sin(u*PI)*v)
   }
   grid(16,39,(u,v)=>[pt(u,d>0?1-v:v),.97+.07*sin(PI*u)],color,false,kind)
   cord(dye(color,kind==='print'?.225:.792),.0012,span(48,t=>pt(1,t)),'cloth')
   cord(dye(color,kind==='print'?.252:.826),.00118,span(20,t=>pt(t,1)),'cloth')
  }
 }
 if(is('rose')){
  const pink=0xe8b6b9
  panel(dye(B,1.03),[[hem,-.081,.08],[.337,-.062,.065],[.482,-.109,.107]],.0038)
  for(let j=0;j<5;j++){
   const y=.473-j*.075
   stud(.004,y,.0067,pink,.008)
   bead(0xffecda,p(-.006,y+.002,.013),.0015,.0011,.0008,'trim')
  }
  for(const d of sides){
   const petal=(u,v)=>{
    const theta=u*PI*.876
    const x=.066-.062*cos(theta),outer=.511-.064*sin(theta)**.82
    const h=lerp(outer,.545,v)
    return p(d*lerp(x/.175,.009+u*1.39,v),h,.014+.0036*sin(v*PI))
   }
   grid(28,14,(u,v)=>petal(d>0?u:1-u,v),dye(B,1.07))
   for(const v of [0,.055])cord(v?milk:pink,.00125,span(33,t=>petal(t,v)),'cloth')
   seam(pink,.00093,[[d*.081,.139],[d*.062,.329],[d*.103,.454]],.004)
  }
  return
 }
 if(is('stripe','hoodie')){
  // Doubled hood. Gather the capacity at the nape and roll its edge.
  const lined=is('stripe'),low=lined?.05:-.049
  const hood=(u,v)=>{
   const a=lerp(.836,TAU-.836,u),depth=sin(u*PI)**1.44
   const r=.122+.052*sin(v*PI)+.009*v+.0036*sin(a*9+v*5)
   const fold=.0128*sin(3*PI*v+3*u)*depth
   const face=ease((abs(u-.5)-.332)/.168)
   const outer=V((r+fold)*sin(a),.478+.071*v+(.022*v-(lined?.14:.132)*(1-v))*depth+.005*cos(5*a)-.032*face,
     (r+fold)*cos(a)-.006-.062*depth+.037*face)
   const edge=p((u<.5?1:-1)*((lined?.554:.398)+.29*v),.458+.075*v,.027-.014*v)
   edge.x+=Math.sign(edge.x)*.019*ease((v-.61)/.39)
   edge.y-=.011*v
   if(!lined)edge.set((u<.5?1:-1)*(.078+.015*v+.011*sin(PI*v)),.432+.087*v,.121-.055*v+.005*sin(PI*v))
   return outer.lerp(edge,face*.93)
  }
  grid(96,24,(u,v)=>[hood(u,v),.91+.066*sin(7*v+u*34)],B)
  cord(dye(B,.86),.0054,span(92,u=>hood(u,1)),'cloth',7)
  cord(dye(B,.81),.0017,span(48,v=>hood(.5,v)),'cloth')
  for(const d of sides){
   const end=d>0?0:1
   cord(dye(B,.89),.0032,span(29,v=>hood(end,v)),'cloth')
   cord(dye(B,1.15),.0014,span(32,t=>hood(end?1-.013:.013,t)),'cloth')
  }
  if(lined){
   for(const at of [.263,.475,.695]){
    grid(8,27,(u,v)=>hood(at+u*(at===.475?.039:.063),v).multiply(V(1.013,1,1.013)),C)
   }
   collar(0xffffff,'cloth')
   panel(0x8b3c53,[[.317,-.043,.042],[.383,-.13,.13],[.479,-.093,.092]],.009,'cloth',.005)
   panel(0x9f5262,[[.462,-.069,.069],[.498,-.164,.164],[.539,-.195,.191]],.019,'cloth',.012)
   bead(milk,p(0,.538,.017),.0072,.0072,.0024,'trim')
   seam(0x713445,.0028,[[.009,.426],[.014,.448],[-.01,.47]],.017,'cloth',6)
   seam(0xd0cfc9,.00108,[[0,hem],[0,low]],.004)
  }else{
   band(milk,hem,.032,.004,'cloth')
   panel(milk,[[.423,-.078,.08],[.483,-.294,.294],[.545,-.842,.842]],.004)
  }
  const top=lined?.346:.443
  const opening=y=>{
   if(lined)return .028+.755*ease((y-top)/(.562-top))
   const t=ease((y-top)/.104)
   return Math.asin(min(.92,(.006+.069*t)/p(PI/2,y,.012).x))
  }
  const outer=(u,y,off=0)=>{
   const a=lerp(opening(y),TAU-opening(y),u)
   const q=.012+.011*weight(y-.134,.131)
   return p(a,y,q+off)
  }
  const swatches=lined?[[low,.129,B],[.129,.161,C],[.161,.227,B],[.227,.259,C],[.259,.325,B],[.325,.357,C],[.357,.423,B],[.423,.455,C],[.455,.539,B]]:[[low,.532,B]]
  for(const [lo,hi,col] of swatches){
   grid(118,Math.ceil((hi-lo)/.0065),(u,v)=>{
    const y=lerp(lo,hi,v),q=outer(u,y)
    const edge=min(u,1-u)
    const lapel=.198*weight(edge,.016)+.126*weight(y-low-.064,.009)
    const patch=lined?.17*weight(q.x,.074)*weight(y-.316-q.x*.21,.023):0
    return [q,.978-lapel-patch+.028*sin(u*TAU*13)]
   },col)
  }
  rib(low,.064,dye(B,.94),.025)
  for(const d of sides){
   const edge=y=>outer(d>0?0:1,y,.006)
   cord(dye(B,.72),.0054,span(65,t=>edge(lerp(low,.526,t))),'cloth')
   cord(lined?0xc8b095:0xb5826e,.00176,span(63,t=>edge(lerp(low,top,t))),'metal')
   for(let j=0;j<75;j++){
    const y=lerp(low,top,j/75),q=edge(y)
    q.z+=.002
    cord(lined?0xbb9c6d:0xb2a19a,.00092,[q,q.clone().add(V(-.0047*d,.0009,.0019))],'metal',4)
   }
   // Attach eyelets to the rolled hood itself. A body-space offset
   // alone can leave a disconnected drawstring on a side view.
   const start=hood(d>0?.009:.991,lined?.592:.763)
   start.z+=.002
   bead(lined?brass:0x87452f,start,.0071,.0071,.004)
   const end=lined?.421:d>0?.252:.298
   const lace=span(31,t=>{
    const y=lerp(start.y,end,t)
    const loose=p(d*((lined?.671:.518)-(lined?.249:.304)*ease(t*2)+.014*sin(8*t)),y,.03+.004*ease(t*2))
    return V(start.x,y,start.z+.003).lerp(loose,ease(t*3.2))
   })
   cord(dye(B,.94),.0036,[start,...lace],'cloth',6)
   bead(dye(B,.73),lace.at(-1),.0052,.0081,.006,'trim')
  }
  bead(steel,p(0,top,.024),.006,.011,.004)
  if(lined){
   ellipse(0x407748,.58,.397,.049,.024,.031,-.26)
   ellipse(0x579359,.58,.397,.045,.022,.033,-.26)
   const brooch=(u,v)=>{
    const x=(.037+.038*v)*cos(TAU*u),y=(.016+.014*v)*sin(TAU*u)+x*.241
    return p(x/.2,.327+y,.035+.008*sin(v*PI))
   }
   grid(52,9,(u,v)=>brooch(u,v),0xe1989a,true,'trim')
   for(let j=-3;j<=3;j++)seam(0x805f4d,.00192,[[j*.038-.022,.303],[j*.038+.018,.353]],.034,'metal')
   cord(0xf2c1ba,.00167,span(52,u=>brooch(u,.831)))
  }else{
   // A separate screen print on each side keeps the zipper clear.
   for(const d of sides){
    grid(36,69,(u,v)=>{
     const angle=Math.asin(d*(.054+.87*(d>0?u:1-u)))
     const y=lerp(.078,.392,v)
     const k=lerp(.518,.996,d>0?u:1-u)
     return [p(angle,y,.0142+.011*weight(y-.134,.131)),1.012,undefined,[d>0?k:1-k,v]]
    },0xffffff,false,'letter')
   }
  }
  return
 }
 if(is('vest')){
  crew(dye(C,.942),.019)
  // Cut the V in the garment's vertical plane. Interpolating the
  // angle instead folds the rib back on itself where the neck narrows.
  const cutCache=new Map()
  function vline(a){
   if(abs(a)>1.23)return .542
   if(cutCache.has(a))return cutCache.get(a)
   let lo=.413,hi=.542
   for(let j=0;j<13;j++){
    const y=(lo+hi)/2,q=edge(a,y)
    if(q.y<.413+1.25*abs(q.x))lo=y
    else hi=y
   }
   cutCache.set(a,hi)
   return hi
  }
  const edge=(a,h,off=0)=>{
   const m=weight(abs(a)-1.009,.36)*weight(h-.463,.08)
   const pt=p(a,h,.014+.009*weight(h-.18,.12)+.009*m+off)
   pt.y+=.008*m;pt.z+=cos(a)*.019*m
   return pt
  }
  const ribScale=a=>1-.84*ease((abs(a)-.43)/.58)
  const opening=a=>vline(a)-.207*weight(abs(a)-1.57,.302)
  shell(edge,.032,opening,B,{n:180,m:65,shade:(a,y)=>.95+.047*sin(a*19+4*y)})
  rib(.03,.046,dye(B,.942),.022)
  shell(edge,a=>opening(a)-.022*ribScale(a),opening,dye(B,.935),{n:182,m:6,off:.004,shade:(a,y,v)=>.954+.036*sin(144*a)-.131*sq(v*2-1)})
  for(let j=0;j<157;j++){
   const a=TAU*j/157-PI
   const high=opening(a)
   cord(dye(B,j%3===1?.89:.725),.00083,span(6,t=>edge(a,high+(-.019+.016*t)*ribScale(a),.0051)),'cloth',4)
  }
  for(const y of [-.003,-.019])cord(dye(B,.864),.0011,span(165,t=>edge(lerp(-PI,PI,t),opening(lerp(-PI,PI,t))+y*ribScale(lerp(-PI,PI,t)),.0045)))
  cord(dye(C,.867),.00111,span(89,t=>p(t*TAU,hem+.012,.0016)))
  return
 }
 if(is('stars')){
  for(let j=0;j<5;j++)shell(p,hem+.0173*j,hem+.0173*j+.008,0xfaf8e1,{off:.003,n:80,m:2})
  shell(p,-.044,.538,B,{off:(a,y)=>.013+.026*weight(y+.047,.043)*max(0,-cos(a)),n:100,m:65})
  shell(p,-.046,-.001,dye(B,.93),{n:236,m:8,off:(a,y)=>.019+.026*weight(y+.047,.043)*max(0,-cos(a))+.00091*cos(108*a),
   shade:(a,y,v)=>.953+.041*cos(108*a)-.09*sq(2*v-1)})
  crew(0xdfdf93,.013,.018)
  // Jacquard follows the front drape. Its ivory, cyan and scarlet
  // stitches use a chart counted from Cheng Xi's studio sweater.
  grid(63,81,(u,v)=>{
   const a=Math.asin((u-.5)*1.89),y=lerp(.003,.512,v)
   return [p(a,y,.0154),1.024+.027*cos(a*7),undefined,[u,v]]
  },0xffffff,false,'stars')
  return
 }
 if(is('studs')){
  const red=dye(B,.894)
  rib(.025,.041,red,.012)
  panel(0xffffff,[[.359,-.033,.039],[.46,-.256,.246],[.521,-.626,.624]],.009,'print')
  panel(ink,[[.4,-.004,.005],[.545,-.524,.526]],.012)
  collar(0xffffff,'print')
  helpers.chain(-.24,.24,.515,.049)
  const stand=(a,y,r=0)=>{
   const v=clamp((y-.49)/.089),rad=.141-.018*sin(v*PI)+.003*sin(7*a)
   return V(sin(a)*(rad+r),y-.015*max(0,cos(a))**2+.004*sin(a*3),cos(a)*(rad*.878+r)-.009)
  }
  shell(stand,.478,.579,B,{a:.631,b:TAU-.631,n:84,m:21,shade:(a,y,v)=>.93+.07*sin(a*4)-.18*sq(2*v-1)})
  cord(red,.0022,span(88,t=>stand(lerp(.631,TAU-.631,t),.579)))
  for(const d of sides){
   const track=span(39,t=>{
    const y=lerp(.35,.582,t)
    return p(d*(.015+.767*t*t),y,.016+.041*ease((y-.473)/.085))
      .lerp(stand(d*.631,y,.004),ease((y-.46)/.057))
   })
   grid(12,30,(u,v)=>{
    const t=lerp(.49,.993,v)*39,k=Math.floor(t)
    const onZipper=track[k].clone().lerp(track[k+1],t-k)
    const base=stand(d*(.631+.397*u),lerp(.478,.577,v))
    return [onZipper.lerp(base,u),.73+.247*sin(u*PI)]
   },B)
   cord(C,.0077,track,'cloth')
   cord(steel,.0016,track.map(pt=>pt.clone().add(V(-d*.002,0,.007))),'metal')
   seam(dye(B,.718),.00136,[[d*.718,.067],[d*.791,.175],[d*1.392,.316]],.004)
  }
  bead(C,p(0,.338,.019),.007,.016,.005,'trim')
  for(const [a,y,w,h,name] of [[.54,.358,.47,.083,'shield'],[.55,.125,.56,.112,'move'],[-.98,.122,.34,.079,'wing'],[2.36,.104,.41,.091,'pose']]){
   grid(19,22,(u,v)=>[p(a+w*(u-.5),y+h*(v-.5),.005),1.02,undefined,[u,v]],0xffffff,false,name)
  }
  // Check shirt tied round the hips, with two hanging cuffs at the front.
  shell(p,a=>.022-.169*ease((abs(a)-.42)/2),.029,0xffffff,{kind:'print',off:(a,y)=>.003+.032*ease((.018-y)/.15),n:95,m:27})
  for(const d of sides){
   grid(27,32,(u,v)=>{
    const width=(u-.5)*(.109-.048*v)
    return V(width+d*(.043+.043*(1-v)**2),.021-(1-v)*(.213+d*.033),.206-.036*v+.012*sin(8*u+4*v)+.04*(1-v))
   },0xffffff,false,'print')
   bead(0xffffff,V(d*.029,.013,.184),.034,.021,.021,'print',12)
  }
 }
}
