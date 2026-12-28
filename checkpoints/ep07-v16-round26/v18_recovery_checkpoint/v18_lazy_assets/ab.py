#!/usr/bin/env python3
"""Serial real browser/GPU A/B ONLY when root owns the free GPU slot.
Same art/geometry/texture bytes, changed initial resource schedule. Does not publish."""
from pathlib import Path
import argparse,hashlib,json,shutil,threading,http.server,socketserver,time,base64
from playwright.sync_api import sync_playwright
from PIL import Image
h=Path(__file__).resolve().parent;w=h.parent;root=w.parent;raw='EP07_镜像群岛_V15_candidate.html';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();build=json.load(open(h/'build-report.json'))
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);p.add_argument('--renderer',choices=['software','hardware'],default='software');p.add_argument('--reverse',action='store_true');p.add_argument('--repeat',type=int,choices=[1,2,3],default=1);a=p.parse_args();out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);assert not any(out.iterdir())
base=w/'v17_final_art_candidate';candidate=h/'candidate';assert sha(base/raw)==build['baseline'] and sha(candidate/raw)==build['candidate']
assert sha(base/'index.html')=='c00637410ac21251f2921f099a24f0c8d7e4ca46fa3955ef5bf8dfa363c92a5f' and sha(h/'split-wrapper.html')==build['newWrapperSHA256']
local=out/'local-site';local.mkdir()
# Actual audited V17 split wrapper. Use exact source copies with version-unique
# URLs; V18 split wrapper defers only original photographic modules, scan map
# registration and the optional actual HDR data script. No fake network cache.
for label,src,wrapper in [('v17',base,w/'v17_final_art_candidate/index.html'),('v18',candidate,h/'split-wrapper.html')]:
 d=local/label;d.mkdir();(d/'src').mkdir();shutil.copy2(wrapper,d/'index.html');shutil.copy2(src/'ep07-lighting-v10.js',d/'lighting.js')
 import ast,re
 names=ast.literal_eval(re.search(r'^names=(\[.*\])',(src/'pack.py').read_text(),re.M).group(1))
 for n in names:shutil.copy2(src/n,d/'src'/n)
 assert all(sha(d/'src'/n)==sha(src/n) for n in names)
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*x,**kw):super().__init__(*x,directory=str(local),**kw)
 def log_message(self,*x):pass
class S(socketserver.ThreadingTCPServer):allow_reuse_address=True;daemon_threads=True
server=S(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_address[1]}'
report={'sources':{'v17':build['baseline'],'v18':build['candidate']},'samples':[],'scope':'fresh browser split entry, actual frame-complete marks, deferred texture and optional HDR requests, original map binding and native image; not Windows or uninstrumented FPS','complete':False}
def flush():(out/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
def require(x,label,row):
 row.setdefault('checks',[]).append({'check':label,'pass':bool(x)});flush();assert x,label
resource_js="()=>performance.getEntriesByType('resource').map(x=>({file:x.name.split('/').pop(),start:x.startTime,end:x.responseEnd,transfer:x.transferSize,encoded:x.encodedBodySize,decoded:x.decodedBodySize}))"
scan_js="""()=>{const m=new Set();ep07.scene.traverse(o=>{if(o.material?.userData?.ep07Scan)m.add(o.material)});return [...m].map(o=>({color:o.color.getHex(),map:[o.map?.image?.width||0,o.map?.image?.height||0],normal:[o.normalMap?.image?.width||0,o.normalMap?.image?.height||0],arm:[o.roughnessMap?.image?.width||0,o.roughnessMap?.image?.height||0],sameArm:o.aoMap===o.roughnessMap,roughness:o.roughness,metalness:o.metalness,normalScale:o.normalScale.toArray(),flipY:o.map?.flipY,anisotropy:o.map?.anisotropy}));}"""
actual_capture="""async()=>{const e=ep07,g=e.renderer.getContext(),im=e.capture(false),sync=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);if(!sync)throw Error('real GPU fence unavailable');g.flush();await new Promise((ok,no)=>{const start=performance.now();function poll(){let s=g.clientWaitSync(sync,0,0);if(s===g.ALREADY_SIGNALED||s===g.CONDITION_SATISFIED){g.deleteSync(sync);ok();return}if(s===g.WAIT_FAILED||g.isContextLost()||performance.now()-start>120000){g.deleteSync(sync);no(Error('GPU fence failed/timeout'));return}setTimeout(poll,16)}poll()});return {im,native:[e.renderer.domElement.width,e.renderer.domElement.height],pose:e.cam.position.toArray(),quat:e.cam.quaternion.toArray(),reflection:e.water.stats()};}"""
try:
 with sync_playwright() as play:
  variants=['v17','v18'];variants.reverse() if a.reverse else None
  for cycle in range(a.repeat):
   for v in variants:
    args=['--no-sandbox','--disable-dev-shm-usage']+(['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']if a.renderer=='software'else[])
    exe=root/'chromium_pkg/bin/chromium';b=play.chromium.launch(executable_path=str(exe)if exe.exists()else None,headless=True,args=args);page=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=1)
    e=[];http=[];page.on('pageerror',lambda x:e.append(str(x)));page.on('console',lambda m:e.append(m.text) if m.type=='error' else None);page.on('response',lambda r:http.append([r.status,r.url]) if r.status>=400 else None)
    row={'variant':v,'freshCycle':cycle,'errors':e,'httpErrors':http};report['samples'].append(row);flush();t=time.monotonic()
    page.goto(url+'/'+v+'/index.html',wait_until='domcontentloaded',timeout=240000);page.wait_for_function('window.ep07?.ready',timeout=240000)
    row['firstReadyWall']=time.monotonic()-t;row['readyBoot']=page.evaluate('ep07.getBootStatus()');row['resourcesAtReady']=page.evaluate(resource_js);require(row['readyBoot']['firstPresented'] is True and row['readyBoot']['marks']['firstPresented']>0,'true native first frame mark',row)
    page.wait_for_function("ep07.photoReady&&ep07.photoState==='complete'",timeout=240000);row['photoCompleteWall']=time.monotonic()-t;row['photoBoot']=page.evaluate('ep07.getBootStatus()');row['photoResources']=page.evaluate(resource_js)
    row['scanMaterials']=page.evaluate(scan_js);require(len(row['scanMaterials'])>=2 and all(q['color']==0xffffff and all(x>0 for k in ('map','normal','arm')for x in q[k]) and q['sameArm'] and q['normalScale']==[.72,.72] and q['flipY'] is False and q['anisotropy']==4 for q in row['scanMaterials']),'actual original scan map decode and material binding',row)
    first=row['readyBoot']['started']+row['readyBoot']['marks']['firstPresented'];files={q['file']:q for q in row['photoResources']};require(('sky_hdr.js'in files)==(v=='v17'),'HDR never fetched on V18 before actual user click',row)
    if v=='v18':require(files['scan_rocks_textures.js']['start']>=first,'scan photo request after actual first-presented mark',row)
    page.evaluate("()=>{ep07.pauseRender=true;const q=document.querySelector('#quality');q.value='auto';q.dispatchEvent(new Event('change'));}");page.add_script_tag(url=url+'/'+v+'/lighting.js');require(page.evaluate("EP07Lighting.apply(window,'day')"),'same day lighting',row)
    page.evaluate("()=>{document.querySelector('[data-mode=upper]').click();ep07.setCamera('work');const old=ep07.water.update;ep07.water.update=function(t,...args){return old.call(this,131.25,...args)}}")
    page.wait_for_function('!ep07.getBootStatus().resizePending',timeout=240000)
    def capture(label):
     z=page.evaluate(actual_capture);p=out/f'{v}-{cycle}-{label}.png';p.write_bytes(base64.b64decode(z.pop('im').split(',')[1]));require(list(Image.open(p).size)==z['native']==[1280,800],'actual native capture',row);z['file']=p.name;row[label]=z;flush()
    capture('work1')
    # Studio light installs a capture-phase HDR click listener that restores its
    # own rig before native HDR. Never compare the later native restoration to
    # a disposed Studio environment. Explicitly return to native first.
    require(page.evaluate("EP07Lighting.restore(window)"),'studio day rig restored before native HDR test',row)
    prev=page.evaluate('()=>{window.abOldEnvironment=ep07.scene.environment;return !!window.EP07HDR}');require(prev==(v=='v17'),'HDR script not already instantiated in V18',row)
    page.locator('#hdr').click(timeout=240000);page.wait_for_function("document.querySelector('#hdr').classList.contains('active')&&ep07.scene.environment!==window.abOldEnvironment",timeout=240000)
    row['HDRresources']=page.evaluate(resource_js);require(any(q['file']=='sky_hdr.js' for q in row['HDRresources']),'real HDR resource loaded',row);capture('hdr')
    page.locator('#hdr').click(timeout=240000);page.wait_for_function("!document.querySelector('#hdr').classList.contains('active')&&ep07.scene.environment===window.abOldEnvironment",timeout=240000);capture('restored')
    require(not e and not http,'actual page/HTTP errors zero',row);b.close();flush()
 report['complete']=True;flush()
finally:server.shutdown()
