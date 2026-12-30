"""Playwright integration. Run from the chapter folder, in a checkout of the site.
Uses only HTTP loopback. No screenshots or session files are written by this test.
"""
from pathlib import Path
from functools import partial
import shutil
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os, threading
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def check_scene(page, frame):
    frame.wait_for_function("window.ep07?.ready && !!window.ep07?.studio48",timeout=170000)
    pause='ep07.pauseRender=true'
    frame.evaluate(pause)
    print('Ready',frame.evaluate('ep07.studio48.stats()'),flush=True)
    page.locator('[data-tool=space]').click(timeout=12000)
    page.locator('#panel-body button',has_text='隐藏人物').click(timeout=12000)
    frame.wait_for_function('!ep07.studio48.stats().figures',timeout=8000)
    result=frame.evaluate("""async()=>{
     const E=ep07, R=E.renderer, P=E.track38,report=[];
     const render=R.render;let draws=0;
     R.render=function(scene,...rest){
      if(scene===E.scene&&!E.studio48.stats().figures){
       draws++;
       scene.traverseVisible(o=>{
        if(o.userData?.characterId || /^(orig|mirror):/.test(o.name)||o.name==='finite transparent film-free memory on physical pane')throw Error('unexpected visible rig '+o.name);
       })
      }
      return render.call(this,scene,...rest)
     };
     try{
      for(const id of [1,2,3,4,5,6]){
       const row=P.list().find(x=>x.station===id&&x.shot==='receive');
       if(!row||!await E.studio48.prepareRoute(row.id,()=>true)||!P.start(row.id))throw Error('cannot enter route '+id);
       P.seek(2);E.draw();const before=JSON.stringify(E.getState());
       const get=()=>R.domElement.toDataURL('image/png');
       const empty=get(),a=E.studio48.stats();
       if(a.figures)throw Error('forced characters '+id);
       E.setCharactersVisible(true);E.draw();const full=get();
       if(before!==JSON.stringify(E.getState()))throw Error('timeline or rule state changed');
       E.setCharactersVisible(false);E.draw();
       if(before!==JSON.stringify(E.getState()))throw Error('unexpected state after hiding');
       report.push({id,who:row.title,changed:empty!==full,restored:empty===get(),frame:empty.length});
       P.stop();
      }
      return {draws,report};
     }finally{R.render=render}
    }""")
    print(result,flush=True)
    assert result['draws']>=12 and all(q['changed'] and q['restored'] for q in result['report'])
    assert all(q['frame']>5000 for q in result['report'])
    page.keyboard.press('v')
    frame.wait_for_function('ep07.studio48.stats().figures',timeout=8000)
    page.locator('[data-tool=settings]').click()
    page.locator('#panel-body button',has_text='海港声场').click(timeout=12000)
    frame.wait_for_function('ep07.cinema49.stats().audio.enabled',timeout=8000)
    print('Sound',frame.evaluate('ep07.cinema49.stats().audio'),flush=True)
    page.locator('#panel-body button',has_text='海港声场').click()
    frame.wait_for_function('!ep07.cinema49.stats().audio.enabled',timeout=8000)
    page.set_viewport_size({'width':390,'height':844})
    page.locator('[data-tool=space]').click()
    page.locator('#panel-body button',has_text='隐藏人物').click(timeout=12000)
    frame.wait_for_function('!ep07.studio48.stats().figures',timeout=8000)
    page.locator('#panel-body button',has_text='显示人物').click(timeout=12000)
    frame.wait_for_function('ep07.studio48.stats().figures',timeout=8000)
    print('PASS, desktop + narrow portal, cast state, audio',flush=True)

if __name__=='__main__':
    root=Path(__file__).resolve().parents[5]
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        candidates=[os.environ.get('CHROMIUM'), p.chromium.executable_path, shutil.which('chromium'), shutil.which('google-chrome'), shutil.which('google-chrome-stable')]
        def usable_browser(path):
            if not path:
                return False
            q=Path(path)
            if not q.is_file() or not os.access(q,os.X_OK):
                return False
            try:
                header=q.read_bytes()[:256]
            except OSError:
                return False
            # Debian's managed /usr/bin/chromium shell wrapper can exist while its
            # target is absent. Do not hand that wrapper to Playwright.
            return b'Chromium launcher' not in header and not header.startswith(b'#!')
        executable=next((x for x in candidates if usable_browser(x)),None)
        if not executable:
            raise RuntimeError('No usable Chromium executable. Set CHROMIUM to a real browser binary. The managed /usr/bin/chromium wrapper points to a missing /opt/codex/browsers/chromium binary.')
        b=p.chromium.launch(executable_path=executable,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
        page=b.new_page(viewport={'width':1260,'height':760});errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:print(m.type,m.text[:300]) if m.type=='error' and '404' not in m.text else None)
        page.goto(f'http://127.0.0.1:{server.server_port}/index.html?quality=cpu#ep07')
        elem=page.wait_for_selector('iframe[data-portal-frame],iframe[data-world-id="ep07"]',timeout=15000)
        check_scene(page,elem.content_frame())
        assert not errors,errors
        b.close()
    server.shutdown()
