"""Reproduce the R19 camera gates on the frozen WASM mesh, with the production render passes."""
import argparse, json, time, os, functools, threading, hashlib
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument("source",type=Path)
parser.add_argument("output",type=Path)
parser.add_argument("views",nargs="*")
args=parser.parse_args()
views={
 'front':(0,-.11,1.152), 'profile':(-1.53,-.16,1.05),
 'full':(0,-.11,.218), 'half':(0,-.11,.366), 'back':(3.03,-.09,1.152),
 'oblique':(-.64,-.11,1.152), 'eye':(.69,-.16,2.15), 'reverse':(1.57,-.16,1.152),
 'full_back':(3.03,-.09,.218), 'full_oblique':(-.64,-.11,.218),
 'full_side':(-1.53,-.16,.218), 'half_back':(3.03,-.09,.366), 'half_side':(-1.53,-.16,.366),
 'half_reverse':(1.57,-.16,.366), 'half_oblique':(-.64,-.11,.366),'full_reverse':(1.57,-.16,.218),
 'side':(-1.53,-.16,1.152), 'frontal_eyes':(0,-.11,2.15)}
# Views used only with detail-native.py. Mark coordinates in millimetres.
close={
 'bracelet':(-1.08,-.048,1.83,[171,-682,-30]),
 'wrist':(1.20,-.10,1.78,[-174,-685,-32]),
 'sleeve':(-.97,-.158,1.15,[200,-479,-82]),
 'lapel':(.26,-.21,1.17,[0,-242,12]),
 'shoulder':(.98,-.18,.995,[-152,-327,-45]),
 'drape':(-.12,-.14,.62,[0,-466,7]),
 'pleat':(.36,-.126,.70,[0,-896,-30]),
 'shoes':(-.64,-.018,.762,[12,-1415,-52]),
 'jaw':(.45,-.07,1.95,[0,-87,8]),
 'temple':(-.93,-.04,2.38,[54,-26,-45])
}
cropped={
 'hand_side':(-1.53,-.16,.366,4.15,-.002,.382),
 'hand_reverse':(1.57,-.16,.366,4.15,.002,.382),
 'palm':(3.03,-.09,.366,4.15,-.198,.348),
 'hand_splay':(-.64,-.11,.366,4.15,.173,.379),
 'both':(0.,-.11,.366,1.91,0.,.309),
 'hand':(0.,-.11,.366,4.5,-.201,.354),
 'hand_l':(0.,-.11,.366,4.5,.201,.354),
 'shirt':(0.,-.11,.366,1.58,0.,.0),
 'shoulder_detail':(.48,-.12,.366,2.52,-.067,-.098),
 'waist':(-.36,-.11,.366,2.,.0,.203),
 'shoefit':(-.65,-.08,.218,2.5,0.,.298),
}
views.update({k:v[:3] for k,v in cropped.items()})
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
dest=args.output
dest.mkdir(parents=True,exist_ok=True)
if args.source.is_file():
 url=args.source.resolve().as_uri()
else:
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(args.source)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-gpu-watchdog','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--disable-vulkan-surface'])
 page=br.new_page(viewport=dict(width=int(os.environ.get("W",1120)),height=int(os.environ.get("H",640))),device_scale_factor=1)
 page.set_default_timeout(420000)
 errors=[]
 def log(m):
  if m.type=='error':errors.append(m.text[:1600])
  print(m.type,m.text[:1600],flush=True)
 page.on('console',log)
 page.on('pageerror',lambda e:(errors.append(str(e)),print(str(e),flush=True)))
 page.add_init_script('window.manualReview=true; window.checking=true;')
 page.goto(url+"?zoom="+str(views[args.views[0]][2]) if args.views else url)
 page.add_style_tag(content="#stage,canvas{width:100vw!important;height:100vh!important;max-height:none!important;top:0!important;transform:none!important}body>:not(#stage){visibility:hidden!important}")
 page.wait_for_function("window.lin||document.querySelector('[role=alert]').textContent")
 if not page.evaluate('!!window.lin'):raise RuntimeError(page.locator('[role=alert]').inner_text())
 page.add_style_tag(content='body>:not(#stage):not(canvas){visibility:hidden!important}')
 print('ready',br.version,flush=True)
 shots=[]
 assert page.evaluate('window.lin.input[9]===1')
 for label in args.views or views:
  t=time.monotonic()
  if label in close:
   yaw,pitch,crop,anchor=close[label]
   page.evaluate('([mark,zoom])=>{globalThis.detailMark=mark;globalThis.detailZoom=zoom}',[anchor,crop])
  else:
   page.evaluate('globalThis.detailMark=null')
   yaw,pitch,crop=views[label]
  if label in cropped:
   sc,x,y=cropped[label][3:]
   page.evaluate('([scale,x,y])=>{lin.crop(scale,-scale*x*innerHeight/innerWidth,-scale*y)}',[sc,x,y])
  prior=page.evaluate('()=>[lin.view.yaw,lin.view.pitch,lin.view.zoom]')
  meta=page.evaluate('([y,p,z])=>window.lin.shot(y,p,z)',[yaw,pitch,crop])
  if label in cropped and all(abs(a-b)<1e-5 for a,b in zip(prior,[yaw,pitch,crop])):
   page.evaluate('()=>lin.present()')
  if label in close:
   meta.update(page.evaluate("window.inspectView"))
  assert abs(meta["width"]-int(os.environ.get("W",1120))*1.35)<=1,meta
  assert page.evaluate('window.lin.input[9]')==1
  data=__import__('base64').b64decode(page.evaluate('document.querySelector("canvas").toDataURL().split(",")[1]'))
  (dest/(label+'.png')).write_bytes(data)
  assert len(data)>18000
  meta['sha256']=hashlib.sha256(data).hexdigest()
  shots.append(dict(label=label,**meta))
  print(label,round(time.monotonic()-t,2),meta,flush=True)
  (dest/'shots.json').write_text(json.dumps(shots,indent=2))
 assert len({m['sha256'] for m in shots})==len(shots)
 assert not errors,errors
 br.close()
if args.source.is_dir():server.shutdown()
