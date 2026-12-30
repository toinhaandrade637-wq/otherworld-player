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
cases=('scale','crossings','script','mixed','stay','rule','branches','visibility')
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
    page.goto('http://127.0.0.1:%d/episodes/ep08/'%server.server_port)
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
    if mode=='scale':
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
