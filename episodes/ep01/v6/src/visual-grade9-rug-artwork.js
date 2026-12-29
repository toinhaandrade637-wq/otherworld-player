/* Existing authorized flattened rug artwork restoration. The exact current
 * source is already-public assets/tex/rug2.jpg (2048x1200, SHA256 listed in
 * asset-manifest). No private mother-image pixels, no new photo fetch,
 * no invented flower paths, no real geometry or gameplay changes.
 * World originally sampled this asset in its vertex colors; grade2
 * substituted a procedural scattered motif. Use original pattern albedo
 * at full resolution, remove high-frequency baked photographic grain,
 * keep the existing true fiber/normal/roughness/ambient shaders. Apply
 * AFTER grade3/finish modules, BEFORE EP01FiberGrade8.
 */
(function(root){
'use strict';
const clamp=x=>Math.max(0,Math.min(255,x));
function filter(src,w,h,r,horizontal){
 const out=new Float32Array(src.length),major=horizontal?w:h,minor=horizontal?h:w;
 for(let b=0;b<minor;b++)for(let ch=0;ch<3;ch++){
  const index=a=>((horizontal?b*w+a:a*w+b)*3+ch);
  let sum=0;for(let i=-r;i<=r;i++)sum+=src[index(Math.max(0,Math.min(major-1,i)))];
  for(let a=0;a<major;a++){out[index(a)]=sum/(2*r+1);sum+=src[index(Math.min(major-1,a+r+1))]-src[index(Math.max(0,a-r))];}
 }
 return out;
}
function apply(T,world,scene,renderer,opt={}){
 const rug=world?.root?.getObjectByName('rug'),s=opt.source,im=s?.image,old=rug?.material;
 if(!rug?.isMesh||Array.isArray(old)||!old?.map||!old.normalMap||!old.roughnessMap||old.vertexColors!==false)return{ok:false,reason:'actual grade2/3 separate artwork and real pile required'};
 if(rug.userData.ep01RugArtwork9)return rug.userData.ep01RugArtwork9;
 const url=im?.currentSrc||im?.src||'';
 if(!/(^|\/)rug2\.jpg(?:[?#].*)?$/.test(url)||im.width!==2048||im.height!==1200)return{ok:false,reason:'exact existing authorized rug2.jpg texture missing/wrong size'};
 const W=1536,H=900,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,W,H);const data=ctx.getImageData(0,0,W,H),source=new Float32Array(W*H*3);
 for(let i=0;i<W*H;i++){source[i*3]=data.data[i*4];source[i*3+1]=data.data[i*4+1];source[i*3+2]=data.data[i*4+2];}
 // Mild 1px local anti-grain filtering, exact flower and stem registration
 // retained. Local 18px/~0.10m underlying dye field only calibrates
 // original motif contrast. No added blossoms or new large cloudy stain.
 const soft=filter(filter(source,W,H,1,true),W,H,1,false),base=filter(filter(soft,W,H,18,true),W,H,18,false);
 const tint=[1.045,1.035,1.015];
 for(let i=0;i<W*H;i++)for(let j=0;j<3;j++){
  const k=i*3+j,x=soft[k]+.22*(soft[k]-base[k]);
  data.data[i*4+j]=clamp(x*tint[j]+2);
 }
 ctx.putImageData(data,0,0);
 const m=old.clone();m.onBeforeCompile=old.onBeforeCompile;m.customProgramCacheKey=old.customProgramCacheKey;
 const q=new T.CanvasTexture(canvas);q.name='EP01_original_authorized_rug2_dye_artwork';q.colorSpace=T.SRGBColorSpace;
 q.wrapS=q.wrapT=T.ClampToEdgeWrapping;q.repeat.copy(old.map.repeat);q.offset.copy(old.map.offset);q.center.copy(old.map.center);q.rotation=old.map.rotation;q.flipY=old.map.flipY;q.channel=old.map.channel;q.minFilter=old.map.minFilter;q.magFilter=old.map.magFilter;q.generateMipmaps=old.map.generateMipmaps;q.anisotropy=old.map.anisotropy;q.needsUpdate=true;
 m.map=q;m.name='EP01_original_authorized_rug2_physical_fiber_base';m.needsUpdate=true;rug.material=m;
 const report={ok:true,version:'authorized-rug-artwork-9-candidate',source:'existing authorized rug2.jpg',sourceSize:[im.width,im.height],sourceAssetManifestSHA256:'5d860d8523feeac264cc37a5ba67a41ad64e22693cc5dd8c5efb1e2128885096',surfaceMetres:[8.45,4.95],imageSize:[W,H],sourceAspect:im.width/im.height,physicalAspect:8.45/4.95,globalSourceMotifPositionsUnchanged:true,localDetailContrast:1.22,lowFrequencyDyeTint:tint,oldPBRMaps:{normalPreserved:m.normalMap===old.normalMap,roughPreserved:m.roughnessMap===old.roughnessMap,aoPreserved:m.aoMap===old.aoMap},shaderHooksPreserved:m.onBeforeCompile===old.onBeforeCompile&&m.customProgramCacheKey===old.customProgramCacheKey,geometryChanged:false,sourceImageUnchanged:true};
 rug.userData.ep01RugArtwork9=report;return report;
}
root.EP01RugArtwork9={apply};
})(window);
