from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,time,json,os,subprocess
D=Path(os.environ.get('OUTPUT_DIR','renders'));D.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 q=b.new_page(viewport={'width':640,'height':360});q.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
 q.goto(os.environ.get('EP01_URL','http://127.0.0.1:8000/'));q.wait_for_function('window.EP01?.ready',timeout=90000)
 print('READY',q.evaluate('({v:EP01.version,cat:EP01.world.hooks.cat.name})'),flush=True)
 q.evaluate('''()=>{let{renderer:r,camera:c,localSun:l,scene:s,world:w}=EP01;
 r.setPixelRatio(1);r.setSize(640,360,false);c.aspect=640/360;c.near=.0003;
 for(let x of s.children){if(x.isLight&&x.shadow&&x!==l){x.castShadow=false}}
 l.shadow.mapSize.set(384,384);l.shadow.map?.dispose();l.shadow.map=null;l.visible=true; 
 window.configure=(pos,tgt,fov,catVisible,shadows)=>{w.hooks.cat.visible=catVisible;l.position.set(tgt[0]-.75,tgt[1]+1.2,tgt[2]+.75);l.target.position.set(...tgt);c.position.set(...pos);c.lookAt(...tgt);c.fov=fov;c.near=.0003;c.updateProjectionMatrix();r.shadowMap.enabled=shadows;};
 window.frame=t=>{const v=EP01Story.sample(t);EP01.story.view.render(v);if(w.hooks.robot){const p=EP01Space.robotPosition(Math.max(0,t));w.hooks.robot.position.set(p[0],0,p[1]);}
 r.render(s,c);return r.domElement.toDataURL('image/jpeg',.92);};}''')
 shots=[
 ('rescue',719.5,773,6,[4.173,.112,1.725],[4.307,.053,1.55],53,False,True),
 ('trial',709.5,713.5,8,[4.173,.112,1.725],[4.307,.053,1.55],53,False,True),
 ('axle',113,122,8,[-3.923,.040,.371],[-3.864,.006,.35],61,True,True),
 ('axle_return',130,139,8,[-3.799,.018,.388],[-3.862,.006,.35],63,True,True),
 ]
 for name,start,end,fps,pos,tgt,fov,cat,shadow in shots:
  out=D/name;out.mkdir(exist_ok=True);n=round((end-start)*fps);q.evaluate('a=>configure(...a)',[pos,tgt,fov,cat,shadow]);st=time.monotonic()
  for i in range(n):
   t=start+i/fps
   data=q.evaluate('''t=>frame(t)''',t)
   (out/f'{i:05}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
   if i%18==0:print(name,i,'/',n,'elapsed',round(time.monotonic()-st,2),flush=True)
  subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate',str(fps),'-i',str(out/'%05d.jpg'),'-c:v','libx264','-preset','fast','-crf','18','-r','24','-pix_fmt','yuv420p',str(D/f'{name}.mp4')],check=True)
  print('complete',name,round(time.monotonic()-st,2),flush=True)
 b.close()
