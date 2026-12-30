import * as T from './three.module.min.js';
import {GLTFLoader} from './loaders/GLTFLoader.js';

// The production cat is one authored static short-hair tabby mesh.  It has no
// generated facial parts, no retargeted V37 skin and no procedural eye mask.
// Keeping the imported head, skull and eye sockets in one mesh makes the close
// camera deterministic and prevents proportions from changing at runtime.
export async function loadCat(){
  const response=await fetch('assets/models/tabby-house-cat.glb');
  if(!response.ok)throw Error('short-coat tabby asset '+response.status);
  const sourceBuffer=await response.arrayBuffer();
  // Some mirrors repack this GLB with external image URIs. Strip those URI
  // references before GLTF parsing, then bind the same authored JPG maps below.
  // This keeps parseAsync deterministic when a mirror blocks cross-origin URI
  // loads, while leaving the embedded-image GLB path byte-for-byte untouched.
  const bytes=new Uint8Array(sourceBuffer),view=new DataView(sourceBuffer);
  if(view.getUint32(0,true)===0x46546c67&&view.getUint32(8,true)===2){
    const jsonLength=view.getUint32(12,true),jsonStart=20;
    try{
      const json=JSON.parse(new TextDecoder().decode(bytes.subarray(jsonStart,jsonStart+jsonLength)).replace(/\s+$/,''));
      const external=json.images?.some(i=>i?.uri);
      if(external){
        json.images=[];json.textures=[];
        for(const material of json.materials||[]){
          delete material.normalTexture;
          if(material.pbrMetallicRoughness){delete material.pbrMetallicRoughness.baseColorTexture;delete material.pbrMetallicRoughness.metallicRoughnessTexture;}
        }
        const encoded=new TextEncoder().encode(JSON.stringify(json));
        if(encoded.length<=jsonLength){bytes.fill(0x20,jsonStart,jsonStart+jsonLength);bytes.set(encoded,jsonStart);}
      }
    }catch(error){console.warn('tabby GLB URI sanitization skipped',error);}
  }
  const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'assets/models/');
  // Keep geometry self-contained, then bind the authored source maps through
  // ordinary image URLs. No generated face materials are introduced.
  const textureLoader=new T.TextureLoader();
  const [diffuse,orm,normal]=await Promise.all([
    textureLoader.loadAsync('assets/models/tabby-house-cat-diffuse.jpg'),
    textureLoader.loadAsync('assets/models/tabby-house-cat-orm.jpg'),
    textureLoader.loadAsync('assets/models/tabby-house-cat-normal.jpg')
  ]);
  diffuse.colorSpace=T.SRGBColorSpace;
  orm.colorSpace=T.NoColorSpace;
  normal.colorSpace=T.NoColorSpace;
  return {build(Three){
    const group=new Three.Group();
    group.name='A30_fixed_shortcoat_tabby_cat';
    const holder=new Three.Group();
    holder.name='A30_fixed_skull_body_mesh';
    holder.scale.setScalar(.34);
    // The source mesh is centred around the feet. This offset leaves the paws
    // exactly on the authored floor when the world places the cat at y=0.
    holder.position.y=.9223386049*.34;
    // The source mesh is already Y-up. Keep its authored orientation.
    holder.rotation.y=0;
    holder.add(gltf.scene);
    group.add(holder);
    const bones={};
    let meshCount=0;
    gltf.scene.traverse(o=>{
      if(o.isBone)bones[o.name]=o;
      if(!o.isMesh)return;
      meshCount++;
      o.name='A30_fixed_shortcoat_tabby_mesh';
      o.castShadow=true;
      o.receiveShadow=true;
      o.frustumCulled=false;
      const mats=Array.isArray(o.material)?o.material:[o.material];
      mats.forEach(m=>{if(!m)return;m.map=diffuse;m.roughnessMap=orm;m.metalnessMap=orm;m.normalMap=normal;m.metalness=0;m.roughness=Math.max(.82,m.roughness??.82);m.envMapIntensity=.32;m.needsUpdate=true;});
    });
    if(meshCount!==1)throw Error('short-coat tabby must contain one visible mesh');
    group.userData={fixedSkull:true,fixedEyeSockets:true,shortCoat:true,sourceAsset:'tabby-house-cat.glb',proceduralFace:false};
    const update=()=>{};
    return {group,update,bones,toe:null,pressToeY:0,pressProof:()=>null,firstPressProof:()=>null,scale:.34,contactDisc:()=>null,walkProof:()=>({enabled:false,reason:'fixed static shortcoat cat'}),setWalkSupportEnabled:()=>{}};
  }};
}
