'use strict';
// Inputs are dry mono. World-space sources, listener, and impulse times use metres.
function soundstage08(ac,output){
 const make=(v=1)=>{const n=ac.createGain();n.gain.value=v;return n};
 const actorBus=make(),ambient=make(),effects=make(),duck=make(),objects=make();
 const meter=n=>{const a=ac.createAnalyser();a.fftSize=2048;n.connect(a);return a};
 const meters=[output,actorBus,ambient].map(meter),samples=new Float32Array(2048);
 function peak(a){
  a.getFloatTimeDomainData(samples);let high=0;
  for(const v of samples)high=Math.max(high,Math.abs(v));return +high.toFixed(6)
 }
 const set=(p,v,t=.042)=>p.setTargetAtTime(v,ac.currentTime,t);
 const fade=(p,v,t=.024)=>{
  const at=ac.currentTime,value=p.value;
  p.cancelScheduledValues(at);p.setValueAtTime(value,at);p.linearRampToValueAtTime(v,at+t)
 };
 ambient.connect(duck).connect(objects);effects.connect(objects);objects.connect(output);actorBus.connect(output);
 const surfaces={
  carriage:[.46,3.1,2.45,8.2],room:[.65,5.3,3,6.1],class:[1.04,9.9,4.2,9.6],
  hall:[1.55,14.1,4.2,12.2],open:[.33,19,12,32],canopy:[.74,12,4,25],
  shore:[.52,8,15,21],corridor:[.92,4.1,3.6,13.7]
 };
 const impulses=new Map(),attenuation={open:.067,canopy:.146,shore:.081,hall:.305,class:.242,room:.167,carriage:.199,corridor:.233};
 function impulse(id){
  if(impulses.has(id))return impulses.get(id);
  const [rt,...span]=surfaces[id],sr=ac.sampleRate;
  const ir=ac.createBuffer(2,Math.ceil(sr*rt),sr);
  const rand=rng08(id.length*883+Math.round(rt*135));
  for(let ear=0;ear<2;ear++){
   const out=ir.getChannelData(ear);
   let sum=0,lp=0;
   // Three paired early arrivals, followed by a progressively damped diffuse tail.
   for(let j=0;j<6;j++){
    const delay=(span[j%3]*(.78+.37*Math.floor(j/3))+(ear?.083:-.083)*(j%2?1:-1))/343;
    out[Math.floor(delay*sr)]=(j%2?-.54:.65)/(1+.17*j)
   }
   for(let i=Math.floor(sr*Math.min(...span)/343);i<out.length;i++){
    const t=i/sr/rt;
    lp+=(rand()*2-1-lp)*(.55-.47*t);
    out[i]+=lp*Math.exp(-6.908*t)*.134;
    sum+=out[i]**2
   }
   const scale=1/Math.sqrt(Math.max(1,sum+.72));
   for(let i=0;i<out.length;i++)out[i]*=scale
  }
  impulses.set(id,ir);return ir
 }
 const wet=new Map(),people=make(),beds=new Set(),short=new Set();
 people.connect(actorBus);
 function send(id,g,actor){
  const key=id+Number(actor);
  if(!wet.has(key)){
   if(g<=0)return;
   const src=actor?people:objects,sink=actor?actorBus:output;
   const c=ac.createConvolver(),mix=make(0);c.normalize=false;c.buffer=impulse(id);
   src.connect(c).connect(mix).connect(sink);wet.set(key,{src,c,mix,actor})
  }
  const w=wet.get(key);w.until=Infinity;set(w.mix.gain,g,.054)
 }
 function retire(key,w){
  w.src.disconnect(w.c);w.c.disconnect();w.mix.disconnect();wet.delete(key)
 }
 let zone='',wetLevel=0,hidden=false,forward=[0,0,-1];
 const blend=(v,l,r)=>{const t=clamp((v-l)/(r-l),0,1);return t*t*(3-2*t)};
 function acoustics(){
  const {x,y,z}=camera.position;
  let a='room',b='room',s=0;
  if(roomID==='station'||roomID==='watch'){
   a='open';b='canopy';s=1-blend(z,2.7,5.9);
   if(z< -2.6&&roomID==='station'){
    a='canopy';b='carriage';
    s=(1-blend(z,-3.51,-2.96))*blend(z,-7.5,-7.18)*blend(x,-5.56,-4.77)*(1-blend(x,20.4,21.5))*(1-blend(y,2.39,2.84))
   }
  }else if(roomID==='class'){a='class';b='corridor';s=blend(z,3.82,4.93)}
  else if(roomID==='life2')a=b='hall';
  else if(roomID==='life5')a=b='shore';
  else if(roomID==='life1'||roomID==='campus')a=b='open';
  const level={[a]:attenuation[a]*(1-s)};level[b]=(level[b]||0)+attenuation[b]*s;
  wetLevel=Object.values(level).reduce((a,b)=>a+b,0);zone=s>.5?b:a;
  for(const [id,g] of Object.entries(level)){
   if(g<.0001)continue;
   send(id,g,false);if(!hidden)send(id,g,true)
  }
  for(const [k,w] of wet){
   if(level[k.slice(0,-1)]>=.0001&&(!w.actor||!hidden))continue;
   if(w.until===Infinity){set(w.mix.gain,0,.048);w.until=ac.currentTime+.31}
   else if(w.until<ac.currentTime)retire(k,w)
  }
 }
 // Slab intersection along the finite direct path. Exclude a supporting
 // surface at the emitter and test actual ear height, not a top-down map.
 function blocked(p,q){
  const d=[q.x-p.x,q.y-p.y,q.z-p.z],v=[p.x,p.y,p.z];
  if(roomID==='station'&&(p.z+3.23)*(q.z+3.23)<0){
   const a=(-3.23-p.z)/d[2],x=p.x+a*d[0];
   const gap=clamp((elapsed-.12)/.90,0,1)*.93;
   if(![0,8.42,16.84].some(t=>Math.abs(x-t)<gap)||p.y+a*d[1]>2.128)return true
  }
  for(const o of obstacles){
   const lower=[o.x-o.w*.5,o.bottom,o.z-o.d*.5],upper=[o.x+o.w*.5,o.top,o.z+o.d*.5];
   let enter=.005,exit=.995;
   for(let k=0;k<3;k++){
    if(Math.abs(d[k])<1e-6){if(v[k]<lower[k]||v[k]>upper[k])exit=-1}
    else {
     const u=(lower[k]-v[k])/d[k],w=(upper[k]-v[k])/d[k];
     enter=Math.max(enter,Math.min(u,w));exit=Math.min(exit,Math.max(u,w))
    }
    if(enter>=exit)break
   }
   if(enter<exit&&exit<.995&&enter>.005)return true
  }
  return false
 }
 function vector(n,type,x,y,z){
  const vals=[x,y,z];
  for(const [i,k] of ['X','Y','Z'].entries())set(n[type+k],vals[i],.013)
 }
 function position(o){
  const p=o.p;
  if(o.bus&&layout.bus){p.x=layout.bus.position.x;p.z=layout.bus.position.z}
  const stop=blocked(camera.position,p);o.blocked=stop;
  vector(o.pan,'position',p.x,p.y,p.z);
  set(o.lp.frequency,stop?1170:Math.min(18400,ac.sampleRate*.45),.047);
  set(o.loss.gain,stop?.31:1,.052)
 }
 function point(p,r,kind){
  const lp=ac.createBiquadFilter(),pan=ac.createPanner(),loss=make();
  lp.type='lowpass';lp.Q.value=-2.6;
  pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=r;
  pan.maxDistance=125;pan.rolloffFactor=1.18;
  pan.positionX.value=p.x;pan.positionY.value=p.y;pan.positionZ.value=p.z;
  lp.connect(pan).connect(loss).connect(kind==='actor'?people:kind==='bed'?ambient:effects);
  const o={p,pan,lp,loss,kind,sources:new Set(),room:roomID};
  (kind==='bed'?beds:short).add(o);position(o);return o
 }
 function remove(o){
  o.lp.disconnect();o.pan.disconnect();o.loss.disconnect();beds.delete(o);short.delete(o)
 }
 function attach(o,s){
  o.sources.add(s);
  s.onended=()=>{o.sources.delete(s);if(!o.sources.size)setTimeout(()=>{if(!o.sources.size)remove(o)},65)}
 }
 function quiet(v){
  hidden=!!v;fade(actorBus.gain,hidden?0:1,.021);
  if(hidden){
   for(const o of short)if(o.kind==='actor')for(const s of o.sources)s.stop(ac.currentTime+.022);
   for(const [k,w] of wet)if(w.actor)retire(k,w)
  }
 }
 function frame(){
  const a=ac.listener,eye=camera.position,f=camera.getWorldDirection(v3()),u=v3(0,1,0).applyQuaternion(camera.quaternion);
  forward=f.toArray();vector(a,'position',eye.x,eye.y,eye.z);
  vector(a,'forward',f.x,f.y,f.z);vector(a,'up',u.x,u.y,u.z);
  acoustics();for(const o of beds)position(o);
  for(const o of short)if(o.room===roomID)position(o)
 }
 function lower(){
  fade(duck.gain,.33,.016);duck.gain.setTargetAtTime(1,ac.currentTime+.185,.123)
 }
 function inspect(){
  return {master:output.gain.value,actors:actorBus.gain.value,zone,wet:wetLevel,peak:peak(meters[0]),
   actorPeak:peak(meters[1]),ambientPeak:peak(meters[2]),rate:ac.sampleRate,forward,
   impulses:impulses.size,duck:duck.gain.value,beds:[...beds].filter(o=>!o.fading).map(o=>({
    ...o.p,pan:o.pan.panningModel,blocked:o.blocked,cutoff:o.lp.frequency.value,gain:o.loss.gain.value}))}
 }
 return {point,attach,quiet,frame,lower,inspect}
}
