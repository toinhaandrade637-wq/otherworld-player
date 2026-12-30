// Variable aperture. Positions in the head coordinate system (millimetres).
import {irisTex,lashes} from './eyeOptics.js'
import * as T from './three.js'
const {abs,exp,sqrt,cos,sin,min,max,pow,PI}=Math,clip=x=>max(0,min(1,x)),ga=x=>exp(-x*x)
const ease=x=>clip(x)**2*(3-2*clip(x))
const C=x=>new T.Color(x)
// Blend the upper boundary of the moving fold into the fixed orbital rim.
// The leading lash edge stays opaque, including during a closed-eye pose.
export function blendLid(mesh,n,m){
 const fabric=mesh.material.clone()
 fabric.name='上睑 · 皮褶'
 fabric.transparent=true
 fabric.depthWrite=false
 fabric.forceSinglePass=true
 mesh.material=fabric
 const g=mesh.geometry,c=g.getAttribute('color'),rgba=new Float32Array(c.count*4)
 for(let j=0,k=0;j<=m;j++)for(let i=0;i<=n;i++,k++){
  const v=j/m,u=i/n
  const alpha=ease((1-v)/.28)*ease(min(u,1-u)*20)
  rgba[4*k]=c.getX(k)
  rgba[4*k+1]=c.getY(k)
  rgba[4*k+2]=c.getZ(k)
  rgba[4*k+3]=alpha
 }
 g.setAttribute('color',new T.BufferAttribute(rgba,4))
}
// Optional local target. x and y are normalised, positive to camera-right
// and up in the frontal view. A supplied weight fades back to the autonomous
// gaze. Either a continuous blink weight or a touch timestamp (seconds in
// pose time) may be used. All events are reversible when scrubbing a shot.
export function gazeInput(h,who){
 const finite=x=>Number.isFinite(x)?x:0
 const reach=[3.18,3.06,3.15,3.02,3.25,3.16,2.92,3.05][who]
 const duration=[.175,.188,.158,.149,.167,.166,.182,.179][who]
 let time,action,tx,ty,amount,close
 return {
  changed(t,pose,aim){
   aim=aim??h.parent?.userData.eyeAim
   const x=max(-1,min(1,finite(aim?.x))),y=max(-1,min(1,finite(aim?.y)))
   const weight=clip(finite(aim?.weight??(Number.isFinite(aim?.x)||Number.isFinite(aim?.y)?1:0)))
   const u=(t-aim?.touch)/duration
   const blink=max(clip(finite(aim?.blink)),u>0&&u<1?ease(u/.31)*ease((1-u)/.61):0)
   if(time===t&&pose===action&&tx===x&&ty===y&&weight===amount&&close===blink)return false
   time=t;action=pose;tx=x;ty=y;amount=weight;close=blink
   return true
  },
  apply(sx,sy,lid){
   const closure=max(close,lid)
   const scan=.083*sin(time*4.63+who)+.041*sin(time*8.13+who)
   // The upper lid masks a larger excursion than the lower lid. Limit
   // pigment displacement to keep the eye corners and lash edges stable.
   const h=tx*reach+scan
   const v=ty*(ty>0?1.75:1.5)+.05*sin(time*2.14+who)-.26*closure
   return [sx+(h-sx)*amount,sy+(v-sy)*amount,closure]
  }
 }
}
export function gaze(h,skull,skinMat,surface,patch,mat,curve){
 const baseUV=skull.geometry.attributes.uv,base=baseUV.array.slice(),p=skull.geometry.attributes.position
 const moving=[],layers=[]
 const sclera=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.09,metalness:0,clearcoat:.56,clearcoatRoughness:.03,ior:1.376,specularIntensity:.96})
 sclera.name='眼表 · 角膜'
 sclera.map=irisTex(0,skinMat.map,32.14)
 const edges=mat('眼睑 · 水线',.47),root=mat('上睑缘',.61)
 root.transparent=true;root.opacity=.69;root.depthWrite=false;root.forceSinglePass=true
 // Use a translucent physical tear-film layer instead of an unlit white
 // billboard. The lower opacity preserves the iris texture through the
 // highlight and avoids a pasted-on game-engine catchlight.
 const glint=new T.MeshPhysicalMaterial({
  vertexColors:true,side:T.DoubleSide,roughness:.06,metalness:0,
  clearcoat:.9,clearcoatRoughness:.025,ior:1.38,specularIntensity:.9,
  transparent:true,opacity:.22,depthWrite:false,forceSinglePass:true
 })
 glint.name='角膜 · 柔光箱反射'
 const axis=h.userData.chin
 function yEye(q,d){
  const w=max(0,1-q*q),k=q*.49+.1*d-.03
  return [k-4.04*pow(w,.78)-.12,k+3.55*pow(w,.80)+.20-.44*q*w]
 }
 function chart(x,y){
  const j=abs(x)/72.4
  return [(.5+(x+Math.sign(x)*max(0,Math.asin(j)-.595)*19)/224),(y+122)/218]
 }
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j)/(p.getY(j)<0?axis:1)
  if(abs(abs(x)-32)<17&&abs(y)<8)moving.push([j,ga((abs(x)-32)/10)*ga(y/5.42)])
 }
 let lid=0,sx=0,sy=0,seed=7771
 const ran=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const drop=.57
 const local=(u,d)=>d*(32.14+(u*2-1)*14.15)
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
  const uv=eye.geometry.attributes.uv,rest=uv.array.slice()
  const fold=(u,v)=>{
   const q=2*u-1,k=max(0,1-q*q),[a,b]=yEye(q,d)
   const x=local(u,d),end=a-.39,edge=b-(b-end)*lid
   const y=edge-.08+v*(b+1.54-edge)
   const z=surface(x,y)+.128+.56*k*ga(y/3.65)+.46*sin(PI*v)*k
   return [x,y,z,new T.Color( .869,.779,.765).multiplyScalar(.74+.257*v),...chart(x*.946,-16.1+6.9*v+q*.68)]
  }
  const close=patch(h,'睑板 · 闭合',skinMat,n,8,fold,d<0)
  blendLid(close,n,8)
  close.castShadow=false
  const line=(u,v)=>{
   const q=2*u-1,[a,b]=yEye(q,d),x=local(u,d),w=Math.pow(max(0,sin(PI*u)),.4)
   const y=b-(b-a+.53)*lid+w*(-.14+.66*v)
   return [x,y,surface(x,y)+.34+.65*(1-q*q)*ga(y/3.75),C(0x402723).multiplyScalar(.75+.8*v)]
  }
  const lash=lashes(h,0,d,line)
  const seam=patch(h,'睑缘 · 睫毛根',root,n,2,line,d<0)
  const rim=patch(h,'下睑缘',edges,n,2,(u,v)=>{
   const q=2*u-1,[a,b]=yEye(q,d),x=local(u,d),y=a-.17+.26*v*(1-q*q)
   return [x,y,surface(x,y)+.28+.17*sin(v*PI),C(0xc08376).multiplyScalar(.7+.28*v)]
  },d<0)
  rim.castShadow=seam.castShadow=false
  function light(w,len,offX,offY,color){
   const fn=(u,v)=>{
    const a=u*PI*2,x=32.19*d+offX+sx*.672+cos(a)*v*w,y=offY+sy*.54+sin(a)*v*len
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
  const fibre=mat('眉毛 · 细毫',.79)
  fibre.transparent=true;fibre.opacity=.57;fibre.depthWrite=false;fibre.forceSinglePass=true
  const count=108
  let vec=[]
  for(let k=0;k<count;k++){
   const u=ran(),x=14+31.8*u,y=12.47+3.01*sin(u*2.48)-1.44*u*u+(ran()-.5)*(3.69-u*1.05)+.23*d
   vec.push([x,y,.28+.52*ran(),.043+.047*ran(),2.4+ran()*2.1])
  }
  const g=new T.BufferGeometry(),idx=[],pos=[],colors=[]
  for(const [x0,y0,col,w,length] of vec){
   const k=pos.length/3,s=(x0-14)/39
   for(let j=0;j<=4;j++)for(let t of [-1,1]){
    const u=j/4,x=d*(x0+u*length*(.45+.6*s)),y=y0+1.66*u*(1-1.56*s)+sin(u*PI)*.42+t*w*(1-u)
    pos.push(x,y,surface(x,y)+.085+.115*sin(PI*u));colors.push(.12*col,.089*col,.08*col)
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
 const input=gazeInput(h,0)
 return function(t,action,aim){
  if(!input.changed(t,action,aim))return
  // Scan for a route, settle on the listener, catch a movement, and
  // return to the route. Eyes acquire targets before the neck catches up.
  const beat=t%10.22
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
  for(const [k,w] of moving)baseUV.setXY(k,base[2*k]-sx*w/224,base[k*2+1]-sy*w/218)
  baseUV.needsUpdate=true
  for(const update of layers)update();h.parent.userData.lidFit?.()
 }
}
