// Run: node verify.js [ordinary|native]
const T=require('../src/three.min.js'),assert=require('node:assert/strict');
global.window=global;global.THREE=T;require('../src/materials.js');
require(process.argv[2]==='native'?'./ship_batched.js':'./ship.js');
const a=buildShip({THREE:T,ep07PerfBatch:false}),b=buildShip({THREE:T,ep07PerfBatch:true});
applyMaterialPass(a.group);applyMaterialPass(b.group);
function names(o){let n=[];o.group.traverse(x=>{if(x.name&&!['static_batch','EP07_perf_static_batch'].includes(x.name))n.push(x.name+'|'+x.type)});return n.sort()}
function obs(o){return o.getWalkObstacles().map(({id,...rest})=>rest)}
assert.deepStrictEqual(names(a),names(b));assert.deepStrictEqual(a.anchors,b.anchors);assert.deepStrictEqual(a.getWalkSurfaces(),b.getWalkSurfaces());
for(let open of [false,true]){a.animation.setReturnGate(open);b.animation.setReturnGate(open);assert.deepStrictEqual(obs(a),obs(b))}
let findings={nameCount:names(a).length,walkSurfaces:b.getWalkSurfaces().length,obstacles:obs(b).length,perf:b.perfReport};
let o=b,ob=o.getWalkObstacles(),tot=0,fail=0;
function collides(p,face,r=.24){const lo=face==='A'?p[1]+.12:p[1]-1.79,hi=face==='A'?p[1]+1.79:p[1]-.12;return ob.some(q=>q.face==face&&q.yMax>lo&&q.yMin<hi&&Math.max(q.xMin-p[0],p[0]-q.xMax,0)**2+Math.max(q.zMin-p[2],p[2]-q.zMax,0)**2<r*r)}
function check(pts,face){for(let j=1;j<pts.length;j++)for(let k=0;k<=60;k++){let p=pts[j].map((v,z)=>pts[j-1][z]+(v-pts[j-1][z])*k/60);tot++;if(collides(p,face))fail++;}}
for(let face of ['A','B']){let paths=o.anchors[face==='A'?'candidatePathUpper':'candidatePathLower'];for(let p of paths)check(p,face);let y=face==='A'?1.25:-2.45;check([[-3.09,y,0],[-3.09,y,2.2],[-3.09,y,4.8],[0,y,5.9]],face)}
assert.equal(fail,0);findings.pathSamples=tot;findings.failed=fail;
for(let open of [false,true]){o.animation.setReturnGate(open);ob=o.getWalkObstacles();let bad=0;for(let i=0;i<=330;i++){let z=-6.6*i/330;if(collides([0,1.25,z],'A'))bad++}assert.equal(bad,open?0:49);findings[open?'returnOpenHits':'returnClosedHits']=bad}
console.log(JSON.stringify(findings,null,2));
