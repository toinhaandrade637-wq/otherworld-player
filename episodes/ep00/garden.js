// 万象花园 · 门轴 +Z 通三门庭，池心 (0,-21)。所有坐标为米。
import {mergeVertices} from '../../assets/props/vendor/three-r170/utils/BufferGeometryUtils.js'
const {cos:C,sin:S,PI:p,hypot:H,abs:A}=Math,tau=2*p
const Y=.96,Z=-21,R=18,PA=2.5,front=Math.acos(11/R), level=-.16
const pos=(a,r=R,h=Y)=>[r*S(a),h,Z+r*C(a)]
const dt=(p/2-front)/4, stops=[front,...[1,2,3,4].map(i=>front+i*dt),...Array.from({length:5},(_,i)=>p/2+(2.304-p/2)*(i+1)/5),2.696,...[1,2,3].map(i=>2.696+(p-2.696)*i/3)]

export function layout(){
  // The collision tests use the same center, wedge extents and stair pitch as the meshes.
  function ground(x,z) {
    const u=A(x),v=z-Z,r=H(x,v),a=Math.atan2(u,v)
    if(z>0)return null
    if(z>=-9.15&&u<(z>-.7?1.72:2.06))return Math.min(6,Math.max(0,Math.ceil((-6-z)*3)))*.16
    // Keep the body clear of the entrance post and gallery end pillars at diagonal approaches.
    if(v>=9.8&&v<=12&&u<14.38){
      if(u>12.38&&v<10.64)return null
      return Y
    }
    if(u<=1.19&&v>=3.2&&v<=10.2)return Y
    if(u>=3.24&&u<=17.61&&A(v)<=1.21)return Y
    if(Math.max(u,A(v),(u+A(v))*.70710678)<3.57&&Math.max(u,A(v),(u+A(v))*.70710678)>2.57)return Y
    // Let visitors approach the bowl without crossing the table, benches or outer columns.
    if(x>0&&A(a-PA)<.22){
      const tangent=A(r*S(a-PA)),radial=r*C(a-PA)-16.88
      if(tangent<2.43&&A(radial)<1.98){
        if(H(tangent,radial+1.12)<.994)return null
        return Y
      }
      if(H(tangent-3.095,radial)<.61||r>18.19)return null
    }
    if(a>=front&&r>=17.13&&r<=18.73){
      if(a<front+.019&&r>18.47)return null
      if(r>18.48&&a<2.304){
        for(const i of [2,5,8])if(a>stops[i]&&a<stops[i+1])return null
      }
      return Y
    }
    return null
  }
  function zone(x,z){
    if(z> -5.7)return '花园门廊'
    if(z> -8.4)return '白玉石阶'
    const v=z-Z,r=H(x,v),a=Math.atan2(x,v)
    if(A(a-PA)<.219&&r>14.8)return '六角亭'
    if(r<4.82)return '蟠桃仙树'
    if(A(a)>2.53&&r>15)return '远山观景台'
    if(A(a)>.85&&r>15.77)return (x>0?'右':'左')+'百鸟长廊'
    return v>9.51?'前庭步道':'碧玉瑶池 · 拱桥'
  }
  const arc=(a,b,n,r=18)=>Array.from({length:n+1},(_,i)=>pos(a+(b-a)*i/n,r))
  const paths=[
    {name:'白玉桥至仙树',points:[[0,0,0],[0,0,-6],...[1,2,3,4,5,6].map(i=>[0,.16*i,-6-(i-.49)/3]),[0,Y,-10],[0,Y,-17.89]]},
    {name:'右廊经六角亭至远山',points:[...arc(0,p/2,12,3.11),...arc(p/2,PA,23),...arc(PA,p,16).slice(1)]},
    {name:'经左廊回到仙树',points:[...arc(-p,-p/2,40),...arc(-p/2,0,12,3.11)]},
    {name:'前庭与左右廊环行',points:[[0,Y,-10],...arc(-front,-p,45),...arc(p,front,45).slice(1),[0,Y,-10]]}
  ]
  return {ground,zone,paths}
}

export function build(K) {
  const {T,group,mesh,box,cyl,ball,ring,rod,tube,mat,glow,shade,light,tex}=K
  const root=group(),{paths,ground,zone}=layout()
  let seed=170331
  const rnd=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  const range=(a,b)=>a+rnd()*(b-a), V=(...a)=>new T.Vector3(...a)
  const ivory=mat('汉白玉',0xbdbcb1,.58,0,'marble',2), edge=mat('玉石镂边',0xd8d6c0,.52,.05,'stone'), slab=mat('灰白石',0x949688,.65,0,'tile',2), pier=mat('浸水石',0x777762,.89,0,'brick',2)
  const bronze=mat('鎏金',0xbb852e,.38,.72,'metal'), brass=mat('古铜',0x835524,.51,.52,'metal'), red=mat('漆柱',0x68271c,.4,.07,'wood'), dark=mat('乌木',0x311f15,.58,0,'wood'), lac=mat('花梨',0x884727,.53,0,'wood'), roof=mat('青瓦',0x254239,.48,.14,'tile',3), rib=mat('釉面瓦当',0x386157,.34,.13,'stone')
  const moss=mat('绒苔',0x627238,.94,0,'leaf'), bark=mat('蟠桃树皮',0x49321f,.86,0,'bark',3), bark2=mat('苍枝',0x79634a,.86,0,'bark',3), rocks=[0x4b5647,0x657159,0x65716a,0x535844].map(c=>mat('山石',c,.91,0,'stone',2))
  const horizontal=(o)=>{o.rotation.x=-p/2;return o}
  const stone=(par,x,y,z,r,h,n=8,m=ivory)=>{let o=cyl(par,m,x,y,z,r/C(p/n),r/C(p/n),h,n);o.rotation.y=p/n;return o}
  
  function geo(v,i,uv) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(v,3))
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    if(i)g.setIndex(i)
    g.computeVertexNormals();return g
  }
  // Gridded surfaces permit arches, catenary profiles and irregular cliff seams.
  function surface(parent,m,n,k,fn,u=1,v=1) {
    const xyz=[],uv=[],idx=[]
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      xyz.push(...fn(i/n,j/k));uv.push(i/n*u,j/k*v)
      const a=i+j*(n+1),b=a+n+1
      if(i<n&&j<k)idx.push(a,b,a+1,b,b+1,a+1)
    }
    m.side=T.DoubleSide
    return mesh(parent,geo(xyz,idx,uv),m)
  }
  // Balusters and carved apron. +X follows the deck.
  function rail(parent,x,z,len,yaw=0,units=Math.max(1,Math.round(len/1.58))){
    const o=group(parent,x,0,z,yaw),w=len/units
    for(let i=0;i<=units;i++){
      const a=-len/2+i*w
      box(o,ivory,a,.46,0,.17,.92,.17)
      box(o,slab,a,.17,0,.235,.34,.235)
      box(o,edge,a,.9,0,.215,.09,.215)
      cyl(o,ivory,a,1,0,.074,.1,.14,8)
      ball(o,edge,a,1.09,0,.084,.087,.084,8)
      if(i===units)continue
      box(o,ivory,a+w/2,.22,0,w,.3,.12)
      box(o,edge,a+w/2,.41,0,w,.083,.16)
      box(o,ivory,a+w/2,.733,0,w,.115,.158)
      box(o,edge,a+w/2,.8,0,w,.036,.19)
      for(const s of [-1,1])box(o,ivory,a+w/2+s*w*.29,.562,0,.08,.25,.09)
      const knot=box(o,ivory,a+w/2,.566,0,.17,.17,.12)
      knot.rotation.z=p/4
    }
    return o
  }
  // South gate, the stair and perpendicular promenade.
  box(root,pier,0,-.55,-4,6,1,8)
  box(root,slab,0,-.09,-3,5.98,.18,6)
  for(let i=1;i<=6;i++){
    box(root,ivory,0,.08*i-.006,-6-(i-.5)/3,5.65,.16*i+.012,.344)
    box(root,edge,0,.16*i-.04,-6-(i-1)/3,5.7,.054,.03)
  }
  const deck=group(root,0,Y,Z)
  box(deck,pier,0,-.86,11,30,1.32,3.6)
  box(deck,slab,0,-.12,11,30,.24,3.58)
  for(let i=-9;i<=9;i++)box(deck,ivory,i*1.5,-.094,11,1.49,.2,3.53)
  box(deck,ivory,0,-.106,12.88,5.74,.206,.25)
  for(const s of [-1,1]){
    box(root,dark,s*2.59,3.25,-.19,.98,6.5,.36)
    box(root,red,s*3.02,3,-2.7,.36,6,5.4)
    for(let j=0;j<4;j++){
      const z=-.3-1.55*j
      cyl(root,lac,s*2.83,2.96,z,.19,.22,5.95)
      for(const y of [.23,4.65])cyl(root,bronze,s*2.83,y,z,.24,.24,.08)
      box(root,dark,0,5.56,z,6.2,.38,.31)
    }
    rail(root,s*2.67,-5.59,1.05,p/2)
    rail(root,s*2.67,-7.16,2.4,p/2).rotation.z=-Math.atan(.48)
    // Close the short return against the pillar instead of running a railing through the gallery.
    const inner=(R-1.6)*S(front),lip=(R-1.6)*C(front)
    rail(deck,s*(inner+1.92)/2,9.34,inner-1.92)
    rail(deck,s*inner,(lip+9.34)/2,lip-9.34,p/2)
    rail(deck,s*7.6,12.62,9.75)
  }
  box(root,dark,0,5.84,-2.8,6.55,.32,5.6)
  box(root,red,0,5.17,-.17,4.3,.34,.32)
  const islandR=4.2
  stone(deck,0,-.85,0,islandR-.18,1.5,8,pier)
  stone(deck,0,-.23,0,islandR+.04,.29,8,ivory)
  stone(deck,0,-.077,0,islandR,.154,8,slab)
  for(const a of [p/4,3*p/4,p,5*p/4,7*p/4]){
    rail(deck,4.04*S(a),4.04*C(a),a===p?3.43:3.37,a)
  }
  for(const a of [0,p/2,-p/2]){
    const arm=group(deck,0,0,0,a), start=4.2, end=a?16.54:9.29, span=end-start, mid=(start+end)/2
    box(arm,slab,0,-.145,mid,3.6,.286,span+.04)
    for(let q=0;q<span-.01;q+=1.24){
      const l=Math.min(1.24,span-q)
      box(arm,ivory,0,-.035,start+q+l/2,3.19,.07,l-.008)
    }
    for(const s of [-1,1]){
      rail(arm,s*1.67,mid,span,p/2)
      box(arm,edge,s*1.76,-.13,mid,.174,.27,span)
      const bays=a?2:1
      for(let q=0;q<bays;q++){
        const length=span/bays,base=start+length*q
        const arch=(u)=>.89*Math.sqrt(1-(u*2-1)**2)-1.27
        surface(arm,pier,20,1,(u,v)=>[s*1.735,(1-v)*arch(u)-.21*v,base+u*length],1.65,.44)
        surface(arm,ivory,20,1,(u,v)=>[s*1.75,arch(u)+.13*v,base+u*length],2,.1)
        if(s===1)surface(arm,pier,20,1,(u,v)=>[1.735*(2*v-1),arch(u),base+u*length])
        box(arm,pier,0,-.83,base,.72+2.7,1.16,.59)
      }
    }
  }
  for(const [r,y,h,m] of [[2.22,.072,.145,ivory],[2.07,.32,.36,ivory],[2.09,.2,.05,bronze],[2.18,.52,.12,edge],[2.01,.57,.052,moss]])stone(deck,0,y,0,r,h,8,m)
  for(let j=0;j<8;j++){
    const o=group(deck,0,0,0,j*p/4)
    for(let i=-2;i<=2;i++)ring(o,bronze,i*.32,.36,2.08,.108,.023,12)
  }
  // Continuous ring path. The inside balustrade is interrupted at both bridge heads.
  for(const s of [-1,1])for(let i=0;i<stops.length-1;i++){
    const a=stops[i],b=stops[i+1],da=b-a,m=(a+b)*.5, covered=i<9, hex=i===9&&s===1
    let o=group(root,...pos(s*m),s*m), w=R*2*Math.tan(da/2)
    if(hex)continue
    const wedge=(r1,r2,top,bot,mater)=>{
      const profile=new T.Shape()
      for(let k=0;k<=8;k++){const ang=da*(k/8-.5),x=r2*S(ang),z=R-r2*C(ang);if(k===0)profile.moveTo(x,z);else profile.lineTo(x,z)}
      for(let k=8;k>=0;k--){const ang=da*(k/8-.5);profile.lineTo(r1*S(ang),R-r1*C(ang))}
      const g=new T.ExtrudeGeometry(profile,{depth:top-bot,bevelEnabled:false})
      horizontal(mesh(o,g,mater,0,bot,0))
    }
    wedge(R-1.85,R+1.85,-.15,-1.49,pier)
    wedge(R-1.91,R+1.91,0,-.16,slab)
    if(covered){
      wedge(R-2.35,R+2.35,5.95,5.5,dark)
      wedge(R-2.54,R+2.54,6.15,5.95,roof)
      for(const side of [-1,1]){
        const r=R+side*1.6, d=r*C(da/2)-R, l=r*2*S(da/2)
        for(const sx of [-1,1]){
          if(sx===-s&&i!==0)continue
          if(side===-1&&i===3&&sx===s)continue
          let x=sx*l/2
          cyl(o,ivory,x,2.79,d,.145,.188,5.58,12)
          cyl(o,slab,x,.355,d,.26,.27,.71,8)
          for(const y of [.1,.68,.8,3.75,3.9,5.25])cyl(o,y<2?edge:brass,x,y,d,.23,.23,.085,12)
          box(o,dark,x,4.8,d,.34,1.33,.34)
          box(o,lac,x,5.35,d,.58,.25,.58)
        }
        box(o,dark,0,5.3,d,l,.41,.27)
        const arc=(u)=>3.37+1.19*Math.sqrt(Math.max(0,1-(2*u-1)**2))+.15*Math.cos(6*p*u)
        const molding=[]
        for(let j=0;j<19;j++){
          const u=(j+.5)/19,h=(side===1?1.03:arc(u))
          box(o,lac,(u-.5)*l,(5.39+h)/2,d,.032,5.39-h,.05)
          molding.push([(u-.5)*l,arc(u),d])
        }
        // A single unbroken molding avoids capped ends and gaps at each lattice bar.
        tube(o,brass,molding,.059,22,8)
        for(let j=0;j<(side===1?24:4);j++)box(o,lac,0,5.08-j*.169,d,l,.038,.053)
        if(side===1){
          box(o,dark,0,.52,d,l,1.04,.13)
          if(i%3===2){
            box(o,lac,0,.433,d-.38,l*.6,.1,.49)
            for(const t of [-1,1])box(o,dark,t*l*.23,.21,d-.38,.1,.43,.4)
          }
        }
        if(side===-1&&A(m-p/2)>.14)box(o,ivory,0,.16,d,l,.31,.29)
      }
      box(o,lac,0,5.3,0,.21,.22,4.86)
      shade(o,0,.002,0,w*2,5,.76)
    }else{
      rail(o,0,1.63,w*1.085)
      rail(o,0,-1.66,w*.9)
    }
  }
  const lantern=new T.MeshStandardMaterial({color:0xe9b84e,emissive:0xb56716,emissiveIntensity:.55,roughness:.9})
  for(let s of [-1,1])for(let j=0;j<5;j++){
    const a=s*(front+.15+j*.295)
    const br=group(root,...pos(a,18.92),a)
    rod(br,brass,[0,5.54,0],[0,4.28,0],.015)
    cyl(br,lantern,0,4.14,0,.19,.158,.386,8)
    for(let h of [3.933,4.336])cyl(br,dark,0,h,0,.214,.207,.04,8)
    for(let i=0;i<8;i++){
      const a=i*p/4
      rod(br,brass,[.19*S(a),4.31,.19*C(a)],[.158*S(a),3.93,.158*C(a)],.012)
    }
    cyl(br,red,0,3.81,0,.022,.04,.24,8)
    glow(br,0,4.13,0,0xffb258,1.18,.39)
  }
  // Inlaid bridge thresholds span the radial seam of adjacent covered bays.
  for(const side of [-1,1]){
    box(deck,ivory,side*17.91,-.013,0,2.91,.035,.48)
    for(const z of [-.19,.19])box(deck,bronze,side*17.91,.005,z,2.91,.007,.022)
  }
  // Six roof sectors, with a projecting hip and elevated corner tiles.
  const summer=group(root,...pos(PA,16.88),PA)
  for(const [r,y,h,m] of [[3.68,-1.1,.92,pier],[3.91,-.68,.2,edge],[3.75,-.36,.48,slab],[3.97,-.12,.24,ivory]])stone(summer,0,y,0,r,h,6,m)
  for(let j=0;j<6;j++){
    const face=group(summer,0,0,0,p*j/3)
    const x=2.68*Math.tan(p/6)
    cyl(face,red,x,1.96,2.68,.137,.16,3.94)
    for(let h of [.12,.24,3.37,3.75])cyl(face,h>.3?brass:ivory,x,h,2.68,.235,.251,.162,10)
    box(face,dark,0,3.67,2.68,x*2,.33,.29)
    box(face,lac,0,3.97,2.68,x*2+.59,.19,.76)
    box(face,bronze,0,3.6,2.51,x*1.9,.03,.03)
    for(let t of [-1,1]){
      for(let s=0;s<4;s++){
        box(face,lac,t*(x-.21*s),3.22+.08*s,2.68,.05,.68-.16*s,.1)
        box(face,lac,t*(x-.105*s),2.91+.16*s,2.68,.21*s+.04,.05,.1)
      }
      box(face,dark,t*x,3.95,2.68,.41,.2,1.46)
    }
    if(j===0||j===3){
      rail(face,0,3.54,4.08)
      box(face,red,0,.46,2.58,x*2,.094,.48)
      box(face,lac,0,1.03,2.88,x*2,.1,.118)
      for(let k=-7;k<=7;k++)box(face,dark,k*.19,.73,2.85,.055,.55,.055)
    }
    const tile=(q,t)=>[(2*q-1)*2.45*t,4.17+2.57*(1-t)**2+.58*(2*q-1)**4*t*t+.18*t**9,t*4.244]
    surface(face,roof,22,12,tile,2,3)
    for(let k=0;k<=20;k++){
      const at=Array.from({length:7},(_,i)=>tile(k/20,i/6))
      tube(face,k%20?rib:roof,at,k%20?.036:.11,12,6)
      ball(face,rib,...at[6],.085,.067,.07,8)
      if(k===0){
        const [x,y,z]=at[6]
        tube(face,rib,[at[4],at[5],at[6],[x*1.08,y+.24,z*1.08],[x*1.105,y+.53,z*1.105]],.082,14)
        ball(face,bronze,x,.01+y-.73,z,.084,.126,.084)
        rod(face,dark,[x,y-.1,z],[x,y-.81,z],.02)
      }
    }
  }
  cyl(summer,roof,0,6.6,0,.18,.56,.59)
  ball(summer,brass,0,6.98,0,.21,.28,.21)
  const table=group(summer,0,0,-1.12)
  cyl(table,lac,0,.777,0,.65,.65,.088,36)
  cyl(table,bronze,0,.743,0,.673,.673,.039,36)
  for(let j=0;j<4;j++){
    const a=j*p/2
    box(table,dark,.45*C(a),.358,.45*S(a),.099,.72,.099)
  }
  shade(table,0,0,0,2.36,2.36,.8)
  const bowl=mat('釉里青',0x32716b,.16,.07), enamel=mat('瓷胎',0xffeec9,.2)
  const fruit=[0xb74e14,0xee9025,0xeeb54c,0xcad06a,0xa6b957,0x8f2111].map(c=>mat('果',c,.3,0,'leaf'))
  cyl(table,bowl,0,.866,0,.35,.15,.099,64)
  for(const r of [.239,.247,.269,.325,.333])horizontal(ring(table,bronze,0,.916,0,r,.0028))
  for(let j=0;j<32;j++){
    const a=j*p/16
    ball(table,enamel,.293*S(a),.916,.293*C(a),.012,.002,.021,10).rotation.y=a
  }
  shade(table,0,.822,0,.94,.94,.74)
  horizontal(ring(table,bowl,0,.912,0,.344,.011))
  horizontal(ring(table,bronze,0,.922,0,.349,.005))
  for(let j=0;j<8;j++){
    const a=j*p*.25,x=.194*C(a),z=.196*S(a),y=.988
    ball(table,fruit[j%6],x,y,z,.082,.076,.082,24)
    shade(table,x,.916,z,.277,.277,.82)
    rod(table,bark,[x,y+.07,z],[x+.013,y+.12,z],.004)
    ball(table,moss,x-.024,y+.094,z,.041,.009,.02).rotation.y=a
  }
  // The grape and berry stems rest across the bowl.
  branch(table,[[.04,1.011,.045],[.11,1.074,.063],[.145,1.081,.135],[.213,1.074,.177]],.006,.002,bark,5,5)
  for(let j=0;j<9;j++){
    const a=j*tau/9
    rod(table,bark,[.13,1.069,.093],[.13+.1*S(a),1.067,.1+.12*C(a)],.003)
    ball(table,moss,-.18+.11*C(a),1.072+.021*S(a),-.11+.079*S(a),.046,.007,.021).rotation.y=-a
  }
  for(let j=0;j<42;j++){
    const a=j*2.398,r=range(.02,.119),x=.126+r*S(a),z=.11+r*C(a)
    const y=1.026+j*.002
    rod(table,bark,[.13,1.069,.093],[x,y,z],.0026,.0017)
    ball(table,fruit[j%2+3],x,y,z,.021,.024,.021,10)
  }
  // A shallow calyx, five ridges and a golden core beneath the amber skin.
  const apple=new T.SphereGeometry(1,32,22),skin=apple.attributes.position,tints=[]
  for(let j=0;j<skin.count;j++){
    const x=skin.getX(j),y=skin.getY(j),z=skin.getZ(j),a=Math.atan2(z,x)
    const r=H(x,z),lobe=C(5*a)*r,blush=.51+.23*y+.14*S(a*3)+.12*lobe
    const d=(1+.13*y+.027*lobe)*(1+.03*S(a))
    skin.setXYZ(j,x*d,y*(1-.33*Math.exp(-r*r*11))+.042*lobe*y,z*d)
    tints.push(.48+.52*blush,.075+.26*blush,.009+.019*blush)
  }
  apple.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  apple.computeVertexNormals()
  const amber=new T.MeshPhysicalMaterial({vertexColors:true,map:fruit[0].map,normalMap:fruit[0].normalMap,
    metalness:.07,roughness:.32,transparent:true,opacity:.72,clearcoat:.68,clearcoatRoughness:.29})
  amber.normalScale.setScalar(.24)
  mesh(table,apple,amber,-.091,1.093,.047).scale.set(.118,.115,.118)
  for(let i=0;i<23;i++){
    const a=i*2.4,r=.071+.028*S(i*1.18),y=1.084+.044*S(i*.87)
    ball(table,bronze,-.091+r*C(a),y,.047+r*S(a),.004,.008,.003,8).rotation.z=a
  }
  for(let j=0;j<4;j++){
    const a=j*1.21-.53
    const leaf=ball(table,moss,-.073+.049*C(a),1.199+j*.004,.048+.049*S(a),.053,.005,.019)
    leaf.rotation.set(.25,-a,-.21+.13*j,'YXZ')
  }
  rod(table,bark,[-.091,1.161,.05],[-.073,1.233,.048],.006)
  for(let j=0;j<30;j++){
    const theta=rnd()*tau,r=range(.148,.222)
    ball(table,fruit[5],r*C(theta),1.013+.046*rnd(),r*S(theta),.022,.023,.021,10)
  }
  // Ridgeline and glasshouse. The dome is drawn with intersecting meridians and parallels.
  const sky=group(root,0,0,Z)
  // The dome meets a curved, tiled boundary wall at the entrance.
  const domeR=26
  for(const s of [-1,1]){
    box(root,ivory,s*12.82,1.76,-8.27,19.92,5.18,.45)
    box(root,pier,s*12.82,.46,-8.57,19.92,1.04,.29)
    box(root,roof,s*12.82,4.29,-8.38,20.42,.39,1.23)
    for(let j=0;j<11;j++){
      const x=s*(2.98+1.96*j)
      box(root,dark,x,2.6,-8.56,.19,3.57,.19)
      box(root,brass,x,4.31,-8.43,.23,.43,1.42)
    }
    box(root,lac,s*2.86,2.36,-6.7,.32,4.72,2.98)
    box(root,dark,s*2.86,4.68,-6.74,.66,.51,3.96)
    cyl(root,red,s*2.78,2.57,-8.41,.174,.231,4.42)
    for(let j=0;j<7;j++){
      const x=s*(4.85+2.7*j)
      const r=26.01
      const y=2+Math.sqrt(Math.max(0,r*r-12.6**2-x*x))
      rod(root,brass,[x,4.4,-8.41],[x,y,-8.41],.056)
    }
  }
  box(root,dark,0,5.45,-8.13,6.16,.44,1.46)
  box(root,roof,0,5.76,-7.11,6.41,.36,4.46)
  const cap=Array.from({length:71},(_,k)=>[22.72*C(k*p/70),2+22.72*S(k*p/70),12.6])
  tube(sky,brass,cap,.096,70,7)
  // Brackets and projecting lintels over the measured clear opening.
  for(const s of [-1,1]){
    const wall=group(root,s*2.64,0,-6.82)
    box(wall,red,0,2.56,0,.23,4.44,3.01)
    for(let h of [.46,.61,1.31,3.79,4.43]){
      box(wall,h===1.31?bronze:dark,-.158*s,h,0,.123,h===1.31?.05:.119,3.13)
    }
    for(let j=-3;j<=3;j++){
      const z=.41*j
      cyl(wall,dark,-s*.138,2.56,z,.059,.059,2.31,10)
      for(let h of [1.51,3.66])cyl(wall,bronze,-s*.138,h,z,.066,.066,.076,10)
      if(j<3){
        const r=ring(wall,brass,-s*.184,2.56,z+.21,.123,.021,6)
        r.rotation.y=p/2
        box(wall,bronze,-s*.169,2.56,z+.21,.041,.111,.111).rotation.x=p/4
      }
    }
  }
  const baseAngle=Math.acos(12.6/26)
  surface(sky,new T.MeshPhysicalMaterial({color:0xc0dfdc,opacity:.13,roughness:.25,transparent:true,depthWrite:false}),62,32,(u,t)=>{
    const d=domeR*C(t*p/2),limit=d>12.6?Math.acos(12.6/d):0,a=limit+u*(tau-2*limit)
    return [d*S(a),2+domeR*S(t*p/2),d*C(a)]
  })
  for(let j=0;j<27;j++){
    const a=(j/26-.5)*(tau-2*baseAngle)+p
    const curve=[]
    for(let k=0;k<=18;k++){
      const t=k*p/36,r=domeR*C(t)
      curve.push([r*S(a),2+26*S(t),r*C(a)])
    }
    tube(sky,brass,curve,.075,22,5)
  }
  for(let j=2;j<14;j++){
    const a=j*.105
    const r=domeR*C(a),skip=r>12.6?Math.acos(12.6/r):0
    const path=Array.from({length:91},(_,k)=>{const q=skip+(tau-2*skip)*k/90;return [r*S(q),2+26*S(a),r*C(q)]})
    tube(sky,brass,path,.062,90,5)
  }
  const ridge=(a)=>12.9+2*S(8*a)+1.9*S(17*a)+1.4*S(26*a)+4*Math.max(0,-C(2*a))
  // Reserve the wet channel in the rock face outside the gallery. Local
  // +Z follows the spill towards the island, tangent +X along the lip.
  const channel=.522
  const waterfall=group(sky,-22.68*S(channel),0,-22.68*C(channel),channel)
  const crag=(a,t,rough=0)=>{
    let d=22.25+t*(2.8+S(13*a))+1.22*S(7*a)+.48*S(32*a+t)+.2*S(77*a)+rough
    const width=A(a-p-channel)
    if(width<.155)d+=Math.max(0,23.69-d)*Math.min(1,(.155-width)*20)
    return [S(a)*d,t*(ridge(a)+.4*S(85*a))-.56,C(a)*d]
  }
  surface(sky,rocks[0],264,32,(u,t)=>crag(.92+(tau-1.84)*u,t,rnd()*.52),14,7)
  for(let j=0;j<9;j++){
    const a=2.8+.087*j
    const top=range(10,16)
    cyl(sky,rocks[j%4],29*S(a),top*.5,29*C(a),1.4,3,top,9)
  }
  const rockShell=new T.IcosahedronGeometry(1,K.compact?1:2)
  // Round the shoulders of the karst with a coherent striation on each side.
  const rp=rockShell.attributes.position
  for(let j=0;j<rp.count;j++){
    const x=rp.getX(j),y=rp.getY(j),z=rp.getZ(j),r=.98+.12*S(5*x+1.7*y+3*z)+.044*C(x*14+y*9+z*17)
    rp.setXYZ(j,x*r,y*(1+.067*S(x*9+z)),z*r)
  }
  // Reuse shared corners in the repeated karst; derive the same facet normals per triangle.
  rockShell.deleteAttribute('normal')
  const rockG=mergeVertices(rockShell,1e-5)
  rockG.computeVertexNormals()
  // Cull cliff sectors independently in both camera passes, retaining the full rock profile.
  const rockMat=rocks[1].clone()
  rockMat.flatShading=true;rockMat.onBeforeCompile=rocks[1].onBeforeCompile;rockMat.color.set(0xffffff)
  const stoneClusters=[],cliffs=new Map(),stonePose=new T.Object3D()
  function boulder(o,x,y,z,r,h){
    const section=o===sky?Math.floor((Math.atan2(x,z)+p)*2.5):'deer'
    if(!cliffs.has(section))cliffs.set(section,{parent:o,list:[]})
    const color=rocks[Math.floor(rnd()*4)].color
    stonePose.position.set(x,y,z)
    stonePose.scale.set(r,h,r*range(.59,1.29))
    stonePose.rotation.set(range(-.28,.28),rnd()*tau,range(-.31,.31))
    stonePose.updateMatrix()
    cliffs.get(section).list.push([stonePose.matrix.clone(),color])
  }
  for(let i=0;i<410;i++){
    const a=range(1,tau-1),h=rnd()
    let [x,y,z]=crag(a,h,-.26)
    const r=range(.41,1.61),l=range(.88,3.32)
    if(A(a-p-channel)<.127&&y<9.8){
      const d=Math.max(22.95+1.02*r,H(x,z))
      x=d*S(a);z=d*C(a)
    }
    boulder(sky,x,y,z,r,l)
    if(i%2===0)stoneClusters.push([x,y+l*.8,z,r*1.3])
  }
  // Crossed sprays made of cutout leaves, with fine veins and irregular translucent edges.
  const spray=tex(192,192,(ctx,w,h)=>{
    ctx.translate(w/2,h/2)
    for(let j=0;j<86;j++){
      ctx.save()
      const a=rnd()*tau,r=68*Math.sqrt(rnd()),g=range(110,254)|0
      ctx.rotate(a);ctx.translate(r,0);ctx.rotate(range(-1.33,1.33))
      ctx.fillStyle='rgb('+g+','+g+','+(g*.87|0)+')';ctx.beginPath()
      ctx.moveTo(-11,0);ctx.bezierCurveTo(-2,-9,5,-6,15,0);ctx.bezierCurveTo(8,2,-3,8,-11,0);ctx.fill()
      ctx.strokeStyle='rgba(249,255,211,.36)';ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(12,0);ctx.stroke()
      ctx.restore()
    }
  })
  const greenery=new T.MeshLambertMaterial({map:spray,alphaTest:.42,side:T.DoubleSide,emissive:0x181d0c})
  // Fill instancing buffers directly. No Matrix4/Color object survives for each spray.
  const leafMesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),greenery,22000)
  const world=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=V(),scale=V(),tint=new T.Color()
  let sprays=0
  function crown(x,y,z,r,n,lightness=.36,flat=.43) {
    for(let j=0;j<n;j++){
      const t=range(-1,1),radius=r*Math.sqrt(1-t*t)*Math.sqrt(rnd()),a=rnd()*tau
      const l=range(.22,.54)*r
      v.set(x+radius*C(a),y+t*r*flat,z+radius*S(a))
      q.setFromEuler(e.set(rnd()*p,rnd()*p,rnd()*p))
      leafMesh.setMatrixAt(sprays,world.compose(v,q,scale.set(l*1.38,l,1)))
      leafMesh.setColorAt(sprays++,tint.setHSL(.19+range(-.024,.098),.34+range(0,.33),Math.max(.073,lightness*(1+.49*t)*range(.68,1.23)),'srgb'))
    }
  }
  // Tapered and twisting grain, shared between the espalier and the shore trees.
  function branch(par,points,r1,r2,m=bark,n=12,steps=10){
    const spline=new T.CatmullRomCurve3(points.map(a=>V(...a)))
    const {normals,binormals}=spline.computeFrenetFrames(steps,false)
    const axis=spline.getPoints(steps)
    surface(par,m,n,steps,(u,t)=>{
      const i=Math.round(t*steps), a=u*tau+t*1.1, d=(r1*(1-t)+r2*t)*(.98+.087*S(a*7+t*8)+.05*S(a*5-t*2))
      return axis[i].clone().addScaledVector(normals[i],C(a)*d).addScaledVector(binormals[i],S(a)*d).toArray()
    })
  }
  const tree=group(sky,0,Y+.57,0)
  const main=[[0,0,0],[-.24,1.1,-.06],[-.08,2.34,.21],[-.61,3.61,-.09],[-.22,4.44,-.18],[.64,5.26,.11],[1,6.28,.4]]
  branch(tree,main,.83,.22,bark,28,22)
  for(let j=0;j<16;j++){
    const a=j*tau/16
    const start=[2.01*S(a),-.09,2.01*C(a)],end=[1.44*S(a+.19),.33,1.44*C(a+.19)]
    const fork=main.slice(0,5).map(([x,y,z],i)=>[x+(.71-.085*i)*S(a+i*.62),y+.42,z+(.71-.085*i)*C(a+i*.62)])
    branch(tree,[start,end,...fork],range(.105,.245),.064,j%3?bark:bark2,8,15)
  }
  const glass=new T.MeshPhysicalMaterial({color:0xcee6d2,metalness:.36,roughness:.08,transparent:true,opacity:.39,side:T.FrontSide,depthWrite:false,clearcoat:1})
  const bead=new T.MeshBasicMaterial({color:0xffefb7})
  glass.name='garden_orb'
  glass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float fresnel=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
      outgoingLight+=vec3(.48,.59,.4)*fresnel;
      diffuseColor.a=.19+.75*fresnel;
      #include <opaque_fragment>`)
  }
  const orbs=[]
  for(let j=0;j<14;j++){
    const a=j*2.4, r=range(4.43,7.65),sy=range(2.65,4.24),h=8.72-r*.57+range(-.8,.73)
    const tip=[S(a)*r,h,C(a)*r*.8], split=[r*.52*S(a-.22),h-.59,C(a-.22)*r*.45]
    const base=[-.34,sy,.03]
    branch(tree,[base,[1.12*S(a)-.32,sy+.76,C(a)],split,[r*.8*S(a),h+.15,r*.64*C(a)],tip],.312,.039,j%2?bark:bark2)
    for(let k=0;k<5;k++){
      const v=[tip[0]+range(-1.72,1.72),h+range(.21,1.68),tip[2]+range(-1.36,1.36)]
      const mid=[(v[0]+split[0])/2,v[1]-.88,(v[2]+split[2])/2]
      branch(tree,[split,mid,v],.086,.014,bark,6,5)
      crown(...[v[0],v[1]+1.74,v[2]],range(1.03,1.82),92,.45)
    }
    for(let k=0;k<2;k++){
      const v=k?split:tip,sz=range(.142,.25),l=range(.58,1.62)
      const [x,y,z]=v,yy=y-l-sz
      rod(tree,bronze,[x,y,z],[x,yy+sz,z],.008)
      cyl(tree,brass,x,yy+sz,z,.037,.073,.083)
      ball(tree,glass,x,yy,z,sz,sz,sz,22)
      ball(tree,bead,x-.45*sz,yy+.46*sz,z+.78*sz,.036,.029,.033,8)
      glow(tree,x-.45*sz,yy+.45*sz,z+.78*sz,0xffeda7,.52,.79)
      orbs.push([x,yy,z,sz])
    }
  }
  crown(.35,9.53,.16,2.75,292,.46)
  for(const [x,y,z,r] of stoneClusters)crown(x,y,z,r,15,.32)
  for(let i=0;i<184;i++){
    // Keep the shoreline scatter behind the lip too. Preserve the seed
    // sequence so this small clearing does not rearrange the rest of the garden.
    const a=range(.95,tau-.95),r0=range(21.25,23.5),w=range(.54,1.93)
    const r=A(a-p-channel)<.165?Math.max(r0,22.95+1.18*w):r0,x=S(a)*r,z=C(a)*r
    boulder(sky,x,.02,z,w,w*range(.65,1.65))
    crown(x,w,z,w,21,.34)
  }
  for(let i=0;i<24;i++){
    const a=range(.93,tau-.93),r=range(21.7,23.1)+(A(a-p-channel)<.135?2.2:0),x=S(a)*r,z=C(a)*r
    const h=range(5.5,10.4)
    branch(sky,[[x,0,z],[x-.27,h*.61,z+.04],[x*.97,h*.73,z*.97],[x*.91,h,z*.91]],.36,.06)
    crown(x*.91,h,z*.91,range(2.48,3.8),95,.29)
  }
  for(let i=0;i<50;i++){
    let a=range(1.8,4.49),r=range(12.97,14.66)
    if(a>2.09&&a<2.84||a>3.09&&a<3.62)continue
    const h=range(.37,1.14)
    boulder(sky,r*S(a),-.03,r*C(a),h,h*.78)
    crown(r*S(a),h*.64,r*C(a),h*.87,18,.43)
  }
  for(let s of [-1,1]){
    for(let j=0;j<14;j++){
      const x=s*range(4.69,12.33),z=range(7.3,8.37)
      boulder(sky,x,-.08,z,range(.78,1.72),range(.93,1.57))
      crown(x,.72,z,1.48,71,.34)
      if(j===0||j===7){
        const h=range(4.3,6.44)
        branch(sky,[[x,0,z],[x+s*.22,2,z],[x+s,h,z-.83]],.36,.09)
        crown(x+s,h,z-.83,1.97,176,.34)
        crown(x+s*1.62,h*.66,z,1.33,88,.42)
      }
    }
  }
  for(let j=0;j<48;j++)crown(1.54*S(j),1.57,1.54*C(j),.55,16,.39)
  if(sprays>leafMesh.count)throw Error('花园叶簇超出预留容量')
  leafMesh.count=sprays
  leafMesh.userData.live=true
  leafMesh.castShadow=leafMesh.receiveShadow=true
  sky.add(leafMesh)
  // Warm glints in the canopy and in the mist at the waterline.
  const pollen=new T.BufferGeometry(),dots=[]
  for(let j=0;j<1450;j++){
    const a=rnd()*tau,r=range(1.2,7.2)
    dots.push(S(a)*r,10.13-r*.477+range(-1.2,.91),C(a)*r*.78)
  }
  pollen.setAttribute('position',new T.Float32BufferAttribute(dots,3))
  sky.add(new T.Points(pollen,new T.PointsMaterial({color:0xffefb4,size:.084,opacity:.79,transparent:true,depthWrite:false,blending:T.AdditiveBlending})))
  light(sky,-4.3,7,2.3,0xffdda1,39,11)
  light(sky,2.46,3.72,3.26,0xffcc71,18,7)
  light(summer,-1.5,2.4,-1.8,0xffd38a,19,5.8)
  light(sky,18,3,-3.2,0xffdf84,24,7.5)
  // A white stag bends to drink on the shallow western shelf.
  const buck=group(sky,-7.65,level+.002,-5.7,.24)
  const coat=mat('白鹿',0xffefd3,.89,0,'velvet'), hoof=mat('蹄',0x4b3730,.88),eye=mat('眸',0x1c140d,.08)
  for(let j=0;j<21;j++){
    const a=j*2.4
    boulder(buck,2.38+1.07*S(a),.04,1.43*C(a)-.7,.36+rnd()*.6,.26+rnd()*.41)
  }
  for(const {parent,list} of cliffs.values()){
    const instances=new T.InstancedMesh(rockG,rockMat,list.length)
    list.forEach(([pose,color],j)=>{instances.setMatrixAt(j,pose);instances.setColorAt(j,color)})
    instances.castShadow=instances.receiveShadow=true
    parent.add(instances)
  }
  cliffs.clear()
  ball(buck,coat,.12,.966,0,.72,.366,.245,24)
  ball(buck,coat,.566,1,0,.371,.372,.283)
  ball(buck,coat,-.368,.867,0,.253,.339,.26)
  branch(buck,[[-.28,.97,0],[-.497,.821,.022],[-.755,.523,.027],[-.963,.367,0]],.257,.122,coat,12,8)
  ball(buck,coat,-1.016,.285,.018,.176,.151,.143)
  rod(buck,coat,[-1.028,.27,0],[-1.212,.042,.051],.132,.063,16)
  const muzzle=ball(buck,hoof,-1.226,.034,.052,.066,.042,.065)
  for(const s of [-1,1]){
    ball(buck,eye,-1.11,.29,.016+.119*s,.023,.025,.012)
    const ear=ball(buck,coat,-.961,.404,.018+.137*s,.051,.134,.022)
    ear.rotation.set(.53*s,0,-.59)
    ball(buck,mat('耳心',0xd89b7c,.72),-.961,.41,.036+.136*s,.034,.098,.011).rotation.copy(ear.rotation)
    const leg=(a,b,c,d)=>{rod(buck,coat,a,b,.101,.04);ball(buck,coat,...b,.046,.058,.047);rod(buck,coat,b,c,.036,.023);rod(buck,hoof,c,d,.023,.044)}
    leg([-.404,.731,s*.144],[-.424-s*.071,.367,s*.16],[-.44-s*.093,.071,s*.18],[-.452-s*.093,-.027,s*.18])
    rod(buck,coat,[.635,.99,.14*s],[.485,.701,.17*s],.17,.086)
    leg([.465,.729,.134*s],[.714,.419,.186*s],[.52+s*.164,.061,s*.152],[.455+s*.164,-.012,s*.15])
    const ant=[[-1.047,.357,.076*s],[-1.25,.488,.171*s],[-1.275-.06*s,.812,.244*s],[-1.534-.065*s,1,.24*s],[-1.714-.108*s,1.223,.183*s]]
    branch(buck,ant,.033,.002,bronze,7,11)
    for(let j=1;j<4;j++){
      const [x,y,z]=ant[j]
      branch(buck,[ant[j],[x-.139,y+.038,z+s*.064],[x-.21,y+.183,z+.088*s]],.019,.002,brass,5,4)
      for(let k=0;k<4;k++)ball(buck,edge,x-.2+range(-.052,.041),y+.191+range(-.062,.051),z+.093*s,.021,.021,.015,7)
    }
  }
  rod(buck,coat,[.859,1.08,0],[1.019,.895,-.041],.073,.028)
  // Waterfall, drifting spray, and low backlit fog.
  const mist=tex(128,128,(ctx)=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'rgba(239,247,217,.8)');g.addColorStop(.57,'rgba(224,237,218,.34)');g.addColorStop(1,'rgba(247,250,241,0)')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  })
  // Group haze by depth. The soft billboards face both the eye and the water mirror.
  const clouds=[]
  const haze=(...a)=>clouds.push(a)
  const clock={value:0}
  function cloudBank(items,start){
    const plane=new T.PlaneGeometry(1,1)
    const mat=new T.MeshBasicMaterial({map:mist,transparent:true,depthWrite:false})
    const bank=new T.InstancedMesh(plane,mat,items.length)
    const drift=[]
    items.forEach(([x,y,z,w,h,alpha],j)=>{
      bank.setMatrixAt(j,new T.Matrix4().makeScale(w,h,1).setPosition(x,y,z))
      drift.push(start+j,alpha)
    })
    plane.setAttribute('drift',new T.InstancedBufferAttribute(new Float32Array(drift),2))
    mat.onBeforeCompile=shader=>{
      shader.uniforms.gardenClock=clock
      shader.vertexShader='attribute vec2 drift;uniform float gardenClock;varying float density;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec3 center=instanceMatrix[3].xyz;
        center.x+=.52*sin(gardenClock*.17+drift.x);
        center.y+=.105*cos(gardenClock*.28+4.*drift.x);
        vec4 mvPosition=modelViewMatrix*vec4(center,1.);
        mvPosition.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        gl_Position=projectionMatrix*mvPosition;
        density=drift.y;`)
      shader.fragmentShader='varying float density;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        diffuseColor.a*=density;
        #include <opaque_fragment>`)
    }
    bank.computeBoundingSphere()
    bank.boundingSphere.radius+=.6
    sky.add(bank)
  }
  for(let i=0;i<20;i++){
    const a=range(1.94,4.37),r=20
    haze(S(a)*r,8+6*rnd(),C(a)*r,range(6,12),range(6,12),range(.12,.26))
  }
  for(let i=0;i<58;i++){
    const a=range(1.72,4.54),r=range(10.94,15.51)
    haze(S(a)*r,.42+rnd()*.46,C(a)*r,range(4,8),range(.8,2.6),range(.085,.33))
  }
  const fallTex=tex(256,512,(ctx)=>{
    for(let i=0;i<4200;i++){
      ctx.fillStyle='rgba(236,252,255,'+rnd()*.36+')';ctx.fillRect(rnd()*256,rnd()*580-68,.5+rnd()*2,range(3,92))
    }
  })
  fallTex.wrapT=T.RepeatWrapping
  const fall=new T.MeshBasicMaterial({map:fallTex,transparent:true,opacity:.63,depthWrite:false,side:T.DoubleSide})
  fall.forceSinglePass=true
  waterfall.updateMatrix()
  for(let i=0;i<9;i++){
    const x=(i-4)*.42,l=range(9.6,12.3)
    surface(waterfall,fall,3,20,(u,t)=>[x+(u-.5)*.61*(1-t*.28),level-.043+(l-level+.043)*t,(1-t**7)*2-.32*S(i+u)+.12*S(t*8+i)],1,3)
    const mistAt=V(x,.48,2.14).applyMatrix4(waterfall.matrix)
    haze(mistAt.x,mistAt.y,mistAt.z,2.89,1.43,.164)
  }
  cloudBank(clouds.slice(0,20),0)
  for(let i=20;i<78;i+=10)cloudBank(clouds.slice(i,Math.min(78,i+10)),i)
  cloudBank(clouds.slice(78),78)
  // Oblique clipping of the reflected camera keeps the bridge soffits but rejects submerged walls.
  const mirror=new T.PerspectiveCamera(), target=new T.WebGLRenderTarget(640,384)
  buck.updateMatrix()
  const contact=muzzle.position.clone().applyMatrix4(buck.matrix)
  const waterUniforms={clock,nozzle:{value:new T.Vector2(contact.x,contact.z)},
    toSpill:{value:waterfall.matrix.clone().invert()},reflected:{value:target?.texture||null},mirrorVP:{value:new T.Matrix4()},valid:{value:0}}
  const water=new T.ShaderMaterial({
    uniforms:waterUniforms,
    vertexShader:`varying vec3 vWorld;varying vec2 drink,impact;
      uniform vec2 nozzle;uniform mat4 toSpill;
      void main(){
        vec2 pond=vec2(position.x,-5.6-position.y);
        drink=pond-nozzle;
        impact=(toSpill*vec4(pond.x,0.,pond.y,1.)).xz-vec2(0.,2.);
        vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec3 vWorld;uniform float clock,valid;uniform mat4 mirrorVP;uniform sampler2D reflected;
      float wave(vec2 p){return .26*sin(dot(p,vec2(7.,12.))+clock*1.5)+.22*sin(dot(p,vec2(-4.,8.))-clock*1.8)+.13*cos(p.y*36.+p.x*5.+clock*3.)+.18*sin(p.x*22.+p.y*13.+clock*2.);}
      varying vec2 drink,impact;
      float hash21(vec2 p){
        vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);
      }
      float foamNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),
                   mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=vWorld.xz;vec3 view=normalize(cameraPosition-vWorld);
        float w=wave(p),a=wave(p.yx*1.3+.5);
        vec2 slope=vec2(w,a);
        float r=length(drink),foam=0.,glaze=0.;
        float px=length(fwidth(drink));
        if(r<1.31){
          // A train of capillary ripples generated at the muzzle. Local XZ
          // rotates into world XZ with the left wing, including the slope.
          float packet=cos((r-.46*clock)*8.4);
          float band=(1.-smoothstep(.18,1.31,r))*smoothstep(.015,.086,r);
          float phase=47.*(r-.48*clock)+.42*w+.25*a;
          float ripple=(sin(phase)+.29*sin(phase*1.6+.94))*(.62+.38*packet);
          ripple*=band*(1.-smoothstep(.026,.116,px));
          slope=slope*(1.-.64*band)+1.46*ripple*vec2(drink.y,-drink.x)/max(r,.006);
          glaze=max(0.,ripple)*(.51+.24*w);
        }
        // The impact line is local to the falling sheet. Strand breakup drifts
        // away from it into the pool and fades before reaching the masonry.
        if(abs(impact.x)<2.85 && abs(impact.y)<1.62){
          vec2 q=impact;
          q.y+=.22*sin(q.x*2.39+4.4)+.06*w;
          float side=1.-smoothstep(1.52,2.84,abs(q.x));
          float band=side*(1.-smoothstep(.09,1.37,abs(q.y)));
          vec2 flow=vec2(q.x+.09*a,q.y-.39*clock+.075*sin(4.*q.x+clock));
          float f=foamNoise(flow*5.3)*.59+foamNoise(flow*15.7)*.28+foamNoise(flow*41.)*.13;
          float cell=1.-abs(2.*f-1.);
          foam=.58*band*smoothstep(.83-.50*band,1.,cell);
          slope+=band*vec2(sin(42.*f+clock),cos(19.*q.y-7.*clock+4.*a));
        }
        vec3 n=normalize(vec3(.18*slope.x,1.,.18*slope.y));
        vec4 clip=mirrorVP*vec4(vWorld,1.);
        vec2 uv=clip.xy/max(.01,clip.w)*.5+.5+.016*slope;
        vec3 shallow=mix(vec3(.014,.077,.058),vec3(.04,.21,.163),.44+.38*sin(.6*p.x+.4*p.y)+.17*w);
        vec3 mirrorColor=mix(vec3(.23,.30,.21)*(.69+.23*slope.y+.17*slope.x),texture2D(reflected,clamp(uv,0.,1.)).rgb,valid);
        float coat=.19+.67*pow(1.-clamp(dot(view,n),0.,1.),2.);
        vec3 col=mix(shallow,mirrorColor*vec3(.84,.94,.82),coat);
        col*=1.-.43*(1.-smoothstep(.02,.112,r));
        col+=glaze*vec3(.282,.253,.158);
        col=mix(col,vec3(.64,.77,.69),foam);
        float g=pow(max(0.,dot(reflect(-view,n),normalize(vec3(.44,.31,-.84)))),208.);
        gl_FragColor=vec4(col+g*vec3(3.7,2.75,1.8),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const lake=horizontal(mesh(sky,new T.PlaneGeometry(47,36),water,0,level,-5.6))
  lake.userData.live=true
  const seen=new T.Matrix4(),vp=new T.Matrix4(),lakeView=new T.Matrix4()
  const previousEye=V(),previousLook=V(),look=V()
  let last=-1,lastLens=0
  // A horizontal mirror is only sampled below the projected far edge of the lake.
  // Keep four percent margin for ripples and subframe camera motion without reducing resolution.
  function mirrorRows(camera){
    const m=lakeView.multiplyMatrices(camera.matrixWorldInverse,lake.matrixWorld).elements
    const far=-m[14]+23.5*A(m[2])+18*A(m[6])
    if(far<=0)return 0
    const v=camera.matrixWorld.elements,lens=camera.projectionMatrix.elements
    if(v[5]<=.001||lens[8]||lens[9])return target.height
    const horizon=((level-camera.position.y)/far+v[9]+A(v[1])/lens[0])*lens[5]/v[5]
    return Math.min(target.height,Math.ceil((.54+.5*horizon)*target.height))
  }
  lake.onBeforeRender=(renderer,scene,camera)=>{
    const previous=renderer.getRenderTarget()
    if(K.fast||K.eco||scene.overrideMaterial){waterUniforms.valid.value=0;return}
    if((previous&&!previous.isBeauty)||camera===mirror||camera.position.y<level+.02||!camera.isPerspectiveCamera)return
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const now=performance.now()/1000
    camera.getWorldDirection(look)
    if(waterUniforms.valid.value){
      if(seen.equals(vp))return
      // Reuse a nearby reflection only while moving on a slow device.
      if(K.motionScale<=.72&&lastLens===camera.fov&&look.dot(previousLook)>.9992&&previousEye.distanceToSquared(camera.position)<.27)return
      if(now-last<.072&&lastLens===camera.fov&&look.dot(previousLook)>.9998&&previousEye.distanceToSquared(camera.position)<.0484)return
    }
    const rows=mirrorRows(camera)
    if(rows<=0){waterUniforms.valid.value=0;return}
    target.scissorTest=rows<target.height
    target.scissor.set(0,0,target.width,rows)
    previousEye.copy(camera.position);previousLook.copy(look);lastLens=camera.fov
    seen.copy(vp);last=now
    const up=V(0,1,0).transformDirection(camera.matrixWorld)
    mirror.position.setFromMatrixPosition(camera.matrixWorld)
    mirror.position.y=2*level-mirror.position.y
    mirror.up.set(up.x,-up.y,up.z)
    mirror.lookAt(mirror.position.clone().add(V(look.x,-look.y,look.z)))
    mirror.updateMatrixWorld();mirror.projectionMatrix.copy(camera.projectionMatrix)
    const clipPlane=new T.Plane(V(0,1,0),-level-.005).applyMatrix4(mirror.matrixWorldInverse)
    const h=new T.Vector4(...clipPlane.normal.toArray(),clipPlane.constant)
    const m=mirror.projectionMatrix.elements
    const corner=new T.Vector4((Math.sign(h.x)+m[8])/m[0],(Math.sign(h.y)+m[9])/m[5],-1,(1+m[10])/m[14])
    h.multiplyScalar(2/h.dot(corner))
    m[2]=h.x;m[6]=h.y;m[10]=h.z+1;m[14]=h.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    waterUniforms.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const old=renderer.shadowMap.autoUpdate
    try {
      lake.visible=false;renderer.shadowMap.autoUpdate=false
      renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,mirror)
      waterUniforms.valid.value=1
    } finally {renderer.setRenderTarget(previous);renderer.shadowMap.autoUpdate=old;lake.visible=true}
  }
  const halo=horizontal(ring(deck,bead,0,-1.1,0,6.92,.023,128))
  halo.material=new T.MeshBasicMaterial({color:0xffdfa0,transparent:true,opacity:.66,depthWrite:false,blending:T.AdditiveBlending})
  const fireflies=[], spark=new T.PointsMaterial({size:.035,color:0xffecad,transparent:true,opacity:.69,depthWrite:false})
  for(let j=0;j<430;j++)fireflies.push(range(-16,16),range(.24,10),range(-17,10))
  const motes=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(fireflies,3)),spark)
  sky.add(motes)
  function tick(t){
    waterUniforms.clock.value=t;fallTex.offset.y=t*.76
    motes.rotation.y=t*.006
  }
  const [ox,oy,oz,os]=orbs.filter(v=>v[2]>1).sort((a,b)=>b[2]-a[2])[0]
  // A tiny furnished room in the foremost sphere. Local +Z faces the bridge.
  const miniature=group(tree,ox,oy,oz,.46);miniature.scale.setScalar(os)
  const pane=new T.MeshStandardMaterial({color:0xffdb8c,emissive:0xffb241,emissiveIntensity:1.86})
  cyl(miniature,lac,0,-.472,0,.79,.72,.092,24)
  box(miniature,dark,0,.091,-.53,1.17,.98,.065)
  box(miniature,pane,-.21,.167,-.486,.51,.61,.03)
  for(let j=-1;j<=1;j++){
    box(miniature,dark,-.21+.153*j,.161,-.45,.022,.63,.046)
    box(miniature,dark,-.21,.156+j*.19,-.45,.518,.024,.032)
  }
  for(let j=0;j<5;j++){
    box(miniature,lac,.332,j*.19-.28,-.35,.36,.044,.22)
    for(let n=0;n<4;n++)box(miniature,[red,pier,brass,dark][(n+j)%4],.225+n*.075,j*.19-.19,-.35,.058,.123,.12)
  }
  for(let i=0;i<4;i++)box(miniature,dark,.22+.158*S(i*p/2),-.261,.26+.153*C(i*p/2),.031,.35,.031)
  cyl(miniature,lac,.22,-.096,.26,.22,.22,.046)
  cyl(miniature,ivory,.22,-.048,.26,.098,.066,.044)
  for(let i=0;i<4;i++)ball(miniature,fruit[i],.221+.053*S(i*p/2),-.004,.255+.055*C(i*p/2),.035)
  const shots=[
    ['gGate','入园 · 一树三桥',[0,2.26,-4.72],[0,5.52,-21],50],
    ['gTree','蟠桃仙树',[-4.05,3.08,-10.59],[.34,4.87,-21],56],
    ['gOrb','玻璃球',[ox+.54,oy+1.73,oz+Z+.98],[ox,oy+1.53,oz+Z],39],
    ['gGallery','百鸟长廊',pos(-2.12,18.03,2.38),pos(-1.55,16.53,3.16),57],
    ['gPavilion','六角亭',pos(PA+.04,5.17,1.38),pos(PA,16.88,4.04),49],
    ['gFruit','亭中果盘',pos(PA,16.42,2.65),pos(PA,15.72,1.92),46],
    ['gDeer','白鹿饮水',[-8.15,.179,-22.51],[-7.82,.53,-26.74],30],
    ['gMountain','远山瀑影',[1.62,2.56,-38.89],[-11.72,6.88,-37.66],62],
    ['gPlan','穹顶下的园路',[0,25.4,-20.51],[0,0,-21],77]
  ]
  return {root,shots,paths,ground,zone,tick}
}
