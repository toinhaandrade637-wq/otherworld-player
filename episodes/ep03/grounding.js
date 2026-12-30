import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
// Contact occlusion follows each boot through the articulated hierarchy.
// Evaluate against scene depth rather than floating planes on slopes, ropes and treads.
const measured=new WeakMap()
export function bootPositions(scene,camera,enabled){
 if(!enabled)return []
 if(!measured.has(scene)){
  const shoes=[]
  scene.traverse(node=>{if(node.userData.sole)shoes.push(node)})
  measured.set(scene,shoes)
 }
 camera.updateMatrixWorld()
 const points=[]
 for(const foot of measured.get(scene)){
  let parent=foot
  while(parent&&parent.visible)parent=parent.parent
  if(parent)continue
  foot.updateWorldMatrix(true,false)
  const position=new T.Vector3(0,-.066,.009).applyMatrix4(foot.matrixWorld)
  position.applyMatrix4(camera.matrixWorldInverse)
  if(position.z<-.05&&position.z> -42)points.push(position)
 }
 return points
}
export function darkenContact(colour,depth,cam,width,height,points){
 const sx=cam.projectionMatrix.elements[0]*width*.5,sy=cam.projectionMatrix.elements[5]*height*.5
 const a=cam.matrixWorld.elements
 for(const p of points){
  const z=-p.z,x=width*.5+sx*p.x/z,y=height*.5-sy*p.y/z
  const extent=Math.min(height,.47*sy/Math.max(.2,z-.36))
  const l=Math.max(0,Math.floor(x-extent)),r=Math.min(width,Math.ceil(x+extent))
  const end=Math.min(height,Math.ceil(y+extent))
  for(let j=Math.max(0,Math.floor(y-extent));j<end;j++)for(let i=l;i<r;i++){
   const at=i+j*width,d=depth[at]
   if(Math.abs(d-z)>.38)continue
   const u=(i-width*.5)*d/sx-p.x,v=(height*.5-j)*d/sy-p.y,w=z-d
   const m=u*u+v*v+w*w,up=u*a[1]+v*a[5]+w*a[9]
   if(m>.136||up>.049||up<-.27)continue
   const q=Math.exp(-40*m-69*up*up)
   const shadow=1-.35*q-.22*q*q*q
   for(let b=0;b<3;b++)colour[at*4+b]*=shadow
  }
 }
}
