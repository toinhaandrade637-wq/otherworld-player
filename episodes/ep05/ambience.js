// All sounds are non-musical Web Audio effects generated on the user's device.
// No media downloads. The context is created in a click handler only.
function acoustics05(){
 let ctx,bus,reverb,room,filter,noise,sources,active=false,last,step=0,parity=0,epoch=0;
 const clamp=x=>Math.min(1,Math.max(0,x));
 function aim(p,a,b,c){
  const t=ctx.currentTime;
  if(p.positionX){
   for(const [k,v] of [['positionX',a],['positionY',b],['positionZ',c]])p[k].setTargetAtTime(v,t,.023)
  }else p.setPosition(a,b,c)
 }
 function make(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)throw Error('No Web Audio');
  ctx=new AC({latencyHint:'interactive'});
  bus=ctx.createGain();bus.gain.value=0;
  const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=6;
  bus.connect(limiter);limiter.connect(ctx.destination);
  room=ctx.createGain();filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=3500;filter.connect(bus);
  reverb=ctx.createConvolver();
  const impulse=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*1.35),ctx.sampleRate);
  let seed=52187;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
  for(let j=0;j<2;j++){
   const a=impulse.getChannelData(j);
   for(let i=0;i<a.length;i++)a[i]=i<.016*ctx.sampleRate?0:rnd()*Math.exp(-6.2*i/a.length)
  }
  reverb.buffer=impulse;room.connect(reverb);reverb.connect(filter);
  noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
  let samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=rnd();
  sources=[];
 }
 function emitter(f,q,range,rate=1,continuous=true){
  let a=ctx.createBufferSource(),b=ctx.createBiquadFilter(),p=ctx.createPanner(),g=ctx.createGain();
  p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=range;p.rolloffFactor=1.6;p.maxDistance=220;
  b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.buffer=noise;a.loop=continuous;a.playbackRate.value=rate;
  a.connect(b);b.connect(g);g.connect(p);p.connect(bus);p.connect(room);g.gain.value=0;
  return {a,b,p,g}
 }
 function pulse(pos,kind){
  // Each impact has a short contact transient and a separate material tail.
  const [base,decay,vol]=({foot:[147,.12,.44],stop:[351,.24,.67],strike:[1070,.47,.46],puff:[2390,.38,.17]})[kind];
  const t=ctx.currentTime;
  for(let j=0;j<2;j++){
   const {a,b,p,g}=emitter(j?base:base*2.81,j?5.2:1.35,4,1,false);
   aim(p,pos.x,pos.y,pos.z);
   const d=j?decay:decay*.29,dt=t+j*.009;
   b.frequency.setTargetAtTime((j?.72:1.9)*base,dt,d*.44);
   g.gain.setValueAtTime(.0001,dt);g.gain.linearRampToValueAtTime(vol*(j?1:.4),dt+.009);
   g.gain.exponentialRampToValueAtTime(.0001,dt+d);
   a.onended=()=>{a.disconnect();b.disconnect();g.disconnect();p.disconnect()};
   a.start(dt,((++parity)*.079)%2);a.stop(dt+d+.025)
  }
 }
 function mount(world){
  function loop(x,y,z,f,q,range,gain,r){
   const item=emitter(f,q,range,r);
   aim(item.p,x,y,z);item.g.gain.value=gain;
   item.a.start(0,sources.length*.183);sources.push(item);
  }
  loop(-75,6,8,122,4,8,.29,.88);       // workshop line shaft
  loop(20,9,-120,79,6,12,.54,.91);     // axle pit
  loop(0,-18.4,48,739,.72,14,.103,.71);// canal
  loop(20,3,7,201,3,8,.25,1.12);       // moving bridge
  loop(0,0,0,3160,.79,3.25,.05,1.17);   // nearest active valve
  loop(0,0,0,190,1.3,3.2,0,.8);        // nearest rolling chassis
 }
 function tick(cam,w,mode,motion,muted){
  if(!active||!w||!cam||!ctx)return;
  const t=ctx.currentTime,at=cam.position,l=ctx.listener;
  const ease=(a,v,r=.073)=>a.setTargetAtTime(v,t,r);
  ease(bus.gain,muted?0:.58);
  if(muted){last=null;return}
  const f=cam.getWorldDirection(V()),up=V(0,1,0).applyQuaternion(cam.quaternion);
  aim(l,at.x,at.y,at.z);
  if(l.forwardX){
   for(const [k,v] of [['forwardX',f.x],['forwardY',f.y],['forwardZ',f.z],['upX',up.x],['upY',up.y],['upZ',up.z]])ease(l[k],v,.018)
  }else l.setOrientation(f.x,f.y,f.z,up.x,up.y,up.z);
  const indoor=clamp((17-Math.abs(at.x+75))*.25)*clamp((34-Math.abs(at.z-14))*.25)*clamp((17-at.y)*.35);
  const hall=clamp((24-Math.hypot(at.x-20,at.z+120))*.22)*clamp((at.y-4)*.45);
  ease(room.gain,.085+.64*indoor+.85*hall,.22);ease(filter.frequency,1820+1510*indoor+2660*hall,.23);
  const s=w.state,{k,f:u}=s,[shaft,axle,water,bridge,steam,roller]=sources;
  ease(shaft.g.gain,.32+.115*Math.sin(7.9*t)**4);
  ease(axle.g.gain,k===22&&motion?.91:.36);
  ease(bridge.g.gain,s.opening>.001&&s.opening<.999?.84:.07);
  const closest=(a,get)=>a.reduce((b,v)=>!b||get(v).distanceToSquared(at)<get(b).distanceToSquared(at)?v:b,null);
  const jet=closest(w.road.vents,v=>v[0])?.[0];
  if(jet){aim(steam.p,jet.x,jet.y,jet.z);ease(steam.g.gain,.065+.207*Math.pow(.5+.5*Math.sin(2.25*t),4))}
  const car=closest([...w.vehicles.cars,w.vehicles.combo].filter(v=>v.visible),v=>v.position);
  if(car)aim(roller.p,car.position.x,car.position.y+.32,car.position.z);
  const continuity=last&&last.mode===mode&&t-last.t<2.8;
  const linked=continuity&&last.k===k&&u>=last.u&&motion;
  const speed=linked&&car&&car===last.car?car.position.distanceTo(last.pos)/Math.max(.015,t-last.t):0;
  ease(roller.g.gain,.39*clamp(speed/3.3));ease(roller.b.frequency,109+clamp(speed/10)*342);
  if(linked&&u>last.u){
   const crossed=x=>last.u<x&&x<=u;
   if(k===9&&crossed(14/19))pulse(w.vehicles.cars[0].position,'stop');
   if(k===8&&crossed(.89)&&jet)pulse(jet,'puff');
   if((k===12||k===14)&&crossed(.5))pulse(w.baton.position,'strike');
   if(k===19&&crossed(.72))pulse(w.vehicles.core.position,'stop');
   if(k===20&&Math.floor(u*10+.14)>Math.floor(last.u*10+.14))pulse(w.vehicles.combo.position,'stop');
   if(k===21&&crossed(.91)||k===22&&s.lamp&&!last.lamp)pulse(w.vehicles.core.position,'strike');
  }
  if(continuity&&mode==='walk'){
   step+=Math.min(1.3,at.distanceTo(last.eye));
   if(step>.76){step%=.76;pulse({x:at.x,y:at.y-1.56,z:at.z},'foot')}
  }else step=0;
  last={k,u,t,car,mode,pos:car?.position.clone(),eye:at.clone(),lamp:s.lamp}
 }
 function hush(){last=null;if(ctx&&bus)bus.gain.setTargetAtTime(0,ctx.currentTime,.025)}
 function dispose(){active=false;epoch++;if(ctx){ctx.close().catch(()=>{});ctx=null}last=null}
 async function toggle(w){
   if(active){dispose();return false}
   const seq=++epoch;
   try{
    make();mount(w);await ctx.resume();
    if(epoch!==seq)return false;
    active=true;last=null;return true
   }catch(e){dispose();throw e}
 }
 return {tick,toggle,hush,dispose,get on(){return active}}
}
