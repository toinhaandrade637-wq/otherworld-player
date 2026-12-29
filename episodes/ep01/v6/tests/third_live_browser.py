"""Actual third-stage browser geometry. Independent rehearsal grants no prior chips."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,base64
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8807');EVID=Path(__file__).resolve().parents[1]/'evidence'
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM','/tmp/chromium131/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':640,'height':360});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 page.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1',wait_until='domcontentloaded');page.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
 log=[];samples=[]
 def run(fn,*args):return page.evaluate(fn,*args)
 def state():return run("()=>EP01.firstLive.state()")
 def a(id,op,want=True):
  r=run("(a)=>{EP01.invoke('ep01:live:actor',a[0]);let ok=EP01.invoke('ep01:live:'+a[1]),s=EP01.firstLive.state();return{ok,s,blocked:EP01.firstLive.controller.lastBlock}}",[id,op]);s=r['s'];entry={'id':id,'op':op,'ok':r['ok'],'message':s['message'],'stage':s['third']['stage'],'player':s['players'][id]['p'],'blocked':r['blocked']};log.append(entry);print(entry,flush=True)
  if op=='testSnag' and not r['ok']:print('LACE AUDIT',run("()=>EP01.story.view.thirdView.laceAlign('chen')"),flush=True)
  if op=='shineShoe' and not r['ok']:print('SHOE OPTICS AUDIT',run("()=>EP01.story.view.thirdView.shoeAudit()"),flush=True)
  if want is not None:assert r['ok']==want,entry
  return s
 def tick(sec):
  r=run("(n)=>{let I=EP01.firstLive,ss=[];for(let i=0;i<n;i++){let s=I.step(.075);if(i%10===0){let c=I.controller,V=EP01.story.view,hs=Object.entries(c.hands).filter(([id,h])=>h.action.startsWith('third')||['wristPull','laceUnlock','returnShoe','depositThird'].includes(h.action)).map(([id,h])=>({id,action:h.action,error:V.auditContact(id,h.target,h.hand||'R')}));if(hs.length)ss.push({t:s.rule.elapsed,stage:s.third.stage,hands:hs,paw:s.third.pawAudit,p:s.third.p,pulses:s.third.pulses});}}return{s:I.state(),ss}}",round(sec/.075));s=r['s'];samples.extend(r['ss']);print('TICK',sec,s['third']['stage'],'loop',s['third']['loop']['p'],s['third']['loop']['seated'],'paw',s['third']['paw'],s['message'],flush=True);return s
 def save(name,scope):
  (EVID/name).write_text(json.dumps({'scope':scope,'actions':log,'samples':samples,'state':state(),'errors':errors},ensure_ascii=False,indent=2))
 def cap(name,cam,target):
  if os.environ.get('CAPTURE')!='1':return
  img=run("(v)=>{const c=EP01.camera,r=EP01.renderer,l=EP01.localSun;c.position.set(...v[0]);c.lookAt(...v[1]);c.fov=48;c.near=.0003;r.setPixelRatio(1);r.setSize(960,540,false);c.aspect=960/540;c.updateProjectionMatrix();l.visible=true;l.target.position.set(...v[1]);l.position.set(v[1][0]-.2,.75,v[1][2]+.3);return EP01.capture()}",[cam,target]);(EVID/name).write_bytes(base64.b64decode(img.split(',')[1]))
 def move(id,op,sec=6):a(id,op);tick(sec)
 assert run("()=>EP01.invoke('ep01:live:startThird')")
 assert state()['rule']['chips']==[False,False,False]
 a('aye','cupSight',False);a('ji','loopAbility',False)
 a('cheng','cupSight');s=state();o=s['third']['optics'];assert o['cosine']>.9999 and o['directDistance']<=.5
 save('third-cup-browser-proof.json','Actual glass surface and chip-edge reflected ray, including furnished room and cat geometry.')
 cap('third-cup-actual.png',[.83,.044,1.43],[.729,.036,1.34])
 a('cheng','skillStop');a('ji','loopAbility');tick(3);assert state()['third']['loop']['seated'] and not state()['skill']
 save('third-ring-browser-proof.json','Actual glass ray and real ring seated around world-supported chair barb after ability ended.')
 cap('third-ring-actual.png',[1.41,.075,1.54],[1.50,.015,1.64])
 a('cheng','loanShoe');move('ji','thirdShoeMeet',12);a('ji','loanPad');tick(.8);move('aye','thirdShoeMeet');a('cheng','tossShoe');tick(.8);move('aye','thirdShoePick');a('aye','catchShoe')
 move('aye','thirdLight');a('aye','shineShoe');tick(1);assert state()['third']['paw']<.1
 save('third-light-browser-proof.json','Actual cup, hung ring, borrowed native shoe and first reflected light / partial paw lift.')
 cap('third-shoe-light-actual.png',[.965,.052,1.45],[1.00,.014,1.49])
 a('aye','thirdPull',False);move('chen','thirdHook',60);a('chen','testSnag',None)
 for i in range(4):
  if state()['third']['hook']['caught']:break
  move('chen','thirdHook',3);a('chen','testSnag',None)
 assert state()['third']['hook']['caught'], 'Actual lace never reaches keeper';a('chen','green',False)
 save('third-snag-browser-proof.json','Actual native chen shoe cord lands in grounded metal keeper; walking away rejected.')
 move('aye','thirdHook',60);a('aye','laceUnlock',False);a('aye','wristPull');a('aye','freeWrist');move('aye','thirdHook',3);a('aye','laceUnlock');tick(1.5);assert state()['third']['hook']['released']
 save('third-hook-browser-proof.json','Actual trailing lace snag and physical release with borrowed shoe strap.')
 move('aye','thirdPullPoint',60);move('chen','thirdPullPoint',60);a('aye','shineShoe');tick(3);a('chen','thirdHold')
 a('aye','thirdPull');tick(.35);a('chen','release');pos=state()['third']['p'];tick(1);assert state()['third']['p']==pos
 a('chen','thirdHold');a('aye','thirdPull');tick(4);assert state()['third']['pulses']==1
 a('aye','thirdPull');tick(4);assert state()['third']['pulses']==2
 a('aye','thirdPull');tick(4);assert state()['third']['state']=='onAxle'
 save('third-loaded-browser-proof.json','Actual sole-clearance gated three pulses, loaded but not scored.')
 a('chen','release');move('cheng','thirdShoeMeet');a('aye','returnShoe');tick(.6);a('cheng','wearShoe');move('ji','thirdPad');a('ji','returnPad');move('aye','axle');a('aye','gripAxle');tick(2)
 a('aye','green');tick(140);a('aye','release');move('aye','thirdChip');a('aye','takeThird');move('aye','thirdSlot');a('aye','depositThird');tick(.7)
 assert state()['rule']['chips']==[False,False,True];assert not errors,errors
 save('third-live-browser-proof.json','Actual independent third stage from glass optic to third slot; no prior chips granted.')
 print('PASS actual third chain',len(log),'actions',flush=True);b.close()
