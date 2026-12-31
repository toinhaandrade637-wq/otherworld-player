/* Unified parent-side studio adapter; commands operate the real active scene.
   No screenshot/renderer work on the polling loop, no hidden WebGL instances. */
(function(){'use strict';
const EVENT='otherworld:studiochange',subs=new Set();
let attached=null,lastSignature='',timer=null;
const portalState=()=>window.OtherworldPortal?.getState?.()||{};
const activeFrame=()=>document.querySelector('iframe[data-portal-frame]');
const cleanText=el=>(el?.textContent||el?.getAttribute?.('aria-label')||el?.title||'').replace(/\s+/g,' ').trim();
const isActive=el=>!!el&&(el.classList.contains('active')||el.classList.contains('on')||el.classList.contains('selected')||el.classList.contains('current')||el.getAttribute('aria-pressed')==='true'||el.getAttribute('aria-current')==='true');
const isDisabled=el=>!el||!!el.disabled||el.getAttribute?.('aria-disabled')==='true';
function locate(frame,kind){
 let w=frame?.contentWindow;
 for(let i=0;i<5&&w;i++){
  let d;try{d=w.document;}catch{return {blocked:true};}
  try{
   const inner=d.querySelector('iframe#view');
   if(inner&&inner.contentWindow){w=inner.contentWindow;continue;}
   if(kind==='ep07'&&(w.ep07||d.querySelector('[data-cam]')))return {win:w,doc:d};
   if(kind==='ep02'&&(w.EP02||d.querySelector('#hud canvas,canvas#view')&&d.getElementById('lookMode')))return {win:w,doc:d};
   if(kind==='ep04'&&w.__ZERO_BELL__?.scene)return {win:w,doc:d};
   if(kind==='ep05'&&w.EP05)return {win:w,doc:d};
   if(kind==='ep08'&&w.EP08)return {win:w,doc:d};
   if(kind==='ep06'&&w.EP06)return {win:w,doc:d};
   if(kind==='ep00'&&w.EP00)return {win:w,doc:d};
   if(kind==='ep03'&&w.EP03)return {win:w,doc:d};
   if(kind==='ep01'&&w.EP01)return {win:w,doc:d};
   if(kind==='props'&&w.OWBagua)return {win:w,doc:d};
   
   return null;
  }catch{return {blocked:true};}
 }
 return null;
}
const V3_THUMBS={
 dock:'episodes/ep07/v3/evidence/dock.jpg',
 keys:'episodes/ep07/v3/evidence/keys.jpg',
 darkbox:'episodes/ep07/v3/evidence/darkbox.jpg',
};
const CAM_GROUP={
 overview:'整体',dock:'海岛与船',horizon:'海岛与船',waterline:'海岛与船',human:'交接空间',detail:'物证',work:'交接空间',passenger:'交接空间',routechart:'道具',wristscan:'道具',
 corridor:'船舱',keys:'道具',darkbox:'暗箱',terminal:'终局',
 cabin:'船舱',handoff:'交接空间',helm:'船舱 · 驾驶舱',shore:'海岛与船',aerial:'整体',hero:'海岛与船',
};
function ep07Adapter(where,outerFrame){
 const w=where.win,d=where.doc,$=id=>d.getElementById(id);
 const resumed=w.ep07?.studio48?.stats?.();
 // A focused frame handles its own shortcut. Only the mounted EP07 adapter
 // listens for a key delivered to the studio (for example after a panel click).
 function toggleCast49(e){
  if(disposed||!outerFrame?.isConnected||e.code!=='KeyV'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||
    e.target?.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName))return;
  const app=w.ep07;if(!app?.ready||!app.setCharactersVisible)return;
  e.preventDefault();if(app.setCharactersVisible(!app.studio48.stats().figures))publish(true);
 }
 document.addEventListener('keydown',toggleCast49);
 let camKey=resumed?.camera||'dock',modified=false,disposed=false,prevWalk=false,modeAttached=false,figureTouched=!!resumed;let lightingInit=!!resumed,lightingScheduled=false,islandError=null;
 const modeModule=()=>window.OWStudioMode;
 function attachMode(){if(modeAttached)return;const m=modeModule();if(m?.attach){m.attach(outerFrame,'ep07');modeAttached=true;}}
 attachMode();
 function walkActive(){return !!(w.ep07?.walk?.active||w.ep07?.islandWalk?.active);}
 let bridgeWalkBusy=false,lastWalkFocus=null;
 const freeWalk=()=>!!w.ep07?.islandWalk?.active,walkPending=()=>bridgeWalkBusy||!!w.ep07?.islandWalk?.pending,ruleWalk=()=>!!w.ep07?.walk?.active;
 const walkBlocked=()=>ruleWalk()||walkPending();
 const freeState=()=>w.ep07?.islandWalkState?.()||w.ep07?.islandWalk?.getState?.()||{};
 function focusWalkCanvas(){
  const c=w.ep07?.renderer?.domElement;if(!c||!freeWalk()||!outerFrame?.isConnected)return false;
  try{
   // Child activeElement can remember a canvas while the actual top document
   // still delivers WASD to a film button. Focus each same-origin frame from
   // the top down, then the child window and canvas, after real relocation.
   const chain=[];let q=w;while(q&&q!==window){const f=q.frameElement;if(!f)break;chain.unshift(f);q=q.parent;}
   if(!chain.includes(outerFrame))chain.unshift(outerFrame);
   for(const f of chain){f.tabIndex=0;f.focus({preventScroll:true});}
   w.focus();c.tabIndex=0;c.focus({preventScroll:true});
   lastWalkFocus={parentFrame:document.activeElement===outerFrame,childCanvas:d.activeElement===c,childHasFocus:d.hasFocus?.()===true};
   return lastWalkFocus.parentFrame&&lastWalkFocus.childCanvas&&lastWalkFocus.childHasFocus;
  }catch(_){return false;}
 }
 async function walkCall(fn){
  islandError=null;if(typeof fn!=='function'||walkBlocked())return false;bridgeWalkBusy=true;
  try{const task=fn();publish();const ok=await task;
   if(ok!==true)islandError=freeState().error||cleanText($('toast'))||'当前机位没有合法的步行脚点。';
   if(freeWalk()){focusWalkCanvas();await new Promise(resolve=>window.requestAnimationFrame(resolve));focusWalkCanvas();}
   return ok===true;
  }finally{bridgeWalkBusy=false;}
 }
 function modeOpen(){const m=modeModule();if(m?.state){let s=m.state();if(s&&typeof s.open==='boolean')return s.open;}return $('unfold')?.getAttribute('aria-expanded')==='true'||d.body.classList.contains('panelOpen')&&!d.body.classList.contains('collapsed');}
 async function returnDirector(){if(!ready()||w.ep07?.sessionKind?.()==='director')return false;const b=$('manual');if(isDisabled(b))return false;b.click();if(w.ep07?.sessionKind?.()!=='director')return false;toggleNativePanel(false);modeModule()?.setGameplay?.(null);camKey='dock';modified=false;return true;}
 function toggleNativePanel(force,category='look'){
  attachMode();const show=typeof force==='boolean'?force:!modeOpen();
  const m=modeModule();if(m?.open&&m?.close){if(show)m.open(category);else m.close();return true;}
  if(show){if(!modeOpen())$('unfold')?.click();if(category==='rule'||category==='walk')$('tabRule')?.click();else $('tabLook')?.click();}
  else if(modeOpen())$('collapse')?.click();return !!$('unfold');
 }
 function onNativeClick(ev){const e=ev.target.closest?.('button');if(!e||walkActive())return;
   if(e.dataset.cam){camKey=e.dataset.cam;modified=false;}
   else if(e.id==='overview'){camKey='overview';modified=false;}
   else if(e.id==='interior'){camKey='corridor';modified=false;}
   else if(e.dataset.station){camKey='dock';modified=false;}
   else if(e.id==='manual'||e.id==='retry'||e.id==='next'){camKey='dock';modified=false;}
   else if(e.id==='evidence'&&w.ep07?.sessionKind?.()==='director'){camKey=Number(d.querySelector('#stations .current')?.dataset.station)===6?'handoff':'detail';modified=false;}
   else if(e.id==='dive'){modified=true;}else if(e.id==='walk'&&prevWalk){camKey='human';modified=false;}else if(e.id==='figures'){figureTouched=true;}
   queueMicrotask(()=>publish());
 }
 function onMove(ev){if(ev.buttons&&ev.target?.tagName==='CANVAS'&&!walkActive())modified=true;}
 d.addEventListener('click',onNativeClick);d.addEventListener('pointermove',onMove,{passive:true});
 const boot=()=>{const b=w.EP07BootStatus;return b?{phase:b.phase,error:b.error||null,firstPresented:b.firstPresented===true,device:b.device,marks:{...b.marks},frame:b.frame||null,resizePending:!!b.resizePending,photo:w.ep07?.photoState||'loading'}:null};
 const ready=()=>!disposed&&!!w.ep07?.ready&&(!w.EP07BootStatus||w.EP07BootStatus.firstPresented===true&&!w.EP07BootStatus.error);
 function cameraRows(){
  let a=Array.from(d.querySelectorAll('button[data-cam]'));if($('overview'))a.unshift($('overview'));
  const mode=d.querySelector('[data-mode].active')?.dataset.mode||'upper',station=Number(d.querySelector('#stations .current,#stations .active')?.dataset.station||1),meta=window.OW_THUMBNAILS?.ep07;
  const preview=w.ep07?.stage2DirectorState?.(),directorKey=preview?.active&&preview.follow?({mirror:'detail',handoff:'handoff',clip:'darkbox'})[preview.shot]:null;const liveKey=w.ep07?.studio48?.stats?.().camera;
  const actualKey=freeWalk()?(freeState().cameraKey||camKey):(directorKey||(a.some(e=>e.dataset.cam===liveKey)?liveKey:camKey));const active=actualKey==='dock'&&mode==='lower'?'dock-lower':actualKey;
  const thumbFor=(id,ok)=>ok?(meta?.cameras?.[id]||null):null; const sameThumb=id=>meta?.stationShots?.[station+':'+(id==='dock'?'upper':mode)]?.[id]||null;
  let rows=a.map(e=>{const id=e.dataset.cam||'overview',allow=!!sameThumb(id)||(station===1&&mode==='upper'&&!!thumbFor(id,true)),thumb=sameThumb(id)||thumbFor(id,allow);
    return {id,label:id==='dock'?'靠泊全景 · 上面':cleanText(e)||id,group:CAM_GROUP[id]||'勘景',mode:id==='dock'?'upper':mode,station,active:id===active,disabled:walkBlocked()||isDisabled(e),thumb,thumbDisabled:!allow, ...(thumb?{thumbTitle:'EP07 当前版本真实实景机位'}:{})};});
  // A real compound preset: native lower gravity button then native dock camera.
  // It is not a fabricated data-cam or duplicated island model.
  if(d.querySelector('[data-mode="lower"]')&&cameraButton('dock')){
    const lower={id:'dock-lower',label:'倒面 · 靠泊全景',group:'倒重力面',mode:'lower',station,active:active==='dock-lower',disabled:walkBlocked()||isDisabled(cameraButton('dock')),thumb:meta?.stationShots?.[station+':lower']?.dock||null,thumbDisabled:!meta?.stationShots?.[station+':lower']?.dock};
    rows.splice(Math.max(0,rows.findIndex(c=>c.id==='dock'))+1,0,lower);
  }
  return rows;
 }
 function cameraButton(id){return id==='overview'?$('overview'):Array.from(d.querySelectorAll('[data-cam]')).find(e=>e.dataset.cam===id);}
 async function setCamera(id){
  if(!ready()||walkBlocked())return false;
  if(freeWalk()){const ok=await walkCall(()=>w.ep07.walkToCamera?.(id));if(ok){camKey=id==='dock-lower'?'dock':id;modified=false;}return ok;}

  const compound=id==='dock-lower',want=id==='dock'?'upper':compound?'lower':null;
  const e=cameraButton(compound?'dock':id);if(isDisabled(e))return false;
  if(want){const mode=Array.from(d.querySelectorAll('[data-mode]')).find(b=>b.dataset.mode===want);if(!mode||isDisabled(mode))return false;if(!isActive(mode))mode.click();}
  // Native terminal/overview handlers maintain game time, station and gravity mode.
  e.click();camKey=compound?'dock':id;modified=false;return true;
 }
 function collect(){
  const actions=new Map(),G=[],director=w.ep07?.sessionKind?.()==='director',station=Number(d.querySelector('#stations .current,#stations .active')?.dataset.station||1);
  const group=(id,label)=>{let g={id,label,items:[]};G.push(g);return g;};
  function add(g,id,el,opt={}){
   if(!el)return;
   const type=opt.type||(el.tagName==='SELECT'?'select':el.type==='range'?'range':'button');
   const label=opt.label||cleanText(el)||el.getAttribute('aria-label')||id;
   const i={id,label,type,active:opt.active??isActive(el),disabled:opt.disabled??(isDisabled(el)||!!el.hidden)};
   if(type==='select'){i.options=Array.from(el.options||[],o=>({value:o.value,label:cleanText(o),disabled:!!o.disabled}));i.value=el.value;}
   if(type==='range'){i.value=Number(el.value);i.min=Number(el.min);i.max=Number(el.max);i.step=el.step==='any'?'any':Number(el.step||1);}
   if(opt.description)i.description=opt.description;
   g.items.push(i);
   actions.set(id,async value=>{
    if(i.disabled||isDisabled(el))return false;
    if(opt.before)await opt.before();
    if(type==='select'){
     const o=Array.from(el.options).find(x=>x.value===String(value));if(!o||o.disabled)return false;el.value=o.value;el.dispatchEvent(new w.Event('change',{bubbles:true}));
    }else if(type==='range'){
     let n=Number(value);if(!Number.isFinite(n))return false;el.value=String(Math.max(i.min,Math.min(i.max,n)));el.dispatchEvent(new w.Event('input',{bubbles:true}));
    }else el.click();
    if(opt.after)opt.after();
    return true;
   });
  }
  const route=group('route','路线和时间');
  for(const e of d.querySelectorAll('#stations [data-station]')){const id='station:'+e.dataset.station;add(route,id,e,{disabled:walkBlocked()||isDisabled(e),after(){camKey='dock';modified=false;}});if(freeWalk())actions.set(id,async()=>{const ok=await walkCall(()=>w.ep07.walkToStation?.(Number(e.dataset.station)));if(ok){camKey=freeState().cameraKey||'dock';modified=false;}return ok;});}
  add(route,'route:paths',$('route'),{type:'toggle',disabled:!director||walkActive()||isDisabled($('route'))});
  add(route,'time:play',$('play'),{type:'toggle',active:/暂停/.test(cleanText($('play'))),disabled:walkActive()||isDisabled($('play'))});
  add(route,'time:speed',$('speed'),{label:'演示速度'});
  add(route,'time:timeline',$('timeline'),{label:'全局时间轴',disabled:walkActive()||isDisabled($('timeline'))});
  const space=group('space','空间与重力');
  if(director)add(space,'space:transitTime',$('timeline'),{type:'range',label:'导演时段定位（秒）',disabled:walkActive()||walkPending()||isDisabled($('timeline')),description:'航行换面：定位至当前站65–145秒、进入船舱步行，走至右舷水幕门内按E。仅勘景，不计分。'});
  for(const e of d.querySelectorAll('button[data-mode]')){const face=e.dataset.mode,id='mode:'+face;add(space,id,e,{type:'toggle',disabled:walkBlocked()||isDisabled(e)||(!director&&face==='section')||(freeWalk()&&!['upper','lower'].includes(face))});if(freeWalk())actions.set(id,()=>['upper','lower'].includes(face)?walkCall(()=>w.ep07.walkToFace?.(face)):false);}
  add(space,'mode:dive',$('dive'),{disabled:walkActive()||isDisabled($('dive'))});
  // Single actual observer walk mode. No independent ship/shore entry or fake click.
  if(typeof w.ep07?.openWalkAtCamera==='function'){
   actions.set('space:walk',async()=>{
    islandError=null;if(walkBlocked())return false;
    if(freeWalk()){const ok=await (w.ep07.closeWalk?.()??w.ep07.closeIslandWalk?.());if(ok===true)modeModule()?.setGameplay?.(null);return ok===true;}
    toggleNativePanel(false);const ok=await walkCall(()=>w.ep07.openWalkAtCamera());if(ok)modeModule()?.setGameplay?.(true);return ok;
   });
  }
  add(space,'space:interior',$('interior'),{disabled:walkBlocked()||isDisabled($('interior')),after(){camKey='corridor';modified=false;}});if(freeWalk())actions.set('space:interior',()=>setCamera('corridor'));
  add(space,'space:wristscan',$('scanWrist'),{disabled:walkActive()||isDisabled($('scanWrist'))});
  if($('predictionPreview')&&!$('predictionPreview').hidden)add(space,'space:prediction',$('predictionPreview'));
  if(director&&$('equipmentDemo')&&!$('equipmentDemo').hidden)add(space,'space:equipment',$('equipmentDemo'),{disabled:walkActive()||isDisabled($('equipmentDemo'))});
  // Exactly one context-specific evidence entry. Do not expose any director
  // evidence commands or labels in formal/lab mode. The actual APIs report success.
  if(director&&$('variant')?.value==='text'&&[2,5,6].includes(station)&&$('evidence')){
   const labels={2:'双镜观察',5:'红牌物证',6:'回纸证据'},id='space:evidence',disabled=walkActive()||walkPending();
   space.items.push({id,label:labels[station],type:'button',active:false,disabled});
   actions.set(id,()=>{if(disabled||w.ep07?.sessionKind?.()!=='director')return false;
    let result=false;if(station===2){const p=w.ep07.stage2DirectorState?.();result=w.ep07.previewStage2?.(p?.active&&p.face==='A'?'B':'A');if(result===true){camKey='detail';modified=false;}}
    else if(station===5){const p=w.ep07.stage5EvidenceState?.(),beat=p?.beat==='film'?'red':p?.beat==='red'?'stamp':'film';result=w.ep07.previewStage5Evidence?.(beat);if(result!==false&&result?.ok!==false){camKey='detail';modified=false;}}
    else{result=w.ep07.previewPaper?.();if(result===true){camKey='handoff';modified=false;}}
    return !!result&&result?.ok!==false;
   });
  }
  if(director&&$('inspectCarrier')&&!$('inspectCarrier').hidden){
   const id='space:inspection',disabled=walkActive()||walkPending()||isDisabled($('inspectCarrier'))||/暂停/.test(cleanText($('play')));space.items.push({id,label:'检修斗证据',type:'button',active:false,disabled,description:'完成红牌盖印后查看实物检修斗轨迹'});actions.set(id,()=>!disabled&&w.ep07?.sessionKind?.()==='director'&&w.ep07.previewInspection?.()===true);
  }
  // Studio keeps a running path for light:* display changes. Menu placement
  // stays in Space / Settings. Existing callers can keep using the old IDs.
  add(space,'light:cast49',$('figures'),{type:'toggle',description:'V 键切换纯场景，保留当前动作和机位',active:w.ep07?.studio48?.stats?.().figures??(figureTouched?isActive($('figures')):true)});
  if(camKey==='vessel'&&w.ep07?.setShipExteriorView){const current=w.ep07.getShipExteriorView?.(),st=w.ep07.getState?.()||{};for(const [id,label] of [['side','正侧'],['angle','斜侧'],['pad','压舷近景']]){const key='space:vessel:'+id,disabled=walkActive()||walkPending()||(id==='pad'&&!st.docked);space.items.push({id:key,label,type:'button',active:current===id,disabled});actions.set(key,()=>!disabled&&w.ep07.setShipExteriorView(id)===true);}}
  if(director&&camKey==='passenger'&&w.ep07?.setPassengerView){const current=w.ep07.getPassengerView?.(),st=w.ep07.getState?.()||{};for(const [id,label] of [['towardShore','船上看岸'],['towardShip','岸上看船']]){const key='space:passenger:'+id,disabled=walkActive()||walkPending()||!st.docked;space.items.push({id:key,label,type:'button',active:current===id,disabled});actions.set(key,()=>!disabled&&w.ep07.setPassengerView(id)===true);}}
  if(director&&camKey==='terminal'&&w.ep07?.setTerminalFraming){const current=w.ep07.getTerminalFraming?.()||'wide';for(const [id,label] of [['wide','归途全景'],['slots','六槽近景']]){const key='space:terminal:'+id,disabled=walkActive()||walkPending();space.items.push({id:key,label,type:'button',active:current===id,disabled});actions.set(key,()=>!disabled&&w.ep07.setTerminalFraming(id)===true);}}
  const light=group('light','光照'), L=window.EP07Lighting; if(L?.ready?.(w)&&w.ep07?.photoReady!==false){if(!w.ep07?.cinema49&&!lightingInit&&!lightingScheduled&&w.ep07?.sessionKind?.()==='director'&&!walkActive()){lightingScheduled=true;const applyDefault=()=>{lightingScheduled=false;if(disposed||!outerFrame?.isConnected||w.ep07?.sessionKind?.()!=='director'||walkActive())return;lightingInit=true;if(L.getMode(w)==='original'){const mark=w.EP07BootStatus?.marks,t=w.performance?.now?.()||performance.now();try{if(!L.apply(w,'day'))lightingInit=false}catch(_){lightingInit=false}if(mark)mark.defaultLightingCPU=(w.performance?.now?.()||performance.now())-t;}publish(true);};if(window.requestIdleCallback)window.requestIdleCallback(applyDefault,{timeout:1500});else setTimeout(applyDefault,0);}const active=L.getMode(w);if(w.ep07?.cinema49){light.items.push({id:'light:coast49',label:'海岬晨光',type:'button',active:active==='original',disabled:walkActive()});actions.set('light:coast49',()=>{if(walkActive())return false;if(L.getMode(w)!=='original')L.restore(w);return L.getMode(w)==='original'})}for(const [mode,label] of [['sun','晴日'],['day','日光'],['dusk','黄昏'],['night','夜景'],['afterrain','雨后']].filter(([mode])=>!!L.labels?.[mode])){const id='light:'+mode; light.items.push({id,label,type:'button',active:active===mode,disabled:walkActive()}); actions.set(id,()=>!walkActive()&&L.apply(w,mode)===true&&L.getMode(w)===mode)}}
  if(actions.has('light:cast49'))actions.set('space:figures',actions.get('light:cast49'));
  const settings=group('settings','观察设置');
  add(settings,'settings:quality',$('quality'),{label:'画质'});
  add(settings,'light:air49',$('air49'),{type:'toggle',description:'自适应或高画质下，使用实际太阳阴影与场景深度'});
  add(settings,'light:focus49',$('focus49'),{type:'toggle',description:'近景优先对焦眼睛'});
  add(settings,'light:sound49',$('sound49'),{type:'toggle',description:'潮声与近船环境音，默认关闭'});
  add(settings,'settings:reset',$('reset'),{disabled:walkActive()||isDisabled($('reset')),after(){modified=false;}});
  const rule=group('rule','规则与实走');
  add(rule,'rule:panel',$('tabRule'),{label:'打开原生规则面板',before(){toggleNativePanel(true,'rule');}});
  add(rule,'rule:walk',$('walk'),{label:'分站交接训练',before(){if(!walkActive())toggleNativePanel(true,'walk');},after(){modeModule()?.setGameplay?.(walkActive()?true:null);}});
  add(rule,'rule:campaign',$('campaign'),{before(){toggleNativePanel(true,'rule');},after(){modeModule()?.setGameplay?.(walkActive()?true:null);}});
  add(rule,'rule:terminalwalk',$('walkTerminal'),{label:'终局越界校验',before(){toggleNativePanel(true,'walk');},after(){modeModule()?.setGameplay?.(walkActive()?true:null);}});
  add(rule,'rule:variant',$('variant'),{label:'预演版本',description:'各版本独立保存进度',after(){camKey='dock';modified=false;}});
  add(rule,'rule:manual',$('manual'),{before(){toggleNativePanel(true,'rule');},description:'导演与正式试炼分别保留进度'});
  return {groups:G.filter(x=>x.items.length),actions};
 }
 function snapshot(){
  attachMode();let wa=walkActive();if(wa!==prevWalk){prevWalk=wa;modeModule()?.setGameplay?.(wa?true:null);}
  const {groups}=collect(),cameras=cameraRows(),activeCamera=cameras.find(c=>c.active)?.id||null;
  const st=d.querySelector('#stations .current,#stations .active'),mode=d.querySelector('[data-mode].active');
  return {cameras,activeCamera,cameraModified:modified,groups,scope:w.ep07?.sessionKind?.()||'director',boot:boot(),nativePanel:{available:!!$('unfold'),open:modeOpen()},
   readout:{phase:cleanText($('phase')),clock:cleanText($('clock')),station:cleanText(st),gravity:cleanText(mode),walking:wa,freeWalking:freeWalk(),canFreeWalk:typeof w.ep07?.openWalkAtCamera==='function',islandWalking:freeWalk(),islandWalkPending:walkPending(),islandWalkError:freeState().error||islandError||null,walkLocation:freeWalk()?[freeState().kind==='ship'?'船舱／甲板':'第'+freeState().station+'岛',freeState().face==='B'?'倒面':'正面','自由步行'].join(' · '):'',walkPosition:freeState().position||null,walkFocus:lastWalkFocus}};
 }
 function invoke(id,value){const a=collect().actions.get(id);return a?a(value):false;}
 function dispose(){disposed=true;document.removeEventListener('keydown',toggleCast49);d.removeEventListener('click',onNativeClick);d.removeEventListener('pointermove',onMove);modeModule()?.detach?.();}
 return {ready,boot,snapshot,setCamera,invoke,toggleNativePanel,returnDirector,dispose,refocusWalk:()=>freeWalk()&&!walkPending()?focusWalkCanvas():false};
}
// Display-only adapters. Work with the one iframe mounted by the portal.
function campusDisplay({win:w,doc:d}){
 const {scene,camera}=w.__ZERO_BELL__,canvas=d.getElementById('view');
 d.title='人间乐园 · 归铃校园 · EP04';
 const css=d.createElement('style');
 css.textContent=`header{top:82px;justify-content:flex-end}.brand{display:none}.panel{top:132px;max-height:calc(100vh - 224px);overflow:auto}
 html.clean #hud{display:none}
 @media(max-width:820px){header{top:114px}.panel{top:158px;max-height:max(60px,calc(100vh - 252px))}}`;
 d.head.append(css);
 const sync=()=>d.documentElement.classList.toggle('clean',document.body.classList.contains('studio-clean'));
 const observer=new MutationObserver(sync);
 observer.observe(document.body,{attributes:true,attributeFilter:['class']});sync();
 scene.traverse(mesh=>{
  const geo=mesh.geometry,p=geo?.parameters,lamp=mesh.name==='tube-light';
  if(!(lamp||mesh.name==='bell-frame-leg')||!p?.depth?.isMaterial)return;
  mesh.material=p.depth;
  mesh.geometry=new geo.constructor(p.width,p.height,lamp ? .10 : p.width);
  geo.dispose();mesh.castShadow=!lamp;mesh.visible=true;
 });
 const options=[{value:'standard',label:'标准'},{value:'fine',label:'精细'},{value:'fast',label:'流畅'}];
 const exposures=[['real','实景',.86],['soft','低照',.65],['bright','提亮',1.15]];
 let rendering='standard',lighting='real',renderer;
 const before=scene.onBeforeRender;
 function connect(...args){
  scene.onBeforeRender=before;
  before.apply(this,args);
  renderer=args[0];
  w.__OWCapture={kind:'ep04',ready:true,capture(){renderer.render(scene,camera);return canvas.toDataURL('image/png')}};
  queueMicrotask(()=>publish(true));
 }
 scene.onBeforeRender=connect;
 return {
  ready:()=>!!renderer,
  snapshot:()=>({cameras:[],readout:{mode:'walk'},groups:[
   {id:'light',label:'光照',items:exposures.map(([key,label])=>({id:'light:'+key,label,type:'button',active:lighting===key}))},
   {id:'settings',label:'显示',items:[{id:'settings:quality',label:'画质',type:'select',options,value:rendering}]}
  ]}),
  invoke(id,value){
   if(id==='settings:quality'&&options.some(q=>q.value===value)){
    const dpr=w.devicePixelRatio;
    renderer.setPixelRatio(value==='fast'?Math.min(.8,dpr):value==='fine'?Math.min(2,Math.max(1.35,dpr)):Math.min(dpr,1.75));
    rendering=value;return true
   }
   const item=exposures.find(([key])=>id==='light:'+key);
   if(!item)return false;
   lighting=item[0];renderer.toneMappingExposure=item[2];return true
  },
  dispose(){observer.disconnect();css.remove();if(scene.onBeforeRender===connect)scene.onBeforeRender=before}
 };
}
// A failed context is local to this frame. Keep the portal and navigation alive
// and only request stills for the wing the visitor chooses.
let failedCourt=null;
function clearCourtPreview(){
 if(!failedCourt)return;
 failedCourt.panel.remove();
 document.body.classList.remove('court-stills');
 failedCourt=null;
}
function showCourtPreview(frame,lost,reason=''){
 if(!frame||frame!==activeFrame()||frame.dataset.worldId!=='ep00'||failedCourt)return;
 const child=frame.contentWindow;
 let area='court';
 try{if(child.EP00?.ready)area=child.EP00.inspect().area}catch{}
 const panel=document.createElement('section');
 panel.id='court-preview';panel.setAttribute('aria-label','万界骰庭静态预览');
 const photo=document.createElement('img'),controls=document.createElement('div');
 const status=document.createElement('p'),views=document.createElement('div');
 status.setAttribute('role','status');
 status.textContent=lost?'图形连接已中断，当前为静态预览。重试将回到三门庭。':
  /无法创建 WebGL 2 画布/.test(reason)?'WebGL 2 暂不可用，当前为静态预览。可关闭多余的三维页面后重试。':
  '三维场景未能载入，当前为静态预览。请检查网络后重试。';
 const options=[['garden','左门 · 万象花园','gGate-full'],['court','三门庭','hero'],['museum','右门 · 地狱遗失博物馆','mClock-full']];
 function select(id){
  const [,label,shot]=options.find(v=>v[0]===id);
  photo.alt='静态预览 · '+label;photo.src='episodes/ep00/stills/'+shot+'.webp?v=r2';
  for(const b of views.children)b.setAttribute('aria-pressed',String(b.dataset.area===id));
 }
 for(const [id,label] of options){
  const b=document.createElement('button');b.type='button';b.dataset.area=id;
  b.textContent=label;b.onclick=()=>select(id);views.append(b);
 }
 select(options.some(v=>v[0]===area)?area:'court');
 const retry=document.createElement('button');
 retry.id='court-retry';retry.type='button';retry.textContent='重试三维';
 retry.onclick=()=>{if(frame===activeFrame())window.OtherworldPortal.reload()};
 controls.append(status,views,retry);panel.append(photo,controls);
 failedCourt={frame,panel};
 frame.inert=true;
 if(document.body.classList.contains('studio-clean'))document.getElementById('studio-restore')?.click();
 document.getElementById('portal-stage').append(panel);
 document.body.classList.add('court-stills');
 // Stop movement and rendering even if the driver's restore event never comes.
 child.dispatchEvent(new child.Event('ep00:dispose'));
 publish(true);
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.data?.type!=='ep00-fail')return;
 const f=activeFrame();
 if(f&&e.source===f.contentWindow)showCourtPreview(f,false,e.data.reason);
});
function watchCourt(frame){
 if(!frame||frame.dataset.worldId!=='ep00'||frame!==activeFrame())return;
 const d=frame.contentDocument,canvas=d?.getElementById('view');
 if(!canvas)return;
 canvas.addEventListener('webglcontextlost',()=>{
  if(frame.contentDocument===d)showCourtPreview(frame,true);
 },{once:true});
 const error=d.getElementById('load');
 if(error&&!error.hidden&&error.textContent.startsWith('场景未能载入'))showCourtPreview(frame,false,error.textContent);
}
document.addEventListener('load',e=>{
 if(e.target.tagName==='IFRAME')watchCourt(e.target);
},true);
watchCourt(activeFrame());
function courtDisplay(w,base){
 const {snapshot,invoke}=base;
 let startup=null;
const options=[{value:'auto',label:'自动'},{value:'high',label:'精细'},{value:'eco',label:'兼容'},{value:'fast',label:'流畅'}];
function settings(state){return state.groups.find(g=>g.id==='settings').items}
function actual(state){
 const items=settings(state);
 const on=key=>!!items.find(i=>i.id==='settings:'+key)?.active;
 return {fast:on('fast'),eco:on('eco'),adaptive:on('adaptive')};
}

let automatic=!['full','fast'].some(key=>new URLSearchParams(w.location.search).has(key));
const level=s=>s.fast?'fast':s.eco?'eco':'high';
const selected=s=>automatic?'auto':level(s);
function setQuality(value){
 if(!options.some(o=>o.value===value))return false;
 const cur=actual(snapshot());
 automatic=value==='auto';
 const target=automatic?startup:{fast:value==='fast',eco:value==='eco',adaptive:false};
 for(const k of ['adaptive','eco','fast'])if(cur[k]!==target[k])invoke('settings:'+k);
 return selected(actual(snapshot()))===value;
}
const status=()=>{
 const state=snapshot(),flags=actual(state),label=options.find(q=>q.value===level(flags)).label;
 settings(state).unshift({id:'settings:quality',type:'select',label:'画质',value:selected(flags),options,
  description:automatic?'自动 · 当前'+label+'，移动中按负载调节。':'精细保留反射与阴影，兼容降低分辨率，流畅简化材质。'});
 return state;
};
function manual(id){if(['settings:fast','settings:eco','settings:adaptive'].includes(id))automatic=false}

 return {...base,snapshot(){
  if(!startup)startup=actual(snapshot());
  return status();
 },invoke(id,value){
  if(!startup)startup=actual(snapshot());
  manual(id);
  return id==='settings:quality'?setQuality(value):invoke(id,value);
 }};
}
function forestDisplay(w,d,base){
 const menu=d.getElementById('menu'),tier=d.getElementById('tier');
 if(!menu||!tier||d.getElementById('forest-quality'))return base;
 const group=d.createElement('div'),picker=d.createElement('select'),css=d.createElement('style');
 group.id='forest-controls';picker.id='forest-quality';picker.setAttribute('aria-label','画质');
 picker.add(new w.Option('画质 · 精细','fine'));picker.add(new w.Option('画质 · 流畅','fast'));
 const mark=d.createElement('img');mark.src=new URL('assets/brand/the-human-game.svg',document.baseURI).href;
 mark.alt='人间乐园 · THE HUMAN GAME';mark.width=77;mark.height=34;
 const caret=menu.querySelector('svg');menu.replaceChildren(mark);if(caret)menu.append(caret);
 menu.before(group);group.append(menu,picker);
 css.textContent=`#forest-controls{display:flex;align-items:center;gap:8px}
 #forest-quality{height:42px;padding:0 10px;border-radius:24px;background:var(--panel);border:1px solid var(--edge)}
 #forest-quality option{background:var(--bg);color:var(--fg)}
 body[data-mode=map] #forest-quality{display:none}
 @media(max-width:440px){#forest-controls{flex-direction:column;align-items:flex-start;gap:6px}
 body[data-mode=model] #drawer{max-height:calc(100dvh - var(--top) - 136px)}
 #readout{max-width:calc(100vw - 2 * var(--pad) - 125px)}}`;
 d.head.append(css);
 const sync=()=>{
  const state=w.EP03?.diagnostics();
  picker.disabled=tier.disabled=typeof state?.quality!=='boolean';
  if(!picker.disabled){
   picker.value=state.quality?'fine':'fast';
   const label=state.quality?'切至流畅':'切至精细';
   if(tier.textContent!==label)tier.textContent=label;
  }
 };
 const update=()=>w.requestAnimationFrame(sync);
 const observer=new MutationObserver(update);
 for(const el of [d.getElementById('load'),tier,d.getElementById('toast')])if(el)observer.observe(el,{childList:true,attributes:true,attributeFilter:['hidden']});
 picker.onfocus=sync;picker.onkeydown=e=>e.stopPropagation();
 picker.onchange=()=>{if(w.EP03.diagnostics().quality!==(picker.value==='fine'))tier.onclick();update()};
 sync();
 return {...base,dispose(){observer.disconnect();group.replaceWith(menu);css.remove();base.dispose?.()}};
}
function propDisplay(w,d,base){
 const canvas=d.querySelector('canvas#view');
 if(!canvas)return base;
 const scales={auto:1,fine:1.3,fast:.7};
 let value='auto';
 return {...base,snapshot(){
  const state=base.snapshot();
  if((state.groups||[]).some(g=>g.items?.some(i=>i.id==='props:quality')))return state;
  state.groups=[...(state.groups||[]),{id:'settings',label:'显示',items:[{id:'props:quality',label:'画质',type:'select',value,
   options:[{value:'auto',label:'自动'},{value:'fine',label:'精细'},{value:'fast',label:'流畅'}]}]}];
  return state;
 },invoke(id,next){
  if(id!=='props:quality'||base.snapshot().groups?.some(g=>g.items?.some(i=>i.id==='props:quality')))return base.invoke(id,next);
  if(!Object.hasOwn(scales,next))return false;
  const scale=scales[next];
  canvas.style.width=canvas.style.height=scale*100+'%';
  canvas.style.transformOrigin='0 0';canvas.style.transform='scale('+(1/scale)+')';
  d.body.style.overflow='hidden';w.dispatchEvent(new w.Event('resize'));value=next;return true
 }};
}
function displayAdapter(where,scene,base){
 const w=where.win,d=where.doc;
 if(scene==='ep00')return courtDisplay(w,base);
 if(scene==='ep03')return forestDisplay(w,d,base);
 if(scene==='props')return propDisplay(w,d,base);
 if(scene==='ep02'){
  // Older city builds use a dot in the setting name.
  return {...base,snapshot(){
   const s=base.snapshot();
   for(const g of s.groups||[])for(const i of g.items||[])if(i.id==='settings.quality')i.id='settings:quality';
   return s
  },invoke:(id,v)=>base.invoke(id==='settings:quality'?'settings.quality':id,v)};
 }
 if(scene==='ep07'){
  const cpu=()=>base.boot()?.device==='canvas-cpu';
  const mayRestart=s=>s.scope==='director'&&!s.readout?.walking&&!s.readout?.islandWalkPending&&document.getElementById('pathBar')?.hidden;
  return {...base,snapshot(){
   const s=base.snapshot();
   if(cpu()){
    const options=[{value:'cpu',label:'流畅预览'},{value:'auto',label:'重开并尝试标准材质',disabled:!mayRestart(s)}];
    const group=s.groups.find(g=>g.id==='settings')||{id:'settings',label:'显示',items:[]};
    if(!s.groups.includes(group))s.groups.push(group);
    group.items=[{id:'settings:quality',label:'画质',type:'select',value:'cpu',options},...group.items.filter(i=>i.id!=='settings:quality')];
   }
   return s
  },invoke(id,value){
   if(id!=='settings:quality'||!cpu())return base.invoke(id,value);
   if(value==='cpu')return true;
   if(value!=='auto'||!mayRestart(base.snapshot()))return false;
   if(!confirm('标准材质需要重新打开镜像群岛，当前预览会结束。确定重开？'))return true;
   const url=new URL(location.href);url.searchParams.set('quality','auto');
   history.replaceState(history.state,'',url);window.OtherworldPortal.reload();return true
  }};
 }
 if(!['ep05','ep06','ep08'].includes(scene))return base;
 const pairs=scene==='ep05'?[['fast','流畅'],['fine','精细']]:
  scene==='ep06'?Array.from(d.querySelectorAll('#imagePanel [data-quality]'),b=>[b.dataset.quality,b.textContent.trim()]):
  [['fast','性能'],['fine','精细'],['native','原生'],['4k','4K']];
 const options=pairs.map(([value,label])=>({value,label}));
 function read(s){
  if(scene!=='ep05')return w.__WORLD__?.quality;
  const label=(s||base.snapshot()).groups.find(g=>g.id==='settings')?.items.find(i=>i.id==='quality')?.label;
  return label?.includes('精细')?'fast':label?.includes('流畅')?'fine':null;
 }
 return {...base,snapshot(){
  const s=base.snapshot(),current=read(s);
  if(!current)return s;
  const item={id:'settings:quality',type:'select',label:'画质',value:current,options};
  const settings=s.groups.find(g=>g.id==='settings');
  if(!settings)s.groups.push({id:'settings',label:'显示',items:[item]});
  else settings.items=[item,...settings.items.filter(i=>!/^quality(:|$)|^settings:(fast|quality)$/.test(i.id))];
  return s
 },invoke(id,value){
  if(id!=='settings:quality')return base.invoke(id,value);
  if(!options.some(o=>o.value===value)||!read())return false;
  if(value===read())return true;
  if(scene==='ep05')base.invoke('quality');
  else w.__WORLD__.setQuality(value);
  return read()===value
 }};
}
function setupDisplay(){
 const caption=document.querySelector('.quick[data-scene="ep07"] small');
 if(caption)caption.textContent='EP07　·　预演';
 const button=document.getElementById('studio-quality'),menu=document.getElementById('quality-menu');
 if(!button||!menu)return;
 const current=()=>menu.querySelector('[aria-checked=true]:enabled')||menu.querySelector('button:enabled');
 function close(){
  menu.hidden=true;button.setAttribute('aria-expanded','false');
 }
 button.parentElement.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){
   e.stopPropagation();close();button.focus({preventScroll:true});return;
  }
  if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  if(menu.hidden){button.click();current()?.focus();return}
  const list=[...menu.querySelectorAll('button:enabled')],n=list.length;
  if(!n)return;
  const i=list.indexOf(document.activeElement);
  list[e.key==='Home'?0:e.key==='End'?n-1:i<0?0:(i+(e.key==='ArrowUp'?-1:1)+n)%n].focus();
 });
 document.addEventListener('focusin',e=>{if(!button.parentElement.contains(e.target))close()});
 menu.addEventListener('click',e=>{
  if(!e.target.closest('button'))return;
  const at=attached;
  requestAnimationFrame(()=>{
   if(attached!==at||!menu.hidden)return;
   const r=getState().readout;
   if(r?.freeWalking||r?.walking||r?.mode==='walk'||at?.scene==='ep08')at?.win?.focus();
   else button.focus({preventScroll:true})
  });
 });
 const stamp=()=>{
  const state=getState();
  const all=state.groups||[],explicit=all.filter(g=>/^(graphics-)?quality$/.test(g.id));
  const source=explicit.length?explicit.flatMap(g=>g.items):all.flatMap(g=>(g.items||[]).filter(i=>/(?:^|:)quality$/.test(i.id)));
  const values=source.flatMap(i=>i.type==='select'?i.options.map(o=>o.value):[i.value??i.id]);
  [...menu.children].forEach((el,i)=>{if(values[i]!=null)el.dataset.value=values[i]});
  if(state.scene==='ep07'&&state.boot?.device==='canvas-cpu'&&!menu.querySelector('.quality-note')){
   const p=document.createElement('p');p.className='quality-note';p.textContent='退出实走或排演后，可重开场景尝试标准材质。';menu.append(p);
  }
 };
 new MutationObserver(stamp).observe(menu,{childList:true});
}
setupDisplay();

function episodeAdapter(where,scene){const w=where.win,api=()=>scene==='ep06'?w.EP06:scene==='ep08'?w.EP08:scene==='ep03'?w.EP03:scene==='ep05'?w.EP05:scene==='ep00'?w.EP00:w.EP01;return {ready:()=>!!api()?.ready,snapshot:()=>api()?.getStudioState?.()||{},setCamera:id=>{const a=api();return scene==='ep01'&&typeof a?.selectStudioCamera==='function'?a.selectStudioCamera(id):a?.setCamera?.(id)},invoke:(id,value)=>api()?.invoke?.(id,value),toggleNativePanel:()=>false,dispose:()=>{}}}
function baguaAdapter(where){const w=where.win,model=()=>w.OWBagua;return {ready:()=>!!model()?.ready,snapshot:()=>({...model()?.getState?.(),nativePanel:{available:false,open:false}}),setCamera:id=>model()?.setCamera?.(id),invoke:(id,value)=>model()?.invoke?.(id,value),toggleNativePanel:()=>false,dispose:()=>{}}}
function disconnect(){const old=attached;attached=null;if(old?.keyHandler)old.doc.removeEventListener('keydown',old.keyHandler,true);if(old?.adapter?.dispose)try{old.adapter.dispose();}catch{}}
function ensure(){
 const p=portalState(),f=activeFrame(),scene=p.id||null;
 if(failedCourt&&failedCourt.frame===f){if(attached)disconnect();return {scene,adapter:null};}
 if(!f||!scene){if(attached)disconnect();return {scene,adapter:null};}
 const where=locate(f,scene);
 if(!where||where.blocked){if(attached)disconnect();return {scene,adapter:null,error:where?.blocked?'当前本地浏览器隔离内层控制。可直接使用场景原生工具，截图功能独立可用。':null};}
 if(attached&&attached.frame===f&&attached.doc===where.doc&&attached.scene===scene)return attached;
 disconnect();let adapter=null;
 try{adapter=scene==='ep04'?campusDisplay(where):scene==='ep07'?ep07Adapter(where,f):['ep00','ep01','ep03','ep05','ep06','ep08'].includes(scene)?episodeAdapter(where,scene):scene==='props'?baguaAdapter(where):window.OWStudioLegacy?.create?.(scene,where.win)||null;if(adapter)adapter=displayAdapter(where,scene,adapter);if(adapter?.attach)adapter.attach();}
 catch(e){return {scene,adapter:null,error:String(e?.message||e)};}
 if(!adapter)return {scene,adapter:null};
 const keyHandler=ev=>{
   if(scene==='ep03'||scene==='ep08')return; // These episodes own H.
   if(ev.key?.toLowerCase()!=='h'||ev.altKey||ev.ctrlKey||ev.metaKey||ev.repeat||ev.target?.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(ev.target?.tagName||''))return;
   let snap;try{snap=adapter.snapshot?.();}catch{return;}if(snap?.nativePanel?.open||snap?.readout?.walking||(where.win.ep07?.walk?.active||where.win.ep07?.islandWalk?.active)||where.win.EP02&&where.win.EP02.mode!=='look')return;
   ev.preventDefault();ev.stopImmediatePropagation();window.dispatchEvent(new CustomEvent('otherworld:toggleclean',{detail:{scene,from:'child'}}));
  };
  where.doc.addEventListener('keydown',keyHandler,true);
  attached={scene,frame:f,doc:where.doc,adapter,keyHandler};return attached;
}
function getState(){
 const a=ensure(),empty={scene:a.scene,ready:false,cameras:[],activeCamera:null,groups:[],nativePanel:{available:false,open:false},error:a.error||null};
 if(!a.adapter)return empty;
 try{let boot=a.adapter.boot?.()||null,ready=typeof a.adapter.ready==='function'?a.adapter.ready():!!a.adapter.ready;if(!ready)return {...empty,boot,error:boot?.error||empty.error};let x=a.adapter.snapshot?.()||{};let cams=Array.isArray(x.cameras)?x.cameras:[];
 return {...empty,...x,scene:a.scene,ready:true,cameras:cams,groups:Array.isArray(x.groups)?x.groups:[],nativePanel:{...empty.nativePanel,...x.nativePanel},error:null};}
 catch(e){return {...empty,error:String(e?.message||e)};}
}
function publish(force=false){
 const s=getState(),sig=JSON.stringify(s);if(force||sig!==lastSignature){lastSignature=sig;window.dispatchEvent(new CustomEvent(EVENT,{detail:s}));for(const fn of subs){try{fn(s);}catch{}}}return s;
}
async function run(method,...args){
 const a=ensure(),ad=a.adapter;if(!ad||typeof ad[method]!=='function')return false;
 const ready=typeof ad.ready==='function'?ad.ready():!!ad.ready;if(!ready)return false;
 try{const result=await ad[method](...args);publish();
  if(method==='setCamera'||(method==='invoke'&&/^(space:walk|space:interior|station:|mode:)/.test(String(args[0]))))ad.refocusWalk?.();
  return result!==false;}
 catch(e){console.warn('Studio action unavailable:',method,e?.message||e);publish();return false;}
}
function setCamera(id){return run('setCamera',id);}
function stepCamera(delta){const s=getState(),cams=s.cameras.filter(c=>!c.disabled);if(!cams.length)return Promise.resolve(false);let i=cams.findIndex(c=>c.id===s.activeCamera);if(i<0)return setCamera(delta>0?cams[0].id:cams.at(-1).id);let j=(i+delta+cams.length)%cams.length;return setCamera(cams[j].id);}
function subscribe(fn){if(typeof fn!=='function')return()=>{};subs.add(fn);fn(getState());return()=>subs.delete(fn);}
const bridge={getState,setCamera,prevCamera:()=>stepCamera(-1),nextCamera:()=>stepCamera(1),invoke:(id,value)=>run('invoke',id,value),toggleNativePanel:(force,category)=>run('toggleNativePanel',force,category),returnDirector:()=>run('returnDirector'),subscribe,refresh:()=>publish(true)};
window.OWStudio=window.OtherworldStudio=bridge;
function start(){clearInterval(timer);publish(true);timer=setInterval(()=>{if(activeFrame())publish();},700);}
window.addEventListener('otherworld:scenechange',()=>{clearCourtPreview();disconnect();publish(true);});
window.addEventListener('otherworld:studiomodechange',()=>queueMicrotask(()=>publish()));
window.addEventListener('pagehide',()=>{clearInterval(timer);disconnect();subs.clear();},{once:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
