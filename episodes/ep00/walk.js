// Walk and guided tours share these exact support surfaces, with no position warps at doors.
// References use +Y towards the exit and +Z up. Here x=X, y=Z, z=16.5-Y.
import {crossing} from './passage.js';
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
  return {id,name,length:dist.at(-1),at,points,dist,turn,waypoints:pts};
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
