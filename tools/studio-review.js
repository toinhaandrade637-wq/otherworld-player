(function(){'use strict';
// Adapter for the active native transport. Never infer "pause" from a live
// challenge, a static preview, "stop auto", or an end-of-take replay action.
function studioPlayback(id,w,d){
 const byId=k=>d.getElementById(k);
 const cls=k=>d.body?.classList.contains(k);
 const finished=k=>{const range=byId(k);return !!range?.max&&+range.value>=+range.max};
 function transport(){
  if(!d.body||d.defaultView===null||w.closed)return null;
  switch(id){
   case 'ep00': return byId('pause')?.hidden===false?byId('pause'):null;
   case 'ep03':
    if(byId('book')?.open)return null;
    if(cls('drill'))return byId('hold');
    if(cls('tour'))return finished('metres')?null:byId('stride');
    return cls('timeline')&&!finished('scrub')?byId('play'):null;
   case 'ep05':
    if(!w.EP05?.ready||byId('meter')?.hidden||byId('seek')?.hidden)return null;
    return d.querySelector('#commands button.accent');
   case 'ep06':
    if(byId('hud')?.hidden||byId('go')?.hidden||byId('alt')?.textContent!=='接手步行')return null;
    return byId('go');
   case 'ep08': return w.rolling08?.()?d.querySelector('#actions button.prime'):null;
   default:return null
  }
 }
 function read(){
  const button=transport();
  if(!button||button.disabled||button.hidden)return null;
  const label=button.textContent?.trim()||'';
  if(/暂停/.test(label))return {button,playing:true};
  if(/继续|^行走$|^▶ *排演$|播放|^▶$/.test(label)&&!/(重|再)/.test(label)){
   if(id==='ep08'&&label!=='继续')return null;
   return {button,playing:false}
  }
  return null
 }
 // Re-resolve after each action: some chapters replace the button itself.
 return {
  status(){const item=read();return item?(item.playing?'playing':'paused'):'idle'},
  toggle(){const item=read();if(!item)return false;item.button.click();return true}
 }
}

// Use the chapter's existing transport. Never change game mode or seek to pause.
function legacyControls(id,w,d){
 const idle='idle';
 const buttonStatus=b=>{
  if(!b||b.disabled)return idle;
  const text=(b.textContent||'').trim()||b.getAttribute('aria-label')||b.title||'';
  if(/暂停|停下|停住|Ⅱ|⏸|pause/i.test(text))return 'playing';
  if(/重播|重放|再走|重新/.test(text))return idle;
  return /播放|开始|演示|继续|行走|前进|沿路|▶|▷|play|resume/i.test(text)?'paused':idle
 };
 function toggleButton(b){
  if(buttonStatus(b)===idle)return false;
  b.click();return true
 }
 if(id==='ep01'){
  function status(snapshot){
   const s=snapshot?.groups?snapshot:w.EP01?.getStudioState?.();
   if(!s?.groups||s.readout?.walking)return idle;
   const rows=s.groups.find(g=>g.items?.some(i=>i.id==='ep01:story:play'))?.items;
   const ctl=rows?.find(i=>i.id==='ep01:story:play');
   if(!ctl||ctl.disabled)return idle;
   if(ctl.active)return 'playing';
   // A selected director beat distinguishes a pause from a game or route.
   return rows.some(i=>i.active&&/^ep01:story:[0-9]/.test(i.id))?'paused':idle
  }
  return {status,toggle:()=>status()!==idle&&w.EP01.invoke('ep01:story:play'),
   scene:()=>{
    let node=w.EP01?.story?.view?.stage;
    while(node?.parent&&!node.isScene)node=node.parent;
    return node
   }}
 }
 if(id==='ep02'){
  const button=()=>{
   if(w.EP02?.mode==='story')return d.getElementById('runFilm');
   if(w.EP02?.mode==='look'&&d.body.classList.contains('touring'))return d.getElementById('startRoute');
   return null
  };
  return {status:()=>buttonStatus(button()),toggle:()=>toggleButton(button())}
 }
 if(id==='ep07'){
  function read(){
   const a=w.ep07;
   if(!a?.ready||a.sessionKind?.()!=='director'||a.walk?.active||a.islandWalk?.active)return {state:idle};
   const r=a.track38?.state?.();
   if(r){
    const blocked=!r.duration||r.t>=r.duration||r.transition||r.cutPending||r.voyageLoading||r.voyageError||r.trackError||(r.guideHold&&r.guideHold.phase!=='shown');
    return {state:blocked?idle:r.playing?'playing':'paused',track:a.track38}
   }
   if(a.getState?.().complete)return {state:idle};
   const b=d.getElementById('play');
   return {state:buttonStatus(b),button:b}
  }
  return {status:()=>read().state,toggle(){
   const {state,track,button}=read();
   if(state===idle)return false;
   if(!track)return toggleButton(button);
   track.toggle();return read().state!==state
  },scene:()=>w.ep07?.scene}
 }
 return {}
}

// Bridge only the material tools already provided by these chapters.
// Each chapter owns its own render invalidation and its cutout masks.
function nativeWhite(id,w,d){
 const get=k=>d.getElementById(k);
 if(id==='ep00'){
  const active=()=>get('white')?.getAttribute('aria-pressed')==='true';
  return {active,set(on){
   if(!w.EP00?.ready)return false;
   return w.EP00.invoke('settings:white',!!on)!==false&&active()===!!on
  }}
 }
 if(id==='ep03'){
  const active=()=>get('shade')?.getAttribute('aria-pressed')==='true';
  const available=()=>!!w.EP03?.ready&&d.body.dataset.mode==='model'&&!d.body.classList.contains('drill')&&!!get('shade');
  return {active,available,set(on){
   if(!available())return false;
   if(active()!==!!on)get('shade').click();
   // The software renderer sleeps if neither a camera nor the cast moves.
   d.dispatchEvent(new w.Event('input',{bubbles:true}));
   return active()===!!on
  }}
 }
 if(id==='ep06'){
  // The native diagnostic pane only updates aria-pressed when expanded.
  const read=()=>w.EP06?.ready&&w.EP06.getStudioState().groups.find(g=>g.id==='settings')?.items.find(x=>x.id==='settings:gray');
  const active=()=>!!read()?.active;
  return {active,set(on){
   const item=read();
   if(!item||item.disabled)return false;
   if(!!item.active!==!!on&&w.EP06.invoke(item.id)===false)return false;
   return active()===!!on
  }}
 }
 if(id==='ep08'){
  const option=get('options'),drawer=get('drawer'),contents=get('contents');
  if(!option||!drawer||!contents)return null;
  const find=()=>Array.from(contents.querySelectorAll('button')).find(b=>b.textContent.startsWith('同机位材质对照'));
  const restore=b=>b?.querySelector('em')?.textContent==='恢复材质';
  let enabled=!drawer.hidden&&restore(find());
  // Native actions close their panel. Observe their original label before
  // the handler runs to keep the toolbar in sync for both entry points.
  const follow=e=>{
   const b=e.target.closest('button');
   if(b&&b===find()&&!b.disabled)enabled=!restore(b)
  };
  contents.addEventListener('click',follow,true);
  const available=()=>!!w.EP08?.ready&&(drawer.hidden||!!find());
  return {available,active:()=>enabled,set(on){
   if(!available())return false;
   const closed=drawer.hidden;
   if(closed)option.click();
   // While crossing a doorway the chapter can decline to open its menu.
   if(drawer.hidden)return false;
   const b=find();
   if(b&&!b.disabled){
    enabled=restore(b);
    if(enabled!==!!on)b.click()
   }
   if(closed&&!drawer.hidden)get('close')?.click();
   return !!b&&!b.disabled&&enabled===!!on
  },dispose(){contents.removeEventListener('click',follow,true)}}
 }
 return null
}

// Keep the chapter's range and transport nodes. They also handle keyboards,
// walk handoff, speed changes and the map. There is no second clock.
function courtTransport(w,d,signal){
 const by=k=>d.getElementById(k),tray=by('tray');
 if(!tray)return null;
 const expected=['where','pause','seek','meter','pace','reverse','planToggle','end','take','help','pushDoor','waterView'];
 if(!expected.every(by))return null;
 const original=[...tray.childNodes];
 const add=(tag,id)=>{
  const e=d.createElement(tag);e.id=id;
  if(tag==='button')e.type='button';
  return e
 };
 const css=add('style','studio-transport');
 css.textContent=`
 #tray{bottom:max(17px,env(safe-area-inset-bottom));flex-wrap:nowrap;gap:5px;padding:6px 7px;max-width:calc(100vw - 22px);box-sizing:border-box;color:#f5f5eb;background:rgba(17,23,28,.95);border:1px solid #fff3;border-radius:16px;box-shadow:0 5px 22px #0004;z-index:4}
 #tray button{position:relative;padding:0 10px;min-width:36px;height:38px;flex:none;display:flex;align-items:center;justify-content:center;font-size:13px;border:0;border-radius:10px;background:none;color:#eceeea}
 #tray button:hover,#tray button[aria-pressed=true]{background:#ffffff21}
 #tray button:focus-visible,#seek:focus-visible{outline:2px solid #ffdc97;outline-offset:-2px}
 #tray #pause{background:#f2d39c;border-radius:50%;width:36px;height:36px;font-size:0;color:#171c1f;padding:0}
 #tray #pause:before{content:"";width:5px;height:13px;border-inline:4px solid currentColor}
 #tray #pause.play:before{width:0;height:0;margin-left:3px;border:solid transparent;border-width:7px 0 7px 11px;border-left-color:currentColor}
 #route-track{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:6px;flex:1 1 auto;min-width:0;padding:0 8px}
 #tray[data-route] #route-track{width:clamp(200px,30vw,406px)}
 #tray :is(#where,#meter,#help){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #tray #where{padding:0;font-size:14px;line-height:18px;font-weight:550;letter-spacing:.03em}
 #tray #meter{font:12px/18px ui-monospace,monospace;color:#c3cacf}
 #tray #seek{grid-column:1/-1;width:100%;height:21px;min-width:0;margin:0;appearance:none;-webkit-appearance:none;background:none;touch-action:pan-y}
 #seek::-webkit-slider-runnable-track{height:4px;border-radius:4px;background:linear-gradient(to right,#f4cf8b var(--played),#ffffff38 var(--played))}
 #seek::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;height:12px;width:12px;margin-top:-4px;border-radius:50%;background:#f4cf8b}
 #seek::-moz-range-track{background:#ffffff38;border-radius:5px;height:4px}
 #seek::-moz-range-progress{background:#f4cf8b;height:4px}
 #seek::-moz-range-thumb{border:0;background:#f4cf8b}
 #tray #pace{padding:0 6px;font-variant-numeric:tabular-nums}
 #tray #take,#tray #pushDoor{background:#edc88320;color:#ffda97}
 #tray #take svg{display:none;fill:currentColor;width:19px;height:19px}
 #tray #end{font-size:0;width:36px;padding:0}
 #tray #end:after,#tray #end:before{content:"";position:absolute;width:16px;height:1.6px;background:currentColor;transform:rotate(45deg)}
 #tray #end:before{transform:rotate(-45deg)}
 #tray #route-more{font-size:17px;letter-spacing:1px;padding:0}
 #route-options{display:contents}
 #tray[data-route] #route-options{display:none}
 #tray[data-route] #route-options.open{display:grid;position:absolute;bottom:calc(100% + 8px);right:5px;background:#11171cf7;border:1px solid #fff3;border-radius:13px;padding:5px;min-width:128px;box-shadow:0 4px 14px #0004}
 #tray #route-home{position:absolute;left:0;bottom:calc(100% + 8px);background:#11171cf2;color:#f9d798;border:1px solid #fff3}
 #tray #help{font-size:12px;color:#c3cacf}
 #tray:not([data-route]) #planToggle{background:#ffffff12}
 @media(max-width:760px),(max-height:500px){
  #tray{bottom:max(9px,env(safe-area-inset-bottom));gap:3px;max-width:calc(100vw - 14px);padding:5px}
  #tray #help{display:none}
  #tray button{min-width:35px;height:40px;padding:0 7px}
  #tray[data-route] #route-track{width:clamp(165px,44vw,340px)}
  #tray #where,#tray #meter{font-size:12px}
 }
 @media(max-width:550px){
  #tray[data-route]{width:calc(100vw - 14px)}
  #tray #take{font-size:0;width:35px}
  #tray #take svg{display:block}
  #route-track{padding:0 3px;column-gap:3px}
  #tray #meter{font-size:10px;letter-spacing:-.5px}
  #tray button{min-width:32px;font-size:12px;padding:0 5px}
  #tray #pace{padding:0 2px}
  #tray #end{width:32px}
 }
 @media(max-width:375px){
  #tray{gap:1px}
  #tray #pause{height:32px;width:32px}
  #tray #where{font-size:11px;letter-spacing:0}
  #tray #meter{font-size:10px;letter-spacing:-.7px}
 }
 `;
 d.head.append(css);
 const track=add('div','route-track'),options=add('div','route-options'),more=add('button','route-more'),home=add('button','route-home');
 const pause=by('pause'),seek=by('seek'),meter=by('meter'),end=by('end'),take=by('take');
 const label=(e,t)=>{e.title=t;e.setAttribute('aria-label',t)};
 by('pace').title='切换播放速度';label(end,'返回机位');label(take,'接手步行');label(more,'更多路线操作');
 const feet=d.createElementNS('http://www.w3.org/2000/svg','svg');feet.setAttribute('viewBox','0 0 24 24');feet.setAttribute('aria-hidden','true');
 feet.innerHTML='<path d="M4 4C4 1 9 0 10 5l-.4 5-5 .7C3.8 8 3.4 6.1 4 4Zm1 8 4.7-.6.2 2.5C10 16.3 6 17 5.4 14.5Zm15 0c0-3-5-4-6 1l.4 5 5 .7c.8-2.7 1.2-4.6.6-6.7Zm-1 8-4.7-.6-.2 2c0 2.4 4 3.1 4.5.6Z"/>';
 take.prepend(feet);
 more.textContent='•••';more.setAttribute('aria-controls',options.id);
 home.textContent='回原镜头';home.hidden=true;home.onclick=()=>window.OWStudio?.reviewAction('reset');
 track.append(by('where'),meter,seek);
 options.append(by('reverse'),by('planToggle'));
 tray.replaceChildren(pause,track,by('help'),by('pushDoor'),by('waterView'),by('pace'),take,more,options,end,home);
 function expand(on){
  more.setAttribute('aria-expanded',String(on));
  options.classList.toggle('open',on)
 }
 more.onclick=()=>expand(!options.classList.contains('open'));
 options.addEventListener('click',()=>expand(false),{signal});
 const dismiss=e=>{if(!options.contains(e.target)&&e.target!==more)expand(false)};
 d.addEventListener('pointerdown',dismiss,{capture:true,signal});
 document.addEventListener('pointerdown',dismiss,{capture:true,signal});
 w.addEventListener('keydown',e=>{
  if(e.code==='Space'&&e.target?.closest?.('#tray button')){
   // Space activates the focused transport button, not a second chapter shortcut.
   e.stopImmediatePropagation()
  }
  if(e.key==='Escape'&&options.classList.contains('open')){
   e.preventDefault();e.stopImmediatePropagation();expand(false);more.focus()
  }
 },{capture:true,signal});
 function progress(){
  seek.style.setProperty('--played',100*seek.value/seek.max+'%');
  if(meter.textContent&&seek.getAttribute('aria-valuetext')!==meter.textContent)seek.setAttribute('aria-valuetext',meter.textContent)
 }
 function sync(){
  const route=!pause.hidden;
  if(tray.hidden||route!==tray.hasAttribute('data-route'))expand(false);
  document.body.classList.toggle('route-compact',!tray.hidden);
  tray.toggleAttribute('data-route',route);
  more.hidden=!route;pause.classList.toggle('play',pause.textContent==='继续');
  label(pause,pause.textContent);progress()
 }
 const status=new MutationObserver(sync),scrub=new MutationObserver(progress);
 for(const el of [tray,pause])status.observe(el,{attributes:true,attributeFilter:['hidden'],childList:true});
 scrub.observe(meter,{childList:true});seek.addEventListener('input',progress,{signal});
 expand(false);sync();
 return {
  update(changed){home.hidden=!changed||pause.hidden},
  dispose(){
   status.disconnect();scrub.disconnect();document.body.classList.remove('route-compact');
   css.remove();feet.remove();tray.removeAttribute('data-route');tray.replaceChildren(...original)
  }
 }
}

// Reversible inspection pass in the active chapter's renderer.
function inspection(id,w,d,notify){
 const transport=['ep01','ep02','ep07'].includes(id)?legacyControls(id,w,d):studioPlayback(id,w,d);
 const native=nativeWhite(id,w,d);
 const pointers=new Map(),events=new w.AbortController(),signal=events.signal;
 const tray=id==='ep00'?courtTransport(w,d,signal):null;
 let T=w.THREE,alive=true,playing='idle',override=false,clay=null,whiteDraws=0,viewDraws=0;
 let rig=null,needsFrame=0,release=null,loading=null,dragged=false;
 const mouse={yaw:0,pitch:0,panX:0,panY:0,zoom:0};
 const mainCanvas=()=>Array.from(d.querySelectorAll('canvas')).filter(c=>c.getClientRects().length).sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];
 const cpuRiver=id==='ep06'&&!!w.__WORLD__?.diagnostics?.cpu;
 const flat=()=>id==='ep05'&&w.EP05.inspect().renderer!=='webgl'||id==='ep03'&&(w.EP03.diagnostics().cpu||d.body.dataset.mode!=='model')||cpuRiver;
 function wake(){
  if(!alive||needsFrame)return;
  needsFrame=w.requestAnimationFrame(()=>{
   needsFrame=0;
   if(!alive)return;
   if(id==='ep03')d.dispatchEvent(new w.Event('input',{bubbles:true}));
   else if(id==='ep01'&&w.EP01?.photo?.draw)w.EP01.photo.draw();
   else if(id==='ep07'&&w.ep07?.draw)w.ep07.draw();
   else if(id!=='ep04')w.dispatchEvent(new w.Event('resize'))
  })
 }
 function reset(){
  const changed=dragged;
  pointers.clear();rig=null;dragged=false;viewDraws=0;
  for(const k of Object.keys(mouse))mouse[k]=0;
  if(changed)wake()
 }
 function pivot(scene,camera,x,y){
  const ray=new T.Raycaster();ray.near=.16;ray.far=250;
  ray.setFromCamera({x,y},camera);
  const meshes=[];
  scene.traverseVisible(o=>{if(o.isMesh&&!o.material?.transparent&&!o.isInstancedMesh&&o.geometry?.attributes?.position)meshes.push(o)});
  const hit=ray.intersectObjects(meshes,false)[0];
  return hit?.point||ray.ray.at(3,new T.Vector3())
 }
 function inspectCamera(scene,camera){
  if(!rig||rig.scene!==scene){
   const cam=camera.clone(false);cam.updateMatrixWorld(true);
   const eye=cam.position.clone(),to=pivot(scene,cam,...(mouse.target||[0,0]));
   // A distant backdrop on a walking shot is not a useful centre of rotation.
   // Keep the first gesture local. Double-click explicitly selects a distant object.
   if(!mouse.target&&eye.distanceTo(to)>3.2&&Math.abs(cam.getWorldDirection(new T.Vector3()).y)<.6)
    to.sub(eye).setLength(3.2).add(eye);
   rig={scene,cam,eye,to}
  }
  const {eye,to,cam}=rig,up=cam.up,offset=eye.clone().sub(to),len=Math.max(.001,offset.length());
  const axis=up.clone().cross(offset).normalize();
  if(axis.lengthSq()<.001)axis.set(1,0,0);
  const v=offset.clone().cross(axis).normalize();
  const delta=axis.clone().multiplyScalar(-mouse.panX*len).addScaledVector(v,mouse.panY*len);
  eye.add(delta);to.add(delta);
  const tilt=Math.acos(T.MathUtils.clamp(offset.dot(up)/len,-1,1));
  offset.applyAxisAngle(axis,T.MathUtils.clamp(mouse.pitch,.015-tilt,Math.PI-.015-tilt));
  offset.applyAxisAngle(up,mouse.yaw);
  offset.setLength(T.MathUtils.clamp(len*Math.exp(mouse.zoom),.12,300));
  eye.copy(to).add(offset);
  for(const k of Object.keys(mouse))mouse[k]=0;
  camera.position.copy(eye);camera.lookAt(to);camera.updateMatrixWorld(true);viewDraws++
 }
 function attach(){
  if(!T?.Scene||release||!alive)return;
  const current=id==='ep04'?w.__ZERO_BELL__.scene:transport.scene?.();
  const owner=current?.isScene?current:T.Scene.prototype;
  const before=owner.onBeforeRender,after=owner.onAfterRender;
  const ownB=Object.hasOwn(owner,'onBeforeRender'),ownA=Object.hasOwn(owner,'onAfterRender');
  let record=null;
  function enter(renderer,scene,cam,...rest){
   before?.call(this,renderer,scene,cam,...rest);
   if(!alive||!cam?.isPerspectiveCamera||renderer?.domElement?.ownerDocument!==d||!this.isScene||record||!this.children.length)return;
   // Never acquire the reflected view under the water or a cube probe as the eye.
   if(cam.isArrayCamera||cam.isCubeCamera||cam.isReflectorCamera||cam.parent?.isCubeCamera||cam.parent?.type==='CubeCamera'||cam.up.y<-.999)return;
   record={scene:this,cam};
   try{
    if(override){
     if(!clay){
      clay=new T.MeshMatcapMaterial({color:0xf3f2ef,side:T.DoubleSide});
      clay.name='Studio neutral surface';
      clay.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','')};
     }
     record.original=this.overrideMaterial;record.hidden=[];
     this.traverseVisible(o=>{
      if(o.isSprite||o.isPoints||o.isMesh&&(o.material?.depthWrite===false&&o.material?.transparent||o.material?.isShaderMaterial&&o.renderOrder<0)){
       record.hidden.push(o);o.visible=false
      }
     });
     this.overrideMaterial=clay;whiteDraws++
    }
    if(playing==='paused'&&dragged){
     record.eye=cam.position.clone();record.q=cam.quaternion.clone();
     inspectCamera(this,cam)
    }
   }catch(err){console.warn('Studio preview',err);reset()}
  }
  function restore(){
   const r=record;if(!r)return;
   record=null;
   if(r.hidden){r.scene.overrideMaterial=r.original;for(const o of r.hidden)o.visible=true}
   if(r.eye){r.cam.position.copy(r.eye);r.cam.quaternion.copy(r.q);r.cam.updateMatrixWorld(true)}
  }
  function exit(renderer,scene,cam,...rest){
   if(record&&record.scene===this&&record.cam===cam)restore();
   return after?.call(this,renderer,scene,cam,...rest)
  }
  owner.onBeforeRender=enter;owner.onAfterRender=exit;
  release=()=>{
   restore();
   if(owner.onBeforeRender===enter){if(ownB)owner.onBeforeRender=before;else delete owner.onBeforeRender}
   if(owner.onAfterRender===exit){if(ownA)owner.onAfterRender=after;else delete owner.onAfterRender}
   release=null
  }
 }
 function refresh(){
  if(override||playing==='paused'&&dragged)attach();
  else release?.()
 }
 function engine(){
  if(T||loading||!alive)return;
  if(['ep01','ep02','ep07'].includes(id)){T=w.THREE;return}
  const tag=d.createElement('script');loading=tag;tag.type='module';
  tag.src=new URL('tools/studio-three.js?v=23',location.href).href;
  d.addEventListener('studio:engine',e=>{T=e.detail;refresh();notify()},{signal,once:true});
  d.head.append(tag)
 }
 const sync=current=>{
  if(current===playing)return;
  playing=current;reset();refresh()
 };
 function toggle(){
  if(transport.status()==='idle')return false;
  const ok=transport.toggle()!==false;
  sync(transport.status());wake();queueMicrotask(notify);return ok
 }
 function start(e){
  if(!alive||e.target?.tagName!=='CANVAS'||e.target!==mainCanvas()||flat())return false;
  sync(transport.status());
  if(playing==='playing'&&!toggle())return false;
  if(playing!=='paused'||!T||id==='ep07'||id==='ep01')return false;
  e.preventDefault();e.stopImmediatePropagation();return true
 }
 function change(){
  const first=!dragged;
  dragged=true;refresh();wake();
  if(first)notify()
 }
 const opt={signal,capture:true,passive:false};
 w.addEventListener('pointerdown',e=>{
  if(!start(e))return;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(e.isTrusted)e.target.setPointerCapture?.(e.pointerId)
 },opt);
 w.addEventListener('pointermove',e=>{
  const old=pointers.get(e.pointerId);if(!old)return;
  e.preventDefault();e.stopImmediatePropagation();
  const pt=[e.clientX,e.clientY],dx=pt[0]-old[0],dy=pt[1]-old[1];
  pointers.set(e.pointerId,pt);
  if(pointers.size>1){
   const p=[...pointers.values()].find(a=>a!==pt);
   mouse.zoom+=Math.log((Math.hypot(old[0]-p[0],old[1]-p[1])+1)/(Math.hypot(pt[0]-p[0],pt[1]-p[1])+1))
  }else if(e.shiftKey||e.buttons===2||e.buttons===4){
   mouse.panX+=dx*1.2/w.innerHeight;mouse.panY+=dy*1.2/w.innerHeight
  }else{mouse.yaw-=dx*.005;mouse.pitch-=dy*.005}
  if(dx||dy)change()
 },opt);
 for(const k of ['pointerup','pointercancel','lostpointercapture'])w.addEventListener(k,e=>{
  if(pointers.delete(e.pointerId))e.stopImmediatePropagation()
 },opt);
 w.addEventListener('wheel',e=>{
  if(!start(e))return;
  mouse.zoom+=Math.max(-.35,Math.min(.35,e.deltaY*.00135));change()
 },opt);
 w.addEventListener('contextmenu',e=>{if(playing==='paused'&&e.target?.tagName==='CANVAS')e.preventDefault()},opt);
 w.addEventListener('dblclick',e=>{
  if(!start(e))return;
  if(!rig){
   const b=e.target.getBoundingClientRect();
   mouse.target=[2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height];
  }else{
   const b=e.target.getBoundingClientRect(),cam=rig.cam.clone(false);
   cam.position.copy(rig.eye);cam.lookAt(rig.to);cam.updateMatrixWorld(true);
   rig.to=pivot(rig.scene,cam,2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height)
  }
  change()
 },opt);
 w.addEventListener('click',e=>{if(e.target?.closest?.('button'))queueMicrotask(notify)},opt);
 w.addEventListener('input',e=>{if(e.target?.matches?.('input[type=range]')){reset();refresh();queueMicrotask(notify)}},opt);
 engine();
 return {
  read(next){
   if(!T)engine();
   sync(transport.status(next));
   tray?.update(playing==='paused'&&dragged);
   const canInspect=!!T&&!flat();
   // Keep the native river pass (including its exclusions), but give its
   // night scenes the same neutral inspection light as daytime scenes.
   if(id==='ep06'&&canInspect&&override!==native.active()){
    override=native.active();whiteDraws=0;refresh();wake()
   }
   const canWhite=native?native.available?.()!==false:canInspect;
   return {white:native?!!native.active():override,canWhite,playing,canInspect,modified:dragged,whiteDraws:!!whiteDraws,viewDraws:!!viewDraws}
  },
  surface(on){
   if(native){const ok=native.set(on);wake();return ok}
   if(!T||flat())return false;
   override=on;whiteDraws=0;refresh();wake();return true
  },
  toggle,
  reset(){reset();refresh();wake()},
  dispose(){alive=false;events.abort();tray?.dispose();release?.();native?.dispose?.();loading?.remove();if(needsFrame)w.cancelAnimationFrame(needsFrame);clay?.dispose();pointers.clear()}
 }
}

window.studioInspection=inspection;
})();
