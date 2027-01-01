// Trouser, skirt and footwear patterns. The construction table is in mm in the
// common 1760 mm fitting pose. A single bind converts the entire cut to metres.
import * as T from '../r8/three.js'
const {sin,cos,abs,pow,sqrt,exp,PI,sign,min,max}=Math, tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t
function smooth(a,b,x){const k=min(1,max(0,(x-a)/(b-a))); return k*k*(3-2*k)}
const gauss=(x,w)=>exp(-x*x/(w*w))
const spow=(x,e)=>sign(x)*pow(abs(x),e)
const V=T.Vector3
// Non-overshooting interpolation for hems and tapered last sections.
function curve(rows,x) {
 let i=0
 while(i+2<rows.length&&x>rows[i+1][0])i++
 const a=rows[i],b=rows[i+1],p=rows[i-1]||a,n=rows[i+2]||b,
   h=b[0]-a[0],t=min(1,max(0,(x-a[0])/h))
 const tangent=(d,g)=>d*g<=0?0:2*d*g/(d+g),out=[]
 for(let j=1;j<a.length;j++) {
  const d=b[j]-a[j],u=tangent(d,h*(a[j]-p[j])/(a[0]-p[0]||1)),v=tangent(d,h*(n[j]-b[j])/(n[0]-b[0]||1))
  out.push(a[j]+t*(u+t*(3*d-2*u-v+t*(u+v-2*d))))
 }
 return out
}

// Fine fibres live in repeating tangent maps, large folds in the actual cut.
// The large-format plaid swatch is bias cut, so it follows the grain in motion.
const swatches=new Map()
function weave(kind) {
 const n=kind==='tartan'?512:256
 const yarn=new Uint8Array(n*n*4),normal=new Uint8Array(yarn.length),orm=new Uint8Array(yarn.length)
 let seed=39
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=(j*n+i)*4,u=i/n,v=j/n,s=(i+2*j)*PI/3,
    yarnX=sin(PI*i*.5),yarnY=cos(PI*j*.5),rib=sin(24*PI*u)
  let a=239+11*(random()-.5)+6*sin(s)*yarnX+4*yarnY,rr=219
  if(kind==='tartan'){
   const stripe=x=>{
    const d=abs(x-Math.round(x))
    return (d<.016?108:d<.1?14:d>.467?42:0)+(abs(d-.128)<.008?50:0)
   }
   a=68+stripe(u+v)+stripe(u-v)+8*sin(s)+16*random()
  }else if(kind==='cord'){
   a-=18*gauss(rib,.26)+7*cos(tau*6*u)
  }else if(kind==='sock'){
   if(v<.48)a=31+7*yarnX
  }else if(kind==='lace'){
   let d=Math.hypot(u-.5,v-.5)
   const lobe=cos(Math.atan2(v-.5,u-.5)*6)
   a-=68*gauss(d-.16-.042*lobe,.024)+95*gauss(d,.045)
  }else if(kind==='denim'){
   // Indigo twill broken by unequal pale fill threads.
   a-=8*sin(s)-6*cos(PI*i*.125)+4*sin(tau*(v*7+u*4))*cos(tau*v*29)
   rr=227+7*cos(tau*(u*11+v*15))
  }else if(kind==='calfskin'||kind==='patent'){
   const pore=sin(tau*39*u+1.4*sin(11*tau*v))*cos(tau*36*v+.57*sin(14*tau*u))
   const pull=sin(6*tau*v+.85*cos(3*tau*u))
   const grain=kind==='patent'?.29:1
   rr=224+grain*(16*pore+10*pull)
   a=243+grain*(10*pore+5*pull)
  }
  const glow=kind==='tartan'?1.06:1
  yarn.set([min(a,255),min(a,255),min(a*glow,255),255],k)
  normal.set([128+(kind==='cord'?22*rib:8*yarnX)+8*(random()-.5),128+10*yarnY+6*sin(s),254,255],k)
  orm.set([255,min(255,rr+17*yarnX+12*yarnY+10*(random()-.5)),0,255],k)
 }
 return {n,yarn,normal,orm}
}
function textile(kind) {
 // Share only immutable pixels. Releasing one actor's maps cannot invalidate
 // another actor or retain a renderer-specific texture across scene changes.
 if(!swatches.has(kind))swatches.set(kind,weave(kind))
 const {n,yarn,normal,orm}=swatches.get(kind)
 function tex(data,srgb) {
  const t=new T.DataTexture(data,n,n)
  if(srgb)t.colorSpace=T.SRGBColorSpace
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true
  return t
 }
 return {map:tex(yarn,true),normalMap:tex(normal,false),roughnessMap:tex(orm,false)}
}

function atelier(c,r) {
 const bins=new Map(),colors=new Map(),pal=new Map(),pockets=[]
 const fork=legCuts[c.id]?.find(row=>row[1]===0)[0]??795
 const preview=c.detail==='preview'
 r.root.updateMatrixWorld(true)
 const skeleton=new T.Skeleton([r.torso,...r.legs.flatMap(l=>[l.upper,l.shin,l.foot])])
 function swatch(kind){
  if(!pal.has(kind))pal.set(kind,textile(kind))
  return pal.get(kind)
 }
 function material(name) {
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.9})
  m.name=name
  if(name==='hardware'){m.metalness=.54;m.roughness=.31}
  else if((name==='calfskin'||name==='patent')&&c.id!==0){
   Object.assign(m,swatch(name))
   m.roughness=name==='patent'?.249:.514
   m.normalScale.setScalar(name==='patent'?.25:.58)
  }
  else if(name==='calfskin'){m.roughness=.46}
  else if(name==='dermis'){m.roughness=.63}
  else if(name==='tulle'){
   Object.assign(m,swatch('lace'),{transparent:true,opacity:.61,depthWrite:false})
  }else if(name!=='stitches'){
   const type=name.startsWith('pocket')?fabrics[c.id]:name
   Object.assign(m,swatch(type))
   m.roughness=type==='cord'?.96:type==='denim'?.92:type==='tartan'?.85:c.id===5?.79:.89
   m.normalScale.setScalar(type==='denim'?.93:type==='cord'?.61:.7)
  }
  return m
 }
 // Skirt centre shares the thigh tracks. The panels over each knee belong to
 // that leg. A spread across the crotch keeps both copies of the seam coincident.
 function bind(x,y,s,type) {
  const k=s===-1?1:4
  if(type==='foot')return [[k+2,1]]
  if(y>=938)return [[0,1]]
  const thigh=smooth(938,762,y),calf=smooth(548,416,y),foot=smooth(190,117,y)
  if(type==='skirt'){
   // Keep each outer skirt panel on the same knee transition as its lining.
   // Mismatched tracks expose the calf at mid-swing even in a loose skirt.
   const a=smooth(-122,122,x),b=calf
   if(b>0)return [[1,(1-a)*(1-b)],[2,(1-a)*b],[4,a*(1-b)],[5,a*b]]
   return [[0,1-thigh],[1,(1-a)*thigh],[4,a*thigh]]
  }
  if(y>=fork-70){
   const a=mix(s===-1?0:1,smooth(-58,58,x),smooth(fork-70,fork,y))
   return [[0,1-thigh],[1,(1-a)*thigh],[4,a*thigh]]
  }
  return [[k,1-calf],[k+1,calf*(1-foot)],[k+2,foot]]
 }
 // All pieces with one material are sewn into one skinned draw. UV seams
 // keep separate vertices, but their normals are welded before skinning.
 function panel(kind,color,s,type,n,h,fn,reverse=false,wrap=true) {
  if(!bins.has(kind))bins.set(kind,{p:[],w:[],b:[],i:[],uv:[],rgb:[],seams:[],expansion:[]})
  const {p,w,b,i,uv,rgb,seams,expansion}=bins.get(kind),base=p.length/3
  if(!colors.has(color))colors.set(color,new T.Color(color))
  const col=colors.get(color)
  for(let j=0;j<=h;j++){
   if(wrap)seams.push([p.length/3,p.length/3+n])
   for(let l=0;l<=n;l++){
    const u=l/n,v=j/h,[x,y,z,a=1,texU=u,texV=v,dx,dy,dz]=fn(u,v)
    if(dz!==undefined)expansion.push(dx*.001,dy*.001,dz*.001)
    p.push(x*.001,y*.001,z*.001)
    uv.push(texU,texV);rgb.push(col.r*a,col.g*a,col.b*a)
    const weights=bind(x,y,s,type)
    for(let d=0;d<4;d++){b.push(weights[d]?.[0]||0);w.push(weights[d]?.[1]||0)}
    if(j===0||l===0)continue
    const q=base+j*(n+1)+l,t=q-n-1
    if(reverse)i.push(t-1,q-1,t,q-1,q,t)
    else i.push(t-1,t,q-1,q-1,t,q)
   }
  }
 }
 function cord(kind,col,s,type,path,radius,steps=5){
  if(preview){
   steps=min(steps,4)
   if(path.length>12)path=path.filter((p,i)=>!(i%2)||i===path.length-1)
  }
  const vs=path.map(pt=>new V(...pt)),frames=[]
  let guide=new V(0,0,1)
  for(let k=0;k<vs.length;k++){
   const dir=vs[min(k+1,vs.length-1)].clone().sub(vs[max(0,k-1)]).normalize()
   if(abs(dir.dot(guide))>.98)guide=abs(dir.y)>.9?new V(1,0,0):new V(0,1,0)
   const t=dir.clone().cross(guide).normalize()
   guide=t.clone().cross(dir).normalize()
   frames.push([t,guide])
  }
  panel(kind,col,s,type,steps,vs.length-1,(u,v)=>{
   const i=Math.round(v*(vs.length-1)),[a,b]=frames[i],p=vs[i].clone()
   p.addScaledVector(a,radius*sin(tau*u)).addScaledVector(b,radius*cos(tau*u))
   return p.toArray()
  })
 }
 function bead(kind,col,s,type,[x,y,z],rx,ry,rz,n=12) {
  if(preview)n=5
  panel(kind,col,s,type,n,max(3,n>>1),(u,v)=>{
   const lat=(v-.5)*PI
   return [x+rx*cos(lat)*sin(u*tau),y+ry*sin(lat),z+rz*cos(lat)*cos(u*tau)]
  })
 }
 function finish() {
  for(const [name,{p,w,b,i,uv,rgb,seams,expansion}] of bins){
   const g=new T.BufferGeometry()
   for(const [attr,array,count] of [['position',p,3],['color',rgb,3],['uv',uv,2],['skinWeight',w,4]])
    g.setAttribute(attr,new T.Float32BufferAttribute(array,count))
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(b,4))
   g.setIndex(i);g.computeVertexNormals()
   const norm=g.attributes.normal,vec=new V(),v2=new V()
   for(const [a,d] of seams){
    vec.fromBufferAttribute(norm,a).add(v2.fromBufferAttribute(norm,d)).normalize()
    norm.setXYZ(a,vec.x,vec.y,vec.z);norm.setXYZ(d,vec.x,vec.y,vec.z)
   }
   if(expansion.length){
    // Load the extra cloth across the palm as it enters the actual pocket.
    // Both the position and the resulting normal travel with the garment.
    const loaded=new T.BufferGeometry()
    loaded.setIndex(g.index)
    loaded.setAttribute('position',new T.Float32BufferAttribute(p.map((v,k)=>v+expansion[k]),3))
    loaded.computeVertexNormals()
    const lift=new T.Float32BufferAttribute(expansion,3)
    lift.name='pocket load'
    const normal=loaded.attributes.normal
    for(let j=0;j<normal.array.length;j++)normal.array[j]-=norm.array[j]
    g.morphTargetsRelative=true
    g.morphAttributes.position=[lift]
    g.morphAttributes.normal=[normal]
    loaded.dispose()
   }
   const mesh=new T.SkinnedMesh(g,material(name))
   if(expansion.length){
    const arm=r.arms[name.endsWith('L')?1:0]
    pockets.push({mesh,arm})
   }
   mesh.name='Tailored lower · '+name;mesh.frustumCulled=false
   r.root.add(mesh)
   mesh.bind(skeleton,r.root.matrixWorld)
  }
 }
 const palm=new V(),inv=new T.Matrix4()
 function update(){
  if(!pockets.length)return
  inv.copy(r.torso.matrixWorld).invert()
  for(const {mesh,arm} of pockets){
   palm.setFromMatrixPosition(arm.joints[6].matrixWorld).applyMatrix4(inv)
   const dist=Math.hypot(palm.x*arm.s-(c.id===4?.169:.156),palm.y+.124,palm.z-(c.id===4?.086:.075))
   mesh.morphTargetInfluences[0]=1-smooth(.022,.082,dist)
  }
 }
 return {panel,cord,bead,finish,update,id:c.id,skin:c.skin,detail:c.detail!=='preview'}
}

const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
// [rise from floor, inside, outseam, depth to front/back]. Above the fork
// the inside edge opens into the fly and joins its mirror along the seat.
const legCuts={
 0:[[34,18,185,126,112],[76,7,193,120,113],[132,9,198,113,113],[245,15,201,99,104],[458,18,193,104,105],[641,10,189,110,114],[778,0,186,110,118],[850,0,181,122,134],[914,0,171,116,124],[981,0,155,111,111]],
 1:[[21,27,192,133,110],[65,15,190,127,105],[93,13,188,120,102],[157,22,182,100,98],[245,16,180,96,94],[477,18,176,92,93],[631,6,173,99,102],[775,0,170,107,116],[865,0,169,115,122],[980,0,139,100,100]],
 3:[[135,32,174,92,85],[210,25,181,98,92],[354,21,190,101,98],[460,21,197,107,102],[607,10,197,112,116],[741,0,198,116,120],[824,0,191,126,138],[890,0,183,128,138],[978,0,155,111,111]],
 4:[[58,29,173,120,95],[87,22,183,119,109],[119,5,204,108,117],[151,8,202,127,124],[241,14,202,114,119],[401,21,204,114,115],[529,12,203,114,120],[676,0,208,119,125],[777,0,207,125,143],[882,0,194,131,145],[978,0,155,111,111]],
 5:[[47,17,185,132,103],[92,8,193,122,110],[152,20,188,109,97],[301,18,184,102,99],[500,15,183,99,102],[653,9,180,105,110],[768,0,177,105,115],[862,0,175,113,129],[978,0,155,111,111]],
 7:[[39,13,191,131,109],[96,16,192,117,108],[171,23,190,106,102],[362,22,189,99,98],[471,18,187,103,99],[617,12,186,106,105],[792,0,186,115,120],[873,0,178,121,134],[922,0,170,115,125],[978,0,155,111,111]]
}
const fabrics=['plain','denim','','cord','denim','plain','','plain']
const dye=[0x1e1e20,0xa1b4c5,0x201e25,0xd2c7b9,0x293144,0xf1d17b,0x363238,0xb8afa3]
function trousers(A,s,clearance) {
 const {panel,cord,id,detail}=A,cut=legCuts[id],hem=cut[0][0],fork=cut.find(row=>row[1]===0)[0]
 const inserted=id===0||(id===4&&s>0)
 const kind=fabrics[id],cloth=dye[id],jean=kind==='denim',seed=id*2.5+s,
   n=detail?76:44,h=detail?100:65,soft=[.76,.89,0,.48,1.35,.82,0,.64][id]
 function tailor(u,y,raise=0){
  const [i,o,f,b]=curve(cut,y),t=smooth(fork,min(951,fork+164),y),a=tau*u,l=sin(a),q=-cos(a)
  const radial=mix(q,sin(PI*u),t),depth=mix(l,cos(PI*u),t)
  // The front crease takes the light along a pressed line. Pleats split
  // into two softer valleys under the waistband.
  const cutWidth=[6,-6,0,-2,6,-5,0,-9][id]*smooth(hem+54,hem+196,y)*smooth(fork+26,fork-170,y)
  const x=mix(mix(i,o+cutWidth,.5+.5*q),o*sin(PI*u),t)
  // Taper toward each measured knee section, leaving the crotch seam
  // and the shoe clearance unchanged. Piping follows this same cut.
  const taper=[.095,.099,0,.047,0,.162,0,.165][id]*smooth(hem+140,hem+245,y)*smooth(764,552,y)
  const z=(f-b)*.5+depth*(f+b)*.5*(1-taper)
  const pressed=(jean?.16:id===3?.46:.83)*smooth(hem,hem+96,y)
  const crease=gauss(x-103-6*sin(y*.013+seed),10)*abs(depth)
  const pleat=(gauss(x-67-.04*(960-y),6)*-8+gauss(x-79-.04*(960-y),10)*5
   -gauss(x-112+.05*(960-y),6)*4)*max(depth,0)*smooth(684,927,y)*smooth(989,952,y)
  // Strain from seat, the bend at the back of the knee and stacks at the ankle.
  const high=gauss(y-(fork+104-abs(x-60)*.53),16)*4-gauss(y-(fork+81-abs(x-53)*.42),10)*3.7
  // Local compression ridges with a soft pull on one side and a narrow
  // valley on the other. A fold runs out before it reaches the opposite
  // seam. The supporting leg and free leg have different tension paths.
  const load=(id===0||id===3||id===5?-s:s),angle=seed*.63
  const fold=(d,w)=>gauss(d,w)-.68*gauss(d+.94*w,w*.72)
  const front=max(0,depth),back=max(0,-depth)
  const shoeBreak=y-hem-(id===4?69:id===7?43:48)+(.26*load+.12*sin(angle))*(x-100)
  const toe=fold(shoeBreak+18*q+11*sin(2*a+angle),18)*front
  const returnFold=fold(shoeBreak-37-31*q+16*l,14)*smooth(-.75,.4,q)*(.68+.32*load)
  const lower=fold(shoeBreak+26-32*l+19*q*load,13)*back
  const ripples=soft*(toe*8.5+returnFold*6.5+lower*7.8+2.7*gauss(y-hem-89,76)*sin(4*a-.031*y+seed))
  const kneeline=y-471+load*16+8*sin(angle)+q*(26+17*load)+7*sin(2*a+angle)
  // Bias folds start at the outside of a bent knee and die before
  // reaching the opposite seam. They flatten as the leg bears weight.
  const bent=.87-.22*load,tailored=id===3||id===5||id===7
  const bend=(fold(kneeline,22)*back*5.9-fold(kneeline+36-44*q,15)*back*3.1+
   fold(kneeline+34+23*depth,29)*front*2.7)*bent
  const drag=tailored?(
   fold(y-451+load*24-(.54+.15*sin(angle))*(x-96),20)*gauss(x-135,56)*6.1*bent+
   fold(y-511+17*s+.43*(x-65),26)*gauss(x-49,65)*-4.5*bent+
   fold(y-631-26*s-.67*(x-80),29)*gauss(x-91,79)*3.8+
   fold(y-hem-124+.43*load*(x-100),18)*gauss(x-69,60)*4.6)*front:0
  const grain=a+.13*sin(.006*y+seed)+.09*cos(.009*y+angle)
  const slack=((2.45+soft)*sin(4*grain+seed)+1.44*sin(7*grain-.0023*y+angle)+
   1.18*cos(10*grain+.003*y-1.3*seed))*smooth(972,788,y)*(tailored?.68:1)
  // Denim hangs in broad planes. The worsted trousers carry a
  // narrow central press, with a shorter separate fold on the seat.
  const stack=gauss(y-hem-72,96)
  const bias=fold(y-hem-104-.51*load*(x-93)-13*s,16)*front
  const backBreak=fold(y-hem-54+.36*load*(x-97),22)*back
  const shoeLoad=(bias*4.7+backBreak*5.9)*[0,.65,0,.26,1.42,.88,0,.85][id]
  const insetCrease=gauss(x-95-.012*(y-450),8.2)*abs(depth)*smooth(hem+99,hem+173,y)
  const press=id===7?5.27*insetCrease:id===5?4.65*insetCrease:crease*3.5
  const pressedSeat=id===7||id===3?3.4*fold(y-841+.19*(x-102),21)*back:0
  const fall=id===0?1:(.58+.29*stack)
  const wrinkle=(high*abs(depth)+ripples+fall*(bend+slack+drag)+pressed*press+
    pressedSeat+shoeLoad+pleat+raise)
  const fade=mix(smooth(0,14,x),smooth(0,50,x),t)
  const pinch=gauss(u-.5,.009)
  const inset=inserted?smooth(.105,.225,u)*smooth(.535,.436,u)*smooth(703,762,y)*smooth(972,918,y):0
  const X=x+radial*(wrinkle-1.82*pinch)*fade-21*inset
  const Z=z+depth*wrinkle*fade-22*inset
  const edge=sin(3*a+seed)*4.9+3.1*sin(a*7+seed)+6*l
  // A turned hem breaks over the same last that forms the upper. Releasing
  // its excess length gradually avoids cutting a hole through the toe box.
  const lift=y<hem+175?max(0,clearance(X,Z)-hem-edge):0
  const Y=y+smooth(hem+87,hem,y)*edge+lift*smooth(hem+175,hem,y)
  // Cavity weighting at the inseam, waistband, folded valleys and seam grooves.
  const occlusion=1-.32*gauss(x,33)*smooth(fork+85,fork,y)-.12*pinch
  const shade=occlusion*(1+min(0,wrinkle)*.017)*(1-.16*gauss(y-974,22))
  const wear=jean?1+.117*gauss(y-505,270)*depth+.073*sin(6*a+.7*sin(y*.012))
    +.24*gauss(y-hem-8,7)+.12*gauss(abs(u-.5)-.015,.009)+.14*gauss(y-503,66)*front:1
  // Under the gathered slip, grade the jeans back to the fitted block. The
  // exposed bell stays at full width below the lower tier.
  const tucked=id===1?smooth(433,724,y):0
  return [s*X*(1-.19*tucked),Y,Z*(1-.23*tucked),shade*wear*(1-.49*inset),u*6,y*.01,inset]
 }
 // Snap a complete cross section to the four-way junction. If the fork falls
 // between rings a tiny diamond opens below the fly during a long stride.
 const junction=Math.round((fork-hem)/(982-hem)*h)/h
 panel(kind,cloth,s,'leg',n,h,(u,v)=>tailor(u,v===junction?fork:mix(hem,982,v)),s<0,false)
 const yarn=id===4?0x876c56:id===1?0xb5c5cc:cloth
 for(const u of jean?[.489,.506]:[.5])
  cord('stitches',yarn,s,'leg',sample(h,v=>tailor(u,mix(hem+3,966,v),.8)),jean?.79:.65)
 cord('stitches',yarn,s,'leg',sample(n,u=>tailor(u,hem+2,1)),1.45)
 panel(kind,cloth,s,'leg',n,1,(u,v)=>{
  const a=tailor(u,hem+v*11,1.2);a[3]*=.87
  return a
 },s<0)
 if(id===5||id===7){
  // A real second row of topstitching tracks the turned cuff.
  cord('stitches',id===5?0xd6b264:0xa19688,s,'leg',sample(n,u=>tailor(u,hem+10,1.54)),.62)
 }
 if(id===5)for(const a of [.472,.501,.53])panel('stitches',0x302825,s,'leg',3,h,
  (u,v)=>tailor(a+(u-.5)*.016,mix(hem+5,963,v),2),s<0,false)
 if(id!==1){
  if(s>0&&id!==5){
   const fly=sample(26,v=>tailor(.021*(1-gauss(v,.085)),mix(fork+104,976,v),1.4))
   cord('stitches',jean?yarn:cloth,s,'leg',fly,1.1)
  }
  // Use the same parameterisation as the panel underneath for pocket entry.
  const welt=t=>tailor(jean?.44-.22*t:.46-.117*t,mix(825,955,t)+(jean?23*sin(t*PI):0),1.5)
  if(inserted){
   // Two pieces join down the outer thigh. The ascending bias opening
   // leaves the original, recessed trouser surface as the inside lining.
   const type='pocket '+(s>0?'L':'R')
   function flap(u,v,lip=0){
    const arc=mix(.103,.537,u),edge=969-89*smooth(.188,.492,arc)+2*sin(u*PI)
    const y=mix(689,edge,v)
    const [X,Y,Z,a,tu,tv,inset]=tailor(arc,y)
    const fit=smooth(.103,.224,arc)*smooth(.537,.443,arc)*smooth(689,760,y)
    const pull=gauss(y-edge,10)
    const strain=y-edge+33+63*(u-.56)
    const rib=1.25+fit*(2+3.5*pull+1.3*gauss(y-838,77)*sin(13*u+v)
     +4.5*gauss(strain,18)-2.7*gauss(strain+16,10))
    const angle=PI*arc
    const x=X+s*(21*inset+sin(angle)*(rib+lip)),z=Z+22*inset+cos(angle)*(rib+lip)
    const cover=smooth(.114,.23,arc)*smooth(.53,.428,arc)*smooth(691,760,y)
    const palm=gauss(y-894,34)*gauss(arc-.315,.095)
    const load=cover*((jean?29:17)*(1+.07*sin(9*u+8*v))+8*palm)
    const drape=gauss(y-854,55)*(.36+.64*sin(3*u))
    return [x,Y,z,a/(1-.49*inset)*(.99-.18*pull+.012*lip),tu,tv,
      s*load*(.8+.13*drape),-6*cover*pull,load*(.85+.15*drape)]
   }
   panel(type,cloth,s,'leg',detail?40:24,detail?30:18,flap,s<0,false)
   // A folded welt, edge roll and dark facing continue around the
   // hand. Keep the seam on the same morph channel as the outer cloth.
   const width=detail?40:24
   panel(type,jean?cloth:0x343336,s,'leg',width,6,(u,v)=>{
    const p=flap(u,1-.065*v,1.3+2.6*sin(PI*v))
    p[3]*=.46+.54*sin(PI*v)
    return p
   },s>0,false)
   panel(type,jean?yarn:0x524f53,s,'leg',width,2,
    (u,v)=>flap(u,.947-.008*v,3.4),s>0,false)
   panel(type,0x111116,s,'leg',width,4,(u,v)=>{
    const p=flap(u,1,1.4-9*sin(v*PI*.5)*sin(u*PI))
    p[1]-=(1-cos(v*PI*.5))*10
    return p
   },s>0,false)
  }else cord('stitches',jean?yarn:cloth,s,'leg',sample(20,welt),1.55)
  if(jean){
   if(!inserted)for(const u of [.235,.428])beadAt(A,s,tailor(u,u>.4?837:946,2.5))
   const patch=(u,v)=>tailor(.655+.238*u,mix(739+abs(u-.5)*56,898,v),3)
   panel(kind,cloth,s,'leg',18,16,patch,s<0,false)
   for(const u0 of [.013,.987])cord('stitches',yarn,s,'leg',sample(17,v=>patch(u0,v)),.97)
   for(const v0 of [.06,.926,.99])cord('stitches',yarn,s,'leg',sample(19,u=>patch(u,v0)),.91)
  }else for(const y of [884,891])
    cord('stitches',cloth,s,'leg',sample(18,t=>tailor(.65+.211*t,y+6*t,1.6)),1.7)
 }
}
function beadAt(A,s,P){A.bead('hardware',0xb29573,s,'leg',P,3.7,3.7,3.7,8)}

function belt(A) {
 const {id,bead,panel,cord}=A
 if(id===6||id===1)return
 const crossed=id===2,white=id===4
 function wrap(a,y,d=0){
  const w=crossed?138+(1070-y)*.267+5:155+max(0,979-y)*.2,
   r=crossed?94+(1070-y)*.146+5:111+max(0,979-y)*.2
  return [(w+d)*sin(a),y,(r+d)*cos(a)]
 }
 if(!crossed){
  panel(fabrics[id],dye[id],0,'skirt',80,6,(u,v)=>{
    const a=tau*u,y=974+v*36
    return [...wrap(a,y,1.5*sin(PI*v)),.93,u*7,y*.01]
  })
  for(const y of [976,1008])cord('stitches',dye[id],0,'skirt',sample(80,t=>wrap(t*tau,y,1)),1.2)
  if(id===0||id===5){
   bead('hardware',0x9a8b73,0,'skirt',[3,992,113],6,6,2)
   return
  }
 }
 for(let j=0;j<(crossed?2:1);j++){
  const tint=white?0xebe6db:0x242125,height=crossed?35:31
  const stripe=(a,v,d=0)=>wrap(a,(crossed?(j?997:1059)+(j?25:-13)*sin(a):991)+(v-.5)*height,(crossed?1+j*5:5)+d)
  panel('calfskin',tint,0,'skirt',88,5,(u,v)=>stripe(u*tau,v,1.4*sin(PI*v)))
  for(const v of [0,1])cord('calfskin',tint,0,'skirt',sample(88,u=>stripe(tau*u,v)),1.56)
  const x0=crossed?(j?-.42:.08):0
  const nickel=0xbcb5ac
  for(let k=0;k<4;k++){
   const a=x0+(k===0?-.16:.16)
   cord('hardware',nickel,0,'skirt',sample(10,u=>k<2?stripe(a,u,4):stripe(x0-.16+.32*u,k-2,4)),2.8,7)
  }
  cord('hardware',nickel,0,'skirt',sample(8,u=>stripe(x0-.16+.22*u,.5,6)),1.9)
  if(j===0){
   for(let k=0;k<(crossed?36:5);k++){
    const a=x0+.27+.14*k
    for(const v of crossed?[.29,.72]:[.5]){
     bead('hardware',nickel,0,'skirt',stripe(a,v,2),3.6,3.6,3.2,8)
     bead('stitches',0x1e1b19,0,'skirt',stripe(a,v,4),2.6,2.6,2.6,8)
    }
   }
  }else{
   for(let k=0;k<64;k++)for(const v of [.21,.50,.79])
    bead('hardware',nickel,0,'skirt',stripe(.16+k*.057,v,2.5),2.3,2.5,2.8,6)
  }
 }
 if(!crossed)for(const a of [-2.8,-1.88,-.51,.51,1.88,2.8]){
  panel(fabrics[id],dye[id],0,'skirt',5,8,(u,v)=>wrap(a+(u-.5)*.086,968+v*42,1+7.9*pow(sin(PI*v),.45)),false,false)
 }
 if(white){
  for(let j=0;j<2;j++){
   const chain=sample(35,t=>{
    const a=.59+t*1.54,y=980-(148+j*65)*sin(PI*t)
    return [(182+54*sin(PI*t))*sin(a),y,(142+25*sin(PI*t))*cos(a)]
   })
   cord('hardware',0x9d968c,0,'skirt',chain,1.95)
   for(const p of chain)bead('hardware',0xc1bdb0,0,'skirt',p,2.95,4.5,3,6)
  }
  const drop=sample(15,t=>[93+29*t,990-240*t,111+36*t])
  cord('hardware',0xcac5ba,0,'skirt',drop,1.95)
  for(const i of [12,15]){
   const [x,y,z]=drop[i]
   panel('hardware',0xa8a59d,0,'skirt',10,1,(u,v)=>{
    const a=tau*u,d=(i===12?26:14)*(Math.round(u*10)%2?.45:1)*v
    return [x+d*sin(a),y+d*cos(a),z-2*v]
   })
  }
 }
}

function skirts(A){
 const {id,panel,cord,detail}=A
 if(![1,2,6].includes(id))return
 const cotton=id===1,ruffle=id===2,checked=id===6
 const rows=cotton?[[365,240,172],[457,228,167],[639,211,149],[801,187,132],[915,163,114],[1009,139,100]]:
  checked?[[163,184,156],[284,176,151],[531,167,139],[679,163,126],[865,166,124],[959,150,108],[1010,139,100]]:
  [[741,186,129],[832,180,124],[884,171,111],[941,154,106],[990,136,98]]
 const layers=ruffle?3:cotton?2:1,n=detail?(ruffle?216:160):104
 for(let j=0;j<layers;j++){
  const start=rows[0][0]+(cotton&&j===0?23:ruffle?j*49:0)
  const end=ruffle?start+103:rows.at(-1)[0],outer=j===layers-1
  function cut(u,v,d=0){
   const y=mix(start,end,v),[w,b]=curve(rows,y)
   const open=checked?.079*smooth(405,176,y):0
   const a=(u-.5)*(tau-2*open)
   const free=ruffle?1-v:smooth(960,400,y)
   const pleat=a*(ruffle?24:cotton?17:9)+sin(5*a+y*.003)*.7+v*.37
   const folds=(.79*sin(pleat)+.28*sin(pleat*2+.6)+.41*cos(pleat*.55+a*.56))
     *(ruffle?10-5*v:cotton?10:6)*(.4+free*.6)
   const gather=cotton?gauss(y-650,84)*2.6*sin(31*a+.4):0
   const stagger=ruffle?j*3+free*9:cotton?(outer?9:-4):0
   const fan=checked?gauss(y-850,95)*(
    2.75*gauss((y-884+48*sin(a*2.)),12)-1.86*gauss(y-872+48*sin(a*2.),8)):0
   const seam=checked?gauss(abs(a)-1.59,.035)*1.5:0
   const radius=folds*(checked?.68:1)+gather+stagger+fan-seam+d
   const edge=ruffle?4.6*sin(17*a+j)+3*sin(28*a):cotton?6*sin(a*7)+4*cos(a*5):4*sin(4*a)
   const scallop=outer&&!checked?3*cos((cotton?46:53)*a):0
   const Y=y+free*edge+scallop*gauss(y-start,13)
   const ao=(1+.014*min(folds,0))*(ruffle?1-.32*v:1-.12*gauss(y-(checked?970:770),32))
   const swatch=checked?138:cotton&&outer?38:106
   return [(w+radius)*sin(a),Y,(b+radius)*cos(a),ao,u*(checked?7:cotton&&outer?33:9),y/swatch]
  }
  const kind=checked?'tartan':cotton&&outer?'tulle':'plain'
  const color=checked?0x938e97:cotton?0xfffaf4:0x27232a
  panel(kind,color,0,'skirt',n,ruffle?14:detail?65:35,cut,false,!checked)
  cord('stitches',checked?0x383438:color,0,'skirt',sample(n,u=>cut(u,0,1)),1.68)
  if(checked){
   for(const u of [0,1])cord('stitches',0x343137,0,'skirt',sample(80,t=>cut(u,t,1)),1.46)
  }
  if(ruffle){
   // Pleated lace at the free edge of each tier. Keep the three
   // layers out of phase and attach their scallops to the parent cut.
   panel('plain',0x211e24,0,'skirt',n,5,(u,v)=>{
    const p=cut(u,v*.104,1.35)
    p[1]-=(1-v)*(6.6+3.4*cos(tau*41*u+j))
    p[3]*=.8+.15*cos(tau*23*u+j)
    return p
   })
  }
  if(cotton&&outer){
   panel('tulle',0xffffff,0,'skirt',n,5,(u,v)=>{
    const p=cut(u,v*.027,1.21)
    p[1]-=5*(1-v)*(1+cos(tau*51*u))
    return p
   })
  }
  if(cotton&&outer)for(const y of [372,386,642,649])
   cord('stitches',0xfff7e7,0,'skirt',sample(n,u=>cut(u,(y-start)/(end-start),1)),1.69)
 }
}

// Separate ankle, calf and thigh contours, preserving the gap below the shorts.
function stockings(A,s){
 const {id,panel,skin}=A
 if(![2,3,6].includes(id))return
 const profile=[[53,106,32,41,-12],[92,106,29,39,-14],[139,106,26,35,-13],[218,105,32,37,-12],
   [322,104,46,55,-12],[364,103,48,56,-8],[420,102,45,48,1],[478,102,49,53,8],
   [517,101,50,55,8],[598,98,62,69,9],[717,92,74,83,6],[784,89,80,88,0],[895,86,84,95,0]]
 function skinPoint(u,y,extra=0){
  const [x,w,b,z]=curve(profile,y),a=tau*u
  const contour=gauss(y-95,14)*gauss(cos(a),.5)*4+gauss(y-477,37)*max(0,cos(a))*3
  return [s*(x+(w+extra+contour)*sin(a)),y,z+(b+extra+contour)*cos(a),1-.1*gauss(y-755,46),u*9,y/43]
 }
 // Terminate concealed cut lines under the lining, beyond the vent or the
 // thigh opening. No overlapping upper-thigh shells under fitted fabric.
 const top=id===3?184:id===6?443:758
 panel(id===3?'plain':'dermis',id===3?0xe1dcd0:skin,s,'leg',36,43,(u,v)=>skinPoint(u,mix(53,top,v)),s<0)
 if(id!==2)return
 panel('sock',0xa17481,s,'leg',36,50,(u,v)=>skinPoint(u,272+v*397,2.2),s<0)
 panel('plain',0x251f26,s,'leg',36,6,(u,v)=>skinPoint(u,655+v*36,3.7+1.2*sin(PI*v)),s<0)
 panel('plain',0x19171c,s,'leg',44,45,(u,v)=>{
   const y=113+v*284,a=tau*u
   const r=9+19*pow(1-v,1.3)+4*sin(7*a+.07*y)*sin(PI*v)
   return skinPoint(u,y,r+sin(.19*y+1.7*sin(a*2)+.72*cos(5*a))*6.9*pow(sin(PI*v),.65))
 },s<0)
 panel('plain',0x1f1b22,s,'leg',56,16,(u,v)=>{
   const a=tau*u
   const y=730+v*57+(4*sin(11*a)+3*cos(18*a))*(1-v)
   return skinPoint(u,y,3+11*(1-v)+4*cos(15*a+.6*sin(y*.04))*(1-v))
 },s<0)
}

// A closed horizontal last. z is the heel-to-toe station, x is asymmetric
// across the ball. Midsole, welt, heel, upper and lacing follow that same last.
function shoe(A,s) {
 const {id,panel,bead,cord,detail}=A
 const court=id===6,boot=id===2,canvas=[3,4,5].includes(id),rubber=canvas||boot
 const tint=[0x28272a,0x523d33,0x1c1a20,0x244334,0xad2331,0x86a5bf,0x64132b,0x56372b][id]
 const lining=boot?0x282529:id===5?0x996941:canvas?0xe2dccd:0x211e20
 const toe=[191,164,173,184,192,186,187,192][id],heel=[78,72,76,79,81,79,75,81][id]
 const yaw=[.084,.129,.053,.145,.21,.109,.145,.179][id]+.013*s
 const width=[57,48,62,53,58,56,46,57][id],sole=boot?44:canvas?23:court?5:15
 const white=boot?0x26242a:0xf9f1de,lace=boot?0x343036:id===5?0x728ca0:white
 const skin=canvas?'plain':court?'patent':'calfskin'
 const last=[[0,.10,66],[.025,.41,71],[.08,.66,77],[.17,.72,82],[.29,.68,91],
   [.38,.69,89],[.52,.83,64],[.66,.97,48],[.74,1,42],[.85,court?.58:.93,39],
   [.94,court?.28:.74,30],[.98,court?.12:.49,23],[1,.06,10]]
 function point(x,y,z){
  return [s*(106+x*cos(yaw)+(z+14)*sin(yaw)),y,-14+(z+14)*cos(yaw)-x*sin(yaw)]
 }
 function section(t){
  const [w,h]=curve(last,t),z=mix(-heel,toe,t)
  const mid=gauss(t-.51,.19)*6-gauss(t-.92,.15)*7
  const bottom=court?68*smooth(.64,.17,t):rubber?0:8*smooth(.5,.26,t)
  return {w:width*w,h:h*(court?.8:boot?1.2:canvas?1:.87),z,mid,b:bottom+9*smooth(.77,1,t)}
 }
 function outline(u,f,d=0){
  const a=tau*u,t=.5+.5*cos(a),{w,z,mid,b}=section(t)
  const x=mid+sign(sin(a))*(w+d)*smooth(0,.011,min(t,1-t))
  return [...point(x,b+f*sole,z+cos(a)*d),.9+.1*f,u*5,f*.22]
 }
 const n=detail?92:56
 panel('stitches',lining,s,'foot',n,7,(u,v)=>outline(u,v,1+2*pow(sin(v*PI),.46)))
 // Fill the actual underside across the length with the same heel/arch profile.
 for(const h of [0,1])panel('stitches',lining,s,'foot',3,detail?42:26,(u,v)=>{
  const {w,z,mid,b}=section(v)
  return point(mid+(2*u-1)*w,b+sole*h,z)
 },h===1,false)
 for(const h of canvas?[.19,.89]:[.88])cord('stitches',canvas&&h<.5?0x433d39:lining,s,'foot',sample(n,u=>outline(u,h,2.6)),1.24)
 if(!rubber&&!court){
  panel('stitches',lining,s,'foot',38,4,(u,v)=>point(38*spow(sin(tau*u),.7),10*v,-35+41*spow(cos(tau*u),.64)))
 }
 if(boot){
  for(let j=0;j<13;j++){
   const t=.09+j*.069,{mid,w,z,b}=section(t)
   panel('stitches',0x151419,s,'foot',18,2,(u,v)=>point(mid+(w+4)*spow(sin(u*tau),.42),b+v*13,z+6*spow(cos(u*tau),.4)))
  }
 }
 // Pointed pumps have a separate instep, a drawn-down vamp and a tapered heel.
 if(court){
  panel('patent',tint,s,'foot',28,20,(u,v)=>{
   const w=6+26*pow(v,5)
   return point(w*sin(tau*u),v*76,-42+v*5+w*.88*cos(tau*u))
  })
  panel('dermis',A.skin,s,'foot',36,22,(u,t)=>{
   const a=u*tau,{mid,z,w,b,h}=section(t*.89)
   const cap=sin(PI*t)**.6
   return point(mid+(w-2)*sin(a)*cap,b+22+h*.38*cos(a)*cap,z)
  })
 }
 function upper(u,t,d=0){
  const {w,h,z,mid,b}=section(t),a=PI*u,rounded=spow(sin(a),.74)
  const open=court?1-.86*gauss(t-.404,.204):1
  const leatherFold=id===7||id===1?.046*gauss(t-.607,.097)*
    (sin(t*79+4*u+1.4*s)+.47*sin(t*119-4*u)):0
  const thigh=1+.04*min(.9,sin(t*51+2*u))*gauss(t-.62,.10)+leatherFold
  const y=b+sole-1+(h*open*thigh+d)*rounded
  return [...point(mid-(w+d)*spow(cos(a),.86),y,z),.82+.18*rounded,u*2,t*3]
 }
 // The rubber cap replaces the toe section. The canvas and rubber meet on
 // a common ring instead of overlaying differently tessellated surfaces.
 const toeStart=id===3?.765:1,cap=0xe9e2d4,cross=detail?32:18
 panel(skin,tint,s,'foot',cross,detail?56:34,(u,v)=>upper(u,v*toeStart),s>0,false)
 if(id===3)panel('stitches',cap,s,'foot',cross,detail?15:9,
  (u,v)=>upper(u,mix(toeStart,1,v)),s>0,false)
 for(const t of [0,1])panel(id===3&&t?'stitches':skin,id===3&&t?cap:tint,s,'foot',cross,1,(u,v)=>{
   const p=upper(u,t),{b}=section(t)
   p[1]=mix(b+sole-2,p[1],v)
   return p
 },false,false)
 if(court){
  for(const a of [.12,.88])cord('patent',tint,s,'foot',sample(18,u=>upper(a,.11+u*.62,1)),1.4)
  return
 }
 // The ankle recedes behind the folded collar. A taller quarter on the
 // platform version carries the upper eyelets into the leg warmer.
 const collar=boot?174:canvas?109:96
 panel(skin,tint,s,'foot',40,16,(u,v)=>{
  const a=tau*u,w=mix(width*.77,width*.68,v),d=mix(64,46,v)
  const y=mix(sole+14,collar-9*sin(a)*sin(a),v)
  return [...point(w*sin(a),y,-11+d*cos(a)),1,u*3,v*.8]
 })
 cord(skin,tint,s,'foot',sample(36,u=>point(width*.68*sin(tau*u),collar-9*sin(tau*u)**2,-11+46*cos(tau*u))),3)
 if(canvas||boot){
  if(id===4||id===5){
   // Overlay panels follow the curved vamp. Twill inserts turn toward
   // the heel, with paired thread rows cut on the same pattern.
   for(const outer of [.108,.892]){
    const station=outer<.5?1:-1
    if(id===4){
     const rand=(u,v)=>upper(outer+station*.173*u,.152+.237*v+.067*u,1.34)
     panel('stitches',0xe5e1da,s,'foot',6,18,rand,station*s>0,false)
     for(const edge of [.07,.93])cord('stitches',0xbca99a,s,'foot',sample(19,t=>rand(edge,t)),.56)
    }else{
     for(let k=0;k<3;k++)panel('stitches',0xe8e4da,s,'foot',4,8,
       (u,v)=>upper(outer+station*.2*v,.501-k*.079-.12*v+.045*u,1.9),s*station>0,false)
    }
   }
  }
  const tongue=boot?0x222127:id===4?0xe5dfd5:tint
  panel(skin,tongue,s,'foot',12,20,(u,v)=>upper(.29+.42*u,mix(.345,.749,v),3),s>0,false)
  for(const a of [.29,.71])cord(skin,tint,s,'foot',sample(22,v=>upper(a,mix(.34,.744,v),3)),2.3)
  const nLace=boot?7:6
  for(let k=0;k<nLace;k++){
   const t=.71-k*.053
   for(const side of [-1,1]){
    const p=upper(.5+side*.183,t,5.5)
    bead('hardware',boot?0x777273:0xb5aa94,s,'foot',p,4.7,3,4.7,8)
    const lacePath=sample(12,u=>{
     const q=upper(.5+(.5-u)*side*.366,t-u*.051,7.4+side*.86)
     q[1]+=sin(PI*u)*2.6
     return q
    })
    cord('stitches',lace,s,'foot',lacePath,2.12,6)
   }
  }
  for(const u of [.095,.905])cord('stitches',canvas?0xd6cfc2:0x333136,s,'foot',sample(27,t=>upper(u+.05*sin(t*PI),.19+t*.61,1.8)),.74)
 }else{
  const moc=sample(47,t=>{
   const u=.5-.334*cos(t*PI)
   return upper(u,.49+.394*sin(t*PI),1.9)
  })
  cord('calfskin',tint,s,'foot',moc,1.9)
 }
 return (x,z)=>{
  // Transform the leg panel back into the yawed last. Include the laces,
  // seam rolls and half the cord diameter in the clearance allowance.
  const a=(x-106)*cos(yaw)-(z+14)*sin(yaw)
  const station=((x-106)*sin(yaw)+(z+14)*cos(yaw)-14+heel)/(toe+heel)
  if(station<-.02||station>1.02)return 0
  const {w,h,b,mid}=section(station),lacing=canvas?12*smooth(.82,.73,station):3
  const span=abs(a-mid)/(w+5+lacing)
  if(span>=1.18)return 0
  const crown=pow(max(0,1-pow(span,2/.86)),.37)
  return (sole+b+6+(h+lacing)*crown)*smooth(1.18,1,span)
 }
}

export function addBottoms(c,r){
 const A=atelier(c,r)
 for(const s of [-1,1]){
  const clearance=shoe(A,s)
  if(legCuts[c.id])trousers(A,s,clearance)
  stockings(A,s)
 }
 skirts(A)
 belt(A)
 A.finish()
 return A.update
}
