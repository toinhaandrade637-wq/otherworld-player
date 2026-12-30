import {cast} from './rules.js';
import {seat,chairs} from './route.js';
const colors=['#f6d9a6','#ee846a','#dfa3d7','#83acd8','#c1d9e0','#ff693f'];
export function diagram(s,mode,feet,path,walking){
 const c=document.getElementById('diagram').getContext('2d');
 const X=x=>Math.round(128+x*23),Y=z=>Math.round(169+z*23);
 c.fillStyle='#163344';c.fillRect(0,0,960,350);
 function rect(x,z,w,h,color='#b69e7c'){c.fillStyle=color;c.fillRect(X(x),Y(z),w*23,h*23)}
 function title(x,z,t,size=21){
  c.fillStyle='#f5e4bd';c.font='bold '+size+'px "Noto Sans CJK SC",sans-serif';c.textAlign='center';c.fillText(t,X(x),Y(z))
 }
 rect(-5.55,-4.42,41.5,4.42);
 for(const x of [-2.5,0,2.5]){rect(x-.65,0,1.3,2);if(s.closed)rect(x-.65,.91,1.3,.18,'#a32329')}
 rect(-3.4,2,6.8,3.6);rect(-1.8,3.12,3.6,.16,'#2b424e');
 for(const x of [14,21]){
  rect(x-.9,0,1.8,4);rect(x-3.5,4,7,2.6);rect(x-1,5.7,2,.85,'#5a4939')
 }
 for(const [i,t] of ['渡口票亭','旧饭桌摊','卖梦婆婆摊','秤铺','记忆当铺'].entries())title(i*7,-5.28,t);
 for(const [i,x] of chairs.entries())rect(x-.24,-(i<s.chairs?4.12:3.48)-.24,.48,.48,'#6c4737');
 const [x,z]=seat(s);rect(x-.21,z-.21,.42,.42,'#784633');
 title(0,7,'客船');title(14,3.22,'修秤船');title(21,3.22,'绘图船');title(31,2.62,'北 ↑');
 if(walking){c.beginPath();for(const [x,z] of path)c.lineTo(X(x),Y(z));c.strokeStyle='#ff8a35';c.lineWidth=6;c.stroke()}
 const p=mode==='play'?s.people:[feet];
 p.forEach(([x,z],i)=>{c.beginPath();c.arc(X(x),Y(z),8.5,0,Math.PI*2);c.fillStyle=colors[i];c.fill();c.lineWidth=3;c.strokeStyle='#132330';c.stroke()});
 document.getElementById('cast').textContent=mode==='play'?cast.map((n,i)=>n+'　'+s.coins[i]+' 枚　'+(s.names.includes(n)?'已亲登':s.tickets[i]?'有票':'待取票')+'　'+s.people[i].map(v=>v.toFixed(1)).join(' / ')).join('\n'):''
}
