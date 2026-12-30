import * as T from './three.module.min.js';
import {GLTFLoader} from './loaders/GLTFLoader.js';

// The production cat is one authored static short-hair tabby mesh.  It has no
// generated facial parts, no retargeted V37 skin and no procedural eye mask.
// Keeping the imported head, skull and eye sockets in one mesh makes the close
// camera deterministic and prevents proportions from changing at runtime.
export async function loadCat(){
  const response=await fetch('assets/models/tabby-house-cat.glb');
  if(!response.ok)throw Error('short-coat tabby asset '+response.status);
  const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),'assets/models/');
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
