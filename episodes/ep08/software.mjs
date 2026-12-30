// EP08 fallback, adapted from the in-repository EP05 raster.js triangle pipeline.
// Read the original scene graph. The GPU renderer is unchanged when WebGL 2 is available.
export function software08(T,surface){
 const vector=()=>new T.Vector3();
 let moving=false,sky,night,exposure,points=[];
 const water=new T.MeshStandardMaterial({color:0x396677,metalness:.4});
 const nightWater=new T.MeshStandardMaterial({color:0x142b45});
 const glass=new T.MeshStandardMaterial({color:0x97adbf});
 const ctx=surface.getContext('2d',{alpha:false}),texels=new WeakMap(),cache=new WeakMap();
 if(!ctx)throw Error('Canvas 2D unavailable');
 let W,H,pixels,rgba,depth,shade,focal,near,shadow,dim,span,midX,midZ,sx,sz,sceneLight;
 const view=new T.Matrix4(),frustum=new T.Frustum(),clip=new T.Matrix4(),sun=vector(),half=vector(),origin=vector();
 const tone=Uint8Array.from({length:4096},(_,i)=>{
   let x=i/768;return Math.min(255,255*Math.sqrt(x*(2.51*x+.035)/(x*(2.43*x+.59)+.14)))
 });
 const lin=x=>tone[Math.min(4095,Math.max(0,x*768|0))];
 function texture(map){
  if(!map||map.isRenderTargetTexture)return null;
  if(texels.has(map))return texels.get(map);
  let src=map.image;if(!src?.width)return null;
  let w=src.width,h=src.height,bytes=src.data;
  if(!ArrayBuffer.isView(bytes)){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const cx=c.getContext('2d');cx.drawImage(src,0,0);
   try{bytes=cx.getImageData(0,0,w,h).data}catch{return null}
  }
  const result={w,h,data:bytes,flip:map.flipY};texels.set(map,result);return result
 }
 function setup(o){
  const g=o.geometry,a=g.attributes,src=a.position.array,n=a.position.count;
  let mesh=cache.get(o);
  if(!mesh){
   mesh={coords:new Float32Array(n*5),proj:new Float32Array(n*3),ids:g.index?.array||Uint32Array.from({length:n},(_,i)=>i),
    col:o.material.vertexColors?a.color?.array:null,last:null};
   if(a.uv)for(let i=0;i<n;i++){mesh.coords[i*5+3]=a.uv.getX(i);mesh.coords[i*5+4]=a.uv.getY(i)}
   cache.set(o,mesh)
  }
  if(!o.userData.live&&mesh.last?.equals(o.matrixWorld))return mesh;
  const arr=mesh.coords;
  for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=5){
   const m=o.matrixWorld.elements,x=src[j],y=src[j+1],z=src[j+2];
   arr[k]=m[0]*x+m[4]*y+m[8]*z+m[12];arr[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13];arr[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
  }
  mesh.last=o.matrixWorld.clone();return mesh
 }
 // Shear onto a horizontal plane along the sun. The depth is world height.
 function shadowPass(mesh){
  const a=mesh.coords,p=mesh.proj,order=mesh.ids;
  for(let i=0,j=0;i<a.length;i+=5,j+=3){
   p[j]=(a[i]-sx*a[i+1]-midX)*span+dim*.5;
   p[j+1]=(a[i+2]-sz*a[i+1]-midZ)*span+dim*.5;p[j+2]=a[i+1]
  }
  for(let j=0;j<order.length;j+=3){
   const a=3*order[j],b=3*order[j+1],c=3*order[j+2];
   const x=p[a],y=p[a+1],u=p[b],v=p[b+1],l=p[c],m=p[c+1],det=(u-x)*(m-y)-(l-x)*(v-y);
   if(det>=-.0001)continue;
   const x0=Math.max(0,Math.ceil(Math.min(x,u,l))),x1=Math.min(dim-1,Math.floor(Math.max(x,u,l)));
   const y0=Math.max(0,Math.ceil(Math.min(y,v,m))),y1=Math.min(dim-1,Math.floor(Math.max(y,v,m)));
   if(x1<x0||y1<y0)continue;
   const db=(m-y)/det,dc=(y-v)/det,zb=p[b+2]-p[a+2],zc=p[c+2]-p[a+2];
   for(let t=y0;t<=y1;t++){
    let i=(x0-x)*db-(t-y)*(l-x)/det,k=(x0-x)*dc+(t-y)*(u-x)/det;
    for(let h=x0;h<=x1;h++,i+=db,k+=dc){
     if(i<0||k<0||i+k>1)continue;
     const z=p[a+2]+zb*i+zc*k,idx=t*dim+h;
     if(z>shadow[idx])shadow[idx]=z
    }
   }
  }
 }
 // Near-plane clipping keeps the floor continuous at eye level.
 const tmp=new Float64Array(20),projected=new Float64Array(12);
 function clipped(a,p,i,j,k,mat,tx,col,index){
  let n=0;
  for(let t=0;t<3;t++){
   let l=t===0?i:t===1?j:k,r=t===0?j:t===1?k:i;
   const z=p[l*3+2],q=p[r*3+2];
   if(z>=near){for(let b=0;b<5;b++)tmp[n*5+b]=a[l*5+b];n++}
   if((z>=near)!==(q>=near)){
    const f=(near-z)/(q-z);
    for(let b=0;b<5;b++)tmp[n*5+b]=a[l*5+b]*(1-f)+a[r*5+b]*f;
    n++
   }
  }
  project(tmp,projected,n,near*.999);
  for(let t=2;t<n;t++)triangle(tmp,projected,0,t-1,t,mat,tx,col,index)
 }
 function project(a,p,n,zmin){
  const m=view.elements;
  for(let i=0,h=0,l=0;i<n;i++,h+=5,l+=3){
   const x=a[h],y=a[h+1],z=a[h+2],d=-(m[2]*x+m[6]*y+m[10]*z+m[14]);p[l+2]=d;
   if(d<zmin)continue;
   p[l]=W*.5+(m[0]*x+m[4]*y+m[8]*z+m[12])*focal/d;
   p[l+1]=H*.5-(m[1]*x+m[5]*y+m[9]*z+m[13])*focal/d
  }
 }
 function triangle(a,p,i,j,k,mat,tx,col,index){
  const ia=i*3,ib=j*3,ic=k*3;
  const x=p[ia],y=p[ia+1],u=p[ib],v=p[ib+1],l=p[ic],m=p[ic+1],det=(u-x)*(m-y)-(l-x)*(v-y);
  if(det>=-.00001&&mat.side===0||Math.abs(det)<.00001)return;
  const x0=Math.max(0,Math.ceil(Math.min(x,u,l))),x1=Math.min(W-1,Math.floor(Math.max(x,u,l)));
  const y0=Math.max(0,Math.ceil(Math.min(y,v,m))),y1=Math.min(H-1,Math.floor(Math.max(y,v,m)));
  if(x1<x0||y1<y0)return;
  const A=i*5,B=j*5,C=k*5,ex=a[B]-a[A],ey=a[B+1]-a[A+1],ez=a[B+2]-a[A+2],
   fx=a[C]-a[A],fy=a[C+1]-a[A+1],fz=a[C+2]-a[A+2];
  let nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx;
  const length=(det>0?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-18);
  nx*=length;ny*=length;nz*=length;
  const dot=Math.max(0,nx*sun.x+ny*sun.y+nz*sun.z),metal=mat.metalness??.2,rough=mat.roughness??.62,
   spec=Math.pow(Math.max(0,nx*half.x+ny*half.y+nz*half.z),9+56*(1-rough));
  let factor=(night?.27:.46)+.13*ny+dot*sceneLight;
  const bright=spec*(.08+metal*1.74)*dot;
  let wr=0,wg=0,wb=0;
  for(let h=0;h<points.length;h++){
   const source=points[h],dx=source.position.x-a[A],dy=source.position.y-a[A+1],dz=source.position.z-a[A+2],r2=dx*dx+dy*dy+dz*dz;
   if(r2>source.distance*source.distance)continue;
   let lamp=Math.max(0,dx*nx+dy*ny+dz*nz)*source.intensity*.21/((r2+.1)*Math.sqrt(r2+.01));
   wr+=lamp*source.color.r;wg+=lamp*source.color.g;wb+=lamp*source.color.b;
  }
  const route=mat.depthTest===false;
  const r=mat.color.r*(col?col[index]:1),g=mat.color.g*(col?col[index+1]:1),b=mat.color.b*(col?col[index+2]:1);
  let R,G,Bb;
  if(route||mat.isMeshBasicMaterial){R=Math.sqrt(r)*255;G=Math.sqrt(g)*255;Bb=Math.sqrt(b)*255}
  else{
   R=lin(r*(factor+wr+bright)*exposure+bright*.09+mat.emissive.r*mat.emissiveIntensity);
   G=lin(g*(factor*(.98-.08*dot)+wg+bright)*exposure+bright*.075+mat.emissive.g*mat.emissiveIntensity);
   Bb=lin(b*(factor*(1.02-.24*dot)+wb+bright)*exposure+bright*.05+mat.emissive.b*mat.emissiveIntensity)
  }
  const db=(m-y)/det,dc=(y-v)/det,za=1/p[ia+2],zb=1/p[ib+2],zc=1/p[ic+2];
  for(let t=y0;t<=y1;t++){
   let s=(x0-x)*db-(t-y)*(l-x)/det,q=(x0-x)*dc+(t-y)*(u-x)/det;
   for(let h=x0;h<=x1;h++,s+=db,q+=dc){
    if(s<-.000001||q<-.000001||s+q>1.000001)continue;
    const idx=t*W+h,px=idx*4,wa=(1-s-q)*za,wb=s*zb,wc=q*zc,d=wa+wb+wc;
    if(d<=depth[idx]&&!route)continue;
    let tr=1,tg=1,tb=1,alpha=mat.opacity;
    if(tx){
     let U=(wa*a[A+3]+wb*a[B+3]+wc*a[C+3])/d,Vv=(wa*a[A+4]+wb*a[B+4]+wc*a[C+4])/d;
     U=mat.map.offset.x+U*mat.map.repeat.x;Vv=mat.map.offset.y+Vv*mat.map.repeat.y;
     if(tx.flip)Vv=1-Vv;
     let tIdx=4*(((Vv-Math.floor(Vv))*tx.h|0)*tx.w+((U-Math.floor(U))*tx.w|0));
     alpha*=tx.data[tIdx+3]/255;if(alpha<.01)continue;
     tr=tx.data[tIdx]/245;tg=tx.data[tIdx+1]/245;tb=tx.data[tIdx+2]/245
    }
    if(alpha<.99){
     if(depth[idx]===0&&alpha<.5)continue;
     rgba[px]=R*tr*alpha+rgba[px]*(1-alpha);
     rgba[px+1]=G*tg*alpha+rgba[px+1]*(1-alpha);
     rgba[px+2]=Bb*tb*alpha+rgba[px+2]*(1-alpha);
     if(!mat.depthWrite&&depth[idx]>0)continue;
    }else{
    rgba[px]=R*tr;rgba[px+1]=G*tg;rgba[px+2]=Bb*tb;
    }
    depth[idx]=route?1e6:d;shade[idx]=dot
   }
  }
 }
 function paint(mesh,mat){
  const a=mesh.coords,p=mesh.proj,order=mesh.ids,tx=texture(mat.map);
  project(a,p,a.length/5,near);
  for(let h=0;h<order.length;h+=3){
   const i=order[h],j=order[h+1],k=order[h+2];
   if(p[i*3+2]<near||p[j*3+2]<near||p[k*3+2]<near){
    if(p[i*3+2]>=near||p[j*3+2]>=near||p[k*3+2]>=near)clipped(a,p,i,j,k,mat,tx,mat.vertexColors?mesh.col:null,i*3)
   }else triangle(a,p,i,j,k,mat,tx,mat.vertexColors?mesh.col:null,i*3)
  }
 }
 function compose(camera,light){
  const e=camera.matrixWorld.elements,ox=e[12],oy=e[13],oz=e[14],dusk=light==='dusk',soft=light==='soft';
  const fog=night?.0012:dusk?.0047:.0036;
  const spacing=Math.max(3,W>>7),steps=[-spacing,spacing,-W*spacing,W*spacing,-spacing*2-W*spacing,spacing*2-W*spacing,-spacing*2+W*spacing,spacing*2+W*spacing];
  for(let y=0,idx=0;y<H;y++){
   let v=(H*.5-y)/focal;
   for(let x=0;x<W;x++,idx++){
    const i=idx*4,z=depth[idx],u=(x-W*.5)/focal,
      rx=e[0]*u+e[4]*v-e[8],ry=e[1]*u+e[5]*v-e[9],rz=e[2]*u+e[6]*v-e[10];
    rgba[i+3]=255;
    if(z>1e5)continue;
    if(!z){
     if(sky){
      const u=.5+Math.atan2(rz,rx)*.15915494309,v=.5-Math.atan2(ry,Math.sqrt(rx*rx+rz*rz))*.31830988618;
      const j=4*((Math.min(.999999,v)*sky.h|0)*sky.w+(u*sky.w|0)%sky.w);
      for(let c=0;c<3;c++)rgba[i+c]=sky.data[j+c]
     }else rgba[i]=rgba[i+1]=rgba[i+2]=188;
     continue
    }
    const d=1/z,worldY=oy+ry*d;
    let sh=0;
    if(shade[idx]>.012){
     const xx=Math.round((ox+rx*d-sx*worldY-midX)*span+dim*.5),yy=Math.round((oz+rz*d-sz*worldY-midZ)*span+dim*.5);
     if(xx>=0&&xx<dim&&yy>=0&&yy<dim&&shadow[yy*dim+xx]>worldY+1.07/(span*Math.max(.12,shade[idx])))
        sh=(soft?.22:.52)*Math.min(1,shade[idx]*2.6)
    }
    let occ=0;
    if(x>2*spacing&&x<W-2*spacing&&y>spacing&&y<H-spacing){
     for(let n=0;n<8;n++){
      const diff=depth[idx+steps[n]]/z-1;
      if(diff>.009&&diff<.26)occ+=.05*(1-diff/.26)
     }
    }
    const f=1-Math.exp(-d*d*fog*fog),w=(1-sh)*(1-f)*(1-occ);
    rgba[i]=rgba[i]*w*(dusk?1.01:1)+f*(dusk?205:225);
    rgba[i+1]=rgba[i+1]*w*(dusk?.82:1)+f*(dusk?140:207);
    rgba[i+2]=rgba[i+2]*w*(dusk?.7:1)+f*(dusk?111:192)
   }
  }
 }
 function render(scene,camera){
  const light=roomID==='watch'?'night':layout.sky;
  night=light==='night';sky=texture(scene.background);exposure=api.toneMappingExposure;
  moving=!!(path08Now||crossing||keys.size||stick.some(Boolean));
  points=scene.children.flatMap(o=>o.children.filter(c=>c.isPointLight));
  const sunLight=world.children.find(o=>o.isDirectionalLight);
  const width=requestedW,height=requestedH;
  if(width!==W||height!==H){
   surface.width=W=width;surface.height=H=height;
   pixels=ctx.createImageData(W,H);rgba=pixels.data;depth=new Float32Array(W*H);shade=new Float32Array(W*H)
  }
  depth.fill(0);camera.updateMatrixWorld();scene.updateMatrixWorld();
  view.copy(camera.matrixWorldInverse);frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,view));
  near=camera.near;focal=.5*H*camera.projectionMatrix.elements[5];
  sun.subVectors(sunLight.position,sunLight.target.position).normalize();
  sceneLight=.46*sunLight.intensity;camera.getWorldDirection(half).negate().add(sun).normalize();
  let size=moving?448:fast?1152:1664;
  if(dim!==size){dim=size;shadow=new Float32Array(dim*dim)}
  shadow.fill(-1e5);sx=sun.x/sun.y;sz=sun.z/sun.y;
  camera.getWorldDirection(origin).multiplyScalar(3.5).add(camera.position);
  const dist=camera.position.distanceTo(origin);span=dim/Math.max(14,dist*2.83);
  midX=origin.x-sx*origin.y;midZ=origin.z-sz*origin.y;
  const solid=[],transparent=[];
  scene.traverseVisible(o=>{
   if(!o.isMesh||!o.material.visible||o.material.opacity<.5)return;
   let mat=scene.overrideMaterial||o.material;
   if(mat.isShaderMaterial){if(!mat.uniforms.tm)return;mat=night?nightWater:water}
   if(mat.map?.isRenderTargetTexture)mat=glass;
   if(mat.transparent&&mat.depthWrite===false&&!mat.map) return;
   const shown=frustum.intersectsObject(o);
   if(!shown&&(!o.castShadow||moving))return;
   const mesh=setup(o);
   if(o.castShadow)shadowPass(mesh);
   if(shown)(mat.transparent?transparent:solid).push([mesh,mat])
  });
  for(const [m,t] of solid)paint(m,t);
  for(const [m,t] of transparent)paint(m,t);
  compose(camera,light);
  ctx.putImageData(pixels,0,0)
 }
 let requestedW=surface.width,requestedH=surface.height;
 const api={render,domElement:surface,cpu:true,shadowMap:{},toneMappingExposure:1.13,
    setPixelRatio(){},setSize(w,h){requestedW=w;requestedH=h},dispose(){water.dispose();nightWater.dispose();glass.dispose()},forceContextLoss(){}};
 return api
}
