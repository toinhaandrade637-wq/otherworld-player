// Canvas 2D software rasterizer for machines without WebGL 2. Uses the live
// metre-space geometry, camera and skeletons. No photos or pre-rendered views.
function raster05(surface){
 const T=THREE,ctx=surface.getContext('2d',{alpha:false}),texels=new WeakMap(),cache=new WeakMap();
 if(!ctx)throw Error('Canvas 2D unavailable');
 let normals,basePixels,reflections,fine,inside,detailGrad,heights;
 // Projection coordinates are transient. Only the largest visible mesh needs
 // a work buffer, even when orbiting across the whole city.
 let projectedVertices=new Float32Array(0),clock=0,canal=false;
 
 function work(count){
   if(projectedVertices.length<count)projectedVertices=new Float32Array(Math.ceil(count/16384)*16384);
   return projectedVertices
 }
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
   mesh={coords:new Float32Array(n*5),canal:!!o.userData.canal,ids:g.index?.array||Uint32Array.from({length:n},(_,i)=>i),
    // Only the fabricated parts and performers need articulated normals.
    normal:a.normal&&(g.userData.coachwork||o.isSkinnedMesh)?new Float32Array(n*3):null,
    actor:!!o.isSkinnedMesh,col:o.material.vertexColors?a.color?.array:null,last:null};
   if(a.uv)for(let i=0;i<n;i++){mesh.coords[i*5+3]=a.uv.getX(i);mesh.coords[i*5+4]=a.uv.getY(i)}
   cache.set(o,mesh)
  }
  if(!o.isSkinnedMesh&&mesh.last?.equals(o.matrixWorld))return mesh;
  const matrices=o.isSkinnedMesh?o.skeleton.bones.map((b,i)=>o.matrixWorld.clone().multiply(o.bindMatrixInverse).multiply(b.matrixWorld).multiply(o.skeleton.boneInverses[i]).multiply(o.bindMatrix).elements):null;
  // Each segment in actors.js has a single unit weight.
  const joints=a.skinIndex?.array,arr=mesh.coords,ns=a.normal?.array,dst=mesh.normal;
  for(let i=0,j=0,k=0;i<n;i++,j+=3,k+=5){
   const m=matrices?matrices[joints[i*4]]:o.matrixWorld.elements,x=src[j],y=src[j+1],z=src[j+2];
   arr[k]=m[0]*x+m[4]*y+m[8]*z+m[12];arr[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13];arr[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
   if(dst){
     // The vehicle parts have baked shape scales. Their pivots and the
     // one-weight joints carry rotation and uniform scale only.
     const U=ns[j],F=ns[j+1],L=ns[j+2];
     dst[j]=m[0]*U+m[4]*F+m[8]*L;dst[j+1]=m[1]*U+m[5]*F+m[9]*L;dst[j+2]=m[2]*U+m[6]*F+m[10]*L
   }
  }
  mesh.last=o.matrixWorld.clone();return mesh
 }
 // Shear onto a horizontal plane along the sun. The depth is world height.
 function shadowPass(mesh){
  const a=mesh.coords,p=work(a.length/5*3),order=mesh.ids;
  for(let i=0,j=0;i<a.length;i+=5,j+=3){
   p[j]=(a[i]-sx*a[i+1]-midX)*span+dim*.5;
   p[j+1]=(a[i+2]-sz*a[i+1]-midZ)*span+dim*.5;p[j+2]=a[i+1]
  }
  for(let j=0;j<order.length;j+=3){
   const a=3*order[j],b=3*order[j+1],c=3*order[j+2];
   const x=p[a],y=p[a+1],u=p[b],v=p[b+1],l=p[c],m=p[c+1];
   if((x<0&&u<0&&l<0)||(x>=dim&&u>=dim&&l>=dim)||(y<0&&v<0&&m<0)||(y>=dim&&v>=dim&&m>=dim))continue;
   const det=(u-x)*(m-y)-(l-x)*(v-y);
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
 function triangle(a,p,i,j,k,mat,tx,col,index,mesh){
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
  const factor=((inside?.173:.218)+.106*ny+dot*sceneLight)*(1-metal*.64)+metal*(.052+rim*.37),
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
  const vv=reflections&&mesh?.normal&&(za+zb+zc)>.155&&Math.abs(det)>1.25?mesh.normal:null;
  detailGrad=heights;
  if(tx){
   const scale=mat.userData?.metres||1.5;
   const footprint=Math.max(.08,focal*scale*(za+zb+zc)*.333);
   while(tx.next&&tx.w>footprint*1.63){tx=tx.next;if(detailGrad)detailGrad=detailGrad.next}
  }
  for(let t=y0;t<=y1;t++){
   let s=(x0-x)*db-(t-y)*(l-x)/det,q=(x0-x)*dc+(t-y)*(u-x)/det;
   for(let h=x0;h<=x1;h++,s+=db,q+=dc){
    if(s<-.000001||q<-.000001||s+q>1.000001)continue;
    const idx=t*W+h,px=idx*4,wa=(1-s-q)*za,wb=s*zb,wc=q*zc,d=wa+wb+wc;
    if(d<=depth[idx]&&!route)continue;
    let tr=1,tg=1,tb=1,polish=rough,intact=metal;
    if(tx){
     let U=(wa*a[A+3]+wb*a[B+3]+wc*a[C+3])/d,Vv=(wa*a[A+4]+wb*a[B+4]+wc*a[C+4])/d;
     if(tx.flip)Vv=1-Vv;
     let tIdx=4*(((Vv-Math.floor(Vv))*tx.h|0)*tx.w+((U-Math.floor(U))*tx.w|0));
     const data=tx.data;
     tr=data[tIdx]/243;tg=data[tIdx+1]/243;tb=data[tIdx+2]/243;
     // Filter the local relief at the same footprint as the albedo.
     if(detailGrad&&tx.w===detailGrad.w&&d>.035){
       const a=detailGrad.data,h=a[tIdx],right=tIdx+4,down=tIdx+4*tx.w;
       const slope=(h-(a[right]??h))*.68+(h-(a[down]??h))*.78;
       // Preserve the bare-metal pattern and roughness of the matched
       // relief map. Patinated areas get a broad, weaker reflection.
       if(metal>.36&&mat.metalnessMap){
        intact*=.075+.925*a[tIdx+2]/255;
        polish=rough*(.30+.70*a[tIdx+1]/255);
       }
       const glint=metal>.43?(.75-a[tIdx+1]/255)*.36*dot*intact:0;
       const val=1+Math.max(-.255,Math.min(.24,slope*(metal>.42?.0016:.0028)))+glint;
       tr*=val;tg*=val;tb*=val
     }
    }
    let nnx=nx,nny=ny,nnz=nz,lit=dot;
    if(vv){
     // Perspective-correct shading keeps the rolled lip, seat and clothing
     // continuous across triangles while retaining deliberate hard bevels.
     let a0=wa*vv[ia]+wb*vv[ib]+wc*vv[ic],a1=wa*vv[ia+1]+wb*vv[ib+1]+wc*vv[ic+1],a2=wa*vv[ia+2]+wb*vv[ib+2]+wc*vv[ic+2];
     const s0=(a0*nx+a1*ny+a2*nz<0?-1:1)/Math.sqrt(1e-20+a0*a0+a1*a1+a2*a2);
     nnx=a0*s0;nny=a1*s0;nnz=a2*s0;
     const mv=view.elements,eye=Math.max(0,nnx*mv[2]+nny*mv[6]+nnz*mv[10]);
     const facing=sat(-.46*nnx+.67*nny+.58*nnz),sky=sat(nny*2*eye-mv[6]);
     lit=sat(nnx*sun.x+nny*sun.y+nnz*sun.z);
     const fill=inside?(.154+.38*facing):.048,flame=lit*Math.pow(sat(nnx*half.x+nny*half.y+nnz*half.z),9+56*(1-polish))*(.068+2.13*intact);
     const wax=mesh.actor?.0033:rough>.82?.004:.016;
     const gloss=(inside?1:.58)*wax*(.36+2.3*sky+3.2*Math.pow(1-eye,3));
     const strength=(.2+.125*nny+fill+lit*sceneLight*(mesh.actor?.77:1))*(1-intact*.64)+intact*(.075+sky*.45)+flame;
     const rr=wa/d,gg=wb/d,bb=wc/d;
     const rc=col?(rr*col[ia]+gg*col[ib]+bb*col[ic])*mat.color.r:r;
     const gc=col?(rr*col[ia+1]+gg*col[ib+1]+bb*col[ic+1])*mat.color.g:g;
     const bc=col?(rr*col[ia+2]+gg*col[ib+2]+bb*col[ic+2])*mat.color.b:b;
     R=lin(rc*strength+flame*.09+gloss+mat.emissive.r*mat.emissiveIntensity);
     G=lin(gc*strength*(.98-.08*lit)+flame*.075+gloss*.96+mat.emissive.g*mat.emissiveIntensity);
     Bb=lin(bc*strength*(1.02-.24*lit)+flame*.05+gloss*.91+mat.emissive.b*mat.emissiveIntensity)
    }
    rgba[px]=R*tr;rgba[px+1]=G*tg;rgba[px+2]=Bb*tb;
    depth[idx]=route?1e6:d;shade[idx]=lit;
    if(canal){
      // Mark this pixel only after passing the depth test. Boats and quays
      // in front of the canal must not be refracted along with the water.
      shade[idx]=-1;
      if(reflections){normals[px+3]=100;continue}
    }
    if(reflections){
      const strength=metal>.36?intact*(1.085-polish*.79):rough<.36?.14:0;
      normals[px+3]=strength*110;
      if(strength>0){
       const grain=(tr+tg+tb)*.333-.81;
       normals[px]=(nnx+grain*.035)*110;normals[px+1]=(nny-grain*.042)*110;normals[px+2]=nnz*110
      }
    }
   }
  }
 }
 function paint(mesh,mat){
  const a=mesh.coords,p=work(a.length/5*3),order=mesh.ids,tx=texture(mat.map);
  canal=mesh.canal;heights=reflections?texture(mat.bumpMap):null;
  project(a,p,a.length/5,near);
  for(let h=0;h<order.length;h+=3){
   const i=order[h],j=order[h+1],k=order[h+2];
   if(p[i*3+2]<near||p[j*3+2]<near||p[k*3+2]<near){
    if(p[i*3+2]>=near||p[j*3+2]>=near||p[k*3+2]>=near)clipped(a,p,i,j,k,mat,tx,mesh.col,i*3)
   }else{
    const x=p[i*3],y=p[i*3+1];
    if(x<0&&p[j*3]<0&&p[k*3]<0||x>=W&&p[j*3]>=W&&p[k*3]>=W||
       y<0&&p[j*3+1]<0&&p[k*3+1]<0||y>=H&&p[j*3+1]>=H&&p[k*3+1]>=H)continue;
    triangle(a,p,i,j,k,mat,tx,mesh.col,i*3,mesh)
   }
  }
 }
 // Trace reflected view rays through the current camera depth buffer. Save the
 // unlit source before reading any hits so results never depend on scan order.
 function reflect(camera,light){
   const e=camera.matrixWorld.elements,day=light!=='dusk';
   basePixels.set(rgba);
   const levels=fine?14:9;
   for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
     const k=i*4,z=depth[i],s=normals[k+3]/110,water=shade[i]===-1;
     if(!z||s<.05||z<(water?.006:.019)||z>1e4)continue;
     const u=(x-W*.5)/focal,v=(H*.5-y)/focal;
     let nx=normals[k]/110,ny=normals[k+1]/110,nz=normals[k+2]/110;
     if(water){
       const X=e[12]+(e[0]*u+e[4]*v-e[8])/z,Z=e[14]+(e[2]*u+e[6]*v-e[10])/z;
       nx=.026*(field(X*.73+clock*.27,Z*1.93)-.5);
       nz=.038*(field(X*1.4,Z*2.33-clock*.48)-.5);
       ny=1
     }
     const a=e[0]*nx+e[1]*ny+e[2]*nz,b=e[4]*nx+e[5]*ny+e[6]*nz,c=e[8]*nx+e[9]*ny+e[10]*nz;
     const weight=1/Math.sqrt(u*u+v*v+1);
     const dot=Math.min(1,Math.max(0,(c-u*a-v*b)*weight)),d=1/z;
     const rx=u*weight+2*a*dot,ry=v*weight+2*b*dot,rz=-weight+2*c*dot,
       worldUp=rx*e[1]+ry*e[5]+rz*e[9],glance=Math.pow(1-dot,4);
     let hit=-1,dist=.016*d,edge=0;
     for(let q=0;q<(water?15:levels);q++,dist*=1.54){
       const Z=d-dist*rz;
       if(Z<.08)break;
       const X=W*.5+(u*d+rx*dist)*focal/Z,Y=H*.5-(v*d+ry*dist)*focal/Z;
       if(X<2||Y<2||X>=W-2||Y>=H-2)break;
       if(Math.abs(X-x)+Math.abs(Y-y)<3)continue;
       const j=(Y|0)*W+(X|0),delta=Z-1/depth[j];
       if(water&&delta>=0&&shade[j]!==-1){
         // Logarithmic steps give a broad bracket. Resolve the exact depth
         // crossing so the stair steps never make stripes across the canal.
         let left=q===0?0:dist/1.54,right=dist,best=j,error=delta;
         for(let s=0;s<6;s++){
           const m=(left+right)*.5,Q=d-m*rz;
           const xx=Math.floor(W*.5+(u*d+rx*m)*focal/Q),yy=Math.floor(H*.5-(v*d+ry*m)*focal/Q);
           const n=yy*W+xx;
           if(depth[n]*Q>=1&&shade[n]!==-1){right=m;best=n;error=Q-1/depth[n]}
           else left=m
         }
         if(error<.039*d+right*.05){
           hit=best*4;edge=Math.min(1,Math.min(X,Y,W-X,H-Y)/19);break
         }
       }else if(!water&&delta>=0&&delta<.013*d+dist*.24){
         hit=j*4;edge=Math.min(1,Math.min(X,Y,W-X,H-Y)/36);break
       }
     }
     const sky=sat((worldUp+.07)*4.2),horizon=Math.max(0,1-4*Math.abs(worldUp));
     const blend=water?.36+.51*glance:Math.min(.64,(s*.59+.21*glance)*sat((z-.019)*26));
     for(let j=0;j<3;j++){
       let env=(j===0?60:j===1?51:47)+(j===0?99:j===1?138:161)*sky+72*horizon;
       if(!day)env*=j===0?1.19:j===1?.76:.63;
       if(hit>=0){
         let h=hit+j;
         const scene=(basePixels[h]*4+basePixels[h-4]+basePixels[h+4]+basePixels[h-W*4]+basePixels[h+W*4])*.125;
         env+=(scene-env)*edge*.88
       }
       const base=rgba[k+j];
       if(water){
         const deep=j===0?14:j===1?57:62;
         const spark=day?Math.max(0,(nx*sun.x+ny*sun.y+nz*sun.z))*sat((worldUp-.61)*3):0;
         rgba[k+j]=deep*(1-blend)+env*blend+spark*(j===2?6:11)
       }else{
         // Rough ferrous alloys see broad cool skylight, while exposed brass
         // retains its own albedo in the reflected colour.
         const glint=env*blend*(.37+.5*sat(base/137)+.35*glance);
         rgba[k+j]=base*(1-blend*.62)+glint
       }
     }
   }
 }
 // Integrate sun visibility through a low-resolution 3D grid reconstructed
 // from the same slanted shadow map. Bilinear upsampling limits stepping.
 function shafts(camera,light){
   const e=camera.matrixWorld.elements,nx=Math.ceil(W/5)+1,ny=Math.ceil(H/5)+1,
    grid=new Float32Array(nx*ny),steps=fine?23:13;
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=Math.min(W-1,i*5),y=Math.min(H-1,j*5),d=Math.min(87,1/depth[y*W+x]);
    if(d<5||!depth[y*W+x])continue;
    const u=(x-W*.5)/focal,v=(H*.5-y)/focal,
      rx=e[0]*u+e[4]*v-e[8],ry=e[1]*u+e[5]*v-e[9],rz=e[2]*u+e[6]*v-e[10];
    let lit=0,shadowed=0;
    for(let q=0;q<steps;q++){
      const t=d*(q+.5)/steps,h=e[13]+ry*t;
      let X=((e[12]+rx*t-sx*h-midX)*span+dim*.5)|0,Y=((e[14]+rz*t-sz*h-midZ)*span+dim*.5)|0;
      if(X<0||Y<0||X>=dim||Y>=dim)continue;
      if(shadow[Y*dim+X]>h+.12)shadowed++;else lit++
    }
    const angle=sat((sun.x*rx+sun.y*ry+sun.z*rz)/Math.sqrt(1+u*u+v*v));
    grid[j*nx+i]=d/steps*(lit-.09*shadowed)*(inside?(.98+2.13*angle**2):(.165+.74*angle**3))*(light==='soft'?.3:1)
   }
   for(let y=0,k=0;y<H;y++){
    const yy=(y/5)|0,b=y*.2-yy;
    for(let x=0;x<W;x++,k++){
     if(!depth[k])continue;
     const xx=x/5|0,a=x*.2-xx,i=xx+yy*nx;
     const g=(1-.86*sat((1/depth[k]-45)*.009))*(((1-a)*grid[i]+a*grid[i+1])*(1-b)+((1-a)*grid[i+nx]+a*grid[i+nx+1])*b);
     rgba[4*k]+=g;rgba[4*k+1]+=.85*g;rgba[4*k+2]+=.56*g
    }
   }
 }
 // Roll the top end into the display instead of clipping channels at
 // different rates on a lit face, white glaze or a nearby brass rim.
 function shoulder(x){
   if(x<=188)return x;
   const a=x-188;
   return 188+a/Math.sqrt(1+a*a/4489)
 }
 function compose(camera,light,map){
  const e=camera.matrixWorld.elements,ox=e[12],oy=e[13],oz=e[14],dusk=light==='dusk',soft=light==='soft';
  const fog=map?.0007:dusk?.00555:soft?.00595:inside?.0061:.00464;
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
      const turbulence=.068*(field(X*12.7,Y*12.7)-.5)+.038*(field(X*27.4,Y*27.4)-.5);
      let clouds=sat((base+turbulence-.463)*5.55)*sat(h*2.3);
      const dim=sat((base-.601)*4.7),lit=251-76*dim;
      const edge=29*sat(1-Math.abs(base-.527)*18)*clouds;
      rgba[i]*=.90;rgba[i+1]*=.944;rgba[i+2]*=.889;rgba[i]+=edge;rgba[i+1]+=edge*.94;rgba[i+2]+=edge*.8;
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
       sh=(soft?.23:inside?.687:.598)*Math.min(1,shade[idx]*2.45)*lit*.125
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
    const f=1-Math.exp(-d*d*fog*fog-d*(map?.0001:inside?.0023:.00181));
    const X=ox+rx*d,Z=oz+rz*d;
    // Warmer raking light outside, blue-black in shadow. Vegetation-free
    // courtyards need stronger value separation than the high streets.
    const hall=X>-92&&X< -58&&Z> -14&&Z<43&&worldY<18;
    const bounce=hall?sat((3.4-worldY)*.48)*sat((Z+14)*.4)*sat((43-Z)*.4):0;
    const AO=1-Math.min(.535,occ*1.18);
    const w=(1-sh*(1-.231*bounce*sat((8-d)/4)))*(1-f)*AO*(map?1:(1.07-.151*(u*u+v*v)))*(hall?.91+.176*bounce:1);
    const lift=sh*8.3+2.45+bounce*1.76,luma=.25*rgba[i]+.63*rgba[i+1]+.12*rgba[i+2];
    const haze=map?0:sat((d-28)/133),desat=.10+.39*haze;
    const sea=shade[idx]===-1;
    const mist=sea?f*.84:f;
    rgba[i]=shoulder(lift+(rgba[i]*(1-desat)+desat*luma)*w*(dusk?1.07:1.05)+mist*(dusk?212:221-45*haze));
    rgba[i+1]=shoulder(lift*1.41+(rgba[i+1]*(1-desat)+desat*luma)*w*(dusk?.79:1.006)+mist*(dusk?149:216-13*haze));
    rgba[i+2]=shoulder(lift*2.12+(rgba[i+2]*(1-desat)+desat*luma)*w*(dusk?.65:.95)+mist*(dusk?123:202+22*haze));
   }
  }
 }
 // A thin-lens approximation in image space. CoC follows the reciprocal
 // of depth. Reject taps that cross into a focused foreground silhouette.
 // Reuse the reflection source so this pass adds no full-frame allocation.
 function lens(camera,target){
   const point=camera.userData.focus05||target;
   const e=camera.matrixWorld.elements;
   const distance=(e[12]-point.x)*e[8]+(e[13]-point.y)*e[9]+(e[14]-point.z)*e[10];
   if(!(distance>.14&&distance<14))return;
   const inv=1/distance,stop=sat((14-distance)/5),zone=.108*inv;
   const limit=(fine?5.4:4.3)*stop;
   if(limit<.95)return;
   const gain=focal*.021*stop;
   basePixels.set(rgba);
   for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
     const k=j*W+i,z=depth[k];
     const blur=Math.min(limit,(Math.abs(z-inv)-zone)*gain);
     if(blur<.71)continue;
     const r=Math.min(6,Math.round(blur)),sz=r*W;
     if(i<r||i>=W-r||j<r||j>=H-r)continue;
     const idx=k*4,half=Math.max(1,Math.round(r*.53)),hr=half*W;
     let R=basePixels[idx]*2,G=basePixels[idx+1]*2,B=basePixels[idx+2]*2,S=2;
     for(let q=0;q<12;q++){
       const shift=q===0?r:q===1?-r:q===2?sz:q===3?-sz:q===4?half+hr:q===5?half-hr:q===6?hr-half:q===7?-half-hr:q===8?half:q===9?-half:q===10?hr:-hr;
       const ii=k+shift,nz=depth[ii];
       if(nz>z+inv*.083||Math.abs(nz-inv)<zone*.9)continue;
       const w=nz+.09*inv<z?.3:1;
       S+=w;R+=w*basePixels[4*ii];G+=w*basePixels[4*ii+1];B+=w*basePixels[4*ii+2]
     }
     const a=sat((blur-.71)*1.28);
     rgba[idx]+=(R/S-rgba[idx])*a;rgba[idx+1]+=(G/S-rgba[idx+1])*a;rgba[idx+2]+=(B/S-rgba[idx+2])*a
   }
 }
 function render(scene,camera,target,light,moving,fast,map){
  clock=camera.userData.clock05||0;
  const aspect=camera.aspect,area=moving?157000:fast?695000:1340000;
  let width=Math.ceil(Math.sqrt(area*aspect)),height=Math.ceil(width/aspect);
  if(width!==W||height!==H){
   surface.width=W=width;surface.height=H=height;
   pixels=ctx.createImageData(W,H);rgba=pixels.data;depth=new Float32Array(W*H);shade=new Float32Array(W*H)
  }
  fine=!fast;reflections=!moving&&!map;
  if(reflections&&normals?.length!==rgba.length){normals=new Int8Array(rgba.length);basePixels=new Uint8ClampedArray(rgba.length)}
  depth.fill(0);camera.updateMatrixWorld();scene.updateMatrixWorld();
  view.copy(camera.matrixWorldInverse);frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,view));
  near=camera.near;focal=.5*H*camera.projectionMatrix.elements[5];
  inside=camera.position.x>-94&&camera.position.x< -56&&camera.position.z> -17&&camera.position.z<44&&camera.position.y<17;
  sun.set(...(light==='dusk'?[-90,39,46]:[68,64,-74])).normalize();
  sceneLight=light==='soft'?.81:1.97;camera.getWorldDirection(half).negate().add(sun).normalize();
  let size=moving?448:fast?1280:1900;
  if(dim!==size){dim=size;shadow=new Float32Array(dim*dim)}
  shadow.fill(-1e5);sx=sun.x/sun.y;sz=sun.z/sun.y;
  origin.copy(target);
  const dist=camera.position.distanceTo(origin);span=dim/Math.max(14,dist*2.83);
  midX=origin.x-sx*origin.y;midZ=origin.z-sz*origin.y;
  const solid=[],lines=[],smoke=[];let waterSheet;
  scene.traverseVisible(o=>{
   if(o.isSprite){if(frustum.intersectsSprite(o))smoke.push(o);return}
   if(!o.isMesh||!o.material.visible||o.material.isShaderMaterial||o.material.opacity<.5)return;
   const shown=frustum.intersectsObject(o);
   if(!shown&&(!o.castShadow||moving))return;
   const b=o.geometry.boundingSphere;
   let lit=o.castShadow;
   if(lit&&b&&!o.isSkinnedMesh){
    const c=b.center.clone().applyMatrix4(o.matrixWorld),r=b.radius*o.matrixWorld.getMaxScaleOnAxis()*Math.sqrt(1+Math.max(sx*sx,sz*sz))+dim*.5/span;
    lit=Math.abs(c.x-sx*c.y-midX)<r&&Math.abs(c.z-sz*c.y-midZ)<r
   }
   if(!lit&&!shown)return;
   const mesh=setup(o);
   if(lit)shadowPass(mesh);
   if(mesh.canal&&shown)waterSheet=[mesh,o.material];
   else if(shown)(o.material.depthTest===false?lines:solid).push([mesh,o.material])
  });
  for(const [m,t] of solid)paint(m,t);
  if(waterSheet)paint(...waterSheet);
  for(const [m,t] of lines)paint(m,t);
  if(reflections)reflect(camera,light);
  compose(camera,light,map);
  if(reflections)shafts(camera,light);
  if(!map)for(const s of smoke){
   const p=s.position.clone().applyMatrix4(view);if(p.z>=-near)continue;
   const z=-focal/p.z,x=W*.5+p.x*z,y=H*.5-p.y*z,r=s.scale.x*z*.5;
   if(r<.8||x+r<0||y+r<0||x-r>=W||y-r>=H)continue;
   const meta=s.userData.vapour,ph=meta?.seed||0,count=moving?2:fast?4:7;
   for(let v=Math.max(0,y-r|0);v<=Math.min(H-1,y+r);v++)for(let u=Math.max(0,x-r|0);u<=Math.min(W-1,x+r);u++){
    const i=v*W+u,a=1-((u-x)**2+(v-y)**2)/(r*r);
    if(a<=0)continue;
    const dx=(u-x)/r,dy=(v-y)/r,half=Math.sqrt(a),
      cut=depth[i]?Math.min(half,(1/depth[i]+p.z)*2/s.scale.x):half;
    if(cut<=-half)continue;
    const delta=(cut+half)/count;
    let density=0;
    for(let j=0;j<count;j++){
     const dz=(j+.5)*delta-half;
     const w=field(dx*1.8+dz*.9+ph,dy*1.8-dz*.85+ph);
     const fine=field(dx*5.2+dz*3.2-ph,dy*5.2+dz*2.7+ph);
     density+=Math.max(0,(w*.63+fine*.37-.25)*2)*(a-dz*dz)
    }
    const opacity=(1-Math.exp(-delta*density*s.material.opacity*(meta?.pipe?1.26:1.25)))*Math.min(1,-p.z/2);
    const sunlit=light==='dusk'?217:229+25*field(dx*3+ph,dy*3-ph);
    for(let c=0;c<3;c++)rgba[4*i+c]+=(sunlit+(1-c)*(light==='dusk'?34:7)-dy*22-rgba[4*i+c])*opacity
   }
  }
  if(reflections&&camera.userData.dof05!==false)lens(camera,target);
  ctx.putImageData(pixels,0,0)
 }
 return {render,surface}
}
