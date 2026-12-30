"""Exercise the public project's actual interactive entry point, not story.seek.
Run from repository root with python -m http.server 8000 and Playwright Chromium.
EP01_ROOT=http://127.0.0.1:8000 CHROMIUM=/path/to/chrome python .../tests/first_live_browser.py
Optional CAPTURE=1 renders the current final slot state.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,base64
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8000')
EVID=Path(__file__).resolve().parents[1]/'evidence'
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.environ.get('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':1280,'height':720});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 if os.environ.get('DIRECT')=='1':
  page.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');f=page.main_frame;f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
 else:
  page.goto(ROOT+'/#ep01')
  page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000,polling=100)
  f=next(fr for fr in page.frames if '/episodes/ep01/v6/index.html' in fr.url)
  f.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
 data=f.evaluate('''()=>{
  const I=EP01.firstLive,D=EP01Story,V=EP01.story.view,T=THREE,log=[],bounds=[],moves=[];
  const assert=(x,m)=>{if(!x)throw Error(m)},state=()=>I.state(),a=(id,op,value,expected=true)=>{
   EP01.invoke('ep01:live:actor',id);let ok=EP01.invoke('ep01:live:'+op,value),s=state();log.push({id,op,ok,message:s.message,phase:s.rule.phase,count:s.rule.chipsIn,charge:s.players[id].charges,spool:s.spool.p.slice(),chip:s.first.state});
   assert(ok===expected,id+' '+op+': '+s.message);return s;};
  const tick=(secs,measure=false)=>{let prev=state();for(let i=0;i<Math.round(secs/.075);i++){let s=I.step(.075);
   if(measure){let c=I.sample(),x=c.props.spool[0],chip=c.props.chips[0];
    if(Math.abs(x+3.864)<.007){V.spool.updateMatrixWorld(true);const box=new T.Box3().setFromObject(V.spool,true);bounds.push({kind:'shaft',mode:s.first.state,x,top:box.max.y-D.floorHeight(c.props.spool),width:box.max.z-box.min.z});}
    if(s.first.state==='onAxle'&&Math.abs(chip[0]+3.864)<.007){V.chipGroups[0].updateMatrixWorld(true);let b=new T.Box3().setFromObject(V.chipGroups[0],true);bounds.push({kind:'flatChip',x:chip[0],top:b.max.y-D.floorHeight(chip),width:b.max.z-b.min.z});}
   }
   if(s.spool.holder) moves.push({actor:s.players[s.spool.holder].p,spool:s.spool.p,step:Math.hypot(s.players[s.spool.holder].p[0]-prev.players[s.spool.holder].p[0],s.players[s.spool.holder].p[1]-prev.players[s.spool.holder].p[1])});prev=s;
  }return state()};
  assert(EP01.getStudioState().groups.some(g=>g.items.some(i=>i.id==='ep01:live:startLocal')),'not exposed in original studio');
  EP01.invoke('ep01:live:startFull');a('aye','gripAxle',undefined,false);a('cheng','sight',undefined,false);tick(10.1);assert(state().rule.phase==='running','10 seconds prep');a('cheng','sight',undefined,false);assert(state().players.cheng.charges===2,'distance rejection consumed charge');
  a('aye','gripAxle');tick(1);a('aye','sofa');tick(48);assert(Math.hypot(state().spool.p[0]+3.82,state().spool.p[1]-.35)<.001,'full start axle actually reaches sofa');
  EP01.invoke('ep01:live:startLocal');
  assert(!EP01.invoke('ep01:chip:1'),'director cheat must be blocked in live mode');
  a('aye','deposit',undefined,false);a('aye','sight',undefined,false);a('cheng','sight','cat',false);
  a('aye','lift');assert(state().flip===0,'failed lift must not open by itself');a('cheng','reshape');tick(4.2);assert(state().formed,'aluminium grooves');a('cheng','flip');tick(3);assert(state().flip===.95,'flap reached physical end');
  a('cheng','sight');a('cheng','skillStop');assert(state().players.cheng.charges===1,'only reshape consumes one use');
  a('cheng','sight');tick(10.2);assert(state().skill===null&&state().players.cheng.charges===1,'10s observation ends without consuming a charge');a('cheng','sight');a('cheng','skillStop');
  // Reset so actual first-chip solution uses only the scripted first sight.
  EP01.invoke('ep01:live:startLocal');a('aye','lift');a('cheng','flip');tick(3);a('cheng','sight');a('cheng','skillStop');
  a('chen','hold');a('zhou','hold');a('ji','hold');a('aye','probeIn',undefined,false);
  a('cheng','reflector');tick(5);a('cheng','light');tick(3);assert(state().pawPressed&&state().reflection?.bevelCosine>.99999&&state().reflection.cosine>.99999,'physical paw/optical geometry '+JSON.stringify(I.controller.pawAudit));
  assert(EP01.reviewStation('seal')&&state().rule.chipsIn===0&&state().pawPressed,'review changed live score');a('aye','loadIn',undefined,false);a('aye','probeIn');tick(.9,true);a('ji','release');tick(.15,true);let x=state().spool.p.slice();assert(state().spool.paused,'support loss pauses spindle');tick(.9,true);assert(Math.hypot(state().spool.p[0]-x[0],state().spool.p[1]-x[1])<1e-8,'spindle moved after release');
  a('ji','hold');a('aye','probeIn',undefined,false);tick(.525);a('aye','probeIn');tick(3,true);assert(state().probeIn,'inward probe actual completion');a('aye','probeBack');tick(3,true);assert(state().probeDone&&state().rule.chipsIn===0,'empty reverse cannot score');
  a('aye','loadIn');tick(4,true);assert(state().first.state==='onAxle'&&state().rule.chipsIn===0,'loaded but not credited');a('aye','loadBack');tick(3,true);
  a('aye','gripAxle',undefined,false);for(let id of ['chen','zhou','ji'])a(id,'release');
  a('aye','gripAxle');tick(1);a('aye','green');tick(48);assert(Math.hypot(state().spool.p[0]+3.72,state().spool.p[1]-2.86)<.1,'actual return to mat');
  a('aye','release');a('aye','chip');tick(3);a('aye','takeChip');assert(state().first.owner==='aye'&&state().rule.chipsIn===0,'pickup not score');
  a('zhou','deposit',undefined,false);a('zhou','green');tick(48);EP01.invoke('ep01:live:receiver','zhou');a('aye','passChip',undefined,false);
  a('aye','green');tick(2);a('zhou','meetChip');tick(.6);a('aye','passChip');assert(state().first.owner==='aye'&&state().transfer,'handoff must wait on contact');tick(.5);assert(state().first.owner==='zhou'&&state().rule.chipsIn===0,'two-hand handoff not score');
  a('zhou','slot');tick(3);a('zhou','deposit');assert(state().rule.chipsIn===0&&state().depositing,'slot contact must precede count');tick(.45);assert(state().rule.chipsIn===1&&state().first.state==='slotted','only actual slot scores');a('zhou','deposit',undefined,false);
  const A=D.anchors.slot[0],pos=V.chipGroups[0].position.toArray();assert(Math.hypot(pos[0]-A[0],pos[2]-A[1])<1e-7&&Math.abs(pos[1]-(EP01Layout.GREEN_MAT.h+.0012))<1e-7,'rendered chip not seated on recessed cup');
  assert(bounds.some(b=>b.kind==='shaft')&&bounds.some(b=>b.kind==='flatChip'),'missing aperture samples');
  assert(bounds.every(b=>b.top<.0082),'prop beyond 8mm throat '+JSON.stringify(bounds.filter(b=>b.top>=.0082).slice(0,3)));
  assert(moves.every(v=>v.step<.008),'actor teleport during transport');
  return {scope:'actual browser entry, measured hand contact and optical geometry; first chip only, local mechanical rehearsal with full-start arrival independently tested',log,bounds,transportSamples:moves.length,maxStep:Math.max(...moves.map(v=>v.step)),final:state(),actualSlot:pos,physicalModeBlocksDirector:true};
 }''')
 assert not errs,errs
 data['pageErrors']=errs
 EVID.mkdir(exist_ok=True)
 (EVID/'first-live-browser-proof.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
 if os.environ.get('CAPTURE')=='1':
  img=f.evaluate('''()=>{EP01.setCamera('green');const {camera:c,renderer:r,localSun:l}=EP01;c.position.set(-3.71,.070,2.74);c.lookAt(-3.772,.018,2.792);c.fov=53;c.near=.0003;r.setPixelRatio(1);r.setSize(960,540,false);c.aspect=960/540;c.updateProjectionMatrix();l.visible=true;l.target.position.set(-3.772,.018,2.792);l.position.set(-4.35,1.25,3.55);return EP01.capture()}''')
  (EVID/'live_valid_slot_current.png').write_bytes(base64.b64decode(img.split(',')[1]))
 if os.environ.get('CONTINUE')=='1':
  onward=f.evaluate('''()=>{const I=EP01.firstLive,D=EP01Story,a=(id,op)=>{EP01.invoke('ep01:live:actor',id);let ok=EP01.invoke('ep01:live:'+op);if(!ok)throw Error(id+' '+op+': '+I.state().message);},tick=t=>{for(let i=0;i<Math.round(t/.075);i++)I.step(.075);return I.state()},assert=(x,m)=>{if(!x)throw Error(m)};
   const before=I.state();a('aye','axle');tick(3);a('aye','gripAxle');tick(1);a('aye','desk');let arrival=tick(150);
   assert(arrival.rule.chipsIn===1&&arrival.first.state==='slotted'&&arrival.spool.holder==='aye','same state lost first slot or axle');
   assert(Math.hypot(arrival.players.aye.p[0]-D.anchors.desk[0],arrival.players.aye.p[1]-D.anchors.desk[1])<.08,'route stopped: '+arrival.message+' '+JSON.stringify(arrival.players.aye));
   assert(Math.hypot(arrival.spool.p[0]-D.anchors.desk[0],arrival.spool.p[1]-D.anchors.desk[1])<.09,'axle not actually at desk');
   return {before:{clock:before.rule.elapsed,chipCount:before.rule.chipsIn,player:before.players.aye,axle:before.spool},arrival:{clock:arrival.rule.elapsed,chipCount:arrival.rule.chipsIn,player:arrival.players.aye,axle:arrival.spool},scope:'same session, no reset, physical hand transport to desk'};}''')
  (EVID/'live-first-to-desk-proof.json').write_text(json.dumps(onward,ensure_ascii=False,indent=2))
  print('PASS continuous first-to-desk in same game',onward['arrival']['clock'])
 print('PASS',len(data['log']),'actions;',len(data['bounds']),'aperture measurements;',data['transportSamples'],'moving contact samples; first slot count',data['final']['rule']['chipsIn'],flush=True)
 b.close()
