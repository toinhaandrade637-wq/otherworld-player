// Canvas 2D software rasterizer for machines without WebGL 2. Uses the live
// metre-space geometry, camera and skeletons. No photos or pre-rendered views.
function raster05(surface){
 const T=THREE,ctx=surface.getContext('2d',{alpha:false}),texels=new WeakMap(),cache=new WeakMap();
 if(!ctx)throw Error('Canvas 2D unavailable');
 let W,H,pixels,rgba,depth,shade,focal,near,shadow,dim,span,midX,midZ,sx,sz,sceneLight;
 const view=new T.Matrix4(),frustum=new T.Frustum(),clip=new T.Matrix4(),sun=V(),half=V(),origin=V();
 const tone=Uint8Array.from({length:4096},(_,i)=>{
   let x=i/768;return Math.min(255,255*Math.sqrt(x*(2.51*x+.035)/(x*(2.43*x+.59)+.14)))
 });
 const sat=t=>Math.max(0,Math.min(1,t)),lin=x=>tone[Math.min(4095,Math.max(0,x*768|0))];
 const noise=new Float32Array(65536);
 for(let i=0,seed=758;i<noise.length;i++){seed=(1664525*seed+1013904223)>>>0;noise[i]=seed/4294967296}
 function field(x,y){
   let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,x0=i&255,x1=(i+1)&255,y0=(j&255)*256,y1=((j+1)&255)*256;
   u=u*u*(3-2*u);v=v*v*(3-2*v);
   return ((1-u)*noise[x0+y0]+u*noise[x1+y0])*(1-v)+((1-u)*noise[x0+y1]+u*noise[x1+y1])*v
 }
 function texture(map){
  if(!map)return null;
  if(texels.has(map))return texels.get(map);
  let src=map.image;if(!src?.width)return null;
  let w=src.width,h=src.height,bytes=src.data;
  if(!ArrayBuffer.isView(bytes)){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const cx=c.getContext('2d');cx.drawImage(src,0,0);
   try{bytes=cx.getImageData(0,0,w,h).data}catch{return null}
  }
  // Mip levels are generated once. Choose a level from metres per pixel to
  // keep distant stone, tiles and scratches from sparkling during a pan.
  let lod={w,h,data:bytes,flip:map.flipY},result=lod;
  while(w>=32&&h>=32){
   const xw=w>>1,yh=h>>1,tiny=new Uint8Array(xw*yh*4);
   for(let y=0;y<yh;y++)for(let x=0;x<xw;x++){
    let id=(y*w+x)*8;
    for(let j=0;j<3;j++,id++)tiny[(y*xw+x)*4+j]=(bytes[id]+bytes[id+4]+bytes[id+w*4]+bytes[id+w*4+4]+2)>>2
   }
   w=xw;h=yh;bytes=tiny;lod=lod.next={w,h,data:tiny,flip:map.flipY}
  }
  texels.set(map,result);return result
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
  if(!o.isSkinnedMesh&&mesh.last?.equals(o.matrixWorld))return mesh;
  const matrices=o.isSkinnedMesh?o.skeleton.bones.map((b,i)=>o.matrixWorld.clone().multiply(o.bindMatrixInverse).multiply(b.matrixWorld).multiply(o.skeleton.boneInverses[i]).multiply(o.bindMatrix).elements):null;
  // Each segment in actors.js has a single unit weight.
  const joints=a.skinIndex?.array,arr=mesh.coords;
  for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=5){
   const m=matrices?matrices[joints[i*4]]:o.matrixWorld.elements,x=src[j],y=src[j+1],z=src[j+2];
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
  const rim=Math.max(0,ny*(ny*2*view.elements[6]+nx*2*view.elements[2]+nz*2*view.elements[10])-view.elements[6]);
  const factor=(.334+.098*ny+dot*sceneLight)*(1-metal*.54)+metal*(.095+rim*.39),
      bright=spec*(.078+metal*2.13)*dot;
  const route=mat.depthTest===false;
  const r=mat.color.r*(col?col[index]:1),g=mat.color.g*(col?col[index+1]:1),b=mat.color.b*(col?col[index+2]:1);
  let R,G,Bb;
  if(route){R=255*Math.sqrt(r);G=255*Math.sqrt(g);Bb=255*Math.sqrt(b)}
  else{
   R=lin(r*(factor+bright)+bright*.09+mat.emissive.r*mat.emissiveIntensity);
   G=lin(g*(factor*(.98-.08*dot)+bright)+bright*.075+mat.emissive.g*mat.emissiveIntensity);
   Bb=lin(b*(factor*(1.02-.24*dot)+bright)+bright*.05+mat.emissive.b*mat.emissiveIntensity)
  }
  const db=(m-y)/det,dc=(y-v)/det,za=1/p[ia+2],zb=1/p[ib+2],zc=1/p[ic+2];
  if(tx){
   const scale=mat.userData?.metres||1.5;
   const footprint=Math.max(.08,focal*scale*(za+zb+zc)*.333);
   while(tx.next&&tx.w>footprint*2.1)tx=tx.next
  }
  for(let t=y0;t<=y1;t++){
   let s=(x0-x)*db-(t-y)*(l-x)/det,q=(x0-x)*dc+(t-y)*(u-x)/det;
   for(let h=x0;h<=x1;h++,s+=db,q+=dc){
    if(s<-.000001||q<-.000001||s+q>1.000001)continue;
    const idx=t*W+h,px=idx*4,wa=(1-s-q)*za,wb=s*zb,wc=q*zc,d=wa+wb+wc;
    if(d<=depth[idx]&&!route)continue;
    let tr=1,tg=1,tb=1;
    if(tx){
     let U=(wa*a[A+3]+wb*a[B+3]+wc*a[C+3])/d,Vv=(wa*a[A+4]+wb*a[B+4]+wc*a[C+4])/d;
     if(tx.flip)Vv=1-Vv;
     let tIdx=4*(((Vv-Math.floor(Vv))*tx.h|0)*tx.w+((U-Math.floor(U))*tx.w|0));
     tr=tx.data[tIdx]/245;tg=tx.data[tIdx+1]/245;tb=tx.data[tIdx+2]/245
    }
    rgba[px]=R*tr;rgba[px+1]=G*tg;rgba[px+2]=Bb*tb;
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
    if(p[i*3+2]>=near||p[j*3+2]>=near||p[k*3+2]>=near)clipped(a,p,i,j,k,mat,tx,mesh.col,i*3)
   }else triangle(a,p,i,j,k,mat,tx,mesh.col,i*3)
  }
 }
 function compose(camera,light,map){
  const e=camera.matrixWorld.elements,ox=e[12],oy=e[13],oz=e[14],dusk=light==='dusk',soft=light==='soft';
  const fog=map?.0007:dusk?.0051:soft?.0048:.0042;
  const spacing=Math.max(3,W>>7),steps=[-spacing,spacing,-W*spacing,W*spacing,-spacing*2-W*spacing,spacing*2-W*spacing,-spacing*2+W*spacing,spacing*2+W*spacing];
  for(let y=0,idx=0;y<H;y++){
   let v=(H*.5-y)/focal;
   for(let x=0;x<W;x++,idx++){
    const i=idx*4,z=depth[idx],u=(x-W*.5)/focal,
      rx=e[0]*u+e[4]*v-e[8],ry=e[1]*u+e[5]*v-e[9],rz=e[2]*u+e[6]*v-e[10];
    rgba[i+3]=255;
    if(z>1e5)continue;
    if(!z){
     const h=sat(Math.sqrt(ry>0?ry*1.85:0)),a=Math.max(0,(rx*sun.x+ry*sun.y+rz*sun.z)/Math.sqrt(1+v*v+u*u)),glow=92*Math.pow(a,14);
     rgba[i]=(dusk?255:242)-h*(soft?100:178)+glow;rgba[i+1]=(dusk?154:224)-h*(dusk?55:97)+glow;
     rgba[i+2]=(dusk?85:196)+h*(dusk?61:-26)+glow;
     if(h>0){
      const t=2.24/(.11+ry),X=rx*t+1.7,Y=rz*t+8.32;
      const base=.49*field(X,Y)+.265*field(1.62*X+1.2*Y,1.62*Y-1.2*X)+.138*field(4.1*X,4.1*Y)+.075*field(8*X,8*Y)+.032*field(17*X,17*Y);
      let clouds=sat((base-.472)*4.55)*sat(h*2.54);
      const dim=sat((base-.626)*4.4),lit=246-46*dim;
      rgba[i]+=((dusk?252:lit+6)-rgba[i])*clouds;
      rgba[i+1]+=((dusk?181:lit+2)-rgba[i+1])*clouds;
      rgba[i+2]+=((dusk?128:lit+5*dim)-rgba[i+2])*clouds;
     }
     continue
    }
    const d=1/z,worldY=oy+ry*d;
    let sh=0;
    if(shade[idx]>.012){
     const xx=Math.round((ox+rx*d-sx*worldY-midX)*span+dim*.5),yy=Math.round((oz+rz*d-sz*worldY-midZ)*span+dim*.5);
     if(xx>0&&xx+1<dim&&yy>0&&yy+1<dim){
       const id=yy*dim+xx,cut=worldY+.82/(span*Math.max(.12,shade[idx]));
       let lit=shadow[id]>cut?4:0;
       if(shadow[id-1]>cut)lit++;if(shadow[id+1]>cut)lit++;
       if(shadow[id-dim]>cut)lit++;if(shadow[id+dim]>cut)lit++;
       sh=(soft?.19:.505)*Math.min(1,shade[idx]*2.45)*lit*.125
     }
    }
    let occ=0;
    if(x>2*spacing&&x<W-2*spacing&&y>spacing&&y<H-spacing){
     for(let n=0;n<8;n++){
      const diff=depth[idx+steps[n]]/z-1;
      if(diff>.009&&diff<.26)occ+=.05*(1-diff/.26)
     }
    }
    // Cool skylight in occluded areas, pale warm scatter at long range.
    const f=1-Math.exp(-d*d*fog*fog-d*(map?.0001:.00088)),w=(1-sh)*(1-f)*(1-occ*.97)*(map?1:1.054-.061*(u*u+v*v));
    const lift=sh*11+2.8,luma=.25*rgba[i]+.63*rgba[i+1]+.12*rgba[i+2];
    rgba[i]=lift+(rgba[i]*.862+.138*luma)*w*(dusk?1.04:1.01)+f*(dusk?209:221);
    rgba[i+1]=lift*1.29+(rgba[i+1]*.856+.144*luma)*w*(dusk?.79:1)+f*(dusk?149:208);
    rgba[i+2]=lift*1.84+(rgba[i+2]*.81+.19*luma)*w*(dusk?.65:.97)+f*(dusk?118:195)
   }
  }
 }
 function render(scene,camera,target,light,moving,fast,map){
  const aspect=camera.aspect,area=moving?132000:fast?552000:1170000;
  let width=Math.ceil(Math.sqrt(area*aspect)),height=Math.ceil(width/aspect);
  if(width!==W||height!==H){
   surface.width=W=width;surface.height=H=height;
   pixels=ctx.createImageData(W,H);rgba=pixels.data;depth=new Float32Array(W*H);shade=new Float32Array(W*H)
  }
  depth.fill(0);camera.updateMatrixWorld();scene.updateMatrixWorld();
  view.copy(camera.matrixWorldInverse);frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,view));
  near=camera.near;focal=.5*H*camera.projectionMatrix.elements[5];
  sun.set(...(light==='dusk'?[-90,39,46]:[65,90,42])).normalize();
  sceneLight=light==='soft'?.64:1.39;camera.getWorldDirection(half).negate().add(sun).normalize();
  let size=moving?448:fast?1152:1664;
  if(dim!==size){dim=size;shadow=new Float32Array(dim*dim)}
  shadow.fill(-1e5);sx=sun.x/sun.y;sz=sun.z/sun.y;
  origin.copy(target);
  const dist=camera.position.distanceTo(origin);span=dim/Math.max(14,dist*2.83);
  midX=origin.x-sx*origin.y;midZ=origin.z-sz*origin.y;
  const solid=[],lines=[],smoke=[];
  scene.traverseVisible(o=>{
   if(o.isSprite){if(frustum.intersectsSprite(o))smoke.push(o);return}
   if(!o.isMesh||!o.material.visible||o.material.isShaderMaterial||o.material.opacity<.5)return;
   const shown=frustum.intersectsObject(o);
   if(!shown&&(!o.castShadow||moving))return;
   const mesh=setup(o);
   if(o.castShadow)shadowPass(mesh);
   if(shown)(o.material.depthTest===false?lines:solid).push([mesh,o.material])
  });
  for(const [m,t] of solid)paint(m,t);
  for(const [m,t] of lines)paint(m,t);
  compose(camera,light,map);
  if(!map)for(const s of smoke){
   const p=s.position.clone().applyMatrix4(view);if(p.z>=-near)continue;
   const z=-focal/p.z,x=W*.5+p.x*z,y=H*.5-p.y*z,r=s.scale.x*z*.5;
   if(r<1||x<0||y<0||x>=W||y>=H||depth[(y|0)*W+(x|0)]>-1/p.z)continue;
   for(let v=Math.max(0,y-r|0);v<=Math.min(H-1,y+r);v++)for(let u=Math.max(0,x-r|0);u<=Math.min(W-1,x+r);u++){
    const i=v*W+u,a=1-((u-x)**2+(v-y)**2)/(r*r);
    if(a<=0||depth[i]>-1/p.z)continue;
    const turbulence=field((u-x)/r*3+s.position.x,(v-y)/r*3+s.position.z);
    const f=a*a*s.material.opacity*(.21+.63*turbulence);
    for(let c=0;c<3;c++)rgba[4*i+c]+=(251-6*c-rgba[4*i+c])*f
   }
  }
  ctx.putImageData(pixels,0,0)
 }
 return {render,surface}
}
