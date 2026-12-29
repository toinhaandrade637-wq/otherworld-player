"""Actual staged cat paw support after independent native CPU proof.
No rule progress or synthetic geometry. Uses real current root UI.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,base64
ROOT=os.getenv('EP01_ROOT','http://127.0.0.1:8798')
out=Path(__file__).resolve().parents[1]/'proof';out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM','/tmp/chromium131/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':640,'height':360});errors=[];shaders=[];warnings=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda c:(shaders.append(c.text) if c.type=='error' and any(x in c.text.lower() for x in ['shader','webglprogram','gl_invalid']) else warnings.append(c.text) if c.type=='warning' and 'cat' in c.text.lower() else None))
 qs=os.getenv('EP01_QUERY','?grade=3&details=1')
 page.goto(ROOT+'/episodes/ep01/v6/index.html'+qs,wait_until='domcontentloaded');page.wait_for_function('()=>window.EP01?.ready',timeout=120000)
 d=page.evaluate("""()=>{
  const A=EP01.story,C=EP01.world.hooks.catRig,D=EP01Story,T=THREE,walk=[],idle=[];
  for(let t of [35.2,40,82,87.8,403.1,405,407,408,409,409.05,410,420,440,460,479.8,495.2,512,535.5]){
   A.seek(t);const q=A.sample(t),r=C.walkProof();if(!q.cat.moving)continue;walk.push({t,cat:q.cat,proof:r,root:C.group.parent.getWorldPosition(new T.Vector3()).toArray()});
  }
  for(let t of [118,536,1405,1613,1630]){
   A.seek(t);const q=A.sample(t),a=t>=536?A.view.thirdView.thirdPaw(q.props.chips[2],q.paw,q.cat.p):null;
   idle.push({t,walk:C.walkProof(),contact:a,calibration:C.pressProof()});
  }
  return {scope:'actual current root browser native cat walk support and retained exact third disc',lighting:EP01.lightingQuality?.grade,details:!!EP01.residentialDetails,catMorph:EP01.catMorph,catMaterial:EP01.catMaterial,walk,idle};
 }""")
 if os.getenv('CAPTURE')=='1':
  s=page.evaluate("""()=>{EP01.story.seek(409);let q=EP01.story.sample(409),c=EP01.camera,r=EP01.renderer,p=q.cat.p;c.position.set(p[0]-.32,.075,p[1]+.30);c.lookAt(p[0],.065,p[1]);c.fov=40;c.near=.0003;r.setPixelRatio(1);r.setSize(960,540,false);c.aspect=960/540;c.updateProjectionMatrix();return EP01.capture()}""")
  (out/'cat-walk-foot-actual.png').write_bytes(base64.b64decode(s.split(',')[1]))
 d.update(pageErrors=errors,shaderErrors=shaders,warnings=warnings)
 (out/'cat-walk-browser-proof.json').write_text(json.dumps(d,indent=2))
 print('actual walk',[(x['t'],x['proof']['lowestBefore'],x['proof']['lowestAfter'],x['proof']['planted']) for x in d['walk']],flush=True)
 print('idle contact',[(x['t'],x['contact']['discGap'] if x['contact'] else None) for x in d['idle']],flush=True)
 print('morph',d.get('catMorph'),'errors',errors,shaders,warnings,flush=True)
 b.close()
 assert not errors and not shaders
 assert all(x['proof'] and -.00035<=x['proof']['lowestAfter']<=.00070 and x['proof']['planted'] for x in d['walk'])
 assert all(x['proof']['rootY']>=0 and not x['proof']['allAirAfter'] for x in d['walk'])
 assert all(x['walk'] is None for x in d['idle'])
 assert next(x['contact']['contact'] for x in d['idle'] if x['t']==536)
 assert not next(x['contact']['clear'] for x in d['idle'] if x['t']==1405)
 assert next(x['contact']['clear'] for x in d['idle'] if x['t']==1613)
