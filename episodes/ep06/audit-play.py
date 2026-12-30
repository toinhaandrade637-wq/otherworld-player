"""Fast interaction regression. Mesh changes are evaluated on every tick.
No rendering timings or visual assertions are inferred from this test.
Run audit-pixels.py separately on a live WebGL2 canvas for that purpose.
"""
import threading, http.server, functools, os, base64, time, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
out=Path(os.environ.get("OUT","audit-preview"));out.mkdir(exist_ok=True)
with sync_playwright() as q:
 cpu=not os.environ.get("GPU")
 b=q.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage','--js-flags=--max-old-space-size=695','--disable-background-networking','--disable-extensions','--disable-gpu-watchdog','--disable-component-update']+(['--disable-gpu','--disable-webgl'] if cpu else ['--use-angle=swiftshader','--enable-unsafe-swiftshader']))
 p=b.new_page(viewport={'width':int(os.environ.get("W",858)),'height':int(os.environ.get("H",490))})
 p.on('console',lambda msg:print(msg.type,msg.text[:500],flush=True) if msg.type=='error' else None)
 p.on('pageerror',lambda e:print('Error',str(e),e.stack,flush=True))
 p.add_init_script("window.requestAnimationFrame=fn=>{window.liveFrame=fn;return 1}")
 p.route('**/main.js*',lambda r:r.fulfill(content_type='application/javascript',body=(root/'episodes/ep06/main.js').read_text().replace('view.render(s,clock,false,','view.updateWorld(s,clock);if(window.submitFrame)view.render(s,clock,false,')))
 p.goto(f'http://127.0.0.1:{server.server_port}/episodes/ep06/?full&pureScene=1',wait_until='load',timeout=400000)
 p.wait_for_function('window.EP06?.ready===true',polling=200,timeout=420000)
 def shot(name):
  if not sys.argv[1:]:return
  if sys.argv[1:] and name not in sys.argv[1:]:return
  raw=p.evaluate('EP06.capture("image/jpeg")')
  (out/(name+'.jpg')).write_bytes(base64.b64decode(raw.split(',')[1]))
 def step(t):p.evaluate("step("+str(t)+")")

 p.evaluate("""()=>{window.tick=1;window.step=sec=>{tick+=sec*1000;liveFrame(tick)};step(0)}""")
 print('ready in page',p.evaluate('EP06.ready'),flush=True)
 route_test="""()=>{const check=(p,message)=>{if(!p)throw Error(message)},e=EP06,i=()=>e.inspect(),go=()=>document.getElementById('go').click();
function land(dest,label){
 for(let j=0;j<2200&&i().walking;j++)step(.11)
 const q=i();
 check(!q.walking&&Math.hypot(dest[0]-q.feet[0],dest[1]-q.feet[1])<.07,label+JSON.stringify([dest,q.feet,q.mode,q.walking]));return q.feet
}
let result=[];
for(let j=0;j<2;j++){
 for(let t=0;t<5;t++){
   check(e.invoke('tour:'+t),'start');let target=i().path.at(-1);step(.51);go();let before=i().feet;step(1.23);check(JSON.stringify(before)===JSON.stringify(i().feet),'pause');go();
   result.push(land(target,'tour'+t))
 }
 e.invoke('space:cast')
}
e.invoke('tour:1');step(1.51);let before=i().feet;e.invoke('space:walk');check(JSON.stringify(before)===JSON.stringify(i().feet),'walk transfer')
function point(x,z){
 if(document.getElementById('plan').hidden)e.invoke('space:plan')
 let c=document.getElementById('diagram'),r=c.getBoundingClientRect();
 c.dispatchEvent(new MouseEvent('click',{clientX:r.left+(168+x*22)*r.width/960,clientY:r.top+(162+z*22)*r.height/350}))
}
point(10,2);check(!i().walking&&!document.getElementById('plan').hidden,'water')
point(14,5.21);check(i().walking,'plan');step(.4);e.invoke('space:cast');result.push(land([14,5.21],'map'))
point(0,-1.75);check(i().walking,'dock')
document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));step(.09);check(!i().walking,'takeover');document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}));
point(0,-1.75);result.push(land([0,-1.75],'dock'))
return result}
"""
 print("Tours and walk",p.evaluate(route_test))
 p.evaluate("EP06.invoke('space:leave');__WORLD__.setPureScene(true)")
 assert p.evaluate("__WORLD__.pureScene")
 p.evaluate("""()=>{if(window.clay)EP06.invoke('settings:gray');EP06.invoke('light:night');document.querySelector('[data-act=play]').click();step(0);step(1.58)}""")
 assert p.evaluate("window.__WORLD__.pureScene && !EP06.inspect().castVisible")
 p.keyboard.press('h')
 assert p.evaluate("!window.__WORLD__.pureScene")
 p.evaluate("""()=>{const s=JSON.stringify(EP06.inspect().state),w=window.__WORLD__;w.setPureScene(true);w.setPureScene(true);if(!w.diagnostics.free)throw Error('freelook'); w.setPureScene(false);if(s!==JSON.stringify(EP06.inspect().state))throw Error('changed on H')}""")
 print("URL H API ok")
 shot('demo')
 step(11.43)
 shot('start')
 p.evaluate("""async()=>{if(!EP06.inspect().castVisible)throw Error('invisible play'); document.getElementById('actors').click();if(EP06.inspect().castVisible)throw Error('buttons');await EP06.invoke('settings:sound');if(!EP06.inspect().ambient)throw Error('sound')}""")
 shot('hidden')
 p.keyboard.press('v')
 assert p.evaluate('EP06.inspect().castVisible')
 print('v & ambient passed')
 for n in range(45):
  task=p.evaluate('EP06.inspect().active')
  if not task:raise Exception((n,p.evaluate("EP06.inspect()")))
  i,key,id=task[:3]
  if n in [41,44]:
   p.evaluate("document.getElementById('go').click()")
   assert p.evaluate("EP06.inspect().walking")
   for a,name in ([(.49,'pass1'),(.81,'pass2'),(.84,'pass3')] if n==41 else [(.22,'peel1'),(.26,'peel2'),(.67,'peel3')]):
    step(a);shot(name)
   p.evaluate('()=>{for(let i=0;i<500&&EP06.inspect().walking;i++)step(.09)}')
  events=p.evaluate("""n=>{
  const go=()=>document.getElementById('go').click(),snap=()=>EP06.inspect();let frames=[]
  if(snap().state.index!==n)throw Error('wrong action '+n+' '+document.body.innerText)
  go();
  if(snap().walking){
    if([7,11,12,40,41].includes(n)){
     step(.27);const old=snap().path
     go();if(snap().walking)throw Error('did not stop')
     go();if(!snap().walking||JSON.stringify(snap().path)!==JSON.stringify(old))throw Error('did not reuse route')
    }
    for(let j=0;j<500&&snap().walking;j++){step(.11);if(n===41)frames.push(snap().state.people[0])}
    if(snap().walking)throw Error('blocked '+n);
    if(n!==41)go();
  }
  return [snap().state.action,snap().state.elapsed,frames.length]
  }""",n)

  print("action",n,id,events,flush=True)
  if n==40:
   step(5.1);shot('latch');step(1.71);shot('shutters');step(1.7)
   assert p.evaluate("EP06.inspect().state.gate===3&&EP06.inspect().state.people[0][0]===-2.5")
  if id=='winch':
   for t,name in [(.6,'crank'),(1.34,'lifted'),(.64,'pour'),(.48,'fall'),(.41,'loaded')]:step(t);shot(name)
   continue
  if id=='watch':
   p.evaluate("""()=>{const orig=JSON.stringify(EP06.inspect().state);for(let i=0;i<2;i++)EP06.invoke('space:cast');if(JSON.stringify(EP06.inspect().state)!==orig)throw Error('watch-state')}""")
   print('watch state preserved')
   for t,name in [(1,'grips'),(14,'timer15'),(22,'fish'),(19.7,'feet'),(3.3,'stand60'),(1.5,'sold'),(2.5,'sitting'),(7,'shoe'),(33,'timer104'),(17,'stool'),(4.36,'last'),(44.64,'reach'),(2,'eight'),(6,'timer178'),(2.1,'stub')]:step(t);shot(name)
   continue
  if id=='redeem':
   step(.48);shot('cancel');step(.92);shot('restore');step(.39);shot('first');step(.88);shot('pinky');step(.48);shot('look');step(.36);continue
  if id=='drain':
   for a,name in [(.25,'turn'),(.84,'pourshoe'),(1.2,'drained'),(1.22,'walked')]:step(a);shot(name)
   continue
  if id=='bench':
   for a,name in [(.04,'grab'),(.32,'reachbench'),(.68,'pushed'),(2.47,'back')]:step(a);shot(name)
   continue
  if id=='handshake':
   for t,name in [(.43,'raise'),(.87,'shake'),(1.39,'wonder'),(.53,'confused')]:step(t);shot(name)
  else:
   t=.5 if id!='winch' else 2.58;step(t);shot('mid'+str(n));step(3.51-t);shot('action'+str(n))
 s=p.evaluate('EP06.inspect().state')
 print('DONE',s["won"],s["end"],s["redeemed"],s["names"],s["gate"],s["watch"],flush=True)
 assert not p.evaluate("EP06.invoke('settings:sound')")
 assert not p.evaluate("EP06.inspect().ambient")
 assert s['won'] and s['end'] and s['redeemed'] and s['gate']==3 and s['watch']==180 and len(s['names'])==6
 print('Sound-off passed')
 b.close()
