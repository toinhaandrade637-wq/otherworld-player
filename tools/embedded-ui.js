/* Portal-only presentation adapter. Verified source archives remain byte-for-byte unchanged.
 * Injected into runtime Blob, not into stored source. Native controls/actions remain intact.
 */
(function(){
 const keys={b483a89cca3033:'ep02','7c3bfb938075c5':'props','068d70ff9a8275':'d8'};
 const shared=`
 #ow-panel-toggle{position:fixed;bottom:12px;right:12px;z-index:7;display:flex;align-items:center;gap:7px;border:1px solid #d9e0d440;background:#192b32e8;color:#f0f3ef;border-radius:8px;font:600 12px/1.3 system-ui,sans-serif;min-height:40px;padding:8px 12px;cursor:pointer;white-space:nowrap;box-shadow:0 4px 15px #0003;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
 #ow-panel-toggle:focus-visible{outline:2px solid #e9c180;outline-offset:2px}
 #ow-panel-toggle svg{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:1.5;stroke-linecap:round}
 body.pure #ow-panel-toggle,body.hide #ow-panel-toggle{display:none}
 @media(max-width:770px){#ow-panel-toggle{min-height:44px}}
 `;
 const css={
 ep02:`
 .ow-embedded #brand{display:none!important}
 .ow-embedded #ow-panel-toggle{top:12px;bottom:auto;left:12px;right:auto;z-index:7}
 .ow-embedded #top{top:12px;justify-content:flex-end;left:12px;right:12px}
 .ow-embedded #top nav{top:0}
 .ow-embedded #topRight #hideBtn{display:inline-flex}
 .ow-embedded:has(#loading:not([hidden])) #ow-panel-toggle,.ow-embedded:has(#album:not([hidden])) #ow-panel-toggle{display:none}
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #stageTools,
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #faceTools,
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #compass,
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #stageHead,
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #topRight,
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #stripActions,
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #quicks,
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #reels{display:none!important}
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #lookBar{display:flex!important;align-items:end;justify-content:space-between;gap:8px;bottom:12px;left:14px;right:14px}
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #labelStrip{min-width:0;max-width:calc(100% - 125px)}
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #viewName{font-size:clamp(17px,2.2vw,26px);max-width:none}
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #cardNav{display:flex;flex:none;align-items:center;justify-content:end}
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #hud{background:linear-gradient(to bottom,#071a2550,transparent 15%,transparent 88%,#071a2570)}
 @media(max-width:770px){
 .ow-embedded #top nav{left:50%;transform:translateX(-50%);top:55px}
 .ow-embedded #top nav button{min-width:0;padding:8px 13px}
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #top nav{top:0;left:auto;right:0;transform:none}
 .ow-embedded.ow-compact[data-mode=look]:not(.walk):not(.inspect):not(.touring) #top nav button{padding:8px 9px;font-size:11px}
 .ow-embedded #ow-panel-toggle{top:12px;left:10px}
 .ow-embedded #drawer{z-index:8}
 }
 `,
 props:`
 .ow-embedded.ow-compact:not(.pure){overflow:hidden!important}
 .ow-embedded.ow-compact:not(.pure) .layout{height:100dvh!important;min-height:0!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:48px minmax(0,1fr)!important;grid-template-areas:"tabs" "stage"!important}
 .ow-embedded.ow-compact:not(.pure) .layout>header,
 .ow-embedded.ow-compact:not(.pure) .panel,
 .ow-embedded.ow-compact:not(.pure) .viewBtns,
 .ow-embedded.ow-compact:not(.pure) .bottom{display:none!important}
 .ow-embedded.ow-compact:not(.pure) #tabs{padding-right:90px;overflow-x:auto;scrollbar-width:thin;touch-action:pan-x}
 .ow-embedded.ow-compact:not(.pure) #tabs>*{flex:none}
 .ow-embedded.ow-compact:not(.pure) #ow-panel-toggle{top:4px;bottom:auto;right:8px}
 .ow-embedded.ow-compact:not(.pure) .overlay{left:16px;top:14px;max-width:75%}
 @media(max-width:760px){.ow-embedded.ow-compact:not(.pure) .layout{grid-template-rows:51px minmax(0,1fr)!important}}
 `,
 d8:`
 .ow-embedded.ow-compact:not(.pure){overflow:hidden!important}
 .ow-embedded.ow-compact:not(.pure) .layout{height:100dvh!important;min-height:0!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important;grid-template-areas:"stage"!important}
 .ow-embedded.ow-compact:not(.pure) .layout>header,
 .ow-embedded.ow-compact:not(.pure) .panel,
 .ow-embedded.ow-compact:not(.pure) .stageBtns{display:none!important}
 .ow-embedded.ow-compact:not(.pure) #ow-panel-toggle{top:12px;bottom:auto;right:12px}
 .ow-embedded.ow-compact:not(.pure) .corner{left:16px;top:14px;max-width:calc(100% - 125px)}
 `
 };
 function install(kind){
  if(window.parent===window || !document.body || document.getElementById('ow-panel-toggle')) return;
  const body=document.body;
  body.classList.add('ow-embedded','ow-compact');body.dataset.owEmbedded=kind;
  const b=document.createElement('button');b.id='ow-panel-toggle';b.type='button';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16M18 8h.5M18 12h.5M18 16h.5"/></svg><span></span>';
  const span=b.querySelector('span');
  function set(open){body.classList.toggle('ow-compact',!open);b.setAttribute('aria-expanded',String(open));span.textContent=open?'收起工具':'工具';b.title=open?'收起工具，让画面展开':'展开全部原始场景工具';requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))}
  b.addEventListener('click',()=>set(body.classList.contains('ow-compact')));
  body.append(b);set(false);
  // Entering scripted/walk mode reveals all native controls automatically. Never hide gameplay or measurement widgets.
  if(kind==='ep02'){
   const watch=new MutationObserver(()=>{if(body.dataset.mode!=='look'||['walk','inspect','touring'].some(c=>body.classList.contains(c)))if(body.classList.contains('ow-compact'))set(true)});
   watch.observe(body,{attributes:true,attributeFilter:['class','data-mode']});
  }
 }
 window.OWEmbeddedUI={markup(info){const kind=keys[info?.key];return kind?'<style>'+shared+css[kind]+'</style><script>('+install.toString()+')('+JSON.stringify(kind)+');<\/script>':'';}};
})();
