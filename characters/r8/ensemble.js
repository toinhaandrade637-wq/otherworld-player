import {fitDrape} from './drape.js'
import {skinArms} from './armSkin.js'
import {fitNape} from './nape.js'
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
import {enhanceCharacterMaterials} from './realism.js'
import {auditHero} from './heroAudit.js'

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
 // The first pass was built for a narrow game-preview frame. Bring the
 // skull up to a believable adult head-to-shoulder ratio and let the lower
 // cheek overlap the neck transition instead of leaving a long cylinder.
 // The previous compensation enlarged every skull against the torso and made
 // the neutral characters read as oversized heads. Keep the authored facial
 // landmarks intact while restoring an adult head-to-shoulder proportion.
 // The facial plate was still reading as an oversized doll head in the
 // close profile view. Keep the shoulder and neck measurements fixed while
 // bringing the skull back to an adult head-to-shoulder ratio.
 const headGain=[.82,.84,.84,.82,.84,.82,.80,.82][id]??.83
 rig.head.scale.x*=headGain
 rig.head.scale.y*=.94
 // The front-to-back skull depth was still reading as a doll-like block in the strict side plate.\n // Keep the vertical eye line and front width stable while shortening only the hero depth.\n const depthFit=[.86,.91,.90,.90,.90,.90,.84,.88][id]??.90\n rig.head.scale.z*=depthFit
 rig.head.position.y-=.004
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
 fitNape(hair,c)
 const cloth=id===0&&world===0?linShirt(c,rig):dress(c,rig)
 fitDrape(c,rig)
 fitNeck(rig.torso,c)
 const deform=skinArms(c,rig)
 // Final material pass is applied after the tailored garment and arm meshes
 // exist, so exposed neck, torso and hand surfaces share one film-grade skin
 // response without disturbing the authored facial tissue shader.
 enhanceCharacterMaterials(rig.root,c)
 rig.root.name=c.name
 let disposed=false
 function pose(t,action='idle'){
  if(disposed)return
  rig.root.parent?.updateWorldMatrix(true,false)
  rig.pose(t,action);secondary(t,action);eyes(t,action);hair?.userData?.follow?.();if(cloth)cloth(t,action)
  rig.root.updateMatrixWorld(true);deform()
 }
 function dispose(){
  if(disposed)return
  disposed=true
  const items=new Set()
  rig.root.traverse(o=>{
   if(!o.isMesh)return
   items.add(o.geometry)
   for(const m of [o.material].flat()){
    items.add(m);for(const k of Object.values(m))if(k?.isTexture&&!k.userData?.sharedCharacterTexture)items.add(k)
   }
  })
  items.forEach(k=>k.dispose())
  rig.root.removeFromParent()
 }
 pose(0)
 auditHero(rig.root,c)
 return {...rig,pose,deform,dispose,c}
}
export function lights(scene){
 scene.add(new T.HemisphereLight(0xf1f6ff,0xeed4c5,.913))
 function lamp(color,p,power){
  const o=new T.DirectionalLight(color,power)
  o.position.set(...p);o.target.position.y=1.33
  scene.add(o,o.target);return o
 }
 const key=lamp(0xfff5ec,[-3.24,3.95,3.85],1.71)
 key.castShadow=true;key.shadow.mapSize.set(1536,1536)
 Object.assign(key.shadow.camera,{left:-1.15,right:1.15,top:1.2,bottom:-1.7,near:.5,far:9})
 key.shadow.normalBias=.00144;key.shadow.bias=-.00043;key.shadow.radius=3
 lamp(0xcedfff,[3,2.2,1.3],.359)
 lamp(0xfff6eb,[2.3,3.7,-3.6],1.91)
 return key
}
