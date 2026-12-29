"""Actual browser rescue rehearsal. No director state mutations."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,base64
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8790')
EVID=Path(__file__).resolve().parents[1]/'evidence'
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.environ.get('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':1280,'height':720});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(ROOT+'/#ep01')
 page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000)
 f=next(fr for fr in page.frames if '/episodes/ep01/v6/index.html' in fr.url)
 f.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');f.wait_for_function('()=>window.EP01?.ready',timeout=120000)
 f.evaluate("""()=>{window.qa={I:EP01.firstLive,D:EP01Story,V:EP01.story.view,T:THREE,log:[],samples:[]};
 const Q=qa;Q.assert=(x,m)=>{if(!x)throw Error(m)};
 Q.s=()=>Q.I.state();Q.a=(id,op,expected=true)=>{EP01.invoke('ep01:live:actor',id);let ok=EP01.invoke('ep01:live:'+op),s=Q.s();Q.log.push({id,op,ok,msg:s.message,time:s.rule.elapsed,out:s.rule.outCount,door:s.pod.door,rescue:s.rule.rescue.progress});Q.assert(ok===expected,id+' '+op+': '+s.message+' blocked '+JSON.stringify(Q.I.controller.lastBlock));return s};
 Q.tick=(secs)=>{for(let i=0;i<Math.round(secs/.075);i++){let s=Q.I.step(.075);let holder=s.rule.rescue.holder,h=holder?Q.I.controller.hands[holder]:null;
 if(holder&&h)Q.samples.push({t:s.rule.elapsed,progress:s.rule.rescue.progress,holder,error:Q.V.auditContact(holder,h.target,'R'),lever:Q.V.lever.rotation.z,door:Q.V.door.position.y,green:s.pod.green});
 }return Q.s()};EP01.invoke('ep01:live:startDesk');Q.assert(Q.s().rule.chipsIn===0,'local rehearsal cannot grant first chip');}""")
 def run(code):return f.evaluate('()=>{const {I,D,V,T,a,s,tick,assert}=qa;'+code+'}')
 run("""a('zhou','pressRescue',false);let origin=s().spool.p.slice();a('aye','gripAxle');tick(1);a('aye','safeToe');tick(12);assert(Math.hypot(s().spool.p[0]-origin[0],s().spool.p[1]-origin[1])>.5&&EP01Space.beltClearance(s().spool.p)>.023,'axle was not physically transported to safe side');
 assert(Math.hypot(s().players.aye.p[0]-D.anchors.safeToe[0],s().players.aye.p[1]-D.anchors.safeToe[1])<.002,'safe toe arrival '+JSON.stringify(s().players.aye));assert(s().rule.outCount===0,'safe toe false positive');let axle=s().spool.p;
 a('aye','dangerToe');tick(1.2);assert(s().rule.outCount===1&&s().pod.door<.00501,'crossing/close: '+JSON.stringify(s()));assert(s().lastHazard.id==='aye'&&s().lastHazard.foot?.clearance<0&&s().spool.p.every((v,i)=>v===axle[i]),'axle teleported with actor');
 a('aye','pressRescue',false);a('aye','exitPod',false);a('aye','gripAxle',false);
 a('zhou','lever');tick(5);a('zhou','pressRescue');tick(2.5);assert(s().rule.rescue.progress>1.5,'press did not acquire actual continuity '+JSON.stringify(s().rescueContact));
 a('zhou','release');assert(s().rule.rescue.progress===0&&!s().rule.rescue.active,'release failed to reset');
 a('zhou','desk');tick(5);a('chen','lever');tick(5);a('chen','pressRescue');tick(3);assert(s().rule.rescue.progress>2,'chen first press failed');
 I.step(.8);assert(s().rule.rescue.progress===0&&!s().rule.rescue.active,'unobserved frame gap must reset');
 a('chen','pressRescue');tick(44.6);assert(s().rule.outCount===1&&s().rule.rescue.progress<45&&s().pod.door<.00501,'early release or gate open before 45');""")
 # Actual render screenshot, not explanatory overlay.
 if os.environ.get('CAPTURE')=='1':
  img=run("""EP01.setCamera('pod');const {camera:c,renderer:r,localSun:l}=EP01;c.position.set(4.18,.10,1.72);c.lookAt(4.31,.030,1.55);c.fov=45;c.near=.0003;r.setPixelRatio(1);r.setSize(960,540,false);c.aspect=960/540;c.updateProjectionMatrix();l.visible=true;l.target.position.set(4.30,.02,1.55);l.position.set(3.8,.8,1.8);return EP01.capture()""")
  (EVID/'rescue_live_held.png').write_bytes(base64.b64decode(img.split(',')[1]))
 run("""tick(.75);assert(s().rule.outCount===0&&s().pod.green&&s().rule.rescue.completed===1&&s().pod.door<.065,'green must precede fully open gate: '+JSON.stringify({rule:s().rule,pod:s().pod,contact:s().rescueContact,msg:s().message}));a('aye','exitPod',false);tick(2);assert(Math.abs(V.door.position.y-.065)<1e-6,'gate failed to fully open');a('aye','gripAxle',false);a('chen','desk');tick(4);a('aye','exitPod');tick(2.7);assert(!s().pod.occupants.aye,'actor did not actually leave refuge');assert(s().rule.chipsIn===0,'rescue incorrectly awards chip');""")
 if os.environ.get('CAPTURE')=='1':
  img=run('return EP01.capture()');(EVID/'rescue_live_exit.png').write_bytes(base64.b64decode(img.split(',')[1]))
 run("""a('aye','axle');tick(14);a('aye','gripAxle');tick(1);assert(s().spool.holder==='aye'&&s().spool.gripU===1,'restored actor cannot regain transported axle');assert(s().rule.chipsIn===0,'rescue/axle contact cannot credit chip');""")
 data=run("""return {actions:qa.log,samples:qa.samples,final:s(),door:V.door.position.y,actualFoot:V.cast.native(V.actors.aye).footL.getWorldPosition(new T.Vector3()).toArray(),noDirectorJump:true}""")
 assert not errs,errs
 data['pageErrors']=errs
 (EVID/'live-rescue-browser-proof.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
 print('PASS',len(data['actions']),'actions;',len(data['samples']),'physical pressure samples; gate',data['door'],'completed',data['final']['rule']['rescue']['completed'])
 b.close()
