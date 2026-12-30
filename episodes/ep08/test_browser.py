"""Run in a checkout with playwright and a WebGL 2 capable Chromium installed."""
import argparse
import functools
import json
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

parser=argparse.ArgumentParser()
parser.add_argument('--chromium', help='Chromium executable. Defaults to Playwright Chromium.')
parser.add_argument('--cpu', action='store_true', help='Disable WebGL and exercise the compatible renderer.')
parser.add_argument('--port', type=int, default=0)
parser.add_argument('--out', type=Path)
cases=('flow','portals','life','pure','arrival','train','framing','scale','crossings','script','mixed','stay','rule','branches','visibility','studio')
parser.add_argument('--case',choices=cases,action='append',help='Run only this case. Repeat to select more.')
args=parser.parse_args()
here=Path(__file__).absolute().parent
root=here.parent.parent
server=ThreadingHTTPServer(('127.0.0.1',args.port),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
results={}

def run(pw, mode):
    # A fresh context gives each branch a clean opening and an independent memory budget.
    browser=pw.chromium.launch(executable_path=args.chromium,args=['--disable-dev-shm-usage','--js-flags=--max-old-space-size=384 --expose-gc', '--disable-webgl' if args.cpu else '--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':480,'height':288})
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('response',lambda r: errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    if mode=='studio':
        page.set_viewport_size({'width':1440,'height':900})
        page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        page.add_init_script('''const raf=window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame=f=>f.name==="tick"&&location.pathname.includes("/ep08")?0:raf(f)''')
        page.goto(f'http://127.0.0.1:{server.server_port}/?pureScene=1#ep08')
        page.wait_for_function('window.__WORLD__?.pureScene===true',timeout=180000)
        frame=next(f for f in page.frames if '/ep08/' in f.url)
        results['studio']=[]
        def check(pure,clean=False):
            page.wait_for_function('''([p,c])=>__WORLD__.pureScene===p&&
                document.body.classList.contains('studio-clean')===c''',arg=[pure,clean],timeout=8000)
            assert frame.evaluate('__WORLD__.pureScene')==pure
            assert frame.locator('#people').get_attribute('aria-pressed')==str(pure).lower()
            results['studio'].append({'pureScene':pure,'clean':clean})
        check(True)
        page.keyboard.press('h');check(False)
        frame.locator('#people').click();check(True)
        page.keyboard.press('h');check(False)
        page.keyboard.press('u');check(False,True)
        page.keyboard.press('u');check(False)
        page.evaluate('window.__WORLD__.setPureScene(true)');check(True)
        browser.close()
        assert not errors,errors
        print('studio passed',flush=True)
        return
    page.add_init_script('''const raf=window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame=f=>f.name==="tick"?0:raf(f)''')
    query='?pureScene=1&take=class' if mode=='pure' else ''
    page.goto('http://127.0.0.1:%d/episodes/ep08/'%server.server_port+query)
    page.wait_for_function('window.EP08?.ready',timeout=210000)
    # Freeze the real-time loop. Advance the shared player controller in bounded steps.
    # These runs build hundreds of rooms synchronously without yielding to the animation loop.
    # Reclaim obsolete CPU buffers between cuts on memory-constrained software renderers.
    page.evaluate('''()=>{
        disposed=true;foley08.event=()=>{};
        const clear=clearWorld;let n=0;
        clearWorld=()=>{clear();if(++n%2===0)window.gc?.()}
    }''')
    results['renderer']=page.evaluate("renderer.cpu?'CPU':'WebGL2'")
    if args.cpu: assert results['renderer']=='CPU'
    page.add_script_tag(path=str(here/'verify.js'))
    if mode=='framing':
        page.add_script_tag(path=str(here/'framing-tests.js'))
        x=results['framing']=page.evaluate('testFraming08()')
        print(x['hits'],x['eyeErrors'],flush=True)
        assert not x['hits'] and not x['eyeErrors']
    elif mode=='pure':
        def sample():
            return page.evaluate('''()=>({
              flag:__WORLD__.pureScene, pressed:$('people').ariaPressed,
              story:getComputedStyle($('story')).display,
              actors:layout.castLayer.filter(o=>o.visible).length,
              clock:elapsed,feet:{...feet},shot,act:story.act
            })''')
        stack=[sample()]
        page.keyboard.press('h')
        stack.append(sample())
        page.locator('#people').click()
        stack.append(sample())
        page.evaluate('__WORLD__.setPureScene(false)')
        stack.append(sample())
        page.keyboard.press('v')
        stack.append(sample())
        for i,r in enumerate(stack):
            val=(i%2==0)
            assert r['flag']==val and r['pressed']==str(val).lower(), r
            assert (r['actors']==0)==val and (r['story']=='none')==val, r
            assert all(r[k]==stack[0][k] for k in ['clock','feet','shot','act'])
        results['pure']=stack
    elif mode=='flow':
        results['flow']=page.evaluate('testPromenade08()')
    elif mode=='portals':
        results['portals']=page.evaluate('testPortals08()')
    elif mode=='life':
        page.add_script_tag(path=str(here/'life-tests.js'))
        results['life']=page.evaluate('testLife08()')
    elif mode=='arrival':
        page.add_script_tag(path=str(here/'arrival-tests.js'))
        results['arrival']=page.evaluate('testArrival08()')
        results['city']=page.evaluate('testCityWalk08()')
    elif mode=='train':
        page.add_script_tag(path=str(here/'train-tests.js'))
        results['train']=page.evaluate('testTrain08()')
    elif mode=='scale':
        page.add_script_tag(path=str(here/'scale-tests.js'))
        results['scale']=page.evaluate('testScale08()')
    elif mode=='crossings':
        page.add_script_tag(path=str(here/'navigation-tests.js'))
        results['navigation']=page.evaluate('testNavigation08()')
        results['doors']=page.evaluate('window.gc?.();testGates08()')
        results['contact']=page.evaluate('window.gc?.();testContact08()')
    elif mode=='visibility':
        page.add_script_tag(path=str(here/'visibility-tests.js'))
        results['visibility']=page.evaluate('testVisibility08()')
    elif mode=='branches':
        page.add_script_tag(path=str(here/'classroom-tests.js'))
        results['branches']=page.evaluate("testClassBranches08()")
    else:
        page.on('console',lambda m:print(m.text[:800],flush=True) if m.type in ['error','warning','debug'] else None)
        trace=page.evaluate('(mode)=>rehearse(mode)',mode)
        stats={'steps':len(trace),'metres':round(sum(row['m'] for row in trace),3),
               'result':page.evaluate('({seventh:story.seventh,exited:story.exited,passed:story.passed})')}
        print(mode,stats,flush=True)
        results[mode]={'summary':stats,'trace':trace}
    assert not errors,errors
    browser.close()
    print(mode, 'passed',flush=True)

with sync_playwright() as pw:
    for case in args.case or cases:
        run(pw,case)
        if args.out:
            args.out.write_text(json.dumps(results,ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
server.shutdown()
