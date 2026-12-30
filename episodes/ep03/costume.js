import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
import {smooth,mix,clamp} from './layout.js?v=30'
import {actor,teams,footing} from './score.js?v=30'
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
   if(wrinkle&&j>0&&j<rows.length-1){
    const relief=(w-.5*(rows[j-1][1]+rows[j+1][1]))/Math.max(.025,w)
    col.multiplyScalar(clamp(.96+.67*relief,.68,1.055))
   }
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
 // Rolled hem, zipper pull, topstitching, and curved side seams.
 ring(pants,[[hem-.009,w-.004,.141],[hem+.003,w+.004,.146],[hem+.016,w,.145]],20,.014)
 for(const s of [-1,1]){
  wire(pants,.0038,[s*(w-.013),hem+.017,-.064],[s*(w-.024),.139,-.05],[s*(w-.004),.314,-.052],[s*.183,.449,-.068])
  wire(trim,.0027,[s*.172,.417,-.08],[s*.092,.396,-.13],[0,.389,-.146])
  for(let j=0;j<5;j++){
   const y=.196+j*.036
   wire(pants,.0026,[s*.011,y,.143],[s*.042,y+.012,.141])
  }
  wire(trim,.0024,[s*.058,.503,.096],[s*.081,.442,.141],[s*.074,.378,.143])
  pod(silver,s*.074,.377,.143,.0035,.009,.0035)
 }
 pod(silver,0,.455,.134,.008,.015,.005)
 wire(black,.002,[0,.46,.142],[.008,.43,.146],[0,.421,.148],[-.008,.433,.147],[0,.46,.142])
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
 finish()
 return makeHead(parent,mat,i)
}
function makeHead(parent,mat,i){
 const pivot=new T.Group()
 pivot.name='neck'
 pivot.position.set(0,.607,.014)
 parent.add(pivot)
 const {ring,pod,wire,finish}=pattern(pivot,mat)
 const [,,trim,hair,skin]=cloth[i],warm=new T.Color(skin).lerp(new T.Color(0xa94b35),.16)
 // Jaw, cheekbones, ear line, nose bridge and swept fringe. Crown at 1.72 m.
 ring(skin,[[.562,.036,.045,.067,0,warm],[.578,.056,.067,.053],
  [.6,.069,.083,.043],[.636,.085,.094,.035,0,warm],[.654,.087,.095,.032],
  [.688,.089,.102,.026],[.739,.086,.097,.022],[.786,.069,.069,.015]],24)
 ring(skin,[[.625,.011,.01,.132],[.637,.014,.016,.135],[.677,.007,.009,.126]],7)
 wire(0x8d5751,.0028,[-.019,.607,.129],[0,.606,.13],[.019,.607,.129])
 for(const s of [-1,1]){
  pod(skin,s*.086,.646,.015,.014,.029,.017)
  wire(hair,.004,[s*.013,.69,.129],[s*.041,.695,.117],[s*.061,.687,.101])
  wire(0x452f2d,.0038,[s*.016,.662,.129],[s*.035,.665,.123],[s*.052,.663,.112])
  pod(0xc6ae9e,s*.034,.661,.122,.014,.0049,.004,10)
  pod(0x342622,s*.033,.661,.126,.005,.005,.003,10)
  pod(0xe9e4dd,s*.031,.663,.129,.0015,.0015,.001,6)
  wire(0x714742,.0021,[s*.002,.606,.13],[s*.011,.605,.13],[s*.02,.609,.127])
  wire(hair,.006,[s*.079,.709,.067],[s*.085,.679,.051],[s*.084,.647,.044])
  if(i===0){
   wire(silver,.003,[s*.009,.681,.137],[s*.062,.681,.119],[s*.059,.65,.119],[s*.016,.648,.135],[s*.009,.681,.137],[0,.682,.14])
   wire(silver,.0028,[s*.062,.681,.119],[s*.093,.679,.011])
  }
 }
 const bob=i===2
 ring(hair,[[bob?.549:.604,bob?.092:.068,.053,-.042],[.657,.096,.069,-.033],[.705,.101,.112,.016],
  [.762,.093,.107,.02],[.802,.067,.079,.016],[.823,.026,.039,.01]],18,.062)
 for(let k=0;k<24;k++){
  const a=k*.262+.11*i,shade=new T.Color(hair).multiplyScalar(.75+.33*(k%3))
  wire(shade,.0036,[.024*Math.sin(a),.822,.008+.036*Math.cos(a)],
   [.065*Math.sin(a+.12),.8,.015+.076*Math.cos(a+.12)],
   [.094*Math.sin(a+.18),.75,.018+.107*Math.cos(a+.18)],
   [.096*Math.sin(a+.2),.705+.012*Math.cos(7*a),.016+.115*Math.cos(a+.2)])
 }
 for(let k=-3;k<=3;k++){
  const x=k*.023
  ring(hair,[[.693+.013*Math.sin(k+i),.004,.008,.132-Math.abs(x)*.42,x-.011],
    [.739,.022,.02,.113-Math.abs(x)*.36,x],[.788,.024,.034,.064,x+.008]],7)
 }
 if(i===1||i===3){
  // Pivot the tail just below its tie, with a gravity bias while looking down.
  const tail=new T.Group(),strands=pattern(tail,mat)
  pivot.add(tail);tail.position.set(0,.691,-.09).sub(pivot.position)
  strands.ring(hair,[[i===1?-.399:-.246,.014,.02,-.104],[-.205,.043,.038,-.079],
    [-.146,.053,.045,-.063],[-.08,.048,.052,-.036],[0,.038,.037],[.04,.029,.027,.024]],14,.049)
  strands.ring(trim,[[-.019,.043,.042,-.009],[-.005,.042,.044,-.005]],14)
  strands.finish();pivot.userData.tail=tail
 }
 if(i===3)for(const s of [-1,1]){
  pod(black,s*.095,.657,.014,.029,.049,.044)
  pod(trim,s*.119,.658,.013,.009,.033,.031)
  wire(black,.009,[s*.102,.664,.01],[s*.092,.772,.019],[s*.054,.815,.016],[0,.822,.01])
 }
 if(i===2)pod(trim,.092,.682,.041,.014,.041,.024)
 const head=finish()
 head.position.copy(pivot.position).negate()
 return pivot
}
// Local +Y runs wrist to fingertip. +X is the palm normal. A single indexed
// mesh per hand carries all five digits, including independent flexion of the
// three finger segments. Rest positions are immutable for reverse scrubbing.
function makeHand(pattern,skin,side){
 const {ring,pod,count}=pattern
 ring(skin,[[-.021,.027,.029],[.006,.027,.034],[.041,.022,.043],
  [.063,.018,.041],[.078,.012,.035]],14)
 const fingers=[]
 for(let k=0;k<4;k++){
  const z=side*(.0295-k*.0198),L=[.076,.082,.077,.063][k],r=.0098-.0006*k
  const start=count()
  ring(skin,[[0,.92],[.12,1],[.35,.82],[.43,.93],[.53,.83],[.7,.8],
   [.76,.84],[.9,.76],[.97,.57],[1,.19]].map(([u,w])=>[.067+u*L,w*r,w*r*.93,z]),8)
  pod(0xd9af9e,-r*.68,.067+.872*L,z,.002,.009,r*.63,6)
  fingers.push({k,start,end:count(),L})
 }
 // The opposed thumb originates at the thenar pad, outside the finger fan.
 const thumb=count()
 ring(skin,[[.015,.015,.014,side*.026,.006],[.033,.018,.018,side*.037,.012],
  [.057,.014,.014,side*.047,.026],[.074,.012,.013,side*.05,.036],
  [.087,.01,.011,side*.049,.039],[.093,.004,.006,side*.049,.04]],10)
 const mesh=pattern.finish(),geo=mesh.geometry,pos=geo.attributes.position,rest=pos.array.slice()
 pos.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 let previous=-1
 mesh.userData.flex=(amount,pointing)=>{
  const q=Math.round(amount*50)/50,code=q+(pointing?2:0)
  if(previous===code)return
  previous=code
  for(const {k,start,end,L} of fingers){
   const flex=pointing&&!k?.035:q*(.91+k*.048)
   const angles=[flex*.91,flex*2.06,flex*2.8]
   for(let j=start;j<end;j++){
    const x=rest[3*j],y=rest[3*j+1]-.067
    let dx=0,dy=.067
    for(let n=0;n<3;n++){
     const part=L*[.43,.31,.26][n],before=L*[0,.43,.74][n],u=clamp(y-before,0,part)
     dx+=u*Math.sin(angles[n]);dy+=u*Math.cos(angles[n])
    }
    const a=angles[y<L*.43?0:y<L*.74?1:2]
    pos.setXY(j,dx+x*Math.cos(a),dy-x*Math.sin(a))
   }
  }
  for(let j=thumb;j<pos.count;j++){
   const f=smooth(.029,.093,rest[j*3+1])*q
   pos.setXYZ(j,rest[j*3]+.014*f,rest[j*3+1]-.015*f,rest[j*3+2]-side*.04*f)
  }
  pos.needsUpdate=true
  geo.computeVertexNormals()
 }
 return mesh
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
  a.wire(pants,.004,[side*.087,.078,.041],[side*.094,.14,.031],[side*.088,.163,-.042])
  a.wire(black,.002,[side*.083,.08,.044],[side*.093,.143,.036],[side*.089,.169,-.045])
  for(let k=0;k<3;k++){
   const y=.29+.024*k
   b.wire(black,.0021,[side*.055,y,-.032],[side*.062,y+.011,0],[side*.057,y+.008,.028])
  }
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
  // Edge of ribbed cuff and reinforced elbow panel.
  if(i!==4)for(let j=0;j<3;j++){
   const y=.29+.013*j
   b.ring(pants,[[y,.051,.053],[y+.006,.051,.052]],14)
  }
  b.wire(trim,.002,[side*.063,.038,.014],[side*.061,.154,.009],[side*.052,.254,.006])
 }
 const upper=a.finish(),lower=b.finish(),end=leg?e.finish():makeHand(e,skin,side)
 if(leg)end.userData.sole=true
 const name=(leg?'leg':'arm')+(side>0?'+':'-')
 upper.name=name+' upper';lower.name=name+' lower';end.name=name+(leg?' boot':' hand')
 return {side,leg,upper,lower,end}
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
 // Hand-cut cedar. Rounded arrises and end grain belong to the actual
 // transferable piece, in the same three-dimensional frame as the palms.
 const timber=new T.MeshStandardMaterial({vertexColors:true,roughness:.74})
 const key=new T.Group();key.name='F08 • carried key';scene.add(key)
 function timberPart(w,h,d){
  const g=new T.BoxGeometry(w,h,d,14,6,8),p=g.attributes.position,tint=[]
  const c=new T.Color(),corners=V(w/2-.004,h/2-.004,d/2-.004)
  for(let k=0;k<p.count;k++){
   const a=V().fromBufferAttribute(p,k),inside=a.clone().clamp(corners.clone().negate(),corners)
   const q=a.sub(inside).normalize().multiplyScalar(.004).add(inside)
   p.setXYZ(k,q.x,q.y,q.z)
   const grain=Math.hypot(q.z+.08,q.y+.029+.012*Math.sin(17*q.x))
   const v=.86+.117*Math.sin(362*grain)+.048*Math.sin(700*grain+q.x*3)
   c.setHex(0xd29b5c).multiplyScalar(v*(Math.abs(q.x)>w/2-.003?.76:1))
   tint.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.computeVertexNormals()
  const m=new T.Mesh(g,timber);m.castShadow=m.receiveShadow=true;key.add(m);return m
 }
 const chip=timberPart(.32,.077,.16),clip=timberPart(.067,.135,.16)
 clip.position.set(.126,.035,0)
 const hands=[],belts=[]
 const persons=teams.map((name,i)=>{
  const body=new T.Group(),trunk=new T.Group(),limbs=[]
  function part(parent,geo,mat,x,y,z,a,b,c){
   const obj=new T.Mesh(geo,mat);obj.scale.set(a,b,c);obj.position.set(x,y,z);obj.castShadow=true;parent.add(obj);return obj
  }
  body.name=name;group.add(body);body.add(trunk)
  const neck=coat(trunk,clothMat,i)
  const cuff=bracelet(body,metal,i)
  const shade=part(group,new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x172118,opacity:.16,transparent:true,depthWrite:false}),0,0,0,.31,.236,.31);shade.rotation.x=-Math.PI/2;shade.castShadow=false
  for(const side of [-1,1])for(const leg of [true,false]){
   limbs.push(limb(body,clothMat,i,side,leg))
  }
  hands.push(body.getObjectByName('arm+ hand'));belts.push(trunk)
  const axis=V(0,1,0)
  function wristFrame(normal,tangent){
   normal.addScaledVector(tangent,-normal.dot(tangent))
   if(normal.lengthSq()<.00001)normal.crossVectors(tangent,V(0,0,1))
   normal.normalize()
   return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(normal,tangent,V().crossVectors(normal,tangent)))
  }
  function segment(mesh,p,q){
   mesh.position.copy(p).lerp(q,.5);mesh.scale.y=p.distanceTo(q)
   mesh.quaternion.setFromUnitVectors(axis,V().subVectors(q,p).normalize())
  }
  return (t,poses,st)=>{
   const a=poses?.[i]||actor(t,i),reach=a.target?(a.reach||0):0
   const speed=a.speed??(a.moving?1.6:0),run=smooth(1.95,3.14,speed),move=smooth(.015,.57,speed)
   // Unitless distance phase. During stance the shoe travels backwards at
   // the speed of the root, leaving the contact patch fixed on the trail.
   const cycle=(a.stride??a.d??t)/1.44+i*.137,pace=cycle*Math.PI*2
   const breath=Math.sin(t*(1.74+.052*i)+i)*.003*(1-move)*(1-reach)
   const sway=Math.sin(pace)*move*.021
   body.position.set(a.x,a.y+.002,a.z);shade.position.set(a.x,a.y+.021,a.z)
   body.rotation.y=a.theta
   const local=(x,y,z)=>{
    const dx=x-a.x,dz=z-a.z,c=Math.cos(a.theta),s=Math.sin(a.theta)
    return V(dx*c-dz*s,y-a.y-.002,dx*s+dz*c)
   }
   let contact
   if(reach>0){
    const [x,y,z]=a.target
    contact=local(x,y,z)
   }
   // Handoffs stay at waist height. Only work near the riverbed and the
   // lower lashings calls for a full squat. Offset the pelvis behind the feet.
   const bend=contact?reach*smooth(.94,.12,contact.y):0
   const leverReach=st.holder===i&&a.pose==='hold'?reach:0
   const lean=.35*leverReach+bend*.87+reach*.17+move*(.078+.17*run)+breath*1.8
   const hip=.89-.055*leverReach-.484*bend-.009*reach-move*(.036+.023*run+.024*Math.cos(2*pace))+breath
   trunk.position.set(sway,hip,-.143*bend)
   trunk.rotation.set(lean,move*.123*Math.cos(pace)+.011*Math.sin(t*1.27+i)*(1-reach),-sway*.92,'YXZ')
   // Pose at the neck after orienting the rib cage. A worker tracks the
   // shared object. A runner keeps the horizon stable under torso yaw.
   const idle=1-move
   let tilt=.054+.022*Math.sin(1.31*t+i)-.67*lean+.048*run
   let gaze=.132*idle*Math.sin(.81*t+1.97*i)-trunk.rotation.y*.84
   if(contact){
    const target=contact.clone().sub(trunk.position).applyQuaternion(trunk.quaternion.clone().invert()).sub(neck.position)
    const angle=Math.atan2(-target.y,Math.max(.13,Math.hypot(target.x,target.z)))
    tilt=mix(tilt,clamp(.59*angle,-.36,.49),reach)
    gaze=mix(gaze,clamp(Math.atan2(target.x,Math.max(.1,target.z)),-.51,.51),reach)
   }
   neck.rotation.set(tilt,gaze,sway*.74+.012*idle*Math.cos(1.5*t+i),'YXZ')
   // Distinct blocking beats. Use the cue clock only for editorial poses.
   // Live rehearsals trigger the dodge and warning from the action itself.
   if(i===0){
    const pulse=(from,to)=>Math.sin(Math.PI*clamp((t-from)/(to-from)))
    const warning=poses?(poses[2]?.pose==='signal'?poses[2].reach:0):pulse(408.2,409.14)
    const dodge=st.season===1?smooth(.25,.46,st.impact)*smooth(.87,.55,st.impact):0
    const shake=poses?(a.pose==='signal'?reach*Math.sin(8*t):0):pulse(631.2,633.2)*Math.sin(7.1*(t-631.2))
    neck.rotation.x+=.215*warning
    neck.rotation.y+=.24*shake
    // Shift the shoulders away from the pier. The foot on the lever stays planted.
    trunk.rotation.z-=.31*dodge
    neck.rotation.z+=.105*dodge
   }
   if(i===4&&st.season===3&&!poses)neck.rotation.y+=.69*(smooth(1367,1368,t)*smooth(1370,1369,t)+smooth(1409,1410,t)*smooth(1411,1410.3,t))
   const checkBand=i===0&&st.won
   if(checkBand)neck.rotation.x=.47
   const tail=neck.userData.tail
   if(tail)tail.rotation.set(-.74*neck.rotation.x-.033*idle+.11*move*Math.sin(pace-.4),-.38*neck.rotation.y,.13*move*Math.cos(pace))
   const leftHanded=a.pose==='pull'&&(i===5||i===1)
   for(const {upper,lower,end,side,leg} of limbs){
    const slot=cycle+(side>0?.5:0),phase=slot-Math.floor(slot),stance=.486-.102*run
    const swing=clamp((phase-stance)/(1-stance)),lift=Math.sin(Math.PI*swing)*move
    const action=(phase<stance?1-2*phase/stance:2*smooth(0,1,swing)-1)
    const drive=action*move
    const source=leg?V(sway+side*.094,hip,-.143*bend):V(side*.206,.463,0).applyQuaternion(trunk.quaternion).add(trunk.position)
    let dest,rotation
    if(leg){
     const front=.72*stance*drive
     dest=V(side*(.107+.067*bend),.066+(.132+.134*run)*lift,front+.096*bend*side)
     // Ground the heel and toe separately on the same indexed terrain used
     // by the bridge and timeline. Do not snap a stepping foot over a cliff.
     const f=Math.sin(a.theta),g=Math.cos(a.theta)
     const floor=z=>footing(a.x+dest.x*g+z*f,a.z-dest.x*f+z*g,st.season,
      st.floating&&!st.drop,st.fallen,st.sag)
     const heel=floor(dest.z-.064),toe=floor(dest.z+.168)
     const rise=clamp((toe+heel)*.5-a.y,-.115,.115)
     dest.y+=rise*(1-lift)
     const pitch=clamp(Math.atan2(heel-toe,.232),-.35,.35)
     end.rotation.set(.26*lift*Math.cos(Math.PI*swing)+pitch*(1-lift),side*.079*(1-move),0)
     if(side===-1&&a.footTarget){
      const [fx,fy,fz]=a.footTarget
      dest.lerp(local(fx,fy+.103,fz),a.footReach)
      end.rotation.x=-.18*a.footReach
     }
    }else{
     const single=['signal','pull','touch','press','pass'].includes(a.pose)
     const working=contact&&(!single||side===(leftHanded?-1:1))
     const hand=V(side*.263+sway,source.y-.585+.105*Math.abs(drive)+.12*run,
      .086-drive*(.258+.065*run)+.086*run)
     if(contact&&!working)hand.lerp(V(side*.307,source.y-.512,-.146),reach)
     if(a.pose==='preview'&&side===1)hand.lerp(V(-.015,1.265,.316),poses?1:smooth(129,129.56,t)*(1-smooth(132.6,133.2,t)))
     if(checkBand&&side===1)hand.copy(V(-.036,1.286,.343))
     let tangent=hand.clone().sub(source).normalize(),normal=V(-side,0,0),curl=.26+.24*run
     const carries=st.season===2&&i===(st.transfer<.5?2:0)&&!st.lashing&&!st.tied||st.season===3&&i===3&&!st.wedge
     if(carries&&side===1)curl=.61
     rotation=wristFrame(normal,tangent)
     if(working){
      const wheel=a.pose==='wheel'||a.pose==='turn',stone=a.pose==='touch'||a.pose==='press'
      const flat=a.pose==='pass'||a.pose==='tie'||a.pose==='crouch'||a.pose==='hold'&&st.holder!==i
      const aim=contact.clone()
      const forward=flat?V(0,0,1):V(0,stone?-1:1,0),inward=flat?V(0,-1,0):V(0,0,1)
      let flex=stone?.065:a.pose==='signal'?.43:flat?.16:.72
      if(!single)aim.x+=side*.071
      if(leverReach){
       // The press bar runs along world X even when the second rescuer
       // approaches obliquely. Both palms land on its upper surface.
       const cx=i===0?49.05:48.97
       aim.copy(local(cx+(i===0?1:-1)*side*.084,3.94,24))
       forward.set(-Math.sin(a.theta),0,Math.cos(a.theta)).multiplyScalar(i===0?1:-1)
       inward.set(0,-1,0);flex=.69
      }else if(wheel){
       // Move two palms independently around the same copper rim.
       const [x,y,z]=a.target,angle=Math.atan2(y-9.05,x+51)+side*.143
       aim.copy(local(-51+.642*Math.cos(angle),9.05+.642*Math.sin(angle),z+.018))
       inward.set(Math.sin(a.theta),0,-Math.cos(a.theta))
       forward.set(Math.cos(a.theta)*Math.cos(angle),Math.sin(angle),Math.sin(a.theta)*Math.cos(angle))
       flex=.68
      }else if(a.pose==='pass'){
       aim.z-=.104
       aim.y+=i===2?.038:-.038
       if(i===0)inward.y=1
       flex=.29
      }else if(a.pose==='crouch'&&st.season===1){
       if(i===3){aim.x+=.109*side;aim.z-=.095;aim.y-=.10}
       else aim.y+=.086
      }else if(a.pose==='crouch'&&st.season===3)aim.y+=.051
      else if(a.pose==='pull'){aim.x+=side*.018;aim.z-=.021;flex=.62}
      else if(a.pose==='tie'){
       flex=.48
       // The northern bow rises 21 cm above the decking. The two southern
       // turns are much lower and separated along the tree's axis.
       if(i===0&&st.season>=2){
        if(a.target[2]>10){
         aim.copy(local(51.08,3.069,19.581-side*.071))
         forward.set(Math.cos(a.theta),0,Math.sin(a.theta))
        }else{
         aim.copy(local(50.45+side*.036,3.291,-.72-side*.051))
        }
       }else aim.y+=.012
      }
      else if(a.pose==='signal'){forward.set(0,.47,.883);inward.set(-side,0,0)}
      // Target the contact pad on the palm, not the wrist joint.
      hand.lerp(aim.addScaledVector(inward,-.022).addScaledVector(forward,-.052),reach)
      rotation.slerp(wristFrame(inward,forward.normalize()),reach)
      curl=mix(curl,flex,reach)
     }
     end.userData.flex(curl,working&&a.pose==='signal')
     dest=hand
    }
    // Two unequal rigid bones. Bend the elbow away from the ribs and move
    // the knee sideways during a deep squat to clear the forearm.
    const A=leg?.433:.332,B=leg?.438:.294
    const delta=dest.clone().sub(source),D=clamp(delta.length(),Math.abs(A-B)+1e-5,A+B-1e-5)
    delta.normalize()
    dest.copy(source).addScaledVector(delta,D)
    const along=(A*A-B*B+D*D)/(2*D)
    const pole=leg?V(side*(.13+.54*bend),0,1):V(side*.45,-.67,-.83)
    pole.addScaledVector(delta,-pole.dot(delta)).normalize()
    const mid=source.clone().addScaledVector(delta,along).addScaledVector(pole,Math.sqrt(Math.max(0,A*A-along*along)))
    segment(upper,source,mid);segment(lower,mid,dest)
    end.position.copy(dest)
    if(leg)end.position.z+=.043
    else{
     end.quaternion.copy(rotation)
     if(side===1)cuff.move(mid,dest,lower,st,t)
    }
   }
  }
 })
 return (t,yes,poses,st)=>{
   const holding=st.holder>=0&&(poses?.[st.holder]?.pose==='hold'||st.rescue>0)
   pole.visible=st.out>=0;grip.position.y=holding?.89:1.12;lever.scale.y=grip.position.y;lever.position.y=grip.position.y/2
   group.visible=yes
   if(yes)for(const p of persons)p(t,poses,st)
   const summer=st.season===1,autumn=st.season===2,winter=st.season===3
   key.visible=yes&&(summer&&!st.floating||autumn||winter&&!st.wedge)
   if(!key.visible)return
   const formed=st.keyForm||0
   chip.scale.x=1.28-.28*formed
   clip.visible=formed>.001;clip.scale.y=Math.max(.001,formed)
   if(summer){
    // Once shaped the clip stays on the low jig, even as Cheng releases
    // the wood and Chen lashes it. Launch transfers it to the raft.
    key.position.set(11.67,3.085,51.08);key.rotation.set(0,0,0)
    return
   }
   const owner=winter?3:st.transfer<.5?2:0
   const worker=poses?.[owner]||actor(t,owner)
   const palm=hands[owner]
   palm.updateWorldMatrix(true,false)
   key.position.set(.0605,.052,0).applyMatrix4(palm.matrixWorld)
   key.quaternion.setFromRotationMatrix(palm.matrixWorld).multiply(
    new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI*.5))
   const goTo=(point,spin,u)=>{
    key.position.lerp(point,u);key.quaternion.slerp(spin,u)
   }
   if(autumn&&worker.pose==='pass'){
    // Both palms share the same mark before switching custody. Rewinding
    // reconstructs ownership from the cue, not from the last frame seen.
    goTo(V(...worker.target),new T.Quaternion().setFromAxisAngle(V(0,1,0),1.5),worker.reach)
   }else if(autumn&&(st.lashing||st.tied)){
    const belt=belts[0]
    belt.updateWorldMatrix(true,false)
    goTo(V(.207,.06,0).applyMatrix4(belt.matrixWorld),
      new T.Quaternion().setFromRotationMatrix(belt.matrixWorld).multiply(
       new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.PI*.5)),st.tied?1:worker.reach)
   }else if(winter&&st.keySeat){
    goTo(V(50.975,3.224,20.37),new T.Quaternion().setFromAxisAngle(V(0,1,0),.44),st.keySeat)
   }
 }
}
