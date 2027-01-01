// Small rigid assemblies are baked per material and parented to the radius
// or the hand socket. Millimetres here, converted once when assembled.
import * as T from '../r8/three.js'
const {sin,cos,PI,abs,sign,pow}=Math
const vec=(...args)=>new T.Vector3(...args)
const steel=[0xd8d3c9,.31,.63],dark=[0x171619,.55,.04],nickel=[0x777576,.33,.6]
const gold=[0xc7a678,.37,.52],edge=[0x333036,.39,.08]
function batch(parent){
 const groups=new Map()
 function add(material,g,x=0,y=0,z=0,rot){
  if(!groups.has(material))groups.set(material,{pos:[],normal:[],index:[]})
  const {pos,normal,index}=groups.get(material)
  if(rot)g.applyQuaternion(rot)
  g.translate(x,y,z)
  const offset=pos.length/3
  for(const v of g.attributes.position.array)pos.push(v*.001)
  for(const n of g.attributes.normal.array)normal.push(n)
  for(const i of g.index.array)index.push(offset+i)
  g.dispose()
 }
 function pipe(material,line,r,segments=16,closed=false){
  add(material,new T.TubeGeometry(new T.CatmullRomCurve3(line.map(p=>vec(...p)),closed),segments,r,7,closed))
 }
 function box(material,x,y,z,w,h,d,heading=0){
  add(material,new T.BoxGeometry(w,h,d),x,y,z,new T.Quaternion().setFromAxisAngle(vec(0,1,0),heading))
 }
 function disc(material,x,y,z,r,h){
  add(material,new T.CylinderGeometry(r,r,h,40),x,y,z,new T.Quaternion().setFromAxisAngle(vec(0,0,1),PI/2))
 }
 function finish(){
  for(const [[color,roughness,metalness],{pos,normal,index}] of groups){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
   g.setIndex(index)
   const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness,metalness}))
   mesh.name=parent.name+' · '+color.toString(16)
   parent.add(mesh)
  }
 }
 return {add,pipe,box,disc,finish}
}
function watch(g){
 const {add,box,disc,pipe,finish}=batch(g)
 const tau=2*PI
 for(let j=0;j<28;j++){
  const a=tau*j/28
  if(cos(a)>.87)continue
  for(const k of [-1,0,1]){
   const t=a+(k===0?.081:0)
   box(k===0?nickel:steel,26.7*cos(t),k*6.45,34.1*sin(t),3.4,k?5.3:7.2,6.1,-t)
  }
 }
 disc(nickel,-26,0,0,21,7)
 disc(steel,-29.5,0,0,20.2,3.8)
 disc([0xded7c7,.43,.07],-31.6,0,0,17.7,.85)
 disc(steel,-32.9,0,0,1.1,2)
 for(let j=0;j<12;j++){
  const a=tau*j/12
  pipe(dark,[[-32,13.4*cos(a),13.4*sin(a)],[-32,16.8*cos(a),16.8*sin(a)]],j%3?.37:.67,2)
 }
 for(const [dy,dz] of [[-10.9,-7.4],[-5,8.3]])pipe(dark,[[-32.7,0,0],[-32.7,dy,dz]],.72,3)
 pipe(gold,[[-33.6,0,0],[-33.6,13,-4]],.29,3)
 // Worn bezel, crown knurl and minute chapter ring follow the case plane.
 add(steel,new T.TorusGeometry(18.45,.72,6,48),-32.25,0,0,new T.Quaternion().setFromAxisAngle(vec(0,1,0),PI/2))
 for(let j=0;j<60;j++)if(j%5){
  const a=tau*j/60
  pipe(nickel,[[-32.12,16.1*cos(a),16.1*sin(a)],[-32.12,16.97*cos(a),16.97*sin(a)]],.19,2)
 }
 box(steel,-26,21.8,0,5,3.2,5)
 for(let k=-2;k<=2;k++)box(nickel,-26,23.44,k*.92,4.2,.42,.31)
 finish()
}
function bracelet(g,id){
 const {add,pipe,finish}=batch(g)
 if(id===5){
  // Flattened alternating links sit on the oval wrist in the radius frame.
  // Place them by arc length, keeping the link spacing across the curved ends.
  const a=26.1,b=34.5,count=32,arc=[0],shape=t=>vec(a*cos(t),0,b*sin(t))
  for(let j=1;j<=256;j++){
   const t=2*PI*j/256
   arc.push(arc[j-1]+shape(t).distanceTo(shape(t-2*PI/256)))
  }
  for(let j=0;j<count;j++){
   const length=arc[256]*j/count
   let n=1
   while(arc[n]<length)n++
   const t=2*PI/256*(n-1+(length-arc[n-1])/(arc[n]-arc[n-1]))
   const tangent=vec(-a*sin(t),0,b*cos(t)).normalize()
   const axis=vec(0,1,0).applyAxisAngle(tangent,(j%2?1:-1)*.68)
   const link=Array.from({length:16},(_,k)=>{
    const u=k*PI/8
    return shape(t).addScaledVector(tangent,4.76*cos(u)).addScaledVector(axis,3.16*sin(u))
   })
   pipe(j===16?gold:j%2?nickel:steel,link,1.02,20,true)
  }
  finish()
  return
 }
 const leather=id===2
 for(let k=0;k<(leather?2:1);k++){
  const level=k*22
  if(leather){
   const b=new T.CylinderGeometry(1,1,19,40)
   b.scale(27,1,35)
   add(dark,b,0,level)
   for(const dy of [-8,8])pipe(edge,Array.from({length:20},(_,i)=>[27*cos(i*PI/10),level+dy,35*sin(i*PI/10)]),1.2,42,true)
  }
  const count=leather?14:32
  for(let j=0;j<count;j++){
   const a=2*PI*j/count
   const r=leather?2.55:3.1
   const m=leather?steel:j%5===0?gold:j%2?nickel:steel
   add(m,new T.SphereGeometry(r,9,6),(leather?27:25.4)*cos(a),level+.36*cos(7*a),(leather?35:33.4)*sin(a))
  }
 }
 finish()
}
function casework(mount){
 const {add,pipe,box,finish}=batch(mount)
 const leather=[0x242226,.48,.035]
 // A pinched gusset and rolled seams, with a bevel around the bottom.
 const rows=[[-333,4,9],[-332,55,137],[-330,61,142],[-322,65,145],[-310,65,145],[-244,58,139],[-193,50,132],[-168,43,127],[-154,43,124],[-151,41,121],[-150,5,16]]
 const N=48,geo=new T.BufferGeometry(),pos=[],idx=[]
 const round=x=>sign(x)*pow(abs(x),.30)
 rows.forEach(([y,w,d],j)=>{
  for(let k=0;k<N;k++){
   const a=k*PI*2/N,x=round(cos(a)),z=round(sin(a))
   pos.push(x*w-14+.9*sin(5*a+j*.7),y,z*(d-(j>3?8:2)*Math.exp(-x*x/.42)))
   if(j){
    const i=(j-1)*N+k,next=(j-1)*N+(k+1)%N
    idx.push(i,i+N,next,next,i+N,next+N)
   }
  }
 })
 const top=(rows.length-1)*N
 for(let k=1;k<N-1;k++)idx.push(0,k,k+1,top,top+k+1,top+k)
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setIndex(idx)
 geo.computeVertexNormals()
 add(leather,geo)
 for(const side of [-1,1]){
  const offset=side*43-14
  for(const h of [-1,1]){
   const loopIndex=side>0?(h>0?5:N-5):(h>0?N/2-5:N/2+5)
   const welt=rows.slice(2,9).map((_,j)=>{
    const k=((j+2)*N+loopIndex)*3
    return pos.slice(k,k+3)
   })
   pipe(edge,welt,1.9,22)
   box(dark,offset,-176,88*h,9,45,18)
   add(gold,new T.TorusGeometry(8.8,1.9,7,16),offset,-151,88*h,new T.Quaternion().setFromAxisAngle(vec(0,1,0),PI/2))
   pipe(dark,[[offset,-147,88*h],[offset,-113,88*h],[side*21-7,-54,77*h],[side*6,-9,61*h],[side*4,-2,44*h]],7.1)
   add(gold,new T.SphereGeometry(2.5,9,6),offset+side*4,-187,88*h)
   add(nickel,new T.SphereGeometry(3.2,9,6),side*49-14,-332,h*106)
  }
  pipe(edge,[[side*43-14,-171,-96],[side*51-14,-222,-102],[side*56-14,-230,0],[side*51-14,-222,102],[side*43-14,-171,96]],1.8)
  box(dark,side*55-14,-214,0,6,61,29)
  box(gold,side*58-14,-223,0,9,20,24)
  for(const h of [-1,1]){
   pipe(nickel,[[side*45-14,-167,h*93],[side*52-14,-213,h*101],[side*55-14,-224,h*81]],.61,14)
   add(steel,new T.SphereGeometry(1.53,8,5),side*63-14,-223,h*8)
  }
  box(dark,side*63-14,-223,0,4,9,12)
 }
 finish()
}
export function wristAccessories(c,r){
 for(const a of r.arms){
  const {s,twist}=a
  const i=c.id
  if((i===7&&s===-1)||(i===0&&s===1)||i===2||(i===5&&s===-1)){
   const band=new T.Group()
   band.name=i===7?'旧银表':i===2?'铆钉腕带':'手链'
   band.position.copy(a.hand.position).normalize().multiplyScalar(i===7?-.038:i===2?-.029:-.025)
   band.quaternion.setFromUnitVectors(vec(0,1,0),band.position.clone().normalize())
   band.scale.set(a.radius,1,a.radius)
   twist.add(band)
   if(i===7)watch(band)
   else bracelet(band,i)
  }
  // Local +Z is the tool axis. The handle is fitted to the actual span
  // and length of this hand instead of globally scaling an invisible prop.
  const socket=new T.Group()
  socket.name=s===-1?'RightGrip':'LeftGrip'
  socket.position.set(-s*.031*a.palm,-.086*a.palmLength,0)
  socket.userData.radii=[.017*a.palm,.017*a.palmLength]
  a.hand.add(socket)
  a.socket=socket
  if(i===6&&s===-1){
   const grip=new T.Mesh(new T.CylinderGeometry(1,1,.106,28),new T.MeshStandardMaterial({color:0x19181a,roughness:.46}))
   grip.name='手提包 · 皮革提手'
   grip.rotation.x=PI/2
   grip.scale.set(socket.userData.radii[0],1,socket.userData.radii[1])
   socket.add(grip)
   r.bag=new T.Group()
   r.bag.name='徐主任 · 皮革手提包'
   socket.add(r.bag)
   casework(r.bag)
  }
 }
}
