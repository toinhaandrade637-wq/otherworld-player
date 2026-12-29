from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import time,base64,json,math,os,argparse,shutil,subprocess,tempfile
parser=argparse.ArgumentParser(description='Real EP07 unified-page V44 verification; no screenshot substitutes')
parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1],help='Project web root containing index.html and episodes/')
parser.add_argument('--out',type=Path,default=Path(os.environ.get('ARTIFACT_DIR',Path(tempfile.gettempdir())/'ep07-v44-portal-test')))
parser.add_argument('--browser',default=os.environ.get('CHROMIUM_BIN'),help='Chromium executable (optional)')
parser.add_argument('--mode',choices=['all','auto','terminal','fault','walk'],default='all')
args=parser.parse_args();root=args.root.resolve();out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
assert (root/'index.html').is_file() and (root/'episodes/ep07/v38/index.html').is_file(),root
def browser_path():
 candidates=[args.browser,shutil.which('chromium'),shutil.which('google-chrome'),str(Path(tempfile.gettempdir())/'chromium')]
 for c in candidates:
  if not c:continue
  try:
   if subprocess.run([c,'--version'],capture_output=True,timeout=5).returncode==0:return c
  except (OSError,subprocess.TimeoutExpired):pass
 return None
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)));Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_address[1])+'/#ep07'
# Explicit QA-only injected mechanical fault; real page and actual mechanism still build.
fault_injection="""(()=>{let V;Object.defineProperty(window,'EP07KeyCustodyV40',{configurable:true,get(){return V},set(v){V=v;if(!v?.create)return;const c=v.create;v.create=(...a)=>{const q=c(...a);if(!q)return q;const sample=q.sample;q.sample=(t,opt)=>{if(window.__fault44&&t>=.20)return {...q.status(),phase:'blocked',elapsed:t,blocked:'QA注入实际交接控制故障'};return sample(t,opt);};return q;};}});})();"""
def data(frame):
 return frame.evaluate("()=>({route:ep07.track38.state(),physical:ep07.keyCustodyStatus(),draw:ep07.framePacingState(),ready:ep07.getBootStatus()})")
def choose(page,frame):
 page.locator('[data-tool="route"]').click(timeout=90000)
 page.locator('#pathList input').fill('周之之的原钥',timeout=90000)
 page.locator('#pathList button').filter(has_text='周之之的原钥交给程希').first.click(timeout=90000)
 id=frame.evaluate("ep07.track38.list().find(p=>p.shot==='keycustody')?.id");frame.wait_for_function("id=>ep07.track38.state()?.id===id",arg=id,timeout=90000)
def snapshot(page,frame,tag):
 r=frame.evaluate("()=>{let s=performance.now(),png=ep07.capture(false);return {png,ms:performance.now()-s,route:ep07.track38.state(),phase:ep07.keyCustodyStatus()?.phase,actual:ep07.lastCaptureBuffer}}")
 (out/(tag+'.png')).write_bytes(base64.b64decode(r.pop('png').split(',',1)[1]));print('CAP',tag,r,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=browser_path(),headless=True,args=['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 try:
  page=b.new_page(viewport={'width':1120,'height':720},device_scale_factor=1);page.add_init_script(fault_injection);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' else None)
  t=time.monotonic();page.goto(url,wait_until='domcontentloaded',timeout=120000);page.wait_for_function('()=>window.OWStudio?.getState?.().ready===true',timeout=180000);frame=page.frames[1];print('READY',time.monotonic()-t,frame.evaluate('ep07.getBootStatus()'),flush=True)
  if args.mode in ('all','auto'):
   choose(page,frame);print('START',data(frame)['route'],flush=True)
   # The actual existing speed control; avoid synthetic time jumps.
   for i in range(2):
    page.locator('#pathSpeed').click(timeout=90000)
   print('SPEED',data(frame)['route']['speed'],flush=True)
   seen={};start=time.monotonic();times=[]
   while time.monotonic()-start<240:
    d=data(frame);r=d['route'];x=d['physical'];g=r.get('guideHold')
    if r.get('trackError'):raise AssertionError(r)
    if g and g['phase']=='shown' and g['label'] not in seen:
     seen[g['label']]={'t':r['t'],'phase':x['phase'],'owner':x['nativeOwner'],'uuid':x['keyUUID']};print('GUIDE',len(seen),seen[g['label']],g['label'],flush=True)
     if len(seen) in (1,4,9):
      page.screenshot(path=str(out/('portal-stage-'+str(len(seen))+'.png')),timeout=60000);snapshot(page,frame,'stage-'+str(len(seen)))
    if not r['playing'] and x['phase']=='received' and len(seen)==9 and g and g['phase']=='shown':break
    page.wait_for_timeout(160)
   d=data(frame); print('END',d['route'],d['physical']['phase'],len(seen),flush=True);assert len(seen)==9 and d['physical']['phase']=='received' and len({q['uuid'] for q in seen.values()})==1
   page.locator('#pathEnd').click(timeout=90000)
  if args.mode=='terminal':
   choose(page,frame)
   frame.evaluate("()=>{const a=ep07.track38;if(a.state().playing)a.toggle();}");frame.wait_for_function("()=>!ep07.track38.state()?.guideHold||ep07.track38.state().guideHold.phase==='shown'",timeout=90000);assert frame.evaluate("()=>{const a=ep07.track38;a.seek(5.975);a.toggle();return a.state().guideManual===true;}")
   frame.wait_for_function("()=>ep07.track38.state()?.guideHold?.phase==='shown'&&ep07.keyCustodyStatus()?.phase==='received'",timeout=120000)
   r=data(frame);print('TERMINAL_ACTUAL_FRAME_AFTER_MANUAL_SEEK',r['route'],r['physical']['phase'],r['physical']['keyUUID'],flush=True)
   assert r['route']['guideManual'] and not r['route']['playing']
   page.screenshot(path=str(out/'terminal-portal.png'),timeout=60000);snapshot(page,frame,'terminal-real-canvas')
   page.locator('#pathEnd').click(timeout=90000)
  if args.mode in ('all','fault'):
   frame.evaluate('window.__fault44=true');choose(page,frame)
   frame.wait_for_function('()=>Boolean(ep07.track38.state()?.trackError)',timeout=90000);r1=data(frame)['route'];page.wait_for_function('()=>document.querySelector("#pathPhase").textContent.includes("已停止")',timeout=90000);page.wait_for_timeout(1000);r2=data(frame)['route'];print('FAULT',r1,r2,'portal caption',page.locator('#pathMeta').inner_text(),flush=True);assert not r1['playing'] and r1['t']==r2['t'] and 'QA' in r1['trackError']
   page.locator('#pathEnd').click(timeout=90000)
  if args.mode in ('all','walk'):
   page.locator('[data-tool="cameras"]').click(timeout=90000)
   # Real camera chooser remains the single portal; use a known dock camera label.
   print('CAM LIST',page.locator('#panel-body').inner_text()[:600],flush=True)
   # Select actual upper dock camera in existing tool, then walk.
   page.locator('#panel-body button').filter(has_text='靠泊全景 · 上面').first.click(timeout=90000)
   page.locator('#panel-close').click(timeout=90000) if page.locator('#panel-close').is_visible() else None
   page.locator('#portal-walk').click(timeout=90000);frame.wait_for_function('()=>ep07.islandWalk.active',timeout=90000)
   w0=frame.evaluate('ep07.islandWalkState()');print('WALK0',w0,flush=True);assert frame.evaluate('document.activeElement?.tagName')=='CANVAS'
   w=w0
   for key in ('w','d','a','s'):
    page.keyboard.down(key);page.wait_for_timeout(900);page.keyboard.up(key);w=frame.evaluate('ep07.islandWalkState()')
    if math.dist(w0['position'],w['position'])>.1:break
   print('WALK1',w,flush=True);assert math.dist(w0['position'],w['position'])>.1
  print('ERRORS',errors,flush=True)
 finally:b.close();server.shutdown()
