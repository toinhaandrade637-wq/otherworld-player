import {traverse} from './traverse.js?v=20'
import {createDrill} from './drill.js?v=20'
import {ids,names,stations,clamp} from './layout.js?v=20'
import {state,beats,acts,clock,seasonText,seasonName,actor,teams} from './score.js?v=20'
import {plan,updatePlan} from './chart.js?v=20'
import {makeScout} from './scout.js?v=20'
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],set=(e,s)=>{if(e.textContent!==s)e.textContent=s}
const cameraNotes=[
 '钟塔在右，河谷从左后方折进画面。山脊、瀑布和树顶分作三层。',
 '南侧看北口。石环落在林窗下，左边晾衣架，右边是靠树搭起的棚屋。',
 '沿着林道贴地看花。北口通向水闸，东边的藤口通往河岸。',
 '铜轮连着闸门，踏杆藏在水车背面。保留一条同时看见轮、闸与祭坛的视线。',
 '从下游回望落水口。水势承接闸门变化，这里没有签到点。',
 '水位看石阶，方位看老树的板根。高水位走浮桥，退水后往南找浅滩。',
 '南北两岸相隔 22 米。南端看楔槽，北端看绳结，两次救桥分开拍。',
 '过桥后循崖缘上行。秋祭坛藏在落叶下，绕过高地才能看见塔门。',
 '先认远处的钟面，再把机位落到南门。过门槛时要看清最后一个人。'
]
const variations=[
 ['云雾退向远山，亮处留给林冠。','先看亮起的林窗，再看地面的六人起点。','花瓣逆光透白，藤根封住东口。','冲开花根，嫩芽石才露出来。','碧水清浅，岩壁垂着细股水流。','只有天然石台，雨滴石尚未显露。','两岸断开，倾斜的树还站着。','高地有路，秋祭坛尚未显露。','钟面有四道季节刻痕，塔门关闭。'],
 ['洪峰冲下石阶，闪电只照亮远山。','雨水沿棚檐落下，石环仍是起点。','雨打卷叶，五人向东，林序独自北上。','先卸压再关闸，春灯持续亮着。','水雾扩到两岸，白浪卷起断枝。','浮桥先抵岸，退水后才触碰雨滴石。','暴雨灌入谷底，峡谷依旧断开。','湿石路变暗，崖边还没有秋坛。','第二盏灯亮后，塔门仍然关闭。'],
 ['风卷过金褐树冠，河道退成窄线。','落叶漫过石环，右侧棚屋照旧。','花茎枯弯，春天冲开的藤口仍通。','闸门已闭，墙脚留着洪水线。','水量回落，裸露的岩层重新可见。','浮桥卡在东岸，队伍改走浅滩。','风倒巨木，五人先过，林序留下加固。','程希拨开落叶，林序亲手按下枯叶石。','三灯齐亮。等冬季第一声钟响才开门。'],
 ['雪盖住树顶，深色钟塔仍指明终点。','积雪陷进石缝，六人最后一次出发。','花梗覆冰，藤口没有重新合上。','闸门封冻，保留夏季关闸后的低水位。','瀑布边缘冻结，水道覆上冰壳。','沿低位河床穿过，避开靠岸的浮桥。','桥脚开裂，陈默补楔，林序压住北端绳结。','周之之折返半步，六人一起冲向钟塔。','23:51，六人全部进塔，最后一格预见仍亮着。']
]
const icons=['M5 21Q8 12 16 8M7 17C1 4 15 7 20 3Q21 21 7 17Z','M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2M8 15q0 3 3 3','M4 20L17 7M6 18L3 11l5 1-1-7 6 3L20 3l-1 8 3 3-7 2 1 4-10-2Z','M12 1v22M3 6l18 12M3 18L21 6M8 4l4 3 4-3M8 20l4-3 4 3M3 10l4-1-1-5M21 14l-4 1 1 5M6 20l1-5-4-1M18 4l-1 5 4 1']
const accents=['#d4e5aa','#ade1eb','#ecca8c','#d8e6ef']
let mode='model',season=0,id=1,t=0,studio,play=false,cast=false,close=false,gray=false,quality=true,toastTimer,token=0,lastBeat='',lastLoad=0
// A single disclosure replaces duplicate controls only after the host is ready.
if(window.parent!==window)try{
 const host=window.parent.document,root=host.documentElement
 const nav=host.getElementById('nav-toggle'),full=host.querySelector('[data-portal-action="fullscreen"]')
 if(root.dataset.portalScene==='ep03'&&nav&&full){
  const tools=document.querySelector('.tools')
  for(const [label,target] of [['切换世界',nav],['全屏切换',full]]){
   const b=document.createElement('button')
   b.textContent=label
   b.onclick=()=>{target.click();if(target===nav)host.getElementById('drawer-close')?.focus()}
   tools.append(b)
  }
  tools.style.gridTemplateColumns='repeat(2,1fr)'
  root.classList.add('forest-native')
  window.addEventListener('pagehide',()=>root.classList.remove('forest-native'))
 }
}catch{/* A cross-origin embed keeps its own navigation. */}
function notify(msg){set($('toast'),msg);$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2800)}
function btn(b,v){b.classList.toggle('on',v);b.setAttribute('aria-pressed',String(v))}
function populate(){
 $('seasons').innerHTML=seasonText.map((x,j)=>'<button data-season="'+j+'" title="'+x+' · '+seasonName[j]+'"><svg viewBox="0 0 24 24"><path stroke-linejoin="round" stroke-linecap="round" d="'+icons[j]+'"/></svg>'+x+'</button>').join('')
 $('jump').innerHTML=acts.map((a,i)=>'<option value="'+i+'">03-'+a[2]+'　'+a[3]+'</option>').join('')
 all('[data-season]').forEach((b,j)=>b.onclick=()=>seasonChange(j))
 all('nav button').forEach(b=>b.onclick=()=>{pop(false);switchTo(b.dataset.mode)})
}
function styleSeason(){
 document.body.style.setProperty('--accent',accents[season])
 all('[data-season]').forEach((b,j)=>btn(b,j===season))
 $('shots').innerHTML=ids.map((x,j)=>'<button data-camera="'+j+'" aria-label="F'+x+' '+names[j]+'"><small>F'+x+'</small>'+['森林全貌','巨树营地','花谷','古水闸','瀑布河谷','河岸石台','巨树峡谷','峡谷高地','中央钟塔'][j]+'</button>').join('')
 all('#shots button').forEach((b,j)=>b.onclick=()=>choose(j))
 $('cues').innerHTML=beats[season].map(([v,label])=>'<button data-time="'+v+'">'+clock(v)+'　'+label+'</button>').join('')
 all('#cues button').forEach((b,j)=>b.onclick=()=>{const [n,,idx]=beats[season][j];pause();cast=true;seek(n);choose(idx,true);if(mode==="model")detailBeat(idx,n)})
 if(mode==='map')drawPlan()
 lastBeat=''
}
function drawPlan(){
 plan($('terrain'),$('brief'),season)
 $('goto3').onclick=()=>{id=currentShot();cast=true;timeline(true);switchTo('model')}
 all('[data-spot]').forEach(v=>{
  v.onclick=()=>{id=Number(v.dataset.spot);switchTo('model')}
  v.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')v.onclick()}
 })
}
function caption(){
 const is3=mode==='model'
 set($('kicker'),'时间循环森林　 /　 F'+ids[id])
 set($('title'),names[id])
 set($('note'),studio?.walking?'WASD 行走　·　拖动看向　·　Esc 返回':studio?.flying?'拖动退出跟随':cast?'六人排演　·　'+clock(t):'')
 btn($('walk'),!!studio?.walking);btn($('track'),!!studio?.flying);btn($('closeup'),close);btn($('cast'),cast)
 $('pads').hidden=!is3||!studio?.walking
 all('#shots button').forEach((b,j)=>btn(b,j===id))
}
let tour=null
function endTour(){
 if(!tour)return
 const saved=tour.saved
 tour=null;$('ruler').hidden=true;document.body.classList.remove('tour')
 cast=saved.cast;seek(saved.time);studio.preset(id);caption();invalidate()
}
function distanceAt(d,auto=false){
 tour.at=clamp(d,0,tour.path.metres)
 studio.along(tour.path,tour.at)
 const v=tour.path.at(tour.at)
 tour.auto=auto&&tour.at<tour.path.metres
 $('metres').value=tour.at
 set($('place'),v.label+'　'+tour.at.toFixed(1)+' / '+tour.path.metres.toFixed(1)+' m')
 set($('stride'),tour.auto?'暂停':'行走')
 invalidate()
}
function beginTour(s,alone=false){
 if(!studio||mode!=='model'||rehearsal)return
 const saved=tour&&season===s?tour.saved:{time:s===season?t:[0,550,1027,1356][s],cast:tour?.saved.cast??cast}
 timeline(false);shots(false);pop(false);cast=false
 const path=traverse(s,alone)
 tour={saved,path}
 studio.preset(id);seek(path.time)
 $('ruler').hidden=false;$('branch').hidden=s!==1
 set($('branch'),alone?'切到五人':'切到林序')
 $('metres').max=path.metres;document.body.classList.add('tour')
 distanceAt(0);$('view').focus()
}
$('tour').onclick=()=>beginTour(season)
$('branch').onclick=()=>beginTour(1,!tour.path.alone)
$('stride').onclick=()=>distanceAt(tour.at>=tour.path.metres?0:tour.at,!tour.auto)
$('metres').oninput=e=>distanceAt(+e.target.value)
$('endTour').onclick=endTour
function choose(j,keep=false){
 endTour()
 id=(j+9)%9;close=false
 shots(false)
 if(mode==='model'&&studio){if(!keep)pause();studio.preset(id);invalidate()}
 caption()
}
function seasonChange(j){
 if(tour)return beginTour(j)
 const resp=[0,550,1027,1356]
 pause()
 if(studio?.walking)studio.walk(false)
 seek(resp[j]);choose(id)
}
function detailBeat(j,n){
 if(!studio)return
 const tight=j===5&&(n===547||n===616)||j===6&&n===1332
 if(tight)studio.preset(j,true)
 close=tight||studio.insert(j,n)
 caption()
}
function currentShot(){return (beats[season].findLast(a=>t>=a[0])||beats[season][0])[2]}
function seek(n){
 t=clamp(n,0,1431)
 const st=state(t),changed=season!==st.season
 if(changed){
  season=st.season;styleSeason()
  if(mode==='model'&&studio&&!studio.flying)studio.preset(id)

 }
 const active=beats[season].findLastIndex(v=>v[0]<=t)
 if(lastBeat!==season+'-'+active){
  lastBeat=season+'-'+active
  const keys=all('#cues button');keys.forEach((b,j)=>btn(b,j===active))
  const b=keys[active];if(b)$('cues').scrollLeft=Math.max(0,b.offsetLeft-innerWidth*.42)
  if(mode==='model'&&play&&!studio?.flying&&!studio?.walking){choose(currentShot(),true);detailBeat(id,beats[season][active][0])}
 }
 set($('time'),clock(t));$('scrub').value=t;$('jump').value=st.cue
 if(mode==='map')updatePlan(t)
 if(mode==='model'){
  const crossed=teams.filter((_,i)=>actor(t,i).inside).length
  set($('readout'),(st.preview&&cast?'预见 · 五秒　':'')+(st.gate?'闸开':'闸闭')+'　'+st.lights+' / 3 灯　'+(st.open?'已入塔 '+crossed+'/6':'塔门关闭')+(st.won?'　完成':''))
  caption()
 }
 if(t===1431)pause()
}
function pause(){play=false;set($('play'),'▶ 排演')}
async function switchTo(next){
 endTour()
 if(next==='drill')return enterDrill()
 if(rehearsal){rehearsal=false;document.body.classList.remove('drill');$('console').hidden=true;styleSeason()}
 pause();mode=next;document.body.dataset.mode=mode;const own=++token
 pop(false)
 all('nav button').forEach(b=>btn(b,b.dataset.mode===mode))
 if(mode==='map')drawPlan()
 shots(false)
 if(mode==='model'){
  set($('load'),'正在搭建林冠与地形…');$('load').hidden=false
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  if(token!==own)return
  try{
   if(!studio){studio=makeScout($('view'),notify);if(studio.cpu)notify('当前使用 CPU 三维绘制，切换机位和季节会稍慢。')}
   studio.resize();studio.preset(id);$('load').hidden=true;invalidate()
  }catch(e){console.error(e);notify('图形环境不可用，已打开动线总图。');return switchTo('map')}
 }
 choose(id);seek(t)
}
let rehearsal=false,drill,paused=false,three=false,cache='',lastAction='',lastMap=-1,ms=0,drawAt=0,dirt=true
function invalidate(){dirt=true}
for(const k of ['input','wheel','resize'])window.addEventListener(k,invalidate,{passive:true,capture:true})
window.addEventListener('click',e=>{
 if(e.target.closest('#actions,#cmds,#switchView,#cues,#play,#hold'))invalidate()
},true)
window.addEventListener('keydown',e=>{if(studio?.walking||e.key==='h'||e.key==='Escape')invalidate()})
window.addEventListener('pointermove',e=>{if(e.buttons)dirt=true})
const poses={wheel:'转轮',touch:'触碰',signal:'示意',preview:'预见',pass:'交楔',pedal:'踩杆',walk:'移动',idle:'待命',turn:'转轮',press:'触碰',crouch:'俯身',tie:'打结',pull:'回拉',hold:'压杆',frozen:'冻结'}
function refreshDrill(force=false){
 const q=drill.snapshot(),v=q.state
 if(force||lastMap!==q.season){
  lastMap=q.season
  document.body.style.setProperty('--accent',accents[q.season])
  plan($('terrain'),$('brief'),q.season)
  $('brief').innerHTML='<div class="meta">EP 03　 /　 六人机关联排</div><h2 id="location"></h2><p id="sceneFact"></p><div class="meters" id="physical"></div><div id="markers" class="dots"></div><p style="font-size:12px">橙点为林序，其他五人为白点。线路表示当季目标，须先完成对应机关。切换栏目会暂停联排并保留进度。</p>'
  all('[data-spot]').forEach(v=>{v.removeAttribute('role');v.removeAttribute('tabindex');v.style.cursor='default'})
 }
 const p=q.actors.find(a=>a.footTarget||a.target)
 const stamp=q.season+'-'+q.shot+'-'+q.detail+'-'+p?.pose
 if(stamp!==cache||force){
  cache=stamp;dirt=true
  if(three&&studio){
   studio.preset(q.shot,q.detail||q.shot===8||q.shot===5&&q.state.floating&&!q.state.low)
   if((q.shot===2||p)&&!(p?.pose==='tie'&&q.shot===5))studio.insert(q.shot,q.time,q.actors)
  }
 }
 const who=q.actors.filter(a=>a.inside).length
 const status=[v.gate?'闸开':'闸闭',v.lights+' / 3 灯',v.open?'进塔 '+who+'/6':'塔门关闭']
 const title=seasonText[q.season]+' · '+seasonName[q.season]+'　'+names[q.shot]
 set($('stamp'),clock(q.time)+'　'+seasonText[q.season])
 set($('phase'),title+'　　 '+status.join('　'))
 if(!three){
  updatePlan(q.time,q);set($('location'),title)
  set($('sceneFact'),cameraNotes[q.shot]);set($('physical'),status.join('　 ·　 '))
  const labels=q.actors.map((a,i)=>'<div><b>'+teams[i]+'</b> '+(a.inside?'入塔':poses[a.pose]||'在场')+'　'+Math.round(a.x)+' , '+Math.round(a.z)+'</div>').join('')
  if($('markers').dataset.labels!==labels){
   $('markers').innerHTML=labels;$('markers').dataset.labels=labels
  }
 }
 set($('task'),[q.hint,q.message].filter(Boolean).join('　·　'))
 const sig=JSON.stringify([q.actions,paused]);if(lastAction!==sig)dirt=true
 if(sig!==lastAction){
  $('cmds').replaceChildren()
  for(const a of q.actions){
   const b=document.createElement('button');b.disabled=paused||!!a.disabled
   b.textContent=a.label;b.onclick=()=>{drill.act(a.id);refreshDrill();dirt=true}
   $('cmds').append(b)
  }
  lastAction=sig
 }
 set($('hold'),paused?'继续':'暂停')
 $('hold').disabled=!!q.done
 return q
}
async function enterDrill(){
 if(!drill)drill=createDrill()
 rehearsal=true;pause();mode=three?'model':'map'
 document.body.classList.add('drill');document.body.dataset.mode=mode
 $('console').hidden=false;pop(false);$('pads').hidden=true
 all('nav button').forEach(b=>btn(b,b.dataset.mode==='drill'))
 set($('switchView'),three?'平面视角':'三维视角')
 const own=++token
 if(three){
  set($('load'),'正在搭建林冠与地形…');$('load').hidden=false
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  if(own!==token)return
  try{
   if(!studio){studio=makeScout($('view'),notify);if(studio.cpu)notify('当前使用 CPU 三维绘制，切换机位和季节会稍慢。')}
   studio.resize();studio.setGray(false);$('load').hidden=true
  }catch(e){console.error(e);three=false;notify('当前浏览器无法启用三维，已返回平面联排');return enterDrill()}
 }
 refreshDrill(true)
}
$('switchView').onclick=()=>{three=!three;enterDrill()}
$('hold').onclick=()=>{paused=!paused;refreshDrill()}
function frame(ts){
 const delta=Math.min((ts-lastLoad)/1000,studio?.cpu?.55:1.25)
 lastLoad=ts
 if(document.hidden){requestAnimationFrame(frame);return}
 if(tour?.auto)distanceAt(tour.at+delta*1.45,true)
 if(play)seek(t+delta*parseInt($('speed').value))
 let snap=null
 if(rehearsal){
  if(!paused&&!$('book').open&&(!three||$('load').hidden))drill.tick(delta*(drill.snapshot().busy?parseInt($('rate').value):1))
  if(ts-ms>65||dirt){ms=ts;snap=refreshDrill();if(!three)dirt=false}
  else snap=drill.snapshot()
 }
 if(studio&&mode==='model'&&$('load').hidden){
  const running=play||studio.walking||(snap?.busy||snap?.state.iceProgress>0&&snap?.state.out<0)&&!paused
  const interval=studio.software?(running?210:Infinity):(running?15:33)
  if(dirt||ts-drawAt>=interval){
   drawAt=ts;dirt=false
   try{
   if(snap)studio.render(snap.time,ts/1000,true,snap)
   else{
    studio.render(t,ts/1000,cast)
    if(gray!==studio.gray){studio.setGray(gray);dirt=true}
   }
   }catch(err){
    console.error(err)
    if(quality){quality=false;studio.setQuality(false);invalidate();notify('已切换到流畅模式')}
    else {pause();paused=true;set($('load'),'渲染中断，可从左上角切回动线总图。');$('load').hidden=false}
   }
  }
 }
 requestAnimationFrame(frame)
}
function clean(b){
 pop(false);shots(false)
 document.body.classList.toggle('clean',b);$('restore').hidden=!b
 if(studio&&mode==='model')studio.resize();invalidate()
}
function pop(v){
 if(v&&tour)endTour()
 $('drawer').hidden=!v;$('menu').setAttribute('aria-expanded',String(v))
 if(v)shots(false)
}
function shots(v){
 $('shots').hidden=!v;$('title').setAttribute('aria-expanded',String(v))
 if(v)pop(false)
}
function timeline(v){
 document.body.classList.toggle('timeline',v)
 btn($('timeline'),v);btn($('reel'),v);if(!v)pause()
 if(mode==='model')studio?.resize()
 invalidate()
}
$('timeline').onclick=$('reel').onclick=()=>timeline(!document.body.classList.contains('timeline'))
$('hideReel').onclick=()=>{if(mode==='map'){timeline(false);switchTo('model')}else timeline(false)}
$('menu').onclick=()=>pop($('drawer').hidden)
$('title').onclick=()=>shots($('shots').hidden)
$('drawer').addEventListener('click',e=>{if(e.target.closest('button'))pop(false)})
window.addEventListener('pointerdown',e=>{
 if(!e.target.closest('header'))pop(false)
 if(!e.target.closest('#shots,#title'))shots(false)
})
$('prev').onclick=()=>choose(id-1);$('next').onclick=()=>choose(id+1)
$('clean').onclick=()=>clean(true);$('restore').onclick=()=>clean(false)
$('closeup').onclick=()=>{pause();close=!close;studio?.preset(id,close);caption()}
$('reset').onclick=()=>choose(id)
$('cast').onclick=()=>{cast=!cast;caption()}
$('walk').onclick=()=>{if(!studio)return;pause();studio.walk(!studio.walking);caption()}
function follow(i){if(!studio)return;cast=true;studio.follow(i);caption();pop(false)}
$('track').onclick=()=>{if(studio?.flying)choose(id);else follow(season===1?1:0)}
$('solo').onclick=()=>follow(0)

$('shade').onclick=()=>{gray=!gray;studio?.setGray(gray);btn($('shade'),gray)}
$('tier').onclick=()=>{quality=!quality;studio?.setQuality(quality);set($('tier'),quality?'切至流畅':'切至精细')}
$('photo').onclick=()=>{if(!studio)return;const a=document.createElement('a');a.href=$('view').toDataURL();a.download='EP03_'+seasonText[season]+'_F'+ids[id]+'_'+Math.floor(t)+'.png';a.click();pop(false)}
$('view').addEventListener('pointermove',e=>{if(e.buttons&&!rehearsal)caption()})
all('#pads button').forEach(b=>{
 const input=type=>$('view').dispatchEvent(new KeyboardEvent(type,{code:b.dataset.key}))
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);input('keydown')}
 b.onlostpointercapture=()=>input('keyup')
})
$('play').onclick=()=>{
 if(play)return pause()
 if(t>=1431)seek(0)
 if(studio?.walking)studio.walk(false)
 cast=true;play=true;set($('play'),'Ⅱ 暂停')
 if(mode==='model'&&!studio?.flying)choose(currentShot(),true)
 caption()
}
$('scrub').oninput=e=>{pause();if(studio?.walking)studio.walk(false);seek(+e.target.value)}
$('jump').onchange=e=>{const a=acts[+e.target.value];pause();cast=true;seek(a[0]);choose(a[1],true)}
$('info').onclick=()=>{
 if(rehearsal){
   $('notes').innerHTML='<div class="meta">A18　 /　 联排说明</div><h2>四季只有一场挑战</h2><p>从下方选择指令。执行指令时可调倍速，等候指令期间按原速计时，换视角保留机关状态。尝试越过步骤时，提示区会指出阻挡原因。前十秒只能观察，正式开始后，命令与等候都会消耗六分钟时限。</p><h3>谁动了机关</h3><p>春天林序开闸，周之之按嫩芽石。夏天林序先卸压，其余五人在河岸搭桥。程希重塑普通木楔，陈默登记。秋天让五人先过，林序绑绳，程希拨叶，林序按枯叶石。冬天陈默补楔，周之之拉回林序，六人全部进塔。</p><h3>判定</h3><p>未亮坛就等到当季结束会失败。本次联排在冬季检查桥脚后留出约 20 秒指令时间，超时冰封将追上纪衡。被冻住的队友需要一名队友连续按杆 45 秒，松手或换人须重来。冬季塔门需三灯齐亮，24:00 前六人入内。</p><p>这是导演指令联排，沿米制路线推进。没有六端联机或完整角色表演。平面视角为实际队列位置，三维可用鼠标转动镜头。</p>'
   $('book').showModal();return
 }
 const dimensions=['北向上，格距 10 m。F01 是观察机位，F06 用于交代上下游关系。','回营石环直径 10 m。六名替身各高 1.72 m，步行眼高 1.62 m。','分岔点 X −92、Z 24。北上闸边近路，到水闸西平台，西坡绕行比近路多约 27.21 m。','闸墙跨河，轮轴与踏杆在西岸。闸岸标高 8 m，机位从下游看向闸口。','河床自北向南降低，落水段在 Z −12 至 −9，落差约 6.45 m。','浮桥跨度 18 m，高水 2.20 m，浮桥面 2.45 m，低水 0.15 m。','树桥长 22 m，桥面约宽 2.3 m。南锚 Z 21，北锚 Z −1，桥面高 3 m。','高地标高 5 m。北锚到进塔判定线约 65 m，压绳后最后 20 秒均速约 3.3 m/s。','钟塔约高 62 m，塔门朝南，入口净宽 4 m。以六人中心各深入门内至少 0.38 m 为过线标准。']
 $('notes').innerHTML='<div class="meta">A18　 /　 EP 03　 ·　 V7.4.2</div><h2>F'+ids[id]+'　'+names[id]+'</h2><p>'+cameraNotes[id]+'</p><h3>尺度与视线</h3><p>'+dimensions[id]+'</p><h3>跨季连续性</h3>'+variations.map((a,s)=>'<p>'+seasonText[s]+'　'+a[id]+'</p>').join('')+'<h3>排演说明</h3><p>前三次钟响，六人回营，签到清零，场地改动和已点亮的灯保留。当季漏坛即失败。冬季冰封追上玩家后暂时出局，需一名队友连续压杆 45 秒。六人须在 24 分钟内全部进塔。</p><p>当前为实时三维勘景模型。'+(studio?.cpu?'此设备使用 CPU 光栅化，保留同一套网格与机位，水光和天气采用近似表现。':'')+'尺度、分段时点及人物站位为排演提案。时间轴沿成功路线播放，另进机关联排可试失败及救援。人物为走位替身。切季直达代表时刻，时间条可回到季初。</p><p>人眼走线按 1.62 m 眼高查看。拖动米尺或用方向键前后走一米，夏天可切换到林序。走线期间固定机关、水位与时刻，退出后恢复原排演。</p><p>点击景名选景　← → 换景　1–4 换季　H 净画面　Esc 返回</p>'
 $('book').showModal()
}
$('exit').onclick=()=>$('book').close()
window.addEventListener('resize',()=>{if(mode==='model')studio?.resize()})
window.addEventListener('keydown',e=>{
 if($('book').open||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return
 if(tour&&e.key==='Escape'){clean(false);endTour();return}
 if(tour&&['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault()
  return distanceAt(tour.at+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(e.shiftKey?10:1))
 }
 if(e.key==='Escape'){clean(false);pop(false);shots(false);if(rehearsal)return;if(mode==='model'&&(studio?.walking||studio?.flying))choose(id);return}
 if(e.key.toLowerCase()==='h')return clean(!document.body.classList.contains('clean'))
 if(rehearsal||studio?.walking&&mode==="model"||/INPUT|SELECT/.test(e.target.tagName))return
 if(/^[1-4]$/.test(e.key))return seasonChange(+e.key-1)
 if(mode!=='map'&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();choose(id+(e.key==='ArrowRight'?1:-1))}
})
$('view').addEventListener('webglcontextlost',e=>{
 e.preventDefault();pause();paused=true
 if(rehearsal&&three){three=false;enterDrill()}
 else if(mode==='model')switchTo('map')
 notify('三维暂时中断，已保留动线和进度。')
})
$('view').addEventListener('webglcontextrestored',()=>{invalidate();notify('三维已恢复，可从菜单切回。')})
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(tour)distanceAt(tour.at);pause();if(rehearsal)paused=true}})
window.addEventListener('pagehide',e=>{if(!e.persisted)studio?.close()})
populate();styleSeason();switchTo('model');requestAnimationFrame(frame)
window.EP03={get ready(){return !!studio?.stats.frames},diagnostics:()=>({mode,season,time:t,shot:ids[id],metres:tour?.at,section:tour?.path.at(tour.at).section,...studio?.stats}),setCamera:j=>{if(Number.isInteger(+j)&&+j>=0&&+j<ids.length&&!rehearsal){choose(+j);return true}return false},getStudioState:()=>({activeCamera:String(id),cameras:names.map((name,i)=>({id:String(i),label:name,name,active:i===id})),groups:[]}),clean}
