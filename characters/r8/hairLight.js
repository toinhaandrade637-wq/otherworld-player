// Compact longitudinal directions for the alpha ribbons. Build before
// decimation so a thin wisp and its low-detail copy reflect at the same bend.
import * as T from './three.js'

function combDirection(g){
 const p=g.attributes.position.array,indices=g.index.array
 const t=new Int8Array(p.length)
 for(let j=0;j<indices.length;){
  const first=indices[j]
  let last=first
  // All guides on the translucent layers consist of two-vertex ribs.
  if(indices[j+1]-first!==2)return false
  do{last+=2;j+=6}while(j<indices.length&&indices[j]===last)
  for(let k=first;k<=last;k+=2){
   const i=3*Math.max(k-2,first),e=3*Math.min(k+2,last)
   const x=p[e]+p[e+3]-p[i]-p[i+3],y=p[e+1]+p[e+4]-p[i+1]-p[i+4],z=p[e+2]+p[e+5]-p[i+2]-p[i+5]
   const gain=127/(Math.sqrt(x*x+y*y+z*z)||1)
   for(let s=k*3;s<=k*3+3;s+=3){
    t[s]=Math.round(x*gain);t[s+1]=Math.round(y*gain);t[s+2]=Math.round(z*gain)
   }
  }
 }
 g.setAttribute('shaftDir',new T.Int8BufferAttribute(t,3,true))
 return true
}

// Two shifted Kajiya–Kay lobes. The narrow, nearly neutral reflection and
// broader, warmer internal return travel with the light and eye. Evaluate
// along the comb in vertex space, avoiding extra translucent fragment passes.
// The original sampled pigments remain intact in the exported GLB.
export function lightHair(group){
 const u={value:new T.Vector4(-.49,.45,.74,1)}
 const dir=new T.Vector3()
 const bind=(renderer,scene)=>{
  const key=scene.children.find(o=>o.isDirectionalLight&&o.visible)
  if(!key){u.value.set(0,1,0,0);return}
  dir.subVectors(key.position,key.target.position).normalize()
  u.value.set(dir.x,dir.y,dir.z,Math.min(1.4,key.intensity/1.52))
 }
 const enhance=shader=>{
  shader.uniforms.fibreLight=u
  shader.vertexShader='attribute vec3 shaftDir;\nuniform vec4 fibreLight;\n'+shader.vertexShader.replace(
   '#include <color_vertex>',`#include <color_vertex>
    vec3 shaft = mat3(modelMatrix) * shaftDir;
    shaft *= inversesqrt(max(1.e-10,dot(shaft,shaft)));
    vec3 eyeDir = normalize(cameraPosition - (modelMatrix * vec4(position, 1.)).xyz);
    vec3 halfLine = eyeDir + fibreLight.xyz;
    halfLine *= inversesqrt(max(1.e-5,dot(halfLine,halfLine)));
    float slope = dot(shaft,halfLine);
    float first = slope + 0.077;
    float second = slope - 0.148;
    float glint = exp2(-68. * first*first);
    float spread = exp2(-19. * second*second);
    float crown = smoothstep(-0.058,0.099,position.y);
    float scatter = (0.24 + 0.76*crown) * fibreLight.w;
    float strength = clamp(17. * vColor.g,0.14,0.97);
    vec3 spec = glint*vec3(0.032,0.033,0.035) + spread*vec3(.014,.011,.010);
    vColor.rgb *= 0.86 + 0.16*crown;
    vColor.rgb += scatter*(0.24+strength)*spec;`)
 }
 group.traverse(o=>{
  if(!o.isMesh||!o.material.transparent)return
  if(/^(碎发|Filaments|Flyaways)$/.test(o.name))o.userData.silkLOD=silkLOD
  // Studio strands can use a physical transparent material for restrained
  // cuticle highlights. Keep the directional fibre shader on both material
  // families so the move away from an unlit BasicMaterial does not erase the
  // comb-aligned glint and warm internal return.
  if(!o.material.isMeshBasicMaterial&&!o.material.isMeshPhysicalMaterial)return
  if(!/^(底层发束|表层发束|Locks|Lengths|Wisps|Edges)$/.test(o.name))return
  if(!combDirection(o.geometry))return
  o.userData.silkLOD=silkLOD
  o.onBeforeRender=bind
  o.material.onBeforeCompile=enhance
 })
}

// Spend the existing software vertex budget at the bends rather than
// preserving the same fraction of each lock. Split the largest chord
// error first; a small parametric penalty keeps the UV fade and glints
// sampled along straight runs. Score both edges so rolled locks survive.
function silkLOD(o,ratio,install){
 if(ratio>=1)return
 const g=o.geometry,p=g.attributes.position.array,ix=g.index.array
 const rank=new Float32Array(p.length/6)
 function split(a,b,limit){
  if(b<=a+1)return
  let top=-1,pick=-1
  for(let i=a+1;i<b;i++){
   const f=(i-a)/(b-a)
   let err=0
   for(let k=0;k<6;k++){
    const delta=p[i*6+k]-(p[a*6+k]*(1-f)+p[b*6+k]*f)
    err+=delta*delta
   }
   const x=p[i*6],y=p[i*6+1],z=p[i*6+2]
   // Additional precision at the crown, temples, brow and part.
   const relief=1+8.*Math.max(0,Math.min(1,(y-.10)*30))
    +1.4*Math.max(0,Math.min(1,(Math.abs(x)-.071)*80))
    +1.3*Math.max(0,Math.min(1,(z-.076)*50))
   const quality=relief*(err+f*(1-f)*(b-a)**2*3.e-7)
   if(quality>top){top=quality;pick=i}
  }
  rank[pick]=Math.min(limit,top)
  split(a,pick,rank[pick]);split(pick,b,rank[pick])
 }
 let ribbons=0
 for(let j=0;j<ix.length;){
  const a=ix[j]>>1
  let b=a
  do{b++;j+=6}while(j<ix.length&&ix[j]===b*2)
  rank[a]=rank[b]=Infinity
  split(a,b,Infinity)
  ribbons++
 }
 // Very dense sampled cuts need 1 extra intermediate rib on the most
 // exposed curls. Bound the supplement to 3% of full-detail geometry.
 if(ratio<.4)ratio+=.03
 const cutoff=rank.slice().sort()[Math.floor((1-ratio)*(rank.length-ribbons))]
 const ids=[],indices=[]
 let start=true
 for(let i=0;i<rank.length;i++){
  if(rank[i]<cutoff)continue
  const n=ids.length
  ids.push(2*i,2*i+1)
  if(!start)indices.push(n-2,n,n+1,n-2,n+1,n-1)
  if(rank[i]===Infinity)start=!start
 }
 install(o,ids,indices)
}
