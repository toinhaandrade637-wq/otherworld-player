// Adjust cut only once in the standing pose. All offsets in torso metres.
// Nothing under a wrist, on the head or along a central neckline participates.
import * as T from './three.js'
const {min,max,abs,sqrt,exp,sin,cos,atan2,sign}=Math
function f(a,b,x){const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const G=(x,s)=>exp(-((x/s)**2))
const upperCloth=/^(肩缝与上袖|过肩与袖山|落肩短袖)/
const lowerCloth=/^(前臂与袖克夫|袖克夫)/
const yoke=/^(上装|过肩与衬衫|倒置城市 · )/
export function fitDrape(c,rig){
 const ep=c.episode,i=c.id,torso=rig.torso
 if(ep!==0&&ep!==1&&ep!==2)return
 const bare=ep===0&&i===1||ep===2&&i===2,studs=ep===1&&i===5
 const short=ep===0?i<3:ep===1?i===1||i===3:i===2||i===3
 const size=c.female?.91:i===4?1.056:1
 const peak=ep===0?[.013,0,.009,.012,.029,.012,.014,.017][i]:ep===1?[.021,.005,.014,.016,.024,.016][i]:[.011,.017,0,.008,.009,.008][i]
 const p=new T.Vector3(),n=p.clone(),q=p.clone(),goal=p.clone(),axis=p.clone()
 torso.updateWorldMatrix(true,true)
 const inv=torso.matrixWorld.clone().invert()
 function panel(mesh,arm,fore=false){
  const g=mesh.geometry,{position:pos,normal:norm}=g.attributes
  const to=inv.clone().multiply(mesh.matrixWorld),back=to.clone().invert()
  const nTo=new T.Matrix3().getNormalMatrix(to),nBack=nTo.clone().invert()
  const side=arm?.side
  // Upper and lower pieces approach a common tangent across the elbow.
  // The bent transition is taken from the actual two rig quaternions.
  const half=arm?new T.Quaternion().slerp(arm.lower.quaternion,.5):null
  if(fore)half.invert()
  const elbow=arm?-arm.lower.position.y:0
  const joint=ep===0?[0,0,0,.069,.061,.068,.05,.057][i]:ep===1?[.068,0,.052,0,.069,.067][i]:[.054,.053,0,0,.062,.062][i]
  const skin=bare&&arm
  const plaid=arm&&ep===0&&i===3&&mesh.material.name==='双色大格纹'
  for(let j=0;j<pos.count;j++){
   p.fromBufferAttribute(pos,j)
   n.fromBufferAttribute(norm,j)
   const h=p.y
   if(plaid){
    // One continuous length of tartan is cut before the elbow is bent.
    // A separate UV origin on the lower sleeve breaks its checks.
    const uv=g.attributes.uv
    const a=atan2(p.x,p.z)
    uv.setXY(j,(a+Math.PI)*.42,(h+(fore?0:elbow)+.017)*5.85+.319)
   }
   if(studs&&arm&&h<-.049)continue
   // The suit placket ends above the wrist. Return the last four cm
   // of its piping into the seam once the double layer ends.
   if(ep===0&&i===6&&fore&&h>-.164&&h<-.095&&mesh.material.name==='皮革与包边'){
    const amount=.005*f(-.164,-.147,h)
    const ratio=1-amount/max(.03,sqrt(p.x*p.x+p.z*p.z))
    pos.setXYZ(j,p.x*ratio,h,p.z*ratio)
    continue
   }
   if(fore&&h<-.073||!arm&&h<.286)continue
   let changed=false
   if(!fore&&(!arm||h>-.165)){
    // A shallow fall from the trapezius into the acromion becomes
    // steeper on the lateral deltoid. Both panels share this section.
    p.applyMatrix4(to)
    const x=abs(p.x),y=p.y,z=p.z
    const w=f(size*.098,size*.224,x)*f(.309,.491,y)*(studs&&arm?f(-.049,-.013,h):1)
    if(w>0){
     const slide=skin?f(.38,.519,y)*.018*f(.108,.171,x):peak*w
     const outer=f(.181*size,.268*size,x)
     const round=skin?0:.011*outer*outer*f(.362,.488,y)
     const seam=sin(27*y+1.7*sign(p.x))*.002*outer
     const seamEase=ep===0&&i===0?.0043*G(x-.193,.016)*G(y-.493,.025):0
    p.y-=slide+round-seamEase
     p.x-=sign(p.x)*(.0045*outer*G(y-.454,.056)+seam*w)
     n.applyNormalMatrix(nTo)
     const top=f(.381,.501,y)
     goal.set(sign(p.x)*(.24+.73*outer),1.26*top+.292*top*(1-outer),z*(10.4-4.8*top)).normalize()
     if(n.dot(goal)<0)goal.negate()
     n.lerp(goal,w*(skin?.66:.47)).normalize().applyNormalMatrix(nBack)
     changed=true
    }
    p.applyMatrix4(back)
   }
   if(arm&&!short&&!studs){
    const v=fore?h:h+elbow
    const radial=sqrt(p.x*p.x+p.z*p.z)
    if(radial>.018&&v<.172&&v>-.073){
     const a=atan2(p.x*side,p.z),fold=v-.073-.023*sin(a+side*.27)
     const long=G(v-.104,.066)
     const bias=long*(.0031*sin(3*a+5*v)+.0021*cos(7*a+7*v))+.0048*G(fold,.016)-.0037*G(fold-.019,.012)
     const u=fore?f(-.073,-.002,v):f(.094,.003,v)
     const taper=fore?f(.003,.054,v):f(.001,-.042,v)
     const r=joint*(1+.032*cos(3*a+.41*side)+.027*sin(5*a-8*v))-.013*taper
     const scale=1+(bias+(r-radial)*u*.74)/radial
     p.x*=scale;p.z*=scale
     if(u>0){
      q.set(p.x,v,p.z).applyQuaternion(half)
      q.y+=h-v
      p.lerp(q,.88*u)
      axis.set(sin(a)*side,.17*sin(a*3+.42),cos(a)).applyQuaternion(half).normalize()
      if(n.dot(axis)<0)axis.negate()
      n.lerp(axis,.74*u).normalize()
     }
     changed=true
    }
   }
   if(changed){
    pos.setXYZ(j,p.x,p.y,p.z)
    norm.setXYZ(j,n.x,n.y,n.z)
   }
  }
  if(plaid)g.attributes.uv.needsUpdate=true
  pos.needsUpdate=norm.needsUpdate=true
  g.boundingSphere=g.boundingBox=null
 }
 if(!bare)for(const obj of torso.children){
  if(obj.name==='林序 · 斜襟短衫'){
   for(const o of obj.children)if(o.isMesh&&o.material.name.startsWith('炭灰'))panel(o,null)
  }else if(obj.isMesh&&yoke.test(obj.name)&&!/五金|锁骨|肌肤|肤色/.test(obj.material.name))panel(obj,null)
 }
 for(const arm of rig.arms){
  // The cardigan covers the shared deltoid completely. Its sleeveless
  // counterpart retains that skin; the cardigan needs the hidden cap
  // trimmed just as in the jacket patterns.
  if(ep===2&&i===1)for(const o of arm.upper.children){
   if(!o.isMesh||!o.name.startsWith(arm.upper.name+' / surface '))continue
   const g=o.geometry,idx=g.index.array,p=g.attributes.position,keep=[]
   for(let k=0;k<idx.length;k+=3){
    if(max(p.getY(idx[k]),p.getY(idx[k+1]),p.getY(idx[k+2]))<-.073)
     keep.push(idx[k],idx[k+1],idx[k+2])
   }
   g.setIndex(keep)
  }
  for(const o of arm.upper.children)if(o.isMesh&&(bare?o.name.startsWith(arm.upper.name+' / surface '):upperCloth.test(o.name)))panel(o,arm)
  if(!short&&!studs)for(const o of arm.lower.children)if(o.isMesh&&lowerCloth.test(o.name))panel(o,arm,true)
 }
}
