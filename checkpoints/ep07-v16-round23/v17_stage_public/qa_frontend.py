#!/usr/bin/env python3
"""Run V17 actual local root/split frontend acceptance. Serial actual GPU only.
Requires local QA root projection (matching gallery, no upload files). Does not publish.
Writes frontend-record.json with real hash-bound evidence, false on not-run/failure."""
from pathlib import Path,PurePosixPath
import argparse,http.server,socketserver,threading,urllib.parse,time,json,hashlib,traceback,base64,mimetypes,math
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat,ImageChops
from public_acceptance import REQUIRED_FRONT,ROOT_FILES,gallery_binding,binding_digest
h=Path(__file__).resolve().parent;work=h.parent;project=work.parent
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--stage',type=Path,required=True);p.add_argument('--base',type=Path,default=work/'v16_publish');p.add_argument('--out',type=Path,required=True);p.add_argument('--renderer',choices=['software','hardware'],default='software');p.add_argument('--width',type=int,default=800);p.add_argument('--height',type=int,default=500);p.add_argument('--timeout',type=int,default=480000,help='Browser operation wait only; actual application and diagnostic fences stay 120s');a=p.parse_args()
root=a.stage.resolve();overlay=root/'overlay';base=a.base.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);assert not any(out.iterdir()),'QA output must be empty'
load=lambda p:json.loads(Path(p).read_text('utf8'));sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();stage=load(root/'stage-report.json');assert stage['qaRootProjection'] is True and not stage['published'] and not stage['rootDefaultSwitchStaged'] and not (root/'upload-files.json').exists()
assert stage['sourceSHA256']=='55972cf128e5c9beb459afb3359a53ffd28e31517a9d2fe9f4e3ab9e6a8b9a74'
assert sha(overlay/'episodes/ep07/v17/index.html')==stage['wrapperSHA256'];assert sha(overlay/'tools/ep07-lighting-v17.js')==stage['lightSHA256'];assert all(sha(overlay/n)==v['sha256'] for n,v in stage['files'].items())
checks={i:{'id':i,'actual':False,'passed':False,'artifacts':[]} for i in REQUIRED_FRONT};report={'sources':{k:stage[k] for k in ['sourceSHA256','wrapperSHA256','lightSHA256']},'rendererRequested':a.renderer,'checks':checks,'steps':[],'errors':[],'httpErrors':[],'requestFailures':[],'complete':False,'passed':False,'notes':'Local actual prospective portal, not published. Each input is trusted browser UI or pointer/wheel; JS evaluations only observe, instrument render/capture, or pause renderer as explicit resize regression condition. No API setCamera/invoke or synthetic click.'}
def write(name,obj):q=out/name;q.write_text(json.dumps(obj,indent=2,ensure_ascii=False,default=str));return q
def flush():
 write('report.json',report);write('frontend-record.json',{**report['sources'],'scope':'actual-split-portal-runtime-local-stage','checks':list(checks.values()),'rootFilesSHA256':report.get('rootFilesSHA256',{}),'rootFilesActuallyServedSHA256':report.get('rootFilesActuallyServedSHA256',{}),'galleryAssetsSHA256':report.get('galleryAssetsSHA256'),'rootBindingSHA256':report.get('rootBindingSHA256')})
def require(ok,msg):
 if not ok:raise AssertionError(msg)
def step(label,data):report['steps'].append({'label':label,'data':data});flush();print(label,str(data)[:260],flush=True)
def passed(i,data,paths=()):
 # Evidence must be actual and persisted first; never labels an exception pass.
 q=write(i+'.json',data);arts=[q,*[Path(z) for z in paths]];checks[i].update(actual=True,passed=True,artifacts=[{'relative':str(f.relative_to(out)),'sha256':sha(f)}for f in arts]);flush();print('PASS',i,flush=True)
flush()
def resolve(path):
 u=PurePosixPath(urllib.parse.unquote(urllib.parse.urlsplit(path).path).lstrip('/'));require(not u.is_absolute() and '..' not in u.parts and '\\' not in str(u),'unsafe request')
 if not u.parts:u=PurePosixPath('index.html')
 for d in [overlay,base]:
  f=(d/u).resolve()
  if f.is_file() and f.is_relative_to(d):return f
 return None
rootfiles={n:sha(resolve(n)) for n in ROOT_FILES};galbind=gallery_binding(stage['files']);bind=binding_digest(rootfiles,galbind)
require(stage.get('rootBinding')=={'rootFilesSHA256':rootfiles,'galleryAssetsSHA256':galbind,'rootBindingSHA256':bind},'prospective root binding mismatch')
report.update(rootFilesSHA256=rootfiles,rootFilesActuallyServedSHA256={},galleryAssetsSHA256=galbind,rootBindingSHA256=bind);flush()
class Handler(http.server.BaseHTTPRequestHandler):
 def do_HEAD(self):self.respond(False)
 def do_GET(self):self.respond(True)
 def respond(self,body):
  try:f=resolve(self.path)
  except AssertionError:self.send_error(403);return
  if not f:self.send_error(404);return
  rootpath=urllib.parse.urlsplit(self.path).path.lstrip('/')
  if body and rootpath in ROOT_FILES:
   actual=sha(f)
   if actual!=rootfiles[rootpath]:self.send_error(500,'staged root identity changed');return
   report['rootFilesActuallyServedSHA256'][rootpath]=actual
  self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(f.name)[0] or 'application/octet-stream');self.send_header('Content-Length',str(f.stat().st_size));self.end_headers()
  if body:
   try:
    with f.open('rb') as x:
     while (b:=x.read(262144)):self.wfile.write(b)
   except (BrokenPipeError,ConnectionResetError):pass
 def log_message(self,*a):pass
class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True;daemon_threads=True
srv=Server(('127.0.0.1',0),Handler);threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_address[1]}'
INIT="""(()=>{window.__owQATrusted=[];window.__owQAElementTiming=[];document.addEventListener('click',ev=>{const t=ev.target.closest?.('button,a');if(!t)return;window.__owQATrusted.push({trusted:ev.isTrusted,ts:ev.timeStamp,id:t.id||null,scene:t.dataset.scene||null,action:t.dataset.portalAction||null,tool:t.dataset.tool||null,text:t.textContent?.trim().slice(0,160)});if(window.__owQATrusted.length>200)window.__owQATrusted.shift();},true);try{const o=new PerformanceObserver(l=>{for(let e of l.getEntries())if(e.identifier?.startsWith('ow-stage-preview-'))window.__owQAElementTiming.push({identifier:e.identifier,renderTime:e.renderTime,loadTime:e.loadTime,startTime:e.startTime})});o.observe({type:'element',buffered:true});}catch(_){} })()"""
try:
 with sync_playwright() as pw:
  flags=['--no-sandbox','--disable-dev-shm-usage']+(['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'] if a.renderer=='software' else [])
  exe=project/'chromium_pkg/bin/chromium';browser=pw.chromium.launch(executable_path=str(exe) if exe.exists() else None,headless=True,args=flags)
  ctx=browser.new_context(viewport={'width':a.width,'height':a.height},device_scale_factor=1,accept_downloads=True);page=ctx.new_page();page.set_default_timeout(a.timeout);page.add_init_script(INIT)
  page.on('pageerror',lambda e:report['errors'].append(str(e)));page.on('console',lambda m:report['errors'].append(m.text) if m.type=='error' else None);page.on('response',lambda r:report['httpErrors'].append([r.status,r.url]) if r.status>=400 else None);page.on('requestfailed',lambda r:report['requestFailures'].append({'url':r.url,'error':r.failure}))
  t=time.monotonic();page.goto(url+'/index.html#ep07',wait_until='domcontentloaded',timeout=a.timeout)
  page.wait_for_function("OWStudio.getState().ready===true&&OWStudio.getState().boot?.firstPresented===true&&document.querySelector('#stage-poster').hidden===true",timeout=a.timeout)
  def current_frame(expected='/episodes/ep07/v17/index.html'):
   q=next((f for f in page.frames if f!=page.main_frame and urllib.parse.urlsplit(f.url).path==expected),None);require(q is not None,'actual expected live child frame not found '+expected);return q
  f=current_frame();f.wait_for_function('window.ep07?.ready===true&&ep07.getBootStatus().firstPresented',timeout=a.timeout)
  def snap():return f.evaluate('()=>OWV17QA.state()')
  def root_click(selector):
   n=page.evaluate('window.__owQATrusted.length');page.locator(selector).click(timeout=a.timeout);return trusted(n)
  def trusted(n):
   page.wait_for_function('n=>window.__owQATrusted.length>n',arg=n,timeout=a.timeout);events=page.evaluate('n=>window.__owQATrusted.slice(n)',n)
   # Capture itself triggers an untrusted synthetic download-anchor click after
   # the actual trusted root button. Verify the FIRST dispatch and preserve
   # subsequent evidence; never let the synthetic anchor masquerade as input.
   ev=events[0];require(ev['trusted'] is True,'first root click not trusted');require(sum(x['trusted'] is True for x in events)==1,'ambiguous trusted root dispatch');return {**ev,'subsequentClickEvents':events[1:]}
  def screenshot(name,check_nonflat=True):
   q=out/(name+'.png');cdp=ctx.new_cdp_session(page);data=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False})['data'];cdp.detach();q.write_bytes(base64.b64decode(data));im=Image.open(q).convert('RGB');W,H=im.size;roi=im.crop((int(W*.18),int(H*.26),int(W*.65),int(H*.68)));st=ImageStat.Stat(roi);sd=sum(st.stddev)/3
   if check_nonflat:require(sd>3.5,'composited scene blank/flat '+name)
   return q,{'size':[W,H],'roiMean':st.mean,'roiStdDev':sd,'sha256':sha(q)}
  def pixelchange(p0,p1):
   a0=Image.open(p0).convert('RGB');a1=Image.open(p1).convert('RGB');require(a0.size==a1.size,'pixel comparison unequal size');w,h=a0.size;box=(int(w*.19),int(h*.25),int(w*.65),int(h*.67));d=ImageChops.difference(a0.crop(box),a1.crop(box));return sum(ImageStat.Stat(d).mean)/3
  # Actual source timeline. Boot first mark is GPU fence + two RAF, not HTML load.
  first=page.evaluate("()=>({root:OWPortalTiming,externalElementTiming:window.__owQAElementTiming,boot:OWStudio.getState().boot,posterHidden:document.querySelector('#stage-poster').hidden})");first['wallFromGotoSec']=time.monotonic()-t;require(first['boot']['firstPresented'] and first['posterHidden'] and first['boot']['frame']['draws']>0 and first['boot']['frame']['triangles']>0,'actual first frame invalid');step('first_presented',first)
  f.evaluate('('+ (h/'runtime-observer.js').read_text()+')()')
  shot0,info0=screenshot('actual_desktop_first_presented');step('first_compositor',info0)
  # Browser actual resource entries and DOM order: defer three maps after the
  # real first frame, then actual map binding and complete fence. No fallback pass.
  f.wait_for_function("ep07.photoReady===true&&ep07.photoState==='complete'",timeout=a.timeout);page.wait_for_function("OWStudio.getState().boot?.photo==='complete'",timeout=a.timeout);f.wait_for_function("(()=>{const s=ep07.lifecycleStats();return !s.photoDrainBusy&&!s.queuedPhoto})()",timeout=a.timeout)
  resources=f.evaluate("()=>({boot:ep07.getBootStatus(),entries:performance.getEntriesByType('resource').map(x=>({file:new URL(x.name).pathname.split('/').pop(),start:x.startTime,end:x.responseEnd,transfer:x.transferSize})),scripts:[...document.scripts].filter(s=>s.src.includes('/src/')).map(s=>({name:new URL(s.src).pathname.split('/').pop(),async:s.async}))})")
  ordered=[n for n in stage['sourceScripts'] if n not in stage['deferred']];parser_order=[q['name'] for q in resources['scripts'] if not q['async']];require(parser_order==ordered,'actual split parser order mismatch');require({q['name'] for q in resources['scripts']}==set(stage['sourceScripts']),'actual split missing modules');require(parser_order.index('terrain_clip.js')<parser_order.index('islands.js'),'actual terrain dependency mismatch')
  first_ms=resources['boot']['started']+resources['boot']['marks']['firstPresented'];rr={q['file']:q for q in resources['entries']};require(all(n in rr and rr[n]['start']>=first_ms for n in stage['deferred']),'deferred actual requests not after first presented');passed('split_boot_order',resources,[shot0])
  mats=f.evaluate("""()=>{let scans=new Set(),wood=new Set(),rock=[],ship=[],bed=[];ep07.scene.traverse(o=>{let m=o.material;if(!o.isMesh||!m)return;if(m.userData?.ep07Scan)scans.add(m);if(m.userData?.epWTPhotoUniforms)wood.add(m);if(m.userData?.ep07BedPhoto)bed.push(!!m.userData.ep07BedPhoto);if(m.userData?.ep07PhotoRock)rock.push({name:m.name,map:!!m.map,normal:!!m.normalMap});if(m.userData?.ep07PhotoPBR)ship.push({name:m.name,map:!!m.map,normal:!!m.normalMap});});return{photo:ep07.photoState,boot:ep07.getBootStatus(),scan:[...scans].map(m=>({map:!!m.map?.image?.width,normal:!!m.normalMap?.image?.width,arm:!!m.roughnessMap?.image?.width})),board:[...wood].map(m=>({ready:m.userData.epWTPhotoUniforms.ready.value,mapped:!!m.userData.epWTPhotoUniforms.albedo.value})),rock,bed: ['A','B'].map(face=>!!ep07.st[0][face].group.getObjectByName('V2 continuous coastal bedrock')?.material?.userData?.ep07BedPhoto),ship,photoResult:ep07.photoResult,rockResult:ep07.rockResult,plankResult:ep07.plankResult,lifecycle:ep07.lifecycleStats()};}""")
  require(mats['photo']=='complete' and mats['boot']['marks'].get('photoPresented',0)>=mats['boot']['marks'].get('photoSetupComplete',1),'photoComplete has actual real fence/mark');require(mats['scan'] and all(q['map'] and q['normal'] and q['arm'] for q in mats['scan']),'actual scan photos not bound');require(mats['board'] and all(q['ready']==1 and q['mapped'] for q in mats['board']),'actual fitted timber photograph binding missing');require(mats['bed']==[True,True],'actual both bedrock photograph bindings missing');require(not mats['lifecycle']['photoDrainBusy'],'photo still draining at complete sample')
  shotP,infoP=screenshot('actual_photo_complete');passed('split_photo_ready',{'material':mats,'image':infoP},[shotP])
  # Real actual browser root capture button. Observer logs exact original
  # framebuffer return; real PNG download must agree, no calling capture API.
  def root_capture(label):
   page.wait_for_function("OtherworldCapture.mode()==='live'&&OtherworldCapture.ready()&&!document.querySelector('[data-portal-action=capture]').disabled&&document.querySelector('#stage-poster').hidden",timeout=a.timeout);before=f.evaluate('OWV17QA.captures.length');n=page.evaluate('window.__owQATrusted.length')
   with page.expect_download(timeout=a.timeout) as d:page.locator('[data-portal-action=capture]').click(timeout=a.timeout)
   event=trusted(n);require(event['action']=='capture','wrong portal button');download=d.value;file=out/(label+'_download.png');download.save_as(file);require(download.failure() is None,'actual download failure');require('静态预览' not in download.suggested_filename and '材质回退' not in download.suggested_filename,'not fully loaded live capture')
   f.wait_for_function('n=>OWV17QA.captures.length===n+1&&!OWV17QA.capturePending',arg=before,timeout=a.timeout);row=f.evaluate('()=>OWV17QA.captures.at(-1)');require(not row.get('error') and row.get('gpu') and row['doubleRAF']>=row['gpu']['at']>=row['returned'],'actual native captured frame fence missing')
   native=out/(label+'_native_source.png');native.write_bytes(base64.b64decode(row.pop('dataURL').split(',')[1]));im=Image.open(file).convert('RGBA');orig=Image.open(native).convert('RGBA');require(im.size==orig.size==tuple(row['state']['native']),'actual download/native canvas size mismatch');require(im.tobytes()==orig.tobytes(),'download differs from actual native capture pixels');require(sum(ImageStat.Stat(im.convert('RGB')).stddev)/3>3.5,'native capture blank')
   return {'label':label,'downloadName':download.suggested_filename,'trusted':event,'pixelExact':True,'samePNGBytes':sha(file)==sha(native),'nativeSize':im.size,'render':row,'downloadSHA':sha(file),'sourceSHA':sha(native)},[file,native]
  upper,upperFiles=root_capture('upper');require(upper['render']['state']['cam'][1]>0,'upper capture not actual upper side');passed('portal_capture_button',upper,upperFiles)
  def arm(q):f.evaluate('q=>OWV17QA.arm(q)',q)
  def get_observed():
   f.wait_for_function('OWV17QA.result!==null||OWV17QA.error!==null',timeout=a.timeout);r=f.evaluate('()=>({result:OWV17QA.result,error:OWV17QA.error})');require(not r['error'],str(r['error']));o=r['result'];require(o['gpu']['at']>=o['submitted'] and o['doubleRAF']>=o['gpu']['at'],'actual post-input fence missing')
   if o.get('event'):require(o['event']['trusted'] and o['started']>=o['event']['at'],'observed main frame preceded real input')
   if not o['samePresentationRevision']:
    oldrev=o['state']['boot']['viewportRevision']
    f.wait_for_function("r=>EP07BootStatus.viewportRevision>r&&EP07BootStatus.presentedViewportRevision===EP07BootStatus.viewportRevision&&!EP07BootStatus.resizePending",arg=oldrev,timeout=a.timeout)
    final=snap();rframe=final['boot'].get('resizeFrame',{});require(not final['boot']['resizePending'] and final['boot']['presentedViewportRevision']==final['boot']['viewportRevision'] and rframe.get('revision')==final['boot']['viewportRevision'] and [rframe.get('width'),rframe.get('height')]==final['native'],'superseding resize actual presentation proof missing')
    require(final['cam']==o['state']['cam'] and final['quat']==o['state']['quat'] and final['station']==o['state']['station'] and final['mode']==o['state']['mode'] and final['elapsed']==o['state']['elapsed'],'superseding render changed tested input state')
    o['presentationEvidence']='first main GPU completed but superseded; latest real app resize fence + same tested state';o['supersedingPresentedState']=final
   else:o['presentationEvidence']='same viewport revision after actual main GPU fence and 2RAF opportunity'
   return o
  def panel_action(tool,item):
   data=page.evaluate("id=>(OWStudio.getState().groups||[]).flatMap(g=>g.items||[]).find(i=>i.id===id)",item);require(data is not None and not data['disabled'],'actual visible action missing/disabled '+item)
   if not page.locator('#studio-panel').is_visible() or page.locator(f'[data-tool={tool}]').get_attribute('aria-pressed')!='true':root_click(f'[data-tool={tool}]')
   loc=page.locator('#panel-body').get_by_role('button',name=data['label'],exact=True);loc.wait_for(state='visible',timeout=a.timeout);require(loc.count()==1,'ambiguous actual panel button '+item);n=page.evaluate('window.__owQATrusted.length');loc.click(timeout=a.timeout);ev=trusted(n);return {'id':item,'label':data['label'],'trusted':ev}
  # Actual upper/lower button and second station CTA. Observer records first
  # true main render matching real DOM state, not direct programmatic setCamera.
  arm({'label':'lower-side','mode':'lower','cameraChange':True});side=panel_action('space','mode:lower');side['render']=get_observed();q,info=screenshot('actual_lower_compositor');side['image']=info
  lower,lowerFiles=root_capture('lower');require(lower['render']['state']['cam'][1]<0,'lower capture eye not lower');passed('split_actual_native_capture',{'upper':upper,'lower':lower},[*upperFiles,*lowerFiles])
  arm({'label':'station-two','station':2,'cameraChange':True});station=panel_action('route','station:2');station['render']=get_observed();f.wait_for_function("(()=>{let s=ep07.lifecycleStats();return s.loaded.includes(2)&&!s.photoDrainBusy&&!s.queuedPhoto})()",timeout=a.timeout);station['lifecycle']=f.evaluate('ep07.lifecycleStats()');st2,stinfo=screenshot('actual_station2_compositor');station['image']=stinfo;passed('split_face_station_switch',{'face':side,'station':station},[q,st2])
  if page.locator('#studio-panel').is_visible():root_click('#panel-close')
  # Genuine pointer drag and wheel from actually exposed canvas, not scripted camera API.
  box=f.locator('#view > canvas').bounding_box();require(box and box['width']>200,'real child canvas bounds missing');point=None
  for fx,fy in [(0.46,.48),(.38,.52),(.55,.43),(.33,.40),(.60,.48)]:
   x,y=box['x']+box['width']*fx,box['y']+box['height']*fy
   if page.evaluate('p=>!!document.elementFromPoint(...p)?.matches("iframe[data-portal-frame]")',[x,y]) and page.evaluate('p=>!!document.elementFromPoint(p[0]+48,p[1]+11)?.matches("iframe[data-portal-frame]")',[x,y]):point=(x,y);break
  require(point is not None,'no actual unobstructed canvas pointer location');x,y=point;pre,preInfo=screenshot('input_before');inputs=[];ipaths=[pre]
  for eventType in ['pointermove','wheel']:
   arm({'label':eventType,'eventType':eventType,'cameraChange':True});page.mouse.move(x,y)
   if eventType=='pointermove':page.mouse.down();page.mouse.move(x+48,y+11);page.mouse.up()
   else:page.mouse.wheel(0,-240)
   observed=get_observed();require(observed['event']['trusted'] and observed['event']['type']==eventType,'trusted actual canvas input absent');require(observed['before']['elapsed']==observed['state']['elapsed'],'director input mutated rule clock');now,si=screenshot('actual_'+eventType);change=pixelchange(pre,now);require(change>.6,'actual compositor did not change adequately after input');inputs.append({'event':eventType,'observation':observed,'image':si,'canvasROImeanAbsoluteDifference':change});ipaths.append(now);pre=now
  passed('portal_real_input',{'point':point,'realInputs':inputs},ipaths)
  # Resize regression while regular renderer is explicitly paused, no fake draw.
  def resize(W,H,label):
   f.wait_for_function("(()=>{const s=ep07.getAdaptiveResolutionState();return s.quality!=='auto'||(s.scale===1&&!s.resizePending)})()",timeout=a.timeout);old=snap();f.evaluate('ep07.pauseRender=true');page.set_viewport_size({'width':W,'height':H});f.wait_for_function("r=>EP07BootStatus.viewportRevision>r&&EP07BootStatus.presentedViewportRevision===EP07BootStatus.viewportRevision&&!EP07BootStatus.resizePending",arg=old['boot']['viewportRevision'],timeout=a.timeout);s=snap();require(s['boot']['marks'].get('lastResizePresented',0)>old['boot']['marks'].get('lastResizePresented',0),'actual resize presentation mark missing');require(s['elapsed']==old['elapsed'],'resize changed paused rule clock');require(all(abs(s['native'][i]-s['canvasCSS'][i]*s['dpr'])<=2 for i in [0,1]),'native buffer not actual layout × dpr');require(s['adaptive']['scale']==1 or s['adaptive']['quality']!='auto','paused adaptive DPR not restored');q,info=screenshot(label);f.evaluate('ep07.pauseRender=false');return {'before':old,'after':s,'image':info},q
  mobile,mobilePath=resize(375,812,'actual_mobile_paused_resize');
  # Actual formal entry through outer visible UI, no game answer replay.
  manual=panel_action('space','rule:manual');page.wait_for_function("OWStudio.getState().scope==='formal'&&!document.querySelector('#native-close').hidden",timeout=a.timeout);require(f.evaluate("document.getElementById('play').textContent.includes('▶')"),'formal timer not paused by actual scope entry');formal,formalPath=resize(390,812,'formal_mobile_paused_resize');require(formal['before']['elapsed']==formal['after']['elapsed'],'formal actual rule clock advanced during paused resize')
  geometry=page.evaluate("""()=>{let b=document.querySelector('#native-close'),q=b.getBoundingClientRect(),r=document.querySelector('.top-actions').getBoundingClientRect(),hit=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);return{box:[q.x,q.y,q.width,q.height],hit:hit===b||b.contains(hit),label:b.textContent,overlap:q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top,within:q.left>=0&&q.top>=0&&q.right<=innerWidth&&q.bottom<=innerHeight};}""");require(geometry['hit'] and not geometry['overlap'] and geometry['within'] and geometry['box'][3]>=44,'mobile formal return obscured or too small')
  back=root_click('#native-close');page.wait_for_function("OWStudio.getState().scope==='director'&&document.querySelector('#native-close').hidden",timeout=a.timeout);returned,returnPath=resize(a.width,a.height,'actual_desktop_return_resize');passed('portal_viewport_resize',{'mobile':mobile,'formalPaused':formal,'desktopRestore':returned},[mobilePath,formalPath,returnPath]);passed('portal_mobile_layout',{'viewport':[390,812],'formalEntry':manual,'returnTarget':geometry,'trustedReturn':back,'returnedScope':'director','note':'actual narrow browser viewport, not physical phone GPU'},[formalPath])
  # Destroy old renderer before next scene. Validate actual committed child
  # entrypoint (+ actual document shell) for EP02/dice/return; no repeated full
  # loading on expensive scenes. This cannot claim their independent GPU quality.
  switches=[];paths=[]
  def select_scene(id,expected):
   selector=f'#world-tabs [data-scene={id}]'
   if not page.locator(selector).is_visible():root_click('#nav-toggle');selector=f'#catalog [data-scene={id}]'
   ev=root_click(selector);page.wait_for_function("id=>document.documentElement.dataset.portalScene===id&&document.querySelectorAll('iframe[data-portal-frame]').length===1",arg=id,timeout=a.timeout)
   q=page.locator('iframe[data-portal-frame]');page.wait_for_function("expected=>{let f=document.querySelector('iframe[data-portal-frame]');try{return new URL(f.contentWindow.location.href).pathname===expected&&f.contentDocument?.documentElement&&f.contentDocument.readyState!=='loading'}catch{return false}}",arg=expected,timeout=a.timeout)
   frm=current_frame(expected);actual=frm.evaluate("()=>({url:location.pathname,title:document.title,state:document.readyState,canvasCount:document.querySelectorAll('canvas').length,body:!!document.body})");require(actual['body'] and actual['url']==expected,'wrong actual committed entrypoint');require(page.locator('iframe[data-portal-frame]').count()==1,'multiple live portal frames')
   shot,info=screenshot('root_entry_'+id,check_nonflat=False);paths.append(shot);switches.append({'scene':id,'trusted':ev,'actualEntry':actual,'actualRoot':page.evaluate('()=>({scene:document.documentElement.dataset.portalScene,hash:location.hash,iframeCount:document.querySelectorAll("iframe[data-portal-frame]").length})'),'image':info,'scope':'actual committed entrypoint only, not full GPU scene readiness'})
  f.evaluate('OWV17QA.restore()');select_scene('ep02','/episodes/ep02/index.html');select_scene('props','/assets/props/bagua.html');select_scene('ep07','/episodes/ep07/v17/index.html')
  passed('portal_scene_switch_return',{'formalReturn':back,'scopeBeforeSwitch':'director','actualRootSwitches':switches},paths)
  # Cancelled old requests on actual navigation recorded explicitly; ordinary
  # non-abort request failures and all real HTTP/page errors fail acceptance.
  require(report['rootFilesActuallyServedSHA256']==rootfiles,'actual exact root assets not all served')
  bad=[x for x in report['requestFailures'] if 'ERR_ABORTED' not in (x['error'] or '')];require(not report['errors'] and not report['httpErrors'] and not bad,'actual browser error/HTTP failure: '+str((report['errors'],report['httpErrors'],bad)))
  passed('portal_no_runtime_errors',{'pageErrors':report['errors'],'httpErrors':report['httpErrors'],'requestFailures':report['requestFailures'],'scope':'all actual browser runs; expected old-navigation ERR_ABORTED listed separately, no hidden HTTP/page errors'})
  report['complete']=True;report['passed']=all(v['passed'] for v in checks.values());flush();print('ACTUAL_FRONTEND_PASS',report['passed'],flush=True);browser.close();require(report['passed'],'incomplete front check')
except BaseException as e:report['failure']={'message':str(e),'traceback':traceback.format_exc()};flush();raise
finally:srv.shutdown();srv.server_close();flush()
