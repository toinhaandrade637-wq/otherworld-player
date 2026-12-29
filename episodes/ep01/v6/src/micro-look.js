/* Optional stage-only micro-surface refinement.
 * Does not change positions/UVs/visibility/game contacts. No original files or
 * downloaded reference textures. Local probe is EXPLICIT one-shot, off by
 * default; it reflects actual static room geometry, not a painted highlight.
 * Browser visual/GL timing regression required before accepting production.
 */
(function(root){'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function hash(x,y){let a=Math.imul(x|0,0x45d9f3b)^Math.imul(y|0,0x27d4eb2d);a=Math.imul(a^(a>>>16),0x7feb352d);return ((a^(a>>>15))>>>0)/4294967295;}
function n(x,y){let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=hash(i,j)*(1-u)+hash(i+1,j)*u,b=hash(i,j+1)*(1-u)+hash(i+1,j+1)*u;return a*(1-v)+b*v;}
function longwood(u,v,x,y){
 // 20cm x 6cm: uneven early/late year widths; taper toward modest
 // pin knot. Contrast is wood density and micro pores, not parallel lines.
 const kx=(u-.70)/.19,ky=(v-.62)/.125,r2=kx*kx+ky*ky;
 const broad=n(u*4.2,v*6.1),bandwidth=n(u*1.6+41,v*4.6+19);
 const bend=(n(u*2.4,v*2.1)-.5)*1.2+(n(u*5.1+21,v*8.2)-.5)*.58;
 const knotWarp=Math.exp(-r2*.52)*(ky*.92+.20*Math.sin(kx*3.4));
 let phase=v*12.8+1.5*(bandwidth-.5)+bend+knotWarp;
 const late=Math.exp(-Math.pow((phase-Math.round(phase))/.094,2));
 const ribbon=n(u*9.0,v*53.0),fiber=n(u*19,v*156),pore=clamp((hash(x+53,y)-.970)*33)*clamp((n(u*11,v*37)-.26)*2);
 const knot=Math.exp(-r2*1.7)*(.42+.58*n(u*28+9,v*48+18));
 const mineral=n(u*3.9+51,v*12.3),f=18*(broad-.5)+11*(ribbon-.5)+9*(fiber-.5)+9*(mineral-.5)-7.8*late-14*knot-10*pore;
 return[165+f,133+f*.95,100+f*.83,.22*broad+.10*ribbon+.055*fiber-.046*late-.075*pore-.04*knot,216+late*14+pore*9+knot*4];
}
function endwood(u,v,x,y){
 const X=(u-.43)*1.06,Y=(v-.56),r=Math.hypot(X,Y),a=Math.atan2(Y,X),warp=n(u*4,v*4),bands=r*14.8+.72*n(u*7+11,v*6.4+4)+.24*Math.sin(a*3),late=Math.exp(-Math.pow((bands-Math.round(bands))/.105,2));
 const ray=Math.pow(Math.max(0,Math.cos(a*69+warp*.75)),11),fiber=n(u*70,v*67),pore=clamp((hash(x,y+11)-.965)*28),f=(warp-.5)*23+(fiber-.5)*9-11*late-4*ray-9*pore;
 return [161+f,123+f*.94,92+f*.87,.23*warp+.085*fiber-.060*late-.032*ray-.065*pore,223+late*11+pore*6];
}
// Old sofa frame/wood spike wear is NOT the clean spindle timber.
 // Narrow aged splits, tannin/mineral staining, burnished high fibres and
 // dark pores retain anisotropic wood structure. Same physical UV tile.
 function agedwood(u,v,x,y){
  const base=longwood(u,v,x,y),stain=n(u*4.5+31,v*8.5+19),along=n(u*2.7+51,v*64+7),split=clamp((along-.79)*5)*clamp((n(u*13+9,v*3)-.25)*2),
    pore=clamp((hash(x+311,y+29)-.964)*28),burnish=clamp((n(u*6,v*34)-.70)*2.6),f=12*(stain-.5)-12*split-7*pore+5*burnish-5;
  return[base[0]+f,base[1]+f*.93,base[2]+f*.82,base[3]-.09*split-.055*pore+.028*burnish,clamp(base[4]+8*split+6*pore-7*burnish,185,254)];
 }
 function agedend(u,v,x,y){
  const a=endwood(u,v,x,y),z=n(u*9+7,v*8+16),pore=clamp((hash(x+27,y+311)-.966)*27),f=8*(z-.5)-6*pore-5;
  return[a[0]+f,a[1]+f*.89,a[2]+f*.8,a[3]-.055*pore,clamp(a[4]+pore*9,185,254)];
 }
function metal(u,v,x,y){
 // 8.3mm tile. Thin directional abrasive marks interrupted by broad
 // oxidation variation; unlike over-bright repetitive chrome stripes.
 const o=n(u*5.6,v*7.3),a=n(u*214,v*2.0),b=n(u*71+31,v*.94),speck=hash(x,y);
 const scratch=clamp((a-.87)*7.7)*clamp((n(u*3,v*11)-.3)*2.5);
 const f=222+(o-.5)*16+(b-.5)*5+(speck-.5)*4-9*scratch;
 return[f,f*.994,f*.984,.06*o+.018*a-.023*scratch,205+(o-.5)*23+scratch*12];
}
// Make the tile boundary continuous without repeating perfectly straight
// growth rings at the seam. The central 84% retains independently warped
// natural fibres; paired wrapped samples gently merge at the 8% margin.
function seamless(field,u,v,x,y,w,h){
 const edge=.08,blend=t=>t*t*(3-2*t);
 const xs=u<edge?[[u,.5+.5*blend(u/edge),x],[u+1,.5-.5*blend(u/edge),x+w]]:u>1-edge?[[u,.5+.5*blend((1-u)/edge),x],[u-1,.5-.5*blend((1-u)/edge),x-w]]:[[u,1,x]];
 const ys=v<edge?[[v,.5+.5*blend(v/edge),y],[v+1,.5-.5*blend(v/edge),y+h]]:v>1-edge?[[v,.5+.5*blend((1-v)/edge),y],[v-1,.5-.5*blend((1-v)/edge),y-h]]:[[v,1,y]];
 const out=[0,0,0,0,0];for(const [a,aw,ax] of xs)for(const [b,bw,by] of ys){const f=field(a,b,ax,by),p=aw*bw;for(let i=0;i<5;i++)out[i]+=f[i]*p;}
 return out;
}
function maps(T,w,h,field,gain){
 const canv=[0,1,2].map(()=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c});
 const ctx=canv.map(c=>c.getContext('2d')),im=ctx.map(c=>c.createImageData(w,h)),a=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let p=(y*w+x)*4,v=seamless(field,x/w,y/h,x,y,w,h);im[0].data.set([v[0],v[1],v[2],255],p);a[y*w+x]=v[3];im[2].data.set([v[4],v[4],v[4],255],p);}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let dx=(a[y*w+(x+1)%w]-a[y*w+(x+w-1)%w])*gain,dy=(a[((y+1)%h)*w+x]-a[((y+h-1)%h)*w+x])*gain,l=1/Math.hypot(dx,dy,1);im[1].data.set([128-126*dx*l,128+126*dy*l,128+126*l,255],(y*w+x)*4);}
 return canv.map((c,i)=>{ctx[i].putImageData(im[i],0,0);let t=new T.CanvasTexture(c);t.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t});
}
function apply(T,view){
 if(view.stage.userData.ep01MicroLook)return view.stage.userData.ep01MicroLook;
 const wood=maps(T,512,256,longwood,1.5),end=maps(T,256,256,endwood,1.45),mt=maps(T,256,256,metal,1.7),aged=maps(T,512,256,agedwood,1.5),agedEnd=maps(T,256,256,agedend,1.45);
 let touched={longwood:0,endwood:0,metal:0,agedwood:0,agedend:0},seen=new Set();
 const old=new Map();
 view.stage.traverse(o=>{
  if(!o.isMesh)return;let mats=Array.isArray(o.material)?o.material:[o.material];
  for(const m of mats){if(!m||seen.has(m))continue;seen.add(m);let tex=null,type=null,name=m.name||'';
   if(/^sofa_aged_oak_sawn_end$/.test(name)){tex=agedEnd;type='agedend';}
   else if(/^sofa_aged_oak$/.test(name)){tex=aged;type='agedwood';}
   else if(/_sawn_end$/.test(name)){tex=end;type='endwood';}
   else if(/solid_wood_longitudinal_grain|sofa_aged_oak|plywood_cut_edge|plywood_light_veneer/.test(name)){tex=wood;type='longwood';}
   else if(m.userData?.propMetal){tex=mt;type='metal';}
   if(!tex)continue;
   old.set(m,[m.map,m.normalMap,m.roughnessMap]);[m.map,m.normalMap,m.roughnessMap]=tex;
   // Physical UV scale already authored on stage geometry. Do not change
   // any geometry attribute, color state, roughness constant or reflections.
   m.needsUpdate=true;touched[type]++;
  }
 });
 const out={...touched,geometryChanged:false,
  rollback(){for(const [m,t] of old){[m.map,m.normalMap,m.roughnessMap]=t;m.needsUpdate=true;}for(const v of [...wood,...end,...mt,...aged,...agedEnd])v.dispose();delete view.stage.userData.ep01MicroLook;}};
 view.stage.userData.ep01MicroLook=out;return out;
}
// Optional one-shot local probe. Render actual opaque room only, 6*96²
// pixels (55k texels). No recurring cube refresh; no fake mapped window
// patterns. Requires measured browser timing before enabling by default.
function captureProbe(T,renderer,scene,world,view,station='cup',resolution=96){
 const targetName=station==='pod'?'A15.05_Refuge':'A15.06_Cup',g=view.stage.getObjectByName(targetName);if(!g)return{ok:false,reason:'missingStation'};
 const mats=new Set();g.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&/polycarbonate_sheet|thick_clear_drinking_glass|separate_water_volume/.test(m.name||''))mats.add(m)});
 if(!mats.size)return{ok:false,reason:'glassMaterialMissing'};
 const start=typeof performance!=='undefined'?performance.now():Date.now(),oldRenderTarget=renderer.getRenderTarget(),oldAuto=renderer.shadowMap.autoUpdate,oldHook=scene.onBeforeRender;
 const hidden=[view.stage,world.hooks?.cat,world.hooks?.people,scene.getObjectByName('EP01_microContactAmbient')].filter(Boolean).map(o=>[o,o.visible]);
 const rt=new T.WebGLCubeRenderTarget(resolution,{type:T.HalfFloatType,colorSpace:T.LinearSRGBColorSpace,generateMipmaps:false,minFilter:T.LinearFilter});
 const cube=new T.CubeCamera(.004,35,rt),p=g.getWorldPosition(new T.Vector3());
 cube.position.set(p.x,p.y+(station==='pod'?.030:.061),p.z);scene.add(cube);
 let result;
 try{
   // All actual room/furniture is intact. Only self-props and dynamic
   // figures hidden during this explicitly invoked visual probe.
   for(const [o] of hidden)o.visible=false;scene.onBeforeRender=function(){};
   renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
   cube.update(renderer,scene);const pg=new T.PMREMGenerator(renderer);const pm=pg.fromCubemap(rt.texture);pg.dispose();
   let backup=new Map();for(const m of mats){backup.set(m,m.envMap);m.envMap=pm.texture;m.needsUpdate=true}
   result={ok:true,station,resolution,materials:mats.size,ms:(typeof performance!=='undefined'?performance.now():Date.now())-start,staticOnly:true,dispose(){for(const [m,old] of backup){m.envMap=old;m.needsUpdate=true}pm.dispose();}};
 }catch(e){result={ok:false,reason:String(e)}}
 finally{for(const [o,vis] of hidden)o.visible=vis;scene.onBeforeRender=oldHook;renderer.shadowMap.autoUpdate=oldAuto;renderer.shadowMap.needsUpdate=true;renderer.setRenderTarget(oldRenderTarget);scene.remove(cube);rt.dispose();}
 return result;
}
const api={apply,captureProbe,fields:{longwood,endwood,metal,agedwood,agedend}};if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01MicroLook=api;
})(globalThis);
