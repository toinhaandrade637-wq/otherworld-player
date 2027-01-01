"""Check actual WebGL buffer sizes, UI and character selection across quality changes."""
import os, functools, threading, json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

class Serve(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

root = Path(__file__).resolve().parents[2]
host = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Serve, directory=str(root)))
threading.Thread(target=host.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
            '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width':1920, 'height':1080}, device_scale_factor=1.25)
        page.set_default_timeout(180000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
        page.goto(f'http://127.0.0.1:{host.server_port}/characters/archive.html?mode=3d&cast=0&yaw=90')
        page.wait_for_function("window.syncRig && document.querySelector('#view').dataset.frame")
        for tier,w,h in [('performance',960,540),('native',2400,1350),('4k',3840,2160),('quality',1920,1080)]:
            old=page.evaluate('__WORLD__.diagnostics().frames')
            page.select_option('#studioTier', tier)
            page.wait_for_function('n=>__WORLD__.diagnostics().frames>n', arg=old)
            x=page.evaluate("""() => {
              const gl=document.querySelector('#view').getContext('webgl2')
              const {id,ep,yawDeg,tier,pixels}=__WORLD__.diagnostics()
              return [tier,pixels,[gl.drawingBufferWidth,gl.drawingBufferHeight],
                document.querySelector('#studioPixels').textContent,id,ep,yawDeg,gl.getError()]
            }""")
            print(json.dumps(x, ensure_ascii=False))
            assert x == [tier,[w,h],[w,h],f'{w} × {h}',0,0,90,0], x
        assert not errors, errors
        browser.close()
finally:
    host.shutdown()
