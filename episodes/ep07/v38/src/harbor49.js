// Environmental sound is deliberately outside the evidence and REC buses.
// No microphone, sampled music, identity cue or simulated scoring input.
(function(G){
'use strict';
G.EP07Harbor49=function({T,cam,ship}){
 let ac,out,filter,send,enabled=false,parked=false,inside=false,nodes=[],revision=0;
 const V=(...a)=>new T.Vector3(...a),eye=V(),point=V();
 const fade=(v,to,t=.14)=>v.setTargetAtTime(to,ac.currentTime,t);
 function level(){if(!ac)return;fade(out.gain,enabled&&!parked&&!document.hidden?.54:0,.09)}
 function park(b){parked=b;level()}
 function build(){
  const AC=G.AudioContext||G.webkitAudioContext;if(!AC)return;
  ac=new AC();out=ac.createGain();out.gain.value=0;out.connect(ac.destination);
  filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=6500;filter.Q.value=.32;filter.connect(out);
  // Small early reflections inside the steel cabin. Taps have no feedback
  // and remain inaudible outdoors. Distances are a sound design estimate.
  send=ac.createGain();send.gain.value=0;filter.connect(send);
  for(const [s,g] of [[.011,.16],[.021,.11],[.039,.065],[.061,.032]]){
   const tap=ac.createDelay(.15),gain=ac.createGain();tap.delayTime.value=s;gain.gain.value=g;send.connect(tap);tap.connect(gain);gain.connect(out)
  }
  const rate=ac.sampleRate;
  for(const [x,z,freq,volume,duration] of [[-10,-3.9,670,.47,8.3],[11,4.15,1230,.39,9.7],[-14,0,87,.52,7.13],[0,-1,310,.17,11.37]]){
   const b=ac.createBuffer(1,Math.floor(rate*duration),rate),a=b.getChannelData(0);
   let brown=0;
   for(let i=0;i<a.length;i++){
    const r=Math.random()-.5; brown=.985*brown+.047*r;
    const t=6.2831853*i/a.length;
    const swell=Math.pow(.5+.27*Math.sin(t*2)+.16*Math.sin(t*3+1.2)+.07*Math.cos(7*t),2);
    a[i]=(freq<100?brown*1.28:r)*(.16+.83*swell)*Math.min(1,i/1600,(a.length-i-1)/1600);
   }
   const src=ac.createBufferSource(),pan=ac.createStereoPanner(),bp=ac.createBiquadFilter(),gain=ac.createGain();
   bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=freq<100?.85:.54;
   src.buffer=b;src.loop=true;gain.gain.value=0;src.connect(bp);bp.connect(pan);pan.connect(gain);gain.connect(filter);src.start();
   nodes.push({x,z,src,pan,gain,volume});
  }
  document.addEventListener('visibilitychange',level);
  G.addEventListener('pagehide',()=>park(true));G.addEventListener('pageshow',()=>park(false));
 }
 let last;
 function update(s,mode,showCast,key,moving){
  last=[s,mode,showCast,key,moving];if(!enabled||parked||!ac)return;
  cam.updateMatrixWorld();ship.updateWorldMatrix(true,false);
  const hull=ship.getObjectByName('ship.v6.physical_hull_center')||ship;
  hull.worldToLocal(eye.copy(cam.position));
  inside=['darkbox','cabin','corridor','handoff','relay38'].includes(key)&&Math.abs(eye.x)<20&&Math.abs(eye.z)<5.1&&Math.abs(eye.y)<5.8;
  fade(filter.frequency,inside?865:6200);fade(send.gain,inside?.95:.018);
  for(let i=0;i<nodes.length;i++){
   const n=nodes[i];point.set(n.x,0,n.z).applyMatrix4(hull.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
   const dist=point.length(),hullGain=1/(1+dist*.086);
   // Camera-space azimuth automatically reverses below the membrane.
   fade(n.pan.pan,.92*point.x/Math.max(1,dist));
   const sea=i===3?.47+.45*hullGain:hullGain;
   fade(n.gain.gain,n.volume*sea*(inside?.53:1)*(i===2?s.docked?.12:.97:1));
   if(i===2)fade(n.src.playbackRate,s.docked?.66:1.02,.42);
  }
 }
 async function toggle(){
  const n=++revision;
  try{
   if(!ac)build();if(!ac)return;
   if(!enabled)await ac.resume();
   if(n!==revision)return enabled;
   enabled=!enabled;level();update(...(last||[{},'upper',true,'dock',false]));return enabled;
  }catch{enabled=false;level();}
 }
 return {update,toggle,park,stats:()=>({enabled,inside,parked,sources:nodes.length})};
};
})(window);
