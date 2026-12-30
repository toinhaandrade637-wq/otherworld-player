'use strict';
// Foley only. The same actor and step always produce the same envelope on replay.
const foley08=(()=>{
 let ac,bus,on=true,source;
 function start(){
  if(!on||!window.AudioContext||!navigator.userActivation?.hasBeenActive)return;
  try{
   if(!ac){
    ac=new AudioContext();bus=ac.createGain();bus.gain.value=.195;bus.connect(ac.destination);
    source=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const v=source.getChannelData(0);
    let seed=6719;for(let i=0;i<v.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;v[i]=seed/2147483648-1}
   }
   if(ac.state==='suspended')ac.resume().catch(()=>{})
  }catch{on=false}
 }
 function burst(f,t,d,a,Q=.5,attack=.007){
  let s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=source;b.type='bandpass';b.frequency.value=f;b.Q.value=Q;
  let at=ac.currentTime+t;g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(a,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+d);
  s.connect(b).connect(g).connect(bus);s.start(at,t%.32);s.stop(at+d)
 }
 function event(s){
  start();if(!ac||!on)return;
  const a=s.act,i=s.who,n=s.phase;
  if(a==='begin'||a==='arrival'||a==='gate'){burst(940,0,1.1,.34,1.4,.25);burst(220,.69,.29,.64);return}
  if(a==='key'){for(let k=0;k<8;k++)burst(3250+k*228,k*.034,.29,.87,38);return}
  if(a==='invite'){burst(3600,0,.21,.23);burst(4100,.14,.14,.19);return}
  if(a==='open'||a==='pass'||a==='choice'){burst(260,0,.19,.54);burst(1811,.075,.112,.28);return}
  if(a!=='life')return;
  if(i===0){
   if(n===5)burst(3800,0,2,.19,.53,.42);
   [1920,2711,5495].forEach((f,k)=>burst(f,n===5?1.29:k*.034,.45,1.32,97))
  }
  if(i===1){if(n===0||n===2){burst(195,0,.53,1.16);burst(3200,0,.24,.64);burst(412,.16,.53,.32)}else burst(1450,0,.37,.41)}
  if(i===2&&n<=4){for(let k=0;k<104;k++)burst(870+1800*Math.abs(Math.sin(k*7.3)),k*.017+.036*Math.sin(k),.109,.083+.064*Math.sin(k*4.71)**2)}
  if(i===3||i===4){burst(3870,0,.163,.37);burst(1920,.08,.126,.3)}
  if(i===5){burst(350,0,2.42,.5,.7,.53);burst(2300,.18,.52,.18)}
 }
 return {event,get on(){return on},toggle(){on=!on;if(on)start();if(bus)bus.gain.value=on?.195:0}}
})();
// Render the actual navigation graph in plan, without moving the avatar.
function plan08(parent){
 const wrapper=document.createElement('div'),c=document.createElement('canvas');
 wrapper.className='floorplan';wrapper.append(c);parent.append(wrapper);c.width=600;c.height=400;
 const ctx=c.getContext('2d'),[l,r,b,t]=layout.bounds,wide=t-b>(r-l)*1.3,
 scale=Math.min((wide?360:560)/(r-l),(wide?560:360)/(t-b));
 ctx.fillStyle='#0f1d23';ctx.fillRect(0,0,600,400);
 ctx.translate(300,200);ctx.rotate(wide?-Math.PI/2:0);ctx.scale(scale,scale);ctx.translate(-(l+r)/2,-(b+t)/2);
 ctx.fillStyle='#263b43';ctx.fillRect(l,b,r-l,t-b);
 ctx.save();ctx.beginPath();ctx.rect(l,b,r-l,t-b);ctx.clip();
 ctx.fillStyle='#708288';obstacles.forEach(o=>ctx.fillRect(o.x-o.w/2,o.z-o.d/2,o.w,o.d));ctx.restore();
 const dot=(p,color,rad)=>{ctx.beginPath();ctx.arc(p.x,p.z,rad/scale,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()};
 const target=liveActs.includes(story.act)&&preview===null?goalFoot():null;
 const path=target&&route(feet,target);let length=0,prev=feet;
 if(path){
  ctx.beginPath();ctx.moveTo(feet.x,feet.z);
  for(const p of path){ctx.lineTo(p.x,p.z);length+=distance(prev,p);prev=p}
  ctx.strokeStyle='#ffce85';ctx.lineWidth=4/scale;ctx.stroke();
 }
 if(target)dot(target,'#ff9f59',11);dot(feet,'#f8fffc',8);
 const text=document.createElement('p');text.textContent=path?'白点是人物，橙点是操作位。沿可行路线还需 '+length.toFixed(2)+' 米。':'白点是人物当前位置，浅色区域为障碍物。';wrapper.append(text)
}
