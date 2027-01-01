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

// Reversible inspection pass in the active chapter's renderer.
function inspection(id,w,d,notify){
 const transport=['ep01','ep02','ep07'].includes(id)?legacyControls(id,w,d):studioPlayback(id,w,d);
 const native=nativeWhite(id,w,d);
 const pointers=new Map(),events=new w.AbortController(),signal=events.signal;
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
  dispose(){alive=false;events.abort();release?.();native?.dispose?.();loading?.remove();if(needsFrame)w.cancelAnimationFrame(needsFrame);clay?.dispose();pointers.clear()}
 }
}

window.studioInspection=inspection;
})();
