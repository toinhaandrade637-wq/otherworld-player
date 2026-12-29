from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,os,json,subprocess,time
from PIL import Image
from io import BytesIO
D=Path(os.environ.get('OUTPUT_DIR','first-live-render'));D.mkdir(exist_ok=True)
E=Path(__file__).resolve().parents[1]/'evidence'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 q=b.new_page(viewport={'width':640,'height':360});q.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True));q.goto(os.environ.get('EP01_URL','http://127.0.0.1:8000/episodes/ep01/v6/index.html?qa=1'));q.wait_for_function('window.EP01?.ready',timeout=90000)
 q.evaluate('''()=>{let A=EP01,r=A.renderer,c=A.camera,s=A.scene;r.setPixelRatio(1);r.setSize(640,360,false);c.aspect=640/360;c.updateProjectionMatrix();for(let o of s.children)if(o.isLight&&o!==A.localSun)o.castShadow=false;
 window.qaGo=(id,op,v=null)=>{EP01.invoke('ep01:live:actor',id);if(!EP01.invoke('ep01:live:'+op,v))throw Error(op+': '+EP01.firstLive.state().message);return EP01.firstLive.state()};
 window.qaTick=sec=>{let n=Math.max(1,Math.ceil(sec/.05));for(let i=0;i<n;i++)EP01.firstLive.step(sec/n);return EP01.firstLive.state()};
 window.qaCapture=(advance=0)=>{if(advance)qaTick(advance);A.renderer.render(A.scene,A.camera);return A.renderer.domElement.toDataURL('image/jpeg',.92)};
 A.invoke('ep01:live:startLocal');}''')
 def go(id,op,v=None):
  r=q.evaluate('a=>qaGo(...a)',[id,op,v]);print(op,r['message'],flush=True)
  return r
 def tick(sec):return q.evaluate('t=>qaTick(t)',sec)
 def camera(id,pos=None,target=None,fov=55):
  q.evaluate('''([id,pos,target,fov])=>{EP01.setCamera(id);let {camera:c,localSun:l}=EP01;if(pos){c.position.set(...pos);c.lookAt(...target);c.fov=fov;c.near=.0003;c.updateProjectionMatrix();l.visible=true;l.position.set(target[0]-.7,target[1]+1.2,target[2]+.7);l.target.position.set(...target);}}''',[id,pos,target,fov])
 def frame(sec=0):return base64.b64decode(q.evaluate('t=>qaCapture(t)',sec).split(',')[1])
 def still(name):
  p=E/(name+'.webp');Image.open(BytesIO(frame())).convert('RGB').save(p,quality=92)
 def clip(name,sec,fps=8):
  out=D/name;out.mkdir(exist_ok=True)
  for i in range(round(sec*fps)):
   (out/f'{i:05}.jpg').write_bytes(frame(0 if i==0 else 1/fps))
  # exact 1x for the individual mechanic clips; fixed camera, no invented frames.
  subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate',str(fps),'-i',str(out/'%05d.jpg'),'-r','24','-c:v','libx264','-crf','18','-pix_fmt','yuv420p',str(D/(name+'.mp4'))],check=True)
  print('clip',name,flush=True)
 go('aye','lift');go('cheng','flip');tick(3);go('cheng','sight');camera('axle_inner');go('cheng','skillStop')
 go('chen','hold');go('zhou','hold');go('ji','hold');go('cheng','reflector');tick(5);go('cheng','light');tick(3)
 camera('under_sofa',[-3.66,.092,.22],[-3.84,.027,.35],56);still('live_paw_cloth')
 go('aye','probeIn');camera('axle_inner');clip('empty_in',3);tick(.3)
 go('aye','probeBack');camera('under_sofa');clip('empty_back',3);tick(.3)
 go('aye','loadIn');tick(4);camera('axle_inner')
 go('aye','loadBack');clip('loaded_back',3);Image.open(D/'loaded_back'/'00014.jpg').convert('RGB').save(E/'live_flat_chip_loaded.webp',quality=93);tick(.3);camera('under_sofa');still('live_loaded_outside')
 for id in ['chen','zhou','ji']:go(id,'release')
 go('aye','gripAxle');tick(1);go('aye','green');tick(2)
 camera('under_sofa',[-3.69,.075,.21],[-3.77,.022,.35],58);tick(48)
 go('aye','release');go('aye','chip');tick(3);go('aye','takeChip');go('zhou','green');tick(48)
 q.evaluate("EP01.invoke('ep01:live:receiver','zhou')")
 camera('green',[-3.69,.075,2.89],[-3.718,.027,2.831],53);still('live_before_handoff')
 go('aye','passChip');still('live_two_hand_handoff');tick(.5)
 go('zhou','slot');tick(3);camera('green',[-3.71,.070,2.74],[-3.772,.018,2.792],53);still('live_before_deposit')
 go('zhou','deposit');tick(.45);still('live_valid_slot_current')
 print('FINAL',q.evaluate('EP01.firstLive.state().rule.chipsIn'),flush=True);b.close()
