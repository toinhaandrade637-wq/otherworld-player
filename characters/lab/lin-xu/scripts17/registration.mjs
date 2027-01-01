// Studio rest geometry (mm) to Lin Xu's standing world frame (m).
// Use after pack.py and groom.py. The input meshes and renderer stay intact.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {sampleGroom} from '../lin17/studio/groom.js'
const here=fileURLToPath(import.meta.url),root=resolve(dirname(here),'..')
const digest=buf=>createHash('sha256').update(buf).digest('hex')
const nominalHeightM=1.81

function measureRest(mesh){
  assert.equal(mesh.toString('ascii',0,4),'CLD1')
  const soles=[[],[]],eyes=[[],[]],openings=[]
  let offset=20,minY=Infinity,maxY=-Infinity
  for(let i=0;i<mesh.readUInt32LE(4);i++){
    const kind=mesh.readUInt32LE(offset), count=mesh.readUInt32LE(offset+4)
    const indices=mesh.readUInt32LE(offset+8), morphs=mesh.readUInt32LE(offset+12)
    offset+=16
    // CLD1 stores the eyes-open base pose separately from its sparse blink deltas.
    const vertex=(v,k)=>mesh.readFloatLE(offset+44*v+4*k)
    for(let v=0;v<count;v++){
      const x=vertex(v,0),y=vertex(v,1),z=vertex(v,2),side=Number(x>0)
      minY=Math.min(minY,y);maxY=Math.max(maxY,y)
      if(kind===5&&vertex(v,9)===7)soles[side].push([x,y,z])
      if(kind===1)eyes[side].push([x,y,z,vertex(v,3),vertex(v,4),vertex(v,5)])
    }
    if(i===0)for(const base of [6128,0]){
      const gap=vertex(base+1034,1)-vertex(base+1022,1)
      assert(gap>2,'Expected both open eyelids')
      openings.push(gap)
    }
    offset+=44*count+2*indices
    for(let k=0;k<morphs;k++)offset+=36+8*mesh.readUInt32LE(offset+32)
  }
  assert.equal(offset+108*mesh.readUInt32LE(16),mesh.length)
  // The optical pivot is at the centre of the spherical sclera. Exclude
  // the corneal cap when recovering it from position and normal.
  const eyeCenters=eyes.map(samples=>{
    const equator=samples.filter(p=>Math.abs(p[5])<.3)
    assert(equator.length>20)
    const xy=[0,1].map(k=>equator.reduce((sum,p)=>sum+p[k],0)/equator.length)
    const z=equator.reduce((sum,[x,y,z,nx,ny,nz])=>{
      const radius=Math.hypot(x-xy[0],y-xy[1])/Math.hypot(nx,ny)
      return sum+z-radius*nz
    },0)/equator.length
    return [...xy,z]
  })
  const feet=soles.map(vertices=>{
    const y=Math.min(...vertices.map(v=>v[1]))
    assert(Math.abs(y-minY)<.01,'A shoe is not grounded')
    const contact=vertices.filter(p=>p[1]<=y+.05)
    const middle=k=>(Math.max(...contact.map(v=>v[k]))+Math.min(...contact.map(v=>v[k])))/2
    return [middle(0),y,middle(2)]
  })
  return {minY,maxY,feet,eyeCenters,openings}
}
function measureGroom(raw){
  const blob=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)
  const [magic,count,wisps,clip]=new Uint32Array(blob,0,4)
  assert.equal(magic,0x36424f42);assert.equal(clip,0)
  assert.equal(raw.length,16+8*(19*count+41*wisps))
  // Match the full-detail desktop spline sampler, including quantization.
  // Camera-dependent ribbon expansion is excluded from the physical height.
  const ribbons=new ArrayBuffer(12*(55*count+81*wisps))
  sampleGroom(blob,ribbons,[19,41],[55,81],new Uint32Array(count+wisps+1))
  const p=new Int16Array(ribbons)
  let top=-Infinity
  for(let j=1;j<p.length;j+=6)top=Math.max(top,p[j])
  return top/128
}
export function registration(){
  const mesh=readFileSync(resolve(root,'lin17/core/linxu.bin'))
  const hair=readFileSync(resolve(root,'lin17/studio/groom.bin'))
  const {minY,maxY,feet,eyeCenters,openings}=measureRest(mesh)
  const topY=measureGroom(hair)
  assert(topY>maxY&&topY-minY>1500&&topY-minY<1950)
  const [x,y,z]=feet[0].map((v,k)=>(v+feet[1][k])/2)
  const s=nominalHeightM/(topY-minY),inv=1/s
  const studioToWorld=[s,0,0,0, 0,s,0,0, 0,0,s,0, -s*x,-s*y,-s*z,1]
  const worldToStudio=[inv,0,0,0, 0,inv,0,0, 0,0,inv,0, x,y,z,1]
  const apply=(a,p)=>p.map((v,i)=>v*a[i*5]+a[12+i])
  const world=p=>apply(studioToWorld,p)
  for(const p of [...feet,...eyeCenters,[0,topY,0]]){
    const q=apply(worldToStudio,world(p))
    assert(Math.hypot(...q.map((v,i)=>v-p[i]))<1e-8)
  }
  assert(feet.every(p=>Math.abs(world(p)[1])<1e-8))
  assert(Math.abs(world([0,topY,0])[1]-nominalHeightM)<1e-8)
  return {actor:'林序',pose:'standing, eyes open',layout:'column-major, column vectors',
    axes:{up:'+Y',forward:'+Z'},studioUnits:'mm',worldUnits:'m',nominalHeightM,
    origin:'Midpoint of the two sole contact bounds',metersPerStudioMillimeter:s,
    studioToWorld,worldToStudio,studio:{floorY:minY,topY,height:topY-minY,feet,eyeCenters,eyelidGaps:openings},
    world:{feet:feet.map(world),eyeCenters:eyeCenters.map(world)},
    sha256:{'lin17/core/linxu.bin':digest(mesh),'lin17/studio/groom.bin':digest(hair)}}
}
if(process.argv[1]&&resolve(process.argv[1])===here){
  const dest=resolve(process.argv[2]||resolve(root,'data18/registration.json'))
  const result=registration()
  mkdirSync(dirname(dest),{recursive:true})
  writeFileSync(dest,JSON.stringify(result,null,2)+'\n')
  console.log(dest, result.studio.height,'mm to',result.nominalHeightM,'m')
}
