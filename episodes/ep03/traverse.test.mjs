import assert from 'node:assert/strict'
import {traverse,eyeHeight} from './traverse.js'
import {allowed,footing,state} from './score.js'
import {paths,length} from './layout.js'
let samples=0
for(const [season,solo,metres] of [[0,false,161.9],[1,false,222.54],[1,true,320.24],[2,false,355.79],[3,false,394.36]]){
 const tour=traverse(season,solo),st=state(tour.time)
 assert.ok(Math.abs(tour.metres-metres)<.006)
 assert.deepEqual(tour.at(-50).eye,[-88,4+eyeHeight,101])
 assert.deepEqual(tour.at(metres+50),tour.at(tour.metres))
 const sections=new Set()
 let last
 for(let d=0;d<=tour.metres;d+=.15){
  const {eye,target,section}=tour.at(d)
  const [x,y,z]=eye
  assert.ok([...eye,...target].every(Number.isFinite))
  assert.ok(allowed(section,st))
  sections.add(section)
  assert.ok(Math.abs(y-footing(x,z,season,allowed('pontoon',st),st.fallen,st.sag)-1.62)<1e-7)
  if(last)assert.ok(Math.hypot(x-last[0],z-last[2])<=.150001)
  last=eye;samples++
 }
 assert.equal(sections.has('ridge'),solo)
 assert.equal(sections.has('ford'),solo||season>=2)
 assert.equal(sections.has('pontoon'),season===1&&!solo)
 assert.equal(sections.has('log'),season>=2)
 assert.equal(sections.has('tower'),season===3)
 assert.equal(tour.ends[0],length(paths.camp))
}
console.log('Eye height, walkable routes, branch, endpoints and continuous horizontal travel OK:',samples)
