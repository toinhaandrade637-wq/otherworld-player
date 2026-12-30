/* Unified scene/asset portal. Existing scenes remain independent HTML pages.
   One active scene. An idle EP07 director view can sleep briefly on a short detour.
   No network dependency, external embed, asset rewriting or hidden preloads. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const catalogSource = window.SCENE_CATALOG;
  const rows = Array.isArray(catalogSource) ? catalogSource : (catalogSource?.scenes || []);
  const catalog = new Map(rows.filter(r => r && typeof r.id === 'string').map(r => [r.id.toLowerCase(), r]));
  const navSelector = '[data-scene]';
  const actionSelector = '[data-portal-action]';
  const baseTitle = document.title;
  let host, empty, stage, activeFrame = null, current = null, phase = 'overview';
  let generation = 0, timeout = null, launchTimer = null, fakeFullscreen = false, lastFocus = null, mounted = false;
  const handlers = [];
  const validID = /^[a-z0-9][a-z0-9-]{0,39}$/;

  function listener(target, type, fn, options) {
    target.addEventListener(type, fn, options);
    handlers.push([target, type, fn, options]);
  }
  function display(el, visible) {
    if (!el) return;
    el.hidden = !visible;
  }
  function status(message, kind = 'idle') {
    phase = kind;
    const el = $('portal-status');
    if (el) { el.textContent = message; el.dataset.state = kind; }
    if (host) host.setAttribute('aria-busy', kind === 'loading' ? 'true' : 'false');
  }
  function title(text) {
    if ($('portal-title')) $('portal-title').textContent = text;
    document.title = text === '制作总览' ? baseTitle : text + ' · ' + baseTitle;
  }
  function emptyCopy(heading, description) {
    const h = $('portal-empty-title'), p = $('portal-empty-text');
    if (h) h.textContent = heading;
    if (p) p.textContent = description;
  }
  function localURL(row) {
    // Catalog is intentionally permitted to point only at same-project relative pages.
    let raw = row?.src ?? row?.url ?? row?.path;
    if (typeof raw !== 'string' || !raw.trim()) return null;
    raw = raw.trim();
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith('/') || raw.startsWith('\\') || raw.includes('\\') || /(?:^|\/)\.\.(?:\/|$)/.test(raw)) return null;
    try {
      const base = new URL('.', window.location.href), url = new URL(raw, base);
      if (url.protocol !== base.protocol || url.origin !== base.origin || !url.pathname.startsWith(base.pathname) || !/\.html?$/i.test(url.pathname)) return null;
      // Only explicitly supported EP01 diagnostics and comparison candidates.
      // No arbitrary query propagation; paired gait/terrain must be exact.
      if (row.id === 'ep01') {
        const query = new URLSearchParams(window.location.search);
        const exact = (name, value) => {
          const values = query.getAll(name);
          return values.length === 1 && values[0] === value;
        };
        // Preserve the existing renderProbe contract and its default behavior.
        if (query.get('renderProbe') === '1') url.searchParams.set('renderProbe', '1');
        if (exact('chairCane', 'weave')) url.searchParams.set('chairCane', 'weave');
        if (exact('eggFinish', 'satin')) url.searchParams.set('eggFinish', 'satin');
        if (exact('catGait', 'route') && exact('catTerrain', 'rearClear')) {
          url.searchParams.set('catGait', 'route');
          url.searchParams.set('catTerrain', 'rearClear');
        }
        if (exact('doorSamples', 'metric')) url.searchParams.set('doorSamples', 'metric');
        if (exact('deskWood', 'widegrain')) url.searchParams.set('deskWood', 'widegrain');
        if (exact('catGait', 'settle') && query.getAll('catTerrain').length === 0) url.searchParams.set('catGait', 'settle');
        if (exact('doorDepth', 'layered')) url.searchParams.set('doorDepth', 'layered');
        if (exact('eggFinish', 'legacy')) url.searchParams.set('eggFinish', 'legacy');
        if (exact('deskWood', 'legacy')) url.searchParams.set('deskWood', 'legacy');
        if (exact('catGait', 'continuous') && query.getAll('catTerrain').length === 0) url.searchParams.set('catGait', 'continuous');
        if (exact('eggSeat', 'joined')) url.searchParams.set('eggSeat', 'joined');
      }
      return url;
    } catch (_) { return null; }
  }
  function entryURL(row) {
    // A planned entry never silently opens a placeholder. Preview entries are
    // allowed only when they point to an explicit, testable scene page.
    if (!row || !['ready','available','complete','released','preview'].includes(String(row.status).toLowerCase())) return null;
    return localURL(row);
  }
  function getID() {
    let hash = window.location.hash.slice(1);
    if (!hash) return null;
    try { hash = decodeURIComponent(hash).toLowerCase(); }
    catch (_) { return '!invalid'; }
    if (hash === 'home' || hash === 'overview') return null;
    if (hash === 'd8') { window.history.replaceState(null, '', '#props'); return 'props'; }
    return validID.test(hash) ? hash : '!invalid';
  }
  function clearTimer() { if (timeout !== null) clearTimeout(timeout); timeout = null; }
  let resting=null,expiry=null;
  function releaseResting(){
    clearTimeout(expiry);expiry=null;
    if(resting){resting.remove();resting=null;}
  }
  function tryRest(old){
    if(old.dataset.worldId!=='ep07'||(navigator.deviceMemory||4)<4)return false;
    try{
      if(!old.contentWindow.ep07?.studio48?.sleep())return false;
      releaseResting();resting=old;delete old.dataset.portalFrame;
      old.inert=true;old.setAttribute('aria-hidden','true');
      Object.assign(old.style,{position:'absolute',visibility:'hidden',pointerEvents:'none'});
      expiry=setTimeout(releaseResting,90000);
      return true;
    }catch{return false}
  }
  function resumeIsland(url){
    const f=resting;if(!f)return false;
    if(f.dataset.targetSrc===url.href&&f.isConnected)try{
      if(f.contentWindow.ep07.studio48.wake()){
        clearTimeout(expiry);expiry=null;resting=null;activeFrame=f;
        f.inert=false;f.removeAttribute('aria-hidden');f.dataset.portalFrame='true';
        Object.assign(f.style,{position:'',visibility:'',pointerEvents:''});
        display(empty,false);status('已恢复勘景','page-open');return true;
      }
    }catch{}
    releaseResting();return false;
  }
  function discardFrame(allowRest=false) {
    generation++;
    clearTimer();
    if(launchTimer!==null)clearTimeout(launchTimer);launchTimer=null;
    const old = activeFrame;
    activeFrame = null;
    if(!allowRest)releaseResting();
    if(old&&!(allowRest&&tryRest(old))){
      // Close EP00's GPU context before the next viewer creates one.
      if(old.dataset.worldId==='ep05'){try{old.contentWindow?.EP05?.dispose()}catch{}}
      if(old.dataset.worldId==='ep06'){try{old.contentWindow?.dispatchEvent(new Event('ep06:dispose'))}catch{}}
      if(old.dataset.worldId==='ep00'){
        try{old.contentWindow?.dispatchEvent(new Event('ep00:dispose'))}catch{}
      }
      old.remove();
    }
    // Guard against a previously injected or leftover portal-owned frame only.
    host?.querySelectorAll('iframe[data-portal-frame]').forEach(f => f.remove());
  }
  function updateActions() {
    const row = current && catalog.get(current), url = entryURL(row);
    document.querySelectorAll(actionSelector).forEach(el => {
      const action = el.dataset.portalAction;
      if (!['reload','fullscreen','open','close'].includes(action)) return;
      const enabled = action === 'close' ? !!current : !!url;
      if ('disabled' in el) el.disabled = !enabled;
      el.setAttribute('aria-disabled', String(!enabled));
      if (action === 'open' && el.tagName === 'A') {
        if (url) { el.href = url.href; el.target = '_blank'; el.rel = 'noopener noreferrer'; el.removeAttribute('tabindex'); }
        else { el.removeAttribute('href'); el.setAttribute('tabindex', '-1'); }
      }
    });
    updateFullscreenUI();
  }
  function updateNav() {
    document.querySelectorAll(navSelector).forEach(el => {
      const navID = el.dataset.scene?.toLowerCase();
      const isActive = navID === current || (!current && ['home', 'overview'].includes(navID));
      el.classList.toggle('is-active', isActive);
      if (isActive) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
      if (el.tagName === 'A' && el.dataset.scene && !el.hasAttribute('href')) el.href = '#' + encodeURIComponent(el.dataset.scene);
    });
  }
  function openFrame(row, url, force) {
    const light=row.id==='props'||row.id==='ep07';
    // Never retain a second WebGL world alongside the three connected EP00 spaces.
    discardFrame(!force&&row.id!=='ep06'&&row.id!=='ep00'&&row.id!=='ep05'&&(light||navigator.deviceMemory>=8));
    if(row.id==='ep07'&&resumeIsland(url))return null;
    const token = generation;
    const frame = document.createElement('iframe');
    frame.dataset.worldId=row.id;frame.dataset.portalFrame = 'true';
    frame.dataset.targetSrc = url.href;let started=false;
    frame.title = row.title || row.name || row.id;
    frame.loading = 'eager';
    frame.allowFullscreen = true;
    frame.setAttribute('allow', 'fullscreen');
    frame.setAttribute('referrerpolicy', 'same-origin');
    frame.setAttribute('aria-label', frame.title + ' · 独立三维制作台');
    frame.style.display = 'block';
    frame.style.border = '0';
    frame.style.width = '100%';
    frame.style.height = '100%';
    frame.style.minWidth = '0';
    frame.style.background = 'transparent';
    activeFrame = frame;
    display(empty, false);
    status('载入场景…', 'loading');
    frame.addEventListener('load', () => {
      if (activeFrame !== frame || token !== generation || !started) return;
      try{if(frame.contentWindow?.location.href==='about:blank')return}catch(_){}
      clearTimer();
      // The outer HTML load does not guarantee a nested WebGL context, a large
      // archive decode, or ray-tracing prewarm has completed. No false ready claim.
      status('页面已打开', 'page-open');
    });
    frame.addEventListener('error', () => {
      if (activeFrame !== frame || token !== generation) return;
      clearTimer();
      status('页面打开失败，请重新选择场景。', 'error');
    });
    // Start the heavy document only after the actual poster has decoded and
    // had a rendering opportunity, or a short bounded deadline. Return the
    // gate starter so render() can first dispatch the synchronous scenechange.
    // Generation and activeFrame checks prevent stale promises launching old
    // archives. A scene with no poster starts immediately.
    host.appendChild(frame);
    return function afterPreview(gate){
      const launch=reason=>{
        if(activeFrame!==frame||token!==generation||started)return;
        if(launchTimer!==null)clearTimeout(launchTimer);launchTimer=null;
        started=true;
        const perf=window.OWPortalTiming;
        if(perf&&perf.scene===row.id&&Number.isFinite(perf.sceneStartedAt)){
          perf.iframeLaunch=performance.now()-perf.sceneStartedAt;
          perf.previewGateOutcome=reason;
        }
        frame.src=url.href;
        timeout=setTimeout(()=>{
          if(activeFrame!==frame||token!==generation||phase!=='loading')return;
          status('场景仍在载入，请稍候。','loading');
        },16000);
      };
      if(!gate||typeof gate.then!=='function'){launch('no-preview');return;}
      // Never wait indefinitely for failed requests or suspended RAF in a
      // background tab. This is a timer deadline, not proof of paint.
      launchTimer=setTimeout(()=>launch('preview-deadline'),650);
      Promise.resolve(gate).then(reason=>launch(reason||'preview-opportunity'),()=>launch('preview-error'));
    };
  }
  function render(force = false) {
    if (!mounted) return;
    const id = getID();
    if (!force && id === current) return;
    if(current==='ep07')window.dispatchEvent(new CustomEvent('otherworld:leaving'));
    current = id;
    const row = id && catalog.get(id);
    updateNav();
    document.documentElement.dataset.portalScene = row?.id || 'overview';
    const url = entryURL(row);
    let afterPreview=null;
    if (!url) {
      if (fakeFullscreen || isNativeFullscreen()) void exitFullscreen();
      discardFrame(!force);
      display(empty, true);
      if (!id) {
        title('制作总览');
        emptyCopy('人间乐园 · 制作总览', '请选择已归档的场景或公共道具。每次只加载一个制作台。');
        status('尚未打开场景。', 'overview');
      } else if (!row) {
        title('未找到场景');
        emptyCopy('未找到此场景', '链接可能过期或编号有误。请选择导航中的有效条目。');
        status('未知场景编号，未加载任何页面。', 'not-found');
      } else {
        const name = row.title || row.name || row.id;
        title(name);
        const state = String(row.status).toLowerCase();
        const stateText = row.statusLabel || (state === 'building' ? '制作中' : state === 'preview' ? '预演重构中' : state === 'planned' ? '尚未制作' : '未发布');
        const description = row.description || row.summary || row.note || '';
        emptyCopy(name + ' · ' + stateText, [description, '当前没有可运行的三维场景，不会以替代画面或占位模型冒充成品。'].filter(Boolean).join(' '));
        status('此条目尚无可用模型页面。', 'unavailable');
      }
    } else {
      title(row.title || row.name || row.id);
      afterPreview=openFrame(row, url, force);
    }
    updateActions();
    const detail={id:current,row:row||null,available:!!url,warmResume:!!url&&!afterPreview,previewGate:null};
    window.dispatchEvent(new CustomEvent('otherworld:scenechange',{detail}));
    afterPreview?.(detail.previewGate);
  }
  function navigate(id) {
    if (id === null || id === undefined || id === '' || id === 'home' || id === 'overview') {
      if (window.location.hash !== '#overview') window.location.hash = 'overview';
      else render(true);
      return true;
    }
    id = String(id).toLowerCase();if(id==='d8')id='props';
    if (!validID.test(id)) return false;
    if (getID() !== id) window.location.hash = id; else if (!activeFrame && entryURL(catalog.get(id))) render(true);
    return true;
  }
  function isNativeFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function updateFullscreenUI() {
    const enabled = fakeFullscreen || isNativeFullscreen();
    document.querySelectorAll('[data-portal-action="fullscreen"]').forEach(el => {
      el.setAttribute('aria-pressed', String(enabled));
      el.title = enabled ? '退出全屏' : '全屏查看';
    });
  }
  function ensureFullscreenCSS() {
    if ($('portal-fullscreen-style')) return;
    const style = document.createElement('style');
    style.id = 'portal-fullscreen-style';
    style.textContent = '.portal-immersive-stage{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;height:100dvh!important;max-width:none!important;max-height:none!important;z-index:2147480000!important;background:#101918!important;margin:0!important;box-sizing:border-box!important} .portal-immersive-stage iframe[data-portal-frame]{min-height:0!important} .portal-immersive-exit{position:absolute;z-index:2147480001;right:max(.6rem,env(safe-area-inset-right));top:max(.6rem,env(safe-area-inset-top));padding:.6rem .85rem;color:#fff;background:#263b35;border:1px solid #a9bdb4;border-radius:.3rem;font:inherit} body.portal-immersive{overflow:hidden!important}';
    document.head.appendChild(style);
  }
  function enterFakeFullscreen() {
    ensureFullscreenCSS(); fakeFullscreen = true; lastFocus = document.activeElement;
    stage.classList.add('portal-immersive-stage'); document.body.classList.add('portal-immersive');
    // Necessary if the original action lives outside the focused fullscreen stage.
    const b = document.createElement('button'); b.id = 'portal-immersive-exit'; b.className = 'portal-immersive-exit'; b.type = 'button'; b.textContent = '退出全屏'; b.addEventListener('click', exitFullscreen); stage.appendChild(b); b.focus();
    updateFullscreenUI();
  }
  async function exitFullscreen() {
    if (fakeFullscreen) {
      fakeFullscreen = false; stage.classList.remove('portal-immersive-stage'); document.body.classList.remove('portal-immersive'); $('portal-immersive-exit')?.remove(); lastFocus?.focus?.(); lastFocus = null;
    }
    if (isNativeFullscreen()) {
      try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (_) {}
    }
    updateFullscreenUI();
  }
  async function toggleFullscreen() {
    if (!activeFrame) return false;
    if (fakeFullscreen || isNativeFullscreen()) { await exitFullscreen(); return true; }
    const request = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (request) {
      try { await request.call(stage); updateFullscreenUI(); return true; } catch (_) {}
    }
    enterFakeFullscreen(); return true;
  }
  function reload() {
    const row = current && catalog.get(current);
    if (!entryURL(row)) return false;
    render(true); return true;
  }
  function close() {
    if (fakeFullscreen || isNativeFullscreen()) void exitFullscreen();
    navigate(null); return true;
  }
  function onClick(event) {
    if (event.defaultPrevented || event.button !== 0) return;
    const nav = event.target.closest?.(navSelector);
    if (nav) {
      // Preserve native modified-click/new-tab behavior for real anchor links.
      if (nav.tagName === 'A' && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
      event.preventDefault(); navigate(nav.dataset.scene); return;
    }
    const control = event.target.closest?.(actionSelector);
    if (!control || control.getAttribute('aria-disabled') === 'true' || control.disabled) return;
    switch (control.dataset.portalAction) {
      case 'reload': event.preventDefault(); reload(); break;
      case 'fullscreen': event.preventDefault(); void toggleFullscreen(); break;
      case 'close': event.preventDefault(); close(); break;
      case 'open': {
        const url = entryURL(current && catalog.get(current)); if (!url) { event.preventDefault(); return; }
        if (control.tagName !== 'A') { event.preventDefault(); const a = document.createElement('a'); a.href = url.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.click(); }
        break;
      }
    }
  }
  function mount() {
    if (mounted) return;
    host = $('portal-view'); empty = $('portal-empty'); stage = $('portal-stage') || host;
    if (!host) { console.error('制作台入口缺少 #portal-view'); return; }
    mounted = true;
    if ($('portal-status')) { $('portal-status').setAttribute('role', 'status'); $('portal-status').setAttribute('aria-live', 'polite'); }
    listener(document, 'click', onClick);
    listener(window, 'hashchange', () => render());
    listener(window, 'popstate', () => render());
    listener(window,'otherworld:studiochange',e=>{if(e.detail?.ready&&e.detail?.scene===current&&phase!=='ready'){clearTimer();status('实时三维已就绪','ready')}});
    listener(document, 'fullscreenchange', updateFullscreenUI);
    listener(document, 'webkitfullscreenchange', updateFullscreenUI);
    listener(document, 'keydown', e => { if (fakeFullscreen && e.key === 'Escape') { e.preventDefault(); void exitFullscreen(); } });
    // Bare URLs open the chooser. Scene links still launch directly.
    render(true);
  }
  window.OtherworldPortal = {
    navigate, reload, close, toggleFullscreen,
    getState: () => ({ id: current, phase, frameCount: host?.querySelectorAll('iframe[data-portal-frame]').length || 0, src: activeFrame?.dataset.targetSrc || activeFrame?.getAttribute('src') || null, fullscreen: fakeFullscreen || isNativeFullscreen() }),
    destroy() { discardFrame(); for (const [target, type, fn, options] of handlers.splice(0)) target.removeEventListener(type, fn, options); void exitFullscreen(); mounted = false; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
})();
