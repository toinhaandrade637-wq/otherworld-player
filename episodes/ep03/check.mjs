// Run from any directory with Node 22+. Does not need a server, npm install or GPU.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {paths,length,ids,names,stations,height,nearest} from './layout.js'
import {state,actor,mainLines,allowed,beats,teams} from './score.js'
import {cameras} from './scout.js'
const root=new URL('.',import.meta.url)
const file=p=>readFileSync(new URL(p,root))
const html=file('index.html').toString(),js=file('main.js').toString()
assert.equal(new Set(ids).size,9)
assert.equal(teams.length,6)
assert.equal(cameras.length,ids.length)
assert.equal(stations.length,names.length)
for(const [from,aim,angle] of cameras){
 assert.ok(from.every(Number.isFinite)&&aim.every(Number.isFinite)&&angle>30&&angle<95)
 assert.ok(from[1]>height(from[0],from[2]),'buried preset '+from)
}
const q=[...html.matchAll(/\bid="([\w-]+)"/g)].map(m=>m[1])
assert.equal(new Set(q).size,q.length)
const allDom=[html,js,file('chart.js')].join('\n')
for(const [,id] of js.matchAll(/\$\('([\w-]+)'\)/g))assert.ok(allDom.includes('id="'+id+'"'),id)
for(const f of readdirSync(root).filter(f=>f.endsWith('.js'))){
 execFileSync(process.execPath,['--check',fileURLToPath(new URL(f,root))])
 assert.doesNotMatch(file(f).toString(),/data:image|\.webp|\.jpe?g|TextureLoader|\bfetch\(/)
}
assert.doesNotMatch(html,/<img\b|data:image|https?:\/\//i)
assert.equal(createHash('sha256').update(file('../../assets/props/vendor/three-r170/three.module.min.js')).digest('hex'),'08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7')
assert.ok(Math.abs(length(paths.bypass)-length(paths.gate.slice(0,-1))-27.21)<.01)
assert.equal(length(paths.pontoon),18)
assert.equal(length(paths.log),22)
assert.ok(Math.abs(length(paths.ledge)+length(paths.tower)-4.62-65.23)<.02)
for(const [s,line] of mainLines.entries()){
 for(const [i,[t,,id]] of beats[s].entries()){
   if(i)assert.ok(t>beats[s][i-1][0])
   assert.ok(t>=s*360&&t<(s+1)*360&&id>=0&&id<names.length)
 }
 assert.deepEqual(line[0],[-88,101,4])
}
for(const [path,t,yes] of [['shore',146,false],['shore',148,true],['pontoon',551,true],['pontoon',604,false],['ford',612,false],['ford',621,true],['log',748,false],['log',903,true],['log',1334,false],['log',1360,true],['tower',1079,false],['tower',1080,true]]){
 assert.equal(allowed(path,state(t)),yes,path+' @'+t)
}
for(const t of [525,1350,1410.8,1026,164,884,1350,525]){
 const a=teams.map((_,i)=>actor(t,i));assert.equal(a.length,6)
 assert.deepEqual(a,teams.map((_,i)=>actor(t,i)))
}
console.log('Geometry, cameras, metre scale, access, DOM controls, offline assets and vendor checksum OK')
await import('./continuity.test.mjs')
await import('./drill.test.mjs')
await import('./traverse.test.mjs')
await import('./props.test.mjs')
await import('./grip.test.mjs')
await import('./walk.test.mjs')
await import('./scale.test.mjs')
