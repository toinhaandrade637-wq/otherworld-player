// A distance ruler through the same centre-lines used for the cast. Stop the
// dramatic clock where the whole selected path is physically traversable.
import {length,clamp,sample,routes,trace} from './layout.js?v=20'
import {state,allowed,footing,solo,mainLines} from './score.js?v=20'
export const eyeHeight=1.62
export function traverse(season,upstream=false){
 const alone=season===1&&upstream
 const time=alone?654:[166,550,1030,1356][season]
 const active=state(time)
 const keys=alone?['camp','gate','ridge','shore','ford','bank']:routes[season]
 if(!keys.every(k=>allowed(k,active)))throw Error('路线尚未贯通')
 const line=alone?solo:mainLines[season],metres=length(line)
 const titles={camp:'营地 → 花谷',gate:'花谷 → 水闸',ridge:'水闸 → 石脊',shore:'藤口 → 西岸',ford:'低位浅滩',pontoon:'浮桥',bank:'河岸石台',climb:'东岸 → 峡谷',log:'树桥',ledge:'北锚 → 高地',tower:'高地 → 钟塔'}
 const ends=keys.map((k,i)=>length(trace(keys.slice(0,i+1))))
 function at(d,yaw=0,pitch=0){
  d=clamp(d,0,metres)
  const [x,z]=sample(line,d)
  const [a,b,c]=sample(line,d-1.6),[e,f,g]=sample(line,d+3.8)
  const section=keys[ends.findIndex(end=>end>=d)]
  const angle=Math.atan2(e-a,f-b)+yaw
  const tilt=clamp(Math.atan2(g-c,Math.hypot(e-a,f-b))-.055+pitch,-1.36,1.36)
  const h=footing(x,z,season,allowed("pontoon",active),active.fallen,active.sag)+eyeHeight
  return {eye:[x,h,z],target:[x+7*Math.sin(angle),h+7*Math.tan(tilt),z+7*Math.cos(angle)],section,label:titles[section]}
 }
 return {metres,at,time,alone,ends}
}
