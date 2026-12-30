// Node 22+ and @napi-rs/canvas. Freeze a real three.js pose for offline lighting.
import * as THREE from '../../assets/props/vendor/three-r170/three.module.min.js'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
const base=path.dirname(fileURLToPath(import.meta.url))
const [out,...names]=process.argv.slice(2)
if(!out||!names.length)throw Error('node export.mjs output-directory hero [gear ...]')
const images={},document={createElement:()=>createCanvas(1,1)},scene=new THREE.Scene()
const folder=path.join(base,'../ep07/v38/textures/v45')
for(const f of fs.readdirSync(folder).filter(t=>t.endsWith('.webp')))images[f]=await loadImage(path.join(folder,f))
const own=path.join(base,'surfaces')
for(const f of fs.readdirSync(own).filter(t=>t.endsWith('.webp')))images[f]=await loadImage(path.join(own,f))
const src=['kit','workshop','tower','route','city','vehicles','actors','sequence'].map(f=>fs.readFileSync(path.join(base,f+'.js'),'utf8')).join('\n')
const {world,shots}=Function('THREE','document','window','scene','images',src.replace('ld=new T.TextureLoader()', "ld={load:src=>new T.Texture(images[src.split('/').at(-1)])}")+';initMat05();return {world:stage05(scene),shots:shots05}')(THREE,document,{},scene,images)
fs.mkdirSync(out,{recursive:true})
let files=new Map()
function tex(t){
 if(!t?.image?.width)return null
 if(files.has(t.image))return files.get(t.image)
 const {width:w,height:h,data}=t.image,name='tex'+files.size+'.png'
 let c=createCanvas(w,h),cx=c.getContext('2d')
 if(ArrayBuffer.isView(data)){const im=cx.createImageData(w,h);im.data.set(data);cx.putImageData(im,0,0)}
 else cx.drawImage(t.image,0,0)
 fs.writeFileSync(path.join(out,name),c.toBuffer('image/png'))
 const info={name,flip:!t.flipY};files.set(t.image,info);return info
}
for(const name of names){
 const shot=shots.find(q=>q[0]===name);if(!shot)throw Error(name)
 const [id,label,eye,look,fov,k,u]=shot
 world.figures=!['detail','chair','tub','doors'].includes(id);world.set(k,u,3.2);scene.updateMatrixWorld(true)
 const list=new Map(),steam=[],materials=[]
 scene.traverseVisible(o=>{
   if(o.isSprite){if(o.scale.x>.1)steam.push([o.position.toArray(),o.scale.x,o.material.opacity]);return}
   if(!o.isMesh||o.material.isShaderMaterial||!o.material.visible||o.userData.volume)return
   let m=o.material
   const info={label:m.name,base:m.color.toArray(),rough:m.roughness,metal:m.metalness,alpha:m.opacity,glow:m.emissive?.toArray(),gain:m.emissiveIntensity,map:tex(m.map),relief:tex(m.bumpMap),normal:tex(m.normalMap),roughMap:tex(m.roughnessMap),metalMap:tex(m.metalnessMap)}
   let key=JSON.stringify(info)
   if(!list.has(key))list.set(key,{info,meshes:[]})
   list.get(key).meshes.push(o)
 })
 const bin=fs.openSync(path.join(out,id+'.bin'),'w')
 for(const {info,meshes} of list.values()){
   let count=0,idx=0
   for(let {geometry:g} of meshes){count+=g.attributes.position.count;idx+=g.index?.count||g.attributes.position.count}
   let data=new Float32Array(count*11),indices=new Uint32Array(idx),h=0,n=0,j=0
   const normal=new THREE.Matrix3(),p=new THREE.Vector3(),v=new THREE.Vector3()
   for(let o of meshes){
     const g=o.geometry,a=g.attributes,b=o.material.vertexColors&&a.color
     const trans=o.isSkinnedMesh?o.skeleton.bones.map((bone,i)=>o.matrixWorld.clone().multiply(o.bindMatrixInverse).multiply(bone.matrixWorld).multiply(o.skeleton.boneInverses[i]).multiply(o.bindMatrix)):null
     const norms=trans?.map(t=>new THREE.Matrix3().getNormalMatrix(t))
     normal.getNormalMatrix(o.matrixWorld)
     for(let i=0;i<a.position.count;i++){
       const t=trans?a.skinIndex.getX(i):0
       p.fromBufferAttribute(a.position,i).applyMatrix4(trans?trans[t]:o.matrixWorld)
       if(a.normal)v.fromBufferAttribute(a.normal,i).applyNormalMatrix(norms?norms[t]:normal);else v.set(0,1,0)
       data[j++]=p.x;data[j++]=-p.z;data[j++]=p.y
       data[j++]=v.x;data[j++]=-v.z;data[j++]=v.y
       data[j++]=a.uv?.getX(i)??0;data[j++]=a.uv?.getY(i)??0
       data[j++]=b?b.getX(i):1;data[j++]=b?b.getY(i):1;data[j++]=b?b.getZ(i):1
     }
     let length=g.index?.count||a.position.count
     for(let i=0;i<length;i++)indices[h++]=n+(g.index?g.index.getX(i):i)
     n+=a.position.count
   }
   fs.writeSync(bin,data);fs.writeSync(bin,indices);materials.push({...info,count,idx})
 }
 fs.closeSync(bin)
 fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify({id,label,eye,look,fov,k,u,materials,steam}))
 console.log(id,materials.length,'materials',steam.length,'steam kernels')
}
