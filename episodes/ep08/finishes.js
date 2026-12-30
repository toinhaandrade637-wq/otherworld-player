'use strict';
// Packed, periodic *data* tiles. R,G are tangent slopes, B is finish
// variation, A is fine cavity visibility. None is a photograph or base colour.
const surfaces08=new Map();
const recipes08={
 //                    tile in m, slope, gloss spread, dye spread
 limestone:[1.46,.083,.177,.083], lime:[.84,.064,.086,.044],
 wood:[.79,.117,.163,.145], textile:[.312,.14,.146,.069],
 hide:[.267,.097,.116,.056], paper:[.262,.052,.062,.029],
 brushed:[.63,.057,.158,.033], bright:[.47,.026,.093,.014],
 enamel:[.68,.032,.084,.026], glass:[1.14,.007,.025,.009],
 castSkin:[.085,.046,.102,.047], castHair:[.147,.218,.169,.244],
 castCloth:[.178,.184,.128,.118], nickel:[.25,.019,.091,.013]
};
function finishTile08(name){
 return cached(surfaces08,name,()=>{
  const N=384,rand=rng08(9383+Object.keys(recipes08).indexOf(name)*7549);
  const h=new Float32Array(N*N),data=new Uint8Array(N*N*4);
  const noise=(nx,ny=nx)=>{
   const g=Float32Array.from({length:nx*ny},()=>rand()-.5);
   const v=(x,y)=>g[(x%nx)+(y%ny)*nx];
   return (x,y)=>{
    const a=x*nx/N,b=y*ny/N,u=Math.floor(a),w=Math.floor(b);
    let s=a-u,t=b-w;s*=s*(3-2*s);t*=t*(3-2*t);
    return (v(u,w)*(1-s)+v(u+1,w)*s)*(1-t)+(v(u,w+1)*(1-s)+v(u+1,w+1)*s)*t
   }
  };
  const wash=noise(6),grain=noise(39),fine=noise(123),file=noise(6,332),
        fibre=noise(152,4),vein=noise(34,5),tau=2*Math.PI/N;
  // Extra random fields are allocated only for the tagged portrait surfaces.
  const locks=name==='castHair'?noise(13,2):null;
  for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
   const a=wash(x,y),b=grain(x,y),c=fine(x,y),n=rand()-.5;
   let height=.42*c+.51*n,rough=b+.44*a+n*.34;
   if(name==='limestone'){
    const chip=Math.max(0,.094-rand())*7.5;
    height+=.52*b-chip;rough+=chip+1.18*a+.35*c
   }else if(name==='wood'){
    const line=Math.sin(x*tau*22+fibre(x,y)*.73+vein(x,y)*4+a*5);
    height=.59*fibre(x,y)+.19*n+.27*line;rough=.61*line+vein(x,y)+.3*n
   }else if(name==='textile'){
    const wrap=Math.cos(tau*96*x),weft=Math.sin(tau*96*y);
    height=.26*(wrap+weft)+.29*n;rough=.83*height+b*.42
   }else if(name==='hide'){
    height+=Math.abs(c)*1.27-.22;rough=.75*b+.7*height
   }else if(name==='brushed'||name==='bright'||name==='nickel'){
    const cut=file(x,y);
    height=1.21*cut+.29*n;rough=1.29*cut+.49*a+.35*n
   }else if(name==='castHair'){
    const strand=fibre(x,y),part=locks(x,y),line=vein(x,y);
    height=.95*strand+.71*line+.39*part+.14*n;
    rough=.71*strand+.98*line+1.09*part+.16*n
   }else if(name==='castSkin'){
    height=.43*c+.31*n-.13*b;
    rough=.52*b+.45*c+.48*a+.17*n
   }else if(name==='castCloth'){
    const rib=Math.cos(tau*(86*x+13*y)),weft=Math.cos(tau*(113*y-6*x));
    height=.26*weft+.29*rib+.19*c+.39*n;
    rough=.73*height+.39*b+.6*a
   }else if(name==='paper')height=.5*fibre(x,y)+.52*n+.23*c;
   h[k]=height;
   data[4*k+2]=clamp(128+rough*125,0,255);
   data[4*k+3]=clamp(254+Math.min(0,height-.08)*(name==='limestone'?63:32),0,255);
  }
  const read=(x,y)=>h[(x+N)%N+((y+N)%N)*N];
  for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
   data[k*4]=clamp(128+151*(read(x-1,y)-read(x+1,y)),0,255);
   data[k*4+1]=clamp(128+151*(read(x,y-1)-read(x,y+1)),0,255)
  }
  const field=new THREE.DataTexture(data,N,N);
  field.wrapS=field.wrapT=THREE.RepeatWrapping;
  field.minFilter=THREE.LinearMipmapLinearFilter;field.magFilter=THREE.LinearFilter;
  field.generateMipmaps=true;field.needsUpdate=true;field.userData.persistent=true;
  return field
 })
}
function finishName08(m){
 if(m.userData.lowIron)return 'glass';
 if(m.userData.finish)return m.userData.finish;
 if(m.bumpMap===textures.hideGrain?.relief&&m.bumpMap)return 'hide';
 if(m.normalMap&&m.normalMap===textures.cloth?.normalMap)return 'textile';
 if(m.metalness>.52)return m.roughness<.23?'bright':'brushed';
 if(m.roughness>=.9)return 'textile';
 if(m.roughness>=.815)return 'paper';
 if(m.roughness>.55)return 'lime';
 return 'enamel'
}
const reliefCode08=`
 // Use metres and geometric normal in the object's own basis. Merged static
 // faces carry world-space coordinates, articulated pieces remain local.
 vec3 b08=pow(abs(normalize(axis08)),vec3(5.));
 b08/=max(dot(b08,vec3(1.)),.0001);
 vec3 p08=coord08/tune08.x;
 vec4 x08=texture2D(relief08,p08.zy);
 vec4 y08=texture2D(relief08,p08.xz);
 vec4 z08=texture2D(relief08,p08.xy);
 vec4 micro08=b08.x*x08+b08.y*y08+b08.z*z08;
 vec2 sweep08=vec2(.827*p08.x+.562*p08.z+.37*p08.y,.827*p08.z-.562*p08.x+.914*p08.y);
 float broad08=texture2D(relief08,sweep08*.113+vec2(.179,.391)).b-.5;
 float wear08=texture2D(relief08,sweep08*.431+broad08*.026).b-.5;
 float grain08=micro08.b-.502+.59*wear08+.82*broad08;
 // Wear is localized in actual metres: polished paths, brushed pulls and
 // faint mineral runs at the foot of the outside glazing.
 vec3 site08=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
 float floor08=1.-smoothstep(.004,.024,abs(site08.y));
 float pass08=distance(site08.yz,vec2(1.02,8.5));
 float pull08=finishZone08.x*(1.-smoothstep(.058,.183,pass08))*(1.-smoothstep(.094,.24,abs(abs(mod(site08.x,2.3)-1.15)-.448)));
 float path08=(1.-smoothstep(.19,.67,abs(abs(site08.x)-1.29)))*finishZone08.x
    +(1.-smoothstep(.15,1.01,abs(site08.z+5.35)))*finishZone08.y;
 float sill08=finishZone08.y*(1.-smoothstep(.012,.134,abs(site08.z-8.60)))*smoothstep(2.38,2.59,abs(site08.x));
 float runoff08=sill08*(1.-smoothstep(.03,.69,site08.y))*max(0.,texture2D(relief08,site08.xy*vec2(1.6,.074)).b-.28);
 roughnessFactor-=.156*pull08+.086*path08*floor08;
 roughnessFactor+=.12*runoff08;
 diffuseColor.rgb*=1.-.2*runoff08;
 // Mill marks stay fine, the larger variation is distributed over metres.
 roughnessFactor=clamp(roughnessFactor+tune08.z*grain08,.052,1.);
 diffuseColor.rgb*=max(.8,1.+tune08.w*grain08);
 vec2 sx08=x08.rg*2.-1.,sy08=y08.rg*2.-1.,sz08=z08.rg*2.-1.;
 vec3 v08=vec3(0.,sx08.yx)*b08.x+vec3(sy08.x,0.,sy08.y)*b08.y+vec3(sz08,0.)*b08.z;
 // Transform the local gradient into view space using screen derivatives.
 vec3 dp08=dFdx(coord08),dq08=dFdy(coord08);
 vec3 a08=dFdx(-vViewPosition),c08=dFdy(-vViewPosition);
 vec3 t08=cross(c08,normal),s08=cross(normal,a08);
 float det08=dot(a08,t08);
 vec3 n08=sign(det08)*(t08*dot(v08,dp08)+s08*dot(v08,dq08))/max(abs(det08),1.e-10);
 normal=normalize(normal+clamp(n08,vec3(-.93),vec3(.93))*tune08.y);
`;
// Garment, face and hair coordinates are local to the moving segment.
// The thread direction follows the comb at the crown. Broader patches
// survive mip filtering after individual strands become subpixel.
const portraitRelief08=`
 vec3 b08=pow(abs(axis08),vec3(4.));
 b08/=max(dot(b08,vec3(1.)),.0001);
 vec3 p08=coord08/tune08.x;
 vec2 comb08=sin(3.24*p08.y+vec2(1.51,.87)*p08.xz);
 p08.xz+=comb08*(.062*castKind08.y+.014*castKind08.z);
 vec4 x08=texture2D(relief08,p08.zy);
 vec4 y08=texture2D(relief08,p08.xz);
 vec4 z08=texture2D(relief08,p08.xy);
 vec4 micro08=b08.x*x08+b08.y*y08+b08.z*z08;
 float grain08=micro08.b-.502;
 vec2 sx08=x08.rg*2.-1.,sy08=y08.rg*2.-1.,sz08=z08.rg*2.-1.;
 vec3 v08=vec3(0.,sx08.yx)*b08.x+vec3(sy08.x,0.,sy08.y)*b08.y+vec3(sz08,0.)*b08.z;
 vec3 dp08=dFdx(coord08),dq08=dFdy(coord08);
 vec3 a08=dFdx(-vViewPosition),c08=dFdy(-vViewPosition);
 vec3 t08=cross(c08,normal),s08=cross(normal,a08);
 float det08=dot(a08,t08);
 vec3 n08=sign(det08)*(t08*dot(v08,dp08)+s08*dot(v08,dq08))/max(abs(det08),1.e-10);
 normal=normalize(normal+clamp(n08,vec3(-.93),vec3(.93))*tune08.y);
 vec3 view08=normalize(vViewPosition);
 vec3 fibre08=dp08.y*t08+dq08.y*s08;
 fibre08*=inversesqrt(max(dot(fibre08,fibre08),1.e-18));
 float sheen08=pow(max(0.,1.-abs(dot(view08,fibre08))),3.);
 float rim08=pow(1.-clamp(dot(normal,view08),0.,1.),2.);
 roughnessFactor=clamp(roughnessFactor+tune08.z*grain08-.082*castKind08.y*sheen08,.17,1.);
 diffuseColor.rgb*=max(.76,1.+tune08.w*grain08);
 diffuseColor.rgb*=vec3(1.)+rim08*(castKind08.x*vec3(.09,.033,.012)+vec3(.048*castKind08.z));
`;
function installFinishes08(){
 if(renderer.cpu)return;
 const seen=new Set();
 world.traverseVisible(o=>{
  const m=o.material;
  if(!m?.isMeshStandardMaterial||seen.has(m)||m.alphaTest>0||m.transparent&&!m.userData.lowIron)return;
  seen.add(m);
  const name=finishName08(m);
  if(name==='castEye')return;
  const cast=name.startsWith('cast'),field=finishTile08(name),v=new THREE.Vector4(...recipes08[name]);
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+(cast?'-portrait/1':'-slope/2');
  m.onBeforeCompile=function(s,r){
   prior.call(this,s,r);
   if(cast)s.uniforms.castKind08={value:new THREE.Vector3(Number(name==='castSkin'),Number(name==='castHair'),Number(name==='castCloth'))};
   else s.uniforms.finishZone08={value:new THREE.Vector2(roomID==='class'?1:0,roomID==='station'?1:0)};
   s.uniforms.relief08={value:field};s.uniforms.tune08={value:v};
   const attr='varying vec3 coord08,axis08;\n';
   s.vertexShader=attr+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    mat3 mm08=mat3(modelMatrix);
    #ifdef USE_INSTANCING
     mm08=mm08*mat3(instanceMatrix);
    #endif
    coord08=position*vec3(length(mm08[0]),length(mm08[1]),length(mm08[2]));
    axis08=normal;`);
   const zone=cast?'uniform vec3 castKind08;':'uniform vec2 finishZone08;';
   s.fragmentShader=attr+zone+'uniform sampler2D relief08; uniform vec4 tune08;\n'+s.fragmentShader
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(cast?portraitRelief08:reliefCode08))
    .replace('#include <aomap_fragment>',`
     #include <aomap_fragment>
     reflectedLight.indirectDiffuse*=micro08.a;
     reflectedLight.indirectSpecular*=mix(1.,micro08.a,.79);`)
  }
 })
}

// Smallest dressing stays on the receiving surface and is culled by cluster.
// Static solids are coarse enough to cast useful shadows. These grains aren't.
function detailClusters08(){
 if(renderer.cpu||!['class','station'].includes(roomID))return;
 const geo=new THREE.DodecahedronGeometry(1,0);
 geo.computeBoundingBox();
 const rand=rng08(41455),radius=-geo.boundingBox.min.y;
 const matrix=new THREE.Matrix4(),colour=new THREE.Color();
 layout.nearDetails=[];
 function patch(x,y,z,w,d,n,c,r){
  const detail=new THREE.InstancedMesh(geo,paint(c,.92),n);
  detail.name=roomID==='class'?'粉笔末':'伸缩缝石粒';
  for(let i=0;i<n;i++){
   const size=r*(.11+rand()**2),h=.39*size;
   const dx=(rand()-.5)*w,dz=(rand()-.5)*d;
   matrix.makeRotationY(rand()*6.283).scale(v3(size,h,.74*size)).setPosition(dx,radius*h,dz);
   detail.setMatrixAt(i,matrix);detail.setColorAt(i,colour.setScalar(.71+rand()*.29))
  }
  detail.position.set(x,y,z);detail.computeBoundingSphere();
  detail.frustumCulled=true;detail.castShadow=false;detail.receiveShadow=true;
  detail.userData.live=true;world.add(detail);layout.nearDetails.push(detail)
 }
 if(roomID==='class'){
  patch(1.305,1.5265,-4.931,.177,.049,65,'#efe8d9',.0028);
  patch(1.59,1.5265,-4.899,.287,.012,77,'#eee9df',.0015);
  patch(1.42,0,-4.883,.587,.113,47,'#ddd5c4',.0029)
 }else{
  for(const x of [-4,-2,2,4,8,16])patch(x,0,-1.083,.49,.011,24,'#c4bbb1',.0042)
 }
}
