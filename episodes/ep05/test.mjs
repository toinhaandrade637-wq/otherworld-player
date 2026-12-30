// Run from any folder with Node 22+. Real geometry, skinning and rule gates,
// with only texture painting and DOM replaced. No screenshot claims.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as THREE from '../../assets/props/vendor/three-r170/three.module.min.js'
const root=new URL('./',import.meta.url),src=['kit','workshop','tower','route','city','vehicles','actors','sequence','rules'].map(x=>fs.readFileSync(new URL(x+'.js',root),'utf8')).join('\n')
const document={createElement:()=>{let ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,p)=>p in o?o[p]:()=>{}});return {getContext:()=>ctx}}}
const scene=new THREE.Scene()
let {stage,shots,acts,trial}=Function('THREE','document','window','scene',src.replace('ld=new T.TextureLoader()','ld={load:()=>new T.Texture()}')+';initMat05();return {stage:stage05(scene),shots:shots05,acts:acts05,trial:Trial05}')(THREE,document,{},scene)
let evidence={views:shots.length,counts:[],hands:[],routeM:stage.road.exchanges[2],positions:[]}
assert.equal(new Set(shots.map(s=>s[0])).size,shots.length)
for(const id of acts.map(x=>x[3]))assert(shots.some(s=>s[0]===id))
for(let car of [...stage.vehicles.cars,stage.vehicles.combo,stage.vehicles.core]){
 car.position.set(0,0,0);car.rotation.set(0,0,0)
 let box=new THREE.Box3();car.traverseVisible(n=>{if(n.isMesh){n.updateWorldMatrix(true,false);box.union(new THREE.Box3().setFromObject(n,true))}})
 evidence.positions.push([car.name,...box.getSize(new THREE.Vector3()).toArray().map(x=>+x.toFixed(3)),+box.min.y.toFixed(3)])
}
let t=trial()
for(let k=0;k<=22;k++){
 if(k===2){assert(!t.start());for(let i of [2,0,1]){assert(t.take(i));assert(!t.take(i))}}
 assert(t.start());assert(!t.start())
 const samples=k===20?100:36;
 for(let n=0;n<=samples;n++){
  let f=n/samples
  let s=stage.set(k,f,n*.1,k===22)
  if(n) t.tick(acts[k][4]/samples)
  assert(t.inspect(stage),'event '+k+' / '+n+' '+t.status().reason)
  if(k!==22)assert(!s.lamp)
  if(k===9&&s.routeD[0]>stage.road.air&&s.routeD[0]<stage.road.air+7)assert.equal(s.opening,1)
  if(k===21&&n===36)assert(s.socket&&!s.lamp)
  for(let o of [...stage.actors,...stage.vehicles.cars,stage.vehicles.combo,stage.vehicles.core])assert([...o.position.toArray(),...o.quaternion.toArray()].every(Number.isFinite))
 }
 if([12,14].includes(k))evidence.hands.push(+stage.state.handDistance.toFixed(4))
 assert.equal(t.status().completed,k)
}
assert(t.status().result.includes('成功'));evidence.play=t.status()
let failure=stage.set(22,1,0);assert.equal(failure.now,1800);assert(failure.socket&&!failure.lamp&&failure.shaft>.08)
let prev=stage.set(9,.53,0);stage.set(22,1,0,true);assert.deepEqual(stage.set(9,.53,0),prev)
let late=trial();assert(late.start());stage.set(0,1);late.inspect(stage);late.tick(1800);assert(!late.start());assert(late.status().result.includes('超时'))
let sample=trial();for(let k=0;k<4;k++){if(k===2)for(let i=0;i<3;i++)sample.take(i);sample.start();stage.set(k,1);assert(sample.inspect(stage))}
sample.start();stage.set(4,1);assert(!sample.inspect(stage),'jump to end cannot prove an empty run');assert.equal(sample.status().empty,0)
for(let s of shots){stage.set(s[5],s[6],3.2);scene.updateMatrixWorld(true);let count=0;scene.traverseVisible(n=>{if(n.isMesh)count+=(n.geometry.index?.count||n.geometry.attributes.position.count)/3});evidence.counts.push([s[0],Math.round(count)])}
console.log(JSON.stringify(evidence,null,2))
