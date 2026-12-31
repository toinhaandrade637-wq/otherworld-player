import {loadCat as loadStaticCat} from './shortcoat-cat-global-static.js';

// Exact native source-only, low-roughness eye patch. This is an opaque
// effective interface approximation, NOT a new cornea/iris or reconstructed
// eye. Preserve all source color/MR images, geometry, UV, normals and pose.
const left=[-.11925056453334593,.35456280205527,.19369903463781468];
const right=[-.06803701217086433,.3536113302666509,.17840062182873173];
const effectiveIOR=1.4,dielectricF0=((effectiveIOR-1)/(effectiveIOR+1))**2;
const key='ep01-source-eye-effective-interface-ior140-r1';
const unique=(source,needle,replacement)=>{
  if(typeof source!=='string'||source.split(needle).length!==2)throw Error('Unexpected source eye shader chunk');
  return source.replace(needle,replacement);
};
const vector=a=>'vec3('+a.map(x=>x.toFixed(14)).join(',')+')';
export function patchSourceEyeShader(Three,shader) {
  if(Three.REVISION!=='160')throw Error('Source eye review requires exact r160 shader');
  const C=Three.ShaderChunk;
  const std='material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );';
  if(!C.roughnessmap_fragment.includes('roughnessFactor *= texelRoughness.g;')||
     !C.metalnessmap_fragment.includes('metalnessFactor *= texelMetalness.b;'))throw Error('Source eye map semantics changed');
  const physical=unique(C.lights_physical_fragment,std,
    'material.specularColor = mix( vec3( mix( 0.04, '+dielectricF0.toFixed(12)+', catEyeWeight ) ), diffuseColor.rgb, metalnessFactor );');
  const vertex=unique(unique(shader.vertexShader,'#include <common>',
    '#include <common>\nvarying vec3 vCatEyeSourcePosition;'),'#include <begin_vertex>',
    '#include <begin_vertex>\nvCatEyeSourcePosition = position;');
  let fragment=unique(shader.fragmentShader,'#include <common>',
    '#include <common>\nvarying vec3 vCatEyeSourcePosition;');
  fragment=unique(fragment,'#include <roughnessmap_fragment>',C.roughnessmap_fragment+`
float catEyeDistance = min( distance( vCatEyeSourcePosition, ${vector(left)} ), distance( vCatEyeSourcePosition, ${vector(right)} ) );
float catEyeWeight = ( 1.0 - smoothstep( 0.009, 0.012, catEyeDistance ) ) * ( 1.0 - smoothstep( 0.30, 0.46, roughnessFactor ) );
roughnessFactor *= mix( 1.0, 0.90, catEyeWeight );`);
  fragment=unique(fragment,'#include <metalnessmap_fragment>',C.metalnessmap_fragment+'\nmetalnessFactor *= ( 1.0 - catEyeWeight );');
  fragment=unique(fragment,'#include <lights_physical_fragment>',physical);
  shader.vertexShader=vertex;shader.fragmentShader=fragment;
}
export async function loadCat() {
  const loader=await loadStaticCat();let spent=false;
  return {...loader,build(Three) {
    if(spent||Three!==globalThis.THREE||Three.REVISION!=='160')throw Error('Source eye review requires one owned r160 static cat');
    spent=true;
    const cat=loader.build(Three),meshes=[];
    cat.group.traverse(o=>{if(o.isMesh)meshes.push(o);});
    if(meshes.length!==1||cat.group.userData.staticAuthoredMesh!==true||cat.group.userData.sourceAsset!=='grab3d-cat-light.glb')throw Error('Unrecognized source eye mesh');
    const mesh=meshes[0],m=mesh.material,g=mesh.geometry;
    if(mesh.isSkinnedMesh||!(mesh instanceof Three.Mesh)||!(g instanceof Three.BufferGeometry)||g.attributes.position.count!==212806||g.index?.count!==1147515||g.attributes.uv?.count!==212806||g.attributes.normal?.count!==212806||g.attributes.tangent||
      !(m instanceof Three.MeshStandardMaterial)||m.isMeshPhysicalMaterial||m.normalMap||m.bumpMap||m.roughness!==1||m.metalness!==1||
      !(m.map instanceof Three.Texture)||!(m.map.source instanceof Three.Source)||!(m.roughnessMap instanceof Three.Texture)||!(m.roughnessMap.source instanceof Three.Source)||m.metalnessMap!==m.roughnessMap||
      m.onBeforeCompile!==Three.Material.prototype.onBeforeCompile||m.customProgramCacheKey!==Three.Material.prototype.customProgramCacheKey)throw Error('Unrecognized source eye baseline material');
    const report=cat.group.userData.sourceEyeReview={shaderStatus:'pending-compile',scope:'opaque effective interface on existing source low-roughness eye patches only',effectiveIOR,dielectricF0,roughnessMultiplier:.90,rawSpatialInnerOuter:[.009,.012],sourceRoughnessInnerOuter:[.30,.46],newTextures:0,newGeometry:0};
    // patchSourceEyeShader commits only after all exact chunks are checked.
    // If an unexpected source template reaches this optional review, retain
    // its original shader and expose that diagnostic. GPU-driver compile
    // success still requires actual WebGL QA.
    m.onBeforeCompile=shader=>{
      try{patchSourceEyeShader(Three,shader);report.shaderStatus='patched-source-shader';delete report.fallbackReason;}
      catch(error){report.shaderStatus='fallback-unmodified-source-shader';report.fallbackReason=String(error?.message||error);}
    };
    m.customProgramCacheKey=()=>key;m.needsUpdate=true;
    return cat;
  }};
}
