'use strict';
const $=id=>document.getElementById(id),embed=parent!==window,liveActs=['key','city','gate','life','choice','unseal','invite','yieldPen','offer','sensor','open','pass','teacher','campus','withdraw'];
let story=opening08(),feet={x:0,z:0},preview=null,shot=-1,fly=null,path08Now=null,standby=null,heading=0,tilt=0;
const params08=new URLSearchParams(location.search);
const indirect08={value:1};
let inheritedPure08=false;
try{inheritedPure08=embed&&new URLSearchParams(parent.location.search).get('pureScene')==='1'}catch{}
let empty08=params08.has('pureScene')?params08.get('pureScene')==='1':inheritedPure08||params08.get('empty')==='1',depth08=params08.get('lens')!=='deep';
function castUI08(){
 document.body.classList.toggle('pure',empty08);
 const btn=$('people');
 btn.setAttribute('aria-pressed',String(empty08));
 btn.querySelector('span').textContent=empty08?'显示人物':'纯场景模式';
}
function showSet08(empty){
 empty08=!!empty;castUI08();foley08.setPureScene(empty08);
 if(dialog==='options'){closeMenu();menu('options')}
 if(layout){layout.castRevision++;renderer.shadowMap.needsUpdate=true;dirty=true}
 return empty08
}
let crossing=null,takeTools=true,classCast=true;
// Store blocking per person. A cut must never hand the previous person's feet to the next speaker.
let marks08={class:[],station:[]};
let keys=new Set(),stick=[0,0],token=0,ready=false,disposed=false,fast=innerWidth<600,blocking=false,roomID='',busyUntil=0;
let prevTime=0,navTime=0,observe=0,hold=0,dialog='',noiseTimer,shadeGray;
const previewList=[['云上站台','空列车'],['无人城','早食铺与六扇门'],...places08.map((n,i)=>[n,names08[i]]),['空教室','云上日景'],['空教室','第一次返回 · 黑板'],['毕业校园','校门与白乌鸦'],['云端建筑','外景 · 站房与塔翼'],['归途门区','第二次返回 · 六门与第七位']];
function location08(){
 if(preview!==null)return previewList[preview][0];
 const a=story.act;if(a==='arrival')return '第零号世界';
 if(a==='key')return '空列车 · 云上站台';
 if(a==='city'||a==='gate')return '无人城';
 if(a==='life'||a==='cut')return places08[story.who];
 if(a==='observation')return '云站街廊';
 if(a==='campus')return '毕业校园';
 if(a==='end')return '人间乐园';
 return ['assemble','record','sensor','open','lookback','pass'].includes(a)?'空教室 · 归途门区':'空教室'
}
function note(text){clearTimeout(noiseTimer);$('notice').textContent=text;$('notice').hidden=false;noiseTimer=setTimeout(()=>$('notice').hidden=true,2800)}
const qualityLabels08={fast:'性能',fine:'精细',native:'原生','4k':'4K'};
let quality08='native';
function resize(){
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),scale=quality08==='native'?devicePixelRatio:1;
 const uhd=quality08==='4k';
 let W=uhd?(w>=h?3840:2160):Math.round(scale*w),H=uhd?(w>=h?2160:3840):Math.round(scale*h);
 canvas.style.objectFit=uhd?'contain':'fill';
 renderer.setPixelRatio(1);renderer.setSize(W,H,false);
 camera.aspect=W/H;camera.updateProjectionMatrix();dirty=true;
 if(ready)refresh()
}
function setGI08(on){
 indirect08.value=on?1:0;
 if(layout)layout.castRevision++;
 dirty=true;
 if(dialog==='options'){closeMenu();menu('options')}
 return !!indirect08.value
}
function panelInfo08(){
 const el=$('liveStats');if(!el)return;
 const s=inspection08(),g=renderer.cpu?'CPU 兼容绘制':s.backend;
 const frames=s.fps===null?'等待连续帧':s.fps.toFixed(1)+' FPS · P95 '+s.p95Ms.toFixed(1)+' ms';
 el.textContent=g+'　'+s.width+' × '+s.height+' px\n'+frames+
  (s.triangles==null?'':'\n'+s.calls+' 次绘制 · '+s.triangles.toLocaleString('zh-CN')+' 三角形'+
   (s.estimatedMiB!=null?'\n缓冲及纹理约 '+s.estimatedMiB.toFixed(1)+' MiB':''))
}
function qualityPanel08(pane){
 const group=document.createElement('div');group.className='quality08';
 for(const [id,label] of Object.entries(qualityLabels08)){
  const button=actionButton(group,label,()=>{setQuality08(id);closeMenu();menu('options')},id===quality08?'on':'');
  button.setAttribute('aria-pressed',String(id===quality08))
 }
 pane.append(group);
 const stats=document.createElement('p');stats.id='liveStats';pane.append(stats);panelInfo08()
}
function orient(a){camera.position.fromArray(a);camera.lookAt(...a.slice(3,6));dirty=true}
function clearWalk(){path08Now=null;standby=null;keys.clear();stick=[0,0];fly=null}
function frameFov08(fov){
 // A portrait screen needs extra width on establishing shots, never a
 // compulsory wide-angle substitute for a close-up.
 if(layout.flyOnly)return Math.min(108,360/PI*Math.atan(Math.tan(PI*fov/360)*Math.max(1,1.77/camera.aspect)));
 if(fov<45)return fov;
 return Math.min(83,360/PI*Math.atan(Math.tan(PI*fov/360)*clamp(1.54/camera.aspect,1,1.37)))
}
function setCamera(id){
 if(!layout.shots[+id]||crossing||rolling08()&&layout.arrival)return false;
 clearWalk();shot=+id;orient(layout.shots[shot].slice(1));camera.fov=frameFov08(layout.shots[shot][7]||54);camera.updateProjectionMatrix();refresh();closeMenu();return true
}
function viewpoint(){
 shot=-1;camera.position.set(feet.x,eye08,feet.z);camera.rotation.set(tilt,heading,0,'YXZ');dirty=true
}
function lookGround(x,y,z){heading=Math.atan2(feet.x-x,feet.z-z);tilt=Math.atan2(y-eye08,Math.hypot(feet.x-x,feet.z-z));viewpoint()}
function faceTarget(){if(focusPoint){let {x,y,z}=focusPoint;if(story.act==='city'&&!preview){y=4.1;z=26.83}lookGround(x,y,z)}}
function survey(on){
 if(roomID==='watch'||layout.flyOnly||crossing||rolling08())return;
 if(on){clearWalk();viewpoint()}else setCamera(0);refresh()
}
function idOf(s){
 if(s.act==='observation')return 'watch';
 if(['arrival','key','city','gate'].includes(s.act))return 'station';
 if(['life','cut'].includes(s.act))return 'life'+s.who;
 if(s.act==='campus'||(s.act==='end'&&s.passed.length===6))return 'campus';
 return 'class'
}
function buildWorld(preserve=false){
 const s=story,p=preview,a=s.act,oldFeet={...feet},before=roomID;
 clearWalk();clearWorld();token++;
 roomID=p===null?idOf(s):p<=1||p===11?'station':p<=7?'life'+(p-2):p===10?'campus':'class';
 const working=p===null;
 if(working&&a==='arrival')marks08={class:[],station:[]};
 if(roomID==='watch'){
  observation08(s.takeTools);
 }else if(roomID==='station'){
  station(working?(a==='gate'?2:a==='city'?1:0):p===1?3:0,working?s.who:0,blocking&&!rolling08()&&!(working&&s.landing&&a==='key'));
  if(p===11)pavilion08();
  if(working&&a==='arrival'){
   if(s.rolling)arrival08();
   else layout.keyRing.visible=layout.keyShadow.visible=false
  }
  if(working&&s.procession)cityWalk08(s.walkOrigin);
  if(working&&s.landing&&a==='key'){
   for(const [i,p] of arrivalMarks08.entries())if(i){
    actor(i,p.x,p.z,p.yaw);block(p.x,p.z,.456,.392,0,1.86)
   }
  }
  if(working&&s.atScreen&&['city','gate'].includes(a)){
   const lead=cityMarks08[0];
   if(a==='city')target(lead.x,1.57,lead.z+.8,lead.x,lead.z);
   for(const [i,mark] of cityMarks08.entries())if(i!==s.who&&!s.dayDone.includes(i)){
    const p=marks08.station[i]||mark;
    actor(i,p.x,p.z,p.yaw??mark.yaw);block(p.x,p.z,.426,.363,0,1.86)
   }
  }
  if(working&&a==='key')layout.start=s.landing?[s.landing.x,eye08,s.landing.z,3.4,.456,-.49]:[0,eye08,-5.98,0,1.36,1];
  if(a==='city'&&working&&!preserve)layout.start=s.atScreen?[cityMarks08[0].x,eye08,cityMarks08[0].z,0,4.1,26.83]:[s.walkOrigin?.x??3.4,eye08,s.walkOrigin?.z??.19,0,1.76,8.6];
  if(a==='gate'&&working||p===1)layout.start=[working?(s.who-2.5)*1.18:0,eye08,18.85,0,2.68,27.6];
  if(preserve||a==='city'||a==='gate'||a==='key'&&s.landing||p!==null)elapsed=1.16;
  if(working&&(s.procession||a==='gate'&&!s.dayDone.length&&!s.revealed))elapsed=0;
 }else if(roomID==='class'){
  classroom(working?s:{act:'preview',day:p===8,first:p===9,choices:p===12?Array(6).fill('leave'):[],returned:[0,1,2,3,4,5]},!working,classCast);
  if(a==='withdraw'&&working)target(0,.013,4.45,0,3.9);

 }else if(roomID==='campus')campus(!working||s.invited&&!s.refused&&!s.seventh);
 else{
  const i=+roomID.slice(4),f=working?(a==='cut'&&s.phase===2?1:s.phase):previewPhase;
  const repeatEnd=working&&a==='cut'&&s.phase===4;
  ([0,3,4].includes(i)?interior:venue)(i,repeatEnd?3:f,working&&a==='cut'&&s.phase===2,repeatEnd?'nightCut':false);
 }
 detailClusters08();batch();
 const st=layout.start;
 feet={x:st[0],z:st[2]};if(preserve&&before===roomID&&stands(oldFeet.x,oldFeet.z))feet=oldFeet;
 if(working&&!preserve&&['gate','pass'].includes(a)){
  const own=marks08[roomID]?.[s.who];
  if(own&&stands(own.x,own.z))feet={...own}
 }
 if(!stands(feet.x,feet.z)){
  let found=false;
  for(let r=.05;r<2&&!found;r+=.05)for(let h=0;h<24;h++){
   let x=st[0]+r*Math.cos(h*PI/12),z=st[2]+r*Math.sin(h*PI/12);
   if(stands(x,z)){feet={x,z};found=true;break}
  }
 }
 orient(st);heading=camera.rotation.y;tilt=camera.rotation.x;
 camera.fov=innerWidth<600?72:56;camera.updateProjectionMatrix();
 if(!working||a==='arrival')setCamera(p===1||p===12?5:0);
 else if(a==='campus')setCamera(0);
 else if(a==='end'&&roomID==='campus'&&layout.campusExit){feet={...layout.campusExit};heading=0;tilt=0;viewpoint()}
 else if(a==='cut'&&s.phase===2)setCamera([1,3,3,2,4,2][s.who]);
 else if(a==='yieldPen')setCamera(3);
 else if(a==='closing')setCamera(4);
 else if(a==='observation'&&working)setCamera(0);
 else if(a==='cut'&&s.phase===4)setCamera(layout.nightShot);
 else if(a==='record'||a==='assemble')setCamera(6);
 else if(a==='lookback'&&!(s.fresh>=0))setCamera(7);
 else if(a==='choice')setCamera(0);
 else if(a==='unseal')setCamera(3);
 else if(a==='sensor'&&s.offered)setCamera(3);
 else if(['open','pass','lookback'].includes(a)&&s.fresh>=0){orient([doorX[s.fresh]+.4,1.49,returnZ08-1.74,doorX[s.fresh],1.35,returnZ08]);shot=-2}
 else if(['invite','pass','open','offer','sensor'].includes(a)){faceTarget()}
 else if(preserve&&before===roomID&&goalFoot()&&distance(feet,goalFoot())<1.05)faceTarget();
 else if(a==='city'){if(s.atScreen)faceTarget();else lookGround(0,2.4,8.6)}
 else if(preserve&&before===roomID&&a==='cut'){camera.rotation.set(saveAngles[1],saveAngles[0],0,'YXZ');heading=saveAngles[0];tilt=saveAngles[1];viewpoint()}
 else {viewpoint();if(a==='gate')lookGround(0,2.54,27.38)}
 if(working&&a==='life'&&s.who===1&&s.phase%2===1&&s.phase<4)lookGround(0,1,-30.8);
 if(working&&a==='cut'&&s.phase===6){
  const insert=[5,null,null,4,null,3][s.who];
  if(insert!==null)setCamera(insert)
 }
 if(working&&a==='campus')elapsed=0;
 if(a==='teacher'&&working)setCamera(4);
 if(a==='withdraw'&&working)lookGround(0,.56,4.46);
 if(a==='arrival'&&working){feet={x:0,z:-5.98};heading=PI;tilt=0}
 if(a==='invite'&&working&&nearby()){faceTarget();camera.fov=34;camera.updateProjectionMatrix()}
 document.title=location08()+' · 人间乐园 EP08';
 busyUntil=working?(s.fresh>=0?(a==='lookback'?1.62:1.12):a==='sensor'&&s.offered?.68:a==='teacher'?1.72:a==='key'?.99:a==='gate'?.97:0):0;
 moves.forEach(fn=>fn(elapsed+(working&&s.procession?1.16:0),0));if(rolling08())projectArrival08();dirty=true;refresh();
}
let saveAngles=[0,0],previewPhase=0,savedTake=null;
// A tour must never advance a clock or replay the blocking from the beginning.
function snapshot08(){
 // Direct review links have no running take. Build the opening only if
 // the viewer returns to it, so the station and classroom never coexist.
 if(!layout)return {initial:true,blocking,classCast};
 return {feet:{...feet},heading,tilt,shot,elapsed,busyUntil,position:camera.position.clone(),
  rotation:camera.quaternion.clone(),fov:camera.fov,blocking,classCast,progress:layout.procession?.()};
}
function restore08(take){
 if(!take||take.initial)return;
 elapsed=take.elapsed;busyUntil=take.busyUntil;
 feet={...take.feet};heading=take.heading;tilt=take.tilt;shot=take.shot;
 layout.procession?.(take.progress);
 moves.forEach(fn=>fn(elapsed+(rolling08()&&story.procession?1.16:0),0));if(rolling08())projectArrival08();
 camera.position.copy(take.position);camera.quaternion.copy(take.rotation);
 camera.fov=take.fov;camera.updateProjectionMatrix();prevTime=0;dirty=true;
 renderer.shadowMap.needsUpdate=true
}
function previewScene(n){
 if(crossing)return;
 if(preview===null)savedTake=snapshot08();
 preview=n;previewPhase=0;closeMenu();buildWorld()
}
function resume(){
 if(preview===null||!savedTake)return;
 closeMenu();preview=null;blocking=savedTake.blocking;classCast=savedTake.classCast;
 buildWorld();restore08(savedTake);savedTake=null;refresh()
}
// A separate rehearsal take. Restore the original timeline, actor marks, clocks and camera on exit.
let lesson08=null;
function startLesson08(){
 if(crossing||lesson08)return;
 const take=preview===null?snapshot08():savedTake;
 lesson08={take,story,marks:marks08,observe,takeTools};
 savedTake=null;preview=null;closeMenu();marks08={class:[],station:[]};classCast=true;blocking=false;takeTools=true;observe=0;
 const six=[0,1,2,3,4,5];
 story={...opening08(),act:'choice',phase:4,dayDone:six.slice(),nightDone:six.slice(),line:'徐主任　你们会记得自己放弃过什么。'};
 buildWorld()
}
function endLesson08(){
 if(crossing||!lesson08)return;
 const old=lesson08;lesson08=null;preview=null;savedTake=null;closeMenu();
 story=old.story;marks08=old.marks;takeTools=old.takeTools;observe=old.observe;
 classCast=old.take.classCast;blocking=old.take.blocking;buildWorld();restore08(old.take);refresh()
}
function nearby(){
 if(!focusPoint)return false;
 const p=goalFoot();
 return distance(feet,p)<(layout.actionRadius??.27)&&distance(feet,focusPoint)<1.135&&segment(feet,p)
}
function facing(){
 if(!focusPoint||shot!==-1)return false;
 const aim=story.act==='city'&&preview===null?v3(0,4.1,26.83):v3(focusPoint.x,focusPoint.y,focusPoint.z);
 // On a portrait display or with a zoom lens, a 50° cone can include an
 // off-screen handle. Project the real hit point through the current lens too.
 camera.updateMatrixWorld(true);
 const ndc=aim.clone().project(camera);
 if(Math.abs(ndc.x)>1||Math.abs(ndc.y)>1||Math.abs(ndc.z)>1)return false;
 const v=aim.sub(camera.position).normalize();
 return v.dot(camera.getWorldDirection(v3()))>.62
}
function navigate(){
 if(path08Now||standby){clearWalk();refresh();return}
 closeMenu();survey(true);
 if(nearby()){faceTarget();if(story.act==='invite'){camera.fov=36;camera.updateProjectionMatrix()}refresh();return}
 if((layout.terminal&&elapsed<1.03)||elapsed<busyUntil){standby=true;refresh();return}
 const path=route(feet,goalFoot());
 if(!path){note('当前站位没有可用路线，请退后半步。');return}
 path08Now=path;navTime=0;refresh()
}
function rolling08(){return preview===null&&(story.act==='arrival'&&story.rolling===true||story.act==='city'&&story.procession===true)}
function projectArrival08(){
 const clip=layout.arrival;
 clip.at(elapsed);clip.camera(elapsed);
 $('line').textContent=clip.line(elapsed)||'';
 layout.castRevision++;renderer.shadowMap.needsUpdate=true;dirty=true
}
function advanceArrival08(delta){
 if(story.paused)return;
 const clip=layout.arrival;
 elapsed=Math.min(clip.duration,elapsed+delta*(story.doubleTime?2:1));
 moves.forEach(fn=>fn(elapsed+(story.procession?1.16:0),delta));projectArrival08();
 if(elapsed<clip.duration)return;
 if(story.procession){
  delete story.procession;delete story.walkOrigin;delete story.paused;delete story.doubleTime;
  story.atScreen=true;story.line='你们可以留下。';buildWorld();prevTime=0;return
 }
 const next=storyStep(story,'begin',0);
 next.landing={...clip.lead};next.line='钥匙留在长椅上。';
 delete next.rolling;delete next.doubleTime;delete next.paused;
 commitBeat(next,'arrival')
}
function issue(cmd){
 if(rolling08())return false;
 if(crossing)return false;
 if(preview!==null||path08Now||standby||elapsed<busyUntil)return false;
 const a=story.act,role=story.who;
 if(liveActs.includes(a)&&!Number.isInteger(cmd)){
  if(!nearby()||!facing())return false
 }
 if(a==='observation'&&observe<180)return false;
 if(cmd==='use'&&a==='life'&&layout.life?.advance?.()){
  faceTarget();refresh();dirty=true;return true
 }
 const next=storyStep(story,cmd,role,{seconds:observe,takeTools});if(!next)return false;

 if(a==='key'&&story.landing){
  next.procession=true;next.walkOrigin={...feet};next.line='';
 }
 if(a==='arrival'&&cmd==='begin'){
  closeMenu();story.rolling=true;blocking=false;keys.clear();stick=[0,0];buildWorld();prevTime=0;
  foley08.event(story);return true
 }
 if(cmd==='use'&&['gate','pass','withdraw','campus'].includes(a)){
  const end=a==='campus'?layout.campusExit:a==='withdraw'?{x:0,z:5.06}:a==='pass'?layout.returnExit:{x:gates08[role],z:27.48};
  if(!end||!segment(feet,end,true)){note('门口受阻，请重新对准入口');return false}
  foley08.event(story);crossing={end,next,role};clearWalk();refresh();return true
 }
 if(!Number.isInteger(cmd))foley08.event(story);
 return commitBeat(next,a)
}
function commitBeat(next,a){
 closeMenu();
 if(['choice','yieldPen','open'].includes(a))marks08.class[story.who]={x:feet.x,z:a==='open'?Math.min(feet.z,returnZ08-.80):feet.z};
 if(a==='gate'&&next.act==='gate')marks08.station[story.who]={...feet,yaw:heading+PI};
 if(a==='campus'&&next.act==='end'){
  story=next;focusPoint=null;clearWalk();token++;viewpoint();refresh();return true
 }
 saveAngles=[heading,tilt];const prev=story;story=next;
 if(story.act==='observation'){observe=0;prevTime=0}
 const keep=(idOf(prev)===idOf(next))&&prev.who===next.who&&a!=='arrival'&&a!=='lookback'&&a!=='assemble'&&!(a==='cut'&&next.act==='life');
 buildWorld(keep);return true
}
function actionButton(el,label,fn,cls='',disabled=false){
 const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.disabled=disabled;
 const k=token;b.onclick=()=>{if(token===k)fn()};el.appendChild(b);return b
}
const primary=(t,f,d)=>actionButton($('actions'),t,f,'prime',d),secondary=(t,f,d)=>actionButton($('actions'),t,f,'',d);
const commandLabel=()=>({key:'看长椅上的钥匙',city:'抬头看大屏',gate:'走进'+places08[story.who],life:layout.life?.label||voices[story.who]?.[story.phase]?.[0],unseal:'翻开点名册，递出红笔',yieldPen:'退到讲台侧边',offer:'将名册推向徐主任',sensor:'挡住感应光',open:'按下自己的门把',pass:'走过自己的门',campus:'走出校门',withdraw:'离开操作区'})[story.act];
function refresh(){
 if(layout?.currentStudent){
  // Always update the underlying shot even while the pure-scene mask is active.
  const student=layout.currentStudent,before=student.visible;
  student.visible=shot>=0;
  if(student.visible!==before){layout.castRevision++;renderer.shadowMap.needsUpdate=true;dirty=true}
 }
 const a=story.act,i=story.who,who=names08[i]||'徐主任',pa=preview!==null;
 $('joystick').hidden=rolling08()||roomID==='watch'||!!layout.flyOnly||!!crossing;
 $('choices').replaceChildren();$('actions').replaceChildren();$('title').textContent=location08();$('aim').hidden=true;
 $('place').textContent=pa?'勘 景　 /　'+previewList[preview][1]:a==='arrival'?'EP 08　 /　人 间':a==='key'||a==='city'?'序　 /　抵达':a==='end'||a==='campus'?'尾 声　 /　毕业季':(a==='observation'||story.seventh?'规则试演':who)+'　/　'+({gate:'入梦',life:story.phase<2?'日间':story.phase<4?'入夜':'告别',cut:'转场',choice:'个人选择',record:'带回物件',assemble:'再次相聚',unseal:'第七行',offer:'请老师看名册',sensor:'归途确认',lookback:'门前回望',invite:'共同邀请',yieldPen:'让出讲台',open:'归途',pass:'归途',teacher:'第七席',closing:'黑板',withdraw:'离场',observation:'观察'}[a]||'');
 if(lesson08)$('place').textContent='教室试排　·　'+$('place').textContent;
 let line=story.line;
 if(crossing){$('line').textContent=who+(a==='withdraw'?'　走出操作区。':'　走过门槛。');return}
 if(pa){
  line=(layout.shots[shot]?.[0]||'步行视角')+'　·　勘景不改变剧情进度';
  if(preview>=2&&preview<=7)secondary(previewPhase===0?'入夜':'日间',()=>{previewPhase=previewPhase?0:2;buildWorld()});
  if(layout.flyOnly)secondary('下个机位',()=>setCamera((shot+1)%layout.shots.length));else secondary(shot<0?'回到机位':'步行',()=>survey(shot>=0));primary('返回排演',resume)
 }else if(rolling08()){
  line=layout.arrival.line(elapsed);
  secondary(story.doubleTime?'常速':'两倍速',()=>{story.doubleTime=!story.doubleTime;refresh()});
  primary(story.paused?'继续':'暂停',()=>{story.paused=!story.paused;prevTime=0;refresh()})
 }else if(a==='arrival'){
  line='空列车停在云海上，车门同时打开。';
  secondary('自由勘景',()=>menu('tour'));primary('从车厢出发　→',()=>issue('begin'))
 }else if(a==='end'){
  if(lesson08)primary('结束试排，回到原进度',endLesson08);else primary('重新排演',()=>{story=opening08();takeTools=true;buildWorld()});secondary('查看场景',()=>menu('tour'))
 }else if(a==='observation'){
  line=observe<16?'七人已离场。街廊里还留着灯和工具。':story.takeTools?'居民接过了灯和工具。比赛成绩保持不变。':'灯和工具仍留在原处。比赛成绩保持不变。';primary('观察中　'+Math.ceil(180-observe)+' 秒',()=>{},true)
 }else if(['cut','record','closing','assemble','lookback'].includes(a)){
  let l=a==='closing'?(story.passed.length===6?'回到毕业校园':'查看记录'):a==='lookback'?'转身，走向自己的门':a==='assemble'?'林序走向讲台':a==='record'?(story.choices.some((c,k)=>c==='leave'&&!story.returned.includes(k))?'下一段告别':'看向第七个位置'):story.phase===2?(story.dayDone.length===5?'入夜':'回到城中，换下一位'):story.phase===4?(story.nightDone.length===5?'回到空教室':'切到下一段生活'):'带回'+keepsakes[i];
  primary(l+'　→',()=>issue('next'),elapsed<busyUntil)
 }else{
  if(a==='gate')names08.forEach((n,k)=>{if(!story.dayDone.includes(k))actionButton($('choices'),n,()=>issue(k),i===k?'on':'',!!path08Now)});
  if(a==='withdraw')line='跨过地面上的铜线。设置中可切换居民接手与否。';
  if(a==='sensor')line=(line?line+'　　 ':'')+'系统　请完成归途确认。';
  if(a==='invite')line=line||'点名册上已有 '+story.marks.length+' 个记号。';
  if(a==='teacher'&&story.invited)line='第七位玩家，是否入场？';
  if(a==='teacher'&&!story.invited)line='邀请未成立，第七席仍空着。';
  if(a==='pass'&&!line)line='门已经打开。';
  if(a==='open'&&!line)line=keepsakes[i]+'　·　只有本人可以打开这扇门。';
  const label=commandLabel()||({choice:'自己的课桌',invite:'点名册',teacher:'讲台后的红笔'}[a]);
  if(path08Now||standby){
   primary('停下',navigate);line=standby?(a==='teacher'?'等黑板上的字浮现':a==='sensor'?'等名册停稳':'等门完全打开'):(i===1&&a==='life'&&story.phase<4&&story.phase%2?'正沿七道奔跑':'正在走向操作位置')+'　·　'+label
  }else if(!nearby()||!facing()){
   primary((nearby()?'对准　':'走近　')+label,navigate);
   if(!line)line='拖动环视，WASD 步行。也可沿路线自动走近。';
  }else if(a==='choice'){
   secondary('留下',()=>issue('stay'));secondary('离开',()=>issue('leave'))
  }else if(a==='invite'){
   secondary('不邀请',()=>issue('decline'));primary(who+'　落笔确认',()=>issue('sign'))
  }else if(a==='teacher'){
   if(story.invited){
    secondary('拒绝邀请',()=>issue('decline'));
    secondary('规则试演 · 答“到”',()=>issue('answer'))
   }
   primary(story.invited?'按剧本 · 再看一会儿':'收起钥匙',()=>issue('wait'))
  }else{
   $('aim').hidden=true;primary(label,()=>issue('use'),elapsed<busyUntil)
  }
 }
 $('line').textContent=line||'拖动环视，WASD 步行。';$('hud').hidden=clean;
}
let clean=false;
function cleanMode(flag){clean=flag;$('hud').hidden=flag;$('restore').hidden=!flag||embed}
function closeMenu(){dialog='';$('drawer').hidden=true}
function menu(kind){
 if(crossing)return;
 if(rolling08()&&kind==='lens'){note('抵达途中可从「场景」进入勘景，返回后从原时刻继续。');return}
 if(dialog===kind)return closeMenu();dialog=kind;
 const pane=$('contents');pane.replaceChildren();$('drawer').hidden=false;$('drawerTitle').textContent={tour:'场景勘景',lens:'镜头机位',options:'排演与画面'}[kind];
 const entry=(label,sub,fn,on=false)=>{let b=actionButton(pane,label,fn,on?'on':'');let e=document.createElement('em');e.textContent=sub;b.append(e)};
 const text=t=>{let p=document.createElement('p');p.textContent=t;pane.append(p)};
 if(kind==='tour'){
  if(preview!==null)entry('回到排演','保留进度',resume,true);
  if(lesson08)entry('结束教室试排','回到原进度',endLesson08,true);
  else entry('单独试排教室','从第一次返回开始',startLesson08);
  previewList.forEach(([t,s],i)=>entry(t,s,()=>previewScene(i),preview===i));
 }else if(kind==='lens'){
  if(roomID!=='watch'&&!layout.flyOnly)entry('回到脚下','人物视角',()=>{closeMenu();survey(true)},shot===-1);
  layout.shots.forEach(([t],i)=>entry(t,String(i+1).padStart(2,'0'),()=>setCamera(i),shot===i))
 }else{
  text('拖动画面环视，滚轮调焦。WASD 或方向键步行，E 走近或操作，H 纯场景模式，U 净画面。隐藏时仍保留原有走位和碰撞。移动端可拖动左侧摇杆。');
  entry('净画面','U',()=>{closeMenu();if(embed)parent.document.getElementById('studio-clean').click();else cleanMode(true)});
  entry('现场音效',foley08.on?'开启':'关闭',()=>{foley08.toggle();closeMenu()});
  qualityPanel08(pane);
  text(quality08==='4k'?'固定 3840 × 2160，竖屏自动转向。':quality08==='native'?'按屏幕实际像素绘制。':fast?'按视窗尺寸绘制，关闭镜面与景深。':'按视窗尺寸绘制，保留反射与景深。');
  if(!renderer.cpu){
   entry('间接反弹光　G',indirect08.value?'开启':'关闭',()=>setGI08(!indirect08.value));
   if(renderer.extensions.has('EXT_color_buffer_float'))entry('镜头景深',depth08&&!fast?'关闭景深':'开启 · 人眼优先',()=>{
    depth08=fast||!depth08;
    if(depth08&&fast)setQuality08(false);
    dirty=true;closeMenu();note(depth08?'近景优先对焦中央人物的眼睛，空景对焦画面中心。':'已恢复全景清晰')
   });
  }else text('兼容模式使用软件光栅化，不支持实时镜面、体积光和景深。');
  entry('同机位材质对照',mono?'恢复材质':'灰模',()=>{mono=!mono;dirty=true;closeMenu()});
  if(story.act==='withdraw'&&preview===null)entry('观察排演',takeTools?'居民接手':'留在原处',()=>{takeTools=!takeTools;closeMenu();note('本次观察 · '+(takeTools?'居民接手':'留在原处'))});
  if(!rolling08()&&roomID==='station'&&(preview===0||preview===null&&(story.act==='arrival'||story.act==='key'&&!story.landing))){
   entry('站台群像站位',blocking?'撤下群演':'安排群演',()=>{
    const take=snapshot08();
    blocking=!blocking;if(blocking)showSet08(false);
    closeMenu();buildWorld(true);restore08(take);
    if(!stands(feet.x,feet.z)){
     classCast=take.classCast;blocking=take.blocking;buildWorld(true);restore08(take);
     note('当前位置已有人站立，请移开一步再显示群像。')
    }
    refresh()
   })
  }
  if(!embed)entry('保存实时画面','PNG',()=>{const a=document.createElement('a');a.href=capture();a.download='EP08-'+location08()+'.png';a.click();closeMenu()});
  entry('回到本场起点','保留剧情',()=>{closeMenu();buildWorld()});
  if(lesson08)entry('结束教室试排','回到原进度',endLesson08);
  else entry('从头排演','重置本次选择',()=>{if(confirm('清除本次排演进度并回到站台？')){preview=null;story=opening08();takeTools=true;closeMenu();buildWorld()}});
  if(roomID!=='watch'&&!layout.flyOnly)plan08(pane);
  text('V7.4.2 分场排演。人物为比例与站位模型，场景仍在制作中。')
 }
}
function frameWalk(dt){
 if(rolling08())return;
 if(crossing){
  const {end,next}=crossing,d=distance(feet,end),k=Math.min(1,dt*1.36/Math.max(.00001,d));
  if(!sweep((end.x-feet.x)*k,(end.z-feet.z)*k,false)){crossing=null;note('门口受阻');refresh();return}
  tilt*=.81;heading=story.act==='campus'?0:PI;viewpoint();
  if(k===1){crossing=null;commitBeat(next,story.act)}
  return
 }
 if(roomID==='watch'||layout.flyOnly)return;
 if(standby&&elapsed>Math.max(1.04,busyUntil)){standby=null;navigate()}
 const wasReady=focusPoint&&nearby()&&facing();
 if(path08Now){
  navTime+=dt;let p=path08Now[0],d=distance(feet,p),dx=p.x-feet.x,dz=p.z-feet.z;
  let running=story.act==='life'&&story.who===1&&[1,3].includes(story.phase);
  let spd=running?Math.min(9.3,2+navTime*4.1):2.08,step=Math.min(d,dt*spd);
  if(d>.0001&&!sweep(dx*step/d,dz*step/d,false)){path08Now=null;note('前方无法通行');refresh();return}
  const dest=Math.atan2(-dx,-dz);heading+=Math.atan2(Math.sin(dest-heading),Math.cos(dest-heading))*Math.min(1,dt*7.1);
  tilt+=(-.056-tilt)*Math.min(1,dt*5);viewpoint();
  if(d-step<.00001){path08Now.shift();if(!path08Now.length){path08Now=null;faceTarget();if(story.act==='invite'){camera.fov=36;camera.updateProjectionMatrix()}refresh()}}
 }else if(keys.size||stick.some(Boolean)){
  let h=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+stick[0],v=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+stick[1];
  const k=dt*(keys.has('shift')?4.6:1.9)/Math.max(1,Math.hypot(h,v));
  sweep((h*Math.cos(heading)+v*Math.sin(heading))*k,(-h*Math.sin(heading)+v*Math.cos(heading))*k);
  viewpoint();if(wasReady!==(focusPoint&&nearby()&&facing()))refresh()
 }
}
function setQuality08(mode){
 const value=typeof mode==='boolean'?(mode?'fast':'fine'):mode;
 if(!Object.hasOwn(qualityLabels08,value))return false;
 if(!renderer.cpu){
  const w=value==='4k'?3840:Math.max(innerWidth,innerHeight)*(value==='native'?devicePixelRatio:1);
  if(w>renderer.capabilities.maxTextureSize){note('所选尺寸超出当前设备上限。');return false}
 }
 quality08=value;fast=value==='fast';resize();updateShadow08();
 layout.castRevision++;renderer.shadowMap.needsUpdate=true;resetSamples08();dirty=true;
 return true
}
let lost08=false;
function monitorGraphics08(){
 if(renderer.cpu)return;
 canvas.addEventListener('webglcontextlost',e=>{
  if(disposed)return;
  e.preventDefault();lost08=true;
  keys.clear();stick=[0,0];foley08.pause(true);
  $('loading').hidden=false;$('loading').textContent='图形设备暂时中断，已暂停排演，正在等待恢复。'
 });
 canvas.addEventListener('webglcontextrestored',()=>{
  if(disposed)return;
  // Three restores the renderer. Keep controller positions, path, current
  // take and clock, but invalidate every cached offscreen result.
  renderer.shadowMap.enabled=shadows;renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.needsUpdate=true;
  layout.castRevision++;resetSamples08();prevTime=0;dirty=true;lost08=false;
  draw();
  if(!lost08){$('loading').hidden=true;if(!document.hidden)foley08.pause(false)}
 })
}
function draw(){
 if(lost08)return;
 if(layout.shuttleMoved){
  renderer.shadowMap.needsUpdate=true;layout.shuttleMoved=false;layout.castRevision++
 }
 sampleStart08();
 for(const detail of layout.nearDetails||[])detail.visible=camera.position.distanceToSquared(detail.position)<45;
 scene.overrideMaterial=mono?shadeGray:null;
 const hidden=[],bg=scene.background;
 if(mono){scene.background=new THREE.Color('#b8c1ce');world.traverseVisible(o=>{if(o.isMesh&&(o.material.isShaderMaterial&&o.renderOrder===-40||o.material.transparent||o.material.isMeshBasicMaterial&&o.geometry.type==='PlaneGeometry')){hidden.push(o);o.visible=false}})}
 try{layout.reflect?.();finish08();dirty=false}
 finally{hidden.forEach(o=>o.visible=true);scene.background=bg;sampleEnd08();panelInfo08()}
}
function tick(t){
 if(disposed)return;requestAnimationFrame(tick);if(document.hidden||lost08)return;
 const raw=prevTime?Math.max(0,(t-prevTime)/1000):0,dt=Math.min(.125,raw);prevTime=t;
 if(preview===null&&story.act==='arrival'&&!story.rolling&&shot>=0&&elapsed<.001){
  if(keys.size||stick.some(Boolean))survey(true);
  foley08.frame();if(dirty)draw();return
 }
 if(rolling08()){advanceArrival08(Math.min(raw,.125));foley08.frame();if(dirty)draw();return}
 let locked=elapsed<busyUntil;elapsed+=Math.min(.55,raw);
 if(preview===null&&story.act==='lookback'&&shot===-2&&elapsed>=1.12)setCamera(7);
 if(locked&&elapsed>=busyUntil)refresh()
 if(story.act==='observation'&&preview===null){
  const last=observe;observe+=raw;
  if(observe>=180)issue('elapsed');else if(Math.floor(last)!==Math.floor(observe))refresh()
 }
 const budget=path08Now||crossing?Math.min(raw,.55):dt;
 let rest=budget;
 while(rest>0){const step=Math.min(rest,.05);frameWalk(step);rest-=step}
 // The curved guideway can enter the field of view past the carriage end.
 // The people flag is visual only. Do not redraw an empty room for blinking.
 const hiddenIdle=(empty08||renderer.cpu)&&roomID==='class'&&elapsed>busyUntil+.5;
 const seesBus=layout.shuttleVisible?.(elapsed);
 const still=!seesBus&&roomID==='station'&&camera.position.z<7.8&&camera.getWorldDirection(v3()).z<.03;
 if(moves.length&&(elapsed<2.2||(!still&&t-hold>(fast?110:42)))){
  moves.forEach(f=>f(elapsed,dt));hold=t;
  if(locked||elapsed<2.2||!empty08&&(roomID==='campus'||roomID==='watch')){
   renderer.shadowMap.needsUpdate=true;layout.castRevision++
  }
  if(!hiddenIdle||elapsed<2.2)dirty=true
 }
 foley08.frame();if(dirty)draw()
}
function attach(){
 window.addEventListener('pointerdown',foley08.start,{once:true,capture:true});
 window.addEventListener('keydown',foley08.start,{once:true,capture:true});
 let drag=null;castUI08();foley08.setPureScene(empty08);$('people').onclick=()=>{
  showSet08(!empty08);
  if(!layout.castLayer.length)note(empty08?'已隐藏人物，切换场景后保持。':'已恢复人物显示。本机位所在场景未安排人物。')
 };
 for(const k of ['tour','options','lens'])$(k).onclick=()=>menu(k);
 $('close').onclick=closeMenu;$('restore').onclick=()=>cleanMode(false);
 canvas.onpointerdown=e=>{closeMenu();if(rolling08())return;canvas.focus();canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];if(path08Now||standby){clearWalk();refresh()}};
 canvas.onpointermove=e=>{
  if(!drag)return;
  camera.rotation.y-=(e.clientX-drag[0])*.004;camera.rotation.x=clamp(camera.rotation.x-(e.clientY-drag[1])*.004,-1.54,1.54);
  if(shot===-1){heading=camera.rotation.y;tilt=camera.rotation.x}
  drag=[e.clientX,e.clientY];dirty=true
 };
 canvas.onlostpointercapture=canvas.onpointerup=()=>{drag=null;refresh()};
 canvas.onwheel=e=>{e.preventDefault();if(rolling08())return;camera.fov=clamp(camera.fov+e.deltaY*.025,25,86);camera.updateProjectionMatrix();dirty=true;refresh()};
 const j=$('joystick');
 function pad(e){
  const b=j.getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/30,y=(e.clientY-b.top-b.height/2)/30,k=Math.max(1,Math.hypot(x,y));
  stick=[x/k,y/k];j.firstChild.style.transform='translate('+stick[0]*24+'px,'+stick[1]*24+'px)'
 }
 j.onpointerdown=e=>{j.setPointerCapture(e.pointerId);survey(true);pad(e)};
 j.onpointermove=e=>{if(j.hasPointerCapture(e.pointerId))pad(e)};
 j.onlostpointercapture=()=>{stick=[0,0];j.firstChild.style.transform=''};
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.key.toLowerCase();
  if(e.target?.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName||''))return;
  if((k==='h'||k==='v')&&!e.repeat)showSet08(!empty08);
  if(k==='g'&&!e.repeat&&!renderer.cpu){setGI08(!indirect08.value);note(indirect08.value?'间接反弹光已开启':'间接反弹光已关闭')}
  if(k==='u'&&!e.repeat){if(embed)parent.document.getElementById(parent.document.body.classList.contains('studio-clean')?'studio-restore':'studio-clean').click();else cleanMode(!clean)}
  if(k==='escape'){closeMenu();clearWalk();if(!embed)cleanMode(false);refresh()}
  if(k==='e'&&!e.repeat&&!dialog&&!clean&&$('actions').children.length===1)$('actions').firstChild.click();
  if(['w','a','s','d','shift','arrowleft','arrowright','arrowup','arrowdown'].includes(k)){
   e.preventDefault();if(path08Now||standby||shot!==-1){survey(true)}keys.add(k)
  }
 });
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 window.addEventListener('resize',resize);window.addEventListener('blur',()=>{keys.clear();stick=[0,0]});
 document.addEventListener('visibilitychange',()=>{foley08.pause(document.hidden);prevTime=0;keys.clear();stick=[0,0]});
 if(embed){
  document.body.classList.add('embed');
  try{let sync=()=>cleanMode(parent.document.body.classList.contains('studio-clean'));let ob=new MutationObserver(sync);ob.observe(parent.document.body,{attributes:true,attributeFilter:['class']});sync();addEventListener('pagehide',()=>ob.disconnect())}catch{}
 }
}
function capture(){draw();return canvas.toDataURL('image/png')}
function studio(){return {cameras:layout.shots.map(([label],i)=>({id:String(i),label,active:i===shot,group:location08()})),activeCamera:String(shot),groups:[{id:'light',label:'光照',items:[[1.13,'实景'],[.8,'低照'],[1.45,'提亮']].map(([k,label])=>({id:'light:'+k,label,type:'button',active:renderer.toneMappingExposure===k}))}],nativePanel:{available:false,open:false}}}
async function launch(){
 try{
  await bootGraphics();monitorGraphics08();
  const requested=params08.get('quality');
  quality08=Object.hasOwn(qualityLabels08,requested)?requested:(fast&&params08.get('lens')!=='close'?'fast':'native');
  fast=quality08==='fast';
  shadeGray=new THREE.MeshStandardMaterial({color:'#babbb8',roughness:.84,side:THREE.DoubleSide});attach();resize();
  if(!embed){
   if(params08.get('take')==='class')startLesson08();
   else if(/^([0-9]|1[0-2])$/.test(params08.get('scene')))previewScene(+params08.get('scene'));
   else buildWorld();
   if(params08.has('shot')&&/^\d{1,2}$/.test(params08.get('shot')))setCamera(+params08.get('shot'));
  }else buildWorld();
  draw();
  ready=true;$('loading').hidden=true;
  if(renderer.cpu)note('已启用兼容绘制，镜面与水面效果简化。');
  window.__WORLD__={setPureScene:showSet08,setGI:setGI08,setQuality:setQuality08,inspect:inspection08,inspectAudio:foley08.inspect,resetStats:resetSamples08,
   get quality(){return quality08},get gi(){return !!indirect08.value},get pureScene(){return empty08}};
  window.EP08={ready:true,getStudioState:studio,setCamera,invoke(id){if(id.startsWith('light:')){renderer.toneMappingExposure=Number(id.split(':')[1]);dirty=true;return true}return false},showSet:showSet08,inspect:()=>({empty:empty08,state:structuredClone(story),roomID,feet:{...feet},shot,goal:goalFoot(),ready:nearby(),path:path08Now?.length||0})};
  window.__OWCapture={kind:'ep08',ready:()=>ready,capture};
  addEventListener('pagehide',e=>{if(!e.persisted){disposed=true;ready=false;foley08.dispose();renderer.dispose();renderer.forceContextLoss()}});
  requestAnimationFrame(tick)
 }catch(e){console.error(e);$('loading').textContent='场景未能启动。请通过 HTTP 打开，并检查三维资源。'+e.message}
}
launch()
