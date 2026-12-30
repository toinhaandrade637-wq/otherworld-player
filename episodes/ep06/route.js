// Floor plan in metres. Face the northern shops towards -Z. Decks share Y=0.
export const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v);
export const chairs=[5.22,5.96,8.18];
export const way={
  dock:[0,-1.75],book:[0,-3.97],table:[7,-3.82],dream:[14,-3.95],
  repair:[14,5.21],map:[21,5.21],pier:[18.7,-.51],basket:[3.62,-.61],ladder:[4.7,-.61],
  bridge:[21,2.28],swap:[23.84,4.53],stool:[27.6,-.65],pawn:[28,-3.96],
  scale:[21,-3.98],see:[22.18,-3.37],sit:[22.14,-3.89],support:[22.89,-3.87],
  counter:[21.62,-3.96],pane:[0,3.79],outer:[0,2.61],pass:[1.4,2.61],exit:[2.51,2.61],
  cabin:[-2.5,4.13],gate:[-2.5,1.35],bench:[1.22,4.55],
  left:[5.22,-2.88],mid:[5.96,-2.88],right:[8.18,-2.88],ice:[14,-2.45],
  return:[1.2,-3.89],sign:[-.95,-3.94],promise:[6.87,-3.45],wait:[-1.8,-2.41],
  window:[-.45,2.59],mirror:[2.56,-2.42],chair:[23.15,4.6],fold:[21.35,-2.5]
};
export const launch=[[-2,-1.15],[-1.1,-1.15],[-.2,-1.15],[.7,-1.15],[1.6,-1.15],[2.5,-1.15]];
export const gates=[-2.5,0,2.5];
export function seat(s){return s.swap?way.swap:way.stool}
export function legal(x,z,s={},ignore=-1){
 let a=Math.abs(x);
 if(z<=-.31){if(z< -4.09||x< -5.62||x>33.6)return false;
  if(x>4.6&&x<8.78&&z< -2.91)for(let i=0;i<3;i++){
   if(Math.abs(chairs[i]-x)<.53&&Math.abs(z+(i<s.chairs?4.12:3.48))<.53)return false
  }
 }else if(z<2-.001&&a<3.3){
   const i=gates.findIndex(u=>Math.abs(u-x)<=.33);
   if(i<0||((s.closed||s.gate>i)&&Math.abs(z-1)<.5))return false
 }else if(a<=3.03&&z<=5.06){
   if(z<2.34&&gates.every(u=>Math.abs(u-x)>.33))return false;
   if(s.promise===3 ? (x>.27&&x<1.93&&z>4.63) : (x>-.78&&x<.88&&z>4.71))return false;
   if(z>2.83&&z<3.59&&a<2.16)return false;
   if(z>3.6&&z<4.03&&a>1.75&&a<2.14)return false;
 }else if(z<4.34){if(Math.min(Math.abs(x-14),Math.abs(x-21))>.55)return false}
 else if(x<10.92||x>24.08||z>5.36)return false;
 if(!s.hideSeat && dist([x,z],seat(s))<.55)return false;
 if(!(s.seated&&ignore===5)&&dist([x,z],s.seated?way.see:[22.18,-4.06])<.51)return false;
 if(s.people)for(let i=0;i<s.people.length;i++)if(i!==ignore&&dist([x,z],s.people[i])<.60)return false;
 return true
}
export function clear(a,b,s,actor){
 const n=Math.max(1,Math.ceil(dist(a,b)/.009));
 for(let j=0;j<=n;j++)if(!legal(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,s,actor))return false;
 return true
}
// A* on the actual supported surface. Diagonal corners and the final smoothed segments
// use the same sweep test as manual WASD movement. There is no teleport fallback.
export function route(a,b,s={},actor=-1){
 if(!legal(...a,s,actor)||!legal(...b,s,actor))return null;
 if(clear(a,b,s,actor))return [a,b];
 const open=[],best=new Map(),step=.20;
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
