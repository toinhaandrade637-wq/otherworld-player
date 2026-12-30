import {trace, length, paths, routes, clamp, mix, sample, smooth, height} from './layout.js'
// Scene order and hard boundaries are from V7.4.2. Interior cue times = previs.
export const acts=[
 [0,1,'01','营地 · 四季钟','十秒准备另计。六人从石环出发，先找花谷北口。'],
 [53,2,'02','春 · 开闸','林序选择闸边近路，预见五秒后转动铜轮。花根冲开，周之之触碰嫩芽石。'],
 [167,3,'03','春 · 回营前','春灯保留，闸仍开。06:00 六人回到营地，签到清零。'],
 [360,1,'04','夏 · 洪灾','暴雨切断旧路。花谷分队，林序逆流向北，其余五人往东。'],
 [485,3,'05','夏 · 关闸','林序先踩踏杆卸压。下游程希重塑木楔，陈默完整目睹并登记。'],
 [654,5,'06','夏 · 回营前','周之之按下雨滴石。低水和靠岸的浮桥留到下一轮。'],
 [720,1,'07','秋 · 倒木峡谷','涉过浅滩，到南岸等风倒木。五人先过，林序绑绳后过桥，亲手按下枯叶石。'],
 [1026,7,'08','秋 · 回营前','三灯齐亮，塔门仍闭。18:00 钟响后回营，冬季开门。'],
 [1080,1,'09','冬 · 冻河床','沿着春季冲开的藤口，走夏季留下的低位河床。冰封从后方逼近。'],
 [1330,6,'10','冬 · 树桥','陈默复刻重塑，把普通木楔压进桥脚卡槽，林序压住南端绳结，示意队友先过。'],
 [1410,6,'11','冬 · 最后三十秒','北端绳结松动。林序压住，周之之回拉半步，六人冲向高地。'],
 [1431,8,'12','冬 · 中央钟塔','六名真人全部入塔，停表 23:51。林序留下最后一格预见。']
]
export const seasonText=['春','夏','秋','冬'],seasonName=['疯长','洪灾','风暴','冰封']
export const mainLines=routes.map(trace)
export const solo=trace(['camp','gate','ridge','shore','ford','bank'])
const toFork=length(paths.camp),atGate=length(mainLines[0]),toRaft=toFork+length(paths.shore)
const far=length(mainLines[1]),toTree=length(mainLines[2])-length(paths.ledge)-22,offTree=toTree+22,altar=length(mainLines[2]),end=length(mainLines[3])
export const teams=['林序','周之之','程希','陈默','阿野','纪衡']
export const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':')
const sagAt=t=>smooth(1391.25,1392.25,t)
const pedalAt=t=>smooth(499,500,t)*(1-smooth(561,562,t))
// One stroke follows a passing spoke on the 642 mm radius rim. Slide back
// over the last part of the stroke to catch the next of the eight spokes.
// Both playback and rehearsal derive the hand from the actual gate lift.
export function wheelGrip(lift){
 const u=(lift*1.65*8)%1
 const angle=2.36-(Math.PI/4)*(u-smooth(.69,1,u)-.31)
 return [-51+.642*Math.cos(angle),9.05+.642*Math.sin(angle),-33.96]
}
export function state(t){
 const season=Math.min(3,Math.floor(t/360))
 const lift=smooth(135,146,t)*(1-smooth(572,580,t)),drop=smooth(580,620,t),fallT=smooth(875,881,t)
 const lights=Number(t>=164)+Number(t>=653)+Number(t>=1025)
 return {time:t,season,gate:lift>.01,lift,roots:t>=147,low:t>=620,drop,floating:t>=529,fallT,fallen:t>=881,lashing:t>=934&&t<944,tied:t>=944,wedge:t>=1352,lights,open:t>=1080&&lights===3,won:t>=1431,
  skills:[2-Number(t>=129),2,2-Number(t>=528),2-Number(t>=1352),2,2],
  // Keep fabrication and ownership independent of a hand withdrawing.
  keyForm:season===1?smooth(521,526.8,t):season===3?smooth(1345,1351.6,t):0,
  transfer:season===2?smooth(881,887,t):0,keySeat:season===3?smooth(1344,1344.8,t):0,
  impact:season===1?clamp((t-502)/8):0,sag:sagAt(t),
  handed:t>=887,preview:t>=129&&t<134,bypass:t>=500&&t<580,pedal:pedalAt(t),swept:t>=994,crack:t>=1330,registered:t>=528,
  cue:acts.findLastIndex(a=>t>=a[0])}
}
export const beats=[
 [[0,'从石环出发',1],[48,'北上花谷',2],[129,'预见 · 五秒',3],[139,'铜轮',3],[147,'冲开花根',3],[164,'嫩芽点亮',3],[359,'回营前',3]],
 [[360,'洪水入谷',1],[407,'一人向北，五人向东',2],[502,'踏杆卸压',3],[506,'浮木撞柱',3],[525,'木楔登记',5],[547,'浮桥过河',5],[576,'铜轮关闸',3],[616,'退水靠岸',5],[654,'雨滴点亮',5]],
 [[720,'低水回营',1],[823,'涉过浅滩',5],[878,'风倒巨木',6],[884,'桥前交楔',6],[925,'五人先过',6],[940,'绑绳加固',6],[990,'程希拨叶',7],[1026,'枯叶点亮',7],[1079,'三灯待冬',8]],
 [[1080,'开塔回营',1],[1186,'穿过藤口',2],[1263,'低位冻河',5],[1332,'桥面开裂',6],[1350,'陈默补楔',6],[1369,'南端稳绳',6],[1393,'纪衡伸手',6],[1410,'北锚压绳',6],[1410.8,'周之之回拉',6],[1421,'冲过高地',7],[1427,'奔向塔门',8],[1431,'六人入塔',8]]
]
// The timeline is evaluated from absolute seconds, including when scrubbing backwards.
// Centre-line distance never reverses. Small marks at work sites are local x/z moves.
// A bell is the only cut at which a character may teleport.
const byOrder=[[0,1,2,3,4,5],[0,1,2,3,4,5],[0,2,1,3,4,5],[3,5,4,2,1,0]]
const gatePad=atGate-Math.hypot(3.1,1),ridgeEnd=atGate+length(paths.ridge)
const kiosk=[[-55,8,-35],[44,1,56],[57,5,-30]]
const endMark=[4.62,3.66,2.76,.11,1.86,.98]
function progress(t,marks){
 for(let k=1;k<marks.length;k++){
  const [a,x]=marks[k-1],[b,y]=marks[k]
  if(t<=b)return mix(x,y,clamp((t-a)/(b-a)))
 }
 return marks.at(-1)[1]
}
function track(s,i){
 const r=byOrder[s].indexOf(i)
 const line=s===1&&!i?solo:mainLines[s],lim=length(line)
 const initial=3.1-1.24*r,fork=toFork-1.4*r
 const marks=[[0,initial],[s===3?12:4,initial]]
 if(s===0){
  // Stop to compare both roads. The preview from 129 to 134 precedes the turn.
  marks.push([44,fork],[53,fork],[115,!i?atGate:gatePad-(r-1)*1.26])
 }else if(s===1){
  // Cheng points upstream while the whole party is still in earshot.
  marks.push([43,fork],[50,fork])
  if(!i)marks.push([115,atGate],[221,atGate],[268,ridgeEnd],[275,ridgeEnd],[306,lim])
  else{
   const stop=toRaft-.65-(r-1)*1.12-(i===1?.06:0)
   // Zhou braces the west panel, Chen watches Cheng, then ties the joint.
   marks.push([128,stop],[170,stop],[193+2.6*r,toRaft+18],[276,toRaft+18],[288,far])
  }
 }else if(s===2){
  const queue=toTree-4.4-r*1.21
  marks.push([43,fork],[46,fork],[92,toRaft-1.48*r],[150,queue])
  if(!i){
   // Remain clear of the windthrow and of all five crossers. Approach only
   // after the last person has exited the north end, then kneel at the wraps.
   marks.push([203,queue],[212,toTree+1.21],[225,toTree+1.21],[246,offTree],[277,altar])
  }else{
   const start=168+1.9*r,landing=191+1.9*r,top=altar-(r-1)*1.8
   marks.push([start,queue],[start+5,toTree],[landing,offTree],
    [landing+4,offTree+5+(5-r)*1.24],[214,offTree+5+(5-r)*2.8],[245,top])
  }
 }else{
  // Regroup at the crest, then enter the frozen ford. Keep the back of the
  // queue on solid ground until Chen seats the wedge at the bridge foot.
  const queue=toTree-1.31*r-.32,crest=toFork*.5-r*1.4
  marks.push([43,crest],[58,crest],[95,fork],[106,fork],[174,toRaft-1.48*r],[240,queue])
  if(i===3)marks.push([247,queue],[249,toTree+.63],[274,toTree+.63])
  else marks.push([274+r,queue],[275+2.25*r,toTree])
  // The autumn wraps are still present. Lin braces them from the
  // southern side first and does not reach the north knot until 23:28.
  if(i===0)marks.push([288,toTree+1.21],[290,toTree+1.21])
  marks.push([302.5+5.1*r,offTree])
  if(i===5)marks.push([308.6,offTree+.98],[313.1,offTree+1.07])
  const waiting=offTree+[0,1.41,3.3,7.56,4.72,6.14][i]
  // Ji waits at arm's reach for Aye. Lin remains the last person through.
  if(i!==0)marks.push([[0,325,320,312,321,320][i],waiting])
  marks.push([330,waiting],[331,waiting],[351,lim-endMark[i]])
 }
 return {line,marks,lim,r}
}
const staging=byOrder.map((_,s)=>teams.map((_,i)=>track(s,i)))
// Sample exactly the same two triangles per 0.8 m square as the valley floor.
// Float32 positions matter where the nearest path changes across two pads.
// Only terrain vertices are cached. Bridges and terraces are evaluated per step.
const floorCache=new Map()
function vertex(i,j){
 const key=i*1024+j
 if(!floorCache.has(key))floorCache.set(key,Math.fround(height(Math.fround(i*.8),Math.fround(j*.8))))
 return floorCache.get(key)
}
export function footing(x,z,s,pontoon,fallen,sag=0){
 if(Math.abs(x+88)<6&&Math.abs(z-101)<6){
  // The walk, editorial, and rehearsal rigs use the same stone apron.
  const lip=Math.abs(Math.hypot(x+88,z-101)-5)
  if(lip<.44)return 4+(s===3?.116:.089)*smooth(.44,.23,lip)
 }
 if(pontoon&&x>=14&&x<=32&&Math.abs(z-51)<=1.04)return 2.45
 if(fallen&&Math.abs(x-50)<1.1&&z<21.75&&z> -1.68){
  // Ease over the lip by one boot length. The north knot itself stays fixed.
  return 3+(.066-.12*sag)*smooth(.14,-.1,z)*smooth(-1,-.74,z)
 }
 for(let k=0;k<kiosk.length;k++){
  const [ax,ay,az]=kiosk[k],dist=Math.hypot(x-ax,z-az)
  if(k>s||dist>2.74)continue
  return ay+.082*smooth(2.69,2.49,dist)+.117*smooth(2.32,2.12,dist)+.117*smooth(1.96,1.76,dist)
 }
 const i=Math.floor(x/.8),j=Math.floor(z/.8),u=x/.8-i,v=z/.8-j
 const b=vertex(i,j+1),d=vertex(i+1,j)
 const y=u+v<1?vertex(i,j)*(1-u-v)+v*b+u*d:vertex(i+1,j+1)*(u+v-1)+(1-u)*b+(1-v)*d
 return s===3?Math.max(.27,y):y
}
function position(t,s,i,withFeet=true){
 const {line,marks,lim,r}=staging[s][i]
 const d=progress(t-s*360,marks)
 let [x,z,y,theta]=sample(line,d)
 if(d<0) z-=d
 // Centre-line progression can be stationary while someone steps forward to
 // a plinth, aside to let the queue pass, or half a step back for a teammate.
 let stride=d
 const shift=(a,b,dx,dz=0)=>{
  const f=smooth(a,b,t)
  x+=dx*f;z+=dz*f;stride+=Math.hypot(dx,dz)*f
 }
 const go=(a,b,X,Z,H)=>{
  const f=smooth(a,b,t)
  stride+=Math.hypot(X-x,Z-z)*f
  x=mix(x,X,f);z=mix(z,Z,f)
  if(H!=null)y=mix(y,H,f)
 }
 // Open on a shallow horseshoe, then merge into the narrow north exit.
 const onset=s===3?12:4
 const departure=1-smooth(onset,onset+6,t-s*360)
 x+=[-.58,1.53,-3.23,2.89,-1.58,.39][r]*departure
 // Use the width of the approach trail. Sample a tangent over three metres
 // so that changing the side of a bend does not snap a body sideways.
 const lane=(a,b,c,e,width=1)=>smooth(a,b,d)*(1-smooth(c,e,d))*width
 let spread=lane(2,13,toFork-13,toFork-2)
 if(!s||s===1&&!i)spread+=lane(toFork+5,toFork+11,atGate-26,atGate-14,.82)
 else spread+=lane(toFork+5,toFork+11,toRaft-16,toRaft-7)
 if(s>1)spread+=lane(toRaft+8,toRaft+15,toTree-30,toTree-15,.85)
 if(spread){
  const [u,v]=sample(line,d-1.5),[U,V]=sample(line,d+1.5)
  const f=spread*[-.52,.64,-.81,.48,-.32,.76][r]/Math.hypot(U-u,V-v)
  x-=f*(V-v);z+=f*(U-u)
 }
 // Arc around the nearest stump as the right rank exits the fire circle.
 if(x>-88.45&&x<-85&&z>92&&z<98){
  x-=.396*smooth(98,95.7,z)*smooth(92,94.5,z)*smooth(-88.45,-87.35,x)
 }
 if(!s){
  if(i>1)x+=[0,0,-1.38,1.63,-.92,1.63][i]*smooth(102,114,t)
  if(i===0)go(118,119,-51.36,-33.42)
  if(i===1)go(158,161,-55,-34.02)
 }
 if(s===1){
  if(!i){
   const k=1-smooth(580,581,t)
   const h=smooth(565,566,t)
   go(476,477,mix(-51.86,-51.36,h),mix(-33.105,-33.42,h))
   // The operating mark no longer follows him after he turns back.
   stride=d+Math.hypot(.04,.105)*smooth(476,477,t)+Math.hypot(.5,.315)*h+Math.hypot(.54,.42)*(1-k)
   if(t>=580){
    const p=sample(line,d)
    x=mix(p[0],x,k);z=mix(p[1],z,k)
   }
  }else{
   // Approach the open side of the two sawhorses. Until the deck is
   // launched nobody walks through a door panel or a pair of trestles.
   const stepIn=smooth(488,490,t),side=i>3?.07:0
   z-=1.12*smooth(toRaft-11,toRaft-6,d)*(1-stepIn)+side*stepIn*(1-smooth(529,531,t))
   stride+=(1.12-side)*stepIn
   // The five leave the deck before the first drop. Fan out on the dry east lip.
   const dock=[[0,0],[33.25,51.43],[33.49,49.91],[32.54,49.82],[32.35,51.85],[32.42,50.94]]
   const [X,Z]=dock[i],arrive=553+2.6*r
   const gather=[[0,0],[44,56.98],[42.1,52.6],[40.88,52.5],[41.91,59.08],[39.4,52.92]]
   go(arrive,arrive+2.65,X,Z,2.45-(X-32)*.136)
   if(t>=636){
    const [ex,ez]=gather[i],g=smooth(636,648,t)
    stride=toRaft+18+1.12+Math.hypot(X-32,Z-51)+g*Math.hypot(ex-X,ez-Z)
    x=mix(X,ex,g);z=mix(Z,ez,g);y=mix(y,1,g)
    if(i===1)z+=1.05*Math.sin(g*Math.PI)
    if(i===4)z+=2.5*Math.sin(g*Math.PI)
   }
  }
 }
 if(s===2){
  if(!i){
   shift(870,873,.91,.14);shift(887,889,.46);shift(923,928,-.58,-.14);shift(945,951,-.79)
   shift(968,976,.92);shift(1008,1012,-.92)
   go(1015,1018,55.3,-28.08);go(1018,1021,57,-29.02)
  }else{
   if(i===2){shift(870,873,-.28,.18);shift(887,890,.28,-.18)}
   shift(951,962,-.83)
   if(i===2){
    go(971,974,55.22,-28.14);go(974,977,56.95,-29.02)
    go(995,998,57.91,-27.26)
   }
  }
 }
 if(s===3){
  if(i===0){shift(1366.25,1368,.79);shift(1370,1372,-.79)}
  if(i===3){shift(1326,1328,.64);shift(1354,1356,-.64)}
  if(i===1){shift(1410,1411,0,.65);shift(1411,1414,0,-.65)}
  // Unfold into two files before the threshold, without snapping to another lane.
  const row=r%2?-.65:.65
  x+=smooth(end-13,end-6,d)*row
 }
 if(!withFeet)return {x,z}
 y=footing(x,z,s,t>=529&&t<=580,t>=881,sagAt(t))
 return {x,y,z,d:clamp(d,0,lim),stride,lim,theta}
}
const cues=[
 [[0,133.2,147,'wheel'],[1,161,167,'touch',[-55,9.19,-34.572]]],
 [[0,499,562,'pedal',[-51.74,8.16,-33.49]],[0,570,581,'wheel'],
 [1,515,529,'hold',[13.84,2.95,51.14]],
 [4,512,529,'tie',[9.99,2.95,51.48]],[5,515,529,'hold',[8.87,2.95,51.48]],
 [2,520,528,'crouch',[11.67,3.05,51.08]],[3,519,528,'crouch',[11.67,3.05,51.08]],[3,528,529,'tie',[11.67,2.98,51.08]],
 [4,572,579.9,'tie',[31.92,2.55,51.925]],[4,629,635,'signal',[31.8,3.82,51.82]],
 [0,628.1,634.8,'signal',[8.46,4.04,51]],
 [1,649,656,'touch',[44,2.19,56.428]]],
 [[0,881,887,'pass',[51.74,4.02,25.63]],[2,881,887,'pass',[51.74,4.02,25.63]],
 [0,934,945,'tie',[51.08,3.055,19.581]],[2,981,994,'crouch',[57,6.19,-29.572]],
 [0,1022,1028,'touch',[57,6.19,-29.572]]],
 [[3,1344,1354,'crouch',[50.975,3.224,20.37]],[0,1368,1370,'tie',[51.08,3.055,19.581]],[0,1409.5,1410.47,'tie',[50.45,3.29,-.72]],[0,1410.47,1411.12,'pull',[50,3.89,-1.28]],
 [4,1392.68,1393.8,'pull',[50,4.09,-1.49]],[5,1392.5,1393.8,'pull',[50,4.09,-1.49]],
 [1,1410.48,1411.12,'pull',[50,3.89,-1.28]]]
]
export function actor(t,i){
 const s=clamp(Math.floor(t/360),0,3),lo=s*360,hi=lo+359.999999
 const a=position(t,s,i),b=position(Math.max(lo,t-.18),s,i,false),c=position(Math.min(hi,t+.18),s,i,false)
 const dx=c.x-b.x,dz=c.z-b.z,move=Math.hypot(dx,dz)
 let theta=move>.002?Math.atan2(dx,dz):a.theta
 let reach=0,pose=i===0&&t>=129&&t<133.2?'preview':'idle',target=null
 if(s===1&&i===2&&t>=403&&t<=410){
  // Point from the actual fork toward the upstream road.
  pose='signal';reach=smooth(403,404,t)*(1-smooth(409,410,t))
  target=[a.x+.12,a.y+1.42,a.z-.54]
  theta=Math.atan2(.12,-.54)
 }
 for(const [id,start,stop,act,p] of cues[s]){
  if(i!==id||t<start||t>stop)continue
  const span=Math.min(.8,(stop-start)*.25)
  reach=smooth(start,start+span,t)*(1-smooth(stop-span,stop,t))
  pose=act;target=act==='wheel'?wheelGrip(state(t).lift):p
  if(act==='pull'){
   const b=position(t,s,i<2?1-i:(i===4?5:4),false)
   target=[(a.x+b.x)*.5,p[1],(a.z+b.z)*.5]
  }
  const facing=act==='pedal'?Math.PI:Math.atan2(target[0]-a.x,target[2]-a.z)
  theta+=reach*Math.atan2(Math.sin(facing-theta),Math.cos(facing-theta))
  break
 }
 const footTarget=pose==='pedal'?[target[0],target[1]+.078*(1-pedalAt(t)),target[2]]:null,footReach=footTarget?reach:0
 if(footTarget){reach=0;target=null}
 return {...a,theta,footReach,footTarget,speed:move/.36,moving:move>.005,inside:s===3&&a.z<=-60.37999999&&Math.abs(a.x-44)<=1.6,pose,reach,target}
}
export function allowed(k,st){
 switch(k){
  case 'shore':return st.roots
  case 'pontoon':return st.floating&&st.drop===0
  case 'ford':return st.low
  case 'log':return st.fallen&&(!st.crack||st.wedge)
  case 'tower':return st.open
  case 'bypass':return st.season===0
  case 'ridge':return st.season===1
  default:return true
 }
}
