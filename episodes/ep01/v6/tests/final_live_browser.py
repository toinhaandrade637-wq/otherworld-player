"""Independent final-stage geometry fixture. The 3 chips are seeded ONLY
inside this test, after the early-key refusal. This is not a full run or a
production shortcut. All key and palm actions are actual browser inputs.
"""
import os,json
from playwright.sync_api import sync_playwright
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8788')
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.environ.get('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':800,'height':450});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');page.wait_for_function('()=>window.EP01?.ready',timeout=120000)
 data=page.evaluate("""()=>{const I=EP01.firstLive,D=EP01Story,V=EP01.story.view,log=[],assert=(x,m)=>{if(!x)throw Error(m)},s=()=>I.state(),tick=t=>{for(let i=0;i<Math.round(t/.075);i++)I.step(.075);return s()};
  function a(id,op,yes=true){EP01.invoke('ep01:live:actor',id);let ok=EP01.invoke('ep01:live:'+op),q=s();log.push({id,op,ok,message:q.message,rule:q.rule,final:q.final});assert(ok===yes,id+' '+op+' '+q.message+' '+JSON.stringify(I.controller.lastBlock));return q;}
  I.start('full');a('zhou','takePhysicalKey',false);tick(11.1);a('zhou','takePhysicalKey',false);a('zhou','pressOwnPalm',false);
  // Explicit test fixture, not accessible from production studio controls.
  for(let i=1;i<=3;i++)I.controller.game.deliverChip(i,'zhou');I.step(.075);a('zhou','takePhysicalKey',false);tick(1);assert(s().rule.keyReady,'key rule ready');
  for(let id of ['chen','aye','ji','cheng']){a(id,'finalPalm');tick(3);assert(s().players[id].queued===0,'palm walk blocked '+id);}
  a('zhou','finalKey');tick(3);a('zhou','takePhysicalKey');assert(!s().rule.keyTakenBy,'instant pickup not allowed');tick(.5);assert(s().rule.keyTakenBy==='zhou','pickup did not hold actual contact');
  EP01.invoke('ep01:live:receiver','zhou');a('lin','finalMeet');tick(2);
  EP01.invoke('ep01:live:receiver','lin');a('zhou','handoffPhysicalKey');tick(.5);assert(s().rule.keyTakenBy==='lin','two hand contact handoff failed');
  a('zhou','insertPhysicalKey',false);a('lin','finalLock');tick(3);a('lin','insertPhysicalKey');assert(!s().rule.keyInserted,'insert was instant');tick(.6);assert(s().rule.keyInserted,'actual key tip did not seat');
  const q=I.sample(),key=V.key;assert(q.live.final.inserted&&Math.abs(key.rotation.z+Math.PI/2)<.01,'key not vertical in lock');
  for(let id of D.order){a(id,'finalPalm');tick(3);a(id,'pressOwnPalm');tick(.5);}
  assert(s().rule.phase==='success'&&Object.values(s().rule.palms).every(x=>x!=null),'not all six actual palms registered');
  let success=s().rule.elapsed;tick(1);assert(s().rule.elapsed===success,'clock did not stop');
  return {scope:'independent 3-chip fixture, real contact key/lock/6 separate palms, not full three-chip completion',log,final:s(),keyTip:key.localToWorld(new THREE.Vector3(.0095,.001,0)).toArray()};
 }""")
 assert not errors,errors
 print(json.dumps(data,ensure_ascii=False,indent=2))
 b.close()
