// Portrait set in metres. Sky and softboxes stay put as the camera orbits.
import * as T from '../r8/three.js'
function studioReflection(){
 const w=256,h=128,radiance=new Uint16Array(w*h*4)
 const panels=[
  // unit direction, horizontal half width, vertical half height, intensity
  [-.57,.36,.74,.31,.51,3.6],[.37,.49,1,.36,.47,5.9],
  [-.53,.65,-.55,.28,.4,6.1],[.87,.21,-.45,.18,.58,1.6]
 ].map(([x,y,z,w,h,p])=>{
  const axis=new T.Vector3(x,y,z).normalize(),u=new T.Vector3(z,0,-x).normalize()
  return {axis,u,v:axis.clone().cross(u),w,h,p}
 })
 const d=new T.Vector3()
 for(let i=0;i<h;i++)for(let j=0;j<w;j++){
  const yaw=(j/w-.5)*Math.PI*2,pitch=(i/h-.5)*Math.PI
  d.set(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch))
  let l=.036+.024*d.y
  for(const {axis,u,v,w,h,p} of panels){
   const z=d.dot(axis)
   if(z>0&&Math.abs(d.dot(u))<w*z&&Math.abs(d.dot(v))<h*z)l+=p
  }
  const off=(i*w+j)*4
  for(let k=0;k<4;k++)radiance[off+k]=T.DataUtils.toHalfFloat(k===3?1:l)
 }
 const tex=new T.DataTexture(radiance,w,h,T.RGBAFormat,T.HalfFloatType)
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
 return tex
}
export function stage(scene,renderer){
 const key=new T.DirectionalLight(0xfffafa,2.1),fill=new T.HemisphereLight(0xe6efff,0xeacdbb,1.0)
 const edge=new T.DirectionalLight(0xe6eeff,1.08),bounce=new T.DirectionalLight(0xe8edff,.27)
 scene.add(key,fill,edge,bounce,key.target)
 scene.environment=studioReflection();scene.environmentIntensity=.245
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.982
 edge.position.set(-3,3.6,-4.6);bounce.position.set(-4,.3,4)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 key.castShadow=true
 const shadow=key.shadow
 shadow.mapSize.set(1024,1024)
 shadow.normalBias=.00041;shadow.bias=-.00013;shadow.radius=5.4;shadow.intensity=.92
 const shadowMat=new T.ShadowMaterial({opacity:.24,color:0x181616,transparent:true,depthWrite:false})
 shadowMat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 setSpace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsetSpace=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 setSpace;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.a*=1.-smoothstep(.20,.56,length(setSpace.xz));\n#include <tonemapping_fragment>')
 }
 const floor=new T.Mesh(new T.PlaneGeometry(20,20),shadowMat)
 floor.rotation.x=-Math.PI*.5;floor.position.y=-.001;floor.receiveShadow=true
 scene.add(floor)
 const contact=[]
 const n=96,bytes=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const r=((i-48)/48)**2+((j-48)/48)**2
  bytes.set([255,255,255,Math.round(255*Math.max(0,1-r)**3)],(j*n+i)*4)
 }
 const gradient=new T.DataTexture(bytes,n,n);gradient.magFilter=T.LinearFilter;gradient.needsUpdate=true
 for(const side of [-1,1]){
  const shade=new T.Mesh(new T.PlaneGeometry(.34,.61),new T.MeshBasicMaterial({map:gradient,color:0x161617,transparent:true,opacity:.46,depthWrite:false}))
  shade.rotation.x=-Math.PI*.5
  scene.add(shade);contact.push(shade)
 }
 const v=new T.Vector3()
 function target(actor,close=false,light=0){
  const size=close?.293:1.35
  const portrait=light===0&&close
  key.target.position.y=close?actor.height*.91:1
  if(portrait){
   // Portrait key offset above the right cheek in metres. Keep the room fixed when orbiting.
   key.position.set(.842,key.target.position.y+1.123,2.27568)
  }else key.position.set(...[[4.1,6.15,5.9],[-4.8,5.8,4.6],[.5,4.9,6]][light])
  key.color.setHex(portrait?0xf4f8ff:0xfffafa)
  key.intensity=portrait?2.285:[1.97,1.97,1.64][light]
  fill.intensity=portrait?.829:[.94,1.,1.21][light]
  edge.intensity=portrait?.628:1.08
  bounce.intensity=portrait?.185:.27
  scene.environmentIntensity=portrait?.21:.245
  Object.assign(shadow.camera,{left:-size,right:size,bottom:-size,top:size,near:1,far:16})
  shadow.camera.updateProjectionMatrix()
  // Override materials apply to the actor only, never turn shadow catchers opaque.
  floor.visible=!scene.overrideMaterial&&actor.root.visible&&!close
  actor.legs.forEach((leg,i)=>{
   leg.foot.getWorldPosition(v)
   contact[i].position.set(v.x,.0005,v.z+.048)
   contact[i].visible=floor.visible
   contact[i].material.opacity=Math.min(.77,Math.max(0,.77-(v.y-.086)*7))
  })
 }
 return {target}
}
