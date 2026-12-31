import {loadCat as loadStaticCat} from './shortcoat-cat-global-static.js';
const sourceSHA='a7ed7d309981b6ac55e2184234028d5f178318cba01ff462bd74f88463982f87';
const derivedSHA='955bbed46c9268ed675d495b5ea53cac7bb6bf81e29cfb8ec8825572348e5880';
const byteLength=1421358;
const textureURL='assets/models/cat-source-normal-1k.png';
async function readNormal() {
  const response=await fetch(textureURL);if(!response.ok)throw Error('Source normal review texture unavailable');
  const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length!==byteLength)throw Error('Source normal review texture truncated');
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
  if(digest!==derivedSHA)throw Error('Source normal review texture hash mismatch');
  // Same original source tangent-space normal atlas; 4x4 vector average
  // and renormalization only. Never infer hair or normal from base color.
  const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}),{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
  if(image.width!==1024||image.height!==1024){image.close?.();throw Error('Source normal review image size mismatch');}
  return image;
}
export async function loadCat(options={}) {
  // Existing hash-checked loader remains byte-for-byte unchanged.
  const image=await readNormal();
  let staticLoader;try{staticLoader=await loadStaticCat(options);}catch(error){image.close?.();throw error;}
  let built=false,spent=false,closed=false;
  const close=()=>{if(!closed){closed=true;image.close?.();}};
  return {...staticLoader,build(Three) {
    if(spent||Three!==globalThis.THREE){if(!spent){spent=true;close();}throw Error('Source normal review requires one renderer-owned static cat');}
    spent=true;
    try {
      const cat=staticLoader.build(Three),meshes=[];
      cat.group.traverse(o=>{if(o.isMesh)meshes.push(o);});
      if(meshes.length!==1||cat.group.userData.staticAuthoredMesh!==true||cat.group.userData.sourceAsset!=='grab3d-cat-light.glb')throw Error('Unsupported source normal review mesh');
      const mesh=meshes[0],m=mesh.material,g=mesh.geometry;
      if(mesh.isSkinnedMesh||!(mesh instanceof Three.Mesh)||!(g instanceof Three.BufferGeometry)||g.attributes.position.count!==212806||g.index?.count!==1147515||g.attributes.uv?.count!==212806||g.attributes.normal?.count!==212806||g.attributes.tangent||!(m instanceof Three.MeshStandardMaterial)||m.normalMap||m.bumpMap||m.roughness!==1||m.metalness!==(options.dielectric0===true?0:1)||!(m.map instanceof Three.Texture)||!(m.map.source instanceof Three.Source)||!(m.roughnessMap instanceof Three.Texture)||!(m.roughnessMap.source instanceof Three.Source)||m.metalnessMap!==m.roughnessMap)throw Error('Unrecognized exact source normal review geometry/material');
      const normal=new Three.Texture(image);
      normal.name='Grab3D original tangent normal atlas vector-downsample 1K';
      normal.colorSpace=Three.NoColorSpace;normal.flipY=false;normal.premultiplyAlpha=false;
      normal.wrapS=normal.wrapT=Three.RepeatWrapping;normal.magFilter=Three.LinearFilter;normal.minFilter=Three.LinearMipmapLinearFilter;normal.generateMipmaps=true;normal.anisotropy=1;
      normal.needsUpdate=true;m.normalMap=normal;m.normalMapType=Three.TangentSpaceNormalMap;
      // Original glTF omits normalTexture scale (unit). Both source
      // primitives lack explicit tangents, so r159 GLTFLoader applies
      // exactly one derivative-tangent Y inversion in assignFinalMaterial.
      // Preserve that existing renderer material runtime orientation.
      if(m.normalScale.x!==1||m.normalScale.y!==-1)throw Error('Unexpected source derivative tangent orientation');
      normal.addEventListener('dispose',close);
      cat.group.userData.sourceNormalReview={sourceSHA,derivedSHA,dimensions:[1024,1024],source:'same original Grab3D full model normalTexture, vector-downsample only'};
      built=true;return cat;
    } catch(error){close();throw error;}
  }};
}
