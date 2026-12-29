"""Same production EP01 and camera transforms, only stage-view.js varied.
Option STAGE_FILE=/path/baseline.js swaps only that file using Playwright's
local request interception. No reference artwork is embedded in the output.
"""
import base64,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=os.environ.get('EP01_ROOT','http://127.0.0.1:8796')
out=Path(os.environ.get('PROP_CAPTURE_DIR','/tmp/ep01-round2-props-evidence'));out.mkdir(parents=True,exist_ok=True)
pref=os.environ.get('PROP_VARIANT','after')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':960,'height':540});errors=[];console=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m: console.append(m.text) if m.type=='error' else None)
 if os.environ.get('STAGE_FILE'):
  code=Path(os.environ['STAGE_FILE']).read_text()
  page.route('**/src/stage-view.js*',lambda route:route.fulfill(status=200,content_type='application/javascript',body=code))
 page.goto(root+'/episodes/ep01/v6/index.html?qa=1')
 page.wait_for_function('()=>window.EP01?.ready',timeout=120000)
 page.evaluate("""()=>{let{renderer:r,camera:c,localSun:l,scene:s,world:w}=EP01;r.setPixelRatio(1);r.setSize(960,540,false);c.aspect=960/540;c.near=.0003;l.visible=true;
 window.captureProp=(t,pos,tgt,fov)=>{l.position.set(tgt[0]-.75,tgt[1]+1.2,tgt[2]+.75);l.target.position.set(...tgt);c.position.set(...pos);c.lookAt(...tgt);c.fov=fov;c.updateProjectionMatrix();r.shadowMap.enabled=true;r.shadowMap.needsUpdate=true;EP01.story.view.render(EP01Story.sample(t));r.render(s,c);return r.domElement.toDataURL('image/png');};}""")
 shots=[
  ('green',1758,[-3.55,.19,3.03],[-3.72,.013,2.85],57),
  ('chip',1758,[-3.682,.035,2.748],[-3.721,.015,2.792],52),
  ('shaft',118,[-3.781,.025,.401],[-3.86,.009,.35],54),
  ('frame',95,[-3.735,.060,.420],[-3.940,.038,.35],56),
  ('refuge',742,[4.173,.112,1.725],[4.307,.053,1.55],53),
  ('lever',742,[4.212,.040,1.605],[4.279,.016,1.55],54),
  ('cup',1109,[.57,.105,1.24],[.70,.050,1.32],58)
 ]
 for row in ([] if os.environ.get('PROP_SKIP_CAPTURE')=='1' else shots):
  name,*a=row;img=page.evaluate('a=>captureProp(...a)',a);(out/f'{pref}-{name}.png').write_bytes(base64.b64decode(img.split(',')[1]));print(name,flush=True)
 assert not errors,errors
 shader_errors=[x for x in console if 'Shader Error' in x or 'VALIDATE_STATUS' in x or 'ERROR: 0:' in x]
 assert not shader_errors,shader_errors
 if pref=='after':
  # Reuse this same loaded Three.js scene for the complete existing live
  # regression scripts (not alternate mock geometry, no second browser load).
  import ast,json
  td=Path(__file__).resolve().parent
  def withbody(name):
   module=ast.parse((td/name).read_text());return next(n.body for n in module.body if isinstance(n,ast.With))
  def expr_assign(body,name):
   n=next(n for n in ast.walk(ast.Module(body=body,type_ignores=[])) if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id==name for t in n.targets) and isinstance(n.value,ast.Call))
   return ast.literal_eval(n.value.args[0])
  fbody=withbody('first_live_browser.py')
  data=page.evaluate(expr_assign(fbody,'data'));(out/'first-live-proof.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
  print('PASS',len(data['log']),'first actions;',len(data['bounds']),'aperture samples;',data['transportSamples'],'actual movement samples',flush=True)
  onward=page.evaluate(expr_assign(fbody,'onward'));(out/'first-to-desk-proof.json').write_text(json.dumps(onward,ensure_ascii=False,indent=2));print('PASS same-session first-to-desk',flush=True)
  rbody=withbody('live_rescue_browser.py')
  for n in rbody:
   if isinstance(n,ast.Expr) and isinstance(n.value,ast.Call):
    c=n.value
    if isinstance(c.func,ast.Attribute) and c.func.attr=='evaluate' and isinstance(c.args[0],ast.Constant):
     page.evaluate(ast.literal_eval(c.args[0]))
    elif isinstance(c.func,ast.Name) and c.func.id=='run':page.evaluate('()=>{const {I,D,V,T,a,s,tick,assert}=qa;'+ast.literal_eval(c.args[0])+'}')
  rdata=page.evaluate('()=>{const {I,D,V,T,a,s,tick,assert}=qa;'+expr_assign(rbody,'data')+'}')
  (out/'rescue-live-proof.json').write_text(json.dumps(rdata,ensure_ascii=False,indent=2));print('PASS rescue',len(rdata['actions']),'actions',len(rdata['samples']),'pressure samples',flush=True)
  final=page.evaluate(expr_assign(withbody('final_live_browser.py'),'data'))
  (out/'final-fixture-proof.json').write_text(json.dumps(final,ensure_ascii=False,indent=2));print('PASS final fixture',len(final['log']),'physical contact/lock/palm actions',flush=True)
 assert not errors,errors
 b.close()
