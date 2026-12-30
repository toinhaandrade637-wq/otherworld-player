/* EP01 reference fidelity: additive, material-only finish candidate.
   Based on the user's original mother views, not pasted reference pixels:
   - luminous ribbed ceiling real ~38mm flutes (photo panel spacing);
   - rose lounge jumbo corduroy 6 wales per .125m + subdued sewn threads;
   - pale grey/brown veined natural stone desk pedestals.
   Optional conservative painted cabinet/rack refinements disabled by default.
   All collision meshes, UV coordinates, transforms, actors/props/door/game
   and actual scene light source intensities remain unchanged.
 */
(function(root){
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const mix=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
 const hash=(x,y,s)=>{let h=Math.imul(x|0,0x45d9f3b)^Math.imul(y|0,0x27d4eb2d)^Math.imul(s|0,0x165667b1);h=Math.imul(h^(h>>>15),0x21f0aaad);h=Math.imul(h^(h>>>15),0x735a2d97);return((h^(h>>>15))>>>0)/4294967295;};
 function noise(u,v,nx,ny,seed){
  let x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
  const at=(i,j)=>hash((i%nx+nx)%nx,(j%ny+ny)%ny,seed);
  return mix(mix(at(i,j),at(i+1,j),a),mix(at(i,j+1),at(i+1,j+1),a),b);
 }
 function drain(work){let next;do{next=work.next();}while(!next.done);return next.value;}
 async function drainAsync(work,yieldTask){let next;do{next=work.next();if(!next.done)await yieldTask(next.value);}while(!next.done);return next.value;}
 const rgba=(a,i,r,g,b)=>{const q=i*4;a[q]=clamp(Math.round(r),0,255);a[q+1]=clamp(Math.round(g),0,255);a[q+2]=clamp(Math.round(b),0,255);a[q+3]=255;};
 function tex(T,renderer,w,h,data,color,name){
  const q=new T.DataTexture(data,w,h,T.RGBAFormat,T.UnsignedByteType);q.name=name;q.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
  q.wrapS=q.wrapT=T.RepeatWrapping;q.magFilter=T.LinearFilter;q.minFilter=T.LinearMipmapLinearFilter;q.generateMipmaps=true;q.anisotropy=Math.min(12,renderer?.capabilities?.getMaxAnisotropy?.()||8);q.needsUpdate=true;return q;
 }
 function* palette(T,renderer,kind){
  const [N,M,tw,th]=kind==='cord'? [512,512,.125,.125]:kind==='stone'?[1024,1024,.42,.31]:[512,512,.25,.25];
  const C=new Uint8Array(N*M*4),R=new Uint8Array(N*M*4),D=new Uint8Array(N*M*4),hf=new Float32Array(N*M);
  for(let y=0;y<M;y++){if(y>0&&y%8===0)yield "texture rows";for(let x=0;x<N;x++){
   let u=(x+.5)/N,v=(y+.5)/M,k=y*N+x,r,g,b,h,rough;
   if(kind==='cord'){
    // Mother crop has ~40–50 chunky soft wales over the 1m chair.
    // Original geometry UV is one tile per .125m: six wales = 20.8mm.
    // The shape is a broad rounded velvet crest, not a striped decal.
    const warp=.019*(noise(u,v,12,9,21)-.5),q=.5+.5*Math.cos((u*6+warp)*2*Math.PI),ridge=Math.pow(q,.67);
    const yarn=noise(u,v,121,66,83),filament=noise(u,v,228,111,19),nap=noise(u,v,17,26,71);
    const variation=(nap-.5)*7.4+(yarn-.5)*5.7+(filament-.5)*3.1;
    r=mix(158,204,ridge)+variation;g=mix(116,164,ridge)+variation*.85;b=mix(105,153,ridge)+variation*.77;
    // 1.25mm broad soft pile crown, fine fibre relief ~0.04–0.12mm.
    h=.00125*ridge+.00010*(yarn-.5)+.000064*(filament-.5);
    rough=229+17*(1-ridge)+(yarn-.5)*8;
   }else if(kind==='stone'){
    // Honed natural beige/grey stone: broad cloudy calcite/terrigenous
    // strata, irregular oblique discontinuous seams, fine pores.
    // Existing pedestal UV tile is ~.42m circumference x .31m height.
    const cloud=noise(u,v,3,4,19),cloud2=noise(u,v,7,8,23),sed=noise(u,v,15,17,43),grain=noise(u,v,76,62,61);
    const warp=noise(u,v,4,5,73),warp2=noise(u,v,13,11,89),mid=noise(u,v,38,48,53);
    // Directional sediment lenses are correlated along diagonal bedding,
    // but not tidy parallel printed lines. Several geological scales.
    const lam=noise(u+v,v-u,15,51,79),lamFine=noise(u+v,v-u,44,92,91);
    // Integer-period diagonal coordinates tile seamlessly; periodic noise
    // warps bedding so it is NOT a repeated painted sine-wave marble.
    const phase=2*u+3*v+.76*(warp-.5)+.30*(warp2-.5)+.045*(mid-.5);
    const line=Math.abs(Math.sin(Math.PI*phase)),fineLine=Math.abs(Math.sin(Math.PI*(phase*2+.24*(lam-.5)+.21)));
    const lineBreak=smooth(.20,.68,noise(u+v,v-u,19,58,39));
    const seam=Math.exp(-Math.pow(line/.18,2))*lineBreak;
    const seam2=Math.exp(-Math.pow(fineLine/.12,2))*smooth(.23,.66,lamFine)*.45;
    const bedding=.5+.5*Math.cos(2*Math.PI*phase);
    const calcite=smooth(.36,.80,cloud*.45+cloud2*.30+lam*.25)*(.32+.68*bedding);
    const mineral=clamp(cloud*.35+cloud2*.24+sed*.14+lam*.18+mid*.07+grain*.02);
    const pore=clamp((noise(u,v,252,186,109)-.83)*5);
    const flecks=(mid-.5)*12+(lamFine-.5)*9+(grain-.5)*7;
    r=mix(128,210,mineral)+flecks;g=mix(111,190,mineral)+flecks*.91;b=mix(94,165,mineral)+flecks*.83;
    r=mix(r,224,calcite*.66);g=mix(g,211,calcite*.66);b=mix(b,191,calcite*.66);
    const darkBand=clamp(seam*.58+seam2*.37);
    r=mix(r,105,darkBand)-13*pore;g=mix(g,89,darkBand)-11*pore;b=mix(b,74,darkBand)-9*pore;
    // Honed surface is genuinely low relief; dark mineral colour is NOT
    // the height field. Only small pores and surface finish perturb normal.
    h=(grain-.5)*.00010+(sed-.5)*.000055-.00029*pore-.000045*seam;
    rough=220+(grain-.5)*20+19*pore+5*seam;
   }else{
    // Optional subtle painted timber grain (neutral multiplicative tint).
    const wood=noise(u,v,81,9,41),long=noise(u,v,31,7,65),fine=noise(u,v,175,149,29);
    let a=238+(wood-.5)*8+(long-.5)*6+(fine-.5)*3;
    r=g=b=a;h=(wood-.5)*.000045+(fine-.5)*.000015;rough=215+(wood-.5)*15+(fine-.5)*8;
   }
   hf[k]=h;rgba(C,k,r,g,b);rgba(R,k,rough,rough,rough);
  }}
  for(let y=0;y<M;y++){if(y>0&&y%8===0)yield "texture rows";for(let x=0;x<N;x++){const k=y*N+x,a=hf[y*N+(x+N-1)%N],b=hf[y*N+(x+1)%N],c=hf[((y+M-1)%M)*N+x],d=hf[((y+1)%M)*N+x];let nx=-(b-a)/(2*tw/N),ny=-(d-c)/(2*th/M),l=Math.hypot(nx,ny,1);rgba(D,k,128+127*nx/l,128+127*ny/l,128+127/l);}}
  return {tile:[tw,th],pixels:[N,M],map:tex(T,renderer,N,M,C,true,'EP01 '+kind+' albedo'),normal:tex(T,renderer,N,M,D,false,'EP01 '+kind+' actual-height normal'),rough:tex(T,renderer,N,M,R,false,'EP01 '+kind+' roughness')};
 }
 function* diffuser(T,renderer,width,height){
  const N=1024,M=512,pitch=.038,C=new Uint8Array(N*M*4),cycles=width/pitch;
  for(let y=0;y<M;y++){if(y>0&&y%8===0)yield "texture rows";for(let x=0;x<N;x++){
   const u=(x+.5)/N,v=(y+.5)/M,k=y*N+x,phase=u*cycles*2*Math.PI;
   // Reference FFT: ~6px in the original near 240px panel = ~40 ribs;
   // physical plate width ~1.63m -> 38–41mm pitch. Current 4.6mm pitch
   // disappears at normal viewing distance. This is diffuser transmission,
   // not a printed light/shadow pattern, and does NOT alter emitter power.
   const edge=Math.min(u*width,(1-u)*width,v*height,(1-v)*height);
   const f=.962-.10*Math.exp(-edge/.064)+.052*Math.cos(phase)+.007*Math.cos(phase*2)+(noise(u,v,21,14,211)-.5)*.015;
   const r=clamp(f,0,1);
   rgba(C,k,255*Math.pow(r,1/2.2),255*Math.pow(r*.996,1/2.2),255*Math.pow(r*.988,1/2.2));
  }}
  const q=tex(T,renderer,N,M,C,true,'EP01 38mm ribbed translucent panel');q.wrapS=q.wrapT=T.ClampToEdgeWrapping;return q;
 }
 function clone(old){const m=old.clone();m.onBeforeCompile=old.onBeforeCompile;m.customProgramCacheKey=old.customProgramCacheKey;return m;}
 function shaderPreserved(a,b){return a.onBeforeCompile===b.onBeforeCompile&&a.customProgramCacheKey===b.customProgramCacheKey;}
 function* applySteps(T,world,scene,renderer,opt={}){
  if(!world?.root)return{ok:false};if(world.root.userData.ep01ReferenceFinish5)return world.root.userData.ep01ReferenceFinish5;
  const report={ok:true,version:'reference-finish-v1',geometryChanged:false,lightSourcesChanged:false,ceilingPanels:0,corduroyPanels:0,corduroySeams:0,stonePedestals:0,optionalCabinet:0,materials:[]};
  const texs={},cache=new Map();let pane=null;
  const nodes=[];world.root.traverse(o=>nodes.push(o));
  for(const o of nodes){
   if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh)continue;
   const old=Array.isArray(o.material)?o.material:[o.material];let kind=null;
   if(o.name==='glazedCeilingPanel'){
    const p=o.geometry.parameters||{},w=p.width||1.63,h=p.height||2.10;
    pane=pane||(yield* diffuser(T,renderer,w,h));
    const list=old.map(m=>{if(!m?.isMeshBasicMaterial)return m;const q=clone(m);q.map=pane;q.needsUpdate=true;report.ceilingPanels++;return q;});
    o.material=Array.isArray(o.material)?list:list[0];continue;
   }
   if(/^corduroy(?:Base|Seat|BackSupport|Back)$/.test(o.name||''))kind='cord';
   else if(/^corduroy(?:FrontSewnDart|SeatSideJoin|BackSideJoin)$/.test(o.name||''))kind='seam';
   else if(o.name==='deskStonePedestal')kind='stone';
   // Optional paint only on exact existing colours and cabinet location.
   if(!kind&&opt.cabinet===true){const pos=o.getWorldPosition(new T.Vector3()),c=old[0]?.color?.getHexString();if(pos.z>4.05&&pos.z<4.55&&['6589a1','44647a'].includes(c))kind='cabinet';else if(o.name==='coloredRackShelf')kind='rack';}
   if(!kind)continue;
   const list=[];for(const m of old){
    if(!m?.isMeshStandardMaterial){list.push(m);continue;}
    const key=kind+':'+m.uuid;let q=cache.get(key);
    if(!q){
     q=clone(m);
     if(kind==='seam'){
      // Real sewing thread should not look like a luminous wire/piping.
      q.color.setHex(0x845b54);q.metalness=0;q.roughness=1;q.envMapIntensity=.09;
      if(q.isMeshPhysicalMaterial)q.specularIntensity=.11;
     }else{
      const family=kind==='cord'?'cord':kind==='stone'?'stone':'paint',p=texs[family]||(texs[family]=(yield* palette(T,renderer,family)));
      q.map=p.map;q.normalMap=p.normal;q.roughnessMap=p.rough;q.bumpMap=null;q.bumpScale=0;
      if(kind==='cord'){
       // Retain existing darker lower cushion tint and sewn geometry.
       q.roughness=1;q.metalness=0;q.normalScale.set(.91,.78);q.envMapIntensity=.19;
       if(q.isMeshPhysicalMaterial){q.specularIntensity=.15;q.sheen=.36;q.sheenColor.setHex(0xc39b8c);q.sheenRoughness=.96;}
      }else if(kind==='stone'){
       // Preserve real pedestal support profile/UV, and original vertex
       // colouring at base. The stone itself carries the real mineral colour.
       q.color.setHex(0xffffff);q.roughness=1;q.metalness=0;q.normalScale.set(.82,.82);q.envMapIntensity=.29;
      }else if(kind==='cabinet'){
       q.color.setHex(m.color.getHexString()==='44647a'?0x42515a:0x718794);q.metalness=0;q.roughness=.88;q.normalScale.set(.64,.64);q.envMapIntensity=.23;
      }else if(kind==='rack'){q.metalness=0;q.roughness=.63;q.normalScale.set(.28,.28);q.envMapIntensity=.37;}
     }
     q.name='EP01_refinish_'+kind+'_'+(m.name||o.name);q.needsUpdate=true;cache.set(key,q);
    }
    if(kind==='cord')report.corduroyPanels++;else if(kind==='seam')report.corduroySeams++;else if(kind==='stone')report.stonePedestals++;else report.optionalCabinet++;
    report.materials.push({object:o.name,original:m.name,kind,sidePreserved:m.side===q.side,shaderPreserved:shaderPreserved(m,q),vertexColorsPreserved:m.vertexColors===q.vertexColors});list.push(q);
   }
   o.material=Array.isArray(o.material)?list:list[0];
  }
  report.physical={ceilingPitchMm:38,corduroyPitchMm:.125/6*1000,stoneTileMetres:[.42,.31],textureFamilies:Object.fromEntries(Object.entries(texs).map(([k,v])=>[k,{tile:v.tile,pixels:v.pixels}]))};
  world.root.userData.ep01ReferenceFinish5=report;return report;
 }
 function apply(T,world,scene,renderer,opt={}){return drain(applySteps(T,world,scene,renderer,opt));}
 async function applyAsync(T,world,scene,renderer,opt={},yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0))){return await drainAsync(applySteps(T,world,scene,renderer,opt),yieldTask);}
 root.EP01ReferenceFinish5={apply,applyAsync};
})(window);
