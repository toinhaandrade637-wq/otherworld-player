"""Actual EP01 WebGL camera A/B; actual rays and gameplay regression."""
import os,json,base64,ast
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8806')
OUT=Path(os.environ.get('MICRO_OUT','/tmp/ep01-props3-proof'));OUT.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium131/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':800,'height':450});errors=[];console=[]
 page.on('pageerror',lambda e:(errors.append(str(e)),print('pageerror',str(e),flush=True)));page.on('console',lambda m:console.append(m.text) if m.type=='error' else None)
 page.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 page.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');page.wait_for_function('()=>window.EP01?.ready',timeout=180000,polling=100); print('boot ready',flush=True)
 page.evaluate("""()=>{const a=EP01,r=a.renderer,c=a.camera;r.setPixelRatio(1);r.setSize(800,450,false);c.aspect=800/450;c.updateProjectionMatrix();
 window.microQA=(t,pos,target,fov)=>{
 const {renderer:r,camera:c,scene:s,localSun:l,world:w,micro:m}=EP01;
 if(t!==null)EP01.story.view.render(EP01Story.sample(t));c.position.set(...pos);c.lookAt(...target);c.fov=fov;c.near=.0003;c.updateProjectionMatrix();
 l.visible=true;l.position.set(target[0]-.75,target[1]+1.2,target[2]+.75);l.target.position.set(...target);
 const snapshot=()=>JSON.stringify(EP01.getState());
 const rays=()=>{s.updateMatrixWorld(true);const pts=[target,...EP01Story.ids.map(id=>{let p=EP01.story.view.last().players[id].p;return [p[0],EP01Story.floorHeight(p),p[1]];})];
 return pts.map(p=>{let a=new THREE.Vector3(p[0],p[1]+.15,p[2]);let ray=new THREE.Raycaster(a,new THREE.Vector3(0,-1,0),.0005,.19);
 return ray.intersectObjects(s.children,true).map(h=>[h.object.uuid,h.object.name,+h.distance.toFixed(7)]);});};
 const state=snapshot(); m.ao.mesh.visible=false;m.setLook(false);
 const before=rays(),shot0=EP01.capture(),calls0=r.info.render.calls;
 m.setLook(true);const lookOnly=t===1758?EP01.capture():null;m.ao.mesh.visible=true;
 const begin=performance.now();m.ao.update(c);const updateMs=performance.now()-begin;
 const shot1=EP01.capture(),calls1=r.info.render.calls,after=rays(),stats=m.ao.stats();
 // Check actual nearest visible authored support at the centroid of each
 // projected triangle, ignoring characters/moving small props and artwork.
 const supportNames=/^floor12cmBoards$|^floorSupport$|^rug$|^greenMat$|rubber_pad_with_recesses|worn_2mm_tapered_rubber_lip|chip_recess_bottom|live_tensioned_cloth|pressure_moulded_pad_base|refuge|ramp|lever/i;
 const support=[];w.root.traverse(o=>{if(o.isMesh&&o.visible&&supportNames.test(o.name)&&!o.userData.nonSolidDecal)support.push(o)});
 const v=EP01.story.view,ref=v.stage.getObjectByName('A15.05_Refuge');if(ref?.children[0]?.isMesh)support.push(ref.children[0]);
 const pressure=v.stage.children.find(o=>o.isMesh&&Math.abs(o.position.x-EP01Story.anchors.lever[0]-.005)<.00001&&Math.abs(o.position.y-.0025)<.00001&&Math.abs(o.position.z-EP01Story.anchors.lever[1])<.00001);if(pressure)support.push(pressure);
 const ap=m.ao.mesh.geometry.attributes.position,range=m.ao.mesh.geometry.drawRange.count;
 let supportHit=0,close=0,largest=0;for(let i=0;i<range;i+=Math.max(3,3*Math.floor(range/90))){
   const p=new THREE.Vector3();for(let j=0;j<3;j++)p.add(new THREE.Vector3().fromBufferAttribute(ap,i+j));p.multiplyScalar(1/3);
   const hit=new THREE.Raycaster(new THREE.Vector3(p.x,p.y+.003,p.z),new THREE.Vector3(0,-1,0),0,.012).intersectObjects(support,false)[0];
   if(hit){const gap=Math.abs(hit.point.y-p.y);supportHit++;if(gap<.0012)close++;largest=Math.max(largest,gap);}
 }
 if(JSON.stringify(before)!==JSON.stringify(after))throw Error('visual layer changed actual scene rays');
 if(snapshot()!==state)throw Error('visual layer changed rule state');
 if(after.flat().some(h=>h[1]==='EP01_microContactAmbient'))throw Error('AO ray hit');
 return {shot0,shot1,lookOnly,calls0,calls1,stats,look:m.look()&&Object.fromEntries(['longwood','endwood','metal'].map(k=>[k,m.look()[k]])),rays:before.map(a=>a.length),stateUnchanged:true,supportRaySamples:{supportHit,close,largest},updateMs};
 };}""")
 proof=[]
 for name,t,pos,tgt,fov in [('pad',1758,[-3.65,.075,2.94],[-3.72,.012,2.82],52),('shaft',118,[-3.781,.025,.401],[-3.86,.009,.35],54),('refuge',742,[4.173,.112,1.725],[4.307,.053,1.55],53),('cup',1109,[.57,.105,1.24],[.70,.050,1.32],58)]:
  q=page.evaluate('a=>microQA(...a)',[t,pos,tgt,fov])
  for k in ['shot0','shot1']:(OUT/(name+'-'+k+'.png')).write_bytes(base64.b64decode(q.pop(k).split(',')[1]))
  if q.get('lookOnly'):(OUT/(name+'-lookOnly.png')).write_bytes(base64.b64decode(q['lookOnly'].split(',')[1]))
  q.pop('lookOnly',None);q['name']=name;proof.append(q);print(q,flush=True)
  (OUT/'ab-proof.json').write_text(json.dumps(proof,indent=2))
 q=page.evaluate("""()=>{const a=EP01,m=a.micro,st=JSON.stringify(a.getState()),probe=m.probe('cup',64);if(!probe.ok)return probe;
 const shot=a.capture();probe.dispose();if(JSON.stringify(a.getState())!==st)throw Error('probe changed game state');
 return {ok:true,ms:probe.ms,resolution:probe.resolution,materials:probe.materials,shot};}""")
 if q.get('ok'):(OUT/'cup-probe.png').write_bytes(base64.b64decode(q.pop('shot').split(',')[1]))
 (OUT/'probe-proof.json').write_text(json.dumps(q,indent=2));print('probe',q,flush=True)
 td=Path(__file__).resolve().parent
 body=next(n.body for n in ast.parse((td/'first_live_browser.py').read_text()).body if isinstance(n,ast.With))
 code=ast.literal_eval(next(n for n in ast.walk(ast.Module(body=body,type_ignores=[])) if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='data' for t in n.targets) and isinstance(n.value,ast.Call)).value.args[0])
 first=page.evaluate(code.replace("g.label.includes('第一芯')","g.label.includes('实体游戏')"))
 q=page.evaluate("()=>microQA(null,[-3.682,.035,2.748],[-3.721,.015,2.792],52)")
 for k in ['shot0','shot1']:(OUT/('live-first-slot-'+k+'.png')).write_bytes(base64.b64decode(q.pop(k).split(',')[1]))
 (OUT/'live-first-ray-proof.json').write_text(json.dumps(q,indent=2))
 (OUT/'first-proof.json').write_text(json.dumps(first,ensure_ascii=False,indent=2));print('first',len(first['log']),flush=True)
 # Complete proven desk sequence through the same page, not a new render context.
 body=next(n.body for n in ast.parse((td/'second_live_browser.py').read_text()).body if isinstance(n,ast.With))
 start=next(i for i,n in enumerate(body) if isinstance(n,ast.Expr) and 'startDesk' in ast.unparse(n))
 stop=next(i for i,n in enumerate(body) if isinstance(n,ast.Assert) and ast.unparse(n)=='assert not errs, errs')
 env={'f':page,'EVID':OUT,'os':os,'json':json,'base64':base64,'errs':errors}
 # The final actual slot is captured below; skip extra costly image passes.
 os.environ['CAPTURE']='0'
 exec(compile(ast.Module(body=body[start:stop],type_ignores=[]),'<actual second>', 'exec'),env)
 (OUT/'second-proof.json').write_text(json.dumps({'state':env['state'](),'actions':env['history'],'contactSamples':env['samples']},ensure_ascii=False,indent=2))
 print('second',len(env['history']),flush=True)
 q=page.evaluate("()=>microQA(null,[-3.682,.035,2.748],[-3.721,.015,2.792],52)")
 for k in ['shot0','shot1']:(OUT/('live-second-slot-'+k+'.png')).write_bytes(base64.b64decode(q.pop(k).split(',')[1]))
 (OUT/'live-second-ray-proof.json').write_text(json.dumps(q,indent=2))
 assert not errors,errors
 assert not [x for x in console if 'Shader Error' in x or 'VALIDATE_STATUS' in x or 'ERROR: 0:' in x],console
 print('PASS micro render + first and second actual contacts',flush=True);b.close()
