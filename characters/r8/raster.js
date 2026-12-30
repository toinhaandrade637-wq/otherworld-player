import {darkenContact} from './grounding.js'
// Software path for browsers that cannot allocate a WebGL2 context.
// Reads the same indexed geometry, planting, transforms and procedural textures.
// The depth buffer is in positive view-space metres for both ortho and pinhole views.
import * as T from './three.js'
import {smooth} from './layout.js'
import {finish} from './cpu-finish.js'

const {min,max,abs,sqrt,floor,ceil,sin,cos}=Math
const noise=new Float32Array(256*256)
let seed=753
for(let i=0;i<noise.length;i++)noise[i]=((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
function field(x,z){
 const a=floor(x),b=floor(z),u=x-a,v=z-b,l=a&255,r=(a+1)&255,j=(b&255)<<8,k=((b+1)&255)<<8
 return (noise[j+l]*(1-u)+noise[j+r]*u)*(1-v)+(noise[k+l]*(1-u)+noise[k+r]*u)*v
}
const white=new T.Color(1,1,1),black=new T.Color(0,0,0)
const atlas=new WeakMap()
function readMap(t){
 if(!t?.image)return null
 if(atlas.has(t))return atlas.get(t)
 const im=t.image,w=im.width,h=im.height
 const data=im.data||im.getContext('2d').getImageData(0,0,w,h).data
 const tex={data,w,h,us:t.repeat.x*w,vs:(t.flipY?-1:1)*t.repeat.y*h}
 atlas.set(t,tex);return tex
}

export function raster(canvas){
 const context=canvas.getContext('2d',{alpha:false})
 if(!context)throw Error('Canvas unavailable')
 const size=832,sunZ=new Float32Array(size*size),shadow=new T.OrthographicCamera(-26,26,26,-26,1,165)
 const mat=new T.Matrix4(),mvp=new T.Matrix4(),light=new T.Matrix4(),normal=new T.Matrix3()
 const bounds=new T.Frustum(),sphere=new T.Sphere(),instance=new T.Matrix4(),world=new T.Matrix4(),tint=new T.Color()
 const info={render:{calls:0,triangles:0},reset(){this.render.calls=this.render.triangles=0}}
 const shadowMap={enabled:true,needsUpdate:true}
 // Vertex stride 10. Screen xy, eye depth, UV, linear albedo RGB, normal-light, normal-up.
 let v=new Float32Array(0),ripple,Z,albedo,frame,illum,lit,shade,W,H,season,env
 let tex,threshold,water,falling,seasonGray,ground
 let normalTex,reliefX,reliefY,metal,rough,viewX,viewY,Lx,Ly,Lz
 function project(g,m,model,tone,cam){
  const attr=g.attributes,p=attr.position.array,n=attr.normal?.array,c=m.vertexColors?attr.color?.array:null,uv=attr.uv?.array
  const count=attr.position.count,stride=attr.color?.itemSize||3
  if(v.length<10*count+30)v=new Float32Array(10*count+30)
  const a=mat.multiplyMatrices(cam.matrixWorldInverse,model).elements
  const r=normal.getNormalMatrix(model).elements
  const sx=cam.projectionMatrix.elements[0]*W*.5,sy=-cam.projectionMatrix.elements[5]*H*.5
  const col=m.color||white,em=m.emissive||black,glow=m.emissiveIntensity||0
  const R=col.r*tone.r,G=col.g*tone.g,B=col.b*tone.b
  const leaves=m.alphaTest>0,level=water?m.uniforms.level.value:0
  for(let i=0,k=0;i<count;i++,k+=10){
   const j=3*i,x=p[j],z=p[j+2]
   let y=p[j+1]
   if(water&&!attr.falling){
    const surge=1-smooth(2,7.2,sqrt((x-44)**2+(z-56)**2))
    y+=level*(.3+.7*smooth(-12,-9,z))+.54*surge*smooth(1.42,2.18,level)
    y-=.054*smooth(1.46,2.16,level)*(1-smooth(1.35,3.4,sqrt((x-33.25)**2+(z-51.43)**2)))
    if(season!==3)y+=.035*surge*smooth(1.42,2.18,level)*sin(x*1.63+env*4)+.025*sin(4.1*x+3.2*z-2.4*env)+.017*cos(2*x-7*z+3*env)
   }
   const d=-(a[2]*x+a[6]*y+a[10]*z+a[14]),q=shade?1:1/d
   v[k]=W*.5+(a[0]*x+a[4]*y+a[8]*z+a[12])*sx*q
   v[k+1]=H*.5+(a[1]*x+a[5]*y+a[9]*z+a[13])*sy*q
   v[k+2]=d
   if(uv){v[k+3]=uv[2*i];v[k+4]=uv[2*i+1]}
   if(shade)continue
   if(water){
    v[k+3]=x;v[k+4]=z
    v[k+5]=m.uniforms.lo.value.r;v[k+6]=m.uniforms.lo.value.g;v[k+7]=m.uniforms.lo.value.b
    v[k+8]=.56;v[k+9]=attr.falling?attr.falling.getX(i):y-attr.bed.array[i]
    continue
   }
   const ix=stride*i
   v[k+5]=(c?c[ix]:1)*R+em.r*glow
   v[k+6]=(c?c[ix+1]:1)*G+em.g*glow
   v[k+7]=(c?c[ix+2]:1)*B+em.b*glow
   const dx=n?n[j]:0,dy=n?n[j+1]:1,dz=n?n[j+2]:0
   const nx=r[0]*dx+r[3]*dy+r[6]*dz,ny=r[1]*dx+r[4]*dy+r[7]*dz,nz=r[2]*dx+r[5]*dy+r[8]*dz
   const l=1/sqrt(nx*nx+ny*ny+nz*nz+1e-10),sun=(.419*nx+.812*ny-.406*nz)*l
   v[k+8]=leaves?.33+.68*abs(sun):max(0,sun)
   v[k+9]=ny*l+(leaves?.48:0)
  }
 }
 function tri(a,b,c){
  const x=v[a],y=v[a+1],ex=v[b]-x,ey=v[b+1]-y,fx=v[c]-x,fy=v[c+1]-y
  const det=ex*fy-fx*ey
  if(abs(det)<.018)return
  const left=max(0,ceil(min(x,v[b],v[c]))),right=min(W-1,floor(max(x,v[b],v[c])))
  if(left>right)return
  const top=max(0,ceil(min(y,v[b+1],v[c+1]))),bottom=min(H-1,floor(max(y,v[b+1],v[c+1])))
  if(top>bottom)return
  const da=v[a+2],db=v[b+2],dc=v[c+2]
  const bdx=fy/det,bdY=-fx/det,cdx=-ey/det,cdY=ex/det
  const qa=1/da,qb=1/db,qc=1/dc
  // Reconstruct tangent axes in view metres from the clipped edges. Keep
  // the sign of the UV determinant on mirrored planks and bark seams.
  let ts=0,bs=0,detail=0
  if(normalTex&&min(da,db,dc)<18&&abs(det)>3.5){
   const u1=v[b+3]-v[a+3],u2=v[c+3]-v[a+3],v1=v[b+4]-v[a+4],v2=v[c+4]-v[a+4]
   const sign=Math.sign(u1*v2-u2*v1)
   if(sign){
    const ax=(x-W*.5)*da*viewX,ay=(y-H*.5)*da*viewY
    const px=(v[b]-W*.5)*db*viewX-ax,py=(v[b+1]-H*.5)*db*viewY-ay,pz=da-db
    const qx=(v[c]-W*.5)*dc*viewX-ax,qy=(v[c+1]-H*.5)*dc*viewY-ay,qz=da-dc
    const tx=px*v2-qx*v1,ty=py*v2-qy*v1,tz=pz*v2-qz*v1
    const bx=qx*u1-px*u2,by=qy*u1-py*u2,bz=qz*u1-pz*u2
    ts=sign*(tx*Lx+ty*Ly+tz*Lz)/sqrt(1e-12+tx*tx+ty*ty+tz*tz)
    bs=sign*(bx*Lx+by*Ly+bz*Lz)/sqrt(1e-12+bx*bx+by*by+bz*bz)
    detail=min(1,abs(det)*.025)
   }
  }
  for(let j=top;j<=bottom;j++){
   let u=bdx*(left-x)+bdY*(j-y),w=cdx*(left-x)+cdY*(j-y)
   for(let i=left,i0=j*W+left;i<=right;i++,i0++,u+=bdx,w+=cdx){
    if(u<-.000001||w<-.000001||u+w>1.000001)continue
    const A=1-u-w
    const d=shade?A*da+u*db+w*dc:1/(qa*A+qb*u+qc*w)
    if(d>=Z[i0])continue
    const f=shade?u:u*qb*d,g=shade?w:w*qc*d,h=1-f-g
    let ix=0
    if(tex){
     const tx=floor((h*v[a+3]+f*v[b+3]+g*v[c+3])*tex.us)
     const ty=floor((h*v[a+4]+f*v[b+4]+g*v[c+4])*tex.vs)
     ix=4*(((tx%tex.w)+tex.w)%tex.w+tex.w*(((ty%tex.h)+tex.h)%tex.h))
     if(tex.data[ix+3]<threshold)continue
    }
    Z[i0]=d
    if(shade)continue
    const k=i0*3
    let red=h*v[a+5]+f*v[b+5]+g*v[c+5],green=h*v[a+6]+f*v[b+6]+g*v[c+6],blue=h*v[a+7]+f*v[b+7]+g*v[c+7]
    if(tex&&!seasonGray){
     red*=tex.data[ix]**2/65025;green*=tex.data[ix+1]**2/65025;blue*=tex.data[ix+2]**2/65025
    }
    ripple[i0]=0
    if(water){
     const xx=h*v[a+3]+f*v[b+3]+g*v[c+3],zz=h*v[a+4]+f*v[b+4]+g*v[c+4]
     const drop=smooth(-12.55,-11.65,zz)*(1-smooth(-9,-8.25,zz))
     const depth=h*v[a+9]+f*v[b+9]+g*v[c+9]
     const phase=season===3?0:env
     const low=field(xx*.52,zz*.63-phase*.3)
     const mid=field(xx*2+low,zz*9+xx*.7-phase*3+low*2)
     const fine=field(xx*4+low,zz*22-phase*4+mid*1.7)
     if(!falling&&drop<.05&&season!==3)ripple[i0]=.04+fine*.92
     const spray=field(xx*19+mid,zz*2-phase*2.5)
     const froth=field(xx*6+mid,zz*31+low-phase*3.8)
     const lip=smooth(.46,.07,depth)*smooth(.46,.9,froth)
     const streak=(.055+.98*spray*spray+.27*field(xx*2,zz-phase*.38))*(.23+1.1*field(xx*.9,zz*.34))
     const glitter=max(0,.43*fine+.35*froth+.22*mid-.673)
     const spume=Math.exp(-abs(zz+8.13+mid)*1.35)*(.31+1.33*froth*froth)
     const ripples=.053*low*low+.069*mid*mid+.59*lip+8.6*glitter*glitter+spume
     const curtain=falling?field(xx*14+low,depth*6-phase*2.8)*.52+field(xx*41,depth*12-phase*5)*.28+field(xx*3,depth*2-phase)*.2:0
     const white=falling?.12+1.63*curtain*curtain+.29*depth*depth:season===3?.13+.09*mid:ripples+drop*streak
     red+=white*.83;green+=white*.94;blue+=white
    }
    albedo[k]=red;albedo[k+1]=green;albedo[k+2]=blue
    illum[i0]=h*v[a+8]+f*v[b+8]+g*v[c+8]
    if(detail>0){
     const nx=(normalTex[ix]/127.5-1)*reliefX,ny=(normalTex[ix+1]/127.5-1)*reliefY
     const perturb=ts*nx+bs*ny
     const weight=detail*.77*(1-smooth(4,18,d))
     const normalLit=max(0,(illum[i0]+perturb)/sqrt(1+nx*nx+ny*ny))
     illum[i0]+=weight*(normalLit-illum[i0])
     // Diffuse sky inside the grove still lights upward-facing ridges.
     const skyRelief=1+weight*(perturb*.36-.12*(nx*nx+ny*ny))
     const sheen=weight*metal*(.43+.91*(1-rough))*max(0,normalLit-.54)**2
     albedo[k]=max(0,red*skyRelief+sheen);albedo[k+1]=max(0,green*skyRelief+sheen*.81);albedo[k+2]=max(0,blue*skyRelief+sheen*.58)
    }
    lit[i0]=water?1:h*v[a+9]+f*v[b+9]+g*v[c+9]
    if(ground&&!seasonGray&&season===1){
     const x=(h*v[a+3]+f*v[b+3]+g*v[c+3])*6+88,z=(h*v[a+4]+f*v[b+4]+g*v[c+4])*6-101
     if(abs(x)<5&&abs(z)<5){
      const noise=field(x*1.24,z*1.42)
      const film=1-smooth(3.45,4.81,sqrt(x*x+z*z)+.78*(noise-.43))
      const row=x*2.26,col=z*2.26,u=row-floor(row)-.5,m=col-floor(col)-.5
      const age=env*2.7+floor(row)*.6761+floor(col)*.3487,born=age-floor(age)
      const dr=sqrt(u*u+m*m)-.456*born
      const scatter=cos(dr*145)*Math.exp(-630*dr*dr)*(1-born)
      const sheen=film*(.023+.067*field(x*.68,z*.41)+.035*noise+.041*scatter)
      albedo[k]=red*(1-.75*film)+sheen*.69
      albedo[k+1]=green*(1-.75*film)+sheen
      albedo[k+2]=blue*(1-.75*film)+sheen*1.16
      if(film>.51)ripple[i0]=.5+.11*scatter
     }
    }
    if(ground&&!seasonGray&&(season===0||season===2)){
     const x=(h*v[a+3]+f*v[b+3]+g*v[c+3])*6+88,z=(h*v[a+4]+f*v[b+4]+g*v[c+4])*6-101
     if(abs(x)<18&&abs(z)<18){
      const slot=x*.49+(z+3.1)*.84,open=field(x*1.45+22,z*2)+field(x*4.81,z*5.61+3)*.42
      const pool=Math.exp(-.095*slot*slot-.006*(x*x+z*z))*(.27+.73*smooth(.53,.92,open))
      albedo[k]*=1+5.3*pool;albedo[k+1]*=1+4.1*pool;albedo[k+2]*=1+2.65*pool
     }
    }
   }
  }
 }
 // Clip straddlers in camera space, including the terrain directly under the lens.
 function clip(a,b,c,near,spare){
  const out=[]
  for(const [i,j] of [[a,b],[b,c],[c,a]]){
   const d=v[i+2],e=v[j+2]
   if(d>=near)out.push(i)
   if((d<near)===(e<near))continue
   const f=(near-d)/(e-d),k=spare;spare+=10
   v[k]=((1-f)*d*v[i]+f*e*v[j])/near
   v[k+1]=((1-f)*d*v[i+1]+f*e*v[j+1])/near
   v[k+2]=near
   for(let h=3;h<10;h++)v[k+h]=v[i+h]+f*(v[j+h]-v[i+h])
   out.push(k)
  }
  if(out.length>=3)tri(out[0],out[1],out[2])
  if(out.length===4)tri(out[0],out[2],out[3])
 }
 function draw(scene,cam,shadowOnly){
  shade=shadowOnly
  cam.updateMatrixWorld()
  mvp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  bounds.setFromProjectionMatrix(mvp)
  let previous=null
  scene.traverseVisible(o=>{
   if(!o.isMesh||o.name==="云顶"||shade&&!o.castShadow)return
   const g=o.geometry,m=o.material
   if(!m?.visible||!g?.attributes.position)return
   water=!!g.attributes.bed;falling=!!g.attributes.falling
   if(m.isShaderMaterial&&!water||m.transparent&&m.opacity<.6)return
   threshold=m.alphaTest*255
   tex=m.map&&(!shade||threshold>0)&&g.attributes.uv?readMap(m.map):null
   normalTex=null
   if(tex&&!shade&&!seasonGray&&m.normalMap&&shadowMap.enabled){
    const n=readMap(m.normalMap)
    if(n.w===tex.w&&n.h===tex.h){
     normalTex=n.data;reliefX=m.normalScale.x;reliefY=m.normalScale.y
    }
   }
   metal=m.metalness||0
   rough=m.roughness||.75
   if(!g.boundingSphere)g.computeBoundingSphere()
   const arr=g.index?.array,count=g.attributes.position.count,N=arr?.length||count
   for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
    let model=o.matrixWorld,tone=white
    if(o.isInstancedMesh){
     o.getMatrixAt(i,instance);model=world.multiplyMatrices(model,instance)
     if(o.instanceColor){o.getColorAt(i,tint);tone=tint}
    }
    sphere.copy(g.boundingSphere).applyMatrix4(model)
    if(!bounds.intersectsSphere(sphere))continue
    const terrain=ground=o.name==='Valley · 0.8 m grid'
    if(!terrain||previous!==g.attributes.position)project(g,m,model,tone,cam)
    previous=terrain?g.attributes.position:null
    info.render.calls++;info.render.triangles+=N/3
    const near=cam.near
    for(let j=0;j<N;j+=3){
     const a=10*(arr?arr[j]:j),b=10*(arr?arr[j+1]:j+1),c=10*(arr?arr[j+2]:j+2)
     if(v[a+2]<near||v[b+2]<near||v[c+2]<near){
      if(!shade&&(v[a+2]>=near||v[b+2]>=near||v[c+2]>=near))clip(a,b,c,near,count*10)
     }else tri(a,b,c)
    }
   }
  })
 }
 const curve=new Uint8ClampedArray(8192)
 for(let i=0;i<curve.length;i++){
  const x=i/1800
  curve[i]=255*min(1,(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14))**.46
 }
 // March the visible part of the camera ray through the same orthographic
 // shadow atlas used on surfaces. A foreground leaf ends its ray immediately.
 function scatter(pix,m,xx,yy,scale,s){
  const stride=4,nx=Math.ceil(W/stride)+1,ny=Math.ceil(H/stride)+1
  const fog=new Float32Array(nx*ny)
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const u=min(i*stride,W-1),v=min(j*stride,H-1)
   const depth=min(39,Z[v*W+u])
   if(depth<1)continue
   const x=(u/W-.5)*xx,y=(.5-v/H)*yy
   const sx=(m[0]*x+m[4]*y-m[8])*scale,sy=-(m[1]*x+m[5]*y-m[9])*scale,sz=-m[2]*x-m[6]*y+m[10]
   const dt=depth/24
   let path=0
   for(let q=0;q<24;q++){
    const d=(q+.21+.58*noise[(83*q+147*i+411*j)&65535])*dt
    const a=floor(sx*d+m[12]*scale+size*.5),b=floor(sy*d-m[13]*scale+size*.5)
    if(a<0||b<0||a>=size||b>=size||sz*d-m[14]>sunZ[a+b*size]+.066)continue
    path+=dt*(1-d*.021)
   }
   fog[i+j*nx]=path*(.68+max(0,-sz)*.85)
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=y*W+x,u=(x>>2)+(y>>2)*nx,f=(x&3)*.25,g=(y&3)*.25
   const k=i*4,veil=((1-g)*(fog[u]*(1-f)+fog[u+1]*f)+g*(fog[u+nx]*(1-f)+fog[u+nx+1]*f))
   const light=min(veil,Z[i]*.7)*(s===0?1.72:s===2?1.48:.65)*max(0,1-pix[k+1]/236)
   pix[k]+=light;pix[k+1]+=light*(s===0?.96:s===2?.82:1.1);pix[k+2]+=light*(s===0?.77:s===2?.65:1.35)
  }
 }
 let cameraZ
 function render(scene,cam,s,t){
  scene.updateMatrixWorld();cam.updateMatrixWorld()
  season=s;env=t;seasonGray=scene.userData.gray
  const sun=scene.children.find(o=>o.isDirectionalLight)
  if(shadowMap.enabled&&shadowMap.needsUpdate){
   shadow.position.copy(sun.position);shadow.lookAt(sun.target.position)
   W=H=size;Z=sunZ;Z.fill(Infinity)
   draw(scene,shadow,true)
   shadowMap.needsUpdate=false
  }
  W=canvas.width;H=canvas.height;Z=cameraZ;Z.fill(Infinity);ripple.fill(0)
  const lightDir=sun.position.clone().sub(sun.target.position).transformDirection(cam.matrixWorldInverse)
  Lx=lightDir.x;Ly=lightDir.y;Lz=lightDir.z
  viewX=2/(W*cam.projectionMatrix.elements[0]);viewY=-2/(H*cam.projectionMatrix.elements[5])
  draw(scene,cam,false)
  const pix=frame.data,N=W*H
  const m=light.multiplyMatrices(shadow.matrixWorldInverse,cam.matrixWorld).elements
  const sunColor=sun.color,day=sun.intensity*.49
  const rain=s===1,sky=scene.background,fog=scene.fog.color,density=scene.fog.density
  const fr=255*sqrt(fog.r),fg=255*sqrt(fog.g),fb=255*sqrt(fog.b)
  const sr=255*sqrt(sky.r),sg=255*sqrt(sky.g),sb=255*sqrt(sky.b)
  const xx=2/cam.projectionMatrix.elements[0],yy=2/cam.projectionMatrix.elements[5],scale=size/52
  const br=[.88,.53,1.12,.85][s],bg=[.91,.88,.9,.98][s],bb=[.99,1.32,.71,1.14][s]
  for(let i=0;i<N;i++){
   const k=i*4,j=i*3,z=Z[i]
   pix[k+3]=255
   if(!Number.isFinite(z)){
    const X=((i%W+.5)/W-.5)*xx,Y=(.5-((i/W|0)+.5)/H)*yy,e=cam.matrixWorld.elements
    const alt=e[1]*X+e[5]*Y-e[9],az=e[0]*X+e[4]*Y-e[8]
    const cloud=field(az*4,alt*28)*.43+field(az*13,alt*47)*.31+field(az*36,alt*128)*.2+field(az*107,alt*345)*.06
    const over=smooth(-.088,.32,alt)*(.3+.7*smooth(.16,.8,cloud))
    pix[k]=sr+6-96*over;pix[k+1]=sg+5-77*over;pix[k+2]=sb+2-34*over;continue
   }
   let light=1
   if(shadowMap.enabled&&illum[i]>0){
    const x=((i%W+.5)/W-.5)*z*xx,y=(.5-((i/W|0)+.5)/H)*z*yy
    const a=(m[0]*x+m[4]*y-m[8]*z+m[12])*scale+size*.5,b=-(m[1]*x+m[5]*y-m[9]*z+m[13])*scale+size*.5
    if(a>=0&&b>=0&&a<size-1&&b<size-1){
     const ix=floor(a),iy=floor(b),f=a-ix,g=b-iy,n=iy*size+ix
     const depth=-m[2]*x-m[6]*y+m[10]*z-m[14]-.065-.095*(1-illum[i])
     light=(1-g)*((sunZ[n]>depth?1-f:0)+(sunZ[n+1]>depth?f:0))+
                  g*((sunZ[n+size]>depth?1-f:0)+(sunZ[n+size+1]>depth?f:0))
    }
   }
   const ambient=(.26+.136*lit[i])*(rain?.91:s===3?1.2:1)
   const key=day*illum[i]*light*(cam.position.y>36?.72:1.12)
   // Short-range colour transfer from the nearest visible diffuse surface.
   const n=i+Math.min(6,Math.max(1,Math.round(20/(z+1))))*W
   const w=scene.userData.gi===false||seasonGray||n>=W*H?0:
    .23*(1-.51*light)*illum[n]*Math.max(0,1-Math.abs(z-Z[n])/1.6)
   const u=w>0?n*3:j
   const red=albedo[j]*(ambient*br+key*sunColor.r+w*albedo[u])
   const green=albedo[j+1]*(ambient*bg+key*sunColor.g+w*albedo[u+1])
   const blue=albedo[j+2]*(ambient*bb+key*sunColor.b+w*albedo[u+2])
   const fogFactor=1-Math.exp(-density*density*z*z),v=1-fogFactor
   pix[k]=fr*fogFactor+curve[min(8191,max(0,red*1800|0))]*v
   pix[k+1]=fg*fogFactor+curve[min(8191,max(0,green*1800|0))]*v
   pix[k+2]=fb*fogFactor+curve[min(8191,max(0,blue*1800|0))]*v
  }
  if(shadowMap.enabled&&!seasonGray&&cam.position.y<18&&s!==3){
   const e=cam.matrixWorld.elements
   for(let i=0;i<N;i++){
    const d=Z[i],k=i*4
    if(!ripple[i]||d>46)continue
    const x=((i%W+.5)/W-.5)*xx,y=(.5-((i/W|0)+.5)/H)*yy
    const up=e[1]*x+e[5]*y-e[9]
    const dx=x-2*up*e[1],dy=y-2*up*e[5],dz=1+2*up*e[9]
    for(let step=1;step<14;step++){
     const u=step+noise[i&65535],t=.29*u+.169*u*u,h=d+dz*t
     if(h<.3)break
     const a=floor(W*(.5+(d*x+dx*t)/(xx*h)+.024*(ripple[i]-.5)))
     const b=floor(H*(.5-(d*y+dy*t)/(yy*h)+.057*(ripple[i]-.5)))
     if(a<0||a>=W||b<0||b>=H)break
     const q=b*W+a
     if(ripple[q]||Z[q]>h||Z[q]<d-.3)continue
     const f=.11+.37*max(0,1-abs(up))**3
     for(let c=0;c<3;c++)pix[k+c]+=(pix[q*4+c]-pix[k+c])*f
     break
    }
   }
  }
  if(shadowMap.enabled&&!seasonGray&&cam.position.y<18)scatter(pix,m,xx,yy,scale,s)
  darkenContact(pix,Z,cam,W,H,scene.userData.contacts||[])
  finish(pix,Z,W,H,s,t,cam,seasonGray)
  // Subpixel detail in distant leaf clusters and wet stone can alias on a small canvas.
  // Blend immediate neighbours in a separate pass to avoid directional smear.
  if(shadowMap.enabled){
   const copy=new Uint8ClampedArray(pix),step=W*4
   for(let y=1;y<H-1;y++)for(let j=y*step+4;j<(y+1)*step-4;j+=4){
    const luma=.24*copy[j]+.65*copy[j+1]+.11*copy[j+2],gray=season===0?.13:season===1?.08:.06
    for(let k=j;k<j+3;k++){
     const avg=(copy[k+4]+copy[k-4]+copy[k+step]+copy[k-step])*.25
     pix[k]=(.56*copy[k]+.44*avg)*(1-gray)+luma*gray
    }
   }
  }
  context.putImageData(frame,0,0)
 }
 return {cpu:true,info,shadowMap,render,domElement:canvas,
  setSize(w,h){
   w=max(1,w);h=max(1,h)
   if(frame&&w===canvas.width&&h===canvas.height)return
   canvas.width=w;canvas.height=h
   frame=context.createImageData(w,h)
   ripple=new Float32Array(w*h);cameraZ=new Float32Array(w*h);lit=new Float32Array(w*h)
   albedo=new Float32Array(3*w*h);illum=new Float32Array(w*h)
  },dispose(){v=Z=ripple=lit=albedo=illum=frame=cameraZ=null},forceContextLoss(){}}
}
