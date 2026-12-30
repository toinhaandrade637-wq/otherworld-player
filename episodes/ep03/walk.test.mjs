import assert from 'node:assert/strict'
import {walkStart,walkFloor} from './walk.js'
import {state,beats} from './score.js'
import {sample,length,paths} from './layout.js'

let starts=0,steps=0
for(const [t] of beats.flat())for(let i=0;i<9;i++){
 const st=state(t),p=walkStart(i,st)
 assert.ok(Number.isFinite(walkFloor(p.x,p.z,p.y,st)),'invalid free walk start '+[i,t])
 const exits=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dz])=>Number.isFinite(walkFloor(p.x+dx*.11,p.z+dz*.11,p.y,st)))
 assert.ok(exits.length>=2,'blocked at '+[i,t])
 starts++
}
assert.equal(walkStart(8,state(1027)).index,7)
assert.equal(walkStart(8,state(1345)).index,6)
assert.equal(walkStart(8,state(1356)).index,8)
assert.equal(walkStart(5,state(500)).index,1)
assert.equal(walkStart(5,state(550)).index,5)
assert.ok(walkStart(5,state(550)).y>2.25)
assert.equal(walkFloor(36,53,1.8,state(550)),undefined)
assert.equal(walkFloor(14.2,52.3,2.45,state(550)),undefined)
assert.equal(walkFloor(49,20.6,3,state(1356)),undefined)
assert.equal(walkFloor(44,-60,7,state(1027)),undefined)
for(const [t,k] of [[0,'camp'],[0,'gate'],[0,'bypass'],[550,'pontoon'],[690,'ridge'],[1027,'ford'],[1027,'climb'],[1027,'log'],[1027,'ledge'],[1356,'tower']]){
 const st=state(t),line=paths[k],limit=length(line)
 let y=line[0][2]
 for(let d=0;d<limit;d+=.1){
  const [x,z]=sample(line,d)
  y=walkFloor(x,z,y,st)
  assert.ok(Number.isFinite(y),'blocked at '+[t,k,x,z])
  steps++
 }
}
console.log('Connected free-walk entries and dry deck tests OK', {starts,steps})
