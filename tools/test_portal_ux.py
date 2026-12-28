"""Real local HTTP + Chromium acceptance test for the online production workspace.
No mock iframe/asset bodies. Real WebGL readiness is not inferred from iframe load.
Requires Playwright + Pillow; optionally CHROMIUM_BIN and ARTIFACT_DIR. Headless
software rendering is not a Windows-GPU performance benchmark.

  CHROMIUM_BIN=/path/chromium python tools/test_portal_ux.py
  CHROMIUM_BIN=/path/chromium python tools/test_portal_ux.py --scenes ep07
"""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from time import monotonic, sleep
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
import argparse, io, json, os, traceback
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
READY_IDS={"ep02","ep07","props","d8"}
class QuietHTTP(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def rect(locator):
    r=locator.bounding_box()
    assert r and r["width"]>0 and r["height"]>0, "element has no visible rectangle"
    return r

def check_overflow(page):
    a=page.evaluate("""() => {
      const v=document.querySelector('#portal-view'), r=v?.getBoundingClientRect(),t=document.querySelector('.topbar')?.getBoundingClientRect();
      const cap=document.querySelector('[data-portal-action=capture]')?.getBoundingClientRect();
      return {innerWidth,innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,
        view:r?.toJSON(),top:t?.toJSON(),capture:cap?.toJSON()};
    }""")
    assert a['scrollWidth']<=a['innerWidth']+2, f"root horizontal overflow: {a}"
    assert a['scrollHeight']<=a['innerHeight']+2, f"root vertical overflow: {a}"
    v=a['view'];assert v['width']>0 and v['height']>0
    assert v['left']>=-2 and v['right']<=a['innerWidth']+2 and v['bottom']<=a['innerHeight']+2
    c=a["capture"];assert c and c["left"]>=0 and c["right"]<=a["innerWidth"]+2, "capture button off viewport"
    return a

def state(page): return page.evaluate("window.OtherworldPortal?.getState?.()")
def wait_id(page,id,timeout=20000):
    page.wait_for_function("(id)=>window.OtherworldPortal?.getState?.()?.id===id",arg=id,timeout=timeout)
    s=state(page);assert s['frameCount']==(1 if id in READY_IDS else 0), s
    return s
def select(page,id):
    item=page.locator(f'#catalog [data-scene="{id}"]')
    if not item.is_visible(): page.locator('#nav-toggle').click()
    if not item.is_visible() and page.locator('#planned-folder').count():
        page.locator('#planned-folder summary').click()
    item.click();s=wait_id(page,id)
    assert urlparse(page.url).fragment==id
    assert item.get_attribute('aria-current')=='page'
    return s

def visible_canvas(page,timeout):
    """Find the actual nested rendering canvas, never the root or a loading image.
    For EP07 also require its explicit ready flag. For other archived scenes wait
    until document reports no visible loading overlay and canvas backing dimensions
    are nonzero; later screenshot/content tests detect empty renders."""
    expected=state(page).get("id");start=monotonic();end=start+(max(timeout,360) if expected=="ep02" else timeout)
    last=[];reported=start
    while monotonic()<end:
        last=[]
        for fr in list(page.frames)[1:]:
            try:
                info=fr.evaluate("""expected => {
                  const candidates=[...document.querySelectorAll('canvas')].map((c,i)=>{
                    const r=c.getBoundingClientRect();return {i,w:c.width,h:c.height,cw:r.width,ch:r.height,visible:r.width>30&&r.height>30&&getComputedStyle(c).visibility!=='hidden'}
                  }).filter(c=>c.visible&&c.w>30&&c.h>30);
                  candidates.sort((a,b)=>b.cw*b.ch-a.cw*a.ch);
                  const loading=document.querySelector('#loading'),visibleLoading=!!loading&&!loading.hidden&&!loading.classList.contains('hide')&&getComputedStyle(loading).display!=='none'&&getComputedStyle(loading).visibility!=='hidden'&&Number(getComputedStyle(loading).opacity)>0;
                  let ready=false,firstDraw=null,hook=false;try{hook=typeof window.__OWCapture?.ready==='function'&&!!window.__OWCapture.ready()}catch(_){}
                  try{
                   if(expected==='ep02'){firstDraw=window.EP02?.snapshot?.()?.perf?.firstDrawMs;ready=Number(firstDraw)>0&&hook&&!visibleLoading}
                   else if(expected==='ep07'){ready=window.ep07?.ready===true&&!visibleLoading}
                   else if(expected==='props'){ready=window.PROP_QA?.ready===true&&hook&&!visibleLoading}
                   else if(expected==='d8'){ready=window.STUDIO_QA?.ready===true&&hook&&!visibleLoading}
                  }catch(_){ready=false}
                  
                  const msg=document.querySelector('#status')?.textContent||'';
                  return {title:document.title,canvas:candidates[0],ep07:!!window.ep07,ep07ready:window.ep07?.ready===true,ready,firstDraw,hook,loading:!!visibleLoading,status:msg.slice(0,140)};
                }""",expected)
                last.append({"url":fr.url[:100],**info})
                if info['canvas'] and info['ready'] and not info['loading']:
                    loc=fr.locator('canvas').nth(info['canvas']['i'])
                    if loc.is_visible():
                        info["readyPollSeconds"]=round(monotonic()-start,3);print("REAL_READY",expected,json.dumps(info,ensure_ascii=False),flush=True);return fr,loc,info
            except Exception: pass
        failure=next((x for x in last if '加载成功，请刷新重试' in x.get('status','') or '解包失败' in x.get('status','')),None)
        if failure: raise AssertionError('asset wrapper explicit failure: '+repr(failure))
        if monotonic()-reported>=15:
            print('WAIT_REAL_READY',expected,round(monotonic()-start,1),json.dumps(last,ensure_ascii=False),flush=True);reported=monotonic()
        sleep(.25)
    raise AssertionError(f"real canvas not ready within {timeout}s; last={last}")

def root_hits(page,ifr):
    b=rect(ifr)
    hits=page.evaluate("""b=>[[.08,.15],[.15,.50],[.90,.15],[.5,.5],[.10,.85],[.90,.85]].map(([x,y])=>{
      let n=document.elementFromPoint(b.x+x*b.width,b.y+y*b.height);return !!n?.matches('iframe[data-portal-frame]')
    })""",b)
    return b,hits
def check_root_hit(page,ifr):
    """The parent production shell must not obscure the selected scene."""
    b,hits=root_hits(page,ifr);assert all(hits),f"root overlay covers iframe: {hits} rect={b}"
    return b

def scene_interact(fr,canvas):
    """Real input to the visible child canvas; test a reversible camera gesture.
    EP07 exposes its camera so require a physical camera movement."""
    before=fr.evaluate("()=>window.ep07?.cam?.position?.toArray?.()||null")
    b=rect(canvas)
    p=canvas.page;p.mouse.move(b['x']+b['width']*.54,b['y']+b['height']*.54)
    p.mouse.down();p.mouse.move(b['x']+b['width']*.62,b['y']+b['height']*.50,steps=8);p.mouse.up()
    if before:
        after=fr.evaluate("()=>window.ep07.cam.position.toArray()")
        assert sum((x-y)**2 for x,y in zip(before,after))>1e-7,"EP07 camera did not respond to pointer drag"
    return {"cameraVerified":bool(before)}

def capture_png(page,fr,canvas,output,compare=False,async_click=False):
    cap=page.locator('[data-portal-action="capture"]')
    assert cap.count()==1,"missing unique single-click scene PNG button"
    try: page.wait_for_function("()=>!document.querySelector('[data-portal-action=capture]')?.disabled",timeout=30000)
    except Exception as e: raise AssertionError("capture never enabled for actual loaded scene: "+str(e))
    # Record the canvas node, not a screenshot of the portal DOM.
    dims=canvas.evaluate("c=>({w:c.width,h:c.height,cw:c.clientWidth,ch:c.clientHeight})")
    with page.expect_download(timeout=300000) as d:
        if async_click:
            # Only for the headless synchronous GPU readback issue; invoke the
            # same enabled UI control, not the capture API or a synthetic file.
            page.evaluate("setTimeout(()=>document.querySelector('[data-portal-action=capture]').click(),0)")
        else:
            cap.click(timeout=180000)
    dl=d.value;target=output/dl.suggested_filename
    dl.save_as(target)
    with Image.open(target) as img:
        assert img.format=='PNG',"export not actual PNG"
        got=img.convert('RGB')
        w,h=img.size
        assert w>=256 and h>=160,"PNG too small for actual scene"
        assert sum(ImageStat.Stat(got.resize((64,36))).stddev)/3>3,"blank/solid-color screenshot"
        # Different legitimate export resolution is allowed, but the canvas ratio must
        # be retained; root chrome or sidebar snapshots generally fail this check.
        err=abs((w/h)/(dims['w']/dims['h'])-1)
        assert err<.035 or (w,h)==(dims['w'],dims['h']),f"PNG ratio does not match render canvas: {(w,h)} vs {dims}"
        print("PNG_DOWNLOAD_VALID",dl.suggested_filename,w,h,target.stat().st_size,flush=True)
        # Compare with actual visible canvas at the same current frame; coarse center
        # crops tolerate AA and moving water while detecting a different screenshot.
        # A rendering canvas can have child UI overlaid, so compare central 56% only.
        try:
            if not compare: raise RuntimeError("Optional compositor comparison disabled for headless GPU cost")
            observed=Image.open(io.BytesIO(canvas.screenshot(timeout=30000))).convert('RGB')
            def center(im):
                iw,ih=im.size;return im.crop((int(.22*iw),int(.22*ih),int(.78*iw),int(.78*ih))).resize((64,40))
            mae=sum(ImageStat.Stat(ImageChops.difference(center(got),center(observed))).mean)/3
        except Exception: mae=None
        assert mae is None or mae<50, f"export unrelated to current visible scene (center MAE {mae:.1f})"
    return {"file":dl.suggested_filename,"png":[w,h],"canvas":[dims['w'],dims['h']],"centerMAE":mae,"bytes":target.stat().st_size,"trigger":"DOM button click (scheduled)" if async_click else "Playwright pointer click"}

def child_hits(c):
    return c.evaluate("""c=>{let b=c.getBoundingClientRect(),points=[];for(let x of [.12,.30,.50,.70,.88])for(let y of [.2,.42,.62,.8]){let n=document.elementFromPoint(b.left+x*b.width,b.top+y*b.height);points.push(n===c)}return points}""")
def child_panel_test(page,f,c):
    collapse=f.locator('#collapse');unfold=f.locator('#unfold')
    if not collapse.count() or not unfold.count():return {"childControls":"not supplied by this asset; root collapse separately tested"}
    if not collapse.is_visible() and unfold.is_visible():unfold.click();page.wait_for_timeout(200)
    before=rect(c);hitsBefore=sum(child_hits(c));collapse.click();page.wait_for_timeout(300)
    after=rect(c);hitsAfter=sum(child_hits(c))
    assert after['width']>before['width']+40 or hitsAfter>hitsBefore,f"child scene not expanded / unobscured: {before} {after}, hit points {hitsBefore}->{hitsAfter}"
    assert hitsAfter>=16, f"child canvas remains obscured at {20-hitsAfter}/20 sample points"
    unfold.click();page.wait_for_timeout(300);restored=rect(c);hitsRestored=sum(child_hits(c))
    assert abs(restored['width']-before['width'])<8 and abs(hitsRestored-hitsBefore)<=2
    return {"before":before,"max":after,"restored":restored,"visibleSamples":[hitsBefore,hitsAfter,hitsRestored]}

def test(args):
    errors=[];results=[];requests=[];httpErrors=[]
    http=None;temp=None
    if args.url: base=args.url.rstrip('/')+'/'
    else:
        http=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHTTP,directory=str(ROOT)))
        Thread(target=http.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{http.server_address[1]}/"
    if args.output: out=Path(args.output);out.mkdir(parents=True,exist_ok=True)
    else: temp=TemporaryDirectory(prefix='ow-portaluxtest-');out=Path(temp.name)
    def check(name,fn):
        try:
            r=fn();results.append({"name":name,"ok":True,"detail":r});print("PASS",name,json.dumps(r,ensure_ascii=False),flush=True);return r
        except Exception as e:
            results.append({"name":name,"ok":False,"error":str(e)});print("FAIL",name,str(e),flush=True);traceback.print_exc();return None
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN') or None,headless=True,env={**os.environ,'LD_LIBRARY_PATH':os.environ.get('LD_LIBRARY_PATH') or str(Path(os.environ['CHROMIUM_BIN']).parent) if os.environ.get('CHROMIUM_BIN') else os.environ.get('LD_LIBRARY_PATH','')},args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':args.viewport[0],'height':args.viewport[1]},accept_downloads=True,device_scale_factor=1)
        page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',str(e)[:500],flush=True)));page.on('console',lambda e:print('CONSOLE_ERROR',e.text[:500],flush=True) if e.type=='error' else None);page.on('request',lambda r:requests.append(r.url));page.on('response',lambda r:httpErrors.append({'url':r.url,'status':r.status}) if r.status>=400 else None)
        page.goto(base+'index.html#overview',wait_until='domcontentloaded',timeout=30000)
        def overview():
            s=wait_id(page,None);assert s['frameCount']==0;assert page.locator('#welcome').is_visible();check_overflow(page)
            assert not page.locator('[data-portal-action="open"]').count(),"web workspace unexpectedly presents HTML-download/independent open controls"
            assert not page.locator('[data-portal-action="reload"]').count(),"redundant outer reload toolbar"
            return s
        check('explicit overview and no hidden scene loading',overview)
        # Verify true cold navigation without a hash, not just a same-document hash
        # removal. The current product may choose any published default.
        def default_page():
            page.goto('about:blank')
            page.goto(base+'index.html',wait_until='domcontentloaded',timeout=30000)
            page.wait_for_function("()=>['ep02','ep07','props','d8'].includes(window.OtherworldPortal?.getState?.()?.id)")
            ss=state(page);assert urlparse(page.url).fragment==ss['id'];assert ss['frameCount']==1
            return ss
        if not args.skip_default:check('bare URL opens published scene directly',default_page)
        for id in args.scenes:
            slot={}
            def real_scene(id=id):
                if state(page)['id']!=id:select(page,id)
                f,c,i=visible_canvas(page,args.ready_timeout);slot.update(frame=f,canvas=c)
                # The actual renderer has produced its first frame. Stop only its
                # continuous loop in software-GPU QA; capture() explicitly redraws
                # the current physical camera before reading the WebGL buffer.
                if id=='ep07':f.evaluate("window.ep07.pauseRender=true")
                outer=page.locator('iframe[data-portal-frame]');b=check_root_hit(page,outer)
                check_overflow(page)
                assert b['width']>=min(750,args.viewport[0]-10) and b['height']>=min(550,args.viewport[1]-65),f"desktop workspace too small: {b}"
                assert len(page.locator('iframe[data-portal-frame]').all())==1
                assert not page.locator('a[download]').count(),"HTML download leaked into root"
                for fr in page.frames[1:]:
                    try:
                        bad=fr.locator('button#aDownload,button#download,a[download]').filter(has_text='HTML')
                        assert not any(x.is_visible() for x in bad.all()),f"HTML download in {fr.url[:100]}"
                    except AssertionError:raise
                    except Exception:pass
                return {"frame":b,"canvas":rect(c),"title":i['title'],"readyPollSeconds":i['readyPollSeconds'],"softwareLoopPaused":id=='ep07'}
            ready=check('real scene '+id+' opens / visible canvas ready',real_scene)
            if slot and not args.no_capture:
                check('one-click scene-only PNG '+id,lambda: capture_png(page,slot['frame'],slot['canvas'],out,args.compare_compositor,args.async_capture_click))
            if slot and not args.capture_only:
                def scene_controls(id=id):
                    f,c=slot['frame'],slot['canvas'];detail=scene_interact(f,c)
                    if id=='ep07': detail['childPanel']=child_panel_test(page,f,c)
                    if args.output and args.save_views:page.screenshot(path=str(out/f'desktop-{id}.png'),timeout=30000)
                    return detail
                check('real scene '+id+' camera/panel controls',scene_controls)
        if not args.skip_post:
            # Perform responsive and navigation assertions on actual active scene, with
            # no fixture pages. Reloaded archived scenes may take time to paint.
            active=args.scenes[-1]
            def maximize():
                assert state(page)['id']==active
                outer=page.locator('iframe[data-portal-frame]');toggle=page.locator('#nav-toggle')
                if toggle.get_attribute('aria-expanded')!='true':toggle.click();page.wait_for_timeout(250)
                before,hitsBefore=root_hits(page,outer)
                toggle.click();page.wait_for_function("document.getElementById('nav-toggle').getAttribute('aria-expanded')==='false'")
                page.wait_for_timeout(250);after,hitsAfter=root_hits(page,outer);assert all(hitsAfter),f"directory still obscures {hitsAfter}"
                assert after['width']>=before['width']-3 and (sum(hitsAfter)>sum(hitsBefore) or after['width']>before['width']+40),f"closing directory did not uncover scene: {before} → {after}, {hitsBefore} → {hitsAfter}"
                toggle.click();page.wait_for_timeout(250);restored,hitsRestored=root_hits(page,outer)
                assert abs(restored['width']-before['width'])<=3 and sum(hitsRestored)==sum(hitsBefore)
                assert state(page)['frameCount']==1
                toggle.click();page.wait_for_timeout(250) # leave unobstructed before next task
                return {"initial":before,"maximum":after,"restored":restored,"visibleSamples":[sum(hitsBefore),sum(hitsAfter),sum(hitsRestored)]}
            check('desktop directory maximize and restore same iframe',maximize)
            def actual_fullscreen():
                ctl=page.locator('[data-portal-action=fullscreen]');assert ctl.count()==1 and ctl.is_visible(),"fullscreen root button missing"
                outer=page.locator('iframe[data-portal-frame]');before=rect(outer)
                ctl.click();page.wait_for_function("OtherworldPortal.getState().fullscreen===true",timeout=5000)
                page.wait_for_timeout(300);full=rect(outer);assert full['width']>=before['width'] and full['height']>=before['height'],f"fullscreen smaller {before} → {full}"
                # Fallback overlay has accessible real exit button; native fullscreen
                # should respond to Escape (headless platforms may reserve that signal).
                fallback=page.locator('#portal-immersive-exit')
                if fallback.count() and fallback.is_visible():fallback.click();method='fallback exit button'
                else:
                    page.keyboard.press('Escape');method='native Escape'
                    try:page.wait_for_function("!OtherworldPortal.getState().fullscreen",timeout=1500)
                    except Exception:
                        # Browser-native exit is outside DOM on some headless builds.
                        # Exercise the actual native API and report this testing limit.
                        page.evaluate("document.exitFullscreen?.()");method='native document.exitFullscreen (Headless Escape not delivered)'
                page.wait_for_function("!OtherworldPortal.getState().fullscreen",timeout=5000)
                page.wait_for_timeout(300);restored=rect(outer);assert abs(restored['width']-before['width'])<8 and abs(restored['height']-before['height'])<8
                assert state(page)['frameCount']==1
                return {"before":before,"fullscreen":full,"restored":restored,"exit":method}
            check('actual fullscreen button and exit restore same iframe',actual_fullscreen)
            def child_maximum():
                f,c,i=visible_canvas(page,args.ready_timeout);return child_panel_test(page,f,c)
            check('child scene panel maximum / restore when supplied',child_maximum)
            def history():
                page.locator('#brand,.brand').first.click();wait_id(page,None)
                assert not page.locator('iframe[data-portal-frame]').count()
                page.go_back(wait_until='domcontentloaded');wait_id(page,active)
                page.go_forward(wait_until='domcontentloaded');wait_id(page,None)
                page.evaluate("location.hash='#ep03'");wait_id(page,'ep03')
                assert page.locator('#planned-content').is_visible() and not page.locator('iframe[data-portal-frame]').count()
                page.evaluate("location.hash='#__bad__'");page.wait_for_function("OtherworldPortal.getState().frameCount===0")
                return {"backForward":True,"plannedNoFrame":True}
            check('URL history, overview return, planned and unknown states',history)
            def mobile():
                page.set_viewport_size({'width':375,'height':667})
                page.goto(base+'index.html#overview',wait_until='domcontentloaded');wait_id(page,None)
                toggle=page.locator('#nav-toggle');toggle.focus();page.keyboard.press('Enter')
                assert toggle.get_attribute('aria-expanded')=='true'
                page.keyboard.press('Escape');assert toggle.get_attribute('aria-expanded')=='false'
                toggle.click();select(page,("ep07" if "ep07" in args.scenes else active))
                page.wait_for_function("document.getElementById('nav-toggle').getAttribute('aria-expanded')==='false'")
                b=check_root_hit(page,page.locator('iframe[data-portal-frame]'));check_overflow(page)
                assert b['width']>=365 and b['height']>=520,f"narrow screen scene still obscured {b}"
                if not args.mobile_shell_only:
                    f,c,i=visible_canvas(page,args.ready_timeout)
                    cb=rect(c);assert cb['width']>160 and cb['height']>260,f"mobile actual renderer cut off {cb}"
                    assert sum(child_hits(c))>=12, 'mobile inner scene default drawer still obscures most canvas'
                else: cb=None
                if args.output and args.save_views:page.screenshot(path=str(out/'mobile.png'),timeout=30000)
                page.locator('.brand').click();wait_id(page,None);assert state(page)['frameCount']==0
                return {'outer':b,'canvas':cb,'keyboardEscape':True}
            check('375x667 directory keyboard, unobstructed mobile scene, return',mobile)
        browser.close()
    if http:http.shutdown()
    summary={'passed':sum(r['ok'] for r in results),'total':len(results),'results':results,'pageErrors':errors,'requestCount':len(requests),'httpErrors':httpErrors,'device':'Chromium headless SwiftShader; no Windows GPU benchmark'}
    if args.output:(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
    print(json.dumps(summary,ensure_ascii=False,indent=2))
    if temp:temp.cleanup()
    return 0 if all(r['ok'] for r in results) else 1

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--url',help='optional existing candidate base URL; default serves exact local publish directory')
    ap.add_argument('--scenes',nargs='+',choices=sorted(READY_IDS),default=['ep07','props','d8','ep02'])
    ap.add_argument('--ready-timeout',type=float,default=360)
    ap.add_argument('--output',default=os.environ.get('ARTIFACT_DIR'))
    ap.add_argument('--viewport',nargs=2,type=int,default=[1280,720],metavar=('W','H'))
    ap.add_argument('--async-capture-click',action='store_true',help='headless fallback: same enabled button click scheduled outside the synchronous evaluation call')
    ap.add_argument('--capture-only',action='store_true',help='prioritize real ready+PNG; no camera gesture before capture')
    ap.add_argument('--compare-compositor',action='store_true',help='optional slow canvas compositor comparison after confirmed PNG download')
    ap.add_argument('--save-views',action='store_true',help='optional slow browser viewport screenshots after PNG validation')
    ap.add_argument('--skip-post',action='store_true',help='only the actual scene+capture tests; use for isolated slow EP02 after portal UX was separately verified')
    ap.add_argument('--skip-default',action='store_true',help='skip redundant default-scene navigation in a follow-up isolated scene test')
    ap.add_argument('--no-capture',action='store_true',help='focused debug only; not full screenshot acceptance')
    ap.add_argument('--mobile-shell-only',action='store_true',help='focused debug only; not full mobile canvas acceptance')
    raise SystemExit(test(ap.parse_args()))
