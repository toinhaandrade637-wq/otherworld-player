// Variable aperture. Positions in the head coordinate system (millimetres).
import {irisTex,lashes} from './eyeOptics.js'
import * as T from './three.js'
import {gazeInput,blendLid} from './gaze.js'
import {featuresFor} from './landmarks.js'
const {abs,exp,sqrt,cos,sin,min,max,pow,PI}=Math,clip=x=>max(0,min(1,x)),ga=x=>exp(-x*x)
const ease=x=>clip(x)**2*(3-2*clip(x))
const C=x=>new T.Color(x)
export function eyesForCast(h,skull,skinMat,surface,patch,mat,curve,who,ex,tilt,ap){
 const identity=featuresFor(who)
 const baseUV=skull.geometry.attributes.uv,base=baseUV.array.slice(),p=skull.geometry.attributes.position
 const moving=[],layers=[]
 const sclera=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.09,metalness:0,clearcoat:.56,clearcoatRoughness:.03,ior:1.376,specularIntensity:.96})
 sclera.name='眼表 · 角膜'
 sclera.map=irisTex(who,skinMat.map,ex)
 const edges=mat('眼睑 · 水线',.47),root=mat('上睑缘',.61)
 root.transparent=true;root.opacity=.80;root.depthWrite=false;root.forceSinglePass=true
 // The reflection cards sit on the corneal surface. A physical, translucent
 // film keeps the catchlight rounded and prevents the old unlit white discs
 // from reading as floating decals in a close portrait.
 const glint=new T.MeshPhysicalMaterial({
  vertexColors:true,side:T.DoubleSide,roughness:.06,metalness:0,
  clearcoat:.9,clearcoatRoughness:.025,ior:1.38,specularIntensity:.9,
  transparent:true,opacity:.22,depthWrite:false,forceSinglePass:true
 })
 glint.name='角膜 · 柔光箱反射'
 const axis=h.userData.chin
 function yEye(q,d){
  const w=max(0,1-q*q),k=q*(tilt+identity.eyeTilt-[0,.32,.72,.28,.74,.8,.37,.44][who])+.1*d-.03
  const open=ap*1.16*identity.eyeOpen*[1,.93,1.03,1.04,.99,1.01,1,1.03][who]
  return [k-open*.455*pow(w,.78)-.21,k+open*.494*pow(w,.77)+.29-.42*q*w]
 }
 function chart(x,y){
  return [(x+80)/160,(y+120)/190]
 }
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j)/(p.getY(j)<0?axis:1)
  if(p.getZ(j)>45&&abs(abs(x)-ex)<17&&abs(y)<8)moving.push([j,ga((abs(x)-ex)/10)*ga(y/5.42)])
 }
 let lid=0,sx=0,sy=0,seed=7771+who
 const ran=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const drop=[0,.39,.72,.3,.74,.76,.37,.4][who]
 const local=(u,d)=>d*(ex*identity.eyeOpen+(u*2-1)*14.15*(1+identity.eyeSpacing*.018))
 for(const d of [-1,1]){
  const n=48,m=10
  // Keep the limbus under the lid. The static skin chart stays independent.
  const eye=patch(h,'虹膜与眼白',sclera,n,m,(u,v,i,j)=>{
   const q=2*u-1,k=1-q*q,[a,b]=yEye(q,d)
   const x=local(u,d),y=a+(b-a)*v
   const z=surface(x,y)+.139+.485*k*sin(PI*v)
   const c=C(0xffffff).multiplyScalar(.799-.32*pow(v,3)-.18*q*q-.086*pow(1-v,5))
   const corner=(1-ease((q+1)*4))
   c.g*=1-.24*corner;c.b*=1-.29*corner
   return [x,y,z,c,.5+d*.25+(x-local(.5,d)+.16*d)/80,.5+(y+.12+drop*q)/20]
  },d<0)
  eye.castShadow=false
  // Give the cornea an actual iris and pupil volume. The generated corneal
  // chart remains the fine radial detail, while these nested discs provide a
  // stable limbus, pupil depth and catchlight at portrait distance.
  const [eyeA,eyeB]=yEye(0,d),eyeY=(eyeA+eyeB)*.5,eyeX=local(.5,d),eyeZ=surface(eyeX,eyeY)+1.08
  const irisRadius=who===1||who===2||who===6?4.15:3.75
  const irisMat=new T.MeshPhysicalMaterial({color:who===1||who===2||who===6?0x2d1d18:0x241916,roughness:.34,metalness:0,clearcoat:.28,clearcoatRoughness:.08,emissive:0x080403,emissiveIntensity:.12,side:T.DoubleSide})
  const iris=new T.Mesh(new T.CircleGeometry(irisRadius,32),irisMat);iris.name='虹膜 · 实体';iris.scale.y=.78;iris.position.set(eyeX,eyeY,eyeZ);iris.renderOrder=2;h.add(iris)
  const pupilMat=new T.MeshPhysicalMaterial({color:0x08090a,roughness:.2,metalness:0,clearcoat:.22,side:T.DoubleSide})
  const pupil=new T.Mesh(new T.CircleGeometry(who===1||who===2||who===6?1.72:1.58,28),pupilMat);pupil.name='瞳孔 · 实体';pupil.scale.y=.78;pupil.position.set(eyeX,eyeY,eyeZ+.035);pupil.renderOrder=3;h.add(pupil)
  const catchMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.82,side:T.DoubleSide,depthWrite:false})
  const catchlight=new T.Mesh(new T.CircleGeometry(.46,16),catchMat);catchlight.name='角膜 · 高光';catchlight.position.set(eyeX-1.0*d,eyeY+1.25,eyeZ+.08);catchlight.renderOrder=4;h.add(catchlight)
  const uv=eye.geometry.attributes.uv,rest=uv.array.slice()
  const fold=(u,v)=>{
   const q=2*u-1,k=max(0,1-q*q),[a,b]=yEye(q,d)
   const x=local(u,d),end=a-.39,edge=b-(b-end)*lid
   const y=edge-.08+v*(b+1.54-edge)
   const z=surface(x,y)+.24+.64*k*ga(y/3.65)+.54*sin(PI*v)*k
   return [x,y,z,new T.Color( .869,.779,.765).multiplyScalar(.74+.257*v),...chart(x*.946,-16.1+6.9*v+q*.68)]
  }
  const close=patch(h,'睑板 · 闭合',skinMat,n,8,fold,d<0)
  blendLid(close,n,8)
  close.castShadow=false
  const line=(u,v)=>{
   const q=2*u-1,[a,b]=yEye(q,d),x=local(u,d),w=Math.pow(max(0,sin(PI*u)),.4)
   const y=b-(b-a+.53)*lid+w*(-.14+.66*v)
   return [x,y,surface(x,y)+.44+.72*(1-q*q)*ga(y/3.75),C(0x402723).multiplyScalar(.75+.8*v)]
  }
  const lash=lashes(h,who,d,line)
  const seam=patch(h,'睑缘 · 睫毛根',root,n,2,line,d<0)
  const rim=patch(h,'下睑缘',edges,n,2,(u,v)=>{
   const q=2*u-1,[a,b]=yEye(q,d),x=local(u,d),y=a-.17+.26*v*(1-q*q)
   return [x,y,surface(x,y)+.38+.22*sin(v*PI),C(0xc08376).multiplyScalar(.7+.28*v)]
  },d<0)
  rim.castShadow=seam.castShadow=false
  function light(w,len,offX,offY,color){
   const fn=(u,v)=>{
    const a=u*PI*2,x=ex*d+offX+sx*.672+cos(a)*v*w,y=offY+sy*.54+sin(a)*v*len
    return [x,y,surface(x,y)+.65+.045*(1-v),C(color).multiplyScalar(.78-.46*v*v)]
   }
   const mesh=patch(h,'眼内反光',glint,12,3,fn)
   mesh.castShadow=mesh.receiveShadow=false
   layers.push(()=>{mesh.visible=lid<.26;update(mesh,fn,12,3)})
  }
  light(.66,.51,-1.65,1.19,0xf7efed)
  light(.24,.21,-2.82,1.06,0xc6bbb3)
  light(.58,.18,3.34,-2.18,0x917364)
  layers.push(()=>{
   for(let j=0,k=0;j<=m;j++)for(let i=0;i<=n;i++,k++){
    const w=ease((1-abs(i/n*2-1))/.57)
    uv.setXY(k,rest[2*k]-sx*w/80,rest[2*k+1]-sy*w/20)
   }
   uv.needsUpdate=true
   close.visible=lid>.012
   if(close.visible)update(close,fold,n,8)
   update(seam,line,n,2);lash(lid)
  })
  // Fine eyebrow hairs follow the superciliary ridge.
  const browMaterial=mat('眉弓 · 真实实体',.84)
  const browY=[16,18.5,18,16,15,16,19,16][who]||16
  const browTone=C(who===1||who===2?0x332626:0x241d1c)
  const browPts=[
   [d*(ex+2),browY-.8,surface(d*(ex+2),browY-.8)+.56],
   [d*(ex+11),browY+2.15,surface(d*(ex+11),browY+2.15)+.62],
   [d*(ex+23),browY+1.15,surface(d*(ex+23),browY+1.15)+.58]
  ]
  curve(h,'眉弓 · 真实实体',browMaterial,browPts,.30,browTone)
  const fibre=mat('眉毛 · 细毫',.79)
  fibre.transparent=true;fibre.opacity=.68;fibre.depthWrite=false;fibre.forceSinglePass=true
  const count=who===5?96:who===1?42:who===2?54:46
  let vec=[]
  for(let k=0;k<count;k++){
   const u=ran(),x=14+31.8*u,y=(who===1?15.2:who===3?11.2:14.2)+3.01*sin(u*2.48)-1.44*u*u+(ran()-.5)*(3.69-u*1.05)+.23*d
   vec.push([x,y,.28+.52*ran(),.027+.021*ran(),2.4+ran()*2.1])
  }
  const g=new T.BufferGeometry(),idx=[],pos=[],colors=[]
  for(const [x0,y0,col,w,length] of vec){
   const k=pos.length/3,s=(x0-14)/39
   for(let j=0;j<=4;j++)for(let t of [-1,1]){
    const u=j/4,x=d*(x0+u*length*(.45+.6*s)),y=y0+1.66*u*(1-1.56*s)+sin(u*PI)*.42+t*w*(1-u)
    pos.push(x,y,surface(x,y)+.125+.126*sin(PI*u));colors.push(.16*col,.105*col,.084*col)
    const b=k+j*2
    if(t===1&&j<4)idx.push(b,b+1,b+2,b+1,b+3,b+2)
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx);g.computeVertexNormals()
  let mesh=new T.Mesh(g,fibre);mesh.name='眉弓 · 毛流';h.add(mesh)
 }
 function update(mesh,fn,n,m){
  const geo=mesh.geometry,attr=geo.attributes.position
  for(let j=0,k=0;j<=m;j++)for(let i=0;i<=n;i++,k++){
   const [x,y,z]=fn(i/n,j/m)
   attr.setXYZ(k,x,y<0?axis*y:y,z)
  }
  attr.needsUpdate=true;geo.computeVertexNormals()
 }
 const input=gazeInput(h,who)
 return function(t,action,aim){
  if(!input.changed(t,action,aim))return
  // Scan for a route, settle on the listener, catch a movement, and
  // return to the route. Eyes acquire targets before the neck catches up.
  const beat=(t+.11*who)%10.22
  const mark=(a,len)=>ease((beat-a)/len)
  const pass=(a,b,len=.084)=>mark(a,len)-mark(b,len)
  const shut=(at,down,up)=>{const q=beat-at;return ga(q/(q<0?down:up))}
  lid=max(shut(2.625,.056,.094),shut(4.982,.039,.055)*.81,shut(7.478,.048,.103),shut(9.76,.046,.071)*.68)
  sx=1.60*pass(.761,2.544)+.66*pass(.761,1.23,.168)-.37*pass(2.545,3.235)
    +1.85*pass(4.72,6.446)+.44*pass(4.72,5.25,.21)-1.11*pass(6.447,7.34)
    -1.36*pass(7.34,8.069)+1.72*pass(8.069,9.327)+.38*pass(8.078,8.5,.205)
    +.085*sin(beat*3.12)+.051*sin(beat*6.97)
  sy=.24+.25*pass(.07,.83,.185)-.39*pass(1.1,2.51,.21)-.78*pass(2.513,2.9,.125)
     +.31*pass(4.736,5.64,.144)-.88*pass(7.312,8.105,.136)+.34*pass(8.139,8.58,.17)
     +.09*sin(beat*2.2)-.29*lid
  if(action==='watch'){sx-=1.35;sy-=1.51}
  if(action==='point')sx+=1.2
  if(action==='grip')sy-=1.23
  ;[sx,sy,lid]=input.apply(sx,sy,lid)
  for(const [k,w] of moving)baseUV.setXY(k,base[2*k]-sx*w/160,base[k*2+1]-sy*w/190)
  baseUV.needsUpdate=true
  for(const update of layers)update();h.parent.userData.lidFit?.()
 }
}
