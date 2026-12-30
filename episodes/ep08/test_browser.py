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
args=parser.parse_args()
here=Path(__file__).absolute().parent
root=here.parent.parent
server=ThreadingHTTPServer(('127.0.0.1',args.port),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
results={}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=args.chromium,args=['--disable-webgl'] if args.cpu else ['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':480,'height':288})
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('response',lambda r: errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    page.goto('http://127.0.0.1:%d/episodes/ep08/'%server.server_port)
    page.wait_for_function('window.EP08?.ready',timeout=210000)
    # Freeze the real-time loop. Advance the shared player controller in bounded steps.
    page.evaluate('disposed=true')
    results['renderer']=page.evaluate("renderer.cpu?'CPU':'WebGL2'")
    if args.cpu: assert results['renderer']=='CPU'
    page.add_script_tag(path=str(here/'scale-tests.js'))
    results['scale']=page.evaluate('testScale08()')
    page.add_script_tag(path=str(here/'verify.js'))
    page.add_script_tag(path=str(here/'navigation-tests.js'))
    results['navigation']=page.evaluate('testNavigation08()')
    results['doors']=page.evaluate('testGates08()')
    results['contact']=page.evaluate('testContact08()')
    print('geometry, route and contact checks passed',flush=True)
    for mode in ('script','mixed','stay','rule'):
        if hasattr(page, 'request_gc'): page.request_gc()
        trace=page.evaluate('(mode)=>rehearse(mode)',mode)
        stats={'steps':len(trace),'metres':round(sum(row['m'] for row in trace),3),
               'result':page.evaluate('({seventh:story.seventh,exited:story.exited,passed:story.passed})')}
        print(mode,stats,flush=True)
        results[mode]={'summary':stats,'trace':trace}
    assert not errors,errors
    browser.close()
server.shutdown()
if args.out:
    args.out.write_text(json.dumps(results,ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
