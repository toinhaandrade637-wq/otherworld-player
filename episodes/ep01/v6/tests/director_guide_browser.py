"""Focused final real-native shoe pickup and stand/pivot continuity check.
The prior full exact proof covers other unchanged scenes. No gameplay score
is inferred from the guide; the actual left hand and rendered shoe agree.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8798')
out=Path(__file__).resolve().parents[1]/'evidence'
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM','/tmp/chromium131/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':640,'height':360});errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(ROOT+'/#ep01',wait_until='domcontentloaded')
 page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000)
 f=next(fr for fr in page.frames if '/episodes/ep01/v6/index.html' in fr.url)
 data=f.evaluate("""()=>{
  const A=EP01.story,D=EP01Story,cast=A.view.cast,E=A.view.directorEvidence,rows=[];
  const times=[1764.799,1764.8,1764.801,1767.199,1767.2,1767.201,1767.8];
  for(let i=0;i<=120;i++)times.push(1764.8+i*.02);
  for(let t of [...new Set(times)].sort((a,b)=>a-b)){
   A.seek(t);const q=A.sample(t),p=q.players.aye,e=E.inspect(),h=cast.handWorld(A.actors.aye,'L'),sh=A.view.shoes.jiL,eye=e.ji?.eye;
   const error=p.target?A.view.auditContact('aye',p.target,p.hand||'L'):null;
   rows.push({t,act:p.kind,guide:p.target,error,hand:h.toArray(),shoe:sh.prop.position.toArray(),eye,actualShoeHand:eye&&e.states.ji!=='waiting'?h.distanceTo(new THREE.Vector3(...eye)):null,states:e.states,original:sh.original.visible,detached:sh.prop.visible});
  }
  let boundary=[];for(let i=1;i<rows.length;i++){let a=rows[i-1],b=rows[i];if(b.t-a.t<.00101&&a.detached&&b.detached)boundary.push({a:a.t,b:b.t,delta:new THREE.Vector3(...a.shoe).distanceTo(new THREE.Vector3(...b.shoe))});}
  return {scope:'actual portal rendered native hand and detached shoe; measured guide is separate from score',rows,boundary,maxGuide:Math.max(...rows.filter(x=>x.error!==null).map(x=>x.error)),maxShoeHand:Math.max(...rows.filter(x=>x.actualShoeHand!==null).map(x=>x.actualShoeHand)),maxBoundary:Math.max(...boundary.map(x=>x.delta))};
 }""")
 data['pageErrors']=errors
 (out/'director-guide-final-proof.json').write_text(json.dumps(data,indent=2,ensure_ascii=False))
 print({k:v for k,v in data.items() if k!='rows'},flush=True)
 b.close()
 assert not errors
 assert data['maxGuide']<.002
 assert data['maxShoeHand']<.0001
 assert data['maxBoundary']<.002
