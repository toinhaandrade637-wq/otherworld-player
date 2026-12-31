import * as T from './three.module.min.js';
import {GLTFLoader} from './loaders/GLTFLoader.js';
import {rewrapStaticR46} from './rewrap-static-r46.js';

// Production uses one complete, authored Grab3D domestic short-haired tabby mesh.
// The runtime never creates facial geometry or applies a procedural face overlay.
function asArrayBuffer(bytes, ownedFull=false){
  if(bytes instanceof ArrayBuffer)return bytes;
  // Only the exact private assembly can safely go straight to the parser.
  if(ownedFull&&bytes.byteOffset===0&&bytes.byteLength===bytes.buffer.byteLength)return bytes.buffer;
  return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
}
function validGLB(bytes, ownedFull=false){
  const buffer=asArrayBuffer(bytes, ownedFull);
  if(buffer.byteLength<20)return false;
  const v=new DataView(buffer);return v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===buffer.byteLength;
}
async function readResponse(url){
  const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);return new Uint8Array(await r.arrayBuffer());
}
async function sha256Hex(bytes){
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
async function fetchAuthoredCat(){
  const manifest=await readResponse('assets/models/grab3d-cat-light.parts.json').then(bytes=>JSON.parse(new TextDecoder().decode(bytes)));
  if(!Array.isArray(manifest.parts)||!manifest.bytes||!manifest.sha256)throw Error('Grab3D tabby manifest is incomplete');
  const parts=await Promise.all(manifest.parts.map(async part=>{
    const bytes=await readResponse('assets/models/'+part.file);
    if(bytes.byteLength!==part.bytes)throw Error('Grab3D tabby part truncated '+part.file);
    if(part.sha256&&await sha256Hex(bytes)!==part.sha256)throw Error('Grab3D tabby part hash mismatch '+part.file);
    return bytes;
  }));
  const bytes=new Uint8Array(manifest.bytes);let offset=0;
  for(const part of parts){bytes.set(part,offset);offset+=part.byteLength;}
  if(await sha256Hex(bytes)!==manifest.sha256)throw Error('Grab3D tabby GLB hash mismatch');
  if(!validGLB(bytes,true))throw Error('Grab3D tabby GLB failed validation');
  return {bytes,source:'grab3d-cat-light.glb',sha256:manifest.sha256};
}

export async function loadCat({dielectric0=false}={}){
  const authored=await fetchAuthoredCat();
  if(authored.sha256!=='8ea4b332421972870000da7374e54c0d3f3b47c588e0b7a656ea37a3a3114a09')throw Error('Static global namespace candidate requires exact R46 authored source');
  const glbBuffer=asArrayBuffer(authored.bytes,true);
  const gltf=await new GLTFLoader().parseAsync(glbBuffer,'assets/models/');
  const ownedScene=rewrapStaticR46(globalThis.THREE,gltf);
  if(dielectric0===true){
    // Actual authored skin/fur/eye is a dielectric. Preserve both original
    // decoded image sources, shared metallic-roughness texture and all
    // roughness/color values. Only zero the metallic scalar on the owned
    // global material; no texture editing, no procedural normal or gloss.
    const Three=globalThis.THREE,m=ownedScene.children[0]?.material;
    if(!(m instanceof Three.MeshStandardMaterial)||m.metalness!==1||m.roughness!==1||m.normalMap||m.bumpMap||!(m.map instanceof Three.Texture)||!(m.map.source instanceof Three.Source)||!(m.roughnessMap instanceof Three.Texture)||!(m.roughnessMap.source instanceof Three.Source)||m.metalnessMap!==m.roughnessMap)throw Error('Unrecognized exact static dielectric review material');
    m.metalness=0;
  }
  return {build(Three){
    if(Three!==globalThis.THREE)throw Error("Authored cat must use exact renderer global Three namespace");
    const group=new Three.Group();
    group.name='fixed_authored_grab3d_shortcoat_tabby_cat';
    const holder=new Three.Group();
    holder.name='fixed_authored_skull_eye_sockets_body';
    // Grab3D is authored Z-up with the face toward -Y. Rotate once into the
    // project's Y-up, +Z-facing convention before freezing the source mesh.
    holder.rotation.x=0;
    // Scale to a normal ~0.65 m domestic cat while keeping paws on y=0.
    holder.scale.setScalar(1.3);
    holder.position.y=0;
    holder.add(ownedScene);group.add(holder);
    const bones={};let meshCount=0;
    ownedScene.traverse(o=>{
      if(o.isBone)bones[o.name]=o;
      if(!o.isMesh)return;
      meshCount++;o.name='fixed_authored_grab3d_shortcoat_mesh';o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
    });
    if(meshCount!==1)throw Error('fixed authored cat must contain one visible mesh');
    group.userData={fixedSkull:true,fixedEyeSockets:true,shortCoat:true,sourceAsset:authored.source,proceduralFace:false,staticAuthoredMesh:true,breed:'domestic short-haired tabby',triangles:382505};
    const update=()=>{};
    return {group,update,bones,toe:null,pressToeY:0,pressProof:()=>null,firstPressProof:()=>null,scale:1.3,contactDisc:()=>null,walkProof:()=>({enabled:false,reason:'fixed authored static cat'}),setWalkSupportEnabled:()=>{}};
  }};
}
