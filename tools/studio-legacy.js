/*
 * Otherworld Studio legacy scene adapters. Runtime presentation only.
 * No source archive mutation, no scene-state imitation, no test-only API.
 * All actions are delivered through the original public API or real native DOM handlers.
 */
(function(G){'use strict';
const clean=(v)=>String(v??'').replace(/\s+/g,' ').trim();
const list=(d,s)=>Array.from(d.querySelectorAll(s));
const text=(e,f='')=>clean(e?.textContent)||f;
const selected=(e)=>!!e&&(e.getAttribute('aria-pressed')==='true'||e.classList.contains('on')||e.classList.contains('active'));
const unavailable=(e)=>!e||e.disabled||e.inert||!!e.closest?.('[inert]');
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
const EP02_CSS=`
body.ow-studio-legacy #ow-panel-toggle{display:none!important}
body.ow-studio-legacy:not(.ow-studio-native)[data-mode=look]:not(.walk) #top,
body.ow-studio-legacy:not(.ow-studio-native)[data-mode=look]:not(.walk) #stageHead,
body.ow-studio-legacy:not(.ow-studio-native)[data-mode=look]:not(.walk) #stageTools,
body.ow-studio-legacy:not(.ow-studio-native)[data-mode=look]:not(.walk) #lookBar,
body.ow-studio-legacy:not(.ow-studio-native)[data-mode=look]:not(.walk) #heroDockV11,
body.ow-studio-legacy:not(.ow-studio-native)[data-mode=look]:not(.walk):not(.inspect):not(.touring):not(.measuring) #faceTools,
body.ow-studio-legacy:not(.ow-studio-native)[data-mode=look]:not(.walk):not(.inspect):not(.touring) #compass{display:none!important}
body.ow-studio-legacy:not(.ow-studio-native)[data-mode=look]:not(.walk) #hud{background:none!important}
body.ow-studio-legacy:not(.ow-studio-native)[data-mode=story] #top,
body.ow-studio-legacy:not(.ow-studio-native)[data-mode=story] #filmFoot{display:none!important}
body.ow-studio-legacy:not(.ow-studio-native) #restore{display:none!important}
body.ow-studio-legacy:not(.ow-studio-native).fitViewport #view{top:0!important;left:0!important;width:100%!important;height:100%!important;transform:none!important;box-shadow:none!important}
`;
const ASSET_CSS=`
body.ow-studio-legacy #ow-panel-toggle{display:none!important}
body.ow-studio-legacy:not(.ow-studio-native){overflow:hidden!important}
body.ow-studio-legacy:not(.ow-studio-native) .layout{height:100dvh!important;min-height:0!important;width:100%!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important;grid-template-areas:"stage"!important;gap:0!important;padding:0!important}
body.ow-studio-legacy:not(.ow-studio-native) .layout>header,
body.ow-studio-legacy:not(.ow-studio-native) .panel,
body.ow-studio-legacy:not(.ow-studio-native) #tabs,
body.ow-studio-legacy:not(.ow-studio-native) .viewBtns,
body.ow-studio-legacy:not(.ow-studio-native) .stageBtns,
body.ow-studio-legacy:not(.ow-studio-native) #facebar,
body.ow-studio-legacy:not(.ow-studio-native) .overlay,
body.ow-studio-legacy:not(.ow-studio-native) .corner,
body.ow-studio-legacy:not(.ow-studio-native) .bottom,
body.ow-studio-legacy:not(.ow-studio-native) #restore{display:none!important}
body.ow-studio-legacy:not(.ow-studio-native) .stage{min-height:0!important;min-width:0!important;height:100%!important;width:100%!important}
`;
function create(kind,w){
 if(!['ep02','props','d8'].includes(kind)||!w)return null;
 let d;try{d=w.document;}catch{return null;}if(!d)return null;
 const $=id=>d.getElementById(id),query=s=>d.querySelector(s),all=s=>list(d,s);
 const api=()=>kind==='ep02'?w.EP02:kind==='props'?w.PROP_QA:w.STUDIO_QA;
 let nativeOpen=false,attached=false,style=null,observer=null,oldCompact=false,registry=new Map(),viewChoice=null,cameraCache=null;
 const resize=()=>{try{w.requestAnimationFrame(()=>w.dispatchEvent(new w.Event('resize')))}catch{}};
 const ready=()=>kind==='ep02'?!!api()&&!!w.EPTape?.views&&!!query('#shelf button[data-key]'):!!api()?.ready;
 function pane(force){
  if(!attached)attach();
  const open=typeof force==='boolean'?force:!nativeOpen;nativeOpen=open;
  if(open&&d.body.classList.contains(kind==='ep02'?'hide':'pure'))$('restore')?.click();
  d.body.classList.toggle('ow-studio-native',open);d.body.classList.remove('ow-compact');
  resize();return true;
 }
 function observeNative(){
  if(kind!=='ep02'||!ready())return;
  const b=d.body;if((api().mode==='play'||b.classList.contains('walk'))&&!nativeOpen)pane(true);
 }
 function rememberClick(e){
  const b=e.target.closest?.('button');if(!b)return;
  if(kind==='props'){
   if(b.closest('#tabs')&&b.dataset.id)viewChoice='asset:'+b.dataset.id+':'+(b.dataset.id==='die'?'detail':'home');
   else if(b.id==='home'||b.id==='detail')viewChoice='asset:'+api()?.current?.()+':'+b.id;
  }else if(kind==='d8'){
   if(b.dataset.preset)viewChoice='preset:'+b.dataset.preset;
   else if(b.dataset.face)viewChoice='face:'+b.dataset.face;
   else if(b.id==='home'||b.id==='quickRoll'||b.id==='roll'||b.id==='resetPose')viewChoice='home';
  }
 }
 function attach(){
  if(attached||!d.body)return false;attached=true;oldCompact=d.body.classList.contains('ow-compact');
  style=d.createElement('style');style.dataset.owStudioLegacy=kind;style.textContent=kind==='ep02'?EP02_CSS:ASSET_CSS;(d.head||d.documentElement).append(style);
  d.body.classList.add('ow-studio-legacy');d.body.classList.remove('ow-compact');nativeOpen=false;
  d.addEventListener('click',rememberClick,true);
  if(kind==='ep02'&&w.MutationObserver){observer=new w.MutationObserver(observeNative);observer.observe(d.body,{attributes:true,attributeFilter:['class','data-mode']});}
  observeNative();resize();return true;
 }
 function dispose(){observer?.disconnect();observer=null;d.removeEventListener('click',rememberClick,true);style?.remove();style=null;if(attached){d.body.classList.remove('ow-studio-legacy','ow-studio-native');d.body.classList.toggle('ow-compact',oldCompact);resize();}attached=false;registry.clear();}
 function click(elem,allowHidden=false){
  if(unavailable(elem)||(!allowHidden&&elem.hidden))return false;
  elem.click();return true;
 }
 function byData(selector,key,value){return all(selector).find(b=>b.dataset?.[key]===String(value))||null;}
 function register(id,fn,disabled){registry.set(id,{fn,disabled:!!disabled});}
 function button(id,label,e,opt={}){
  if(!e)return null;const type=opt.toggle?'toggle':'button',active=opt.active!==undefined?!!opt.active:selected(e),disabled=!!opt.disabled||unavailable(e)||(e.hidden&&!opt.allowHidden);
  register(id,(value)=>{if(opt.toggle&&typeof value==='boolean'&&value===active)return true;if(opt.before)opt.before();return click(e,!!opt.allowHidden);},disabled);
  return {id,label:label||text(e,e.getAttribute('aria-label')||id),type,active,disabled};
 }
 function custom(id,label,fn,opt={}){
  const disabled=!!opt.disabled;register(id,fn,disabled);return {id,label,type:opt.type||'button',active:!!opt.active,disabled,...(opt.value!==undefined?{value:opt.value}:{}),...(opt.options?{options:opt.options}:{}),...(opt.min!==undefined?{min:opt.min,max:opt.max,step:opt.step}: {})};
 }
 function nativeSelect(id,label,e,opt={}){
  if(!e)return null;const options=Array.from(e.options||[]).map(o=>({value:String(o.value),label:text(o,String(o.value))}));
  const disabled=unavailable(e)||!!opt.disabled;register(id,value=>{const val=String(value);if(!options.some(o=>o.value===val))return false;e.value=val;e.dispatchEvent(new w.Event('change',{bubbles:true}));return e.value===val;},disabled);
  return {id,label,type:'select',value:String(e.value),options,active:false,disabled};
 }
 function nativeRange(id,label,e,opt={}){
  if(!e)return null;const min=Number(e.min||0),max=Number(e.max||100),step=e.step==='any'?.001:Number(e.step||1),disabled=unavailable(e)||!!opt.disabled;
  register(id,value=>{const v=Number(value);if(!Number.isFinite(v)||v<min||v>max)return false;e.value=String(v);e.dispatchEvent(new w.Event('input',{bubbles:true}));e.dispatchEvent(new w.Event('change',{bubbles:true}));return true;},disabled);
  return {id,label,type:'range',value:Number(e.value),min,max,step,active:false,disabled};
 }
 function choices(id,label,elems,dataKey,opt={}){
  const options=elems.map(e=>({value:String(e.dataset[dataKey]),label:opt.label?opt.label(e):text(e,String(e.dataset[dataKey]))})),current=elems.find(selected),value=current?String(current.dataset[dataKey]):(opt.value??'');
  const disabled=!options.length||!!opt.disabled;register(id,v=>{const n=elems.find(e=>String(e.dataset[dataKey])===String(v));return click(n,true);},disabled);
  return {id,label,type:'select',value,options,active:false,disabled};
 }
 const grouping=(id,label,items)=>({id,label,items:items.filter(Boolean)});
 const b=(id,label,n,opt)=>button(id,label,$(n),opt);
 const sl=(id,label,n,opt)=>nativeSelect(id,label,$(n),opt);
 const rg=(id,label,n,opt)=>nativeRange(id,label,$(n),opt);
 const open=()=>pane(true);
 const extractThumb=n=>{let src=n?.style?.backgroundImage?.match(/^url\(["']?((?:data:image\/(?:png|jpeg|webp);base64,|blob:)[^"']+)["']?\)$/i)?.[1];return src&&src.length<160000?src:undefined;};
 function epCameras(){
  if(!cameraCache){let arr=[],seen=new Set(),nodes=all('#shelf button[data-key]'),ids=new Set(nodes.map(n=>n.dataset.key));for(const [group,keys] of (w.EPTape.shelf||[])){for(const id of keys){if(seen.has(id)||!has(w.EPTape.views,id)||!ids.has(id))continue;seen.add(id);arr.push({id,label:w.EPTape.views[id].title||id,group});}}
   // A shelf might not expose all archived views. Only include callable native buttons.
   for(const n of nodes){const id=n.dataset.key;if(seen.has(id)||!has(w.EPTape.views,id))continue;seen.add(id);arr.push({id,label:w.EPTape.views[id].title||text(n,id),group:'其他实景'});}cameraCache=arr;
  }
  const active=api().mode==='look'?api().key:null;
  const thumbs=new Map();for(const n of all('#quicks [data-live-key][data-has-live]')){const src=extractThumb(n);if(src)thumbs.set(n.dataset.liveKey,src);}
  return {activeCamera:active,cameras:cameraCache.map(c=>({...c,active:c.id===active,...(thumbs.has(c.id)?{thumb:thumbs.get(c.id)}:{})}))};
 }
 function epSnapshot(){
  const a=api(),mode=a.mode,body=d.body.classList,look=mode==='look',story=mode==='story',play=mode==='play',walk=body.contains('walk'),tour=body.contains('touring'),inspect=body.contains('inspect'),section=body.contains('sectioning'),measure=body.contains('measuring'),free=look&&!walk&&!tour&&!inspect,view=w.EPTape.views[a.key]||{};
  const q=all('#quality button[data-q]'),routes=Array.from(w.EPGuide?.routes||[]),sceneButtons=all('#scenes button[data-scene]'),sceneOptions=sceneButtons.map((node,i)=>({value:node.dataset.scene,label:(w.EPTape.scenes?.[i]?.[0])||text(node)}));
  const routeButtons=all('#routeList button'),rn=routes.findIndex(r=>r[0]===text($('routeName'))),routeValue=tour&&rn>=0?String(rn):'';
  let sceneValue='';try{if(story){const n=w.EPTape.read(Number($('seek')?.value||0));sceneValue=String(n.k.scene);}}catch{}
  const modeButton=(m,id,label)=>custom('mode.'+m,label,()=>{if(api().mode===m)return true;if(m==='play')pane(true);return click($(id),true)&&api().mode===m;},{type:'toggle',active:mode===m});
  let groups=[
   grouping('space','空间与工作模式',[modeButton('look','lookMode','勘景'),modeButton('story','storyMode','剧本预演'),modeButton('play','playMode','协作闯关'),
    b('space.overview','整城 / 骰庭总览','lensAllV17',{disabled:!free,allowHidden:true}),b('space.reset','恢复原机位','homePos',{disabled:!look,allowHidden:true}),
    b('space.walk','真实步行','walkBtn',{toggle:true,active:walk,disabled:!look,allowHidden:true,before:open}),b('space.people','人物显隐','peopleBtn',{toggle:true,disabled:!look,allowHidden:true}),
    b('space.section','剖切','sectionBtn',{toggle:true,active:section,disabled:!look,allowHidden:true}),rg('space.slice','剖切高度（米）','slice',{disabled:!section}),
    b('space.gravity','切换重力勘察','gravityBtn',{disabled:!look||view.room==='dice'||!!$('gravityBtn')?.hidden,allowHidden:true}),b('space.measure','实物测距','measureBtn',{toggle:true,active:measure,disabled:!look,allowHidden:true}),
    b('space.near','拉近','lensNearV17',{disabled:!free,allowHidden:true}),b('space.far','拉远','lensFarV17',{disabled:!free,allowHidden:true}),
    b('space.protect',text($('lensProtectV17'),'镜头防穿'),'lensProtectV17',{disabled:!free||!!view.orthoWidth||view.room!=='city'||section||!!$('lensProtectV17')?.hidden,toggle:true,allowHidden:true}),
    b('space.dolly',text($('lensDollyV17'),'拉远模式'),'lensDollyV17',{disabled:!free||!!view.orthoWidth||view.room!=='city'||section||!!$('lensDollyV17')?.hidden,allowHidden:true}),
    b('space.native','原生空间检查','spaceBtn',{allowHidden:true,before:open}),b('space.audit','实际几何抽检','checkBtn',{allowHidden:true,before:open})]),
   grouping('route','真实动线',[b('route.map','平面 / 动线图','mapBtn',{allowHidden:true,before:open}),
    custom('route.select','选择实走路线',v=>{const idx=Number(v);if(!Number.isInteger(idx)||String(v)===''||idx<0||idx>=routeButtons.length)return false;return click(routeButtons[idx],true)&&d.body.classList.contains('touring');},{type:'select',value:routeValue,options:[{value:'',label:'选择实际路线'},...routes.map((r,i)=>({value:String(i),label:r[0]}))],disabled:!routeButtons.length}),
    b('route.play',text($('startRoute'),'播放路线'),'startRoute',{disabled:!tour,allowHidden:true}),rg('route.seek','沿路进度','routeSeek',{disabled:!tour}),
    b('route.reverse','路线反打','reverseRoute',{toggle:true,disabled:!tour,allowHidden:true}),b('route.close','结束路线','closeRoute',{disabled:!tour,allowHidden:true})]),
   grouping('story','剧本预演',[custom('story.scene','选择剧情段',v=>{const n=sceneButtons.find(x=>x.dataset.scene===String(v));return click(n,true)&&api().mode==='story';},{type:'select',value:sceneValue,options:[{value:'',label:'选择剧情段'},...sceneOptions],disabled:!sceneButtons.length}),
    b('story.play',text($('runFilm'),'播放'),'runFilm',{disabled:!story,allowHidden:true}),b('story.prev','上一场','prev',{disabled:!story,allowHidden:true}),b('story.next','下一场','next',{disabled:!story,allowHidden:true}),
    rg('story.seek','预演时间（秒）','seek',{disabled:!story}),b('story.speed','播放倍率 '+text($('filmSpeed'),'1×'),'filmSpeed',{disabled:!story,allowHidden:true}),b('story.script','逐场原文对照','scriptBtn',{disabled:!story,allowHidden:true,before:open})]),
   grouping('rule','机制时序检查',[b('rule.lamp','L–01 灯杆转向','inspectBtn',{disabled:!look,allowHidden:true}),b('rule.pipe','W–01 断管接合','drainBtn',{disabled:!look,allowHidden:true}),b('rule.support','东西承托分屏','supportBtn',{disabled:!look,allowHidden:true}),
    b('rule.dispatch','跟芯到锚座','dispatchBtn',{disabled:!look,allowHidden:true}),b('rule.spans','双桥收放 / 标尺','spansBtn',{disabled:!look,allowHidden:true}),b('rule.nose','黄桥最后65厘米','noseBtn',{disabled:!look,allowHidden:true}),
    b('rule.ref-pre',text($('preBtn'),'开始'),'preBtn',{disabled:!inspect,allowHidden:true}),b('rule.ref-mid',text($('midBtn'),'中间'),'midBtn',{disabled:!inspect,allowHidden:true}),b('rule.ref-post',text($('postBtn'),'结束'),'postBtn',{disabled:!inspect,allowHidden:true}),
    b('rule.ref-play',text($('refRun'),'连续看'),'refRun',{disabled:!inspect,allowHidden:true}),rg('rule.ref-seek','同机位时序','refRange',{disabled:!inspect}),b('rule.split',text($('splitBtn'),'分屏'),'splitBtn',{disabled:!inspect,allowHidden:true}),b('rule.ref-close','退出时序对照','refClose',{disabled:!inspect,allowHidden:true})]),
   grouping('light','光照',['日光','暮色','冷晨','柔光'].map((label,n)=>custom('light.day.'+n,label,()=>{for(let k=0;k<4&&text($('sunText'))!==label;k++){if(!click($('sunBtn'),true))return false}return text($('sunText'))===label},{type:'button',active:text($('sunText'))===label,disabled:!look||unavailable($('sunBtn'))}))),
   grouping('settings','画质与原工具',[choices('settings.quality','实时画质',q,'q'),b('settings.sound','机关音效','sound',{toggle:true,allowHidden:true}),b('settings.fullscreen','全屏','fullscreen',{allowHidden:true}),b('settings.native','原生全部控制','helpBtn',{allowHidden:true,before:open})])
  ];
  if(play)groups.push(grouping('game','真实协作',[b('game.pause',text($('pauseBtn'),'暂停'),'pauseBtn',{allowHidden:true}),b('game.speed','主钟倍率 '+text($('gameSpeed'),'1×'),'gameSpeed',{allowHidden:true}),b('game.retry','打开重试选择','retry',{allowHidden:true,before:open}),custom('game.native','原生操作 / 连续按压',()=>pane(true))]));
  return {...epCameras(),groups,status:look?text($('viewName'),a.key):story?text($('timecode'),'剧本预演'):text($('clock'),'协作闯关')};
 }
 function propsCameras(){
  const a=api(),id=a.current(),assets=all('#tabs button[data-id]'),cameras=[];
  for(let n of assets){const k=n.dataset.id,label=text(n,k);for(let v of ['home','detail'])cameras.push({id:'asset:'+k+':'+v,label:label+' · '+(v==='home'?'全景':'特写'),group:'实体资产'});}
  let active=viewChoice?.startsWith('asset:'+id+':')?viewChoice:'asset:'+id+':'+(id==='die'?'detail':'home');
  return {activeCamera:active,cameras:cameras.map(c=>({...c,active:c.id===active}))};
 }
 function propsSnapshot(){
  const a=api(),id=a.current(),s=a.state(),demo=$('demoCaption')&&!$('demoCaption').hidden,body=$('controlBody'),items=[];
  for(const e of all('#controlBody select[id],#controlBody input[type=range][id],#controlBody button[id]')){
   const k=e.id,label=text(e.closest('.row')?.querySelector('label'))||text(e,k);if(k==='hold'){
    items.push(custom('rule.hold-native','打开原生45秒持续按压',()=>{pane(true);$('hold')?.scrollIntoView({block:'center',behavior:'auto'});return !!$('hold');},{disabled:demo}));continue;
   }
   const opt={disabled:demo||body?.inert};
   if(e.tagName==='SELECT')items.push(nativeSelect('rule.'+k,label,e,opt));else if(e.tagName==='INPUT')items.push(nativeRange('rule.'+k,label,e,opt));else{
    let active=k==='dieAll'?!!s.dieLit:k==='dieSpin'?!!s.dieSpin:k==='preview'?!!s.doorPreview:k==='hand'?!!s.wristHand:k==='fragHand'?!!s.fragmentsHand:/^palm[0-5]$/.test(k)?!!(s.palmMask&(1<<Number(k.slice(4)))):/^dark[0-7]$/.test(k)?s.darkFace===Number(k.slice(4)):undefined;
    items.push(button('rule.'+k,label,e,{...opt,active,toggle:['dieAll','dieSpin','preview','hand','fragHand'].includes(k)}));
   }
  }
  const groups=[
   grouping('space','资产观察',[b('space.home','全景','home'),b('space.detail','局部特写','detail'),b('space.spin','环绕','spin',{toggle:true}),b('space.ruler','比例参照','ruler',{toggle:true})]),
   grouping('rule','当前实体状态 · 不是正式比赛',items),
   grouping('story','动作演示',[b('demo',text($('demo'),'动作演示'),'demo',{toggle:true,active:!!demo})]),
   grouping('clock','主钟与演练',[sl('clock.episode','关卡钟','episode'),b('clock.prep','启动10秒准备','prep'),b('clock.run','预置运行态','run'),b('clock.finish','预置结算','finish'),b('clock.reset','重置道具状态','reset')]),
   grouping('light','摄影棚',[b('light.cycle',text($('light'),'柔光检查'),'light'),rg('light.exposure','曝光（%）','exposure')]),
   grouping('settings','实体导出 / 原工具',[b('settings.export','导出当前 GLB','export'),custom('settings.native','完整原生资产台',()=>pane(true))])
  ];return {...propsCameras(),groups,status:text($('stageTitle'),id)+' · '+text($('stageInfo'))};
 }
 function d8Cameras(){
  const presets=all('#presets [data-preset]'),faces=all('#facebar [data-face]'),cameras=[{id:'home',label:'原型机位',group:'观察机位'}];
  for(let e of faces)cameras.push({id:'face:'+e.dataset.face,label:text(e,e.dataset.face)+' · 卦面',group:'观察机位'});
  for(let e of presets)cameras.push({id:'preset:'+e.dataset.preset,label:text(e.querySelector('span'),text(e,e.dataset.preset)),group:'真实造型预设'});
  let active=viewChoice||'home';if(active.startsWith('preset:')&&!selected(byData('#presets [data-preset]','preset',active.slice(7))))active='home';if(active.startsWith('face:')&&!selected(byData('#facebar [data-face]','face',active.slice(5))))active='home';
  return {activeCamera:active,cameras:cameras.map(c=>({...c,active:c.id===active}))};
 }
 function d8Snapshot(){
  const fields=(id,name,k)=>choices(id,name,all('[data-field="'+k+'"]'),'value');
  const presets=all('#presets [data-preset]'),sets=all('#setlist .slot'),compare=selected($('compare'));
  const groups=[
   grouping('space','模型观察',[b('space.home','原型机位','home'),b('space.spin','自动旋转','spin',{toggle:true})]),
   grouping('design','真实造型与主体材质',[choices('design.preset','九款预设',presets,'preset',{label:e=>text(e.querySelector('span'),text(e))}),fields('design.shape','六种形制','shape'),fields('design.material','主体材质','material'),rg('design.wear','旧化磨损（%）','wear'),custom('design.color','原生彩釉色彩选择',()=>{pane(true);$('customColor')?.scrollIntoView({block:'center'});return !!$('customColor');})]),
   grouping('rule','八面纹样与工艺',[fields('design.format','纹样格式','format'),sl('design.style','符号工艺','style'),sl('design.tone','符号颜色','tone'),sl('design.edge','边框','edge'),sl('design.ornament','装饰','ornament'),sl('design.gem','嵌珠','gem'),rg('design.ribWidth','实体棱宽（%）','ribWidth'),rg('design.size','最大外径（cm）','size'),b('rule.glow',text($('storyGlow'),'七亮一暗'),'storyGlow',{toggle:true}),sl('rule.darkFace','暗卦（设计提案）','darkFace')]),
   grouping('light','摄影棚照明',[b('light.cycle',text($('light'),'全角度柔光'),'light'),b('light.photo','珍藏摄影光','photo',{toggle:true}),rg('light.exposure','观察曝光（%）','exposure')]),
   grouping('physical','真实落地近似刚体',[sl('physical.surface','承托材质','surface'),b('physical.roll','抛落 / 翻滚','roll'),b('physical.reset','恢复原型检视','resetPose')]),
   grouping('collection','实际组合模型',[b('collection.add','加入当前造型','add'),b('collection.compare',text($('compare'),'组合对比'),'compare',{toggle:true,active:compare,disabled:!sets.length}),b('collection.set4','四款套组','set4'),b('collection.clear','清空当前组合','clear',{disabled:!sets.length}),custom('collection.native','编辑已有组合成员',()=>{pane(true);$('collection')?.scrollIntoView({block:'start'});return true;},{disabled:!sets.length})]),
   grouping('settings','设计文件与原工具',[b('settings.export','导出当前 GLB','exportOne'),b('settings.exportSet','导出组合 GLB','exportSet'),b('settings.saveCfg','保存配置 JSON','saveCfg'),b('settings.importCfg','加载设计 JSON','importCfg',{before:open}),custom('settings.native','完整原生设计台',()=>pane(true))])
  ];return {...d8Cameras(),groups,status:text($('edition'),'八卦骰')+' · '+text($('physicsStatus'),text($('info')))};
 }
 function snapshot(){
  registry.clear();const state={cameras:[],activeCamera:null,groups:[],nativePanel:{available:true,open:nativeOpen},status:'场景尚未完成加载'};
  if(!ready())return state;
  const p=kind==='ep02'?epSnapshot():kind==='props'?propsSnapshot():d8Snapshot();
  return {...state,...p,nativePanel:{available:true,open:nativeOpen}};
 }
 function setCamera(id){
  if(!ready()||typeof id!=='string')return false;
  if(kind==='ep02'){
   if(!has(w.EPTape.views,id))return false;const n=byData('#shelf button[data-key]','key',id)||byData('#quicks button[data-key]','key',id);return click(n,true)&&api().key===id&&api().mode==='look';
  }
  if(kind==='props'){
   const m=id.match(/^asset:([a-z]+):(home|detail)$/);if(!m||!byData('#tabs button[data-id]','id',m[1]))return false;
   if(api().current()!==m[1])api().select(m[1]);if(api().current()!==m[1]||!click($(m[2]),true))return false;viewChoice=id;return true;
  }
  if(id==='home'){if(!click($('home'),true))return false;viewChoice=id;return true;}
  if(id.startsWith('preset:')){const e=byData('#presets [data-preset]','preset',id.slice(7));if(!click(e,true)||!selected(e))return false;click($('home'),true);viewChoice=id;return true;}
  if(id.startsWith('face:')){const e=byData('#facebar [data-face]','face',id.slice(5));if(!click(e,true)||!selected(e))return false;viewChoice=id;return true;}
  return false;
 }
 function invoke(id,value){
  if(!ready()||typeof id!=='string')return false;snapshot();const a=registry.get(id);if(!a||a.disabled)return false;return a.fn(value)===true;
 }
 return {ready,snapshot,setCamera,invoke,toggleNativePanel:pane,attach,dispose};
}
G.OWStudioLegacy={create};
})(window);
