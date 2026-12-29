from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import base64
from pathlib import Path
D=Path(__file__).resolve().parents[1]/'evidence'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 q=b.new_page(viewport={'width':960,'height':540});q.goto('http://127.0.0.1:8000/');q.wait_for_function('window.EP01?.ready',timeout=90000)
 shots=[('sofa_pass_before_gray',114,'axle_inner',None),('sofa_pass_after_gray',118,'axle_inner',None)]
 for name,t,cam,flap in shots:
  data=q.evaluate('''([t,cam,flap])=>{let{renderer:r,camera:c,scene:s,localSun:l}=EP01;EP01.story.seek(t);EP01.setCamera(cam);const f=EP01.story.view.stage.getObjectByName('hingedFlap');if(flap!==null)f.rotation.z=flap;
   r.setPixelRatio(1);r.setSize(960,540,false);c.aspect=16/9;c.updateProjectionMatrix();
   r.toneMappingExposure=1.0;for(let o of s.children)if(o.isLight&&o!==l){o.intensity=o.isHemisphereLight?.45:o.isDirectionalLight?.18:0;o.castShadow=false}
   l.visible=true;l.intensity=1.65;l.position.set(-3.88,.065,.25);l.target.position.set(-3.864,.014,.35);l.shadow.mapSize.set(1024,1024);l.shadow.map?.dispose();l.shadow.map=null;
   const original=[],bg=new THREE.MeshStandardMaterial({color:0x646464,roughness:.92,envMapIntensity:.25}),prop=new THREE.MeshStandardMaterial({color:0x8e8e8e,roughness:.78,envMapIntensity:.25}),rod=new THREE.MeshStandardMaterial({color:0xd3d3d3,roughness:.45,envMapIntensity:.35});
   s.traverse(o=>{if(o.isMesh){original.push([o,o.material]);o.material=bg}});EP01.story.view.stage.traverse(o=>{if(o.isMesh)o.material=prop});EP01.story.view.spool.traverse(o=>{if(o.isMesh)o.material=rod});let out=EP01.capture();for(let [o,m] of original)o.material=m;bg.dispose();prop.dispose();rod.dispose();return out}''',[t,cam,flap])
  im=Image.open(BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB');im.save(D/f'{name}.webp',quality=91);print(name,flush=True)
 b.close()
