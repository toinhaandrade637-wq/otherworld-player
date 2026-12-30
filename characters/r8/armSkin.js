// Connected MakeHuman hand + tailored limb cage. See ../ARM.md.
// Subdivide the cage and skin weights together; two mirrored instances use
// the same refined topology. Distances in the authored data are mm.
import {dermis} from './epidermis.js'
import * as T from './three.js'
import {cage,loops,pivots} from './armCage.js'
const {abs,exp,sin,cos,min,max,sqrt}=Math
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const gaussian=t=>exp(-t*t)
const jointCount=pivots.length
let built
function refine(){
 const n=cage.length,points=cage.map(v=>{
  const a=new Float64Array(3+jointCount)
  for(let i=0;i<3;i++)a[i]=v[i]*.01
  for(let i=3;i<v.length;i++)a[3+(v[i]>>8)]=(v[i]&255)/255
  return a
 })
 function sum(a,b,k){for(let j=0;j<a.length;j++)a[j]+=k*b[j]}
 const adj=points.map(()=>[]),edges=new Map(),triangles=[],data=[]
 // A closed manifold has exactly one opposing half-edge for every edge.
 function edge(a,b){return max(a,b)*n+min(a,b)}
 loops.forEach((f,i)=>{
  const mid=new Float64Array(3+jointCount)
  f.forEach((a,j)=>{
   const b=f[(j+1)%f.length],key=edge(a,b)
   sum(mid,points[a],1/f.length)
   adj[a].push([b,n+i])
   if(!edges.has(key))edges.set(key,{a,b,index:n+loops.length+edges.size,faces:[]})
   edges.get(key).faces.push(n+i)
  })
  data.push(mid)
 })
 for(let i=0;i<n;i++){
  const q=points[i],d=adj[i].length,r=new Float64Array(q.length)
  sum(r,q,(d-2)/d)
  for(const [other,face] of adj[i]){
   sum(r,points[other],1/(d*d));sum(r,data[face-n],1/(d*d))
  }
  data.push(r)
 }
 const refined=data.slice(loops.length).concat(data.slice(0,loops.length))
 for(const {a,b,faces} of edges.values()){
  if(faces.length!==2)throw Error('臂腕网格存在断边')
  const r=new Float64Array(3+jointCount)
  for(const x of [points[a],points[b],refined[faces[0]],refined[faces[1]]])sum(r,x,.25)
  refined.push(r)
 }
 loops.forEach((f,i)=>f.forEach((a,j)=>{
  const next=edges.get(edge(a,f[(j+1)%f.length])).index
  const prev=edges.get(edge(a,f[(j+f.length-1)%f.length])).index
  triangles.push(a,next,n+i,n+i,prev,a)
 }))
 const links=refined.map(r=>{
  const ids=Array.from(pivots.keys()).sort((i,j)=>r[3+j]-r[3+i]).slice(0,4)
  const total=ids.reduce((q,j)=>q+r[3+j],0)
  return ids.map(j=>[j,r[j+3]/total])
 })
 return {triangles,refined,links}
}
function limb(c,arm){
 const {upper,lower,hand,side:s}=arm
 const chains=[upper,lower,hand]
 for(let k=0;k<4;k++)for(let d=0;d<3;d++)chains.push(hand.getObjectByName('finger '+k+' / '+d))
 chains.push(hand.getObjectByName('thumb'),hand.getObjectByName('thumb distal'))
 // The fitting shell is solely for tailoring. The visible limb spans
 // from the deltoid to all five fingertips in one surface.
 const tone='surface '+new T.Color(c.skin).getHexString()
 for(const bone of [upper,lower])for(const child of [...bone.children]){
  if(child.isMesh&&child.material.name===tone){bone.remove(child);child.geometry.dispose()}
 }
 const {triangles,refined,links}=built??=refine(),n=refined.length
 const pos=new Float32Array(n*3),rgb=new Float32Array(n*3),indices=new Uint16Array(n*4),weights=new Float32Array(n*4)
 const size=hand.scale.x,thick=c.female?.89:c.id===4?1.1:1
 const bare=c.id===1&&c.episode===0||c.id===2&&c.episode===2
 for(let v=0;v<n;v++){
  let [x,y,z]=refined[v]
  const width=size+(thick-size)*smooth((y-8)/62)
  const trim=bare?1:1-.35*smooth((y-443)/129)
  const upperArm=smooth((y-574)/45)
  // The deltoid rolls inwards under the neckline. Only a sleeveless
  // shoulder exposes the upper cap.
  if(bare){
   x-=upperArm*(c.id===1?14:6)
   y+=(c.id===1?7:4)*upperArm-9*smooth((x+20)/56)*smooth((y-506)/112)
  }else{
   // Occluded shoulder mass stays inside the sleeve head. Compress only
   // the covered cap past the proximal limit; keep the surface closed.
   y-=Math.max(0,y-451)*.66
  }
  // Soft pads curve around the extensor tendons at the back of the hand.
  let vascular=0
  if(y>-102&&y<35){
   const f=smooth((5-y)/82)
   for(let axis of [31,10,-11,-31]){
    const t=z-axis*(.52+.48*f)-1.6*sin(y*.033+c.id)
    const pad=gaussian(t/8.9)*gaussian((y+84+.09*axis)/11)
    const tendon=gaussian(t/3.8)*gaussian((y+47)/34)
    const lit=smooth((x-2)/9)
    x+=lit*(1.72*pad+1.1*tendon)
    vascular+=.5*pad+.48*gaussian((t+5)/3.2)*gaussian((y+42)/37)*lit
   }
  }
  const k=v*3
  pos[k]=x*s*width*trim*.001;pos[k+1]=(y*(1+(size-1)*(1-smooth(y/25)))-583)*.001;pos[k+2]=z*width*trim*.001
  const joint=links[v][0][0]
  let nail=0,flush=0
  if(y<0){
   const knuckle=gaussian((y+87-.19*min(0,z))/10)
   const bed=joint===16?(-x+z-66)/1.8:(x-3.3)/1.45
   const reach=joint===16?-y-63:-y-([150,158,149,128][Math.floor((joint-3)/3)]||500)
   if([5,8,11,14,16].includes(joint))nail=smooth(bed)*smooth(reach/5)
   flush=.51*knuckle+.59*(1-smooth((y+135)/48))+.44*(1-smooth((x+8)/13))
  }else flush=.34*gaussian((y-263)/34)
  const elbow=gaussian((y-262)/36)
  flush+=.4*elbow+.34*vascular+.35*gaussian((y-17)/16)
  const mottling=sin(z*.22+x*.16+y*.065)*sin(x*.34-y*.13+c.id)
  const m=(.78+.048*mottling+.025*sin(y*.146+z*.25)*sin(x*.54-y*.068))*(1-.049*elbow)
  rgb[k]=m*(1+.045*flush+.18*nail);rgb[k+1]=m*(1-.143*flush+.09*nail);rgb[k+2]=m*(1-.097*flush+.17*nail)
  for(let i=0;i<4;i++){
   const [j,w]=links[v][i];indices[v*4+i]=j;weights[v*4+i]=w
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(s===1?triangles:triangles.slice().reverse())
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(rgb,3))
 g.computeVertexNormals()
 const skin=new T.MeshPhysicalMaterial({
  name:'手臂 · 肌肤',color:c.skin,roughness:.56,metalness:0,vertexColors:true,
  clearcoat:.055,clearcoatRoughness:.25,ior:1.39,specularIntensity:.3,
  sheen:.065,sheenRoughness:.54
 })
 skin.sheenColor?.setRGB(.52,.17,.12)
 const mesh=new T.Mesh(g,skin)
 const coordinates=new Float32Array(n*2),rest=new Float32Array(n*3)
 for(let j=0;j<n;j++){
  const [x,y,z]=refined[j]
  rest.set([x,-y,z],j*3)
  coordinates[j*2]=(z-.63*x)/72;coordinates[j*2+1]=(y+.319*x)/72
 }
 const relief=dermis(c.id)
 // Deposit pigment, pore slope and lipids into separate channels.
 const buf=relief.image.data
 for(let j=0;j<buf.length;j+=4){
  const tone=buf[j]-128,dot=buf[j+1],grain=buf[j+2]-128
  buf[j]=max(0,min(255,128+grain+.13*tone))
  buf[j+1]=max(0,min(255,200+.25*tone-.2*grain))
  buf[j+2]=max(0,min(255,128+tone*.67-dot*.51+grain*.46))
 }
 g.setAttribute('uv',new T.BufferAttribute(coordinates,2))
 skin.bumpMap=skin.roughnessMap=relief;skin.bumpScale=.000061;skin.roughness=.64
 // The fold field follows the skin in bind coordinates. Each phalanx
 // has its own flexion centre. Average very narrow ridges as focus recedes.
 g.setAttribute('handMM',new T.BufferAttribute(rest,3))
 skin.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 handMM; varying vec3 handBind;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nhandBind=handMM;')
  shader.fragmentShader=`varying vec3 handBind;
   float lineProfile(float d,float w,float px){
    float k=w*w+px*px*.22;
    return w*inversesqrt(k)*exp(-d*d/k);
   }
   float gentle(float d,float w){return exp(-d*d/(w*w));}
   `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 grain=texture2D(roughnessMap,vRoughnessMapUv).rgb;
   diffuseColor.rgb*=1.+vec3(.112,.168,.163)*(grain.b-.5);
   float x=handBind.x,y=handBind.y,z=handBind.z;
   float palm=1.-smoothstep(-8.,2.,x);
   float fw=max(.012,length(fwidth(handBind.yz)));
   float wobble=(grain.b-.5)*.59+.085*sin(y*.91+z*1.3);
   float crease=0.;
   if(y>-13. && y<178. && fw<6.){
    // Thenar crease, proximal and distal transverse creases and the wrist.
    float aa=z-2.-.0135*(y-29.)*(y-29.)+wobble;
    float bb=y-53.+.32*z-.0023*z*z+wobble;
    float cc=y-68.-.11*z+.006*z*z+wobble;
    float dd=y+1.2-.002*z*z+wobble;
    float a=gentle(y-36.,24.)*lineProfile(aa,.51,fw);
    float b=gentle(z-5.,23.)*(lineProfile(bb,.53,fw)+.34*lineProfile(bb-1.7,.22,fw));
    float c=gentle(z+13.,21.)*lineProfile(cc,.56,fw);
    float d=gentle(z,23.)*(lineProfile(dd,.62,fw)+.42*lineProfile(dd+3.8,.37,fw));
    crease=palm*(a+b+c+.59*d);
    vec4 digit=z>20.55?vec4(31.,86.,124.,150.):z>-.5?vec4(10.1,89.5,130.5,158.5):z>-21.?vec4(-11.1,85.,124.,150.):vec4(-30.9,78.,109.,129.);
    float u=z-digit.x;
    float fl=y-.021*u*u+wobble;
    float pit=fl-digit.z;
    float band=gentle(u,7.2)*smoothstep(67.,89.,y);
    float flex=lineProfile(pit,.54,fw)+.65*lineProfile(pit-2.3+.08*u,.4,fw)+.6*lineProfile(fl-digit.w,.47,fw)+.56*lineProfile(fl-digit.y-7.,.52,fw);
    float outer=lineProfile(pit+1.8,.35,fw)+.8*lineProfile(pit-1.3,.36,fw)+.42*lineProfile(fl-digit.w+1.,.29,fw);
    crease+=band*mix(.43*outer,flex,palm);
    float flush=band*(gentle(pit,6.)+.53*gentle(fl-digit.w,4.));
    diffuseColor.rgb*=1.+vec3(.032,-.053,-.041)*flush;
    diffuseColor.rgb*=1.-vec3(.155,.214,.184)*min(1.4,crease);
   }
  `).replace('#include <normal_fragment_maps>',`
   vec2 foot=max(vec2(.000085),vec2(length(dFdx(vViewPosition)),length(dFdy(vViewPosition))));
   vec2 folds=vec2(dFdx(crease),dFdy(crease));
   normal=perturbNormalArb(-vViewPosition,normal,(dHdxy_fwd()-.000045*folds)/foot,faceDirection);
  `)
 }
 skin.customProgramCacheKey=()=> 'arm-hand-flexion-r9'
 mesh.name=(s<0?'右':'左')+'臂 · 连续蒙皮'
 mesh.castShadow=mesh.receiveShadow=true
 upper.add(mesh)
 const bind=pos.slice(),restNormal=g.attributes.normal.array.slice()
 const inv=pivots.map(([x,y,z],j)=>{
  const pivot=new T.Vector3(x*s*.001,y*.001,z*.001)
  const axis=new T.Quaternion()
  if(j>=15)axis.setFromUnitVectors(new T.Vector3(0,-1,0),new T.Vector3(-10*s,-38,17).normalize())
  // Coordinates in upper arm space. Wrist and its descendants inherit
  // the actor's hand scale once, including the upper row of the palm.
  const u=j<2?1:size
  pivot.multiplyScalar(u);pivot.y-=.583
  return new T.Matrix4().compose(pivot,axis,new T.Vector3(u,u,u)).invert()
 })
 // Fit the IK contact radii to these exact, subdivided fingertips.
 const samples=chains.map(()=>[]),pt=new T.Vector3()
 for(let v=0;v<n;v++){
  const joint=indices[4*v]
  if(joint<3||weights[4*v]<.62)continue
  pt.fromArray(bind,v*3).applyMatrix4(inv[joint])
  samples[joint].push(pt.x,pt.y,pt.z)
 }
 for(let j=3;j<chains.length;j++)chains[j].contactSamples=Float32Array.from(samples[j])
 mesh.armBinding={bind,restNormal,indices,weights,inv,chains}
 const mats=inv.map(()=>new T.Matrix4()),base=new T.Matrix4()
 // Runtime uses the same four influences as export. CPU evaluation
 // keeps the lightweight renderer, raycasting and silhouette tests in sync.
 return ()=>{
  base.copy(upper.matrixWorld).invert()
  for(let j=0;j<jointCount;j++)mats[j].multiplyMatrices(base,chains[j].matrixWorld).multiply(inv[j])
  for(let v=0;v<n;v++){
   const k=3*v,x=bind[k],y=bind[k+1],z=bind[k+2]
   let a=0,b=0,c=0
   for(let l=4*v;l<4*v+4;l++){
    const w=weights[l];if(w===0)break
    const m=mats[indices[l]].elements
    a+=w*(x*m[0]+y*m[4]+z*m[8]+m[12]);b+=w*(x*m[1]+y*m[5]+z*m[9]+m[13]);c+=w*(x*m[2]+y*m[6]+z*m[10]+m[14])
   }
   pos[k]=a;pos[k+1]=b;pos[k+2]=c
  }
  g.attributes.position.needsUpdate=true
  g.computeVertexNormals();g.computeBoundingSphere()
 }
}
export function skinArms(c,rig){
 const [a,b]=rig.arms.map(arm=>limb(c,arm))
 return ()=>{a();b()}
}
