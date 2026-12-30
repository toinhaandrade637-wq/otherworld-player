/* EP07 lookdev: original procedural PBR maps. Units metres. Source maps are independently defined;
 * metalness separates conductive substrate from oxide/paint. No borrowed textures, no I/O. */
(function(){'use strict';const T=THREE,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{let t=cl((x-a)/(b-a));return t*t*(3-2*t)};
const presets={
 steel:{hex:0x768181,r:.43,m:1,size:1,n:.43},iron:{hex:0x586262,r:.62,m:1,size:1,n:.65},
 paint:{hex:0x596e72,r:.63,m:0,size:1,n:.36},blue:{hex:0x314653,r:.65,m:0,size:1,n:.52,texture:'paint'},
 red:{hex:0x784a3b,r:.69,m:0,size:1,n:.52,texture:'paint'},white:{hex:0xb1b7b0,r:.67,m:0,size:1,n:.45,texture:'paint'},
 rust:{hex:0x785643,r:.83,m:0,size:.8,n:.62},wood:{hex:0x766955,r:.77,m:0,size:.65,n:.29},
 darkWood:{hex:0x514c40,r:.78,m:0,size:.65,n:.29,texture:'wood'},concrete:{hex:0x969a90,r:.83,m:0,size:1.5,n:.55},
 rock:{hex:0x626b64,r:.86,m:0,size:2.5,n:.28},wetRock:{hex:0x556666,r:.46,m:0,size:2.5,n:.24,texture:'rock'},
 grass:{hex:0x59664c,r:.92,m:0,size:2,n:.25,texture:'grass'},deck:{hex:0x5f6b6d,r:.58,m:0,size:.45,n:.64},
 brass:{hex:0xb09b69,r:.43,m:1,size:.7,n:.36,texture:'steel'},rubber:{hex:0x242a28,r:.88,m:0,size:.6,n:.35,texture:'rubber'},
 fabric:{hex:0x384544,r:.9,m:0,size:.35,n:.35,texture:'fabric'},paper:{hex:0xb9b6a8,r:.93,m:0,size:1,n:.1,texture:'paper'}
};
const texCache=new Map(), matCache=new Map();let generatedBytes=0;
function hash(i,j,s){let n=Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(s|0,1274126177);n=Math.imul(n^(n>>>13),2246822519);return ((n^(n>>>16))>>>0)/4294967295}
function periodic(x,y,p,q,s){x*=p;y*=q;let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);let h=(a,b)=>hash((a%p+p)%p,(b%q+q)%q,s);return mix(mix(h(i,j),h(i+1,j),u),mix(h(i,j+1),h(i+1,j+1),u),v)}
function rawMaps(kind,N){
 const q=N*N,col=new Uint8Array(q*4),rough=new Uint8Array(q*4),norm=new Uint8Array(q*4),metal=(kind==='paint'?new Uint8Array(q*4):null),ht=new Float32Array(q),sr=1741+kind.split('').reduce((a,b)=>a+b.charCodeAt(0),0);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let u=x/N,v=y/N,i=y*N+x,k=i*4;let n0=periodic(u,v,5,5,sr),n1=periodic(u,v,18,18,sr+8),n2=periodic(u,v,63,63,sr+111),grain=hash(x,y,sr+1),d=0,h=0,r=.75,mt=0,red=0,green=0,blue=0;
 if(kind==='steel'||kind==='iron'){let str=periodic(u+periodic(u,v,5,7,sr+36)*.011,v,17,91,sr+7),scr=sm(.84,.96,periodic(u,v,13,131,sr+67))*sm(.48,.76,n1);d=.93+.036*n0+.024*str-.028*scr;h=.035*str+.047*n1-.012*scr;r=(kind==='iron'?.49:.34)+.16*n0+.11*n1;}
 else if(kind==='paint'){let p=periodic(u,v,19,21,sr+13),strip=periodic(u+periodic(u,v,5,5,sr+76)*.014,v,43,7,sr+4);let fleck=sm(.82,.94,p*.58+n1*.42)*sm(.50,.82,n0),oxide=sm(.76,.91,n0*.34+p*.35+strip*.31)*(1-fleck),run=sm(.66,.86,strip)*sm(.44,.78,n0);d=.91+.055*n0+.025*n1-.06*oxide-.04*run;red=oxide*.045;green=-oxide*.015;blue=-oxide*.045;h=.055*n2+.035*n1-.08*fleck+.045*oxide;r=.55+.16*n0+.08*p+.12*oxide-.18*fleck;mt=fleck;d=mix(d,.96,fleck);}
 else if(kind==='rust'){let pit=sm(.55,.87,n1*.64+n2*.36);d=.63+.25*n0+.11*n2-.13*pit;red=.06*n1;green=-.04*n0;blue=-.04;h=.40*n1+.19*n2-.20*pit;r=.72+.18*pit+.08*n0;}
 else if(kind==='wood'){let warp=periodic(u,v,3,4,sr+7)*.065+periodic(u,v,5,2,sr+15)*.026,U=u+warp,layer=periodic(U,v,22,3,sr+35),fiber=periodic(U+periodic(u,v,13,5,sr+9)*.008,v,79,9,sr+43),thin=sm(.79,.97,periodic(U,v,127,13,sr+23))*sm(.38,.76,layer),streak=periodic(U,v,9,2,sr+79);d=.88+.09*layer+.051*streak+.025*fiber-.075*thin;red=.018*streak;blue=-.022*streak;h=.045*layer+.035*fiber+.019*n2-.045*thin;r=.72+.13*streak+.07*thin;}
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
 rough[k]=rough[k+1]=rough[k+2]=cl(r)*255;rough[k+3]=255;if(metal){metal[k]=metal[k+1]=metal[k+2]=cl(mt)*255;metal[k+3]=255}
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
 const out={map:tex(col,true),normalMap:tex(norm,false),roughnessMap:tex(rough,false),metalnessMap:metal?tex(metal,false):null};texCache.set(key,out);return out;
}
function addUVScale(m,p,kind){ // physical metre tiles; use instance dimension on shared unit-box batches.
 const size=p.size||1;
 m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
#ifdef USE_INSTANCING
 vec3 epDims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec3 epN=abs(normal);
 vec2 epScale=epN.x>epN.y&&epN.x>epN.z?vec2(epDims.z,epDims.y):(epN.y>epN.z?vec2(epDims.x,epDims.z):vec2(epDims.x,epDims.y));
 epScale=max(epScale,vec2(0.035));
#else
 vec2 epScale=vec2(1.);
#endif
 epScale /= ${size.toFixed(4)};
#ifdef USE_MAP
 vMapUv *= epScale;
${(p.texture||kind)==='wood'?'#ifdef USE_INSTANCING\n if(epScale.x>epScale.y) vMapUv = vMapUv.yx;\n#endif':''}
#endif
#ifdef USE_NORMALMAP
 vNormalMapUv *= epScale;
${(p.texture||kind)==='wood'?'#ifdef USE_INSTANCING\n if(epScale.x>epScale.y) vNormalMapUv = vNormalMapUv.yx;\n#endif':''}
#endif
#ifdef USE_ROUGHNESSMAP
 vRoughnessMapUv *= epScale;
${(p.texture||kind)==='wood'?'#ifdef USE_INSTANCING\n if(epScale.x>epScale.y) vRoughnessMapUv = vRoughnessMapUv.yx;\n#endif':''}
#endif
#ifdef USE_METALNESSMAP
 vMetalnessMapUv *= epScale;
${(p.texture||kind)==='wood'?'#ifdef USE_INSTANCING\n if(epScale.x>epScale.y) vMetalnessMapUv = vMetalnessMapUv.yx;\n#endif':''}
#endif`);if((p.texture||kind)==='paint')shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
#ifdef USE_METALNESSMAP
 float epBare=texture2D(metalnessMap,vMetalnessMapUv).b;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.37,.375),epBare);
#endif`);};m.customProgramCacheKey=()=> 'EP07PBR-2-'+size+'-'+kind;
}
function install(m,kind){let p=presets[kind];if(!p)return m;let key=p.texture||kind, t=maps(key);m.map=t.map;m.normalMap=t.normalMap;m.roughnessMap=t.roughnessMap;if(kind==='paint'&&m.color){let l=.2126*m.color.r+.7152*m.color.g+.0722*m.color.b;m.color.lerp(new T.Color().setRGB(l*1.025,l,l*.965),.35);}m.bumpMap=null;m.bumpScale=0;m.normalScale.set(p.n,p.n);m.roughness=kind==='wetRock'?.59:1;m.metalness=key==='paint'?1:p.m;m.metalnessMap=t.metalnessMap||null;m.userData={...m.userData,ep07PBR:kind,ep07Texture:key,ep07Tile:p.size};addUVScale(m,p,kind);m.needsUpdate=true;return m;}
function make(kind,color){let p=presets[kind]||presets.paint;return install(new T.MeshStandardMaterial({name:'EP07.'+kind,color:color??p.hex,roughness:p.r,metalness:p.m}),kind)}
function glass(color=0xd7e3e2,transmit=false){const m=new T.MeshPhysicalMaterial({name:'EP07.glass',color,metalness:0,roughness:.11,ior:1.5,thickness:transmit?.014:0,transmission:transmit?.93:0,transparent:!transmit,opacity:transmit?1:.17,depthWrite:transmit,side:transmit?T.FrontSide:T.DoubleSide,envMapIntensity:.8});m.userData.ep07Glass=true;return m}
window.createMats=function(){const o={};for(let k of ['steel','paint','blue','rust','iron','wood','darkWood','concrete','rock','grass','white','red','brass','rubber','deck','wetRock','fabric','paper'])o[k]=make(k);o.glass=glass();return o;};
window.EP07PBR={make,glass,maps,presets,stats:()=>({textures:texCache.size,estimatedBytesWithMips:Math.round(generatedBytes)})};
// Conserve exact legacy palette semantics using known colors and explicit names.
// No heuristic changes to actual shader/label/vertex-color assets or dynamic signal materials.
const exact={};function entries(k,arr){arr.forEach(n=>{exact[n]=k})}
entries('paint',[0x637c89,0x566c77,0x40545b,0x293e5b,0x253d4b,0xc9cfc9,0xe9e7df,0xbfc0b6,0x4c5657,0x8f8b83,0x303b40,0x536971]);
entries('steel',[0xa4afb0,0x7d8888,0x829095,0x576268,0x232a2e,0x52646a]);entries('iron',[0x394649,0x10191b]);entries('wood',[0x5c4837,0x3e352d,0x513d30,0x6d6860,0x9a8b6c,0x655a48]);entries('darkWood',[0x48514c,0x3f423b]);entries('rust',[0x704b35,0x695144]);entries('red',[0x78352f,0x69342f,0x763d31,0x8c4138]);entries('brass',[0x786b4b,0x63583d,0x796f5b,0x9a8051]);entries('deck',[0x526569,0xb1b7b3]);entries('rubber',[0x181e20,0x151719,0x171d1d]);entries('paper',[0xb7b6ad,0x61565a]);entries('fabric',[0x252d30,0x323b3f]);entries('rock',[0x586866,0x4b5351,0x384544,0x747d73,0x4c5954]);entries('wetRock',[0x687b7c]);entries('concrete',[0x8e9691,0x898d83]);entries('white',[0xb3b8ad]);entries('blue',[0x293e55]);entries('grass',[0x596647]);entries('concrete',[0xc6cec2]);entries('paint',[0x3f4d4e,0x875f50]);entries('iron',[0x537276]);entries('steel',[0x819598]);entries('rust',[0x825e4b]);entries('red',[0xa24f42]);entries('wood',[0x87948b]);entries('rubber',[0x263131]);
function semantic(m,obj,opt){if(m.userData?.ep07PBR)return m.userData.ep07PBR;if(opt.resolve){let k=opt.resolve(m,obj);if(k&&presets[k])return k;}
 let name=(m.name||'').toLowerCase();if(name){for(let [r,k] of [[/wood|timber|plank|oak/,'wood'],[/brass|bronze/,'brass'],[/rust|oxide/,'rust'],[/concrete|plaster/,'concrete'],[/rock|basalt|stone/,'rock'],[/paint|coat/,'paint'],[/steel/,'steel'],[/iron/,'iron'],[/deck|diamond/,'deck']])if(r.test(name))return k;}
 return exact[m.color?.getHex()]||null;}
const uvSeen=new WeakSet();function physicalUV(geo,kind){if(!geo||uvSeen.has(geo))return;let uv=geo.attributes?.uv,normal=geo.attributes?.normal,p=geo.parameters;if(!uv||!p)return;let type=geo.type;if(type!=='BoxGeometry'&&type!=='PlaneGeometry')return;
 for(let i=0;i<uv.count;i++){let w=p.width||1,h=p.height||1,d=p.depth||1,u=w,v=h;if(type==='BoxGeometry'&&normal){let a=Math.abs(normal.getX(i)),b=Math.abs(normal.getY(i)),c=Math.abs(normal.getZ(i));if(a>b&&a>c){u=d;v=h;}else if(b>c){u=w;v=d;}}
 let U=uv.getX(i)*u,V=uv.getY(i)*v;if(kind==='wood'&&u>v)uv.setXY(i,V,U);else uv.setXY(i,U,V);}uv.needsUpdate=true;uvSeen.add(geo);
}
window.applyMaterialPass=function(root,opt={}){const result={meshes:0,changed:0,glass:0,unknown:0,skipped:0,byKind:{},textures:0};const seen=new WeakSet();
 root.traverse(obj=>{if(!obj.isMesh)return;result.meshes++;let materials=Array.isArray(obj.material)?obj.material:[obj.material];let assigned=false,uvKind=null;for(let m of materials){if(!m||m.isShaderMaterial||m.isMeshBasicMaterial||!(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial)){result.skipped++;continue}
 if(m.vertexColors&&/closed eroded bedrock/i.test(obj.name||'')){if(!m.userData.ep07Terrain){const t=maps('rock');m.map=t.map;m.roughnessMap=t.roughnessMap;m.bumpMap=null;m.bumpScale=0;m.normalMap=null;m.roughness=1;m.metalness=0;m.userData.ep07Terrain=true;m.needsUpdate=true;result.changed++;result.byKind.terrain=(result.byKind.terrain||0)+1;}continue;}
 if(m.emissive?.getHex()!==0||m.emissiveMap||m.alphaMap||m.vertexColors){result.skipped++;continue;}
 if(seen.has(m)){assigned=assigned||!!m.userData?.ep07PBR;if(m.userData?.ep07Texture==='wood')uvKind='wood';continue;}seen.add(m);
 if((m.userData?.ep07Glass||m.isMeshPhysicalMaterial&&m.transparent&&m.opacity<.5||m.name?.toLowerCase().includes('glass'))){if(!m.userData?.ep07Glass){m.userData.ep07Glass=true;m.metalness=0;m.roughness=.11;m.depthWrite=false;m.envMapIntensity=.85;m.opacity=cl(m.opacity,.12,.24);}if(opt.physicalGlass===true&&m.isMeshPhysicalMaterial){m.transmission=.92;m.opacity=1;m.transparent=false;m.depthWrite=true;m.thickness=.014;m.ior=1.5;m.side=T.FrontSide;}m.needsUpdate=true;result.glass++;continue;}
 if(m.color?.getHex()===0x6d8284){m.metalness=0;m.roughness=.18;m.envMapIntensity=.8;result.glass++;continue;} // closed distant window; no invented opening
 if(m.map&&!m.map.isCanvasTexture&&!m.map.isDataTexture&&!m.userData?.ep07PBR){result.skipped++;continue}
 let k=semantic(m,obj,opt);if(!k){result.unknown++;continue;}if(!m.userData?.ep07PBR){install(m,k);result.changed++;}
 result.byKind[k]=(result.byKind[k]||0)+1;assigned=true;if(m.userData?.ep07Texture==='wood')uvKind='wood';}
 if(assigned&&opt.physicalUV!==false)physicalUV(obj.geometry,uvKind);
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
