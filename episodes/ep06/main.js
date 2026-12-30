import {acoustics} from './acoustics.js';
import * as T from 'three';
import {stage} from './stage.js';
import {shots} from './shots.js';
import {cast,tideSeconds,startState,start,next,act,advance,release,playingBeat} from './rules.js';
import {tours,way,dist,legal,clear,route,placeVisitors,standAngles} from './route.js';
import {diagram,readPlan,preview} from './plan.js';

const $=id=>document.getElementById(id),canvas=$('view'),view=await stage(canvas);
const focus=()=>{window.focus();canvas.focus({preventScroll:true})};
const embedded=self!==top,pi=Math.PI,keys=new Set(),rates=[1,2,4,8],steps=['未立','单印','双印未清','已清'];
let s=startState(),mode='orbit',feet=[...way.dock],yaw=pi,pitch=-.08,drag=null;
let path=[],walking=false,auto=false,stopped=false,tourIndex=0,rate=0,remaining=0,ready=false;
let clock=0,delay=0,dispose=false,frame,previous=0,info='',poseTime=0,exitPending=false;
const place={
 drain:'秤铺前石阶',witness:'当铺柜侧',greet:'第六行 · 举手',book:'渡口票簿',left:'饭桌西侧',mid:'旧饭桌',right:'饭桌东侧',promise:'饭桌摊主',basket:'渡口空筐',dream:'卖梦婆婆摊',chair:'绘图船东端',
 swap:'四米水面',pawn:'记忆当铺',repair:'修秤船',map:'绘图船',bench:'离港客船',pier:'接货斗',scale:'秤铺',see:'秤铺柜外',support:'秤铺凳旁',counter:'秤铺柜沿',
 west:'西闸内侧',pane:'客船舱内',outer:'窗外窄道',pass:'窗框以外',exit:'客船东侧',wait:'票亭旁',ladder:'水尺旁',mirror:'廊下',return:'票簿右侧',sign:'票簿左侧'
};
const atmosphere=acoustics();
const params=new URLSearchParams(location.search);
if(embedded)try{
 const outer=new URLSearchParams(parent.location.search);
 if(!params.has('pureScene')&&outer.has('pureScene'))params.set('pureScene',outer.get('pureScene'))
}catch{}
let actorChoice=({'1':false,'0':true})[params.get('pureScene')]??null,walkNote='',lookStop=null,tourMarks=[];
const surface=()=>s.figures?s:{...s,people:undefined};
function walkTo(spot){
 if(!spot||!legal(...spot,surface()))return false;
 const points=route(feet,spot,surface());
 if(!points)return false;
 setPath(points);walkNote='';return true
}
function navInput(e){
 if(mode!=='walk')return;
 let point=readPlan(e);
 // A pixel on the small plan spans several centimetres. Only snap a valid
 // click when the last step to the mark is clear on this side of the wall.
 const area=surface();
 if(legal(...point,area)){
  let radius=.24,mark=null;
  for(const key of ['dock','book','table','dream','repair','map','pier','basket','scale','pawn','pane','outer','gate']){
   const d=dist(point,way[key]);
   if(d<radius&&clear(point,way[key],area)){mark=way[key];radius=d}
  }
  if(mark)point=mark.slice()
 }
 if(!walkTo(point)){
  $('planHint').textContent='这里是水面、陈设或有人站立。请在浅色通道上选点。';
  return
 }
 $('plan').hidden=true;focus()
}
function applyCast(enter=false){
 const on=actorChoice??mode==='play';
 s.figures=on;s.hidePeople=!on;
 if(mode!=='play'){
  if(enter){s.people=placeVisitors(mode==='walk'?feet:null);s.yaw=standAngles.slice()}
  if(on&&mode==='walk'&&s.people.some(v=>dist(v,feet)<.60)){
   // The observer can occupy a vacant mark. Restore only that visitor,
   // keeping everyone else at the last lawful position.
   s.people=placeVisitors(feet,s.people)
  }
  if(mode==='walk'&&walking&&on){
   const dest=path.at(-1);
   if(!walkTo(dest)){stop();walkNote='目的地已有行人，请在动线图上重新选点。'}
  }
 }
 const b=$('actors');b.textContent=on?'纯场景模式':'显示人物';
 b.setAttribute('aria-pressed',String(!on));
 document.documentElement.classList.toggle('pure',!on);
 view.pure(!on);atmosphere.pure?.(!on);
 if(mode!=='orbit')status()
}
function setPureScene(yes){
 if(typeof yes!=='boolean')throw new TypeError('pureScene 需要布尔值');
 actorChoice=!yes;
 if(s.figures!==actorChoice){applyCast();refresh()}
 return s.hidePeople
}
async function ambient(){
 const b=$('ambient');b.disabled=true;
 try{await atmosphere.toggle()}catch{b.title='浏览器未允许播放声音'}
 b.textContent=atmosphere.enabled?'关闭环境声':'开启环境声';
 b.setAttribute('aria-pressed',String(atmosphere.enabled));b.disabled=false;
 refresh();focus();return atmosphere.enabled
}
const distance=p=>p.reduce((a,b,i)=>i?a+dist(b,p[i-1]):a,0);
const cue=()=>{
 if(!window.AudioContext)return;
 try{
  const ctx=new AudioContext();ctx.resume();
  function bell(at,len,f){
   const osc=ctx.createOscillator(),gain=ctx.createGain();osc.frequency.value=f;
   const t=ctx.currentTime+at;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.075,t+.007);
   gain.gain.exponentialRampToValueAtTime(.0001,t+len);osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+len+.01)
  }
  bell(0,.19,940);bell(.32,.19,940);return ctx
 }catch{return null}
};
let sound,declinePending=false;
function swapCue(){
 if(!sound)return;
 const n=Math.floor(.19*sound.sampleRate),b=sound.createBuffer(1,n,sound.sampleRate);
 const a=b.getChannelData(0);
 for(let j=0;j<n;j++)a[j]=.26*(Math.random()*2-1)*(1-j/n)**4;
 const src=sound.createBufferSource(),filter=sound.createBiquadFilter();
 filter.frequency.value=1500;filter.frequency.exponentialRampToValueAtTime(140,sound.currentTime+.16);
 src.buffer=b;src.connect(filter).connect(sound.destination);src.start()
}
function longTone(){
 if(!sound)return;
 const a=sound.createOscillator(),g=sound.createGain();a.frequency.value=654;g.gain.value=.065;
 a.connect(g).connect(sound.destination);a.start();g.gain.exponentialRampToValueAtTime(.0001,sound.currentTime+.96);a.stop(sound.currentTime+1)
}
let pendingMap;
function drawPlan(){
 let hint,upcoming;
 if(s.hidePeople&&mode==='play'){
  $('planHint').textContent='纯场景模式 · 按 H 显示人物与行动路线。';
  diagram(s,mode,feet,[],false,null);return
 }
 if(mode==='play'){
  const task=next(s);
  if(!walking&&task&&!s.closing&&!s.watching&&!playingBeat(s)){
   const [i,key]=task;
   const paused=suspended?.state===s&&suspended.index===s.index?suspended.path:null;
   if(pendingMap?.s!==s||pendingMap?.index!==s.index||pendingMap?.paused!==paused){
    pendingMap={s,index:s.index,paused,plan:preview(s,paused)}
   }
   upcoming=pendingMap.plan;
   const len=distance(upcoming.points);
   hint=upcoming.exchange?'青色点线为纪衡与空凳的置换，跨水 '+len.toFixed(2)+' m。步行须走栈桥。':
     len?cast[i]+' → '+place[key]+'　'+len.toFixed(1)+' m　虚线预览，实线为行进路线。':
     dist(s.people[i],way[key])<=.001?cast[i]+'已到位　'+task[3]:'当前路线受阻。'
  }else if(walking&&task)hint=cast[task[0]]+' → '+place[task[1]]+'　余 '+remaining.toFixed(1)+' m';
  else hint=s.watching?'林序须双手留在秤位，松手或移步会重计。':s.closed?'已闭市，禁止再从北岸登船。':'彩色点代表六人。双印借诺须清账，私人押条另计。';
  if($('planHint').textContent!==hint)$('planHint').textContent=hint
 }
 diagram(s,mode,feet,path,walking,upcoming)
}
const decisions=new Set(['pawn','watch','redeem','touch','atGate','pass']);
function mustConfirm(a){
 return !!a&&decisions.has(a[2])&&dist(s.people[a[0]],way[a[1]])<=.001
}
function mayDecline(){
 return mode==='play'&&s.won&&s.pawn&&!s.redeemed&&!s.closed&&!s.closing&&!s.watching&&
  !auto&&!walking&&!exitPending&&!playingBeat(s)
}
function decline(){
 if(!mayDecline())return;
 if(declinePending){
  declinePending=false;info='';s.closing=true;taskView('book')
 }else declinePending=true;
 status();focus()
}
function cancelPrompt(){
 if(declinePending)info='';
 exitPending=declinePending=false;
 status();focus()
}
function status(){
 const a=next(s),onTask=a&&dist(s.people[a[0]],way[a[1]])<=.001;
 let title='',tally='',line='',go='',alt='';
 if(mode==='play'){
  const p=s.prep;
  title=p>10?'入市示范':p>0?'原位准备　'+Math.ceil(p):s.closed?s.won?'闭市 · 已锁胜':'闭市 · 挑战失败':s.watching?'林序看秤　'+Math.floor(s.watch)+' / 180 秒':s.won?'挑战成功 · 已锁胜':a?cast[a[0]]+'　·　'+place[a[1]]:'渡口';
  tally='亲登 '+s.names.length+'/6　借物'+steps[s.loan]+'　承诺'+steps[s.promise]+'　水位 '+Math.floor(s.tide*100)+'%';
  if(!p&&!s.closed){
   const left=Math.ceil(tideSeconds-s.elapsed),pad=n=>String(n).padStart(2,'0');
   tally+='　余 '+pad(Math.floor(left/60))+':'+pad(left%60);
  }
  if(p>0){
   line=p>10?'一人递两票，只登记本人。空栏在水到线时封住。':'每人零币开局，十币或指定委托换票。六人亲登、借诺清账即胜。\n水到线就闭市，未赎的记忆会永久留下。';
  }else if(s.watching){
   line=s.beat;go='松手归零';alt=s.inspectTimer?'返回秤铺':'查看沙漏';
  }else if(s.boarded&&s.closed&&s.gate<3){line='闸板依次落下，票簿上仍是六行蓝字。'}
  else if(playingBeat(s)){line=s.beat;alt=auto?'停止连演':'连续排演'}
  else if(s.closing){line='等到水线 · 排演时间推进中'}
  else if(a){
   const [i,key,id,text]=a;
   line=(info||s.beat||'先向摊主问清委托')+'\n'+cast[i]+'　'+s.coins[i]+' 币 · '+(s.names.includes(cast[i])?'已亲登':s.tickets[i]?'有船票':'无船票')+'　'+(walking?'前往'+place[key]+'，余 '+remaining.toFixed(1)+' m':text);
   go=walking?'停步':onTask?text:'走到'+place[key];
   alt=auto?'停止连演':'连续排演';
  }else{
   line=s.beat+(s.lost?'\n只有周之之还记得那次击掌。':'');go='回到勘景';alt='查看票簿'
  }
 }else if(mode==='walk'){
  title='自由步行';tally='眼高 1.68 m　·　'+feet.map(x=>x.toFixed(1)).join(' / ')+' m';
  line=walking?'沿通行面前往选点　余 '+remaining.toFixed(1)+' m':walkNote||'拖动转身，WASD 移动。按 M 在图上选点步行。';go=walking?'停步':'转身';alt='回渡口';
 }else if(mode==='tour'){
  title=tours[tourIndex][0];tally='余程 '+remaining.toFixed(1)+' m';line=walkNote||(stopped?'导览已暂停，点继续沿原路前进。':walking?lookStop?lookStop.text:'导览沿桥面和街巷前进':'本段已到达，可原地接手步行');
  go=stopped?'继续':walking?'暂停':'再走一遍';alt='接手步行';
 }
 if(s.hidePeople&&mode==='play'){
  // Keep non-personal game state readable while removing actor callouts.
  title=s.prep?'开市倒计时　'+Math.ceil(s.prep)+' 秒':s.closed?(s.won?'闭市 · 已锁胜':'闭市 · 挑战失败'):s.watching?'守秤　'+Math.floor(s.watch)+' / 180 秒':'梦境集市';
  if(s.prep)line='六人亲登，借诺清账。水到线时停止交易。';
  else if(s.watching)line='守秤中 · 松手或移动会重计，可用倍速键加快排演。';
  else if(s.closing)line='正在等水到达闭市线。';
  else if(s.closed&&s.boarded&&s.gate<3)line='落闸中　'+Math.floor(s.gate)+' / 3';
  else if(playingBeat(s))line='正在完成本步操作。';
  else if(!a)line=s.end?'隔窗击掌 · 排演结束':s.lost?'闭市 · 记忆留在了当铺':s.won?'闭市 · 已锁胜':'闭市 · 登记或清账未完成';
  else if(walking)line='前往'+place[a[1]]+'　余 '+remaining.toFixed(1)+' m';
  else{
   const text=cast.reduce((v,n)=>v.replaceAll(n,'本人'),a[3]);
   go=onTask?text:'前往'+place[a[1]];
   line=info||('第 '+(s.index+1)+' 步 · '+(onTask?'已到位':text))
  }
 }
 if(mode==='play'&&s.watching&&!s.hidePeople)line+='　可用倍速键加快排演，松手会重计。';
 if(mode==='play'&&go&&mustConfirm(a)&&!s.watching&&!walking&&!playingBeat(s)){
  if(alt==='连续排演')alt='';
  if(!auto&&!declinePending)line+='　请点金色按钮或按 E 确认。'
 }
 if(exitPending){
  line='退出会清空本轮进度。继续留在集市可点取消。';go=alt=''
 }else if(declinePending){
  line='胜局会保留，击掌的记忆将永久留在当铺。确认等到闭市？';go=alt=''
 }
 $('cancel').hidden=!(exitPending||declinePending);
 const set=(id,text)=>{let el=$(id);if(el.textContent!==text)el.textContent=text;el.hidden=!text};
 set('headline',title);set('score',tally);set('line',line);set('go',go);set('alt',alt);
 $('water').value=s.tide;$('water').hidden=mode!=='play';$('speed').hidden=mode==='walk'||s.prep>0||s.end||(s.closed&&!s.boarded);
 set('decline',mayDecline()?declinePending?'确认不赎':'不赎，等到闭市':'');
 $('decline').classList.toggle('confirm',declinePending);
 set('exit',declinePending?'':exitPending?'确认退出':'退出');
 if(!$('plan').hidden)drawPlan();
}
function change(m){
 mode=m;path=[];tourMarks=[];lookStop=null;walkNote='';
 $('planHint').textContent=m==='walk'?'点浅色通道可自动走到该处，按方向键接手。橙线为路线，白点是你。':m==='tour'?'白点为当前站位。可暂停导览，或原地接手自由步行。':'彩色点代表六人，橙线为本段行程。双印借诺须清账，私人押条另计。';walking=auto=stopped=false;drag=null;keys.clear();
 remaining=0;delay=0;declinePending=false;info='';exitPending=false;s.hideActor=-1;s.moving=-1;s.pose=-1;
 $('hud').hidden=m==='orbit';$('start').hidden=m!=='orbit';$('plan').hidden=true;$('pad').hidden=m!=='walk';
 document.body.classList.toggle('active',m!=='orbit');view.drive(m);applyCast(true);status();focus();refresh()
}
function reset(){
 suspended=null;let d=s.day;s=startState();s.day=d;
 sound?.close().catch(()=>{});sound=null;rate=0;$('speed').textContent='1×';
}
function show(id){
 if(mode==='play'&&!s.end&&(!s.closed||next(s)))return false;
 if(mode!=='orbit'){reset();change('orbit')}
 if(!shots.some(a=>a.id===id))return false;
 $('lens').value=id;view.show(id);refresh();return true
}
function leave(){
 if(mode==='play'&&!s.end&&(!s.closed||next(s))&&!exitPending){exitPending=true;declinePending=false;info='';auto=false;status();return}
 reset();change('orbit');show(view.shot.id)
}
function refresh(){
 if(embedded)try{parent.OWStudio?.refresh?.()}catch{}
}
function first(){
 const [x,z]=feet,at=1.68;
 view.aim([x,at,z],[x+Math.sin(yaw),at+Math.tan(pitch),z+Math.cos(yaw)],64)
}
function walk(){
 if(mode==='play')return false;
 if(mode==='walk'){leave();return true}
 if(mode!=='tour'){
  const {x,z}=view.camera.position;
  // Film lenses can be offshore. A new walk starts at the quay in
  // that case, never on an arbitrary mark on the other side of a wall.
  feet=legal(x,z,surface())&&view.sweep.body([x,z],[x,z])?[x,z]:way.dock.slice();
  const vec=view.camera.getWorldDirection(new T.Vector3());yaw=Math.atan2(vec.x,vec.z);
 }
 pitch=-.07;change('walk');first();return true
}

function launchTour(i){
 if(mode==='play'||!tours[i])return false;
 const stops=tours[i][1],frames=stops.map(n=>way[n]),p=[frames[0]],marks=[];
 const town={...s,people:placeVisitors()};
 for(let j=1;j<frames.length;j++){
  const segment=route(frames[j-1],frames[j],town);if(!segment)return false;
  p.push(...segment.slice(1));
  const key=stops[j],target={book:[0,.97,-4.82],table:[7,1.01,-4.83],dream:[14,1.19,-4.89],repair:[14,1.29,6.02],map:[21,.86,5.96],scale:[21.19,1.47,-4.77],pawn:[28,1.23,-4.86],pane:[.15,1.45,3.2],outer:[-.14,1.42,3.2],pier:[18.7,.54,.45],basket:[3.62,.35,-.39]}[key];
  if(target)marks.push({at:frames[j],target,text:place[key]||'旧饭桌摊'})

 }
 if((mode==='tour'||mode==='walk')&&dist(feet,p[0])>.001){
  const lead=route(feet,p[0],town);if(!lead)return false;
  p.unshift(...lead.slice(0,-1))
 }
 tourIndex=i;feet=[...p[0]];change('tour');tourMarks=marks;pitch=-.11;
 yaw=Math.atan2(p[1][0]-feet[0],p[1][1]-feet[1]);first();setPath(p);return true
}
function begin(){
 if(mode==='play')return false;
 reset();start(s);sound=cue();change('play');
 previous=0;
 view.aim([-.32,1.75,-3.91],[-.19,.93,-4.77],43);return true
}
function setPath(p){
 pendingMap=null;
 path=p.map(v=>[...v]);remaining=distance(path);walking=true;stopped=false;status()
}
function taskView(key,id){
 const shot=name=>{const {eye,aim,fov}=shots.find(c=>c.id===name);view.aim(eye,aim,fov)};
 if(['left','right','mid','promise'].includes(key))view.aim([10.07,1.76,-1.02],[6.97,1.05,-4],51);
 else if(key==='dream')view.aim([16.05,1.67,-2.44],[13.95,1.13,-4.75],47);
 else if(key==='greet')view.aim([1.53,1.53,-2.81],[0,1.34,-3.53],44);
 else if(key==='wait'||key==='book'&&s.names.length===1&&s.tickets[1]||key==='book'&&id==='sign'&&s.names.length===2&&s.action==='sign'){
  // Remain on the returned ticket as the two players trade places.
  view.aim([-.91,1.605,-4.203],[-.16,.94,-4.754],43)
 }
 else if(['sign','return','mirror'].includes(key))view.aim([.34,2.224,-.87],[.23,1.17,-4.19],53);
 else if(key==='book')view.aim([.664,1.73,-4.04],[0,.93,-4.79],47);
 else if(['pane','pass','outer','exit'].includes(key)){
  if(s.touch||s.hand)view.aim([.73,1.50,4.24],[0,1.39,3.2],42);
  else view.aim([1.39,1.49,4.59],[.1,1.32,3.18],60)
 }else if(key==='west')shot('gate');
 else if(key==='bench')view.aim([-.33,1.32,4.11],[1.1,.85,4.86],63);
 else if(key==='pier')view.aim([20.26,2.23,-1.95],[18.77,.47,.43],54);
 else if(key==='basket')view.aim([5.04,1.55,-1.79],[3.62,.76,-.59],52);
 else if(key==='drain')view.aim([21.63,1.44,-1.85],[20.12,1.14,-3.03],51);
 else if(key==='witness')view.aim([26.96,1.58,-2.34],[28.5,1.25,-4.25],46);
 else if(key==='pawn'){
  if(['take','flip','compare','redeem'].includes(id))view.aim([28.7,1.54,-4.21],[28.62,.91,-4.82],40);
  else view.aim([26.63,1.58,-3.38],[28,1.19,-4.78],43)
 }else if((key==='see'||key==='support')&&s.showSlip){
  view.aim([22.458,1.629,-3.645],[22.463,1.18,-3.938],42)
 }else if(key==='counter'&&s.watch>=180){
  view.aim([21.165,1.489,-4.297],[21.50,.983,-4.587],44)
 }else if(key==='scale'||['counter','see','support'].includes(key))view.aim([19.14,1.83,-2.25],[21.59,1.27,-4.28],46);
 else if(key==='repair'||key==='map')view.aim([way[key][0]-.84,1.66,4.81],[way[key][0],1.09,5.94],53);
 else shot(({pier:'lift',basket:'gauge',ladder:'gauge',swap:'axis',chair:'axis'})[key]||'gate')
}
let suspended=null;
function watchShot(n){
 if(n>=54&&n<60||n>=68&&n<77)return 'shoe';
 if(n>=13&&n<21||n>=100&&n<109||n>=177)return 'timer';
 if(n>=119&&n<124)return 'water';
 if(n>=166)return 'reach';
 if(n>=60.66&&n<62.23||n>=124&&n<126.5||n>=32&&n<41||n>=87&&n<94)return 'fish';
 return 'counter'
}
function watchView(){
 const key=s.watchShot=s.inspectTimer?'timer':watchShot(s.watch);
 if(key==='shoe')view.aim([20.63,.62,-1.85],[21.99,.34,-3.56],43);
 else if(key==='timer'||key==='water'){
  const c=shots.find(v=>v.id===(key==='timer'?'timeglass':'gauge'));
  view.aim(c.eye,c.aim,c.fov)
 }else if(key==='fish')view.aim([19.542,1.535,-4.326],[20.625,1.231,-4.547],45);
 else if(key==='reach')view.aim([19.63,1.626,-2.82],[21.64,1.301,-4.005],44);
 else view.aim([19.33,1.74,-2.11],[21.5,1.23,-4.37],47)
}
function approach(){
 let a=next(s);
 if(!a||s.watching||walking||s.closing)return false;
 const [i,key,id]=a;
 const reuse=suspended?.state===s&&suspended.index===s.index;
 let p=reuse?suspended.path:route(s.people[i],way[key],s,i);
 suspended=null;
 if(!p){info='当前路线受阻，请查动线图';auto=false;return false}
 declinePending=false;info='';s.pose=-1;s.hideActor=-1;s.greeting=null;if(id==='end')s.peel=Math.min(1,s.people[0][0]/.32)
 setPath(p);return true
}
function accept(){
 const a=next(s);if(!a||playingBeat(s)||s.watching||walking||s.closing)return false;
 const [i,key,id]=a;
 if(dist(s.people[i],way[key])>.001)return approach();
 if(!act(s,i,id))return false;
 declinePending=false;
 info='';poseTime=clock+1.16;s.pose=i;delay=1.7;
 if(id==='swap')swapCue();
 if(id==='hand')s.palmTime=0;
 if(id==='touch')s.clasp=0;
 if(id==='redeem'){s.recoveryShot=0;taskView('pawn','redeem')}
 else if(id==='pawn')view.aim([28.39,1.426,-4.012],[28,1.211,-4.812],47);
 else if(id==='steam')view.aim([13.59,1.456,-4.033],[14,1.20,-4.89],49);
 else if(id==='atGate')taskView('book');
 else if(id==='pass')taskView('pass',id);
 else taskView(key,id);
 if(id==='sign'&&s.won||id==='compare'||id==='hand'||id==='watch')auto=false;
 if(id==='watch'){s.inspectTimer=false;watchView()}
 status();return true
}
function stop(){
 path=[];s.moving=-1;s.hideActor=-1;auto=false;walking=false;remaining=0;status()
}
function primary(){
 if(exitPending||declinePending){cancelPrompt();return}
 if(mode==='tour'){if(!walking)launchTour(tourIndex);else stopped=!stopped}
 if(mode==='walk'){if(walking)stop();else yaw+=pi;walkNote='';first()}
 if(mode==='play'&&!s.prep){
  if(s.closing)return;
  if(s.watching){release(s);s.inspectTimer=false;taskView('scale');auto=false}
  else if(!next(s))leave();
  else if(walking){suspended={state:s,index:s.index,path};stop()}else accept()
 }
 status();focus()
}
function secondary(){
 if(exitPending){cancelPrompt();return}
 if(mode==='walk'){stop();if(!walkTo(way.dock))walkNote='渡口通路暂时被占，请稍后再试。'}
 else if(mode==='tour')walk();
 else if(mode==='play'&&!s.prep){
  if(s.closing||s.boarded&&s.closed&&s.gate<3)return;
  if(s.watching){s.inspectTimer=!s.inspectTimer;watchView()}
  else if(!next(s))taskView('book');
  else if(!declinePending&&(!mustConfirm(next(s))||playingBeat(s)||auto)){auto=!auto;delay=0}
 }
 status();focus()
}
function move(dt){
 let task=next(s),i=mode==='play'?task?.[0]:-1;
 if(i==null){stop();return}
 if(mode==='tour'&&lookStop){
  lookStop.time+=dt;
  const f=T.MathUtils.smoothstep(lookStop.time,0,.58),[x,y,z]=lookStop.target;
  const angle=Math.atan2(x-feet[0],z-feet[1])-lookStop.yaw;
  yaw=lookStop.yaw+Math.atan2(Math.sin(angle),Math.cos(angle))*f;
  pitch=T.MathUtils.lerp(lookStop.pitch,Math.atan2(y-1.68,Math.hypot(x-feet[0],z-feet[1])),f);
  first();
  if(lookStop.time>=1.9){lookStop=null;if(path.length<=1){path=[];walking=false;remaining=0}}
  return
 }
 const leaving=i===0&&task[2]==='end';
 let p=i<0?feet:s.people[i],budget=dt*(leaving&&p[0]<.32?.23:i===1&&s.loan===2?1.48:1.86);
 while(budget>0&&path.length>1){
  let b=path[1],d=dist(p,b),v=Math.min(budget,d);
  if(d>1e-7){
   const angle=Math.atan2(b[0]-p[0],b[1]-p[1]);
   const at=[p[0]+(b[0]-p[0])*v/d,p[1]+(b[1]-p[1])*v/d];
   if(!clear(p,at,i<0?surface():s,i)||!view.sweep.body(p,at)){
    info=walkNote='前方受阻，已停步。可打开动线图查看通道。';stop();return
   }
   p[0]=at[0];p[1]=at[1];remaining=Math.max(0,remaining-v);
   if(i<0){const turn=angle-yaw;yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*4.5);if(mode==='tour')pitch=T.MathUtils.lerp(pitch,-.11,Math.min(1,dt*3.2))}
   else{
    if(leaving)s.peel=Math.min(1,p[0]/.32);
    const turn=angle-s.yaw[i];
    s.yaw[i]=leaving?angle*T.MathUtils.smoothstep(p[0],.12,.51):s.yaw[i]+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-10*v));
    s.stride[i]+=v;s.moving=i
   }
  }
  if(d<=v+.00001){
   path.shift();
   if(i<0&&mode==='tour'&&tourMarks.length&&dist(p,tourMarks[0].at)<.001){
    lookStop={...tourMarks.shift(),time:0,yaw,pitch};first();return
   }
  }else path[0]=p.slice();
  budget-=v;
 }
 if(i<0)first();else if(path.length>1){
  let [x,z]=p;
  if(['pass','touch'].includes(task[2])&&z>=2.25){
   s.hideActor=-1;view.aim([.92,1.51,4.688],[-.18,1.36,3.07],58)
  }else if(leaving){
   s.hideActor=-1;
   const shift=T.MathUtils.smoothstep(x,.24,2.51);
   view.aim([.73+shift*.53,1.50,4.24+.47*shift],[x*.63,1.39,3.2],42+shift*20)
  }else if(z>1.94&&x<3.3){s.hideActor=i;view.aim([x,1.68,z],[x+Math.sin(s.yaw[i]),1.39,z+Math.cos(s.yaw[i])],66)}
  else if(z>-.12&&x>10){s.hideActor=-1;view.follow([x+1.46,2.03,z-1.23],[x,1,z+.18],56,'bridge')}
  else if(z>-.32&&x<3.4){s.hideActor=i;view.aim([x,1.68,z],[x+Math.sin(s.yaw[i]),1.47,z+Math.cos(s.yaw[i])],64)}
  else{s.hideActor=-1;view.follow([x-1.64,2.03,Math.min(.29,z+2.62)],[x+.29,1.04,z],56)}
 }
 if(path.length<=1){
  remaining=0;path=[];walking=false;s.moving=-1;s.hideActor=-1;
  if(i>=0){
   let key=task[1];
   s.yaw[i]=['map','repair','pier','outer','pass','exit','bench','basket'].includes(key)?0:key==='swap'?2.52:pi;
   taskView(key,task[2]);delay=.64
  }
 }
}
function manual(dt){
 const held=(...c)=>Number(c.some(a=>keys.has(a)));
 const a=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),b=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
 if(!a&&!b){if(walking)move(dt);return}
 if(walking)stop();walkNote='';
 const d=2.1*Math.min(dt,.16)/Math.hypot(a,b),scope=surface();
 const [x,z]=feet,u=x+(Math.sin(yaw)*a-Math.cos(yaw)*b)*d,v=z+(Math.cos(yaw)*a+Math.sin(yaw)*b)*d;
 // Sweep the complete capsule once in the requested direction. Split the
 // components only at contact, to slide along a bench or a door frame.
 const walkable=q=>clear(feet,q,scope)&&view.sweep.body(feet,q);
 if(walkable([u,v]))feet=[u,v];
 else for(const [axis,wanted] of [[0,u],[1,v]]){
  const from=feet[axis];if(Math.abs(wanted-from)<.0001)continue;
  let lo=0,hi=1;
  for(let j=0;j<5;j++){
   const f=j?(lo+hi)*.5:1,q=feet.slice();q[axis]=from+f*(wanted-from);
   if(walkable(q)){lo=f;if(lo===1)break}else hi=f
  }
  feet[axis]=from+lo*(wanted-from)
 }
 first()
}
function playStep(real,dt){
  const prep=s.prep,closed=s.closed,held=s.watching;
  advance(s,prep?real:s.closing?Math.min(tideSeconds-s.elapsed,real*tideSeconds/5):dt);
  if(prep>10&&s.prep<=10){
   if(innerWidth<innerHeight)view.aim([-.52,6.82,1.23],[.36,.93,-1.39],58);
   else view.aim([-1.6,4.28,1.24],[.25,.88,-1.62],54)
  }
  if(prep&&!s.prep)longTone();
  if(s.closed&&declinePending)cancelPrompt()
  if(!closed&&s.closed){exitPending=declinePending=false;info='';if(s.boarded)taskView('west');else{stop();taskView('book')}}
  if(s.hand)s.palmTime=Math.min(1,(s.palmTime||0)+dt);
  if(s.touch)s.clasp=Math.min(1,(s.clasp||0)+dt);
  if(s.watching&&!s.inspectTimer&&s.watchShot!==watchShot(s.watch))watchView();
  if(held&&!s.watching&&!s.closed){auto=s.inspectTimer=false;s.watchShot=null;taskView('counter')}
  if(!playingBeat(s)&&clock>poseTime)s.pose=-1;
  if(s.action==='drain'&&!s.closed&&!walking){
   if(!s.drainInsert&&s.actionTime>=.34&&s.actionTime<1.78){
    s.drainInsert=true;view.aim([21.11,.416,-2.53],[20.32,.202,-3.011],38)
   }else if(s.drainInsert&&s.actionTime>=1.78){
    s.drainInsert=false;taskView('drain')
   }
  }
  if(s.action==='redeem'&&!s.closed&&!walking){
   const n=s.actionTime>=2.92?3:s.actionTime>=1.69?2:s.actionTime>=.67?1:0;
   if(n!==s.recoveryShot){
    s.recoveryShot=n;
    if(n===1)view.aim([28.364,1.397,-4.292],[28,1.199,-4.811],54);
    if(n===2)view.aim([28.649,1.308,-4.26],[28.321,.921,-4.575],35);
    if(n===3)view.aim([27.05,1.61,-2.54],[28.47,1.28,-4.12],45)
   }
  }
  if(s.action==='winch'&&s.actionTime<3.25&&s.hoist===1&&!s.closed){
   view.aim([20.49,2.08,-1.09],[19.032,.72,.427],59)
  }
  if(!s.prep&&!s.watching&&!s.closing&&!declinePending&&next(s)){
   delay-=dt;
   if(walking)move(dt);
   else if(auto&&delay<=0&&!playingBeat(s)){
    if(mustConfirm(next(s)))auto=false;
    else if(!accept())auto=false
   }
  }
}
function frameLoop(now){
 if(dispose||document.hidden)return;
 const real=previous?Math.max(0,(now-previous)/1000):0;previous=now;
 const dt=real*rates[rate];
 if(mode==='play'){
  // Each move, action and tide consumes the same time budget. A slow
  // display frame can span a turn, an arrival and the following handoff.
  // Never skip a manual decision or replace its owner with the autoplay.
  let left=real;
  do{
   const speed=s.prep?1:rates[rate];
   let step=left;
   if(s.prep)step=Math.min(left,s.prep);
   else if(auto||walking||s.watching)step=Math.min(left,.08/speed);
   else if(s.closing)step=Math.min(left,Math.max(.000001,(tideSeconds-s.elapsed)*5/tideSeconds));
   clock+=step;playStep(step,step*speed);left-=step;
  }while(left>1e-9)
 }else{
  clock+=real;
  if(mode==='walk')manual(real);
  else if(mode==='tour'&&walking&&!stopped)move(dt);
 }
 if(mode!=='orbit')status();
 if(atmosphere.enabled)atmosphere.update(s,view.camera,clock,mode,feet);
 view.render(s,clock,false,playingBeat(s)||s.closed&&s.gate<3||walking&&!stopped||mode==='walk'&&!!keys.size||!!drag);
 frame=requestAnimationFrame(frameLoop)
}

const panel=$('imagePanel'),levels=Array.from(panel.querySelectorAll('[data-quality]'));
const pressed=(el,v)=>el.setAttribute('aria-pressed',String(v));
function diagnostics(){
 if(!panel.open)return;
 const d=view.debug();
 $('pixels').textContent=d.width+' × '+d.height;
 $('device').textContent=d.cpu?'CPU 绘制':d.software?'软件 WebGL':'WebGL 2';
 $('calls').textContent=d.calls?.toLocaleString()??'—';
 $('faces').textContent=d.triangles?.toLocaleString()??'—';
 $('altitude').textContent=view.camera.position.y.toFixed(2)+' m';
 const rate=d.submissions;
 $('cadence').textContent=rate?rate.fps.toFixed(2)+' 帧/秒':'采样中';
 $('interval').textContent=rate?rate.p95.toFixed(1)+' ms':'—';
 $('weight').textContent=((d.bufferBytes+d.textureBytes)/1048576).toFixed(1)+' MiB';
 for(const b of levels)pressed(b,b.dataset.quality===view.quality);
 pressed($('indirect'),view.gi);pressed($('clay'),view.mono);
 $('indirect').disabled=!!d.cpu
}
function setQuality(q){
 if(!levels.some(b=>b.dataset.quality===q))throw new RangeError('无效画质档位');
 view.setQuality(q);view.dirty();diagnostics();refresh();return view.quality
}
function setGI(v){
 if(typeof v!=='boolean')throw new TypeError('间接光开关需要布尔值');
 view.setGI(v);view.dirty();diagnostics();refresh();return view.gi
}
panel.ontoggle=diagnostics;
canvas.addEventListener('ep06:stats',diagnostics);
document.addEventListener('pointerdown',e=>{if(panel.open&&!panel.contains(e.target))panel.open=false});
for(const b of levels)b.onclick=()=>setQuality(b.dataset.quality);
$('indirect').onclick=()=>setGI(!view.gi);
$('clay').onclick=()=>invoke('settings:gray');
function invoke(id){
 const [kind,val]=id.split(':');
 if(kind==='light'){s.day=val==='day';$('light').textContent=s.day?'夜景':'日景'}
 else if(kind==='tour')return launchTour(Number(val));
 else if(id==='space:walk')return walk();
 else if(id==='space:play')return begin();
 else if(id==='space:cast'){setPureScene(s.figures);focus()}
 else if(id==='settings:sound')return ambient();
 else if(id==='space:plan'&&mode!=='orbit'){
  $('plan').hidden=!$('plan').hidden;
  if(!$('plan').hidden){if(mode==='walk')$('planHint').textContent='点浅色通道选点，方向键可接手步行。橙线为路线，白点是你。';drawPlan()}
 }
 else if(id==='settings:gray'){view.gray();diagnostics()}
 else if(id==='settings:gi'){setGI(!view.gi);return true}
 else if(kind==='quality'&&levels.some(b=>b.dataset.quality===val)){setQuality(val);return true}
 else if(id==='settings:fast'){setQuality(view.fast?'quality':'fast');return true}
 else if(id==='settings:reset')return show(view.shot.id);
 else if(id==='space:leave'&&mode!=='orbit')leave();
 else return false;
 view.dirty();refresh();return true
}
function snapshot(){
 const btn=(id,label,active=false,disabled=false)=>({id,label,active,disabled,type:'button'});
 const live=mode==='play'&&!s.end&&(!s.closed||!!next(s));
 return {activeCamera:view.shot.id,cameras:shots.map(o=>({id:o.id,label:o.label,active:o.id===view.shot.id,disabled:live,group:'织梦 · 梦境集市',thumb:'episodes/ep06/stills/'+o.id+'.webp?v=62'})),
 readout:{canFreeWalk:mode!=='play',walking:mode!=='orbit',freeWalking:mode==='walk',walkLocation:mode==='walk'?'北岸 · 渡口与河心':''},
 groups:[
 {id:'light',label:'沿河光线',items:[btn('light:night','夜景',!s.day),btn('light:day','日景',s.day)]},
 {id:'route',label:'人物与街道',items:[btn('space:play','六人入市 · 分场排演',mode==='play',mode==='play'),...tours.map(([n],i)=>btn('tour:'+i,n,mode==='tour'&&tourIndex===i,mode==='play'))]},
 {id:'space',label:'实地走位',items:[btn('space:walk',mode==='walk'?'结束步行':'自由步行',mode==='walk',mode==='play'),btn('space:cast',s.figures?'隐藏人物 · 纯场景':'显示人物和摊主',s.figures),btn('space:plan','动线图',!$('plan').hidden,mode==='orbit'),{type:'info',label:'点「六人入市」排演零币取票、本人登记、清账、看秤和离港。巡市与勘景不修改比赛状态。'}]},
 {id:'settings',label:'画面',items:[btn('settings:reset','机位复位',false,live),btn('settings:sound',atmosphere.enabled?'关闭环境声':'开启环境声',atmosphere.enabled),btn('settings:gray','灰模对照',view.mono),btn('settings:gi','间接光 · G',view.gi,!!view.renderer.cpu),btn('settings:fast','流畅画质',view.fast),...levels.slice(1).map(b=>btn('quality:'+b.dataset.quality,b.textContent+'画质',view.quality===b.dataset.quality)),{type:'info',label:view.renderer.cpu?'当前为 CPU 三维绘制，使用同一套场景、人物和路径，反射与光影简化。关闭流畅画质可提高静帧分辨率。':'实景采用水面倒影、月光投影与独立材质贴图。流畅档采用顶点光照，低分辨率反射。'}]}
 ]};
}
document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>({play:begin,tour:()=>launchTour(0),walk})[b.dataset.act]());
for(const shot of shots)$('lens').add(new Option(shot.label,shot.id));
for(const [i,[name]] of tours.entries())$('lens').add(new Option('导览 · '+name,'tour:'+i));
applyCast(true);$('actors').onclick=()=>invoke('space:cast');$('ambient').onclick=ambient;
$('lens').onchange=e=>{
 const id=e.target.value;
 if(!id.startsWith('tour:'))return show(id);
 e.target.value=view.shot.id;invoke(id)
};
$('light').onclick=()=>invoke(s.day?'light:night':'light:day');
$('decline').onclick=decline;$('go').onclick=primary;$('alt').onclick=secondary;
$('speed').onclick=()=>{rate=(rate+1)%rates.length;$('speed').textContent=rates[rate]+'×';focus()};
$('diagram').onclick=navInput;
$('chart').onclick=()=>invoke('space:plan');$('fold').onclick=()=>$('plan').hidden=true;$('exit').onclick=leave;$('cancel').onclick=cancelPrompt;
$('still').onclick=()=>{const a=document.createElement('a');a.download='EP06-'+view.shot.id+'.png';a.href=capture();a.click()};
for(const el of document.querySelectorAll('[data-move]')){
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);keys.add(el.dataset.move)};
 el.onlostpointercapture=()=>keys.delete(el.dataset.move);
}
canvas.onpointerdown=e=>{focus();drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{
 if(!drag||mode!=='walk')return;
 if(walking)stop();
 yaw-=(e.clientX-drag[0])*.005;pitch=Math.max(-1.09,Math.min(1.07,pitch-(e.clientY-drag[1])*.004));drag=[e.clientX,e.clientY];first()
};
canvas.onlostpointercapture=()=>{drag=null;view.dirty()};
window.addEventListener('blur',()=>{drag=null;keys.clear()});
window.addEventListener('keydown',e=>{
 if(e.target.isContentEditable||/INPUT|TEXTAREA/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.target.tagName==='SELECT'&&!['KeyV','KeyH','KeyB','KeyG'].includes(e.code))return;
 if(!e.repeat){
  if(e.code==='KeyV'||e.code==='KeyH'&&!e.shiftKey)invoke('space:cast');
  if(e.code==='KeyB')ambient();
  if(e.code==='KeyH'&&e.shiftKey&&!embedded)document.documentElement.classList.toggle('clean');
  if(e.code==='KeyM'&&mode!=='orbit')invoke('space:plan');
  if(e.code==='Escape'){if(exitPending||declinePending){cancelPrompt();return}if(panel.open){panel.open=false;focus()}else if(!$('plan').hidden)$('plan').hidden=true;else if(mode!=='orbit')leave()}
  if(e.code==='KeyE'&&mode!=='orbit'&&!declinePending&&!exitPending)primary();
  if(e.code==='KeyG')invoke(e.shiftKey?'settings:gray':'settings:gi');
  if(mode==='play'&&s.watching&&['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){release(s);auto=s.inspectTimer=false;taskView('scale');status()}
 }
 if(mode==='walk'&&/^(Key[WASD]|Arrow)/.test(e.code)){keys.add(e.code);if(e.code.startsWith('Arrow'))e.preventDefault()}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('visibilitychange',()=>{
 cancelAnimationFrame(frame);keys.clear();previous=0;
 if(!document.hidden&&!dispose)frame=requestAnimationFrame(frameLoop)
});
if(embedded)try{
 const clean=()=>document.documentElement.classList.toggle('clean',parent.document.body.classList.contains('studio-clean'));
 const watcher=new MutationObserver(clean);watcher.observe(parent.document.body,{attributes:true,attributeFilter:['class']});clean();
 window.addEventListener('pagehide',()=>watcher.disconnect(),{once:true})
}catch{}
function capture(type='image/png'){
 view.render(s,clock,true);return canvas.toDataURL(type==='image/jpeg'?type:'image/png',.94)
}
function shutdown(){
 if(dispose)return;studioBindings(false);atmosphere.dispose();dispose=true;if(embedded)try{if(parent.__WORLD__===world)delete parent.__WORLD__}catch{}ready=false;cancelAnimationFrame(frame);sound?.close().catch(()=>{});view.dispose()
}
// The studio normally maps H to clean framing. Capture it before the
// document's generic shortcut, on either side of this same-origin frame.
// A key event never bubbles across a frame boundary.
function studioKeys(e){
 if(dispose||!ready||!frameElement?.isConnected||parent.document.documentElement.dataset.portalScene!=='ep06')return;
 if(e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName))return;
 const code=e.code;
 if(code!=='KeyH'&&!(e.currentTarget===parent&&(code==='KeyG'||code==='KeyB')))return;
 e.stopImmediatePropagation();e.preventDefault();
 if(e.repeat)return;
 if(code==='KeyH'){
  if(e.shiftKey)parent.dispatchEvent(new parent.CustomEvent('otherworld:toggleclean',{detail:{scene:'ep06',from:'child'}}));
  else invoke('space:cast')
 }else if(code==='KeyG')invoke(e.shiftKey?'settings:gray':'settings:gi');
 else ambient()
}
let cleanControl,cleanTitle;
function studioBindings(on){
 if(!embedded)return;
 try{
  if(on){
   cleanControl=parent.document.getElementById('studio-clean');
   if(cleanControl){cleanTitle=cleanControl.title;cleanControl.title='隐藏界面 Shift+H · 人物 H'}
  }else if(cleanControl?.title==='隐藏界面 Shift+H · 人物 H')cleanControl.title=cleanTitle;
  for(const w of [window,parent])w[on?'addEventListener':'removeEventListener']('keydown',studioKeys,true)
 }catch{}
}
studioBindings(true);
window.addEventListener('ep06:dispose',shutdown,{once:true});
window.addEventListener('pagehide',ev=>{if(!ev.persisted)shutdown()});
window.EP06={get ready(){return ready},getStudioState:snapshot,setCamera:show,invoke,capture,
 inspect:()=>({mode,ambient:atmosphere.enabled,castVisible:s.figures,shot:view.shot.id,active:next(s),state:structuredClone(s),path,feet,auto,walking,rate:rates[rate],remaining,render:{...view.renderer.info.render,cpu:!!view.renderer.cpu},camera:view.camera.position.toArray()})};
const world={setQuality,setGI,get quality(){return view.quality},get gi(){return view.gi},
 setPureScene,get pureScene(){return s.hidePeople},
 get diagnostics(){return {...view.debug(),audio:atmosphere.inspect(),mode,eye:view.camera.position.toArray(),figures:s.figures}}};
window.__WORLD__=world;
if(embedded)try{
 if(!parent.__WORLD__)parent.__WORLD__=world
}catch{}
window.__OWCapture={kind:'ep06',ready:()=>ready,capture};
const entry=document.documentElement.dataset||{};
if(entry.lens&&shots.some(c=>c.id===entry.lens)){
 show(entry.lens);
 if(entry.day==='1')invoke('light:day');
 if(entry.walk==='1')walk()
}
view.render(s,0,true);ready=true;$('loading').hidden=true;refresh();
if(embedded)parent.postMessage({type:'ep06-ready'},location.origin);
frame=requestAnimationFrame(frameLoop);
