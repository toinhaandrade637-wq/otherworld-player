from pathlib import Path
import time,threading,http.server,socketserver,json,base64,hashlib
from playwright.sync_api import sync_playwright
from PIL import Image
root=Path('otherworld_project').resolve();src=root/'ep07_next/v17_refine_full_candidate';out=root/'ep07_next/qa-v17-e0d-normal-outer-photo';out.mkdir(exist_ok=True)
target=src/'EP07_镜像群岛_V15_candidate.html'
sha=hashlib.sha256(target.read_bytes()).hexdigest();assert sha=='e0d639e11ca17343d0008f9925922a132e64647f0d1fd3522f3dd29975fd79d4'
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def log_message(self,*a):pass
s=socketserver.TCPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_address[1]}';errs=[];http=[];res={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=str(root/'chromium_pkg/bin/chromium'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1280,'height':800});page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);page.on('response',lambda r:http.append([r.status,r.url]) if r.status>=400 else None)
 t=time.monotonic();page.goto(base+'/ep07_next/v17_refine_full_candidate/'+target.name,wait_until='domcontentloaded',timeout=240000);page.wait_for_function("window.ep07?.ready",timeout=240000);page.wait_for_function("ep07.photoReady&&ep07.photoState==='complete'",timeout=240000);page.evaluate("()=>{const q=document.querySelector('#quality');q.value='auto';q.dispatchEvent(new Event('change'));ep07.pauseRender=true}")
 page.add_script_tag(url=base+'/ep07_next/v17_refine_full_candidate/ep07-lighting-v10.js');assert page.evaluate("EP07Lighting.apply(window,'day')")
 page.evaluate("()=>{const w=ep07.water,old=w.update.bind(w);w.update=(t,...args)=>old(131.25,...args)}")
 print('ready',round(time.monotonic()-t,1),flush=True)
 def shot(name):
  d=page.evaluate("()=>({img:ep07.capture(false),pose:ep07.cam.position.toArray(),quat:ep07.cam.quaternion.toArray(),fov:ep07.cam.fov,waterTime:ep07.water.sea.material.uniforms.uTime.value})")
  (out/f'{name}.png').write_bytes(base64.b64decode(d.pop('img').split(',')[1]));d['pixels']=list(Image.open(out/f'{name}.png').size);assert d['pixels']==[1280,800];res[name]=d;print(name,d,flush=True);(out/'partial-summary.json').write_text(json.dumps({'raw':sha,'lightSHA':hashlib.sha256((src/'ep07-lighting-v10.js').read_bytes()).hexdigest(),'shots':res,'errors':errs,'httpErrors':http},indent=2))
 def station(st):
  page.evaluate("id=>Array.from(document.querySelectorAll('[data-station]')).find(e=>Number(e.dataset.station)===id).click()",st);page.wait_for_function("(()=>{const x=ep07.lifecycleStats?.();return !x||(!x.photoDrainBusy&&x.queuedPhoto===0)})()",timeout=240000)
 station(1);page.evaluate("document.querySelector('[data-mode=lower]').click();ep07.setCamera('work')");shot('normal_before')
 changed=page.evaluate("""()=>{const mats=new Set();ep07.scene.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.name==='EP07 V9 actual bedrock and weathered earth')mats.add(m)});for(const m of mats){const old=m.onBeforeCompile;m.onBeforeCompile=(shader,r)=>{old.call(m,shader,r);const q='vec3 faceN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(faceN,normal)<0.0)faceN=-faceN;normal=normalize(mix(normal,faceN,macroRockMask*.48));';if(!shader.fragmentShader.includes(q))throw Error('expected shader line absent');shader.fragmentShader=shader.fragmentShader.replace(q,'/* retain vertex normal */');};m.customProgramCacheKey=()=> 'ep07v17-continuous-coast-normal';m.needsUpdate=true;}return mats.size}""");assert changed>0;print('changed actual materials',changed,flush=True);shot('normal_after')
 # Exact candidate helper, evaluated only for this isolated test. Same
 # original native geometry, actual shared texture already decoded.
 helper=(root/'ep07_next/v17_bed_photo/photo_rock.js').read_text().split('function bindBedPhoto(m,tx){',1)[1].split('window.EP07PhotoRock=',1)[0]
 fn="function bindBedPhoto(m,tx){"+helper
 result=page.evaluate("fn=>{const mats=new Set();let tx;ep07.scene.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m?.userData?.ep07V16Facies)mats.add(m);else if(m?.userData?.ep07PhotoRock&&!m.userData.ep07PhotoRock.ground&&m.map)tx=m.map}});if(!tx)throw Error('actual decoded Rock Face 04 required');const A=EP07PhotoRock.source;const bind=eval('('+fn+')');let n=0;for(const m of mats)if(bind(m,tx))n++;return {n,actual:tx.isTexture,source:A.name}}",fn)
 assert result['n']>0 and result['actual'];print('actual bed photo candidate binds',result,flush=True);shot('normal_photo_after')
 station(2);page.evaluate("document.querySelector('[data-mode=upper]').click();ep07.setCamera('hero')");shot('outer_before')
 d=page.evaluate("""()=>{const g=ep07.scene.children.find(o=>o.name==='外海半岛与连续海岸 · 非关卡地貌');if(!g||g.children.length!==2)throw Error('actual backdrop not found');g.children.find(o=>o.name==='真实倒面远岸').visible=false;return g.children.map(o=>[o.name,o.visible]);}""");print(d,flush=True);shot('outer_after')
 page.evaluate("""()=>{const g=ep07.scene.children.find(o=>o.name==='外海半岛与连续海岸 · 非关卡地貌');g.children.forEach(o=>o.visible=true);document.querySelector('[data-mode=lower]').click();ep07.setCamera('hero')}""");shot('outer_lower_before')
 page.evaluate("""()=>{const g=ep07.scene.children.find(o=>o.name==='外海半岛与连续海岸 · 非关卡地貌');g.children.find(o=>o.name==='真实正面远岸').visible=false;}""");shot('outer_lower_after')
 for a,bk in [('normal_before','normal_after'),('normal_after','normal_photo_after'),('outer_before','outer_after'),('outer_lower_before','outer_lower_after')]:
  assert all(res[a][k]==res[bk][k] for k in ('pose','quat','fov','waterTime','pixels')),(a,bk)
 b.close()
 print('ERRORS',errs,'HTTP',http,flush=True);assert not errs and not http;(out/'summary.json').write_text(json.dumps({'raw':sha,'shots':res,'errors':errs,'httpErrors':http},indent=2))
