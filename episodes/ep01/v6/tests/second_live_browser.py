"""Browser test of local desk rehearsal, all actions through EP01.invoke."""
import json,base64,os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8797')
EVID=Path(__file__).resolve().parents[1]/'evidence'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium131/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':640,'height':360});errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 p.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1',wait_until='domcontentloaded');f=p;f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
 f.evaluate("()=>EP01.invoke('ep01:live:startDesk')")
 history=[];samples=[]
 def state():return f.evaluate("()=>EP01.firstLive.state()")
 def action(id,op,expect=True):
  r=f.evaluate("(v)=>{EP01.invoke('ep01:live:actor',v[0]);let a=EP01.invoke('ep01:live:'+v[1]),s=EP01.firstLive.state();return{a,s,blocked:EP01.firstLive.controller.lastBlock}}",[id,op]);s=r['s'];summary={'id':id,'op':op,'success':r['a'],'msg':s['message'],'stage':s['second']['stage'],'spool':s['spool']['p'],'p':s['players'][id]['p'],'blocked':r['blocked']};history.append(summary);print(summary,flush=True);assert r['a']==expect,summary;return s
 def tick(sec):
  r=f.evaluate("(n)=>{let I=EP01.firstLive,V=EP01.story.view,ss=[];for(let i=0;i<n;i++){I.step(.075);if(i%6===0){let c=I.controller,s=I.state(),hs=Object.entries(c.hands).filter(([id,h])=>h.action.startsWith('desk')||h.action==='pressRescue').map(([id,h])=>({id,action:h.action,error:V.auditContact(id,h.target,'R')}));if(hs.length)ss.push({t:s.rule.elapsed,stage:s.second.stage,spool:s.spool.p,chip:s.second.p,turns:s.second.turns,flip:s.second.flip,hands:hs});}}return{s:I.state(),ss}}",round(sec/.075));s=r['s'];samples.extend(r['ss']);print('TICK',sec,s['second']['stage'],s['second']['turns'],s['second']['flip'],s['spool']['p'],s['message'],flush=True);return s
 def capture(name,p1,p2):
  if os.environ.get('CAPTURE')!='1':return
  d=f.evaluate("""(v)=>{let c=EP01.camera,r=EP01.renderer,l=EP01.localSun;c.position.set(...v[0]);c.lookAt(...v[1]);c.fov=49;c.near=.0003;r.setPixelRatio(1);r.setSize(960,540,false);c.aspect=1280/720;c.updateProjectionMatrix();l.visible=true;l.target.position.set(...v[1]);l.position.set(v[1][0]-.4,.8,v[1][2]+.28);return EP01.capture()}""",[p1,p2])
  (EVID/name).write_bytes(base64.b64decode(d.split(',')[1]))
 assert state()['rule']['chipsIn']==0
 action('chen','deskFlip',False)
 action('zhou','deskTail');tick(1.5);action('zhou','deskHold')
 action('ji','deskTail');tick(6);action('ji','deskTighten')
 tick(2);action('zhou','release');before=state()['spool']['p'];tick(2);assert before==state()['spool']['p']
 action('zhou','deskHold');tick(10);assert state()['second']['stage']=='risk'
 capture('second-live-risk.png',[3.48,.085,1.14],[3.48,.008,1.31])
 action('zhou','release');action('ji','release')
 action('aye','deskDrive');tick(11);action('aye','deskPush');tick(2.5);assert state()['second']['stage']=='safe'
 action('aye','safeToe');tick(2);action('aye','dangerToe');tick(1.5)
 assert state()['rule']['outCount']==1
 action('zhou','pressRescue',False)
 action('ji','deskDrive');tick(12);action('ji','deskUnwind');tick(1.2);action('ji','release')
 u=state()['second']['turns'];assert 0<u<2;tick(2);assert state()['second']['turns']==u
 action('ji','deskUnwind');tick(3);assert state()['second']['stage']=='marked'
 capture('second-live-mark.png',[3.50,.085,1.19],[3.47,.008,1.34])
 action('zhou','lever');tick(6);action('zhou','pressRescue');tick(2);action('zhou','release');assert state()['rule']['rescue']['progress']==0
 action('zhou','desk');tick(5);action('chen','lever');tick(6);action('chen','pressRescue');tick(46);assert state()['rule']['outCount']==0;tick(2)
 action('chen','desk');tick(6);action('aye','exitPod');tick(3);assert not state()['pod']['occupants'].get('aye')
 (EVID/'second-live-rescue-browser-proof.json').write_text(json.dumps({'actions':history,'contactSamples':samples,'state':state(),'pageErrors':errs,'scope':'actual desk slip, push, planted crossing, rewind and continuous rescue, not full second chip'},ensure_ascii=False,indent=2))
 action('chen','deskBuckle');tick(12);action('chen','deskFlip');tick(2);assert state()['second']['stage']=='flipped'
 (EVID/'second-live-flip-browser-proof.json').write_text(json.dumps({'actions':history,'contactSamples':samples,'state':state(),'pageErrors':errs,'scope':'actual desk slip, push, planted crossing, rewind, continuous rescue and 180-degree buckle flip; not full second chip'},ensure_ascii=False,indent=2))
 capture('second-live-flipped.png',[3.48,.09,1.19],[3.47,.01,1.339])
 action('ji','deskTail');tick(12);action('ji','deskGuide')
 action('aye','deskDrive');tick(12);action('aye','deskHaul');tick(7)
 action('ji','release');pos=state()['second']['p'];tick(2);assert pos==state()['second']['p']
 action('ji','deskGuide');action('aye','deskHaul');tick(34);assert state()['second']['state']=='onAxle'
 capture('second-live-loaded.png',[3.48,.08,1.20],[3.47,.01,1.339])
 assert state()['rule']['chipsIn']==0;action('ji','release')
 action('aye','gripAxle');tick(2);action('aye','green');tick(160)
 action('aye','release');action('aye','secondChip');tick(2);action('aye','takeSecond')
 action('aye','secondSlot');tick(4);action('aye','depositSecond');tick(.8)
 assert state()['rule']['chipsIn']==1 and state()['rule']['chips'][1] and not state()['rule']['chips'][0]
 capture('second-live-slot.png',[-3.72,.10,2.95],[-3.72,.014,2.792])
 assert not errs,errs
 (EVID/'second-live-browser-proof.json').write_text(json.dumps({'actions':history,'contactSamples':samples,'final':state(),'pageErrors':errs,'startMode':'desk no gifted first chip'},ensure_ascii=False,indent=2))
 print('PASS second physical chain', flush=True)
 b.close()
