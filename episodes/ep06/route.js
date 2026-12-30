// Floor plan in metres. Face the northern shops towards -Z. Decks share Y=0.
export const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v);
export const chairs=[5.22,5.96,8.18];
export const way={
  dock:[0,-1.75],book:[0,-3.97],greet:[0,-3.06],table:[7,-3.82],dream:[14,-3.95],
  repair:[14,5.21],map:[21,5.21],pier:[18.7,-.55],basket:[3.62,-1.0],ladder:[4.7,-.61],
  bridge:[21,2.28],swap:[23.84,4.53],stool:[27.6,-.65],pawn:[28,-3.96],
  scale:[21,-3.98],see:[22.18,-3.37],support:[22.73,-3.74],
  drain:[20.12,-3.03],witness:[28.87,-3.81],counter:[21.62,-3.96],pane:[0,3.79],outer:[0,2.61],approach:[-2.5,-.65],west:[-2.5,2.61],pass:[2.12,2.61],exit:[2.51,2.61],
  cabin:[-2.5,4.13],gate:[-2.5,1.35],bench:[.96,4.55],
  left:[5.22,-2.88],mid:[5.96,-2.88],right:[8.18,-2.88],ice:[14,-2.45],
  return:[1.2,-3.89],sign:[-.95,-3.94],promise:[6.87,-3.45],wait:[-1.8,-2.41],
  window:[-.45,2.59],mirror:[2.56,-2.42],chair:[23.15,4.6],fold:[21.35,-2.5]
};
export const launch=[[-2,-1.15],[-1.1,-1.15],[-.2,-1.15],[.7,-1.15],[1.6,-1.15],[2.5,-1.15]];
export const gates=[-2.5,0,2.5];
export function seat(s){return s.swap?way.swap:way.stool}
// A 30 cm actor radius is already deducted from the edges of the allowed
// walk strips. Keep the hull, shutter and chair envelopes in model units.
export const banks=[14,21];
export const basketHome=[3.62,-.39];
export function basketPosition(s){
 if(s.loan!==2||!s.people)return basketHome;
 const [x,z]=s.people[1];
 if(dist([x,z],way.pier)<.01&&s.moving!==1)return [19.24,-.55];
 const yaw=s.yaw?.[1]||0;
 return [x+Math.sin(yaw)*.43,z+Math.cos(yaw)*.43]
}
// Locked watch sequence. No free movement until the handover is over.
// Walk in from the west, then back away with the catch in hand. The last
// customer carries the shallow wicker insert, leaving the brass pan behind.
// Sales have their own clock. Pausing the hourglass cannot return a fish,
// move a buyer back to their starting mark or replay a completed purchase.
const deliveries=[[2,60.75],[0,91],[1,124.6]];
export function tradeClock(s,dt=0){
 let elapsed=s.tradeTime||0;
 for(const [,start] of deliveries){
  if(elapsed>=start-3.34&&elapsed<start+4.45){
   elapsed=Math.min(elapsed+dt,start+4.45);break
  }
 }
 return Math.max(elapsed,s.watch||0)
}
export function soldCount(s){
 const t=tradeClock(s);
 let count=0;
 for(const [,start] of deliveries)if(t>start)count++;
 return Math.max(count,s.sold||0)
}
// Rendering a customer and transferring ownership are independent.
export function fishSale(s){
 if(s.hidePeople)return null;
 const elapsed=tradeClock(s);
 if(!elapsed)return null;
 const ramp=x=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u)};
 for(const [item,start] of deliveries){
  const t=elapsed-start;
  if(t< -3.34||elapsed>=start+4.45)continue;
  const last=item===1,enter=1-ramp((t+3.34)/2.64),exit=ramp((t-1.3)/3.15);
  const position=[(last?20.37:20.24)-2.72*(enter+exit),-4.02+.96*enter+1.27*exit];
  const stride=2.88*(1-enter)+3.003*exit,turn=ramp((t-1.29)/1.26);
  return {item,last,t,position,stride,angle:Math.PI-1.24*enter+1.93*turn,
    reach:ramp((t+.57)/.57),lift:ramp(t/.45),carry:ramp((t-.29)/.87),
    gait:Math.min(1,6*(enter*(1-enter)+exit*(1-exit)))}
 }
 return null
}
export function scaleSeat(s){
 const market=tradeClock(s);
 const f=Math.max(0,Math.min(1,(market-54)/6));
 const end=Math.max(0,Math.min(1,(market-178)/2));
 return [21.62+.56*f+.54*end,-3.67+.3*f+.37*end]
}
const fraction=(s,id,seconds)=>{
 if(s.action!==id)return 1;
 const t=Math.min(1,Math.max(0,(s.actionTime||0)/seconds));return t*t*(3-2*t)
};
export const chairZ=(s,i)=>-3.48-.64*(i===s.chairs-1?fraction(s,'chair',.85):i<s.chairs?1:0);
export function benchCenter(s){
 const f=s.promise===3?fraction(s,'bench',1.1):0;
 return [.05+1.05*f,5.17-.08*f]
}
function touchesStool(x,z,p){
 // A round body clears a diagonal corner sooner than either straight edge.
 const dx=Math.abs(x-p[0]),dz=Math.abs(z-p[1]);
 return dx<.515&&dz<.485&&Math.max(0,dx-.215)**2+Math.max(0,dz-.185)**2<.30**2
}
function furniture(x,z,s,ignore){
 // Match the original 46 cm chair seats and projecting back rails.
 if(x>4.6&&x<8.78&&z< -2.91)for(let i=0;i<3;i++){
  if(Math.abs(chairs[i]-x)<.532&&Math.abs(z-chairZ(s,i))<.52)return false
 }
 // The two stools have independent duties. A seated actor is allowed to
 // occupy his own stool, including the instant he rises from it.
 if(!s.hideSeat&&touchesStool(x,z,seat(s)))return false;
 if(x>21&&x<23.3){
  const p=scaleSeat(s);
  if(!(ignore===5&&tradeClock(s)>=54&&tradeClock(s)<180)&&touchesStool(x,z,p))return false
 }
 if(s.loan!==2){
  if(x>3&&x<4.3&&Math.hypot(x-basketHome[0],z-basketHome[1])<.57)return false
 }else if(ignore!==1&&s.people&&Math.abs(x-s.people[1][0])<1.12){
  const [u,v]=basketPosition(s);
  if(Math.hypot(x-u,z-v)<.57)return false
 }
 return true
}
export function legal(x,z,s={},ignore=-1){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 const a=Math.abs(x);
 if(z<=-.31){
  if(z< -4.09||x< -5.56||x>33.6)return false;
 }else if(z<2.34&&a<3.3){
  const i=gates.findIndex(u=>Math.abs(u-x)<=.33);
  if(i<0||((s.closed||s.gate>i)&&Math.abs(z-1)<.5))return false
 }else if(a<=3.03&&z<=5.06){
  const [bx,bz]=benchCenter(s);
  if(Math.abs(x-bx)<.822&&z>bz-.456)return false;
  if(z>2.83&&z<3.60&&a<2.08)return false;
 }else if(z<4.34){
  if(Math.min(Math.abs(x-14),Math.abs(x-21))>.55)return false
 }else if(x<10.92||x>24.08||z>5.36)return false;
 if(!furniture(x,z,s,ignore))return false;
 if(s.people)for(let i=0;i<s.people.length;i++)if(i!==ignore&&dist([x,z],s.people[i])<.60)return false;
 return true
}
export function clear(a,b,s,actor){
 const d=dist(a,b),n=Math.max(1,Math.ceil(d/.009));
 const carrying=s?.loan===2&&actor===1&&d>1e-7;
 const dx=b[0]-a[0],dz=b[1]-a[1];
 for(let j=0;j<=n;j++){
  const x=a[0]+dx*j/n,z=a[1]+dz*j/n;
  if(!legal(x,z,s,actor))return false;
  // Keep room for the 54 cm wide basket ahead of the carrier's body.
  if(carrying&&!legal(x+dx*.43/d,z+dz*.43/d,s,actor))return false
 }
 return true
}
// A* on the actual supported surface. Diagonal corners and the final smoothed segments
// use the same sweep test as manual WASD movement. There is no teleport fallback.
export function route(a,b,s={},actor=-1){
 // 06-12. The shortest path via the east gangway would never pass the
 // central pane. Enter by the western gangway, then cross the entire window
 // before turning back. Resuming a stopped walk must not rewind the walk.
 if(actor===0&&s.inside&&!s.boarded&&dist(b,way.west)<.001){
  const approach=a[1]>way.approach[1]&&Math.abs(a[0]-way.approach[0])<=.33?[a]:
     findPath(a,way.approach,s,actor);
  if(!approach||!clear(approach.at(-1),way.west,s,actor)||!clear(way.west,b,s,actor))return null;
  return [...approach,way.west]
 }
 return findPath(a,b,s,actor)
}
function findPath(a,b,s,actor){
 if(!legal(...a,s,actor)||!legal(...b,s,actor))return null;
 if(clear(a,b,s,actor))return [a,b];
 // A pause can shift the origin of the lattice. On the cartographer's
 // boat, the edge and the waiting actor leave a 16 cm band for the next
 // actor's centre. Retry at 10 cm without shrinking anyone's clearance.
 return search(a,b,s,actor,.20)||search(a,b,s,actor,.10)
}
function search(a,b,s,actor,step){
 const open=[],best=new Map();
 function push(q){
  let i=open.length;open.push(q);
  while(i){let j=(i-1)>>1;if(open[j].f<=q.f)break;open[i]=open[j];i=j}open[i]=q
 }
 function pop(){
  const r=open[0],q=open.pop();if(!open.length)return r;
  let i=0;
  while(2*i+1<open.length){let j=i*2+1;if(open[j+1]?.f<open[j].f)j++;if(open[j].f>=q.f)break;open[i]=open[j];i=j}
  open[i]=q;return r
 }
 const first={p:a,x:0,y:0,g:0,f:0};push(first);best.set(0,0);
 while(open.length){
  const q=pop();
  if(best.get(q.x+q.y*512)<q.g)continue;
  if(dist(q.p,b)<.4&&clear(q.p,b,s,actor)){
   let path=[b];for(let u=q;u;u=u.parent)path.push(u.p);
   path.reverse();let out=[a];
   for(let i=0;i<path.length-1;){
    let j=path.length-1;while(j>i+1&&!clear(path[i],path[j],s,actor))j--;
    out.push(path[j]);i=j;
   }
   return out;
  }
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   if(!dx&&!dy)continue;
   const x=q.x+dx,y=q.y+dy,g=q.g+step*(dx&&dy?Math.SQRT2:1),key=x+y*512;
   if(best.get(key)<=g)continue;
   const p=[a[0]+x*step,a[1]+y*step];
   if(!clear(q.p,p,s,actor))continue;
   best.set(key,g);push({x,y,parent:q,p,g,f:g+dist(p,b)*1.04});
  }
 }
 return null
}
export const tours=[
 ['依平面巡市 · 六景折返',['dock','book','table','dream','repair','map','scale','pawn','dock']],
 ['河心双舟 · 两桥环行',['dream','repair','map','scale','dream']],
 ['入舱再走窗外',['dock','cabin','pane','cabin','outer','exit','dock']],
 ['秤铺到记忆当铺',['scale','pawn','scale']],
 ['码头运筐 · 沿岸至接货斗',['basket','pier','basket']]
];

// Off the clock the six stand by their own stations, outside all ten
// directed tour paths. Revealing the cast must never relocate a visitor.
export const marks=[[-1.16,-3.54],[4.62,-.33],[12.1,-1.61],[15.37,4.53],[20.09,4.51],[26.77,-2.34]];
export const standAngles=[2.31,-1.37,2.45,-.84,.86,2.5];
export function placeVisitors(feet,sites=marks){
 const people=sites.map(p=>p.slice());
 if(!feet)return people;
 for(let i=0;i<people.length;i++){
  const [x,z]=people[i];
  if(dist(people[i],feet)>=.65)continue;
  let set=false;
  for(let n=0;n<3&&!set;n++)for(let k=0;k<16;k++){
   const a=Math.PI*k/8,step=.73+.24*n;
   const candidate=[x+step*Math.cos(a),z+step*Math.sin(a)];
   if(dist(candidate,feet)>.66&&clear(people[i],candidate,{people},i)){
    people[i]=candidate;set=true;break
   }
  }
 }
 return people
}
