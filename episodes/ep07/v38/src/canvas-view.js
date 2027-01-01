// Reduced-material, depth-tested director view for browsers without a WebGL
// context. Uses the live Three meshes, including the two in-room cameras.
window.EP07CanvasView=function(T){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('无法建立二维绘图环境');
 const size=new T.Vector2(),buffers=new WeakMap();
 const info={render:{calls:0,triangles:0}},pv=new T.Matrix4(),mvp=new T.Matrix4(),world=new T.Matrix4(),instance=new T.Matrix4();
 const sphere=new T.Sphere(),clip=new T.Frustum(),col=new T.Color();
 let target=null,ratio=1,xyz=new Float32Array(4096);
 let moving=false;
 function resize(){
  const r=Math.min(1,(moving?570:880)/Math.max(1,size.x),(moving?360:560)/Math.max(1,size.y));
  canvas.width=Math.max(2,Math.round(size.x*r));canvas.height=Math.max(2,Math.round(size.y*r));
 }
 function surface(key,w,h){
  let b=buffers.get(key);
  if(!b||b.w!==w||b.h!==h){
   const image=ctx.createImageData(w,h);
   b={w,h,image,pixels:new Uint32Array(image.data.buffer),depth:new Float32Array(w*h)};
   buffers.set(key,b);
  }
  return b;
 }
 function pack(r,g,b){return 0xff000000|(Math.min(255,b)<<16)|(Math.min(255,g)<<8)|Math.min(255,r)}
 function render(scene,camera,opaqueWater=false,motion=false){
  if(!target&&motion!==moving){moving=motion;resize()}
  const dst=target?surface(target.texture,192,96):surface(canvas,canvas.width,canvas.height);
  const {w,h,depth,pixels}=dst;
  info.render.calls=0;info.render.triangles=0;depth.fill(0);
  scene.updateMatrixWorld();camera.updateMatrixWorld(true);
  pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);clip.setFromProjectionMatrix(pv);
  const eye=camera.position,rot=camera.matrixWorld.elements,fy=camera.projectionMatrix.elements[5],fx=camera.projectionMatrix.elements[0];
  const side=eye.y<0?-1:1;
  // The isolated mechanical section has no sea or horizon. Respect its
  // dedicated camera layer and the director's actual background colour.
  const section=!target&&camera.layers.mask===(1<<17)&&scene.background?.isColor;
  const occludes=!section&&!target&&opaqueWater&&Math.abs(eye.y)>camera.near;
  // Ray parameter is view-space Z distance. Intersect the actual Y=0 sea,
  // disabling its depth mask when the crossing membrane is transparent.
  const invHeight=occludes?-1/eye.y:0;
  if(section)pixels.fill(0xff000000|((scene.background.getHex()&255)<<16)|(scene.background.getHex()&0xff00)|(scene.background.getHex()>>>16));
  else for(let y=0;y<h;y++){
   const base=rot[5]*(1-2*y/h)/fy-rot[9];
   for(let x=0;x<w;x++){
    const ray=base+rot[1]*(2*x/w-1)/fx,sea=ray*side<0;
    if(occludes&&sea)depth[y*w+x]=ray*invHeight;
    const k=Math.min(1,Math.abs(ray)*2.8);
    const ripple=sea?Math.sin(23*y/(k+.06)+2*Math.sin(x*.03+y*.1))*3:0;
    pixels[y*w+x]=sea?pack(145-96*k+ripple,179-73*k+ripple,188-68*k+ripple):pack(221-70*k,230-39*k,229-16*k);
   }
  }
  function mesh(o,matrix){
   const g=o.geometry,p=g.attributes.position,mc=Array.isArray(o.material)?o.material[0]:o.material;
   if(!mc||!mc.visible||mc.opacity<.48||mc.isShaderMaterial||!p||p.itemSize!==3||p.isInterleavedBufferAttribute)return;
   if(!g.boundingSphere)g.computeBoundingSphere();
   sphere.copy(g.boundingSphere).applyMatrix4(matrix);
   if(occludes&&side*sphere.center.y < -sphere.radius)return;
   const radius=sphere.radius,d=sphere.center.distanceTo(eye);
   if(d-radius>550||!clip.intersectsSphere(sphere)||(d>3&&radius*fy*h<d*(motion?1.62:1.25)))return;
   const n=p.count,a=p.array,idx=g.index?.array,count=idx?idx.length:n;
   if(xyz.length<n*3)xyz=new Float32Array(n*3);
   const v=xyz,q=mvp.multiplyMatrices(pv,matrix).elements;
   for(let j=0;j<n*3;j+=3){
    const X=a[j],Y=a[j+1],Z=a[j+2],D=q[3]*X+q[7]*Y+q[11]*Z+q[15];
    const inv=D>camera.near?1/D:0;
    v[j]=w*.5*(1+(q[0]*X+q[4]*Y+q[8]*Z+q[12])*inv);
    v[j+1]=h*.5*(1-(q[1]*X+q[5]*Y+q[9]*Z+q[13])*inv);v[j+2]=inv;
   }
   const bed=g.attributes.scanBedColor;
   const vc=bed||(mc.vertexColors&&g.attributes.color),uv=g.attributes.uv?.array,tex=uv&&mc.map&&buffers.get(mc.map);
   col.copy(mc.color||{r:.4,g:.45,b:.45});
   if(Number.isInteger(mc.userData?.ep07PreviewColor))col.setHex(mc.userData.ep07PreviewColor);
   else if(bed)col.setRGB(.93,.95,.96);
   else if(mc.userData?.ep07Scan||o.name.startsWith('Poly Haven CC0 '))col.setHex(0x77756a);
   // The standard hull map carries the paint. Preserve the blue boat in the flat pass.
   if(mc.name==='marine epoxy service shaft paint')col.setHex(0x68787c);
   else if(mc.name==='EP07 deep blue-gray hull plates')col.setHex(0x335a70);
   else if(mc.name==='EP07 dark saline waterline')col.setHex(0x283d4b);
   else if(mc.name==='EP07 weathered blue-gray upper sheer')col.setHex(0x557784);
   if(o.isInstancedMesh&&o.instanceColor)col.multiply(instanceTint);
   if(mc.emissive&&mc.emissiveIntensity)col.add(mc.emissive);
   const red=col.r,green=col.g,blue=col.b;
   const M=matrix.elements,L=.45*M[0]+.8*M[1]*side+.37*M[2],U=.45*M[4]+.8*M[5]*side+.37*M[6],F=.45*M[8]+.8*M[9]*side+.37*M[10];
   const norm=1/(Math.sqrt(L*L+U*U+F*F)||1);
   info.render.calls++;
   const end=Math.min(count,g.drawRange.start+g.drawRange.count);
   for(let j=g.drawRange.start;j+2<end;j+=3){
    const A=idx?idx[j]:j,B=idx?idx[j+1]:j+1,C=idx?idx[j+2]:j+2;
    const i=3*A,k=3*B,l=3*C,iz=v[i+2],kz=v[k+2],lz=v[l+2];
    if(bed&&g.attributes.scanFade&&(g.attributes.scanFade.getX(A)+g.attributes.scanFade.getX(B)+g.attributes.scanFade.getX(C))<.18)continue;
    if(iz&&kz&&lz){
     raster(A,B,C,i,k,l,v[i],v[i+1],iz,v[k],v[k+1],kz,v[l],v[l+1],lz,false);
    }else if(iz||kz||lz){
     const pts=[],near=camera.near;
     for(const j of [i,k,l]){
      const X=a[j],Y=a[j+1],Z=a[j+2];
      pts.push([q[0]*X+q[4]*Y+q[8]*Z+q[12],q[1]*X+q[5]*Y+q[9]*Z+q[13],q[3]*X+q[7]*Y+q[11]*Z+q[15]]);
     }
     const poly=[];let prev=pts[2];
     for(const p of pts){
      if((prev[2]>near)!==(p[2]>near)){
       const t=(near-prev[2])/(p[2]-prev[2]);
       poly.push([prev[0]+(p[0]-prev[0])*t,prev[1]+(p[1]-prev[1])*t,near]);
      }
      if(p[2]>near)poly.push(p);
      prev=p;
     }
     for(const p of poly){p[2]=1/p[2];p[0]=w*.5*(1+p[0]*p[2]);p[1]=h*.5*(1-p[1]*p[2])}
     for(let m=2;m<poly.length;m++)raster(A,B,C,i,k,l,...poly[0],...poly[m-1],...poly[m],true);
    }
   }
   function raster(A,B,C,i,k,l,x,y,iz,x1,y1,kz,x2,y2,lz,cut){
    const ax=x1-x,ay=y1-y,bx=x2-x,by=y2-y,det=ax*by-ay*bx;
    if(Math.abs(det)<.22)return;
    const left=Math.max(0,Math.floor(Math.min(x,x1,x2))),right=Math.min(w-1,Math.floor(Math.max(x,x1,x2)));
    const top=Math.max(0,Math.floor(Math.min(y,y1,y2))),bottom=Math.min(h-1,Math.floor(Math.max(y,y1,y2)));
    if(left>right||top>bottom)return;
    if(left===right&&(.5+left<Math.min(x,x1,x2)||.5+left>Math.max(x,x1,x2)))return;
    if(top===bottom&&(.5+top<Math.min(y,y1,y2)||.5+top>Math.max(y,y1,y2)))return;
    const u=a[k]-a[i],s=a[k+1]-a[i+1],t=a[k+2]-a[i+2],u2=a[l]-a[i],s2=a[l+1]-a[i+1],t2=a[l+2]-a[i+2];
    const nx=s*t2-t*s2,ny=t*u2-u*t2,nz=u*s2-s*u2;
    const lit=.68+.48*Math.abs((nx*L+ny*U+nz*F)*norm)/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    const z=lit*248;
    const tint=pack(z*Math.sqrt(red*(vc?vc.getX(A):1)),z*Math.sqrt(green*(vc?vc.getY(A):1)),z*Math.sqrt(blue*(vc?vc.getZ(A):1)));
    const inv=1/det;
    info.render.triangles++;
    // Clipped hull and cabin triangles can have a screen-sized rectangle
    // but cover only a few columns. Intersect each scanline with its edges
    // before depth testing. Keep a conservative margin for shared edges.
    const narrow=right-left>10,dx1=by*inv,dx2=-ay*inv,dx3=-dx1-dx2;
    for(let yy=top;yy<=bottom;yy++){
     let di=((left+.5-x)*by-(yy+.5-y)*bx)*inv,dj=((yy+.5-y)*ax-(left+.5-x)*ay)*inv;
     let lo=left,hi=right;
     if(narrow){
      let start=0,stop=right-left;
      if(dx1>0)start=Math.max(start,-di/dx1);else if(dx1<0)stop=Math.min(stop,-di/dx1);else if(di<0)continue;
      if(dx2>0)start=Math.max(start,-dj/dx2);else if(dx2<0)stop=Math.min(stop,-dj/dx2);else if(dj<0)continue;
      const dk=1-di-dj;
      if(dx3>0)start=Math.max(start,-dk/dx3);else if(dx3<0)stop=Math.min(stop,-dk/dx3);else if(dk<0)continue;
      if(start>stop+1e-6)continue;
      const offset=Math.max(0,Math.floor(start)-1);
      lo+=offset;hi=Math.min(right,left+Math.ceil(stop)+1);di+=dx1*offset;dj+=dx2*offset;
     }
     for(let xx=lo;xx<=hi;xx++,di+=dx1,dj+=dx2){
      const dk=1-di-dj;if(di<0||dj<0||dk<0)continue;
      const depthAt=dk*iz+di*kz+dj*lz,offset=yy*w+xx;
      if(depthAt<=depth[offset])continue;
      depth[offset]=depthAt;
      if(tex&&!cut){
       const tx=(uv[2*A]*dk*iz+uv[2*B]*di*kz+uv[2*C]*dj*lz)/depthAt;
       const ty=(uv[2*A+1]*dk*iz+uv[2*B+1]*di*kz+uv[2*C+1]*dj*lz)/depthAt;
       pixels[offset]=tex.pixels[Math.floor((1-ty)*(tex.h-1))*tex.w+Math.floor(tx*(tex.w-1))];
      }else pixels[offset]=tint;
     }
    }
   }
  }
  let path=null;scene.traverseVisible(o=>{
   if(o.isLine&&o.userData.path38)path=o;
   if(!o.isMesh||!o.layers.test(camera.layers))return;
   if(o.isInstancedMesh){
    if(!clip.intersectsObject(o))return;
    for(let j=0;j<o.count;j++){
     o.getMatrixAt(j,instance);if(o.instanceColor)o.getColorAt(j,instanceTint);
     mesh(o,world.multiplyMatrices(o.matrixWorld,instance));
    }
   }else mesh(o,o.matrixWorld);
  });
  if(path&&!target){
   const p=path.geometry.attributes.position,point=new T.Vector3();
   let a=null,dist=0;
   for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i).applyMatrix4(path.matrixWorld);
    const z=-point.applyMatrix4(camera.matrixWorldInverse).z;
    const b={x:w*.5*(1+fx*point.x/z),y:h*.5*(1-fy*point.y/z),d:1/z};
    if(a&&b.d>0&&a.d>0){
     const n=Math.min(w*2,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));
     for(let k=0;k<n;k++,dist++){
      if(dist%14>8)continue;
      const f=k/n,x=Math.round(a.x+f*(b.x-a.x)),y=Math.round(a.y+f*(b.y-a.y)),at=x+y*w;
      if(x<0||x>=w||y<0||y>=h-1||depth[at]>a.d+(b.d-a.d)*f+.002)continue;
      pixels[at]=pixels[at+w]=pack(255,213,103);
     }
    }
    a=b;
   }
  }
  // Shallow-water extinction is evaluated along the actual eye ray.
  // Compact depth contacts are limited to near, indoor geometry on stills.
  const wet=camera.userData.entryDepth51||0,room=camera.userData.room51;
  const indoor=!motion&&(room?.closed||0);
  if(!target&&!section&&(wet||indoor)){
   for(let i=0;i<w*h;i++){
    const z=depth[i],c=pixels[i];
    if(!wet&&z<.135)continue;
    const y=Math.floor(i/w),x=i-y*w;
    let r=c&255,g=(c>>8)&255,b=(c>>16)&255;
    if(indoor&&z>.135){
     // Small depth steps ground the fittings. Ignore silhouettes against
     // glass or open water, as they have no nearby receiving surface.
     let a=0;
     if(x>5&&x<w-6&&y>5&&y<h-6){
      for(let j=0;j<8;j++){
       const offset=j===0?3:j===1?-3:j===2?3*w:j===3?-3*w:j===4?5*w+5:j===5?-5*w-5:j===6?5*w-5:5-5*w;
       const d=(depth[i+offset]-z)/(z*z);
       if(d>.008&&d<.41)a+=Math.min(1,d*28)*(1-d/.41);
      }
     }
     const near=Math.min(1,(z-.135)*6)*indoor;
     const light=near*(.13+.13*(1-y/h)-.086*a);
     r*=1+light+.045*near;g*=1+light+.018*near;b*=1+light;
    }
    if(wet){
     const d=z>0?1/z:48, trans=1/(1+.039*d*d*wet*wet);
     const sky=(1-y/h)*wet;
     r=r*trans+(53+23*sky)*(1-trans);g=g*trans+(97+57*sky)*(1-trans);b=b*trans+(112+60*sky)*(1-trans);
    }
    pixels[i]=pack(r,g,b);
   }
  }
  if(!target)ctx.putImageData(dst.image,0,0);
 }
 const instanceTint=new T.Color();
 return {domElement:canvas,isSoftware38:true,info,render,shadowMap:{},capabilities:{getMaxAnisotropy:()=>1},
  getContext:()=>ctx,setPixelRatio:r=>{ratio=r},getPixelRatio:()=>ratio,
  setSize:(x,y)=>{size.set(x,y);resize()},getSize:v=>v.copy(size),getDrawingBufferSize:v=>v.set(canvas.width,canvas.height),
  setRenderTarget:q=>{target=q},getRenderTarget:()=>target,clear(){},setClearColor(){}};
};
