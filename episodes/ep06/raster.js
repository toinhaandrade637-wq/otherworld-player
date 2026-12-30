// EP06. Projection, clipping and triangle scan conversion adapted from
// the in-repository EP03 R1.1 rasterizer. The street uses the same Three.js
// geometry, moving props, instancing and cameras with either render path.
import * as T from 'three'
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
const linear=Float64Array.from({length:256},(_,i)=>i*i/65025)
function readMap(t){
 if(!t?.image)return null
 if(atlas.get(t)?.version===t.version)return atlas.get(t)
 const im=t.image,w=im.width,h=im.height
 const data=im.data||im.getContext('2d').getImageData(0,0,w,h).data
 const tex={version:t.version,data,w,h,pot:!(w&(w-1))&&!(h&(h-1)),us:t.repeat.x*w,vs:(t.flipY?-1:1)*t.repeat.y*h}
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
 let v=new Float32Array(0),Z,albedo,frame,illum,lit,shade,W,H
 let tex,threshold,mono,translucent,alpha,unlit,metal,front
 function project(g,m,model,tone,cam,quads,first,end){
  const attr=g.attributes,p=attr.position.array,n=attr.normal?.array,c=m.vertexColors?attr.color?.array:null,uv=attr.uv?.array
  const count=attr.position.count,stride=attr.color?.itemSize||3
  if(v.length<10*count+30)v=new Float32Array(10*count+30)
  const a=mat.multiplyMatrices(cam.matrixWorldInverse,model).elements
  const r=normal.getNormalMatrix(model).elements
  const sx=cam.projectionMatrix.elements[0]*W*.5,sy=-cam.projectionMatrix.elements[5]*H*.5
  const col=m.color||white,em=m.emissive||black,glow=m.emissiveIntensity||0
  const R=col.r*tone.r,G=col.g*tone.g,B=col.b*tone.b
  const leaves=m.alphaTest>0
  // Street quads use four private vertices per six indices. Only indices
  // are sorted along the bank, so a subset need not be contiguous in p.
  const length=quads?(end-first)/6*4:count
  for(let cursor=0;cursor<length;cursor++){
   const i=quads?quads[first+6*(cursor>>2)]+(cursor&3):cursor,k=10*i
   const j=3*i,x=p[j],z=p[j+2]
   let y=p[j+1]
   const d=-(a[2]*x+a[6]*y+a[10]*z+a[14]),q=shade?1:1/d
   v[k]=W*.5+(a[0]*x+a[4]*y+a[8]*z+a[12])*sx*q
   v[k+1]=H*.5+(a[1]*x+a[5]*y+a[9]*z+a[13])*sy*q
   v[k+2]=d
   if(uv){v[k+3]=uv[2*i];v[k+4]=uv[2*i+1]}
   if(shade)continue
   const ix=stride*i
   v[k+5]=(c?c[ix]:1)*R+em.r*glow
   v[k+6]=(c?c[ix+1]:1)*G+em.g*glow
   v[k+7]=(c?c[ix+2]:1)*B+em.b*glow
   const dx=n?n[j]:0,dy=n?n[j+1]:1,dz=n?n[j+2]:0
   const nx=r[0]*dx+r[3]*dy+r[6]*dz,ny=r[1]*dx+r[4]*dy+r[7]*dz,nz=r[2]*dx+r[5]*dy+r[8]*dz
   const l=1/sqrt(nx*nx+ny*ny+nz*nz+1e-10),sun=(-.618*nx+.717*ny+.321*nz)*l
   v[k+8]=leaves?.33+.68*abs(sun):max(0,sun)
   v[k+9]=ny*l+(leaves?.48:0)
  }
 }
 function tri(a,b,c){
  const x=v[a],y=v[a+1],ex=v[b]-x,ey=v[b+1]-y,fx=v[c]-x,fy=v[c+1]-y
  const det=ex*fy-fx*ey
  if(abs(det)<.012||front*det>0)return
  const left=max(0,ceil(min(x,v[b],v[c]))),right=min(W-1,floor(max(x,v[b],v[c])))
  if(left>right)return
  const top=max(0,ceil(min(y,v[b+1],v[c+1]))),bottom=min(H-1,floor(max(y,v[b+1],v[c+1])))
  if(top>bottom)return
  const da=v[a+2],db=v[b+2],dc=v[c+2]
  const bdx=fy/det,bdY=-fx/det,cdx=-ey/det,cdY=ex/det
  const qa=1/da,qb=1/db,qc=1/dc
  for(let j=top;j<=bottom;j++){
   let u=bdx*(left-x)+bdY*(j-y),w=cdx*(left-x)+cdY*(j-y)
   // Wide, oblique faces (especially near-plane clips) can have mostly
   // empty bounding boxes. Solve their three half-spaces for this row,
   // rounding outwards; the original pixel coverage test still decides.
   let lo=0,hi=right-left
   if(hi>48){
    const sum=bdx+cdx
    if(bdx>0)lo=max(lo,(-.000002-u)/bdx)
    else if(bdx<0)hi=min(hi,(-.000002-u)/bdx)
    if(cdx>0)lo=max(lo,(-.000002-w)/cdx)
    else if(cdx<0)hi=min(hi,(-.000002-w)/cdx)
    if(sum<0)lo=max(lo,(1.000002-u-w)/sum)
    else if(sum>0)hi=min(hi,(1.000002-u-w)/sum)
    if(lo>hi)continue
    lo=floor(lo);hi=ceil(hi)
    u+=lo*bdx;w+=lo*cdx
   }
   for(let i=left+lo,i0=j*W+i;i<=left+hi;i++,i0++,u+=bdx,w+=cdx){
    if(u<-.000001||w<-.000001||u+w>1.000001)continue
    const A=1-u-w
    const d=shade?A*da+u*db+w*dc:1/(qa*A+qb*u+qc*w)
    if(d>=Z[i0])continue
    const f=shade?u:u*qb*d,g=shade?w:w*qc*d,h=1-f-g
    let ix=0
    if(tex){
     const tx=floor((h*v[a+3]+f*v[b+3]+g*v[c+3])*tex.us)
     const ty=floor((h*v[a+4]+f*v[b+4]+g*v[c+4])*tex.vs)
     if(tex.pot)ix=4*((tx&(tex.w-1))+tex.w*(ty&(tex.h-1)))
     else{
      const u=tx%tex.w,vv=ty%tex.h
      ix=4*((u<0?u+tex.w:u)+tex.w*(vv<0?vv+tex.h:vv))
     }
     if(tex.data[ix+3]<threshold)continue
    }
    if(shade){Z[i0]=d;continue}
    const k=i0*3
    let red=h*v[a+5]+f*v[b+5]+g*v[c+5],green=h*v[a+6]+f*v[b+6]+g*v[c+6],blue=h*v[a+7]+f*v[b+7]+g*v[c+7]
    if(tex&&!mono){
     red*=linear[tex.data[ix]];green*=linear[tex.data[ix+1]];blue*=linear[tex.data[ix+2]]
    }
    if(translucent){
     const opacity=alpha*(tex?tex.data[ix+3]/255:1)
     if(!Number.isFinite(Z[i0])||opacity<.01)continue
     albedo[k]+=(red-albedo[k])*opacity
     albedo[k+1]+=(green-albedo[k+1])*opacity
     albedo[k+2]+=(blue-albedo[k+2])*opacity
     continue
    }
    Z[i0]=d
    albedo[k]=red;albedo[k+1]=green;albedo[k+2]=blue
    illum[i0]=unlit?-1:h*v[a+8]+f*v[b+8]+g*v[c+8]
    lit[i0]=h*v[a+9]+f*v[b+9]+g*v[c+9]+metal*.6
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
 const layer=()=>({view:new T.Matrix4(),model:new T.Matrix4()})
 let street=layer(),sun=layer()
 function draw(scene,cam,shadowOnly,blend=false,cache=null,stamp=''){
  translucent=blend
  shade=shadowOnly
  cam.updateMatrixWorld()
  mvp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  bounds.setFromProjectionMatrix(mvp)

  function paint(o){
   if(!o.isMesh||shade&&!o.castShadow)return
   const g=o.geometry,m=scene.overrideMaterial||o.material
   if(!m?.visible||!g?.attributes.position||m.isShaderMaterial)return
   if((m.transparent&&m.opacity<.999)!==blend)return
   front=m.side===T.FrontSide?1:m.side===T.BackSide?-1:0
   alpha=m.opacity;unlit=m.isMeshBasicMaterial;metal=m.metalness||0
   threshold=m.transparent?12:m.alphaTest*255
   tex=m.map&&(!shade||threshold>0)&&g.attributes.uv?readMap(m.map):null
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
    let first=0,end=N
    // Reuse the town's conservative block bounds separately for each
    // camera. Restore the full range immediately, even on an empty pass.
    if(!o.isInstancedMesh&&arr&&N===count*1.5&&
       Object.hasOwn(o,'onBeforeRender')&&Object.hasOwn(o,'onAfterRender')){
     try{
      o.onBeforeRender(null,scene,cam)
      first=g.drawRange.start;end=min(N,first+g.drawRange.count)
     }finally{o.onAfterRender(null,scene,cam)}
     if(first>=end)continue
    }
    project(g,m,model,tone,cam,first||end<N?arr:null,first,end)
    info.render.calls++;info.render.triangles+=(end-first)/3
    const near=cam.near
    for(let j=first;j<end;j+=3){
     const a=10*(arr?arr[j]:j),b=10*(arr?arr[j+1]:j+1),c=10*(arr?arr[j+2]:j+2)
     if(v[a+2]<near||v[b+2]<near||v[c+2]<near){
      if(!shade&&(v[a+2]>=near||v[b+2]>=near||v[c+2]>=near))clip(a,b,c,near,count*10)
     }else tri(a,b,c)
    }
   }
  }
  // Cache the first static opaque batch only. Repaint people, loose props,
  // boats, transparent layers, lamp sprites and water every frame. The sun
  // uses a separate depth snapshot so turning people off leaves no shadows.
  const town=cache&&scene.getObjectByName('北岸五铺 · 水门 · 对岸街坊')
  if(!town?.visible||!town.parent?.visible){scene.traverseVisible(paint);return}
  if(cache.town===town&&cache.stamp===stamp&&cache.view.equals(mvp)&&cache.model.equals(town.matrixWorld)){
   Z.set(cache.depth)
   if(!shade){albedo.set(cache.rgb);lit.set(cache.lit);illum.set(cache.light)}
  }else{
   town.traverseVisible(paint)
   cache.town=town;cache.stamp=stamp;cache.view.copy(mvp);cache.model.copy(town.matrixWorld)
   cache.depth??=new Float32Array(Z.length);cache.depth.set(Z)
   if(!shade){
    cache.rgb??=new Float32Array(albedo.length);cache.rgb.set(albedo)
    cache.lit??=new Float32Array(lit.length);cache.lit.set(lit)
    cache.light??=new Float32Array(illum.length);cache.light.set(illum)
   }
  }
  scene.traverseVisible(o=>{if(o.parent!==town)paint(o)})
 }
 const curve=new Uint8ClampedArray(8192)
 for(let i=0;i<curve.length;i++){
  const x=i/1800
  curve[i]=255*min(1,(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14))**.46
 }
 let cameraZ,ratio,mirror
 // Cache the lantern falloff in horizontal slices 50 cm apart. This keeps
 // the CPU pass independent of how many storefront lights face the camera.
 let pools
 function bake(points){
  const a=new Float32Array(224*72*20)
  for(const [x,y,z] of points){
   const X=x*2+112,Y=y*2+2,Z=z*2+20
   for(let h=max(0,floor(Y-9));h<min(20,Y+10);h++)
    for(let v=max(0,floor(Z-9));v<min(72,Z+10);v++)
     for(let u=max(0,floor(X-9));u<min(224,X+10);u++){
      const r=.25*((h-Y)**2+(u-X)**2+(v-Z)**2)
      if(r<20)a[(h*72+v)*224+u]+=.79/(.44+r)-.79/20.44
     }
  }
  return a
 }
 function sample(x,y,z){
  if(x<0||x>=223||z<0||z>=71||y<0||y>=19)return 0
  const u=floor(x),v=floor(z),h=floor(y),b=x-u,c=z-v,d=y-h
  const i=(h*72+v)*224+u,j=i+16128
  const lower=(pools[i]*(1-b)+pools[i+1]*b)*(1-c)+(pools[i+224]*(1-b)+pools[i+225]*b)*c
  const upper=(pools[j]*(1-b)+pools[j+1]*b)*(1-c)+(pools[j+224]*(1-b)+pools[j+225]*b)*c
  return lower+(upper-lower)*d
 }
 function render(scene,cam,s,t,moving,lens){
  pools??=bake(scene.userData.lamps||[])
  info.reset();scene.updateMatrixWorld();cam.updateMatrixWorld()
  mono=!!scene.overrideMaterial
  const day=s.day,level=-1.25+.89*s.tide
  if(shadowMap.needsUpdate&&!moving){
   shadow.position.set(-13,29,15);shadow.lookAt(12,0,2)
   W=H=size;Z=sunZ;Z.fill(Infinity)
   draw(scene,shadow,true,false,sun,mono)
   shadowMap.needsUpdate=false
  }
  W=canvas.width;H=canvas.height;Z=cameraZ;Z.fill(Infinity)
  // Bound extra scratch space to 48 MiB. Larger views render directly.
  draw(scene,cam,false,false,!moving&&W*H<=2097152?street:null,`${mono}/${day}/${s.closed}`)
  if(!mono)draw(scene,cam,false,true)
  const pix=frame.data,N=W*H
  const m=light.multiplyMatrices(shadow.matrixWorldInverse,cam.matrixWorld).elements
  const e=cam.matrixWorld.elements,ox=e[12],oy=e[13],oz=e[14]
  const xx=2/cam.projectionMatrix.elements[0],yy=2/cam.projectionMatrix.elements[5],scale=size/52
  const fr=day?198:51,fg=day?207:66,fb=day?215:93,density=day?.021:s.closed?.038:.024
  const lamp=day?.47:s.closed?.77:1.7
  for(let j=0,i=0;j<H;j++){
   const v=(.5-j/H)*yy
   for(let l=0;l<W;l++,i++){
    const k=i*4,a=i*3,z=Z[i],u=(l/W-.5)*xx
    const rx=e[0]*u+e[4]*v-e[8],ry=e[1]*u+e[5]*v-e[9],rz=e[2]*u+e[6]*v-e[10]
    pix[k+3]=255
    if(!Number.isFinite(z)){
     const high=min(1,max(0,ry*1.9)),q=5/(.21+max(0,ry))
     const cloud=(field(rx*q,rz*q)*.72+field(rx*q*3,rz*q*3)*.28-.5)*high*(day?68:34)
     pix[k]=fr-high*(day?68:35)+cloud;pix[k+1]=fg-high*(day?30:41)+cloud;pix[k+2]=fb-high*(day?-10:37)+cloud
     continue
    }
    let visibility=1
    if(!moving&&illum[i]>.01){
     const x=u*z,y=v*z
     const a=(m[0]*x+m[4]*y-m[8]*z+m[12])*scale+size*.5,b=-(m[1]*x+m[5]*y-m[9]*z+m[13])*scale+size*.5
     if(a>=0&&b>=0&&a<size-1&&b<size-1){
      const ix=floor(a),iy=floor(b),f=a-ix,g=b-iy,n=iy*size+ix
      const depth=-m[2]*x-m[6]*y+m[10]*z-m[14]-.065-.095*(1-illum[i])
      visibility=(1-g)*((sunZ[n]>depth?1-f:0)+(sunZ[n+1]>depth?f:0))+
                   g*((sunZ[n+size]>depth?1-f:0)+(sunZ[n+size+1]>depth?f:0))
     }
    }
    const x=ox+rx*z,y=oy+ry*z,w=oz+rz*z,dx=x-max(0,min(4,Math.round(x/7)))*7
    const spill=day||mono?0:sample(112+2*x,2+2*y,20+2*w)*(s.closed?.18:.51)
    const light=spill+lamp/(.48+dx*dx+(w+4.04)**2+(y-2.31)**2)+(day?3:8)/(2+(x+10)**2+(y-3.9)**2+(w-8.6)**2)
    const ao=(z>.4&&l>3&&l<W-3&&j>3&&j<H-3)?1-.085*((Z[i-3]<z*.96)+(Z[i+3]<z*.96)+(Z[i-W*3]<z*.96)+(Z[i+W*3]<z*.96)):1
    const key=illum[i]*visibility,up=.94+.28*lit[i],basic=illum[i]<0
    const cold=day?0:5.33/(.83+(28.32-x)**2+(y-3.03)**2+(w+6.46)**2)
    const lantern=day?0:.61/(.29+(22.88-x)**2+(y-.04)**2+(w-11.76)**2)
    const red=albedo[a]*(basic?1.5:(day?.64*up+1.16*key:.088*up+.069*key)+light+cold*.14+lantern)
    const green=albedo[a+1]*(basic?1.5:(day?.63*up+key:.121*up+.126*key)+light*.54+cold*.6+lantern*.44)
    const blue=albedo[a+2]*(basic?1.5:(day?.56*up+.7*key:.196*up+.21*key)+light*.28+cold+lantern*.186)
    const fog=1-Math.exp(-density*density*z*z),amount=ao*(1-fog)*(1-.55*((l/W-.5)**2+(j/H-.5)**2))
    pix[k]=fr*fog+curve[min(8191,max(0,red*1800|0))]*amount
    pix[k+1]=fg*fog+curve[min(8191,max(0,green*1800|0))]*amount
    pix[k+2]=fb*fog+curve[min(8191,max(0,blue*1800|0))]*amount
   }
  }
  // Screen-space river. Intersect each ray against the moving water level.
  // Rough reflection uses the projected shoreline and the visible colour buffer.
  mirror.set(pix)
  if(oy>level+.015)for(let j=0,i=0;j<H;j++){
   const v=(.5-j/H)*yy
   for(let l=0;l<W;l++,i++){
    const u=(l/W-.5)*xx,ry=e[1]*u+e[5]*v-e[9]
    if(ry>=-.002)continue
    const dist=(level-oy)/ry
    if(dist>Z[i]||dist>106)continue
    const x=ox+(e[0]*u+e[4]*v-e[8])*dist,z=oz+(e[2]*u+e[6]*v-e[10])*dist
    if(z<-.1||z>17.1)continue
    const swell=field(1.63*x,3.4*z+t*.48),wave=field(x*3+swell,8*z-t*.77)
    const sx=min(W-1,max(0,l+(wave-.5)*5|0)),sy=min(H-1,max(0,j+(ry*(1.47+.16*swell)+(wave-.5)*.095)*H/yy|0))
    const p=(sy*W+sx)*4,k=i*4,f=min(.77,max(.09,(day?.47:.75)+ry*.72)),r=(swell+wave-.8)*(day?19:12)
    pix[k]=(day?40:12)+r+mirror[p]*f
    pix[k+1]=(day?76:26)+r+mirror[p+1]*f
    pix[k+2]=(day?72:36)+r+mirror[p+2]*f
    Z[i]=dist
   }
  }
  if(!moving){
   mirror.set(pix)
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=(y*W+x)*4,depth=Z[i>>2]
    const r=lens?min(5,Math.round(abs(1-lens[0]/depth)*lens[1]*H/595)):0
    const dx=min(r,x,W-1-x)*4,dz=min(r,y,H-1-y)*W*4
    const grey=.18*mirror[i]+.63*mirror[i+1]+.19*mirror[i+2]
    for(let k=i;k<i+3;k++){
     let out=.46*mirror[k]+.135*(mirror[k-4]+mirror[k+4]+mirror[k-4*W]+mirror[k+4*W])
     if(r>0)out=out*.29+.113*(mirror[k-dx]+mirror[k+dx]+mirror[k+dz]+mirror[k-dz])+
       .0645*(mirror[k-dx-dz]+mirror[k+dx-dz]+mirror[k-dx+dz]+mirror[k+dx+dz])
     pix[k]=day||mono?out:out*.81+grey*.145+(k-i)*3.5+2
    }
   }
  }
  context.putImageData(frame,0,0)
  if(!mono&&!moving&&!day){
   context.save();context.filter='blur(4px) brightness(1.32)';context.globalAlpha=.109
   context.globalCompositeOperation='lighter';context.drawImage(canvas,0,0);context.restore()
  }
  // Additive lamp halos and animated puffs of steam, occluded by the depth buffer.
  if(!mono){
   context.globalCompositeOperation='lighter'
   scene.traverseVisible(o=>{
    if(!o.isSprite||!o.material.opacity)return
    const p=new T.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse)
    if(p.z>=-cam.near)return
    const x=W*(.5-p.x/p.z/xx),y=H*(.5+p.y/p.z/yy),radius=-o.scale.x*H/yy/p.z*.5
    if(radius<1||x<0||y<0||x>=W||y>=H||Z[(y|0)*W+(x|0)]<-p.z-min(.25,radius*.005))return
    context.globalAlpha=o.material.opacity*.66
    const gradient=context.createRadialGradient(x,y,0,x,y,radius)
    gradient.addColorStop(0,o.material.color.getStyle());gradient.addColorStop(.42,'#ffb55528');gradient.addColorStop(1,'#ff984400')
    context.fillStyle=gradient;context.fillRect(x-radius,y-radius,2*radius,2*radius)
   })
   context.globalAlpha=1;context.globalCompositeOperation='source-over'
  }
 }
 return {cpu:true,info,shadowMap,render,domElement:canvas,getPixelRatio:()=>ratio,
  setDrawingBufferSize(width,height,q){
   ratio=q
   const w=max(1,floor(width*q)),h=max(1,floor(height*q))
   if(frame&&w===canvas.width&&h===canvas.height)return
   canvas.width=w;canvas.height=h;street=layer()
   frame=context.createImageData(w,h);mirror=new Uint8ClampedArray(4*w*h)
   cameraZ=new Float32Array(w*h);lit=new Float32Array(w*h)
   albedo=new Float32Array(3*w*h);illum=new Float32Array(w*h)
  },dispose(){v=Z=lit=albedo=illum=frame=cameraZ=mirror=street=sun=null},forceContextLoss(){}}
}
