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
 wrapper.className='floorplan';wrapper.append(c);parent.append(wrapper);c.width=600;c.height=462;
 const ctx=c.getContext('2d'),[l,r,b,t]=layout.bounds,wide=t-b>(r-l)*1.3,
 scale=Math.min((wide?360:560)/(r-l),(wide?560:360)/(t-b));
 ctx.fillStyle='#0f1d23';ctx.fillRect(0,0,600,462);ctx.save();
 ctx.translate(300,200);ctx.rotate(wide?-Math.PI/2:0);ctx.scale(scale,scale);ctx.translate(-(l+r)/2,-(b+t)/2);
 ctx.fillStyle='#263b43';ctx.fillRect(l,b,r-l,t-b);
 ctx.save();ctx.beginPath();ctx.rect(l,b,r-l,t-b);ctx.clip();
 // Every cell is one metre. Keep grid, obstacle and route under the same transform.
 for(let axis=0;axis<2;axis++){
  for(let k=Math.ceil(axis?b:l);k<=(axis?t:r);k++){
   ctx.beginPath();
   if(axis){ctx.moveTo(l,k);ctx.lineTo(r,k)}else{ctx.moveTo(k,b);ctx.lineTo(k,t)}
   ctx.strokeStyle=k%5?'#354d55':'#42626c';ctx.lineWidth=(k%5?1:1.8)/scale;ctx.stroke()
  }
 }
 ctx.fillStyle='#82959a';obstacles.forEach(o=>ctx.fillRect(o.x-o.w/2,o.z-o.d/2,o.w,o.d));ctx.restore();
 const dot=(p,color,rad)=>{ctx.beginPath();ctx.arc(p.x,p.z,rad/scale,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()};
 const target=liveActs.includes(story.act)&&preview===null?goalFoot():null;
 const path=target&&route(feet,target);let length=0,prev=feet;
 if(path){
  ctx.beginPath();ctx.moveTo(feet.x,feet.z);
  for(const p of path){ctx.lineTo(p.x,p.z);length+=distance(prev,p);prev=p}
  ctx.strokeStyle='#ffce85';ctx.lineWidth=4/scale;ctx.stroke();
 }
 if(target)dot(target,'#ff9f59',11);
 ctx.save();ctx.translate(feet.x,feet.z);ctx.rotate(-heading);
 ctx.beginPath();ctx.moveTo(0,-22/scale);ctx.lineTo(-7/scale,-10/scale);ctx.lineTo(7/scale,-10/scale);ctx.closePath();
 ctx.fillStyle='#eff8fe';ctx.fill();ctx.restore();dot(feet,'#f8fffc',8);
 ctx.restore();
 const metres=[1,2,5,10,20].find(m=>m*scale>=67)||20;
 const x=23,y=430,len=metres*scale;
 ctx.strokeStyle='#ebf1f5';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x,y-9);ctx.lineTo(x,y);
 ctx.lineTo(x+len,y);ctx.lineTo(x+len,y-9);ctx.stroke();ctx.font='21px system-ui';ctx.fillStyle='#e4edf0';
 ctx.fillText(metres+' m',x+len+12,y+4);
 ctx.textAlign='right';ctx.fillText('一格 1 m     视高 1.60 m',577,y+4);
 c.setAttribute('aria-label','实际行走平面，白点为人物，橙色线为当前路线');
 const text=document.createElement('p');text.textContent=path?'白点和箭头是人物位置与朝向。沿路线到橙点还需 '+length.toFixed(2)+' 米。':'白点和箭头是人物位置与朝向，浅色区域为障碍物。';wrapper.append(text)
}
