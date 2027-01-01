// Directional fibre bundles laid over fitted scalp sections. Coordinates in mm.
import * as T from '../r8/three.js'
const {PI,sin,cos,max,min,abs,sqrt,pow}=Math
const V=(...a)=>new T.Vector3(...a),tau=PI*2,cl=t=>min(1,max(0,t)),mix=(a,b,t)=>a+(b-a)*t
function surface(group,name,mat,n,m,fn,flip=false){
 const p=[],uv=[],ix=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/m,[x,y,z,a=u,b=v]=fn(u,v)
  p.push(x,y,z);uv.push(a,b)
  if(i*j){
   const d=j*(n+1)+i,c=d-1,b=d-n-1,a=b-1
   ix.push(...(flip?[a,d,b,a,c,d]:[a,b,d,a,d,c]))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals()
 const o=new T.Mesh(g,mat);o.name=name;group.add(o)
 return o
}
// Compress the tucked upper portions of the loose hair under the newsboy cap.
function fitCap(x,y,z){
 const radial=Math.hypot(x/88,(z+10)/113)
 const limit=sqrt(1-cl((y-60)/90)**2)
 const k=radial>limit?mix(1,limit/radial,ease((y-6)/37)):1
 return [x*k,y,(z+10)*k-10]
}
// Pigment and coverage tiles. Every sample is integrated from thin, independently
// staggered filaments. Mip filtering resolves them as the camera moves back.
// The texture is in a lock's moving frame, with no baked light or camera view.
function fibreAtlas(id){
 const W=512,H=384,L=128,pixels=new Uint8Array(W*H*4)
 let seed=583167+997*id
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let tile=0;tile<4;tile++){
  const A=new Float32Array(L*H),D=new Float32Array(L*H)
  const count=[48,42,32,23][tile]
  for(let j=0;j<count;j++){
   const q=(j+.8*rnd())/count,s=2*q-1
   const offset=8*rnd()-4,finish=.69+.29*rnd()+.09*(1-s*s)
   const radius=(.87+rnd()*1.06)*(tile>1?.89:1),phase=tau*rnd()
   const value=.36+.61*rnd(),curl=.7+rnd()*2,drift=19*(rnd()-.5)
   for(let y=0;y<H;y++){
    const t=y/(H-1)
    if(t>finish)break
    const at=63.5+49*s+offset+curl*sin(t*6+phase)+drift*t*t+2.4*t*sin(13*t+phase)
    const width=radius*(1-.81*ease((t-finish+.24)/.24))
    const pigment=cl(value+.042*sin(t*13+phase)+.036*rnd())
    const solid=cl(1.17-1.11*s*s)*ease((finish-t)/.132)
    for(let x=max(0,Math.floor(at-3));x<min(L,at+4);x++){
     const k=y*L+x,share=cl(width+.51-abs(x-at))*solid
     D[k]=mix(D[k],pigment,share);A[k]=mix(A[k],1,share)
    }
   }
  }
  for(let y=0;y<H;y++)for(let x=0;x<L;x++){
   const k=y*L+x,l=(y*W+tile*L+x)*4
   const d=A[k]>.002?D[k]/A[k]:.7
   pixels[l]=pixels[l+1]=pixels[l+2]=Math.round(255*sqrt(d))
   pixels[l+3]=Math.round(A[k]*255)
  }
 }
 const tex=new T.DataTexture(pixels,W,H)
 tex.colorSpace=T.SRGBColorSpace
 tex.name='发丝 · 分叉与透光'
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true
 return tex
}

// Tangential highlights spread along the fibre, with a broader coloured
// reflection displaced from the cuticle glint. Light from behind travels
// through the fine ends. Three supplies shadowed light in view space.
function filamentResponse(material){
 const standard=T.ShaderChunk.lights_physical_pars_fragment
 const light=standard.replace(
  'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );',
  `#ifdef USE_TANGENT
   vec3 axis = normalize(vTangent);
   vec3 lamp = directLight.direction;
   vec3 sumDir = lamp + geometryViewDir;
   float k = dot(axis,sumDir)*inversesqrt(max(.032,dot(sumDir,sumDir)));
   float lit = smoothstep(-.26,.62,dot(geometryNormal,lamp));
   // The filtered pigment resolves both changing absorption and a
   // small longitudinal tilt between fibres of the same guide.
   float variation = clamp((material.diffuseColor.r+material.diffuseColor.g)*12.,0.,1.);
   float shift = -.065+.11*hairPhase+.055*variation;
   float spread = clamp(4.7*fwidth(k),0.,1.);
   float cuticle = exp2(-mix(82.,27.,spread)*(k+shift)*(k+shift))*(1.-.61*spread);
   float cortex = exp2(-23.*(k-.111)*(k-.111));
   vec3 pigment = sqrt(max(material.diffuseColor,vec3(0.0)));
   float rim = pow(max(0.,-dot(lamp,geometryViewDir)),5.);
   vec3 scatter = vec3(.012,.0125,.013)*cuticle*(.67+.68*variation)
                  + .058*pigment*cortex;
   #ifdef LIN_PART
    // Short, fine outer fibres have a wider longitudinal lobe than the
    // coarse guides underneath. Pepper the return with the atlas fibres.
    float strand = smoothstep(.14,.8,variation);
    float lobe = exp2(-42.*pow(abs(k+.13*(hairPhase-.54)),2.));
    scatter *= .39 + .21*strand;
    scatter += (.009+.029*strand)*pigment*lobe;
    // Scattering from adjacent fibres lifts the deepest grazing angles.
    reflectedLight.directDiffuse += directLight.color*material.diffuseColor
      *(.078-.047*lit);
   #endif
   reflectedLight.directSpecular += directLight.color * ((.17+.83*lit)*scatter + .083*pigment*rim*cortex);
  #endif`)
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying float hairPhase;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nhairPhase=clamp((color.r+color.g)*10.,0.,1.);')
  shader.fragmentShader='varying float hairPhase;\n'+shader.fragmentShader.replace('#include <lights_physical_pars_fragment>',light)
 }
}

function fibreBatch(parent,low,id,tile){
 const batches=Array.from({length:3},()=>({pos:[],rgb:[],uv:[],ix:[],tangent:[],normal:[]}))
 let seed=(id+1)*97+37531
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function strand(path,r,color,depth=.52,flow=false){
  // Lock interiors receive and cast shadows. Thin border fibres integrate
  // coverage over a wider curved surface, preserving their optical density.
  const seam=typeof color==='number',thick=r>=.8
  const end=path[path.length-1]
  const bang=!seam&&end[2]>26&&end[1]>-108&&end[1]<78
  const silver=!seam&&id===6&&color.g>.065
  const feather=!seam&&end[2]< -30&&end[1]< -10&&end[1]> -107
  // Depth-tested cutouts only belong under the surface. A low alpha
  // cutoff on the outer layer turns a sparse wisp into a solid ribbon.
  const layer=seam?2:thick&&rnd()>(bang||silver?1:feather?.95:.57)?0:1
  const {pos,rgb,uv,ix,tangent,normal}=batches[layer]
  // Interpolate the continuous guide, preserving curvature between knots.
  // Extra collinear controls would introduce a visible kink at every turn.
  const guide=path.map(a=>V(...a))
  // Brow-level wisps and nape guards need different optical footprints
  // from the opaque undercoat. Do not disturb garment seams or hat threads.
  const dressHair=id!==0&&!seam
  const finePart=!seam&&(id===0||feather||bang||flow&&end[1]>30)
  if(finePart){
   // The part arcs over the parietal ridge. Fair the interior knots in
   // arc length so a row of adjacent locks never turns at a hard corner.
   const saved=guide.map(p=>p.clone())
   for(let j=1;j<guide.length-1;j++){
    const l=saved[j-1],q=saved[j],r=saved[j+1]
    const a=q.distanceTo(l),b=q.distanceTo(r)
    const mean=l.clone().lerp(r,a/max(1e-6,a+b))
    const relax=(.1+.22*ease((q.y-49)/51))*(.91+.17*sin(q.x*.42+q.z*.36))
    const delta=mean.sub(q).multiplyScalar(relax)
    guide[j].add(delta.clampLength(0,3.1))
   }
  }
  const curve=new T.CatmullRomCurve3(guide),col=new T.Color(color)
  const rate=flow?(low?2.62:4.5):thick?(low?1.72:3.07):(low?1.15:2.21)
  const refinement=finePart&&(bang||thick)&&guide[0].y>75?(dressHair?1.10:1.18):1
  const steps=Math.ceil((path.length-1)*rate*refinement),line=curve.getPoints(steps)
  if(!seam){
   const last=line[steps],root=line[0]
   const tail=last.y< -125,atBack=last.z< -31
   const forelock=bang&&(id===2||id===3||id===6)&&root.y>68
   const fade=tail?54:atBack?15:forelock?26:9
   const kick=(tail?.37:atBack?(id===3||id===4?.47:.25):forelock?.31:.19)*sin(1.7*root.x+2.93*root.y-.375*last.z)
   const axis=V(sin(root.x*.37),.27,cos(root.x*.37)).normalize()
   const offset=V(0,0,0)
   const arc=new Float32Array(steps+1)
   for(let h=steps-1;h>=0;h--)arc[h]=arc[h+1]+line[h+1].distanceTo(line[h])
   for(let h=1;h<=steps;h++){
    if(arc[h]>fade)continue
    const v=line[h].clone().sub(line[h-1]).add(offset)
    const turn=v.clone().applyAxisAngle(axis,kick*ease(1-(arc[h]+arc[h-1])*.5/fade))
    offset.add(turn).sub(v)
    line[h].add(offset)
   }
   if(forelock)for(const p of line){
    const a=abs(p.x)
    if(id===6){
     // Clear both the hinge and the outer surface of the spectacle arm.
     // Keep the turn continuous into the fine lock below the cheekbone.
     const f=ease((60-p.y)/24)*ease((p.y+20)/34)*ease((p.z-9)/23)
     p.x+=Math.sign(p.x)*max(0,72.6-a)*f
    }else{
     // Drape the swept front over the forehead, matching its lateral
     // recession. A strand crossing the orbit bends away at the canthus.
     const w=ease((80-p.y)/39)*ease((p.z-51)/27)
     const z=(id===2?81.5:87.3)-.0088*a*a+1.6*sin(p.y*.081+root.x)
     p.z+=w*(z-p.z)*(id===2?.54:.70)
     const orbit=bell(a-29,15)*ease((p.z-48)/19)
     p.y+=orbit*max(0,(id===2?26:24.8)-p.y)
    }
   }
  }
  const strip=r>.86?Math.floor(2*rnd()):r>.41?1+Math.floor(2*rnd()):3
  const ribs=seam?5:thick?3:2,turn=(rnd()-.5)*(thick?.63:1.04)
  const phase=tau*rnd(),broad=seam?r:thick?r*(bang?1.37:1.52):.34+1.61*r
  // Preserve subpixel coverage in the halo without hardening every edge.
  // A strand approaching the brow fades at a different distance from its
  // neighbours. Its optical thickness falls faster than its footprint.
  const density=seam?1:cl(.2+r*1.36)*(bang?(finePart?1:.86):feather?.85:1)
  const onset=(feather?.31:bang?(id===0?.63:.56):end[1]<-125?.63:.53)+.105*cos(phase)
  let wide
  for(let j=0;j<=steps;j++){
   const t=j/steps,q=line[j],tan=line[min(steps,j+1)].clone().sub(line[max(0,j-1)]).normalize()
   if(tan.lengthSq()<.5)tan.set(0,-1,0)
   if(!wide)wide=V(q.x*.012,(q.y-33)*.01,(q.z+10)*.01).cross(tan)
   const deep=tan.clone().cross(wide)
   if(deep.lengthSq()<1e-7)deep.crossVectors(tan,abs(tan.x)>.9?V(0,1,0):V(1,0,0))
   deep.normalize();wide=deep.clone().cross(tan)
   const angle=turn*(.68+.32*sin(5*t+phase))
   const across=wide.clone().applyAxisAngle(tan,angle),up=tan.clone().cross(across)
   const waist=.58+.42*ease(t/.26)
   const fall=ease((t-onset)/(1-onset))
   const narrow=finePart?(thick?.665:.91)+.073*sin(phase+9*t)-.19*(bang?ease((t-.39)/.52):0):1
   // Independently stagger the last third of a guide. A broad ribbon
   // rendered edge-on otherwise reads as a rigid wire at the hairline.
   const fineness=dressHair?(.96+.061*sin(8*t+phase))*(1.-(feather?.22:bang?.14:.085)*ease((t-.54)/.45)):1
   const radius=seam?r:broad*narrow*waist*fineness*(1-(layer===0?.84:.55)*fall)
   const ring=pos.length/3,shade=seam?1:(.58+.53*ease(t/.32))*(.98+.1*sin(7*t+phase))
   for(let k=0;k<ribs;k++){
    const s=k/(ribs-1),a=s*tau
    const x=seam?cos(a):s*2-1,y=seam?sin(a):depth*(1-x*x)
    const p=q.clone().addScaledVector(across,radius*x).addScaledVector(up,radius*y)
    if(finePart){
     // Vary the surface angle and spacing over the curve, especially
     // on the short side of the part where a straight comb is visible.
     const loft=sin(PI*t)*ease((q.y-30)/59)
     p.addScaledVector(across,loft*(.56*sin(13*t+phase)+.23*sin(23*t+2*phase)))
     p.addScaledVector(up,loft*(.69*cos(9*t+phase)+.23*cos(15*t+2*phase)))
    }
    // Pulled-up roots lie close to the skull. Trim the outer arc where
    // the comb passes above the highest point of the temporal ridge.
    if(id===2&&p.y>86){
     const r=Math.hypot(p.x/79,(p.z+8)/103,(p.y-35)/101)
     const w=1-ease((p.y-86)/19)*cl((r-1.017)/(r||1))
     p.x*=w;p.y=35+(p.y-35)*w;p.z=(p.z+8)*w-8
    }
    if(id===6&&p.y> -26&&p.y<31&&p.z< -70){
     const limit=-81-22*ease((p.y+12)/40)
     p.z=mix(p.z,max(p.z,limit),ease((p.y+26)/19)*(1-ease((p.y-16)/15)))
    }
    if(id===6&&!seam&&p.z>4&&p.z<53&&abs(p.x)>51){
     // Tuck down under the arm and leave the longer sidelock outside.
     // Both sides of a translucent ribbon must stay on the same side.
     const outside=abs(end[0])>70||bang&&line[0].y>68
     const t=ease((p.z-4)/12)*ease((53-p.z)/12)*ease((abs(p.x)-51)/8)
     const clear=ease((12-abs(p.y-28.8))/8)
     p.x+=Math.sign(p.x)*(outside?max(0,71.64-abs(p.x)):min(0,66.9-abs(p.x)))*clear*t
    }
    if(id===4&&!seam&&p.y>32){
     const rim=Math.hypot(p.x/87,(p.z+10)/114),limit=sqrt(1-cl((p.y-55)/93)**2)
     if(rim>limit){
      const f=mix(1,limit/rim,ease((p.y-32)/12))
      p.x*=f;p.z=(p.z+10)*f-10
     }
    }
    if(id===1&&!seam&&p.y>6)p.set(...fitCap(p.x,p.y,p.z))
    const field=across.clone().multiplyScalar(seam?x:x*depth*.76).addScaledVector(up,seam?y:1).normalize()
    normal.push(field.x,field.y,field.z)
    const fibre=finePart?tan.clone().addScaledVector(across,.074*sin(11*t+phase)).addScaledVector(up,.066*cos(16*t+phase)).normalize():tan
    tangent.push(fibre.x,fibre.y,fibre.z,1)
    pos.push(p.x,p.y,p.z)
    uv.push((strip+.01+.98*s)*.25,t*.996+.002)
    rgb.push(col.r*shade,col.g*shade,col.b*shade,density*(seam?1:1-.99*fall))
    if(j&&k){
     const h=ring+k
     if(seam)ix.push(h-ribs-1,h-ribs,h,h-ribs-1,h,h-1)
     else ix.push(h-ribs-1,h-1,h,h-ribs-1,h,h-ribs)
    }
   }
  }
 }
 function finish(name){
  batches.forEach(({pos,rgb,uv,ix,tangent,normal},layer)=>{
   if(!pos.length)return
   const geom=new T.BufferGeometry()
   for(const [key,array,width] of [['position',pos,3],['color',rgb,4],['normal',normal,3],['tangent',tangent,4],['uv',uv,2]])
    geom.setAttribute(key,new T.Float32BufferAttribute(array,width))
   geom.setIndex(ix)
   const seam=layer===2,veil=layer===1
   const mat=new T.MeshPhysicalMaterial({
    vertexColors:true,map:seam?null:tile,roughness:seam?.85:.59,
    specularIntensity:.27,anisotropy:seam?0:.69,anisotropyRotation:PI*.5,
    side:T.DoubleSide,transparent:veil,depthWrite:!veil,alphaTest:layer===0?.31:0,alphaToCoverage:layer===0
   })
   mat.forceSinglePass=true
   if(!seam){
    mat.defines.LIN_PART=1
    mat.roughness=[.665,.647,.626,.663,.672,.699,.609,.651][id]
    mat.specularIntensity=[.20,.218,.226,.235,.210,.239,.245,.211][id]
   }
   if(!seam)filamentResponse(mat)
   mat.name=['发束 · 内层吸光','发丝 · 透光层','帽冠缝线'][layer]
   const mesh=new T.Mesh(geom,mat)
   mesh.name=name+['','_tips','_seam'][layer]
   if(veil){mesh.userData.sparseRoots=true;mesh.renderOrder=2}
   parent.add(mesh)
  })
 }
 return {strand,finish,low}
}
// Heights above the ear hinge at the temples and forehead, before bangs.
const lines=[
 [12,30,47,56,64,70,61,40,18],
 [19,45,60,72,79,78,69,50,18],
 [12,36,53,64,72,70,57,38,13],
 [9,31,49,57,69,72,63,40,13],
 [14,38,54,70,73,62,51,38,9],
 [10,43,65,75,79,76,66,42,10],
 [19,41,58,68,74,72,62,45,16],
 [12,38,58,66,73,78,69,43,12]]
const ease=t=>cl(t)**2*(3-2*cl(t))
const bell=(t,w)=>Math.exp(-t*t/(w*w))
export function groom(c,g,atlas){
 const i=c.id,low=c.detail==='preview',front=lines[i],red=i===5,sleek=i===6,wolf=i===3
 const radius=[82,79,77,88,86,75,73,79][i],top=[144,130,135,145,131,133,127,141][i]
 const gathered=sleek||i===2,flipped=wolf||i===4
 const rear=[-25,-29,-23,-43,-31,-24,-23,-21][i],part=[.24,.12,-.06,.2,-.14,.04,-.08,.39][i]
 let seed=i+935
 function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const rand=()=>rnd()*2-1
 const base=atlas('hair-'+i+'.webp')
 const mat=new T.MeshPhysicalMaterial({map:base,color:red?0xa7c7c8:0xeeeae7,bumpMap:base,bumpScale:.0018,side:T.DoubleSide,roughness:.71,specularIntensity:.24})
 mat.name='发束 · 漫反射与各向纹路'
 const tile=fibreAtlas(i),fibres=fibreBatch(g,low,i,tile),lock=fibres.strand
 function color(t=1){
  const rgb=[[44,43,43],[53,42,41],[43,42,45],[42,42,44],[45,42,40],[75,42,40],[46,45,46],[39,38,38]][i]
  const v=t*(.76+.59*rnd())
  return new T.Color().setRGB(...rgb.map(x=>x*v/255),T.SRGBColorSpace)
 }
 function edge(a){
  const u=cl(a/2.38+.5)*7.999,k=Math.floor(u),d=abs(a)-1.19
  let y=mix(front[k],front[k+1],u-k)
  if(d>0){
   y=mix(y,wolf?15:29,ease(d/.28))
   const drop=ease((d-.36)/(flipped?.76:.72))
   const x=sin(a)
   // A crown part and two low corners following the mastoids. A pulled-up
   // style exposes the centre of the neck down to its natural widow points.
   const contour=gathered?10*x*x-6*bell(abs(x)-.48,.18)+4*bell(x,.2)
     :red?7.8*x*x-6*bell(x,.31)+4*sin(4*a+.9)
     :flipped?8*sin(5*a+.4*i)+5*cos(12*a-.8)
     :i===7?13*x*x-10*bell(.5-abs(x),.21)+4*sin(6*a)
     :11*x*x-7*bell(x-.23,.42)+4.3*sin(5*a+.12)
   y=mix(y,rear+contour,drop)+drop*(1.4*cos(18*a+i)+.91*sin(29*a+i))
  }
  return y+sin(12*a+i)*1.55+sin(25*a)*.61+bell(a,.9)*(sleek?1.5:3.1)
 }
 // The mastoid narrows faster than the occipital ridge. The last few
 // centimetres must return towards the neck, without a hard inward fold.
 const napeFit=i!==1
 // The skirt of a short cut meets the occiput; the loose layers leave it
 // below the ear. A millimetre profile avoids an abrupt shelf at ear height.
 function undercut(a,y){
  const occ=ease((abs(a)-1.64)/1.44)
  const nape=[50,52,42,53,55,51,43,51][i]+occ*[10,8,8,13,11,9,8,9][i]
  const back=[96,99,81,104,97,87,82,92][i]
  const ridge=mix([77,71,67,83,79,72,68,76][i],back,occ)
  const z=cl((y+49)/104)
  return mix(nape,ridge,z*(1.32+.36*z-.68*z*z))
 }
 function scalp(a,f,swell=0){
  a=Math.atan2(sin(a),cos(a))
  const e=edge(a),t0=Math.asin(cl((e-35)/(top-35))),angle=mix(t0,PI*.5,f)
  const y=35+(top-35)*sin(angle)+min(0,e-35)*(1-f)**2
  const ca=cos(a),sa=sin(a),k=sqrt(1-cl((y-35)/(top-35))**2)
  const nape=cl(-ca*1.45)*cl((28-y)/75)
  const lobes=[3,.8,1,4,3,1.1,.48,3][i]*(sin(8*a+f*4)+.47*sin(15*a-6*f))
  const division=bell(a-part,.08+.26*f)*cl(ca)*[6,3,2,6,3,1,2,7][i]
  const seam=i===2&&ca<0?2.8*bell(PI-abs(a),.041+.018*f):0
  const h=(lobes-division-seam)*k+swell
  // The skull broadens behind each ear, then narrows again below
  // the occiput. Account for the mastoid ridge in both radii.
  const mastoid=bell(abs(a)-2.26,.64)*bell(y-21,69)*(red||sleek?10:7)
  const temple=bell(abs(a)-1.1,.52)*bell(y-65,47)*(red||sleek?7.8:4.5)
  const trim=(red||sleek?6:9)*(1-ease(f/.15))*(.42+max(0,ca)*.58)-mastoid-temple
  const cap=i===4?ease((y-26)/24):0
  let x=sa*k*(radius+h-trim-17*nape*nape-6*cap)
  let z=-8+ca*k*((ca<0?(sleek?94:red?97:104):sleek?96:101)+h-trim-30*nape*nape-4*cap)
  if(napeFit&&abs(a)>1.54){
   const w=ease((abs(a)-1.54)/.32)*(1-ease((y+12)/66))
   const spread=flipped?5:gathered?1.4:2.4
   const dr=undercut(a,y)+spread*ease(f/.24)+.45*lobes+swell
   x=mix(x,sa*dr,w);z=mix(z,ca*dr-8,w)
  }
  if(i===1){
   // At the back, carry the undercoat *inside* the long continuous layer.
   const squeeze=ease((abs(a)-1.56)/.71)*(1-ease((y-30)/37))
   x*=1-.18*squeeze;z+=26*squeeze
  }
  // The growth direction splits at the part. The crest is supported by
  // the undercoat, including the soft dip beneath the larger side wave.
  const raised=i===7||i===0||wolf
  const crest=red?(3.6+1.68*sin(.194*x+.08*z)+1.1*cos(.39*x-.1*z))*ease((y-79)/44):raised?((i===7?11:i===0?6:5)*bell(x+(i===7?14:21),i===7?34:28)+(i===0?6.1:4.6)*bell(x-39,17)-(i===7?6:3.7)*bell(x-(i===7?27:16),9)
    +1.45*sin(x*.216+z*.077+i))*bell(z+4,53)*ease((y-74)/44):0
  return [x,y+crest+(h*k+swell*(1-k))*sin(angle),z,(a/PI+1)*.5,1-(top-y)/(top-22)/1.56]
 }
 // A feathered band ends below the skin at each hairline, then
 // gradually joins the fully opaque crown. No painted strip of scalp.
 const cols=low?136:214,rows=low?7:10,rootBand=.149,rootRGB=[]
 const rootMat=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.76,specularIntensity:.13,transparent:true,depthWrite:false,side:T.DoubleSide})
 rootMat.name='疏密渐变 · 碎发根'
 const under=new T.Color(red?0x482925:i===1?0x332625:0x1f1d1e)
 const edgeMesh=surface(g,'发根_'+i,rootMat,cols,rows,(u,v)=>{
  const a=(u-.5)*tau,t=rootBand*v
  const d=.05*sin(a*67)+.055*sin(a*112+i)+.082*sin(39*a+i)
  const blend=ease((v-.13+d)/.76)
  const shade=.92+.22*sin(a*137+i)**2+.21*blend
  rootRGB.push(under.r*shade,under.g*shade,under.b*shade,blend)
  const tuck=napeFit?mix(17,3,ease((abs(a)-1.54)/.27)):17
  return scalp(a,t,-tuck*(1-ease(t/.057)))
 },true)
 edgeMesh.userData.sparseRoots=true
 edgeMesh.geometry.setAttribute('color',new T.Float32BufferAttribute(rootRGB,4))
 surface(g,'Crown_'+i,mat,cols,low?20:32,(u,v)=>scalp((u-.5)*tau,mix(rootBand,1,v)),true)
 // A shared flow field defines each layer. Clumps vary in reach, while
 // their fine followers fan out into independent ends at the hairline.
 const count=low?90:178
 for(let j=0;j<count;j++){
  const a=tau*((j+.34*rand())/count-.5),front=cl(cos(a))
  if(gathered&&abs(a)>1.20||i===1&&abs(a)>1.4)continue
  const sign=a>part?1:-1
  const side=sign*[.53,.42,.21,.65,.53,.18,.69,.73][i]
  const bend=side*(.50+.50*front)+rand()*.14+(red?-.24*front:0)
  const start=.66+.31*rnd(),back=ease((abs(a)-1.44)/.65)
  const end=rnd()**3*.31+back*(.068+.115*rnd())
  const rise=(red?3.2:sleek?.9:2.7)*(.45+rnd())
  const reach=(red?10:sleek?4:wolf?18:12)*(.33+.85*rnd())*(1-.69*front)
  const arc=rand()*(wolf||i===4?.078:.035)
  const members=low?3:5
  for(let h=0;h<members;h++){
   const p=[],offset=rand()*.037,fluff=rand()*1.8,tail=reach*(.55+.75*rnd())
   const tip=h===1?.054*back+(i===7?.036*front:0):end+(i===7?.038*front:0),steps=6
   const root=red?min(.96,tip+.22+.47*rnd()):start
   for(let k=0;k<=steps;k++){
    const u=k/steps,t=mix(root,tip,u)
    const whorl=back*(red?.17:wolf?.39:i===7?.32:.25)
    const A=a-(1-u)*bend+offset*u+arc*sin(u*6)
      +whorl*sin((1.2+cos(a*5)*.41)*PI*u+a*3.0+i*.58)
    const fly=red&&tip>.08
    const lift=-8*(1-u)**5+(rise+fluff)*sin(PI*u)+(fly?7:1.3)*u**4
    const [x,y,z]=scalp(A,t,lift)
    const drop=tail*u**5*(1-ease(t/.24))*(gathered?.25:1-.83*back)
    p.push([x+offset*drop,y-drop+.21*drop*front,z+front*drop*.13])
   }
   lock(p,h===0?(red?.71:.9)+rnd()*(red?.8:1.19):h===1?.49+rnd()*.37:.09+rnd()*.22,color(h===2?1.39:1.07),h===0?.32:.56)
  }
 }
 // Fine border hairs grow from the left and right of each part.
 // Each follows a turn towards the ear before thinning into the skin.
 if(i!==1&&i!==4)for(let j=0;j<(low?64:165);j++){
  const a=rand()*1.37,s=a>part?1:-1,length=.06+.16*rnd(),offset=.032+.057*rnd()
  const p=[],tip=rnd(),turn=s*(sleek?.17:.07)*(1+rand()*.5)
  for(let k=0;k<=4;k++){
   const u=k/4,b=a+turn*(u-1),t=offset+length*(1-u)
   const [x,y,z]=scalp(b,t,2+2*sin(u*PI)-5*(1-u)**4)
   p.push([x+s*u**3*tip*3,y-u**3*(1+tip*(red?9:6)),z-3*u**4])
  }
  lock(p,.16+.39*rnd(),color(1.1),.65)
 }
 // Feather the sideburns over the front of the ear. Ends approach
 // the skin as the lock narrows, keeping the side view softly broken.
 for(const s of [-1,1])for(let j=0;j<(low?10:26);j++){
  const t=rnd(),a=s*(1.05+.21*t),h=rand()*6
  const p=[.26,.16,.08,.025].map(f=>scalp(a+s*.63*f,f,1.4).slice(0,3))
  const [x,y,z]=p[3]
  p.push([x-s*(1+2*t),y-7+h,z-3.6*t])
  lock(p,.22+.64*rnd(),color(1.19))
 }
 // Each group fans out from a narrow parting. The transverse axis follows
 // the scalp instead of staying horizontal when the guide turns sideways.
 function tuft(path,width,n=24,shade=null){
  const count=low?Math.ceil(n*.43):Math.ceil(n*.93),knots=path.map(a=>V(...a))
  const dirs=knots.map((p,j)=>{
   const axis=knots[min(path.length-1,j+1)].clone().sub(knots[max(0,j-1)]).normalize()
   const outward=V(p.x*.011,(p.y-26)*.009,(p.z+10)*.009)
   const wide=outward.cross(axis).normalize(),up=axis.clone().cross(wide)
   return {wide,up,axis}
  })
  for(let k=1;k<dirs.length;k++){
   const a=dirs[k],b=dirs[k-1]
   if(a.wide.dot(b.wide)<0){a.wide.negate();a.up.negate()}
  }
  const fringe=(i===0||wolf||i===2||i===7)&&path.at(-1)[2]>69&&path.at(-1)[1]<60
  const maxSize=fringe?(i===2?.88:.98):red?.72:width>8?1.14:width>4?.79:.39
  for(let j=0;j<count;j++){
   const u=rand(),v=rand(),end=rand(),sway=rand(),phase=tau*rnd()
   const long=j%5===0,loose=long?1.39:1
   const p=knots.map((q,k)=>{
    const t=k/(path.length-1),{wide,up,axis}=dirs[k]
    // Small groups converge behind the turn, then part again. Vary
    // the turn continuously across the fan so fibres retain their order.
    const gathering=sin(u*7.4+width)*sin(t*PI*1.14)
    const fan=(width+(fringe?i===2?1.1:4.8:0))*(.32+.79*sin(PI*t*.81))
    const close=(wolf||i===2||sleek)&&path.at(-1)[2]>25
    const clump=close?1-.64*ease((t-.4)/.48):1
    const displacement=loose*((u+.12*gathering)*fan*clump+width*(.21*sin(t*7+phase)*t+sway*t**3*.46)+(fringe?(i===2?1.8:4.9)*sin(t*5+phase)*t:0))
    const depth=width*(.41*v+.19*sin(phase+4*t)+.17*(1-u*u))*(.3+.7*t)
    const tip=(end*min(9,width*1.42)+sway*min(4,width*.5))*(long?1.42:1)*(fringe?i===2?.91:1.32:close?1.89:1)
    const h=q.clone().addScaledVector(wide,displacement).addScaledVector(up,depth)
     .addScaledVector(axis,tip*t**3)
    // Round the crest into the same cranial volume as its short underfur.
    // Ease broader waves toward that envelope while keeping fine ends loose.
    if((i===0||i===7||i===6||red||wolf)&&h.y>65){
     const rho=Math.hypot(h.x/(radius+3),(h.y-34)/(top-34),(h.z+8)/107)
     const pull=ease((h.y-65)/39)*cl((rho-1.038)/(rho||1))*(red?.74:.76)*(1-.25*v)
     h.x*=1-pull;h.y=34+(h.y-34)*(1-pull);h.z=(h.z+8)*(1-pull)-8
    }
    return h.toArray()
   })
   const r=long?.105+rnd()*.12:j%3===1?maxSize*(.69+.51*rnd()):.13+(fringe?.27:.47)*rnd()
   if(i===0)for(let h=0;h<p.length;h++){
    // The brow is almost planar across its central 50 mm, then the
    // temple falls rapidly away. Roll the ends back onto that arc.
    const a=p[h],t=h/(p.length-1)
    const q=ease((a[2]-17)/49)*ease((105-a[1])/65)
    a[0]-=q*(2.5+2.2*sin(phase)*q)
    a[1]+=q*(.5+2.5*bell(a[0]+36,25)+2.5*v)
    const temple=ease((abs(a[0])-21)/48)
    const forehead=78.8-37*temple-9*ease((a[1]-43)/34)
    const tip=forehead+3.1+1.7*v+1.25*sin(phase+4*t)
    const reach=ease((t-.27)/.63)*ease((100-a[1])/49)
    a[2]=mix(a[2]-q*(7+2*u),tip,reach*ease((a[2]-13)/38)*.84)
    // Lift a few independent fibres against the wave instead of giving
    // all of the long guards the same smooth, laminated silhouette.
    a[2]+=(long?2.8:.92)*sin(t*PI)*sin(t*8.8+phase)
    a[0]+=(long?2.2:.84)*sin(t*PI)*sin(t*9.4+phase+u)
   }
   if(i===7)for(const a of p){
    // The crown breaks further on the right. Brush nearly all the roots
    // up and away from the forehead, leaving one narrow hanging comma.
    const q=ease((a[2]-24)/51)*ease((118-a[1])/61)
    a[0]+=6*ease((a[1]-61)/40)
    a[1]+=q*(width<5?2:width<9?5:12);a[2]-=q*3.8
   }
   if(wolf)for(const a of p){
    // Lay the tall forward wave along the temples instead of fanning out.
    const q=ease((a[2]-58)/31)*ease((102-a[1])/63)
    a[2]-=q*(9+3*u);a[0]-=q*(1.5+4*v)
   }
   if(i===2&&fringe)for(const a of p){
    const q=ease((a[2]-52)/30)*ease((111-a[1])/61)
    a[2]-=q*(10.1+u*3);a[1]-=q*(8+2.5*v)
   }
   if(i===2||wolf||i===7)for(const a of p){
    // Keep a sparse veil near the canthi but break thick clumps well
    // above the iris. The left temple of Chen Mo carries the longer lock.
    const local=bell(abs(a[0])-29,16)*ease((a[2]-53)/27)
    const floor=i===2?27.1:wolf&&a[0]<0?20.8:29.3
    a[1]+=local*max(0.,floor+1.7*sin(phase)-a[1])*(long?.34:.92)
   }
   lock(p,r,shade||color(long?1.56:1.17),.46,true)
  }
 }
 if(i===0){
  // Under-fringe on the short side of the part. Its roots sink into
  // the crown. A pair of uneven arcs lead around the temporal ridge.
  tuft([[11,97,42],[19,90,76],[29,67,83],[40,52,78],[49,39,67]],8,36)
  tuft([[22,106,41],[35,91,69],[51,72,69],[60,52,54],[65,36,44]],8,28)
  tuft([[16,101,54],[23,91,78],[19,63,87],[17,45,85],[10,36,81]],5,19)
  // Fold a second, shorter shelf of hair over the translucent ends.
  tuft([[11,111,35],[4,125,78],[-24,88,95],[-53,55,85],[-70,42,63]],13,42)
  tuft([[15,109,51],[9,103,91],[-9,69,96],[-35,45,92],[-51,33,81]],10,38)
  tuft([[12,112,42],[16,96,81],[10,59,97],[-1,37,94],[-27,29,92]],6,25)
  // Forward part. The first fringe bends behind the temple. The last two
  // wisps fall out of the same part and turn towards the nose.
  tuft([[19,104,26],[0,143,35],[-38,137,61],[-72,101,61],[-89,67,24],[-86,41,5]],12,35)
  tuft([[24,115,26],[7,139,55],[-18,125,79],[-54,91,79],[-78,61,61],[-86,49,44]],15,47)
  tuft([[22,111,31],[8,127,71],[-15,91,98],[-46,63,91],[-69,52,72],[-87,36,42]],21,64)
  tuft([[20,111,45],[13,111,78],[-7,73,98],[-41,49,96],[-62,36,78]],13,46)
  tuft([[22,100,56],[10,87,88],[-12,54,98],[-41,35,93],[-57,29,81]],9,31)
  tuft([[23,108,51],[16,89,82],[10,59,94],[-1,39,97],[-16,30,96]],6.5,17)
  tuft([[25,109,43],[23,80,87],[27,51,93],[23,32,91]],3.4,7)
  // A broad leftward curve fades just before the eyebrow. The shorter
  // return at the temple breaks the silhouette without crossing the eye.
  tuft([[19,113,42],[18,97,84],[-2,69,99],[-30,51,99],[-55,38,89],[-68,34,71]],10,27)
  tuft([[17,117,52],[7,99,89],[-4,64,101],[-17,44,99],[-34,28,95]],7,21)
  tuft([[17,114,52],[22,94,84],[22,64,99],[17,39,98],[7,23,93]],3,10)
  tuft([[23,110,42],[32,108,76],[48,74,84],[59,53,73],[71,41,51]],8,22)
  tuft([[17,108,34],[49,131,55],[72,98,65],[85,63,41],[80,31,0]],14,43)
  tuft([[19,110,27],[45,122,32],[67,96,43],[78,76,31],[83,54,9]],9,20)
 }else if(wolf){
  tuft([[6,121,42],[-6,102,90],[-34,68,102],[-66,47,87],[-89,22,57]],12,45)
  tuft([[3,105,52],[-8,79,96],[-18,47,105],[-36,20,99],[-54,13,85]],8,25)
  tuft([[15,101,49],[23,93,91],[43,57,96],[62,38,86],[76,38,61]],8,30)
  // Chen Mo's side sweep crosses the inner brow and separates at the
  // cheekbone. A second, much shorter curtain exposes the other eye.
  tuft([[13,128,27],[-8,149,49],[-45,131,72],[-73,91,69],[-88,52,44],[-94,45,28]],18,48)
  tuft([[14,121,40],[-2,130,74],[-31,93,97],[-61,66,91],[-88,41,64],[-95,48,44]],19,59)
  tuft([[14,109,47],[2,103,88],[-21,69,103],[-54,50,95],[-80,33,74],[-92,37,63]],17,52)
  tuft([[14,115,43],[7,86,87],[-3,44,101],[-18,24,101],[-34,14,96]],7.8,19)
  tuft([[12,120,49],[2,93,88],[-14,61,102],[-28,33,106],[-48,21,97],[-60,11,86]],11,34)
  tuft([[12,114,46],[7,86,90],[3,51,103],[-8,23,106],[-27,5,100]],4.9,15)
  tuft([[-4,110,38],[-27,85,92],[-53,53,93],[-71,23,80],[-61,-1,80]],7,21)
  tuft([[19,116,38],[6,85,84],[-3,38,104],[-19,14,102],[-42,8,92]],3.4,7)
  tuft([[7,115,37],[-12,87,89],[-43,60,91],[-53,31,84],[-45,7,85],[-32,-2,91]],10,34)
  tuft([[-18,116,52],[-48,91,86],[-70,45,70],[-70,12,65],[-54,-13,71]],10,36)
  tuft([[10,117,34],[32,136,56],[57,104,81],[75,65,76],[90,39,52],[95,46,26]],14,41)
  tuft([[16,113,42],[25,100,81],[41,65,94],[58,47,83],[78,34,56],[85,20,36]],9,27)
  tuft([[14,112,38],[19,89,81],[29,55,92],[48,40,84]],4.8,18)
  tuft([[-8,127,28],[-35,154,39],[-67,118,48],[-88,85,30],[-98,80,13]],6,17)
 }else if(i===7){
  // Turn the long side of the part back over the temple.
  tuft([[24,99,52],[3,123,81],[-34,117,94],[-62,87,83],[-72,53,63]],16,57)
  tuft([[9,99,56],[-23,111,93],[-49,90,90],[-53,60,78],[-40,42,85],[-19,39,89]],8,34)
  tuft([[32,97,48],[43,120,73],[61,107,75],[76,81,50],[83,47,13]],12,37)
  // Lifted, brushed-out wave above the brow. The temple stays close-cropped.
  tuft([[16,106,15],[-3,134,34],[-30,137,30],[-50,116,42],[-64,90,38],[-73,68,24]],14,43)
  tuft([[19,115,34],[7,133,65],[-18,130,82],[-51,99,87],[-79,68,56],[-81,40,17]],14,49)
  tuft([[20,99,52],[-7,121,79],[-34,103,89],[-62,78,80],[-73,53,57]],13,36)
  tuft([[21,111,40],[-8,112,84],[-38,87,91],[-48,63,83],[-37,45,84],[-24,40,88]],8,31)
  tuft([[-7,100,56],[-27,92,86],[-32,67,92],[-22,51,93],[-8,44,92]],3,10)
  tuft([[19,113,38],[39,124,35],[54,105,38],[66,86,27],[77,58,4]],12,32)
  tuft([[20,100,45],[37,110,77],[54,88,78],[70,68,59],[76,51,36]],8,22)
  tuft([[21,111,29],[36,121,31],[58,100,27],[69,81,22]],7,17)
 }else if(red){
  // Broken, wind-lifted tips rise out of the forward comb.
  for(let j=0;j<(low?49:137);j++){
   const x=rand()*60,z=rand()*36+24,y=128-.007*x*x-.006*z*z
   const h=10+16*rnd(),s=rand()*12-5,b=rand()*12
   lock([[x*.78,y-16,z-10],[x-2,y+2,z],[x+s*.51,y+h*.64,z+6],[x+s,y+h,z+9+b]],
    j%4===1?.75+rnd()*.54:.14+rnd()*.43,color(1.18),.31,true)
  }
  // The short crop lies diagonally towards the forehead. Unequal lengths
  // expose the burgundy undercoat only between overlapping wisps.
  for(let j=0;j<25;j++){
   const u=(j-12)/12,x=sin(1.04*u),z=cos(1.04*u),h=rand()*12-26*x*x
   const sweep=5+12*rnd(),tip=84-15*x*x+rand()*16,w=7+4*rnd()
   tuft([[x*31+15,109,17],[x*54+1,132+h,37*z],[x*75+1,121+h,69*z],
    [x*82-6,104+.48*h-8*u*u,81*z],[x*82-sweep,tip,80*z+4]],w,13)
  }
  for(let j=0;j<13;j++){
   const x=(j-6)*9,z=87-.007*x*x,h=rand()*8-12*(x/54)**2
   tuft([[x*.37+13,108,24],[x*.81+13,129+h,54],[x+7,105+h,z],[x-14+rand()*6,83+h,z+7],[x-18,71+h-13*(x/54)**2,z]],5,9)
  }
  for(let j=0;j<(low?65:157);j++){
   const a=rand()*PI,root=.45+.54*rnd(),p=[],size=3+7*rnd(),bias=rand()
   for(let k=0;k<5;k++){
    const u=k/4,b=a-u*(.13+.10*sin(7*a))
    const [x,y,z]=scalp(b,root-u*.17,-5*(1-u)**3+size*sin(PI*u*.69))
    p.push([x+u*(6*bias-7),y+u*(3+bias),z+cos(a)*u*3])
   }
   lock(p,.15+.83*rnd(),color(1.13))
  }
  for(let j=0;j<(low?48:129);j++){
   const x=rand()*48,z=rand()*39-21,y=top-.010*x*x-.004*z*z
   const peak=5+14*rnd(),v=(6+9*rnd())*mix(.39,1,ease((x+47)/31))
   lock([[x+7,y-11,z-16],[x+6,y+2,z-10],[x-1,y+peak*.72,z+5],
    [x-v,y+peak,z+13],[x-v*1.37,y+peak*.76,z+14]],.16+.85*rnd(),color(1.19),.45,true)
  }
 }else if(i===2){
  // A broad rounded fringe bends towards the brow. Denser, softly draped
  // central strands contrast with two narrow airy windows at the temples.
  for(const [x,fan,tip,bias] of [[-50,7,36,-9],[-42,6,46,2],[-36,9,29,-4],
    [-29,7,39,-4],[-21,5,34,3],[-14,6,25,4],[-6,7,38,1],[2,8,32,7],
    [13,9,34,8],[22,6,40,6],[29,7,29,4],[36,9,35,9],[46,8,39,9]]){
   const z=97-.006*x*x
   tuft([[x*.46,120,20],[x*.72-6,115,z*.67],[x*.91-6,83,z*.95],
     [x-3,52,z+3],[x+bias,tip,z-2]],fan,Math.round(4.35*fan))
  }
  for(const x of [-42,-34,-20,-12,2,16,32,43]){
   const z=95-.005*x*x
   tuft([[x*.48,124,26],[x*.73-7,108,z*.82],[x-6,76,z+4],[x-2,47,z+5],
    [x+4+rand()*4,25+rand()*4.7+6*(x/48)**2,z-3]],3.5,6)
  }
 }
 if(wolf||i===4){
  for(const s of [-1,1]){
   for(let k=0;k<5;k++){
    const z=26-k*23,h=rand()*8
    tuft([[s*55,66,z],[s*69,45+h,z+10],[s*82,30+h,z],[s*87,17+h,z-19],[s*(91+rand()*6),24+h,z-37]],10,15)
   }
   for(let k=0;k<5;k++){
    const x=s*(41+k*7),z=-91+k*11,h=rand()*10
    const fall=wolf?17:3
    tuft([[x,48,z],[x+s*8,12,z-7],[x+s*3,-19,z],[x+s*3,-46+h-fall*.6,z-4],
     [x+s*11,-58+h-fall,z-21]],10,17)
   }
  }
  if(i===4){
   // Thick curls squeezed between the temple and the band, one wave freed
   // from the centre of the visor. The visor itself stays on the hand rig.
   for(const s of [-1,1]){
    tuft([[s*39,86,39],[s*63,58,60],[s*76,32,58],[s*88,15,34],[s*93,27,16]],13,32)
    tuft([[s*55,71,19],[s*69,42,42],[s*65,23,53],[s*61,10,54],[s*69,1,43]],6,15)
    tuft([[s*62,41,-26],[s*78,24,-45],[s*84,9,-37],[s*90,11,-31],[s*92,19,-27]],10,19)
    tuft([[s*61,29,-39],[s*75,-1,-42],[s*70,-29,-58],[s*83,-36,-65],[s*88,-27,-60]],10,25)
   }
   tuft([[18,95,49],[31,78,78],[40,53,89],[57,37,81],[74,28,60]],13,35)
   tuft([[11,76,52],[5,61,83],[-7,44,94],[-26,45,92],[-48,48,80],[-67,33,63]],9,27)
   tuft([[19,70,52],[18,56,83],[3,41,95],[-7,32,95],[-3,26,96]],3,9)
  }
 }
 function fadeEnds(mesh,n,m,start){
  const colors=[]
  for(let k=0;k<=m;k++)for(let j=0;j<=n;j++){
   const phase=j*tau/n,t=k/m
   const a=ease((t-start+.076*sin(11*phase)+.045*sin(5*phase))/(1-start))
   colors.push(1,1,1,1-a)
  }
  mesh.material=mat.clone()
  Object.assign(mesh.material,{vertexColors:true,transparent:true,depthWrite:true})
  // Keep the glTF material in BLEND mode. In WebGL skip invisible fragments
  // so the translucent underside cannot hide the fine ends behind it.
  mesh.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',
    'if(diffuseColor.a < .036) discard;')
  }
  mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  mesh.renderOrder=-1
 }
 if(i===1||i===2||sleek){
  const pony=(path,rx,rz,phase)=>{
   const curve=new T.CatmullRomCurve3(path.map(a=>V(...a)))
   const M=(a,t)=>{
    const f=curve.getPoint(t)
    const bias=sin(a*5+phase)+.52*sin(a*11-phase)
    const width=(sleek?.52+.48*ease(t/.31):.43+.59*ease(t/.23))*(1-.78*ease((t-.57)/.43))
    const w=width*(1+.061*sin(9*a+phase+t*8)+.027*cos(24*a-6*t)+.053*sin(t*16+phase))
    const p=[f.x+rx*w*sin(a)+5*t*t*sin(a*3+phase),f.y-(22*bias+5*sin(9*a))*t**4,f.z+rz*w*cos(a)]
    return [...p,.78+.2*cos(a),.1+t*.65]
   }
   const n=low?32:72,m=low?24:44
   const core=surface(g,sleek?'低马尾':'发尾',mat,n,m,(u,t)=>M(tau*u,t*.87))
   fadeEnds(core,n,m,.69)
   for(let j=0;j<(low?84:273);j++){
    const a=tau*rnd(),end=.86+rnd()*.22,p=[]
    const arc=rand()*.32,flare=rand()*18,reach=rand()*39,lift=.7+rnd()*8
    for(let k=0;k<=9;k++){
     const u=k/9
     const [x,y,z]=M(a+arc*sin(u*7),min(.999,end*u))
     const f=lift*sin(PI*u)+flare*u**4-7*(1-u)**5+12*ease((u-.6)/.4)
     const twist=sin(3*a+u*9+phase)*ease((u-.28)/.63)
     p.push([x+sin(a)*f+8*twist,y+(reach-37-150*max(0,end-1))*u**4,z+cos(a)*f+13*twist])
    }
    lock(p,j%5===0?1.53:rnd()*.52+.09,color(j%15?1.12:1.45),.36,j%6===0)
   }
  }
  if(i===1){
   // Loose layers form one continuous curtain, with an unequal fall
   // over each shoulder. The short inner mass ends above the fine tips.
   const drape=(q,t)=>{
    const x=sin(q),z=cos(q),y=85-435*t
    const distal=ease((t-.61)/.39)
    const wave=sin(6.3*x+1.45*t)+.55*sin(18.2*x-3.3*t)
    const end=distal*(18*wave+13*x+12*cos(11*q)+5*sin(32*q-2))
    const rx=81+49*ease((t-.21)/.49)-12*distal
    const rz=52-28*ease((t-.22)/.53)
    const fall=56+74*ease((t-.11)/.58)-6*distal
    const bend=(6+4*t)*sin(14*t+2.4*x)-7*ease((t-.32)/.58)
    const f=[rx*x+bend+distal*wave*4,y+end,-fall+rz*z+12*x*x+wave*6+3*sin(14*q+4*t)]
    return [...fitCap(...f),.48+.4*sin(q),.93-.75*t]
   }
   const n=low?66:128,m=low?24:45
   const curtain=surface(g,'披发 · 交错底层',mat,n,m,(u,t)=>drape(tau*u,t*.90))
   fadeEnds(curtain,n,m,.67)
   const pieces=low?99:207
   for(let j=0;j<pieces;j++){
    const a=tau*((j+.42*rand())/pieces),h=.82+.17*rnd(),tip=rand()*24-32,phase=tau*rnd()
    const wave=.13*rand(),fall=4+5*rnd(),yaw=rand()*14
    for(let l=0;l<(low?2:4);l++){
     const p=[],v=rand()*.027,s=3*rand(),curl=rand()*6,loose=l===3?6:0
     for(let k=0;k<=10;k++){
      const t=k/10,b=a+sin(7*t+phase)*wave+v*t
      const [x,y,z]=drape(b,h*t)
      const f=(fall+loose)*sin(PI*t)+s-1.5*(1-t)**6+8*t**4
      p.push([x+f*sin(a)+yaw*t**3+curl*t*t,y+(tip+curl*3)*t**4,z+f*cos(a)+curl*t])
     }
     lock(p,l===0?2.3+rnd()*1.3:l===1?.77+rnd()*.6:.18+.31*rnd(),color(1.04+.17*l),.33)
    }
   }
   for(const s of [-1,1]){
    // Under the cap the side hair wraps *behind* the ear, then rejoins
    // the loose curtain on the upper back. Independently curved departures
    // remove the two rigid parallel rails that used to outline each ear.
    const n=low?42:94
    for(let j=0;j<n;j++){
     const u=(j+rnd())/n,b=rand(),d=rand(),z=21-83*u
     const t=8*sin(5*u)+b*6,x=77-5*u+5*d
     const path=[[s*62,68,z+9],[s*(x+3),40,z+9],
      [s*(x+5),19,z-6],[s*(x+6),-7,z-20],[s*(x+7+t),-51,z-35+b*5],
      [s*(94+t),-97+12*d,z-46],[s*(98+12*d),-159+16*b,z-62],
      [s*(113+17*d),-239+41*b,z-80+12*d],[s*(116+8*t*.15),-314+33*b,z-86]]
     lock(path,j%4===0?1.7+rnd():.21+.54*rnd(),color(1.21),.36,true)
    }
    tuft([[s*35,56,52],[s*65,32,41],[s*67,9,32],[s*69,-12,29],[s*66,-38,16]],2,7)
    tuft([[s*49,76,22],[s*76,34,21],[s*83,8,12],[s*82,-30,-9],[s*92,-77,-32]],4,13)
   }
  }else if(i===2){
   for(const s of [-1,1]){
    // A rounded shoulder of pulled-up hair supports each tie. Vary the
    // radius above and below the elastic so the lock merges into the tail.
    surface(g,'高束发根',mat,36,18,(u,t)=>{
     const a=tau*u,r=1-.41*ease(t/.63)+.14*ease((t-.63)/.37)
     return [s*(42+56*t),56+9*sin(t*PI)-10*t+29*cos(a)*r,-35+9*t+35*sin(a)*r,.48+.36*cos(a),.76-.36*t]
    })
    pony([[s*67,68,-21],[s*95,56,-29],[s*105,-25,-48],[s*100,-106,-90],[s*113,-216,-127],[s*117,-305,-132],[s*122,-374,-120]],30,26,s)
    tuft([[s*72,79,-12],[s*99,54,-2],[s*114,-21,-19],[s*106,-77,-47],[s*119,-153,-97],[s*138,-207,-114]],10,28)
    tuft([[s*66,76,-10],[s*94,50,-8],[s*93,-9,-12],[s*91,-65,-20],[s*100,-128,-52]],5,13)
    // The cheek is exposed in profile. A single wispy side lock follows
    // the outer cheekbone, short of the jaw, well clear of the eye.
    tuft([[s*44,111,28],[s*59,79,62],[s*65,40,55],[s*67,6,52],[s*64,-24,48],[s*54,-52+s*6,54]],5.2,38)
    tuft([[s*53,95,39],[s*66,55,47],[s*71,23,39],[s*69,-10,33],[s*64,-24+s*4,34]],2.3,8)
    for(let j=0;j<(low?25:66);j++){
     const f=rand(),h=rand(),z=-27+19*f
     lock([[s*63,59+h*11,z],[s*82,68+h*10,z+4],[s*(104+9*h),55+5*f,z+5],
      [s*(112+10*h),22+6*h,z-5],[s*(120+7*f),-26,z-14],[s*(113+14*h),-83+27*h,z-40]],
      j%5===0?1.4:.15+.49*rnd(),color(1.31),.35,true)
    }
    for(let k=0;k<2;k++){
     const velvet=new T.MeshStandardMaterial({color:k?0x34212a:0x181419,side:T.DoubleSide,roughness:.78})
     surface(g,'丝绒发结',velvet,28,10,(u,v)=>{
      const t=sin(PI*u),w=2*v-1
      return [s*(79+t*(k?22:25)+(k?-1:1)*w*(3+t*6)-4*w*w*t),71+t*(k?15:-14)+w*(3+t*8)+(k?-1:1)*4*t*w*w,8+sin(u*tau)*11+w*4+2*cos(8*v)]
     })
     if(k===0)surface(g,'结芯',velvet,16,10,(u,v)=>[s*(81+7*cos(tau*u)*sin(PI*v)),70-9*cos(PI*v),10+9*sin(tau*u)*sin(PI*v)])
     // The outer velvet ends fold along a diagonal outward from the tie.
     surface(g,'丝绒翘角',velvet,9,16,(u,v)=>{
      const q=2*u-1,f=sin(PI*v),w=(4*(1-v)+7*f)*q
      return [s*(82+v*(k?28:33)+w*(k?-.66:.51)),71+v*(k?32:-26)+w+3*f,9+7*f-6*q*q*f-7*v]
     })
     surface(g,'丝绒缎带',velvet,6,18,(u,v)=>[s*(83+13*sin(v*2.2+k*.5)+(u-.5)*10),68-v*(k?64:86)+3*abs(2*u-1),7+5*cos(7*v)+4*u+5*k])
    }
   }
  }else{
   pony([[0,-5,-76],[0,-44,-96],[5,-84,-112],[8,-139,-131],[0,-184,-144],[-10,-248,-146],[-16,-327,-139]],38,26,1)
   const tie=new T.MeshStandardMaterial({color:0x241c22,roughness:.87})
   surface(g,'低马尾发圈',tie,42,8,(u,t)=>[sin(tau*u)*(24+sin(PI*t)), -32-12*t,-91-6*t+cos(tau*u)*21])
   for(const s of [-1,1]){
    const line=[[-5,105,52],[s*24,84,77],[s*52,62,64],[s*70,39,54],[s*74,12,50],
     [s*65,-20,49],[s*54,-43,54],[s*43,-59+s*8,46]]
    tuft(line,s<0?1.73:2.65,s<0?12:20)
    tuft([[-6,84,57],[s*22,100,73],[s*58,79,66],[s*77,54,39],[s*78,34,-1],[s*66,15,-47],[s*29,-21,-91]],6.7,31)
    tuft([[-7,96,54],[s*30,116,63],[s*65,89,53],[s*80,58,12],[s*74,22,-42],[s*48,5,-75],[s*18,-12,-85]],5.5,20)
    // A narrow, asymmetric grey streak follows the actual root
    // surface, never a solid patch over the part. The outer filaments
    // follow the cheek locks while the inner filaments tuck at the ear.
    for(let j=0;j<(low?13:30);j++){
     const d=rand(),lift=rand(),p=[]
     const tone=new T.Color([0xaca9a7,0x828083,0x949299,0xc4c0b9,0x605f60][j%5])
     for(let k=0;k<=12;k++){
      const u=k/12,a=part+s*(.02+u*(1.43+.39*d))
      const t=(.19+d*.056+.023*sin(4*u+d))*(1-u*.77)+.041*sin(PI*u)
      const h=5.6+lift+1.5*sin(PI*u)-10*(1-u)**8-8*u**6
      p.push(scalp(a,t,h).slice(0,3))
     }
     lock(p,(s===1?.31:.19)*(.96+.34*lift),tone,.18,true)
     if(j%4===1)lock(line.map(([x,y,z],k)=>[x+1.4*d,y+2*d,z+1.3*lift+.54*sin(k+d)]),.27,tone,.2,true)
    }
    // Silver is carried by real, swept fibres from part to mastoid.
    for(let j=0;j<(low?19:48);j++){
     const t=rnd(),root=[.17,.25,.37,.54,.67][j%5]+.077*t,p=[]
     const start=.03+rand()*.025
     for(let k=0;k<=10;k++){
      const u=k/10,a=part+s*(start+u*(1.98+t*.81)),v=root*(1-u**1.78)+.08*sin(PI*u)
      const [x,y,z]=scalp(a,v,3.1+rand()*.52-8*(1-u)**8-6*u**8)
      p.push([x,y,z])
     }
     lock(p,.12+.22*rnd(),new T.Color([0x73706e,0x6a6868,0x87837f,0x717070][j%4]))
    }
   }
  }
 }
 if(i===0){
  // Loose fringe on the shorter side of the part.
  tuft([[14,106,54],[23,94,83],[27,70,93],[40,52,88],[57,38,75]],9,24)
  tuft([[21,104,54],[21,84,87],[12,59,94],[4,43,97],[-6,36,96]],6.5,15)
  tuft([[21,113,44],[4,120,81],[-19,83,97],[-45,64,89],[-71,43,62]],10,27)
 }else if(i===7){
  // A shorter, brushed-up temple above a deeper lateral part.
  tuft([[30,96,47],[32,104,73],[14,114,84],[-19,105,85],[-53,78,79],[-71,57,47]],10,33)
  tuft([[28,96,52],[40,99,70],[55,77,72],[72,60,48],[77,44,30]],8,24)
 }
 // The central part and the nape are distinct root zones. In gathered
 // styles they *leave* the neck, climbing around the skull to the tie.
 if(gathered)for(const side of [-1,1]){
  const N=low?74:147
  for(let j=0;j<N;j++){
   const h=(j+.5)/N,root=rand()*.012
   let a,t
   if(sleek){
    // Low ponytail: comb from the central part over the temporal ridge,
    // and lift the lower edge separately into the underside of the band.
    if(h<.52){a=.08+.95*h;t=.09+.86*h/.52}
    else if(h<.76){a=1.25+1.67*(h-.52)/.24;t=.024}
    else {a=2.11+.97*(h-.76)/.24;t=.78}
   }else{
    // The two sides of the centre part curve up towards each high tie.
    if(h<.47){a=PI-.011;t=.012+.96*h/.47}
    else if(h<.8){a=1.6+1.55*(h-.47)/.33;t=.015}
    else {a=.9+.54*(h-.8)/.2;t=.12+.77*(h-.8)/.2}
   }
   const tie=sleek?PI-.021:1.85,target=sleek?.011:.331
   const slope=(sleek?.068:.074)*rand(),wave=rand()*.038
   const reach=rnd()*4,phase=tau*rnd()
   for(let l=0;l<(low?2:4);l++){
    const p=[],u=rand(),v=rand(),depth=1.2+2*rnd(),bend=rand()*.051
    for(let k=0;k<=9;k++){
     const q=k/9,swirl=sin(q*PI),pull=sleek?ease((q-.78)/.22):ease((q-.74)/.26)
     const A=side*(mix(a+root,tie,q)+wave*swirl+bend*q*q+u*.018*(1-q))
     const tilt=sleek?(h>=.52&&h<.76?.018:.061):h<.47?-.11:.013
     const f=mix(t,target,q)+swirl*(tilt+slope*.32)+v*.019*q
     const height=-4*(1-q)**8+1.2*ease(q/.14)+swirl*(depth+reach*.34+.63*sin(phase+6*q))*.67
     const [x,y,z]=scalp(A,cl(f),height)
     // Keep the inlet inside the tail's cross section, not on its silhouette.
     const X=sleek?side*(9+7*u):side*(84+9*u)
     const Y=sleek?-34-5*v:62+11*v
     const Z=sleek?-82+7*sin(phase+u):-27+13*cos(phase+u)
     p.push([mix(x,X,pull),mix(y,Y,pull),mix(z,Z,pull)])
    }
    const isSilver=sleek&&l>1&&j%39===17
    lock(p,l===0?1.24+.75*rnd():l===1?.64:.15+rnd()*.21,isSilver?new T.Color(0x5f5a58):color(1.06+.13*l),.24)
   }
  }
  // Short baby hair breaks the hairline below the lifted bundles.
  for(let n=0;n<(low?41:91);n++){
   const a=1.75+rnd()*1.36,sgn=sleek?.2:-.18
   const loose=rnd(),drift=rand()*.1,p=[]
   for(let k=0;k<6;k++){
    const t=k/5,[x,y,z]=scalp(side*(a+sgn*t+drift*sin(t*3)),.11*t,-1+3*sin(PI*t))
    p.push([x+side*(1-t)*drift*14,y-(3+6*loose)*(1-t)**2,z+3*cos(PI*t)])
   }
   lock(p,.1+.29*rnd(),color(1.22),.48)
  }
 }
 if(!gathered&&i!==1)for(const side of [-1,1]){
  // Individual growth guides fan from the whorl, blend into the mastoid
  // and then follow the character's cut. Keep the tips in separated locks.
  const N=low?53:97,layer=flipped?6:5
  for(let j=0;j<N;j++){
   const a=1.69+(PI-1.69)*(j+rnd())/N,back=ease((a-1.69)/.77)
   const jitter=.57*sin(13*a+side+i)+.43*sin(24*a+i*1.39)
   const len=wolf?29:i===4?24:i===0?16:red?7.8:11.8
   const reach=len*(.56+.46*back)*(.4+.91*rnd()+.37*jitter)
   const sweep=flipped?.27*sin(8*a+i):red?-.16+.19*sin(6*a):i===7?.22+.17*sin(4*a):.25*sin(8*a)+.12
   const roll=(flipped?.17:.083)*sin(12*a+side),phase=tau*rnd()
   const arc=(wolf?9.1:i===4?11.2:red?2.5:i===7?3.8:5)*(.73+.49*jitter+.61*rnd())
   const crown=.21+.26*rnd(),width=flipped?2.2:red?1.16:1.37
   for(let l=0;l<(low?3:layer);l++){
    const u=rand(),v=rand(),p=[],fine=l>2
    const length=reach*(1+.32*u+(fine?.51:-.09))
    const base=crown+.07*v
    const lift=.6+2.3*rnd()+(fine?.91:0),spread=flipped?.15:.106
    const offset=rand()*spread
    for(let k=0;k<=8;k++){
     const t=k/8,q=cl((t-.40)/.60),phase2=5*t+phase
     const b=side*(a+sweep*(t-.71)+u*.021+roll*sin(t*PI)+offset*q*q+.028*sin(phase2))
     const f=base*(1-t)**1.78
     const [x,y,z]=scalp(b,f,-6*(1-t)**5+lift*sin(t*PI))
     const drop=length*(q*q*(1.9-.9*q))
     const Y=y-drop
     const dr=undercut(b,Y)
     const r=mix(Math.hypot(x,z+8),dr+lift*(1+.46*v)+arc*q*q,ease(q))
     // Deflect endings around curl ridges. Adjacent strands have a shared
     // sweep but independently branching final bends and unequal lengths.
     const curl=side*spread*q*q*(1.07*v+1.38*sin(phase+q*2.43)+.79*sin(15*a+i))
     const A=b+curl
     p.push([sin(A)*r,Y+(flipped?5:1.1)*q*q*(1+sin(phase2)),cos(A)*r-8])
    }
    lock(p,l===0?width*(.72+.42*rnd()):l===1?.48+rnd()*.32:.14+.29*rnd(),color(1.14+.11*l+.13*jitter),.34)
   }
  }
 }
 // Grazing flyaways skim the wave. Start each one below the crest
 // and vary the lift independently to avoid parallel outlines.
 if(i===7||i===0||wolf||red){
  for(let j=0;j<(low?47:114);j++){
   const a=PI*rand(),t=.74+.25*rnd(),base=red?.11:.28
   const bend=red?-.65:(a>part?1:-1)*(.23+.58*rnd())
   const lift=1.3+4*rnd(),reach=base*(.5+rnd()),p=[]
   for(let k=0;k<=6;k++){
    const u=k/6,b=a+bend*u
    const height=lift*sin(PI*u)-4.5*(1-u)**5-1.5*u**5
    p.push(scalp(b,t-reach*u,height).slice(0,3))
   }
   lock(p,.16+rnd()*.42,color(1.39),.43)
  }
 }
 if(i===1||i===4)hat(g,i,fibres)
 if(i===0){
  // Short broken hairs dispersed across the whorl. Anchor both ends
  // below the adjacent locks and lift only the middle into the light.
  for(let j=0;j<(low?36:94);j++){
   const a=tau*rand(),h=.76+.20*rnd(),turn=(sin(a-part)>0?1:-1)*(.26+.83*rnd())
   const phase=tau*rnd(),loft=4+8*rnd()**2,length=.14+.29*rnd(),p=[]
   for(let k=0;k<=8;k++){
    const t=k/8,b=a+turn*t+.033*sin(9*t+phase)
    const lift=(loft+1.9*sin(7*t+phase))*sin(PI*t)-3*(1-t)**4-2.3*t**5
    p.push(scalp(b,h-length*t,lift).slice(0,3))
   }
   lock(p,.107+.176*rnd(),color(1.24),.44)
  }
 }
 fibres.finish('Fibre_'+i)
 // Called once on completion of the asynchronous face load. Work in
 // cylindrical sections rather than sampling a front-view height map.
 return geo=>{
  // Darken just the scalp under the short roots, skipping the external ear.
  // Work on the actual mesh so a change of camera cannot open up a bare strip.
  const cc=geo.attributes.color,pp=geo.attributes.position
  for(let j=0;j<pp.count;j++){
   const x=pp.getX(j),y=pp.getY(j),z=pp.getZ(j)
   const a=Math.atan2(x,z+8),u=abs(a)
   if(u<.81||y< -51||!geo.userData.exterior[j])continue
   const w=ease((u-.81)/.43)*ease((y-edge(a)+8)/17)*ease((y+51)/17)
   if(w>0)cc.setXYZ(j,cc.getX(j)*mix(1,red?.115:.021,w),cc.getY(j)*mix(1,.018,w),cc.getZ(j)*mix(1,.022,w))
  }
  const radiusAt=cranialSections(geo),band=edgeMesh.geometry,position=band.attributes.position
  for(let row=0;row<=rows;row++)for(let k=0;k<=cols;k++){
   const j=row*(cols+1)+k,v=row/rows,x=position.getX(j),y=position.getY(j),z=position.getZ(j)
   const a=Math.atan2(x,z+8),r=Math.hypot(x,z+8),face=radiusAt(a,y)
   if(!face||v===1)continue
   const contact=face-1.6+2.2*ease(v/.36)
   const front=ease((1.68-abs(a))/.33),nape=ease((abs(a)-1.97)/.44)
   const w=(1-ease((v-.32)/.68))*(front+nape*(gathered?.84:flipped?.43:i===0?.59:.84))
   const size=mix(r,contact,w)
   position.setXYZ(j,size*sin(a),y,size*cos(a)-8)
  }
  position.needsUpdate=true;band.computeVertexNormals();band.computeBoundingSphere()
  // Individual rooted fibres turn into the part. Along the forehead they
  // actually emerge from the fitted face and arch up over the root band.
  const fuzz=fibreBatch(g,low,i,tile),N=low?195:444
  for(let j=0;j<N;j++){
   const a=1.44*((j+rnd())*2/N-1),s=a>part?1:-1
   const y=edge(a)+rand()*5.5+sin(a*27+i)*1.52-1.7
   const source=scalp(a,0),start=Math.atan2(source[0],source[2]+8)
   const turn=(sleek?.19:red?.084:.15)*s*(.24+rnd())+rand()*.036
   const len=.145+.18*rnd(),rise=1.4+1.7*rnd(),p=[]
   for(let k=0;k<=5;k++){
    const u=k/5,b=a+turn*u,outer=scalp(b,u*len)
    const h=mix(y,outer[1],ease(u*1.57))+rise*sin(u*PI)
    const angle=mix(start+turn*u,Math.atan2(outer[0],outer[2]+8),u)
    const r=radiusAt(angle,h)
    if(!r&&k<2)break
    const root=(r||Math.hypot(outer[0],outer[2]+8))-.67+ease(u/.43)*1.86
    const d=mix(root,Math.hypot(outer[0],outer[2]+8),ease((u-.27)/.67))+rise*sin(u*PI)-1.6*u**6
    p.push([sin(angle)*d,h,cos(angle)*d-8])
   }
   if(p.length===6)fuzz.strand(p,.077+rnd()**2*.145,color(1.02+rnd()*.45),.65)
  }
  // Isolated finer secondary contours. These follow the major
  // parting with different lengths and release angles.
  for(let j=0;j<(low?51:116);j++){
   const a=rand()*(gathered?1.12:PI),start=.56+.42*rnd(),turn=(a>part?1:-1)*(.19+.36*rnd())
   const loft=(sleek?3:red?6:8)*(.47+.74*rnd()),p=[]
   for(let k=0;k<=6;k++){
    const u=k/6,b=a+turn*u+.046*sin(5*u+3*a)
    p.push(scalp(b,mix(start,.08,u),loft*sin(PI*u)-5*(1-u)**5+1.3*u).slice(0,3))
   }
   fuzz.strand(p,.07+.13*rnd(),color(1.36),.75,j%3===0)
  }
  for(const side of [-1,1])for(let j=0;j<(low?50:140);j++){
   const a=side*(1.32+rnd()*(gathered?.24:.91)),away=abs(a)-1.32
   const [x,y,z]=scalp(a,.056,1.3),length=6+13*rnd()
   const start=scalp(a-side*.14,.26,0).slice(0,3)
   fuzz.strand([start,[x,y+3,z],[x-side*(5+5*away),y-length*.48,z-2],[x-side*(13+6*away),y-length,z-3]],.13+rnd()*.35,color(1.06),.61)
  }
  // Very short pigmented down on the actual neckline. Line up its roots
  // with the skin section rather than with the volume of the coiffure.
  if(!gathered&&!flipped&&i!==1)for(let j=0;j<(low?180:456);j++){
   const side=rnd()>.5?1:-1,a=side*(2.05+rnd()*1.09)
   const y=edge(a)+rand()*8-2,reach=7+21*rnd(),s=.14*rand()+side*.038
   const p=[],wave=.04*rand(),rise=.8+1.4*rnd()
   for(let k=0;k<=5;k++){
    const t=k/5,b=a+s*(t-.23)+wave*sin(t*4),h=y+reach*(.41-t)
    const r=radiusAt(Math.atan2(sin(b),cos(b)),h)
    if(!r)break
    const f=r+rise*sin(PI*t)+.77-1.12*(1-t)**4
    p.push([sin(b)*f,h,cos(b)*f-8])
   }
   if(p.length===6)fuzz.strand(p,.1+.31*rnd(),color(1.26),.35)
  }
  if(i>0){
   // Short roots are bound to the measured mastoid, not a cylinder.
   // They disappear into the elastic on a collected style, lie against
   // the neck on a crop, and flare into the longer layers of the wolf cut.
   const n=low?103:285
   for(let j=0;j<n;j++){
    const s=j%2===0?1:-1
    const a=s*(2.04+rnd()*1.10),h=edge(a)+2+4*rand()
    const length=(red?9:i===7?12:gathered?17:23)*(.83+.77*rnd())
    const sweep=(gathered?.16:flipped?.21:.13)*rand()
    const phase=rnd()*tau,loft=(flipped?3.1:1.15)*(.6+.78*rnd())
    const path=[]
    for(let k=0;k<=7;k++){
     const t=k/7,b=a+sweep*t+.025*sin(t*5+phase)
     const y=h+length*(gathered?t-.27:.68-t)
     const r=radiusAt(Math.atan2(sin(b),cos(b)),y)
     if(!r)break
     const w=r+loft*sin(PI*t)+1.1*ease(t/.17)-1.32*(1.-t)**5
     path.push([w*sin(b),y,w*cos(b)-8])
    }
    if(path.length===8)fuzz.strand(path,.081+.129*rnd(),color(.93+rnd()*.48),.42)
   }
   // One fan per lock with short, irregular split ends. Keep a natural
   // weight gradient from the tie down to the last few centimetres.
   if(i===1||i===2||sleek)for(let j=0;j<(low?32:98);j++){
    const s=j%2?1:-1,h=rand(),w=rand(),phase=rnd()*tau
    const path=[]
    for(let k=0;k<=9;k++){
     const t=k/9,loose=ease((t-.51)/.49)
     let x,y,z
     if(i===1){
      x=s*(64+51*t+8*h+8*sin(9*t+phase))
      y=44-375*t+24*loose*w
      z=-54-98*t+17*h+13*sin(8*t+phase)
     }else if(i===2){
      x=s*(84+31*t+17*w+5*sin(t*6+phase))
      y=54-419*t+32*loose*h
      z=-27-113*ease(t/.76)+21*h+5*sin(t*11+phase)
     }else{
      x=18*s*(1.+.62*sin(t*4))+10*w+t*(8.-19*t)+3*sin(t*8+phase)
      y=-32-298*t+22*loose*h
      z=-95-52*ease(t/.59)+17*h+5*sin(t*6+phase)
     }
     path.push([x,y,z])
    }
    fuzz.strand(path,.086+.192*rnd(),color(1.19+rnd()*.37),.39)
   }
  }
  fuzz.finish('细绒发与胎毛_'+i)
 }
}
// Sample the full azimuth around the ear axis, including the nape.
// Interpolating in azimuth and height also covers the temple profiles.
function cranialSections(geo){
 const p=geo.attributes.position,ix=geo.index.array,cols=361,rows=195
 const grid=new Float32Array(cols*rows),projected=new Float32Array(p.count*3)
 const degree=180/PI
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),z=p.getZ(j)+8
  projected[3*j]=180+degree*Math.atan2(x,z)
  projected[3*j+1]=p.getY(j)+68
  projected[3*j+2]=Math.hypot(x,z)
 }
 for(let j=0;j<ix.length;j+=3){
  const a=3*ix[j],b=3*ix[j+1],c=3*ix[j+2],x=projected[a],y=projected[a+1]
  if(y< -12||y>rows+12)continue
  const bx=projected[b],by=projected[b+1],cx=projected[c],cy=projected[c+1]
  const dx=bx-x,dy=by-y,ex=cx-x,ey=cy-y,det=dx*ey-dy*ex
  if(abs(det)<1e-6||abs(dx)>120||abs(ex)>120)continue
  const endX=min(cols-1,max(x,bx,cx)),endY=min(rows-1,max(y,by,cy))
  for(let h=max(0,Math.ceil(min(y,by,cy)));h<=endY;h++)for(let k=max(0,Math.ceil(min(x,bx,cx)));k<=endX;k++){
   const u=((k-x)*ey-(h-y)*ex)/det,v=((h-y)*dx-(k-x)*dy)/det
   if(u<-.0001||v<-.0001||u+v>1.0001)continue
   const t=h*cols+k
   grid[t]=max(grid[t],(1-u-v)*projected[a+2]+u*projected[b+2]+v*projected[c+2])
  }
 }
 for(let h=0;h<rows;h++){
  const k=h*cols
  let left=0,right=0
  for(let j=1;j<10;j++){
   if(!left&&grid[k+j])left=j
   if(!right&&grid[k+360-j])right=j
  }
  if(!left||!right)continue
  for(let j=-right+1;j<left;j++){
   const v=mix(grid[k+360-right],grid[k+left],(j+right)/(left+right))
   if(j<=0)grid[k+360+j]=v
   if(j>=0)grid[k+j]=v
  }
 }
 return (angle,height)=>{
  height+=68
  const x=min(359.99999,max(0,180+degree*angle)),k=Math.floor(x),h=Math.floor(height),n=h*cols+k
  if(k<0||k>=cols-1||h<0||h>=rows-1)return 0
  const a=grid[n],b=grid[n+1],c=grid[n+cols],d=grid[n+cols+1]
  return min(a,b,c,d)>0?mix(mix(a,b,x-k),mix(c,d,x-k),height-h):0
 }
}
function hat(g,i,threads){
 const navy=i===4
 // The wool follows the bias of the knit around the eight joined panels.
 // Bake stitches in UV space; the fine ribbing mipmaps away at distance.
 const W=512,H=256,data=new Uint8Array(W*H*4)
 let seed=0x726942
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let k=0;k<H;k++)for(let j=0;j<W;j++){
  const a=tau*j/W,b=tau*k/H
  const v=navy?sin(72*a+23*b)*.43:sin(48*a+1.2*sin(23*b))
  const w=navy?sin(104*a-26*b)*.4:cos(48*a-1.3*sin(23*b))
  const value=234+(navy?7:9)*v+5*w+(rand()-.5)*23+3*cos(4*a+7*b)
  const l=(k*W+j)*4
  data[l]=data[l+1]=data[l+2]=min(255,value);data[l+3]=255
 }
 const weave=new T.DataTexture(data,W,H)
 weave.colorSpace=T.SRGBColorSpace
 weave.name=navy?'斜纹棉':'罗纹针织';weave.generateMipmaps=true
 weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(navy?5:3,navy?3:2)
 weave.minFilter=T.LinearMipmapLinearFilter;weave.magFilter=T.LinearFilter
 weave.anisotropy=4;weave.needsUpdate=true
 const cloth=new T.MeshPhysicalMaterial({map:weave,bumpMap:weave,bumpScale:navy?.00032:.00067,
  color:navy?0x232a3d:0xe0cfbc,roughness:.88,side:T.DoubleSide,
  sheen:navy?.14:.28,sheenColor:navy?0x605f69:0xe4d6ce,sheenRoughness:.82})
 const opening=a=>.197*sqrt(max(0,1-((a-PI)/.48)**2))
 const crown=(a,t)=>{
  const p=(navy?mix(opening(a),1,t):t)*PI*.5,c=cos(p),s=sin(p)
  if(navy){
   const r=c*(1+.015*cos(a*6))
   return [r*sin(a)*91,59-10*cos(a)*c*c+s*98+13*s*s,-10+r*cos(a)*119]
  }
  const seam=sin(4*a+.11*sin(a*3)+.27*s)
  const fold=sin(a*3+2*t)+.42*sin(a*6-3*t)+.36*cos(a*15+6*t)
  const swell=1+.162*sin(3.83*p)+.024*fold-.025*bell(seam,.23)
  const r=c*swell
  return [r*sin(a)*94+4*s,59-11*cos(a)*c*c+s*83+fold*c*3+2*sin(7*a+1)*c*s,
   -10+r*cos(a)*116-6*s]
 }
 surface(g,'冠片',cloth,navy?100:154,36,(u,v)=>crown(tau*u,v))
 surface(g,'檐口',cloth,112,8,(u,v)=>{
  const a=tau*u
  if(navy){
   const span=ease((abs(a-PI)-.43)/.075)
   return [sin(a)*93,54-10*cos(a)+(11+10*span)*v,-10+cos(a)*121]
  }
  const r=1+.014*sin(PI*v)+.009*sin(6*a+.8)
  return [r*sin(a)*93,49-11*cos(a)+19*v+2*sin(a*3),-10+r*cos(a)*119]
 })
 // The bill turns back into the band at both ends. Preserve the
 // hand contact surface across the centre of the baseball visor.
 const visor=(u,v)=>{
  const t=(u-.5)*2,a=1.28*t,b=ease((abs(t)-(navy?.66:.4))/(navy?.34:.6))
  const x=sin(a)*(87+v*7),z=-8+102*cos(a)+v*(navy?76:48)*sqrt(1-t*t)
  const y=navy?62-16*t*t-15*v:56-18*t*t-16*v+4.7*sin(v*PI)
  return [mix(x,91*sin(a),b),mix(y,(navy?56:52)-8*cos(a),b),mix(z,-10+119*cos(a),b)]
 }
 surface(g,'帽檐',cloth,68,15,visor)
 if(!navy){
  surface(g,'帽檐里布',cloth,68,15,(u,v)=>{
   const [x,y,z]=visor(u,v)
   return [x,y-4.4,z]
  },true)
  for(let j=0;j<2;j++){
   const line=[]
   for(let k=0;k<=34;k++){
    const [x,y,z]=visor(.11+.78*k/34,.92-j*.09)
    line.push([x,y+.54,z])
   }
   threads.strand(line,.41,0xb89e87)
  }
 }
 surface(g,'包边',cloth,68,5,(u,v)=>{
  const [x,y,z]=visor(u,1)
  return [x,y-(navy?2.8:4.4)*v,z+(navy?1.3:2)*sin(PI*v)]
 })
 const seams=navy?6:8
 for(let k=0;k<seams;k++){
  const a=tau*k/seams,path=[]
  for(let j=0;j<=10;j++){
   const [x,y,z]=crown(navy?a:a-(.11*sin(a*3)+.27*sin(j*PI/20))*.25,j/10);path.push([x*1.007,y+.64,z*1.007])
  }
  threads.strand(path,navy?.66:.64,navy?0x333848:0xbfae9e)
 }
 if(navy){
  const adjuster=new T.MeshStandardMaterial({color:0x989189,metalness:.71,roughness:.38,side:T.DoubleSide})
  surface(g,'调节扣',adjuster,20,6,(u,v)=>{
   const a=tau*u,d=1+.21*v
   return [28+5*cos(a)*d,69+6*sin(a)*d,-127+cos(a)*2.1]
  })
  surface(g,'帽扣',cloth,24,10,(u,v)=>[7*sin(tau*u)*sin(PI*v),170-4*cos(PI*v),-10+7*cos(tau*u)*sin(PI*v)])
  // Project-specific eight-point mark.
  const star=new T.Shape()
  for(let j=0;j<16;j++){
   const a=PI*j/8,r=j%2?6:j%4?10:17
   star[j?'lineTo':'moveTo'](r*sin(a),r*cos(a))
  }
  const badge=new T.Mesh(new T.ExtrudeGeometry(star,{depth:1,bevelEnabled:false}),new T.MeshStandardMaterial({color:0xf5efde}))
  badge.rotation.x=-.33;badge.position.set(0,86,103);badge.name='八角绣章';g.add(badge)
 }
}
