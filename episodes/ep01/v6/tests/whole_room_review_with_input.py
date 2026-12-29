"""EP01 same-world review cameras, station states and capture.
Run from the repository root: python -m http.server 8788; EP01_ROOT=http://127.0.0.1:8788 python .../whole_room_review.py
CAPTURE_DIR sets an optional directory for actual WebGL captures (no external images).
"""
import os,json,base64,io
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8788')
CAP=os.environ.get('CAPTURE_DIR')
with sync_playwright() as p:
    opts={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
    if os.environ.get('CHROMIUM'): opts['executable_path']=os.environ['CHROMIUM']
    b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':800,'height':450});err=[];page.on('pageerror',lambda e:err.append(str(e)))
    page.goto(ROOT+'/#ep01')
    page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000)
    f=next(fr for fr in page.frames if '/episodes/ep01/v6/index.html' in fr.url)
    f.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');f.wait_for_function("()=>window.EP01?.ready",timeout=120000)
    stations=f.evaluate('()=>EP01.reviewStations')
    assert len(stations)>=17
    rows=[]
    for station in stations:
        v=f.evaluate("""(r)=>{const app=EP01,root=app.world.root,scene=app.scene,rule=app.getState();
          if(!app.invoke('ep01:review:'+r.id))throw Error('invalid review '+r.id);
          let actual=app.getStudioState(),cur=app.story.view.last(),camera=app.camera;
          if(app.world.root!==root||app.scene!==scene||actual.activeCamera!==r.camera||Math.abs(cur.t-r.time)>.001)throw Error('review not same world '+r.id);
          return {id:r.id,camera:r.camera,time:cur.t,phase:app.getState().phase,chips:cur.rule.chipsIn,position:camera.position.toArray(),fov:camera.fov,near:camera.near};}""",station)
        if CAP:
            Path(CAP).mkdir(parents=True,exist_ok=True)
            img=f.evaluate("()=>{const a=EP01,r=a.renderer,c=a.camera;r.setPixelRatio(1);r.setSize(800,450,false);c.aspect=800/450;c.updateProjectionMatrix();return a.capture()}")
            im=Image.open(io.BytesIO(base64.b64decode(img.split(',')[1]))).convert('RGB')
            im.save(Path(CAP)/(station['id']+'.webp'),quality=91,method=4);im.resize((320,180),Image.Resampling.LANCZOS).save(Path(CAP)/(station['id']+'-thumb.webp'),quality=88)
            v['imageSize']=list(im.size)
        rows.append(v)
        if CAP:(Path(CAP)/'progress.json').write_text(json.dumps({'stations':rows},ensure_ascii=False,indent=2))
        print('station',station['id'],flush=True)
    # Test actual user keyboard and pointer input, not just the API movement.
    f.evaluate("()=>{EP01.invoke('ep01:review:whole');EP01.invoke('ep01:walk:start')}")
    canvas=f.locator('#view canvas');canvas.focus()
    p0=f.evaluate('()=>EP01.walkView.state()');page.keyboard.down('KeyW')
    f.wait_for_function("(p)=>{const q=EP01.walkView.state().p;return Math.hypot(q[0]-p[0],q[1]-p[1])>.02}",arg=p0['p'],timeout=20000)
    page.keyboard.up('KeyW')
    p1=f.evaluate('()=>EP01.walkView.state()')
    # Give key-up two rendered frames; late event delivery must not retain W.
    page.wait_for_timeout(400)
    p2=f.evaluate('()=>EP01.walkView.state()')
    assert p1['p']==p2['p'],(p1,p2)
    box=canvas.bounding_box()
    x=box['x']+box['width']*.52;y=box['y']+box['height']*.52
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+28,y+13,steps=3);page.mouse.up()
    p3=f.evaluate('()=>EP01.walkView.state()')
    assert abs(p3['yaw']-p2['yaw'])>.035 and abs(p3['pitch']-p2['pitch'])>.01,(p2,p3)
    keyboard={'before':p0,'afterW':p1,'stoppedAfterKeyup':True,'afterDrag':p3}
    f.evaluate("()=>EP01.invoke('ep01:walk:stop')")
    if CAP:(Path(CAP)/'input-proof.json').write_text(json.dumps(keyboard,ensure_ascii=False,indent=2))
    live=f.evaluate("""()=>{const a=EP01;a.invoke('ep01:live:startLocal');let before=a.firstLive.state(),r=a.world.root;
      a.invoke('ep01:review:whole');a.invoke('ep01:review:rescue');a.invoke('ep01:review:cat');let after=a.firstLive.state();
      if(JSON.stringify(before)!==JSON.stringify(after)||r!==a.world.root)throw Error('review changed live game');
      if(a.invoke('ep01:story:whole'))throw Error('whole director playback must not replace live');
      a.invoke('ep01:live:exit');if(!a.invoke('ep01:story:whole'))throw Error('cant start whole director');
      if(a.story.view.last().t!==-11)throw Error('whole director did not start from preparation');a.invoke('ep01:story:play');
      return {preservesLive:true,blocksDirectorInLive:true,wholeStart:-11};}""")
    assert not err,err
    print(json.dumps({'scope':'17 same-world review stations, live state invariant and continuous director start','stations':rows,'live':live,'keyboardMouse':keyboard,'pageErrors':err},ensure_ascii=False,indent=2))
    b.close()
