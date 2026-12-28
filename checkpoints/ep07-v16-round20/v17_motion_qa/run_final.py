#!/usr/bin/env python3
"""Real browser QA of frozen final V17; does NOT edit packed or source files.
Run only on owner's serial GPU slot. Outputs actual native frames and reports."""
from pathlib import Path
import argparse, base64, hashlib, http.server, socketserver, threading, time, json, math, traceback
from PIL import Image,ImageDraw
import numpy as np
from playwright.sync_api import sync_playwright

here=Path(__file__).resolve().parent
root=here.parents[1]
src=root/'ep07_next/v17_final_art_candidate'
target=src/'EP07_镜像群岛_V15_candidate.html'
light=src/'ep07-lighting-v10.js'
expected='55972cf128e5c9beb459afb3359a53ffd28e31517a9d2fe9f4e3ab9e6a8b9a74'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(target)==expected,'frozen candidate differs, do not silently substitute'
parser=argparse.ArgumentParser()
parser.add_argument('--mode',choices=['fixed','vessel','tour','live','cross-live','input'],required=True)
parser.add_argument('--direction',choices=['upper','lower'],default='upper')
parser.add_argument('--frames',type=int,default=4,choices=range(2,7))
parser.add_argument('--dt',type=float,default=1/12)
parser.add_argument('--renderer',choices=['software','hardware'],default='software')
parser.add_argument('--quality',choices=['auto','high'],help='default high for continuous live sequence to preserve native DPR=1; auto for other modes')
parser.add_argument('--width',type=int,default=1280)
parser.add_argument('--height',type=int,default=800)
parser.add_argument('--station',type=int,default=1,choices=range(1,7))
parser.add_argument('--timeout',type=int,default=240000)
parser.add_argument('--out',type=Path)
a=parser.parse_args()
assert 0<a.dt<=.25
a.quality=a.quality or ('high' if a.mode in ['live','cross-live'] else 'auto')
stamp=time.strftime('%Y%m%dT%H%M%SZ',time.gmtime())
out=(a.out or here.parent/f'qa-v17-final-motion-{a.mode}-{a.direction}-{stamp}').resolve()
out.mkdir(parents=True,exist_ok=True)
assert not any(out.iterdir()),'output directory must be empty; no stale screenshots may be mixed into QA'
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(root),**kwargs)
 def log_message(self,*args):pass
class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True;daemon_threads=True
server=Server(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_address[1]}/ep07_next/v17_final_art_candidate/'
errors=[];http_errors=[];requests=[];rows=[];checks=[];extra={}
meta={'rawSHA':sha(target),'lightSHA':sha(light),'args':{k:str(v) if isinstance(v,Path) else v for k,v in vars(a).items()},'frames':rows,'checks':checks,'extra':extra,'errors':errors,'httpErrors':http_errors,'completed':False}
def flush(): (out/'report.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False))
def require(ok,label,observed=None):
 checks.append({'check':label,'ok':bool(ok),'observed':observed});flush()
 if not ok:raise AssertionError(label+': '+str(observed))
def store(d,name=None):
 name=name or d['label'];img=d.pop('img',None)
 if img:
  p=out/(name+'.png');p.write_bytes(base64.b64decode(img.split(',',1)[1]));size=list(Image.open(p).size)
  require(size==d['native'],'no upsampling, native frame size',size)
  d['file']=p.name;d['pixels']=size
 d['label']=name;rows.append(d);flush()
 print('frame',name,'native',d['native'],'elapsed',d['elapsed'],'camera y',round(d['camera'][1],3),flush=True)
def diff_pairs(frames):
 diffs=[];ims=[]
 for d in frames:
  if 'file' not in d:continue
  im=Image.open(out/d['file']).convert('RGB');ims.append((d,im))
 for (x,A),(y,B) in zip(ims,ims[1:]):
  p,q=np.array(A,dtype=np.float32),np.array(B,dtype=np.float32)
  if p.shape!=q.shape:diffs.append({'pair':[x['label'],y['label']],'differentDimensions':True});continue
  D=np.abs(p-q);pix=D.max(axis=2);h,w=pix.shape
  def metric(d):return {'meanAbs8bit':float(d.mean()),'p95Abs8bit':float(np.percentile(d,95)),'changedPixelsOver3':float((d.max(axis=2)>3).mean())}
  row={'pair':[x['label'],y['label']],'global':metric(D),'screenBandsNotSegmentation':{'top25':metric(D[:h//4]),'center50':metric(D[h//4:3*h//4]),'bottom25':metric(D[3*h//4:])},'cameraDistance':math.dist(x['camera'],y['camera']),'shipDistance':math.dist(x['ship'],y['ship']),'waterDt':y['waterTime']-x['waterTime'],'ruleDt':y['elapsed']-x['elapsed'],'actualSubmittedDtMs':y['submitted']-x['submitted']}
  if x.get('tour',{}).get('time') is not None and y.get('tour',{}).get('time') is not None:row['tourDt']=y['tour']['time']-x['tour']['time']
  p=out/(x['label']+'__'+y['label']+'_diff.png');Image.fromarray(np.clip(pix*4,0,255).astype('uint8')).save(p);row['differenceMap']='abs max-channel difference ×4 → '+p.name
  diffs.append(row)
 if ims:
  sheet=Image.new('RGB',(320*min(3,len(ims)),222*math.ceil(len(ims)/3)),(15,20,25));draw=ImageDraw.Draw(sheet)
  for i,(d,im) in enumerate(ims):
   x,y=(i%3)*320,(i//3)*222;im.thumbnail((320,200));sheet.paste(im,(x,y));draw.text((x+5,y+202),d['label']+'  '+str(d.get('waterTime',''))[:10],fill=(240,240,240))
  sheet.save(out/'contact-sheet.png')
 extra['adjacentPairMetrics']=diffs;extra['pixelMetricsInterpretation']='Screen bands are not semantic masks. Motion/refraction and temporal shader changes can legitimately differ; review full-resolution frames and diff images. No automated metric certifies absence of flicker.'
def expected_ship(t):
 i=min(9,math.floor(t/180))%6
 frac=t-min(9,math.floor(t/180))*180
 p=min(1,max(0,(frac-30)/150));angle=math.pi/2-i*math.pi/3-p*p*(3-2*p)*math.pi/3
 return [410*math.cos(angle),0,410*math.sin(angle)]
def wait_result(page):
 page.wait_for_function('motionQA.result!==null || motionQA.error!==null',timeout=a.timeout)
 r=page.evaluate('()=>({result:motionQA.result,error:motionQA.error})')
 if r['error']:raise RuntimeError(r['error'])
 return r['result']
def state(page):return page.evaluate('motionQA.state()')
def shot(page,label,water=None,tour=None):
 page.evaluate('x=>motionQA.sample(x.label,x.opts)',{'label':label,'opts':{'waterTime':water,'tourTime':tour}})
 d=wait_result(page);store(d);return d
def pair_checks(frames,tour=False,fixed=False,deterministic=False,live=False):
 require(len(frames)==a.frames,'requested real frame count',len(frames))
 require(all(d['native']==frames[0]['native'] for d in frames),'fixed native drawing buffer')
 require(all(d['reflection']['errors']==0 for d in frames),'real reflection renderer errors zero')
 require(all(len(d['outerCoastVisibility'] or [])==2 for d in frames),'both real distant coast meshes remain present')
 def expected_coast(d):
  actual=[q['sign'] for q in d['outerCoastVisibility'] if q['visible']]
  reveal=d['tour'].get('phase')=='cross' or d['reflection']['mode']=='section'
  return actual==([1,-1] if reveal else [1 if d['camera'][1]>=0 else -1])
 require(all(expected_coast(d) for d in frames),'true half-space visibility; both real faces during actual cross or section')
 require(all(d['reflection']['passes']>=0 for d in frames),'reflection pass stats provided')
 require(all(d['reflection']['side']==d['eyeSide'] for d in frames if d['hasReflection']),'valid reflection target belongs to true eye side')
 require(all(d.get('gpuComplete',0)>=d['submitted'] for d in frames),'each native image has actual submitted frame fence')
 if deterministic:require(all(abs((y['waterTime']-x['waterTime'])-a.dt)<1e-7 for x,y in zip(frames,frames[1:])),'explicit fixed water timestep',a.dt)
 if fixed:
  require(all(d['camera']==frames[0]['camera'] and d['quat']==frames[0]['quat'] and d['fov']==frames[0]['fov'] for d in frames),'fixed actual camera')
 if tour or (fixed and a.mode=='fixed'):
  require(all(abs(d['elapsed']-frames[0]['elapsed'])<1e-9 and d['shipMatrix']==frames[0]['shipMatrix'] and d['keys']==frames[0]['keys'] and d['solved']==frames[0]['solved'] for d in frames),'rule and ship invariant during held camera/tour')
 if fixed and a.mode=='fixed':
  require(all(d['reflectionMatrix']==frames[0]['reflectionMatrix'] for d in frames if d['hasReflection'] and frames[0]['hasReflection']),'stationary reflection projection remains identical when enabled')
 if tour:
  require(all(d['tour']['active'] for d in frames),'native tour active on sampled frames')
  require(all((1 if d['camera'][1]>=0 else -1)==d['eyeSide'] for d in frames),'water eye gravity side matches physical world y')
  require(all(d['tour']['physicalSide']==('upper' if d['camera'][1]>=0 else 'lower') for d in frames),'native physicalSide agrees with camera height')
  require(all(not d['hasReflection'] for d in frames if abs(d['camera'][1])<.12),'near-coplanar reflection suppressed by actual water logic')
  require(all(0<=d['reflectionWeight']<=1 and 0<=d['membranePresence']<=1 for d in frames),'transition weights physically bounded')
  if deterministic:require(all(abs((y['tour']['time']-x['tour']['time'])-a.dt)<1e-7 for x,y in zip(frames,frames[1:])),'same real native plan sampled at fixed dt')
  if live:
   dt=[y['tour']['time']-x['tour']['time'] for x,y in zip(frames,frames[1:])]
   require(all(0<=d<=1/12+1e-7 for d in dt),'unmodified native frame advance <=1/12 sec',dt)
   require(any(d>0 for d in dt),'native live progression advances')
 if live:require(all(y['mainCount']==x['mainCount']+1 for x,y in zip(frames,frames[1:])),'actual consecutive main render submissions')
 if a.mode=='vessel':
  require(all(math.dist(d['ship'],expected_ship(d['elapsed']))<1e-6 for d in frames),'actual ship follows native anchored voyage path')
  require(any(math.dist(x['ship'],y['ship'])>0 for x,y in zip(frames,frames[1:])),'real movement during sailing samples')
 diff_pairs(frames);flush()

try:
 with sync_playwright() as p:
  launch_args=['--no-sandbox','--disable-dev-shm-usage']
  if a.renderer=='software':launch_args+=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
  exe=root/'chromium_pkg/bin/chromium'
  browser=p.chromium.launch(executable_path=str(exe) if exe.exists() else None,headless=True,args=launch_args)
  page=browser.new_page(viewport={'width':a.width,'height':a.height},device_scale_factor=1)
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.on('response',lambda r:http_errors.append([r.status,r.url]) if r.status>=400 else None)
  t=time.monotonic();page.goto(url+target.name,wait_until='domcontentloaded',timeout=a.timeout)
  page.wait_for_function('window.ep07?.ready',timeout=a.timeout)
  page.wait_for_function("ep07.photoReady&&ep07.photoState==='complete'",timeout=a.timeout)
  page.evaluate("""val=>{ep07.pauseRender=true;const q=document.querySelector('#quality');q.value=val;q.dispatchEvent(new Event('change'));}""",a.quality)
  page.add_script_tag(url=url+light.name)
  require(page.evaluate("EP07Lighting.apply(window,'day')"),'same actual configured day lighting')
  extra['initialReadySecs']=time.monotonic()-t;extra['boot']=page.evaluate('ep07.getBootStatus()');extra['actualGL']=page.evaluate("()=>{const g=ep07.renderer.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');return {vendor:x?g.getParameter(x.UNMASKED_VENDOR_WEBGL):null,renderer:x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):null}}")
  print('ready',round(extra['initialReadySecs'],2),expected,flush=True)
  if a.station!=1:
   page.evaluate('id=>Array.from(document.querySelectorAll("[data-station]")).find(x=>+x.dataset.station===id).click()',a.station)
   page.wait_for_function('(()=>{const s=ep07.lifecycleStats();return !s.photoDrainBusy&&!s.queuedPhoto})()',timeout=a.timeout)
  page.evaluate('face=>{document.querySelector("[data-mode="+face+"]").click();ep07.setCamera("dock")}',a.direction)
  # Actual DOM/canvas resizes are observed before setup; no forced native pixel claim.
  page.wait_for_function('!ep07.getBootStatus().resizePending',timeout=a.timeout)
  extra['initialObserved']=page.evaluate('('+ (here/'observer_final.js').read_text() + ')()')
  if a.mode=='input':
   box=page.locator('#view > canvas').bounding_box();require(box and box['width']>200,'actual interactive canvas bounding box',box)
   x,y=box['x']+box['width']*.48,box['y']+box['height']*.56
   page.evaluate('motionQA.sample("input-reference",{readback:false})');ref=wait_result(page)
   pp=out/'input-reference_compositor.png';page.locator('#view > canvas').screenshot(path=str(pp),timeout=a.timeout);ref['file']=pp.name;ref['pixels']=list(Image.open(pp).size);ref['captureSemantics']='browser compositor before any input, real frame fence+2RAF'
   store(ref)
   page.mouse.move(x,y);page.mouse.down()
   for kind in ['pointermove','wheel']:
    before=state(page);page.evaluate('k=>motionQA.input(k)',kind)
    if kind=='pointermove':page.mouse.move(x+90,y+23)
    else:page.mouse.wheel(0,-340)
    d=wait_result(page)
    if kind=='pointermove':page.mouse.up()
    event=d['event'];require(event['trusted'] and event['type']==kind,'real trusted pointer/wheel CDP event',event)
    require(d['camera']!=before['camera'] or d['quat']!=before['quat'],'actual camera responds to input')
    require(d['elapsed']==before['elapsed'],'director input does not change rule time')
    require(d['native']==before['native'],'actual native resolution unchanged during this sample')
    require(d['viewportRevision']==before['viewportRevision'],'same viewport revision throughout presentation opportunity')
    d['latencyMs']={'eventToObserver':event['observed']-event['eventTimestamp'],'eventToMainSubmit':d['submitted']-event['eventTimestamp'],'eventToGpuFence':d['gpuComplete']-event['eventTimestamp'],'eventTo2RAF':d['doubleRAF']-event['eventTimestamp']}
    require(d['gpuComplete']>=d['submitted'] and d['doubleRAF']>=d['gpuComplete'],'real completion then presentation opportunity')
    pp=out/(kind+'_compositor.png');page.locator('#view > canvas').screenshot(path=str(pp),timeout=a.timeout);d['file']=pp.name;d['pixels']=list(Image.open(pp).size);d['captureSemantics']='browser composited canvas screenshot after real fence+two RAF; not a new ep07.capture'
    store(d)
   diff_pairs(rows)
   require(all(p['global']['changedPixelsOver3']>.001 for p in extra['adjacentPairMetrics'] if 'global'in p),'observed compositor pixels changed following each actual input')
  elif a.mode in ['fixed','vessel']:
   for i in range(a.frames):
    if a.mode=='vessel':page.evaluate('t=>{ep07.game.seek(t,{replay:true});ep07.refresh()}',(a.station-1)*180+35+i*a.dt)
    shot(page,a.mode+'-'+str(i),131.25+i*a.dt)
   pair_checks(rows,fixed=True,deterministic=True)
  elif a.mode in ['tour','cross-live']:
   require(page.evaluate('ep07.startMirrorTour()'),'real native mirror camera path starts from existing dock')
   desc=page.evaluate('motionQA.crossing()');extra['nativePlan']=desc;flush();print('plan',desc,flush=True)
   center=desc['crossTime']
   if a.mode=='tour':
    times=[center+(i-(a.frames-1)/2)*a.dt for i in range(a.frames)]
    for i,t in enumerate(times):shot(page,'tour-'+str(i),131.25+i*a.dt,t)
    pair_checks(rows,tour=True,deterministic=True)
    require(min(d['camera'][1] for d in rows)<0<max(d['camera'][1] for d in rows),'deterministic actual frames span membrane on both sides')
   else:
    seed=center-a.dt*max(1,a.frames//2)
    d=shot(page,'native-plan-seed-not-adjacent',131.25,seed)
    extra['seed']=d;rows.pop();flush()
    page.evaluate('n=>motionQA.live(n)',a.frames)
    frames=wait_result(page)
    for d in frames:store(d)
    pair_checks(rows,tour=True,live=True)
  else:
   page.evaluate('n=>motionQA.live(n)',a.frames)
   frames=wait_result(page)
   for d in frames:store(d)
   pair_checks(rows,fixed=True,live=True)
  page.evaluate('motionQA.restore()');require(not errors and not http_errors,'no actual page/HTTP errors',{'errors':errors,'http':http_errors});browser.close()
  meta['completed']=True;flush()
except Exception as e:
 meta['failure']=str(e);meta['traceback']=traceback.format_exc()
 try:diff_pairs(rows)
 except Exception as diff_error:extra['partialDiffError']=str(diff_error)
 flush();raise
finally: server.shutdown()
