import * as T from './three.module.min.js';
import {GLTFLoader} from './loaders/GLTFLoader.js';

// A single authored cat mesh is used for production. The small tabby export is
// accepted only when its GLB length is internally valid. A complete split GLB
// is used when a static-host mirror has truncated the small export.
function validGLB(bytes){
  if(bytes.byteLength<20)return false;
  const v=new DataView(bytes);return v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength;
}
async function readResponse(url){
  const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);return new Uint8Array(await r.arrayBuffer());
}
async function fetchAuthoredCat(){
  try{
    const bytes=await readResponse('assets/models/tabby-house-cat.glb');
    if(validGLB(bytes))return {bytes,source:'tabby-house-cat.glb',externalMaps:true};
    console.warn('tabby-house-cat.glb rejected because its GLB length is invalid');
  }catch(error){console.warn('tabby-house-cat.glb unavailable',error);}
  const manifest=await readResponse('assets/models/tabby-house-cat.parts.json').then(bytes=>JSON.parse(new TextDecoder().decode(bytes)));
  const parts=await Promise.all(manifest.parts.map(async part=>{
    const bytes=await readResponse('assets/models/'+part.file);
    if(bytes.byteLength!==part.bytes)throw Error('tabby part truncated '+part.file);
    return bytes;
  }));
  const bytes=new Uint8Array(manifest.bytes);let offset=0;
  for(const part of parts){bytes.set(part,offset);offset+=part.byteLength;}
  if(!validGLB(bytes))throw Error('authored static tabby GLB failed validation');
  return {bytes,source:'tabby-house-cat.glb',externalMaps:false};
}

export async function loadCat(){
  const authored=await fetchAuthoredCat();
  const gltf=await new GLTFLoader().parseAsync(authored.bytes.buffer,'assets/models/');
  let maps=null;
  if(authored.externalMaps){
    const textureLoader=new T.TextureLoader();
    maps=await Promise.all([
      textureLoader.loadAsync('assets/models/tabby-house-cat-diffuse.jpg'),
      textureLoader.loadAsync('assets/models/tabby-house-cat-orm.jpg'),
      textureLoader.loadAsync('assets/models/tabby-house-cat-normal.jpg')
    ]);
    maps[0].colorSpace=T.SRGBColorSpace;
    maps[1].colorSpace=T.NoColorSpace;
    maps[2].colorSpace=T.NoColorSpace;
  }
  return {build(Three){
    const group=new Three.Group();
    group.name='fixed_authored_shortcoat_tabby_cat';
    const holder=new Three.Group();
    holder.name='fixed_authored_skull_eye_sockets_body';
    holder.scale.setScalar(.34);
    holder.position.y=.9223386049*.34;
    holder.add(gltf.scene);group.add(holder);
    const bones={};let meshCount=0;
    gltf.scene.traverse(o=>{
      if(o.isBone)bones[o.name]=o;
      if(!o.isMesh)return;
      if(o.name==='Icosphere'||o.name.toLowerCase().includes('icosphere')){o.visible=false;return;}
      meshCount++;o.name='fixed_authored_shortcoat_tabby_mesh';o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
      if(maps){
        const mats=Array.isArray(o.material)?o.material:[o.material];
        mats.forEach(m=>{if(!m)return;m.map=maps[0];m.roughnessMap=maps[1];m.metalnessMap=maps[1];m.normalMap=maps[2];m.metalness=0;m.roughness=Math.max(.82,m.roughness??.82);m.envMapIntensity=.32;m.needsUpdate=true;});
      }
    });
    if(meshCount!==1)throw Error('fixed authored cat must contain one visible mesh');
    group.userData={fixedSkull:true,fixedEyeSockets:true,shortCoat:true,sourceAsset:authored.source,proceduralFace:false,staticAuthoredMesh:true};
    const update=()=>{};
    return {group,update,bones,toe:null,pressToeY:0,pressProof:()=>null,firstPressProof:()=>null,scale:.34,contactDisc:()=>null,walkProof:()=>({enabled:false,reason:'fixed authored static cat'}),setWalkSupportEnabled:()=>{}};
  }};
}
