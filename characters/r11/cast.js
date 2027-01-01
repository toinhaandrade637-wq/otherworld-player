// R16 • shared performance in scene coordinates. The caller owns navigation and rendering.
import * as T from '../r8/three.js'
import {design,cast,looks} from '../r8/design.js'
import {makeRig} from './rig.js'
import {addTops} from './tops.js'
import {addBottoms} from './bottoms.js'
import {addHead} from './head.js'

export const roster=Object.freeze(cast.map(([name,,cm],id)=>Object.freeze({id,name,height:cm/100})))
export const episodes=Object.freeze(looks.map(([title],id)=>Object.freeze({id,title,reference:id<3})))
export const actions=Object.freeze(['idle','walk','point','watch','grip'])
export const skin=[0xd5a995,0xf1c6b3,0xe4b9a7,0xd9aa92,0xc79580,0xc88f73,0xe7bcaa,0xc28b76]
export function build({id=0,episode=0,detail='full',height,pureScene=false}={}){
 if(typeof id==='string')id=roster.findIndex(x=>x.name===id)
 if(typeof episode==='string'&&/^EP0[0-8]$/i.test(episode))episode=Number(episode.slice(-1))
 if(!Number.isInteger(id)||!roster[id])throw RangeError('未知的角色')
 if(!Number.isInteger(episode)||!episodes[episode])throw RangeError('未知的集数')
 if(!['full','preview'].includes(detail))throw RangeError('未知精度')
 if(height!=null&&(!Number.isFinite(height)||height<=0))throw RangeError('身高须为正数，单位为米')
 const c={...design(id,0),skin:skin[id],detail}
 const r=makeRig(c),top=addTops(c,r),bottom=addBottoms(c,r),face=addHead(c,r)
 const root=new T.Group(),joints=[]
 root.name=c.name
 root.add(r.root)
 r.root.scale.setScalar((height??c.height)/1.76)
 r.root.traverse(node=>{
  if(node.isBone||node.isGroup)joints.push({node,p:new T.Vector3(),q:new T.Quaternion()})
  if(node.isMesh){node.castShadow=node.name!=='Optical glass';node.receiveShadow=true}
 })
 let disposed=false,transition=null,lastTime=0
 const actor={root,head:r.head,arms:r.arms,legs:r.legs,torso:r.torso,c,
  id,episode,height:height??c.height,walkSpeed:r.walkSpeed*r.root.scale.y,look:'R16 · 日常定妆',ready:face?.ready??Promise.resolve(),
  setAccessory(value){const a=r.root.getObjectByName('Optional');if(!a||disposed)return false;a.visible=!!value;return true},
  setPureScene(value){if(!disposed)root.visible=!value},
  crossfade(action,seconds=.24){
   if(!actions.includes(action)||!(seconds>0)||!Number.isFinite(seconds))throw RangeError('动作或时长错误')
   for(const {node,p,q} of joints){p.copy(node.position);q.copy(node.quaternion)}
   transition={action,start:lastTime,seconds}
  },
  pose(time,action=transition?.action||'idle',expression={}){
   if(disposed)throw Error('人物已释放')
   if(!Number.isFinite(time)||!actions.includes(action))throw RangeError('无效姿态')
   if(transition&&(time<lastTime||action!==transition.action))transition=null
   lastTime=time
   r.pose(time,action)
   if(transition){
    const t=T.MathUtils.smoothstep(time,transition.start,transition.start+transition.seconds)
    if(t<1){
     for(const {node,p,q} of joints){node.position.lerp(p,1-t);node.quaternion.slerp(q,1-t)}
    }else transition=null
   }
   root.updateWorldMatrix(true,true);r.deform()
   if(typeof top==='function')top(time,action)
   if(typeof bottom==='function')bottom(time,action)
   face?.pose?.(time,expression)
   return actor
  },
  dispose(){
   if(disposed)return
   disposed=true;face.cancel();transition=null;joints.length=0
   const resources=new Set()
   root.traverse(n=>{
    if(n.skeleton)resources.add(n.skeleton)
    if(n.geometry)resources.add(n.geometry)
    if(n.material)for(const m of [n.material].flat()){
     resources.add(m)
     for(const t of Object.values(m))if(t?.isTexture)resources.add(t)
    }
   })
   for(const res of resources)if(!res.userData?.shared)res.dispose()
   root.removeFromParent()
  }
 }
 actor.setPureScene(pureScene)
 return actor.pose(0)
}
