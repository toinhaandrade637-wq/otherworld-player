// CPU path for embedded browsers without a WebGL 2 context. It consumes
// the live rig, including deformed clothing, texture alpha and joint poses.
import * as T from './three.js'
const {abs,max,min,ceil,floor,sqrt}=Math
const stride=11
const srgb=new Uint8ClampedArray(4097),linear=new Float32Array(256)
for(let k=0;k<=4096;k++){
 const x=k/4096
 srgb[k]=255*(x<.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055)
}
for(let k=0;k<256;k++){
 const x=k/255
 linear[k]=x<.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)
}
function encode(x){return srgb[min(4096,max(0,x*4096+.5))|0]}
const atlas=new WeakMap()
function readMap(t){
 if(!t?.image)return null
 const old=atlas.get(t)
 if(old?.version===t.version)return old
 const im=t.image,w=im.width,h=im.height
 const data=im.data||im.getContext?.('2d')?.getImageData(0,0,w,h).data
 if(!data)return null
 t.updateMatrix()
 const levels=[{data,w,h}]
 // Small cloth checks and combed fibres need filtering at body scale.
 if(t.generateMipmaps)while(levels.length<8){
  const p=levels[levels.length-1],w=p.w>>1,h=p.h>>1
  if(!w||!h)break
  const data=new Uint8Array(4*w*h)
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++){
   const q=(y*2*p.w+2*x)*4,b=q+4*p.w
   for(let i=0;i<4;i++)data[k++]=(p.data[q+i]+p.data[q+i+4]+p.data[b+i]+p.data[b+i+4]+2)>>2
  }
  levels.push({data,w,h})
 }
 const tex={levels,w,h,version:t.version,m:t.matrix.elements,flip:t.flipY,
  repeatX:t.wrapS===T.RepeatWrapping,repeatY:t.wrapT===T.RepeatWrapping,rgb:t.colorSpace===T.SRGBColorSpace}
 atlas.set(t,tex)
 return tex
}
export function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:true})
 if(!ctx)throw Error('Canvas unavailable')
 let width=0,height=0,pixel=1,density=1,frame,rgba,zBuffer
 let x0,y0,x1,y1,cx,cy,sx,sy,near,far,rect,clip,scissor=false
 let v=new Float32Array(0),scratch,texture,material,flipped
 const view=new T.Matrix4(),norm=new T.Matrix3(),pv=new T.Matrix4(),frustum=new T.Frustum()
 const spec=new T.Vector3(),sun=new T.Vector3(),tmp=new T.Vector3()
 const vectors=Array.from({length:3},()=>new T.Vector3())
 const gains=[0,0,0],lights=[]
 const transparent=[],opaque=[]
 function setSize(w,h){
  // Extra coverage for wisps and seams. CSS downsamples the transparent
  // canvas. Bound the memory cost on tall phone displays.
  pixel=min(1.55*density,sqrt(1900000/max(1,w*h)))
  const x=max(1,floor(w*pixel)),y=max(1,floor(h*pixel))
  if(width===x&&height===y)return
  width=canvas.width=x;height=canvas.height=y
  frame=ctx.createImageData(width,height);rgba=frame.data
  zBuffer=new Float32Array(width*height)
 }
 function box(x,y,w,h){return [x*pixel,height-(y+h)*pixel,w*pixel,h*pixel]}
 function setViewport(...args){rect=box(...args)}
 function setScissor(...args){clip=box(...args)}
 function clear(){
  rgba.fill(0)
  zBuffer.fill(0)
 }
 function setupLighting(scene,cam){
  lights.length=0
  for(const l of scene.children)if(l.visible&&l.isDirectionalLight)lights.push(l)
  for(let i=0;i<3;i++){
   const light=lights[i]
   gains[i]=light?light.intensity/Math.PI:0
   if(light)vectors[i].setFromMatrixPosition(light.matrixWorld).sub(tmp.setFromMatrixPosition(light.target.matrixWorld)).normalize()
  }
  sun.copy(vectors[0])
  spec.setFromMatrixColumn(cam.matrixWorld,2).add(sun).normalize()
 }
 // Project once per vertex. The two final channels carry unprojected
 // camera X and Y so near-plane intersections remain perspective-correct.
 function project(mesh,cam){
  const g=mesh.geometry,a=g.attributes,p=a.position.array,n=a.normal?.array
  const c=material.vertexColors?a.color?.array:null,cs=a.color?.itemSize||3,uv=a.uv?.array
  const count=a.position.count
  scratch=count*stride
  if(v.length<scratch+stride*2)v=new Float32Array(scratch+stride*2)
  const m=view.multiplyMatrices(cam.matrixWorldInverse,mesh.matrixWorld).elements
  const r=norm.getNormalMatrix(mesh.matrixWorld).elements
  flipped=mesh.matrixWorld.determinant()<0
  const col=material.color,e=material.emissive,em=material.emissiveIntensity||0
  const glowR=e?em*e.r:0,glowG=e?em*e.g:0,glowB=e?em*e.b:0
  const metal=material.metalness||0,rough=material.roughness??1,shine=.027+.35*metal+.044*(1-rough)
  const mat=texture?.m,fill=vectors[1],rim=vectors[2]
  const fixed=material.isMeshBasicMaterial,cervical=material.name?.includes('颈肩')&&material.name?.includes('肤色'),dermis=cervical||material.name?.includes('肤色')&&!material.name?.includes('锁骨')
  for(let i=0,k=0,j=0;i<count;i++,k+=stride,j+=3){
   const x=p[j],y=p[j+1],z=p[j+2]
   const d=-(m[2]*x+m[6]*y+m[10]*z+m[14])
   const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13]
   v[k]=cx+sx*X/d;v[k+1]=cy+sy*Y/d;v[k+2]=d
   v[k+9]=X;v[k+10]=Y
   if(uv&&mat){
    const u=uv[i*2],w=uv[2*i+1]
    v[k+3]=u*mat[0]+w*mat[3]+mat[6]
    const f=u*mat[1]+w*mat[4]+mat[7]
    v[k+4]=texture.flip?1-f:f
   }
   const l=i*cs
   let R=(c?c[l]:1)*col.r,G=(c?c[l+1]:1)*col.g,B=(c?c[l+2]:1)*col.b
   if(!fixed&&n){
    const a=n[j],b=n[j+1],c=n[j+2]
    const nx=a*r[0]+b*r[3]+c*r[6],ny=a*r[1]+b*r[4]+c*r[7],nz=a*r[2]+b*r[5]+c*r[8]
    const q=1/sqrt(nx*nx+ny*ny+nz*nz+1e-15)
    const key=max(0,(nx*sun.x+ny*sun.y+nz*sun.z)*q)*gains[0]
    const soft=max(0,(nx*fill.x+ny*fill.y+nz*fill.z)*q)*gains[1]
    const edge=max(0,(nx*rim.x+ny*rim.y+nz*rim.z)*q)*gains[2]
    const h=max(0,(nx*spec.x+ny*spec.y+nz*spec.z)*q)
    const h2=h*h,h4=h2*h2,h8=h4*h4
    const glint=dermis?h8*h8*h8*.021:h8*(rough>.52?1:h8*h8)*shine
    const base=(dermis?.358:.335)+.033*ny*q
    const pigmentR=cervical?R:1,pigmentG=cervical?G:1,pigmentB=cervical?B:1
    R=R*(base+key+.69*soft+edge)+glint
    G=G*(base*.935+key*.91+.79*soft+edge*.92)+glint*.96
    B=B*(base*.89+key*.859+soft+edge*.83)+glint*.92
    if(dermis){
     const spill=(.738+.08*ny*q+.112*nz*q)
     R=R*.69+.31*spill*pigmentR;G=G*.76+.216*spill*pigmentG;B=B*.79+.182*spill*pigmentB
    }
   }
   v[k+5]=R+glowR;v[k+6]=G+glowG;v[k+7]=B+glowB
   v[k+8]=material.opacity*(cs===4&&c?c[l+3]:1)
  }
 }
 function intersection(o,a,b){
  const t=(near-v[a+2])/(v[b+2]-v[a+2])
  for(let j=3;j<stride;j++)v[o+j]=v[a+j]+t*(v[b+j]-v[a+j])
  v[o]=cx+sx*v[o+9]/near
  v[o+1]=cy+sy*v[o+10]/near
  v[o+2]=near
  return o
 }
 function triangle(a,b,c){
  const da=v[a+2],db=v[b+2],dc=v[c+2]
  if(da<near||db<near||dc<near){
   // Cyclic permutations preserve winding. A clipped triangle yields
   // at most four vertices, with two additional slots in the vertex buffer.
   const A=da>=near,B=db>=near,C=dc>=near
   if(!A&&!B&&!C)return
   if(B!==C)return A===B?triangle(c,a,b):triangle(b,c,a)
   const u=intersection(scratch,a,b),w=intersection(scratch+stride,a,c)
   if(A)raster(a,u,w)
   else{raster(u,b,c);raster(u,c,w)}
  }else if(min(da,db,dc)<far)raster(a,b,c)
 }
 function raster(a,b,c){
  const x=v[a],y=v[a+1],ex=v[b]-x,ey=v[b+1]-y,fx=v[c]-x,fy=v[c+1]-y
  const det=ex*fy-fx*ey
  if(abs(det)<.0005)return
  if(material.side!==T.DoubleSide&&((det>0)!==flipped)===(material.side===T.FrontSide))return
  const left=max(x0,ceil(min(x,v[b],v[c]))),right=min(x1,floor(max(x,v[b],v[c])))
  if(left>right)return
  const top=max(y0,ceil(min(y,v[b+1],v[c+1]))),bottom=min(y1,floor(max(y,v[b+1],v[c+1])))
  if(top>bottom)return
  const ux=fy/det,uy=-fx/det,wx=-ey/det,wy=ex/det
  const qa=1/v[a+2],qb=1/v[b+2],qc=1/v[c+2]
  let mip
  if(texture){
   const u1=v[b+3]-v[a+3],u2=v[c+3]-v[a+3],w1=v[b+4]-v[a+4],w2=v[c+4]-v[a+4]
   const texels=abs((u1*w2-u2*w1)/det)*texture.w*texture.h
   const lev=texels>2?floor(.5*Math.log2(texels)+.25):0
   mip=texture.levels[min(lev,texture.levels.length-1)]
  }
  for(let j=top;j<=bottom;j++){
   let u=(left-x)*ux+(j-y)*uy,w=(left-x)*wx+(j-y)*wy
   for(let i=left,p=width*j+left;i<=right;i++,p++,u+=ux,w+=wx){
    if(u<-.000001||w<-.000001||u+w>1.000001)continue
    const q=(1-u-w)*qa+u*qb+w*qc
    if(q<=zBuffer[p]||q*far<1)continue
    const f=u*qb/q,g=w*qc/q,h=1-f-g
    let red=h*v[a+5]+f*v[b+5]+g*v[c+5],green=h*v[a+6]+f*v[b+6]+g*v[c+6],blue=h*v[a+7]+f*v[b+7]+g*v[c+7]
    let opacity=h*v[a+8]+f*v[b+8]+g*v[c+8]
    if(mip){
     const s=h*v[a+3]+f*v[b+3]+g*v[c+3],t=h*v[a+4]+f*v[b+4]+g*v[c+4]
     const tx=texture.repeatX?floor((s-floor(s))*mip.w):max(0,min(mip.w-1,floor(s*mip.w)))
     const ty=texture.repeatY?floor((t-floor(t))*mip.h):max(0,min(mip.h-1,floor(t*mip.h)))
     const z=4*(tx+ty*mip.w),map=mip.data
     opacity*=map[z+3]/255
     if(opacity<material.alphaTest)continue
     if(texture.rgb){red*=linear[map[z]];green*=linear[map[z+1]];blue*=linear[map[z+2]]}
     else{red*=map[z]/255;green*=map[z+1]/255;blue*=map[z+2]/255}
    }
    const k=p*4
    if(material.depthWrite)zBuffer[p]=q
    if(material.transparent&&opacity<1){
     const prior=rgba[k+3]/255*(1-opacity),alpha=opacity+prior
     if(alpha<=0)continue
     rgba[k]=(encode(red)*opacity+rgba[k]*prior)/alpha
     rgba[k+1]=(encode(green)*opacity+rgba[k+1]*prior)/alpha
     rgba[k+2]=(encode(blue)*opacity+rgba[k+2]*prior)/alpha
     rgba[k+3]=255*alpha
    }else{
     rgba[k]=encode(red);rgba[k+1]=encode(green);rgba[k+2]=encode(blue);rgba[k+3]=255
    }
   }
  }
 }
 function draw(list,cam){
  for(const {mesh,mat,start,end} of list){
   material=mat;texture=readMap(mat.map)
   project(mesh,cam)
   const index=mesh.geometry.index?.array
   if(index)for(let j=start;j<end-2;j+=3)triangle(index[j]*stride,index[j+1]*stride,index[j+2]*stride)
   else for(let j=start;j<end-2;j+=3)triangle(j*stride,(j+1)*stride,(j+2)*stride)
  }
 }
 // Local contact shading in metric depth. Ignore separated silhouettes
 // so a raised hand cannot leave a dark outline across the lower body.
 function contacts(){
  const radius=max(2,min(10,Math.round(abs(sy)*.0029)))
  const row=radius*width
  const offsets=[-row,-radius,row,radius,-row-radius,-row+radius,row-radius,row+radius]
  for(let j=y0+radius;j<=y1-radius;j++){
   for(let i=x0+radius,p=j*width+i;i<=x1-radius;i++,p++){
    const q=zBuffer[p]
    if(q<=0)continue
    const slope=q*.0028
    let d=0
    for(let m=0;m<8;m++){
     const delta=zBuffer[p+offsets[m]]-q
     if(delta>slope&&delta<.11*q*q){
      d+=min(1,(delta-slope)/(1.8*slope))*(1-delta/(.11*q*q))
     }
    }
    if(d>0){
     const k=p*4,f=1-d*.026
     rgba[k]*=f;rgba[k+1]*=f;rgba[k+2]*=f
    }
   }
  }
 }
 function render(scene,cam){
  scene.updateMatrixWorld()
  cam.updateMatrixWorld()
  const [x,y,w,h]=rect||[0,0,width,height],r=scissor&&clip?clip:[x,y,w,h]
  x0=max(0,ceil(r[0]-.5));x1=min(width-1,ceil(r[0]+r[2]-.5)-1)
  y0=max(0,ceil(r[1]-.5));y1=min(height-1,ceil(r[1]+r[3]-.5)-1)
  cx=x+w*.5-.5;cy=y+h*.5-.5
  sx=w*.5*cam.projectionMatrix.elements[0];sy=-h*.5*cam.projectionMatrix.elements[5]
  near=cam.near;far=cam.far
  setupLighting(scene,cam)
  frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  opaque.length=transparent.length=0
  scene.traverseVisible(mesh=>{
   if(!mesh.isMesh||!mesh.layers.test(cam.layers))return
   if(mesh.frustumCulled&&!frustum.intersectsObject(mesh))return
   const g=mesh.geometry,range=g.drawRange,n=g.index?.count||g.attributes.position.count
   function queue(mat,start,count){
    if(!mat?.visible)return
    const end=min(start+count,range.start+range.count,n)
    ;(mat.transparent?transparent:opaque).push({mesh,mat,start:max(start,range.start),end})
   }
   if(Array.isArray(mesh.material))for(const p of g.groups)queue(mesh.material[p.materialIndex],p.start,p.count)
   else queue(mesh.material,0,n)
  })
  draw(opaque,cam);contacts();draw(transparent,cam)
 }
 return {setSize,clear,setViewport,setScissor,render,setPixelRatio(s){density=s},
  setScissorTest(s){scissor=s},finish(){ctx.putImageData(frame,0,0)}}
}
