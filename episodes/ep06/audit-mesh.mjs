import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
// Node 22.15+. Only procedural drawing calls are stubbed, as this test needs
// the actual transformed positions, indices and draw visibility, not pixels.
const root=new URL('.',import.meta.url);
const url=path=>new URL(path,root).href;
registerHooks({resolve(spec,ctx,next){
 if(spec==='three')return {url:url('../../assets/props/vendor/three-r170/three.module.min.js'),shortCircuit:true}
 return next(spec,ctx)
}})
const noop=()=>{},get=(ctx,id)=>id==='getImageData'?((x,y,w,h)=>({data:new Uint8ClampedArray(4*w*h)})):
  id==='createRadialGradient'||id==='createLinearGradient'?()=>({addColorStop:noop}):noop;
globalThis.Path2D=class{};
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get})})};
const [T, {kit},{market},{fleet},{props},{route,way,tours,dist,legal},{act,next,startState,advance,start}]=await Promise.all(
 ['three',url('kit.js'),url('market.js'),url('fleet.js'),url('props.js'),url('route.js'),url('rules.js')].map(p=>import(p)))
let world=new T.Group(),k=kit(world),builders=[market(k),fleet(k),props(k)]
let s=startState();start(s);advance(s,13);
let index=new Map(),nTris=0
const bins=(x,z)=>Math.floor(x*2)+Math.floor(z*2)*128;
// Independently project visible triangles from the street, fixtures and
// vessels into 50 cm bins. We keep their actual x/z silhouettes, including
// thin vertical obstacles. Height filtering is conservative at sloped faces.
// Seated people, the carried basket and mobile stools use test.mjs separately.
function inspect(s){
 for(const sync of builders)sync(s,1);
 world.updateMatrixWorld(true);index.clear();
 const M=new T.Matrix4(),P=new T.Vector3(),Q=new T.Vector3(),R=new T.Vector3()
 world.traverseVisible(o=>{
  const g=o.geometry,p=g?.attributes?.position;
  if(!o.isMesh||!p||!o.material.visible)return;
  const n=o.isInstancedMesh?o.count:1,ix=g.index?.array,limit=ix?ix.length:p.count
  for(let h=0;h<n;h++){
   if(o.isInstancedMesh){o.getMatrixAt(h,M);M.premultiply(o.matrixWorld)}else M.copy(o.matrixWorld);
   for(let j=0;j<limit;j+=3){
    P.fromBufferAttribute(p,ix?ix[j]:j).applyMatrix4(M);
    Q.fromBufferAttribute(p,ix?ix[j+1]:j+1).applyMatrix4(M);
    R.fromBufferAttribute(p,ix?ix[j+2]:j+2).applyMatrix4(M);
    let ymin=Math.min(P.y,Q.y,R.y),ymax=Math.max(P.y,Q.y,R.y)
    if(ymax<-.075||ymin>1.89)continue;
    let x0=Math.min(P.x,Q.x,R.x),x1=Math.max(P.x,Q.x,R.x),z0=Math.min(P.z,Q.z,R.z),z1=Math.max(P.z,Q.z,R.z)
    if(x1< -6||x0>34||z1< -4.4||z0>5.67)continue;
    // 4.5 cm of step tolerance includes the nail heads and metal joins.
    const base=ymax<.045
    if(base&&ymin<-.075)continue
    const r=base?.02:.301,tri=[P.x,P.z,Q.x,Q.z,R.x,R.z,x0-r,z0-r,x1+r,z1+r,base,o.name||o.parent?.name||o.id,ymin,ymax]
    for(let u=Math.floor((x0-r)*2);u<=Math.floor((x1+r)*2);u++)
      for(let v=Math.floor((z0-r)*2);v<=Math.floor((z1+r)*2);v++){
       let key=u+128*v;if(!index.has(key))index.set(key,[]);index.get(key).push(tri)
      }
    nTris++
   }
  }
 })
}
function near(x,z,a,b,c,d){
 const dx=c-a,dz=d-b,w=dx*dx+dz*dz;
 const f=w?Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/w)):0
 return (x-a-f*dx)**2+(z-b-f*dz)**2
}
function dist2(t,x,z){
 if(x<t[6]||x>t[8]||z<t[7]||z>t[9])return Infinity
 let [a,b,c,d,e,f]=t;
 const ab=(c-a)*(z-b)-(d-b)*(x-a),bc=(e-c)*(z-d)-(f-d)*(x-c),ca=(a-e)*(z-f)-(b-f)*(x-e)
 if(ab*bc>=0&&bc*ca>=0&&ab*ca>=0&&Math.abs(ab+bc+ca)>1e-9)return 0;
 return Math.min(near(x,z,a,b,c,d),near(x,z,c,d,e,f),near(x,z,e,f,a,b));
}
let total=0,offs=0,hits=0;
let risks=new Map(),last;
// Across a board seam, a support face must be within 16 mm of sole centre.
// At 1.89 m headroom we allow 5 cm over the tallest current stand-in.
function sample(x,z,tag){
 let foot=false,r=.30**2,error=null;
 total++
 for(const tri of index.get(bins(x,z))||[]){
  if(tri[10]&&foot)continue;
  const d=dist2(tri,x,z);
  if(tri[10]){if(d<.016**2)foot=true}
  else if(d<r){r=d;error=tri}
 }
 if(!foot){offs++;if(!risks.has(tag+'gap'))risks.set(tag+'gap',{x,z})}
 if(error){hits++;const m=risks.get(tag+error[11]);if(!m||m.r>r)risks.set(tag+error[11],{x,z,r,tri:error})}
}
function checkPath(path,tag,carry=false){
 if(!path)throw Error(tag+' no route')
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],n=Math.max(1,Math.ceil(dist(a,b)/.025))
  const span=dist(a,b)
  for(let i=0;i<=n;i++){
   const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n
   sample(x,z,tag)
   if(carry&&span>0)sample(x+.43*(b[0]-a[0])/span,z+.43*(b[1]-a[1])/span,'basket')
  }
 }
}
inspect(s);
for(let [name,stops] of tours)for(let a of [stops,stops.slice().reverse()])for(let i=1;i<a.length;i++)checkPath(route(way[a[i-1]],way[a[i]]),name);
for(let x=-5.62;x<=33.6;x+=.05)for(let z=-4.09;z<=5.36;z+=.05)if(legal(x,z))sample(x,z,'manual')
let across,watching,returning,seating;
while(next(s)){
 let [i,key,id]=next(s);
 let now=[s.chairs,s.promise===3,s.hoist===1,s.closed].join(':');
 if(last!==now){inspect(s);last=now}
 const path=route(s.people[i],way[key],s,i);
 checkPath(path,id,i===1&&s.loan===2)
 s.people[i]=[...way[key]];
 s.yaw[i]=['map','repair','pier','outer','pass','exit','bench','basket'].includes(key)?0:key==='swap'?2.52:Math.PI;
 if(id==='swap')across=structuredClone(s);
 if(!act(s,i,id))throw Error('failed '+id);
 if(id==='watch')watching=structuredClone(s);
 if(id==='redeem')returning=structuredClone(s);
 if(id==='bench')seating=structuredClone(s);
 advance(s,4);if(s.closing){advance(s,720);advance(s,4)}if(s.watching)advance(s,177);
}
for(let [k,v] of risks)console.log(k,JSON.stringify(v,(k,v)=>typeof v==='number'?+v.toFixed(3):v))
console.log({samples:total,obstructed:hits,unsupported:offs,triangleVisits:nTris})
assert(s.end&&s.redeemed&&s.won)
assert.equal(hits,0,'visible obstacle in 60 cm wide corridor')
assert.equal(offs,0,'no supporting surface')

// Close-up continuity, including interrupted stage cues.
{
const world=new T.Group(),k=kit(world),sync=props(k),state=startState();
k.batch();const timer=world.getObjectByName('翻转沙漏'),slip=world.getObjectByName('纪衡 · 私人押条');
for(const [t,n,on] of [[0,0,false],[.01,0,true],[.22,.22,true],[.58,.58,true],[.6,78,true],[.61,0,false],[.84,0,false],[.94,.01,true],[1.18,.25,true],[1.61,.68,true],[3,179,true],[4,180,false],[5,0,false],[6,0,false]]){
 Object.assign(state,{watch:n,watching:on});sync(state,t);
 assert(timer.rotation.x>=0&&timer.rotation.x<=Math.PI);
 if(on&&n>=.52||n===180)assert.equal(timer.rotation.x,0);
 if(t===6)assert.equal(timer.rotation.x,Math.PI);

}
Object.assign(state,{pawn:true,showSlip:true,hidePeople:true});sync(state,7);assert(!slip.visible);
state.hidePeople=false;sync(state,8);assert(slip.visible);
const first=world.getObjectByName('渡口 · 受理票'),returned=k.returnedTicket;
Object.assign(state,{started:true,action:'joint',actionTime:1.3,names:['周之之']});
state.people[0]=way.book;state.tickets[1]=true;
for(const [a,b] of [[way.book,way.basket],[way.wait,way.basket],[way.wait,way.book]]){
 state.people[0]=a;state.people[1]=b;sync(state,9);
 assert(returned.visible&&!first.visible);assert(Math.abs(returned.position.z+4.612)<1e-5)
}
state.action='sign';state.names.push('阿野');state.tickets[1]=false;
state.actionTime=.47;sync(state,10);assert(returned.visible&&returned.position.y>.925&&!first.visible);
const handPose=returned.position.clone();
state.hidePeople=true;sync(state,10);assert(!returned.visible&&!first.visible);
state.hidePeople=false;sync(state,10);assert(returned.visible&&returned.position.equals(handPose));
state.actionTime=1.21;sync(state,11);assert(!returned.visible&&!first.visible);
const bounds=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true)};
const glassStop=world.getObjectByName('当铺 · 玻璃塞');
const cash=world.getObjectByName('当铺 · 十枚梦币');
const restPen=world.getObjectByName('票簿 · 搁笔');
Object.assign(state,{action:'pawn',pose:5,actionTime:.27,pawn:true,showSlip:false});
state.people[5]=way.pawn;sync(state,12);
const coins=()=>cash.children.map(c=>[c.visible,c.position.y]);
const before=coins(),lid=glassStop.position.clone();
assert(glassStop.visible&&cash.visible);
state.hidePeople=true;sync(state,12);
assert(!glassStop.visible&&glassStop.position.equals(lid));assert.deepEqual(coins(),before);
state.actionTime=1.3;sync(state,13);assert(glassStop.visible);
assert(Math.abs(bounds(cash).min.y-.946)<.00001,'pawn coin support');
assert(Math.abs(bounds(slip).min.y-.9)<.00001,'paper rests on desk');
state.redeemed=true;state.action='redeem';state.actionTime=1.1;sync(state,14);
assert(Math.abs(bounds(glassStop).min.y-.9)<.00001,'stopper on counter');
state.people[5]=way.book;state.action='buy';state.actionTime=1.1;state.tickets[5]=true;sync(state,15);
assert(cash.visible&&first.visible);
assert(Math.abs(bounds(cash.children[9]).max.y-bounds(first).min.y)<.0001,'tenth coin must touch ticket');
state.actionTime=1.2;sync(state,16);
assert(Math.abs(bounds(first).min.y-.9)<.00001,'ticket on desk');
state.action='sign';state.actionTime=.47;sync(state,17);assert(!restPen.visible);
console.log('One returned ticket remains until its owner signs');
world.updateMatrixWorld();let tris=0;
world.traverse(o=>{if(!o.geometry)return;const geo=o.geometry,p=geo.attributes.position;
 for(let i=0;i<p.array.length;i++)assert(Number.isFinite(p.array[i]));tris+=(geo.index?.count||p.count)/3});
console.log('timer interrupted, restart, glass, hidden slip and finite mesh OK',tris)
}
{
const {company}=await import('./company.js'),{cast}=await import('./rules.js')
const rootNode=new T.Group(),k=kit(rootNode),sync=company(k)
let s=startState()
s.figures=true;s.started=true;s.people[0]=[0,2.61];s.people[5]=[0,3.79];s.yaw[0]=0;s.hand=true;s.touch=true;s.palmTime=1;s.clasp=1
function update(){
 sync(s,1);rootNode.updateMatrixWorld(true)
}
function hands(i){
 const hand=rootNode.getObjectByName(cast[i]+'·右掌');
 const b=new T.Box3().setFromObject(hand,true)
 return [b.min,b.max].map(p=>p.toArray().map(n=>+n.toFixed(4)))
}
update()
const [left,right]=[hands(0)[1],hands(5)[0]];
assert(Math.abs(left[2]-3.1935)<.001 && Math.abs(right[2]-3.2065)<.001,'palms must touch opposite sides of 13mm glass')
s.people[0]=[0,-3.06];s.people[5]=[0,-3.97];s.yaw[0]=Math.PI;s.yaw[5]=0;s.greeting=1.24;s.touch=s.hand=false
update();for(const d of [0,1,2])assert(Math.min(hands(0)[1][d],hands(5)[1][d])>Math.max(hands(0)[0][d],hands(5)[0][d]),'grip must overlap')
s.watch=1;s.watching=true;s.people[4]=[21,-3.98];s.people[5]=[22.18,-3.37];s.people[0]=[22.73,-3.74]
update();assert(hands(4)[0][1]>1)
let n=0,j=0;rootNode.traverseVisible(o=>{if(!o.geometry)return;let g=o.geometry;
 n+=(g.index?.array.length||g.attributes.position.count)/3;j++;
 for(const a of Object.values(g.attributes))assert.equal(a.array.some(el=>!Number.isFinite(el)),false,o.name)
})
assert(n>0&&j>0)
s.hidePeople=true;update();for(const a of cast)assert.equal(rootNode.getObjectByName(a).visible,false)
console.log('Hand contacts and cast visibility OK')
// A clear landing polygon alone cannot prove line of sight to the empty seat.
for(const draw of [...builders,sync])draw(across,0);
world.updateMatrixWorld(true);rootNode.updateMatrixWorld(true);
const eye=k.eyes[5].eyes.getWorldPosition(new T.Vector3());
const delta=new T.Vector3(way.stool[0],.458,way.stool[1]+.055).sub(eye);
const ray=new T.Raycaster(eye,delta.clone().normalize(),.26,delta.length()+.03);
const solids=[];
for(const group of [world,rootNode])group.traverseVisible(o=>{
 if(!o.isMesh||!o.material.visible||o.material.transparent)return;
 for(let g=o;g;g=g.parent)if(g.name===cast[5])return;
 solids.push(o);
});
const first=ray.intersectObjects(solids,false)[0];
assert(first,'missing seat');
let owner=first.object;
while(owner&&owner.name!=='置换凳')owner=owner.parent;
assert(owner,'line of sight blocked at '+first.point.toArray());
console.log('Visible swap seat',first.distance.toFixed(3),'m')

// The body radius test cannot detect stretching to reach the bench.
let maxReach=0,limit=0;
k.measureArm=(i,right,d,l)=>{
 if(i!==0)return;
 maxReach=Math.max(maxReach,d);limit=l;
 assert(d<=l,'bench movement overextends the sleeve '+d+' > '+l)
};
s=seating;s.pose=0;
for(let n=0;n<=69;n++){s.actionTime=n/60;update()}
console.log('Bench reach',maxReach.toFixed(3),'m of',limit.toFixed(3),'m');
delete k.measureArm;
const display=props(k);
function review(time){
 display(s,time);sync(s,time);rootNode.updateMatrixWorld(true)
}
s=watching;
const buyer=rootNode.getObjectByName('买鱼客');
for(const time of [60.75,61.44,62.18,91.74,124.65,125.31,125.95,126.53]){
 s.watch=s.actionTime=time;review(time);
 assert(buyer.visible&&k.purchase);
 const item=new T.Box3().setFromObject(k.purchase,true);
 for(const side of k.purchase.name==='秤铺 · 藤篮'?['左掌','右掌']:['右掌']){
  const hand=new T.Box3().setFromObject(rootNode.getObjectByName('买鱼客·'+side),true);
  assert(hand.intersectsBox(item),'no grip on '+k.purchase.name+' at '+time)
 }
 const carried=k.purchase,pose=carried.getWorldPosition(new T.Vector3());
 s.hidePeople=true;review(time);assert(!buyer.visible&&!k.purchase);
 const visible=new Set();rootNode.traverseVisible(o=>visible.add(o));
 assert.equal(visible.has(carried),time===60.75,'fish returned to pan at '+time);
 s.hidePeople=false;review(time);
 assert(k.purchase===carried&&carried.getWorldPosition(new T.Vector3()).distanceTo(pose)<1e-7);
 s.hidePeople=false;
}
for(const time of [60,61.5,64,120,172]){
 s.watch=time;review(time);
 const high=new T.Box3().setFromObject(k.eyes[5].who,true).max.y;
 assert([64,120].includes(time)?high<1.60:high>1.76,'wrong seated pose at '+time)
}
// The wrist origin sits inside the cuff. Cast to the palm and to the
// moving distal segment of the little finger, at three separate instants.
s=returning;s.pose=5;
const palm=rootNode.getObjectByName('纪衡·右掌');
const pinky=rootNode.getObjectByName('纪衡·右小指');
let initial;
for(const t of [1.73,2.5,2.82]){
 s.actionTime=t;review(t);
 const minY=new T.Box3().setFromObject(palm,true).min.y;
 assert(minY>=.896&&minY<=.908,'palm and 90 cm counter '+minY);
 const target=palm.localToWorld(new T.Vector3(0,.024,0));
 if(!initial)initial=target.clone();
 else assert(Math.abs(target.x-initial.x-.047)<.001);
 const tip=new T.Vector3(),point=new T.Vector3(),a=pinky.geometry.attributes.position;
 for(let j=a.count-8;j<a.count;j++)tip.add(point.fromBufferAttribute(a,j));
 pinky.localToWorld(tip.multiplyScalar(1/8));
 const eye=k.eyes[0].eyes.getWorldPosition(new T.Vector3());
 const solid=[];
 rootNode.traverseVisible(o=>{
  if(!o.isMesh||o.material.transparent||!o.material.visible)return;
  for(let a=o;a;a=a.parent)if(a===k.eyes[0].who)return;
  solid.push(o)
 });
 for(const [q,object] of [[target,palm],[tip,pinky]]){
  const direction=q.clone().sub(eye);
  const aim=new T.Raycaster(eye,direction.clone().normalize(),.14,direction.length()+.002);
  const hit=aim.intersectObjects(solid,false)[0];
  let part=hit?.object;
  while(part&&part!==object)part=part.parent;
  assert(part,object.name+' sightline blocked by '+hit?.object?.name+' at '+hit?.point?.toArray());
 }
}
console.log('Buyer, seating and pawn-counter contacts OK')
}
// G7. In an overlap of two triangles projected onto the support plane,
// the signed height difference is linear. Its extrema occur at an included
// vertex (test both ways) or an intersection of the projected edges.
{
 const table=new T.Group(),kitTable=kit(table),sync=props(kitTable),state=startState();
 sync(state,0);table.updateMatrixWorld(true);
 const named=name=>{const o=table.getObjectByName(name);assert(o,name);return o};
 const bounds=o=>new T.Box3().setFromObject(o,true);
 function triangles(node){
  const list=[];
  node.traverseVisible(o=>{
   if(!o.isMesh||o.material.transparent)return;
   const p=o.geometry.attributes.position,ix=o.geometry.index;
   const v=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
   for(let j=0;j<(ix?.count||p.count);j+=3){
    const tri=[j,j+1,j+2].map(i=>v[ix?ix.getX(i):i]);
    list.push({tri,box:new T.Box3().setFromPoints(tri)})
   }
  });
  return list
 }
 const det=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 function over(p,[a,b,c],sign){
  const area=det(a,b,c);if(Math.abs(area)<1e-15)return Infinity;
  const u=det(a,p,c)/area,w=det(a,b,p)/area;
  if(u< -1e-9||w< -1e-9||u+w>1+1e-9)return Infinity;
  return sign*(p.y-a.y-u*(b.y-a.y)-w*(c.y-a.y))
 }
 function edge(a,b,c,d){
  const denominator=det(a,b,d)-det(a,b,c);
  if(Math.abs(denominator)<1e-15)return Infinity;
  const u=det(c,d,a)/denominator,w=-det(a,b,c)/denominator;
  if(Math.min(u,w)< -1e-9||Math.max(u,w)>1+1e-9)return Infinity;
  return a.y+u*(b.y-a.y)-c.y-w*(d.y-c.y)
 }
 function clearance(top,base){
  const high=triangles(top),low=triangles(base);
  let gap=Infinity;
  for(const {tri:a,box:u} of high)for(const {tri:b,box:l} of low){
   if(u.min.x>l.max.x||u.max.x<l.min.x||u.min.z>l.max.z||u.max.z<l.min.z||u.min.y-l.max.y>gap)continue;
   for(let i=0;i<3;i++){
    gap=Math.min(gap,over(a[i],b,1),over(b[i],a,-1));
    for(let j=0;j<3;j++)gap=Math.min(gap,edge(a[i],a[(i+1)%3],b[j],b[(j+1)%3]))
   }
  }
  return gap
 }
 const gap=clearance(named('茶席 · 叠碗'),named('茶席 · 底碗'));
 console.log('Nested bowls signed clearance (mm)',gap*1000);
 assert(Math.abs(gap)<1e-7,'bowl gap or penetration '+gap);
 const pages=named('茶席 · 旧物单').children.filter(o=>o.isMesh&&!o.material.isMeshBasicMaterial);
 assert.equal(pages.length,4);
 const sheet=pages[3].geometry.attributes.position;
 assert.equal(sheet.count,2*15*10);
 for(let j=0;j<sheet.count/2;j++){
  const thickness=sheet.getZ(j)-sheet.getZ(j+sheet.count/2);
  assert(Math.abs(thickness-.00037)<1e-8,'top sheet is coplanar or delaminated')
 }
 assert(Math.abs(bounds(pages[0]).min.y-.777)<1e-7);
 for(let i=1;i<4;i++)assert(Math.abs(clearance(pages[i],pages[i-1]))<1e-7,'inventory sheet '+i);
 const sticks=named('补梦 · 竹筷');
 for(const o of sticks.children){
  const m=bounds(o);
  assert(Math.abs(m.min.y-.926)<1e-7);
  for(const x of [m.min.x,m.max.x])for(const z of [m.min.z,m.max.z])
   assert(Math.hypot(x-14,z+4.824)<.271,'chopstick crosses tray rim')
 }
 const jars=[];
 for(let i=0;i<6;i++){
  const jar=named('补梦罐 '+i),body=jar.children.find(o=>o.geometry?.type==='LatheGeometry');
  const b=bounds(body);
  assert(Math.abs(b.min.y-.908)<1e-7&&b.max.z< -4.437&&b.min.x>12.244,'unsupported dream jar '+i);
  for(const other of jars)assert(!b.intersectsBox(other),'overlapping jars '+i);
  jars.push(b)
 }
 state.steam=true;state.action='steam';state.actionTime=1;sync(state,1);
 assert(!sticks.visible&&kitTable.bite.visible);
 state.hidePeople=true;sync(state,1);assert(!sticks.visible&&!kitTable.bite.visible);
 assert(!named('补梦 · 饭粒').castShadow);
 console.log('Paper layering, tray, chopsticks and six dream jars supported')
}
