from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
out=Path(__file__).resolve().parents[1] / 'evidence/mesh-sweep-sofa-retest.json'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 q=b.new_page();q.goto(os.environ.get('EP01_URL','http://127.0.0.1:8000/index.html'));q.wait_for_function('window.EP01?.ready===true',timeout=90000)
 data=q.evaluate('''()=>{
 const T=THREE,D=EP01Story,root=EP01.scene.getObjectByName('EP01_World');root.updateWorldMatrix(true,true);
 const staticMeshes=[],supports=[],V=(x,y,z)=>new T.Vector3(x,y,z),ray=new T.Raycaster(),exceptions=[];
 function ancestor(o){for(let p=o;p;p=p.parent)if(['EP01NativeCast','EP01_v5_physicalProps','robotVacuum','cat'].includes(p.name))return true;return false;}
 root.traverse(o=>{if(!o.isMesh||!o.visible||ancestor(o))return;let b=new T.Box3().setFromObject(o);if(['floorSupport','floor12cmBoards','rug','greenMat'].includes(o.name)){supports.push(o);return;}if(b.min.y>.05||b.max.y<.004||b.max.y-b.min.y<.003)return;staticMeshes.push({o,b})});
 // Geometry-bound broadphase, then actual triangle ray queries within the
 // 12mm radius at 2 heights. This is a local near-body probe, not arbitrary nav.
 const errors=[];let tested=0,rays=0,footSupport=0,supportErrors=0,minSupport=0;
 for(let id of D.ids){const ar=D.tracks[id];for(let k=1;k<ar.length;k++){
   const a=ar[k-1],b=ar[k];if(b.cut)continue;
   let len=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]);if(len<.0001)continue;
   const n=Math.ceil(len/.012);for(let j=0;j<=n;j++){
    const f=j/n,t=a.t+(b.t-a.t)*f,p=[a.p[0]+(b.p[0]-a.p[0])*f,a.p[1]+(b.p[1]-a.p[1])*f];let y=D.floorHeight(p);
    if(id==='aye'&&t>688&&t<778)continue;if(p[0]<-4.25||p[0]>-3.45||p[1]<.12||p[1]>.60)continue;
    tested++;const candidates=staticMeshes.filter(({b})=>b.max.x>=p[0]-.012&&b.min.x<=p[0]+.012&&b.max.z>=p[1]-.012&&b.min.z<=p[1]+.012&&b.max.y>=y+.009&&b.min.y<=y+.024).map(x=>x.o);
    let hit=null;if(candidates.length){for(let h of [.009,.022]){for(let i=0;i<8;i++){let a=i*Math.PI/4;ray.set(V(p[0],y+h,p[1]),V(Math.cos(a),0,Math.sin(a)));ray.near=0;ray.far=.012;rays++;const inter=ray.intersectObjects(candidates,false);if(inter.length){hit={name:inter[0].object.name,geometry:inter[0].object.geometry.type,distance:inter[0].distance};break}}if(hit)break}}
    if(hit&&errors.length<30)errors.push({id,t,p,hit});
    if(tested%23!==0)continue; if(Math.abs(p[0]+3.72)<=.18&&Math.abs(p[1]-2.86)<=.12)continue; // dedicated mechanism pad surface separate
    ray.set(V(p[0],y+.032,p[1]),V(0,-1,0));ray.near=0;ray.far=.043;
    let h=ray.intersectObjects(supports,false)[0];footSupport++;let diff=h?Math.abs(h.point.y-y):Infinity;minSupport=Math.max(minSupport,diff);
    if(diff>.004)supportErrors++;
   }
  }}
 return{staticCandidates:staticMeshes.length,tested,rays,hitSamples:errors.length,errors,footSupport,supportErrors,maxSupportDeltaM:minSupport}
 }''')
 print(json.dumps(data,ensure_ascii=False))
 out.write_text(json.dumps(data,ensure_ascii=False,indent=2))
 b.close()
