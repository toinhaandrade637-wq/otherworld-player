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
 [1330,6,'10','冬 · 树桥','陈默复刻重塑，把普通木楔压进桥脚卡槽，桥面暂时稳定。'],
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
const pedalAt=t=>smooth(499,500,t)*(1-smooth(561,562,t))
export function state(t){
 const season=Math.min(3,Math.floor(t/360))
 const lift=smooth(135,146,t)*(1-smooth(572,580,t)),drop=smooth(580,620,t),fallT=smooth(875,881,t)
 const lights=Number(t>=164)+Number(t>=653)+Number(t>=1025)
 return {time:t,season,gate:lift>.01,lift,roots:t>=147,low:t>=620,drop,floating:t>=529,fallT,fallen:t>=881,lashing:t>=934&&t<944,tied:t>=944,wedge:t>=1352,lights,open:t>=1080&&lights===3,won:t>=1431,
  bypass:t>=500&&t<580,pedal:pedalAt(t),swept:t>=994,crack:t>=1330,registered:t>=528,
  cue:acts.findLastIndex(a=>t>=a[0])}
}
export const beats=[
 [[0,'从石环出发',1],[48,'北上花谷',2],[129,'预见 · 五秒',3],[139,'铜轮',3],[147,'冲开花根',3],[164,'嫩芽点亮',3],[359,'回营前',3]],
 [[360,'洪水入谷',1],[407,'一人向北，五人向东',2],[502,'踏杆卸压',3],[525,'木楔登记',5],[547,'浮桥过河',5],[576,'铜轮关闸',3],[616,'退水靠岸',5],[654,'雨滴点亮',5]],
 [[720,'低水回营',1],[823,'涉过浅滩',5],[878,'风倒巨木',6],[884,'桥前交楔',6],[925,'五人先过',6],[940,'绑绳加固',6],[990,'程希拨叶',7],[1026,'枯叶点亮',7],[1079,'三灯待冬',8]],
 [[1080,'开塔回营',1],[1186,'穿过藤口',2],[1263,'低位冻河',5],[1332,'桥面开裂',6],[1350,'陈默补楔',6],[1393,'纪衡伸手',6],[1410,'北锚压绳',6],[1410.8,'周之之回拉',6],[1421,'冲过高地',7],[1427,'奔向塔门',8],[1431,'六人入塔',8]]
]
// The timeline is evaluated from absolute seconds, including when scrubbing backwards.
// Centre-line distance never reverses. Small marks at work sites are local x/z moves.
// A bell is the only cut at which a character may teleport.
const byOrder=[[0,1,2,3,4,5],[0,4,2,3,1,5],[0,2,1,3,4,5],[3,5,4,2,1,0]]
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
 const marks=[[0,3.1-1.24*r],[s===3?12:4,3.1-1.24*r],[s===3?106:44,toFork-1.40*r]]
 if(s===0){
  marks.push([115,!i?atGate:gatePad-(r-1)*1.26])
 }else if(s===1){
  if(!i)marks.push([115,atGate],[221,atGate],[268,ridgeEnd],[275,ridgeEnd],[318,lim])
  else{
   const stop=toRaft-.65-(r-1)*1.12
   marks.push([128,stop],[169,stop],[193+2.6*r,toRaft+18],[260,toRaft+18],[282,far])
  }
 }else if(s===2){
  const queue=toTree-4.4-r*1.21
  marks.push([92,toRaft-1.48*r],[150,queue],[175,queue])
  if(!i)marks.push([212,toTree+1.21],[225,toTree+1.21],[246,offTree],[292,altar])
  else marks.push([183+1.6*r,toTree],[201+1.6*r,offTree],[245,altar-(r-1)*1.8])
 }else{
  const queue=toTree-1.31*r-.32
  marks.push([174,toRaft-1.48*r],[240,queue],[272,queue],[276+2.25*r,toTree],[302.5+5.1*r,offTree],
   [330,offTree+([0,1.41,3.3,7.56,4.72,6.14][i])],[331,offTree+([0,1.41,3.3,7.56,4.72,6.14][i])],
   [351,lim-endMark[i]] )
 }
 if(s===3 && i===3){
  // The wedge fits the southern foot, 0.63 m past the lip. He never steps back.
  marks.splice(5,2,[249,toTree+.63],[274,toTree+.63])
 }
 if(s===3 && i===5) marks.splice(8,0,[312.7,offTree+.98],[313.75,offTree+1.25])
 return {line,marks,lim,r}
}
const staging=byOrder.map((_,s)=>teams.map((_,i)=>track(s,i)))
// A half-metre bilinear footprint avoids discontinuous changes between adjacent
// nearest-path and pad samples at the fork. Cache only terrain, never actor state.
const floorCache=new Map()
function supportingY(x,z){
 const u=Math.floor(2*x),v=Math.floor(2*z)
 const at=(i,j)=>{
  const key=i*2048+j
  if(!floorCache.has(key))floorCache.set(key,height(i/2,j/2))
  return floorCache.get(key)
 }
 const row=j=>mix(at(u,j),at(u+1,j),2*x-u)
 return mix(row(v),row(v+1),2*z-v)
}
function position(t,s,i,withFeet=true){
 const {line,marks,lim,r}=staging[s][i]
 const d=progress(t-s*360,marks)
 let [x,z,y,theta]=sample(line,d)
 if(d<0) z-=d
 const shift=(a,b,dx,dz=0)=>{let f=smooth(a,b,t);x+=dx*f;z+=dz*f}
 const go=(a,b,X,Z,H)=>{let f=smooth(a,b,t);x=mix(x,X,f);z=mix(z,Z,f);if(H!=null)y=mix(y,H,f)}
 // Open on a shallow horseshoe, then merge into the narrow north exit.
 const departure=1-smooth(4,10,t-s*360)
 x+=[-.45,1.6,-2.35,2.8,-1.95,.54][r]*departure
 if(!s){
  if(i>1)x+=[0,0,-1.38,1.63,-.92,1.63][i]*smooth(102,114,t)
  if(i===0)go(116,120,-51.47,-33.44)
  if(i===1)go(154,161,-55,-34.02)
 }
 if(s===1){
  if(!i){
   const k=1-smooth(580,582,t)
   const h=smooth(561,569,t)
   go(473,479,mix(-51.86,-51.47,h),mix(-33.23,-33.44,h))
   if(t>=580){
    const p=sample(line,d)
    x=mix(p[0],x,k);z=mix(p[1],z,k)
   }
  }else{
   // The five leave the deck before the first drop. Fan out on the dry east lip.
   const dock=[[0,0],[32.35,51.85],[33.49,49.91],[32.54,49.82],[33.25,51.43],[32.42,50.94]]
   const [X,Z]=dock[i],arrive=553+2.6*r
   const gather=[[0,0],[44,56.98],[42.1,52.6],[40.88,52.5],[41.91,59.08],[39.4,52.92]]
   go(arrive,arrive+2.65,X,Z,2.45-(X-32)*.136)
   if(t>=620){
    const [ex,ez]=gather[i],g=smooth(620,642,t)
    x=mix(X,ex,g);z=mix(Z,ez,g);y=mix(y,1,g)
    if(i===1)z+=1.24*Math.sin(g*Math.PI)
    if(i===4)z+=3.3*Math.sin(g*Math.PI)
   }
  }
 }
 if(s===2){
  if(!i){
   shift(858,869,1.16);shift(918,924,-.37);shift(945,951,-.79)
   shift(968,976,.92);shift(1008,1012,-.92)
   go(1013,1017,55.3,-28.08);go(1017,1022,57,-29.02)
  }else{
   shift(951,962,-.83)
   if(i===2){
    go(968,973,55.22,-28.14);go(973,979,56.95,-29.02)
    go(994,1003,57.91,-27.26)
   }
  }
 }
 if(s===3){
  if(i===3){shift(1321,1329,.64);shift(1353,1358,-.64)}
  if(i===1){shift(1410,1411,0,.65);shift(1411,1414,0,-.65)}
  // Unfold into two files before the threshold, without snapping to another lane.
  const row=r%2?-.65:.65
  x+=smooth(end-13,end-6,d)*row
 }
 if(!withFeet)return {x,z}
 // The bridge surfaces have their own support height. Elsewhere match the actual banks.
 if(!(s===1&&x>=14&&x<=32&&Math.abs(z-51)<1.1)&&!(x>30&&z<21&&z> -1)){
  y=supportingY(x,z)
  if(s===3)y=Math.max(.27,y)
 }else if(s===1)y=2.45
 // Step height is shared by the three stone terraces. Blend over a shoe length.
 for(let k=0;k<kiosk.length;k++){
  const [ax,ay,az]=kiosk[k],dist=Math.hypot(x-ax,z-az)
  if(k>s||dist>2.74)continue
  y=ay+.082*smooth(2.69,2.49,dist)+.117*smooth(2.32,2.12,dist)+.117*smooth(1.96,1.76,dist)
 }
 return {x,y,z,d:clamp(d,0,lim),lim,theta}
}
const cues=[
 [[0,132,147,'wheel',[-51.46,9.49,-33.96]],[1,161,167,'touch',[-55,9.19,-34.572]]],
 [[0,499,562,'pedal',[-51.74,8.16,-33.49]],[0,570,581,'wheel',[-51.46,9.49,-33.96]],
 [2,520,528,'crouch',[11.67,3.05,51.08]],[3,519,529,'crouch',[11.67,3.05,51.08]],
 [0,628.1,634.8,'signal',[8.46,4.04,51]],
 [1,649,656,'touch',[44,2.19,56.428]]],
 [[0,881,887,'pass',[51.74,4.02,25.63]],[2,881,887,'pass',[51.74,4.02,25.63]],
 [0,934,945,'tie',[51.21,3.09,19.66]],[2,981,994,'crouch',[57,6.19,-29.572]],
 [0,1022,1028,'touch',[57,6.19,-29.572]]],
 [[3,1344,1354,'crouch',[50.975,3.224,20.37]],[0,1409.5,1411.15,'tie',[50.45,3.12,-.72]],
 [4,1392.5,1393.8,'pull',[50,4.09,-1.49]],[5,1392.5,1393.8,'pull',[50,4.09,-1.49]],
 [1,1410.48,1411.12,'pull',[50,3.89,-1.28]]]
]
export function actor(t,i){
 const s=clamp(Math.floor(t/360),0,3),lo=s*360,hi=lo+359.999999
 const a=position(t,s,i),b=position(Math.max(lo,t-.18),s,i,false),c=position(Math.min(hi,t+.18),s,i,false)
 const dx=c.x-b.x,dz=c.z-b.z,move=Math.hypot(dx,dz)
 let theta=move>.002?Math.atan2(dx,dz):a.theta
 let reach=0,pose='idle',target=null
 for(const [id,start,stop,act,p] of cues[s]){
  if(i!==id||t<start||t>stop)continue
  const span=Math.min(.8,(stop-start)*.25)
  reach=smooth(start,start+span,t)*(1-smooth(stop-span,stop,t))
  pose=act;target=p
  if(act==='pull'){
   const b=position(t,s,i===1?0:(i===4?5:4),false)
   target=[(a.x+b.x)*.5,p[1],(a.z+b.z)*.5]
  }
  const facing=act==='pedal'?Math.PI:Math.atan2(target[0]-a.x,target[2]-a.z)
  theta+=reach*Math.atan2(Math.sin(facing-theta),Math.cos(facing-theta))
  break
 }
 const footTarget=pose==='pedal'?[target[0],target[1]+.078*(1-pedalAt(t)),target[2]]:null,footReach=footTarget?reach:0
 if(footTarget){reach=0;target=null}
 return {...a,theta,footReach,footTarget,moving:move>.005,inside:s===3&&a.z<=-60.37999999&&Math.abs(a.x-44)<=1.6,pose,reach,target}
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
