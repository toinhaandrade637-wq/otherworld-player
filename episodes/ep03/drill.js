// EP03 director rehearsal. Coordinates in layout order (x, z, walking height).
// Score is a reference performance. In this module changes are committed by contact,
// never inferred from the jump cuts or timestamp of that performance.
import {paths,trace,length,sample,dist,clamp,smooth} from './layout.js?v=30'
import {teams,seasonText,allowed,state as opening,clock,wheelGrip,footing} from './score.js?v=30'

// Staging value only. The script specifies the 45 s rescue, not the speed of ice.
const frostWindow=20
const all=[0,1,2,3,4,5], five=all.slice(1)
const instructions={
 start:'十秒准备',gate:'六人前往水闸',turn:'林序预见五秒后转动铜轮',spring:'周之之按嫩芽石',
 split:'花谷分队',vent:'林序踏杆卸压',copy:'程希重塑 · 陈默登记',raft:'五人搭浮桥',
 cross:'五人渡河',close:'林序关闸',drain:'退水 · 林序沿石脊返回',summer:'周之之按雨滴石',
 ford:'涉浅滩到南岸',fall:'风倒巨树 · 程希递楔',ahead:'五人先过桥',tie:'林序绑绳后过桥',
 clear:'程希拨开落叶',autumn:'林序按枯叶石',ice:'穿藤口走冻河床',crack:'检查桥脚裂缝',
 wedge:'陈默复刻 · 卡入木楔',bridge:'林序稳住南绳 · 六人过桥',press:'林序压住北端绳结',
 pull:'周之之回拉林序',enter:'六人冲入钟塔',risk:'演练冰封出局',rescue:'林序持续按杆',
 replace:'改由阿野按杆',release:'松开救援杆',reset:'重新排演'
}
const script=[
 ['gate','turn','spring'],
 ['split','vent','copy','raft','cross','close','drain','summer'],
 ['ford','fall','ahead','tie','clear','autumn'],
 ['ice','crack','wedge','bridge','press','pull','enter']
]
const wrong={
 gate:['turn','还在营地。铜轮在花谷北面的水闸旁。'],turn:['spring','花根遮住嫩芽石，水闸还没开。'],
 spring:['close','现在关闸会中断水流。先由周之之按下嫩芽石。'],
 split:['cross','尚未到河边。林序走上游，其他五人到西岸。'],
 vent:['close','水压太高，直接转轮有卷入危险。先踩旁通踏杆。'],
 copy:['raft','普通木楔还没压成卡扣，陈默也需要完整观察这次操作。'],
 raft:['cross','洪水未退，桥脚还没有固定。'],cross:['close','五人没有渡完，退水会让浮桥移位。'],
 close:['summer','雨滴石尚在水下，先转动上游铜轮。'],
 drain:['summer','闸门已经关闭，水位还没退到雨滴石以下。'],
 summer:['cross','浮桥已经靠岸。夏祭坛在东岸。'],
 ford:['ahead','先沿低水位河床到峡谷南岸。'],fall:['ahead','峡谷还未接通，等巨树倒下。'],
 ahead:['tie','先把木楔交给林序，其余五人先过。'],tie:['autumn','林序仍在南岸，树桥没有加固。'],
 clear:['autumn','枯叶石被落叶盖住。先让程希拨开。'],
 autumn:['enter','秋祭坛还没有点亮，冬季第一声钟响才开塔。'],
 ice:['enter','塔门已开，仍要从花谷、河床和树桥实际抵达。'],
 crack:['bridge','桥脚出现响声。检查承重点再继续。'],
 wedge:['bridge','裂缝仍在扩张，需要陈默复刻重塑，把普通木楔压入卡槽。'],
 bridge:['enter','全员仍在峡谷南岸。先通过加固的树桥。'],
 press:['enter','北端的结正在松开，先让林序压住。'],
 pull:['enter','林序还在压绳结，其他五人进塔无法完成判定。'],
 enter:['turn','水闸已经关闭。所有人都要跨过塔门。']
}
const gateStand=[-51.47,-33.44,8],springStone=[-55,-34.57,9.19],rainStone=[44,56.43,2.19],leafStone=[57,-29.57,6.19]
const wheel=[-51.46,-33.96,9.49],lever=[-51.74,-33.49,8.2],chip=[11.67,51.08,3.05],anchor=[50.45,-.72,3.29]
const work=[null,[13.84,51.14,2.95],chip,[11.67,51.08,2.98],[9.99,51.48,2.95],[8.87,51.48,2.95]]
const southStands=[[52.61,24.54,3],[50.02,24.81,3],[51.71,26.16,3],[50.52,26,3],[52.14,27.34,3],[49.01,27.83,3]]
const west=[null,...five.map(i=>[13.35-1.12*(i-1)-(i===1?.06:0),i>3?50.93:51,2.45])]
const high=[[55.2,-30.31,5.32],[52.99,-31.12,5],[55.93,-28.15,5.32],[52.93,-29.78,5],[55.32,-27.04,5],[52.88,-28.6,5]]
const east=[[38.8,53.95,1.23],[42.4,57.5,1.2],[41.5,53.01,1],[40.4,57.45,1],[40.45,54.56,1.1],[38.2,56.42,1.2]]
const justNorth=[[50.44,-.21,3],[49.64,-1.43,3],[50.51,-3.66,3],[49.68,-5.44,3],[50.4,-2.04,3],[49.56,-2.61,3]]
const holderPoint=[49.05,24,3.91]
const rescueLanes={0:[50.29,23.42,3],4:[49.06,26.05,3]}
const position=a=>[a.x,a.z,a.y]
const actorAt=(i)=>({name:teams[i],x:paths.camp[0][0]+(i%2?-.58:.58),z:paths.camp[0][1]+(Math.floor(i/2)-1)*1.05,y:4,d:0,
 theta:Math.PI,moving:false,inside:false,pose:'idle',target:null,reach:0})
const entered=a=>a.z<=-60.38+1e-8&&Math.abs(a.x-44)<=1.6&&a.y>=6.97

export function createDrill(){
 let st,actors,stage,prepared,busy,queue,done,shot,detail,message,active,elapsed,rescueUsed
 function reset(){
  st={...opening(0),out:-1,iceProgress:0,holder:-1,rescue:0,swept:false,knot:false,pulled:false,pass:0,skills:[2,2,2,2,2,2]}
  actors=all.map(actorAt);stage=0;prepared=done=busy=detail=rescueUsed=false
  queue=[];shot=1;active='';elapsed=0;message='先观察地形。准备时间不计入二十四分钟。'
 }
 reset()
 const next=()=>!prepared?'start':st.out>=0?'rescue':script[st.season][stage]||'bell'
 const stop=()=>actors.forEach((a,i)=>{
  a.moving=false;a.speed=0;a.pose=i===st.out?'frozen':'idle';a.reach=0;a.target=null;a.footTarget=null;a.footReach=0;st.pedal=0
 })
 function fail(reason){
  done=true;busy=false;queue=[];message=reason;st.won=false;stop()
 }
 function bell(){
  const s=st.season
  st.time=(s+1)*360
  if(s===3)return fail('24:00 终钟。只有 '+actors.filter(a=>a.inside).length+' 人入塔，挑战失败。')
  if(st.lights<=s)return fail(clock(st.time)+' 钟响。'+seasonText[s]+'祭坛未亮，挑战失败。')
  st.season++;st.transfer=st.keyForm=st.keySeat=0;st.cue=[0,3,6,8][st.season];st.open=st.season===3&&st.lights===3
  stage=0;actors=all.map(actorAt);st.pass=0;st.impact=0;shot=1;detail=false
  busy=false;queue=[];active=''
  message=seasonText[st.season]+'季开始，六人回营，签到清零。'+['','闸开，花根已冲开。','闸闭，低水位与靠岸浮桥保留。','三灯已亮，树桥加固，钟塔开放。'][st.season]
 }
 function face(a,target){
  a.theta=Math.atan2(target[0]-a.x,target[1]-a.z);a.target=[target[0],target[2],target[1]]
 }
 // Commands are queues of metric polylines and timed interactions. Paths may split per actor.
 function sole(x,z){
  return footing(x,z,st.season,st.floating&&st.drop===0,st.fallen,st.sag)
 }
 function gesture(i,target,pose,reach){
  const a=actors[i]
  face(a,target);a.pose=pose;a.reach=reach
 }
 function phase(duration,view,run,end=()=>{},close=false){
  queue.push({duration,view,run,end,close,spent:0})
 }
 function walk(ids,route,goals,speed,view,order=ids){
  let tracks
  const approachFord=active==='ice'||active==='ford'
  const prepare=()=>{
   tracks=ids.map(i=>{
    const source=position(actors[i]),raw=typeof route==='function'?route(i):route
    const points=[source],side=(i%2?1:-1)*(approachFord?.51:.415)
    for(let j=0;j<raw.length;j++){
     const [x,z,y]=raw[j],p=raw[Math.max(0,j-1)],q=raw[Math.min(j+1,raw.length-1)]
     const theta=raw.length===1?Math.PI:Math.atan2(q[0]-p[0],q[1]-p[1])
     const b=[x+side*Math.cos(theta),z-side*Math.sin(theta),y]
     if(j===0&&dist(source,b)<1.85)continue
     if(dist(points.at(-1),b)>.03)points.push(b)
    }
    // Fold the first brace into the crossing. The other five continue
    // on their own clocks. Only Lin waits two seconds at the existing wraps.
    const guard=active==='bridge'&&i===0
    if(guard)points.push([50.79,19.79,3])
    const holdAt=guard?length(points)/speed:Infinity
    const goal=goals?.[i]
    if(goal&&dist(points.at(-1),goal)>.001)points.push(goal)
    const rank=Math.max(0,order.indexOf(i))
    return {i,points,holdAt,rest:guard?2:0,d0:actors[i].d,total:Math.max(0,length(points)-(goal?0:order.slice(0,rank).filter(k=>k%2===i%2).length*1.16)),delay:rank*(approachFord?.80:.71)+(active==='bridge'&&i===0?1.33:active==='bridge'&&i===1?1.08:0)}
   })
   return Math.max(.05,...tracks.map(a=>a.total/speed+a.delay+a.rest))
  }
  phase(prepare,view,(_,dt)=>{
   for(const {points,total,i,delay,d0,holdAt,rest} of tracks){
    const a=actors[i],wait=dt-delay-holdAt
    const d=Math.min(total,Math.max(0,dt-delay-Math.min(rest,Math.max(0,wait)))*speed)
    if(total&&dt>=delay){
     const [x,z,y,theta]=sample(points,d)
     Object.assign(a,{x,z,y:sole(x,z),theta,d:d0+d,inside:st.open&&entered({x,y,z})})
    }
    a.moving=d>0&&d<total;a.speed=a.moving?speed:0;a.pose=a.moving?'walk':'idle'
    if(rest){
     a.target=null;a.reach=0
     if(wait>=0&&wait<rest){
      a.moving=false;a.speed=0
      const facing=a.theta
      gesture(i,[51.08,19.581,3.055],'tie',smooth(0,.5,wait)*smooth(2,1.5,wait))
      a.theta=facing+(a.theta-facing)*a.reach
     }
    }
   }
   if(active==='bridge'){
    st.sag=smooth(1.1,-.58,actors[4].z)
    for(const a of actors)a.y=sole(a.x,a.z)
   }
   st.pass=actors.filter(a=>a.inside).length
  })
 }
 function contact(i,target,pose,duration,view,end,animate=()=>{},close=false){
  phase(duration,view,u=>{
   const a=actors[i]
   const arm=Math.hypot(a.x-target[0],a.z-target[1])
   if(arm>.70||Math.abs(target[2]-a.y)>1.62||i===st.out){
    fail(teams[i]+' 没有到达操作位，本次排演中止。');return
   }
   face(a,target);a.pose=pose;a.reach=smooth(0,.22,u)*smooth(1,.88,u);animate(u)
   if(target===wheel){
    const [x,y,z]=wheelGrip(st.lift)
    face(a,[x,z,y])
   }
   if(target===lever){
    a.pose='pedal';a.theta=Math.PI;a.footReach=st.pedal=a.reach
    a.footTarget=[target[0],8.238-.078*a.reach,target[1]];a.target=null;a.reach=0
   }
  },end,close)
 }
 function approach(i,point,view,speed=1.6){
  walk([i],[],{[i]:point},speed,view)
 }
 function runPhase(){
  if(!queue.length)return
  const p=queue[0];elapsed=0;stop()
  if(typeof p.duration==='function')p.duration=p.duration()
  shot=p.view;detail=p.close;p.run(0,0)
 }
 function finish(){
  busy=false;stop()
  if(active==='start'){prepared=true;message='正式计时开始。六人从石环出发。'}
  else if(active==='rescue'||active==='replace'){
   st.holder=st.out=-1;st.iceProgress=0;st.rescue=0;stop();message='连续按满四十五秒，纪衡恢复行动。'
  }else{
   stage++
   message=instructions[active]+' · 已完成'
   if(next()==='bell')message=seasonText[st.season]+'祭坛已点亮。'+(st.season===2?'三灯齐亮，冬季钟响后开门。':'等本季结束或直接快进到下一声钟。')
   if(active==='enter'){
    if(st.pass!==6||!st.open||st.lights!==3)return fail('未满足六人全员进入钟塔的条件。')
    st.won=done=true;st.cue=11;message=clock(st.time)+' 六人全部入塔。挑战成功。'
   }
  }
  active=''
 }
 function act(id){
  if(id==='reset'){reset();return true}
  if(done)return false
  if(st.out>=0&&st.holder>=0&&(id==='release'||id==='replace'||id==='rescue')){
   if((id==='replace'&&st.holder===4)||(id==='rescue'&&st.holder===0))return false
   queue=[];busy=false;st.holder=-1;st.rescue=0;stop()
   if(id==='release'){message='松手，救援计时归零，比赛仍继续。';return true}
  }
  if(busy){message='上一条指令仍在执行。';return false}
  if(id==='bell'&&prepared){bell();return true}
  if(id==='risk'&&next()==='wedge'&&!rescueUsed){
   rescueUsed=true;st.iceProgress=1;st.out=5;stop();message='冰封追上纪衡。指派一人连续按住救援杆四十五秒。';return true
  }
  if(id!==next()&&!(st.out>=0&&id==='replace')){
   const w=wrong[next()]
   message=w&&id===w[0]?w[1]:st.out>=0?'纪衡暂时出局，先执行救援。':!prepared?'十秒准备结束前不能操作。':'当前不能执行。请先完成「'+(instructions[next()]||'等待钟响')+'」。'
   return false
  }
  active=id;message=instructions[id]+'…';busy=true
  switch(id){
   case 'start':phase(10,1,()=>{});break
   case 'gate':{
    st.cue=1
    walk(all,paths.camp,null,1.9,2)
    walk(all,i=>paths.gate.slice(0,i?-2:-1),[gateStand,[-55,-31.6,8],[-56.2,-32,8],[-53.74,-31.34,8],[-54.5,-30.25,8],[-56.31,-30.61,8]],1.9,3)
    break
   }
   case 'turn':
    st.skills[0]--
    phase(5,3,()=>{st.preview=true;actors[0].pose='preview'},()=>{st.preview=false},true)
    contact(0,wheel,'turn',11,3,()=>{st.roots=true;st.gate=true;st.lift=1},u=>{st.lift=smooth(.18,.93,u);st.gate=st.lift>.01},true);break
   case 'spring':
    approach(1,[-55,-34.02,8.32],3)
    contact(1,springStone,'press',2,3,()=>{st.lights=1;st.cue=2});break
   case 'split':
    walk(all,paths.camp,null,2.1,2)
    phase(3,2,u=>{
     const a=actors[2]
     gesture(2,[a.x+.12,a.z-.54,a.y+1.42],'signal',smooth(0,.24,u)*smooth(1,.76,u))
    })
    // Leave a clear metre on the north side of the trestles before turning in.
    walk(all,i=>i?[...paths.shore.slice(0,-2),[7,49.87,2.45],[west[i][0],49.87,2.45]]:paths.gate,
      [[-51.86,-33.23,8],...west.slice(1)],2.1,0)
    phase(.6,3,()=>{});break
   case 'vent':
    st.cue=4;contact(0,lever,'crouch',4,3,()=>{st.bypass=true;st.impact=1},u=>{if(u>.54)st.bypass=true;st.impact=clamp((u-.55)/.45)},true);break
   case 'copy':
    contact(2,chip,'crouch',7,5,()=>{st.registered=true;st.skills[2]--},u=>{
     st.keyForm=smooth(.22,.80,u)
     if(dist(position(actors[3]),position(actors[2]))>1.8)return fail('陈默未能在近旁看清完整动作。')
     gesture(1,work[1],'hold',.98)
     gesture(3,chip,'crouch',.5)
    },true);break
   case 'raft':
    phase(16,5,u=>{
     for(const i of five)gesture(i,work[i],i===1||i===5?'hold':'tie',.8+.18*Math.sin(18*u+i))
    },()=>{st.floating=true},true);break
   case 'cross':
    if(!allowed('pontoon',st))return fail('浮桥还没接好。')
    walk(five,paths.pontoon,[null,[32.36,48.52,2.43],[33.24,49.21,2.39],[32.24,49.74,2.45],[32.33,51.62,2.37],[33.09,50.33,2.34]],1.48,5)
    break
   case 'close':
    approach(0,gateStand,3)
    contact(0,wheel,'turn',8,3,()=>{st.gate=st.bypass=false;st.lift=0},u=>{
     st.lift=1-smooth(.04,.96,u)
     gesture(4,[31.92,51.925,2.55],'tie',smooth(0,.2,u)*smooth(1,.8,u))
    },true);break
   case 'drain':
    phase(24,5,u=>{st.drop=smooth(0,1,u)},()=>{st.low=true;st.drop=1},true)
    walk([0],paths.ridge,[[8,51,2.45]],2.32,0)
    phase(4,5,u=>{
     gesture(0,[8.46,51,4.04],'signal',smooth(0,.25,u)*smooth(.96,.7,u))
     gesture(4,[31.8,51.62,3.82],'signal',smooth(.25,.5,u)*smooth(1,.8,u))
    })
    walk(all,i=>i?paths.bank.slice(1,2):paths.ford,east,1.85,5,[4,5,2,3,1,0])
    phase(.5,5,()=>{});break
   case 'summer':
    approach(1,[44,56.98,1.32],5)
    contact(1,rainStone,'press',2,5,()=>{st.lights=2;st.cue=5});break
   case 'ford':case 'ice':
    if(!allowed('ford',st)||!allowed('shore',st))return fail('藤口或河床没有通行条件。')
    walk(all,paths.camp,null,2.16,2)
    walk(all,trace(['shore','ford','bank']),null,2.13,5)
    walk(all,paths.climb.slice(1,-2),southStands,2.05,6,[1,0,3,2,5,4]);break
   case 'fall':
    phase(6,6,u=>{st.fallT=smooth(0,1,u)},()=>{st.fallen=true;st.fallT=1})
    approach(2,[52.05,25.36,3],6)
    phase(3,6,u=>{
     st.transfer=smooth(0,1,u)
     for(const i of [0,2]){
      const a=actors[i];face(a,[52.33,24.95,4.04]);a.pose='pass'
      a.reach=smooth(0,.2,u)*(1-smooth(.8,1,u))
     }
    },()=>{st.handed=true})
    approach(2,southStands[2],6);break
   case 'ahead':
    walk(five,trace(['log','ledge']).slice(0,-1),high,1.68,6)
    phase(.5,7,()=>{});break
   case 'tie':
    approach(0,[50.6,23,3],6)
    approach(0,[50.79,19.79,3],6)
    contact(0,[51.08,19.581,3.055],'tie',9,6,()=>{st.tied=true;st.lashing=false},()=>{st.lashing=true})
    walk([0],trace(['log','ledge']).slice(1),high,1.81,6)
    phase(.5,7,()=>{});break
   case 'clear':
    approach(2,[57,-29.02,5.32],7)
    contact(2,leafStone,'crouch',2.5,7,()=>{st.swept=true},()=>{},true)
    approach(2,[58.07,-28.83,5.32],7);break
   case 'autumn':
    approach(0,[55.86,-28.82,5.32],7)
    approach(0,[57,-29.02,5.32],7)
    contact(0,leafStone,'press',2,7,()=>{st.lights=3;st.cue=7},()=>{},true);break
   case 'crack':
    st.cue=9;approach(3,[51,24.89,3],6);approach(3,[50.64,20.37,3],6)
    phase(2,6,()=>{st.crack=true});break
   case 'wedge':
    if(!st.registered||!st.tied)return fail('未登记重塑，或秋季没有加固树桥。')
    if(rescueUsed){
     // A change of rescuer is legal even while approaching the lever. Return
     // both people to their marks before the crossing order starts moving.
     for(const i of [0,4]){
      if(Math.hypot(actors[i].x-southStands[i][0],actors[i].z-southStands[i][1])<.06)continue
      if(actors[i].x<rescueLanes[i][0])approach(i,rescueLanes[i],6)
      approach(i,southStands[i],6)
     }
    }
    contact(3,[50.975,20.37,3.224],'crouch',6,6,()=>{st.wedge=true;st.iceProgress=0;st.skills[3]--},u=>{
     st.keySeat=smooth(0,.22,u);st.keyForm=smooth(.22,.81,u)
    });break
   case 'bridge':
    if(!allowed('log',st))return fail('桥脚仍在开裂。')
    walk(all,i=>i===3?[]:paths.log.slice(0,1),justNorth,1.38,6,[3,5,2,4,1,0])
    phase(1.5,6,u=>{
     const a=actors[5],b=actors[4],grip=[(a.x+b.x)/2,(a.z+b.z)/2,4.09]
     gesture(5,grip,'pull',smooth(0,.25,u)*smooth(1,.82,u))
     gesture(4,grip,'pull',smooth(.25,.54,u)*smooth(1,.82,u))
    },()=>{},true);break
   case 'press':
    st.cue=10;contact(0,anchor,'tie',4,6,()=>{st.knot=true},()=>{},true);break
   case 'pull':
    approach(1,[49.83,-.78,3],6)
    contact(1,[50.135,-.495,4.09],'pull',2,6,()=>{st.pulled=true},u=>{
     gesture(0,[50.135,-.495,4.09],'pull',smooth(0,.22,u)*smooth(1,.88,u))
    },true);break
   case 'enter':{
    if(!allowed('tower',st)||!st.pulled)return fail('塔门还没有开放，或林序仍留在桥头。')
    const runOrder=[3,5,2,4,1,0]
    walk(all,paths.ledge.slice(1),null,3.46,7,runOrder)
    walk(all,paths.tower.slice(0,-1),all.map(i=>[44+(i%2?-.64:.64),[-60.38,-61.6,-63.36,-64.25,-62.1,-62.98][i],7]),3.46,8,runOrder)
    break
   }
   case 'rescue':case 'replace':{
    const i=id==='rescue'?0:4
    st.holder=i;st.rescue=0
    if(actors[i].x>rescueLanes[i][0])approach(i,rescueLanes[i],6)
    approach(i,i===0?[49.12,23.49,3]:[48.55,24.43,3],6)
    contact(i,holderPoint,'hold',45,6,()=>{},u=>{st.rescue=u*45;actors[i].reach=1})
    break
   }
   default:busy=false;return false
  }
  runPhase()
  return true
 }
 function tick(dt){
  if(!Number.isFinite(dt)||dt<=0||done)return
  while(dt>1e-9&&!done){
   if(!prepared&&!busy)return
   const p=queue[0],deadline=(st.season+1)*360
   const exposed=!p&&!rescueUsed&&next()==='wedge'
   const untilIce=exposed?Math.max(0,(1-st.iceProgress)*frostWindow):Infinity
   const spent=Math.min(dt,untilIce,p?p.duration-p.spent:Infinity,prepared?deadline-st.time:Infinity)
   if(prepared)st.time+=spent
   dt-=spent
   if(exposed){
    st.iceProgress=clamp(st.iceProgress+spent/frostWindow)
    if(untilIce-spent<1e-8)act('risk')
   }
   if(p){
    p.spent+=spent;elapsed=p.spent
    p.run(clamp(elapsed/p.duration),elapsed)
    if(done)return
    if(p.duration-p.spent<1e-8){
     p.end();queue.shift()
     if(queue.length)runPhase()
     else finish()
    }
   }
   if(!done&&st.time>=deadline-1e-8)bell()
  }
 }
 function snapshot(){
  const step=next(),choices=[]
  function button(id,label=instructions[id]){choices.push({id,label})}
  if(done)button('reset')
  else if(st.out>=0){
   if(st.holder>=0){button('release');button(st.holder===0?'replace':'rescue')}
   else{button('rescue');button('replace')}
  }else if(!busy){
   if(step!=='bell')button(step)
   if(wrong[step])button(wrong[step][0])
   if(step==='wedge'&&!rescueUsed)button('risk')
   if(prepared)button('bell',step==='bell'?'快进至'+clock((st.season+1)*360):'等到钟响 · 判负')
  }
  const remain=queue.length?Math.ceil(queue[0].duration-elapsed):0
  const hint=done?(st.won?'挑战成功':'挑战失败'):st.out>=0?'纪衡暂时出局 · 救援 '+Math.floor(st.rescue)+' / 45 秒':
   busy?instructions[active]+' · 本段余 '+remain+' 秒':step==='bell'?'本季目标完成，等待钟响':
   step==='wedge'&&!rescueUsed?'桥脚补楔 · 冰封距队尾约 '+Math.ceil((1-st.iceProgress)*frostWindow)+' 秒':instructions[step]
  return {time:st.time,season:st.season,shot,detail,actors:actors.map(a=>({...a,target:a.target?.slice()??null})),
   state:{...st,skills:[...st.skills]},actions:choices,hint,message,busy,done,won:st.won}
 }
 return {act,tick,snapshot}
}
