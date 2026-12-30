import * as T from './three.js'
import {blockedReach} from './collision.js'
import {waterBase} from './layout.js'

// A 24-m square contains every camp receiver, including the outer trickles.
// Clip in homogeneous space before dividing by W: the reflected camera can
// be inside the footprint, and a corner behind the eye is not a UV bound.
// The guard bands cover both ripple fields, wind, noise and bilinear taps.
export function mirrorBounds(matrix,w,h){
 let poly=[[-100,89],[-76,89],[-76,113],[-100,113]].map(([x,z])=>new T.Vector4(x,4,z,1).applyMatrix4(matrix))
 const full=[0,0,w,h]
 for(const dist of [a=>a.w-.001,a=>a.w*1.06+a.x,a=>a.w*1.06-a.x,a=>a.w*1.12+a.y,a=>a.w*1.12-a.y]){
  const next=[]
  let p=poly.at(-1),d=dist(p)
  for(const v of poly){
   const e=dist(v)
   if((d>=0)!==(e>=0))next.push(p.clone().lerp(v,d/(d-e)))
   if(e>=0)next.push(v)
   p=v;d=e
  }
  if(next.length<3)return full
  poly=next
 }
 let l=w,r=0,b=h,t=0
 for(const p of poly){
  const x=w*(.5+.5*p.x/p.w),y=h*(.5+.5*p.y/p.w)
  l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y)
 }
 const gx=w*.03+2,gy=h*.06+2
 l=Math.max(0,Math.floor(l-gx));b=Math.max(0,Math.floor(b-gy))
 r=Math.min(w,Math.ceil(r+gx));t=Math.min(h,Math.ceil(t+gy))
 return r>l&&t>b?[l,b,r-l,t-b]:full
}

// One pass for the most visible reach. The other pool, spillway and the
// summer pressure wave keep the lens fallback where a flat sheet is wrong.
export function makeRiverMirror(renderer,cam,software){
 const reflected=new T.PerspectiveCamera(),plane=new T.Plane()
 const ray=new T.Vector3(),eye=new T.Vector3(),size=new T.Vector2()
 const clip=new T.Vector4(),q=new T.Vector4(),last=new T.Matrix4()
 const stats={active:false,width:0,height:0,plane:null,bytes:0}
 const projection=new T.Matrix4()
 let current,river,u,puddle,target,skipped=[],failed=false,stamp=-Infinity,level,lastState,visibility,lastReach
 // The same render target serves both receivers. Detach all references to
 // the colour attachment before drawing, even when a shader branch is off.
 function detach(){
  for(const m of [u,puddle])if(m){m.mirrorMix.value=0;m.mirrorImage.value=null}
  stats.active=false;stats.plane=null;stats.pixelFraction=0
 }
 function bind(name){
  const m=name==='camp'?puddle:u
  m.mirrorImage.value=target.texture
  m.mirrorVP.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse)
  m.mirrorPlane.value.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  m.mirrorMix.value=1
  Object.assign(stats,{active:true,pixelFraction:+(target.scissor.z*target.scissor.w/(target.width*target.height)).toFixed(4),plane:name,width:target.width,height:target.height,
    bytes:target.width*target.height*(software?8:12)})
 }
 function dominantReach(h,st){
  const p=cam.projectionMatrix.elements
  let lower=0,upper=0,centre=0,pond=0
  for(let row=0;row<8;row++)for(let col=0;col<13;col++){
   ray.set((col-6)/6.5/p[0],(row-3.5)/4/p[5],-1).transformDirection(cam.matrixWorld)
   if(ray.y>-.008)continue
   if(puddle){
    const d=(4-eye.y)/ray.y
    if(d>.05&&d<39){
     const r=Math.hypot(eye.x+ray.x*d+88,eye.z+ray.z*d-101)
     if(r<9.2)pond+=(r<4.7?1:.15)/(1+d*.085)
    }
   }
   for(let up=0;up<2;up++){
    let y=up?6.77+.3*h:h,t=(y-eye.y)/ray.y,z=eye.z+ray.z*t
    if(up){
     if(z>-10)continue
     for(let k=0;k<2;k++){
      y=waterBase(Math.min(-12,z))+.3*h
      t=(y-eye.y)/ray.y
      z=eye.z+ray.z*t
     }
    }
    if(t<.05||t>46||(up?z>-12.5:z< -8.5))continue
    if(!river.userData.riverSample(eye.x+ray.x*t,z,y))continue
    if(up&&blockedReach(eye,ray,t,st))continue
    const w=1/(1+t*.11)
    if(up){upper+=w;centre+=w*z}else lower+=w
   }
  }
  if(pond>.19&&pond>=Math.max(upper,lower)){
   plane.normal.set(0,1,0);plane.constant=-4
   return eye.y>4.045?'camp':false
  }
  if(Math.max(upper,lower)<.22)return false
  // A tangent to the upstream pool follows the modest rise toward the sluice.
  const up=upper>.06&&upper>lower*(lastReach==='upstream'?.82:lastReach==='downstream'?1.22:1),z=up?Math.min(-14.1,centre/upper):0
  const m=up?(waterBase(z+2)-waterBase(z-2))*.25:0
  plane.normal.set(0,1,-m)
  plane.constant=m*z-(up?waterBase(z)+.3*h:h)
  plane.normalize()
  return plane.distanceToPoint(eye)>.04?(up?'upstream':'downstream'):false
 }
 function prepareCamera(name){
  reflected.near=cam.near;reflected.far=cam.far;reflected.layers.mask=cam.layers.mask
  reflected.position.copy(eye).addScaledVector(plane.normal,-2*plane.distanceToPoint(eye))
  reflected.up.set(0,1,0).transformDirection(cam.matrixWorld).reflect(plane.normal)
  reflected.lookAt(cam.getWorldDirection(ray).reflect(plane.normal).add(reflected.position))
  reflected.updateMatrixWorld()
  const proj=reflected.projectionMatrix.copy(cam.projectionMatrix),p=proj.elements
  p[0]*=.96;p[5]*=.96
  // Oblique near plane excludes submerged rocks even when the reflected
  // eye sits below the riverbed. Keep 2 cm overlap along masonry footings.
  const cut=plane.clone()
  cut.constant+=name==='camp'?-.003:.02
  cut.applyMatrix4(reflected.matrixWorldInverse)
  clip.set(cut.normal.x,cut.normal.y,cut.normal.z,cut.constant)
  q.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14])
  const denom=clip.dot(q)
  if(denom<.0001)return false
  clip.multiplyScalar(2/denom)
  p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w
  reflected.projectionMatrixInverse.copy(proj).invert()
  return true
 }
 function draw(scene,quality,stateKey,st={}){
  detach()
  if(failed)return
  if(current!==scene){
   current=scene;stamp=-Infinity;lastReach=null
   river=scene.getObjectByName('Upstream → falls → floodplain')
   u=river?.material.uniforms
   puddle=scene.getObjectByName('Valley · 0.8 m grid')?.material.userData.campMirror
   skipped=[]
   // Keep the fern, shrub and vine layers. View-facing spray, falling rain,
   // atmosphere billboards and the water surface are main-pass effects.
   scene.traverse(o=>{
    if(o===river||o.isPoints||o.isLineSegments||o.name.startsWith('林下空气')||
       o.name==='F04 • bypass runoff'||o.name==='F06 • falling streams')skipped.push(o)
   })
  }
  if(!u||!quality||u.winter.value||!river.visible||scene.userData.gray){stamp=-Infinity;return}
  cam.updateMatrixWorld()
  eye.setFromMatrixPosition(cam.matrixWorld)
  if(eye.y>22)return
  renderer.getDrawingBufferSize(size)
  const tier=quality===true?1:Math.min(3,Math.max(1,Math.round(+quality)||1))
  const cap=(software?[448,1280,1920]:[768,1536,2560])[tier-1]
  const sc=Math.min((software?[.36,.7,.75]:[.54,.8,.92])[tier-1],cap/Math.max(size.x,size.y))
  const w=Math.max(1,Math.round(size.x*sc)),h=Math.max(1,Math.round(size.y*sc))
  // Invalidate on cast replacement/hiding even when the caller holds the
  // script clock still. Full projection includes aspect and a lens crop.
  let visible=0
  for(const o of scene.children)if(o.visible)visible=(Math.imul(visible,31)+o.id)|0
  if(target?.width===w&&target.height===h&&last.equals(cam.matrixWorld)&&
    projection.equals(cam.projectionMatrix)&&level===u.level.value&&stateKey===lastState&&
    visible===visibility&&Math.abs(u.time.value-stamp)<(software?.45:.09)){
   bind(lastReach);return
  }
  const name=dominantReach(u.level.value,st)
  if(!name||!prepareCamera(name)){stamp=-Infinity;return}
  const prev=renderer.getRenderTarget(),xr=renderer.xr.enabled,hidden=skipped.filter(o=>o.visible)
  const scissor=renderer.getScissorTest()
  try{
   if(!target)target=new T.WebGLRenderTarget(w,h,{type:software?T.UnsignedByteType:T.HalfFloatType})
   else if(w!==target.width||h!==target.height)target.setSize(w,h)
   const rect=name==='camp'?mirrorBounds(new T.Matrix4().multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse),w,h):[0,0,w,h]
   target.scissor.set(...rect);target.scissorTest=rect[2]<w||rect[3]<h
   hidden.forEach(o=>o.visible=false)
   renderer.xr.enabled=false
   renderer.setRenderTarget(target)
   renderer.clear()
   renderer.render(scene,reflected)
   lastReach=name;visibility=visible
   lastState=stateKey;last.copy(cam.matrixWorld);stamp=u.time.value;level=u.level.value;projection.copy(cam.projectionMatrix)
  }catch(err){
   failed=true
   console.warn('Water reflection unavailable',err)
  }finally{
   hidden.forEach(o=>o.visible=true)
   renderer.xr.enabled=xr
   renderer.setRenderTarget(prev)
   if(scissor)renderer.setScissorTest(true)
  }
  if(!failed)bind(name)
 }
 return {draw,stats,dispose(){
  detach();target?.dispose();target=null;skipped=[];current=river=u=puddle=null
  stats.width=stats.height=stats.bytes=0;failed=false
 }}
}
