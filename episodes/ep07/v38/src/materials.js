/* EP07 lookdev: original procedural PBR maps. Units metres. Source maps are independently defined;
 * metalness separates conductive substrate from oxide/paint. No borrowed textures, no I/O. */
(function(){'use strict';const T=THREE,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{let t=cl((x-a)/(b-a));return t*t*(3-2*t)};
const presets={
 steel:{hex:0x768181,r:.43,m:1,size:.46,n:.50},iron:{hex:0x586262,r:.62,m:1,size:.55,n:.58},
 paint:{hex:0x596e72,r:.63,m:0,size:1,n:.36},blue:{hex:0x314653,r:.65,m:0,size:1,n:.52,texture:'paint'},
 red:{hex:0x784a3b,r:.69,m:0,size:1,n:.52,texture:'paint'},white:{hex:0xb1b7b0,r:.67,m:0,size:1,n:.45,texture:'paint'},
 rust:{hex:0x785643,r:.83,m:0,size:.8,n:.62},wood:{hex:0x766955,r:.77,m:0,size:.65,n:.29},
 darkWood:{hex:0x514c40,r:.78,m:0,size:.65,n:.29,texture:'wood'},concrete:{hex:0x969a90,r:.83,m:0,size:1.5,n:.55},
 rock:{hex:0x626b64,r:.86,m:0,size:2.5,n:.28},wetRock:{hex:0x556666,r:.46,m:0,size:2.5,n:.24,texture:'rock'},
 grass:{hex:0x59664c,r:.92,m:0,size:2,n:.25,texture:'grass'},deck:{hex:0x5f6b6d,r:.58,m:0,size:.45,n:.64},
 brass:{hex:0xb09b69,r:.43,m:1,size:.215,n:.54},rubber:{hex:0x242a28,r:.88,m:0,size:.6,n:.35,texture:'rubber'},
 fabric:{hex:0x384544,r:.9,m:0,size:.35,n:.35,texture:'fabric'},paper:{hex:0xb9b6a8,r:.93,m:0,size:1,n:.1,texture:'paper'}
};
const texCache=new Map(), matCache=new Map();let generatedBytes=0;
function hash(i,j,s){let n=Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(s|0,1274126177);n=Math.imul(n^(n>>>13),2246822519);return ((n^(n>>>16))>>>0)/4294967295}
function periodic(x,y,p,q,s){x*=p;y*=q;let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);let h=(a,b)=>hash((a%p+p)%p,(b%q+q)%q,s);return mix(mix(h(i,j),h(i+1,j),u),mix(h(i,j+1),h(i+1,j+1),u),v)}
function rawMaps(kind,N){
 const q=N*N,col=new Uint8Array(q*4),rough=new Uint8Array(q*4),norm=new Uint8Array(q*4),metal=(['paint','steel','iron','brass'].includes(kind)?new Uint8Array(q*4):null),ht=new Float32Array(q),sr=1741+kind.split('').reduce((a,b)=>a+b.charCodeAt(0),0);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let u=x/N,v=y/N,i=y*N+x,k=i*4;let n0=periodic(u,v,5,5,sr),n1=periodic(u,v,18,18,sr+8),n2=periodic(u,v,63,63,sr+111),grain=hash(x,y,sr+1),d=0,h=0,r=.75,mt=0,flow=0,red=0,green=0,blue=0;
 // Separate tarnish and clean metal in the same local sample. Corrosion
 // lowers conductivity and raises roughness. Brushing runs across the shaft.
 if(kind==='steel'||kind==='iron'||kind==='brass'){
  const copper=kind==='brass',cast=kind==='iron';
  const cut=periodic(u,v,8,124,sr+7),brush=periodic(u,v,6,174,sr+41);
  const pit=sm(.71,.90,.53*n2+.29*n1+.18*grain);
  const scrape=sm(.78,.94,brush)*sm(.32,.73,n1);
  const oxide=sm(cast?.555:copper?.58:.68,.84,.5*n0+.25*n1+.16*n2+.09*grain)*(1-.72*scrape);
  const polish=sm(.39,.83,.56*cut+.44*n0)*(1-oxide);
  d=.935+.051*(cut-.5)+.08*(n1-.5)-.15*pit-.045*scrape+.037*polish;
  red=oxide*(copper?-.36:-.12);green=oxide*(copper?-.095:-.24);blue=oxide*(copper?-.018:-.32);
  h=(cast?.064:.034)*n2+.046*cut+.022*brush-.097*pit-.043*scrape+.044*oxide;
  r=(cast?.52:copper?.34:.37)+.117*n1+.09*(brush-.5)+.36*oxide+.12*pit-.143*polish;
  mt=cl(1-.97*oxide-.46*pit);
 }
 else if(kind==='paint'){
  const streak=periodic(u+.007*(n0-.5),v,51,4,sr+4),pin=periodic(u,v,74,85,sr+13);
  const fleck=sm(.814,.935,.56*pin+.18*n1+.16*n0+.10*grain);
  flow=streak;const run=sm(.58,.86,streak)*sm(.45,.86,n0);
  const oxide=sm(.57,.80,n0*.26+pin*.24+n1*.27+streak*.23)*(1-fleck);
  d=.936+.10*(n0-.5)+.048*(n2-.5)-.12*oxide-.10*run;
  red=oxide*.09;green=-oxide*.086;blue=-oxide*.16;
  h=.066*n2+.035*n1-.098*fleck+.053*oxide-.027*run;
  r=.53+.19*n0+.12*n1+.18*oxide-.24*fleck-.10*run;mt=fleck;d=mix(d,.96,fleck);
 }
 else if(kind==='rust'){let pit=sm(.55,.87,n1*.64+n2*.36);d=.63+.25*n0+.11*n2-.13*pit;red=.06*n1;green=-.04*n0;blue=-.04;h=.40*n1+.19*n2-.20*pit;r=.72+.18*pit+.08*n0;}
 else if(kind==='wood'){
  const U=u+.054*periodic(u,v,3,3,sr+7)+.019*periodic(u,v,7,2,sr+15);
  const layer=periodic(U,v,26,3,sr+35),late=sm(.52,.82,layer);
  const fiber=periodic(U+.004*periodic(u,v,13,5,sr+9),v,108,7,sr+43);
  const checks=sm(.77,.97,fiber)*sm(.59,.84,layer),salt=sm(.46,.82,.58*n0+.42*n1);
  d=.914+.11*(n0-.5)+.125*(fiber-.5)-.085*late-.15*checks+.070*salt;
  red=.024*late;blue=.024*salt-.035*late;
  h=.073*layer+.075*fiber+.018*grain-.099*checks;
  r=.64+.12*n0+.086*late+.18*checks+.08*salt;
 }
 else if(kind==='rock'){
 let f=periodic(u,v,8,13,sr+17),g=periodic(u,v,39,43,sr+31),X=u*15,Y=v*12,ix=Math.floor(X),iy=Math.floor(Y),near=10,next=10,cv=.5;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let ax=ix+dx,ay=iy+dy,a=(ax%15+15)%15,b=(ay%12+12)%12,px=ax+.16+.68*hash(a,b,sr+24),py=ay+.16+.68*hash(a,b,sr+63),dd=(px-X)*(px-X)+(py-Y)*(py-Y);if(dd<near){next=near;near=dd;cv=hash(a,b,sr+47)}else if(dd<next)next=dd;}
 let joint=(1-sm(.012,.065,next-near))*sm(.20,.72,n1),layer=periodic(u,v,36,5,sr+75);d=.73+.13*n0+.09*cv+.075*g+.05*layer-.10*joint;red=-.02*n0;green=.026*n1;blue=.022*n1;h=.08*cv+.10*g+.05*layer-.065*joint;r=.77+.17*n0;
 }
 else if(kind==='concrete'){let p=sm(.76,.91,n2),salt=periodic(u,v,3,7,sr+2);d=.77+.13*n0+.10*salt+.04*n1-.16*p;h=.14*n1+.11*n2-.18*p;r=.77+.15*n0+.04*n2;}
 else if(kind==='deck'){let a=u*12,b=v*12,ix=Math.floor(a),iy=Math.floor(b);a=a-ix-.5;b=b-iy-.5;let k2=(ix+iy)%2===0,along=(a+(k2?b:-b))*.707,across=(a-(k2?b:-b))*.707;let diamond=(1-sm(.18,.30,Math.abs(along)))*(1-sm(.028,.085,Math.abs(across)));d=.79+.11*n0+.05*n1+.08*diamond;h=.25*diamond+.03*n2;r=.54+.15*n0-.13*diamond;}
 else if(kind==='fabric'){let w=Math.sin(u*2*Math.PI*48)*Math.sin(v*2*Math.PI*48);d=.88+.05*w+.04*n1;h=.06*w;r=.87+.09*n0;}
 else if(kind==='paper'){d=.94+.035*n0+.025*grain;h=.015*n2;r=.91+.05*n1;}
 else if(kind==='rubber'){d=.81+.12*n0+.06*n2;h=.08*n2;r=.83+.11*n1;}
 else{d=.75+.19*n0+.10*n1;h=.10*n1;r=.86+.10*n0;}
 // Neutral modulation in sRGB; hue shifts align to corrosion rather than random dirt.
 col[k]=cl(d+red)*255;col[k+1]=cl(d+green)*255;col[k+2]=cl(d+blue)*255;col[k+3]=255;ht[i]=h;
 rough[k]=rough[k+1]=rough[k+2]=cl(r)*255;rough[k+3]=255;if(kind==='paint')rough[k]=cl(flow)*255;if(metal){metal[k]=metal[k+1]=metal[k+2]=cl(mt)*255;metal[k+3]=255}
 }
 const at=(x,y)=>ht[((y+N)%N)*N+(x+N)%N];for(let y=0;y<N;y++)for(let x=0;x<N;x++){let k=(y*N+x)*4,dx=(at(x+1,y)-at(x-1,y))*1.8,dy=(at(x,y+1)-at(x,y-1))*1.8,l=Math.hypot(dx,dy,1);norm[k]=127.5*(-dx/l+1);norm[k+1]=127.5*(-dy/l+1);norm[k+2]=127.5*(1/l+1);norm[k+3]=255;}

 return {col,rough,norm,metal};
}
window.EP07RawMaps48=()=>Object.fromEntries([...new Set(Object.entries(presets).map(([key,p])=>p.texture||key))].map(k=>[k,rawMaps(k,256)]));
function maps(kind,N=256){
 if(window.EP07BootStatus?.device==='canvas-cpu')N=1;
 let key=kind+':'+N;if(texCache.has(key))return texCache.get(key);
 const {col,rough,norm,metal}=(N===256&&window.EP07Prefill48?.[kind])||rawMaps(kind,N);
 function tex(data,srgb){let t=new T.DataTexture(data,N,N,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;generatedBytes+=data.byteLength*4/3;return t;}
 if(metal)for(let i=2;i<rough.length;i+=4)rough[i]=metal[i];
 const rm=tex(rough,false);
 const out={map:tex(col,true),normalMap:tex(norm,false),roughnessMap:rm,metalnessMap:metal?rm:null};texCache.set(key,out);return out;
}
// Shader ownership stays outside userData. Three's clone() copies plain
// metadata but drops onBeforeCompile, so repair only our own plain clones.
const metric49=new WeakSet(),marine49=new WeakSet();
function addUVScale(m,p,kind){
 const size=p.size||1,wood=(p.texture||kind)==='wood';
 const channels=['Map','NormalMap','RoughnessMap','MetalnessMap'].map(key=>
  `#ifdef USE_${key.toUpperCase()}
   v${key}Uv *= epScale;
   #ifdef USE_INSTANCING
    ${wood?`if(epScale.x>epScale.y) v${key}Uv = v${key}Uv.yx;`:''}
    v${key}Uv += epOffset;
   #endif
   #endif`).join('\n');
 m.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   #ifdef USE_INSTANCING
    vec3 epDims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec3 epN=abs(normal);
    vec2 epScale=epN.x>epN.y&&epN.x>epN.z?vec2(epDims.z,epDims.y):(epN.y>epN.z?vec2(epDims.x,epDims.z):vec2(epDims.x,epDims.y));
    epScale=max(epScale,vec2(.001));
    // No world-position hash. A moving instance keeps its own finish.
    #if __VERSION__ >= 300
     vec2 epOffset=fract(vec2(.75487767,.5698403)*float(gl_InstanceID));
    #else
     vec2 epOffset=fract(vec2(dot(epDims,vec3(13.,7.,3.)),dot(epDims,vec3(5.,11.,17.))));
    #endif
   #else
    vec2 epScale=vec2(1.);
   #endif
   epScale /= ${size.toFixed(4)};
   ${channels}`);
  // The deferred photographic pass supplies its own exposed steel colour.
  if((p.texture||kind)==='paint'&&!m.userData.ep07Photo)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
#ifdef USE_METALNESSMAP
 float epBare=texture2D(metalnessMap,vMetalnessMapUv).b;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.37,.375),epBare);
#endif`);
 };
 m.customProgramCacheKey=()=> 'EP07PBR49-'+size+'-'+(p.texture||kind);
 metric49.add(m);
}
function marineFinish(m){
 if(marine49.has(m)||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return;
 const hull=/^EP07 (deep blue-gray hull plates|dark saline waterline|weathered blue-gray upper sheer)$/.test(m.name);
 const wall=m.name==='EP07 weathered light grey-blue exterior paint';
 const deck=m.userData?.ep07CabinSurface==='deck';
 if(!hull&&!wall&&!deck)return;
 const field=maps('paint').roughnessMap;
 // Sample the same packed map in ship-local metres. The height is measured
 // against the actual sea or deck on either gravity face. Keep the scanned
 // normal, authored hull atlas, cabin foot shader and optical glazing intact.
 m.onBeforeCompile=sh=>{
  sh.uniforms.ep49SaltField={value:field};
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
   varying vec3 ep49Surface;`).replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 ep49World=vec4(position,1.);
   #ifdef USE_INSTANCING
    ep49World=instanceMatrix*ep49World;
   #endif
   ep49Surface=vec3(${hull?'uv.x*37.5,uv.y*7.4':'uv'},(modelMatrix*ep49World).y);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 ep49Surface;
   uniform sampler2D ep49SaltField;`).replace('#include <color_fragment>',`#include <color_fragment>
   vec2 ep49P=ep49Surface.xy;
   vec3 ep49Flow=texture2D(ep49SaltField,ep49P*vec2(.72,.49)).rgb;
   vec3 ep49Broad=texture2D(ep49SaltField,ep49P*.163+vec2(.357,.814)).rgb;
   float ep49H=ep49Surface.z;
   float ep49Gap=ep49H>-.60?ep49H-1.25:-2.45-ep49H;
   float ep49Stain=smoothstep(.46,.83,ep49Flow.r*.65+ep49Flow.g*.18+ep49Broad.r*.17);
   float ep49Open=smoothstep(.54,.78,ep49Broad.g);
   ${hull?`
   float ep49Water=abs(ep49H-.062*(ep49Flow.r-.5));
   float ep49Wet=1.-smoothstep(.005,.31,ep49Water);
   float ep49Bloom=(1.-smoothstep(.035,.18,abs(ep49Water-.195)))*(.15+.85*ep49Stain);
   float ep49Wear=.49*ep49Bloom+.070*ep49Stain*ep49Open;
   diffuseColor.rgb*=.98+.17*(ep49Open-.45)-.078*ep49Stain-.19*ep49Wet;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.185,.186,.16),ep49Wear*.51);`:deck?`
   float ep49Wet=smoothstep(.61,.81,ep49Broad.g+.09*(ep49Flow.g-.65))*.55;
   float ep49Wear=ep49Open*.12;
   diffuseColor.rgb*=1.05-.22*ep49Open-.24*ep49Wet;`:`
   float ep49Foot=1.-smoothstep(.00,.31,abs(ep49Gap));
   float ep49Wet=.32*ep49Foot*ep49Open;
   float ep49Wear=ep49Stain*(.082+.23*ep49Foot)+.14*ep49Foot;
   diffuseColor.rgb*=1.04-.145*ep49Open-.064*ep49Stain-.20*ep49Foot;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.098,.058,.038),ep49Wear*.51);`}
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor+.09*ep49Wear-.22*ep49Wet+.11*(ep49Open-.50),.26,.94);`);
 };
 m.customProgramCacheKey=()=> 'EP07Marine49-'+(hull?'hull':deck?'deck':'wall');
 marine49.add(m);
}
// The keyway aperture is 112×24 mm. The wear band is measured from its
// lip. Contact darkening on the fixed worktop comes only from stationary
// mount footprints, never a transient key, hand, sliding cover or shadow.
function console49(obj,m){
 if(marine49.has(m))return;
 const counter=m.name==='Hero.counter_alloy_local'&&obj.parent?.name==='continuous_steel_counter';
 const slot=m.name==='dark satin machined keyway face';
 if(!counter&&!slot)return;
 const metal=maps('steel').roughnessMap;
 m.onBeforeCompile=sh=>{
  sh.uniforms.ep49Mill={value:metal};
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
   varying vec2 ep49Plate;`).replace('#include <begin_vertex>',`#include <begin_vertex>
   ep49Plate=vec2(position.x,-position.y);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec2 ep49Plate;
   uniform sampler2D ep49Mill;
   float ep49Distance(vec2 center,vec2 halfSpan){
    return length(max(abs(ep49Plate-center)-halfSpan,vec2(0.)));
   }`).replace('#include <color_fragment>',`#include <color_fragment>
   vec2 ep49Brushing=texture2D(ep49Mill,ep49Plate*vec2(2.13,4.26)).gb;
   float ep49Brush=clamp((ep49Brushing.x-.40)*.92,-.22,.28);
   ${slot?`
   float ep49D=ep49Distance(vec2(0.),vec2(.056,.012));
   float ep49Polish=1.-smoothstep(.0008,.006,ep49D+ep49Brush*.004);
   float ep49Occlusion=1.;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.39,.37),ep49Polish*.67);`:`
   float ep49D=min(min(ep49Distance(vec2(.24,.09),vec2(.1075,.1175)),
                       ep49Distance(vec2(0.,.105),vec2(.0525,.1375))),
                  min(ep49Distance(vec2(.818,.016),vec2(.333,.2)),
                      ep49Distance(vec2(-.63,-.16),vec2(.315,.12))));
   float ep49Occlusion=.53+.47*smoothstep(.0,.037,ep49D);
   float ep49Polish=.46*smoothstep(.23,.36,ep49Plate.y);
   diffuseColor.rgb*=.86+.14*smoothstep(.001,.018,ep49D);`}
   diffuseColor.rgb*=1.-ep49Brush;
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor+.53*ep49Brush-.21*ep49Polish,.235,.92);`)
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>
   reflectedLight.indirectDiffuse*=ep49Occlusion;
   reflectedLight.indirectSpecular*=ep49Occlusion;`);
 };
 m.customProgramCacheKey=()=>slot?'EP07Keyway49':'EP07Worktop49';
 marine49.add(m);
}
// The physical grip is lathed with unequal profile spacing. Use its true
// axial distance, rather than the row index, for fibres and handling wear.
function grip49(obj){
 if(!/^physical_grip_knob_[01]$/.test(obj.name)||obj.geometry.type!=='LatheGeometry'||
    obj.material?.userData?.ep07Texture!=='wood')return;
 const geo=obj.geometry,uv=geo.attributes.uv,pos=geo.attributes.position;
 if(!uv||uvSeen.has(geo))return;
 const m=obj.material.clone();
 // Reserve the fitted oiled handle. Deferred generic untreated planking
 // is still used elsewhere but would wipe out the applied walnut stain.
 m.userData={...m.userData,ep07Texture:'turnedWalnut49',ep07Metric49:false};
 m.name='EP07 turned walnut grip';
 const offset=obj.name.endsWith('_1')?.205:.0;
 for(let i=0;i<uv.count;i++){
  const a=uv.getX(i)*Math.PI*2;
  const radius=Math.hypot(pos.getX(i),pos.getZ(i));
  // Continuous cross-section projection across the lathe seam.
  uv.setXY(i,(radius*Math.cos(a)+.26*radius*Math.sin(a)+offset)/.65,
              (pos.getY(i)+offset)/.65);
 }
 uv.needsUpdate=true;uvSeen.add(geo);
 m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float ep49Height;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nep49Height=position.y;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float ep49Height;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    float ep49Rub=smoothstep(.030,.058,ep49Height)*(1.-smoothstep(.125,.158,ep49Height));
    diffuseColor.rgb*=mix(vec3(.9,.88,.87),vec3(1.20,1.18,1.09),ep49Rub);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=max(.28,roughnessFactor-.225*ep49Rub);');
 };
 m.customProgramCacheKey=()=>'EP07TurnedWalnut49';
 obj.material=m;marine49.add(m);
}
// Keep the original tyre relief, deformation and vertex wear. Use a
// lateral moulded-rubber finish in local metres, independent of boat yaw.
function fender49(m){
 if(marine49.has(m))return;
 const field=maps('rubber').map;
 m.onBeforeCompile=sh=>{
  sh.uniforms.ep49Rubber={value:field};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 ep49Tyre;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nep49Tyre=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 ep49Tyre;uniform sampler2D ep49Rubber;`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    float ep49R=length(ep49Tyre.xz);
    float ep49Width=max(.0007,fwidth(ep49R));
    float ep49Band=1.-smoothstep(.001,.003+ep49Width,abs(ep49R-.363));
    float ep49Mould=1.-smoothstep(.0007,.0016+ep49Width,abs(ep49R-.290));
    float ep49Dry=texture2D(ep49Rubber,ep49Tyre.xz*1.85+ep49Tyre.y*.72).r;
    float ep49Lip=max(ep49Band,ep49Mould)*min(1.,.006/ep49Width);
    diffuseColor.rgb*=clamp(1.14+(ep49Dry-.79)*2.4-.37*ep49Lip,.53,1.42);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(.775+.23*(ep49Dry-.79)-.15*ep49Lip,.52,.94);`);
 };
 m.customProgramCacheKey=()=>'EP07MarineFender49';
 marine49.add(m);
}
function configureFast(v,src){
 // The first quay's photographed timber is projected per plank, outside
 // the base map. Keep the original, shared uniforms through deferred load.
 const timber=src.userData?.ep07PBR==='v17WharfTimberMeters';
 if(!timber&&!metric49.has(src)&&!marine49.has(src))return false;
 v.onBeforeCompile=src.onBeforeCompile;
 v.customProgramCacheKey=()=> 'EP07Fast49-'+src.customProgramCacheKey();
 return true;
}
function finishTransfer(root){
 if(!root)return 0;
 // The service assembly is built after the ship's normal material pass.
 // Only finish its original unslotted palette. Never modify a key, the two
 // opaque outlet flaps' visibility, light output or transparent optics.
 const table={0x343c40:'iron',0x717d80:'steel',0x8d9188:'steel',0x887353:'brass',
  0x242927:'rubber',0x526167:'paint',0xc7ac68:'brass',0x6e7c7d:'steel'};
 let changed=0;
 root.traverse(o=>{
  const m=o.material;
  if(!o.isMesh||!m?.isMeshStandardMaterial||m.transparent||m.emissive?.getHex()!==0||m.vertexColors)return;
  if(m.userData.ep07Transfer49){physicalUV(o.geometry);return;}
  if(m.map||m.userData.ep07PBR||m.userData.marineFinish)return;
  const k=table[m.color.getHex()];if(!k)return;
  install(m,k);
  m.userData.ep07Transfer49=true;
  physicalUV(o.geometry);
  changed++;
 });
 return changed;
}
function install(m,kind){let p=presets[kind];if(!p)return m;let key=p.texture||kind, t=maps(key);m.map=t.map;m.normalMap=t.normalMap;m.roughnessMap=t.roughnessMap;if(kind==='paint'&&m.color){let l=.2126*m.color.r+.7152*m.color.g+.0722*m.color.b;m.color.lerp(new T.Color().setRGB(l*1.025,l,l*.965),.35);}m.bumpMap=null;m.bumpScale=0;m.normalScale.set(p.n,p.n);m.roughness=kind==='wetRock'?.59:1;m.metalness=key==='paint'?1:p.m;m.metalnessMap=t.metalnessMap||null;m.userData={...m.userData,ep07PBR:kind,ep07Texture:key,ep07Tile:p.size,ep07Metric49:true};if(kind==='brass')m.userData.ep07FastMarineMetal??='bronze';addUVScale(m,p,kind);m.needsUpdate=true;return m;}
function make(kind,color){let p=presets[kind]||presets.paint;return install(new T.MeshStandardMaterial({name:'EP07.'+kind,color:color??p.hex,roughness:p.r,metalness:p.m}),kind)}
function glass(color=0xd7e3e2,transmit=false){const m=new T.MeshPhysicalMaterial({name:'EP07.glass',color,metalness:0,roughness:.11,ior:1.5,thickness:transmit?.014:0,transmission:transmit?.93:0,transparent:!transmit,opacity:transmit?1:.17,depthWrite:transmit,side:transmit?T.FrontSide:T.DoubleSide,envMapIntensity:.8});m.userData.ep07Glass=true;return m}
window.createMats=function(){const o={};for(let k of ['steel','paint','blue','rust','iron','wood','darkWood','concrete','rock','grass','white','red','brass','rubber','deck','wetRock','fabric','paper'])o[k]=make(k);o.glass=glass();return o;};
window.EP07PBR={finishLeaf49,make,glass,maps,presets,configureFast,finishTransfer,stats:()=>({textures:texCache.size,estimatedBytesWithMips:Math.round(generatedBytes)})};
// Conserve exact legacy palette semantics using known colors and explicit names.
// No heuristic changes to actual shader/label/vertex-color assets or dynamic signal materials.
const exact={};function entries(k,arr){arr.forEach(n=>{exact[n]=k})}
entries('paint',[0x637c89,0x566c77,0x40545b,0x293e5b,0x253d4b,0xc9cfc9,0xe9e7df,0xbfc0b6,0x4c5657,0x8f8b83,0x303b40,0x536971]);
entries('steel',[0xa4afb0,0x7d8888,0x829095,0x576268,0x232a2e,0x52646a]);entries('iron',[0x394649,0x10191b]);entries('wood',[0x5c4837,0x3e352d,0x513d30,0x6d6860,0x9a8b6c,0x655a48]);entries('darkWood',[0x48514c,0x3f423b]);entries('rust',[0x704b35,0x695144]);entries('red',[0x78352f,0x69342f,0x763d31,0x8c4138]);entries('brass',[0x786b4b,0x63583d,0x796f5b,0x9a8051]);entries('deck',[0x526569,0xb1b7b3]);entries('rubber',[0x181e20,0x151719,0x171d1d]);entries('paper',[0xb7b6ad,0x61565a]);entries('fabric',[0x252d30,0x323b3f]);entries('rock',[0x586866,0x4b5351,0x384544,0x747d73,0x4c5954]);entries('wetRock',[0x687b7c]);entries('concrete',[0x8e9691,0x898d83]);entries('white',[0xb3b8ad]);entries('blue',[0x293e55]);entries('grass',[0x596647]);entries('concrete',[0xc6cec2]);entries('paint',[0x3f4d4e,0x875f50]);entries('iron',[0x537276]);entries('steel',[0x819598]);entries('rust',[0x825e4b]);entries('red',[0xa24f42]);entries('wood',[0x87948b]);entries('rubber',[0x263131]);
function semantic(m,obj,opt){if(m.userData?.ep07PBR)return m.userData.ep07PBR;if(opt.resolve){let k=opt.resolve(m,obj);if(k&&presets[k])return k;}
 let name=(m.name||'').toLowerCase();if(name){for(let [r,k] of [[/wood|timber|plank|oak/,'wood'],[/brass|bronze/,'brass'],[/rust|oxide/,'rust'],[/concrete|plaster/,'concrete'],[/rock|basalt|stone/,'rock'],[/paint|coat/,'paint'],[/steel/,'steel'],[/iron/,'iron'],[/deck|diamond/,'deck']])if(r.test(name))return k;}
 return exact[m.color?.getHex()]||null;}
const uvSeen=new WeakSet();function physicalUV(geo,kind){if(!geo||uvSeen.has(geo))return;let uv=geo.attributes?.uv,normal=geo.attributes?.normal,p=geo.parameters;if(!uv||!p)return;let type=geo.type;if(type==='CylinderGeometry'||type==='TorusGeometry'){
 const cylinder=type==='CylinderGeometry';
 const span=cylinder?(p.radiusTop+p.radiusBottom)*.5*p.thetaLength:p.radius*p.arc;
 const rise=cylinder?Math.hypot(p.height,p.radiusTop-p.radiusBottom):Math.PI*2*p.tube;
 for(let i=0;i<uv.count;i++){
  let u=span,v=rise;
  if(cylinder&&Math.abs(normal.getY(i))>.99999)u=v=2*(normal.getY(i)>0?p.radiusTop:p.radiusBottom);
  uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v);
 }
 uv.needsUpdate=true;uvSeen.add(geo);return;
 }
 if(type!=='BoxGeometry'&&type!=='PlaneGeometry')return;
 for(let i=0;i<uv.count;i++){let w=p.width||1,h=p.height||1,d=p.depth||1,u=w,v=h;if(type==='BoxGeometry'&&normal){let a=Math.abs(normal.getX(i)),b=Math.abs(normal.getY(i)),c=Math.abs(normal.getZ(i));if(a>b&&a>c){u=d;v=h;}else if(b>c){u=w;v=d;}}
 let U=uv.getX(i)*u,V=uv.getY(i)*v;if(kind==='wood'&&u>v)uv.setXY(i,V,U);else uv.setXY(i,U,V);}uv.needsUpdate=true;uvSeen.add(geo);
}
// Metric UVs have to be in place before the three moving leaves are batched.
// The fastening heads sit in the tread. No shape or route marks are moved.
function finishLeaf49(leaf){
 if(!leaf||leaf.userData.finish49)return;
 leaf.userData.finish49=true;
 const kindByColor=new Map([[0x54483c,'darkWood'],[0x6e6252,'wood'],[0x80604b,'rust'],
  [0x313c40,'iron'],[0x5e686b,'steel'],[0x939d9b,'paint'],[0x8c7953,'brass']]);
 let steel;
 for(const o of leaf.children.slice()){
  if(!o.isMesh||!o.material?.isMeshStandardMaterial||o.material.transparent||o.material.vertexColors)continue;
  const m=o.material,k=m.userData.ep07Leaf49||kindByColor.get(m.color.getHex());
  if(!k||m.map&&!m.userData.ep07Leaf49)continue;
  if(!m.userData.ep07Leaf49){
   if(k==='darkWood')m.color.setHex(0x806f5a);
   if(k==='wood')m.color.setHex(0x938269);
   if(k==='rust')m.color.setHex(0x785e49);
   install(m,k);m.userData.ep07Leaf49=k;
  }
  const wood=m.userData.ep07Texture==='wood',g=o.geometry;
  physicalUV(g,wood?'wood':null);
  if(!wood||g.type!=='BoxGeometry'||g.parameters.height!==.026)continue;
  const uv=g.attributes.uv,p=g.parameters,u=.3*Math.sin(31*o.position.z+p.width),v=.58*Math.cos(6*o.position.z);
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+u,uv.getY(i)*.64+v);
  steel??=make('iron',0x626b6a);
  for(const side of [-1,1])for(const row of [-1,1]){
   const cap=new T.Mesh(new T.CylinderGeometry(.013,.017,.004,8),steel);
   physicalUV(cap.geometry);
   cap.position.set(side*(p.width/2-.115),o.position.y+p.height/2-.0013,o.position.z+row*p.depth*.28);
   cap.rotation.y=u;cap.receiveShadow=true;leaf.add(cap);
  }
 }
}
window.applyMaterialPass=function(root,opt={}){const result={meshes:0,changed:0,glass:0,unknown:0,skipped:0,byKind:{},textures:0};const seen=new WeakSet(),instrument=root.name==='EP07_DarkBox_ActualDesk';
 root.traverse(obj=>{if(!obj.isMesh)return;result.meshes++;if(instrument)grip49(obj);let materials=Array.isArray(obj.material)?obj.material:[obj.material];let assigned=false,uvKind=null,metric=false;for(let m of materials){if(!m||m.isShaderMaterial||m.isMeshBasicMaterial||!(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial)){result.skipped++;continue}
 if(m.userData?.ep07PBR==='marineTyreV16'&&m.vertexColors)fender49(m);
 if(m.vertexColors&&/closed eroded bedrock/i.test(obj.name||'')){if(!m.userData.ep07Terrain){const t=maps('rock');m.map=t.map;m.roughnessMap=t.roughnessMap;m.bumpMap=null;m.bumpScale=0;m.normalMap=null;m.roughness=1;m.metalness=0;m.userData.ep07Terrain=true;m.needsUpdate=true;result.changed++;result.byKind.terrain=(result.byKind.terrain||0)+1;}continue;}
 if(m.emissive?.getHex()!==0||m.emissiveMap||m.alphaMap||m.vertexColors){result.skipped++;continue;}
 if(m.userData?.ep07Metric49){
  metric=true;
  if(!metric49.has(m)&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&presets[m.userData.ep07PBR])addUVScale(m,presets[m.userData.ep07PBR],m.userData.ep07PBR);
 }
 if(seen.has(m)){assigned=assigned||!!m.userData?.ep07PBR;if(m.userData?.ep07Texture==='wood')uvKind='wood';continue;}seen.add(m);marineFinish(m);
 if(instrument){
  console49(obj,m);
  // Keep the enclosure matte. The original wall reset all colour and
  // roughness links, leaving a flat uncoated slab around the aperture.
  if(m.userData.ep07PBR==='paint'&&m.color?.getHex()===0x454d4b&&!m.map){
   const layer=maps('paint');m.map=layer.map;m.roughnessMap=layer.roughnessMap;
   m.normalScale.set(.29,.29);m.roughness=1;m.metalness=0;m.metalnessMap=null;m.needsUpdate=true;
  }
  if(!m.map&&!m.userData.ep07PBR&&[0x9da5a1,0x7b867f,0x8b928d,0x7b7468].includes(m.color?.getHex())){
   install(m,m.color.getHex()===0x7b7468?'brass':'steel');metric=true;result.changed++;
  }
 }
 if((m.userData?.ep07Glass||m.isMeshPhysicalMaterial&&m.transparent&&m.opacity<.5||m.name?.toLowerCase().includes('glass'))){if(!m.userData?.ep07Glass){m.userData.ep07Glass=true;m.metalness=0;m.roughness=.11;m.depthWrite=false;m.envMapIntensity=.85;m.opacity=cl(m.opacity,.12,.24);}if(opt.physicalGlass===true&&m.isMeshPhysicalMaterial){m.transmission=.92;m.opacity=1;m.transparent=false;m.depthWrite=true;m.thickness=.014;m.ior=1.5;m.side=T.FrontSide;}m.needsUpdate=true;result.glass++;continue;}
 if(m.color?.getHex()===0x6d8284){m.metalness=0;m.roughness=.18;m.envMapIntensity=.8;result.glass++;continue;} // closed distant window; no invented opening
 if(m.map&&!m.map.isCanvasTexture&&!m.map.isDataTexture&&!m.userData?.ep07PBR){result.skipped++;continue}
 let k=semantic(m,obj,opt);if(!k){result.unknown++;continue;}if(!m.userData?.ep07PBR){install(m,k);metric=true;result.changed++;}
 result.byKind[k]=(result.byKind[k]||0)+1;assigned=true;if(m.userData?.ep07Texture==='wood')uvKind='wood';}
 if(assigned&&opt.physicalUV!==false&&(!/^(Cylinder|Torus)Geometry$/.test(obj.geometry.type)||metric&&!obj.isInstancedMesh))physicalUV(obj.geometry,uvKind);
 });result.textures=texCache.size;return result;};
// Explicit bevel geometry for nearby hero parts only. Do not alter game/collision dimensions.
function bevelBox(w,h,d,r){r=Math.min(r??.012,w*.22,h*.22,d*.22);if(r<.0005)return new T.BoxGeometry(w,h,d);let s=new T.Shape(),x=w/2-r,y=h/2-r;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();let g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2,steps:1,curveSegments:1});g.translate(0,0,-d/2+r);g.computeVertexNormals();return g;}
window.sceneHelpers={
 box(g,w,h,d,x,y,z,mat){const e=new T.Mesh(new T.BoxGeometry(w,h,d),mat);e.position.set(x,y,z);g.add(e);return e},
 bevelBox(g,w,h,d,x,y,z,mat,r=.012){const e=new T.Mesh(bevelBox(w,h,d,r),mat);e.position.set(x,y,z);e.castShadow=true;e.receiveShadow=true;g.add(e);return e},
 bar(g,a,b,r,mat){let v=new T.Vector3(...a),u=new T.Vector3(...b),d=u.clone().sub(v);let e=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),8),mat);e.position.copy(v.add(u).multiplyScalar(.5));e.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.add(e);return e},
 label(text,color='#d3e3dd',bg='#183035'){let c=document.createElement('canvas');c.width=512;c.height=144;let x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,512,144);x.strokeStyle='#829997';x.strokeRect(4,4,504,136);x.fillStyle=color;x.font='bold 48px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,256,72);let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tx,side:T.DoubleSide})}
};
})();
