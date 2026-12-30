// Film-facing skin finish. The character meshes are still authored in metric
// units, while this pass adds the low-frequency pigment, pore response and
// controlled specular roll-off that makes skin read as tissue under a key light.
import * as T from './three.js'
import {dermis} from './epidermis.js'

const detailCache=new Map()
const skinNames=new Set(['肤色','肌肤','颈肩','锁骨'])
const isSkinName=name=>{
 const value=String(name||'')
 return [...skinNames].some(token=>value.includes(token))||value.includes('skin')
}
const hex=value=>new T.Color(value).getHexString()

function uvFor(mesh){
 const geometry=mesh.geometry,position=geometry?.attributes?.position
 if(!position||geometry.attributes.uv)return
 const uv=new Float32Array(position.count*2)
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  // Object-space triplanar-like coordinates. The variation stays attached to
  // the mesh after posing and also works for the sealed torso and neck shells.
  uv[2*i]=x*3.7+z*2.15
  uv[2*i+1]=y*3.35+z*.44
 }
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
}

function skinShader(material,detail){
 const previous=material.onBeforeCompile
 const previousKey=material.customProgramCacheKey?.()
 material.onBeforeCompile=shader=>{
  previous?.(shader)
  shader.uniforms.uRealSkinDetail={value:detail}
  shader.vertexShader='varying vec3 vRealSkinPosition;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',
   'vRealSkinPosition=transformed;\n#include <project_vertex>'
  )
  shader.fragmentShader='varying vec3 vRealSkinPosition;\nuniform sampler2D uRealSkinDetail;\nvec3 realSkinDetail;\n'+shader.fragmentShader
  // Keep the authored facial and hand shaders intact, then add a subtle
  // dermal response to the exposed body and neck surfaces.
  shader.fragmentShader=shader.fragmentShader.replace(
   '#include <lights_fragment_begin>',
   `vec2 realSkinUV=vRealSkinPosition.xy*vec2(.73,.91)+vRealSkinPosition.zz*vec2(.27,.13);
    realSkinDetail=texture2D(uRealSkinDetail,realSkinUV).rgb;
    float melaninShift=(realSkinDetail.r-.5)*.032+(realSkinDetail.g-.5)*.018;
    diffuseColor.rgb*=vec3(1.0+melaninShift,1.0+melaninShift*.28,1.0-melaninShift*.42);
    #include <lights_fragment_begin>`
  )
  shader.fragmentShader=shader.fragmentShader.replace(
   '#include <roughnessmap_fragment>',
   `#include <roughnessmap_fragment>
    float dermalOil=(realSkinDetail.b-.5)*.055;
    roughnessFactor=clamp(roughnessFactor+dermalOil,.38,.94);`
  )
 }
 material.customProgramCacheKey=()=>String(previousKey||material.name||'skin')+'-film-skin-r1'
}

export function enhanceCharacterMaterials(root,c){
 if(!root||!c)return
 const id=Number.isInteger(c.id)?c.id:0
 let detail=detailCache.get(id)
 if(!detail){
  detail=dermis(id)
  detail.name='film-skin-detail-'+id
  detail.colorSpace=T.NoColorSpace
  detail.wrapS=detail.wrapT=T.RepeatWrapping
  detail.repeat.set(.72,.72)
  detail.anisotropy=4
  detailCache.set(id,detail)
 }
 const bodyMaterialName='surface '+hex(c.skin)
 root.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.material)return
  const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material]
  materials.forEach(material=>{
   if(material.userData.realSkinFinish)return
   const name=String(material.name||'')
   if(name!==bodyMaterialName&&!isSkinName(name))return
   material.userData.realSkinFinish=true
   // Give the CPU renderer the same semantic hint as the WebGL path.
   if(name===bodyMaterialName)material.name='肤色 · 身体'
   uvFor(mesh)
   material.roughness=Math.min(Number.isFinite(material.roughness)?material.roughness:.72,.68)
   material.metalness=0
   if('specularIntensity' in material)material.specularIntensity=.31
   if('specularColor' in material)material.specularColor.setRGB(1,.73,.68)
   if('sheen' in material){
    material.sheen=.075
    material.sheenRoughness=.54
    material.sheenColor.setRGB(.52,.17,.12)
   }
   if(!material.bumpMap){
    material.bumpMap=detail
    material.bumpScale=mesh.name.includes('颈')?.000022:.000035
   }
   if(!material.roughnessMap)material.roughnessMap=detail
   material.needsUpdate=true
   skinShader(material,detail)
  })
 })
}
