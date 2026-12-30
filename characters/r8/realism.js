// Film-facing skin finish. The character meshes are still authored in metric
// units, while this pass adds the low-frequency pigment, pore response and
// controlled specular roll-off that makes skin read as tissue under a key light.
import * as T from './three.js'
import {dermis} from './epidermis.js'

const detailCache=new Map()
const channelCache=new Map()
const thicknessCache=new Map()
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

function channelTexture(detail,id,channel){
 const key=id+':'+channel
 if(channelCache.has(key))return channelCache.get(key)
 const source=detail.image?.data
 if(!source)return detail
 const data=new Uint8Array(source.length)
 for(let i=0;i<source.length;i+=4){
  const pore=source[i+1],oil=source[i+2]
  let value
  if(channel==='height')value=Math.max(0,Math.min(255,128+(pore-128)*.55+(oil-128)*.16))
  else value=Math.max(64,Math.min(224,170+(oil-128)*.34-(pore-128)*.16))
  data[i]=data[i+1]=data[i+2]=value;data[i+3]=255
 }
 const texture=new T.DataTexture(data,detail.image.width,detail.image.height,T.RGBAFormat)
 texture.name='film-skin-'+channel+'-'+id
 texture.userData.sharedCharacterTexture=true
 texture.colorSpace=T.NoColorSpace
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter
 texture.generateMipmaps=true;texture.anisotropy=4;texture.needsUpdate=true
 channelCache.set(key,texture)
 return texture
}

// A thickness channel is intentionally separate from roughness. It is a
// coarse tissue-depth field, not a painted red mask. Thin areas around ears,
// nostrils and the cheek transition receive more back-scatter while the
// forehead and jaw remain quieter. The shader uses it only at grazing angles.
function thicknessTexture(detail,id){
 const key=id+':thickness'
 if(thicknessCache.has(key))return thicknessCache.get(key)
 const {width,height}=detail.image
 const data=new Uint8Array(width*height*4)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=(x+.5)/width,v=(y+.5)/height
  const cheek=Math.exp(-(((u-.28)/.18)**2+((v-.48)/.20)**2))+Math.exp(-(((u-.72)/.18)**2+((v-.48)/.20)**2))
  const ear=Math.exp(-(((u-.10)/.10)**2+((v-.48)/.28)**2))+Math.exp(-(((u-.90)/.10)**2+((v-.48)/.28)**2))
  const jaw=Math.exp(-(((u-.5)/.32)**2+((v-.76)/.18)**2))
  const source=detail.image.data[(x+width*y)*4+1]/255
  const value=Math.max(0,Math.min(1,.43+.18*cheek+.24*ear-.10*jaw+.09*(source-.5)))
  const k=(x+width*y)*4,q=Math.round(255*value)
  data[k]=data[k+1]=data[k+2]=q;data[k+3]=255
 }
 const texture=new T.DataTexture(data,width,height,T.RGBAFormat)
 texture.name='film-skin-thickness-'+id
 texture.userData.sharedCharacterTexture=true
 texture.colorSpace=T.NoColorSpace
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter
 texture.generateMipmaps=true;texture.anisotropy=4;texture.needsUpdate=true
 thicknessCache.set(key,texture)
 return texture
}

function skinShader(material,detail,thickness){
 const previous=material.onBeforeCompile
 const previousKey=material.customProgramCacheKey?.()
 material.onBeforeCompile=shader=>{
  previous?.(shader)
  shader.uniforms.uRealSkinDetail={value:detail}
  shader.uniforms.uSkinThickness={value:thickness}
  shader.vertexShader='varying vec3 vRealSkinPosition;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',
   'vRealSkinPosition=transformed;\n#include <project_vertex>'
  )
  shader.fragmentShader='varying vec3 vRealSkinPosition;\nuniform sampler2D uRealSkinDetail;\nuniform sampler2D uSkinThickness;\nvec3 realSkinDetail;\n'+shader.fragmentShader
  if(!shader.fragmentShader.includes('#include <lights_fragment_begin>')||!shader.fragmentShader.includes('#include <roughnessmap_fragment>')){
   material.userData.realSkinShaderSkipped=true
   return
  }
  // Keep the authored facial and hand shaders intact, then add a subtle
  // dermal response to the exposed body and neck surfaces.
  shader.fragmentShader=shader.fragmentShader.replace(
   '#include <lights_fragment_begin>',
   `vec3 filmSkinSample=texture2D(uRealSkinDetail,vRealSkinPosition.xy*vec2(.73,.91)+vRealSkinPosition.zz*vec2(.27,.13)).rgb;
    float melaninShift=(filmSkinSample.r-.5)*.032+(filmSkinSample.g-.5)*.018;
    diffuseColor.rgb*=vec3(1.0+melaninShift,1.0+melaninShift*.28,1.0-melaninShift*.42);
    #include <lights_fragment_begin>
    float filmScatter=pow(clamp(1.0-dot(geometryNormal,geometryViewDir),0.0,1.0),2.35);
    float tissueThickness=texture2D(uSkinThickness,vRealSkinPosition.xy*vec2(.73,.91)+vRealSkinPosition.zz*vec2(.27,.13)).r;
    filmScatter*=.22+.42*filmSkinSample.g+.46*tissueThickness;
    reflectedLight.directDiffuse+=vec3(.024,.0072,.0048)*filmScatter;
    float viewScatter=pow(clamp(1.0-dot(geometryNormal,geometryViewDir),0.0,1.0),1.82);
    reflectedLight.directDiffuse+=vec3(.010,.0032,.0021)*viewScatter*(.72+.28*filmSkinSample.g);`
  )
  shader.fragmentShader=shader.fragmentShader.replace(
   '#include <roughnessmap_fragment>',
   `vec2 realSkinUV=vRealSkinPosition.xy*vec2(.73,.91)+vRealSkinPosition.zz*vec2(.27,.13);
    realSkinDetail=texture2D(uRealSkinDetail,realSkinUV).rgb;
    #include <roughnessmap_fragment>
    float dermalOil=(realSkinDetail.b-.5)*.055;
    roughnessFactor=clamp(roughnessFactor+dermalOil,.48,.94);`
  )
 }
  material.customProgramCacheKey=()=>String(previousKey||material.name||'skin')+'-film-skin-r2'
}

export function enhanceCharacterMaterials(root,c){
 if(!root||!c)return
 const id=Number.isInteger(c.id)?c.id:0
 let detail=detailCache.get(id)
 if(!detail){
  detail=dermis(id)
  detail.name='film-skin-detail-'+id
  detail.userData.sharedCharacterTexture=true
  detail.colorSpace=T.NoColorSpace
  detail.wrapS=detail.wrapT=T.RepeatWrapping
  detail.repeat.set(.72,.72)
  detail.anisotropy=4
  detailCache.set(id,detail)
 }
 const thickness=thicknessTexture(detail,id)
 const heightMap=channelTexture(detail,id,'height')
 const roughnessMap=channelTexture(detail,id,'roughness')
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
   // Keep a film-matte floor. The previous upper clamp pushed already
   // moderate skin roughness down and made the neck read as wet plastic.
   material.roughness=Math.max(Number.isFinite(material.roughness)?material.roughness:.72,.74)
   material.metalness=0
   if('specularIntensity' in material)material.specularIntensity=.24
   if('specularColor' in material)material.specularColor.setRGB(1,.73,.68)
   if('sheen' in material){
    material.sheen=.035
    material.sheenRoughness=.62
    material.sheenColor.setRGB(.40,.11,.08)
   }
   if(!material.bumpMap){
    material.bumpMap=heightMap
    material.bumpScale=mesh.name.includes('颈')?.000031:.000045
   }
   if(!material.roughnessMap)material.roughnessMap=roughnessMap
   material.needsUpdate=true
   skinShader(material,detail,thickness)
  })
 })
}
