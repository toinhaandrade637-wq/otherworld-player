from playwright.sync_api import sync_playwright
from pathlib import Path
import json,math,os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM',None),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 q=b.new_page(viewport={'width':640,'height':360});errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.goto(os.environ.get('EP01_URL','http://127.0.0.1:8776/'));q.wait_for_function('window.EP01?.ready',timeout=90000)
 data=q.evaluate('''()=>{const V=EP01.story.view,D=EP01Story,T=THREE;
 const out={rescue:[],shaft:[],scrub:[],cat:[]};let err=0;
 for(let i=0;i<=180;i++){let t=720+i*.25,q=D.sample(t);V.render(q);let contact=V.auditContact('chen',q.players.chen.target,'R');err=Math.max(err,contact);if(i%20===0)out.rescue.push({t,contact,clock:q.rescue,lever:V.lever.rotation.z,door:V.door.position.y});}
 out.maxContactErrorM=err;
 for(let t of [109,110,115,118,126,130,144,146,300,315,330]){
  let q=D.sample(t);V.render(q);V.spool.updateMatrixWorld(true);const b=new T.Box3().setFromObject(V.spool,true);
  out.shaft.push({t,x:q.props.spool[0],roll:V.roll.rotation.z,extent:b.getSize(new T.Vector3()).toArray(),bottom:b.min.y-D.floorHeight(q.props.spool),top:b.max.y-D.floorHeight(q.props.spool),yaw:V.spool.rotation.y});
 }
 for(let t of [764.99,765,765.249,765.25,765.75,766.25,766.75,765.75,764.99]){let q=D.sample(t);V.render(q);out.scrub.push({t,gate:V.door.position.y,ring:V.leverRing.material.color.getHex(),counter:V.counter.position.y,clock:q.rescue});}
 for(let t of [0,88,118,1405,1611,1613,1620]){V.render(D.sample(t));let c=EP01.world.hooks.catRig;out.cat.push({t,paw:D.sample(t).paw,rig:c.group.name,toe:c.toe?.getWorldPosition(new T.Vector3()).toArray()});}
 return out;}''')
 assert data['maxContactErrorM']<.0015,data['maxContactErrorM']
 assert max(s['top'] for s in data['shaft'] if s['x']<=-3.864)<.008
 assert abs(data['shaft'][4]['roll']-data['shaft'][7]['roll'])>1
 a=data['scrub'];assert a[0]['gate']==a[-1]['gate'] and a[4]['gate']==a[-2]['gate'];assert a[1]['ring']!=a[0]['ring'] and a[1]['gate']==a[0]['gate'];assert a[6]['gate']>a[4]['gate'] and a[6]['counter']<a[4]['counter']
 assert not errors,errors
 data['errors']=errors;data['limitations']='Kinematic proof; not rigid-contact force simulation or full film acceptance.'
 Path('evidence/physical-v6-proof.json').write_text(json.dumps(data,indent=2,ensure_ascii=False));print('PASS',data['maxContactErrorM'],json.dumps(data['scrub'],ensure_ascii=False),flush=True)
 b.close()
