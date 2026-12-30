// All coordinates are metres in the EP06 stage frame. A listener belongs to
// the active camera even when a shot looks at a different walking actor.
// No audio context, samples or timers are created before the user's gesture.
const TAU=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const gates=[-2.5,0,2.5],chairs=[5.22,5.96,8.18];

// A sound can leave through the open ends of the cabin. Only rays that
// intersect a real wall, pane, roof or lowered portion of a gate lose treble.
export function transmission(ear,p,gate){
 let pass=1;
 const dx=ear[0]-p[0],dy=ear[1]-p[1],dz=ear[2]-p[2];
 if(Math.abs(dz)>.0001){
  for(const plane of [3.2,5.44]){
   const u=(plane-p[2])/dz;
   if(u<=0||u>=1||Math.abs(p[0]+dx*u)>1.704)continue;
   const y=p[1]+dy*u;
   if(y>=0&&y<2.21)pass*=y>.78&&y<2.024?.52:.31
  }
  const u=(1-p[2])/dz;
  if(gate>0&&u>0&&u<1){
   const y=p[1]+dy*u,x=p[0]+dx*u;
   for(let i=0;i<3;i++)if(gate>i&&Math.abs(x-gates[i])<.667&&
    y>=2.23*(1-clamp(gate-i))&&y<2.31)pass*=.34
  }
 }
 if(Math.abs(dy)>.0001){
  const u=(2.21-p[1])/dy;
  if(u>0&&u<1&&Math.abs(p[0]+dx*u)<2.11&&Math.abs(p[2]+dz*u-4.27)<1.48)pass*=.44
 }
 // The ten arcade posts and the backs of the five stalls. When a
 // ray goes through the open portion of the shopfront it remains unfiltered.
 if(Math.abs(dz)>.0001){
  for(const [plane,h,loss] of [[-4.84,3.74,.65],[-7.757,3.718,.24],[-4.55,.90,.56]]){
   const t=(plane-p[2])/dz;if(t<=0||t>=1)continue;
   const x=p[0]+t*dx,y=p[1]+t*dy,bay=Math.round(x/7);
   if(y<0||y>h||bay<0||bay>4)continue;
   const local=Math.abs(x-bay*7);
   if(plane===-4.84?Math.abs(local-2.642)<.12:local<(h<1?1.71:3.05))pass*=loss
  }
 }
 if(Math.abs(dx)>.0001)for(let bay=0;bay<5;bay++){
  const half=[6.1,6.58,6.11,6.69,6.56][bay]*.5-.06;
  for(const side of [-1,1]){
   const t=(bay*7+side*half-p[0])/dx,z=p[2]+t*dz,y=p[1]+t*dy;
   if(t>0&&t<1&&z< -4.74&&z> -7.75&&y>=0&&y<3.54)pass*=.44
  }
 }
 return Math.max(.06,pass)
}

// Material impulse responses. Duration, noise bandwidth, grain strength,
// then inharmonic resonances as [frequency, time to decay, relative level].
// Short excitations model contact and friction, never a musical sequence.
const surfaces={
 wood:[.24,1450,.8,[[129,.075,.63],[267,.046,.35],[496,.031,.14]]],
 stone:[.155,3340,1,[[217,.033,.47],[778,.018,.22]]],
 sandal:[.18,2360,1,[[178,.052,.29],[431,.02,.16]]],
 scrape:[.34,1280,1,[[183,.17,.16],[366,.084,.09]]],
 rush:[.27,4100,1,[]],
 pen:[.156,2920,1,[]],
 stamp:[.17,1740,.72,[[154,.044,.89],[405,.023,.32]]],
 coin:[.204,5450,.78,[[1423,.043,.63],[2734,.031,.4],[4452,.02,.23]]],
 latch:[.22,2840,.88,[[361,.057,.74],[924,.037,.46],[2467,.019,.25]]],
 rail:[.21,1320,1,[[89,.061,.59],[275,.049,.28],[604,.032,.17]]],
 slam:[.53,1660,.89,[[71,.111,.71],[123,.078,.65],[354,.033,.25],[893,.015,.12]]],
 glass:[.34,4050,.57,[[1113,.071,.46],[2341,.053,.65],[3685,.029,.19]]],
 palm:[.35,3380,1,[[175,.035,.49],[391,.057,.38],[819,.033,.33],[2113,.018,.15]]],
 drop:[.36,1690,.91,[[273,.048,.25],[531,.02,.15]]],
 tumble:[.182,938,.84,[[103,.048,.44],[385,.028,.23]]]
};
function soundBank(ctx){
 // Mono sources keep HRTF directionality intact. Resampling to the device
 // rate is left to the browser. Two independent beds break up repetition.
 const cache=new Map(),rate=24000;
 let seed=318598;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function finish(buffer){
  const a=buffer.getChannelData(0);
  let peak=.001;
  for(let j=0;j<a.length;j++)peak=Math.max(peak,Math.abs(a[j]));
  for(let j=0;j<a.length;j++){
   const edge=Math.min(j,a.length-1-j);
   a[j]*=.86/peak*clamp(edge/32)
  }
  return buffer
 }
 function impact(kind){
  const [length,cut,grain,modes]=surfaces[kind];
  const buffer=ctx.createBuffer(1,Math.ceil(rate*length),rate),a=buffer.getChannelData(0);
  const friction=kind==='scrape'||kind==='rush'||kind==='pen';
  const wet=kind==='drop';
  let fast=0,slow=0;
  const slope=1-Math.exp(-TAU*cut/rate);
  for(let i=0;i<a.length;i++){
   const t=i/rate,u=t/length;
   fast+=slope*(random()*2-1-fast);slow+=.046*(fast-slow);
   const env=friction?Math.sin(Math.PI*u)*(.73+.18*Math.sin(38*u)+.09*Math.sin(129*u)):
    Math.exp(-u*(wet?5:17));
   a[i]=grain*(fast-slow)*env;
   for(const [f,decay,g] of modes)a[i]+=g*Math.sin(TAU*f*t)*Math.exp(-t/decay)
  }
  if(wet)for(let k=0;k<15;k++){
   const pos=Math.floor(random()**2*a.length*.61),f=520+1750*random();
   for(let i=0;i<rate*.074;i++){
    const t=i/rate;
    a[pos+i]+=.081*Math.sin(TAU*f*t*(1+4*t))*Math.exp(-t*72)*clamp(i/33)
   }
  }
  return finish(buffer)
 }
 function lap(length){
  const rate=16000;
  const buffer=ctx.createBuffer(1,Math.floor(rate*length),rate),a=buffer.getChannelData(0);
  // Shore wash and the higher, brief bubbles under individual crests.
  let bass=0,body=0,foam=0;
  for(let j=0;j<a.length;j++){
   const t=j/rate,w=random()*2-1;
   const swell=.54+.19*Math.sin(2.64*t)+.15*Math.sin(4.27*t+3)+.09*Math.cos(7.2*t);
   body+=.063*(w-body);bass+=.017*(body-bass);foam+=.41*(w-foam);
   a[j]=swell*(body-bass)+.145*swell*swell*(foam-body)
  }
  for(let k=0;k<72;k++){
   const pos=Math.floor(random()*(a.length-rate*.113));
   const f=160+random()**2*1350,g=.042+.077*random();
   for(let j=0;j<rate*.11;j++){
    const t=j/rate;
    a[pos+j]+=g*clamp(t/.006)*Math.exp(-42*t)*Math.sin(TAU*f*t*(1+1.08*t))
   }
  }
  // Equal-power overlap gives a continuous loop at arbitrary offsets.
  const cross=Math.round(.18*rate),loop=ctx.createBuffer(1,a.length-cross,rate),out=loop.getChannelData(0);
  out.set(a.subarray(0,out.length));
  for(let j=0;j<cross;j++){
   const t=1.57079632679*j/cross;
   out[j]=a[out.length+j]*Math.cos(t)+a[j]*Math.sin(t)
  }
  let peak=.001;for(const x of out)peak=Math.max(peak,Math.abs(x));
  for(let j=0;j<out.length;j++)out[j]*=.86/peak;
  return loop
 }
 return kind=>{
  if(!cache.has(kind))cache.set(kind,kind==='waterA'?lap(7.37):kind==='waterB'?lap(9.19):impact(kind));
  return cache.get(kind)
 }
}

// Synthetic stereo impulse responses, never baked into mono point sources.
// Each early arrival is a path length in metres. A decorrelated, damped
// tail models the outdoor quay, timber stalls and smaller wooden cabin.
function impulse(ctx,seconds,paths,seed){
 const ir=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate);
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let channel=0;channel<2;channel++){
  const a=ir.getChannelData(channel);let low=0;
  for(let i=Math.floor(paths[0]/343*ctx.sampleRate);i<a.length;i++){
   low+=.34*(random()*2-1-low);
   a[i]=low*.048*Math.exp(-6.91*i/a.length)
  }
  for(let j=0;j<paths.length;j++){
   const d=paths[j]+(.12+.32*random())*channel;
   a[Math.round(d/343*ctx.sampleRate)]+=(j%2?-.65:.74)/(1+j*.62)
  }
 }
 return ir
}
export function sceneAudio(ctx){
 const bank=soundBank(ctx),master=ctx.createGain(),medium=ctx.createBiquadFilter();
 medium.type='lowpass';medium.frequency.value=19000;medium.Q.value=.56;
 master.gain.value=0;master.connect(medium).connect(ctx.destination);
 const ir=[impulse(ctx,.64,[8.4,13,23,35],619),impulse(ctx,.43,[2.94,5.2,7.1,10.4],193),impulse(ctx,.265,[1.42,2.48,3.7,5.1],423)];
 function field(){
  const input=ctx.createGain(),output=ctx.createGain();
  input.connect(output).connect(master);
  const sends=ir.map((buffer,i)=>{
   const convolver=ctx.createConvolver(),send=ctx.createGain();
   convolver.normalize=false;convolver.buffer=buffer;send.gain.value=0;
   input.connect(convolver).connect(send).connect(output);
   return {convolver,send}
  });
  return {input,output,sends}
 }
 const props=field(),cast=field(),bed=ctx.createGain();
 bed.connect(props.input);
 let pureMode=false,ducks=0,zone='river',wet=0,submerged=0;
 function pure(v){
  if(pureMode===v)return;
  pureMode=v;const g=cast.output.gain;
  g.cancelScheduledValues(now());g.setValueAtTime(g.value,now());
  g.linearRampToValueAtTime(v?0:1,now()+.026);
  if(v)for(const voice of voices)if(voice.actor)voice.src.stop(now()+.027);
  // On rapid H/H, clear only the actor convolvers. Never cut the water tail.
  if(!v){
   for(const voice of voices)if(voice.actor)voice.src.stop();
   for(const [i,node] of cast.sends.entries()){
    cast.input.disconnect(node.convolver);node.convolver.disconnect();
    node.convolver=ctx.createConvolver();node.convolver.normalize=false;
    node.convolver.buffer=ir[i];cast.input.connect(node.convolver).connect(node.send)
   }
  }
 }
 function room(y){
  const [x,h,z]=ear;
  const smooth=a=>{a=clamp(a);return a*a*(3-2*a)};
  const cabin=smooth((1.93-Math.abs(x))/.47)*smooth((z-3.05)/.3)*smooth((5.59-z)/.3)*smooth((2.39-h)/.32);
  const street=smooth((.19-z)/2.15)*smooth((6.9-h)/3.4)*smooth((20.6-Math.abs(x-14))/1.6);
  const open=1-street-cabin;
  zone=cabin>.5?'cabin':street>.5?'street':'river';
  const levels=[.082*open,.168*street,.195*cabin];
  wet=levels.reduce((s,n)=>s+n,0);
  for(const bus of [props,cast])bus.sends.forEach(({send},i)=>set(send.gain,levels[i],.058));
  submerged=z>=0&&z<=17?smooth((y+.04-h)/.08):0;
  set(medium.frequency,Math.min(ctx.sampleRate*.46,19000)*Math.pow(.041,submerged),.022)
 }
 function duck(){
  const t=now(),g=bed.gain;ducks++;
  g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);
  g.linearRampToValueAtTime(.32,t+.018);g.setTargetAtTime(1,t+.086,.127)
 }
 const voices=new Set(),beds=[];
 let ear=[0,1.68,0],gate=0,last=null,steps=0,stepNumber=0,lastFoot=-1,nextLap=0;
 const now=()=>ctx.currentTime;
 function set(param,target,tau=.023){
  param.setTargetAtTime(target,now(),tau)
 }
 function masterTo(value,tau){
  const gain=master.gain,t=now();
  gain.cancelScheduledValues(t);gain.setValueAtTime(gain.value,t);
  gain.setTargetAtTime(value,t,tau)
 }
 function listener(camera){
  camera.updateWorldMatrix?.(true,false);
  const e=camera.matrixWorld.elements,l=ctx.listener;
  ear=[e[12],e[13],e[14]];
  if(l.positionX){
   // Three's local -Z is forward, +Y is up. Use the complete world matrix
   // so a parent transform and camera roll both affect the acoustic image.
   for(const [j,axis] of ['X','Y','Z'].entries()){
    set(l['position'+axis],ear[j],.012);
    set(l['forward'+axis],-e[8+j],.012);
    set(l['up'+axis],e[4+j],.012)
   }
  }else{
   l.setPosition(...ear);l.setOrientation(-e[8],-e[9],-e[10],e[4],e[5],e[6])
  }
 }
 function acousticPath(v,first=false){
  const p=v.xyz,pass=transmission(ear,p,gate);
  const distance=Math.hypot(p[0]-ear[0],p[1]-ear[1],p[2]-ear[2]);
  const cutoff=Math.max(550,Math.min(15900/(1+.04*distance),17400*pass**3));
  const level=v.volume*pass;
  if(first){
   v.filter.frequency.value=cutoff;v.gain.gain.value=v.ambient?0:level;
   if(v.ambient)set(v.gain.gain,level,.22)
  }else{
   set(v.filter.frequency,cutoff,.049);set(v.gain.gain,level,.055)
  }
 }
 function play(kind,xyz,volume,speed=1,ambient=false,actor=false){
  if(actor&&pureMode)return;
  if(!ambient&&voices.size>=14)return;
  const src=ctx.createBufferSource(),panner=ctx.createPanner(),gain=ctx.createGain();
  const filter=ctx.createBiquadFilter();
  filter.type='lowpass';filter.Q.value=.52;
  panner.panningModel='HRTF';panner.distanceModel='inverse';
  panner.refDistance=ambient?2.8:1.58;panner.rolloffFactor=ambient?.86:1.16;panner.maxDistance=90;
  if(panner.positionX){
   panner.positionX.value=xyz[0];panner.positionY.value=xyz[1];panner.positionZ.value=xyz[2]
  }else panner.setPosition(...xyz);
  src.buffer=bank(kind);src.loop=ambient;src.playbackRate.value=speed;
  src.connect(filter).connect(panner).connect(gain).connect(actor?cast.input:ambient?bed:props.input);
  const v={src,panner,filter,gain,actor,ambient,xyz,volume};
  voices.add(v);acousticPath(v,true);
  src.onended=()=>{
   voices.delete(v);src.disconnect();filter.disconnect();panner.disconnect();gain.disconnect()
  };
  src.start(0,ambient?(beds.length*1.938)%src.buffer.duration:0);
  return v
 }
 function effect(kind,pos,volume,pitch=1,actor=false){
  actor=actor||kind==='palm'||kind==='sandal'||kind==='pen';
  if(actor&&pureMode)return;
  if(kind==='slam'||kind==='tumble'||kind==='stamp'||kind==='palm'||kind==='glass'&&volume>.1)duck();
  play(kind,pos,volume,pitch*(.96+Math.random()*.08),false,actor)
 }
 function river(s,t){
  const tide=clamp(s.tide||0),y=-1.25+.89*tide;
  if(!beds.length){
   for(const [x,z,rate] of [[-3.9,1.33,.91],[2.94,6.24,.76],[7.6,1.41,1.03],[16.64,2.36,.83],[25.63,1.72,.96],[33.73,3.48,.72]]){
    beds.push(play(beds.length%2?'waterB':'waterA',[x,y,z],.071,rate,true))
   }
   nextLap=t+1.22
  }
  for(let j=0;j<beds.length;j++){
   const v=beds[j];v.xyz[1]=y;
   v.volume=(.067+.023*tide)*(.86+.14*Math.cos(t*.71+j*2.5));
   if(v.panner.positionY)set(v.panner.positionY,y,.09);
   else v.panner.setPosition(...v.xyz)
  }
  if(t>nextLap){
   nextLap=t+1.24+Math.random()*3.11;
   const close=beds.filter(v=>Math.hypot(v.xyz[0]-ear[0],v.xyz[2]-ear[2])<10);
   if(close.length){
    const p=close[Math.floor(Math.random()*close.length)].xyz;
    effect('drop',[p[0]+Math.random()-.5,y+.14,p[2]],.024+.019*tide,.64)
   }
  }
 }
 function footfall(s,mode,feet,t,prior){
  const walking=mode==='walk'||mode==='tour',actor=walking?-2:s.moving;
  const p=walking?feet:mode==='play'&&actor>=0?s.people[actor]:null;
  if(!p||prior.actor!==actor||!prior.foot){
   steps=.25;return p
  }
  const d=walking?Math.hypot(p[0]-prior.foot[0],p[1]-prior.foot[1]):s.stride[actor]-prior.stride;
  if(d<=0||d>2.1)return p;
  steps+=d;
  if(steps>=.58){
   if(s.hidePeople){steps%=.58;return p}
   steps%=.58;
   if(t-lastFoot<.167)return p;
   lastFoot=t;
   const wood=p[1]>=0,slide=actor===1;
   const side=++stepNumber%2?.094:-.094;
   const angle=walking?Math.atan2(p[0]-prior.foot[0],p[1]-prior.foot[1]):s.yaw[actor];
   const where=[p[0]+side*Math.cos(angle),.036,p[1]-side*Math.sin(angle)];
   effect(wood?'wood':'stone',where,slide?.062:.096,side>0?1.06:.96,true);
   if(slide)effect('sandal',where,.048,wood?.84:1.15)
  }
  return p
 }
 // Use crossings of the simulation clocks, not wall-clock timers. On a
 // dropped frame or a fast rehearsal never replay all the missed steps.
 function signals(s,prev){
  const age=s.actionTime||0,id=s.action;
  const from=prev.id!==id||prev.index!==s.index||prev.age>age?-.001:prev.age;
  const hit=(time,kind,point,volume,speed=1)=>{
   if(from<time&&age>=time&&age-time<.45)effect(kind,point,volume,speed,id==="handshake"||id==="hand"||id==="touch")
  };
  const shelf=[28.42,.92,-4.8],book=[.11,.955,-4.77],paper=[22.46,1.19,-3.94];
  // Each gate has its own falling bar, 14 slats and a final contact.
  for(let j=0;j<3;j++){
   const a=prev.gate-j,b=gate-j,x=gates[j];
   if(a>=1||b<=0)continue;
   if(a<=0)effect('latch',[x,2.26,1],.113,.79);
   if(b<1&&Math.floor(a*14)<Math.floor(b*14))effect('rail',[x,2.276-2.23*b,1],.058,.85);
   if(b>=1)effect('slam',[x,.048,1],.26,.96-.04*j)
  }
  if(s.closed&&id!=='hand'&&id!=='touch')return;
  switch(id){
   case 'chair':{
    const x=chairs[s.chairs-1];if(x==null)break;
    hit(.065,'scrape',[x,.03,-3.56],.109,.88);
    hit(.38,'scrape',[x,.03,-3.83],.104,.79);
    hit(.816,'wood',[x,.23,-4.12],.102);break
   }
   case 'promise':hit(0,'stamp',[7,.87,-4.03],.125);break;
   case 'loan':hit(0,'stamp',[3.62,.37,-.39],.102);break;
   case 'give':hit(0,'tumble',[3.62,.24,-.39],.134);break;
   case 'repair':
    hit(.26,'latch',[14,1.27,5.78],.081,1.25);
    hit(.744,'wood',[14,1.24,5.84],.109);
    hit(1.31,'coin',[14,1.06,5.94],.078,.75);break;
   case 'maps':
    hit(.09,'rush',[20.76,.98,5.82],.087);
    hit(.75,'rush',[20.89,.99,6.04],.093,.86);break;
   case 'bench':
    hit(.094,'scrape',[.13,.04,5.15],.131,.68);
    hit(.625,'scrape',[.78,.04,5.13],.124,.78);
    hit(1.04,'wood',[1.1,.1,5.09],.138);break;
   case 'winch':{
    const f=Math.floor(Math.min(1,s.hoist)*16);
    if(f>Math.floor(prev.hoist*16))effect('latch',[18.7,.84,.21],.077,.71);
    hit(.183,'drop',[18.7,-.79,1.96],.148);
    hit(1.92,'rail',[18.7,1.11,1.96],.153);
    hit(2.13,'scrape',[18.7,1.32,1.61],.087);
    hit(2.49,'tumble',[18.71,1.28,.57],.093);
    for(let j=0;j<3;j++)hit(3.054+.073*j,'tumble',[19.24,.36,-.55+.14*(j-1)],.088,1+j*.114);
    break
   }
   case 'steam':hit(.139,'wood',[13.97,1.11,-4.83],.054,1.62);break;
   case 'buy':case 'pawn':{
    const paying=id==='buy',delta=paying?.091:.077,first=paying?.19:.39;
    const j=Math.floor((age-first)/delta);
    if(j>=0&&j<10&&from<first+j*delta){
     const x=(paying?-.804:27.31)+(j%5-2)*.104;
     effect('coin',[x,.945,-4.803],j===9?.113:.064,1-.043*(j%3))
    }
    if(paying)hit(.943,'rush',[-.61,.91,-4.84],.092);
    else hit(.716,'glass',[28,1.48,-4.82],.11);
    break
   }
   case 'joint':case 'sign':
    for(const n of [.076,.275,.52,.724,.936])hit(n,'pen',book,.042+(n%1)*.009);
    if(s.won)hit(1.12,'rush',book,.102,.84);
    break;
   case 'handshake':
    hit(.923,'rush',[0,1.16,-3.52],.039,.66);
    hit(2.8,'wood',[.25,1,-3.64],.047,1.49);break;
   case 'show':hit(.095,'rush',paper,.091);hit(.4,'rush',paper,.077,.82);break;
   case 'support':hit(.218,'rush',paper,.101,.74);break;
   case 'watch':{
    const n=s.watch;
    if(prev.watching&&!s.watching&&n===0)effect('latch',[21.49,1.25,-4.5],.066);
    if(!s.watching&&n<180)break;
    const cross=(time,kind,p,level,speed=1)=>{
     const sceneBeat=time>=54&&time<169;
     const [before,after]=sceneBeat?[prev.trade,s.tradeTime??n]:[prev.watch,n];
     if(before<time&&after>=time&&after-time<.55)effect(kind,p,level,speed)
    };
    cross(.001,'latch',[21,1.62,-4.49],.099,.77);
    cross(.18,'drop',[20.64,.24,-4.1],.084);
    cross(54,'scrape',[21.62,.05,-3.67],.111,.72);
    cross(55.2,'scrape',[21.74,.05,-3.61],.09,.76);
    cross(63.62,'wood',[22.18,.38,-3.37],.097);
    cross(63.86,'wood',[22.18,.11,-3.37],.084);
    cross(66.83,'rush',[22.03,.09,-3.23],.065);
    cross(70.88,'wood',[22.34,.196,-3.37],.076,.91);
    cross(125.2,'drop',[20.57,1,-4.7],.069);
    cross(172,'latch',[21.5,1.28,-4.5],.047,.73);
    cross(180,'scrape',[21.49,.748,-4.6],.119,.75);
    if(s.watching&&Math.floor(n/11)>Math.floor(prev.watch/11))effect('rush',[22.09,1.11,-4.77],.019,.58);
    break
   }
   case 'drain':
    for(let j=0;j<4;j++)hit(.91+j*.106,'drop',[20.41,.035,-3.09],.045,.86+j*.089);
    break;
   case 'take':hit(.03,'rush',[21.51,.91,-4.6],.088);break;
   case 'compare':case 'flip':hit(.043,'rush',shelf,.092,.8);break;
   case 'redeem':
    hit(.13,'stamp',shelf,.134);hit(.79,'glass',[28,1.48,-4.82],.117,.92);
    hit(1.075,'wood',[28.43,.96,-5.13],.064,1.43);break;
   case 'hand':hit(.067,'pen',[.045,1.38,3.208],.023,.53);break;
   case 'touch':hit(0,'palm',[0,1.378,3.2],.197);break
  }
 }
 function update(s,camera,t,mode,feet){
  if(!camera?.matrixWorld)return;
  listener(camera);gate=s.gate||0;pure(!!s.hidePeople);room(-1.25+.89*clamp(s.tide||0));
  river(s,t);
  for(const v of voices)acousticPath(v);
  const reset=!last||s!==last.state||mode!==last.mode||t<last.t;
  if(reset){
   steps=0;lastFoot=-1;
   if(last)for(const v of voices)if(!v.ambient){v.volume=0;set(v.gain.gain,0,.012)}
   masterTo(.75,.048)
  }else if(mode==='play')signals(s,last);
  const walking=mode==='walk'||mode==='tour',actor=walking?-2:s.moving;
  const p=reset?(walking?feet:actor>=0?s.people[actor]:null):footfall(s,mode,feet,t,last);
  last={state:s,mode,t,actor,foot:p&&[...p],stride:s.stride?.[actor]||0,id:s.action,
   age:s.actionTime||0,index:s.index,gate,trade:s.tradeTime??s.watch,hoist:s.hoist||0,watch:s.watch||0,watching:s.watching}
 }
 function pause(){
  last=null;masterTo(0,.008);
  for(const v of voices)if(!v.ambient){v.volume=0;set(v.gain.gain,0,.006)}
 }
 function destroy(){
  for(const v of voices){v.src.onended=null;v.src.stop();v.src.disconnect();v.panner.disconnect()}
  voices.clear();beds.length=0;master.disconnect();
  ctx.close().catch(()=>{})
 }
 function inspect(){
  const list=[...voices];
  return {zone,wet,submerged,actorGain:cast.output.gain.value,
   actorVoices:list.filter(v=>v.actor).length,voices:list.length,
   mono:list.every(v=>v.src.buffer.numberOfChannels===1),hrtf:list.every(v=>v.panner.panningModel==='HRTF'),
   ducks,impulseLengths:ir.map(b=>b.length)}
 }
 return {ctx,update,pause,destroy,inspect,pure}
}

export function acoustics(){
 let active=null,disposed=false,suspendTimer;
 function shutdown(){
  const old=active;active=null;clearTimeout(suspendTimer);
  if(!old)return;
  old.pause();
  if(old.ctx.state==='running')setTimeout(old.destroy,68);else old.destroy()
 }
 function visibility(){
  clearTimeout(suspendTimer);
  const live=active;if(!live)return;
  if(document.hidden){
   live.pause();
   suspendTimer=setTimeout(()=>{
    if(live===active&&document.hidden)live.ctx.suspend().catch(()=>{})
   },64)
  }else live.ctx.resume().catch(()=>{if(live===active)shutdown()})
 }
 document.addEventListener('visibilitychange',visibility);
 return {
  get enabled(){return !!active},
  pure(value){active?.pure(value)},inspect(){return active?.inspect()??null},
  async toggle(){
   if(disposed)return false;
   if(active){shutdown();return false}
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return false;
   let ctx,live;
   try{
    ctx=new Audio({latencyHint:'interactive'});
    live=sceneAudio(ctx);active=live;
    await ctx.resume();
    if(active===live&&document.hidden)visibility();
    return active===live
   }catch{
    if(live===active&&live)shutdown();else if(!live)ctx?.close().catch(()=>{});
    return false
   }
  },
  update(s,camera,t,mode,feet){
   if(active&&!document.hidden)active.update(s,camera,t,mode,feet)
  },
  dispose(){
   if(disposed)return;
   disposed=true;document.removeEventListener('visibilitychange',visibility);shutdown()
  }
 }
}
