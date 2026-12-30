"""Actual public portal session: one reset at game start, all movements and
mechanic actions via public EP01.invoke, deterministic public step only.
No direct state writes, driver injection, director scoring, or local resets.
Example EP01_ROOT=http://127.0.0.1:8799 CHROMIUM=/tmp/chromium131/chromium python tests/continuous_first_second_browser.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,math,base64
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.environ.get('EP01_OUT','/tmp/ep01qa-continuous'));OUT.mkdir(exist_ok=True)
history=[];samples=[];errs=[];checkpoints={}
def write():
 (OUT/'continuous-first-second-proof.json').write_text(json.dumps({'actions':history,'contactSamples':samples,'checkpoints':checkpoints,'pageErrors':errs,'scope':'one full-start game, real public controls only; no director or state injection'},ensure_ascii=False,indent=2))
def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium131/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':800,'height':450});p.on('pageerror',lambda e:errs.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 p.goto(ROOT+'/#ep01',wait_until='domcontentloaded')
 p.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000,polling=100)
 f=next(fr for fr in p.frames if '/episodes/ep01/v6/index.html' in fr.url)
 f.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
 def state():return f.evaluate("()=>EP01.firstLive.state()")
 def action(id,op,expect=True,value=None):
  r=f.evaluate("(v)=>{EP01.invoke('ep01:live:actor',v[0]);let a=EP01.invoke('ep01:live:'+v[1],v[2]??undefined),s=EP01.firstLive.state();return{a,s,blocked:EP01.firstLive.controller.lastBlock}}",[id,op,value]);s=r['s']
  row={'t':s['rule']['elapsed'],'id':id,'op':op,'success':r['a'],'expected':expect,'msg':s['message'],'stage':s['second']['stage'],'spool':s['spool']['p'],'p':s['players'][id]['p'],'count':s['rule']['chipsIn'],'blocked':r['blocked']};history.append(row);print(row,flush=True);write()
  assert r['a']==expect,row
  return s
 def tick(sec):
  q=f.evaluate("""(n)=>{let I=EP01.firstLive,V=EP01.story.view,ss=[],maxStep=0,minGap=Infinity,maxClockJump=0,prev=I.state();for(let i=0;i<n;i++){I.step(.075);let s=I.state(),ids=Object.keys(s.players);maxClockJump=Math.max(maxClockJump,s.rule.elapsed-prev.rule.elapsed);for(let id of ids){let a=s.players[id].p,b=prev.players[id].p;if(!s.pod.occupants[id]&&!prev.pod.occupants[id])maxStep=Math.max(maxStep,Math.hypot(a[0]-b[0],a[1]-b[1]));for(let k of ids){if(k===id||s.pod.occupants[id]||s.pod.occupants[k])continue;let j=s.players[k].p;minGap=Math.min(minGap,Math.hypot(a[0]-j[0],a[1]-j[1]))}}if(i%12===0){let c=I.controller,hs=Object.entries(c.hands).filter(([id,h])=>h.action.startsWith('desk')||h.action==='pressRescue').map(([id,h])=>({id,action:h.action,error:V.auditContact(id,h.target,'R')}));if(hs.length)ss.push({t:s.rule.elapsed,stage:s.second.stage,spool:s.spool.p,chip:s.second.p,turns:s.second.turns,flip:s.second.flip,hands:hs});}prev=s;}return{s:I.state(),ss,maxStep,minGap,maxClockJump}}""",round(sec/.075))
  s=q['s'];samples.extend(q['ss']);history.append({'tick':sec,'t':s['rule']['elapsed'],'players':s['players'],'phase':s['rule']['phase'],'count':s['rule']['chipsIn'],'stage':s['second']['stage'],'maxStep':q['maxStep'],'minGap':q['minGap'],'maxClockJump':q['maxClockJump'],'msg':s['message'],'spool':s['spool']['p']});write()
  print('TICK',sec,s['rule']['elapsed'],s['rule']['chipsIn'],s['second']['stage'],s['spool']['p'],s['message'],flush=True)
  assert s['rule']['phase'] in ('prep','gap','running'),s
  assert q['maxClockJump']<=.075001
  return s
 def checkpoint(name):
  s=state();checkpoints[name]=s;write();return s
 def wait_idle(ids,limit=180):
  start=state()
  for _ in range(math.ceil(limit/3)):
   s=tick(3)
   if all(not s['players'][id]['queued'] and not s['players'][id]['moving'] for id in ids):return s
  raise AssertionError({'message':'route did not finish','players':{id:s['players'][id] for id in ids},'initial':start['players'],'elapsed':s['rule']['elapsed']})
 def capture(name,station):
  if os.environ.get('CAPTURE','1')!='1':return
  d=f.evaluate("(k)=>{EP01.invoke('ep01:review:'+k);return EP01.capture()}",station)
  (OUT/(name+'.png')).write_bytes(base64.b64decode(d.split(',')[1]))
 try:
  assert f.evaluate("()=>EP01.invoke('ep01:live:startFull')")
  checkpoint('full_start');action('aye','gripAxle',False);tick(11.1)
  action('aye','gripAxle');tick(1)
  action('aye','sofa');tick(3)
  for id in ['cheng','chen','zhou','ji','lin']:
   action(id,'sofa');tick(3)
  s=wait_idle(['aye','zhou','cheng','ji','chen','lin'],90)
  assert dist(s['spool']['p'],[-3.82,.35])<.002,s
  sofa_feet=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,id==='lin'?[-3.825,.438]:EP01Story.at(id,71).p]))")
  for id,v in s['players'].items():assert dist(v['p'],sofa_feet[id])<.002,(id,v,sofa_feet[id])
  checkpoint('six_at_sofa');action('aye','release')
  action('aye','lift');action('cheng','flip');tick(3)
  action('cheng','sight');action('cheng','skillStop')
  action('chen','hold');action('zhou','hold');action('ji','hold')
  action('cheng','reflector');tick(5);action('cheng','light')
  for _ in range(25):
   s=tick(3)
   if s['pawPressed']:break
  assert s['pawPressed'] and s['reflection']['cosine']>.99999,s
  checkpoint('real_paw')
  action('aye','probeIn');tick(.9);action('ji','release');tick(.15)
  s=state();assert s['spool']['paused'];before=s['spool']['p'];tick(.9);assert before==state()['spool']['p']
  action('ji','hold');action('aye','probeIn');tick(3)
  assert state()['probeIn']
  action('aye','probeBack');tick(3);assert state()['probeDone'] and state()['rule']['chipsIn']==0
  action('aye','loadIn');tick(4);assert state()['first']['state']=='onAxle' and state()['rule']['chipsIn']==0
  action('aye','loadBack');tick(3)
  action('aye','gripAxle',False)
  for id in ['chen','zhou','ji']:action(id,'release')
  action('aye','gripAxle');tick(1);action('aye','green')
  wait_idle(['aye'],90);action('aye','release');action('aye','chip');tick(3);action('aye','takeChip')
  action('zhou','green');wait_idle(['zhou'],90)
  f.evaluate("()=>EP01.invoke('ep01:live:receiver','zhou')");action('aye','passChip');tick(.5)
  assert state()['first']['owner']=='zhou' and state()['rule']['chipsIn']==0
  action('zhou','slot');tick(3);action('zhou','deposit');tick(.45)
  s=checkpoint('first_actual_slot');assert s['rule']['chipsIn']==1 and s['rule']['chips'][0] and s['first']['state']=='slotted';capture('first-slot','slots')
  action('zhou','deposit',False)
  assert not f.evaluate("()=>EP01.invoke('ep01:chip:2')")
  action('aye','axle');tick(3);action('aye','gripAxle');tick(1)
  action('aye','desk')
  # Those still at sofa can independently join the route using their own offsets.
  # Stagger enough to avoid crossing each other's local departure.
  tick(3)
  for id in ['zhou','cheng','lin','chen','ji']:
   action(id,'desk');tick(3)
  s=wait_idle(['aye','zhou','cheng','ji','chen','lin'],190)
  checkpoints['six_at_desk']=s;write()
  assert s['rule']['chipsIn']==1 and s['first']['state']=='slotted' and s['spool']['holder']=='aye'
  assert dist(s['spool']['p'],[4.08,1.58])<.09
  for id,v in s['players'].items():assert dist(v['p'],[4.08,1.58])<.10,(id,v)
  action('aye','release');capture('desk-arrival','desk_mechanism')
  action('chen','deskFlip',False)
  action('zhou','deskTail');tick(1.5);action('zhou','deskHold')
  action('ji','deskTail');tick(6);action('ji','deskTighten')
  tick(2);action('zhou','release');before=state()['spool']['p'];tick(2);assert before==state()['spool']['p']
  action('zhou','deskHold');tick(14);assert state()['second']['stage']=='risk'; capture('second-risk','desk_mechanism')
  action('zhou','release');action('ji','release')
  action('aye','deskDrive');tick(11);action('aye','deskPush');tick(2.5);assert state()['second']['stage']=='safe'
  action('aye','safeToe');tick(2);action('aye','dangerToe');tick(1.5);assert state()['rule']['outCount']==1
  action('zhou','pressRescue',False)
  action('ji','deskDrive');tick(12);action('ji','deskUnwind');tick(1.2);action('ji','release')
  u=state()['second']['turns'];assert 0<u<2;tick(2);assert state()['second']['turns']==u
  action('ji','deskUnwind');tick(3);assert state()['second']['stage']=='marked'
  action('zhou','lever');tick(6);action('zhou','pressRescue');tick(2);action('zhou','release');assert state()['rule']['rescue']['progress']==0
  action('zhou','desk');tick(5);action('chen','lever');tick(6);action('chen','pressRescue');tick(46);assert state()['rule']['outCount']==0;tick(2)
  action('chen','desk');tick(6);action('aye','exitPod');tick(3);assert not state()['pod']['occupants'].get('aye')
  checkpoint('second_actual_rescue');capture('rescue-open','rescue')
  action('chen','deskBuckle');tick(12);action('chen','deskFlip');tick(2);assert state()['second']['stage']=='flipped'
  action('ji','deskTail');tick(12);action('ji','deskGuide');action('aye','deskDrive');tick(12);action('aye','deskHaul');tick(7)
  action('ji','release');pos=state()['second']['p'];tick(2);assert pos==state()['second']['p']
  action('ji','deskGuide');action('aye','deskHaul');tick(34);assert state()['second']['state']=='onAxle'
  assert state()['rule']['chipsIn']==1;checkpoint('second_actual_loaded');capture('second-loaded','desk_mechanism')
  action('ji','release');action('aye','gripAxle');tick(2);action('aye','green');wait_idle(['aye'],180)
  action('aye','release');action('aye','secondChip');tick(2);action('aye','takeSecond')
  action('aye','secondSlot');tick(4);action('aye','depositSecond');tick(.8)
  s=checkpoint('second_actual_slot');assert s['rule']['chipsIn']==2 and s['rule']['chips'][0] and s['rule']['chips'][1] and not s['rule']['chips'][2]
  assert s['first']['state']=='slotted' and s['second']['state']=='slotted' and s['mode']=='full'
  assert s['rule']['elapsed']>checkpoints['first_actual_slot']['rule']['elapsed']
  assert s['players']['cheng']['charges']==checkpoints['first_actual_slot']['players']['cheng']['charges']==2
  assert not errs,errs;capture('two-actual-slots','slots')
  print('PASS actual full start to two slots, no reset',s['rule']['elapsed'],flush=True)
 except Exception:
  try:checkpoint('failure');capture('failure-review','whole')
  except Exception:pass
  raise
 finally:
  write();b.close()
