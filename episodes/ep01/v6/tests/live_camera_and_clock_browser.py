"""Actual WebGL camera-follow and observed simulation substeps via public APIs.
Independent from proof of full puzzle sequence. No director time/score edits."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,base64,io
from PIL import Image
ROOT=os.getenv('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.getenv('EP01_OUT','/tmp/ep01-r3-camera'));OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.getenv('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':900,'height':506});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script("window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};")
 page.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');page.wait_for_function("()=>window.EP01?.ready",polling=100,timeout=180000)
 result=page.evaluate("""()=>{const I=EP01,L=I.firstLive,a=(x,v)=>{if(!I.invoke('ep01:live:'+x,v))throw Error('rejected '+x+' '+L.state().message)},assert=(ok,m)=>{if(!ok)throw Error(m)},delta=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 a('startFull');L.step(12);a('actor','lin');
 const before=L.state();a('focus');const focus=I.actorCamera.state(),same=L.state();
 assert(JSON.stringify(before)===JSON.stringify(same),'focus altered gameplay');
 assert(focus&&delta(focus.target,[same.players.lin.p[0],EP01Story.floorHeight(same.players.lin.p)+.018,same.players.lin.p[1]])<.006,'focus not real actor');
 const foot=L.state().players.lin.p;
 let sent=false;for(let k=0;k<8&&!sent;k++){const t=k*Math.PI/4,dest=[foot[0]+.08*Math.cos(t),foot[1]+.08*Math.sin(t)];if(L.controller.available('lin',dest,false)){const r=L.controller.clickWalk('lin',dest);if(r.ok)sent=true;}}
 assert(sent,'no real local walking route');const start=L.state();L.step(.30);const end=L.state(),camera=I.actorCamera.state(),m=delta(end.players.lin.p,start.players.lin.p),dt=end.rule.elapsed-start.rule.elapsed;
 assert(Math.abs(dt-.30)<1e-6,'wall time lost');assert(m>.024&&m<.031,'slow observed frame lost real distance: '+m);
 assert(delta(camera.target,[end.players.lin.p[0],EP01Story.floorHeight(end.players.lin.p)+.018,end.players.lin.p[1]])<.006,'follow not actual current actor');
 assert(end.rule.chipsIn===0,'camera or clock awarded score');
 const after=I.capture();a('focusOff');assert(!I.actorCamera.active(),'focus not stopped');
 a('focus');I.invoke('ep01:walk:start');assert(!I.actorCamera.active()&&I.walkView.state().active,'manual walk did not override camera follow');
 I.invoke('ep01:walk:stop');assert(L.state().rule.elapsed===end.rule.elapsed,'walk camera alters manual game clock');
 return{focus,camera,observedDt:dt,walkDistance:m,expectedDistance:.095*.30,unchanged:true,chips:end.rule.chips,image:after};}""")
 im=Image.open(io.BytesIO(base64.b64decode(result.pop('image').split(',')[1]))).convert('RGB');im.save(OUT/'actual-actor-follow.webp',quality=91)
 result['errors']=errors;assert not errors,errors;(OUT/'actual-follow-clock-proof.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps(result,ensure_ascii=False));b.close()
