/* Otherworld studio view adapter — EP07 only.
 * Applies presentation and native control routing to the live child document.
 * The verified archive, renderer, game state, viewport and capture implementation are not rewritten.
 */
(function(root){
 'use strict';
 const EVENT='otherworld:studiomodechange';
 const REQUIRED=['unfold','collapse','tabLook','tabRule','lookPanel','gamePanel','view'];
 const STYLE_ID='ow-studio-ep07-style';
 const CSS=`
 html.ow-studio-ep07,html.ow-studio-ep07 body{margin:0!important;width:100%!important;height:100%!important;overflow:hidden!important}
 html.ow-studio-ep07 #view{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important}
 html.ow-studio-ep07 .toolbar,html.ow-studio-ep07 #unfold,html.ow-studio-ep07 #capture,html.ow-studio-ep07 #help,html.ow-studio-ep07 .caption,html.ow-studio-ep07 .hud{display:none!important}
 html.ow-studio-ep07 body.ow-studio-islandwalk .hud{display:none!important}
 /* Actual child direction buttons stay active on desktop and touch.
    Parent contains the sole walk toggle beside the title. */
 html.ow-studio-ep07 body.ow-studio-gameplay.ow-studio-islandwalk .hud{display:none!important}
 html.ow-studio-ep07 body.ow-studio-islandwalk #islandWalkPanel{top:auto!important;bottom:clamp(220px,32vh,300px)!important;left:clamp(12px,3.6vw,48px)!important;max-width:min(330px,calc(100vw - 90px))!important}
 html.ow-studio-ep07 body.ow-studio-islandwalk #islandWalkExit{display:none!important}
 html.ow-studio-ep07 body.ow-studio-islandwalk #islandWalkPanel .islandWalkTop{padding:5px 7px!important;max-width:260px!important;font-size:10px!important}
 html.ow-studio-ep07 body.ow-studio-islandwalk #islandWalkStatus{display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
 html.ow-studio-ep07 body.ow-studio-islandwalk #islandWalkPanel .islandWalkPad{display:flex!important;width:142px!important;margin-top:5px!important}
 html.ow-studio-ep07 body.ow-studio-islandwalk #islandWalkPanel .islandWalkPad button{min-width:44px!important;min-height:44px!important}

 html.ow-studio-ep07 #toast.hide{display:none!important}
 html.ow-studio-ep07 #toast:not(.hide){display:block!important;left:10px!important;bottom:12px!important;max-width:min(75vw,440px)!important}
 html.ow-studio-ep07 body.ow-studio-gameplay .hud{display:block!important;top:72px!important;left:10px!important;right:auto!important;width:128px!important;min-width:0!important;padding:6px 8px!important;background:#12221fe0!important;border-radius:6px!important;box-shadow:none!important}
 html.ow-studio-ep07 body.ow-studio-gameplay .hud #phase{display:none!important}
 html.ow-studio-ep07 body.ow-studio-gameplay .hud .clock{font-size:21px!important;margin:0!important}
 html.ow-studio-ep07 body.ow-studio-gameplay .hud .slots{margin:4px 0!important;gap:3px!important}
 html.ow-studio-ep07 body.ow-studio-gameplay .hud .slots span{width:15px!important;height:15px!important;font-size:9px!important}
 html.ow-studio-ep07 body.ow-studio-gameplay #boarded{font-size:9px!important}
 html.ow-studio-ep07 body.ow-studio-gameplay #toast:not(.hide),html.ow-studio-ep07 body.ow-studio-controls-open #toast:not(.hide){display:block!important;left:10px!important;bottom:12px!important;max-width:min(75vw,440px)!important}
 html.ow-studio-ep07 body.clean .hud,html.ow-studio-ep07 body.clean #toast{display:none!important}
 html.ow-studio-ep07 body:not(.ow-studio-controls-open) #scenePanel,html.ow-studio-ep07 body:not(.ow-studio-controls-open) #drawerBackdrop{display:none!important}
 html.ow-studio-ep07 body.ow-studio-controls-open #scenePanel{display:block!important;top:12px!important;bottom:12px!important;left:auto!important;right:var(--ow-studio-edge,12px)!important;width:min(340px,calc(100vw - var(--ow-studio-edge,12px) - 12px))!important;max-width:calc(100vw - 24px)!important}
 html.ow-studio-ep07 #scenePanel .panel-head{display:none!important}
 html.ow-studio-ep07 #scenePanel .tabs{border-radius:9px 9px 0 0}
 html.ow-studio-ep07 #scenePanel #collapse{display:block!important}
 html.ow-studio-ep07 body.ow-studio-controls-open .hud{opacity:.84}
 @media(max-width:820px){
  html.ow-studio-ep07 body.ow-studio-controls-open #scenePanel{top:58px!important;bottom:8px!important;right:var(--ow-studio-edge,8px)!important;left:auto!important;width:min(335px,calc(100vw - var(--ow-studio-edge,8px) - 8px))!important;max-width:calc(100vw - 16px)!important}
  html.ow-studio-ep07 body.ow-studio-controls-open:not(.ow-studio-gameplay) #drawerBackdrop{display:block!important}
  html.ow-studio-ep07 body.ow-studio-gameplay .hud{top:58px!important;left:8px!important}
 }
 @media(max-height:560px){html.ow-studio-ep07 body.ow-studio-islandwalk #islandWalkPanel{bottom:clamp(104px,26vh,150px)!important;left:12px!important;max-width:min(260px,calc(100vw - 80px))!important}}`;
 const options={
  look:{tab:'tabLook',target:'lookPanel'},camera:{tab:'tabLook',target:'lookPanel'},
  rule:{tab:'tabRule',target:'gamePanel'},rules:{tab:'tabRule',target:'gamePanel'},
  timeline:{tab:'tabRule',target:'timeline'},walk:{tab:'tabRule',target:'walk'},
  play:{tab:'tabRule',target:'walk'},route:{tab:'tabLook',target:'route'},
  paths:{tab:'tabLook',target:'route'},quality:{tab:'tabLook',target:'quality'},
  inspect:{tab:'tabLook',target:'route'}
 };
 function localInstall(w,d,notify){
  if(!w||!d?.body||!REQUIRED.every(id=>d.getElementById(id)))return null;
  // Avoid duplicate observer/installation when parent controller attaches repeatedly.
  if(w.__OWStudioEp07Native){w.__OWStudioEp07Native.setNotifier(notify);return w.__OWStudioEp07Native;}
  const body=d.body,html=d.documentElement,el=id=>d.getElementById(id);
  let notifier=notify,forced=null,cat='look',disposed=false,last='',obs=[];
  const style=d.getElementById(STYLE_ID)||d.createElement('style');style.id=STYLE_ID;style.textContent=CSS;if(!style.parentNode)d.head.append(style);
  html.classList.add('ow-studio-ep07');
  const nativeOpen=()=>!body.classList.contains('collapsed')&&(w.innerWidth>720||body.classList.contains('panelOpen'));
  function autoPlaying(){
    return !!w.ep07?.walk?.active||!!w.ep07?.islandWalk?.active||!!(el('walkControls')&&!el('walkControls').classList.contains('hide'))||(w.ep07?.sessionKind?.()!=='director'&&/^Ⅱ/.test(el('play')?.textContent?.trim()||''));
  }
  function setClass(key,on){if(body.classList.contains(key)!==!!on)body.classList.toggle(key,!!on);}
  function state(){return {kind:'ep07',available:true,open:nativeOpen(),gameplay:forced===null?autoPlaying():!!forced,category:cat};}
  function sync(){
    if(disposed)return;
    let v=state();setClass('ow-studio-controls-open',v.open);setClass('ow-studio-gameplay',v.gameplay);setClass('ow-studio-islandwalk',!!w.ep07?.islandWalk?.active);
    const s=JSON.stringify(v);if(s!==last){last=s;try{notifier?.(v)}catch(e){}}
  }
  function scrollToTarget(q){
    if(!q||!el(q.target))return;
    const node=el(q.target),panel=el('scenePanel');
    if(q.target==='lookPanel'||q.target==='gamePanel'){if(panel)panel.scrollTop=0;}
    else node.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  function open(category='look'){
    cat=options[category]?category:'look';
    if(!nativeOpen())el('unfold').click();
    let q=options[cat];el(q.tab)?.click();
    sync();w.requestAnimationFrame(()=>{scrollToTarget(q);sync();});return state();
  }
  function close(){
    if(nativeOpen())el('collapse').click();
    // A collapse from an old mobile body state must remain a native collapsed state.
    sync();return state();
  }
  function gameplay(value=null){forced=value===null?null:!!value;sync();return state();}
  function clean(){if(nativeOpen())el('collapse').click();sync();}
  function setNotifier(fn){notifier=fn;last='';sync();}
  let watch=new w.MutationObserver(sync);
  watch.observe(body,{attributes:true,attributeFilter:['class']});obs.push(watch);
  for(let node of [el('walkControls'),el('play')].filter(Boolean)){
    let x=new w.MutationObserver(sync);x.observe(node,{attributes:true,attributeFilter:['class'],childList:true,subtree:true,characterData:true});obs.push(x);
  }
  w.addEventListener('resize',sync);
  const api={open,close,state,gameplay,clean,setNotifier,detach(){disposed=true;obs.forEach(x=>x.disconnect());w.removeEventListener('resize',sync);html.classList.remove('ow-studio-ep07');body.classList.remove('ow-studio-gameplay','ow-studio-controls-open','ow-studio-islandwalk');style.remove();delete w.__OWStudioEp07Native;}};
  w.__OWStudioEp07Native=api;
  // Close any inherited native open state exactly once at initial embed.
  clean();return api;
 }
 let frame=null,kind=null,native=null,generation=0,detachers=[],pending=null;
 function emit(value){try{root.dispatchEvent(new CustomEvent(EVENT,{detail:value}))}catch(e){}}
 function empty(reason='not_attached'){return {kind,available:false,open:false,gameplay:false,category:pending||'look',reason};}
 function clearWatch(){for(let fn of detachers.splice(0))try{fn()}catch(e){}}
 function scan(){
   if(!frame||kind!=='ep07')return null;
   const token=generation;
   clearWatch();
   let seen=new Set(),blocked=false;
   function later(){if(token===generation)scan();}
   function visit(f,level=0){
     if(!f||seen.has(f)||level>4)return null;seen.add(f);
     f.addEventListener('load',later,{once:true});detachers.push(()=>f.removeEventListener('load',later));
     let d,w;try{w=f.contentWindow;d=f.contentDocument||w?.document;}catch(e){blocked=true;return null}
     if(!d)return null;
     if(REQUIRED.every(id=>d.getElementById(id))){return localInstall(w,d,emit);}
     try{
       const ms=new MutationObserver(()=>{if(token!==generation)return;if(REQUIRED.every(id=>d.getElementById(id))||Array.from(d.querySelectorAll('iframe')).some(x=>!seen.has(x)))later()});
       if(d.documentElement){ms.observe(d.documentElement,{childList:true,subtree:true});detachers.push(()=>ms.disconnect())}
     }catch(e){}
     for(let child of d.querySelectorAll('iframe')){let a=visit(child,level+1);if(a)return a;}
     return null;
   }
   let a=visit(frame);
   if(a){native=a;if(pending){let p=pending;pending=null;native.open(p);}return a;}
   native=null;emit(empty(blocked?'cross_origin':'loading'));return null;
 }
 function attach(target,which='ep07'){
   if(which!=='ep07'||!target){detach();kind=which||null;return empty('unsupported')}
   if(frame===target&&kind===which&&native)return native.state();
   if(frame!==target||kind!==which){detach();frame=target;kind=which;generation++;}
   return scan()?.state()||empty('loading');
 }
 function detach(){generation++;clearWatch();if(native)try{native.detach()}catch(e){}native=null;frame=null;kind=null;pending=null;return empty()}
 function open(cat='look'){if(!native)scan();if(!native){pending=cat;return empty('loading')}return native.open(cat);}
 function close(){pending=null;if(!native)scan();return native?.close()||empty('loading');}
 function state(){return native?.state()||empty(frame?'loading':'not_attached');}
 root.OWStudioMode={attach,detach,open,close,toggle(cat='look'){return state().open?close():open(cat)},state,setGameplay(on=null){return native?.gameplay(on)||empty('loading')},version:1};
})(window);
