from pathlib import Path
import time,threading,http.server,socketserver,json,base64,hashlib,sys
from playwright.sync_api import sync_playwright
root=Path('otherworld_project').resolve();src=root/'ep07_next/v17_structure_integrated';out=root/'ep07_next/qa-v17-structure-auto1280';out.mkdir(exist_ok=True)
target=src/'EP07_镜像群岛_V15_review.html';target.write_bytes((src/'EP07_镜像群岛_V15_candidate.html').read_bytes());sha=hashlib.sha256(target.read_bytes()).hexdigest()
# Freeze light bytes alongside snapshot; no accidental subsequent live patch.
light=src/'ep07-lighting-v15-review.js';light.write_bytes((src/'ep07-lighting-v10.js').read_bytes())
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def log_message(self,*a):pass
s=socketserver.TCPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_address[1]}';errs=[];http=[];res={}
from PIL import Image
with sync_playwright() as p:
 for stations in [(1,2),(3,4),(5,6)]:
  b=p.chromium.launch(executable_path=str(root/'chromium_pkg/bin/chromium'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':1280,'height':800});page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);page.on('response',lambda r:http.append([r.status,r.url]) if r.status>=400 else None)
  t=time.monotonic();page.goto(base+'/ep07_next/v17_structure_integrated/'+target.name,wait_until='domcontentloaded',timeout=240000);page.wait_for_function("window.ep07?.ready",timeout=240000);page.wait_for_function("ep07.photoReady&&(!window.EP07BootStatus||ep07.photoState==='complete')",timeout=240000);page.evaluate("()=>{const q=document.querySelector('#quality');q.value='auto';q.dispatchEvent(new Event('change'));ep07.pauseRender=true}");page.add_script_tag(url=base+'/ep07_next/v17_structure_integrated/'+light.name);assert page.evaluate("EP07Lighting.apply(window,'day')")
  print('ready',stations,round(time.monotonic()-t,1),sha,flush=True)
  def viewport(w,h):
   page.set_viewport_size({'width':w,'height':h})
   try:page.wait_for_function("p=>ep07.renderer.domElement.width===p[0]&&ep07.renderer.domElement.height===p[1]&&(!ep07.getBootStatus||!ep07.getBootStatus().resizePending)",arg=[w,h],timeout=180000)
   except Exception:
    print('RESIZE FAILURE',page.evaluate("()=>({actual:[ep07.renderer.domElement.width,ep07.renderer.domElement.height],quality:document.querySelector('#quality')?.value,boot:ep07.getBootStatus?.(),adaptive:ep07.getAdaptiveResolutionState?.()})"),flush=True);raise
  def shot(n,cmd=None,high=False):
   print('capture-start',n,page.evaluate("()=>({viewport:[ep07.renderer.domElement.width,ep07.renderer.domElement.height],adaptive:ep07.getAdaptiveResolutionState?.(),boot:ep07.getBootStatus?.()?.resizePending})"),flush=True)
   if cmd:page.evaluate(cmd)
   high=False  # fixed native render resolution; no interpolation or upscale
   d=page.evaluate("hi=>{const uri=ep07.capture(hi);return {img:uri,pose:ep07.cam.position.toArray(),fov:ep07.cam.fov,stats:ep07.lifecycleStats?.(),truth:ep07.getState(),batch:ep07.fixedLocalBatchStats?.()}}",high)
   (out/f'{n}.png').write_bytes(base64.b64decode(d.pop('img').split(',')[1]));d['pixels']=list(Image.open(out/f'{n}.png').size);assert d['pixels']==([1600,1000] if high else [1280,800]);res[n]=d;print(n,flush=True)
   (out/'partial-summary.json').write_text(json.dumps({'sha256':sha,'lightSHA':hashlib.sha256(light.read_bytes()).hexdigest(),'shots':res,'errors':errs,'httpErrors':http},ensure_ascii=False,indent=2))

  def station(st):page.evaluate("id=>Array.from(document.querySelectorAll('[data-station]')).find(e=>Number(e.dataset.station)===id).click()",st);page.wait_for_function("(()=>{const x=ep07.lifecycleStats?.();return !x||(!x.photoDrainBusy&&x.queuedPhoto===0)})()",timeout=240000)
  for st in stations:
   station(st); print('station-ready',st,flush=True)
   for mode in ['upper','lower']:
    page.evaluate(f"document.querySelector('[data-mode={mode}]').click()")
    for cam,prefix in ([('hero','island'),('dock','dock'),('work','work'),('passenger','passenger')] if False else [('hero','island'),('work','work')]):
     if cam=='passenger':page.evaluate("ep07.setCamera('passenger');ep07.setPassengerView?.('towardShore')")
     else:page.evaluate(f"ep07.setCamera('{cam}')")
     shot(f'{prefix}{st}_{mode}',high=(cam=='hero' and mode=='upper'))
    if st in [1,6]:shot(f'waterline{st}_{mode}',"ep07.setCamera('waterline')")
   if False:
    page.evaluate("document.querySelector('[data-mode=upper]').click()")
    for c in ['corridor','cabin','keys','routechart']:shot(c,f"ep07.setCamera('{c}')")
    shot('vessel',"ep07.setShipExteriorView('angle')",True);shot('vessel-side',"ep07.setShipExteriorView('side')")
   if False:
    for f in ['A','B']:shot('mirror_'+f,f"ep07.previewStage2('{f}')",True)
   if False:
    page.evaluate("document.querySelector('[data-mode=upper]').click()")
    for tm in [1642,1651,1668]:shot('terminal_'+str(tm),f"ep07.game.seek({tm},{{replay:true}});ep07.draw();ep07.setCamera('terminal')")
    shot('terminal_slots',"ep07.setTerminalFraming('slots')",True);station(4)
   if False:
    page.evaluate("document.querySelector('[data-mode=lower]').click()")
    shot('red_sign_actual_eye',"ep07.setCamera('detail')",True)
   if False:
    # Real same cargo asset at end of independent technical equipment demonstration; not scoring.
    for face,mode in [('A','upper'),('B','lower')]:
     page.evaluate(f"document.querySelector('[data-mode={mode}]').click()")
     page.evaluate(f"()=>{{const e=ep07.st[5].{face}.cargoDemo;e.seek(e.duration);const v=e.cameraAt();const g=ep07.st[5].{face}.group;g.updateWorldMatrix(true,false);ep07.cam.position.copy(g.localToWorld(new THREE.Vector3(...v.eye)));ep07.cam.lookAt(g.localToWorld(new THREE.Vector3(...v.target)));ep07.cam.fov=v.fov||52;ep07.cam.updateProjectionMatrix();}}")
     shot('warehouse_'+face,high=True)
  b.close()
 print('ERRORS',errs,'HTTP',http,flush=True);(out/'summary.json').write_text(json.dumps({'sha256':sha,'lightSHA':hashlib.sha256(light.read_bytes()).hexdigest(),'shots':res,'errors':errs,'httpErrors':http},ensure_ascii=False,indent=2));assert not errs and not http
