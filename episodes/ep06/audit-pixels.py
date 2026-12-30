"""Playwright WebGL2 checks. No module, scene geometry or shader substitution.
Runs at the supplied viewport. Captures use the same canvas as the still button.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, base64, time, json, http.server, threading, functools, statistics, math

root=Path(__file__).resolve().parents[2]
out=Path(os.environ.get("OUT","ep06-pixels"))
out.mkdir(exist_ok=True,parents=True)
width,height=int(os.getenv("W","1920")),int(os.getenv("H","1080"))
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
params=os.getenv("QUERY","full&pureScene=1")
errors=[]
records={}
with sync_playwright() as q:
 args=['--js-flags=--max-old-space-size=410','--disable-accelerated-2d-canvas','--disable-gpu-rasterization','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-gpu-watchdog']
 if os.getenv('SINGLE_PROCESS'):args += ['--single-process','--no-zygote']
 if os.getenv('SOFTWARE'):args+=['--use-angle=swiftshader','--enable-unsafe-swiftshader']
 browser=q.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=args)
 p=browser.new_page(viewport=dict(width=width,height=height),device_scale_factor=float(os.getenv('DPR','1')))
 p.on("console",lambda e: print(e.text,flush=True) if e.text.startswith("Timing ") else None)
 def fault(e):
  print("ERROR",str(e)[:780],flush=True);errors.append(str(e))
 p.on('console',lambda e:fault(e.text) if e.type=='error' or ('GL_INVALID' in e.text or 'CONTEXT_LOST' in e.text) else None)
 p.on('pageerror',fault)
 # A single authoring clock for A/B comparisons. No animation advances
 # between the two shutter releases. The full render still runs each time.
 p.add_init_script("""window.requestAnimationFrame=f=>{window.nextFrame=f;return 1};
 window.tick=1;window.advanceBy=dt=>{tick+=dt;nextFrame(tick)}""")
 t=time.monotonic()
 p.goto(f"http://127.0.0.1:{server.server_port}/episodes/ep06/?{params}",timeout=540000)
 p.wait_for_function('window.EP06?.ready===true',polling=200,timeout=420000)
 assert not errors and p.evaluate("EP06.ready && __WORLD__.pureScene && !EP06.inspect().render.cpu")
 print('Ready',round(time.monotonic()-t,2),flush=True)
 def record(name,command=''):
  t=time.monotonic()
  raw,stats,err=p.evaluate("""()=>{"""+command+"""
   const c=document.querySelector('canvas'),gl=c.getContext('webgl2');
   const raw=EP06.capture('image/png');
   return [raw,__WORLD__.diagnostics,gl.getError()]
  }""")
  assert err==0 and not errors,errors
  data=base64.b64decode(raw.split(',')[1])
  assert int.from_bytes(data[16:20],'big')==stats['width']
  assert int.from_bytes(data[20:24],'big')==stats['height']
  (out/(name+'.png')).write_bytes(data)
  if not stats['figures']:assert not stats['actors'] and not stats['figural']
  records[name]=stats
  (out/'pixels.json').write_text(json.dumps(records,indent=2))
  print(name,round(time.monotonic()-t,2),'s',stats['width'],stats['height'],stats['calls'],stats['triangles'],flush=True)
  return data
 def aim(id):
  assert p.evaluate('id=>EP06.setCamera(id)',id)
 def h():
  p.keyboard.press('h')
 def click():
  p.locator('#actors').dispatch_event('click')
 def same(a,b):assert a==b,'same-frame repeat changed colour or left a shadow'
 if not os.getenv('BENCH_ONLY'):
  aim('river')
  record('01-river')
  aim('scale')
  record('02-pov',"EP06.invoke('space:walk');")
  assert abs(records['02-pov']['eye'][1]-1.68)<1e-6
  p.evaluate("EP06.invoke('space:leave')")
  for name,id in [('03-detail','tea'),('04-grazing','grazing')]:
   aim(id);record(name)
  aim('pawn')
  empty=record('05-empty')
  h();assert not p.evaluate('__WORLD__.pureScene')
  cast=record('05-cast');assert empty!=cast
  click();assert p.evaluate('__WORLD__.pureScene')
  same(empty,record('05-return'))
  aim('dream')
  bright=record('06-gi')
  p.keyboard.press('g')
  dim=record('06-direct')
  assert bright!=dim and not p.evaluate('__WORLD__.gi')
  p.evaluate('__WORLD__.setGI(true)')
  if os.getenv("EXTRA"):
   for id in os.getenv("EXTRA").split():
    aim(id);record('07-'+id)
  if os.getenv("DAY"):
   aim("scale");record("08-day","EP06.invoke('light:day');")
 if os.getenv('BENCH'):
  bench=p.evaluate("""async ([n,profile])=>{
   const w=__WORLD__,gl=document.querySelector('canvas').getContext('webgl2');
   const sample=new Uint8Array(4),times=[],counts=[];
   EP06.invoke('light:night');w.setQuality(profile);EP06.setCamera('scale');EP06.invoke('space:walk');
   advanceBy(16);
   window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}));
   const origin=EP06.inspect().feet,first=w.diagnostics.frames;
   for(let i=-2;i<n;i++){
    let t=performance.now();
    advanceBy(33.34);
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
    if(i>=0){
     times.push(performance.now()-t);
     const {calls,triangles,reflections}=w.diagnostics;
     counts.push({calls,triangles,reflections});
     console.log("Timing "+(i+1)+"/"+n+" "+times[i].toFixed(2)+" ms "+calls+" calls "+triangles+" tris")
    }
   }
   window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}));
   return {counts,origin,arrival:EP06.inspect().feet,frames:w.diagnostics.frames-first,times,stats:w.diagnostics,error:gl.getError()}
  }""",[int(os.environ['BENCH']),os.getenv("BENCH_QUALITY","quality")])
  a=bench['times'];bench.update(fps=1000/statistics.mean(a),p95=sorted(a)[math.ceil(len(a)*.95)-1])
  assert not bench['error'] and bench['frames']==len(a)+2 and bench['origin']!=bench['arrival']
  print("BENCH",bench,flush=True)
  (out/'bench.json').write_text(json.dumps(bench,indent=2))
 if os.getenv("UHD"):
  aim("river")
  record("09-4k","EP06.invoke('light:night');__WORLD__.setQuality('4k');")
  assert max(records['09-4k']['width'],records['09-4k']['height'])==3840
 assert not errors,errors
 (out/'errors.json').write_text(json.dumps({"pageAndConsole":errors,"webgl":0}))
 print('Complete, console and WebGL errors',len(errors),flush=True)
 browser.close()
