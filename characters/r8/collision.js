// Walkers and cameras share metre-space hard surfaces. No render or DOM
// dependency: the probes are usable in offline rehearsal and unit tests.
import {height,shelterFrame} from './layout.js'
import {footing,allowed} from './score.js'
export const eyeHeight=1.68
const {sin,cos,abs,min,max,sqrt,hypot}=Math
const solids=[]
// A vertical column or yawed box. Faces are expanded by each probe's
// footprint. Heights are absolute, not offsets from procedural terrain.
function box(x,z,lo,hi,w,d,angle=0,active=null){
 solids.push({x,z,lo,hi,u:w/2,v:d/2,s:sin(angle),c:cos(angle),span:hypot(w,d)/2,active})
}
function column(x,z,lo,hi,r,active=null){
 solids.push({x,z,lo,hi,r,span:r,active})
}
// F02. Model the shelter in its own frame. The open front, space below
// the hanging cloth and clearance below the rafters are not solid walls.
const hut=shelterFrame,cs=cos(hut.heading),sn=sin(hut.heading)
function shed(x,z,lo,hi,w,d){
 box(hut.x+cs*x+sn*z,hut.z-sn*x+cs*z,4+lo,4+hi,w,d,hut.heading)
}
for(const x of [-2.87,.26,2.87])for(const z of [-1.59,1.59]){
 shed(x,z,0,.31,.48,.48);shed(x,z,.31,z>0?2.55:3.36,.27,.27)
}
for(const s of [-1,1])shed(s*2.92,-.85,.15,2.18,.12,1.55)
shed(0,-1.6,0,3.37,5.9,.12)
shed(0,-1.23,1.55,1.94,5.32,.47)
shed(.45,-.61,.15,1.18,3.27,1.0)
shed(-2,.61,.15,.88,1.20,.59)
shed(2.36,1.98,0,2.76,.62,1.17)
shed(-2.16,2.27,0,.51,1.17,.93)
for(let j=-2;j<=2;j++){
 const z=.925*j,y=2.991-.261*z
 shed(0,z,y-.24,y+.23,6.82,.94)
}
column(-84.55,94.71,4,4.36,.98)
column(-84.55,94.71,4.32,5.49,.57)
for(const [x,z] of [[5.1,-4.8],[4.2,-8.07],[1.76,-6.19],[2.68,-4.98],[2.63,-7.64],[5.48,-6.86]])column(x-88,z+101,4,4.49,.284)
for(const x of [-97.57,-93.79])box(x,99.86,4,6.15,.38,.84)
box(-95.61,99.6,5.75,5.96,4.44,.11)
box(-95.24,99.64,4.5,5.9,.87,.18)
box(-96.76,99.64,5.18,5.9,.59,.18)
for(const [x,z,r] of [[-97.55,107.2,2.48],[-78.2,107.7,2.69],[-101,88,1.92],[-76,91,2.43],[-101.6,99,1.56],[-101.6,26,2.04],[-80.5,23,2.14],[-65,-25,1.93],[53,58,1.82],[38,43,1.58],[61,24,1.6],[41,-6,1.61],[64,-19,1.49]]){
 const h=height(x,z)
 column(x,z,h-.4,h+3,1.5*r)
 column(x,z,h+3,h+16,r)
}
// F04 and F05. Spring roots disappear only after the actual opening.
box(-87,26,3.9,6.34,1.04,4.52,0,st=>!st.roots)
column(-55,-34.22,8,9.85,1.20,st=>!st.roots)
for(const [x,y,z,s] of [[-55,8,-35,0],[44,1,56,1],[57,5,-30,2]]){
 const active=st=>st.season>=s
 column(x,z,y+.31,y+1.60,.53,active)
 for(let j=0;j<3;j++)column(x,z,y-.04,y+.082+.117*j,2.6-.36*j,active)
}
for(const s of [-1,1]){
 box(-43+7.43*s,-36,3.6,18.4,6.87,3.22)
 for(const q of [4.99,9.79])box(-43+q*s,-36,3.6,21.4,1.94,4.42)
 for(let j=0;j<7;j++)box(-43+s*(11.64+j*1.47),-36+(s>0?.22:-1.67)+s*.84*j,4,18.4-j*.78,1.83,2.68,s>0?-.49:.57)
}
box(-43,-36,15.56,19.05,8.1,3.65)
box(-43,-35.84,5.19,11.85,7.84,.77,0,'lift')
box(-51,-34.54,7.92,9.32,1.44,1.13)
box(-51,-34,8.34,9.76,1.404,.124)
box(-51,-33.94,8.90,9.20,.29,.24)
box(-50.61,-32.71,7.95,8.57,.27,2.48)
box(-51.74,-33.49,8.12,8.255,.29,.27,0,'step')
box(-48.8,-32.75,7.025,10.255,3.23,.96)
box(-48.8,-32.75,8.34,8.89,.84,2.14)
for(const x of [-46.16,-40.68])column(x,-31.74,4,8.72,.57)
// F07. Retire the workbench when the panels become a deck.
const jig=st=>st.season===1&&!st.floating
for(const x of [11.67,13.84])box(x,51.89,2.43,3.04,.65,2.04,0,jig)
box(9.399,51.503,2.43,3.01,2.04,.65,0,jig)
box(9.98,52.64,2.43,3.11,2.11,1.29,0,jig)
box(23,51,1.80,2.45,18,2.08,0,st=>st.floating&&st.drop===0)
// F08. The pre-fall bole and the post-fall log are different solids.
column(50,22.16,1.81,24,1.90,st=>!st.fallen)
box(50,10.1,.62,3.06,2.34,23.5,0,st=>st.fallen)
for(const x of [48.31,51.69])for(const z of [22.83,-2.6])column(x,z,2.48,3.76,.204,st=>st.tied)
// F10. 4 m wide, 6.08 m high clear aperture. The pocket walls and
// lintel persist even when both leaves have slid into the side piers.
for(const s of [-1,1]){
 box(44+s*3.89,-60.8,6.75,14.24,3.78,3.15)
 box(44+s*5.048,-66,6.75,14.24,1.57,11.49)
}
box(44,-60.22,7,13.08,4.02,.55,0,st=>!st.open)
box(44,-60.9,13.09,14.47,5.82,3.18)
box(44,-70.6,6.75,14.5,11.54,2.36)
box(44,-66,14.13,46.5,11.62,11.62)

// Enter/exit times of the entire displacement, not endpoint tests. For
// rounded objects solve the horizontal quadratic; for boards use slabs
// in the local frame. Intersect with the vertical overlap interval.
function cast(x,y,z,dx,dy,dz,st,r,bottom,top,focus=0){
 let first=null
 const ax=min(x,x+dx)-r,bx=max(x,x+dx)+r,az=min(z,z+dz)-r,bz=max(z,z+dz)+r
 for(const q of solids){
  if(q.x+q.span<ax||q.x-q.span>bx||q.z+q.span<az||q.z-q.span>bz)continue
  const lift=q.active==='lift'?3.65*(st.lift??Number(!!st.gate)):0
  if(q.active==='step'&&bottom>0)continue
  if(typeof q.active==='function'&&!q.active(st))continue
  const lo=q.lo+lift-top,hi=q.hi+lift-bottom
  if(max(y,y+dy)<lo||min(y,y+dy)>hi)continue
  let enter=-Infinity,exit=Infinity,nx=0,nz=0
  if(dy!==0){enter=((dy>0?lo:hi)-y)/dy;exit=((dy>0?hi:lo)-y)/dy}
  const a=x-q.x,b=z-q.z
  if(q.r){
   const k=dx*dx+dz*dz,f=a*dx+b*dz,g=a*a+b*b-(q.r+r)**2
   if(!k){if(g>0)continue}
   else{
    const det=f*f-k*g
    if(det<0)continue
    const u=(-f-sqrt(det))/k
    if(u>enter){enter=u;nx=(a+dx*u)/(q.r+r);nz=(b+dz*u)/(q.r+r)}
    exit=min(exit,(-f+sqrt(det))/k)
   }
  }else{
   const ox=q.c*a-q.s*b,oz=q.s*a+q.c*b,vx=q.c*dx-q.s*dz,vz=q.s*dx+q.c*dz
   if(abs(vx)<1e-10){if(abs(ox)>q.u+r)continue}
   else{
    const sign=vx>0?-1:1,u=(sign*(q.u+r)-ox)/vx
    if(u>enter){enter=u;nx=q.c*sign;nz=-q.s*sign}
    exit=min(exit,(-sign*(q.u+r)-ox)/vx)
   }
   if(abs(vz)<1e-10){if(abs(oz)>q.v+r)continue}
   else{
    const sign=vz>0?-1:1,u=(sign*(q.v+r)-oz)/vz
    if(u>enter){enter=u;nx=q.s*sign;nz=q.c*sign}
    exit=min(exit,(-sign*(q.v+r)-oz)/vz)
   }
   // A slab corner touches the circular footprint only inside its
   // quarter disc. Reject diagonal near misses and use the actual normal.
   if(exit>=0&&enter<=1&&enter<=exit){
    const t=max(0,enter),px=ox+t*vx,pz=oz+t*vz
    if(abs(px)>q.u&&abs(pz)>q.v){
     const cx=ox-Math.sign(px)*q.u,cz=oz-Math.sign(pz)*q.v
     const k=vx*vx+vz*vz,g=cx*cx+cz*cz-r*r,f=vx*cx+vz*cz
     if(!k){if(g>0)continue}
     else if((cx+vx*t)**2+(cz+vz*t)**2>r*r){
      const det=f*f-k*g
      if(det<0)continue
      enter=(-f-sqrt(det))/k
      if(enter<t)continue
      nx=(q.c*(cx+enter*vx)+q.s*(cz+enter*vz))/r
      nz=(q.c*(cz+enter*vz)-q.s*(cx+enter*vx))/r
     }
    }
   }
  }
  if(exit<0||enter>1||enter>exit)continue
  // The aim of a detail shot can sit inside the assembly or just behind
  // it. Ignore such a target only if the lens fully clears its far face.
  // This exception never applies to camera motion or to the tower door.
  if(focus&&exit<1&&(enter<0||enter<focus&&(
    q.x===-87&&q.z===26 || q.x===-51&&q.z===-34 ||
    q.x===50&&q.z===10.1)))continue
  if(!first||enter<first.t)first={t:max(0,enter),nx,nz}
 }
 return first
}
// Lower legs, shoulders, head. 17 cm step clearance allows the 11.7 cm
// plinth steps. Shoulders cannot pass through a beam high above the boots.
export function blockedReach(eye,ray,t,st){
 const end=Math.max(0,t-.025)
 return !!cast(eye.x,eye.y,eye.z,ray.x*end,ray.y*end,ray.z*end,st,0,0,0)
}
export function bodyHit(x,y,z,dx,dy,dz,st){
 let hit=null
 for(const [r,low,high] of [[.20,.17,.85],[.295,.85,1.56],[.16,1.56,1.83]]){
  const h=cast(x,y,z,dx,dy,dz,st,r,low,high)
  if(h&&(!hit||h.t<hit.t))hit=h
 }
 return hit
}
export function walkHeight(x,z,st,terrainOnly=false){
 let y=footing(x,z,st.season,!terrainOnly&&allowed('pontoon',st),!terrainOnly&&st.fallen,st.sag)
 if(abs(x+88)<13&&abs(z-101)<10){
  const a=x-hut.x,b=z-hut.z
  if(abs(cs*a-sn*b)<2.965&&abs(sn*a+cs*b-.05)<1.704)y=4.149

 }
 return y
}

const lensRadius=.18
function cameraSweep(start,end,st,sight){
 const d=end.clone().sub(start),len=d.length()
 if(len<.00001)return end.clone()
 const hit=cast(start.x,start.y,start.z,d.x,d.y,d.z,st,lensRadius,-lensRadius,lensRadius,sight?.90/len:0)
 let stop=hit?max(0,hit.t-.035/len):1
 // The terrain is piecewise linear on an 80 cm grid. Include support
 // decks, but allow a shot to target points inside a prop or the ground.
 const below=t=>start.y+t*d.y<walkHeight(start.x+t*d.x,start.z+t*d.z,st,true)+lensRadius
 let valid=!below(0)
 const n=max(1,Math.ceil(len*stop/.12))
 for(let i=1;i<=n;i++){
  const t=i*stop/n
  if(!below(t)){valid=true;continue}
  if(!valid)continue
  let a=(i-1)*stop/n,b=t
  for(let j=0;j<10;j++){const m=(a+b)/2;if(below(m))b=m;else a=m}
  stop=max(0,a-.012/len);break
 }
 return start.clone().addScaledVector(d,stop)
}
// Vectors supplied by callers are never mutated. A previous position is
// meaningful only for adjacent frames. Pass null across preset/season cuts.
export function safeCamera(eye,aim,st,prev=null){
 const candidate=cameraSweep(aim,eye,st,true)
 if(!prev)return candidate
 const next=cameraSweep(prev,candidate,st,false)
 // A target may jump across a wall during a cut. Reprojecting from
 // that target after a blocked move would teleport through the wall.
 if(next.distanceToSquared(candidate)<1e-12)return next
 const visible=cameraSweep(aim,next,st,true)
 return cameraSweep(prev,visible,st,false)
}
