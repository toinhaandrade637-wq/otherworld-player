"""R7 actual visible production portal door-only dynamic regression.
No test-clock injection, no actor or camera coordinate write, real pointers/keys.
Camera close-up audit is intentionally omitted: root captured actual full-quality.
"""
import os,json,math,time,re
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
ROOT=os.getenv('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.getenv('EP01_OUT',str(Path(gettempdir()) / "ep01qa-r11-door-ui")));OUT.mkdir(exist_ok=True,parents=True)
proof={'scope':'actual portal controls, actual keyboard and pointer events; read-only geometry; no game clock or camera state injection','milestones':[]}
def record(name,value):
    proof['milestones'].append({'name':name,'value':value})
    (OUT/'door-real-input-proof.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2))
    print(name,json.dumps(value,ensure_ascii=False)[:600],flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swshader'])
    page=b.new_page(viewport={'width':640,'height':360});err=[]
    page.on('pageerror',lambda e:err.append(str(e)))
    page.goto(ROOT+'/#ep01',wait_until='domcontentloaded')
    page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=180000)
    f=next(fr for fr in page.frames if '/episodes/ep01/v6/index.html' in fr.url)
    q=lambda exp,arg=None:f.evaluate(exp,arg)
    W=lambda:q('()=>EP01.walkView.state()')
    D=lambda:q('()=>EP01.entryDoor.state()')
    rule=lambda:q('()=>EP01.getState()')
    walk=page.locator('#portal-walk');canvas=f.locator('#view canvas')
    def route(label):
        e=page.get_by_role('button',name=label,exact=True)
        if not e.is_visible():page.get_by_role('button',name='路线',exact=True).click()
        e.click(timeout=30000)
        if page.locator('#panel-close').is_visible():page.locator('#panel-close').click()
    def drag(dx,dy=0):
        box=canvas.bounding_box();x=box['x']+box['width']*.48;y=box['y']+box['height']*.46
        page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+dx,y+dy,steps=2);page.mouse.up()
    def turn(yaw):
        for _ in range(12):
            de=(yaw-W()['yaw']+math.pi)%(2*math.pi)-math.pi
            if abs(de)<.009:return
            drag(max(-100,min(100,round(de/.0032))))
        assert abs((yaw-W()['yaw']+math.pi)%(2*math.pi)-math.pi)<.015,W()
    def key_until(key,pred,goal=None,max_ms=25000):
        canvas.focus();before=W();page.keyboard.down(key)
        try:
            f.wait_for_function(pred,arg=goal,polling=100,timeout=max_ms)
        except Exception as e:
            record('actual-key-timeout',{'key':key,'before':before,'lastObserved':W(),'door':D(),'pageErrors':err,'error':str(e)})
            raise
        finally:page.keyboard.up(key)
        f.wait_for_function('()=>!EP01.walkView.state().moving',polling=100,timeout=15000)
        s=W();page.wait_for_timeout(200)
        assert s['p']==W()['p'] and q('()=>EP01.walkView.canStand(EP01.walkView.state().p)'),s
        record('actual-held-'+key,{'before':before,'after':s})
        return s
    def toward(goal):
        s=W();delta=math.hypot(goal[0]-s['p'][0],goal[1]-s['p'][1])
        if delta<.15:return s
        yaw=math.atan2(goal[0]-s['p'][0],-(goal[1]-s['p'][1]));turn(yaw)
        # Use projected distance along the actual drag-established direction;
        # no teleport, each keystroke traverses engine's normal swept geometry.
        a=W();end=key_until('KeyW',"""(v)=>{let s=EP01.walkView.state(),dx=s.p[0]-v.p[0],dz=s.p[1]-v.p[1];return dx*Math.sin(v.yaw)-dz*Math.cos(v.yaw)>=v.distance-.18||!!s.lastStop}""",{'p':a['p'],'yaw':a['yaw'],'distance':delta},60000)
        assert math.hypot(end['p'][0]-goal[0],end['p'][1]-goal[1])<.35,(goal,end)
        return end
    def rays():
        return q("""()=>{const I=EP01,T=THREE,E=EP01Layout.ENTRY,g=I.world.root.getObjectByName('eastDoubleLeafDoor');
          g.updateWorldMatrix(true,true);let rays=[],parts=[];for(let dy=-.30;dy<=.301;dy+=.025)for(let dz=-.32;dz<=.321;dz+=.016){
          const ray=new T.Raycaster(new T.Vector3(7.10,1.05+dy,E.centerZ+dz),new T.Vector3(1,0,0),.001,1.3);rays.push(ray.intersectObject(g,true)[0]?.object?.name||null);}
          g.traverse(o=>{if(o.isMesh&&/eastDoorSplitMotif|eastDoorSilverInlay/.test(o.name)){let b=new T.Box3().setFromObject(o,true);parts.push({uuid:o.uuid,name:o.name,pivot:o.parent.name,min:b.min.toArray(),max:b.max.toArray()})}});
          let center=[-.022,.022].map(z=>{const ray=new T.Raycaster(new T.Vector3(7.10,1.05,E.centerZ+z),new T.Vector3(1,0,0),.001,1.3);return ray.intersectObject(g,true)[0]?.object?.name||null});
          return {state:I.entryDoor.state(),center,rays,parts,emblem:I.doorEmblem,pull:I.doorPull,grade:I.lightingQuality.grade};}""")
    route('东南门 · 实体尺寸／通行净空')
    f.wait_for_function("()=>EP01.getStudioState().activeCamera==='door_clearance'")
    before=rule();closed=rays();assert closed['state']['degrees']==0 and all(closed['center']) and closed['emblem']['ok'] and closed['grade']==3
    expected_parts=2 if closed['emblem'].get('integralRails') else 6
    assert len(closed['parts'])==expected_parts and len({x['pivot'] for x in closed['parts']})==2
    if closed['emblem'].get('integralRails'):
        assert closed['emblem']['motifSizeMetres']==[.65,2.232]
        if closed['pull'] is not None:assert closed['pull']['ok'] and len(closed['pull']['leaves'])==2
    assert sum(r=='eastDoorSplitMotif' for r in closed['rays'])>100
    record('closed-real-mesh',closed)
    walk.click();f.wait_for_function('()=>EP01.walkView.state().active')
    route('快速穿行');assert abs(W()['speed']-2.2275)<1e-8
    toward([6.42,3.60]);turn(math.pi/2)
    # Axis sliding may allow a few harmless millimetres tangentially to
    # the actual closed leaf, so a blank lastStop does NOT prove pass-through.
    # Require actual near-leaf position AND a blocked forward real-volume
    # probe; continue a real held key to verify the principal axis stops.
    blocked_pred="()=>{const w=EP01.walkView,s=w.state(),p=s.p;return p[0]>7.15&&p[0]<7.932&&!w.canStand([p[0]+.018,p[1]])}"
    s=key_until('KeyW',blocked_pred,None,60000)
    x0=s['p'][0]
    canvas.focus();page.keyboard.down('KeyW')
    try:page.wait_for_timeout(800)
    finally:page.keyboard.up('KeyW')
    held=W();assert abs(held['p'][0]-x0)<.035 and held['p'][0]<7.932,(s,held)
    assert q("()=>!EP01.walkView.canStand([7.932,3.60])") and all(rays()['center'])
    record('actual-closed-leaf-stops-body',{'initial':s,'heldProbe':held,'principalAxisAdvance':held['p'][0]-x0})
    route('实际开门核对');assert D()['degrees']==0 and D()['last']['ok']==False,D()
    record('actual-sweep-refuses-observer',D())
    # retreat straight along observed direction to outside swing envelope.
    key_until('KeyS','()=>EP01.walkView.state().p[0]<6.60',None,60000)
    route('实际开门核对');opened=rays();assert opened['state']['degrees']==92 and not any(opened['center'])
    assert {x['uuid'] for x in opened['parts']}=={x['uuid'] for x in closed['parts']}
    record('actual-opened-leaves',opened)
    turn(math.pi/2)
    s=key_until('KeyW','()=>EP01.walkView.state().p[0]>8.77||!!EP01.walkView.state().lastStop',None,60000)
    assert s['p'][0]>8.70,s
    record('actual-doorway-into-foyer',s)
    # Real L-hall extension: move to z2.15 at east lane, then retrace.
    toward([9.12,3.35]);toward([9.12,2.10]);record('actual-foyer-depth',W())
    toward([9.12,3.35]);toward([8.70,3.60]);toward([6.45,3.60])
    route('关闭实体门');restored=rays()
    assert restored['state']['degrees']==0 and restored['rays']==closed['rays'] and restored['parts']==closed['parts'],restored['state']
    record('actual-closed-again',restored)
    walk.click();f.wait_for_function('()=>!EP01.walkView.state().active')
    assert rule()==before and not err
    proof['errors']=err;proof['clockAndRuleUnchanged']=True;proof['status']='PASS';record('final',{'clockSame':True,'errors':err})
    b.close()
