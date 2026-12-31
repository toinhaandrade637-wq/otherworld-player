// One continuous surface up to the skull. All distances are measured in
// torso metres. The lower neckline stays on the original garment pattern.
import * as T from './three.js'
import {loft} from './lower.js'
const {abs,min,max,exp,sin,cos,round}=Math
const bell=(x,width)=>exp(-((x/width)**2))
const fade=(a,b,x)=>{const q=max(0,min(1,(x-a)/(b-a)));return q*q*(3-2*q)}
const tones=[0xc49480,0xe2b19e,0xc89684,0xc5917c,0xad755e,0xca947b,0xe0af9c,0xc29078]

// Use separate linear height/roughness channels. Colour carries only the
// fine variation of dermal pigment. No illumination or crease shadows.
function pores(m,id){
 const n=192,a=new Uint8Array(n*n*4),h=new Uint8Array(n*n*4)
 let state=771+id*1441
 const rand=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const j=4*(y*n+x),r=rand()-.5,k=rand()<.072?rand():0
  const vein=sin((x+2*y)*.13089969)*cos((2*x-y)*.09817477)
  const tone=244+9*r+2*vein-12*k
  a[j]=round(tone+2*vein);a[j+1]=round(tone);a[j+2]=round(tone+.8*vein);a[j+3]=255
  // Roughness is read from the red channel by Three.js. Keep it in the
  // high-linear range so the neck retains a soft tissue rolloff instead of
  // a narrow varnish-like highlight.
  h[j]=round(218+10*r-22*k)
  h[j+1]=round(178+9*vein+58*r+12*k)
  h[j+2]=h[j+3]=255
 }
 function tex(data,srgb){
  const t=new T.DataTexture(data,n,n,T.RGBAFormat)
  t.name=srgb?'颈部肤色微差':'颈部毛孔与粗糙度'
  if(srgb)t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
 }
 m.map=tex(a,true)
 m.bumpMap=m.roughnessMap=tex(h,false)
 m.roughness=.68;m.bumpScale=.000028
}
// The exposed-neck costumes already include the open chest, with vertices
// shared along the neckline. For closed collars refine only the body insert.
function refine(group,c){
 const old=group.children.find(o=>o.isMesh)
 if(!old)return
 const f=c.female?.96:c.id===4?1.07:1
 const sideDepth=c.id===6?.80:c.id===0?.91:1
 // The first neck pass left a long, nearly constant barrel between the
 // clavicles and jaw. Bring the upper insert down by about 8 mm and keep a
 // broader lower trapezius so the neck reads as tissue joining the shoulder.
 const rows=[[.421,.146,.073,-.014,0,.64],[.469,.128,.076,-.014,0,.91],
  [.500,.084,.077,-.018],[.528,.064,.061,-.023],[.551,.056,.055,-.018],
  [.564,.053,.054,-.016],[.579,.052,.058,-.010],[.591,.052,.059,-.009],
  [.623,.057,.064,-.005],[.644,.061,.063,-.007]]
 const replacement=loft(group,old.material,rows,76,{steps:6,warp:(p,dx,dz)=>{
  p[0]*=f
  const x=p[0],y=p[1]
   // The hero head has a narrower side-depth fit. Match only the upper neck
   // to that plane and fade to the authored torso depth before the clavicles,
   // avoiding a triangular cheek-to-neck intersection at yaw 90 degrees.
   p[2]*=1-(1-sideDepth)*fade(.40,.57,y)
  // Let the lower third flare laterally into the clavicle instead of ending
  // as a perfectly round tube under the collar.
  const base=fade(.458,.535,y)
  p[0]*=1+.075*base
  p[2]*=1+.028*base
  // A real throat is a shallow S curve in profile. Add a restrained central
  // hollow through the mid-neck and a small submandibular return at the top
  // instead of presenting a constant-depth cylinder beside the jaw.
  const throat=bell(x,.052)*fade(.478,.56,y)*fade(.632,.56,y)
  const returnLine=bell(x,.052)*fade(.602,.64,y)
  p[2]-=.0062*throat
  p[2]+=.0031*returnLine
  // Give the side silhouette a shallow hyoid-to-larynx return. The prior
  // centre-only hollow vanished from profile and left a straight barrel.
  const hyoid=bell(y-.548,.018),larynx=bell(y-.571,.030),underLarynx=bell(y-.604,.020)
  p[2]+=.0038*hyoid+.0052*larynx-.0027*underLarynx
  if(dz>0){
   const line=.026+(y-.548)*.36
   p[2]+=dz*(.0034*bell(abs(x)-line,.011)*bell(y-.55,.067)
    +(c.female?.00065:.0026)*bell(x-.0006,.011)*bell(y-.548,.011))
  }
 }})
 old.geometry.dispose()
 old.geometry=replacement.geometry
 group.remove(replacement)
}
function finish(mesh,c,insert){
 const g=mesh.geometry,{position:p,color:b}=g.attributes
 // Garment-bound skin has a paired, normal-welded UV seam along the
 // nape. Preserve that weld while recomputing the changed surface.
 const norm=g.attributes.normal
 let weld
 if(!insert){
  weld=norm.array.slice()
  g.computeVertexNormals()
  for(let i=0;i<weld.length;i++)weld[i]-=norm.array[i]
 }
 const m=mesh.material.clone()
 m.name='肤色 · 颈肩'
 mesh.material=m
 const tone=new T.Color(tones[c.id]),src=insert?m.color:new T.Color(c.skin)
 const r=tone.r/src.r,gain=tone.g/src.g,blue=tone.b/src.b
 const uv=new Float32Array(p.count*2)
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j),u=abs(x)
  const front=fade(-.013,.034,z)
  const base=fade(.458,.529,y)
  // Follow the trapezius in front of the clavicle. In open necklines
  // the yoke and the shoulder must not present as two flat planes.
  const split=bell(y-.506-.084*u,.02)*bell(u-.052,.023)
  const path=.481+.182*u+.0025*sin(39*x+c.id)
  const ridge=bell(y-path,.0065)*fade(.008,.03,u)*fade(.142,.113,u)
  const trench=bell(y-path-.009,.013)*fade(.012,.026,u)*fade(.141,.114,u)
  // Paired heads converge at the suprasternal notch. The flatter clavicular
  // fibres lie laterally and blend into the shoulder before reaching cloth.
  const line=.013+.036*fade(.47,.612,y)+.0013*sin(62*y+2*c.id)
  const band=bell(y-.546,.066)
  const muscle=bell(u-line,.009)*band
  const outer=bell(u-line-.014,.009)*band
  const groove=bell(u-line+.010,.007)*band
  const pit=bell(y-.497,.016)*bell(x,.012)
  const bone=bell(y-.486-.202*u,.007)*fade(.008,.025,u)
  const arch=bell(y-.543+.35*u,.011)*bell(x-.001,.013)*(c.female?.31:1)
  const throat=bell(x,.013)*bell(y-.520,.018)
  const crease=bell(y-.527-.028*x-.002*sin(42*x),.0028)*bell(x,.035)
  const relief=.00181*muscle+.00093*outer-.00167*groove-.00197*split+.00147*ridge-.0013*trench+
    .0022*arch+.00084*throat-.00172*pit+.00088*bone-.00026*crease
  p.setZ(j,z+front*relief*fade(.458,.482,y)*(insert?.863:.413))
  const jaw=fade(.505+.25*u,.605+.126*u,y)*(.67+.33*front)
  const ear=bell(z+.004,.043)*bell(y-.608,.040)
  const collar=bell(y-.528,.026)*bell(u-.045,.013)
  const ambient=1-(insert?.39:.23)*jaw-.12*ear-.091*collar
  const shaping=front*(.093*muscle+.024*outer-.114*groove-.189*pit-.132*split+.113*ridge-.119*trench+
    .055*bone+.048*arch-.042*throat-.023*crease)
  const variation=.014*sin(101*y+18*x)*cos(71*z+75*x)+.011*sin(257*x+401*y+45*z)
  const value=(ambient+.714*shaping+variation)*(insert?1.07:1.05)
  const warmth=.013*sin(86*x+35*y)+.017*jaw+.008*throat+.019*ridge+.009*split
  const tint=insert?1:.69+.31*base
  b.setXYZ(j,
   b.getX(j)*value*(1+tint*(r-1))*(1+warmth),
   b.getY(j)*value*(1+tint*(gain-1))*(1-.62*warmth),
   b.getZ(j)*value*(1+tint*(blue-1))*(1-.42*warmth))
  uv[j*2]=(x+.63*z)*14.2
  uv[j*2+1]=(y+.18*z)*14.2
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.computeVertexNormals()
 if(weld){
  for(let i=0;i<weld.length;i++)norm.array[i]+=weld[i]
  g.normalizeNormals()
 }
 g.computeBoundingSphere()
 pores(m,c.id)
}
export function fitNeck(torso,c){
 const insert=torso.getObjectByName('neck base')
 if(insert?.visible){
  refine(insert,c)
  insert.traverse(o=>{if(o.isMesh){finish(o,c,true);throat(o,c,false,torso)}})
 }else{
  // Lin's open shirt already has an anatomically modelled, textured yoke.
  torso.traverse(o=>{if(!o.isMesh)return; if(o.material.name==='锁骨'){finish(o,c,false);throat(o,c,false,torso)}else if(o.material.name==='肤色 · 锁骨颈肩')throat(o,c,true,torso)})
 }
}

// Position the submandibular edge in neutral torsal metres. Keep the
// collar perimeter, chain and all samples below the larynx in place.
function throat(mesh,c,lin,torso){
 const g=mesh.geometry,{position:p,color:b,normal:n}=g.attributes
 const cached=n.array.slice()
 g.computeVertexNormals()
 for(let j=0;j<cached.length;j++)cached[j]-=n.array[j]
 const v=new T.Vector3(),q=new T.Vector3()
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),u=abs(x),y=p.getY(j),z=p.getZ(j)
  if(y<.519||y>.67)continue
  const cowl=fade(.531,.566,y),mastoid=fade(.001,.036,u),front=fade(.017,.051,z)
  const returnZ=bell(z-.023+.87*(y-.562),.013)*bell(y-.582,.045)*mastoid
  const fossa=bell(z-.003+.84*(y-.562),.018)*bell(y-.592,.042)*mastoid
  const crease=bell(y-.561-.36*u,.012)*front
  const swallow=bell(y-.555+.31*u,.013)*front*(c.female?.33:1)
  const bridge=bell(y-.581,.009)*front*bell(x,.028)
  const under=bell(y-.589+.61*(z-.027),.015)*fade(-.025,.016,z)
  const occiput=bell(y-.599,.042)*fade(.002,-.046,z)
  const loose=lin?1:.65
  const s=fade(.519,.548,y)*loose
  const inset=bell(y-.586,.042)*(.054+.071*fade(.006,.038,z))
  const gland=.0037*bell(z+.005,.022)*bell(y-.61,.028)*mastoid
  const shoulder=.0025*returnZ-.0011*fossa+.0007*under+gland
  p.setX(j,x*(1-s*inset)+s*Math.sign(x)*shoulder)
  p.setZ(j,z+s*(.0018*swallow-.0016*crease+.0026*bridge-.0032*occiput+.0010*under))
  const shade=1+s*(.047*returnZ-.077*fossa-.055*under-.051*bridge-.055*crease+.015*swallow+.182*cowl)
  b.setXYZ(j,b.getX(j)*shade,b.getY(j)*shade*(1+s*.048),b.getZ(j)*shade*(1+s*.038))
 }
 g.computeVertexNormals()
 for(let j=0;j<cached.length;j++)n.array[j]+=cached[j]
 g.normalizeNormals()
 // The face has its own expression normals. Sample its true resting contour
 // into the collar frame once, rather than changing or re-welding the face.
 const skull=torso.getObjectByName('面部 • 骨相')
 if(!skull)return
 torso.updateWorldMatrix(true,true)
 const relative=new T.Matrix4().copy(mesh.matrixWorld).invert().multiply(skull.matrixWorld)
 const normalMatrix=new T.Matrix3().getNormalMatrix(relative)
 const pa=skull.geometry.attributes.position,na=skull.geometry.attributes.normal
 const texture=skull.material.map?.image,uv=skull.geometry.attributes.uv
 const faceTint=skull.geometry.attributes.color,paint=new T.Color()
 const samples=new Map()
 const key=(x,y,z)=>Math.floor(x*100)+32*Math.floor(y*100)+4096*Math.floor(z*100)
 for(let j=0;j<pa.count;j++){
  v.fromBufferAttribute(pa,j).applyMatrix4(relative)
  if(v.y<.55||v.y>.652||v.z>.066||v.z<-.063)continue
  const k=key(v.x,v.y,v.z)
  if(!samples.has(k))samples.set(k,[])
  samples.get(k).push(v.x,v.y,v.z,j)
 }
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
  if(y<.556||y>.646||z<-.059)continue
  const k=key(x,y,z)
  let d2=.0001,idx=-1
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let m=-1;m<2;m++){
   const bin=samples.get(k+a+32*b+4096*m)
   if(!bin)continue
   for(let t=0;t<bin.length;t+=4){
    const ds=(x-bin[t])**2+(y-bin[t+1])**2+(z-bin[t+2])**2
    if(ds<d2){d2=ds;idx=bin[t+3]}
   }
  }
  if(idx<0)continue
  // Fade the face-to-throat normal/pigment transfer in over the jaw tail.\n  // Lin's side plate exposed the old hard y=.556 start as a triangular wedge.\n  const joinFade=fade(.548,.580,y)*fade(.646,.610,y)\n  const toward=fade(.0001,0,d2)*joinFade
  q.fromBufferAttribute(na,idx).applyMatrix3(normalMatrix).normalize()
  v.fromBufferAttribute(n,j)
  // The downward-facing submental patch can be almost orthogonal
  // to the upright throat. Flipping that normal creates a bright wedge.
  const alignment=v.dot(q)
  const contact=fade(.054,.024,z)
  v.lerp(q,(lin?.68:.67)*toward*fade(.02,.56,alignment)*(.19+.81*contact)).normalize()
  // Match the neighbouring local pigment in linear space. Use the fitted
  // performer's existing diffuse texture only; no external samples.
  if(texture?.data&&uv&&faceTint){
   const {width:w,height:h,data}=texture
   const ox=min(w-1,max(0,Math.floor(uv.getX(idx)*w)))
   const oy=min(h-1,max(0,Math.floor(uv.getY(idx)*h)))
   const pixel=4*(ox+w*oy)
   paint.setRGB(data[pixel]/255,data[pixel+1]/255,data[pixel+2]/255,T.SRGBColorSpace)
   const alpha=toward*(lin?.68:.573)*contact
   const gain=lin?1.066:1.095
   b.setXYZ(j,b.getX(j)*(1-alpha)+alpha*paint.r/max(.002,mesh.material.color.r)*faceTint.getX(idx)*gain,
    b.getY(j)*(1-alpha)+alpha*paint.g/max(.002,mesh.material.color.g)*faceTint.getY(idx)*gain,
    b.getZ(j)*(1-alpha)+alpha*paint.b/max(.002,mesh.material.color.b)*faceTint.getZ(idx)*gain)
  }
  n.setXYZ(j,v.x,v.y,v.z)
 }
 g.computeBoundingSphere()
}
