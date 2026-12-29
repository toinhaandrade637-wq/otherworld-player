"""Actual studio entry-point comparative closeups. Same camera and scene state in all variants."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,base64
out=Path(os.environ.get("PROP_CAPTURE_DIR","/tmp/ep01-props-comparison"));out.mkdir(exist_ok=True,parents=True)
prefix=os.environ.get("PROP_VARIANT","next")
root=os.environ.get("EP01_ROOT","http://127.0.0.1:8796")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 q=b.new_page(viewport={"width":1024,"height":576});errs=[];q.on("pageerror",lambda e:errs.append(str(e)))
 if os.environ.get("DIRECT")=="1": f=q
 else:
  q.goto(root+"/#ep01")
  q.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000)
  f=next(fr for fr in q.frames if '/episodes/ep01/v6/index.html' in fr.url)
 f.goto(root+'/episodes/ep01/v6/index.html?qa=1');f.wait_for_function("()=>window.EP01?.ready",timeout=120000)
 f.evaluate("""()=>{let{renderer:r,camera:c,localSun:l,scene:s,world:w}=EP01;r.setPixelRatio(1);r.setSize(1024,576,false);c.aspect=1024/576;c.near=.0003;for(let x of s.children){if(x.isLight&&x.shadow&&x!==l)x.castShadow=false;}l.shadow.mapSize.set(768,768);l.shadow.map?.dispose();l.shadow.map=null;l.visible=true;
 window.captureProp=(t,pos,tgt,fov,catVisible)=>{w.hooks.cat.visible=catVisible;l.position.set(tgt[0]-.75,tgt[1]+1.2,tgt[2]+.75);l.target.position.set(...tgt);c.position.set(...pos);c.lookAt(...tgt);c.fov=fov;c.updateProjectionMatrix();r.shadowMap.enabled=true;EP01.story.view.render(EP01Story.sample(t));r.render(s,c);return r.domElement.toDataURL('image/png');};}""")
 shots=[('green',1758,[-3.55,.19,3.03],[-3.72,.013,2.85],57,True),('sofa',118,[-3.76,.041,.44],[-3.865,.02,.35],61,True),('refuge',742,[4.173,.112,1.725],[4.307,.053,1.55],53,False),('cup',1050,[.57,.105,1.24],[.70,.050,1.32],58,True),('hook',1532,[4.21,.039,1.664],[4.275,.008,1.62],54,False)]
 for shot in shots:
  nm,*args=shot;img=f.evaluate("args=>captureProp(...args)",args);(out/f"{prefix}-{nm}.png").write_bytes(base64.b64decode(img.split(',')[1]));print(nm,flush=True)
 assert not errs,errs
 b.close()
