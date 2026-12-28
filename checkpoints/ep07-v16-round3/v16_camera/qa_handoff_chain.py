#!/usr/bin/env python3
"""V16 actual browser stills; intentionally no GPU run in agent preparation."""
import argparse,base64,hashlib,http.server,json,socketserver,threading,time
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright
from PIL import Image
P=Path(__file__).resolve().parent;ROOT=P.parent.parent
def main():
 p=argparse.ArgumentParser();p.add_argument('--html',type=Path,required=True);p.add_argument('--out',type=Path,default=P/('qa-'+time.strftime('%Y%m%d-%H%M%S')));p.add_argument('--size',type=int,nargs=2,default=[1280,800]);p.add_argument('--chrome',type=Path,default=ROOT/'chromium_pkg/bin/chromium');p.add_argument('--hardware',action='store_true');p.add_argument('--lighting',choices=['packed','day'],default='packed',help='day loads same-folder ep07-lighting-v10.js, logs source SHA and applies day');p.add_argument('--ramp',action='store_true',help='Only with ramp candidate: actual B descent/turn frame at 192s');p.add_argument('--all',action='store_true',help='Add actual mirror-side sender/receiver context');a=p.parse_args();a.html=a.html.resolve();a.out=a.out.resolve();a.out.mkdir(parents=True,exist_ok=False)
 class H(http.server.SimpleHTTPRequestHandler):
  def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(a.html.parent),**kwargs)
  def log_message(self,*args):pass
 server=socketserver.TCPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_address[1]}/{quote(a.html.name)}'
 result={'sha256':hashlib.sha256(a.html.read_bytes()).hexdigest(),'actual_size':a.size,'shots':{},'errors':[],'http_errors':[]}
 try:
  with sync_playwright() as p:
   flags=['--no-sandbox','--disable-dev-shm-usage']+([] if a.hardware else ['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
   b=p.chromium.launch(executable_path=str(a.chrome),headless=True,args=flags);page=b.new_page(viewport={'width':a.size[0],'height':a.size[1]},device_scale_factor=1);page.set_default_timeout(360000)
   page.on('pageerror',lambda e:result['errors'].append(str(e)));page.on('console',lambda m:result['errors'].append(m.text) if m.type=='error' else None);page.on('response',lambda r:result['http_errors'].append([r.status,r.url]) if r.status>=400 else None)
   page.goto(url,wait_until='domcontentloaded');page.wait_for_function('window.ep07?.ready');page.evaluate('ep07.pauseRender=true');page.wait_for_function('ep07.photoReady')
   if a.lighting=='day':
    light=a.html.parent/'ep07-lighting-v10.js'
    if not light.is_file():raise FileNotFoundError(light)
    page.add_script_tag(path=str(light));assert page.evaluate("EP07Lighting.apply(window,'day')");result['lighting']={'mode':'day','file':str(light),'sha256':hashlib.sha256(light.read_bytes()).hexdigest()}
   else:result['lighting']={'mode':'packed'}
   page.evaluate("()=>{Array.from(document.querySelectorAll('[data-station]')).find(e=>e.dataset.station==='2').click();const q=document.querySelector('#quality');q.value='high';q.dispatchEvent(new Event('change'));}")
   page.wait_for_function("(()=>{const x=ep07.lifecycleStats();return !x.photoDrainBusy&&x.queuedPhoto===0})()")
   # Explicit director snapshots. The true rule checkpoint at each frame is saved.
   chain=[('mirror_A','ep07.previewStage2(\'A\')',190.5,False),('mirror_B_context','ep07.previewStage2(\'B\',\'context\')',190.5,False),('mirror_B_waist','ep07.previewStage2(\'B\',\'clip\')',190.5,False),('original_sender_portrait','ep07.previewStage2Contact(\'sender-context\',\'B\')',193.4,True),('original_sender_key_and_hands','ep07.previewStage2Contact(\'sender\',\'B\')',193.4,True),('original_receiving_window','ep07.previewStage2Contact(\'receiver\',\'B\')',196.5,False)]
   if a.ramp:chain.insert(3,('B_actual_ramp_approach',"ep07.previewStage2Contact('approach','B')",192.0,False))
   if a.all:chain.extend([('mirror_receiver_window','ep07.previewStage2Contact(\'receiver\',\'A\')',196.5,False),('mirror_sender_context','ep07.previewStage2Contact(\'sender\',\'A\')',193.4,False)])
   for name,cmd,clock,keyExpected in chain:
    ok=page.evaluate(cmd)
    if ok is not True:raise RuntimeError(f'{name}: actual native command rejected')
    # Force actual reflection update if shared budget held previous eye. No synthetic frame.
    page.evaluate('ep07.draw()');page.wait_for_timeout(450)
    d=page.evaluate("""()=>{const png=ep07.capture(true),k=ep07.ship.getObjectByName('ship.key_2'),s=ep07.getState(),mir=ep07.st[1].m.stage2Physical.mirrors.map(m=>({face:m.face,stats:m.stats()}));return {png,cam:{p:ep07.cam.position.toArray(),q:ep07.cam.quaternion.toArray(),fov:ep07.cam.fov,up:ep07.cam.up.toArray()},state:{elapsed:s.elapsed,phase:s.phase,keys:s.keys,solved:s.solved,events:s.events},director:ep07.stage2DirectorState(),key:k?{uuid:k.uuid,visible:k.visible,world:k.getWorldPosition(new THREE.Vector3()).toArray(),parent:k.parent.name}:null,mirrors:mir,lifecycle:ep07.lifecycleStats(),canvas:[ep07.renderer.domElement.width,ep07.renderer.domElement.height]};}""")
    data=base64.b64decode(d.pop('png').split(',',1)[1]);out=a.out/(name+'.png');out.write_bytes(data);d['sha256']=hashlib.sha256(data).hexdigest();d['actual_px']=list(Image.open(out).size)
    assert d['actual_px']==a.size==d['canvas'];assert abs(d['state']['elapsed']-clock)<.001;assert d['key'] and d['key']['visible']==keyExpected,(name,d['key'])
    if result['shots']:assert d['key']['uuid']==next(iter(result['shots'].values()))['key']['uuid']
    result['shots'][name]=d;print(name,d['director'],d['key']['visible'],flush=True);(a.out/'summary.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
   b.close()
 finally:
  (a.out/'summary.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));server.shutdown()
 if result['errors'] or result['http_errors']:raise SystemExit(2)
if __name__=='__main__':main()
