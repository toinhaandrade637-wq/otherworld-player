"""Capture the actual EP01 stage in Chromium. EP01 lives under the project HTTP root."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, os, json
root=os.environ.get('EP01_ROOT','http://127.0.0.1:8899')
folder=Path(os.environ.get('EP01_FINISH_DIR','/tmp/ep01-prop-finishes'))
folder.mkdir(exist_ok=True,parents=True)
baseline=os.getenv('BASELINE')=='1'
variant='before' if baseline else 'after'
shots=[
 ('mat',1758,[-3.72,1.72,2.960],[-3.72,0.014,2.86],54),
 ('board',1758,[-3.72,.23,3.002],[-3.72,.014,2.86],53),
 ('coins',1758,[-3.72,.076,2.849],[-3.72,.017,2.792],47),
 ('tiger',1758,[-3.772,.028,2.801],[-3.772,.016,2.792],48),
 ('fish',1758,[-3.668,.028,2.801],[-3.668,.016,2.792],48),
 ('spindle',1758,[-3.64,.032,2.773],[-3.678,.017,2.775],43),
 ('key',1780,[-3.745,.032,2.893],[-3.72,.024,2.885],46),
 ('palms',1799,[-3.72,.096,2.901],[-3.72,.016,2.942],60),
 ('tin',1758,[-2.46,.455,3.115],[-2.42,.052,2.62],54),
]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--renderer-process-limit=1','--num-raster-threads=4'])
 q=b.new_page(viewport={'width':960,'height':540})
 q.on('pageerror',lambda e:print('ERROR',e,flush=True))
 q.on('console',lambda msg: print(msg.text[:600],flush=True) if msg.type=='error' else None)
 if baseline:q.route('**/prop-finishes.js*',lambda r:r.fulfill(body='',content_type='application/javascript'))
 q.goto(root+'/episodes/ep01/v6/index.html?qa=1&stills=1',timeout=180000)
 q.wait_for_function('()=>window.EP01?.ready',polling=180,timeout=180000)
 print('ready',flush=True)
 q.evaluate("""()=>{
 let {renderer:r,camera:c,localSun:l,scene:s,world:w}=EP01;
 r.setPixelRatio(1);r.setSize(960,540,false);c.aspect=960/540;c.near=.00015;
 for(let x of s.children){if(x.isLight&&x.shadow&&x!==l)x.castShadow=false;}
 l.shadow.mapSize.set(768,768);l.shadow.map?.dispose();l.shadow.map=null;l.visible=true;
 window.captureProps=([t,pos,tgt,fov])=>{
 l.position.set(tgt[0]-.75,tgt[1]+1.2,tgt[2]+.75);l.target.position.set(...tgt);
 c.position.set(...pos);c.lookAt(...tgt);c.fov=fov;c.updateProjectionMatrix();r.shadowMap.enabled=true;
 EP01.story.view.render(EP01Story.sample(t));r.render(s,c);
 return r.domElement.toDataURL('image/png');
 };
 }""")
 if not baseline:
  result=q.evaluate("""()=>{
   const view=EP01.story.view,D=EP01Story,T=THREE,report={};
   const sample=t=>{const v=D.sample(t);view.render(v);EP01.world.root.updateMatrixWorld(true);return v;};
   const get=name=>view.stage.getObjectByName(name);
   const covers=[];view.stage.traverse(o=>{if(o.name==='palm_sliding_shield')covers.push(o)});
   const size=g=>new T.Box3().setFromObject(g,true).getSize(new T.Vector3()).multiplyScalar(1000).toArray();
   report.stops=[1754.95,1755.2,1755.6,1771,1799,1800,1754.95].map(t=>{
    sample(t);const stops=covers.map((c,i)=>(c.position.x-view.palmRings[i].position.x)*1000);
    return {t,key:view.key.visible,cover:[Math.min(...stops),Math.max(...stops)],greens:view.palmRings.filter(o=>o.material.color.getHexString()==='45c680').length};
   });
   sample(1780);report.chips=view.chipGroups.map(size);
   const tip=view.key.localToWorld(new T.Vector3(.0095,.001,0));
   report.tipErrorMm=tip.distanceTo(new T.Vector3(D.anchors.lock[0],EP01Layout.GREEN_MAT.h+.003,D.anchors.lock[1]))*1000;
   report.sleeve=size(get('spindle_olive_flax'));
   report.dies=view.chipGroups.map(g=>g.children.map(o=>o.name));
   const sheet=get('chengxi_rolled_aluminium_starter');
   report.sheetDepths=[73,76,78,75,73].map(t=>{
    sample(t);const a=sheet.geometry.attributes.position;
    let max=-Infinity,min=Infinity;
    for(let i=0;i<a.count;i++){max=Math.max(max,a.getY(i));min=Math.min(min,a.getY(i));}
    return (max-min)*1000;
   });
   report.paw=[1250,1613].map(t=>{const v=sample(t),p=view.thirdView.thirdPaw(v.props.chips[2],v.paw);
     return {t,contact:p?.contact,clear:p?.clear,gapMm:p?.minGap*1000};});
   return report;
  }""")
  print(json.dumps(result,ensure_ascii=False),flush=True)
  (folder/'measured.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
  assert result['tipErrorMm']<.001
  assert [x['greens'] for x in result['stops']]==[0,0,0,0,5,6,0]
  assert all(abs(x)<.001 for x in result['stops'][0]['cover'])
  assert all(abs(x-8)<.001 for x in result['stops'][2]['cover'])
  assert all(abs(x)<.001 for x in result['stops'][-1]['cover'])
  assert all(abs(a-9.8)<.001 and 2.5<b<3.2 and abs(c-9.8)<.001 for a,b,c in result['chips'])
  assert result['sheetDepths'][2]>result['sheetDepths'][1]>result['sheetDepths'][0]==result['sheetDepths'][-1]
 for name,*args in shots:
  if os.environ.get('ONLY') and name not in os.environ['ONLY'].split(','):continue
  img=q.evaluate('a=>captureProps(a)',args)
  (folder/f'{variant}-{name}.png').write_bytes(base64.b64decode(img.split(',')[1]))
  print(name,flush=True)
 b.close()
