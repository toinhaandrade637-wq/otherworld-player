"""Capture real WebGL drawing buffers. Requires Playwright and Pillow.
A pause stops the wall clock only. Matrices, lights, shadows, reflections,
post-processing and renderer counters are the live episode's own paths.
"""
import argparse, base64, functools, io, json, os, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

SHOTS = {
    'platform':(0,0), 'side':(0,14), 'train':(0,16), 'station':(0,13), 'exterior':(11,0), 'cabin':(0,1), 'key':(0,3), 'trailer':(0,10),
    'street':(1,5), 'classroom':(8,0), 'pov':(8,10),
    'desktop':(8,9), 'grazing':(8,0), 'gi-off':(8,0), 'gi-on':(8,0),
    'cast':(9,0), 'empty':(9,0), 'restored':(9,0), 'doors':(12,5),
    'lever':(12,9), 'sea':(7,0), 'vase':(7,0), 'water':(7,4), 'campus':(10,0),
}
DEFAULT='classroom gi-off gi-on pov grazing cast empty restored doors station key'.split()
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def report(folder,results):
    (folder/'frames.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
def compare(folder,names):
    a,b=[Image.open(folder/(name+'.png')).convert('RGB') for name in names]
    diff=ImageChops.difference(a,b)
    return {'meanRGB':ImageStat.Stat(diff).mean,'bbox':diff.getbbox()}
def interrupt(page,folder,results,last):
    """Check the first frame drawn by the real restoration handler. No manual redraw."""
    data=page.evaluate("""async()=>{
      const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_lose_context');
      if(!ext)throw Error('WEBGL_lose_context unavailable');
      const state=()=>JSON.stringify([preview,shot,story.act,elapsed,feet,empty08,
        camera.position.toArray(),camera.quaternion.toArray(),camera.fov,quality08]);
      const before=state();
      const event=name=>new Promise((resolve,reject)=>{
        const id=setTimeout(()=>reject(Error('Timeout '+name)),90000);
        canvas.addEventListener(name,()=>{clearTimeout(id);resolve()},{once:true});
      });
      const lost=event('webglcontextlost');
      window.testingLoss08=true;
      ext.loseContext();
      await lost;
      if(!lost08||!gl.isContextLost()||$('loading').hidden)throw Error('scene did not pause');
      const restored=event('webglcontextrestored');
      await new Promise(resolve=>setTimeout(resolve,180));
      ext.restoreContext();
      await restored;
      if(lost08||gl.isContextLost()||!$('loading').hidden)throw Error('scene did not resume');
      if(before!==state())throw Error('timeline or camera changed');
      const image=canvas.toDataURL('image/png').split(',')[1];
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error after reset');
      return image;
    }""")
    (folder/'recovered.png').write_bytes(base64.b64decode(data))
    pair=compare(folder,(last,'recovered'))
    print('recovery',last,pair,flush=True)
    results['recovery']={'comparedWith':last,**pair}
    report(folder,results)
    assert max(pair['meanRGB'])<1.0 and not results['errors']
def run():
    ap=argparse.ArgumentParser()
    ap.add_argument('--chromium')
    ap.add_argument('--out',type=Path,required=True)
    ap.add_argument('--width',type=int,default=1920)
    ap.add_argument('--quality',choices=['native','fine','4k','fast'],default='native')
    ap.add_argument('--swiftshader',action='store_true')
    ap.add_argument('--shots',nargs='+',default=DEFAULT,choices=SHOTS)
    ap.add_argument('--stress',type=int,default=0)
    ap.add_argument('--restore-check',action='store_true')
    args=ap.parse_args();folder=args.out;folder.mkdir(exist_ok=True,parents=True)
    root=Path(__file__).resolve().parents[2]
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    size={'width':args.width,'height':round(args.width*9/16)}
    expected=(3840,2160) if args.quality=='4k' else (size['width'],size['height'])
    flags=['--disable-dev-shm-usage','--js-flags=--expose-gc']
    if args.swiftshader: flags+=['--enable-unsafe-swiftshader','--use-angle=swiftshader']
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium,args=flags)
        page=browser.new_page(viewport=size,device_scale_factor=1)
        page.set_default_timeout(360000)
        errors=[];results={'errors':errors,'frames':{}}
        def error(e):
            errors.append(str(e));print('ERROR',str(e)[:1800],flush=True);report(folder,results)
        page.add_init_script("""window.addEventListener('webglcontextlost',()=>{
          if(!window.testingLoss08)console.error('lost drawing buffer');
          window.testingLoss08=false;
        },true)""")
        page.on('pageerror',error)
        page.on('console',lambda m:print('WARNING',m.text[:480],flush=True) if m.type=='warning' else None)
        page.on('crash',lambda _:error('Tab crashed'))
        page.on('console',lambda m:error(m.text) if m.type=='error' else None)
        page.on('response',lambda r:error(f'{r.status} {r.url}') if r.status>=400 else None)
        page.add_init_script("""const real=requestAnimationFrame.bind(window);
            window.requestAnimationFrame=f=>f.name==='tick'?0:real(f)""")
        scene=SHOTS[args.shots[0]][0]
        page.goto(f'http://127.0.0.1:{server.server_port}/episodes/ep08/?pureScene=1&scene={scene}&quality=fast')
        page.wait_for_function('window.EP08?.ready||document.querySelector("#loading")?.textContent.includes("未能启动")')
        assert not errors,errors
        results['device']=page.evaluate("""mode=>{
          if(renderer.cpu)throw Error('WebGL2 unavailable');
          cleanMode(true);
          if(!setQuality08(mode))throw Error('unsupported quality '+mode);
          const gl=renderer.getContext(),d=gl.getExtension('WEBGL_debug_renderer_info');
          return {mode,renderer:d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):'unknown',
           hdr:renderer.extensions.has('EXT_color_buffer_float'),browser:navigator.userAgent}
        }""",args.quality)
        print(results['device'],flush=True)
        for name in args.shots:
            page.evaluate('window.gc?.()')
            if name=='empty' and not page.evaluate('__WORLD__.pureScene'):
                page.keyboard.press('h')
            if name=='restored' and page.evaluate('__WORLD__.pureScene'):
                page.locator('#people').evaluate('b=>b.click()')
            if name in ('gi-off','gi-on') and page.evaluate('__WORLD__.gi')!=(name=='gi-on'):
                page.keyboard.press('g')
            result=page.evaluate("""([name,id,lens])=>{
              if(preview!==id)previewScene(id);
              if(name!=='empty'&&name!=='restored')__WORLD__.setPureScene(name!=='cast');
              if(name==='gi-on'||name==='gi-off'){
                if(__WORLD__.gi!==(name==='gi-on'))throw Error('GI shortcut');
              }else if(!__WORLD__.gi)__WORLD__.setGI(true);
              if(__WORLD__.pureScene!==!['cast','restored'].includes(name))throw Error('pure mode');
              setCamera(lens);elapsed=4;
              moves.forEach(m=>m(elapsed,.016));
              if(name==='pov'){
                survey(true);lookGround(.1,1.65,-4.999);
                if(!stands(feet.x,feet.z)||camera.position.y!==eye08)throw Error('eye');
              }
              if(name==='vase'){
                if(!stands(1.48,.72))throw Error('flower camera');
                orient([1.48,1.42,.72,-.067,.948,.45]);camera.fov=19;camera.updateProjectionMatrix()
              }
              if(name==='grazing'){
                if(!stands(1.29,3.6))throw Error('floor camera');
                orient([1.29,.185,3.6,1.1,.146,-4.55]);camera.fov=43;camera.updateProjectionMatrix()
              }
              const gl=renderer.getContext(),buf=new Uint8Array(4),start=performance.now();
              draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
              const syncMs=performance.now()-start;
              if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL error '+name);
              const meta={...inspection08(),syncMs,scene:id,shot,eye:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov,pure:empty08,gi:__WORLD__.gi};
              const image=canvas.toDataURL('image/png').split(',')[1];
              const probes=[];
              for(const [x,y] of [[.5,.5],[.81,.28],[.025,.96]]){
                gl.readPixels(Math.floor(meta.width*x),Math.floor(meta.height*y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
                probes.push(Array.from(buf));
              }
              Object.assign(meta,{probes,lost:gl.isContextLost(),error:gl.getError()});
              return {meta,image}
            }""",[name,*SHOTS[name]])
            print('buffer',name,result['meta']['probes'],flush=True)
            assert not result['meta']['lost'] and not result['meta']['error']
            data=base64.b64decode(result['image'])
            image=Image.open(io.BytesIO(data)).convert('RGB')
            if image.size!=expected or max(ImageStat.Stat(image).stddev)<=5:
                error(f'rejected frame {name}: {image.size} {image.getextrema()} {result["meta"]}')
                (folder/('failed-'+name+'.png')).write_bytes(data)
            assert image.size==expected==(result['meta']['width'],result['meta']['height'])
            assert max(ImageStat.Stat(image).stddev)>5
            (folder/(name+'.png')).write_bytes(data)
            results['frames'][name]=result['meta'];report(folder,results)
            print(name,result['meta']['syncMs'],result['meta']['calls'],result['meta']['triangles'],flush=True)
            assert not errors,errors
        for a,b in [('station','exterior'),('cast','empty'),('cast','restored'),('gi-off','gi-on')]:
            if {a,b}.issubset(args.shots):
                pair=compare(folder,(a,b));results[a+'-'+b]=pair;report(folder,results)
                assert bool(pair['bbox'])==(b not in ('restored','exterior')),(a,b,pair)
        if args.restore_check:
            interrupt(page,folder,results,args.shots[-1])
        if args.stress:
            results['stress']=page.evaluate("""count=>{
              // Include completion, not just JS command submission or PNG encoding.
              const gl=renderer.getContext(),p=new Uint8Array(4),dt=[];
              const start=camera.rotation.y;
              for(let i=0;i<count;i++){
               const t=performance.now();camera.rotation.y=start+.025*Math.sin(.3*i);
               draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
               if(gl.isContextLost()||gl.getError())throw Error('WebGL stress');
               dt.push(performance.now()-t);
              }
              dt.sort((a,b)=>a-b);
              return {...inspection08(),completedFrames:count,completedFPS:1000*count/dt.reduce((a,b)=>a+b,0),
                completedP95Ms:dt[Math.ceil(.95*count)-1],times:dt}
            }""",args.stress)
        report(folder,results);browser.close()
        assert not errors,errors
if __name__=='__main__': run()
