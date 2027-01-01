"""Inspect a separately built, unmodified reference in a WebGPU browser.

Use a loopback-only HTTP origin. Render three fixed cameras on one held pose.
No source photos or third-party assets are copied to the project.
"""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import hashlib, json, os, subprocess

REV='8996021b7f17e76a9d71eca8c226ab709e116cdc'

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def run():
    cli=ArgumentParser(description=__doc__)
    cli.add_argument('source',type=Path,help='Local checkout of hidoba/claudia.actor')
    cli.add_argument('output',type=Path,help='Private output directory outside the project')
    cli.add_argument('--software',action='store_true', help='SwiftShader for headless review. Do not infer hardware FPS.')
    cli.add_argument('--preflight',action='store_true',help='Only verify orbit, no stills')
    args=cli.parse_args()
    repo=args.source.resolve()
    dest=args.output.resolve()
    if dest.is_relative_to(Path(__file__).resolve().parents[2]):
        cli.error('Use a private capture directory outside the project')
    rev=subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD'],text=True).strip()
    if rev!=REV:
        cli.error('Expected upstream revision '+REV)
    subprocess.run(['git','-C',str(repo),'diff','--exit-code','HEAD','--','core','web','studio','shaders','build.zig'],check=True,stdout=subprocess.DEVNULL)
    root=repo/'zig-out/claudia-hair'
    assert (root/'index.html').is_file()
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            flags=['--disable-gpu-watchdog']
            if args.software:
                flags+=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--disable-vulkan-surface']
            width,height=(270,360) if args.preflight else (600,800)
            br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=flags)
            p=br.new_page(viewport={'width':width,'height':height},device_scale_factor=1,reduced_motion='reduce')
            failures=[]
            p.on('pageerror',lambda e:failures.append(str(e)))
            def log(m):
                if m.type=='error':
                    failures.append(m.text[:600])
                print(m.type,m.text[:280],flush=True)
            p.on('console',log)
            p.set_default_timeout(150000)
            # Pause only the continuous render timer. Use the public frame()
            # and turnTo() interfaces in the exact distribution.
            p.add_init_script("""const raf=window.requestAnimationFrame.bind(window);
              const request=GPUAdapter.prototype.requestDevice
              GPUAdapter.prototype.requestDevice=async function(...args){
                const gpu=await request.apply(this,args)
                window.reviewDevice=gpu
                return gpu
              }
              window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)""")
            p.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='domcontentloaded')
            info=p.evaluate("""async()=>{
              const m=await import(new URL('avatar.js',document.baseURI).href)
              if(!document.querySelector('canvas.ready'))throw Error(document.body.innerText)
              const a=await navigator.gpu.requestAdapter()
              m.movement.paused=true
              const downloads=performance.getEntriesByType('resource').map(e=>e.name.split('/').pop())
              return {device:a.info.architecture,software:a.info.isFallbackAdapter,
                bytes:document.documentElement.dataset.downloadBytes,
                base:document.querySelector('base').getAttribute('href'),
                resources:downloads.filter(n=>/wasm$|bin$|avif$|wgsl$/.test(n)).sort()}
            }""")
            print(json.dumps(info), flush=True)
            assert {'avatar.wasm','groom.bin','skin.wgsl','sss.wgsl','skin-albedo.avif','eye.avif'}<=set(info['resources'])
            dest.mkdir(parents=True,exist_ok=True)
            captures=[]
            angles=[(0,-.11),(-1.53,-.16),(3.03,-.09)]
            p.add_style_tag(content='body>:not(canvas){visibility:hidden!important}')
            for name,angle in zip(['front','profile','rear'],angles):
                meta=p.evaluate("""async ([yaw,pitch])=>{
                  const m=await import(new URL('avatar.js',document.baseURI).href)
                  m.turnTo(yaw,pitch,1.04)
                  m.input[9]=1
                  if(m.lensSettings)m.lensSettings.aperture=8
                  // The hair-only build skips avatar_reframe without a take.
                  // Use the paused sample path, which calls update(0).
                  m.movement.sample=true
                  m.motionBlur(false)
                  m.frame(performance.now())
                  await window.reviewDevice.queue.onSubmittedWorkDone()
                  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
                  return {yaw:m.input[2],pitch:m.input[3],zoom:m.input[4],width:m.input[0],height:m.input[1],paused:m.movement.paused}
                }""",angle)
                assert meta['paused'] and meta['width']==width and meta['height']==height
                if not args.preflight:
                    data=p.locator('canvas.ready').screenshot(path=dest/(name+'.png'),timeout=150000)
                    meta['sha256']=hashlib.sha256(data).hexdigest()
                    assert len(data)>40000
                captures.append(meta)
                print(meta,flush=True)
            if not args.preflight:
                assert len({r['sha256'] for r in captures})==len(angles)
            assert not failures, failures
            (dest/('preflight.json' if args.preflight else 'reference.json')).write_text(json.dumps(dict(upstream=rev,views=captures,**info),indent=2)+'\n')
            br.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__=='__main__':
    run()
