// Only the MakeHuman hand portion of the CC0 control net up to its 20-edge
// wrist opening is used. See ../ARM.md for the original OBJ and license.
// New forearm, olecranon, upper arm, shoulder and axial bind in millimetres.
import * as T from '../r8/three.js'
import {cage,loops,pivots} from '../r8/armCage.js'

const {abs,exp,sin,cos,PI,min,max}=Math
const bell=(x,w)=>exp(-x*x/(w*w)),smooth=(v,l,h)=>T.MathUtils.smoothstep(v,l,h)
const opening=[1413,1423,1422,1421,1420,1424,1425,1429,1589,1623,1426,1427,1428,1418,1417,1416,1585,1415,1414,1419]
const handCount=1669, twist=17
// y relative to wrist, ulnar/radial and anterior radii, lateral & forward shifts
const sections=[
 [34,22.3,30.4,0,0],[45,22.8,30.7,0,0],[62,24,31.3,0,0],[85,26,32.2,.1,.1],
 [116,29.5,33.4,.3,0],[149,34,36,.6,0],[181,37,39.3,1.1,.4],[209,38.6,41.2,1.3,1.5],
 [226,37.5,39.5,.7,1.8],[241,34.6,35.6,.3,-.5],[250,33.2,34,0,-2],[258,32.6,34.6,0,-3],
 [264,32,34,0,-3],[270,31.8,33.9,0,-2.1],[279,32.4,34.7,-.2,-1.1],[291,33,35,-.6,-.3],
 [310,35.5,37.8,-.4,0],[336,38,41,.3,.3],[366,42,46,.7,.8],[405,45.2,49.4,.7,1.7],
 [447,46.7,51.3,.3,.7],[473,48.6,53.4,1,-.3],[507,51.6,54.6,3.1,.1],[541,52.3,53.6,3.2,.6],
 [565,49.6,49.5,.7,0],[582,44,44,-3.7,-.5],[596,35,37,-9.7,-1.3],[605,24,27,-17,-1.7],
 [611,14,15,-21,-2],[613,5,6,-23,-2]
]
function controlNet(){
 const points=[],faces=loops.filter(f=>f.every(i=>i<handCount))
 for(let i=0;i<handCount;i++){
  let [x,y,z,...codes]=cage[i]
  const v=new Float64Array(21)
  v.set([x*.01,y*.01,z*.01])
  for(const code of codes){
   let j=code>>8
   if(j===1)j=twist
   v[3+j]=(code&255)/255
  }
  points.push(v)
 }
 let ring=opening
 for(const [y,w,d,cx,cz] of sections){
  const last=ring
  ring=[]
  for(let k=0;k<20;k++){
   const a=PI*(1/6-k/10),u=cos(a),v=sin(a)
   // Brachioradialis bends around the radial side of the elbow.
   const flex=bell(y-191,67)*bell(u-.76,.34)*max(0,v)
   const triceps=bell(y-379,81)*max(0,-v)
   const radius=1+.094*flex+.045*triceps+.049*bell(y-408,72)*max(0,v)**2
   const point=new Float64Array(21)
   const fold=bell(y-262,8)*max(0,v)**3
   point.set([cx+u*w*radius,y-3.8*v*bell(y-262,21),cz+v*d*radius-3*fold-2.6*bell(y-256,12)*max(0,-v)**5])
   // The skin over the elbow tip travels with the ulna. Use a broader
   // transition at the inner crease. Twist tapers gently to zero before it.
   const upper=smooth(y,227-13*v,289+6*v)
   const rolled=(1-upper)*(1-smooth(y,42,246))
   point[3]=upper
   point[4]=1-upper-rolled
   point[3+twist]=rolled
   ring.push(points.length)
   points.push(point)
  }
  ring.forEach((n,i)=>{const j=(i+1)%20;faces.push([last[i],last[j],ring[j],n])})
 }
 faces.push(ring)
 return {points,faces}
}

// Catmull–Clark limit approximation, including the joint weight channels.
function subdivide({points,faces}){
 const edges=new Map(),corners=points.map(()=>[]),refined=[],tri=[]
 function acc(v,p,w){for(let i=0;i<21;i++)v[i]+=p[i]*w}
 function key(i,j){return min(i,j)*points.length+max(i,j)}
 const centres=faces.map((f,index)=>{
  const v=new Float64Array(21)
  f.forEach((i,k)=>{
   const j=f[(k+1)%f.length],id=key(i,j)
   if(!edges.has(id))edges.set(id,{i,j,adj:[],newIndex:points.length+faces.length+edges.size})
   edges.get(id).adj.push(index)
   corners[i].push([j,index])
   acc(v,points[i],1/f.length)
  })
  return v
 })
 corners.forEach((ring,i)=>{
  const n=ring.length,p=new Float64Array(21)
  acc(p,points[i],(n-2)/n)
  for(const [j,fi] of ring){
   acc(p,points[j],1/n/n)
   acc(p,centres[fi],1/n/n)
  }
  refined.push(p)
 })
 refined.push(...centres)
 for(const {i,j,adj} of edges.values()){
  if(adj.length!==2)throw Error('手腕开边')
  const v=new Float64Array(21)
  for(const x of [points[i],points[j],centres[adj[0]],centres[adj[1]]])acc(v,x,.25)
  refined.push(v)
 }
 faces.forEach((f,index)=>f.forEach((i,k)=>{
  const next=edges.get(key(i,f[(k+1)%f.length])).newIndex
  const prev=edges.get(key(i,f[(k+f.length-1)%f.length])).newIndex
  const mid=points.length+index
  tri.push(i,next,mid,i,mid,prev)
 }))
 const joints=[],weights=[]
 for(const p of refined){
  const ids=Array.from({length:18},(_,i)=>i).sort((i,j)=>p[3+j]-p[3+i]).slice(0,4)
  const sum=ids.reduce((a,i)=>a+p[3+i],0)
  joints.push(...ids)
  for(const j of ids)weights.push(p[3+j]/sum)
 }
 return {refined,tri,joints,weights}
}
let topology
const handSizes=[
 [.99,1.04],[.89,.995],[.91,1.025],[.963,1.045],[1.055,1.02],[1.015,1.015],[.887,1.02],[1.05,1.045]
]
// Forearm relief in the bind pose. The two styloids differ in height,
// with the ulnar head nearer the little finger, away from the flexor pads.
const relief=[.88,.61,.73,.83,1.08,1.04,.74,1.]
const thickness=[.98,.88,.88,.955,1.05,1.02,.88,1.045]

function skin(c,arm){
 const {refined,tri,joints,weights}=topology??=subdivide(controlNet())
 const {s,upper,fore,hand}=arm,width=thickness[c.id],bare=c.id===1
 const [palm,length]=handSizes[c.id]
 const positions=[],tones=[],uv=[]
 for(let i=0;i<refined.length;i++){
  let [x,y,z]=refined[i]
  const axisZ=Math.min(y,260)
  // Shape each metacarpal rather than scaling the phalanges as a group.
  const dorsal=smooth(x,0,9)*bell(y+57,39)
  const centre=y<0?0:y<260?-2*y/260:-2-38*(y-260)/307
  const depth=y<0?0:y<260?-28*axisZ/260:-28+18*(y-260)/307
  let vein=0
  for(let k=0;k<4;k++){
   const line=[31,10,-11,-31][k]
   const d=z-line*(.54+.46*smooth(-y,5,81))-1.2*sin(c.id*.93+k-y*.043)
   x+=dorsal*bell(d,3.2)*1.35+smooth(x,1,8)*bell(y+85,9)*bell(z-line,6.4)*1.4
   vein+=dorsal*bell(d-5.7,1.95)
  }
  // Distal nail plates follow the same subdivided cage and weights as
  // their finger. Keep the flexor pads untouched where they meet a grip.
  const j=joints[4*i]
  let nail=0,tip=0,crease=0,knuckle=0
  if(j>=3&&j<15){
   const base=3+3*Math.floor((j-3)/3),dz=z-pivots[base][2]
   const back=smooth(x,1,5)*bell(dz,8.6)
   for(let k=base;k<base+3;k++){
    const d=y-pivots[k][1]+.047*dz
    crease+=back*(bell(d,1.48)+.57*bell(d+3,1.1))
    knuckle+=back*bell(d,k===base?8:5)
   }
   if(j===base+2){
    const d=pivots[j][1]-y,w=j===14?5.2:6.1
    nail=smooth(x,1.6,4.5)*smooth(d,4.4+.073*dz*dz,6.4+.073*dz*dz)*(1-smooth(abs(dz),w-1,w))
    tip=nail*smooth(d,j===14?14:16,j===14?16:18)
   }
   x+=.82*knuckle-.42*crease+.39*nail
  }else if(j===16){
   nail=smooth(z,51.8,54.4)*smooth(-y,63,68)*(1-smooth(abs(x+28),6,9))
   tip=nail*smooth(-y,80,83)
  }
  const u=smooth(y,0,60),rad=palm+(width-palm)*u
  const rise=smooth(y,7,21)*(1-smooth(y,190,241))
  const ridge=relief[c.id]*rise
  const radial=bell(y-36,14)*bell(z-27,9.3)
  const ulna=bell(y-31,13)*bell(z+23,12)*smooth(x,0,13)
  const tendon=bell(z-.091*y-3,5.2)+.59*bell(z+.071*y+11,4.8)
  const flexor=bell(y-171,56)*smooth(z,0,23)
  x+=ridge*(1.42*ulna+.81*radial+.82*bell(y-62,55)*smooth(x,8,19)*tendon+
    1.51*flexor*smooth(x,7,23))
  z+=ridge*(1.91*radial-1.34*ulna+1.22*flexor)
  vein+=.68*rise*smooth(x,8,24)*bell(z+4*sin(.043*y+c.id)-.107*y+5,2.9)
  // Only Zhou has a bare shoulder. The hidden deltoid contracts under a sleeve.
  const inset=bare?1-.078*smooth(y,272,381):1-.31*smooth(y,413,562)
  const inner=bare?0:Math.max(0,y-537)*.49
  positions.push(
   upper.position.x+.04*s+s*(centre+x*rad*inset)*.001,
   .871+(y*(y<0?length:1)-inner)*.001,
   .01+(depth+z*rad*inset)*.001
  )
  const flushed=bell(y-257,25)*.55+bell(y+91,12)*.57+smooth(-y,107,160)*.64+smooth(-x,4,14)*bell(y+40,66)*.48
  // The turnback shades the skin close to its edge. This term follows
  // the garment length and falls off along the arm, not the world Y axis.
  const cuffLine=[0,0,455,12,5,180,3,188][c.id]
  const contact=c.id===0||bare?0:.17*bell(y-cuffLine,22)*smooth(y,-6,12)
  const dye=.96+.014*sin(x*.1+z*.12)*sin(y*.153)+.012*sin(z*.21+y*.08+x*.32+c.id)-contact
  const cavity=1-.072*smooth(y,449,545)*smooth(-x,0,45)-.036*bell(y-261,12)-.065*bell(y+1,2.4)
  const warm=.014*sin(.115*y+.07*z+c.id)+.011*sin(.078*z+.027*y)
  const inside=rise*smooth(-x,0,17)
  const tint=dye*cavity*(1-.22*crease+.04*knuckle+.20*tip+.034*inside+.027*ulna)

  tones.push(tint*(1+warm+.047*flushed+.158*nail-.073*vein),tint*(1-.26*warm-.107*flushed+.186*nail-.15*knuckle-.027*vein),tint*(1-.39*warm-.081*flushed+.307*nail-.101*knuckle))
  // Reserve the final texture strip for smooth keratin.
  const skinU=(z-.42*x+96)/240
  uv.push(skinU+(.952-skinU)*nail,(y+.22*x)/51)
 }
 const g=new T.BufferGeometry()
 g.setIndex(s<0?[...tri].reverse():tri)
 for(const [name,v,n] of [['position',positions,3],['color',tones,3],['uv',uv,2],['skinWeight',weights,4]])g.setAttribute(name,new T.Float32BufferAttribute(v,n))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 g.computeVertexNormals()
 return g
}

function material(c){
 let seed=1071+c.id*317
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5
 const size=256,pixels=new Uint8Array(size*size*4)
 for(let i=0;i<pixels.length;i+=4){
  const pore=random(),grain=random()
  const plate=(i/4)%size>size*.79
  const arc=(i/4)%size/size*PI*2,j=Math.floor(i/(4*size))/size*PI*2
  const skinLines=sin(33*j+4*sin(9*arc)+2*sin(13*j-8*arc))
  pixels[i]=plate?127:127+34*grain-86*pore**2+5*skinLines
  pixels[i+1]=plate?125:212-30*pore+18*grain+9*sin(5*j+2*arc)+5*skinLines
  pixels[i+2]=140
  pixels[i+3]=255
 }
 const texture=new T.DataTexture(pixels,size,size)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=texture.needsUpdate=true
 const roughness=[.726,.756,.74,.72,.768,.752,.731,.744][c.id]
 const m=new T.MeshStandardMaterial({name:'手臂 · 肤色',color:c.skin,vertexColors:true,roughness,bumpMap:texture,bumpScale:c.id===0?.000054:.000068,roughnessMap:texture})
 return m
}

export function bindArms(c,r,bone){
 for(const a of r.arms){
  const {upper,fore,hand,s}=a
  const [palm,length]=handSizes[c.id]
  const joints=[upper,fore,hand],prefix=s<0?'Right':'Left'
  const names=['Index','Middle','Ring','Little','Thumb']
  for(let j=3;j<17;j++){
   const i=Math.floor((j-3)/3),part=(j-3)%3
   const previous=part===0?2:j-1
   const delta=pivots[j].map((x,k)=>.001*(x-pivots[previous][k]))
   joints.push(bone(joints[previous],prefix+names[i]+(part+1),s*delta[0]*palm,delta[1]*length,delta[2]*palm))
  }
  a.twist=bone(fore,prefix+'Radius',hand.position.x,hand.position.y,hand.position.z)
  joints.push(a.twist)
  a.joints=joints
  const mesh=new T.SkinnedMesh(skin(c,a),material(c))
  mesh.name=prefix+' 素体 · 肩腕掌指'
  mesh.castShadow=mesh.receiveShadow=true
  mesh.frustumCulled=false
  r.root.add(mesh)
  r.root.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(joints))
  a.mesh=mesh
  a.radius=thickness[c.id]
  a.palm=palm
  a.palmLength=length
 }
}
