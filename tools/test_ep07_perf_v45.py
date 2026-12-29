import os,sys,time,json,argparse,threading,math,base64,re,urllib.parse
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('root');p.add_argument('out');p.add_argument('--browser',default=os.environ.get('CHROMIUM_BIN'));p.add_argument('--native',action='store_true',help='Do not force SwiftShader; report actual renderer');p.add_argument('--route',action='store_true',help='Also run the real continuous route through existing portal controls');a=p.parse_args()
os.makedirs(a.out,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  # QA-only response alters the scene's URL query, not real files or geometry.
  # The same unified page still loads the same actual EP07 iframe.
  if urllib.parse.urlsplit(self.path).path=='/scene-catalog.js':
   text=open(os.path.join(a.root,'scene-catalog.js'),encoding='utf8').read()
   text=re.sub(r'(src:"episodes/ep07/v38/index\.html)([^"]*)(")',lambda m:m[1]+m[2]+('' if 'qa=1' in m[2] else '&qa=1' if '?' in m[2] else '?qa=1')+m[3],text,count=1)
   data=text.encode('utf8');self.send_response(200);self.send_header('Content-Type','application/javascript; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
  super().do_GET()
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=a.root));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.browser,headless=True,args=['--no-sandbox','--enable-webgl','--disable-dev-shm-usage']+([] if a.native else ['--use-angle=swiftshader','--enable-unsafe-swiftshader']))
 page=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=1);err=[];page.on('pageerror',lambda e:err.append(str(e)))
 t=time.monotonic();page.goto('http://127.0.0.1:'+str(s.server_address[1])+'/#ep07',wait_until='domcontentloaded',timeout=120000)
 page.wait_for_function('()=>window.OWStudio?.getState?.().ready===true',timeout=180000);f=page.frames[1]
 print('READY',time.monotonic()-t,f.evaluate('ep07.getBootStatus()'),flush=True)
 page.wait_for_function("()=>document.getElementById('stage-poster').hidden&&OWPortalTiming.liveReady!=null",timeout=90000);page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');print('PORTAL LIVE READY',time.monotonic()-t,page.evaluate('OWPortalTiming'),flush=True)
 z=f.evaluate("""()=>{ep07.pauseRender=true;return {boot:ep07.getBootStatus(),stats:ep07.lifecycleStats(),sceneNodes:(()=>{let n=0;ep07.scene.traverse(o=>n++);return n})(),device:ep07.renderer.getContext().getParameter(ep07.renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}}""")
 print('STATS',z,flush=True)
 page.screenshot(path=a.out+'/initial.png',timeout=60000)
 r=f.evaluate("""()=>{let rr=ep07.renderer,original=rr.renderBufferDirect,rows=[];rr.renderBufferDirect=function(c,s,g,m,o,group){let n=Math.min(g.drawRange.count,(g.index?.count||g.attributes.position.count)-g.drawRange.start)/3*(o.isInstancedMesh?o.count:1),p=[];for(let i=o;i;i=i.parent)if(i.name)p.push(i.name);rows.push({name:p.join('/'),n,m:m.name,inst:o.isInstancedMesh?o.count:0,id:o.uuid});return original.apply(this,arguments)};let t=performance.now();ep07.draw();let cpu=performance.now()-t;rr.renderBufferDirect=original;rr.getContext().finish();let total=performance.now()-t;return{cpu,total,rows:rows.sort((a,b)=>b.n-a.n),stats:ep07.lifecycleStats()}}""")
 open(a.out+'/draw.json','w').write(json.dumps(r,ensure_ascii=False,indent=2))
 print('DRAW',r['cpu'],r['total'],r['stats'],flush=True)
 print('TOP',r['rows'][:15],flush=True)
 if f.evaluate('!!ep07.fixedDrawForQA'):
  for face in ['upper','lower']:
   if face!='upper':
    # Actual existing camera mode UI in the same iframe, not an independent player.
    f.locator('[data-mode="lower"]').evaluate('b=>b.click()');f.evaluate('ep07.draw()')
   a_b=f.evaluate("""()=>{let res=[];for(let on of [false,true,false]){ep07.rangeCull45.setEnabled(on);let t=performance.now(),r=ep07.fixedDrawForQA(),cpu=performance.now()-t,png=ep07.renderer.domElement.toDataURL('image/png');res.push({on,cpu,readback:performance.now()-t,r,png});}ep07.rangeCull45.setEnabled(true);return res;}""")
   from PIL import Image
   import numpy as np,io
   pix=[]
   for j,x in enumerate(a_b):
    raw=base64.b64decode(x.pop('png').split(',')[1]);open(a.out+'/compare-'+face+'-'+str(j)+'.png','wb').write(raw);pix.append(np.asarray(Image.open(io.BytesIO(raw)).convert('RGB'),dtype=np.int16))
   diff=np.abs(pix[0]-pix[1]);repeat=np.abs(pix[0]-pix[2]);print('EXACT PIXEL',face,'changed',int(np.any(diff>0,axis=2).sum()),'mean',float(diff.mean()),'max',int(diff.max()),'baseline repeat',float(repeat.mean()),a_b,flush=True)
  f.locator('[data-mode="upper"]').evaluate('b=>b.click()');f.evaluate('ep07.draw()')
 if a.route:
  # Real root portal controls, same iframe; actual continuous water transition.
  f.evaluate("""()=>{ep07.pauseRender=false;let rr=ep07.renderer,render=rr.render;window.__v45frames=[];rr.render=function(s,c){let result=render.apply(this,arguments),r=ep07.track38.state();if(r&&c===ep07.cam)window.__v45frames.push({now:performance.now(),t:r.t,face:r.face,cam:c.position.toArray(),rot:c.quaternion.toArray(),draws:rr.info.render.calls,tri:rr.info.render.triangles,cull:ep07.rangeCullStats?.()});return result;};}""")
  try:
   t=time.monotonic();page.locator('[data-tool="route"]').click(timeout=90000);page.locator('#pathList input').fill('程希换面特写',timeout=90000);page.locator('#pathList button').filter(has_text='程希换面特写').first.click(timeout=90000);f.wait_for_function("()=>ep07.track38.state()?.id===1",timeout=90000);print('ROUTE INPUT',time.monotonic()-t,flush=True)
   t=time.monotonic();f.wait_for_function("()=>{let r=ep07.track38.state();return r&&r.t>=r.duration-.001&&!r.playing}",timeout=160000);frames=f.evaluate("window.__v45frames");open(a.out+'/water-route.json','w').write(json.dumps(frames,ensure_ascii=False,indent=2))
   transitions=[(x,y) for x,y in zip(frames,frames[1:]) if y['t']>x['t']];gaps=[y['now']-x['now'] for x,y in transitions];ds=[math.dist(y['cam'],x['cam']) for x,y in transitions]
   print('ROUTE END',time.monotonic()-t,'rendered motion samples',len(transitions),'max interval ms',max(gaps,default=0),'max camera m/frame',max(ds,default=0),'first',frames[:1],'last',frames[-1:],flush=True)
   page.screenshot(path=a.out+'/water-finish.png',timeout=60000)
   # While the completed track remains selected/paused, material loading should
   # finish rather than wait indefinitely for the operator to exit the route.
   mt=time.monotonic()
   try:
    f.wait_for_function("()=>['complete','fallback'].includes(ep07.photoState)",timeout=60000);print('PAUSED ROUTE PHOTO',time.monotonic()-mt,f.evaluate("()=>({route:ep07.track38.state(),photo:ep07.photoState,stats:ep07.lifecycleStats()})"),flush=True)
   except Exception as e: print('PAUSED ROUTE PHOTO incomplete',repr(e),flush=True)
   page.locator('#pathEnd').click(timeout=90000)
  except Exception as e:print('ROUTE incomplete',repr(e),flush=True)
 print('ERRORS',err,flush=True)
 b.close()
