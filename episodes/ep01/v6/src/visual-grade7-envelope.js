/* Reference-led architecture material candidate. East woven wall, formed
 * concrete and continuous parquet are the physical room envelope; no stage
 * props, lights, actor/cat mesh or positions are changed. Grade5 and Grade6
 * remain independent. All artwork below is original mathematical PBR or a
 * small calibration of already licensed scene maps. No reference image pixels.
 */
(function(root){
'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const hash=(i,j,s=0)=>{let x=Math.imul(i+421,374761393)^Math.imul(j+179,668265263)^Math.imul(s+71,1274126177);x=Math.imul(x^(x>>>13),1274126177);return ((x^(x>>>16))>>>0)/4294967295;};
const mod=(x,n)=>((x%n)+n)%n;
function can(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function ct(T,c,col){let t=new T.CanvasTexture(c);t.colorSpace=col?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;return t;}
function originalWeave(T,seed){
 const N=512,nx=45,ny=54,span=[.48,.432],height=new Float32Array(N*N);
 const C=can(N,N),R=can(N,N),D=can(N,N),c=C.getContext('2d'),r=R.getContext('2d'),d=D.getContext('2d'),ci=c.createImageData(N,N),ri=r.createImageData(N,N),di=d.createImageData(N,N);
 const h=(x,y,s=0)=>hash(x,y,s+seed);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i0=y*N+x,q=i0*4,u=x/N,v=y/N;
  // Bent natural warp strips on approximately 10.7mm pitch and finer
  // 8mm weft: irregular strand width but no impossible random crossing.
  const U=u*nx+.145*Math.sin(v*2*Math.PI*3+seed)+.075*Math.sin(v*2*Math.PI*9+u*2*Math.PI*4);
  const V=v*ny+.10*Math.sin(u*2*Math.PI*4+seed)+.06*Math.sin(u*2*Math.PI*11+v*2*Math.PI*6);
  const ix=mod(Math.floor(U),nx),iy=mod(Math.floor(V),ny),fx=U-Math.floor(U)-.5,fy=V-Math.floor(V)-.5;
  const wx=.39+.06*h(ix,2),wy=.34+.085*h(3,iy),onV=Math.abs(fx)<wx,onH=Math.abs(fy)<wy;
  const vertical=onV&&(!onH||((ix+iy)%3!==2));
  const horizontal=onH&&!vertical;
  if(!vertical&&!horizontal){
   let light=37+10*h(ix,iy,2);ci.data[q]=light;ci.data[q+1]=light*.68;ci.data[q+2]=light*.45;
   height[i0]=0;ri.data[q]=ri.data[q+1]=ri.data[q+2]=248;
  }else{
   const f=vertical?fx:fy,width=vertical?wx:wy,along=vertical?V:U,idx=vertical?ix:iy;
   const roll=Math.sqrt(clamp(1-(f/width)*(f/width)));
   // Raised upper strip arches across the underlying one, with real
   // flattened bast fibrils following the long axis of the plant strip.
   const fiber=.63*Math.sin(f*84+idx*.81+.15*Math.sin(along*1.9))+.23*Math.sin(f*149+idx*.49);
   const cross=onV&&onH?1:.60;
   height[i0]=(.00019+.00082*roll)*cross+.000075*fiber;
   const variation=(h(idx,vertical?17:32)-.5)*.43+(h(ix,iy,4)-.5)*.16;
   const bundle=.13*Math.sin(u*2*Math.PI*5+v*2*Math.PI*2+.4*Math.sin(v*2*Math.PI*5));
   const val=1+variation+bundle+.115*fiber-.075*(1-roll);
   const base=vertical?[157,107,69]:[129,84,49];
   ci.data[q]=base[0]*val;ci.data[q+1]=base[1]*val;ci.data[q+2]=base[2]*val;
   ri.data[q]=ri.data[q+1]=ri.data[q+2]=clamp(202+28*(1-roll)+12*h(ix,iy,9)+8*fiber,182,248);
  }
  ci.data[q+3]=ri.data[q+3]=255;
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const q=(y*N+x)*4,dx=(height[y*N+(x+1)%N]-height[y*N+mod(x-1,N)])/(2*span[0]/N),dy=(height[((y+1)%N)*N+x]-height[mod(y-1,N)*N+x])/(2*span[1]/N),l=Math.hypot(dx,dy,1);
  di.data[q]=127.5*(1-dx/l);di.data[q+1]=127.5*(1+dy/l);di.data[q+2]=127.5*(1+1/l);di.data[q+3]=255;
 }
 c.putImageData(ci,0,0);r.putImageData(ri,0,0);d.putImageData(di,0,0);
 return{color:ct(T,C,true),normal:ct(T,D,false),rough:ct(T,R,false),span};
}
function own(old){const m=old.clone();m.onBeforeCompile=old.onBeforeCompile;m.customProgramCacheKey=old.customProgramCacheKey;return m;}
// mapRead returns an immutable rendered Canvas shared by wall panels. Keep
// an independent Texture view and UV transform for each panel, but one WebGL
// TextureSource per same image and colour interpretation (Three caches uploads
// by source + sampler/format key). Do not merge any dynamic texture or other
// material maps; this cache lives only within this static envelope application.
function textureView(T,t,newImage,col,sourceViews){let q;if(newImage){let views=sourceViews.get(newImage);if(!views){views=new Map();sourceViews.set(newImage,views);}let base=views.get(col);if(!base){base=ct(T,newImage,col);views.set(col,base);}q=base.clone();}else q=t.clone();q.repeat.copy(t.repeat);q.offset.copy(t.offset);q.center.copy(t.center);q.rotation=t.rotation;q.wrapS=t.wrapS;q.wrapT=t.wrapT;q.flipY=t.flipY;q.anisotropy=t.anisotropy;q.channel=t.channel;q.needsUpdate=true;return q;}
function mapRead(t,kind,cache){
 if(!t?.image)return null;const key=kind+'|'+t.image.src;
 // Canvas sources carry no src; use source image identity as separate map.
 let seen=cache.get(t.image);if(!seen){seen={};cache.set(t.image,seen);}if(seen[key])return seen[key];
 const w=t.image.width,h=t.image.height,C=can(w,h),g=C.getContext('2d',{willReadFrequently:true});
 g.drawImage(t.image,0,0,w,h);let im=g.getImageData(0,0,w,h),a=im.data;
 for(let i=0;i<a.length;i+=4){
  const R=a[i],G=a[i+1],B=a[i+2],l=.2126*R+.7152*G+.0722*B;
  if(kind==='concrete'){
   // Brushed-concrete existing image is already true licensed aggregate.
   // Calibrate pale limestone-cement pigment toward the original warm
   // gray wall without any fake image-space wash or new broad blotches.
   const f=clamp(177+(l-145)*1.14,86,224);
   a[i]=clamp(f+(R-l)*.87+1,0,255);a[i+1]=clamp(f+(G-l)*.84-3,0,255);a[i+2]=clamp(f+(B-l)*.90-9,0,255);
  }else if(kind==='floor'){
   // Existing actual 120mm boards and varied UVs unchanged. Aged warm
   // oiled timber contrast under brighter window and darker east wall.
   a[i]=R*.92;a[i+1]=G*.90;a[i+2]=B*.88;
  }
 }
 g.putImageData(im,0,0);seen[key]=C;return C;
}
function apply(T,world,scene,renderer,options={}){
 const cfg={woven:true,concrete:true,floor:true,...options};
 const report={ok:true,version:'reference-architecture-envelope-7-candidate',woven:[],concrete:[],floor:[],changedLighting:false,changedGeometry:false};
 if(world.root.userData.ep01Envelope7)return world.root.userData.ep01Envelope7;
 const cache=new WeakMap(),sourceViews=new WeakMap(),fibers=[];
 world.root.updateMatrixWorld(true);
 world.root.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material))return;
  const old=o.material;if(!old?.isMeshStandardMaterial||!old.map?.image)return;
  const name=o.name||'';
  if(cfg.woven&&name==='eastWovenInset'){
   const m=own(old),p=o.getWorldPosition(new T.Vector3()),index=mod(Math.round(p.z*9),3),a=fibers[index]||(fibers[index]=originalWeave(T,index+63));
   const span=[o.geometry.parameters.width,o.geometry.parameters.height];
   for(const [slot,base] of [['map',a.color],['normalMap',a.normal],['roughnessMap',a.rough]]){
    const q=base.clone();q.repeat.set(span[0]/a.span[0],span[1]/a.span[1]);q.offset.set(hash(index,12,3),hash(Math.round(p.z*10),14,2));q.needsUpdate=true;m[slot]=q;
   }
   m.color.setHex(0xf1dfc8);m.normalScale.set(.83,.83);m.roughness=.97;m.metalness=0;m.envMapIntensity=.25;
   m.bumpMap=null;m.needsUpdate=true;m.name='EP01_rough_open_bast_woven_panel';o.material=m;
   report.woven.push({name,span,repeat:m.map.repeat.toArray(),pitchMm:[10.67,8],actualReliefMm:[0,1.1],independentNormalRough:true,shaderHook:m.onBeforeCompile===old.onBeforeCompile});
  }else if(cfg.concrete&&(/^(rearConcretePanel|deskConcreteBackingNorth|deskConcreteBackingSouth|eastDoorConcreteLintel|windowPillarNorth|windowPillarSouth|windowLintel|windowThresholdStone)$/.test(name))){
   const c=mapRead(old.map,'concrete',cache);if(!c)return;
   const m=own(old);m.map=textureView(T,old.map,c,true,sourceViews);
   // Native mold seams, tie patches, concrete micro-normal, roughness,
   // AO and architecture visibility attributes remain exactly as-is.
   m.envMapIntensity=Math.max(old.envMapIntensity||0,.30);m.needsUpdate=true;m.name='EP01_pale_warm_cast_concrete';
   o.material=m;
   report.concrete.push({name,repeat:m.map.repeat.toArray(),normalPreserved:m.normalMap===old.normalMap,roughPreserved:m.roughnessMap===old.roughnessMap,aoPreserved:m.aoMap===old.aoMap,shaderHook:m.onBeforeCompile===old.onBeforeCompile});
  }else if(cfg.floor&&name==='floor12cmBoards'){
   const c=mapRead(old.map,'floor',cache);if(!c)return;
   const m=own(old);m.map=textureView(T,old.map,c,true,sourceViews);m.roughness=.91;
   m.envMapIntensity=.34;m.name='EP01_aged_matte_oiled_parquet';m.needsUpdate=true;o.material=m;
   report.floor.push({name,existingVertexColor:m.vertexColors,existingNormal:m.normalMap===old.normalMap,existingRoughness:m.roughnessMap===old.roughnessMap,shaderHook:m.onBeforeCompile===old.onBeforeCompile});
  }
 });
 world.root.userData.ep01Envelope7=report;return report;
}
root.EP01Envelope7={apply};
})(window);
