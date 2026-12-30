// Free scouting uses the same gates as the cast. A camera can look
// across a gap, but it cannot provide footing on the disconnected side.
import {paths,nearest} from './layout.js'
import {allowed} from './score.js'
import {bodyHit,walkHeight} from './collision.js'
const stops=[[-88,101],[-88,101],[-92,29],[-55,-27],[-88,101],[38,54],[50,26],[54,-26],[44,-52]]
// Clearances are measured to the body centre, e.g. pontoon half width
// 1.04 m minus a 20 cm foot envelope and 6 cm of spare deck.
const widths={log:.82,pontoon:.78,ridge:.96,bypass:1,gate:1.34,tower:1.49}
const lanes=Object.entries(paths)
export function walkStart(id,st){
 const pontoon=allowed('pontoon',st),ford=allowed('ford',st)
 let index=id
 if(id===0||id===4)index=1
 if(index===8&&!allowed('tower',st))index=7
 if(index>=7&&!allowed('log',st))index=6
 if(index===6&&!ford)index=5
 if(index===5&&!ford&&!pontoon)index=1
 const flood=index===5&&pontoon&&!ford
 const [x,z]=flood?[32.24,51]:stops[index]
 return {index,x,z,y:walkHeight(x,z,st),az:index===5?(flood?-Math.PI/2:1.64):index===3?.64:0}
}
function surface(x,z,y,st){
 const deck=allowed('pontoon',st),log=allowed('log',st)
 if(x>48&&x<52&&z>-.98&&z<20.98&&(!log||Math.abs(x-50)>.82))return
 if(x>14.04&&x<31.96&&Math.abs(z-51)<3&&(!deck||Math.abs(z-51)>.78))return
 if(z< -59.65&&(!st.open||Math.abs(x-44)>1.6))return
 // Only the camp and dry west platform widen beyond the main paths.
 const pad=Math.hypot(x+88,z-101)<12.72||Math.hypot(x+55,z+32)<5.22
 if(!pad&&!lanes.some(([k,line])=>allowed(k,st)&&nearest(line,x,z)[0]<(widths[k]??1.74)))return
 const py=walkHeight(x,z,st)
 if(Math.abs(py-y)>.31)return
 if(st.season===1&&!st.low&&x>=8&&z>=44&&z<66&&py<2.25)return
 return py
}
export function walkFloor(x,z,y,st){
 const py=surface(x,z,y,st)
 if(py!==undefined&&!bodyHit(x,py,z,0,0,0,st))return py
}
// Each slice intersects all solid faces continuously. Bound the length
// only for the terrain and route mask. Keep the tangential displacement
// after contact and try the residual against the next face (corners).
export function walkSlide(x,z,y,dx,dz,st){
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.09))
 for(let i=0;i<count;i++){
  let a=dx/count,b=dz/count
  for(let j=0;j<3&&Math.hypot(a,b)>.00001;j++){
   let py=surface(x+a,z+b,y,st)
   if(py===undefined){
    const px=surface(x+a,z,y,st),pz=surface(x,z+b,y,st)
    if(px!==undefined&&(pz===undefined||Math.abs(a)>Math.abs(b))){b=0;py=px}
    else if(pz!==undefined){a=0;py=pz}
    else break
   }
   const hit=bodyHit(x,y,z,a,py-y,b,st)
   if(!hit){x+=a;z+=b;y=py;break}
   const f=Math.max(0,hit.t-.0005/Math.hypot(a,b))
   const stop=walkFloor(x+f*a,z+f*b,y,st)
   if(stop===undefined)break
   x+=f*a;z+=f*b;y=stop
   const proj=a*hit.nx+b*hit.nz
   if(proj>=0)break
   a=(a-proj*hit.nx)*(1-f);b=(b-proj*hit.nz)*(1-f)
  }
 }
 return {x,z,y}
}
