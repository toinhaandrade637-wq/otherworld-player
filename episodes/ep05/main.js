async function boot05(OrbitControls,RoomEnvironment){
 const T=THREE,$=id=>document.getElementById(id),canvas=$('view'),embedded=self!==top,shots=shots05,acts=acts05;
 const gradeCuts=Array.from({length:10},(_,i)=>[(10*i+4)/100,(10*i+9)/100]).flat();
 const preset=id=>shots.find(s=>s[0]===id)||shots[0],frame=(id,blank=castMode==='off')=>blank?(window.EMPTY05?.[id]||'empty/'+id+'.webp?r=50'):(window.STILLS05?.[id]||'stills/'+id+'.webp?r=50');
 const format=n=>{let t=Math.floor(n+.00001);return [Math.floor(t/60),t%60].map(x=>('0'+x).slice(-2)).join(':')};
 let renderer,lights,scene,world,cam,ctrl,map,mode='view',light='day',active='',phase=0,u=0,time=3.2,stamp=0,changed=true,play=false,trial=null,walking=0,lane=0,yaw=0,look=.06,walkKey=0,orbiting=false,manual=false,rate=1,ready=false,disposed=false,fast=innerWidth<700,rateLimit=0,prevShadow=0;
 let cpu,looking=false,refine=false,low=false,boards=false,gl=null,fence=null,armed=false;
 let darkUntil=0,trialClock=0,trialMsg='',batch='',onMap=false,walkDistance=0;
 const keyDown=new Set(),audio=acoustics05(),headPoints=[],stripImages=[];
 let castMode='auto',cinematic=true,refreshProbe=false,drawnCast=0;
 try{const pref=sessionStorage.getItem('ep05.cast5');if(pref==='on'||pref==='off')castMode=pref}catch{}
 const defaultSolo=id=>['detail','tub','chair','doors'].includes(id);
 function showCast(){
  return castMode==='auto'?(mode!=='walk'&&(mode!=='view'||!defaultSolo(active))):castMode==='on'
 }
 function clearExtras(){
   const hidden=[];
   if(!showCast()){
    for(const item of [...world.actors,world.baton,...world.materials,world.carry]){
      if(item.visible){hidden.push(item);item.visible=false}
    }
    if(phase===19&&mode!=='view'&&u>.10&&u<.72&&world.vehicles.core.visible){
      hidden.push(world.vehicles.core);world.vehicles.core.visible=false
    }
   }
   return hidden
 }
 function syncCast(){
  const enabled=showCast(),b=$('cast');
  b.textContent=enabled?'隐藏人物':'显示人物';b.setAttribute('aria-pressed',String(!enabled));
  b.title=enabled?'切换到纯场景 · P':'纯场景已开启，点击恢复人物 · P';
  $('film').hidden=mode!=='view'||castMode==='off';
  if(world){if(world.figures!==enabled&&renderer?.shadowMap)renderer.shadowMap.needsUpdate=true;world.figures=enabled}
 }
 function flipCast(){
  castMode=showCast()?'off':'on';
  try{sessionStorage.setItem('ep05.cast5',castMode)}catch{}
  for(const [id,im] of stripImages)im.src=frame(id);
  syncCast();refreshProbe=true;
  if(renderer?.shadowMap)renderer.shadowMap.needsUpdate=true;
  if(boards)$('fallback').src=frame(active);
  apply();panel(true)
 }
 async function toggleSound(){
  const b=$('sound');if(b.disabled)return;
  b.disabled=true;
  try{await audio.toggle(world);b.textContent=audio.on?'关闭声音':'开启声音';b.setAttribute('aria-pressed',String(audio.on))}
  catch{b.textContent='声音不可用';b.title='此浏览器未能启动 Web Audio'}
  finally{b.disabled=false;changed=true}
 }
 // Evaluate the live eye plane, not the head's bind pose. The nearest
 // centred face gets priority only in close-up and exchange compositions.
 function focusPoint(){
  let focus=ctrl.target,best=Infinity;
  if(!showCast()||manual||!['team','repair','handoff','pass','push','after','load','brake'].includes(active))return focus;
  cam.updateMatrixWorld();
  for(const [actor,head] of headPoints){
    if(!actor.visible)continue;
    const eye=head.localToWorld(V(0,.006,-.092)),d=eye.distanceTo(cam.position);
    if(d>=12)continue;
    const screen=eye.clone().project(cam);
    if(screen.z>1||screen.z< -1||Math.abs(screen.x)>.89||Math.abs(screen.y)>.78)continue;
    const score=screen.x**2+screen.y**2*.41+d*.045;
    if(score<best){best=score;focus=eye}
  }
  return focus
 }

 const select=(s)=>{for(let el of $('strip').children)el.classList.toggle('on',el.dataset.id===s[0]);const el=$('strip').querySelector('.on');if(el){let div=$('strip');div.scrollLeft=el.offsetLeft-div.clientWidth/2+el.offsetWidth/2} $('caption').textContent=s[1];$('counter').textContent=String(shots.indexOf(s)+1).padStart(2,'0')+' / '+shots.length};
 for(const s of shots){let b=document.createElement('button');b.dataset.id=s[0];b.title=s[1];let img=new Image();img.alt='';img.loading='lazy';img.src=frame(s[0]);stripImages.push([s[0],img]);let label=document.createElement('span');label.textContent=s[1];b.append(img,label);b.onclick=()=>choose(s[0]);$('strip').append(b)}
 $('strip').onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX))$('strip').scrollLeft+=e.deltaY};
 let proof=false,proofId='hero';
 const studyIds=['hero','forge','detail'];
 function closeProof(){
   if(!proof)return;
   for(const id of ['header','controls','dock','view','restore'])$(id).inert=false;
   proof=false;$('proof').hidden=true;film(false);changed=true;stamp=performance.now();
   $('film').focus({preventScroll:true})
 }
 function openProof(i){
   if(mode!=='view')return;
   for(const id of ['header','controls','dock','view','restore'])$(id).inert=true;
   audio.hush();proof=true;proofId=studyIds[i];film(true);
   $('proof').hidden=false;$('mix').value=100;$('comparison').style.setProperty('--split','100%');
   $('filmNote').textContent='正在载入同机位静帧…';
   $('filmImage').onload=()=>{$('filmNote').textContent='R4 留档 · 拖动滑块，对照同机位三维预览与 Blender 静帧。'};
   $('filmImage').onerror=()=>{$('filmNote').textContent='该静帧未能加载，请返回三维查看。'};
   $('liveImage').src=window.MATCH05?.[proofId]||'film/'+proofId+'-preview.webp?r=50';$('filmImage').src=window.FILM05?.[proofId]||'film/'+proofId+'.webp?r=40';
   for(let j=0;j<3;j++)$('film'+j).classList.toggle('on',i===j);
   $('film'+i).focus({preventScroll:true})
 }
 $('film').onclick=()=>openProof(Math.max(0,studyIds.indexOf(active)));
 for(let i=0;i<3;i++)$('film'+i).onclick=()=>openProof(i);
 $('filmExit').onclick=closeProof;
 $('mix').oninput=()=>{$('comparison').style.setProperty('--split',$('mix').value+'%')};
 const step=n=>choose(shots[(shots.findIndex(s=>s[0]===active)+n+shots.length)%shots.length][0]);
 $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
 const delay=()=>new Promise(r=>requestAnimationFrame(()=>r()));
 const button=(id,label,active=false,disabled=false)=>({id,label,type:'button',active,disabled});
 function snapshot(){
  return {cameras:shots.map(([id,label])=>({id,label,active:active===id,thumb:'episodes/ep05/'+(castMode==='off'?'empty/':'stills/')+id+'.webp?r=50'})),activeCamera:active,cameraModified:manual,
   groups:boards?[
    {id:'route',label:'分镜模式',items:[button('tour:start','剧情排演'),button('tour:trial','接力挑战'),button('tour:exit','返回机位'),{type:'info',label:'WebGL 2 不可用。当前以机位图显示，判断仍采用三维位置。'}]}
   ]:world?[
   {id:'light',label:'光照',items:['day','soft','dusk'].map((x,i)=>button('light:'+x,['日光','柔光','黄昏'][i],light===x))},
   {id:'route',label:'游戏动线',items:[button('tour:start','从工场开始排演',mode==='rehearse'),button('tour:trial','30 分钟接力挑战',mode==='trial'),button('tour:walk','沿实景步行',mode==='walk'),button('tour:plan','全域动线图',onMap),button('tour:exit','返回勘景')]},
   {id:'route',label:'分段排演',items:[4,5,6,8,9,10,12,13,14,16,17,18,19,20,21,22,23].map(i=>button('tour:'+i,acts[i][0],mode==='rehearse'&&phase===i))},
   {id:'space',label:'空间与道具',items:[button('space:people',showCast()?'隐藏人物 · 纯场景':'显示人物',!showCast()),...['tub','chair','doors','detail','load','socket','mark'].map(x=>button('shot:'+x,preset(x)[1],active===x)),{type:'info',label:'三条试车道相隔 9 米。桥口净跨 7 米。终点经装载台进入 8 米宽中央塔坡，升高 8 米。'}]},
   {id:'settings',label:'显示',items:[button('focus',cinematic?'关闭景深':'开启景深',cinematic),button('sound',audio.on?'关闭环境声':'开启环境声',audio.on),button('quality',fast?'切换精细画面':'切换流畅画面'),button('home','重置当前机位'),{type:'info',label:'拖动环视，右键平移，滚轮缩放。H 隐藏界面。独立排演与挑战使用同一组空间和道具。'}]}
   ]:[],readout:{mode,clock:clock05(),phase:acts[phase][0]},nativePanel:{available:false,open:false}}
 }
 function invoke(id){
  closeProof();
  let [cmd,arg]=id.split(':');
  if(!world||boards&&!['tour','shot','home','space','sound'].includes(cmd)||boards&&arg==='walk')return false;
  if(cmd==='light'){light=arg;$('light').value=arg;lights.set(light);changed=true}
  else if(cmd==='shot')choose(arg);
  else if(cmd==='tour'){
   if(arg==='trial')startTrial();else if(arg==='walk')walk();else if(arg==='exit')show(active);else if(arg==='plan')choose('plan');else rehearse(Number(arg)||0)
  }else if(id==='space:people')flipCast();
  else if(id==='focus'){cinematic=!cinematic;$('focus').setAttribute('aria-pressed',String(cinematic));$('focus').textContent=cinematic?'景深开':'景深关';changed=true}
  else if(id==='sound')toggleSound();
  else if(id==='quality'){fast=!fast;resize()}
  else if(id==='home')choose(active);else return false;
  return true
 }
 function poseCamera(eye,at,fov,force=false){
  if(boards){$('fallback').src=frame(active);return}
  if(manual&&!force)return;
  let near=eye.distanceTo(at);
  cam.near=Math.min(.4,Math.max(.025,near*.002));cam.fov=Math.min(force&&['tub','chair','doors'].includes(active)?123:102,fov+(1.3-Math.min(1.3,cam.aspect))*29);
  if(onMap){
   // Reserve the bottom filmstrip and the upper toolbar for the route overview.
   const w=innerWidth,h=innerHeight,topInset=w>740?88:76,footer=w>740?159:h>540?125:63;
   const len=Math.max(145,Math.min(h*.76,h-topInset-footer));
   cam.fov=Math.min(147,Math.max(cam.fov,Math.atan(Math.max(128*h/len,122/Math.max(.23,cam.aspect))/eye.y)*360/Math.PI))
  }
  cam.updateProjectionMatrix();cam.position.copy(eye);ctrl.target.copy(at);cam.lookAt(at);ctrl.update();
  const radius=near<9?12:near<24?28:near<55?56:near<125?114:240;
  if(!cpu&&(force||lights.focus.distanceTo(at)>radius*.39||lights.size!==radius))lights.aim(at,radius);
  changed=true
 }
 function direct(id,cut=true){
   const a=preset(id);active=a[0];select(a);manual=false;
   if(!world){$('fallback').src=frame(active);return}
   onMap=!boards&&active==='plan';map.visible=onMap;$('routeLegend').hidden=!onMap;
   lights.set(light);if(onMap&&scene.fog)scene.fog.density=.00077;
   const was=world.figures;syncCast();
   if(was!==world.figures)refreshProbe=true;
   if(cut){phase=a[5];u=a[6];apply()}
   // The tyre patch must sit above the studio filmstrip, including a
   // shallow landscape window. Keep the orbit pivot on the vehicle itself.
   const vehicle=['tub','chair','doors'].includes(active);
   const margin=vehicle?Math.max(0,Math.min(18,(830-innerHeight)*.041)):0;
   const autoWide=(1.3-Math.min(1.3,cam.aspect))*29;
   const fit=vehicle?360/Math.PI*Math.atan(.524/Math.max(.2,cam.aspect))-autoWide:0;
   poseCamera(V(...a[2]),V(...a[3]),Math.max(a[4]+margin,fit),true)
 }
 function choose(id){
   closeProof();
   if(!world||mode==='walk'||mode==='view')return show(id);
   direct(id,false);manual=true;panel(true);return true
 }
 function show(id){
   if(!world){direct(id);return true}
   mode='view';play=false;trial=null;manual=false;looking=false;walkKey=0;ctrl.enabled=true;keyDown.clear();$('black').hidden=true;darkUntil=0;
   direct(id);panel(true);return true
 }
 function overlay(){
   const g=new T.Group(),r=world.road;
   const add=(color,points)=>{
    let c=new T.CatmullRomCurve3(points),material=new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,toneMapped:false,fog:false});
    let o=new T.Mesh(new T.TubeGeometry(c,140,1.15,6,false),material);o.renderOrder=150;g.add(o);
    for(let i=.13;i<1;i+=.24){
     let p=c.getPointAt(i),t=c.getTangentAt(i),ar=new T.Mesh(new T.ConeGeometry(2.85,6.8,5),material);ar.position.copy(p);ar.quaternion.setFromUnitVectors(V(0,1,0),t);ar.renderOrder=151;g.add(ar)
    }
   };
   add(0xffcd54,[V(-75,2,-30),V(-75,2,0),V(-75,2,30),V(-75,2,66)]);
   for(let i=0;i<3;i++){let a=i?r.exchanges[i-1]:0,b=r.exchanges[i];add([0xff643d,0x4de2fc,0xbf9bff][i],Array.from({length:91},(_,j)=>r.at(a+(b-a)*j/90,0,2)))}
   add(0xa2fa76,[V(20,2,-61),V(20,2,-76),V(20,10,-100),V(20,10,-116)]);
   scene.add(g);return g
 }
 function apply(){
  if(!world)return;
  const ok=mode==='trial'&&phase===22&&trial?.status().socket&&!trial?.status().result?.includes('超时');
  if(mode==='rehearse'||mode==='trial'){
   // Stopping, seeking and stepping back return the same gear and steam phase.
   time=u*(phase?acts[phase][4]:10);
   for(let j=0;j<phase;j++)time+=j?acts[j][4]:10
  }
  const drawU=mode==='view'&&!showCast()&&active==='load'?1:u;
  world.set(phase,drawU,time,ok,trial?.status().mask??7);changed=true
 }
 function actionCamera(){
   if(manual||mode==='view'||mode==='walk')return;
   let k=phase,f=u,id=acts[k][3],r=world.road;
   if(k===0&&f>.49)id='team';
   if(k===1&&f<.64)id='gate';
   if(k===1&&f>=.64)id='stock';
   if(k===2&&f>.52)id='shop';
   if(k===3&&f>.7)id='tub';
   if(k===4&&f<.2||k===6&&f<.13)id='shop';
   if(k===7&&f<.17)id='test';
   if(k===8&&f<.63)id='track';
   if(k===17&&f<.4)id='tower';
   if(k===18&&f>.63)id='load';
   if(k===20&&f>.82)id='hall';
   if(k===22&&(mode==='trial'?f>.26:f<.48))id='mark';
   if(active!==id){active=id;select(preset(id));if(boards)$('fallback').src=frame(active)}
   if(onMap){onMap=false;map.visible=false;$('routeLegend').hidden=true;lights.set(light)}
   if(boards)return;
   let a=preset(id),eye=V(...a[2]),target=V(...a[3]),fov=a[4];
   if((k===7&&f>.17||k===8||k===11||k===13||k===15)&&world.state.routeD.length===3){
     const j=k===7||k===15?2:k===13?1:0,car=world.vehicles.cars[j],d=world.state.routeD[j];
     // Stay with the actual lane through the 9 m departure fan. On bends, look
     // slightly through the tangent without placing the camera inside a pier.
     const rear=V(0,0,1).applyQuaternion(car.quaternion);rear.y=0;rear.normalize();
     const side=V(rear.z,0,-rear.x);
     eye=car.position.clone().addScaledVector(rear,5.06).addScaledVector(side,.75);
     eye.y+=2.16;
     target=car.position.clone().addScaledVector(rear,-1.51);target.y+=1.09;fov=52;
     if(d>27){
       const lead=r.at(d+3,0,1.4);
       if(k===7)lead.y=r.point(d+3,false).y+1.4;
       target.lerp(lead,.34)
     }
   }else if(k===20&&f<.82){
     let p=world.vehicles.combo.position;eye=p.clone().add(V(3.28,3.26,6.44));target=p.clone().add(V(0,.91,-1.14));fov=52
   }else if(k===1||k===2){
     const p=world.actors[2].position;eye=p.clone().add(V(-.36,2.42,-5.44));target=p.clone().add(V(0,1.48,1.7));fov=57
   }else if(k===4||k===6){
     let p=world.vehicles.cars[k===4?2:0].position;
     if(k===4&&f<.33){eye=V(-74,5.1,55);target=V(-75,1.1,p.z);fov=64}
     else {eye=p.clone().add(V(2.32,1.71,5.28));target=p.clone().add(V(0,.92,0));fov=48}
   }else if(k===9){
     const p=world.vehicles.cars[0].position;eye.z=13.7-7*f;target=V(20,1.51+.65*Math.sin(f*Math.PI),8.5+.38*(p.z-8.5));fov=40
   }else if(k===19){
     const p=world.vehicles.core.position;
     eye=V(23.67,3.61,-72.64);target=V(20,1.14,p.z);fov=46
   }
   poseCamera(eye,target,fov)
 }
 function start(kind,k){
  stamp=performance.now();looking=false;mode=kind;play=kind==='rehearse';phase=k;u=0;manual=false;trial=null;trialMsg='';rate=1;
  ctrl.enabled=true;onMap=false;map.visible=false;$('routeLegend').hidden=true;$('black').hidden=true;darkUntil=0;lights.set(light);syncCast();
  if(kind==='trial'){trial=Trial05();trialClock=performance.now();trial.start()}
  apply();actionCamera();panel(true);canvas.focus({preventScroll:true})
 }
 function rehearse(k=0){start('rehearse',k)}
 function startTrial(){start('trial',0)}
 function act(){
   if(!trial||trial.status().running||trial.status().result)return;
   let s=trial.status();if(!trial.start())return;
   stamp=performance.now();trialMsg='';u=0;phase=s.k;manual=false;apply();actionCamera();panel(true)
 }
 function setTime(v){
  darkUntil=0;$('black').hidden=true;phase=clamp05(Math.floor(v),0,23);u=clamp05(v-phase);manual=false;
  apply();actionCamera();panel(true)
 }
 function film(v){
   document.body.classList.toggle('ep05-action',v);
   if(embedded)try{parent.document.body.classList.toggle('ep05-action',v)}catch{}
 }
 function clock05(s=trial?.status()){
   if(!s)return format(world?.state?.now||0);
   return phase===0&&s.running?'准备 '+Math.ceil((1-u)*10):format(s.elapsed)+' / 30:00'
 }
 function pause05(){
   if(!play&&phase===23&&u>=1){rehearse(0);return}
   play=!play;stamp=performance.now();
   if(!play){darkUntil=0;$('black').hidden=true;changed=true}
   panel(true)
 }
 function panel(force=false){
   let s=trial?.status(),key=[mode,phase,play,rate,manual,s?.mask,s?.running,s?.result,s?.k,trialMsg].join('-');
   if(mode==='rehearse'||mode==='trial'){
    let clock=clock05(s);
    if($('clock').textContent!==clock)$('clock').textContent=clock;
    if(mode==='rehearse')$('seek').value=(phase+u)*100
   }
   if(key===batch&&!force)return;batch=key;
   film(!manual&&(mode==='rehearse'&&play||mode==='trial'&&!!s?.running));
   const busy=mode!=='view';$('controls').classList.toggle('busy',busy);
   for(let n of ['watch','trial','walk','film'])$(n).hidden=busy||boards&&n==='walk';
   syncCast();
   $('meter').hidden=!busy||mode==='walk';$('walkRow').hidden=mode!=='walk';
   if(!busy||mode==='walk')return;
   let k=s?.k??phase;
   $('act').textContent=(mode==='trial'?'挑战　':'排演　')+acts[k][0];
   $('hint').textContent=s?.result||trialMsg||acts[k][1];$('seek').hidden=!!trial;
   const cmds=$('commands');cmds.replaceChildren();
   function add(label,fn,css='',dis=false){let b=document.createElement('button');b.textContent=label;b.className=css;b.disabled=dis;b.onclick=fn;cmds.append(b)}
   if(trial){
    if(s.result){add('再挑战',startTrial,'accent');add('查看尾声',()=>rehearse(23))}
    else if(s.running)add(k?'执行中…':'观察中…',null,'',true);
    else if(k===2&&s.mask!==7){
     ['浴缸托架','轮椅低刹','柜门铰销'].forEach((n,i)=>add(s.mask&(1<<i)?n+' ✓':n,()=>{trial.take(i);phase=2;u=0;apply();actionCamera();panel(true)},'',!!(s.mask&(1<<i))))
    }else add(acts[k][2],act,'accent')
   }else{
    add(play?'暂停':phase===23&&u>=1?'重新排演':'继续',pause05,'accent');
    add('前一段',()=>setTime(Math.max(0,phase-1)));
    add('下一段',()=>setTime(Math.min(23,phase+1)));
    add(rate+'×',()=>{rate=rate===1?2:rate===2?.5:1;panel(true)});
   }
   if(manual)add('跟拍',()=>{manual=false;actionCamera();panel(true)});
   add('退出',()=>show(active))
 }
 function advance(dt,now){
   if(trial){
    let s=trial.status();
    if(s.started&&!s.result){trial.tick((now-trialClock)/1000);if(trial.status().result)apply()}
    trialClock=now;s=trial.status();
    if(!s.running||s.result){panel();return}
   }else if(!play||darkUntil)return;
   const dur=phase===0?10:acts[phase][4];
   let next=clamp05(u+dt*(trial?1:rate)/dur);
   // Preserve proof points across long frames. The empty roll returns to the load line.
   if(trial)for(const cut of phase===20?gradeCuts:[.08,.25,.5,.65,.8,.95]){
    if(u<cut&&next>cut){u=cut;apply();trial.inspect(world)}
   }
   u=next;apply();actionCamera();
   if(trial){
    let ok=trial.inspect(world);
    if(u>=1&&!ok)trialMsg=trial.status().reason||'当前步骤尚未完成，请重试。'
   }else if(u>=1){
    if(phase===22){darkUntil=now+3110}
    else if(phase<23){phase++;u=0;manual=false;apply();actionCamera()}
    else play=false
   }
   panel()
 }
 function walk(){
   start('walk',0);ctrl.enabled=false;syncCast();world.set(0,0,time);
   walking=-94;lane=0;yaw=0;look=.018;walkKey=0;keyDown.clear();walkFrame(0)
 }
 function walkPoint(d,x=0){
   let r=world.road;
   if(d<=0)return V(-75-x,.03,66+d);
   if(d<=r.end){let p=r.at(d,x);p.y=r.point(d,false).y+.033;return p}
   let z=-62-(d-r.end);return V(20+x,clamp05((-z-76)/24)*8+.03,z)
 }
 function walkFrame(dt){
   let r=world.road,forward=walkKey+Number(keyDown.has('w')||keyDown.has('arrowup'))-Number(keyDown.has('s')||keyDown.has('arrowdown'));
   let side=Number(keyDown.has('d')||keyDown.has('arrowright'))-Number(keyDown.has('a')||keyDown.has('arrowleft'));
   walking=clamp05(walking+Math.sign(forward)*dt*(keyDown.has('shift')?9:3.8),-105,r.end+51);
   lane=clamp05(lane+side*dt*1.45,-1.25,1.25);
   // Cross the load stand to its side, leaving a clear width at the core.
   let safe=walking-r.end;
   if(safe>2&&safe<11)lane=Math.max(lane,-1.25+2.44*clamp05(Math.min(safe-2,11-safe)/2));
   let p=walkPoint(walking,lane);p.y+=1.59;
   let dir=walkPoint(walking+.35).sub(walkPoint(walking-.35)).normalize();dir.applyAxisAngle(V(0,1,0),yaw);dir.y+=look;dir.normalize();
   ctrl.target.copy(p).addScaledVector(dir,7);cam.position.copy(p);cam.near=.042;cam.fov=62;cam.updateProjectionMatrix();cam.lookAt(p.clone().add(dir));
   if(!cpu&&(lights.focus.distanceTo(p)>21||lights.size!==48))lights.aim(p,48);
   let msg=(walking< -77?'集合闸口':walking<-56?'公共料架':walking< -22?'造车间':walking<0?'试车道':walking<r.air-18?'高架赛道':walking<r.exchanges[0]?'悬桥 · 已合拢':walking<r.exchanges[2]?'交接赛段':walking<r.end+14?'装载台':walking<r.end+38?'动力坡':'主轴厅')+'　'+Math.round(walking+105)+' m　·　W/S 沿路走，A/D 横移，拖动转头';
   if($('walkText').textContent!==msg)$('walkText').textContent=msg;
   changed=true
 }
 function resize(){
  if(boards)return;
  const cap=low?(fast?390000:910000):fast?800000:2621440;
  let res=Math.min(fast?1:1.65,fast?devicePixelRatio||1:Math.max(1.45,devicePixelRatio||1),Math.sqrt(cap/(innerWidth*innerHeight)));
  if(!cpu){renderer.setPixelRatio(res);renderer.setSize(innerWidth,innerHeight,false)}cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
  if(ready&&mode==='view'&&!manual)direct(active,false);changed=true
 }
 // Keep OrbitControls on the input layer when falling back to Canvas 2D.
 function useCPU(error){
   if(disposed||cpu||boards)return;
   console.warn('EP05 · 转入兼容三维',error);
   try{
    const surface=document.createElement('canvas');surface.id='raster';surface.setAttribute('aria-hidden','true');
    canvas.before(surface);cpu=raster05(surface);canvas.style.opacity='0';
    low=fast=true;fence=null;gl=null;
    scene.traverse(o=>{
     if(o.isSprite&&o.userData.vapour)o.visible=true;
     if(o.userData.volume)o.visible=false
    });
    lights??={set(){},dispose(){}};
    $('fallbackNote').hidden=false;$('fallbackNote').textContent='兼容三维 · 移动时降低分辨率';
    resize();changed=true
   }catch(err){storyboard(err)}
 }
 function draw(moving=false){
  if(boards)return;
  const hidden=clearExtras();
  drawnCast=world.actors.filter(a=>a.visible).length;
  cam.userData.focus05=focusPoint();cam.userData.dof05=cinematic&&!onMap&&mode!=='walk';
  cam.userData.clock05=time;cam.userData.motion05=moving;
  try{paint05(moving)}finally{for(const o of hidden)o.visible=true}
 }
 function paint05(moving=false){
  if(!boards)try{
   if(cpu){
    const at=mode==='walk'?cam.getWorldDirection(V()).multiplyScalar(9).add(cam.position):ctrl.target;
    cpu.render(scene,cam,at,light,moving,fast,onMap);refine=moving
   }else{
    lights.vapour?.(cam,moving||fast,onMap);
    if(!moving&&!onMap&&!fast){lights.capture?.(ctrl.target,refreshProbe);refreshProbe=false}
    lights.sky.position.copy(cam.position);if(!lights.renderFilm?.(cam,fast,onMap))renderer.render(scene,cam);
    if(low&&gl?.fenceSync&&!fence){fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}
   }
  }catch(err){
   if(cpu)storyboard(err);
   else{useCPU(err);if(cpu&&!boards)return draw(moving)}
  }
  changed=false
 }
 function capture(){
  if(proof){
   const src=$('filmImage'),base=$('liveImage');if(!src.naturalWidth||!base.naturalWidth)return null;
   const c=document.createElement('canvas');c.width=src.naturalWidth;c.height=src.naturalHeight;
   const cx=c.getContext('2d');cx.drawImage(base,0,0,c.width,c.height);cx.beginPath();
   cx.rect(0,0,c.width*Number($('mix').value)/100,c.height);cx.clip();cx.drawImage(src,0,0);return c.toDataURL('image/png')
  }
  if(!world||boards)return null;
  if(!cpu)renderer.shadowMap.needsUpdate=true;
  draw();return boards?null:(cpu?.surface||canvas).toDataURL('image/png')
 }
 function tick(now){
  if(disposed)return;
  requestAnimationFrame(tick);
  if(document.hidden||proof){audio.hush();stamp=now;return}
  if(audio.on){
   try{audio.tick(cam,world,mode,play||!!trial?.status().running,onMap||!$('black').hidden)}
   catch(e){audio.dispose();$('sound').textContent='声音不可用';$('sound').setAttribute('aria-pressed','false');console.warn('EP05 · 环境声',e)}
  }
  if(darkUntil){
   if(now>=darkUntil){darkUntil=0;rehearse(23)}
   else if(now>=darkUntil-2200)$('black').hidden=false
  }
  const animate=!!(play||trial?.status().running||mode==='walk'||orbiting);
  const moving=!!(play||trial?.status().running||orbiting||mode==='walk'&&(walkKey||keyDown.size||looking));
  if(cpu&&!boards&&!moving&&!changed&&!refine){
   if(mode==='trial'&&now-rateLimit>160){rateLimit=now;advance(0,now)}
   stamp=now;return
  }
  if(!changed&&!refine&&!cpu&&now-rateLimit<(animate?(low?54:fast?30:15):low?680:fast?165:82))return;
  if(!boards&&fence){
   const status=gl.clientWaitSync(fence,0,0);
   if(status===gl.TIMEOUT_EXPIRED)return;
   gl.deleteSync(fence);fence=null
  }
  const raw=stamp?Math.max(0,(now-stamp)/1000):0,dt=Math.min(raw,.32);
  stamp=rateLimit=now;
  if(mode==='view'||mode==='walk')time+=Math.min(.42,raw);
  if(mode==='walk')walkFrame(dt);
  else if(mode==='rehearse'||mode==='trial')advance(Math.min(low?1.5:.42,raw),now);
  if(mode!=='walk'&&ctrl.enabled&&ctrl.update())changed=true;
  if(boards){changed=false;return}
  if(!darkUntil||$('black').hidden&&changed){
   world.road.update(time,mode==='walk'?0:world.state.opening);world.city(time);
   if(!cpu&&(!low||animate)&&now-prevShadow>(animate?(low?530:fast?360:95):900)){renderer.shadowMap.needsUpdate=true;prevShadow=now}
   draw(moving)
  }
 }
 function clean(v){document.body.classList.toggle('clean',v);$('restore').hidden=!v||embedded}
 function standalone(){
   if(armed)return;armed=true;
   $('focus').onclick=()=>invoke('focus');$('cast').onclick=flipCast;$('sound').onclick=toggleSound;
   document.addEventListener?.('visibilitychange',()=>{if(document.hidden)audio.hush()});
   $('watch').onclick=()=>rehearse();$('trial').onclick=startTrial;$('walk').onclick=walk;$('exitWalk').onclick=()=>show('gate');
   $('seek').oninput=e=>{play=false;setTime(+e.target.value/100)};$('epilogue').onclick=()=>rehearse(23);$('back').onclick=()=>show('mark');
   $('light').onchange=e=>invoke('light:'+e.target.value);
   $('hide').onclick=()=>clean(true);$('restore').onclick=()=>clean(false);
   $('snap').onclick=()=>{let a=document.createElement('a');a.href=capture();a.download='EP05-'+active+'.png';a.click()};
   for(let [id,sign] of [['fw',1],['bw',-1]]){
    let b=$(id);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);walkKey=sign};b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>walkKey=0
   }
   let drag=null;canvas.addEventListener('pointerdown',e=>{canvas.focus();if(mode==='walk'){looking=true;drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}});
   canvas.addEventListener('pointermove',e=>{if(!drag||mode!=='walk')return;yaw-=(e.clientX-drag[0])*.006;look=clamp05(look+(e.clientY-drag[1])*.006,-1.2,1.25);drag=[e.clientX,e.clientY]});
   canvas.addEventListener('lostpointercapture',()=>{drag=null;looking=false;changed=true});
   window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();if(proof){if(k==='escape')closeProof();return}if(e.target.matches('input,select')||e.ctrlKey||e.metaKey)return;
    if(mode==='walk')keyDown.add(k);
    if(e.repeat)return;
    if(k==='f'&&!boards){invoke('focus');return}if(k==='p'){e.preventDefault();flipCast();return}if(k==='escape')show(active);if(k==='h'&&!embedded)clean(!document.body.classList.contains('clean'));
    if(mode==='view'&&k.startsWith('arrow'))step(k==='arrowleft'||k==='arrowup'?-1:1);
    if(k===' '&&!e.target.matches('button')){e.preventDefault();if(mode==='rehearse'){pause05()}else if(mode==='trial')act();else if(mode==='view')rehearse()}
   });window.addEventListener('keyup',e=>keyDown.delete(e.key.toLowerCase()));
   window.addEventListener('blur',()=>{keyDown.clear();walkKey=0});
   if(embedded)try{let sync=()=>clean(['clean','is-clean','studio-clean'].some(n=>parent.document.body.classList.contains(n)));new MutationObserver(sync).observe(parent.document.body,{attributes:true,attributeFilter:['class']});sync()}catch{}
 }
 function dispose(){if(disposed)return;film(false);disposed=true;ctrl?.dispose();lights?.dispose();renderer?.dispose();renderer?.forceContextLoss()}
 function storyboard(err){
   if(disposed||boards)return;
   if(cpu)cpu.surface.hidden=true;
   boards=true;console.warn('EP05 · 分镜',err);
   $('actions').hidden=true;canvas.hidden=true;$('fallback').hidden=false;$('fallbackNote').hidden=false;
   $('fallbackNote').textContent='WebGL 2 不可用 · 当前为分镜预览，可排演和挑战。';
   $('fallback').src=frame(active||'hero');$('walk').hidden=true;
   if(mode==='walk')show('gate')
 }
 function fallback(e){
   console.error(e);world=null;ready=true;$('controls').hidden=true;$('actions').hidden=true;canvas.hidden=true;
   $('fallback').hidden=false;$('fallbackNote').hidden=false;$('boot').hidden=true;$('fallbackNote').textContent='三维未能启动，当前为离线机位图。请启用 WebGL 2 后刷新。';direct('hero')
 }
 window.EP05={get ready(){return ready},getStudioState:snapshot,setCamera:choose,invoke,capture,dispose,inspect:()=>({people:showCast(),castMode,drawnCast,cinematic,sound:audio.on,mode,phase,active,live:!!world&&!boards,renderer:boards?'boards':cpu?'canvas':'webgl',progress:u,state:world?.state,trial:trial?.status(),frames:renderer?.info.render.frame})};
 window.__OWCapture={kind:'ep05',ready:()=>!!world&&!boards&&ready,capture};
 window.addEventListener('pagehide',e=>{if(!e.persisted)dispose()});window.addEventListener('ep05:dispose',dispose);
 try{
  scene=new T.Scene();cam=new T.PerspectiveCamera(52,innerWidth/innerHeight,.04,1150);
  try{
   renderer=new T.WebGLRenderer({canvas,antialias:!fast,alpha:false,powerPreference:'high-performance'});
   gl=renderer.getContext?.();
   const info=gl?.getExtension?.('WEBGL_debug_renderer_info');
   low=!!info&&/swiftshader|llvmpipe|software rasterizer|microsoft basic render|softpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
   if(low)fast=true;
   resize();lights=sky05(scene,renderer,RoomEnvironment,low);
  }catch(err){useCPU(err)}
  $('loadMsg').textContent='正在铺设高架赛道与动力塔…';await delay();
  initMat05();world=stage05(scene);map=overlay();
  for(const a of world.actors){const head=a.getObjectByName('头');if(head)headPoints.push([a,head])}
  if(low&&!cpu&&!boards)lightMaterials05(scene);
  else if(!cpu&&!boards)lights.install?.();
  lights??={set(){},dispose(){}};
  ctrl=new OrbitControls(cam,canvas);ctrl.enableDamping=false;ctrl.minDistance=.23;ctrl.maxDistance=439;ctrl.maxPolarAngle=Math.PI*.59;ctrl.zoomSpeed=.85;
  ctrl.addEventListener('start',()=>{orbiting=true;manual=true;panel(true)});ctrl.addEventListener('change',()=>changed=true);ctrl.addEventListener('end',()=>orbiting=false);
  $('loadMsg').textContent='正在绘制光影与机位…';await delay();
  canvas.addEventListener('webglcontextlost',()=>useCPU('图形上下文丢失'));
  show('hero');standalone();draw();ready=true;$('boot').hidden=true;window.invalidate05=()=>{changed=true};window.addEventListener('resize',resize);requestAnimationFrame(tick)
 }catch(e){fallback(e)}
}
