/* Shared residential staging geometry. All links to EP01Story's exact anchors.
 * Story rendering remains separate; q.live renders geometry from the actual first-chip controller. */
(function(root){
'use strict';
function create(T,L,D,world,TX){
 const {root:scene,hooks}=world,A=D.anchors,gm=L.GREEN_MAT,pod=L.POD;
 const cast=hooks.cast,actors=Object.fromEntries(hooks.people.children.map(o=>[o.userData.characterId,o]));
 const stage=new T.Group();stage.name='EP01_v6_physicalProps';scene.add(stage);
 // Separate opt-in native own-palm contact reviews. Default stays exact;
 // live scoring requires the independent surface proof in FinalStage.
 const palmFitParams=new URLSearchParams(root.location?.search||'').getAll('directorPalmSurfaceFit');
 const directorPalmSurfaceFit=palmFitParams.length===1&&palmFitParams[0]==='1';
 const livePalmFitParams=new URLSearchParams(root.location?.search||'').getAll('livePalmSurfaceFit');
 const livePalmSurfaceFit=livePalmFitParams.length===1&&livePalmFitParams[0]==='1';
 const secondView=root.EP01SecondView?.create(T,stage,D);
 const thirdView=root.EP01ThirdView?.create(T,stage,D);
 const mat=(color,r=.8,m=0,extra={})=>new T.MeshStandardMaterial({color,roughness:r,metalness:m,...extra});
 // Surface fields are authored in physical millimetres/metres. Albedo,
 // height and roughness are generated from a shared material field, not
 // repeated random checker colours or indiscriminate wood normal maps.
 const hash=(x,y)=>{let a=Math.imul(x|0,0x45d9f3b)^Math.imul(y|0,0x27d4eb2d);a=Math.imul(a^(a>>>16),0x7feb352d);return ((a^(a>>>15))>>>0)/4294967295;};
 const noise=(x,y)=>{let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);let a=hash(i,j)*(1-u)+hash(i+1,j)*u,b=hash(i,j+1)*(1-u)+hash(i+1,j+1)*u;return a*(1-v)+b*v;};
 function surfaceMaps(w,h,field,gain=1){
  const c=[0,1,2].map(()=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c});
  const g=c.map(x=>x.getContext('2d')),im=g.map(x=>x.createImageData(w,h)),H=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=(y*w+x)*4,d=field(x/w,y/h,x,y);H[y*w+x]=d[3];im[0].data.set([d[0],d[1],d[2],255],q);im[2].data.set([d[4],d[4],d[4],255],q)}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let a=(H[y*w+(x+1)%w]-H[y*w+(x+w-1)%w])*gain,b=(H[((y+1)%h)*w+x]-H[((y+h-1)%h)*w+x])*gain,l=1/Math.hypot(a,b,1);im[1].data.set([128-a*126*l,128+b*126*l,128+126*l,255],(y*w+x)*4);}
  return c.map((c,i)=>{g[i].putImageData(im[i],0,0);let t=new T.CanvasTexture(c);t.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t});
 }
 // 8.3 mm local machining tile: real micro-scratches + oxidation mottling;
 // roughness map remains high enough to avoid the previous chrome/plastic.
 const metalMaps=surfaceMaps(256,256,(u,v,x,y)=>{
   let oxide=noise(u*5,v*7),streak=noise(u*158,v*3),micro=hash(x,y),gap=Math.pow(Math.max(0,noise(u*80+4,v*1.1)-.76)*4.2,2);
   let c=219+(oxide-.5)*22+(streak-.5)*16-gap*20+(micro-.5)*9;
   return[c,c*.992,c*.979,.10*oxide+.06*streak-.07*gap,197+(oxide-.5)*31+gap*22];
 },1.6);
 const brushed=(color,m=1,r=.53)=>{let o=new T.MeshPhysicalMaterial({color,metalness:m,roughness:r,map:metalMaps[0],normalMap:metalMaps[1],roughnessMap:metalMaps[2],normalScale:new T.Vector2(.19,.13),anisotropy:.28,clearcoat:0,envMapIntensity:.78});o.userData.propMetal=true;return o};
 const dark=mat(0x302b26,.95),brass=brushed(0x9a886c,.84,.56),steel=brushed(0xb7bab2,.94,.49),iron=brushed(0x565951,.79,.67);
 // Long and transverse cut wood have independent colour, pore normal and
 // roughness. In the box builder each end face receives the end-grain map.
 // A 200x60 mm long-grain tile matches the 42mm wood shaft / timber rails.
 const longWood=surfaceMaps(512,256,(u,v,x,y)=>{
   let drift=(noise(u*4,v*3)-.5)*1.5+.24*Math.sin(u*9+v*2),ring=v*18+drift,
       late=Math.exp(-Math.pow((ring-Math.round(ring))/.135,2)),broad=noise(u*5,v*19),
       fiber=noise(u*12,v*120),pore=Math.max(0,hash(x,y)-.976)*41;
   let f=(broad-.5)*25+(fiber-.5)*12-15*late-13*pore;
   return[166+f,133+f*.93,98+f*.82,.28*broad+.12*fiber-.10*late-.06*pore,207+late*21+pore*8];
 },1.35);
 // Cut wood's real annular growth lines continue radially over the sawn end.
 const crossWood=surfaceMaps(256,256,(u,v,x,y)=>{
   let X=(u-.43)*1.06,Y=(v-.56)*1.00,r=Math.hypot(X,Y),a=Math.atan2(Y,X),
       drift=noise(u*7,v*7),ph=r*19+.66*Math.sin(a*3)+.38*(drift-.5),
       band=Math.exp(-Math.pow((ph-Math.round(ph))/.14,2)),ray=Math.pow(Math.max(0,Math.cos(a*85)),9),
       pore=Math.max(0,hash(x,y)-.975)*40,f=(drift-.5)*27-23*band-9*ray-14*pore;
   return[162+f,121+f*.94,87+f*.84,.3*drift-.13*band-.04*ray-.09*pore,218+band*19];
 },1.9);
 const wood=mat(0xf4e5cc,.97,0,{name:'solid_wood_longitudinal_grain',map:longWood[0],normalMap:longWood[1],roughnessMap:longWood[2],normalScale:new T.Vector2(.48,.48),envMapIntensity:.38});
 const agedWood=wood.clone();agedWood.name='sofa_aged_oak';agedWood.color.setHex(0x9a8060);agedWood.roughness=1;
 const endGrain=wood.clone();endGrain.name='plywood_cut_edge';endGrain.color.setHex(0xb3956c);endGrain.roughness=1;
 const edgeLight=wood.clone();edgeLight.name='plywood_light_veneer';edgeLight.color.setHex(0xead5af);
 const engrain=new Map();
 function endMaterial(m){if(!engrain.has(m)){let e=m.clone();e.name=m.name+'_sawn_end';e.map=crossWood[0];e.normalMap=crossWood[1];e.roughnessMap=crossWood[2];engrain.set(m,e)}return engrain.get(m)}
 const green=mat(0x354b3a,.93),rubber=mat(0x383c34,.99,0,{normalMap:TX.v6hessianNormal,roughnessMap:TX.v6hessianRough,normalScale:new T.Vector2(.07,.07),envMapIntensity:.15});
 // Physically sized flax weave (16 threads per 6.25mm tile). The same map
 // follows belt UVs around the spindle; neither cloth nor wood is painted flat.
 function wovenMaps(){
  const n=256,c=['color','normal','roughness'].map(()=>{let c=document.createElement('canvas');c.width=c.height=n;return c;});
  const g=c.map(c=>c.getContext('2d')),im=g.map(g=>g.createImageData(n,n)),H=new Float32Array(n*n);let sd=1839;
  function nse(){return ((sd=Math.imul(sd,1664525)+1013904223>>>0)/4294967296)-.5}
  function h(x,y){let u=(x+.5)/16,v=(y+.5)/16,wx=Math.pow(Math.abs(Math.sin(Math.PI*u)),.6),wy=Math.pow(Math.abs(Math.sin(Math.PI*v)),.6),o=(Math.floor(u)+Math.floor(v))%2===0;
   return o?wx*.72+wy*.20:wy*.72+wx*.20;}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)H[y*n+x]=h(x,y)+nse()*.045;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let k=4*(y*n+x),v=H[y*n+x],f=nse()*3;
   im[0].data.set([129+v*54+f,111+v*51+f,85+v*46+f,255],k);
   let a=H[y*n+(x+1)%n]-H[y*n+(x+n-1)%n],b=H[((y+1)%n)*n+x]-H[((y+n-1)%n)*n+x];
   im[1].data.set([128-a*54,128-b*54,252,255],k);
   let r=226+v*16;im[2].data.set([r,r,r,255],k);
  }
  g.forEach((g,i)=>g.putImageData(im[i],0,0));return c.map((c,i)=>{let m=new T.CanvasTexture(c);m.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(4,4);m.anisotropy=8;return m;});
 }
 const [weaveColor,weaveNormal,weaveRough]=wovenMaps();
 const linen=mat(0xffffff,.98,0,{name:'coarse_flax_weave_0p39mm',map:weaveColor,normalMap:weaveNormal,roughnessMap:weaveRough,normalScale:new T.Vector2(.40,.40),side:T.DoubleSide,envMapIntensity:.35});
 const thread=mat(0x88765e,.98,0),clothEdge=mat(0x988468,.98,0);
 // A unique 360x240 mm rubber surface. Its image-space wear is located on
 // the physical plate edge; the sub-mm grain is not a blown-up woven carpet.
 // Draw deterministic colour/roughness/normal maps locally; no external art.
 function padSurface(){
  const w=1024,h=683,cs=['color','normal','roughness'].map(()=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c;});
  const gs=cs.map(c=>c.getContext('2d')),ims=gs.map(g=>g.createImageData(w,h));let sd=9183;
  // Keep deterministic PRNG for individual rub marks; material fields use
  // the existing two-dimensional value noise. The former local noise()
  // ignored its x/y arguments, so every scale was uncorrelated salt-pepper.
  const rand=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296);
  const contact=[...A.slot.map(p=>({x:p[0],z:p[1],r:.0082,w:.0021,gain:.35})),...D.order.map(id=>({x:D.palms[id][0],z:D.palms[id][1],r:.0041,w:.00165,gain:.19}))];
  function roughen(x,y){
   const h=noise(x*.56,y*.56)*.56+noise(x*.23+23,y*.21)*.34;
   const pore=noise(x*.93+51,y*.93);return h-.19*Math.pow(Math.max(0,pore-.72)*3.57,2);
  }
  const hfield=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)hfield[y*w+x]=roughen(x,y);
  const at=(x,y)=>hfield[Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x))];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=(y*w+x)*4,ed=Math.min(x,w-1-x,y,h-1-y),m=hfield[y*w+x],v=hash(x+293,y)-.5;
   // Physically localized pressed wear around actual metal insert rims
   // and palm contact areas, not painted gameplay indicators or extra slots.
   const X=gm.x+(x/(w-1)-.5)*.36,Z=gm.z+(y/(h-1)-.5)*.24;
   let local=0;for(const c of contact){const dx=X-c.x,dz=Z-c.z,lim=c.r+3*c.w;if(Math.abs(dx)>lim||Math.abs(dz)>lim)continue;
    const f=Math.exp(-Math.pow((Math.hypot(dx,dz)-c.r)/c.w,2)),broken=.30+.70*noise(x*.065+51,y*.052);local=Math.max(local,c.gain*f*broken);}
   const wear=Math.max(Math.max(0,1-ed/9)*(.43+.40*noise(x*.057,y*.081)+.08*v),local);
   const wiped=Math.exp(-Math.pow((Math.hypot((x-w*.45)*.85,y-h*.72)-158)/3.4,2))*.021;
   // Real macro dust/cleaning varies over centimetres, micro rubber
   // texture varies below 1mm. Both remain matte and low-contrast.
   const dust=(noise(x*.008,y*.009)-.4)*10+(noise(x*.022+7,y*.020)-.5)*4,clean=Math.exp(-Math.pow((y-h*.50)/(h*.31),2))*.30;
   const pat=m*10+v*2.4+dust+wiped*80,c=[111+pat+clean*6,132+pat-clean*9,113+pat-clean*4];
   for(let i=0;i<3;i++)ims[0].data[k+i]=c[i]+wear*([172,180,169][i]-c[i]);ims[0].data[k+3]=255;
   const dx=at(x+1,y)-at(x-1,y),dy=at(x,y+1)-at(x,y-1),l=1/Math.hypot(dx*.66,dy*.66,1);
   ims[1].data.set([128-dx*83*l,128-dy*83*l,128+127*l,255],k);
   const rr=239+Math.round(m*7+v*4-wear*25);ims[2].data.set([rr,rr,rr,255],k);
  }
  gs.forEach((g,i)=>g.putImageData(ims[i],0,0));gs[0].strokeStyle='rgba(205,219,202,.075)';gs[0].lineWidth=1.4;gs[0].lineCap='round';
  for(let k=0;k<23;k++){const x=35+rand()*(w-70),y=32+rand()*(h-64);gs[0].beginPath();gs[0].moveTo(x,y);gs[0].quadraticCurveTo(x+rand()*13,y+3,x+6+rand()*22,y-1-rand()*4);gs[0].stroke();}
  return cs.map((c,i)=>{const tx=new T.CanvasTexture(c);tx.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;tx.anisotropy=8;return tx;});
 }
 const [padColor,padNormal,padRough]=padSurface();
 const paint=mat(0xffffff,.98,0,{name:'embossed_mint_rubber_pad',map:padColor,normalMap:padNormal,roughnessMap:padRough,normalScale:new T.Vector2(.31,.31),envMapIntensity:.16});
 // Clear sheet with angular Fresnel visibility: through the face the
 // occupant stays clear; grazing angles reveal thickness/edge highlights.
 // This is raster Fresnel, not an assertion of traced multi-bounce optics.
 const glass=new T.MeshPhysicalMaterial({name:'polycarbonate_sheet',color:0xd4ddd7,roughness:.165,metalness:0,transparent:true,opacity:.08,clearcoat:.64,clearcoatRoughness:.12,depthWrite:false,side:T.DoubleSide,ior:1.49,envMapIntensity:1.03});
 function glassFresnel(m,amount,base){m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
   'float propGrazing=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),3.6);\n diffuseColor.a=clamp('+base.toFixed(3)+'+'+amount.toFixed(3)+'*propGrazing,0.0,0.43);\n#include <opaque_fragment>');};m.customProgramCacheKey=()=> 'ep01glass_'+amount+'_'+base;return m}
 glassFresnel(glass,.25,.055);
 const frosted=mat(0xe5e8df,.46,0,{name:'ground_acrylic_edge',transparent:true,opacity:.38,depthWrite:false});
 wood.normalScale.set(.42,.42);const V=(x,y,z)=>new T.Vector3(x,y,z);
 function mesh(geo,m,x=0,y=0,z=0,parent=stage){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=Array.isArray(m)?m.some(v=>!v.transparent):!m.transparent;o.receiveShadow=true;parent.add(o);return o}
 function box(x,y,z,w,h,d,m,parent=stage){const bevel=Math.min(w,h,d)*.10;const sh=new T.Shape();sh.moveTo(-w/2+bevel,-h/2+bevel);sh.lineTo(w/2-bevel,-h/2+bevel);sh.lineTo(w/2-bevel,h/2-bevel);sh.lineTo(-w/2+bevel,h/2-bevel);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:d-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:1});g.translate(0,0,-d/2+bevel);
 const uv=g.attributes.uv,wooden=[wood,agedWood,endGrain,edgeLight].includes(m);
 if(wooden||m.userData?.propMetal){
  const pp=g.attributes.position,nn=g.attributes.normal,dim=[w,h,d],along=dim.indexOf(Math.max(...dim)),ofs=hash(Math.floor((x+.09)*1e5),Math.floor((z+.05)*1e5));
  const isEnd=wooden&&m!==endGrain&&m!==edgeLight,groups=[];
  for(let i=0;i<pp.count;i+=3){
   let n=[Math.abs(nn.getX(i)),Math.abs(nn.getY(i)),Math.abs(nn.getZ(i))],cut=n.indexOf(Math.max(...n)),axes=[0,1,2].filter(k=>k!==cut),end=isEnd&&cut===along;
   const aa=axes.includes(along)?along:axes[0],bb=axes.find(k=>k!==aa),midx=end?1:0;
   if(!groups.length||groups.at(-1).m!==midx)groups.push({i,n:3,m:midx});else groups.at(-1).n+=3;
   for(let j=i;j<i+3;j++){let P=[pp.getX(j),pp.getY(j),pp.getZ(j)],u=P[aa],v=P[bb];
     uv.setXY(j,u/(wooden?(end?.04:.20):.0083)+(end?.5:ofs),v/(wooden?(end?.04:.060):.0083)+(end?.5:ofs*.61));}
  }
  if(isEnd){g.clearGroups();for(let g0 of groups)g.addGroup(g0.i,g0.n,g0.m);m=[m,endMaterial(m)]}
 }else {const f=m===linen||m.name==='sofa_dustcover_flax'?40:m===rubber||m===paint?55:10;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*f,uv.getY(i)*f)}
 uv.needsUpdate=true;return mesh(g,m,x,y,z,parent);}
 function cylinder(x,y,z,r,h,m,parent=stage){return mesh(new T.CylinderGeometry(r,r,h,32),m,x,y,z,parent);}
 function torus(x,y,z,r,t,m,parent=stage){let q=mesh(new T.TorusGeometry(r,t,8,36),m,x,y,z,parent);q.rotation.x=Math.PI/2;return q;}
 function turnedRing(x,y,z,r,wall,thick,m,parent=stage){
   let ri=r-wall,ro=r,b=thick*.5,bevel=Math.min(wall,thick)*.2;
   let p=[[ri,-b],[ro-bevel,-b],[ro,-b+bevel],[ro,b-bevel],[ro-bevel,b],[ri+bevel,b],[ri,b-bevel],[ri,-b]].map(a=>new T.Vector2(...a));
   return mesh(new T.LatheGeometry(p,48),m,x,y,z,parent);
 }
 function screwHead(x,y,z,r,m,parent=stage){
   let d=cylinder(x,y,z,r,r*.36,m,parent);d.name='slotted_flush_screw';let slot=box(x,y+r*.18,z,r*1.4,.00007,r*.31,dark,parent);slot.userData.nonSolidDecal=true;return d;
 }
 function group(name,x=0,y=0,z=0,p=stage){const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g}
 function segment(a,b,r,m,parent=stage){let d=b.clone().sub(a),me=mesh(new T.CylinderGeometry(r,r,d.length(),8),m,...a.clone().add(b).multiplyScalar(.5).toArray(),parent);me.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return me;}
 // Stream actual dynamic geometry using resident buffers when the topology
 // is unchanged. Prevent thousands of transient WebGL allocations while
 // replaying or testing the 30-minute continuous state.
 function streamed(g,P,U,I){function attr(name,a,size){let x=g.getAttribute(name);if(!x||x.array.length!==a.length){if(name==='position')g.deleteAttribute('normal');g.setAttribute(name,new T.Float32BufferAttribute(a,size));}else{x.array.set(a);x.needsUpdate=true;}}
  attr('position',P,3);attr('uv',U,2);let ix=g.getIndex();if(!ix||ix.array.length!==I.length){g.setIndex(I);}else{ix.array.set(I);ix.needsUpdate=true;}
  g.computeVertexNormals();g.computeBoundingSphere();
 }
 function floor(p){return D.floorHeight(p)}
 const pad=group('A16_036x024',gm.x,gm.h,gm.z);
 // Low-profile recesses. The original large woven green mat is household decor;
 // the 360×240 mm game insert is a separate physical plate at the same floor.
 // Real cutouts: base, upper plate with bored holes and metal recess sleeves.
 // Actual lower cavity: the old solid 1mm base left only 1.10mm
 // clear below a >=1.40mm metal key. Keep the full plate footprint,
 // but four bearing edges and a thin continuous bottom form the well.
 const padBase=group('pressure_moulded_pad_base',0,0,0,pad);
 box(0,.0005,-.064,.36,.001,.112,rubber,padBase);box(0,.0005,.064,.36,.001,.112,rubber,padBase);
 box(-.0965,.0005,0,.167,.001,.016,rubber,padBase);box(.0965,.0005,0,.167,.001,.016,rubber,padBase);
 box(0,.00006,0,.026,.00012,.016,rubber,padBase);
 // Moulded rubber has a shallow 2mm feathered lip, no shiny steel perimeter.
 // Retain exact 360x240 envelope and floor contact at the established y.
 const plateShape=new T.Shape();plateShape.moveTo(-.177,-.117);plateShape.lineTo(.177,-.117);plateShape.lineTo(.177,.117);plateShape.lineTo(-.177,.117);plateShape.closePath();
 for(let p of A.slot){const hole=new T.Path();hole.absarc(p[0]-gm.x,-(p[1]-gm.z),.0066,0,Math.PI*2,true);plateShape.holes.push(hole);}
 // Real central hatch opening; no black sticker over solid rubber.
 const keyCavity=new T.Path();keyCavity.moveTo(-.013,-.008);keyCavity.lineTo(-.013,.008);keyCavity.lineTo(.013,.008);keyCavity.lineTo(.013,-.008);keyCavity.closePath();plateShape.holes.push(keyCavity);
 const top=new T.ExtrudeGeometry(plateShape,{depth:.0013,bevelEnabled:false,curveSegments:40});top.rotateX(-Math.PI/2);
 const topUv=top.attributes.uv,topP=top.attributes.position;for(let i=0;i<topUv.count;i++)topUv.setXY(i,topP.getX(i)/.36+.5,.5-topP.getZ(i)/.24);topUv.needsUpdate=true;
 const plate=mesh(top,[paint,rubber],0,.001,0,pad);plate.name='rubber_pad_with_recesses';
 const lipGeo=new T.BufferGeometry(),lp=[],lu=[],li=[];
 let corners=[[-.18,-.12],[.18,-.12],[.18,.12],[-.18,.12]],inner=[[-.177,-.117],[.177,-.117],[.177,.117],[-.177,.117]];
 for(let i=0;i<4;i++){let p=corners[i],q=inner[i];lp.push(p[0],.00025,p[1],q[0],.0023,q[1]);for(let a of [p,q])lu.push(a[0]/.36+.5,.5-a[1]/.24);}
 for(let i=0;i<4;i++){let a=i*2,b=((i+1)%4)*2;li.push(a,a+1,b,b,a+1,b+1)}
 lipGeo.setAttribute('position',new T.Float32BufferAttribute(lp,3));lipGeo.setAttribute('uv',new T.Float32BufferAttribute(lu,2));lipGeo.setIndex(li);lipGeo.computeVertexNormals();const lip=mesh(lipGeo,paint,0,0,0,pad);lip.name='worn_2mm_tapered_rubber_lip';lip.material.side=T.DoubleSide;
 for(let x of [-.167,.167])for(let z of [-.107,.107]){cylinder(x,.0024,z,.002,.0005,steel,pad);box(x,.0027,z,.0025,.00015,.00035,dark,pad);}
 const slots=[],slotRings=[],palmRings=[];
 for(let i=0;i<3;i++){
  let p=A.slot[i],x=p[0]-gm.x,z=p[1]-gm.z;
  slots[i]=cylinder(x,.0011,z,.006,.00025,dark,pad);slots[i].name='chip_recess_bottom_'+i;
  const sleeve=mesh(new T.CylinderGeometry(.0060,.0060,.00115,48,1,true),steel,x,.00166,z,pad);sleeve.name='machined_recess_inner_wall_'+i;sleeve.material.side=T.DoubleSide;
  let ring=turnedRing(x,.0023,z,.00675,.00090,.00090,brass.clone(),pad);ring.name='chip_recess_rolled_brass_lip_'+i;slotRings.push(ring);
  for(let n=0;n<i+1;n++){const etched=box(x+(n-i/2)*.0028,.00231,z+.009,.00125,.000035,.0018,dark,pad);etched.userData.nonSolidDecal=true;}
 }
 // Recessed sensor ring stays a pale engraved contact until valid. No bloom
 // or green illumination is generated by an invalid palm.
  const light=(c)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0,roughness:.68});
 for(const id of D.order){let p=D.palms[id],x=p[0]-gm.x,z=p[1]-gm.z;const ring=turnedRing(x,.0026,z,.0027,.00082,.00080,light(0x9ba49a),pad);ring.name='palm_'+id;palmRings.push(ring);cylinder(x,.002,z,.00165,.0006,iron,pad);}
 // Genuine keyed bore, not a dark mark over a solid cylinder. The 1.4mm
 // blade cross-section and asymmetric teeth have an open 3×5.2mm keyway.
 const lockShape=new T.Shape();lockShape.absarc(0,0,.0048,0,Math.PI*2,false);
 const lockHole=new T.Path();lockHole.moveTo(-.0015,-.0014);lockHole.lineTo(-.0015,.0038);lockHole.lineTo(.0015,.0038);lockHole.lineTo(.0015,-.0014);lockHole.closePath();lockShape.holes.push(lockHole);
 const lockGeo=new T.ExtrudeGeometry(lockShape,{depth:.0021,bevelEnabled:false,curveSegments:32});lockGeo.rotateX(-Math.PI/2);
 const lock=mesh(lockGeo,brass,A.lock[0]-gm.x,.0014,A.lock[1]-gm.z,pad);lock.name='actual-keyed-lock-bore';
 cylinder(A.lock[0]-gm.x,.0015,A.lock[1]-gm.z,.0035,.0005,dark,pad);
 // Key hatch, slide and spring occupy different volumes (rather than a colour button).
 // Recessed stainless rails support the hatch even while it is fully
 // displaced. A shallow stamped groove forms a grip on the lid itself.
 const keyTray=box(0,.00018,0,.0258,.00012,.0157,iron,pad);keyTray.name='actual_key_cavity_tray';
 for(let z of [-.0082,.0082])box(.014,.0015,z,.055,.00065,.0016,iron,pad);
 const hatch=group('keySlidingHatch',0,.0021,0,pad);box(0,.00038,0,.026,.00076,.016,iron,hatch);
 for(let z=-.004;z<=.004;z+=.002)box(.008,.00079,z,.004,.0001,.00045,dark,hatch);
 // Visible mechanical spring below the key/aperture, remains below pad top.
 const keySpringPoints=[];for(let i=0;i<=45;i++){let a=i/45*Math.PI*10;keySpringPoints.push(V(-.009+i/45*.008,.00055+.0003*Math.sin(a),.0067+.00032*Math.cos(a)));}
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3(keySpringPoints),45,.00012,5,false),steel,0,0,0,pad);
 const key=group('A16_SafetyKey');
 turnedRing(-.004,.001,0,.00415,.00130,.00130,brass,key);box(.003,.001,0,.013,.0014,.0018,brass,key);
 for(let i=0;i<3;i++)box(.004+i*.002,.001,-.0018,.001,.0014,.003,brass,key);
 key.visible=false;
 // Two physical lift rods contact real bottom metal at the ring rim and
 // the stem; rising from the actual tray only after the lid clears.
 const liftPins=[[-.004,.0035,.00035],[-.004,-.0035,.00035],[.0091,.00065,.0003],[.0091,-.00065,.0003]].map(([x,z,bottom])=>{const m=cylinder(x,.0002,z,.00065,1,steel,pad);m.name='actual_key_lift_pin';return {m,bottom};});
 function liftKey(reveal){let y=.00006+.00394*Math.max(0,Math.min(1,reveal));for(let {m,bottom} of liftPins){let top=y+bottom-.00012,base=.00024;let h=Math.max(.00002,top-base);m.scale.y=h;m.position.y=base+h/2;}}
 liftKey(0); // Unit cylinders must start inside the well, even before the first update.
 // Refuge: actual separate transparent leaf and rigid frame, not a solid glass box.
 const ref=group('A15.05_Refuge',pod.x,0,pod.z),hw=pod.w/2,hd=pod.d/2;
 // Plywood base, bolted aluminium uprights, clear acrylic panels with metal glazing channels.
 box(0,.0025,0,.12,.005,.125,wood,ref);
 // The plinth is laminated plywood, with the end grain visible along the
 // two side edges only; no added obstacle along the pressure/exit ramps.
 for(let z of [-.0622,.0622])for(let i=0;i<5;i++)box(0,.0006+.0008*i,z,.119,.00044,.00018,i%2?edgeLight:endGrain,ref);
 for(let x of [-.0597,.0597])for(let i=0;i<5;i++)box(x,.0006+.0008*i,0,.00018,.00044,.124,i%2?edgeLight:endGrain,ref);
 // Unobstructed egress off the 5mm plinth: keep the ramp offset from the
 // lever. The floor profile in FirstLive uses these same endpoints.
 const rampShape=new T.Shape();rampShape.moveTo(-.090,0);rampShape.lineTo(-.060,0);rampShape.lineTo(-.060,.005);rampShape.closePath();
 const exitRampGeo=new T.ExtrudeGeometry(rampShape,{depth:.034,bevelEnabled:false});exitRampGeo.translate(0,0,.011);
 function rampGrain(g){const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/.20+.61,p.getZ(i)/.060+.52);u.needsUpdate=true;}
 rampGrain(exitRampGeo);const exitRamp=mesh(exitRampGeo,wood,0,0,0,ref);exitRamp.name='refugeExitRamp';
 // Thin elastomer panel seals distinguish clear acrylic edges from metal.
 const seal=mat(0x43494a,.93);
 for(let z of [-hd,hd])box(0,.0065,z,.077,.002,.0022,seal,ref);
 box(hw,.0065,0,.0022,.002,.096,seal,ref);
 // Channels reveal the ground/milky 1.5mm plate edge; all strips remain
 // translucent rather than opaque obstacles in the sight probe.
 for(let z of [-hd,hd])box(0,.0548,z,.073,.00075,.00175,frosted,ref);
 for(let z of [-hd,hd])box(hw,.030,z,.0016,.047,.0015,frosted,ref);

 for(let x of [-.052,.052])for(let z of [-.054,.054]){cylinder(x,.0052,z,.0023,.0008,steel,ref);box(x,.0057,z,.0024,.00017,.00045,dark,ref);}
 for(let z of [-hd,hd])box(0,.030,z,pod.w,.050,.0015,glass,ref);
 box(hw,.030,0,.0015,.050,pod.d,glass,ref);
 for(let x of [-hw,hw])for(let z of [-hd,hd])box(x,.031,z,.0036,.055,.0036,steel,ref);
 // Roof is an open metal perimeter, so occupants and the actual sliding gate remain visible.
 for(let x of [-hw,hw])box(x,.057,0,.004,.003,.103,iron,ref);
 for(let z of [-hd,hd])box(0,.057,z,.081,.003,.004,iron,ref);
 box(0,.0575,0,.073,.0015,.092,glass,ref);
 // Rail and counterweighted lift. Actual 60mm gate travel remains captured to the rails.
 for(let z of [-.050,.050]){
    // Extruded U channel welded to rear spine, with open sliding track.
    // All outer envelopes and internal carriage / door clearances retained.
    box(-hw-.001,.062,z,.0055,.114,.0012,iron,ref);
    for(let f of [-1,1])box(-hw-.001,.062,z+f*.0018,.0055,.114,.0012,iron,ref);
    box(-hw-.004,.062,z,.0014,.114,.0016,steel,ref);
    box(-hw+.002,.062,z,.0014,.114,.0016,steel,ref);
    for(let y of [.011,.108]){let c=cylinder(-hw-.0035,y,z,.00095,.00055,steel,ref);c.rotation.z=Math.PI/2;}
 }
 box(-hw,.119,0,.009,.006,.107,iron,ref);
 const door=group('refugeSlidingLeaf',-hw,.005,0,ref);
 box(0,.0275,0,.0018,.052,.093,glass,door);
 // Frosted edge is part of the leaf, travels with it and never becomes
 // a second static, visually 'closed' panel after the rail rises.
 for(let z of [-.045,.045])box(0,.0275,z,.0019,.048,.00075,frosted,door);
 for(let z of [-.047,.047]){box(0,.0275,z,.0034,.055,.0034,steel,door);box(0,.048,z,.0058,.009,.0068,brass,door);for(let y of [.0444,.0516]){let m=cylinder(-.0032,y,z,.0008,.0005,steel,door);m.rotation.z=Math.PI/2;}}
 box(0,.0014,0,.003,.0028,.096,iron,door);box(0,.0535,0,.003,.003,.096,iron,door);
 // One fixed-axis 11mm pulley: both vertical tangents occupy the
 // same X-Y plane at z=.051. A real continuous cable wraps the upper
 // half-circle. Cable length is conserved by equal/opposite gate travel.
 const cableMat=mat(0x454744,.79,.56),wheel=group('gate_cable_pulley',-hw-.0055,.122,.051,ref);
 const wheelHub=cylinder(0,0,0,.0046,.0025,iron,wheel);wheelHub.rotation.x=Math.PI/2;
 for(let z of [-.0013,.0013]){let flange=cylinder(0,0,z,.00575,.00055,steel,wheel);flange.rotation.x=Math.PI/2;}
 for(let k=0;k<4;k++){let a=k*Math.PI/2;const inset=cylinder(Math.cos(a)*.003,Math.sin(a)*.003,.0016,.00066,.0001,dark,wheel);inset.rotation.x=Math.PI/2;}
 const axlePin=cylinder(-hw-.0055,.122,.051,.00110,.0046,steel,ref);axlePin.rotation.x=Math.PI/2;
 const arc=[];for(let i=0;i<=24;i++){let a=Math.PI*i/24;arc.push(new T.Vector3(-hw-.0055+.0055*Math.cos(a),.122+.0055*Math.sin(a),.051));}
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3(arc),24,.00031,6,false),cableMat,0,0,0,ref);
 const cable=cylinder(-hw,.083,.051,.00031,.055,cableMat,ref);
 const counterCable=cylinder(-hw-.011,.104,.051,.00031,.038,cableMat,ref);
 cable.name='gate_door_tangent_cable';counterCable.name='gate_counter_tangent_cable';
 const anchor=box(0,.0531,.0497,.002,.0022,.0049,steel,door);anchor.name='gate_cable_eye_plate';
 const eye=torus(0,.0541,.051,.00076,.00022,steel,door);eye.rotation.x=0;
 const counter=box(-hw-.011,.095,.051,.009,.015,.008,iron,ref);
 // Pivot, 17 mm arm, 1.6 mm stroke, spring and fixed pressure contact.
 const bx=A.lever[0]+.017,bz=A.lever[1];
 box(bx-.012,.0025,bz,.041,.005,.024,wood);
 const pressRampShape=new T.Shape();pressRampShape.moveTo(-.028,0);pressRampShape.lineTo(-.0155,0);pressRampShape.lineTo(-.0155,.005);pressRampShape.closePath();
 const pressRampGeo=new T.ExtrudeGeometry(pressRampShape,{depth:.024,bevelEnabled:false});pressRampGeo.translate(0,0,-.012);
 rampGrain(pressRampGeo);const pressRamp=mesh(pressRampGeo,wood,A.lever[0],0,bz);pressRamp.name='rescuePressureBoardEntry';

 for(let z of [-.007,.007])box(bx,.0107,bz+z,.008,.010,.003,iron);
 const pin=cylinder(bx,.0141,bz,.0021,.017,steel);pin.rotation.x=Math.PI/2;
 const lever=group('rescueLeverPivot',bx,.0141,bz);
 box(-.009,.0013,0,.024,.0026,.006,steel,lever);
 const handle=box(-.017,.0025,0,.018,.002,.009,brass,lever);
 for(let i=0;i<7;i++)box(-.024+i*.0024,.00355,0,.0008,.0003,.008,rubber,lever);
 const springPts=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*12;springPts.push(V(bx-.013+.0021*Math.cos(a),.0055+.0068*i/96,bz+.0021*Math.sin(a)));}
 const spring=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(springPts),96,.00033,6,false),steel);
 const contact=box(bx-.014,.009,bz,.006,.003,.010,iron);
 const ringX=A.lever[0]-.010,ringZ=A.lever[1]-.009;
 turnedRing(ringX,.00505,ringZ,.0049,.0014,.0009,iron);
 const leverRing=turnedRing(ringX,.0054,ringZ,.0043,.00068,.00055,new T.MeshStandardMaterial({name:'recessed_rescue_signal_glass',color:0xaeb6b2,emissive:0xaeb6b2,emissiveIntensity:0,roughness:.63}));
 for(let dx of [-.010,.013])for(let dz of [-.009,.009])screwHead(bx-.014+dx,.00505,bz+dz,.0012,steel);
  const clockCanvas=document.createElement('canvas');clockCanvas.width=512;clockCanvas.height=216;const cg=clockCanvas.getContext('2d'),clockTex=new T.CanvasTexture(clockCanvas);clockTex.colorSpace=T.SRGBColorSpace;
 const clockMount=group('A24_dualClock',pod.x-.072,.092,pod.z+.071);clockMount.rotation.y=-Math.PI/3;segment(V(pod.x-.040,.092,pod.z+.050),V(pod.x-.072,.092,pod.z+.071),.00135,steel);
 // Smaller framed dual display, visibly mechanically linked to the rail.
 // Digits retain the same real state; macro framing preserves legibility.
 clockMount.scale.setScalar(.84);box(0,0,-.004,.008,.018,.006,steel,clockMount);
 box(0,0,-.001,.049,.022,.003,iron,clockMount);box(0,0,.00045,.047,.0204,.0005,rubber,clockMount);
 // Transflective LCD under a thin real face coating, not an
 // unlit screen pasted into a shadowed refuge. Actual timer canvas and
 // digit/state contrast remain; very low screen backlight supports
 // legibility in the desk shadow without a fake room light.
 const lcdMat=new T.MeshPhysicalMaterial({name:'refuge_transflective_dual_lcd',map:clockTex,roughness:.64,metalness:0,clearcoat:.13,clearcoatRoughness:.38,emissive:0xffffff,emissiveMap:clockTex,emissiveIntensity:.22,envMapIntensity:.16});
 mesh(new T.PlaneGeometry(.045,.0187),lcdMat,0,0,.00076,clockMount).name='refuge_real_dual_clock_face';
 for(let x of [-.0235,.0235]){let s=cylinder(x,0,.00072,.00062,.00015,steel,clockMount);s.rotation.x=Math.PI/2;}
 let clockKey='';
 function renderClock(q){let main=q.ruleDemo?.active?0:Math.max(0,Math.floor(q.t+1e-6)),key=main+' '+Math.ceil(q.rescue)+' '+q.podState+(q.ruleDemo?.active?' demo':'');if(key===clockKey)return;clockKey=key;
  // Readable monochrome LCD, black segmented numerals and tiny status
  // indicator rather than an oversized neon/game-HUD surface.
  cg.fillStyle='#869287';cg.fillRect(0,0,512,216);
  const g=cg.createLinearGradient(0,0,0,216);g.addColorStop(0,'rgba(255,255,238,.18)');g.addColorStop(.8,'rgba(27,34,29,.12)');cg.fillStyle=g;cg.fillRect(0,0,512,216);
  cg.strokeStyle='#535d55';cg.lineWidth=2;cg.strokeRect(8,8,496,200);cg.fillStyle='#28322a';cg.font='25px sans-serif';cg.fillText(q.ruleDemo?.active?'DEMO':'MASTER',22,39);cg.fillText('RESCUE',280,39);cg.strokeStyle='#657168';cg.beginPath();cg.moveTo(263,24);cg.lineTo(263,186);cg.stroke();
  cg.font='bold 70px monospace';const f=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');cg.fillText(f(main),17,144);cg.fillText(String(Math.ceil(q.rescue)).padStart(2,'0'),310,144);
  let ok=q.live?q.podState==='green-open':q.t>=765&&q.t<790;
  cg.beginPath();cg.arc(465,173,12,0,Math.PI*2);cg.fillStyle=ok?'#446e4e':q.rescueActive?'#a47c35':'#666c61';cg.fill();cg.font='17px sans-serif';cg.fillStyle='#424d44';cg.fillText(ok?'UNLATCHED':q.rescueActive?'HOLD':'STANDBY',296,179);
  clockTex.needsUpdate=true;}
 const hook=group('laceReleaseHook',A.hook[0],.006,A.hook[1]);
 // The release hook has a pinned shallow throat, wooden block and keeper.
 // It is not a free-standing floating gold cuboid. Keep the contact pose.
 // Grounded 6mm wood plinth, with upper actuator kept at the original
 // hand-contact height. A downward keeper reaches the trailing floor lace.
 box(-.003,-.003,0,.019,.006,.008,wood,hook);box(0,0,0,.013,.003,.008,wood,hook);
 let hookFinger=box(.004,0,0,.004,.0114,.003,iron,hook);hookFinger.name='ThirdLaceKeeper';hookFinger.rotation.z=-.35;
 const hookPivot=cylinder(.003,.002,0,.0009,.004,steel,hook);hookPivot.rotation.x=Math.PI/2;
 box(-.008,.0002,0,.011,.0024,.008,wood,hook);box(-.012,.004,0,.008,.003,.006,brass,hook);
 box(-.012,.004,-.0036,.003,.0015,.0020,brass,hook);const releasePin=cylinder(-.012,.004,-.0045,.0012,.003,steel,hook);releasePin.name='ThirdLaceReleasePin';
 for(let x of [-.004,.003])cylinder(x,.0016,0,.00075,.00035,steel,hook);
 // HELD explicit diagnostic only. This replaces, rather than overlays, the
 // old rigid hook in live opt-in review. Default director/game stays exact.
 const snagParams=new URLSearchParams(root.location?.search||'').getAll('physicalSnagDiagnostic');
 const snagOptIn=snagParams.length===1&&snagParams[0]==='1'&&root.EP01PhysicalSnagHeld&&thirdView;
 let snagProvider=null,snagLink=null;
 if(snagOptIn){
  snagLink=root.EP01PhysicalSnagHeld.releaseLinkage(T,{trimGround:true,hookNotch:true,notchWall:-.0011,notchSweptOutlet:true,notchLipTip:.0011});
  snagLink.root.position.set(A.hook[0],.006,A.hook[1]);snagLink.root.visible=false;stage.add(snagLink.root);
  snagProvider=root.EP01PhysicalSnagHeld.createProvider(T,D,cast,actors.chen,snagLink,scene);
  Object.assign(thirdView,{physicalSnagEnabled:snagProvider.enabled,physicalSnagBegin:snagProvider.begin,physicalSnagPlan:snagProvider.plan,physicalSnagAfterRender:snagProvider.afterRender,physicalSnagCancel:snagProvider.cancel,physicalSnagReset:snagProvider.dispose,physicalSnagObservedProof:()=>snagProvider.active?.last?.proof||null,physicalSnagObservedMesh:()=>snagProvider.ropeMesh});
 }

 // Sofa opening has a 50×8mm throat. The 6mm axis is geometrically able
 // to pass; the 30mm player cannot. Reference paper tiger on independent board.
 const sf=A.sofa, baseY=floor(sf);
 const cavity=group('A15.03_underside',-3.93,baseY,.35);
 // Rail extensions run into the sofa underside, rather than an isolated free-floating board.
 const underside=linen.clone();underside.name='sofa_dustcover_flax';underside.color.setHex(0x5a4b3a);underside.normalScale.set(.51,.51);underside.envMapIntensity=.13;
 // Continuous underside framing, not a freestanding tabletop. The roof
 // is the dark upholstered dust cover over age-darkened continuous timber
 // members that extend through the rear cut boundary, under the sofa.
 const roof=box(-.120,.073,0,.393,.006,.222,underside,cavity);roof.name='sofa_continuous_underbody_dust_cover';
 for(let z of [-.105,.105]){
  const beam=box(-.178,.057,z,.358,.027,.027,agedWood,cavity);beam.name='sofa_continuous_longitudinal_frame';
  box(-.155,.035,z,.048,.008,.035,iron,cavity);
  // Seat webbing is hidden behind the wood rails, tightly fixed.
  box(-.141,.071,z,.281,.002,.021,underside,cavity);
 }
 box(-.023,.064,0,.009,.025,.218,agedWood,cavity);
 // The original upholstery underside continues behind and between rails.
 // A sewn dust-cover mesh gently sags only within the interior roof volume.
 const dustP=[],dustUV=[],dustI=[],du=28,dv=12;
 for(let j=0;j<=dv;j++)for(let i=0;i<=du;i++){let u=i/du,v=j/dv,x=-.314+.29*u,z=-.094+.188*v,y=.069-.0037*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)-.0007*Math.sin(9*Math.PI*u)*Math.sin(Math.PI*v);dustP.push(x,y,z);dustUV.push(x/.025,z/.025);if(i&&j){let k=j*(du+1)+i;dustI.push(k,k-1,k-du-2,k,k-du-2,k-du-1)}}
 const dustG=new T.BufferGeometry();dustG.setAttribute('position',new T.Float32BufferAttribute(dustP,3));dustG.setAttribute('uv',new T.Float32BufferAttribute(dustUV,2));dustG.setIndex(dustI);dustG.computeVertexNormals();const dustMaterial=underside.clone();dustMaterial.side=T.DoubleSide;mesh(dustG,dustMaterial,0,0,0,cavity).name='stapled_sagging_dustcloth';
 // Old steel staple U profiles follow the actual hem, not the empty roof.
 for(let z of [-.098,.098])for(let k=0;k<12;k++){let x=-.305+k*.023;box(x,.0654,z,.0045,.00065,.0011,steel,cavity);for(let sign of [-1,1])box(x+sign*.0019,.0646,z,.0007,.0027,.0008,steel,cavity)}
 for(let z of [-.105,.105]){box(-.132,.027,z,.028,.054,.027,agedWood,cavity);box(-.132,.0015,z,.030,.003,.029,rubber,cavity);for(let j=0;j<2;j++){let screw=cylinder(-.115,.025+j*.020,z,.0016,.0014,steel,cavity);screw.rotation.z=Math.PI/2;}}
 // Back lining is behind the protected recess. The tiger illustration remains
 // in shadow, facing the physical opening, as in the actual reference.
 box(-.12,.032,0,.012,.064,.22,agedWood,cavity);
 for(let k=0;k<4;k++)box(-.085+k*.045,.058,0,.010,.004,.218,iron,cavity);
 for(let z of [-.042,.042])box(.066,.022,z,.008,.044,.033,agedWood,cavity);
 // fixed lintel bottom exactly 8mm; no enlargement of the tested throat.
 box(.066,.011,0,.008,.006,.050,agedWood,cavity);
 const flap=group('hingedFlap',.060,.009,0,cavity);box(.011,0,0,.022,.0018,.050,wood,flap);
 // Short separate knuckles, pin, leaf and countersunk heads communicate
 // a functioning hinge, while preserving the original rotation axis.
 for(let k=0;k<5;k++){let h=cylinder(.060,.009,-.020+k*.010,.0018,.0097,k%2?iron:brass,cavity);h.rotation.x=Math.PI/2;}
 const hingePin=cylinder(.060,.009,0,.00095,.050,steel,cavity);hingePin.rotation.x=Math.PI/2;
 for(let z of [-.019,-.006,.006,.019]){let plate=box(.004,.00105,z,.006,.0003,.005,iron,flap);let screw=cylinder(.005,.00128,z,.0008,.00020,steel,flap);}
 const notchFocus=group('liveNotchObservation',-.001,0,0,cavity),focusMat=new T.MeshBasicMaterial({color:0xf0c372});
 for(let z of [-.025,.025]){box(.069,.013,z,.002,.008,.00045,focusMat,notchFocus);box(.069,.017,z+(z>0?-.003:.003),.002,.00045,.006,focusMat,notchFocus);}
 notchFocus.visible=false;
 
 const paper=mat(0xd3bd91,.98,0,{map:TX.under_sofa_tiger,name:'aged_tiger_paper'});
 // Feather the print into the backing, clear the photographed support
 // and keep only one three-dimensional rotor at the opening.
 if(paper.map?.image){
   const c=document.createElement('canvas');c.width=384;c.height=224;
   const g=c.getContext('2d'),a=g.createLinearGradient(0,0,384,0),b=g.createLinearGradient(0,0,0,224);
   for(let f of [a,b])for(let [t,v] of [[0,0],[.08,1],[.88,1],[1,0]])f.addColorStop(t,'rgba(255,255,255,'+v+')');
   g.fillStyle=a;g.fillRect(0,0,384,224);g.globalCompositeOperation='destination-in';g.fillStyle=b;g.fillRect(0,0,384,224);
   g.globalCompositeOperation='destination-out';g.fillStyle='#fff';g.beginPath();g.moveTo(262,221);g.lineTo(384,137);g.lineTo(384,224);g.closePath();g.fill();
   g.globalCompositeOperation='source-in';g.drawImage(paper.map.image,0,0,384,224);
   paper.map=new T.CanvasTexture(c);paper.map.colorSpace=T.SRGBColorSpace;paper.transparent=true;paper.depthWrite=false;
 }
 const paperGeom=new T.PlaneGeometry(.09,.052);let tiger=mesh(paperGeom,paper,-.113,.035,0,cavity);tiger.rotation.y=Math.PI/2;
 // Slight lifted paper corners and old pinheads, at the existing rear wall.
 for(let z of [-.041,.041])for(let y of [.011,.059]){let p=cylinder(-.112,y,z,.0009,.00035,iron,cavity);p.rotation.z=Math.PI/2;}
 // The throat has a true 8mm lower lintel; spindle's common axis is Z, roll radius 3.0mm.
 const clothRamp=box(.105,.0030,0,.080,.001,.050,linen,cavity);clothRamp.rotation.z=.055;
 // Re-aim the first tumbler bevel reflection at the actual cloth edge.
 const foil=group('live_reflector_tab',-3.56,.019,.35);
 // Metallic film faces outward; paper/heavy-wrapper backing remains distinct.
 // Reflection solver continues to use the exact centre and plane normal.
 const foilTab=box(0,0,0,.016,.0012,.016,brass,foil);foilTab.name='live_reflector_rotating_surface';
 box(0,-.00058,0,.0158,.00012,.0158,mat(0xb4a089,.94),foilTab);
 const filmMat=brushed(0xbfc0aa,1,.22);box(0,.00059,0,.0158,.00008,.0158,filmMat,foilTab);
 box(0,-.0065,0,.004,.013,.004,iron,foil);foil.visible=false;
 const liveRampGeo=new T.BufferGeometry(),liveRamp=mesh(liveRampGeo,linen,0,0,0,stage);liveRamp.name='live_tensioned_cloth';liveRamp.visible=false;
 let liveClothShape=null;
 function updateCloth(pressed,tension){
  const amount=Math.max(0,Math.min(1,Number(pressed))),key=[amount,!!tension];if(liveClothShape&&liveClothShape[0]===key[0]&&liveClothShape[1]===key[1])return;liveClothShape=key;
  const P=[],uv=[],idx=[],nx=24,nz=12,layer=(nx+1)*(nz+1);
  for(let side=0;side<2;side++)for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
   const u=i/nx,v=j/nz,x=-3.865+.080*u,width=.050+.025*u*u,z=.35+(v-.5)*width;
   // Central running surface matches the 6mm shaft support equation; the
   // outer edge lifts in slack and settles against the paw when pressed.
   const edge=Math.pow(Math.abs(v-.5)*2,3),y=floor([x,z])+.0013+.0044*u+(.005+(.0002-.005)*amount)*Math.sin(u*Math.PI/2)*edge+(tension?0:.0025)*Math.sin(Math.PI*u)*(1-edge)-side*.0009;
   P.push(x,y,z);uv.push(u*.080/.025,v*width/.025);if(i&&j){let k=side*layer+i*(nz+1)+j;if(!side)idx.push(k,k-1,k-nz-2,k,k-nz-2,k-nz-1);else idx.push(k,k-nz-2,k-1,k,k-nz-1,k-nz-2)}
  }
  // Close the fabric hem faces (0.9mm folded edge); the upper support
  // vertices used for the actual paw and rolling throat remain unchanged.
  for(let i=0;i<nx;i++)for(let j of [0,nz]){let a=i*(nz+1)+j,b=(i+1)*(nz+1)+j,c=a+layer,e=b+layer;idx.push(a,c,b,b,c,e);}
  for(let j=0;j<nz;j++)for(let i of [0,nx]){let a=i*(nz+1)+j,b=a+1,c=a+layer,e=b+layer;idx.push(a,b,c,b,e,c);}
  streamed(liveRampGeo,P,uv,idx);
 }
 
 // fixed turning roller routes the cloth, and the wood frame is held by threaded metal fasteners.
 const fulcrum=cylinder(.085,.007,.036,.004,.014,steel,cavity);cylinder(.085,.0008,.036,.007,.0016,iron,cavity);
 for(let z of [-.041,.041])for(let y of [.012,.035]){const screw=cylinder(.071,y,z,.0016,.002,steel,cavity);screw.rotation.z=Math.PI/2;}
 
 const spool=group('A15_transportAxis42mm'),roll=group('spindleAxialRoll',0,.003,0,spool);
 // Custom cylindrical UV: grain runs along the shaft, not as a tiny
 // repeated rectangular plank; end caps show turned rings and pin heads.
 const shaftGeo=new T.CylinderGeometry(.0028,.0028,.037,48);
 const shaftUv=shaftGeo.attributes.uv,shaftN=shaftGeo.attributes.normal,shaftP=shaftGeo.attributes.position;
 for(let i=0;i<shaftUv.count;i++)if(Math.abs(shaftN.getY(i))>.9)shaftUv.setXY(i,shaftP.getX(i)/.04+.5,shaftP.getZ(i)/.04+.5);else shaftUv.setXY(i,shaftUv.getY(i)*.037/.20,shaftUv.getX(i)*.0176/.060);
 shaftUv.needsUpdate=true;const barrel=mesh(shaftGeo,[wood,endMaterial(wood),endMaterial(wood)],0,0,0,roll);barrel.rotation.x=Math.PI/2;barrel.name='turned_wooden_shaft_real_end_grain';
 // Turned ferrules actually surround the steel axle pin. Former cap
 // was a solid cylinder overlapping a coplanar pin face; preserve the
 // 6mm rolling diameter and 42mm axial envelope with a real 2.5mm bore.
 const collarProfile=[[.00125,-.00125],[.00288,-.00125],[.003,-.00113],[.003,.00113],
 [.00288,.00125],[.00250,.00125],[.00245,.00119],[.00240,.00125],[.00166,.00125],
 [.00160,.00119],[.00154,.00125],[.00125,.00125],[.00125,-.00125]].map(a=>new T.Vector2(...a));
 for(let z of [-.01975,.01975]){let cap=mesh(new T.LatheGeometry(collarProfile,48),brass,0,0,z,roll);cap.name='machined_brass_ferrule_open_bore';cap.rotation.x=z>0?Math.PI/2:-Math.PI/2;
  let pin=cylinder(0,0,z,.0012,.0025,steel,roll);pin.name='flush_steel_axle_pin';pin.rotation.x=Math.PI/2;
 }
 // Asymmetric longitudinal mark makes contact-driven rolling visually traceable.
 let mark=box(0,.00273,0,.00058,.00016,.035,dark,roll);mark.name='shaft_longitudinal_witness_mark';
 function spoolPose(t){
  const p=D.propSpool(t),kin=D.spoolKinematicsAt(t),yaw=kin.yaw;
  roll.rotation.z=kin.spin;
  const base=D.directorShaftAt(t).base;
  spool.rotation.y=yaw;spool.position.set(p[0],base,p[1]);
 }
  const cloth=group('A15_wovenTransportBelt');
 // Closed linen loop hangs onto a shallow wooden barb beside the chair.
 // It is a physical hook with a tapered shoulder, not a detached gold ring.
 // Third module owns its real chair-foot attachment. Do not create the
 // old unsupported .982m barb when a physical third mechanism is present.
 if(!thirdView){const loop=torus(1.485,.010,1.64,.007,.0008,linen);loop.name='third_chip_linen_loop';
 const barb=box(1.50,.013,1.64,.006,.018,.007,agedWood);barb.name='chair_foot_wooden_barb';
 const barbFoot=box(1.504,.0018,1.64,.015,.0036,.013,wood);
 const barbPin=cylinder(1.501,.007,1.64,.0011,.0062,steel);barbPin.rotation.z=Math.PI/2;}
 let beltGeo=new T.BufferGeometry(),beltMesh=mesh(beltGeo,linen,0,0,0,cloth);
 const towGeo=new T.BufferGeometry(),tow=mesh(towGeo,linen);tow.name='firstAxleFoldedTowLoop';tow.visible=false;
 const gripLoop=torus(0,0,0,.0032,.0007,linen);gripLoop.visible=false;
 const slingGeo=new T.BufferGeometry(),sling=mesh(slingGeo,linen),carrierTetherGeo=new T.BufferGeometry(),carrierTether=mesh(carrierTetherGeo,linen);sling.name='directorAxleLiftOppositeEnd';carrierTether.name='directorPocketPhysicalTether';sling.visible=carrierTether.visible=false;
 function drawTow(a,b,geometry=towGeo,loop=gripLoop){
   a=V(...a);b=V(...b);let P=[],uv=[],idx=[],rows=10,cols=5,delta=b.clone().sub(a),len=delta.length(),l=Math.hypot(delta.x,delta.z)||1,nx=-delta.z/l*.0035,nz=delta.x/l*.0035;
   // Gravity drape decreases as the actual hand-to-shaft chord tightens.
   // Endpoints are the unmodified controller contacts. The strip has two
   // real surfaces and a folded hem; its sag is not the contact solver.
   let sag=Math.max(.0004,Math.min(.0028,(.038-len)*.060));
   for(let i=0;i<=rows;i++){let t=i/rows,v=a.clone().lerp(b,t);v.y=Math.max(Math.min(a.y,b.y)-.00025,v.y-sag*Math.sin(Math.PI*t));for(let j=0;j<cols;j++){let u=j/(cols-1),f=1-2*u;P.push(v.x+nx*f,v.y-.00018*Math.pow(Math.abs(f),4),v.z+nz*f);uv.push(u*.007/.025,t*len/.025);if(i&&j){let k=i*cols+j;idx.push(k-cols-1,k-cols,k,k-cols-1,k,k-1)}}}
   let N=P.length/3,faces=idx.slice();for(let i=0;i<N;i++){P.push(P[i*3],P[i*3+1]-.00030,P[i*3+2]);uv.push(uv[i*2],uv[i*2+1]);}for(let i=0;i<faces.length;i+=3)idx.push(faces[i]+N,faces[i+2]+N,faces[i+1]+N);
   for(let i=0;i<rows;i++)for(let j of [0,cols-1]){let k=i*cols+j;idx.push(k,k+N,k+cols,k+cols,k+N,k+N+cols)}
   streamed(geometry,P,uv,idx);if(loop)loop.position.copy(b);
 }
 // 01-17. The 25 mm strip ahead of the axle stays on the chair barb.
 // Draw on the two folded ends of the existing sling behind the axle.
 const beat=(t,a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x);};
 const returnPoses=new Map();
 function handoffAt(t,id){
   if(!returnPoses.has(t))returnPoses.set(t,D.sample(t).players);
   return returnPoses.get(t)[id];
 }
 function pullingPose(t,id,pose){
   const h=pose.handTargetWorld;
   if(id==='chen'&&t<1608.6){
     const u=beat(t,1608,1608.6),p=handoffAt(1607.9999,id);
     pose.yaw=p.yaw+(pose.yaw-p.yaw)*u;pose.amount*=u;
     h.lerp(pose.position.clone().add(V(-.003,.015,.003)),1-u);
   }
   // Take up slack three times. Aye's other hand still aims the eyelet.
   for(const start of [1611.7,1613.8,1615.9]){
     const pull=beat(t,start,start+.8)*(1-beat(t,start+1.1,start+1.9));
     h.x-=.0032*pull;h.y+=.0015*pull;
   }
   // Come up with the same end before each existing return grip takes
   // over. Use the director's actual handoff, even after a backward seek.
   const end=id==='chen'?1626:1631;
   if(t>end-.8 && t<end){
     const u=beat(t,end-.8,end),next=handoffAt(end,id);
     h.lerp(V(...next.target),u);
     pose.yaw+=u*(Math.atan2(next.target[0]-next.p[0],next.target[2]-next.p[1])-pose.yaw);
     pose.kind=u<.8?'prone':'hold';pose.amount=u<.8?.95*(1-u/.8):(u-.8)*5;
   }
   if(id==='chen'&&t>1630.5){
     const u=beat(t,1630.5,1631),rest=handoffAt(1631,id);
     h.lerp(V(...rest.bridge.target),u);
     pose.yaw+=u*(rest.yaw-pose.yaw);
     pose.kind=u<.2?'hold':'prone';pose.amount=u<.2?1-5*u:.95*(u-.2)/.8;
   }
 }
 function drawSharedTow(q){
   // Unwind the far fold only after it clears Lin's shoes. Chen steers
   // the return alone past Ji before Aye takes up his end in the aisle.
   const t=q.t,span=beat(t,1608,1608.40)-beat(t,1626.1,1626.75)+beat(t,1628.5,1629.15);
   const other=beat(t,1611.25,1611.70)*(1-beat(t,1630.50,1631));
   const grip=id=>cast.handWorld(actors[id],'R');
   const end=z=>spool.localToWorld(V(0,.0045,z));
   const front=end(-.0205),back=q.directorTow?V(...q.directorTow.shaftAnchor):end(.0205);
   const aye=front.clone().lerp(grip('aye'),span),chen=back.clone().lerp(grip('chen'),other);
   tow.visible=gripLoop.visible=span>0;
   sling.visible=other>0;
   if(tow.visible)drawTow(front.toArray(),aye.toArray());
   if(sling.visible)drawTow(back.toArray(),chen.toArray(),slingGeo,null);
 }
 const selvage=linen.clone();selvage.name='double_fold_woven_selvage';selvage.color.setHex(0xbaa78d);beltMesh.material=[linen,selvage];
 function beltLine(path){let P=[],uv=[],indices=[],dist=0,F=[1,.95,.86,.52,0,-.52,-.86,-.95,-1],cols=F.length,rows=path.length,layer=cols*rows,mi=[];
  // Real 25mm body, 1.75mm folded selvage, thickness .32mm.
  for(let i=0;i<rows;i++){const a=path[i],pre=path[Math.max(0,i-1)],next=path[Math.min(rows-1,i+1)];if(i)dist+=Math.hypot(a[0]-pre[0],a[1]-pre[1]);let dx=next[0]-pre[0],dz=next[1]-pre[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*.0125,nz=dx/l*.0125,y=a.length>2?a[2]:floor(a)+.00065;
   for(let j=0;j<cols;j++){let f=F[j],u=(1-f)*.5,yy=y-.00020*Math.pow(Math.abs(f),4);P.push(a[0]+nx*f,yy,a[1]+nz*f);uv.push(u,dist/.025);if(i&&j){let k=i*cols+j;indices.push(k-cols-1,k-cols,k,k-cols-1,k,k-1);mi.push(j<=2||j>=cols-1?1:0,j<=2||j>=cols-1?1:0)}}
  }
  for(let i=0;i<layer;i++){P.push(P[i*3],P[i*3+1]-.00032,P[i*3+2]);uv.push(uv[i*2],uv[i*2+1]);}
  const topFaces=indices.slice(),topMat=mi.slice();for(let i=0;i<topFaces.length;i+=3){indices.push(topFaces[i]+layer,topFaces[i+2]+layer,topFaces[i+1]+layer);mi.push(topMat[i/3]);}
  for(let i=0;i<rows-1;i++)for(let j of [0,cols-1]){let a=i*cols+j,b=a+cols;indices.push(a,a+layer,b,b,a+layer,b+layer);mi.push(1,1)}
  streamed(beltGeo,P,uv,indices);
  beltGeo.clearGroups();let starts=0;for(let i=1;i<=mi.length;i++)if(i===mi.length||mi[i]!==mi[starts]){beltGeo.addGroup(starts*3,(i-starts)*3,mi[starts]);starts=i}
 }
 // Distinct chip faces at guide's ring scale, with a gold rim and symbol.
 const pocket=box(0,0,0,.014,.0008,.014,linen);pocket.name='firstChipFlatClothPocket';pocket.visible=false;
 const chipGroups=[];
 for(let i=0;i<3;i++){
  const c=group('chip_'+(i+1));
  // Milled metal token, chamfered edge and recessed dark oxidised enamel.
  // The 9.8mm max diameter and <3.2mm height are retained for the throat.
  const profile=[[0,.00005],[.00460,.00005],[.0049,.00029],[.0049,.00158],[.00470,.00195],[.00418,.00195],[.00418,.00235],[0,.00235]].map(a=>new T.Vector2(...a));
  const body=mesh(new T.LatheGeometry(profile,56),brass,0,0,0,c);body.name='milled_chip_bevels';
  cylinder(0,.00230,0,.00409,.0005,mat([0x576960,0x75604c,0x77734e][i],.91,.10,{name:'muted_token_enamel'}),c);
  // Subtle dark turning groove, no oversized gold candy highlight.
  turnedRing(0,.00220,0,.00468,.00023,.00018,iron,c);
  if(i===0)turnedRing(0,.00277,0,.00260,.00046,.00062,iron,c);
  if(i===1)for(let k=0;k<3;k++){let a=k*Math.PI*2/3;box(Math.cos(a)*.0017,.0028,Math.sin(a)*.0017,.001,.0004,.001,iron,c);}
  if(i===2)box(0,.0028,0,.0027,.0004,.0027,iron,c);
  chipGroups.push(c);
 }
 // Cup and visible local reflection marks; the glass is separate from water.
 const cup=group('A15.06_Cup',A.cups[0],floor(A.cups),A.cups[1]);
 // Compressed woven coaster on the floor, a separate glass with a true
 // thick base and inner wall, plus separate liquid body and meniscus.
 const coasterMaps=surfaceMaps(384,384,(u,v,x,y)=>{
  let X=(u-.5)*2,Y=(v-.5)*2,r=Math.hypot(X,Y),a=Math.atan2(Y,X),coil=r*28+a/(2*Math.PI),thread=Math.abs(Math.sin(Math.PI*coil)),braid=.5+.5*Math.sin(a*68+Math.floor(coil)*1.22),n=hash(x,y);
  let f=(thread-.5)*29+(braid-.5)*14+(n-.5)*9;
  return[139+f,116+f*.94,85+f*.84,.36*thread+.13*braid+.06*n,228+(thread-.5)*20];
 },1.6);
 const coasterMat=mat(0xffffff,1,0,{name:'woven_braided_cup_coaster',map:coasterMaps[0],normalMap:coasterMaps[1],roughnessMap:coasterMaps[2],normalScale:new T.Vector2(.65,.65),envMapIntensity:.18});
 const cork=mat(0x8b7051,.99,0,{map:longWood[0],normalMap:longWood[1],normalScale:new T.Vector2(.25,.3)});
 mesh(new T.CylinderGeometry(.047,.0466,.0038,64),[cork,coasterMat,cork],0,.0019,0,cup);
 // Three compressed outer braided windings close the rim, not a slick puck.
 for(let i=0;i<3;i++)torus(0,.0023+i*.0010,0,.0462-i*.0003,.00045,thread,cup);
 cylinder(0,.00435,0,.046,.0013,coasterMat,cup);
 const cupGlass=new T.MeshPhysicalMaterial({name:'thick_clear_drinking_glass',color:0xd8e3de,roughness:.085,metalness:0,transparent:true,opacity:.095,ior:1.48,clearcoat:.95,clearcoatRoughness:.045,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.25});
 const profile=[[0,0],[.0275,0],[.0323,.001],[.034,.0035],[.0345,.010],[.0377,.086],[.039,.1082],[.0388,.1098],[.0373,.110],[.0368,.1085],[.036,.086],[.0325,.014],[.0318,.0084],[.0284,.0076],[0,.0076]].map(x=>new T.Vector2(...x));
 glassFresnel(cupGlass,.33,.07);
 // Expensive screen-space transmission is reserved for actual close cup
 // inspection; distant room/roaming views retain the cheap Fresnel sheet.
 // It is an approximation, not proof of the third-chip optical ray path.
 cupGlass.thickness=.0026;cupGlass.attenuationColor.setHex(0xe2efe9);cupGlass.attenuationDistance=.80;
 let cupTransmissionOn=false;
 function updateCupOptics(){const c=root.EP01?.camera;if(!c||cupGlass.userData.ep01PhysicalOptics)return;const near=c.position.distanceTo(cup.position)<.54;if(near!==cupTransmissionOn){cupTransmissionOn=near;cupGlass.transmission=near?.82:0;cupGlass.needsUpdate=true;}}
 const cupwall=mesh(new T.LatheGeometry(profile,72),cupGlass,0,.005,0,cup);cupwall.name='cup_single_thick_inner_outer_wall';
 const rimMaterial=cupGlass.clone();rimMaterial.opacity=.27;torus(0,.1147,0,.038,.00042,rimMaterial,cup).name='polished_rounded_glass_lip';
 const liquid=new T.MeshPhysicalMaterial({name:'separate_water_volume',color:0xc7ded9,roughness:.10,metalness:0,transparent:true,opacity:.085,depthWrite:false,side:T.DoubleSide,ior:1.333,envMapIntensity:1.1});
 const waterProfile=[[0,.0126],[.03165,.0126],[.032,.018],[.0346,.056],[.03515,.071],[0,.071]].map(x=>new T.Vector2(...x));
 glassFresnel(liquid,.13,.045);
 mesh(new T.LatheGeometry(waterProfile,64),liquid,0,0,0,cup).name='water_volume_and_surface';
 torus(0,.071,0,.03483,.00034,new T.MeshPhysicalMaterial({color:0xdde9e5,roughness:.055,transparent:true,opacity:.37,depthWrite:false}),cup).name='water_meniscus';
 // A broken lime-residue ring and half-dry contact ring on the coaster.
 const lime=mat(0xe9dcc4,.94,0,{transparent:true,opacity:.32,depthWrite:false});
 let residue=mesh(new T.TorusGeometry(.0314,.00024,5,60,Math.PI*1.56),lime,0,.0129,0,cup);residue.rotation.x=Math.PI/2;residue.rotation.z=.7;
 const wet=mat(0x514d3d,.72,0,{transparent:true,opacity:.27,depthWrite:false});let waterRing=mesh(new T.TorusGeometry(.0398,.00075,5,52,Math.PI*1.65),wet,0,.00513,0,cup);waterRing.rotation.x=Math.PI/2;waterRing.rotation.z=1.8;
 const glints=[group('CupReflection'),group('ShoeReflection')];
 for(let q of glints)mesh(new T.CircleGeometry(.014,28),new T.MeshBasicMaterial({color:0xfff2b4,transparent:true,opacity:.62,depthWrite:false}),0,0,0,q).rotation.x=-Math.PI/2;
 // Borrowed shoe identities are not conflated with Aye's final blocking foot.
 const shoes={};
 for(let [tag,id,side] of [['chengR','cheng','R'],['jiL','ji','L']]){
  const rig=cast.native(actors[id]),foot=side==='R'?rig.footR:rig.footL,original=foot.children.find(o=>o.isMesh&&o.name.endsWith(' shoe'));
  if(!original)continue;
  const prop=original.clone();prop.name='detached_'+tag;stage.add(prop);prop.visible=false;
  const bare=mesh(new T.SphereGeometry(.15,16,10),mat(0xd3ad8e,.85),0,0,.06,foot);bare.scale.set(.53,.34,1.22);bare.visible=false;
  shoes[tag]={original,prop,bare,foot,actor:actors[id]};
 }
 const shoeReturnOptIn=new URLSearchParams(location.search).get('shoeFit')==='1';
 const returnFit=shoeReturnOptIn?root.EP01ShoeReturnView?.create(T,D,world,cast,actors,shoes):null;
 const directorEvidence=window.EP01DirectorEvidence?.create(T,stage,D,cast,actors,shoes);
 const wrapper=window.EP01Wrapper?.create(T,stage),pencilSketch=window.EP01PencilSketch?.create(T,stage),assistBelt=window.EP01DirectorAssistBelt?.create(T,stage,linen);
 const lace=group('ChenLace'),laceSegments=Array.from({length:4},()=>mesh(new T.CylinderGeometry(.00028,.00028,1,8),thread,0,0,0,lace));
 // Tie endpoint to the actual visible shoe's top eyelet rather than the
 // root/ankle. Two tight segments wrap around the keeper, with a short end.
 function setLace(a,b){let pts=[a,b.clone().add(V(.0014,.0006,-.00035)),b.clone().add(V(.0011,-.0010,.001)),b.clone().add(V(-.0005,-.0012,.001)),b.clone().add(V(-.0023,-.0018,.0001))];for(let k=0;k<laceSegments.length;k++){let seg=laceSegments[k],x=pts[k],y=pts[k+1],d=y.clone().sub(x);seg.position.copy(x.clone().add(y).multiplyScalar(.5));seg.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());seg.scale.set(1,d.length(),1);}}
 function setColor(m,hex){m.color.setHex(hex);m.emissive?.setHex(hex);}
 let last=null;
 // EP01-only native digit articulation for one isolated montage shot.
 // Clone the original palm geometry, preserve topology/material/length and
 // restore its original identity before every normal actor update/seek.
 function restoreDemoKeyDigits(rig,reuse){const d=rig.ep01DemoKeyDigits;if(!d)return;if(d.mesh.geometry===d.clone)d.mesh.geometry=d.original;if(!reuse){d.clone.dispose();delete rig.ep01DemoKeyDigits;}}
 function fitDemoKeyDigits(rig,spec){
  const mesh=window.EP01MechanicalContact?.armMeshes(rig,'R')?.find(o=>o.name==='lin/R palm');if(!mesh)throw Error('demo native Lin palm unavailable');
  let d=rig.ep01DemoKeyDigits;if(!d){const original=mesh.geometry,p=original.attributes.position,ix=original.index;if(p.count!==338||ix?.count!==1848)throw Error('demo native digit topology changed');
   const parents=Array.from({length:p.count},(_,i)=>i),find=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i];}return i;},join=(a,b)=>{parents[find(a)]=find(b);};for(let i=0;i<ix.count;i+=3){join(ix.getX(i),ix.getX(i+1));join(ix.getX(i),ix.getX(i+2));}
   const groups=new Map();for(let i=0;i<p.count;i++){const k=find(i),list=groups.get(k)||[];list.push(i);groups.set(k,list);}const comp=[...groups.values()];if(comp.map(x=>x.length).join(',')!=='108,55,55,60,45,15')throw Error('demo native anatomical components changed');
   d={mesh,original,clone:original.clone(),positions:Float32Array.from(p.array),thumb:[...comp[1],...comp[4]],index:[...comp[2],...comp[3]],base:[...comp[0],...comp[5]]};rig.ep01DemoKeyDigits=d;
  }if(d.mesh!==mesh||mesh.geometry!==d.original)throw Error('demo native palm identity changed');mesh.geometry=d.clone;const p=d.clone.attributes.position,v=new T.Vector3(),rad=Math.PI/180;p.array.set(d.positions);
  for(const [ids,pivot,angles] of [[d.thumb,V(.019,-.032,-.003),spec.thumb],[d.index,V(.028,-.088,0),spec.index]]){const Q=new T.Quaternion().setFromEuler(new T.Euler(...angles.map(x=>x*rad),'XYZ'));for(const i of ids){v.fromArray(d.positions,3*i).sub(pivot).applyQuaternion(Q).add(pivot);p.setXYZ(i,v.x,v.y,v.z);}}
  p.needsUpdate=true;d.clone.computeVertexNormals();d.clone.computeBoundingBox();d.clone.computeBoundingSphere();mesh.updateWorldMatrix(true,true);
 }
 function render(q,runtime=null){
  last=q;
  let directorPalmId=null;
  if(directorPalmSurfaceFit&&!q.live&&q.t>=1779.65&&q.t<=1800){
   directorPalmId=D.order.find(id=>{const p=q.players[id],a=D.palms[id];return p.kind==='floorPress'&&p.hand==='R'&&p.target&&Math.abs(p.target[0]-a[0])<1e-9&&Math.abs(p.target[2]-a[1])<1e-9&&Math.abs(p.target[1]-(gm.h+.003))<1e-9;})||null;
  }
  let livePalmId=null;
  if(livePalmSurfaceFit&&q.live?.final?.inserted&&q.live.final.active?.action==='pressOwnPalm'){
   const id=q.live.final.active.id,p=q.players[id],mark=D.palms[id];if(mark&&p?.kind==='floorPress'&&p.hand==='R'&&p.target&&Math.abs(p.target[0]-mark[0])<1e-9&&Math.abs(p.target[2]-mark[1])<1e-9&&Math.abs(p.target[1]-(gm.h+.0026))<1e-9)livePalmId=id;
  }
  const fitPalmId=directorPalmId||livePalmId;
  if(fitPalmId){const p=q.players[fitPalmId];q={...q,players:{...q.players,[fitPalmId]:{...p,target:[p.target[0],gm.h+.0026888,p.target[2]]}}};}
  renderClock(q);updateCupOptics();
  // Contact fitting must sample the current rendered sole, never the shoe
  // visibility left over from the previously scrubbed director time.
  // The director timeline and q.shoe use the same detach/rejoin bounds.
  if(!q.live)for(const [tag,s] of Object.entries(shoes)){
   const detached=q.shoe[tag]==='loan';s.original.visible=!detached;s.bare.visible=detached;
  }
  const sharedTow=!q.live&&q.t>=1608&&q.t<1631;
  for(let id of D.ids){const a=actors[id],p=q.players[id],target=p.target?V(...p.target):null;
   let yaw=p.yaw;if(target&&!p.faceLocked){let d=target.clone().sub(V(p.p[0],p.y,p.p[1]));yaw=Math.atan2(d.x,d.z);}
   const rig=cast.native(a);
   if(rig.ep01PalmSurfaceOverride){rig.handPoseOverride=null;rig.ep01PalmSurfaceOverride=false;}
   if(rig.ep01KeyHandOverride){rig.handPoseOverride=null;rig.ep01KeyHandOverride=false;}if(p.keyReceiver||p.keyCarry&&(p.moving||p.amount<.949)){rig.handPoseOverride={R:{elbowPole:V(-1,-.4,-.5)}};rig.ep01KeyHandOverride=true;}
   if(p.keyReceiver&&q.live?.final?.heldRotation){
    const f=q.live.final,side=f.active?.to===id?1-f.gripSide:f.gripSide,kr=new T.Quaternion(...f.heldRotation),invYaw=new T.Quaternion().setFromAxisAngle(V(0,1,0),-yaw);
    const inward=V(0,0,side?1:-1).applyQuaternion(kr).applyQuaternion(invYaw).normalize(),normal=V(0,1,0).applyQuaternion(kr).applyQuaternion(invYaw).normalize(),fore=inward.clone().negate(),axis=fore.clone().cross(normal).normalize(),up=axis.clone().cross(fore).normalize(),desired=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(axis,fore,up));
    rig.handPoseOverride={R:{elbowPole:V(-1,-.4,-.5),quaternion:desired,curl:.42}};
   }
   // Standalone rule illustration only: actual connected thumb/index
   // pinch at the exposed ring, not the old key-centre marker.
   const demoKeyGrip=!q.live&&q.ruleDemo?.phase==='keySeat'&&q.ruleDemo.rimGrip&&id==='lin'?q.ruleDemo.rimGrip:null;
   restoreDemoKeyDigits(rig,!!demoKeyGrip);
   if(demoKeyGrip){
    const kr=new T.Quaternion().setFromAxisAngle(V(0,0,1),q.ruleDemo.keyPose.rotation),invYaw=new T.Quaternion().setFromAxisAngle(V(0,1,0),-yaw),localQ=new T.Quaternion(...demoKeyGrip.keyLocalQuat);
    rig.handPoseOverride={R:{elbowPole:V(...demoKeyGrip.pole),quaternion:invYaw.multiply(kr).multiply(localQ),curl:demoKeyGrip.curl}};rig.ep01KeyHandOverride=true;
   }
   if(id===fitPalmId){rig.handPoseOverride={R:{quaternion:new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI/2).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),-Math.PI/10)),curl:0,elbowPole:V(-.3,1,.1)}};rig.ep01PalmSurfaceOverride=true;}
   rig.lean=p.kind==='reach'?.16:0;
   const pulse=(t,c,w)=>Math.max(0,1-Math.abs(t-c)/w);
   rig.rescueStrain=q.live?(q.rule.rescue.holder===id?Math.min(.45,q.rule.rescue.progress/45*.4)*(1+.12*Math.sin(q.t*6)):0):id==='chen'&&q.t>=720&&q.t<=765?(.60*pulse(q.t,728,2.7)+.25*pulse(q.t,739,2)+.48*pulse(q.t,751,3)+.07*Math.sin(q.t*13)*pulse(q.t,751,3)):0;
   rig.footLiftR=!q.live&&id==='cheng'&&q.t>=1311&&q.t<1410?.13:0;rig.footLiftL=!q.live&&id==='ji'&&q.t>=1311&&q.t<1410?.20:0;

   const pose0={position:V(p.p[0],p.y,p.p[1]),yaw,time:q.live?q.t:(p.poseTime??q.t),kind:p.kind==='floorPress'?(p.target&&p.target[1]-p.y>.012?'kneelPress':'prone'):p.kind,amount:p.keyCarry?(p.amount??1):p.kind==='floorPress'&&!(p.target&&p.target[1]-p.y>.012)?.95:(!q.live?(p.amount??1):1),charges:p.charges,out:p.out,force:true,hand:p.hand,handTargetWorld:target||undefined};
   if(!q.live&&p.deskBrace&&target){const dx=target.x-p.p[0],dz=target.z-p.p[1],l=Math.hypot(dx,dz)||1,left=p.pushBack||p.buckleFlip?(()=>{const sp=q.props.spool,ux=p.p[0]-sp[0],uz=p.p[1]-sp[1],h=Math.hypot(ux,uz)||1;return[p.p[0]+ux/h*.010,p.p[1]+uz/h*.010]})():p.faceLocked?[p.p[0]+Math.cos(yaw)*.009,p.p[1]-Math.sin(yaw)*.009]:[p.p[0]+dz/l*.009-dx/l*.002,p.p[1]-dx/l*.009-dz/l*.002];pose0.handTargetsWorld={L:V(left[0],p.buckleFlip?p.y+.016:D.actorHeight(id,q.t,left)+.0018,left[1]),R:target};}
   if(sharedTow&&(id==='aye'||id==='chen'))pullingPose(q.t,id,pose0);
   const gaitPose=window.EP01ActorRealism?.prepare(T,D,q,id,cast,a,pose0)||pose0;
   const pose=window.EP01DirectorEvidence?.prepare(T,D,q,id,cast,a,gaitPose)||gaitPose;
   cast.update(a,pose);
   // Calibrate the input of the native contact solver, not the game target.
   // Some transitional poses miss by 2-3mm even within reachable space.
   // The measured hand must still touch the unmodified physical target.
   if((q.live||p.transport||p.keyGrip||p.pencilGrip||p.cargoGrip||p.buckleFlip)&&target&&p.hand){let command=target.clone();for(let n=0;n<((p.keyGrip||p.pencilGrip||p.cargoGrip||p.buckleFlip||p.pushBack||p.tighten)?4:2);n++){let h=cast.handWorld(a,p.hand);if(!h)break;let err=target.clone().sub(h);if(err.length()<=((p.keyGrip||p.pencilGrip||p.cargoGrip||p.buckleFlip||p.pushBack||p.tighten)?.0002:.0012)||err.length()>.006)break;command.add(err);let delta=command.clone().sub(target);if(delta.length()>.004)command.copy(target).add(delta.setLength(.004));cast.update(a,{...pose,handTargetWorld:command,...(pose.handTargetsWorld?{handTargetsWorld:{...pose.handTargetsWorld,[p.hand]:command}}:{})});}}
   // The authored return keeps both real grips fixed before release; blend
   // the existing native palm precision loop back in as Cheng takes over.
   const handoffCal=pose._ep01ShoeHandoffCal;
   if(!q.live&&!target&&pose.handTargetsWorld?.L&&(handoffCal??1)>1e-6&&((id==='aye'&&q.t>=1372&&q.t<1628)||(id==='cheng'&&q.t>=1630&&q.t<1759)||Number.isFinite(handoffCal))){const goal=pose.handTargetsWorld.L,command=goal.clone();for(let n=0;n<5;n++){const h=cast.handWorld(a,'L');if(!h)break;const e=goal.clone().sub(h);if(e.length()<.0002||e.length()>.009)break;command.addScaledVector(e,handoffCal??1);const d=command.clone().sub(goal);if(d.length()>.006)command.copy(goal).add(d.setLength(.006));cast.update(a,{...pose,handTargetsWorld:{...pose.handTargetsWorld,L:command}});}}
   window.EP01ActorRealism?.finish(T,D,q,id,cast,a,pose);window.EP01ShoulderContact?.apply(T,q,id,cast,a);if(id==='aye'&&!q.live)directorEvidence?.supportOwnPalmBlock?.(q);if(demoKeyGrip)fitDemoKeyDigits(rig,demoKeyGrip);
  }
  if(snagProvider){
   const reviewLive=q.live?.mode==='third',h=reviewLive?q.live.third?.physicalSnagDiagnostic:null,p=q.players.chen;
   snagLink.root.visible=reviewLive;hook.visible=!reviewLive;
   if(!reviewLive&&snagProvider.active)snagProvider.dispose();
   if(snagProvider.ropeMesh)snagProvider.ropeMesh.visible=reviewLive&&!!h;
   if(!h&&reviewLive&&p&&!p.moving&&typeof runtime?.physicalSnagAvailable==='function')snagProvider.prepareStation(p.p,p.yaw,runtime.physicalSnagAvailable,p.charges);else if(!h)snagProvider.clearPrepared();
   if(h&&p&&typeof runtime?.physicalSnagAvailable==='function'){
    if(h.status==='running'&&h.awaiting)snagProvider.render(h.token,h.index,p.p,p.yaw,runtime.physicalSnagAvailable);
    else snagProvider.hold(h.token,p.p,p.yaw,runtime.physicalSnagAvailable);
   }
  }
  // Stage time drives geometry; repeat/scrub never leaves a stale transform.
  const ps=q.props.spool;let beltPath=null;
  notchFocus.visible=!!q.live?.skill;
  if(q.live){spool.position.set(ps[0],floor(ps)+q.live.support,ps[1]);spool.rotation.y=q.live.yaw;roll.rotation.z=q.live.spin;beltPath=q.live.beltPath;foil.visible=true;foilTab.quaternion.identity();if(q.live.reflection)foilTab.quaternion.setFromUnitVectors(V(0,1,0),V(...q.live.reflection.normal));liveRamp.visible=q.flip>.02;clothRamp.visible=false;if(liveRamp.visible)updateCloth(q.live.pawPressAmount??Number(q.live.pawPressed),!!beltPath);}
  else {spoolPose(q.t);foil.visible=q.t>=52&&q.t<403;foilTab.quaternion.identity();liveRamp.visible=q.t>=88&&q.t<403;clothRamp.visible=!liveRamp.visible;if(liveRamp.visible)updateCloth(q.t>=110&&q.t<380,q.t>=95&&q.t<380);}
  if(!q.live){
  const loading=q.directorLoading,extend=(path,p,y)=>{const a=path.at(-1),dx=p[0]-a[0],dz=p[1]-a[1],d=Math.hypot(dx,dz)||1;
   return [...path,[p[0],p[1],Math.max(floor(p)+.00032,y)],[p[0]+dx/d*.008,p[1]+dz/d*.008,Math.max(floor(p)+.00032,y)]];};
  if(q.t>=70.1&&q.t<403){beltPath=[ps,[-3.861,.35],[-3.849,.371],[-3.845,.386],[-3.835,.389],[-3.791,.389],[-3.791,.35]];
   if(loading?.chip===1&&loading.initial>.001)beltPath=extend([ps,[-3.861,.35]],loading.p,loading.y);}
  else if(q.t>=630&&q.t<790){beltPath=[ps,[4.08,1.58],[4.08,1.34],A.chip2];
   if(loading?.chip===2&&loading.initial>.001)beltPath=extend([ps,[4.08,1.58],[4.08,1.34]],loading.p,loading.y);}
  else if(q.t>=1128&&q.t<1631){const r=q.directorRing.p,dx=1.29-r[0],dz=1.69-r[2],l=Math.hypot(dx,dz)||1;beltPath=[ps,[1.11,1.643],[1.29,1.69],[r[0]+dx/l*.0065,r[2]+dz/l*.0065,r[1]-.00084]];}}
  cloth.visible=!!beltPath;if(beltPath)beltLine(beltPath);
  if(sharedTow)drawSharedTow(q);
  else {
   const towState=q.live||q.directorTow;
   tow.visible=gripLoop.visible=!!towState?.gripTarget;
   sling.visible=!!(tow.visible&&!q.live&&q.directorLift);
   if(sling.visible){drawTow(q.directorLift.ends[0],towState.gripTarget);drawTow(q.directorLift.ends[1],towState.gripTarget,slingGeo,null);}
   else if(tow.visible)drawTow(towState.shaftAnchor,towState.gripTarget);
  }
  carrierTether.visible=!q.live&&!!q.directorCargo?.tether&&q.directorCargo.scale>.05;if(carrierTether.visible)drawTow(q.directorCargo.tether[0],q.directorCargo.tether[1],carrierTetherGeo,null);
  for(let i=0;i<3;i++){let p=q.props.chips[i];// A seated disc rests on the real recessed cup, not on top of the plate.
  chipGroups[i].position.set(p[0],q.chips[i]?gm.h+.0012:!q.live&&q.directorCargo?.chip===i+1&&q.directorCargo.loaded?q.directorCargo.chipY:!q.live&&q.directorLoading?.chip===i+1?q.directorLoading.y:floor(p),p[1]);
   if(!q.live&&q.directorCargo?.chip===i+1&&q.directorCargo.owner){const h=cast.handWorld(actors[q.directorCargo.owner],'R');if(h)chipGroups[i].position.set(...D.directorChipWorld(q.directorCargo,h.toArray()));}
   if(i===0&&q.live){
    // 8mm opening cannot admit a chip stacked on top of a 6mm spindle.
    // A thin flat trailing cloth pocket carries the chip beside the axle.
    if(q.live.chipState==='onAxle')chipGroups[i].position.y=floor(p)+q.live.chipSupport+.0008;
    else if(q.live.chipState==='winding')chipGroups[i].position.y=floor(p)+(q.live.chipSupport+.0008)*(q.live.wind||0);
    else if(q.live.chipState==='held'&&q.live.chipOwner){let h=cast.handWorld(actors[q.live.chipOwner],'R');if(h)chipGroups[i].position.set(h.x,h.y-.0013,h.z);}}
   if(i===1&&q.live?.second){let s=q.live.second;if(['hauling','onAxle'].includes(s.state))chipGroups[i].position.y=s.chipY;else if(s.state==='held'&&s.owner){let h=cast.handWorld(actors[s.owner],'R');if(h)chipGroups[i].position.set(h.x,h.y-.0013,h.z);}}
   if(i===2&&q.live?.third){let s=q.live.third;if(['hauling','onAxle'].includes(s.state)&&Number.isFinite(s.chipY))chipGroups[i].position.y=s.chipY;else if(s.state==='held'&&s.owner){let h=cast.handWorld(actors[s.owner],'R');if(h)chipGroups[i].position.set(h.x,h.y-.0013,h.z);}}
   setColor(slotRings[i].material,q.chips[i]?0x7b9b83:0x98866a);}
  secondView?.render(q);
  pocket.visible=q.live?['winding','onAxle'].includes(q.live.chipState):!!q.directorCargo;
  if(pocket.visible){if(q.live){let p=q.props.chips[0];pocket.scale.setScalar(1);pocket.position.set(p[0],floor(p)+q.live.chipSupport+.0003,p[1]);pocket.rotation.y=q.live.yaw;}else{const c=q.directorCargo;pocket.scale.setScalar(c.scale);pocket.position.set(c.p[0],c.pocketY,c.p[1]);pocket.rotation.y=c.yaw;}}
  // Rings use independent materials; no simultaneous false positives.
  for(let i=0;i<palmRings.length;i++){const m=palmRings[i].material;setColor(m,q.palms[i]?0x45c680:q.key==='inserted'?0xe9e5d8:0x68796c);m.emissiveIntensity=q.palms[i]?.13:0;}
  // Live key hatch has a real travel; the ring remains at the measured
  // hand position and the blade rotates down into the lock.
  if(q.live?.final){
   const f=q.live.final;hatch.position.x=.030*f.hatch;key.visible=true;liftKey(f.reveal);
   key.rotation.set(0,0,0);
   // A released key retains its last actual world quaternion/position; the
   // drop solver, not an actor-centre offset, supplies every falling pose.
   if(f.pose){key.position.set(...f.pose.position);key.quaternion.set(...f.pose.quaternion);}
   else if(f.inserted){key.rotation.z=-Math.PI/2;key.position.set(...f.world);}
   else if(f.holder){const h=cast.handWorld(actors[f.holder],'R');if(h){
      const off=V(...(f.gripLocal||[-.004,.001,.004]));
      if(f.active?.action==='insertPhysicalKey'){
       key.rotation.z=-Math.PI/2;const grip=V(...f.grip);
       if(h.distanceTo(grip)<=.002)key.position.set(...f.seat);else key.position.copy(h).sub(off.applyQuaternion(key.quaternion));
      }else {if(f.heldRotation)key.quaternion.set(...f.heldRotation);key.position.copy(h).sub(off.applyQuaternion(key.quaternion));if(f.gripResidual)key.position.add(V(...f.gripResidual));}
     }}
   else if(f.world)key.position.set(...f.world);
  }else if(q.live){
   liftKey(q.key==='hidden'?0:1);hatch.position.x=q.key==='hidden'?0:.030;key.visible=q.key!=='hidden';key.rotation.set(0,0,0);
   let keypos=A.key;
   if(q.key==='zhou'||q.key==='lin'){let hand=cast.handWorld(actors[q.key],'R');if(hand)key.position.copy(hand);}
   else key.position.set((q.key==='inserted'?A.lock:keypos)[0],gm.h+.004,(q.key==='inserted'?A.lock:keypos)[1]);
  }else {
   // The authored physical key transform uses the same measured grip and
   // seat as live play, with a native-audited two-hand overlap.
   const k=q.ruleDemo?.phase==='keySeat'&&q.ruleDemo.rimGrip?q.ruleDemo.keyPose:D.directorKeyPose(q.t,q.key,cast.handWorld(actors.zhou,'R')?.toArray(),cast.handWorld(actors.lin,'R')?.toArray());
   liftKey(k.reveal);hatch.position.x=.030*k.hatch;key.visible=k.visible;key.rotation.set(0,0,k.rotation);key.position.set(...k.p);
  }
  const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
  // A green confirmation precedes motion. The leaf remains in its rails
  // throughout the closing and 1.5 second powered/counterbalanced opening.
  door.position.y=q.live?q.live.door:q.t<690?.065:q.t<690.75?.065-.06*ease((q.t-690)/.75):q.t<765.25?.005:.005+.06*ease((q.t-765.25)/1.50);
  setColor(leverRing.material,q.podState==='green-open'||!q.live&&q.t>=766&&q.t<790?0x57d396:q.rescueActive?0xffbd62:0x9aa59d);
  const active=q.live?q.live.rescueDown>0:(q.rescueActive||q.t>=710&&q.t<712||q.t>=765&&q.t<765.12);lever.rotation.z=(q.live?q.live.rescueDown:active?1:q.t>=765.12&&q.t<765.28?1-ease((q.t-765.12)/.16):0)*Math.asin(.0016/.017);
  const travel=door.position.y-.005;counter.position.y=.095-travel;wheel.rotation.z=travel/.0055;leverRing.material.emissiveIntensity=q.podState==='green-open'?.18:q.rescueActive?.12:0;
  const top=door.position.y+.0535; cable.position.y=(.122+top)/2;cable.scale.y=Math.max(.0003,.122-top)/.055;
  const topCounter=counter.position.y+.0075;counterCable.position.y=(.122+topCounter)/2;counterCable.scale.y=(.122-topCounter)/.038;
  spring.scale.y=active?.78:1;spring.position.y=active?.0012:0;flap.rotation.z=q.flip*.95;
  hookFinger.rotation.z=q.live?.third?.hook?-.35-.60*Math.max(0,Math.min(1,q.live.third.hook.open||0)):!q.live&&q.t>=1538&&q.t<1560?-.95:-.35;
  if(hooks.cat){hooks.cat.position.set(q.cat.p[0],floor(q.cat.p),q.cat.p[1]);hooks.cat.rotation.y=q.cat.yaw;}
  wrapper?.render(q);
  if(hooks.catRig)hooks.catRig.update(q,chipGroups[2],floor,liveRamp,wrapper?.top);
  if(hooks.catEar)hooks.catEar.rotation.z=(q.live?q.live.reflect:q.t>=58&&q.t<403||q.t>=1390&&q.t<1618)?.24*Math.sin(q.t*1.8):0;
  glints[0].visible=q.live?!!q.live.reflect:false;glints[0].scale.setScalar(q.live?.35:1);
  if(q.live?.reflection&&liveRamp.visible){
   liveRamp.updateMatrixWorld(true);let a=V(...q.live.reflection.mirror),dir=V(...q.live.reflection.out);
   const hits=new T.Raycaster(a,dir,.002,.35).intersectObject(liveRamp,false);
   if(hits.length){glints[0].position.copy(hits[0].point).add(V(0,.00025,0))}else glints[0].visible=false;
  }else glints[0].position.set(A.chip1[0]+.1,floor(A.chip1)+.002,A.chip1[1]-.05);
  glints[1].visible=false;glints[1].position.set(1.31,.010,1.40);
  if(q.live||!directorEvidence)for(let [tag,s] of Object.entries(shoes)){
   const detached=q.shoe[tag]==='loan';s.original.visible=!detached;s.bare.visible=detached;s.prop.visible=detached;
   if(detached){s.original.updateWorldMatrix(true,false);s.original.matrixWorld.decompose(s.prop.position,s.prop.quaternion,s.prop.scale);
    const hand=id=>cast.handWorld(actors[id],'R')||V(q.players[id].p[0],q.players[id].y+.010,q.players[id].p[1]);
    const foot=(id,side)=>cast.native(actors[id])['foot'+side].getWorldPosition(V(0,0,0));
    const lerpV=(a,b,u,h=0)=>a.clone().lerp(b,Math.max(0,Math.min(1,u))).add(V(0,h*Math.sin(Math.PI*Math.max(0,Math.min(1,u))),0));
    if(tag==='chengR'){
     if(q.t<1290)s.prop.position.copy(lerpV(foot('cheng','R'),hand('cheng'),(q.t-1288)/2));
     else if(q.t<1368)s.prop.position.copy(hand('cheng'));
     else if(q.t<1370)s.prop.position.copy(lerpV(hand('cheng'),foot('aye','R').add(V(0,.003,0)),(q.t-1368)/2,.018));
     else if(q.t<1372)s.prop.position.copy(lerpV(foot('aye','R').add(V(0,.003,0)),hand('aye'),(q.t-1370)/2));
     else if(q.t<1628)s.prop.position.copy(hand('aye'));
     else s.prop.position.copy(lerpV(hand('aye'),foot('cheng','R'),(q.t-1628)/2,.005));
    }else{
     if(q.t<1307)s.prop.position.copy(lerpV(foot('ji','L'),hand('ji'),(q.t-1305)/2));
     else if(q.t<1311)s.prop.position.copy(lerpV(hand('ji'),foot('cheng','R').add(V(0,-.002,0)),(q.t-1307)/4));
     else if(q.t<1410)s.prop.position.copy(foot('cheng','R').add(V(0,-.002,0)));
     else if(q.t<1630)s.prop.position.copy(hand('ji'));
     else s.prop.position.copy(lerpV(hand('ji'),foot('ji','L'),(q.t-1630)/2));
    }
   }
  }
  lace.visible=q.shoe.chenL==='caught';
  if(lace.visible){const foot=cast.native(actors.chen).footL,shoe=foot.children.find(o=>o.isMesh&&/ shoe$| sandal$/.test(o.name));let f=foot.getWorldPosition(V(0,0,0));if(shoe){shoe.updateWorldMatrix(true,false);shoe.geometry.computeBoundingBox();const b=shoe.geometry.boundingBox;f=V((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)*.5).applyMatrix4(shoe.matrixWorld);}hookFinger.updateWorldMatrix(true,false);setLace(f,hookFinger.localToWorld(V(0,-.0048,0))); }
  thirdView?.render(q);returnFit?.render(q);
  directorEvidence?.render(q);pencilSketch?.render(q);assistBelt?.render(q);
  if(q.live?.chipSafety){const reservations=[];for(let i=0;i<3;i++){
   const p=q.live.chipSafety[i];if(!p)continue;
   const motion=q.live.chipSafetyMotion?.[i];
   const accepted=!motion||chipSafetySwept(i+1,motion.holder,motion.from,p,motion.shape,reservations);
   chipGroups[i].position.set(...(accepted?p:motion.from));
   if(accepted&&motion)reservations.push(chipSafetySweptBox(motion.from,p,motion.shape));
  }}
  if(!q.live){thirdView?.renderDirectorOptics?.(q);if(q.t>=110&&q.t<380&&liveRamp.visible&&hooks.directorFirstReflection){const r=hooks.directorFirstReflection();if(r){foilTab.quaternion.setFromUnitVectors(V(0,1,0),V(...r.normal));glints[0].position.set(...r.hit).add(V(0,.00025,0));glints[0].visible=true;glints[0].scale.setScalar(.35);}}}
 }
 // Safety return is a rule-authorized relocation, not a gravity drop into the belt.
 // Sample the native disc's actual dimensions and flat bearing on native floor meshes.
 function chipSafetyBoxes(i,id,from,to){
  const disc=chipGroups[i-1],r=.13,near=actor=>{const p=actor.getWorldPosition(V(0,0,0));return p.x>=Math.min(from[0],to[0])-r&&p.x<=Math.max(from[0],to[0])+r&&p.z>=Math.min(from[2],to[2])-r&&p.z<=Math.max(from[2],to[2])+r;};
  const other=Object.entries(actors).filter(([who,actor])=>who!==id&&actor.visible&&near(actor)).map(([,actor])=>new T.Box3().setFromObject(actor,true));
  for(const object of [spool,pad,lever,cloth,liveRamp,clothRamp,pocket,cup,thirdView?.ring,...Object.values(shoes).map(s=>s.prop),...chipGroups.filter(c=>c!==disc),...(hooks.robot&&near(hooks.robot)?[hooks.robot]:[])]){
   if(object?.visible){const box=new T.Box3().setFromObject(object,[cloth,liveRamp,clothRamp].includes(object));if(box.max.x>=Math.min(from[0],to[0])-r&&box.min.x<=Math.max(from[0],to[0])+r&&box.max.z>=Math.min(from[2],to[2])-r&&box.min.z<=Math.max(from[2],to[2])+r)other.push(box);}
  }
  return other;
 }
 function chipSafetySignature(i,id,from){
  const nearest=chipSafetyBoxes(i,id,from,from);
  // Only local actual solids participate. Resolve the actual clearance scale
  // (0.1mm), with the controller's observed 0.25s debounce; a real 0.5mm
  // obstruction move must not be lost to the former 2mm signature.
  return nearest.map(b=>[...b.min.toArray(),...b.max.toArray()].map(x=>Math.round(x/.0001)).join(',')).join(';');
 }
 function chipSafetySweptBox(from,to,shape){
  const r=shape.radius,b=shape.bottom,t=shape.top;
  return new T.Box3(V(Math.min(from[0],to[0])-r,Math.min(from[1],to[1])+b,Math.min(from[2],to[2])-r),V(Math.max(from[0],to[0])+r,Math.max(from[1],to[1])+t,Math.max(from[2],to[2])+r));
 }
 function chipSafetyStaticClear(from,to,r){
  const S=root.EP01Space,len=Math.hypot(to[0]-from[0],to[2]-from[2]),n=Math.max(1,Math.ceil(len/.001)),margin=len/(2*n);
  // Clearance is 1-Lipschitz: midpoint clearance + margin proves the whole
  // planar subsegment outside the conservative existing static obstacles.
  for(let j=0;j<n;j++){const u=(j+.5)/n;if(S.obstacleClearance([from[0]+(to[0]-from[0])*u,from[2]+(to[2]-from[2])*u])<r+.0001+margin)return false;}
  return true;
 }
 function chipSafetySwept(i,id,from,to,shape,reservations=[]){
  if(!shape||!from?.every(Number.isFinite)||!to?.every(Number.isFinite)||!chipSafetyStaticClear(from,to,shape.radius))return false;
  const box=chipSafetySweptBox(from,to,shape);
  return ![...chipSafetyBoxes(i,id,from,to),...reservations].some(o=>o.intersectsBox(box));
 }
 // Native vertical triangle query: regular rug grid visits only adjacent
 // real index cells; parquet visits only its actual world-X triangle bin.
 // No height-map approximation or shader displacement is substituted.
 const chipSupportIndex=new WeakMap();
 function chipSupportRay(x,z){
  const supports=['floor12cmBoards','floorSupport','rug','greenMat'].map(n=>scene.getObjectByName(n)).filter(Boolean);
  if(!supports.length)return null;
  const f=D.floorHeight([x,z]),ray=new T.Raycaster(V(x,f+.025,z),V(0,-1,0),0,.05),o=ray.ray.origin;
  let best=null;
  const entries=supports.map(mesh=>{mesh.updateWorldMatrix(true,false);const g=mesh.geometry;if(!g.boundingBox)g.computeBoundingBox();return{mesh,maxY:g.boundingBox.clone().applyMatrix4(mesh.matrixWorld).max.y};}).sort((a,b)=>b.maxY-a.maxY);
  for(const {mesh,maxY} of entries){
   if(best&&best.y>=maxY-1e-9)break;
   const g=mesh.geometry,index=g.index,pos=g.attributes.position;
   let ids=null;
   if(mesh.name==='rug'&&index&&g.parameters?.widthSegments&&g.parameters?.heightSegments){
    const {width,height,widthSegments:gx,heightSegments:gy}=g.parameters;
    const local=o.clone().applyMatrix4(mesh.matrixWorld.clone().invert());
    const ix=Math.floor((local.x+width/2)/width*gx),iy=Math.floor((height/2-local.y)/height*gy);
    ids=[];for(let j=Math.max(0,iy-1);j<=Math.min(gy-1,iy+1);j++)for(let k=Math.max(0,ix-1);k<=Math.min(gx-1,ix+1);k++){let n=(j*gx+k)*6;ids.push(n,n+3);}
   }else if(mesh.name==='floor12cmBoards'&&index){
    let cache=chipSupportIndex.get(mesh),key=mesh.matrixWorld.elements.join(',');
    if(!cache||cache.key!==key){
     const bins=new Map(),v=V(0,0,0),step=.12;
     for(let j=0;j<index.count;j+=3){let lo=Infinity,hi=-Infinity;for(let k=0;k<3;k++){v.fromBufferAttribute(pos,index.getX(j+k)).applyMatrix4(mesh.matrixWorld);lo=Math.min(lo,v.x);hi=Math.max(hi,v.x);}for(let b=Math.floor(lo/step);b<=Math.floor(hi/step);b++){if(!bins.has(b))bins.set(b,[]);bins.get(b).push(j);}}
     cache={key,bins,step};chipSupportIndex.set(mesh,cache);
    }
    ids=cache.bins.get(Math.floor(x/cache.step))||[];
   }
   if(ids){
    const a=V(0,0,0),b=V(0,0,0),c=V(0,0,0),p=V(0,0,0);
    for(const j of ids){a.fromBufferAttribute(pos,index.getX(j)).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(pos,index.getX(j+1)).applyMatrix4(mesh.matrixWorld);c.fromBufferAttribute(pos,index.getX(j+2)).applyMatrix4(mesh.matrixWorld);
     const hit=ray.ray.intersectTriangle(a,b,c,mesh.material.side!==T.DoubleSide,p);if(hit&&hit.y<=o.y&&o.y-hit.y<=ray.far&&(!best||hit.y>best.y))best={y:hit.y,name:mesh.name};
    }
   }else{const h=ray.intersectObject(mesh,false)[0];if(h&&(!best||h.point.y>best.y))best={y:h.point.y,name:mesh.name};}
  }
  return best;
 }
 function chipSafetyPlan(i,id,from,occupied=[],verifyOnly=false,cursor=null,budget=null){
  const disc=chipGroups[i-1],S=root.EP01Space;if(!disc||!S||!from?.every(Number.isFinite))return null;
  disc.updateWorldMatrix(true,true);
  const origin=disc.getWorldPosition(V(0,0,0)),bounds=new T.Box3().setFromObject(disc,true);
  if(origin.distanceTo(V(...from))>.0005)return null;
  const radius=Math.max(bounds.max.x-origin.x,origin.x-bounds.min.x,bounds.max.z-origin.z,origin.z-bounds.min.z),
   bottom=bounds.min.y-origin.y,top=bounds.max.y-origin.y;
  // Distance-to-belt/obstacle is 1-Lipschitz. If no radius within the
  // bounded local search can reach legal clearance, reject without rings.
  if(S.beltClearance([from[0],from[2]])+(verifyOnly?0:.080)<radius+.0001||S.obstacleClearance([from[0],from[2]])+(verifyOnly?0:.080)<radius+.0001)return null;
  const other=chipSafetyBoxes(i,id,from,from);
  // Every conservative complete sweep necessarily contains the initial
  // disc envelope. Existing intersection means every candidate is blocked.
  if(other.some(b=>b.intersectsBox(chipSafetySweptBox(from,from,{radius,bottom,top}))))return null;
  // If every possible first 1/16 path centre is already enclosed by one
  // actual solid envelope, no sampled return path can clear it.
  let minY=Infinity,maxY=-Infinity;
  for(const n of ['floor12cmBoards','floorSupport','rug','greenMat']){const m=scene.getObjectByName(n);if(!m)continue;m.updateWorldMatrix(true,false);if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);minY=Math.min(minY,bb.min.y);maxY=Math.max(maxY,bb.max.y);}
  const vh=Math.max(Math.abs(from[1]-(minY-bottom+.00005)),Math.abs(from[1]-(maxY-bottom+.00005)))/16,h=verifyOnly?0:.080/16;
  if(Number.isFinite(vh)&&other.some(b=>b.min.x<=from[0]-h&&b.max.x>=from[0]+h&&b.min.z<=from[2]-h&&b.max.z>=from[2]+h&&b.min.y<=from[1]-vh&&b.max.y>=from[1]+vh))return null;
  let candidates=0,bearingTests=0,rayTests=0;const rays=budget||{remaining:34};
  const gap=.00005;
  function support(x,z){
   if(S.beltClearance([x,z])<radius+.0001||S.obstacleClearance([x,z])<radius+.0001)return null;
   if(occupied.some(p=>Math.hypot(x-p[0],z-p[1])<radius+.006))return null;
   // Broad phase before expensive native rays. Ignore solids wholly above a miniature disc.
   if(other.some(b=>x+radius>=b.min.x&&x-radius<=b.max.x&&z+radius>=b.min.z&&z-radius<=b.max.z&&b.min.y<=D.floorHeight([x,z])+top+.0003&&b.max.y>=D.floorHeight([x,z])-.0003))return null;
   bearingTests++;const heights=[],names=[];let low=Infinity,high=-Infinity;
   for(const r of [0,radius*.48,radius*.93])for(let k=0;k<(r?8:1);k++){
    // Budget actual rays, not full candidate bearings. Reject an already
    // proven height mismatch immediately; no other sample can make it flat.
    if(!verifyOnly&&(rayTests>=34||rays.remaining<=0))return{rayBudget:true};
    rayTests++;if(!verifyOnly)rays.remaining--;
    const a=k*Math.PI/4,px=x+r*Math.cos(a),pz=z+r*Math.sin(a),h=chipSupportRay(px,pz);if(!h)return null;
    heights.push(h.y);names.push(h.name);low=Math.min(low,h.y);high=Math.max(high,h.y);
    if(high-low>.00010)return null;
   }
   const y=high-bottom+gap,box=new T.Box3(V(x-radius,y+bottom,z-radius),V(x+radius,y+top,z+radius));
   if(other.some(b=>b.intersectsBox(box)))return null;
   // Return straight to the proven floor position. Reject any nearby obstacle
   // envelope along this short rule transition (the eliminated holder is gone).
   const dest=[x,y,z],sweep=chipSafetySweptBox(from,dest,{radius,bottom,top});
   if(!chipSafetyStaticClear(from,dest,radius)||other.some(ob=>ob.intersectsBox(sweep)))return null;
   return{from:from.slice(),to:[x,y,z],uuid:disc.uuid,radius,bottom,top,gap,supportSpread:high-low,mesh:names[0],samples:heights.length};
  }
  // Deterministic outward rings, <=1mm radial and arc sampling. The first
  // acceptable ring is within ~1mm of the nearest sampled valid bearing.
  for(let mm=cursor?.mm||0;mm<=(verifyOnly?0:80);mm++){let r=mm*.001,n=mm?Math.ceil(2*Math.PI*mm):1;
   for(let k=mm===(cursor?.mm||0)?cursor?.k||0:0;k<n;k++){
    if(!verifyOnly&&(candidates>=128||rayTests>=34||rays.remaining<=0))return{pending:true,cursor:{mm,k},candidates,bearingTests,rayTests};
    candidates++;let th=k*2*Math.PI/n,p=support(from[0]+r*Math.cos(th),from[2]+r*Math.sin(th));
    // Resume the same candidate next observed frame if its bearing was
    // unfinished. Never skip or accept a partially measured support.
    if(p?.rayBudget)return{pending:true,cursor:{mm,k},candidates,bearingTests,rayTests};
    if(p)return {...p,searchRadius:r,candidates,bearingTests,rayTests};
   }
  }
  return null;
 }
 function chipSafetyContact(i,plan,id,occupied=[]){
  const disc=chipGroups[i-1];if(!disc||disc.uuid!==plan?.uuid)return false;
  disc.updateWorldMatrix(true,true);
  const actual=disc.getWorldPosition(V(0,0,0));
  if(actual.distanceTo(V(...plan.to))>=.000001)return false;
  const proof=chipSafetyPlan(i,id,actual.toArray(),occupied,true);
  return !!proof&&V(...proof.to).distanceTo(actual)<.000001;
 }
 function auditContact(id,target,side='R'){return cast.contactError(actors[id],V(...target),side)}
 return{render,auditContact,chipSafetyPlan,chipSafetyContact,chipSafetySignature,chipSupportRay,actors,cast,stage,wrapper,thirdView,secondView,returnFit,directorEvidence,cavity,flap,clothRamp,liveRamp,foil,foilTab,pocket,spool,roll,lever,handle,counter,door,leverRing,palmRings,slots,chipGroups,key,keyPad:pad,liftPins,shoes,last:()=>last};
}
root.EP01StageView={create};
})(window);
