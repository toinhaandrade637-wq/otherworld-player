import {cast,next,playingBeat} from './rules.js';
import {dist,route,way,seat,chairs,chairZ,basketPosition,scaleSeat,benchCenter,banks,gates} from './route.js';

const colors=['#f6d9a6','#ee846a','#dfa3d7','#83acd8','#c1d9e0','#ff693f'];
const X=x=>168+x*22,Y=z=>162+z*22;
export function readPlan(e){
 const r=e.currentTarget.getBoundingClientRect();
 return [((e.clientX-r.left)*960/r.width-168)/22,((e.clientY-r.top)*350/r.height-162)/22]
}
// Preview only stationary, actionable beats. Moving furniture is allowed
// to settle first. A pause preserves the exact route already swept on foot.
export function preview(s,paused){
 const task=next(s);
 if(!task||playingBeat(s)||s.watching||s.closing)return null;
 const [actor,key,operation]=task,from=s.people[actor],to=way[key];
 if(dist(from,to)<=.001){
  if(operation==='swap')return {actor,exchange:true,points:[from,seat(s)]};
  return {actor,points:[]}
 }
 return {actor,points:paused||route(from,to,s,actor)||[]}
}
export function diagram(s,mode,feet,path,walking,pending){
 const c=document.getElementById('diagram').getContext('2d');
 c.save();c.fillStyle='#152c3b';c.fillRect(0,0,960,350);
 c.lineCap=c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
 function rect(x,z,w,h,color='#94775d'){c.fillStyle=color;c.fillRect(X(x),Y(z),w*22,h*22)}
 function title(x,z,t,size=25,color='#ffedc7'){
  c.fillStyle=color;c.font='bold '+size+'px "Noto Sans CJK SC",sans-serif';c.fillText(t,X(x),Y(z))
 }
 const deck='#ceb693',wood='#55392e',block='#79624f',water='#1a3b4b';
 rect(-8,0,44,9,water);
 for(let j=0;j<8;j++)for(let i=0;i<13;i++)
  rect(-7+3.6*i+.9*Math.sin(i+j*1.6),.51+j*1.1,1.15,.07,'#244858');
 // Dark edges show the width of the model, pale bands give the clear passage.
 rect(-6,-4.48,40,4.48);
 rect(-5.56,-4.09,39.16,3.78,deck);
 for(const [i,name] of ['01 渡口','02 旧饭桌','03 卖梦婆婆','05 秤铺','06 记忆当铺'].entries()){
  rect(i*7-1.8,-5.42,3.6,.94,wood);
  title(i*7,-6.35,name)
 }
 for(const [i,x] of chairs.entries())rect(x-.23,chairZ(s,i)-.21,.46,.42,wood);
 for(const x of gates){
  rect(x-.65,0,1.3,2.02);rect(x-.33,-.32,.66,2.68,deck);
  rect(x-.73,.89,1.46,.22,s.closed?'#ed5546':'#7e653f')
 }
 rect(-3.5,2,7,3.6);rect(-3.03,2.34,6.06,2.72,deck);
 for(const x of gates)rect(x-.33,1.95,.66,.42,deck);
 for(const z of [3.2,5.44])rect(-1.76,z-.09,3.52,.18,'#254d5e');
 const [bx,bz]=benchCenter(s);rect(bx-.52,bz-.15,1.04,.3,wood);
 for(const x of banks){
  rect(x-.9,0,1.8,4);rect(x-.55,-.32,1.1,4.34,deck);
  rect(x-3.5,4,7,2.6);rect(x-3.08,4.34,6.16,1.02,deck);
  rect(x-.55,3.97,1.1,.39,deck);rect(x-1.05,5.68,2.1,.6,wood)
 }
 rect(17.08,4.34,.84,1.02,deck);
 rect(17.92,0,1.56,1.14,block);rect(18.1,1.55,1.2,.83,wood);
 rect(4.25,.03,.5,.41,wood);title(5.62,.91,'水尺',21);
 title(17.79,3.22,'接货斗',20);
 title(0,6.75,'离港客船');title(17.5,7.72,'04   修秤船   ·   绘图船');
 title(31,1.8,'北 ↑',23);
 rect(28.5,4.41,5,.11,'#d0c094');
 for(const x of [28.5,31,33.5])rect(x-.05,4.21,.1,.45,'#d0c094');
 title(31,5.57,'5 m',21);
 for(const [x,z] of [seat(s),scaleSeat(s)])rect(x-.22,z-.19,.44,.38,wood);
 const [cx,cz]=basketPosition(s);
 c.fillStyle='#946136';c.beginPath();c.arc(X(cx),Y(cz),6,0,2*Math.PI);c.fill();
 if(pending?.points.length>1){
  const jump=pending.exchange,pts=pending.points;
  c.save();c.beginPath();
  for(const [x,z] of pts)c.lineTo(X(x),Y(z));
  c.setLineDash(jump?[1,9]:[8,7]);
  c.lineWidth=7;c.strokeStyle=jump?'#122832':'#713b20';c.stroke();
  c.lineWidth=3.6;c.strokeStyle=jump?'#75f1ef':'#ffd19b';c.stroke();
  c.restore();
  const [x,z]=pts.at(-1);
  c.lineWidth=3;c.strokeStyle=jump?'#75f1ef':'#713b20';
  c.beginPath();c.arc(X(x),Y(z),10,0,Math.PI*2);c.stroke()
 }
 if(walking&&path.length>1){
  c.beginPath();for(const [x,z] of path)c.lineTo(X(x),Y(z));
  c.strokeStyle='#7e391f';c.lineWidth=8;c.stroke();c.strokeStyle='#ff9c48';c.lineWidth=4;c.stroke();
  const [x,z]=path.at(-1);
  c.beginPath();c.arc(X(x),Y(z),8,0,2*Math.PI);
  c.fillStyle='#ffaf5f';c.fill();c.strokeStyle='#813f22';c.lineWidth=3;c.stroke()
 }
 c.canvas.style.cursor=mode==='walk'?'crosshair':'default';
 const p=mode==='play'?(s.hidePeople?[]:s.people):[...(s.figures?s.people:[]),feet];
 p.forEach(([x,z],i)=>{
  if(mode==='play'&&i===(pending?.actor??s.moving)){
   c.beginPath();c.arc(X(x),Y(z),11,0,2*Math.PI);c.strokeStyle='#fff9d9';c.lineWidth=2;c.stroke();
  }
  c.beginPath();c.arc(X(x),Y(z),7,0,2*Math.PI);
  c.fillStyle=mode!=='play'&&i===p.length-1?'#fff':colors[i];c.fill();c.lineWidth=2;c.strokeStyle='#182733';c.stroke()
 });
 c.restore();
 const list=document.getElementById('cast');
 if(mode!=='play'||s.hidePeople){if(list.childElementCount)list.replaceChildren();return}
 if(!list.childElementCount)for(const [i,name] of cast.entries()){
  const row=document.createElement('div'),mark=document.createElement('span');
  mark.style.color=colors[i];mark.textContent='● '+name+'　';
  row.append(mark,document.createTextNode(''));list.append(row)
 }
 for(const [i,[x,z]] of p.entries()){
  const row=list.children[i].lastChild;
  const value=s.coins[i]+' 枚　'+(s.names.includes(cast[i])?'已亲登':s.tickets[i]?'有票':'待取票')+'　'+x.toFixed(1)+' / '+z.toFixed(1)+' m';
  if(row.data!==value)row.data=value
 }
}
