// Walk and guided tours share these exact support surfaces, with no position warps at doors.
// References use +Y towards the exit and +Z up. Here x=X, y=Z, z=16.5-Y.
import {crossing,glance} from './passage.js';
export const side={garden:-1,museum:1,court:0};
export const world=(id,[x,y,z])=>side[id]?[side[id]*(11-z),y,side[id]*x]:[x,y,z];
export const local=(id,[x,y,z])=>side[id]?[side[id]*z,y,11-side[id]*x]:[x,y,z];
export const sector=x=>x>11?'museum':x< -11?'garden':'court';
export function support(rooms,x,y,z,doors){
 const id=sector(x),[a,b,c]=local(id,[x,y,z]),d=Math.abs(x)-11;
 if(d>-.65&&d<2.65){
  const key=x<0?'garden':'museum';
  if(doors&&doors[key]<.997)return null;
  if(Math.abs(z)>1.38)return null;
 }
 const h=rooms[id].ground(a,c,b);
 return Number.isFinite(h)&&Math.abs(h-y)<=.205?h:null;
}
export function travel(rooms,pos,dx,dz,doors,slide=true){
 let [x,y,z]=pos;const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.043));
 function move(a,b){const h=support(rooms,x+a,y,z+b,doors);if(h==null)return false;x+=a;z+=b;y=h;return true}
 for(let j=0;j<n;j++)if(!move(dx/n,dz/n)){
  if(!slide)return null;
  if(dx)move(dx/n,0);if(dz)move(0,dz/n)
 }
 return [x,y,z]
}
export function tours(rooms){
 const get=id=>rooms[id].paths.map(path=>path.points.map(p=>world(id,p)));
 const [depart,left,right,horn]=get('court'),[bridge,east,west,bank]=get('garden'),[down,loop]=get('museum');
 const raw=[
  ['休息区 · 绕桌至出发门',depart],
  ['左门 · 仙树、六角亭与环廊',[...left,...bridge,...east,...west,...bridge.slice().reverse(),...left.slice().reverse()]],
  ['右门 · 下行至沉没展厅',[...right,...down]],
  ['花园 · 两翼沿池环行',bank],
  ['博物馆 · 西廊与无人剧场',loop],
  ['休息区 · 绕骰台至留声机',horn],
  ['两门连走 · 白鹿与天文钟',crossing({world,left,right,bridge})]
 ];
 return raw.map(([name,pts],id)=>{
  const points=[pts[0]],dist=[0];
  for(const p of pts.slice(1)){
   const [x,y,z]=points.at(-1),length=Math.hypot(p[0]-x,p[2]-z);
   if(length<.001)continue;
   const n=Math.ceil(length/.045);
   for(let i=1;i<=n;i++){
    const a=x+(p[0]-x)*i/n,c=z+(p[2]-z)*i/n;
    const b=support(rooms,a,points.at(-1)[1],c);
    if(b==null)throw Error(name+' · 地面不连续 '+[a,c].map(k=>k.toFixed(2)));
    points.push([a,b,c]);dist.push(dist.at(-1)+length/n)
   }
  }
  function at(s){
   if(s<=0)return points[0].slice();if(s>=dist.at(-1))return points.at(-1).slice();
   let lo=0,hi=dist.length-1;
   while(hi-lo>1){const j=(lo+hi)>>1;if(dist[j]<s)lo=j;else hi=j}
   const t=(s-dist[lo])/(dist[hi]-dist[lo]);
   return points[lo].map((a,j)=>a+(points[hi][j]-a)*t)
  }
  // The tip of the clock-hall loop is a camera cue, not a change of floor.
  const turn=id===6?dist[points.reduce((m,q,i)=>q[0]>points[m][0]?i:m,0)]:null;
  // Integrate the piecewise linear ground once. The lens bridges a step,
  // while collision and foot contacts still follow the exact tread height.
  const size=dist.length,area=new Float64Array(size);
  for(let j=1;j<size;j++)area[j]=area[j-1]+.5*(points[j][1]+points[j-1][1])*(dist[j]-dist[j-1]);
  function integral(s){
   if(s<=0)return s*points[0][1];
   if(s>=dist.at(-1))return area[size-1]+(s-dist.at(-1))*points.at(-1)[1];
   let lo=0,hi=size-1;
   while(hi-lo>1){const j=(lo+hi)>>1;if(dist[j]<s)lo=j;else hi=j}
   const h=s-dist[lo],rise=points[hi][1]-points[lo][1];
   return area[lo]+h*(points[lo][1]+.5*h*rise/(dist[hi]-dist[lo]))
  }
  const level=s=>(integral(s+.34)-integral(s-.34))/.68;
  return {id,name,length:dist.at(-1),at,level,points,dist,turn,waypoints:pts};
 })
}
export function audit(rooms,paths){
 const rows=[];
 for(const pull of [0,.5,1]){
  rooms.court.seats(pull);
  for(const path of paths)for(const dir of [1,-1]){
   const pts=dir===1?path.points:[...path.points].reverse();let cur=pts[0],rise=0,stairs=0;
   for(const p of pts.slice(1)){
    const v=travel(rooms,cur,p[0]-cur[0],p[2]-cur[2],{garden:1,museum:1},false);
    if(!v||Math.abs(v[1]-p[1])>.17)throw Error('不可达 '+path.name+' '+p.join(','));
    const dy=Math.abs(v[1]-cur[1]);rise=Math.max(rise,dy);if(dy>.01)stairs++;cur=v;
   }
   rows.push({id:path.id,dir,pull,samples:pts.length,metres:+path.length.toFixed(2),maxStep:+rise.toFixed(3),stairs});
  }
 }
 rooms.court.seats(0);
 for(const sign of [-1,1]){
  for(const f of [0,.5,.97])if(travel(rooms,[sign*9,0,0],sign*5,0,{garden:f,museum:f},false))throw Error('门未开足就通过');
  if(!travel(rooms,[sign*9,0,0],sign*5,0,{garden:1,museum:1},false))throw Error('门槛不通');
 }
 return rows
}

const clamp=(v,a,b)=>Math.min(Math.max(v,a),b),smooth=x=>x*x*(3-2*x);
export function framing(path,metres,dir,feet=path.at(metres)){
 const a=path.at(metres-dir*.95),b=path.at(metres+dir*2.02);
 const y=1.63+path.level(metres);
 const x=b[0]-a[0],z=b[2]-a[2],d=Math.hypot(x,z)||1;
 // Let the gaze rise before arriving, then settle before passing under the clock.
 // No camera angle depends on a zone label or on the edge of one riser.
 const ramp=(a,b,v)=>smooth(clamp((v-a)/(b-a),0,1));
 const clock=ramp(13.7,21,feet[0])*(1-ramp(31,38,feet[0]))*ramp(-1.3,-.1,feet[1])*ramp(0,.86,x/d);
 const jade=ramp(14,17,-feet[0])*(1-ramp(19,22,-feet[0]));
 const lift=-.065+.275*clock+.165*jade;
 const slope=path.level(metres+dir*2.02)-path.level(metres-dir*.95);
 let yaw=Math.atan2(x,-z),tilt=Math.atan2(.65*slope+d*lift,d);
 if(path.id===6){
  const frame=glance(feet,x*feet[0]>0);
  if(feet[0]>18.7){
   // Turn across the clock face at a bounded rate, even when backing out.
   const weight=smooth(clamp((feet[0]-18.7)/4.35,0,1));
   const t=smooth(clamp(((metres-path.turn)*dir+1.4)/5.2,0,1));
   const aim=Math.atan2(39.05-feet[0],feet[2]);
   const delta=aim+(Math.PI*.5+dir*Math.PI-aim)*t-yaw;
   yaw+=weight*Math.atan2(Math.sin(delta),Math.cos(delta));
   const up=Math.atan2(8.62-y,39.05-feet[0]);
   tilt+=weight*(up*(1-t)-.065*t-tilt);
  }
  if(frame){
   const [[u,h,v],weight]=frame;
   const delta=Math.atan2(u-feet[0],feet[2]-v)-yaw;
   yaw+=weight*Math.atan2(Math.sin(delta),Math.cos(delta));
   tilt+=(Math.atan2(h-y,Math.hypot(u-feet[0],v-feet[2]))-tilt)*weight;
  }
 }
 return {yaw,tilt,y}
}
function rotationBetween(a,b){
 const d=Math.sin(a.tilt)*Math.sin(b.tilt)+Math.cos(a.tilt)*Math.cos(b.tilt)*Math.cos(a.yaw-b.yaw);
 return Math.acos(clamp(d,-1,1))*180/Math.PI
}
// A missed frame or 4× replay can span many tread samples. Spend fewer
// metres on tight turns rather than snapping the view to the new heading.
export function guidedStep(path,s,to,dir){
 if(Math.abs(to-s)<=.08)return to;
 const before=framing(path,s,dir);
 for(let i=0;i<7;i++){
  const angle=rotationBetween(before,framing(path,to,dir));
  if(angle<=6)break;
  to=s+(to-s)*clamp(5.8/angle,.15,.64);
 }
 return to
}
// Compare unit directions, including turns across ±π. The test runs only on demand.
export function verifyView(paths){
 let samples=0,peak=0,lift=0,maxFrame=0;
 for(const path of paths)for(const dir of [1,-1]){
  const n=Math.ceil(path.length/.04);
  let last;
  for(let i=0;i<=n;i++){
   const s=dir===1?Math.min(i*.04,path.length):Math.max(path.length-i*.04,0);
   const v=framing(path,s,dir);
   if(last){
    const angle=rotationBetween(v,last);
    const step=Math.abs(v.y-last.y);
    if(!(angle<3 && step<.031))throw Error(path.name+' · 视线突变 '+s.toFixed(2)+' m / '+dir+' / '+angle.toFixed(3)+'° / '+step.toFixed(3)+' m');
    peak=Math.max(peak,angle);lift=Math.max(lift,step);samples++;
   }
   last=v;
  }
  let at=dir>0?0:path.length;
  // Simulate the largest possible advance allowed by the real-time clock.
  while(dir>0?at<path.length:at>0){
   const next=guidedStep(path,at,clamp(at+dir*1.221,0,path.length),dir);
   const jump=rotationBetween(framing(path,at,dir),framing(path,next,dir));
   if(!(jump<=6 && (next-at)*dir>0))throw Error(path.name+' · 快进视线异常 '+at+' m');
   maxFrame=Math.max(maxFrame,jump);at=next
  }
 }
 return {samples,peak:+peak.toFixed(3),lift:+lift.toFixed(4),maxFrame:+maxFrame.toFixed(3)}
}
