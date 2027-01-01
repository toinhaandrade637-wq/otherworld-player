// GNM Head v4, group 16 (eye_sockets). One orbit, starting at the nasal
// canthus and travelling along the upper lid. The paired orbit has the same
// ordering. All positions and motion below come from the fitted head in mm.
import * as T from '../r8/three.js'

const loop=[
 555,558,561,562,609,1039,1038,1037,1036,1035,
 1034,1033,1032,1031,1030,1028,1029,1040,1043,1041,
 1042,432,433,1027,1026,1025,1024,1023,1022,1021,
 1020,1019,1018,1017,1016,620,545,546,549,552
]
const {sin,cos,PI}=Math
const V=(...p)=>new T.Vector3(...p)
// Length, upward curl, upper follicle count and hair pigment.
const traits=[
 [6.12,.54,78,0x241715],[7.35,.64,86,0x221517],
 [7.05,.57,89,0x241719],[6.07,.50,72,0x231817],
 [5.54,.45,64,0x30201b],[5.42,.43,66,0x301b18],
 [6.15,.55,67,0x36241e],[5.68,.49,71,0x2d1f19]
]

function batch(){
 const positions=[],colors=[],blink=[],smile=[],indices=[]
 function add(p,b,s,color){
  const i=positions.length/3
  positions.push(...p);colors.push(...color)
  blink.push(...b);smile.push(...s)
  return i
 }
 function quad(a,b,c,d){
  indices.push(a,b,d,b,c,d)
 }
 function attach(parent,name,roughness,specularIntensity){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  g.morphTargetsRelative=true
  g.morphAttributes.position=[blink,smile].map((values,i)=>{
   const a=new T.Float32BufferAttribute(values,3)
   a.name=i?'smile':'blink'
   return a
  })
  if(name==='Lid margin'){
   // The wet ridge changes its reflection as the eyelids meet.
   const temp=new T.BufferGeometry().setIndex(g.index)
   g.morphAttributes.normal=g.morphAttributes.position.map(offset=>{
    const p=g.attributes.position.clone()
    for(let i=0;i<p.array.length;i++)p.array[i]+=offset.array[i]
    temp.setAttribute('position',p)
    temp.computeVertexNormals()
    const delta=temp.attributes.normal.clone()
    for(let i=0;i<delta.array.length;i++)delta.array[i]-=g.attributes.normal.array[i]
    return delta
   })
  }
  const material=new T.MeshPhysicalMaterial({roughness,specularIntensity,vertexColors:true,side:T.DoubleSide})
  material.name=name
  const mesh=new T.Mesh(g,material)
  mesh.name=name;parent.add(mesh)
  return mesh
 }
 return {add,quad,attach}
}

// Freeze the arc-length parameter in the open pose. Interpolate the two
// relative shape keys with the very same weights as the root position.
export function lid(g,side,upper){
 const attrs=[g.attributes.position,...g.morphAttributes.position.slice(0,2)]
 const nodes=[],distance=[0]
 for(let j=0;j<=20;j++){
  const index=loop[upper?j:(40-j)%40]+(side<0?6128:0)
  const node=attrs.map(a=>V().fromBufferAttribute(a,index))
  if(j)distance.push(distance[j-1]+node[0].distanceTo(nodes[j-1][0]))
  nodes.push(node)
 }
 const arc=distance.map(n=>n/distance[20])
 function sample(t){
  const i=arc.findIndex(v=>v>=t)
  const f=(t-arc[i-1])/(arc[i]-arc[i-1])
  return nodes[i-1].map((v,k)=>v.clone().lerp(nodes[i][k],f))
 }
 return {nodes,arc,sample}
}

// Two cross-sections cast in the same ring. The strip of tear fluid
// has a shallower reflecting slope than the lower lid beneath it.
function margin(out,path,upper,skin,c){
 // Follow a continuous roll from the buried conjunctiva, through
 // the meniscus, to the broad lid pad. Carry both pose offsets to the
 // skin-side flange so the strip cannot leave a bright floating outline.
 const edge=upper?[[0,-.41],[-.17,.02],[-.34,.61],[-.29,1.13],[-.16,1.41],
   [.07,1.53],[.38,1.48],[.75,1.23],[1.13,.97],[1.56,.51],[2.13,-.32]]:
  [[.08,-1.18],[.23,-.68],[.28,-.27],[.25,.07],[.15,.29],
   [-.03,.50],[-.29,.58],[-.58,.52],[-.91,.35],[-1.23,.02],[-1.85,-.69]]
 const width=edge.length
 const lining=new T.Color(upper?0x945c52:0xce8f80).lerp(skin,upper?.36:.62)
 const outer=new T.Color(upper?0x522e28:0xba766b).lerp(skin,upper?.15:.63)
 const nasal=new T.Color([0xa5635c,0xcb8177,0xd68b82,0xa46960,0xad675c,0xb3655b,0xbe776c,0x9e564e][c.id])
 const strength=[1.00,.86,1.1,.91,1.05,1.15,.93,.96][c.id]
 const blend=T.MathUtils.smoothstep
 for(const [i,[p,b,s]] of path.nodes.entries()){
  const t=path.arc[i],scale=(.12+.88*sin(PI*t)**.45)*strength
  for(const [j,[y,z]] of edge.entries()){
   const innerSide=1-blend(t,.08,.29),pad=Math.exp(-((t-.115)**2)/.003)
   // The medial corner fans into a small folded pad. Its thickness
   // contracts during closure, without sliding off the margin.
   const swell=upper?0:pad*sin(j*PI/(width-1))
   const flank=blend(j,upper?5:4,width-1)
   const color=lining.clone().lerp(outer,blend(j,2,5)*(1-flank))
     .lerp(nasal,innerSide*.76).lerp(skin,.08+.92*flank)
   // The curved margin absorbs warm reflected light from adjacent skin.
   // Compensate only for the lower rim rolling away from the illuminant.
   if(!upper)color.multiplyScalar(1+.21*blend(j,4,6)*(1-flank))
   const point=p.clone().add(V(0,y*scale+swell*.82,z*scale+swell*.52))
   const k=out.add(point,b.clone().add(V(0,-.65*swell,-.38*swell)),s,color)
   if(i&&j)out.quad(k-width-1,k-1,k,k-width)
  }
 }
}

function fibres(out,path,c,side,upper){
 const [length,curl,density,hex]=traits[c.id]
 const low=c.detail==='preview',steps=low?4:6
 const count=Math.round(density*(low?.65:1)*(upper?1:.38))
 const skin=new T.Color(c.skin??0xd5a995)
 let seed=3719+c.id*71+(upper?179:0)+side*57
 function noise(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return seed/2147483648-1
 }
 for(let i=0;i<count;i++){
  const fraction=(i+.5+.31*noise())/count
  const t=.155+.795*fraction
  const [root,b,s]=path.sample(t)
  const bow=sin(PI*t)
  const group=Math.floor(i/3),gather=(i%3-1)*.031
  const fan=side*(.95*(t-.46)+.083*sin(group*4.35)+.031*noise()-gather)
  const curve=[-.024,.072,.125,-.107,-.061,.026,.057,-.028][c.id]
  const bend=upper?curl*.84+curve*.78+.055*noise()+.064*sin(group*.49):-.17+.045*noise()
  const inclination=upper?-.125+.05*noise():-.24+.08*noise()
  const size=length*(upper?.91:.47)*(.45+.6*bow+.13*noise())
  // Thickness is independent of length. Taper lashes under a cap
  // sooner so the shadowed upper eyelid retains a continuous rim.
  // The Lin Xu studio fibre baker extracts centre lines from these
  // triangles. Keep his rest cage bit-identical across both pipelines.
  const radius=c.id===0?(upper?.107:.064)*(1+.21*noise())*(low?1.21:1)
    :(upper?.087:.048)*(1+.25*noise())*(low?1.29:1)
    *[1.0,1.03,1.06,.97,.94,.96,1.03,.99][c.id]
  const dye=new T.Color(hex).multiplyScalar((upper?1.23:2.75)*(.91+.26*noise()))
  // Roots start inside the fleshy rim. Rolling the upper shafts down on a
  // blink keeps the tips moving even where the canthus itself hardly moves.
  root.y+=bow*(upper?-.06:-.42)+.08*noise()
  root.z+=bow*(upper?1.24:.48)
  let prior
  for(let k=0;k<=steps;k++){
   const f=k/steps,d=size*f
   const color=dye.clone().lerp(skin,(upper?.055:.24)+.19*f*f)
   const p=root.clone().add(V(fan, inclination+bend*f,.98-.14*f).multiplyScalar(d))
   const close=b.clone().add(V(0,upper?-.72:-.035,upper?-.13:0).multiplyScalar(d*bow))
   const axis=V(fan,inclination+2*bend*f,.98-.28*f).normalize()
   const across=V(0,1,0).cross(axis).normalize()
   const up=axis.clone().cross(across)
   const r=radius*(c.id===0?1-.81*f**1.42:1-.93*f**1.39)
   let first
   for(let j=0;j<3;j++){
    const a=2*PI*j/3
    const vertex=p.clone().addScaledVector(across,r*cos(a)).addScaledVector(up,r*sin(a))
    const index=out.add(vertex,close,s,color)
    if(!j)first=index
   }
   if(k)for(let j=0;j<3;j++){
    const next=(j+1)%3
    out.quad(prior+j,prior+next,first+next,first+j)
   }
   prior=first
  }
 }
}

export function addCilia(c,parent,face){
 const hair=batch(),tear=batch(),skin=new T.Color(c.skin??0xd5a995)
 for(const side of [-1,1])for(const upper of [true,false]){
  const path=lid(face.geometry,side,upper)
  margin(tear,path,upper,skin,c)
  fibres(hair,path,c,side,upper)
 }
 const line=tear.attach(parent,'Lid margin',.47,.26)
 // Avoid the shadow map quantizing this sub-millimetre fold onto itself.
 // A camera-independent analytic lid occlusion is applied to the globe.
 line.userData.sparseRoots=true
 const lashes=hair.attach(parent,'Cilia',.78,.17)
 // Opposite sides of a fine triangular shaft each contribute a fraction
 // of its integrated area. Preserve the wet rim behind the finer tips.
 Object.assign(lashes.material,{transparent:true,opacity:.31,depthWrite:false,forceSinglePass:true})
 // Subpixel fibres cast a filtered shade in the globe material. Hard
 // triangle shadows would flicker with the sampling grid at portrait scale.
 lashes.userData.sparseRoots=true
 return (blink=0,smile=0)=>{
  for(const mesh of [line,lashes]){
   mesh.morphTargetInfluences[0]=blink
   mesh.morphTargetInfluences[1]=smile
  }
 }
}
