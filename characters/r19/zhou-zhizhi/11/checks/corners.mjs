// Zhou Zhizhi R19. Independent audit of exported medial eyelids.
// node corners.mjs ../../zhou10/stable ../stable > report.json
// Only local files and WebAssembly, no browser, no GPU, no images.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'

const loop=[555,558,561,562,609,1039,1038,1037,1036,1035,1034,1033,1032,
  1031,1030,1028,1029,1040,1043,1041,1042,432,433,1027,1026,1025,1024,1023,
  1022,1021,1020,1019,1018,1017,1016,620,545,546,549,552]
const offsets=[.25,.5,1,2,3,4,5,6]
const hash=b=>createHash('sha256').update(b).digest('hex')
const v3=(arr,k)=>[arr[k],arr[k+1],arr[k+2]]
const minus=(a,b)=>a.map((x,i)=>x-b[i])
const distance=(a,b)=>Math.hypot(...minus(a,b))
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const range=n=>Array.from({length:n},(_,i)=>i)
const mm=x=>Number(x.toFixed(5))
// The base and both shape channels are in model mm. Each shape is rounded
// independently to 1/512 mm, hence half a step per active channel for
// both the lid and its independently exported strip. Allow
// Float32 storage and a few interpolation operations at head coordinates.
const fp=16*2**-18
const frameLimit=(blink,smile)=>fp+(blink+smile)/512
const contributes=gain=>gain>2**-23 // Float32 closure interpolation leaves one ULP at blink=.90
const errors=[]
function check(ok,msg){if(!ok)errors.push(msg)}
function atX(path,x) {
  // First crossing walking laterally from the inner corner. Unlike arc
  // percentage, equal X measures an actual section through the aperture.
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j],d=Math.abs(b[0])-Math.abs(a[0])
    if (Math.abs(b[0])>=x && d>0) return mix(a,b,(x-Math.abs(a[0]))/d)
  }
  throw Error('Rim section not found')
}
function stations(indices,pos,n) {
  const d=[0]
  for(let k=1;k<indices.length;k++)d.push(d[k-1]+distance(pos(indices[k-1]),pos(indices[k])))
  return range(n).map(k=>{
    const q=d.at(-1)*k/(n-1)
    const end=d.findIndex((x,i)=>i>0&&x>=q-1e-9)
    assert(end>0)
    return [indices[end-1],indices[end],(q-d[end-1])/(d[end]-d[end-1])]
  })
}
function makeSheet(indices,attr,pos,side,kind) {
  const vertices=Array.from(new Set(indices)).filter(i=>attr[i*4+3]===kind && (pos(i)[0]>0)===!!side).sort((a,b)=>a-b)
  const width=vertices.findIndex((i,k)=>k>0 && (kind===7 ? attr[4*i]===attr[4*vertices[0]] : attr[4*i+1]===0))
  assert(width>=2 && vertices.length%width===0,'Missing film rows')
  const rows=range(vertices.length/width).map(j=>vertices.slice(j*width,(j+1)*width))
  const map=new Map(vertices.map((id,i)=>[id,i]))
  // Every grid cell is covered by exactly two triangles sharing one
  // diagonal. Check the actual exported indices, including near the tip.
  const cells=range((rows.length-1)*(width-1)).map(()=>[])
  for(let k=0;k<indices.length;k+=3){
    if(!map.has(indices[k]))continue
    const ids=v3(indices,k).map(i=>map.get(i))
    const row=Math.min(...ids.map(i=>Math.floor(i/width))),col=Math.min(...ids.map(i=>i%width))
    const bits=ids.map(i=>i-row*width-col)
    assert(bits.every(q=>[0,1,width,width+1].includes(q))&&new Set(bits).size===3)
    cells[row*(width-1)+col].push(bits)
  }
  for(const cell of cells){
    assert.equal(cell.length,2,'Broken eye film cell')
    const common=cell[0].filter(k=>cell[1].includes(k))
    assert(common.length===2&&[width-1,width+1].includes(Math.abs(common[0]-common[1])),'Unstitched film diagonal')
  }
  return rows
}
function projection(frame) {
  return p=>{
    const x=p[0],y=p[1],z=p[2]
    const row=j=>x*frame[j]+y*frame[j+4]+z*frame[j+8]+frame[j+12]
    const w=row(3)
    return [row(0)/w*frame[44]/2,row(1)/w*frame[45]/2,1/w]
  }
}
// Camera-ray depth query. Reciprocal W is affine in screen barycentrics.
// Test both windings, matching the non-culling studio depth pass.
function depthQuery(tris,pos,project){
  const cache=new Map()
  function point(id){
    if(!cache.has(id))cache.set(id,project(pos(id)))
    return cache.get(id)
  }
  const bins=new Map()
  const bin=(x,y)=>Math.floor(y/4)*65536+Math.floor(x/4)
  for(const ids of tris){
    const [a,b,c]=ids.map(point)
    const ab=minus(b,a),ac=minus(c,a)
    const det=ab[0]*ac[1]-ab[1]*ac[0]
    if(Math.abs(det)<1e-12)continue
    const tri={a,ab,ac,inv:1/det}
    for(let x=Math.floor(Math.min(a[0],b[0],c[0])/4);x<=Math.floor(Math.max(a[0],b[0],c[0])/4);x++){
      for(let y=Math.floor(Math.min(a[1],b[1],c[1])/4);y<=Math.floor(Math.max(a[1],b[1],c[1])/4);y++){
        const k=y*65536+x
        if(!bins.has(k))bins.set(k,[])
        bins.get(k).push(tri)
      }
    }
  }
  return p=>{
    const [x,y,z]=project(p)
    const list=bins.get(bin(x,y))||[]
    let best=0
    for(const {a,ab,ac,inv} of list){
      const u=((x-a[0])*ac[1]-(y-a[1])*ac[0])*inv
      if(u< -1e-9||u>1.000000001)continue
      const v=((y-a[1])*ab[0]-(x-a[0])*ab[1])*inv
      if(v< -1e-9||u+v>1.000000001)continue
      best=Math.max(best,a[2]+u*ab[2]+v*ac[2])
    }
    return 1/best-1/z
  }
}
function originProbe(wet,pos,center) {
  if(!center)return null
  const x=Math.abs(center[0])
  const bottom=atX(wet.map(row=>pos(row[0])),x)
  const top=atX(wet.map(row=>pos(row.at(-1))),x)
  return {shaderOrigin:center,stripAtOriginY:[bottom[1],top[1]],signedOffsetFromMidline:center[1]-.5*(bottom[1]+top[1]),
    outsideStripBy:Math.max(0,center[1]-top[1],bottom[1]-center[1])}
}

async function audit(dir) {
  const wasm=readFileSync(join(dir,'avatar.wasm')),shader=readFileSync(join(dir,'shaders/eye.wgsl'),'utf8')
  const {instance:{exports:w}}=await WebAssembly.instantiate(wasm)
  w.avatar_init()
  const buffer=(i,T=Float32Array)=>new T(w.memory.buffer,w.avatar_buffer(i),w.avatar_buffer_len(i)/4)
  const frame=buffer(0),v=buffer(1),attr=buffer(2),ix=buffer(3,Uint32Array),draw=buffer(4,Uint32Array),input=buffer(6)
  const pos=id=>v3(v,id*6)
  const pose=(blink,smile,yaw=0,only=-1)=>{
    input.set([1620,918,yaw*Math.PI/180,-.11,2.15,0,0,0,0,2])
    // Left and right of the subject are reversed on screen.
    for(const side of [0,1]){
      const active=only===-1||only===side
      input[29-side]=active?blink:0
      input[49-side]=active?smile:0
    }
    w.avatar_update(0)
    for(const side of [0,1]){
      const active=only===-1||only===side
      assert(Math.abs(frame[75+4*side]-(active?blink:0))<1e-5,'Blink not applied by WASM')
      assert(Math.abs(frame[108+side]-(active?Math.min(1,smile*1.58):0))<1e-5,'Smile not applied by WASM')
    }
  }
  pose(0,0)
  const parts=kind=>{
    const d=range(draw.length/4).map(x=>4*x).find(k=>draw[k]===kind)
    assert(d!==undefined,'No requested mesh')
    return ix.subarray(draw[d+1],draw[d+1]+draw[d+2])
  }
  const triangles=ids=>range(ids.length/3).map(j=>v3(ids,j*3))
  const face=triangles(parts(0)).filter(t=>t.some(i=>Math.abs(v[6*i+1])<35&&v[6*i+2]>-70))
  const globe=triangles(parts(1))
  const strips=parts(2)
  const source=shader.replace(/\/\/[^\n]*/g,'').replace(/\s/g,'')
  const origins=source.match(/letorigin=select\(vec2f\(([-.\d]+),([-.\d]+)\),vec2f\(([-.\d]+),([-.\d]+)\),side\);/)
  const push=source.match(/kind==7u\)\{p\+=normalize\(frame.camera.xyz-p\)\*([.\d]+);/)
  assert(push,'Unrecognised wet-sheet vertex offset. Update ray path for this shader.')
  const unlitWhenClosed=source.includes('letopen=1.-frame.sh[in.side].w;')&&source.includes('meniscus(in,footprint)*open')
  assert(unlitWhenClosed,'Unrecognised wet-sheet opacity. Check current eye.wgsl.')
  const wetAdvance=+push[1]
  const eyes=[0,1].map(side=>{
    const ids=loop.map(id=>id+(side===0?6128:0))
    const wet=makeSheet(strips,attr,pos,side,7)
    const shade=makeSheet(strips,attr,pos,side,5)
    assert.equal(wet.length,shade.length)
    const nasal=ids[0],upper=ids.slice(0,21),lower=[nasal,...ids.slice(20).reverse()]
    const U=stations(upper,pos,wet.length),L=stations(lower,pos,wet.length)
    const atCorner=wet.findIndex(row=>Math.abs(pos(row[0])[0])-Math.abs(pos(nasal)[0])>6)
    assert(atCorner>1)
    const neighbors=id=>new Set(face.filter(t=>t.includes(id)).flat())
    const refine=ids=>{
      const out=[ids[0]]
      for(const id of ids.slice(1,11)){
        const prev=out.at(-1),a=neighbors(prev),b=neighbors(id)
        const common=[...a].filter(j=>b.has(j)&&j!==id&&j!==prev)
        if(!a.has(id)){
          assert(common.length,'Missing medial skin edge')
          const mid=mix(pos(prev),pos(id),.5)
          common.sort((i,j)=>distance(pos(i),mid)-distance(pos(j),mid))
          out.push(common[0])
        }
        out.push(id)
      }
      return out
    }
    const uFine=refine(upper),lFine=refine(lower)
    const center=origins&&origins.slice(1+side*2,3+side*2).map(Number)
    const rest=originProbe(wet,pos,center)
    for(const row of wet)for(const id of row){
      const p=pos(id)
      assert(Math.abs(attr[id*4+2]-p[0])<fp&&Math.abs(attr[id*4+1]-p[1])<fp,'Meniscus shader rest chart not aligned')
    }
    return {side,nasal,wet,shade,U,L,atCorner,uFine,lFine,source:{id:nasal,sign:side?1:-1,innerSamples:atCorner-1,
      sheets:{shade:[shade.length,shade[0].length],wet:[wet.length,wet[0].length]},rest,
      anchors:ids.slice(0,5).concat(ids.slice(-5)).map(id=>[id,...pos(id)])}}
  })
  const sideName=i=>i?'screenRight':'screenLeft'
  const result={dir:resolve(dir),avatarSHA256:hash(wasm),eyeShaderSHA256:hash(shader),
    wetAdvance,eyes:Object.fromEntries(eyes.map(e=>[sideName(e.side),e.source])),poses:[],visibility:[]}
  function section(e,blink,smile){
    const {nasal,side,wet,shade,U,L,atCorner,uFine,lFine}=e
    const point=pos(nasal),u=uFine.map(pos),l=lFine.map(pos)
    const gap=dx=>atX(u,Math.abs(point[0])+dx)[1]-atX(l,Math.abs(point[0])+dx)[1]
    const line=row=>mix(pos(row[0]),pos(row.at(-1)),.20)
    const sample=([i,j,t])=>mix(pos(i),pos(j),t)
    const span=offsets.map(gap)
    const tolerance=frameLimit(blink,smile)
    let wetXY=0,contactZ=0,cover=0,minWidth=Infinity,maxWidth=0,upperDrift=0,lowerDrift=0
    const reversed=[]
    for(let i=0;i<atCorner;i++){
      const upper=sample(U[i]),lower=sample(L[i])
      const first=pos(shade[i][0]),last=pos(shade[i].at(-1)),anchor=line(wet[i])
      cover=Math.max(cover,...minus(first,upper).map(Math.abs),...minus(last,lower).map(Math.abs))
      wetXY=Math.max(wetXY,Math.abs(anchor[0]-lower[0]),Math.abs(anchor[1]-lower[1]))
      const zLift=.055+.059*Math.sin(Math.PI*i/(wet.length-1))**.65
      contactZ=Math.max(contactZ,Math.abs(pos(wet[i][0])[2]-lower[2]-zLift))
      if(i===0)continue
      const width=pos(wet[i].at(-1))[1]-pos(wet[i][0])[1]
      minWidth=Math.min(minWidth,width)
      maxWidth=Math.max(maxWidth,width)
      if(width < -2*tolerance) reversed.push(i)
      if(Math.abs(first[0])>=Math.abs(point[0]))upperDrift=Math.max(upperDrift,Math.abs(atX(u,Math.abs(first[0]))[1]-first[1]))
      if(Math.abs(last[0])>=Math.abs(point[0]))lowerDrift=Math.max(lowerDrift,Math.abs(atX(l,Math.abs(last[0]))[1]-last[1]))
    }
    const label=dir+' '+sideName(side)+' blink='+blink+' smile='+smile
    const alpha=1-frame[67+side*4]
    check(cover<=tolerance,label+' detached occlusion strip')
    check(wetXY<=tolerance,label+' wet line does not follow lower lid in XY')
    check(contactZ<=tolerance,label+' unexpected water depth')
    if(!blink)check(minWidth>0&&span.every(x=>x>0),label+' collapsed open lid or wet film')
    if(blink===1)check(alpha===0,label+' meniscus still lit after closure')
    return {tip:point,span,filmGain:alpha,shadeBindMax:cover,wetXYMax:wetXY,wetLiftErrorMax:contactZ,
      topSkinResidual:upperDrift,bottomSkinResidual:lowerDrift,minWetWidth:minWidth,maxWetWidth:maxWidth,reversed}
  }
  const medial=globe.filter(ids=>ids.some(i=>Math.abs(v[6*i])<27&&Math.abs(v[6*i+1])<11&&v[6*i+2]>-18))
  const rays=[]
  for(const ids of medial){
    const [a,b,c]=ids.map(pos)
    // Interior samples with maximum subdivision spacing of 0.12 mm.
    const n=Math.ceil(Math.max(distance(a,b),distance(b,c),distance(a,c))/.12)
    for(let j=0;j<n;j++)for(let k=0;k<n-j;k++)for(const r of j+k===n-1?[1/3]:[1/3,2/3]){
      const u=(j+r)/n,v=(k+r)/n
      const p=a.map((x,i)=>x+(b[i]-x)*u+(c[i]-x)*v)
      const side=Number(p[0]>0),tip=pos(eyes[side].nasal)
      if(Math.abs(p[1]-tip[1])>8||Math.abs(p[0])-Math.abs(tip[0])< -1||Math.abs(p[0])-Math.abs(tip[0])>6)continue
      rays.push({side,ids,u,v})
    }
  }
  function visibility(blink,smile,yaw,sections){
    pose(blink,smile,yaw)
    const project=projection(frame),camera=v3(frame,32)
    const skinRay=depthQuery(face,pos,project),ballRay=depthQuery(globe,pos,project)
    const counters=eyes.map(()=>({wetSamples:0,wetVisible:0,reversedVisible:0,visibleStations:[],globeSamples:0,exposedGlobe:0}))
    if(blink===0||blink===1)for(const {side,ids,u,v} of rays){
      const [a,b,c]=ids.map(pos)
      const p=a.map((x,i)=>x+(b[i]-x)*u+(c[i]-x)*v)
      const counts=counters[side]
      counts.globeSamples++
      if(skinRay(p)>0)counts.exposedGlobe++
    }
    for(const e of eyes){
      const counts=counters[e.side],s=sections[e.side]
      if(contributes(s.filmGain))for(let i=1;i<e.atCorner;i++){
        let visible=false
        for(const id of e.wet[i].slice(1,-1)){
          const p=pos(id),q=mix(p,camera,wetAdvance/distance(p,camera))
          counts.wetSamples++
          if(skinRay(q)>0&&ballRay(q)>0){
            visible=true
            counts.wetVisible++
            if(s.reversed.includes(i)) counts.reversedVisible++
          }
        }
        if(visible)counts.visibleStations.push(i)
      }
      const label=dir+' '+sideName(e.side)+' smile='+smile+' yaw='+yaw
      if(!blink&&!yaw)check(counts.exposedGlobe>0,label+' no open globe control')
      if(blink===1)check(counts.exposedGlobe===0,label+' globe exposed under closed lids')
    }
    return {blink,smile,yaw,screenLeft:counters[0],screenRight:counters[1]}
  }
  for(const smile of [0,.62,1])for(const blink of [0,.25,.5,.625,.75,.8125,.875,.9,1]){
    pose(blink,smile)
    const sections=eyes.map(e=>section(e,blink,smile))
    result.poses.push({blink,smile,screenLeft:sections[0],screenRight:sections[1]})
    if(blink===0||blink===1||sections.some(s=>s.reversed.length&&contributes(s.filmGain))){
      for(const yaw of [0,-35,35])result.visibility.push(visibility(blink,smile,yaw,sections))
    }
  }
  // Probe each channel on its own. A left/right swap can be completely
  // invisible in every symmetric pose, so also compare with the bilateral
  // control and verify that the inactive eye retained its rest opening.
  const rest=result.poses[0]
  result.independent=[]
  for(const side of [0,1])for(const [blink,smile] of [[1,0],[0,.62],[.8125,.62]]){
    pose(blink,smile,0,side)
    const control=result.poses.find(p=>p.blink===blink&&p.smile===smile)
    const drift=eyes.map(e=>{
      const active=e.side===side
      const s=section(e,active?blink:0,active?smile:0)
      const ref=(active?control:rest)[sideName(e.side)]
      return Math.max(...minus(s.span,ref.span).map(Math.abs))
    })
    result.independent.push({side:sideName(side),blink,smile,activeSpanDrift:drift[side],inactiveSpanDrift:drift[1-side]})
    check(drift[side]<=fp&&drift[1-side]<=fp,dir+' crossed medial controls '+sideName(side)+' '+blink+' '+smile)
  }
  const all=result.poses.flatMap(p=>[p.screenLeft,p.screenRight])
  const max=k=>Math.max(...all.map(s=>s[k]))
  const observations=result.visibility.flatMap(p=>[p.screenLeft,p.screenRight])
  const closed=result.visibility.filter(p=>p.blink===1).flatMap(p=>[p.screenLeft,p.screenRight])
  const sum=(rows,key)=>rows.reduce((n,p)=>n+p[key],0)
  result.summary={shadeBindMax:max('shadeBindMax'),wetXYMax:max('wetXYMax'),wetLiftErrorMax:max('wetLiftErrorMax'),
    closedExposedGlobe:sum(closed,'exposedGlobe'),closedGlobeSamples:sum(closed,'globeSamples'),
    reversedVisible:sum(observations,'reversedVisible'),openGapAt1mm:all.slice(0,2).map(p=>p.span[2])}
  console.error(result.dir,JSON.stringify(result.summary,rounded))
  return result
}
function rounded(k,v){return typeof v==='number'?mm(v):v}
const dirs=process.argv.slice(2)
if(!dirs.length)dirs.push(fileURLToPath(new URL('../../zhou10/stable/',import.meta.url)))
const reports=[]
for(const dir of dirs)reports.push(await audit(dir))
console.log(JSON.stringify({units:'model mm',spanOffsets:offsets,
  span:'Upper Y minus lower Y at equal lateral distance from nasal point. Negative denotes overlap.',
  visibility:'CPU occlusion samples of the eye globe and wet sheet, not pixels. Wet visibility is possible contribution before specular masking.',
  reports,errors},rounded,2))
if(errors.length){console.error(errors.slice(0,8));process.exitCode=1}
