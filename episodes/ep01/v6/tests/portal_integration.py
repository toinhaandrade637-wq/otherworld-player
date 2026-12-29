from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 q=b.new_page(viewport={'width':1280,'height':720});errs=[];q.on('pageerror',lambda e:errs.append(str(e)));q.goto('http://127.0.0.1:8000/#ep01')
 q.wait_for_function('''()=>Array.from(document.querySelectorAll('iframe')).some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})''',timeout=120000)
 j=q.evaluate('''()=>{const f=Array.from(document.querySelectorAll('iframe')).find(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}});let w=f.contentWindow,A=w.EP01;A.story.seek(740);A.setCamera('pod');return {frame:f.getAttribute('src'),version:A.version,scene:'ep01',cameras:A.getStudioState().cameras.map(c=>c.id),scriptClock:w.document.querySelector('#clock').innerText,catalog:SCENE_CATALOG.filter(s=>['ep01','ep02','ep07'].includes(s.id)).map(s=>({id:s.id,src:s.src,version:s.version}))}}''')
 assert j['version']=='V6' and j['scriptClock']=='12:20' and 'axle_inner'in j['cameras']
 j['pageErrors']=errs;print(json.dumps(j,ensure_ascii=False),flush=True)
 (Path(__file__).resolve().parents[1]/'evidence/portal-integration.json').write_text(json.dumps(j,ensure_ascii=False,indent=2));b.close()
