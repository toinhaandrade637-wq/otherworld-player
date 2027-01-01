import json,time,sys,os,threading,functools,hashlib
from pathlib import Path as P
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
folder=P(__file__).resolve().parent
web=folder.parents[1]
out=P(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
class Serve(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Serve,directory=str(web)))
threading.Thread(target=server.serve_forever,daemon=True).start()
host=f'http://127.0.0.1:{server.server_port}'
info={'entry':hashlib.sha256((web/'characters/archive.html').read_bytes()).hexdigest(),'steps':[],'errors':[]}
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 t=br.new_page(viewport={'width':1920,'height':1080},accept_downloads=True)
 t.set_default_timeout(100000);e=t.evaluate
 def error(x):
  info['errors'].append(str(x)[:230]);print(str(x)[:230])
 t.on('pageerror',error)
 t.on('console',lambda msg:error(msg.text) if msg.type=='error' else None)
 def shot(n):
  t.wait_for_timeout(150)
  t.screenshot(path=out/(n+'.png'));d=e('__WORLD__.diagnostics()');print(n,d['id'],d['mode'],d.get('pixels'),d.get('elapsed'));info['steps'].append([n,d])
  (out/'shots.json').write_text(json.dumps(info,ensure_ascii=False,indent=1))

 t.goto(host+'/characters/archive.html?mode=3d&cast=0&ep=0')
 t.wait_for_function("window.syncRig&&document.querySelector('#view').dataset.frame&&!document.getElementById('folio').inert")
 frameBefore=e('__WORLD__.diagnostics().frames')
 t.locator('[data-tab=looks]').click()
 t.wait_for_function('(n)=>__WORLD__.diagnostics().screen===0&&__WORLD__.diagnostics().frames>n',arg=frameBefore)
 for ep in range(3):
  for i in range(8 if ep==0 else 6):
   last=-1 if i==ep==0 else e('__WORLD__.diagnostics().frames')
   t.evaluate('''([i,ep])=>{
    document.querySelector('#f-index').children[i].click()
    const switchLook=document.querySelector('#switchLook')
    if(i<6 && switchLook.value!==String(ep)){
     switchLook.value=ep;switchLook.dispatchEvent(new Event('change'))
    }
   }''',[i,ep])
   t.wait_for_function('''([i,ep,n])=>{const d=__WORLD__.diagnostics();return d.id===i&&d.ep===ep&&d.frames>n&&d.visibleActors===1}''',arg=[i,ep,last])
   state=e('''()=>[document.querySelector('#f-name').textContent,document.querySelector('#nowLook').textContent,document.querySelector('#theme').textContent,document.querySelector('#view').getContext('webgl2').getError(),document.querySelector('#switchLook').hidden,document.querySelectorAll('#switchLook option:disabled').length]''')
   assert state[0]==['林序','周之之','程希','陈默','阿野','纪衡','徐主任','林序哥哥'][i]
   assert state[1]==(['万界骰庭','巨人住宅','重力倒置城市'][ep] if i<6 else '专属造型')
   assert state[2]==[
    ['翻领短袖','薄荷罩衫','格纹马甲','格纹衬衫','条纹球衣','黄色运动装','黑色西装','黑衬衫'],
    ['条纹开衫','泡泡袖衫','蓝色针织','针织背心','红色卫衣','珊瑚套衫'],
    ['粉色衬衫','藏蓝开衫','荷叶边格裙','黑领巾背心','复古夹克','棒球夹克']
   ][ep][i]
   assert state[3]==0 and state[4]==(i>5) and state[5]==6, state
   print(state,flush=True)
   shot(f'look{ep}{i}')
 assert len(info['steps'])==20 and not info['errors']
 br.close()
server.shutdown()
