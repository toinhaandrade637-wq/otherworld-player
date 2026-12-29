"""Run with a local HTTP server for this scene. Example:
python3 -m http.server 8000; EP01_URL=http://127.0.0.1:8000/index.html CHROMIUM=/path/to/chrome python3 tests/browser_stage.py
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,time
url=os.environ.get("EP01_URL","http://127.0.0.1:8000/index.html")
args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 opts={'headless':True,'args':args}
 if os.environ.get('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=p.chromium.launch(**opts);q=b.new_page(viewport={'width':1280,'height':720});errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 start=time.monotonic();q.goto(url);q.wait_for_function('window.EP01?.ready===true',timeout=90000)
 boot=time.monotonic()-start
 # actual authored browser controls and cold-open alias; no duplicate physical world.
 beat=q.locator('#storyBeat');count=beat.locator('option').count();assert count==17,count
 beat.select_option('01');assert '未计时' in q.locator('#clock').inner_text()
 beat.select_option('12');assert q.locator('#clock').inner_text()=='12:00'
 q.locator('#storyActor').select_option('chen');q.locator('#storyActor').select_option('')
 q.locator('#storyPaths').check();q.locator('#storyPaths').uncheck()
 data=q.evaluate('''()=>{
 const A=EP01.story,D=EP01Story,cast=A.view.cast,pts=[];let maxRescue=0;
 for(let i=0;i<=180;i++){let t=720+i*.25;A.seek(t);let q=A.sample(t),p=q.players.chen;let err=A.view.auditContact('chen',p.target,p.hand);maxRescue=Math.max(maxRescue,err);if(i%30===0)pts.push({t,err,remaining:q.rescue,holder:q.rule.rescue.holder,doorY:A.view.door.position.y});}
 const events=[];for(let t of [80,84,85,86,87,88,95,110,125,329,330,340,710,720,740,764.95,765,1150,1300,1497,1504,1517,1518,1540,1615,1759.85,1760,1762.7,1763,1767,1767.5,1780,1784,1788,1792,1795,1800]){
   A.seek(t);let s=A.sample(t);for(let [id,p] of Object.entries(s.players))if(p.target)events.push({t,id,error:A.view.auditContact(id,p.target,p.hand||'R'),target:p.target,pose:p.kind});}
 const shoe=[];for(let t of [688,689.99,690,1797.3,1798.55,1800]){A.seek(t);let rig=cast.native(A.actors.aye),p=D.palms.chen,feet={};for(let side of ['L','R']){let box=new THREE.Box3().setFromObject(rig['foot'+side]);feet[side]={min:box.min.toArray(),max:box.max.toArray()};}
  let cover=['L','R'].some(s=>feet[s].min[0]<=p[0]&&feet[s].max[0]>=p[0]&&feet[s].min[2]<=p[1]&&feet[s].max[2]>=p[1]);shoe.push({t,cover,feet,actorOut:A.sample(t).rule.out.aye});}
 A.seek(1800);
 return {maxRescueContactErrorM:maxRescue,rescueSamples:181,rescuePoints:pts,events,shoe,finalRule:EP01.getState(),cameraCount:EP01.getStudioState().cameras.length}
 }''')
 assert data['maxRescueContactErrorM']<.001,data['maxRescueContactErrorM']
 assert all(x['error']<.002 for x in data['events']),[x for x in data['events'] if x['error']>=.002]
 assert data['shoe'][3]['cover'] and not data['shoe'][4]['cover']
 # At last pre-ejection moment, left heel enters the actual swept boundary
 # while right toe remains outside. The actor root is not used as foot proxy.
 z=1.275;r=data['shoe'][1];assert r['feet']['L']['min'][2]<z and r['feet']['R']['min'][2]>z,r
 assert data['finalRule']['successAt']==1800
 assert not errors,errors
 data.update({'readySeconds':boot,'beatCount':count,'pageErrors':errors,'scope':'rendered skeletal contact, phase and exact foot extents; director preview'})
 out=Path(__file__).resolve().parents[1]/'evidence/browser-contact-proof.json';out.write_text(json.dumps(data,ensure_ascii=False,indent=2));print('PASS',boot,'seconds startup; max rescue',data['maxRescueContactErrorM'],'events',len(data['events']))
 b.close()
