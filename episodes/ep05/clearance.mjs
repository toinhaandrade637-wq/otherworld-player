// Run from any folder with Node 22+. Real geometry, skinning and rule gates,
// with only texture painting and DOM replaced. No screenshot claims.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as THREE from '../../assets/props/vendor/three-r170/three.module.min.js'
const root=new URL('./',import.meta.url),src=['kit','workshop','tower','route','city','vehicles','actors','sequence','rules'].map(x=>fs.readFileSync(new URL(x+'.js',root),'utf8')).join('\n')
const document={createElement:()=>{let ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,p)=>p in o?o[p]:()=>{}});return {getContext:()=>ctx}}}
const scene=new THREE.Scene()
let {stage,shots,acts,trial}=Function('THREE','document','window','scene',src.replace('ld=new T.TextureLoader()','ld={load:()=>new T.Texture()}')+';initMat05();return {stage:stage05(scene),shots:shots05,acts:acts05,trial:Trial05}')(THREE,document,{},scene)
// Static faces are bucketed in metre space. Vehicle faces remain in the
// coordinates of their real articulated mesh, with one local BVH per mesh.
// Compare actual surfaces in both directions after broad phase rejection.
const {road,vehicles:{cars,combo}}=stage, T=THREE,V=(...a)=>new T.Vector3(...a)
const round=n=>Math.round(n*1e6)/1e6
const grid=new Map(),trees=new WeakMap(),box=new T.Box3(),local=new T.Triangle(),ray=new T.Ray(),hit=V(),inv=new T.Matrix4()
let stamp=0,faceCount=0,tests=0,frames=0,poses=0,intersections=0,unsupported=0
function triangles(g,visit){
 const a=g.attributes.position,index=g.index?.array
 for(let j=0;j<(index?.length||a.count);j+=3){
  const v=k=>V().fromBufferAttribute(a,index?index[j+k]:j+k)
  visit(new T.Triangle(v(0),v(1),v(2)))
 }
}
function cells(b,visit){
 for(let i=Math.floor(b.min.x/2);i<=Math.floor(b.max.x/2);i++)
 for(let j=Math.floor(b.min.z/2);j<=Math.floor(b.max.z/2);j++)visit(i*256+j)
}
function register(group,name,mode=0){
 group.updateWorldMatrix(true,true)
 group.traverse(o=>{
  if(!o.isMesh)return
  triangles(o.geometry,t=>{
    for(const p of [t.a,t.b,t.c])p.applyMatrix4(o.matrixWorld)
    const b=new T.Box3().setFromPoints([t.a,t.b,t.c])
    if(b.min.y>10.2||b.max.y<-.1||b.max.z< -117||b.min.z>101||b.max.x< -90||b.min.x>57)return
    const entry={t,b,mode,stamp:0,name:name+'/'+o.material.name};faceCount++
    cells(b,k=>{if(!grid.has(k))grid.set(k,[]);grid.get(k).push(entry)})
  })
 })
}
register(road.fixed,'track')
register(stage.workshop,'workshop')
register(stage.tower.building,'tower')
for(const [val,mode] of [[0,1],[1,2]]){
 road.update(0,val)
 for(const leaf of road.gates)register(leaf,'leaf',mode)
}
function tree(list){
 const bounds=new T.Box3()
 for(const t of list)bounds.expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c)
 if(list.length<=8)return {bounds,list}
 const size=bounds.getSize(V()),axis=size.x>size.y?(size.x>size.z?'x':'z'):(size.y>size.z?'y':'z')
 list.sort((a,b)=>a.a[axis]+a.b[axis]+a.c[axis]-b.a[axis]-b.b[axis]-b.c[axis])
 const mid=list.length>>1
 return {bounds,left:tree(list.slice(0,mid)),right:tree(list.slice(mid))}
}
function crosses(a,b,t){
 ray.origin.copy(a);ray.direction.subVectors(b,a)
 if(!ray.intersectTriangle(t.a,t.b,t.c,false,hit))return false
 const distSq=hit.distanceToSquared(a)
 return distSq>1e-16&&distSq<ray.direction.lengthSq()-1e-16
}
function reaches(a,b){return crosses(a.a,a.b,b)||crosses(a.b,a.c,b)||crosses(a.c,a.a,b)}
function pierce(node){
 if(!node.bounds.intersectsTriangle(local))return false
 if(node.list){
  for(const t of node.list){
   tests++
   if(reaches(t,local)||reaches(local,t))return true
  }
  return false
 }
 return pierce(node.left)||pierce(node.right)
}
function inspect(car,s,record){
 car.updateWorldMatrix(true,true)
 const candidates=[],p=car.position
 box.min.set(p.x-2.6,p.y-.48,p.z-2.6);box.max.set(p.x+2.6,p.y+2,p.z+2.6)
 stamp++
 cells(box,id=>{
   const entries=grid.get(id);if(!entries)return
   for(const e of entries){
    if(e.stamp===stamp)continue;e.stamp=stamp
    if(e.mode&&(s.opening===0?e.mode!==1:s.opening===1?e.mode!==2:true))continue
    if(box.intersectsBox(e.b))candidates.push(e)
   }
 })
 car.traverseVisible(m=>{
   if(!m.isMesh)return
   let node=trees.get(m.geometry)
   if(!node){
    const list=[];triangles(m.geometry,t=>list.push(t));node=tree(list);trees.set(m.geometry,node)
   }
   box.copy(node.bounds).applyMatrix4(m.matrixWorld);inv.copy(m.matrixWorld).invert()
   for(const e of candidates){
    if(!box.intersectsBox(e.b))continue
    local.copy(e.t);local.a.applyMatrix4(inv);local.b.applyMatrix4(inv);local.c.applyMatrix4(inv)
    if(!pierce(node))continue
    intersections++;record.hits++
    if(!record.first)record.first={f:round(s.f),position:p.toArray().map(round),mesh:m.parent.name,target:e.name,point:hit.applyMatrix4(m.matrixWorld).toArray().map(round)}
    return
   }
 })
}
const detail={}
function sample(k,f){
 const s=stage.set(k,f)
 frames++
 for(const [i,c] of [...cars,combo].entries()){
  if(!c.visible)continue
  const d=s.routeD[i]
  const flight=k===9&&i===0&&d>road.air-1.3&&d<road.air+8.3
  const key=k+'-'+i
  const r=detail[key]??={poses:0,hits:0,unsupported:0,minGap:1,maxGroundGap:0,maxWheelLift:0,flightSamples:0}
  poses++;r.poses++
  const gaps=road.probe.measure(c,k),low=Math.min(...gaps)
  if(Number.isFinite(low))r.minGap=Math.min(r.minGap,round(low))
  if(flight)r.flightSamples++
  else{
    if(!gaps.every(Number.isFinite)||low>.002){unsupported++;r.unsupported++}
    if(Number.isFinite(low))r.maxGroundGap=Math.max(r.maxGroundGap,round(low))
    for(const h of gaps)if(Number.isFinite(h)&&h>r.maxWheelLift){r.maxWheelLift=round(h);r.liftAt=round(f)}
  }
  inspect(c,s,r)
 }
}
const samples=[ [3,12],[4,240],[5,12],[6,144],[7,2200],[8,1400],[9,320],[10,30],[11,120],[12,12],[13,210],[14,12],[15,180],[16,48],[17,360],[18,24],[19,24],[20,640],[21,120],[22,12] ]
// Default checks all poses. --epilogue-only is a separate incremental
// pass for the resident and the parked carrier after the final blackout.
const runs={}
function run(name,entries){
 const before=[frames,poses,tests,intersections,unsupported]
 for(const [k,n] of entries)for(let i=0;i<=n;i++)sample(k,i/n)
 runs[name]={frames:frames-before[0],vehiclePoses:poses-before[1],narrowPhaseTests:tests-before[2],intersections:intersections-before[3],unsupported:unsupported-before[4]}
}
if(!process.argv.includes('--epilogue-only'))run('main',samples)
run('epilogue',[[23,100]])
// Deliberately lower one wheel into plain workshop paving. This negative
// control must be caught by both the signed contact measurement and the
// independent full mesh intersection test. It is not counted as a run pose.
const passedTests=tests
stage.set(4,0)
cars[0].position.y-=.015
const testGap=Math.min(...road.probe.measure(cars[0],4))
const negative={hits:0},normalHits=intersections
inspect(cars[0],stage.state,negative)
intersections=normalHits
assert(testGap<-.014&&negative.hits>0,'fault injection should intersect the workshop')
const result={unit:'m',note:'Step and vehicle indices are zero based. Terrain triangle intersection includes treads, frame and moving components. Vertical clearance is measured from the lowest supported tyre. Other wheels may lift on obstacles and during derailment. The airborne passage is counted separately.',coverage:'Sampled contact with the workshop, fixed race deck, fully open and closed leaves, load apron, tower ramps, floor and socket housing. Excludes people, loose props, city, other cars, changing bridge angles and moving machinery. Not continuous collision detection.',frames,vehiclePoses:poses,staticFaces:faceCount,narrowPhaseTests:passedTests,intersections,unsupported,runs,negativeControl:{drop:.015,gap:round(testGap),intersectedMeshes:negative.hits},detail}
console.log(JSON.stringify(result,null,2))
assert.equal(intersections,0,'mesh penetration')
assert.equal(unsupported,0,'unintended flight')
assert(Object.values(detail).every(r=>r.minGap>=-1e-5),'tyre penetration')
