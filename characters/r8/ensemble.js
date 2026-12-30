import {softHands} from './softHands.js'
import {cut,fitLegs} from './silhouette.js'
import {fitNeck} from './neck.js'
import {fitSamples} from './faceSamples.js'
import * as T from './three.js'
import {addFace as linFace} from './linFace.js'
import {linHair} from './linHairFlow.js'
import {linShirt} from './linShirt.js'
import {design} from './design.js'
import {addFace} from './face.js'
import {addHair} from './hair.js'
import {buildBody} from './body.js'
import {dress} from './wardrobe.js'

export function performer(id=0,world=0){
 const c=design(id,world),rig=buildBody(c)
 // Fit is transverse only. Preserve skull dimensions, eye line and leg lengths.
 const [across,depth]=cut(c)
 const secondary=softHands(c,rig)
 fitLegs(c,rig.legs)
 const ease=across*[.88,.952,.937,.88,.909,.895,.946,.94][id]
 rig.torso.scale.set(ease,1,depth)
 if(id===0)rig.head.scale.set(.993/ease,1.016,.998)
 else rig.head.scale.x=.991/ease
 rig.head.scale.z/=depth
 const eyes=id===0?linFace(c,rig.head):addFace(c,rig.head)
 fitSamples(rig.head.getObjectByName('面部 • 骨相').material.map,id)
 // A submillimetre wire is narrower than the studio shadow-map texel.
 // Preserve the metal's own shading without a second, heavy frame.
 rig.head.traverse(o=>{
  if(o.isMesh&&/^(银边镜框|镜腿|鼻托|双镜鼻梁)$/.test(o.name))o.castShadow=false
 })
 const hair=id===0?linHair(rig.head):addHair(c,rig.head,rig.torso)
 // Front-view eye-to-crown and ear-line checks, independent of camera and skull.
 if(c.episode===0){
  const [width,height]=[[1.022,.984],[1.009,.978],[1,1.008],[1,.976],[.988,1],[1.029,.983],[1.016,.994],[.994,.996]][id]
  hair.scale.x*=width;hair.scale.y*=height
 }
 const cloth=id===0&&world===0?linShirt(c,rig):dress(c,rig)
 fitNeck(rig.torso,c)
 rig.root.name=c.name
 let disposed=false
 function pose(t,action='idle'){
  if(disposed)return
  rig.root.parent?.updateWorldMatrix(true,false)
  rig.pose(t,action);secondary(t,action);eyes(t,action);hair?.userData?.follow?.();if(cloth)cloth(t,action)
  rig.root.updateMatrixWorld(true)
 }
 function dispose(){
  if(disposed)return
  disposed=true
  const items=new Set()
  rig.root.traverse(o=>{
   if(!o.isMesh)return
   items.add(o.geometry)
   for(const m of [o.material].flat()){
    items.add(m);for(const k of Object.values(m))if(k?.isTexture)items.add(k)
   }
  })
  items.forEach(k=>k.dispose())
  rig.root.removeFromParent()
 }
 pose(0)
 return {...rig,pose,dispose,c}
}
export function lights(scene){
 scene.add(new T.HemisphereLight(0xf1f6ff,0xeed4c5,1.24))
 function lamp(color,p,power){
  const o=new T.DirectionalLight(color,power)
  o.position.set(...p);o.target.position.y=1.33
  scene.add(o,o.target);return o
 }
 const key=lamp(0xfff5ec,[-2.71,3.65,4.1],1.37)
 key.castShadow=true;key.shadow.mapSize.set(1536,1536)
 Object.assign(key.shadow.camera,{left:-1.15,right:1.15,top:1.2,bottom:-1.7,near:.5,far:9})
 key.shadow.normalBias=.00144;key.shadow.bias=-.00043;key.shadow.radius=3
 lamp(0xcedfff,[3,2,1.5],.455)
 lamp(0xfff6eb,[2.3,3.7,-3.6],2.42)
 return key
}
