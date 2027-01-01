// Load the actual A24 Bagua_Red.glb. Only the group scale, lighting and pose change.
import * as T from 'three';
import { GLTFLoader } from '../../../assets/props/vendor/three-r170/loaders/GLTFLoader.js';
import { RoomEnvironment } from '../../../assets/props/vendor/three-r170/environments/RoomEnvironment.js';
const SHA='638318a17e89fc4508650bc0ce579d848cf9812b651a6c8aa8065c05363b7f2c';
const BYTES=19613764;
async function getBytes(){
 const parts=await Promise.all([0,1,2,3].map(async i=>{
  const res=await fetch('../../assets/props/bagua-red/part-00'+i+'.bin',{cache:'force-cache'});
  if(!res.ok)throw Error('八卦骰分卷未加载');
  return new Uint8Array(await res.arrayBuffer());
 }));
 const all=new Uint8Array(BYTES);let n=0;
 for(const p of parts){all.set(p,n);n+=p.length}
 if(n!==BYTES)throw Error('八卦骰数据不完整');
 return all;
}
export async function loadBagua(renderer){
 const bytes=await getBytes();
 if(crypto.subtle){
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  if(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')!==SHA)throw Error('八卦骰版本校验失败');
 }
 const source=(await new GLTFLoader().parseAsync(bytes.buffer,location.href)).scene;
 source.updateMatrixWorld(true);
 const pivot=new T.Group(),box=new T.Box3().setFromObject(source,true);
 pivot.name='A24 · 八卦骰'; pivot.add(source);
 source.position.copy(box.getCenter(new T.Vector3())).negate();
 let count=0;
 const materials=new Set(),extrema=[];
 pivot.updateMatrixWorld(true);
 const sample=new T.Vector3();
 source.traverse(o=>{
  if(!o.isMesh)return;
  materials.add(o.material);count++;
  o.receiveShadow=true;o.castShadow=true;
  const a=o.geometry.attributes.position;
  for(let j=0;j<a.count;j++){
   sample.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);
   if(sample.lengthSq()>1.35)extrema.push(sample.clone());
  }
 });
 if(count!==173||materials.size!==8||!extrema.length)throw Error('八卦骰网格不完整');
 const room=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
 const light=pm.fromScene(room,.038);room.dispose();pm.dispose();
 for(const m of materials){m.envMap=light.texture;m.envMapIntensity=.82}
 // A 17.6 cm tip-to-tip prop in this blocking study. Find the supporting point on the actual mesh.
 const radius=extrema.reduce((s,v)=>Math.max(s,v.length()),0);
 pivot.scale.setScalar(.088/radius);
 pivot.rotation.set(.035,.32,-.128,'YXZ');
 pivot.userData={sha:SHA,bytes:bytes.length,nodes:count,materials:materials.size};
 pivot.setOnTable=()=>{
  pivot.updateMatrixWorld(true);
  const low=new T.Box3().setFromObject(pivot,true);
  pivot.position.y+=.765-low.min.y;
  pivot.updateMatrixWorld(true);
 };
 pivot.setOnTable();
 return pivot;
}
