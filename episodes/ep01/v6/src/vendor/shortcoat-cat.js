import * as T from './three.module.min.js';
import {GLTFLoader} from './loaders/GLTFLoader.js';

// Production uses one complete, authored American Shorthair silver-tabby mesh.
// The runtime never creates facial geometry or applies a procedural face overlay.
function validGLB(bytes){
  if(bytes.byteLength<20)return false;
  const v=new DataView(bytes);return v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength;
}
async function readResponse(url){
  const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);return new Uint8Array(await r.arrayBuffer());
}
async function sha256Hex(bytes){
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
async function fetchAuthoredCat(){
  const manifest=await readResponse('assets/models/american-shorthair-cat.parts.json').then(bytes=>JSON.parse(new TextDecoder().decode(bytes)));
  if(!Array.isArray(manifest.parts)||!manifest.bytes||!manifest.sha256)throw Error('American Shorthair manifest is incomplete');
  const parts=await Promise.all(manifest.parts.map(async part=>{
    const bytes=await readResponse('assets/models/'+part.file);
    if(bytes.byteLength!==part.bytes)throw Error('American Shorthair part truncated '+part.file);
    if(part.sha256&&await sha256Hex(bytes)!==part.sha256)throw Error('American Shorthair part hash mismatch '+part.file);
    return bytes;
  }));
  const bytes=new Uint8Array(manifest.bytes);let offset=0;
  for(const part of parts){bytes.set(part,offset);offset+=part.byteLength;}
  if(await sha256Hex(bytes)!==manifest.sha256)throw Error('American Shorthair GLB hash mismatch');
  if(!validGLB(bytes))throw Error('American Shorthair GLB failed validation');
  return {bytes,source:'american-shorthair-cat.glb'};
}

export async function loadCat(){
  const authored=await fetchAuthoredCat();
  const gltf=await new GLTFLoader().parseAsync(authored.bytes.buffer,'assets/models/');
  return {build(Three){
    const group=new Three.Group();
    group.name='fixed_authored_american_shorthair_tabby_cat';
    const holder=new Three.Group();
    holder.name='fixed_authored_skull_eye_sockets_body';
    holder.scale.setScalar(.34);
    // American Shorthair source bounds: minY=-0.9229502678 m. Keep paws on y=0.
    holder.position.y=.9229502678*.34;
    holder.add(gltf.scene);group.add(holder);
    const bones={};let meshCount=0;
    gltf.scene.traverse(o=>{
      if(o.isBone)bones[o.name]=o;
      if(!o.isMesh)return;
      if(o.name==='Icosphere'||o.name.toLowerCase().includes('icosphere')){o.visible=false;return;}
      meshCount++;o.name='fixed_authored_american_shorthair_mesh';o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
    });
    if(meshCount!==1)throw Error('fixed authored cat must contain one visible mesh');
    group.userData={fixedSkull:true,fixedEyeSockets:true,shortCoat:true,sourceAsset:authored.source,proceduralFace:false,staticAuthoredMesh:true,breed:'American Shorthair silver tabby'};
    const update=()=>{};
    return {group,update,bones,toe:null,pressToeY:0,pressProof:()=>null,firstPressProof:()=>null,scale:.34,contactDisc:()=>null,walkProof:()=>({enabled:false,reason:'fixed authored static cat'}),setWalkSupportEnabled:()=>{}};
  }};
}
