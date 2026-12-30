// Local acoustic scene, metres in the same frame as layout.js. The game
// clock controls water and ice. Sound generation runs on the audio clock,
// including when the CPU renderer is holding a still frame.
import {clamp, mix, rx, sheltered, smooth, waterBase} from './layout.js'

import {actor,footing} from './score.js'
import {safeCamera} from './collision.js'
import {Vector3} from './three.js'

const {abs,min,max,sin,hypot,exp,PI}=Math
const rate=18000, circle=2*PI
const runoff=[[-98,-25,8.7],[-107,-13,7.72],[-108,1,6.28],[-101,16,4.7],[-94.21,28.4,4]]

// Share short, uncorrelated sections of the same two noise fields between
// filters. Their sources run at different speeds and slip past one another.
function materials(context){
 let seed=43169
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const noise=()=>2*rand()-1
 function make(seconds,fill){
  const buffer=context.createBuffer(1,Math.ceil(seconds*rate),rate)
  const a=buffer.getChannelData(0)
  fill(a)
  for(let i=0;i<190;i++){
   a[i]*=i/190
   a[a.length-1-i]*=i/190
  }
  return buffer
 }
 const air=make(8.37,a=>{
  let low=0,mid=0,high=0,volume=.56,target=.56
  for(let i=0;i<a.length;i++){
   if(i%11319===0)target=.3+.69*rand()
   volume+=(target-volume)*.00016
   const n=noise()
   low+=(n-low)*.011;mid+=(n-mid)*.093;high+=(n-high)*.46
   a[i]=volume*(2.35*low+.72*mid+.24*high+.09*n)
  }
 })
 const spray=make(6.53,a=>{
  let swell=.58,target=.58
  for(let i=0;i<a.length;i++){
   if(i%3373===0)target=.38+.52*rand()
   swell+=(target-swell)*.0015
   a[i]=noise()*swell*.62
  }
 })
 // Random impacts: a damped upward pitch bend from the collapsing air
 // pocket, then the much shorter unvoiced splash of the droplet.
 const drops=make(7.83,a=>{
  for(let k=0;k<283;k++){
   const start=Math.floor(rand()*(a.length-3100)),size=rand()**3
   const omega=circle*(430+3010*rand()**2)/rate,decay=.004+size*.014
   const length=rate*decay,damping=exp(-1/length)
   let decayGain=1
   for(let j=0;j<length*5;j++){
    const u=j/length,envelope=min(1,u*7)*decayGain
    decayGain*=damping
    a[start+j]+=(.07+.48*size)*envelope*(.69*noise()+.31*sin(omega*j*(1+.11*u)))
   }
  }
 })
 // Nearby foliage moves in uneven clusters, with crisp individual edges.
 const brush=make(8.71,a=>{
  for(let k=0;k<39;k++){
   const base=rand()*(a.length-rate),strength=rand()
   for(let i=0;i<21;i++){
    const start=Math.floor(base+rand()*rate*.61),n=165+rand()*1335
    let grain=0
    for(let j=0;j<n;j++){
     const hiss=noise();grain+=(hiss-grain)*.23
     const u=j/n
     a[start+j]+=(hiss-grain)*4.77*strength*(u*(1-u))**2
    }
   }
  }
 })
 // Isolated, breathy woodland calls. Random bends and unequal durations
 // prevent any fixed interval or rhythmic pattern from developing.
 const calls=make(19.73,a=>{
  for(const at of [1.08,4.37,10.88,16.16]){
   const f=1730+rand()*840,count=1+Math.floor(3*rand())
   let start=Math.floor(rate*at)
   for(let k=0;k<count;k++){
    const n=Math.floor(rate*(.06+.145*rand())),bend=rand()-.46
    let phase=0
    for(let j=0;j<n;j++){
     const u=j/n,hump=sin(PI*u)
     phase+=circle*(f+813*bend*hump-377*u*u+43*sin(u*15)+48*noise())/rate
     a[start+j]=.46*(sin(phase)+.093*sin(phase*2)+.085*noise())*hump*hump
    }
    start+=n+Math.floor(rate*(.047+.18*rand()))
   }
  }
 })
 return {air,spray,drops,brush,calls}
}

// Nearest reach of a curved stream, including camera height. The upstream
// terrace sits 6.45 m above the basin. The flood reaches into the east cove.
// Mean surface follows the rendered channel, including the east cove
// surge and the calmer landing. Short wind ripples do not flicker the
// underwater filter on/off when the listener is at the water line.
function surfaceY(x,z,h){
 const surge=smooth(7.2,2,hypot(x-44,z-56))*smooth(1.42,2.18,h)
 const lee=smooth(3.4,1.35,hypot(x-33.25,z-51.43))*smooth(1.46,2.16,h)
 return waterBase(z)+h*mix(.3,1,smooth(-12,-9,z))+.54*surge-.054*lee
}
function wetted(x,z,y,sample){
 if(sample)return sample(x,z,y)
 const mid=rx(z),main=10.1+5.2*smooth(-31,-17,z)
 const edge=mid+main+16.4*smooth(19,7,abs(z-56))
 const east=mix(min(edge,12.85),edge,smooth(22,30,z))
 const west=main-2.42*smooth(-30,-20,z)*smooth(0,-9,z)
 return abs(z)<143&&x>mid-west&&x<east&&y-footing(x,z,0,false,false)>.02
}
const campFilm=(x,z,s)=>s===1&&hypot(x+88,z-101)<4.05
function waterSource(x,y,z,h){
 let best=Infinity,source
 for(let i=-28;i<=28;i+=2){
  const b=clamp(z+i,-144,144),c=rx(b)
  const basin=smooth(-12,-9,b)
  const shore=4.7+1.22*h+(b>23?min(8,3.7*h)*smooth(19,7,abs(b-56)):0)
  const a=c+clamp(x-c,-shore,shore)
  const d=hypot(x-a,z-b,y-waterBase(b)-h*mix(.3,1,basin))
  if(d<best){best=d;source=[a,b,d]}
 }
 return source
}
function washSource(x,y,z){
 let best=Infinity,source
 for(let j=1;j<runoff.length;j++){
  const [a,b,h]=runoff[j-1],[c,d,k]=runoff[j],u=c-a,v=d-b
  const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v))
  const distance=hypot(x-a-t*u,z-b-t*v,y-mix(h,k,t))
  if(distance<best){best=distance;source=[a+t*u,b+t*v,best]}
 }
 return source
}

// Stereo impulse responses from early path delays plus a diffused tail.
// Build them only after the user's first sound gesture, at the device rate.
function impulse(ctx,room){
 const sr=ctx.sampleRate,duration=room?.57:1.65
 const ir=ctx.createBuffer(2,Math.ceil(sr*duration),sr)
 let seed=875
 for(let ch=0;ch<2;ch++){
  const a=ir.getChannelData(ch)
  const paths=room?[3.6,5.8,9,15,23,38]:[20,39,72,111,164,231]
  paths.forEach((delay,i)=>a[Math.round((delay*(1+ch*.043))*sr*.001)]=(.63/(1+i*.37))*(i%2?1:-1))
  let lp=0
  for(let j=Math.round(sr*(room?.012:.042));j<a.length;j++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   lp+=((seed/2147483648-1)-lp)*(room?.46:.21)
   a[j]+=lp*(room?.093:.052)*exp(-6.6*j/a.length)
  }
 }
 return ir
}
const reach=(d,r)=>1/(1+(d/r)**2)
const altars=[[-55,9.19,-34.57],[44,2.19,56.43],[57,6.19,-29.57]]
const tower=[44,39,-59.63]
function soundscape(ctx,report){
 const bank=materials(ctx),sources=[],voices=new Set(),echoes=[impulse(ctx,false),impulse(ctx,true)]
 const master=ctx.createGain(),bassCut=ctx.createBiquadFilter(),duck=ctx.createGain(),surface=ctx.createBiquadFilter()
 const ramp=(p,value,t=.052)=>{p.cancelScheduledValues(ctx.currentTime);p.setTargetAtTime(value,ctx.currentTime,t)}
 bassCut.type='highpass';bassCut.frequency.value=39;bassCut.Q.value=.5
 surface.type='lowpass';surface.frequency.value=19400;surface.Q.value=.49
 master.gain.value=0
 duck.connect(bassCut);bassCut.connect(surface);surface.connect(master);master.connect(ctx.destination)
 // Character and environmental paths must never share a convolver. Disconnect
 // both outputs before rebuilding the actor sends to erase the history too.
 let room=false
 function bus(out){
  const input=ctx.createGain(),wet=echoes.map(ir=>{
   const con=ctx.createConvolver(),amount=ctx.createGain()
   con.buffer=ir;amount.gain.value=0
   input.connect(con);con.connect(amount);amount.connect(out)
   return {con,amount}
  })
  input.connect(out)
  function mix(){wet.forEach(({amount},i)=>ramp(amount.gain,i===Number(room)?(room?.27:.145):0,.13))}
  mix()
  return {input,mix,disconnect(){input.disconnect();wet.forEach(({con,amount})=>{con.disconnect();amount.disconnect()})}}
 }
 const nature=bus(duck)
 let cast=null,world=null,previous=null,head=new Vector3(),state={},listener=null,season=0,level=.73,lastPulse=-1,prevSteps=[]
 let showCast=true,sampleBed,worldDip=0,castDip=0
 const rays=new Map()
 function blocked(pos,k){
  const point=new Vector3(...pos),d=point.distanceTo(head)
  if(d<.85||d>90)return false
  const old=rays.get(k)
  if(old&&ctx.currentTime-old.at<.13&&old.to.distanceTo(point)<.55&&old.eye.distanceTo(head)<.55)return old.hit
  // The same bounded sweep as the optical camera checks gate, posts, decks,
  // walls and terrain. Leave the sound's mounting surface out of the test.
  const hit=safeCamera(point,head,state).distanceTo(point)>.65
  rays.set(k,{hit,at:ctx.currentTime,to:point,eye:head.clone()});report.rays++
  return hit
 }
 function spatial(source,output){
  const p=ctx.createPanner()
  try{p.panningModel='HRTF'}catch{p.panningModel='equalpower'}
  report.hrtf=p.panningModel==='HRTF'
  p.rolloffFactor=0
  source.connect(p);p.connect(output)
  return p
 }
 function locate(p,xyz,instant=false){
  const now=ctx.currentTime
  const d=new Vector3(...xyz).sub(head)
  if(listener)d.applyQuaternion(listener)
  if(d.lengthSq()<.001)d.set(0,-.5,-.2)
  if(!p.positionX){p.setPosition(d.x,d.y,d.z);return}
  for(const [a,n] of [[p.positionX,d.x],[p.positionY,d.y],[p.positionZ,d.z]]){
   if(instant)a.setValueAtTime(n,now);else ramp(a,n,.031)
  }
 }
 function layer(buffer,speed,lo,hi,pan){
  const gain=ctx.createGain()
  let source=null,expiry=0,timer=null
  const filter=ctx.createBiquadFilter(),cut=ctx.createBiquadFilter()
  filter.type='lowpass';filter.frequency.value=hi;filter.Q.value=.35
  cut.type='highpass';cut.frequency.value=lo;cut.Q.value=.35
  gain.gain.value=0
  cut.connect(filter);filter.connect(gain)
  const direction=pan==null?spatial(gain,nature.input):null,key=sources.length
  if(!direction){
   const stereo=ctx.createStereoPanner?.()
   if(stereo){stereo.pan.value=pan;gain.connect(stereo);stereo.connect(nature.input)}
   else gain.connect(nature.input)
  }
  // No rain, ice or bypass loop runs in a season where its gain is zero.
  // On return advance by the audio clock, preserving the offset between
  // channels even when a camera leaves the valley for several minutes.
  function stop(){
   clearTimeout(timer);timer=null
   if(!source)return
   source.stop();source.disconnect();source=null
   report.loops--
  }
  function expire(){
   if(ctx.currentTime>=expiry||ctx.state!=='running')stop()
   else timer=setTimeout(expire,160)
  }
  sources.push(stop)
  return (amount,xyz,brightness=hi)=>{
   if(amount<=0){
    if(source&&!timer){
     ramp(gain.gain,0,.105);expiry=ctx.currentTime+1.2
     timer=setTimeout(expire,1240)
    }
    return
   }
   if(timer){clearTimeout(timer);timer=null}
   if(!source){
    const now=ctx.currentTime
    source=ctx.createBufferSource()
    source.buffer=buffer;source.loop=true;source.playbackRate.value=speed
    gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(0,now)
    source.connect(cut);source.start(now,(key*2.691+now*speed)%buffer.duration)
    report.loops++
   }
   const obscured=direction&&amount>.001&&blocked(xyz,key)
   if(obscured)report.occluded++
   ramp(gain.gain,amount*(obscured?.42:1),.125)
   if(direction)locate(direction,xyz)
   ramp(filter.frequency,obscured?min(830,brightness*.48):brightness,.078)
  }
 }
 const {air,spray,drops,brush,calls}=bank
 const windL=layer(air,.72,64,1090,-.64),windR=layer(air,.83,87,1250,.64)
 const leavesL=layer(brush,.86,470,4780,-.76),leavesR=layer(brush,1.08,600,5360,.73)
 const bird=layer(calls,1,980,4280)
 const rainL=layer(spray,.91,580,6750,-.79),rainR=layer(spray,.79,680,6200,.79)
 const patter=layer(drops,1.11,400,7000,.34),roof=layer(drops,.46,115,1960)
 const stream=layer(air,1.34,171,3270),ripples=layer(drops,.81,242,3760)
 const waterfall=layer(air,1.07,54,1520),foam=layer(spray,.74,362,4260)
 const sluice=layer(air,.58,46,780),sprayJet=layer(spray,.67,182,3160)
 const trickle=layer(spray,1.02,360,3380),bypass=layer(spray,.74,320,4300)
 const ice=layer(brush,.26,71,930),lapping=layer(drops,.5,150,2700)
 // Only the actor send is cut on H. Physical mechanisms and bells have
 // their own dry and wet paths, continuing through the same timeline.
 function voiceCounts(){
  let people=0
  for(const v of voices)if(!v.physical)people++
  report.actorVoices=people;report.worldVoices=voices.size-people
  report.actorWet=Number(!!cast);report.worldWet=Number(!!world)
 }
 function updateDuck(){
  const now=ctx.currentTime,end=max(worldDip,castDip),d=duck.gain
  d.cancelScheduledValues(now)
  if(end<=now){d.setValueAtTime(1,now);return}
  d.setTargetAtTime(.42,now,.018);d.setTargetAtTime(1,end,.19)
 }
 function silence(actorsOnly=false){
  for(const v of voices){
   if(actorsOnly&&v.physical)continue
   v.src.stop();v.src.disconnect();v.p.disconnect();voices.delete(v)
  }
  cast?.disconnect();cast=null;prevSteps=[]
  if(!actorsOnly){
   world?.disconnect();world=null;previous=null;lastPulse=-1;worldDip=0
  }
  if(!actorsOnly||castDip>worldDip){castDip=0;updateDuck()}
  castDip=0;voiceCounts()
 }
 const strikes=new Map()
 function sample(type){
  if(strikes.has(type))return strikes.get(type)
  // A short pressure impulse, scraping grains and non-harmonic resonances.
  const [life,freq,tone,grain]={
   stone:[.20,156,.46,.22],soil:[.23,87,.27,.3],snow:[.31,90,.11,.36],wood:[.37,157,.42,.23],
   splash:[.28,288,.08,.46],ice:[.38,560,.22,.45],rope:[.42,207,.08,.36],
   wheel:[.21,375,.32,.28],metal:[.78,349,.46,.26],bell:[3.45,102,.43,.016],
   chime:[1.25,486,.36,.011],start:[.15,667,.34,.04],timber:[1.38,76,.39,.49]
  }[type]
  const b=ctx.createBuffer(1,Math.ceil(life*rate),rate),a=b.getChannelData(0)
  let seed=303,lp=0
  for(let j=0;j<a.length;j++){
   const t=j/rate,u=t/life,w=circle*freq*t
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   const n=seed/2147483648-1
   lp+=.21*(n-lp)
   const resonant=sin(w)+.51*sin(w*2.397)*exp(-u*3)+.32*sin(w*3.77)*exp(-u*4)
   const rough=type==='splash'||type==='snow'||type==='rope'?n*(.63+.34*sin(119*t)):lp
   a[j]=min(1,550*t)*(tone*resonant*exp(-6*u)+grain*rough*exp(-4*u))
  }
  strikes.set(type,b);return b
 }
 const physicalEvents=new Set(['bell','wheel','impact','sag','roots','bypass','fallen','crack','open'])
 function hit(name,type,xyz,gain,radius=16,dip=false,delay=0,step=false){
  const physical=physicalEvents.has(name)
  if(!physical&&(!showCast||voices.size>=(step?8:16)))return
  if(physical&&name!=='bell'&&report.worldVoices>=12)return
  const distance=head.distanceTo(new Vector3(...xyz)),amount=gain*reach(distance,radius)
  if(step&&amount<.007)return
  const output=physical?(world??=bus(bassCut)):(cast??=bus(bassCut))
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
  const occluded=blocked(xyz,type)
  src.buffer=sample(type)
  if(step)src.playbackRate.value=.89+.195*(report.footsteps*.618%1)
  filter.frequency.value=occluded?750:12600/(1+distance*.023)
  g.gain.value=amount*(occluded?.51:1)
  src.connect(filter);filter.connect(g)
  const p=spatial(g,output.input),v={src,p,xyz,physical}
  locate(p,xyz,true)
  voices.add(v);voiceCounts()
  src.onended=()=>{voices.delete(v);p.disconnect();voiceCounts()}
  src.start(ctx.currentTime+delay)
  if(step){report.footsteps++;report.footSurface=type}
  else {
   report.events++;report.lastEvent=name
   if(physical){report.worldEvents++;report.lastWorldEvent=name}
   else{report.actorEvents++;report.lastActorEvent=name}
  }
  if(dip&&amount>.03){
   const end=ctx.currentTime+(type==='bell'?.86:.35)
   if(physical)worldDip=max(end,worldDip);else castDip=max(end,castDip)
   updateDuck()
  }
 }
 function events(st,poses,continuous,starting){
  const old=previous,dt=old?st.time-old.time:0
  const live=old&&dt>=0&&(continuous??(dt<=3.5))
  if(old&&(dt<0||dt>0&&!live))silence()
  if(starting||!poses&&live&&old.time===0&&dt>0){
   hit('start','start',[-88,5,101],.36,180,true)
   hit('start','start',[-88,5,101],.36,180,false,.24)
  }
  // The drill may freeze someone on a button press at the same timestamp.
  // Completing the hold clears both 'out' and 'rescue' in one transaction.
  // Releasing or replacing a holder resets only the counter.
  if(live&&old.out<0&&st.out===5)hit('freeze','ice',[49.05,3.91,24],.48,32,true)
  if(live&&dt>0){
   if(Math.floor(st.time/360)>Math.floor(old.time/360))hit('bell','bell',tower,.67,215,true)
   if(old.lights<st.lights)hit('altar','chime',altars[st.lights-1],.5,57,true)
   if(old.lift!==st.lift&&ctx.currentTime-lastPulse>.16){hit('wheel','wheel',[-51,9.05,-34],.32);lastPulse=ctx.currentTime}
   if(old.impact<.5&&st.impact>=.5)hit('impact','timber',[-46.16,7.55,-32.05],.65,25,true)
   if(old.sag<.5&&st.sag>=.5)hit('sag','wood',[50.45,3.02,-.72],.67)
   if(old.out>=0&&st.out<0&&old.season===season)hit('rescue','chime',[49.05,3.91,24],.39,35,true)
   for(const [key,type,pos] of [
    ['roots','timber',[-87,4.9,26]],['bypass','metal',[-49.91,8.47,-33.65]],['floating','wood',[11.67,3.05,51.08]],
    ['fallen','timber',[50,3,.1]],['tied','rope',[51.08,3.055,19.581]],['swept','rope',[57,6.19,-29.57]],
    ['crack','ice',[50.98,3.22,20.37]],['wedge','wood',[50.98,3.22,20.37]],['knot','rope',[50.45,3.02,-.72]],
    ['open','metal',[44,7,-60.22]]
   ])if(st[key]&&!old[key])hit(key,type,pos,.57,24,true)
   if(!poses&&old.time<1410&&st.time>=1410)hit('knot','rope',[50.45,3.02,-.72],.43)
  }
  if(showCast&&(!old||dt!==0||!prevSteps.length)){
   for(let i=0;i<6;i++){
    const a=poses?poses[i]:actor(st.time,i)
    if(!a)continue
    const n=Math.floor((a.stride??a.d??0)/.72+i*.274)
    if(live&&dt>0&&old.season===season&&a.moving&&n>prevSteps[i]&&i!==st.out&&!a.inside){
     const {x,y,z}=a,deck=abs(x-50)<1.1&&z>-1.68&&z<21.75||st.floating&&!st.low&&x>=14&&x<=32&&abs(z-51)<1.04
     const surface=surfaceY(x,z,level)
     const wet=campFilm(x,z,season)&&y<=4.08||y<=surface+.08&&wetted(x,z,surface,sampleBed)
     const type=deck?'wood':wet?(season===3?'ice':'splash'):season===3?'snow':hypot(x+88,z-101)<5.5||abs(z+34)<6&&x<0?'stone':'soil'
     hit('step',type,[x+.095*(n%2?1:-1),y+.09,z],.28,5,false,i*.009,true)
    }
    prevSteps[i]=n
   }
  }
  previous={...st}
 }
 function mixCamera(camera,s,st,env,crew,poses,walking,continuous,starting,sample){
  if(!camera?.position)return
  state=st;season=s;head.copy(camera.position);sampleBed=sample
  showCast=!report.pure&&crew!==false
  if(!showCast&&cast)silence(true)
  listener=camera.quaternion?.clone?.().invert()
  const {x,y,z}=head,t=Number.isFinite(env)?env:ctx.currentTime
  const lift=clamp(st.lift??Number(!!st.gate)),drop=clamp(st.drop??Number(!!st.low))
  const summer=s===1,frozen=s===3
  level=summer?mix(2.2,.15,drop):s===0?.73+.25*lift:frozen?.27:.15
  const flow=frozen?0:.39+.36*level+.17*lift
  const high=smooth(12,72,y),inside=sheltered(x,y,z)
  report.occluded=0
  if(room!==inside){room=inside;nature.mix();cast?.mix();world?.mix()}
  report.ir=inside?'indoor':'outdoor'
  const gust=.82+.147*sin(t*.813+sin(.337*t))+.103*sin(1.838*t)
  const wind=gust*[.21,.38,.56,.303][s]*(inside?.48:1+.43*high)
  windL(wind);windR(wind*.91)
  const leaf=gust*[.097,.034,.28,.011][s]*(1-.77*high)
  leavesL(leaf);leavesR(.83*leaf)
  const rain=summer?1:0
  rainL(rain*(inside?.095:.177));rainR(rain*(inside?.091:.17))
  patter(rain*(inside?.058:.24));roof(rain*(inside?.42:.19*reach(hypot(x+79.32,y-7,z-97.79),6)),[-79.32,7,97.79])
  const localY=surfaceY(x,z,level),channel=wetted(x,z,localY,sampleBed)
  const film=campFilm(x,z,s)
  const [a,b,riverDistance]=channel?[x,z,abs(localY-y)]:waterSource(x,y,z,level)
  const near=reach(riverDistance,13),h=surfaceY(a,b,level)
  const over=(channel||film)&&!frozen,waterY=film?4:channel?localY:h
  const skim=channel&&!frozen?smooth(.24,.08,abs(y-waterY)):0
  report.waterY=waterY;report.waterDistance=film?abs(y-4):riverDistance
  report.waterRegion=film?'camp':channel?(frozen?'ice':'channel'):'dry'
  report.bedSource=sampleBed?'mesh':'terrain'
  report.nearWater=over&&abs(y-waterY)<=.080001
  report.underwater=channel&&!frozen&&y<waterY
  ramp(surface.frequency,report.underwater?740:19400,.038)
  stream(near*flow*.57,[a,h,b],940+near*3180)
  ripples(reach(riverDistance,6.6)*flow*(.33+.3*skim),[a,h,b])
  const [u,v,d]=washSource(x,y,z)
  trickle(rain*(1-.87*drop)*.36*reach(d,6.1),[u,mix(8.7,4,clamp((v+25)/53.4)),v])
  const basin=reach(hypot(x+18,y-level-2,z+9.16),21)
  waterfall(.81*flow*basin,[-18,level+2,-9.16],540+basin*1310)
  foam(.29*flow*basin,[-13,level+.4,-9],785+basin*4360)
  const gate=reach(hypot(x+43,y-7.4,z+34.5),15)
  const release=gate*lift*(summer?1.29:.94)*(frozen?0:1)
  sluice(release*.89,[-43,7.4,-34.5]);sprayJet(release*.34,[-42,7.4,-32],851+gate*3800)
  bypass(st.bypass?.31*reach(hypot(x+49.91,y-8.47,z+33.65),9):0,[-49.91,8.47,-33.65])
  bird((s===0?.038:s===2?.009:0)*(1-high)*reach(hypot(x+95,y-10,z-82),44)/(1+flow*(near+basin+gate)),[-95,10,82])
  const raft=[23+.3*drop,2.45-2.05*drop,51-6.85*drop]
  lapping(st.floating&&!frozen?.11*reach(head.distanceTo(new Vector3(...raft)),5):0,raft)
  ice(frozen?.19*near:0,[a,h,b])
  for(const v of voices)locate(v.p,v.xyz)
  if(Number.isFinite(st.time))events(st,poses,continuous,starting)
 }
 return {
  mixCamera,silence,duck,releaseTerrain(){sampleBed=null},
  fade(on){ramp(master.gain,on?.56:0,on?.087:.035)},
  stop(){silence();nature.disconnect();for(const stop of sources)stop();master.disconnect()}
 }
}

export function forestSound(){
 let ctx,field,latest,timer,enabled=false,closed=false,away=false,active=true,preparing=false,resync=false
 const report={loops:0,pure:false,hrtf:false,actorVoices:0,actorWet:0,actorEvents:0,worldEvents:0,worldWet:0,worldVoices:0,events:0,footsteps:0,occluded:0,rays:0,ir:'outdoor',nearWater:false,duck:1}
 const doc=globalThis.document,live=()=>enabled&&active&&!away&&!doc?.hidden&&!closed
 function tick(camera,season,st={},env,crew=true,poses,walking=false,continuous,starting=false,riverSample){
  if(closed)return
  // Capture the rising edge once, even if the mixer is muted or the cast
  // hidden for part of the ten-second preparation. Resume only the ambience.
  // A map-only rehearsal can continue for minutes without a render tick.
  // Prime the new shot once so that nothing heard offscreen plays on return.
  const begin=starting&&!preparing&&!resync
  if(resync)continuous=false
  preparing=!!starting
  latest=[camera,season,st,env,crew,poses,walking,continuous,false,riverSample]
  if(live()){
   field.mixCamera(camera,season,st,env,crew,poses,walking,continuous,begin,riverSample)
   resync=false
  }
 }
 // A resume following a suspend may settle later than the next button press.
 // Serialise transitions without queuing superseded requests.
 let target=false,changing=false
 async function context(on){
  target=on
  if(changing||!ctx||closed)return
  changing=true
  while(!closed&&ctx){
   const wanted=target
   try{await (wanted?ctx.resume():ctx.suspend())}catch{break}
   if(target===wanted)break
  }
  changing=false
 }
 function sync(){
  if(!ctx||closed)return
  clearTimeout(timer)
  if(live()){
   context(true)
   if(latest)field.mixCamera(...latest)
   field.fade(true)
  }else{
   field.silence();field.fade(false)
   if(!active||away||doc?.hidden)context(false)
   else timer=setTimeout(()=>{if(!closed&&!live())context(false)},210)
  }
 }
 function toggle(){
  if(closed)return false
  if(!ctx){
   const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
   if(!Audio)return false
   try{
    ctx=new Audio({latencyHint:'playback'})
    field=soundscape(ctx,report)
   }catch(err){
    console.warn('Forest audio unavailable',err)
    ctx?.close().catch(()=>{})
    ctx=null;return false
   }
   doc?.addEventListener('visibilitychange',sync)
   globalThis.addEventListener?.('pagehide',leave)
   globalThis.addEventListener?.('pageshow',back)
  }
  enabled=!enabled;sync();return enabled
 }
 function setPure(b){
  if(report.pure===!!b)return
  report.pure=!!b;if(report.pure)field?.silence(true)
 }
 function setActive(b){
  if(active===!!b)return
  active=!!b
  if(!active&&enabled)resync=true
  sync()
 }
 function leave(){away=true;sync()}
 function back(){away=false;sync()}
 function dispose(){
  closed=true;enabled=false;latest=null;clearTimeout(timer)
  doc?.removeEventListener('visibilitychange',sync)
  globalThis.removeEventListener?.('pagehide',leave)
  globalThis.removeEventListener?.('pageshow',back)
  if(ctx){field.stop();ctx.close().catch(()=>{});ctx=null;field=null}
 }
 function diagnostics(){
  const state=ctx?.state??(closed?'closed':'idle')
  return {...report,enabled,active,requested:live(),playing:live()&&state==='running',state,duck:field?.duck.gain.value??1}
 }
 return {toggle,tick,dispose,setPure,setActive,diagnostics,releaseTerrain(){latest=null;field?.releaseTerrain()}}
}
