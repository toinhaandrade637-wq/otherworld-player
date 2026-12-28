"""Independent LiHua-style portal UX acceptance.
Reuses strict real-scene readiness and actual button PNG download from test_portal_ux.
No scene mock, no fabricated thumbnail, no UI source modification.
For software GPU, pause EP07's continuous loop only after actual first draw; camera
actions still invoke the real scene controller; actual capture explicitly redraws.
Example:
  CHROMIUM_BIN=/path/chromium LD_LIBRARY_PATH=/path python tools/test_portal_lihua_ux.py
"""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from tempfile import TemporaryDirectory
from time import monotonic
import argparse,json,os,traceback,math
from playwright.sync_api import sync_playwright
from test_portal_ux import ROOT,QuietHTTP,state,wait_id,rect,visible_canvas,capture_png

def visible(loc):
    if not loc.count():return False
    return loc.first.evaluate("""e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return !e.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>.03&&r.width>0&&r.height>0}""")

def wait_visible(loc,timeout=10000):
    loc.first.wait_for(state='visible',timeout=timeout);assert visible(loc),f"visible CSS state missing: {loc}"

def viewport_info(page):
    return page.evaluate("""() => ({w:innerWidth,h:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight})""")

def full_stage(page,canvas=None,eps=3):
    v=viewport_info(page);f=rect(page.locator('iframe[data-portal-frame]'));h=rect(page.locator('#portal-view'));
    for name,r in [('iframe',f),('stage',h)]:
        assert abs(r['x'])<=eps and abs(r['y'])<=eps and abs(r['width']-v['w'])<=eps and abs(r['height']-v['h'])<=eps,f"{name} is not full viewport: {r}, expected {v}"
    assert v['scrollW']<=v['w']+eps and v['scrollH']<=v['h']+eps,f"document overflow {v}"
    out={'viewport':[v['w'],v['h']],'iframe':f}
    if canvas:
        c=rect(canvas);assert abs(c['x'])<=eps and abs(c['y'])<=eps and abs(c['width']-v['w'])<=eps and abs(c['height']-v['h'])<=eps,f"EP07 real render canvas squeezed/clipped {c} vs {v}"
        out['canvas']=c
    assert state(page)['frameCount']==1
    return out

def bounds_inside(loc,viewport,name,margin=3):
    b=rect(loc)
    assert b['x']>=-margin and b['y']>=-margin and b['x']+b['width']<=viewport['w']+margin and b['y']+b['height']<=viewport['h']+margin,f"{name} outside viewport: {b}"
    return b

def layout_controls(page,mobile=False):
    v=viewport_info(page);tabs=page.locator('#world-tabs');tools=page.locator('#studio-tools');film=page.locator('#film-strip')
    for l in [tabs,tools,film]:wait_visible(l)
    tb=bounds_inside(tabs,v,'world tabs');rb=bounds_inside(tools,v,'studio tools');fb=bounds_inside(film,v,'filmstrip')
    items=tools.locator('[data-tool]').all()
    assert len(items)==4,f"expected four right tools: {len(items)}"
    ids=[i.get_attribute('data-tool') for i in items]
    assert set(ids)=={'cameras','route','space','settings'},f"wrong tooling identities {ids}"
    ib=[bounds_inside(i,v,'tool '+str(k)) for k,i in zip(ids,items) if visible(i)]
    assert len(ib)==4,"one or more studio tools invisible"
    if not mobile:
        assert tb['y']<.15*v['h'],"world capsules not near top"
        assert rb['x']+rb['width']>.85*v['w'],"studio tool rail not on right"
        assert fb['y']+fb['height']>.78*v['h'],"filmstrip not lower screen"
        assert all(ib[i]['y']+ib[i]['height']<=ib[i+1]['y']+4 for i in range(3)),f"tools not vertical: {ib}"
    # Mobile allows a compact horizontal adjustment, but controls must remain
    # usable; the world/filmstrip inner scroller is permitted to overflow itself.
    assert any(visible(i) for i in tabs.locator('[data-scene]').all()),"no visible world capsule"
    assert film.locator('[data-camera]').count()>=2,"too few actual filmstrip cameras"
    return {'tabs':tb,'rightTools':rb,'filmstrip':fb,'toolIDs':ids}

def thumbnail_inventory(page,scene):
    strip=page.locator('#film-strip')
    cards=strip.locator('[data-camera]').all()
    assert len(cards)>=2,"at least two real camera choices expected"
    for img in strip.locator('img').all():
        img.evaluate("i=>{i.loading='eager'}")
    page.wait_for_function("()=>Array.from(document.querySelectorAll('#film-strip img')).every(i=>i.complete)",timeout=12000)
    entries=strip.evaluate("""e=>[...e.querySelectorAll('[data-camera]')].map(n=>{
      const img=n.querySelector('img');return {id:n.dataset.camera,label:n.innerText.trim().slice(0,120),src:img?.currentSrc||img?.src||null,w:img?.naturalWidth||0,h:img?.naturalHeight||0,disabled:!!n.disabled||n.getAttribute('aria-disabled')==='true',noImage:n.classList.contains('no-image'),selected:n.getAttribute('aria-pressed')==='true'||n.getAttribute('aria-selected')==='true'||n.classList.contains('active')||n.classList.contains('selected')}
    })""")
    unique={x['id'] for x in entries}
    assert len(unique)==len(entries),"duplicate camera IDs in current world"
    actual=[e for e in entries if e['w']>=64 and e['h']>=36 and e['src']]
    assert len(actual)>=2,f"not enough actual decoded thumbnails: {entries}"
    for e in actual:
        assert ("/" + scene + "/") in e['src'] or scene in e['src'].lower() or e['src'].startswith('data:image/'),f"thumbnail not visibly attributable to current world: {e}"
    for e in entries:
        if e not in actual:
            assert e['disabled'] or e['noImage'] or any(k in e['label'] for k in ['待','未','预览','加载']),f"missing thumbnail disguised as real: {e}"
    return {'actual':actual,'total':len(entries),'missing':[e['id'] for e in entries if e not in actual]}

def camera_pose(frame):
    return frame.evaluate("""()=>{const p=window.ep07;let c=p?.cam;return c?{p:c.position.toArray(),q:c.quaternion.toArray(),key:p.camKey||p.cameraKey||null}:null}""")
def delta(a,b):
    if not a or not b:return 0
    return math.sqrt(sum((x-y)**2 for x,y in zip(a['p'],b['p']))+sum((x-y)**2 for x,y in zip(a['q'],b['q'])))
def choose_real_camera(page,frame,cam_id,async_click=False):
    target=page.locator('#film-strip [data-camera="'+cam_id.replace('"','\\\"')+'"]')
    before=camera_pose(frame);old=page.evaluate("OWStudio.getState().activeCamera")
    print('CAMERA_CHOOSE',cam_id,'from',old,'before',before,flush=True)
    if async_click:
        detail=target.evaluate("""b=>{if(!b.isConnected||b.disabled)throw Error('film button unavailable');b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});setTimeout(()=>{if(b.isConnected&&!b.disabled)b.click();},0);return {id:b.dataset.camera,disabled:b.disabled}}""")
        assert detail['id']==cam_id and not detail['disabled']
    else:
        target.scroll_into_view_if_needed(timeout=10000)
        target.click(timeout=20000)
    try:frame.wait_for_function("""before=>{let c=window.ep07?.cam;if(!c||!before)return false;let a=c.position.toArray(),b=c.quaternion.toArray();return [...a,...b].some((v,i)=>Math.abs(v-[...before.p,...before.q][i])>1e-5)}""",arg=before,timeout=15000,polling=100)
    except Exception:
        print('CAMERA_FAILURE',cam_id,'after',camera_pose(frame),'bridge',page.evaluate("({active:OWStudio.getState().activeCamera,readout:OWStudio.getState().readout})"),'status',page.locator('#portal-status').text_content(),flush=True)
        raise
    page.wait_for_function("id=>window.OWStudio?.getState?.()?.activeCamera===id",arg=cam_id,timeout=10000,polling=100)
    after=camera_pose(frame);assert delta(before,after)>1e-4,f"film card only changed label, not actual camera: {cam_id}"
    assert state(page)['id']=='ep07' and state(page)['frameCount']==1
    return {'id':cam_id,'before':before,'after':after,'delta':delta(before,after)}

def run(args):
    base=args.url
    server=None
    if not base:
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHTTP,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_address[1]}/'
    base=base.rstrip('/')+'/'
    temp=TemporaryDirectory(prefix='ow-lihua-qa-') if not args.output else None
    out=Path(args.output or temp.name);out.mkdir(parents=True,exist_ok=True)
    res=[];errors=[];net=[]
    def ck(name,fn):
        try:
            r=fn();res.append({'name':name,'ok':True,'detail':r});print('PASS',name,json.dumps(r,ensure_ascii=False),flush=True);return r
        except Exception as e:
            res.append({'name':name,'ok':False,'error':str(e)});print('FAIL',name,str(e),flush=True);traceback.print_exc();return None
    with sync_playwright() as p:
        exe=os.environ.get('CHROMIUM_BIN');ld=os.environ.get('LD_LIBRARY_PATH') or (str(Path(exe).parent) if exe else '')
        browser=p.chromium.launch(executable_path=exe or None,headless=True,env={**os.environ,'LD_LIBRARY_PATH':ld},args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':800,'height':600},device_scale_factor=1,accept_downloads=True)
        page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',str(e)[:500],flush=True)))
        page.on('response',lambda r:net.append({'status':r.status,'url':r.url}) if r.status>=400 else None)
        page.goto(base+'index.html#ep07',wait_until='domcontentloaded',timeout=30000)
        slot={}
        def preview():
            wait_id(page,'ep07')
            poster=page.locator('#stage-poster');img=page.locator('#stage-preview');assert poster.count() and img.count(),"missing explicit loading poster element"
            status=page.locator('#portal-status').text_content() or ''
            if visible(poster):
                page.wait_for_function("()=>document.getElementById('stage-preview')?.naturalWidth>0||document.getElementById('stage-poster')?.hidden",timeout=5000)
                if not visible(poster):return {'posterVisible':False,'note':'actual fast-ready; no static image displayed long enough'}
                info=img.evaluate("""p=>({src:p.currentSrc||p.src,w:p.naturalWidth,h:p.naturalHeight,alt:p.alt})""")
                label=page.locator('#poster-text').inner_text(timeout=1000)
                assert info['w']>0 and info['h']>0 and info['src'],"poster was shown with missing image"
                assert any(k in label for k in ['预览','历史','载入','解码','读取','校验']),f"static poster unlabeled: {label}"
                assert visible(page.locator('#stage-poster .spinner')),"no loading indicator over static preview"
                assert page.evaluate("!window.OWStudio?.getState?.()?.ready"),"static preview claims live readiness"
                cards=page.locator('#film-strip [data-camera]').all()
                chosen=None
                for card in cards:
                    if card.get_attribute('aria-pressed')=='true' or card.is_disabled() or not card.locator('img').count():continue
                    chosen=card.get_attribute('data-camera')
                    try:card.click(timeout=3000);page.wait_for_timeout(100)
                    except Exception:chosen=None
                    if chosen:
                        updated=img.evaluate("p=>p.currentSrc||p.src")
                        if updated==info['src']:chosen=None
                        else:assert '-thumb.' not in updated,"film thumbnail was stretched as loading full preview" # do not invent a queued view if it never changed
                    break
                if chosen:slot['previewSelected']=chosen
                return {'poster':info,'loadingLabel':label,'queuedCamera':chosen,'status':status}
            return {'posterVisible':False,'status':status,'note':'fast-ready or poster not yet painted; actual readiness verified separately'}
        ck('explicit pre-ready poster/loading identification',preview)
        def ready():
            f,c,i=visible_canvas(page,args.ready_timeout);slot.update(f=f,c=c)
            f.evaluate('window.ep07.pauseRender=true')
            page.wait_for_function("window.OWStudio?.getState?.()?.ready===true",timeout=15000)
            page.wait_for_timeout(200)
            assert not visible(page.locator('#stage-poster')),"preview poster still visible on top after real scene ready"
            if slot.get('previewSelected'):
                page.wait_for_function("id=>window.OWStudio.getState().activeCamera===id",arg=slot['previewSelected'],timeout=15000)
            a=full_stage(page,c)
            return {**a,'ready':i['readyPollSeconds'],'pose':camera_pose(f),'pausedSoftwareLoop':True,'previewSelectionRestored':slot.get('previewSelected'),'timing':page.evaluate('window.OWPortalTiming||null')}
        if ck('actual EP07 scene fills complete viewport',ready) and slot:
            f,c=slot['f'],slot['c']
            # Critical actual PNG comes before optional UI interactions.
            if not args.no_capture and not args.camera_only:
                f.wait_for_function("window.ep07?.photoReady===true",timeout=90000)
                ck('new portal one-click actual PNG',lambda:capture_png(page,f,c,out,False,True))
            def scene_thumbs():
                inventory=thumbnail_inventory(page,'ep07');entries=inventory['actual']
                ids={e['id'] for e in entries}
                assert {'keys','hero','dock-lower','dock'}<=ids,f"missing verified film thumbnails: {ids}"
                result=[]
                current=page.evaluate("OWStudio.getState().activeCamera")
                if current=='keys':result.append(choose_real_camera(page,f,'hero',args.async_camera_click))
                result.append(choose_real_camera(page,f,'keys',args.async_camera_click))
                p0=camera_pose(f);anchor=page.evaluate("OWStudio.getState().activeCamera")
                order=page.locator('#film-strip').evaluate("s=>Array.from(s.querySelectorAll('[data-camera]')).filter(b=>!b.disabled).map(b=>b.dataset.camera)")
                assert anchor in order and len(order)>1,f"selected camera missing in rendered order {order}"
                expected=order[(order.index(anchor)+1)%len(order)]
                # Current sorted filmstrip puts real previews first; avoid a
                # deliberately expensive overview-only route in this targeted test.
                if expected not in ids or expected=='overview':
                    pair=next(((a,order[(i+1)%len(order)]) for i,a in enumerate(order) if a!=anchor and a in ids and order[(i+1)%len(order)] in ids and a!='dock-lower' and order[(i+1)%len(order)]!='dock-lower'),None)
                    assert pair,f"cannot find adjacent actual preview cameras in {order}"
                    result.append(choose_real_camera(page,f,pair[0],args.async_camera_click));anchor=pair[0];expected=pair[1];p0=camera_pose(f)
                print('FILM_ORDER',json.dumps(order),'from',anchor,'next',expected,flush=True)
                if args.async_camera_click:page.evaluate("setTimeout(()=>document.getElementById('film-next').click(),0)")
                else:page.locator('#film-next').click()
                page.wait_for_function("k=>OWStudio.getState().activeCamera===k",arg=expected,timeout=15000,polling=100)
                p1=camera_pose(f);assert delta(p0,p1)>1e-4,"next film arrow did not alter real camera"
                if args.async_camera_click:page.evaluate("setTimeout(()=>document.getElementById('film-prev').click(),0)")
                else:page.locator('#film-prev').click()
                page.wait_for_function("k=>OWStudio.getState().activeCamera===k",arg=anchor,timeout=15000,polling=100)
                assert delta(p0,camera_pose(f))<1e-4,"prev arrow did not restore prior real camera"
                if page.evaluate("OWStudio.getState().activeCamera")!='hero':result.append(choose_real_camera(page,f,'hero',args.async_camera_click))
                result.append(choose_real_camera(page,f,'dock-lower',args.async_camera_click))
                assert f.evaluate("document.querySelector('[data-mode].active')?.dataset.mode")=='lower'
                result.append(choose_real_camera(page,f,'dock',args.async_camera_click))
                assert f.evaluate("document.querySelector('[data-mode].active')?.dataset.mode")=='upper'
                return {'thumbnailCount':len(entries),'totalCameraCount':inventory['total'],'explicitNoImage':inventory['missing'],'examples':entries[:3],'realCameraTransitions':result,'prevNextRestored':True,'renderedNextExpected':expected,'renderedFilmOrder':order,'compoundGravityModeVerified':True}
            ck('actual filmstrip thumbnails and two real camera transitions',scene_thumbs)
            if not args.camera_only:
                def right_tools():
                    result={}
                    for name in ['cameras','route','space','settings']:
                        b=page.locator(f'#studio-tools [data-tool="{name}"]');b.click(timeout=15000)
                        panel=page.locator('#studio-panel')
                        page.wait_for_timeout(150);assert visible(panel),f"{name} did not open real tool panel"
                        result[name]=(panel.inner_text(timeout=2000) or '')[:140]
                        assert result[name],f"{name} panel has no content"
                        page.keyboard.press('Escape');page.wait_for_timeout(120)
                        if visible(panel):
                            b.click();page.wait_for_timeout(120)
                        assert not visible(panel),f"{name} panel cannot close"
                    return result
                ck('four right tools open actual panels and close',right_tools)
                def full_desktop():
                    results={}
                    for wh in [(1600,900),(1917,846)]:
                        page.set_viewport_size({'width':wh[0],'height':wh[1]});page.wait_for_timeout(250)
                        results[str(wh)]=dict(stage=full_stage(page,c),controls=layout_controls(page))
                    return results
                ck('full viewport floating layout 1600 and 1917×846',full_desktop)
                def clean_restore():
                    before=camera_pose(f)
                    clean=page.locator('#studio-clean');restore=page.locator('#studio-restore')
                    clean.click(timeout=15000);page.wait_for_timeout(250)
                    for selector in ['#world-tabs','#studio-tools','#film-strip']:
                        assert not visible(page.locator(selector)),f"clean mode leaves {selector} visible"
                    assert visible(restore),"clean mode has no restore control"
                    ch=f.evaluate("""()=>{const vis=s=>{let e=document.querySelector(s);return !!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&Number(getComputedStyle(e).opacity)>.03&&e.getBoundingClientRect().width>0};return {hud:vis('.hud'),toolbar:vis('.toolbar'),panel:vis('#scenePanel'),caption:vis('.caption'),toast:vis('#toast')}}""")
                    assert not any(ch.values()),f"child controls still overlap scene: {ch}"
                    restore.focus();page.keyboard.press('Enter');page.wait_for_timeout(250)
                    for selector in ['#world-tabs','#studio-tools','#film-strip']:assert visible(page.locator(selector)),f"restore did not show {selector}"
                    assert delta(before,camera_pose(f))<1e-6,"clean/restore changed camera"
                    # H from the actual embedded scene, not only from the root.
                    c.evaluate("canvas=>{canvas.setAttribute('tabindex','0');canvas.focus()}")
                    page.keyboard.press('h')
                    page.wait_for_function("document.body.classList.contains('studio-clean')",timeout=5000)
                    restore.click(timeout=5000);page.wait_for_timeout(150)
                    assert not page.evaluate("document.body.classList.contains('studio-clean')")
                    assert delta(before,camera_pose(f))<1e-6
                    return {'childClean':ch,'poseUnchanged':True,'crossIframeH':True}
                ck('clean frame hides shell+child controls; keyboard restore keeps pose',clean_restore)
                def fullscreen():
                    b=page.locator('[data-portal-action=fullscreen]');assert visible(b),"missing fullscreen tool"
                    pose=camera_pose(f);b.click(timeout=15000)
                    page.wait_for_function("OtherworldPortal.getState().fullscreen===true",timeout=5000)
                    full=full_stage(page);fallback=page.locator('#portal-immersive-exit')
                    if visible(fallback):fallback.click();how='fallback button'
                    elif visible(b):b.click(timeout=10000);how='same fullscreen button'
                    else:
                        page.keyboard.press('Escape');how='Escape'
                        try:page.wait_for_function("!OtherworldPortal.getState().fullscreen",timeout=1500)
                        except Exception:page.evaluate("document.exitFullscreen?.()");how='native exit API (headless Escape not delivered)'
                    page.wait_for_function("!OtherworldPortal.getState().fullscreen",timeout=5000)
                    assert delta(pose,camera_pose(f))<1e-6
                    return {'fullStage':full,'exitMethod':how,'poseUnchanged':True}
                ck('actual fullscreen toggle and exit preserve pose',fullscreen)
                def mobile():
                    page.set_viewport_size({'width':375,'height':667});page.wait_for_timeout(300)
                    return {'stage':full_stage(page,c),'controls':layout_controls(page,mobile=True)}
                ck('375×667 mobile full viewport and accessible controls',mobile)
                def world_switch():
                    page.set_viewport_size({'width':800,'height':600});page.wait_for_timeout(200)
                    a=page.locator('#world-tabs [data-scene="props"]');a.click(timeout=15000);wait_id(page,'props')
                    assert state(page)['frameCount']==1
                    page.go_back(wait_until='domcontentloaded');wait_id(page,'ep07');assert state(page)['frameCount']==1
                    return {'historyRestored':True,'oneFrame':True}
                ck('world capsule switch and browser history keep one iframe',world_switch)
        browser.close()
    if server:server.shutdown()
    data={'passed':sum(x['ok'] for x in res),'total':len(res),'results':res,'pageErrors':errors,'httpErrors':net,'device':'headless Chromium SwiftShader; not Windows benchmark'}
    (out/'summary.json').write_text(json.dumps(data,ensure_ascii=False,indent=2));print(json.dumps(data,ensure_ascii=False,indent=2))
    if temp:temp.cleanup()
    return 0 if all(x['ok'] for x in res) else 1

if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--url');a.add_argument('--output',default=os.environ.get('ARTIFACT_DIR'));a.add_argument('--ready-timeout',type=float,default=180);a.add_argument('--async-camera-click',action='store_true',help='headless fallback: use the same enabled DOM camera button click scheduled outside heavy compositor wait');a.add_argument('--camera-only',action='store_true',help='real single EP07 camera regression only, no PNG or later layout pass');a.add_argument('--no-capture',action='store_true');raise SystemExit(run(a.parse_args()))
