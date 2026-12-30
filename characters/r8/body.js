import {cut} from './silhouette.js'
// Performer rig. Metres in a local, 1.76 m rest frame, positive Z faces camera.
// Motion is a seekable function of time. No retained pose from previous clips.
import * as T from './three.js'
import {V,group,paints,loft,pod,box,pipe,seal,skirt,hips,lower} from './lower.js'
const {sin,cos,sqrt,PI,max,min,abs}=Math
const tau=PI*2,clamp=(u,a=0,b=1)=>max(a,min(b,u))
const lerp=(a,b,k)=>a+(b-a)*k
function neck(c,base,m){
 const g=group(base,'neck base')
 const skin=m(c.skin,.64),f=c.female?.90:c.id===4?1.07:1
 loft(g,skin,[[.413,.143,.071,-.014,0,.6],[.466,.123,.074,-.014,0,.9],[.499,.081,.067,-.022],[.527,.062,.06,-.02],[.563,.053,.057,-.014,0,.89],[.596,.051,.056,-.009,0,.76],[.632,.056,.063,-.005,0,.64],[.653,.06,.062,-.007,0,.5]],34,{steps:3,warp:(u,x,z)=>{
  u[0]*=f
  if(z>0){
   const centre=.029+(u[1]-.56)*.39
   u[2]+=.0038*Math.exp(-(((abs(u[0])-centre)/.01)**2))
   if(!c.female)u[2]+=.0035*Math.exp(-(((u[1]-.566)/.015)**2+(u[0]/.011)**2))
  }
 }})
 seal(g)
}
// Solve in the handle frame: the cylinder axis is local Y. Test the actual
// rigid phalanx surfaces against the barrel, allowing 0.46 mm pad compression.
// Reading local matrices keeps this independent of camera and frame history.
function closeGrip(gauge,fingers,thumb,distal){
 const mount=gauge.parent
 mount.updateMatrix();gauge.updateMatrix()
 const carry=mount===thumb.parent
 const palm=carry?new T.Matrix4().makeRotationX(PI/2).multiply(gauge.matrix.clone().invert()):
  new T.Matrix4().multiplyMatrices(mount.matrix,gauge.matrix).invert()
 const limit=((gauge.userData.handleRadius||.0175)-.00046)**2
 function contact(parent,joint,lo,hi,child){
  const model=new T.Matrix4(),samples=(child||joint).children
  if(child)child.updateMatrix()
  for(let pass=0;pass<11;pass++){
   const angle=(lo+hi)*.5
   joint.rotation.z=angle;joint.updateMatrix()
   model.multiplyMatrices(parent,joint.matrix)
   if(child)model.multiply(child.matrix)
   const a=model.elements
   let minimum=Infinity
   for(const mesh of samples){
    if(!mesh.isMesh)continue
    const xyz=mesh.geometry.attributes.position.array
    for(let j=0;j<xyz.length;j+=3){
     const x=xyz[j]*a[0]+xyz[j+1]*a[4]+xyz[j+2]*a[8]+a[12]
     const z=xyz[j]*a[2]+xyz[j+1]*a[6]+xyz[j+2]*a[10]+a[14]
     minimum=min(minimum,x*x+z*z)
    }
   }
   // The opposed thumb rotates in the opposite direction.
   if(child?minimum<limit:minimum>=limit)lo=angle
   else hi=angle
  }
  return model
 }
 for(const [base,mid,tip] of fingers){
  const first=contact(palm,base,.24,.80)
  const second=contact(first,mid,.39,1.58)
  contact(second,tip,.2,1.28)
 }
 contact(palm,thumb,.64,.97,distal)
}
function handModel(c,p,s,m){
 const derm=m(c.skin,.64),nails=m(new T.Color(c.skin).lerp(new T.Color(0xf4c1b5),.36).getHex(),.38)
 const inward=-s
 const hill=(x,w)=>Math.exp(-((x/w)**2))
 // Warm the high-contact pads and knuckles without painting seams over
 // the joints. Values are baked into the same surface as the skin.
 function warm(mesh,mask){
  const {position:v,color:a}=mesh.geometry.attributes
  for(let j=0;j<v.count;j++){
   const q=mask(v.getX(j),v.getY(j),v.getZ(j))
   a.setXYZ(j,a.getX(j)*(1+.046*q),a.getY(j)*(1-.087*q),a.getZ(j)*(1-.069*q))
  }
 }
 const starts=[.086,.0895,.085,.078],axes=[.031,.0101,-.0111,-.0309]
 // Continuous metacarpal surface. The dorsal tendons rise from the skin
 // as the hand narrows towards the wrist. Scallop each web at its own depth.
 const palm=loft(p,derm,[
  [-.102,.003,.035,.002],[-.097,.0076,.04,.002],[-.089,.0117,.041,.002],
  [-.082,.014,.042,.001],[-.072,.0156,.043],[-.062,.0164,.043],
  [-.045,.0175,.041,.001],[-.033,.0188,.038,.001],[-.022,.0194,.035],
  [-.012,.02,.0328],[-.002,.021,.031],[.008,.021,.03],[.016,.0195,.027],[.022,.014,.022]
 ],52,{power:.78,steps:3,warp:(v,x,z)=>{
  const y=v[1],d=-x*inward,reach=clamp((-y-.003)/.077)
  if(d>0){
   let ridge=0
   for(let k=0;k<4;k++){
    const u=v[2]-axes[k]*(.49+.51*reach)
    ridge+=.00147*hill(u,.0039)*hill(y+.049,.026)+.0035*hill(u,.0087)*hill(y+starts[k]-.004,.012)
   }
   v[0]+=s*d*(ridge+.0015*hill(y+.049,.05))
  }else{
   // Thenar and hypothenar pads flank the central crease. Keep the distal
   // palm recessed for the barrel of the grip.
   const hollow=.0046*hill(z,.36)*hill(y+.044,.023)
   const pad=.009*hill(z-.55,.34)*hill(y+.03,.022)+.003*hill(z+.54,.35)*hill(y+.045,.028)
   const crease=hill(y+.066+.01*z,.0016)+hill(y+.045-.014*z,.0018)
   v[0]+=inward*(-d)*(pad-hollow-.00076*crease+.00351*hill(y+.079,.011))
   v[3]*=1-.067*crease-.046*hill(z,.37)
  }
  v[1]+=(.01*hill(z+.94,.43)+.003*hill(z-.9,.6))*clamp((-y-.069)/.029)
  v[3]*=1-.095*clamp((-y-.085)/.017)-.047*hill(y+.008,.003)
 }})
 warm(palm,(x,y,z)=>.86*hill(y+.078,.019)+.44*hill(y+.032,.022)*hill(z-.021,.015))
 // Short curved nail plates, bevelled towards the free edge and cuticle.
 function nail(g,r,L,thumb=false){
  const plate=loft(g,nails,[[-.871*L,.058*r,.32*r,0,0,1.15],[-.798*L,.097*r,.551*r,0,0,1.09],[-.551*L,.106*r,.603*r],[-.36*L,.077*r,.54*r],[-.29*L,.045*r,.314*r,0,0,.94]],14,{power:.85,warp:(v,x,z)=>{
   v[0]+=r*(.899-.135*z*z-.19*hill(v[1]+.938*L,.192*L))
  }})
  if(thumb)plate.rotation.y=-PI*.5
  else if(s<0)plate.rotation.y=PI
 }
 const finger=[]
 for(let k=0;k<4;k++){
  const radius=[.01065,.0107,.01,.0089][k]
  const start=starts[k],z=axes[k]
  const lengths=[[.038,.026,.02],[.041,.028,.021],[.039,.026,.019],[.031,.02,.017]][k]
  let parent=p
  const row=[]
  for(let j=0;j<3;j++){
   const g=group(parent,'finger '+k+' / '+j,0,j?-lengths[j-1]:-start,j?0:z)
   const r=radius*(1-j*.069),L=lengths[j]
   const rows=j===2?[[-L,.181],[-L+.0012,.557],[-L+.0035,.836],[-L*.576,.955],[-.006,.936],[-.002,.949],[.001,.923],[.004,.82],[.007,.462]]:[[-L-.007,.481],[-L-.004,.822],[-L-.001,.966],[-L+.002,1],[-L+.006,.953],[-L*.54,.92],[-.006,.986],[-.003,1],[.001,.989],[.004,.88],[.007,.575]]
   const digit=loft(g,derm,rows.map(([y,f])=>[y,r*f,r*f*.955]),16,{warp:(v,x,z)=>{
    const y=v[1],front=x*inward
    const cut=hill(y+L-.003,.0011)+.75*hill(y+.002,.0012)
    if(j===0){
     const web=hill(y+.004,.012)
     if(front<0)v[0]+=s*.0038*web*(-front)
     v[2]*=1+.084*web
    }
    if(j===2){
     v[0]+=inward*.0011*hill(y+L*.65,L*.33)
     if(front<0)v[0]+=inward*.0004*hill(y+L*.6,.005)
    }
    if(front>0)v[0]-=inward*.00053*cut*front
    v[3]*=1-.082*cut*max(0,front)-.081*z*z
   }})
   warm(digit,(x,y)=>.73*hill(y+.001,.004)+.64*hill(y+L,j===2?.011:.005))
   if(j===2)nail(g,r,L)
   seal(g)
   row.push(g);parent=g
  }
  finger.push(row)
 }
 const thumb=group(p,'thumb',inward*.013,-.018,.026)
 loft(thumb,derm,[[-.052,.003,.004],[-.048,.01,.011],[-.044,.0125,.0126],[-.037,.0126,.0128],[-.03,.014,.014],[-.019,.016,.016],[-.011,.0165,.016],[.002,.014,.012],[.01,.009,.009],[.015,.005,.004]],24)
 const last=group(thumb,'thumb distal',0,-.043,0)
 const tip=loft(last,derm,[[-.03,.003,.004],[-.028,.007,.008],[-.024,.01,.011],[-.019,.0115,.0114],[-.012,.0117,.0115],[-.006,.011,.011],[0,.012,.012],[.005,.01,.01],[.009,.006,.006]],20,{warp:(v,x,z)=>{v[2]-=.0012*hill(v[1]+.02,.009)}})
 warm(tip,(x,y)=>.67*hill(y+.024,.012))
 nail(last,.0118,.03,true)
 seal(last);seal(thumb);seal(p)
 const size=c.female?.921:c.id===4?1.062:1
 p.scale.setScalar(size)
 // Flexion in radians for a 35 mm cylinder. Each digit has a different
 // metacarpal offset, length, and distal pad, including the short little finger.
 const wrap=[[.55,1.21,.60],[.65,1.35,.57],[.55,1.245,.57],[.43,.685,.66]]
 return (t,hold,point,book=false,writing=false,gauge=null)=>{
  const force=clamp(hold+point)
  for(let k=0;k<4;k++){
   const [base,mid,tip]=finger[k],bend=[.045,.097,.173,.244][k]+.018*sin(1.53*t+.52*k+s)+.012*cos(c.id*3+k)
   if(writing){
    const [a,b,c]=[[.253,.931,.442],[.344,1.123,.478],[.77,1.52,.86],[.84,1.5,.84]][k]
    base.rotation.set([-.216,-.184,.018,.041][k],0,a)
    mid.rotation.z=b;tip.rotation.z=c
    continue
   }
   if(book){
    base.rotation.set((k-1.5)*.082,0,inward*(.164+.005*k))
    mid.rotation.z=inward*.067;tip.rotation.z=inward*.036
    continue
   }
   const [a,b,lastBend]=point?(k===0?[.006,.023,.004]:[.95+.089*k,1.56,.83]):wrap[k]
   base.rotation.set(((k-1.38)*.021+.006*sin(1.38*t+k))*(1-force),0,inward*lerp(.068+bend,a,force))
   mid.rotation.z=inward*lerp(.198+1.18*bend,b,force)
   tip.rotation.z=inward*lerp(.104+.56*bend,lastBend,force)
  }
  if(writing){
   thumb.rotation.set(-.188,-.21,.564,'ZXY');last.rotation.set(.001,.11,-.509)
   return
  }
  if(book){
   thumb.rotation.set(-.58,inward*.19,inward*.085,'ZXY')
   last.rotation.set(.32,0,-inward*.125)
   return
  }
  thumb.rotation.set(-.278+.338*hold+.295*point,-inward*(.178+.201*force),inward*(.134+.656*hold+.746*point),'ZXY')
  last.rotation.set(.06+.39*hold+.933*point,-inward*.095,inward*(.219-.939*hold-.532*point))
  if(gauge)closeGrip(gauge,finger,thumb,last)
 }
}
function limbSkin(c,arm,m){
 const {upper:a,lower:b,hand:h,side:s}=arm
 const sleeveless=c.id===1&&c.world===0
 const skin=m(c.skin,.64),size=c.female?.89:c.id===4?1.1:1
 const rows=lines=>lines.map(([y,w,d,z=0,x=0,k=1])=>[y,w*size,d*size,z,x*s,k])
 // Deltoid, biceps, elbow point and compressed flexor side.
 loft(a,skin,rows([[-.348,.017,.016,-.004,0,.73],[-.337,.029,.029,-.002],[-.315,.032,.034,-.002],[-.282,.033,.035],[-.239,.038,.042],[-.185,.046,.049],[-.133,.052,.054,.003],[-.08,.054,.056,.001,.004],[-.034,.054,.055,.003,.006],[.002,.048,.047,-.001,.003],[.028,sleeveless?.046:.033,sleeveless?.044:.034],[sleeveless?.049:.04,sleeveless?.03:.012,sleeveless?.03:.013],[sleeveless?.056:.042,.009,.012]]),26,{steps:3,warp:(v,x,z)=>{
  if(c.id===4&&v[1]>-.218+.009*x)v[3]*=1.20
 }})
 loft(b,skin,rows([[-.279,.014,.022],[-.273,.02,.029],[-.262,.022,.031],[-.251,.023,.031],[-.238,.023,.031],[-.208,.024,.031],[-.15,.028,.034],[-.088,.037,.042,.002,.003],[-.061,.04,.043,.003,.003],[-.026,.036,.037],[-.006,.033,.035,-.003,0,.85],[.018,.029,.031,-.005],[.029,.015,.015]]),26)
 if(c.id===4&&s===1){
  // Scars sit on the forearm outside the pale cuff line.
  const scar=m(0xc88c70,.74)
  pipe(b,scar,.0018,[[.037,-.098,.025],[.039,-.112,.015],[.0378,-.121,.008],[.035,-.135,-.002],[.032,-.151,-.013]])
  pipe(b,scar,.00094,[[.038,-.119,.015],[.035,-.131,.022],[.03,-.143,.026]])
 }
 if(c.id===2&&c.world===0){
  const hide=m(0x1a161c,.44),silver=m(0xb2adb1,.25,.66)
  const cuff=group(b,'studded leather cuff',0,s===1?-.227:-.188,0)
  loft(cuff,hide,[[-.016,.024,.03],[-.014,.027,.034],[.014,.027,.034],[.016,.024,.031]],30)
  for(let k=0;k<12;k++){
   const angle=tau*k/12
   pod(cuff,silver,.027*sin(angle),0,.034*cos(angle),.003,.003,.003,8)
  }
  for(const y of [-.012,.012])loft(cuff,silver,[[y-.0009,.0273,.0343],[y+.0009,.0273,.0343]],30)
  if(s===1)loft(cuff,hide,[[.018,.026,.033],[.022,.028,.034],[.033,.028,.034],[.036,.025,.032]],28)
  seal(cuff)
 }
 seal(a);seal(b)
 return handModel(c,h,s,m)
}
function wristwear(c,arm,m){
 const band=group(arm.lower,c.id===7?'old silver watch':'wrist instrument',0,-.229,0)
 const size=c.female?.91:c.id===4?1.1:1
 band.scale.set(size,1,size)
 const nickel=m(c.id===7?0xaa9e87:0xb6c2c6,.39,.59),banding=m(0x242428,.53,.14),screen=m(0x1a1d23,.28,.30)
 if(c.id===7){
  loft(band,m(0x77716c,.43,.61),[[-.013,.03,.037],[.013,.03,.037]],28)
  for(let j=0;j<24;j++){
   const a=tau*j/24
   if(cos(a)>.77)continue
   box(band,nickel,.03*sin(a),0,.037*cos(a),.0075,.025,.0028).rotation.y=a
   box(band,screen,.031*sin(a),0,.038*cos(a),.0068,.009,.0017).rotation.y=a
   box(band,nickel,.0316*sin(a),0,.0388*cos(a),.0068,.0076,.0019).rotation.y=a
  }
  const dial=group(band,'minute hand',0,0,.037)
  const disc=(mat,r,z,h)=>{
   const geo=new T.CylinderGeometry(r,r,h,48)
   const mesh=new T.Mesh(geo,mat);mesh.rotation.x=PI/2;mesh.position.z=z;dial.add(mesh)
  }
  disc(nickel,.024,0,.009);disc(screen,.021,.004,.003);disc(m(0xc8b994),.019,.005,.002)
  for(let j=0;j<12;j++){
   box(dial,banding,sin(j*PI/6)*.016,cos(j*PI/6)*.016,.00625,.001,j%3?.003:.005,.0008).rotation.z=-j*PI/6
  }
  pipe(dial,banding,.00086,[[-.009,.006,.007],[0,0,.007],[.005,.012,.007]],5,true)
  pod(dial,nickel,0,0,.008,.002,.002,.001)
  pod(dial,nickel,.024,0,0,.003,.003,.003)
  seal(dial);seal(band);return {band,cells:[]}
 }
 const inactive=c.world===8
 const hue=[0x8bdcff,0xee9dee,0xb32239,0xd9edf2,0xf87739,0xe9c449][c.id]
 const ink=m(hue,.36,.17)
 ink.emissive.set(hue);ink.emissiveIntensity=.37
 const shell=c.world===0?m(0x928566,.42,.56):nickel
 loft(band,banding,[[-.023,.027,.035],[-.02,.031,.038],[.02,.031,.038],[.023,.027,.035]],32)
 for(const sign of [-1,1]){
  const y=sign*.019
  loft(band,shell,[[y-.002,.032,.039],[y+.002,.032,.039]],32)
  box(band,shell,sign*.025,0,.025,.01,.029,.015)
 }
 // The display is on the volar face. Rotate the complete instrument around
 // the forearm axis rather than detaching a floating billboard.
 const face=group(band,'inlay',.031,0,0);face.rotation.y=PI/2
 box(face,nickel,0,0,0,.047,.036,.007)
 box(face,screen,0,0,.004,.043,.032,.004)
 const signs=[
 [[[-8,0],[-4,0],[-1,5],[2,-5],[5,0],[8,0]]],
 [-1,1].map(s=>Array.from({length:21},(_,j)=>[s*3+cos(tau*j/20)*4.4,sin(tau*j/20)*4.4])),
 [[[-7,4],[-2,4],[3,-4],[8,-4]]],
 [[[-7,4],[-1,4],[2,1],[7,1]],[[-7,0],[-2,0],[1,-3],[7,-3]]],
 [[[-7,4],[0,1],[-4,-5],[7,0],[-7,4]]],
 [[[-8,3],[5,3],[2,6]],[[8,-3],[-5,-3],[-2,-6]]]
 ]
 if(!inactive)for(const curve of signs[c.id])pipe(face,ink,.00118,curve.map(([x,y])=>[x*.00175,y*.00175+.002,.0068]),7,true)
 const cells=[]
 for(let k=0;k<2&&!inactive;k++){
  const cell=box(face,ink,-.008+.016*k,-.0108,.007,.012,.0024,.002)
  cell.name='charge '+(k+1);cell.userData.separate=true;cells.push(cell)
  cell.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(cell.geometry.attributes.position.count*3).fill(1),3))
 }
 seal(face);seal(band)
 return {band,cells}
}
const down=V(0,-1,0)
const alongPalm=new T.Quaternion().setFromAxisAngle(V(1,0,0),PI/2)
function arc(a,b){return new T.Quaternion().setFromUnitVectors(down,b.clone().sub(a).normalize())}
function aim(axis,side){
 const y=axis.clone().normalize().negate()
 const x=side.clone().addScaledVector(y,-side.dot(y)).normalize()
 const z=V().crossVectors(x,y).normalize()
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
function hinge(link,A,B,origin,desired,pole,basis,tip,orient,palm){
 const delta=desired.clone().sub(origin)
 const d=clamp(delta.length(),abs(A-B)+1e-6,A+B-1e-6)
 delta.normalize()
 const stop=origin.clone().addScaledVector(delta,d)
 const proj=(A*A-B*B+d*d)/(2*d)
 pole.addScaledVector(delta,-pole.dot(delta)).normalize()
 const elbow=origin.clone().addScaledVector(delta,proj).addScaledVector(pole,sqrt(max(0,A*A-proj*proj)))
 const first=arc(origin,elbow),last=arc(elbow,stop)
 link.upper.quaternion.copy(basis).invert().multiply(first)
 link.lower.quaternion.copy(first).invert().multiply(last)
 tip.quaternion.copy(last).invert().multiply(orient||last)
 if(palm){
  const q=aim(stop.clone().sub(elbow),palm.clone().sub(stop))
  const spin=last.clone().invert().multiply(q)
  link.wear.band.quaternion.copy(spin)
  return q
 }
 return last
}
function handle(hand,m){
 const mount=group(hand,'grip correction',.033,-.089,0)
 const p=group(mount,'35 mm grip gauge')
 const wood=m(0x8b5931,.58),steel=m(0x746351,.36,.65)
 loft(p,wood,[[-.128,.013,.013],[-.124,.018,.018],[-.093,.019,.019],[-.079,.0175,.0175],[.077,.0175,.0175],[.089,.019,.019],[.113,.018,.018],[.118,.014,.014]],36,{steps:1,warp:(v,x,z,a)=>{
  v[3]*=.88+.093*cos(a*13+v[1]*7)+.13*sin(a*7+v[1]*13)
 }})
 for(const s of [-1,1]){
  const y=s*.092
  loft(p,steel,[[y-.008,.019,.019],[y-.006,.0202,.0202],[y+.006,.0202,.0202],[y+.008,.019,.019]],32)
  for(let k=0;k<3;k++)pod(p,steel,.0203*sin(k*tau/3),y,.0203*cos(k*tau/3),.002,.002,.002)
 }
 seal(p)
 p.visible=false
 return p
}
// The actor has a global height scale and the costume applies an independent
// width at the torso. Undo these scales in the correct frame: neither the
// barrel diameter nor its section may change when a different actor picks it up.
function fitGauge(p,hand,torso,root,orient){
 const relative=torso.quaternion.clone().invert().multiply(orient)
 const h=hand.scale.x*root.scale.x
 const mount=p.parent
 mount.position.x=.0155+.0175/(h*torso.scale.x)
 mount.quaternion.copy(relative).invert()
 mount.scale.set(1/torso.scale.x,1/torso.scale.y,1/torso.scale.z).divideScalar(h)
 p.quaternion.copy(relative).multiply(alongPalm)
}
// Handbag handle matches the same measured wrap as the wooden gauge.
// Its long axis follows the hand and its body swings vertically under load.
function satchel(hand,m){
 const p=group(hand,'black leather case',.033,-.089,0)
 p.userData.handleRadius=.01745
 const leather=m(0x18181e,.39),flap=m(0x202025,.4),rim=m(0x101014,.45)
 const brass=m(0xb5a386,.39,.69),lining=m(0x36343b,.43)
 loft(p,leather,[[-.357,.06,.145],[-.35,.073,.165],[-.326,.076,.172],[-.262,.073,.17],[-.206,.065,.161],[-.174,.056,.158],[-.149,.048,.15],[-.141,.042,.139]],40,{power:.28,warp:(v,x,z,a)=>{
  v[2]-=z*.016*Math.exp(-((x/.37)**2))*Math.exp(-(((v[1]+.204)/.068)**2))
  v[3]*=.94+.06*cos(a*4)
 }})
 for(const d of [-1,1]){
  const x=d*.057
  for(const e of [-1,1]){
   pipe(p,rim,.0025,[[d*.068,-.347,.156*e],[d*.07,-.312,.16*e],[d*.057,-.214,.151*e],[d*.052,-.15,.141*e]])
   pod(p,brass,d*.051,-.356,e*.127,.004,.003,.005)
   const z=e*.102
   box(p,rim,d*.058,-.177,z,.008,.062,.02)
   box(p,brass,d*.057,-.141,z,.009,.013,.019)
   pod(p,brass,d*.063,-.185,z,.002,.004,.004)
   const loop=Array.from({length:17},(_,n)=>[d*.057,-.145+.015*cos(tau*n/16),z+.012*sin(tau*n/16)])
   pipe(p,brass,.0021,loop,8)
   pipe(p,leather,.0085,[[d*.057,-.142,z],[d*.05,-.103,z],[d*.028,-.053,e*.089],[d*.006,-.011,e*.06],[d*.005,0,e*.043],[d*.005,0,0]],10)
  }
  box(p,flap,d*.064,-.203,0,.008,.085,.286).rotation.z=-d*.125
  pipe(p,lining,.00155,[[x*1.04,-.16,-.139],[x*1.22,-.236,-.136],[x*1.23,-.238,0],[x*1.22,-.236,.136],[x*1.04,-.16,.139]])
  box(p,leather,d*.073,-.25,0,.004,.059,.033)
  box(p,brass,d*.077,-.245,0,.005,.027,.026)
  box(p,leather,d*.08,-.245,0,.003,.014,.019)
  box(p,brass,d*.082,-.245,0,.005,.005,.017)
 }
 pipe(p,leather,.01745,[[0,0,-.051],[0,0,.051]],24)
 seal(p)
 return p
}
// Single-line pen paths on a 10 × 10 grid. Keep register lettering as
// geometry so the six names remain available offline and in a GLB export.
const glyphs={
 '林':'0232 1019 1306 1245 4292 6269 6260 6247 7397',
 '序':'5061 2191 212507 338365 5465 259586 656958',
 '阿':'0109 013123353616 4191 818979 4363664643',
 '野':'0141450501 0343 2128 0747 0948 519173 6273 549485 747969',
 '陈':'0109 013122353616 4292 60614383 646958 5575 5648 8698',
 '默':'0141450501 2323 1213 3233 2127 0646 0809 2829 4849 5363 5393 707655 7399 8192',
 '周':'111609 11818979 4245 2363 2565 2666682826',
 '之':'4051 138383 8327 0827366898',
 '程':'3001 1119 0333 1307 1426 4181834341 4484 4686 3989 6469',
 '希':'7133 2183 0595 50352609 2638 26868878 6569',
 '纪':'200332 320636 0837 41818444 4448589896',
 '衡':'2002 2305 1319 5032 416153 3363653533 4567 4376 2767 5739 5869 7191 7393 838978',
 '第':'1002 1141 2132 6052 6191 7182 13838525 2527 27878979 5359 5509',
 '二':'2282 0888',
 '批':'0333 202918 071635 5058 5372 5776 80879896 8392',
 '玩':'0131 0323 1518 0736 1117 5181 4393 545639 74789896',
 '家':'4051 02119192 2373 3315 43766948 5427 6619 7769 8576 7698',
 '点':'3035 3282 1575771715 1809 3839 5869 8899',
 '名':'3003 21814406 2334 3585893935',
 '册':'111709 11313929 515749 51818979 0595',
 '0':'316182876838171231','1':'235158 2868','2':'12316283751778','3':'1271456586372717',
 '4':'61791961 175787','5':'7131225345772817','6':'7131121728688775441536'
}
function lettering(g,m,word,x,y,z,em=.014){
 const spacing=em*1.37
 for(let k=0;k<word.length;k++)for(const stroke of glyphs[word[k]].split(' ')){
  const points=[]
  for(let j=0;j+1<stroke.length;j+=2){
   const px=x+spacing*(k-(word.length-1)*.5)+(Number(stroke[j])-4.5)*em/9
   const py=y+(4.5-Number(stroke[j+1]))*em/9
   if(!points.length||px!==points.at(-1)[0]||py!==points.at(-1)[1])points.push([px,py,z])
  }
  if(points.length>1)pipe(g,m,em*.043,points,5,true)
 }
}
// A removable black bamboo register and a clipped red pen. Both are attached
// to the torso, with the left hand solved against the front cover in each pose.
function register(torso,m){
 const book=group(torso,'roll book')
 const ink=m(0x17171b,.47),paper=m(0xdbcbb0,.85),binding=m(0x6c503a,.72)
 const bronze=m(0xbaa174,.42,.58)
 const pages=group(book,'attendance pages'),marks=[]
 const roster=['林序','阿野','陈默','周之之','程希','纪衡']
 const rules=m(0x938268),blot=m(0x842a24)
 for(let d of [-1,1]){
  box(pages,ink,d*.082,0,-.008,.164,.224,.009)
  box(pages,paper,d*.08,0,-.002,.156,.216,.009)
  for(let j=0;j<15;j++){
   const bamboo=m([0x272321,0x222122,0x252323,0x242023][j%4],.49)
   const x=d*(.006+j*.0108)
   box(pages,bamboo,x,0,-.013,.0104,.222,.0025)
   pipe(pages,bamboo,.00087,[[x-.004,-.11,-.014],[x-.004,.11,-.014]])
  }
  for(const y of [-.087,.087])pipe(pages,binding,.0012,[[d*.002,y,-.015],[d*.163,y,-.015]])
  if(d===1){
   box(pages,ink,d*.08,.049,-.015,.085,.034,.002)
   pipe(pages,bronze,.00084,[[.04,.034,-.016],[.12,.034,-.016],[.12,.064,-.016],[.04,.064,-.016],[.04,.034,-.016]],6,true)
   const label=group(pages,'cover',.08,.049,-.0166);label.rotation.y=PI
   lettering(label,bronze,'点名册',0,0,0,.015);seal(label)
  }
  for(let j=0;j<=6;j++){
   const y=.063-.023*j
   box(pages,rules,d*.08,y,.0029,.135,.00064,.0006)
   if(j===6)continue
   const label=d===1?roster[j]:'0'+(j+1)
   lettering(pages,ink,label,d===1?.102:-.099,y-.011,.00365,d===1?.016:.012)
   if(d===1){
    const mark=group(pages,'roll call '+(j+1)+' '+label,.039,y-.011,.0036)
    pipe(mark,blot,.00093,[[-.008,0,0],[0,-.004,0],[.008,.005,0]],6,true)
    seal(mark)
    marks.push(mark)
   }
  }
  for(const x of [.012,.058,.148])box(pages,rules,d*x,-.006,.003,.00064,.138,.0006)
  lettering(pages,ink,d===1?'点名册':'第二批玩家',d*.08,.083,.0037,.016)
 }
 for(let j=0;j<5;j++)pipe(pages,bronze,.0019,[[-.006,j*.042-.084,.004],[0,j*.042-.084,.011],[.006,j*.042-.084,.004]])
 seal(pages)
 const rest=redPen(pages,m);rest.position.set(-.139,0,.009)
 // Group scales survive glTF animation export, visibility flags do not.
 book.record=count=>marks.forEach((mark,j)=>mark.scale.setScalar(j<count?1:.0001))
 book.position.set(.006,.247,.354)
 book.rotation.set(-.9,PI,0,'YXZ')
 book.setOpen=(open,writing)=>{
  book.visible=open
  if(!writing)book.record(0)
  rest.visible=!writing
 }
 return book
}
function redPen(p,m){
 const red=m(0xb91822,.36,.12),bronze=m(0xb8a077,.38,.66)
 const pen=group(p,'red pen')
 loft(pen,red,[[-.067,.002,.002],[-.059,.0051,.0051],[.024,.0051,.0051],[.028,.006,.006],[.065,.006,.006],[.067,.004,.004]],18)
 loft(pen,bronze,[[-.075,.0005,.0005],[-.065,.003,.003],[-.06,.005,.005]],16)
 loft(pen,bronze,[[.025,.0062,.0062],[.028,.0062,.0062]],16)
 pipe(pen,bronze,.0012,[[0,.062,.005],[0,.062,.008],[0,.037,.008],[0,.033,.006]])
 seal(pen)
 return pen
}
const nib=V(.068,-.168,.013),shaft=V(-.291,.874,.374).normalize()
function preparePen(hand,m){
 const pen=redPen(hand,m)
 pen.position.copy(nib).addScaledVector(shaft,.075)
 pen.quaternion.setFromUnitVectors(V(0,1,0),shaft)
 return pen
}
// At the station the director carries only a key ring. A leather tab keeps
// the loose metal teeth below the fingers when she presents it to the group.
function stationKeys(hand,m){
 const keys=group(hand,'station keys',.033,-.089,0)
 keys.userData.handleRadius=.016
 const band=m(0x362628,.6),steel=m(0xada796,.27,.75),brass=m(0xb39055,.37,.64)
 pipe(keys,band,.016,[[0,0,-.048],[0,0,.048]],20)
 for(const s of [-1,1])pipe(keys,band,.006,[[0,0,.047*s],[0,-.03,.044*s],[0,-.058,.006*s],[0,-.067,0]])
 const loop=(p,mat,r,y,w)=>pipe(p,mat,w,Array.from({length:25},(_,j)=>[0,y+r*cos(j*PI/12),r*sin(j*PI/12)]),8)
 loop(keys,steel,.027,-.09,.0024)
 for(let n=0;n<5;n++){
  const angle=(n-2)*.37,l=.057+(n*3%5)*.006,alloy=n%2?brass:steel
  const k=group(keys,'key '+n,0,-.09-.027*cos(angle),.027*sin(angle))
  k.rotation.set(-angle*.45,PI*.5+.21*n,.23*sin(3*n+1),'XZY')
  loop(k,alloy,.011,-.007,.003)
  box(k,alloy,0,-l*.5-.0075,0,.005,l-.015,.009)
  box(k,alloy,.0026,-l*.5-.01,.002,.0015,l-.02,.0018)
  for(let j=0;j<3;j++)box(k,alloy,0,-l+.003+j*.007,-.006,.004,.004,.006+.002*((n+j)%3))
  seal(k)
 }
 seal(keys)
 return keys
}
function chopsticks(hand,m){
 const pair=group(hand,'bamboo chopsticks',.046,-.102,.035)
 pair.quaternion.setFromUnitVectors(V(0,1,0),shaft)
 for(const sign of [-1,1]){
  const stick=group(pair,sign<0?'rest':'pinch',0,0,.011*sign)
  loft(stick,m(0x99582f,.46),[[-.152,.002,.002],[-.115,.00225,.00225],[.021,.0035,.0035],[.088,.004,.004],[.09,.0032,.0032]],12,{power:.78})
  for(const y of [.07,.074])loft(stick,m(0x4c2e23),[[y,.0041,.0041],[y+.002,.0041,.0041]],12,{power:.78})
  seal(stick)
  stick.rotation.x=sign*.059
 }
 return pair
}
export function buildBody(c){
 const root=new T.Group(),m=paints()
 root.name=c.name
 root.scale.setScalar(c.height/1.76)
 const torso=group(root,'torso',0,.94,0),head=group(torso,'head',0,.68,.018)
 neck(c,torso,m)
 const moveWaist=hips(c,group(torso,'waist'),m)
 const station=c.id===6&&c.station,home=c.id===7&&c.homecoming
 const arms=[],legs=[],book=c.id===6&&!station?register(torso,m):null
 const shoulder=c.female?.171:c.id===4?.203:.192
 const legA=.409,legB=.391,armA=.317,armB=.266
 for(const side of [-1,1]){
  const name=side<0?'right':'left'
  const upper=group(torso,name+' shoulder',side*shoulder,.475,0)
  const forearm=group(upper,name+' elbow',0,-armA,0)
  const hand=group(forearm,name+' wrist',0,-armB,0)
  const limb={upper,lower:forearm,side,hand}
  limb.flex=limbSkin(c,limb,m)
  if(side<0&&c.id!==6&&!home)limb.wear=wristwear(c,limb,m)
  arms.push(limb)
  const thigh=group(torso,name+' hip',side*.093,-.051,0)
  const calf=group(thigh,name+' knee',0,-legA,0)
  const foot=group(calf,name+' ankle',0,-legB,0)
  const leg={upper:thigh,lower:calf,foot,side}
  lower(c,leg,m);legs.push(leg)
 }
 const hand=arms[0].hand,bag=book?satchel(hand,m):null
 const keys=station?stationKeys(hand,m):null,sticks=home?chopsticks(hand,m):null
 const prop=keys||sticks||(book?preparePen(hand,m):handle(hand,m)),cells=arms[0].wear?.cells||[]
 function setCharges(n){cells.forEach((cell,i)=>{cell.visible=i<n})}
 function pose(t=0,action='idle'){
  const i=c.id,w=c.world
  const walk=action==='walk',watch=action==='watch',point=action==='point',grip=action==='grip'
  const house=c.alternate===true&&w===7&&i<6
  const retro=w===2&&i<6
  const pocket=(house&&(i===3||i===4)||retro&&(i===0||i===3))&&action==='idle'
  const rhythm=[.91,.87,1,.94,1.057,.98,.84,.93][i]
  const phase=t*tau*rhythm
  moveWaist?.(phase,walk)
  const relaxed=c.id===6?.39:c.id===0?.66:1
  const breath=sin((1.56+.065*i)*t+i*.81)*.0025*relaxed
  const ease=sin(.97*t+i*2.1)*relaxed
  const lean=[.015,.007,.036,.07,.083,.031,0,.042][i]
  const wind=walk?.032:0
  const weight=walk?.022*cos(phase-.86):(house?[.003,.002,-.014,.012,.008,-.008][i]:[.003,.017,-.015,.007,.015,-.017,0,-.008][i])+.0045*ease
  const narrow=retro&&(i===0||i===3||i===5)||w===0&&(i===1||i===3)||skirt(c)||w===6||house&&(i===3||i===5)
  const pace=narrow?.146:.238
  const bob=walk?.022-.016*cos(2*phase+PI):0
  const orientation=[.005,.031,-.042,-.024,.048,-.048,0,.028][i]
  torso.position.set(weight,.94+breath-bob,0)
  const yaw=orientation+(walk?.079*sin(phase):.012*ease)+(watch?-.089:point?.174:grip?.094:0)
  torso.rotation.set(lean+wind+breath*2,yaw,-weight*.29,'YXZ')
  head.rotation.set(-.76*lean-wind+(watch?.422:grip?.175:.012*ease),-yaw*.78+.018*ease+(point?.155:watch?-.079:0),weight*.16,'YXZ')
  const basis=torso.quaternion
  const local=v=>v.clone().applyQuaternion(basis).add(torso.position)
  const eyes=local(head.position)
  for(const leg of legs){
   const side=leg.side
   const cycle=phase+(side<0?0:PI)
   const stance=((cycle/tau)%1+1)%1,flight=clamp((stance-.54)/.46)
   const lift=walk?sin(PI*flight):0
   const advance=walk?(stance<.54?1-2*stance/.54:2*flight*flight*(3-2*flight)-1):0
   const stanceWidth=retro?(walk?[.09,.079,.065,.092,.096,.091][i]:[.103,.091,.067,.123,.103,.121][i]):house?(walk?[.102,.063,.094,.102,.118,.101][i]:[.113,.061,.103,.13,.146,.125][i]):walk?.079:[.108,.091,.102,.109,.142,.115,.092,.113][i]
   const width=stanceWidth*(walk?1:cut(c)[2])
   const stagger=walk?0:house?[.004,.002,-.024,-.019,.01,.026][i]:[0,.018,-.036,.006,.029,-.042,.005,.023][i]
   const ankle=V(side*width,.095+lift*(narrow?.052:.113),advance*pace+stagger*side)
   const footTilt=.276*lift*cos(PI*flight)
   const footYaw=house&&!walk?[.056,.043,.052,.12,.126,.27][i]:walk?.055:.122
   const soleOrientation=new T.Quaternion().setFromEuler(new T.Euler(footTilt,side*footYaw,0,'YXZ'))
   const origin=local(leg.upper.position)
   hinge(leg,legA,legB,origin,ankle,V(side*.144,0,1),basis,leg.foot,soleOrientation)
  }
  prop.visible=grip||!!keys
  if(sticks)sticks.children[1].rotation.x=.025+.034*cos(3.9*t)
  const openBook=book&&(watch||grip)
  if(book){
   bag.visible=!(watch||grip||point)
   book.setOpen(openBook,grip)
   if(openBook)head.rotation.x=.49
  }
  const onPaper=(x,y,z)=>V(x,y,z).applyQuaternion(book.quaternion).add(book.position)
  for(const arm of arms){
   const s=arm.side,lead=s===-1
   const origin=local(arm.upper.position)
   const drive=walk?s*cos(phase-.16):0
   const open=retro?[0,.073,.060,.04,.018,.027][i]:house?[.02,.04,.082,.038,.031,.047][i]:i===6?.055:w===6?.073:w===1?.036:w===0&&(i===1||i===2)?.071:0
   const elbowWidth=[.045,.04,.055,.028,.057,.042,.036,.047][i]+open+((action==='idle'||walk)?cut(c)[3]:0)
   const restZ=house?[.049,.062,.106,.087,.081,.078][i]:[.065,.099,.114,.073,.11,.096,.041,.085][i]
   const wrist=V(origin.x+s*elbowWidth,origin.y-.562+.044*abs(drive),origin.z+restZ+.177*drive+.009*ease)
   let palm=null,orient=null,pole=V(s*.34,-.06,-1)
   const reading=openBook&&(!lead||watch),writing=lead&&openBook&&grip
   const carrying=lead&&(bag?.visible||keys),pinch=lead&&grip&&sticks
   const indicating=point&&(keys?!lead:lead)
   if(pocket){
    // The thumb and fingertips enter the same sloping pocket mouth. Carry
    // both wrists with the pelvis, leaving elbow flex to absorb breathing.
    wrist.copy(local(V(s*(i===4?.206:.197),-.06+.004*s,.034)))
    pole=V(s*(.41+.02*ease),-.08,-1).applyQuaternion(basis)
    orient=aim(V(-s*.67,-.91,-.17),V(.92,-s*.35,.076*s)).premultiply(basis)
   }else if(lead&&keys&&(watch||grip)){
    wrist.set(-.072,1.382+breath,.366)
    pole=V(-.62,-1,-.16)
    orient=new T.Quaternion().setFromEuler(new T.Euler(-.12,-.74,.2))
   }else if(carrying){
    wrist.copy(origin).add(V(-.168,-.546,.023+drive*.081))
    orient=new T.Quaternion().setFromEuler(new T.Euler(-drive*.097,.033,.04))
   }else if(writing){
    // Solve the wrist backwards from the page contact instead of moving the pen
    // independently of fingers. All six rows are reached in sequence.
    // 01-02. Wait two beats over Chen Mo's cell before making the mark.
    const beat=((t/1.28)%7+7)%7,delay=beat>2&&beat<3
    const cycle=beat<=2?beat:beat>=3?beat-1:2
    const row=Math.floor(cycle),u=cycle-row
    const d=clamp((u-.52)/.48),ease=d*d*(3-2*d)
    const target=row+((row+1)%6-row)*ease
    const sweep=clamp((u-.073)/.246)
    book.record(row+(u>=.319?1:0))
    const x=.031+.016*sweep-.016*ease
    const y=.052-.023*target-(sweep<.5?.008*sweep:.013-.018*sweep)-.005*ease
    const mark=V(x,y,.0035+.019*sin(PI*d)+(delay?.006*sin(PI*(beat-2)):0))
    orient=aim(V(.5,-.646,.576),V(.75,.011,-.65)).premultiply(basis)
    wrist.copy(local(onPaper(mark.x,mark.y,mark.z))).sub(nib.clone().multiplyScalar(arm.hand.scale.x).applyQuaternion(orient))
    pole=V(-1,-.31,.03).applyQuaternion(basis)
   }else if(reading){
    const normal=V(0,0,1).applyQuaternion(book.quaternion)
    wrist.copy(local(onPaper(-s*.159,-.038,-.037)))
    pole=V(s*.78,-.95,.025).applyQuaternion(basis)
    orient=aim(V(-s,0,0),normal.multiplyScalar(-s)).premultiply(basis)
   }else if(pinch){
    wrist.set(-.16,1.15+.027*cos(3.9*t),.353+.043*sin(3.9*t))
    pole=V(-.54,-1,-.14)
    orient=aim(V(.53,-.53,.68),V(.68,.145,-.624))
   }else if(lead&&watch){
    wrist.set(.046,1.337+breath,.339)
    pole=V(-.49,-1,.07)
    palm=eyes
    if(home)orient=aim(V(.79,.36,.48),V(-.42,.44,.79))
   }else if(indicating){
    wrist.copy(origin).add(V(-s*.086,-.055,.564))
    pole=V(s*.19,-.94,-.02)
    orient=aim(V(-s*.175,.01,1),V(.74,s*.43,s*.01))
   }else if(lead&&grip){
    wrist.set(-.17,1.218+breath,.397)
    pole=V(-.36,-1,-.14)
    orient=aim(V(.05,-.22,1),V(.9,.08,.033))
   }
   hinge(arm,armA,armB,origin,wrist,pole,basis,arm.hand,orient,palm&&arm.wear?palm:null)
   if(palm&&arm.wear){
    // Avoid presenting the back of the wrist. Silver watch has a dorsal dial.
    if(i===7)arm.wear.band.rotateY(PI/2)
    arm.hand.quaternion.copy(arm.wear.band.quaternion)
    if(i===7)arm.hand.rotateY(-PI/2)
   }else{
    if(arm.wear)arm.wear.band.quaternion.identity()
    if(!orient){
     // Relaxed hands deviate a little towards the little finger. Pronation
     // follows the direction of travel, with modest asymmetry at rest.
     const roll=[.307,.251,.34,.368,.245,.368,.271,.305][i]
     arm.hand.rotation.set(.183+.048*drive+.021*ease,-s*(roll+.046*drive)+.038*ease,s*(.044+.026*drive)+.011*ease,'YXZ')
    }
   }
   const gauge=lead&&grip&&!book&&!keys&&!sticks?prop:null
   if(gauge)fitGauge(gauge,arm.hand,torso,root,orient)
   arm.flex(t,(lead&&grip)||carrying?1:0,indicating?1:0,reading||pocket,writing||pinch,carrying?(bag||keys):gauge)
  }
 }
 pose(0,'idle')
 return {root,torso,head,arms,legs,pose,prop,book,bag,keys,sticks,cells,setCharges}
}
