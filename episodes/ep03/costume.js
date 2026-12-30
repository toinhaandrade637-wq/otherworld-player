import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
import {smooth} from './layout.js?v=20'
import {actor,teams} from './score.js?v=20'
const V=(...a)=>new T.Vector3(...a)
const silver=0xc4ccc8,black=0x1a1c21,sole=0x26262a
// Jacket, trousers, trim, hair, skin. Cast order follows score.js.
const cloth=[
 [0x747f86,0x313e45,0xb1c4cf,0x201f20,0xd4a484],
 [0xdfc9b1,0x967866,0xffecd4,0x4a322a,0xe2b396],
 [0x302932,0x221e25,0x98353b,0x1b1820,0xdba98f],
 [0x334960,0x1f2b36,0x7096ab,0x131b26,0xd0a78b],
 [0x28282b,0x3d3534,0xb34436,0x201e1f,0xaf7452],
 [0xa54d32,0x50453f,0xec9252,0x96352a,0xd3a181]
]
const signal=[0x8bddff,0xf4abe1,0xb72c43,0xe2f1fa,0xff7340,0xffcc54]
// Each rigid piece shares a single indexed mesh including its seams and fasteners.
// Rows are [height, half-width, half-depth, centre Z, centre X, optional dye].
function pattern(parent,material,segment=false){
 const pos=[],rgb=[],idx=[]
 function ring(color,rows,n=12,wrinkle=0){
  const start=pos.length/3
  rows.forEach(([y,w,r,z=0,x=0,c=color],j)=>{
   const col=new T.Color(c)
   for(let k=0;k<n;k++){
    const a=k*Math.PI*2/n,f=wrinkle*Math.sin(3*a+j*1.57),b=1+f
    pos.push(x+w*Math.sin(a)*b,y+f*.09,z+r*Math.cos(a)*b)
    const shade=1+f*2.5
    rgb.push(col.r*shade,col.g*shade,col.b*shade)
    if(j){
     const p=start+j*n+k,q=start+j*n+(k+1)%n
     idx.push(p-n,q-n,p,q-n,q,p)
    }
   }
  })
  const last=start+(rows.length-1)*n
  for(let k=1;k<n-1;k++)idx.push(start,start+k+1,start+k,last,last+k,last+k+1)
 }
 function pod(c,x,y,z,w,h,d,n=8){
  ring(c,[[-1,.28],[-.62,.83],[0,1],[.7,.74],[1,.2]].map(([a,b])=>[y+a*h,b*w,b*d,z,x]),n)
 }
 function wire(c,r,...points){
  for(let j=1;j<points.length;j++){
   const a=V(...points[j-1]),b=V(...points[j]),dir=b.clone().sub(a).normalize()
   const u=dir.clone().cross(Math.abs(dir.y)<.8?V(0,1,0):V(0,0,1)).normalize().multiplyScalar(r)
   const v=dir.clone().cross(u),p=pos.length/3,col=new T.Color(c)
   for(const o of [a,b])for(const t of [u,v,u.clone().negate(),v.clone().negate()]){
    pos.push(o.x+t.x,o.y+t.y,o.z+t.z);rgb.push(col.r,col.g,col.b)
   }
   for(let k=0;k<4;k++){
    const q=p+k,l=p+(k+1)%4
    idx.push(q,l,q+4,l,l+4,q+4)
   }
  }
 }
 function finish(){
  // Limb pattern rows span 0 … .5 from joint to joint, with half-sized cuffs
  // beyond either end. The IK scales the finished mesh about its midpoint.
  if(segment)for(let j=1;j<pos.length;j+=3){
   const y=pos[j]
   pos[j]=y+Math.max(0,Math.min(.5,y))-.5
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,material)
  mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
  return mesh
 }
 return {ring,pod,wire,finish,count:()=>pos.length/3}
}
function coat(parent,mat,i){
 const {ring,pod,wire,finish}=pattern(parent,mat)
 const [fabric,pants,trim,hair,skin]=cloth[i],w=[.188,.174,.172,.193,.206,.192][i]
 const hem=[.002,-.117,.059,-.038,.018,-.012][i]
 ring(pants,[[-.103,.136,.084,-.01],[-.049,.189,.133,-.011],[.114,.155,.11]],14)
 ring(fabric,[[hem,w,.141,0,0,pants],[hem+.019,w+.006,.144],[.112,w-.022,.122],
  [.154,w-.006,.127],[.17,w-.014,.12],[.29,w,.142],[.395,w+.01,.14],
  [.46,.217,.122],[.498,.187,.101],[.532,.092,.074]],20,.027)
 ring(skin,[[.485,.069,.071],[.601,.059,.064,.019],[.657,.064,.067,.026]])
 ring(trim,[[.48,.139,.113],[.53,.112,.106,-.009],[.557,.092,.083,-.008]],16,.04)
 // Folded hood, side pocket welts, sleeve piping and a raised zipper.
 if(i===1||i===3||i===5)ring(fabric,[[.376,.083,.043,-.115],[.446,.163,.069,-.108],[.519,.123,.066,-.08],[.541,.098,.036,-.07]],16,.05)
 wire(pants,.005,[0,hem,.145],[0,.16,.132],[0,.29,.145],[0,.404,.144],[0,.502,.115])
 for(const s of [-1,1]){
  wire(trim,.008,[s*.068,.514,.089],[s*.165,.464,.081],[s*.204,.438,.042])
  wire(pants,.009,[s*.074,.08,.121],[s*.136,.175,.085])
  wire(trim,.003,[s*.071,.078,.129],[s*.133,.173,.093])
 }
 if(i===2)for(const y of [.395,.437,.479])wire(trim,.006,[-.041,y,.141],[.04,y,.14])
 // Raised, two-sided numbered cloth patches. No image assets or per-actor textures.
 const lines=[[-1,2,1,2],[1,2,1,0],[1,0,1,-2],[-1,-2,1,-2],[-1,0,-1,-2],[-1,2,-1,0],[-1,0,1,0]]
 for(const s of [-1,1]){
  const z=.149*s
  ring(0xe3dcc8,[[.223,.096,.008,z],[.36,.096,.008,z]],8)
  for(let j=0;j<2;j++){
   const segs=['012345','12','01643','01623','5612','05623','056423'][j?i+1:0]
   for(const id of segs){
    const [a,b,c,d]=lines[id],point=(x,y)=>[s*((j-.5)*.08+x*.022),.29+y*.022,.159*s]
    wire(black,.007,point(a,b),point(c,d))
   }
  }
 }
 // Jaw, cheekbones, ear line, nose bridge and swept fringe. Crown at 1.72 m.
 ring(skin,[[.562,.036,.045,.067],[.586,.064,.077,.045],[.636,.085,.094,.035],
  [.688,.089,.102,.026],[.739,.086,.097,.022],[.786,.069,.069,.015]],16)
 ring(skin,[[.625,.011,.01,.132],[.637,.014,.016,.135],[.677,.007,.009,.126]],7)
 wire(0x8d5751,.0028,[-.019,.607,.129],[0,.606,.13],[.019,.607,.129])
 for(const s of [-1,1]){
  pod(skin,s*.086,.646,.015,.014,.029,.017)
  wire(hair,.004,[s*.013,.69,.129],[s*.041,.695,.117],[s*.061,.687,.101])
  wire(0x452f2d,.0038,[s*.016,.662,.129],[s*.035,.665,.123],[s*.052,.663,.112])
  if(i===0){
   wire(silver,.003,[s*.009,.681,.137],[s*.062,.681,.119],[s*.059,.65,.119],[s*.016,.648,.135],[s*.009,.681,.137],[0,.682,.14])
   wire(silver,.0028,[s*.062,.681,.119],[s*.093,.679,.011])
  }
 }
 const bob=i===2
 ring(hair,[[bob?.549:.604,bob?.092:.068,.053,-.042],[.657,.096,.069,-.033],[.705,.101,.112,.016],
  [.762,.093,.107,.02],[.802,.067,.079,.016],[.823,.026,.039,.01]],18,.062)
 for(let k=-3;k<=3;k++){
  const x=k*.023
  ring(hair,[[.693+.013*Math.sin(k+i),.004,.008,.132-Math.abs(x)*.42,x-.011],
    [.739,.022,.02,.113-Math.abs(x)*.36,x],[.788,.024,.034,.064,x+.008]],7)
 }
 if(i===1||i===3)ring(hair,[[i===1?.292:.445,.019,.023,-.176],[.531,.055,.052,-.136],[.659,.051,.061,-.085],[.738,.038,.039,-.056]],10,.084)
 if(i===3)for(const s of [-1,1]){
  pod(black,s*.095,.657,.014,.029,.049,.044)
  pod(trim,s*.119,.658,.013,.009,.033,.031)
  wire(black,.009,[s*.102,.664,.01],[s*.092,.772,.019],[s*.054,.815,.016],[0,.822,.01])
 }
 if(i===2)pod(trim,.092,.682,.041,.014,.041,.024)
 finish()
}
function limb(body,mat,i,side,leg){
 const [fabric,pants,trim,hair,skin]=cloth[i]
 const a=pattern(body,mat,true),b=pattern(body,mat,true),e=pattern(body,mat)
 const c=leg?pants:fabric
 if(leg){
  a.ring(c,[[-.16,.069,.08],[-.04,.095,.119],[.16,.096,.112],[.31,.081,.094],[.4,.087,.092],[.54,.073,.076],[.62,.047,.05]],12,.035)
  b.ring(c,[[-.13,.062,.07],[-.031,.077,.08],[.06,.072,.076],[.184,.063,.079],
   [.293,.065,.071],[.328,.057,.058],[.37,.064,.063],[.455,.056,.056]],12,.05)
  a.wire(black,.004,[side*.096,0,0],[side*.08,.31,0],[side*.074,.5,0])
  e.ring(sole,[[-.066,.056,.129,.009],[-.048,.065,.145,.012],[-.031,.064,.144,.012,0,i===4?black:0x948877]],12)
  if(i===4){
   e.pod(skin,0,-.01,.003,.057,.047,.117)
   for(let k=-2;k<3;k++)e.pod(skin,k*.019,-.017,.119,.011,.016,.025)
   e.pod(black,0,.006,.052,.062,.043,.051)
   e.wire(trim,.009,[-.038,.046,.069],[.038,.046,.069])
  }else{
   e.ring(black,[[-.031,.063,.14,.009],[-.001,.062,.132,.009],[.018,.061,.098,-.018],[.06,.055,.066,-.042],[.087,.054,.054,-.04,0,pants]],12)
   for(let k=0;k<4;k++)e.wire(k===3?trim:0xa6967b,.003,[-.032,.024+k*.01,.073-k*.014],[.032,.024+k*.01,.073-k*.014])
  }
 }else{
  a.ring(c,[[-.206,.028,.035],[-.117,.061,.072],[.06,.081,.082],[.164,.081,.081,0,0,trim],
   [.212,.077,.079,0,0,trim],[.249,.072,.074],[.364,.064,.063],[.46,.066,.067],[.553,.053,.053],[.643,.015,.017]],12,.036)
  b.ring(i===4?skin:c,[[-.11,.047,.048],[-.04,.064,.067],[.055,.068,.072],[.155,.06,.063],
   [.202,.062,.062],[.252,.052,.052],[.286,.055,.057],[.312,.049,.05,0,0,pants],[.37,.041,.047,0,0,skin],[.47,.033,.04,0,0,skin]],12,.03)
  a.wire(trim,.003,[side*.069,-.056,0],[side*.082,.11,0],[side*.061,.4,0])
  if(i===4)b.wire(0xd39775,.003,[.012,.082,.07],[.02,.124,.062],[.016,.15,.063])
  e.pod(skin,0,-.003,0,.029,.052,.042)
  for(let k=0;k<4;k++)e.pod(skin,-.006*side,.048,.029-k*.02,.014,.034-k*.003,.01)
  e.pod(skin,-side*.024,.006,.034,.015,.036,.019)
 }
 return {side,leg,upper:a.finish(),lower:b.finish(),end:e.finish()}
}
function bracelet(body,mat,i){
 const p=pattern(body,mat)
 p.ring(silver,[[-.031,.053,.056],[-.026,.056,.059],[-.022,.055,.058,0,0,black],[.022,.055,.058,0,0,black],[.027,.056,.059],[.031,.053,.056]],20)
 const glyphs=[
  [[-3,0],[-1,0],[0,2],[1,-2],[2,0],[3,0]],
  [[0,0],[-1,2],[-3,0],[-1,-2],[1,2],[3,0],[1,-2],[0,0]],
  [[-3,1],[-1,1],[1,-1],[3,-1]],
  [[-3,1],[-1,1],[1,-1],[3,-1]],
  [[-3,2],[0,0],[-3,-2],[3,0],[-3,2]],
  [[-1,-2],[-3,0],[-1,2],[-3,0],[3,0],[1,-2],[3,0],[1,2]]
 ]
 const ink=i===3?0x95253b:signal[i],from=p.count()
 p.wire(ink,.003,...glyphs[i].map(([x,y])=>[x*.006,y*.006,.06]))
 const to=p.count()
 if(i===3)p.wire(silver,.002,[-.018,.013,.06],[-.006,.013,.06],[.006,0,.06],[.018,0,.06])
 let recorded
 const stripe=p.finish()
 const cells=[-1,1].map(s=>{
  const a=pattern(body,mat)
  a.ring(signal[i],[[-.016,.004,.013,.002,.057*s],[.016,.004,.013,.002,.057*s]],6)
  return a.finish()
 })
 return {stripe,cells,move(mid,dest,lower,st,t){
  stripe.position.copy(mid).lerp(dest,.863);stripe.quaternion.copy(lower.quaternion)
  const left=st.skills?.[i]??(2-Number(i===0?t>=129:i===2?st.registered:i===3?st.wedge:false))
  cells.forEach((m,j)=>{m.position.copy(stripe.position);m.quaternion.copy(stripe.quaternion);m.visible=j<left})
  if(i===3&&recorded!==st.registered){
   recorded=st.registered
   const color=stripe.geometry.attributes.color,c=new T.Color(st.registered?ink:silver)
   for(let k=from;k<to;k++)color.setXYZ(k,c.r,c.g,c.b)
   color.needsUpdate=true
  }
 }}
}
export function crew(scene){
 const group=new T.Group();group.name='六人站位参考 · 1.72 m';scene.add(group)
 const clothMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89}),metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.4,roughness:.34}),dark=new T.MeshStandardMaterial({color:0x1e2929})
 const cyl=new T.CylinderGeometry(.88,1,1,9)
 const pole=new T.Group(),brass=new T.MeshStandardMaterial({color:0xb7844e,metalness:.4,roughness:.43})
 pole.name='F08 • rescue pole';pole.position.set(49.05,3,24);scene.add(pole)
 const lever=new T.Mesh(cyl,brass);lever.scale.set(.092,1.13,.092);lever.position.y=.56;pole.add(lever)
 const grip=new T.Mesh(cyl,new T.MeshStandardMaterial({color:0xc14226}));grip.rotation.z=Math.PI/2;grip.scale.set(.055,.48,.055);grip.position.y=1.12;pole.add(grip)
 grip.name='F08 • rescue grip'
 const base=new T.Mesh(cyl,dark);base.scale.set(.27,.17,.27);base.position.y=.08;pole.add(base)
 const timber=new T.MeshStandardMaterial({color:0xc68745,roughness:.75})
 const key=new T.Group();scene.add(key)
 const chip=new T.Mesh(new T.BoxGeometry(.32,.077,.16),timber)
 const clip=new T.Mesh(new T.BoxGeometry(.067,.135,.16),timber);clip.position.set(.126,.035,0)
 key.add(chip,clip)
 const persons=teams.map((name,i)=>{
  const body=new T.Group(),trunk=new T.Group(),limbs=[]
  function part(parent,geo,mat,x,y,z,a,b,c){
   const obj=new T.Mesh(geo,mat);obj.scale.set(a,b,c);obj.position.set(x,y,z);obj.castShadow=true;parent.add(obj);return obj
  }
  body.name=name;group.add(body);body.add(trunk)
  coat(trunk,clothMat,i)
  const cuff=bracelet(body,metal,i)
  const shade=part(group,new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x172118,opacity:.28,transparent:true,depthWrite:false}),0,0,0,.31,.236,.31);shade.rotation.x=-Math.PI/2;shade.castShadow=false
  for(const side of [-1,1])for(const leg of [true,false]){
   limbs.push(limb(body,clothMat,i,side,leg))
  }
  const axis=V(0,1,0)
  function segment(mesh,p,q){
   mesh.position.copy(p).lerp(q,.5);mesh.scale.y=p.distanceTo(q)+.01
   mesh.quaternion.setFromUnitVectors(axis,V().subVectors(q,p).normalize())
  }
  return (t,poses,st)=>{
   const a=poses?.[i]||actor(t,i),move=a.moving?1:0,reach=a.target?(a.reach||0):0
   const pace=(a.stride??a.d??t)*4.35
   body.position.set(a.x,a.y+.006,a.z);shade.position.set(a.x,a.y+.021,a.z)
   body.rotation.y=a.theta
   const local=(x,y,z)=>{
    const dx=x-a.x,dz=z-a.z,c=Math.cos(a.theta),s=Math.sin(a.theta)
    return V(dx*c-dz*s,y-a.y,dx*s+dz*c)
   }
   let contact
   if(reach>0){
    const [x,y,z]=a.target
    contact=local(x,y,z)
   }
   const bend=contact?reach*smooth(1.27,.21,contact.y):0
   const lean=bend*.62+reach*.20+.12*move
   const hip=.89-.474*bend-.061*reach-.038*move+.025*move*Math.sin(pace*2)
   trunk.rotation.x=lean;trunk.position.set(0,hip,-.19*bend)
   for(const {upper,lower,end,side,leg} of limbs){
    const f=side*move*Math.sin(pace),up=Math.max(0,-side*Math.cos(pace))*move
    const source=leg?V(side*.097,hip,-.19*bend):V(side*.214,hip+.463*Math.cos(lean),.463*Math.sin(lean)-.19*bend)
    const hand=V(side*.281,source.y-.635+.08*Math.abs(f),.13-f*.28)
    const single=['signal','pull','touch','press','pass'].includes(a.pose)
    if(contact&&(!single||side===1))hand.lerp(contact.clone().add(V(single?0:.064*side,0,-.01)),reach)
    else if(contact)hand.lerp(V(-.4,source.y-.51,-.18),reach)
    if(a.pose==='preview'&&side===1)hand.lerp(V(-.065,1.28,.346),poses?1:smooth(129,129.56,t)*(1-smooth(132.6,133.2,t)))
    const dest=leg?V(side*.126,.067+.129*up,.278*f):hand
    if(leg&&side===-1&&a.footTarget){
      const [fx,fy,fz]=a.footTarget
      dest.lerp(local(fx,fy+.066,fz),a.footReach??reach)
    }
    const L=leg?.423:.349,delta=dest.clone().sub(source),D=Math.min(delta.length(),2*L-.00001)
    delta.normalize();dest.copy(source).addScaledVector(delta,D)
    const out=leg?V(side*.1,0,1):V(side*.52,-.6,-.68)
    out.addScaledVector(delta,-out.dot(delta)).normalize()
    const mid=source.clone().lerp(dest,.5).addScaledVector(out,Math.sqrt(Math.max(0,L*L-D*D*.25)))
    segment(upper,source,mid);segment(lower,mid,dest)
    end.position.copy(dest)
    if(leg)end.position.z+=.043
    else {end.quaternion.copy(lower.quaternion);if(side===1)cuff.move(mid,dest,lower,st,t)}
   }
  }
 })
 return (t,yes,poses,st)=>{
   const holding=st.holder>=0&&(poses?.[st.holder]?.pose==='hold'||st.rescue>0)
   pole.visible=st.out>=0;grip.position.y=holding?.89:1.12;lever.scale.y=grip.position.y;lever.position.y=grip.position.y/2
   const workerId=st.season===3?3:2
   const worker=poses?.[workerId]||actor(t,workerId)
   const handoff=st.season===2&&worker.pose==='pass'
   const placing=st.season===3&&worker.pose==='crouch'&&st.crack&&!st.wedge&&!(st.out>=0)
   const carving=st.season===1&&worker.pose==='crouch'&&!st.floating
   key.visible=yes&&(handoff||placing||carving)&&!!worker.target
   if(key.visible){
    key.position.set(...worker.target);key.rotation.y=placing?.44:handoff?1.5:0
    const h=handoff?0:Math.min(1,worker.reach||0)
    chip.scale.x=1.28-.28*h;clip.scale.y=Math.max(.001,h)
   }
   group.visible=yes;if(yes)for(const p of persons)p(t,poses,st)}
}
