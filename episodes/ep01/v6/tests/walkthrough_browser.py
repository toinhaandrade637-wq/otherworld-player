"""Actual camera-only room walkthrough with swept occupancy. Human-height
route visits both long side aisles and both ends, with a separate micro test
under the true desk slab. No live game state is advanced through commands."""
import os,json
from playwright.sync_api import sync_playwright
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8788')
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.environ.get('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':800,'height':450});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(ROOT+'/#ep01');page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000)
 f=next(fr for fr in page.frames if '/episodes/ep01/v6/index.html' in fr.url)
 data=f.evaluate("""()=>{const I=EP01,W=I.walkView,S=EP01Space,L=EP01Layout,assert=(x,m)=>{if(!x)throw Error(m)},d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),legal=p=>S.obstacleClearance(p)>=.211&&W.canStand(p);
 I.invoke('ep01:review:whole');const before=I.getState(),root=I.world.root;
 assert(I.invoke('ep01:walk:start'),'cannot enter observer walking');let path=[W.state().p],length=0;
 function goto(goal){
  const start=W.state().p; const ox=-7.7,oz=-4.2,step=.20,width=78,height=43,to=k=>[ox+k%width*step,oz+Math.floor(k/width)*step],queue=[],from=new Map();
  const clear=(a,b)=>{let n=Math.max(1,Math.ceil(d(a,b)/.025));for(let j=1;j<=n;j++){let t=j/n;if(!legal([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))return false;}return true};
  for(let k=0;k<width*height;k++)if(d(start,to(k))<.30&&clear(start,to(k))){queue.push(k);from.set(k,-1)}
  let end=-1;for(let h=0;h<queue.length;h++){let k=queue[h],p=to(k);if(d(p,goal)<.35&&clear(p,goal)){end=k;break}let x=k%width,z=Math.floor(k/width);for(let dx of [-1,0,1])for(let dz of [-1,0,1]){if(!dx&&!dz||x+dx<0||x+dx>=width||z+dz<0||z+dz>=height)continue;let j=k+dx+dz*width;if(!from.has(j)&&clear(p,to(j))){queue.push(j);from.set(j,k)}}}
  assert(end>=0,'human path missing to '+goal);let arr=[goal];while(end>=0){arr.push(to(end));end=from.get(end)}arr.push(start);arr.reverse();
  let i=0;while(i<arr.length-1){let j=arr.length-1;while(j>i+1&&!clear(arr[i],arr[j]))j--;let now=W.state().p,dst=arr[j],yaw=Math.atan2(dst[0]-now[0],-(dst[1]-now[1]));W.look(yaw-W.state().yaw,0);const len=d(now,dst);W.step(1,0,len);let reached=W.state().p;assert(d(reached,dst)<.003,'observer blocked on safe path '+JSON.stringify({reached,dst}));length+=d(now,reached);path.push(reached);i=j;}
 }
 for(const dst of [[-6.3,3.9],[-6.5,-2.9],[0,-2.95],[6.8,-2.9],[4.2,3.0],[-.45,4.2]])goto(dst);
 assert(Math.min(...path.map(p=>p[0]))<-6&&Math.max(...path.map(p=>p[0]))>6,'did not traverse both sides');
 assert(Math.max(...path.map(p=>p[1]))-Math.min(...path.map(p=>p[1]))>7,'insufficient actual depth travel');
 assert(I.world.root===root&&I.getState().clock===before.clock,'observer walk altered game/director clock');
 goto([0,-2.95]);let w=W.state();W.look(0-w.yaw,0);W.step(1,0,3);let wallStop=W.state();assert(wallStop.clearance>=.19&&wallStop.lastStop,'walk went through real room edge/console proxy');
 I.invoke('ep01:walk:stop');assert(!W.state().active,'cannot exit walk mode');I.setCamera('desk');
 assert(I.invoke('ep01:walk:micro'),'cannot enter micro walk');let m=W.state(),yaw=Math.PI/2;W.look(yaw-m.yaw,0);W.step(1,0,2.95);let under=W.state();assert(under.p[0]>4.7&&under.p[0]<6.2,'flat desk rectangle still blocks real vertical clearance '+JSON.stringify(under));
 let n=under;W.look(Math.PI-n.yaw,0);W.step(1,0,1);let pedestal=W.state();assert(pedestal.lastStop&&pedestal.p[1]<1.29,'micro walker went through desk support '+JSON.stringify(pedestal));
 I.invoke('ep01:walk:stop');return{room:[L.ROOM.x1-L.ROOM.x0,L.ROOM.z1-L.ROOM.z0],humanPath:path,walkLength:length,wallStop,microUnder:under,microPedestalStop:pedestal,clockUnchanged:true,actualOccupancy:W.actualOccupancy()};}""")
 assert not errs,errs
 print(json.dumps(data,ensure_ascii=False,indent=2));b.close()
