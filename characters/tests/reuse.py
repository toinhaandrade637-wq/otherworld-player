from pathlib import Path as P
import json,threading,functools,os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
folder=P(__file__).resolve().parent
web=folder.parents[1]
class Serve(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Serve,directory=str(web)))
threading.Thread(target=server.serve_forever,daemon=True).start()
host=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=br.new_page();errors=[]
 p.on('console',lambda m:errors.append(m.text[:150]) if m.type=='error' else None);p.on('pageerror',lambda m:errors.append(str(m)[:180]))
 p.goto(host+'/characters/r8/LICENSE.txt')
 rows=[]
 p.evaluate('''async()=>{window.lib=await import('/characters/actors.js');window.T=await import('/characters/r8/three.js')}''')
 assert p.evaluate('''()=> {
   try {lib.createCharacter({id:'林序',episode:'EP03'});return false}
   catch(e){return e instanceof RangeError&&e.message.includes('暂未定妆')}
 }''')
 for i in range(8):
  d=p.evaluate('''async i=>{
   const parent=new T.Group(),a=lib.createCharacter({id:lib.roster[i].name,episode:i>5?'EP03':i%3,detail:i%2?'full':'preview',pureScene:true})
   await a.ready
   parent.add(a.root);parent.position.set(3,0,-2)
   a.root.position.set(.1,.2,.3);a.root.rotation.y=.26
   const right=()=>new T.Vector3().setFromMatrixPosition(a.arms[0].hand.matrixWorld)
   a.pose(0)
   const hidden=!a.root.visible
   a.setPureScene(false)
   const initial=right(),p0=a.root.position.clone()
   a.crossfade('point',.4)
   let maxStep=0,jump=0,last=initial
   for(let k=0;k<=16;k++){
    a.pose(k*.025,'point',{smile:.25})
    const b=right();maxStep=Math.max(maxStep,b.distanceTo(last));if(k===0)jump=maxStep;last=b
   }
   const traveled=initial.distanceTo(last)
   a.pose(0,'idle')
   const ok=initial.distanceTo(right())<1e-6&&p0.equals(a.root.position)&&a.root.visible&&hidden&&initial.x>1.5
   a.dispose();a.dispose()
   return {name:a.root.name,meters:a.height,jump,maxStep,traveled,ok,removed:!parent.children.length}
  }''',i)
  print(i,d);rows.append(d)
 assert not errors and all(d['ok'] and d['removed'] and d['jump']<.0001 and d['maxStep']<.12 and d['traveled']>.01 for d in rows)
 br.close()
server.shutdown()
