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
  if(a==='arrival'){
   burst(680,0,.98,.31,1,.19);burst(220,.79,.24,.48);
   for(let k=0;k<4;k++)burst(3495-k*111,.26+k*.41,.15,.31,28);return
  }
  if(a==='gate'){
   // Only the selected threshold resolves into a close sound.
   if(i===0)for(let k=0;k<3;k++)burst(2480+491*k,.071*k,.41,.82,61);
   if(i===1){burst(680,0,.34,.58);burst(194,.12,.39,.34)}
   if(i===2)for(let k=0;k<38;k++)burst(872+1474*Math.abs(Math.cos(k*2.2)),k*.023,.12,.113);
   if(i===3)burst(260,.12,.69,.31,1.8,.046);
   if(i===4)for(let k=0;k<9;k++)burst(484+11*k,.031*k+.003*k*k,.087,.41,1.8);
   if(i===5)burst(528,0,1.88,.32,.79,.36);
   return
  }
  if(a==='key'){for(let k=0;k<8;k++)burst(3250+k*228,k*.034,.29,.87,38);return}
  if(a==='invite'){burst(3600,0,.21,.23);burst(4100,.14,.14,.19);return}
  if(a==='open'||a==='pass'){burst(260,0,.19,.54);burst(1811,.075,.112,.28);return}
  if(a!=='life')return;
  if(i===0){
   if(n===5)burst(3800,0,2,.19,.53,.42);
   [1920,2711,5495].forEach((f,k)=>burst(f,n===5?1.29:k*.034,.45,1.32,97))
  }
  if(i===1){if(n===0||n===2){burst(195,0,.53,1.16);burst(3200,0,.24,.64);burst(412,.16,.53,.32)}else burst(1450,0,.37,.41)}
  if(i===2&&n<=4){for(let k=0;k<104;k++)burst(870+1800*Math.abs(Math.sin(k*7.3)),k*.017+.036*Math.sin(k),.109,.083+.064*Math.sin(k*4.71)**2)}
  if(i===3){burst(n===1||n===3?239:1360,0,.23,.39);burst(675,.08,.143,.25)}
  if(i===4){burst(3870,0,.163,.37);burst(1920,.08,.126,.3)}
  if(i===5){burst(350,0,2.42,.5,.7,.53);burst(2300,.18,.52,.18)}
 }
 // Reuse the seeded mono buffer. The emitter is in the set, not locked to
 // screen left/right. Pan and loss follow both the shot and the walking camera.
 let beds=[],zone='',lastWalk=null,stride=0,side=1,clock=-1;
 function clear(){
  for(const b of beds){
   b.gain.gain.setTargetAtTime(0,ac.currentTime,.064);
   b.node.stop(ac.currentTime+.41)
  }
  beds=[];zone='';lastWalk=null;stride=0
 }
 function bed(x,z,hz,width,level,r,pulse){
  const node=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
  const pan=ac.createStereoPanner();
  node.buffer=source;node.loop=true;node.playbackRate.value=.81+.061*beds.length;
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=width;gain.gain.value=0;
  node.connect(filter).connect(gain).connect(pan).connect(bus);node.start(0,.347*beds.length);
  beds.push({x,z,level,r,pulse,node,gain,pan})
 }
 function localize(){
  const now=ac.currentTime;
  const bearing=camera.rotation.y;
  for(const b of beds){
   const dx=b.x-camera.position.x,dz=(b.z==='bus'?layout.bus.position.z:b.z)-camera.position.z,d=Math.max(.45,Math.hypot(dx,dz));
   const loss=1/(1+(d/b.r)**2);
   const pan=clamp((dx*Math.cos(bearing)-dz*Math.sin(bearing))/d,-1,1);
   const wave=.69+.21*Math.sin(now*b.pulse)+.1*Math.cos(now*1.68*b.pulse);
   b.pan.pan.setTargetAtTime(.92*pan,now,.067);
   b.gain.gain.setTargetAtTime(b.level*loss*wave,now,.094)
  }
 }
 function frame(){
  if(!ac||!on||ac.state!=='running')return;
  const place=roomID+'-'+layout.sky+(roomID==='station'&&story.act==='gate'&&preview===null?story.who:'');
  if(place!==zone){
   clear();zone=place;
   if(roomID==='station'||roomID==='watch'){
    bed(-5,15,3200,.76,.086,3.3,1.4);bed(13.63,'bus',144,1.75,.75,6,.57);
    bed(.3,-6,214,1.4,.23,5,.75);bed(-11,3,561,.63,.13,9,.71);
    if(roomID==='station'&&story.act==='gate'&&preview===null){
     const i=story.who;
     bed(gates08[i],27.7,[1870,344,1388,728,247,450][i],1.33,.156,4,[1.6,3,7,2.1,21,.79][i])
    }
   }else if(roomID==='life5'){
    bed(-4,-7,271,.56,.44,13,.92);bed(7,-4,1100,.7,.127,12,.89);bed(-8,1,1568,.6,.081,10,1.08)
   }else if(roomID==='class'||roomID==='pavilion'){
    bed(-5,0,360,.74,.138,7,.65);bed(1,3,119,2,.103,7,.5)
   }else if(roomID==='campus'||roomID==='life1'){
    bed(-5,1,726,.66,.123,22,1.11);bed(4,-19,239,.96,.134,32,1.27)
   }else{
    bed(0,-3,242,1.07,.102,6,.48);
    if(roomID==='life0')bed(2.8,-1,2110,.87,.042,4,.89);
    if(roomID==='life4'&&layout.sky==='day')bed(-.8,-1,187,3,.243,2.55,31)
   }
  }
  localize();
  if(roomID==='station'&&preview===null&&story.act==='city'&&elapsed>=2&&clock!==token){
   clock=token;for(const f of [709,1361,2013])burst(f,.05,1.84,1.31,92)
  }
  if(lastWalk&&lastWalk.key===token&&shot===-1){
   const d=distance(lastWalk,feet);
   const run=roomID==='life1'&&path08Now;
   if(d<4)stride+=d;
   if(stride>=(run?1.77:.735)){
    stride=0;side*=-1;
    const wood=['life0','life3','life4'].includes(roomID),soft=roomID==='campus'||roomID==='life1';
    burst((wood?157:soft?213:329)+side*13,0,.173,soft?.36:.56,1.13);
    burst((soft?939:wood?1322:2460)+side*82,.037,.113,.125,.93,.016)
   }
  }else stride=0;
  lastWalk={...feet,key:token}
 }
 function pause(paused){
  if(!ac)return;
  if(paused)ac.suspend().catch(()=>{});
  else if(on)start()
 }
 function dispose(){if(ac){clear();ac.close().catch(()=>{});ac=null}}
 return {event,start,frame,pause,dispose,get on(){return on},toggle(){on=!on;if(on)start();else clear();if(bus)bus.gain.value=on?.195:0}}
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
