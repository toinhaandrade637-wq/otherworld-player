"""Local prop regression through the actual EP01 page and live commands.
No director state used for first-chip retrieval. Every physical dimension is
read from the rendered Three.js geometry. The director-only cup/door camera
test is separate and does not award any game state.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8796')
OUT=Path(os.environ.get('PROP_PROOF','/tmp/ep01-props-comparison/prop-material-contact.json'))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 page=b.new_page(viewport={'width':640,'height':360});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1')
 page.wait_for_function('()=>window.EP01?.ready',timeout=120000)
 page.evaluate("""()=>{window.qa={I:EP01.firstLive,D:EP01Story,V:EP01.story.view,T:THREE,log:[],samples:[]};
 const Q=qa;Q.assert=(x,m)=>{if(!x)throw Error(m)};
 Q.s=()=>Q.I.state();Q.a=(id,op,expected=true)=>{EP01.invoke('ep01:live:actor',id);let ok=EP01.invoke('ep01:live:'+op),s=Q.s();Q.log.push({id,op,ok,msg:s.message});Q.assert(ok===expected,id+' '+op+': '+s.message+' blocker '+JSON.stringify(Q.I.controller.lastBlock));return s;};
 Q.tick=(secs,measure=false)=>{for(let i=0;i<Math.round(secs/.075);i++){let s=Q.I.step(.075);if(measure&&Math.abs(s.spool.p[0]+3.864)<.007){let q=Q.I.sample();Q.V.spool.updateMatrixWorld(true);let bb=new Q.T.Box3().setFromObject(Q.V.spool,true);Q.samples.push({kind:'shaft',top:bb.max.y-Q.D.floorHeight(q.props.spool)});if(s.first.state==='onAxle'){let cp=q.props.chips[0];if(Math.abs(cp[0]+3.864)<.007){bb=new Q.T.Box3().setFromObject(Q.V.chipGroups[0],true);Q.samples.push({kind:'chip',top:bb.max.y-Q.D.floorHeight(cp)})}}}}return Q.s()};
 Q.assert(EP01.getStudioState().groups.some(g=>g.items.some(i=>i.id==='ep01:live:startLocal')),'live API missing');EP01.invoke('ep01:live:startLocal');}""")
 def run(js):return page.evaluate('()=>{const {I,D,V,T,a,s,tick,assert}=qa;'+js+'}')
 run("""a('aye','lift');a('cheng','flip');tick(3);a('cheng','sight');a('cheng','skillStop');a('chen','hold');a('zhou','hold');a('ji','hold');""")
 print('PASS lift/flip/sight and 3 grips',flush=True)
 run("""a('cheng','reflector');tick(5);a('cheng','light');tick(3);assert(s().pawPressed&&s().reflection?.cosine>.99999,'reflection/paw regressed');""")
 print('PASS actual reflector/paw',flush=True)
 run("""a('aye','probeIn');tick(.9,true);a('ji','release');tick(.15,true);let x=s().spool.p.slice();assert(s().spool.paused,'support loss did not pause');tick(.9);assert(Math.hypot(s().spool.p[0]-x[0],s().spool.p[1]-x[1])<1e-8,'paused prop moved');a('ji','hold');a('aye','probeIn',undefined,false);tick(.525);a('aye','probeIn');tick(3,true);a('aye','probeBack');tick(3,true);assert(s().probeDone,'empty axle reverse failed');""")
 print('PASS empty shaft aperture and failure/recovery',flush=True)
 run("""a('aye','loadIn');tick(4,true);assert(s().first.state==='onAxle'&&s().rule.chipsIn===0,'loaded incorrect');a('aye','loadBack');tick(3,true);assert(qa.samples.every(x=>x.top<.0082),'aperture changed');""")
 print('PASS loaded shaft passes 8mm opening',flush=True)
 result=run("""const find=n=>V.stage.getObjectByName(n),size=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true).getSize(new T.Vector3()).toArray()};
 const pad=find('pressure_moulded_pad_base'),cover=find('rubber_pad_with_recesses'),cup=find('cup_single_thick_inner_outer_wall'),water=find('water_volume_and_surface');
 assert(pad&&cover&&cup&&water,'named actual prop mesh missing');assert(Math.abs(size(pad)[0]-.36)<1e-7&&Math.abs(size(pad)[2]-.24)<1e-7,'plate changed footprint');assert(Math.abs(size(cup)[1]-.11)<1e-7,'cup height wrong');assert(Math.abs(size(cup)[0]-.078)<1e-6,'cup diameter wrong');
 const a0=V.door.position.y;V.render(D.sample(764.99));const pre=V.door.position.y;V.render(D.sample(765));const ring=V.leverRing.material.color.getHex();V.render(D.sample(765.75));const opening=V.door.position.y;V.render(D.sample(766.75));const end=V.door.position.y;assert(pre===.005&&opening>pre&&end===.065,'door travel changed');
 let m=cover.material[0];assert(m.map&&m.normalMap&&m.roughnessMap,'pad physically scaled maps absent');
 return {operations:qa.log,aperture:qa.samples,pad:size(pad),cup:size(cup),water:size(water),doorTravel:end-pre,padMaps:[m.map.image.width,m.map.image.height],limitations:'actual browser first-chip local only; cup surface is raster transparent geometry, not traced refraction; door movement here director kinematics only'};""")
 assert not errs,errs
 OUT.parent.mkdir(parents=True,exist_ok=True);OUT.write_text(json.dumps(result,indent=2,ensure_ascii=False))
 print('PASS physical pad footprint, 78×110mm cup shell, water volume and 60mm gate stroke',flush=True)
 b.close()
