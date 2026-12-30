import {bite} from './profile.js'
import {dermis} from './epidermis.js'
// Face coordinates in millimetres. All strains are evaluated from the bind
// pose so that releasing a grab or seeking on the time line is reversible.
import * as T from './three.js'
const {min,max,abs,exp,sin}=Math
const bell=q=>exp(-q*q),unit=x=>min(1,max(0,x))
const lipY=[-62.56,-59.345,-57.472,-63.066,-63.65,-65.619,-65.057,-69.58]
const span=[23,26,21.6,22,24,23,21.5,23]
const sensitivity=[.84,1.04,.98,.77,.87,.93,.79,.75]
// Local tangent frame for one cheek, in millimetres. Index order is
// outward from the nose, down from the orbit, then inward to the bone.
// This small-strain elastic volume is only constructed on first contact.
// Each 6 mm cell is divided into 6 linear tetrahedra. The depth-2 nodes
// and the boundary are fixed. Both cheeks share the stiffness matrix.
const pitch=6,nx=12,ny=16,plane=nx*ny,dof=plane*2*3
let elasticity
function stiffness(){
 const rows=Array.from({length:dof},()=>new Map())
 const free=i=>i<2*plane&&i%nx!==0&&i%nx!==nx-1&&i%plane>=nx&&i%plane<plane-nx
 const step=[1,nx,plane],sign=[1,-1,-1]
 for(let iz=0;iz<2;iz++)for(let iy=0;iy<ny-1;iy++)for(let ix=0;ix<nx-1;ix++){
  const first=iz*plane+iy*nx+ix,x=(ix+1.5)*pitch,y=(iy+1.5)*pitch
  // Relative stiffness is higher at the nasal wall, zygoma and mandible.
  const mu=(iz?1.25:.84)+2.5*bell(x/16)+1.3*bell((x-47)/18)*bell((y-17)/13)+1.7*bell((y-86)/16)
  const lambda=2.4*mu
  for(const [i,j,k] of [[0,1,2],[1,2,0],[2,0,1],[2,1,0],[0,2,1],[1,0,2]]){
   const nodes=[first,first+step[i],first+step[i]+step[j],first+1+nx+plane]
   // Shape gradients, with the common volume / pitch² absorbed into mu.
   const grad=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]]
   grad[0][i]=-sign[i];grad[1][i]=sign[i]
   grad[1][j]=-sign[j];grad[2][j]=sign[j]
   grad[2][k]=-sign[k];grad[3][k]=sign[k]
   for(let a=0;a<4;a++)if(free(nodes[a]))for(let b=0;b<4;b++)if(free(nodes[b])){
    const A=grad[a],B=grad[b],dot=mu*(A[0]*B[0]+A[1]*B[1]+A[2]*B[2])
    for(let u=0;u<3;u++)for(let v=0;v<3;v++){
     const row=rows[3*nodes[a]+u],col=3*nodes[b]+v
     const w=lambda*A[u]*B[v]+mu*B[u]*A[v]+(u===v?dot:0)
     if(w)row.set(col,(row.get(col)||0)+w)
    }
   }
  }
 }
 const start=[],idx=[],val=[],diag=[]
 for(let r=0;r<dof;r++){
  start.push(idx.length);diag.push(rows[r].get(r)||0)
  for(const [i,v] of rows[r])if(r!==i&&abs(v)>1e-8){idx.push(i);val.push(v)}
 }
 start.push(idx.length)
 return {start:Int32Array.from(start),idx:Int32Array.from(idx),val:Float64Array.from(val),diag:Float64Array.from(diag)}
}
// The contact patch stays at its original material coordinates. Solve the
// three independent right-hand sides once on press, then recombine them
// as the finger moves. No per-frame iteration drift or history dependence.
function contactPatch(x,y){
 const {start,idx,val,diag}=elasticity??=stiffness()
 const vec=()=>new Float64Array(dof)
 const D=diag.slice(),pin=vec()
 for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
  const grip=72*bell(((i+1)*pitch-abs(x))/9)*bell(((j+1)*pitch+y)/9)
  for(let q=0;q<3;q++){
   const n=(j*nx+i)*3+q
   pin[n]=grip;D[n]+=grip
  }
 }
 const columns=[0,1,2].map(axis=>{
  const displacement=vec(),r=vec(),p=vec(),q=vec()
  let rr=0
  for(let i=axis;i<plane*3;i+=3){
   r[i]=pin[i];p[i]=r[i]/(D[i]||1);rr+=r[i]*p[i]
  }
  // Diagonally preconditioned conjugate gradients for K + contact springs.
  for(let iteration=0;iteration<30&&rr>1e-10;iteration++){
   let pq=0
   for(let i=0;i<dof;i++){
    let v=D[i]*p[i]
    for(let j=start[i];j<start[i+1];j++)v+=val[j]*p[idx[j]]
    q[i]=v;pq+=p[i]*v
   }
   const alpha=rr/pq
   let next=0
   for(let i=0;i<dof;i++){
    displacement[i]+=alpha*p[i];r[i]-=alpha*q[i]
    q[i]=r[i]/(D[i]||1);next+=r[i]*q[i]
   }
   for(let i=0;i<dof;i++)p[i]=q[i]+next/rr*p[i]
   rr=next
  }
  return displacement
 })
 const field=new Float32Array(plane*3)
 return {x,y,field,solve(dx,dy,depth){
  const side=x<0?-1:1
  for(let i=0;i<field.length;i++){
   const w=columns[0][i]*side*dx+columns[1][i]*dy-columns[2][i]*depth
   field[i]=i%3===0?side*w:w
  }
 }}
}
function sampleGrid(grid,k,u,v){
 const n=k+3*nx
 return (1-v)*((1-u)*grid[k]+u*grid[k+3])+v*((1-u)*grid[n]+u*grid[n+3])
}

// A short, channel-dependent diffuse wrap. Larger curvature at the alae
// and lips lets red light travel farther over the terminator. Direct
// specular, shadow visibility, albedo and the irradiance integral are kept.
const skinBRDF=T.ShaderChunk.lights_physical_pars_fragment.replace(
 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
 `float skinNL=dot(geometryNormal,directLight.direction);
 vec3 wrap=vec3(.37,.187,.113)*skinScatter;
 vec3 diffuseFalloff=max(vec3(0.),skinNL+wrap)/((1.+wrap)*(1.+wrap));
 reflectedLight.directDiffuse += mix(vec3(dotNL),diffuseFalloff,.52)*directLight.color*BRDF_Lambert(material.diffuseColor);
 // A restrained view-dependent red lift supplies the thin subsurface layer
 // visible at cheeks, ears and the lower lip. It is deliberately additive and
 // low energy so it cannot turn the whole face into a waxy red mask.
 float viewWrap=pow(clamp(1.0-dot(geometryNormal,geometryViewDir),0.0,1.0),1.72);
 vec4 dermalSample=texture2D(uDermis,vLocalSkin.xy/72.0);
 float thickness=.46+.34*dermalSample.b+.20*dermalSample.g;
 float tissueTone=.68+.32*dermalSample.g;
 reflectedLight.directDiffuse+=directLight.color*vec3(.010,.0031,.0021)*viewWrap*tissueTone*(.78+.44*thickness);`
)
// Lin's fitted bridge has a horizontal exposure change between the two
// periorbital samples. Only de-band this narrow strip on its local copy.
// Keep the eye corners and pores intact and never filter it twice.
const resolved=new WeakSet()
function bridge(texture){
 if(!texture||resolved.has(texture))return
 const {data,width:w,height:h}=texture.image
 if(!data||w!==792||h!==768)return
 resolved.add(texture)
 const sample=data.slice()
 for(let j=0;j<h;j++){
  const y=(j+.5)*218/h-122
  if(y<-6||y>14)continue
  const vy=bell((y-7.25)/4.1)+.74*bell((y-.6)/2.8)
  for(let i=0;i<w;i++){
   const x=(i+.5)*224/w-112
   const k=(j*w+i)*4,weight=unit((17-abs(x))/6)*vy
   if(weight<.002)continue
   for(let c=0;c<3;c++){
    let sum=0
    for(let t=-15;t<=15;t++)sum+=sample[k+c+4*w*t]*(16-abs(t))
    data[k+c]=Math.round(sample[k+c]+(sum/256-sample[k+c])*weight)
   }
  }
 }
 texture.needsUpdate=true
}
export function tissue(root,id){
 const skull=root.getObjectByName('面部 • 骨相')
 const g=skull.geometry,p=g.attributes.position,base=p.array.slice(),m=skull.material
 // The preview normals are transferred from the full-resolution surface.
 // Apply only the normal DELTA of the coarse mesh to retain those details.
 const normal=g.attributes.normal, restNormal=normal.array.slice()
 let bindNormal=null
 const weights=[],yLip=lipY[id]-bite(id),width=span[id]
 // The previous pass left the diffuse flush almost at zero because the
 // control vector carried only the lip Y coordinate. A restrained per-cast
 // red response restores cheek, nose and ear blood volume while retaining a
 // matte epidermal surface.
 const flush=[.17,.20,.18,.16,.22,.17,.19,.17][id]
 const tint={value:new T.Vector3(flush,flush*.42,yLip)}
 // A stable local coordinate field keeps the sweat and blush attached
 // to the moving subject instead of swimming over the surface.
 const granules=dermis(id)
 m.addEventListener('dispose',()=>granules.dispose())
 const previous=m.onBeforeCompile
 m.onBeforeCompile=shader=>{
  // Keep the shared film finish when the interactive facial response is
  // installed after the character material pass. Both layers write into the
  // same physical-light chunks and remain deterministic for the bind pose.
  previous?.(shader)
  shader.uniforms.uDermis={value:granules}
  shader.uniforms.uFlush=tint
  shader.vertexShader='varying vec3 vLocalSkin;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLocalSkin=position;')
  shader.fragmentShader='varying vec3 vLocalSkin;uniform vec3 uFlush;uniform sampler2D uDermis;\n'+shader.fragmentShader
  .replace('#include <lights_physical_pars_fragment>', 'float skinScatter;\n'+skinBRDF)
  .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
   float areaStep=length(fwidth(vLocalSkin));
   float bend=length(fwidth(normal))/max(areaStep,.03);
   skinScatter=clamp(.29+5.6*bend,.32,1.);
  `)
  // Three normalises the position derivatives in perturbNormalArb. Convert
  // the stored height (metres) to slope at this fragment's physical footprint.
  .replace('#include <normal_fragment_maps>',`#ifdef USE_BUMPMAP
   vec2 stepM=max(vec2(.000048),vec2(length(dFdx(vViewPosition)),length(dFdy(vViewPosition))));
   normal=perturbNormalArb(-vViewPosition,normal,dHdxy_fwd()/stepM,faceDirection);
   #else
    #include <normal_fragment_maps>
   #endif
  `)
  .replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uSkin=vec2(abs(vLocalSkin.x),vLocalSkin.y);
   float frontSkin=smoothstep(16.,56.,vLocalSkin.z);
   vec2 ruddy=(uSkin-vec2(42.,-28.))/vec2(19.,14.);
   float cheeks=exp(-dot(ruddy,ruddy));
   float nose=exp(-length((uSkin-vec2(0.,-30.))/vec2(12.,22.)));
   vec2 vermilion=(uSkin-vec2(0.,uFlush.z))/vec2(18.,5.1);
   float lips=exp(-dot(vermilion,vermilion));
   float energy=frontSkin*((cheeks*.82+nose)*(.04+uFlush.x*.145+uFlush.y*.19)+lips*.046);
   diffuseColor.rgb*=vec3(1.+energy*.66,1.-energy*.52,1.-energy*.24);
  `)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   // The cheek map transitions around the temple instead of stretching
   // flat in profile. Keep the weights continuous across the nose bridge.
   float bendUV=vLocalSkin.z-.006*vLocalSkin.y*vLocalSkin.y;
   vec2 poresUV=vec2(vLocalSkin.x-.67*tanh(.051*vLocalSkin.x)*bendUV,vLocalSkin.y+.21*vLocalSkin.x);
   vec3 mark=texture2D(uDermis,poresUV/72.).rgb;
   vec3 spots=texture2D(uDermis,poresUV.yx/107.+.133).rgb;
   float outsideEye=smoothstep(4.,13.,abs(vLocalSkin.y)+.68*abs(uSkin.x-32.));
   float area=(1.-smoothstep(56.,92.,vLocalSkin.y))*outsideEye*(1.-lips);
   float hue=area*((mark.r-.5)*.12+(spots.r-.5)*.066);
   float freckle=area*max(mark.g,spots.g*.77)*(.075+.19*cheeks+.11*nose);
   diffuseColor.rgb*=1.+hue*vec3(.35,-.79,-.62)-freckle*vec3(.81,1.,1.09)+area*(mark.b-.5)*.077;
   float oil=(.085*nose+.065*lips+.015*cheeks)*frontSkin;
   roughnessFactor+=area*((mark.r-.5)*.081+(mark.b-.5)*.136);
   #ifdef USE_BUMPMAP
    float pore=texture2D(bumpMap,vBumpMapUv).x-.5;
    float grain=texture2D(bumpMap,vBumpMapUv*.43).x-.5;
    float skinMask=frontSkin*(.55+.45*cheeks)*(1.-smoothstep(77.,94.,abs(vLocalSkin.x)));
    diffuseColor.rgb*=1.+(.26*pore+.19*grain)*skinMask;
    roughnessFactor+=.62*pore+.44*grain;
   #endif
   roughnessFactor=clamp(roughnessFactor-oil*(.66+1.08*uFlush.x),.46,.94);
  `)
 }
 m.customProgramCacheKey=()=> 'actor-skin-v8'
 if(m.bumpMap){m.bumpScale=id===0?.00042:id===1?.00054:.00046;m.bumpMap.repeat?.set(4.6,5.2)}
 if(id===0)bridge(m.map)
 const brows=[]
 root.traverse(o=>{
  // A folding lid is occluded by its own crease and lash roots. The
  // projected cheek sample used on the fold is otherwise too bright.
  if(o.name==='睑板 · 闭合')o.material.color.setRGB(.66,.6,.57)
  if(o.name!=='眉弓 · 毛流')return
  const a=o.geometry.attributes.position
  brows.push({a,rest:a.array.slice()})
 })
 const color=g.attributes.color
 let bloodRest=null,patch=null,previousFlow=false
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j),a=abs(x),l=y-yLip
  if(z<18||y>43||y<-109)continue
  const f=unit((z-18)/42),jaw=unit((-y-47)/38)*f,lip=bell(a/(width*.89))*bell(l/6.4)
  const corner=bell((a-width)/12)*bell(l/11)*f
  const cheek=bell((a-40)/20)*bell((y+33)/18)*f*unit((-y-6)/8)
  const brow=bell((a-19)/15)*bell((y-16)/8)*unit((y-6)/5)*f
  // Avoid deforming the eyelid and nose bridge during direct interaction.
  const loose=(.54+.46*cheek)*unit((-y-8)/11)*unit((y+103)/22)*unit((a-7)/16)*f
  const gx=max(0,min(nx-1,a/pitch-1)),gy=max(0,min(ny-1,-y/pitch-1))
  const ix=min(nx-2,Math.floor(gx)),iy=min(ny-2,Math.floor(gy))
  const levator=bell((a-14)/8)*bell((y-yLip-10)/13)*f
  const dimple=bell((a-width-4)/5.5)*bell((y-yLip-2)/6.8)*f
  weights.push(j*3,jaw,lip,corner,cheek,brow,loose,3*(iy*nx+ix),gx-ix,gy-iy,levator,dimple)
 }
 const w=new Float32Array(weights)
 p.setUsage(T.DynamicDrawUsage)
 let dirty=false
 function update({smile=0,press=0,effort=0,cold=0,shock=0,touch=null,blood=0}={}){
  tint.value.set(effort,cold,yLip)
  if(skull.geometry!==g)return
  if(touch){
   if(patch?.x!==touch.x||patch?.y!==touch.y)patch=contactPatch(touch.x,touch.y)
   patch.solve(touch.dx,touch.dy,touch.depth)
  }
  // Pressure reduces blood absorption at the finger. The transient return
  // is independent of geometry, so delayed flushing costs no normal update.
  const flow=blood&&patch
  if(flow){
   bloodRest??=color.array.slice()
   const pigment=color.array
   for(let i=0;i<w.length;i+=12){
    const k=w[i],x=base[k],y=base[k+1]
    const radius=((x-patch.x)**2+(y-patch.y)**2)/180
    const f=w[i+6]*blood*(exp(-radius)-.115*exp(-.31*radius))
    pigment[k]=bloodRest[k]*(1+f*.048)
    pigment[k+1]=bloodRest[k+1]*(1+f*.23)
    pigment[k+2]=bloodRest[k+2]*(1+f*.128)
   }
   color.needsUpdate=true
  }else if(previousFlow){
   color.array.set(bloodRest);color.needsUpdate=true
  }
  previousFlow=!!flow
  const change=!!(touch||smile||press||shock||effort)
  if(!dirty&&!change)return
  if(change&&!bindNormal){
   g.computeVertexNormals()
   bindNormal=normal.array.slice()
  }
  const gain=sensitivity[id],a=p.array
  let displacement=0
  for(let n=0;n<w.length;n+=12){
   const k=w[n],x=base[k],y=base[k+1],z=base[k+2],s=x>0?1:-1
   const jaw=w[n+1],lip=w[n+2],corner=w[n+3],cheek=w[n+4],brow=w[n+5]
   const draw=smile*gain*(1+.095*s)
   const strain=press+.52*effort
   let dx=s*(draw*corner*2.06-.82*strain*corner+.58*strain*jaw-.83*strain*brow+.37*draw*cheek)
   let dy=draw*(3.42*corner+2.08*cheek+.6*lip)+brow*(2.8*shock-1.55*strain)-jaw*2.68*shock-.23*(y-yLip)*strain*lip
   let dz=draw*(1.7*cheek-1.13*corner)+strain*(1.12*lip+.45*brow)-.83*jaw*shock
   // Coupled mouth corner, upper lip and dimple. Corner contraction
   // pulls the overlying cheek up and away from the unmoving nasal bridge.
   dy+=draw*.79*w[n+10]
   dz-=draw*(.52*w[n+11]+.19*w[n+10])
   if(touch&&s*patch.x>0&&w[n+6]){
    const hold=w[n+6]*gain
    const start=w[n+7],u=w[n+8],v=w[n+9]
    dx+=hold*sampleGrid(patch.field,start,u,v)
    dy+=hold*sampleGrid(patch.field,start+1,u,v)
    dz+=hold*sampleGrid(patch.field,start+2,u,v)
    displacement=max(displacement,Math.hypot(dx,dy,dz))
   }
   a[k]=x+dx;a[k+1]=y+dy;a[k+2]=z+dz
  }
  // Brow filaments must ride the supraorbital surface when it contracts.
  for(const {a,rest} of brows){
   const strain=press+.52*effort
   for(let k=0;k<rest.length;k+=3){
    const x=rest[k],y=rest[k+1],z=rest[k+2]
    const b=bell((abs(x)-19)/15)*bell((y-16)/8)*unit((y-6)/5)*unit((z-18)/42)
    a.array[k]=x-Math.sign(x)*.83*b*strain
    a.array[k+1]=y+b*(2.8*shock-1.55*strain)
    a.array[k+2]=z+.45*b*strain
   }
   a.needsUpdate=true
  }
  p.needsUpdate=true
  if(change){
   g.computeVertexNormals()
   const values=normal.array
   for(let i=0;i<values.length;i++)values[i]=restNormal[i]+(values[i]-bindNormal[i])
   g.normalizeNormals()
  }else normal.array.set(restNormal)
  normal.needsUpdate=true
  dirty=change
  return displacement
 }
 return {skull,update}
}
export function expression(t,id,pose,aim){
 const shock=aim.live?0:bell((t-506.14-id*.026)/.38)
 const effort=unit(.42*(aim.run||0)+.54*(aim.reach||0)+(/pull|press|wheel|grip|hold/.test(pose)?.32:0))
 const cold=aim.live?0:unit((t-1030)/68)
 const press=(pose==='watch'?.55:0)+.42*effort+.28*cold
 const smile=aim.live?0:(id===1?.32*bell((t-1410)/2.2):id===4?.28*bell((t-360)/2.1):0)
 return {smile,press,effort,shock,cold}
}

