// Free scouting uses the same gates as the cast. A camera can look
// across a gap, but it cannot provide footing on the disconnected side.
import {paths,nearest,height} from './layout.js?v=30'
import {allowed,footing} from './score.js?v=30'

const stops=[[-88,101],[-88,101],[-92,29],[-55,-27],[-88,101],[38,54],[50,26],[54,-26],[44,-52]]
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
 // The exposed summer landing faces west along the floating deck.
 // The lower path to the altar remains under water until drawdown.
 const flood=index===5&&pontoon&&!ford
 const [x,z]=flood?[32.24,51]:stops[index]
 return {index,x,z,y:height(x,z),az:index===5?(flood?-Math.PI/2:1.64):index===3?.64:0}
}

export function walkFloor(nx,nz,y,st){
 const deck=allowed('pontoon',st),log=allowed('log',st)
 if((nx+55)**2+(nz+35)**2<.86**2||(nx+51)**2+(nz+34)**2<.84**2)return
 if(!st.fallen&&(nx-50)**2+(nz-22.16)**2<2.25**2)return
 if(nx>48&&nx<52&&nz>-.98&&nz<20.98&&(!log||Math.abs(nx-50)>.82))return
 if(nx>14.04&&nx<31.96&&Math.abs(nz-51)<3&&(!deck||Math.abs(nz-51)>.78))return
 if(nz< -59.65&&(!st.open||Math.abs(nx-44)>1.6))return
 let best=Infinity,py
 for(const [key,line] of lanes){
  if(!allowed(key,st))continue
  const [d,h]=nearest(line,nx,nz)
  if(d<(widths[key]??1.74)&&d<best&&Math.abs(h-y)<.35){best=d;py=h}
 }
 if(py===undefined)return
 // Don't walk off the dry lip into the current, even if the centreline
 // towards the summer altar is within the nominal trail width.
 if(st.season===1&&!st.low&&nx>=8&&nz>=44&&nz<66&&footing(nx,nz,1,deck,false)<2.25)return
 return py
}
