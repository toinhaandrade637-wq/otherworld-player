#!/usr/bin/env python3
"""Actual parent/child WebGL portal regression. Run serially, not a fake test.
Pass --site pointing to V16 site after applying candidate patches.
--software is explicit bench only; ordinary launch leaves browser device selection alone.
"""
from pathlib import Path
import argparse, time, threading, http.server, socketserver, functools, json, hashlib, traceback, base64
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat
HERE=Path(__file__).resolve().parent;PROJECT=HERE.parent.parent
p=argparse.ArgumentParser()
p.add_argument('--site',type=Path,required=True);p.add_argument('--out',type=Path,default=HERE/'qa');p.add_argument('--chromium',type=Path,default=PROJECT/'chromium_pkg/bin/chromium')
p.add_argument('--software',action='store_true');p.add_argument('--timeout',type=int,default=240000)
a=p.parse_args();site=a.site.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=True)
result={'site':str(site),'explicitSoftware':a.software,'steps':[],'errors':[],'httpErrors':[],'passed':False}
def save(): (out/'report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2,default=str),encoding='utf-8')
def check(v,msg):
    if not v:raise RuntimeError(msg)
def step(k,v):result['steps'].append({'label':k,'data':v});save();print(k,str(v)[:500],flush=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory=str(site)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    flags=['--no-sandbox','--disable-dev-shm-usage']
    if a.software:flags+=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
    browser=pw.chromium.launch(executable_path=str(a.chromium),headless=True,args=flags)
    page=browser.new_page(viewport={'width':800,'height':500},device_scale_factor=1)
    page.on('pageerror',lambda e:result['errors'].append(str(e)))
    page.on('console',lambda m:result['errors'].append(m.text) if m.type=='error' else None)
    page.on('response',lambda r:result['httpErrors'].append([r.status,r.url]) if r.status>=400 else None)
    start=time.monotonic();page.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html#ep07',wait_until='domcontentloaded',timeout=a.timeout)
    current=page.evaluate("()=>({poster:!document.querySelector('#stage-poster').hidden,ready:!!OWStudio.getState().ready,label:document.querySelector('#poster-text').textContent})")
    step('startup_real_poster_label',current)
    check(not current['ready'] or not current['poster'],'portal reports ready while static poster shown')
    page.wait_for_function("OWStudio.getState().ready===true&&OWStudio.getState().boot?.firstPresented===true&&document.querySelector('#stage-poster').hidden===true",timeout=a.timeout)
    def child():return next(f for f in page.frames if f!=page.main_frame and f.evaluate("typeof window.ep07==='object'"))
    f=child()
    timing=page.evaluate("()=>({root:OWPortalTiming,boot:OWStudio.getState().boot,posterHidden:document.querySelector('#stage-poster').hidden})")
    timing['wall_ms_from_goto']=round((time.monotonic()-start)*1000)
    step('verified_real_first_present',timing)
    check(timing['posterHidden'] and timing['boot']['frame']['triangles']>0 and timing['boot']['frame']['draws']>0,'not actual scene')
    check(timing['boot']['frame']['width']>=790 and timing['boot']['frame']['height']>=490,'first frame not nominal viewport resolution')
    def screenshot(name):
        # Composited viewport read: do NOT call ep07.draw/capture because it
        # would repaint a blank canvas and hide the actual resize failure.
        path=out/(name+'.png')
        cdp=page.context.new_cdp_session(page)
        # CDP compositor read of actual displayed viewport, no native redraw.
        # Avoid locator stability sleeps in SwiftShader; verify the central 
        # scene independently from the top/footer controls.
        raw=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False})['data'];path.write_bytes(base64.b64decode(raw));cdp.detach()
        im=Image.open(path).convert('RGB');w,h=im.size;roi=im.crop((int(w*.10),int(h*.22),int(w*.58),int(h*.68)));st=ImageStat.Stat(roi);sd=sum(st.stddev)/3
        check(sd>5,f'actual composited canvas is blank or flat: {name}')
        info={'size':im.size,'mean':st.mean,'stdev':st.stddev,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
        step(name,info);return info
    f.evaluate('ep07.pauseRender=true')
    screenshot('desktop_true_canvas')
    f.evaluate('ep07.pauseRender=false')
    step('first_real_input_before_or_after_material',page.evaluate("async()=>{let old=OWStudio.getState().activeCamera,ok=await OWStudio.setCamera('vessel');return {old,ok,next:OWStudio.getState().activeCamera}}"))
    page.wait_for_function("OWStudio.getState().boot?.photo==='complete'||OWStudio.getState().boot?.photo==='fallback'",timeout=a.timeout)
    step('material_completion_separate',page.evaluate("()=>({boot:OWStudio.getState().boot,timing:OWPortalTiming})"))
    # Actual bug reproduction: pause regular renderer, resize to phone.
    f.evaluate("ep07.pauseRender=true")
    rev=f.evaluate("EP07BootStatus.viewportRevision")
    oldmark=f.evaluate("EP07BootStatus.marks.lastResizeRendered||0")
    page.set_viewport_size({'width':375,'height':812})
    f.wait_for_function("([rev,mark])=>EP07BootStatus.viewportRevision>rev&&EP07BootStatus.marks.lastResizeRendered>mark&&!EP07BootStatus.resizePending",arg=[rev,oldmark],timeout=a.timeout)
    step('paused_renderer_real_resize_commit',f.evaluate("()=>({boot:ep07.getBootStatus(),canvas:[ep07.renderer.domElement.width,ep07.renderer.domElement.height],paused:ep07.pauseRender})"))
    screenshot('mobile_true_canvas_paused_resize')
    f.evaluate("ep07.pauseRender=false")
    # Native formal panel and standalone root return. Uses actual existing
    # manual session action; no score, answers, checkpoint injection.
    check(page.evaluate("OWStudio.invoke('rule:manual')") is True,'native formal action denied')
    page.wait_for_function("OWStudio.getState().scope==='formal'&&!document.querySelector('#native-close').hidden",timeout=a.timeout)
    # Actual formal scope is paused by its native session entry. A technical
    # pauseRender only suppresses continuous drawing; it is not rule pause.
    check(f.evaluate("document.getElementById('play').textContent.includes('▶')"),'formal timer not actually paused')
    f.evaluate("ep07.pauseRender=true")
    elapsed=f.evaluate("ep07.getPublicState().elapsed")
    rev=f.evaluate("EP07BootStatus.viewportRevision");mark=f.evaluate("EP07BootStatus.marks.lastResizeRendered||0")
    page.set_viewport_size({'width':390,'height':812})
    f.wait_for_function("([rev,mark])=>EP07BootStatus.viewportRevision>rev&&EP07BootStatus.marks.lastResizeRendered>mark&&!EP07BootStatus.resizePending",arg=[rev,mark],timeout=a.timeout)
    after=f.evaluate("ep07.getPublicState().elapsed")
    check(after==elapsed,'formal paused resize advanced the rule clock')
    step('formal_paused_resize_no_clock_advance',{'before':elapsed,'after':after,'actualResizeDraw':f.evaluate('EP07BootStatus.marks.lastResizeRendered')})
    screenshot('formal_paused_true_canvas')
    f.evaluate("ep07.pauseRender=false")
    page.set_viewport_size({'width':375,'height':812})
    check(page.evaluate("OWStudio.toggleNativePanel(false)") is True,'cannot collapse actual native panel')
    page.wait_for_function("OWStudio.getState().nativePanel.open===false&&!document.querySelector('#native-close').hidden",timeout=a.timeout)
    geometry=page.evaluate("""()=>{let b=document.querySelector('#native-close'),q=b.getBoundingClientRect(),r=document.querySelector('.top-actions').getBoundingClientRect(),hit=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);return{rect:{x:q.x,y:q.y,w:q.width,h:q.height},topActions:{x:r.x,y:r.y,w:r.width,h:r.height},hit:hit===b||b.contains(hit),label:b.textContent,overlap:q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top}}""")
    step('formal_mobile_return_touch_target',geometry)
    check(geometry['hit'] and not geometry['overlap'] and geometry['rect']['h']>=44,'formal return covered or too small')
    page.locator('#native-close').click(timeout=a.timeout)
    page.wait_for_function("OWStudio.getState().scope==='director'&&document.querySelector('#native-close').hidden",timeout=a.timeout)
    step('return_director_actual_scope',page.evaluate("()=>({scope:OWStudio.getState().scope,body:document.body.className})"))
    result['passed']=True;result['browserClean']=not(result['errors'] or result['httpErrors']);save();browser.close()
except BaseException as e:
 result['failure']={'message':str(e),'traceback':traceback.format_exc()};save();raise
finally:srv.shutdown();srv.server_close();save()
