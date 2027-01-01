// A neutral, scene-independent costume stage. Light follows the set, never the lens.
import * as T from '../r8/three.js'
export function stage(scene,renderer){
 const key=new T.DirectionalLight(0xfff5ec,2.23),fill=new T.HemisphereLight(0xf3f6ff,0xf6d5c3,1.49)
 const edge=new T.DirectionalLight(0xf1f6ff,2.1),bounce=new T.DirectionalLight(0xfaecdb,.4)
 scene.add(key,fill,edge,bounce,key.target)
 key.position.set(3.6,5.85,4.7);key.target.position.set(0,1,0)
 edge.position.set(-3,3,-3.2);bounce.position.set(-4,.3,4)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 key.castShadow=true
 const shadow=key.shadow
 shadow.mapSize.set(1536,1536);shadow.normalBias=.00083;shadow.bias=-.0001;shadow.radius=3;shadow.intensity=.7
 const floor=new T.Mesh(new T.PlaneGeometry(20,20),new T.ShadowMaterial({opacity:.165,color:0x34281c,transparent:true,depthWrite:false}))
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
  const shade=new T.Mesh(new T.PlaneGeometry(.30,.57),new T.MeshBasicMaterial({map:gradient,color:0x372e25,transparent:true,opacity:.46,depthWrite:false}))
  shade.rotation.x=-Math.PI*.5
  scene.add(shade);contact.push(shade)
 }
 const v=new T.Vector3()
 function target(actor,close=false,light=0){
  const size=close?.92:1.35
  key.position.set(...[[3.6,5.85,4.7],[-5,3.85,3],[.5,4.6,6]][light])
  key.intensity=[1.86,2.16,1.78][light];fill.intensity=[1.59,1.22,1.76][light]
  key.target.position.y=close?actor.height*.88:1
  Object.assign(shadow.camera,{left:-size,right:size,bottom:-size,top:size,near:1,far:16})
  shadow.camera.updateProjectionMatrix()
  actor.legs.forEach((leg,i)=>{
   leg.foot.getWorldPosition(v)
   contact[i].position.set(v.x,.0005,v.z+.048)
   contact[i].visible=actor.root.visible
   contact[i].material.opacity=Math.min(.68,Math.max(0,.68-(v.y-.086)*7))
  })
 }
 return {target}
}
