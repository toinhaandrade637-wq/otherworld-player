// Shared cast. No viewer DOM, camera, render loop, light, listener or canvas.
import {cast,looks} from './design.js'
import {performer} from './ensemble.js'
import {preview} from './preview.js'
import {tissue} from './tissue.js'
import * as T from './three.js'

export const roster=Object.freeze(cast.map(([name,,cm],id)=>Object.freeze({id,name,height:cm*.01})))
export const episodes=Object.freeze(looks.map(([title],i)=>Object.freeze({id:i,title,reference:i<3})))
export const actions=Object.freeze(['idle','walk','point','watch','grip'])
export function createCharacter({id=0,episode=0,detail='full',height,accessory=false,pureScene=false,allowDraft=false}={}){
 if(typeof id==='string')id=roster.findIndex(x=>x.name===id)
 if(typeof episode==='string'&&/^EP0[0-8]$/i.test(episode))episode=Number(episode.slice(-1))
 if(!Number.isInteger(id)||!roster[id])throw RangeError('未知的角色')
 if(!Number.isInteger(episode)||!episodes[episode])throw RangeError('未知的集数')
 if(!['full','preview'].includes(detail))throw RangeError('未知精度')
 if(height!=null&&(!Number.isFinite(height)||height<=0))throw RangeError('身高须为正数，单位为米')
 if(id<6&&episode>2&&allowDraft!==true)throw RangeError(episodes[episode].title+' 暂未定妆。内部试排需显式设置 allowDraft。')
 const instance=performer(id,episode)
 if(detail==='preview')preview(instance)
 const response=tissue(instance.head,id)
 const root=new T.Group(),joints=[]
 root.name=instance.c.name
 root.add(instance.root)
 // Keep navigation in the caller's world frame. Relative posing, costume
 // anchors and body sway stay in instance.root and never reset this pivot.
 if(height!=null)instance.root.scale.multiplyScalar(height/instance.c.height)
 const prop=episode===1&&[0,3].includes(id)?instance.root.getObjectByName(id===0?'银边眼镜':'住宅耳机'):null
 if(prop)prop.visible=!!accessory
 instance.root.traverse(node=>{
  if(node.isGroup)joints.push({node,p:new T.Vector3(),q:new T.Quaternion()})
 })
 let disposed=false,transition=null,lastTime=0
 const actor={root,head:instance.head,arms:instance.arms,legs:instance.legs,torso:instance.torso,
  id,episode,height:height??instance.c.height,look:id>5?'专属造型':episode<3?'定妆参考':'造型初稿',
  setAccessory(value){if(!prop||disposed)return false;prop.visible=!!value;return true},
  setPureScene(value){if(!disposed)root.visible=!value},
  // Explicit transitions only. pose(t) by itself remains deterministic
  // when a shot sequencer seeks back or replaces a take.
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
   response.update(expression)
   instance.pose(time,action)
   if(transition){
    const t=T.MathUtils.smoothstep(time,transition.start,transition.start+transition.seconds)
    if(t<1){
     for(const {node,p,q} of joints){node.position.lerp(p,1-t);node.quaternion.slerp(q,1-t)}
     root.updateWorldMatrix(true,true);instance.deform()
    }else transition=null
   }
   return actor
  },
  dispose(){
   if(disposed)return
   disposed=true;transition=null;joints.length=0
   instance.dispose();root.removeFromParent()
  }
 }
 actor.setPureScene(pureScene)
 return actor.pose(0)
}
