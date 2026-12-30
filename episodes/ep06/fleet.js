import {mergeGeometries} from '../../assets/props/vendor/three-r170/utils/BufferGeometryUtils.js'
// EP06 · 水上的半条长街。甲板、踏板顶为同一米制零面，水位独立变化。
// 正式营业的船在木桩上系泊。船头翘曲始于通行带之外，船间只有一条接缝。
export function fleet(k) {
  const {T,root,group,box,cyl,ball,rod,ring,mat,lit,label,glow}=k
  const pi=Math.PI, half=pi/2, tau=pi*2, sin=Math.sin, cos=Math.cos
  const clamp=x=>Math.min(1,Math.max(0,x))
  const timber=mat(0x744229,.56,0,'wood'), cedar=mat(0xa56539,.57,0,'wood')
  const pitch=mat(0x382520,.51,0,'wood'), keel=mat(0x463128,.65,0,'wood')
  const wet=mat(0x654838,.32,0,'wood'), worn=mat(0x836047,.39,0,'wood')
  const pole=mat(0x563527,.58,0,'vertical'), lacquer=mat(0x843821,.43,0,'wood')
  const iron=mat(0x48413a,.45,.56,'bronze'), brass=mat(0xc38a45,.35,.62,'bronze')
  const cord=mat(0xaf8a59,.85,0,'cloth'), linen=mat(0xcfaa73,.95,0,'cloth')
  const cover=mat(0x726452,.9,0,'cloth'), ink=mat(0x323940,.86)
  const paper=mat(0xffdb98,.86,0,'paper'), chalk=mat(0xf9e2b4,.7)
  const bead=lit(0xffdf98,3),vermilion=mat(0xbc341b,.58)
  const silk=new Uint8Array(128*128*4)
  for(let j=0;j<128;j++)for(let i=0;i<128;i++) {
    const g=1-Math.abs(j-63)/65,h=.75+.2*cos(i*tau*8/128)+.05*cos((i+j)*1.25)
    const q=4*(j*128+i)
    silk[q]=122+g*127*h
    silk[q+1]=45+g*180*h
    silk[q+2]=12+g*167*h
    silk[q+3]=255
  }
  const lampTexture=new T.DataTexture(silk,128,128)
  lampTexture.generateMipmaps=true
  lampTexture.magFilter=T.LinearFilter
  lampTexture.minFilter=T.LinearMipmapLinearFilter
  lampTexture.needsUpdate=true
  const fire=new T.MeshBasicMaterial({map:lampTexture,toneMapped:false}),spills=[]

  const paperLights=[]
  const deck=[worn,wet,timber,wet,worn,wet,pitch,timber]
  const base=group(root)
  base.name='渡灯、闸船与河心双舟'
  // The common instancer handles repeated stock parts. Curved, unique
  // hull patches and animated subtrees instead use a local rigid batch.
  // Every moving sub-assembly keeps its own pivot and bounding volume.
  function rigid(parent,far=false) {
    const batches=new Map()
    parent.updateWorldMatrix(true,true)
    const inverse=parent.matrixWorld.clone().invert(),matrix=new T.Matrix4()
    function visit(o) {
      if(o.userData.live||o.isInstancedMesh||!o.visible)return
      if(o.isMesh&&!o.material.transparent) {
        const m=o.material
        const key=far?[m.type,m.metalness>.4,m.map?.id,m.emissiveMap?.id].join('/'):m.id
        if(!batches.has(key))batches.set(key,[])
        batches.get(key).push(o)
      }
      for(const q of o.children)visit(q)
    }
    for(const c of parent.children)visit(c)
    for(const row of batches.values()) {
      if(row.length===1)continue
      const parts=row.map(o=>{
        const g=o.geometry.clone().applyMatrix4(matrix.multiplyMatrices(inverse,o.matrixWorld))
        if(far){
          const v=new Float32Array(g.attributes.position.count*3)
          for(let j=0;j<v.length;j+=3)o.material.color.toArray(v,j)
          g.setAttribute('color',new T.BufferAttribute(v,3))
        }
        return g
      })
      const combined=mergeGeometries(parts,false)
      if(!combined)continue
      let m=row[0].material
      if(far&&m!==fire){
        m=m.clone();m.vertexColors=true;m.color.setRGB(1,1,1);m.side=T.DoubleSide;if(m.emissiveMap)paperLights.push(m)
      }
      parent.add(new T.Mesh(combined,m))
      for(const q of row)q.removeFromParent()
    }
  }
  const move=m=>{m.userData.live=true;return m}
  const face=(p,s,x,y,z,w,h,...colors)=>{
    const m=label(p,s,x,y,z,w,h,...colors)
    m.rotation.y=pi
    return m
  }
  const hoop=(p,m,x,y,z,r,t=.01,n=20)=>{
    const o=ring(p,m,x,y,z,r,t,n)
    o.rotation.x=half
    return o
  }
  // A planked or cloth surface with continuous, non-planar UVs. Reverse
  // faces allow thin sailcloth to be seen from both sides of the arch.
  const skins=new Map()
  function skin(p,m,nu,nv,point,uSize=1,vSize=1) {
    const a=[],uv=[],index=[]
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++) {
      const u=i/nu,v=j/nv
      a.push(...point(u,v))
      uv.push(u*uSize,v*vSize)
      if(i<nu&&j<nv) {
        const q=i+j*(nu+1),b=q+nu+1
        index.push(q,b,q+1,b,b+1,q+1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(a,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(index)
    g.computeVertexNormals()
    if(!skins.has(m)) {
      const surface=m.clone()
      surface.side=T.DoubleSide
      skins.set(m,surface)
    }
    const mesh=new T.Mesh(g,skins.get(m))
    mesh.receiveShadow=mesh.castShadow=true
    p.add(mesh)
    return mesh
  }
  const curve=(p,m,f,n,r,seg=7)=>{
    let a=f(0)
    for(let i=1;i<=n;i++) {
      const b=f(i/n)
      rod(p,m,a,b,r,seg)
      a=b
    }
  }
  function rope(p,a,b,sag=.08,r=.018,n=10) {
    curve(p,cord,u=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-4*u*(1-u)*sag,a[2]+(b[2]-a[2])*u],n,r,6)
  }
  function coil(p,x,y,z,r=.19) {
    for(let i=0;i<4;i++) hoop(p,cord,x+.006*i,y+.013,z,r-.031*i,.015,18)
    hoop(p,cord,x-.014,y+.042,z,r-.026,.015,18)
    rope(p,[x-r,y+.025,z],[x-r-.25,y+.018,z+.19],.009,.014,5)
  }
  function lamp(p,x,y,z,scale=1,near=true,hanging=true) {
    const f=group(p,x,y,z)
    f.scale.setScalar(scale)
    cyl(f,fire,0,0,0,.136,.13,.31,12)
    for(const sign of [-1,1]) {
      const s=sign
      cyl(f,fire,0,s*.176,0,s>0?.092:.137,s>0?.132:.092,.054,12)
      cyl(f,pitch,0,s*.216,0,.099,.099,.034)
      cyl(f,brass,0,s*.233,0,.076,.076,.01)
    }
    if(near) {
      for(let i=0;i<6;i++) {
        const a=i*pi/3
        rod(f,cedar,[.137*cos(a),-.156,.137*sin(a)],[.137*cos(a),.156,.137*sin(a)],.0048,5)
      }
      for(const yy of [-.15,.15]) hoop(f,timber,0,yy,0,.136,.006,12)
      if(hanging){
        cyl(f,vermilion,0,-.316,0,.011,.019,.151,8)
        ball(f,brass,0,-.264,0,.028,.028,.028,8)
      }
    }
    const haze=glow(f,0,0,0,1.76,'#ff913b',.45)
    haze.material.toneMapped=false
    spills.push(haze.material)
    const pt=f.localToWorld(new T.Vector3())
    if(near)k.lamps?.push(pt.toArray())
  }

  // Continuous bent cane and coiled cable. One skin per run avoids buried
  // end caps at every bend, even on the close-up boat.
  const hemp=mat(0x795f41,.55,0,'cloth'),soaked=mat(0x362b24,.265,0,'wood')
  const bamboo=mat(0x946036,.4,0,'wood'),ash=mat(0x554b40,.72,0,'cloth')
  function bend(p,m,f,n,r,edges=6){
    const pts=Array.from({length:n+1},(_,i)=>new T.Vector3(...f(i/n)))
    const path=new T.CatmullRomCurve3(pts)
    const g=new T.TubeGeometry(path,n,r,edges,false)
    const o=new T.Mesh(g,m)
    o.castShadow=o.receiveShadow=true
    p.add(o)
    return o
  }
  // Sun-checked topsides and old tar seams. Diffuse wear and surface
  // response are generated together, without disturbing the layout seed.
  const strakes=(()=>{
    const w=512,h=128,paint=new Uint8Array(w*h*4),grain=paint.slice()
    let seed=17768
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    const unit=x=>Math.min(255,Math.max(0,Math.round(x)))
    const marks=Float32Array.from({length:h*16},()=>rand()-.5)
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const a=tau*i/w,b=tau*j/h,n=4*(i+w*j),v=sin(2*a+3*b)+.5*cos(4*b-6*a)
      const hue=marks[((j+Math.round(2*v)+h)%h)*16+(i>>5)],abrasion=cos(b*22+.8*v)
      const pale=Math.max(0,hue+.27-.64*(1-cos(b)))*103
      const stain=cos(a*17+.63*sin(5*a))*6+sin(a*6+b)*8
      const value=136+abrasion*12+rand()*14+stain+47*hue+pale
      paint[n]=unit(value);paint[n+1]=unit(.712*value+.19*pale);paint[n+2]=unit(.51*value+.21*pale)
      grain[n]=unit(113+abrasion*13+hue*42+pale*.4)
      grain[n+1]=unit(141+stain+rand()*22+.38*pale)
      grain[n+2]=255;grain[n+3]=paint[n+3]=255
    }
    const texture=(bytes,color)=>{
      const t=new T.DataTexture(bytes,w,h)
      if(color)t.colorSpace=T.SRGBColorSpace
      t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
      t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
      t.generateMipmaps=true;t.needsUpdate=true
      return t
    }
    const map=texture(paint,true),roughnessMap=texture(grain)
    return [0xc3b5aa,0x837872,0x746863].map((color,i)=>new T.MeshStandardMaterial({
      color,map,roughnessMap,bumpMap:roughnessMap,bumpScale:.006,
      normalMap:wet.normalMap,roughness:[.71,.58,.39][i]
    }))
  })()
  // A hull has three tapered strakes per side, plumb transoms, and a
  // rounded gunwale. The outer stem is drawn up beyond the flat deck.
  function hull(p,L,W,height,bows,hero) {
    const stern=L/2,B=W/2
    const n=hero?16:9
    function side(u,v,s) {
      const a=u*2-1, e=Math.abs(a), q=e**4
      return [a*(stern-v*.85*e**2),-height*v-.038,s*(B+.07-.074*q-v*(.33+.08*q))]
    }
    for(const s of [-1,1]) {
      for(let j=0;j<3;j++) {
        skin(p,strakes[j],n,2,(u,v)=>side(u,(j+v)/3,s),L*.31+j*.21,1)
        if(hero)curve(p,j===0?cedar:keel,u=>side(u,j/3,s),n,j===0?.041:.023)
      }
      if(!hero){
        // The stain rides with the hull. Its irregular lower edge runs
        // below the nominal waterline even as the skiff heels.
        skin(p,soaked,n,1,(u,v)=>{
          const a=.344+.036*sin(19*u+s)+.017*cos(37*u)
          const [x,y,z]=side(u,a+v*.167,s)
          return [x,y,z+s*.009]
        },2,.21)
        for(const j of [.168,.694]){
          const x=L*(j-.5)
          rod(p,hemp,[x,.157,s*(B-.05)],[x+.039,-.11,s*(B+.096)],.021,5)
          cyl(p,soaked,x+.039,-.189,s*(B+.096),.068,.085,.291,7)
          for(const y of [-.093,-.271])cyl(p,hemp,x+.039,y,s*(B+.096),.083,.088,.03,7)
        }
      }
      skin(p,keel,1,2,(u,v)=>[s*(stern-v*.85),-height*v-.038,(u*2-1)*(B-.004-v*.41)])
      const reach=bows.includes(s) ? (hero?1.13:.91) : 0
      if(reach) {
        const end=(u,v)=>[s*(stern+u*reach),-.02+u*u*.57,(2*v-1)*(B-(B-.38)*(.32*u+.68*u*u))]
        skin(p,wet,6,3,end,.55,.88)
        for(const d of [-1,1]) {
          const outline=u=>end(u,d===1?1:0)
          skin(p,keel,6,3,(u,v)=>{
            const [x,y,z]=outline(u)
            return [x-s*v*(.85+.35*u),y-v*(height-.39*u),z*(1-.24*v)]
          })
          curve(p,timber,outline,7,.079)
          if(hero) {
            curve(p,cedar,u=>{const [x,y,z]=outline(u);return [x,y+.076,z]},7,.017)
            for(let i=0;i<4;i++) {
              const [x,y,z]=outline(.15+.22*i)
              ball(p,brass,x,y,z+d*.075,.021,.021,.012,8)
            }
          }
        }
        const x=s*(stern+reach)
        skin(p,pitch,2,2,(u,v)=>[x-s*v*1.2,.55-v*(height-.39),.38*(u*2-1)*(1-.24*v)])
        for(const j of [.15,.47,.8,1]) rod(p,keel,end(j,0),end(j,1),j===1?.075:.045)
      }
    }
    box(p,pitch,0,-.12,0,L,.13,W)
    const boards=hero?Math.round(W/.192):5
    for(let j=0;j<boards;j++) {
      const z=W*((j+.5)/boards-.5)
      if(hero) {
        const split=L*(.39+.18*((j*5)%11)/10)
        box(p,deck[(j*3)%8],(split-L)/2,-.035,z,split-.007,.07,W/boards-.008)
        box(p,deck[(j*3+2)%8],split/2,-.035,z,L-split-.007,.07,W/boards-.008)
        for(const x of [-stern+.07,split-stern+.054,stern-.07])
          cyl(p,iron,x,.001,z,.012,.012,.004,6)
      }else box(p,wet,0,-.035,z,L,.07,W/boards-.012)
    }
  }
  function canopy(p,x,z,len,width,y,rise,m,detail=true) {
    const space=(u,v,h=0)=>{
      const q=v*2-1,t=u*2-1
      return [x+t*len/2,y+rise*(1-q*q)+.043*t**4+.008*sin(20*u+v)+h,z+q*width/2]
    }
    skin(p,m,detail?24:4,detail?14:6,(u,v)=>space(u,v),2.3,1.1)
    if(!detail){
      const folds=m===cover?4:6
      const skirt=(u,v,s)=>{
        const [X,Y,Z]=space(u,s)
        return [X+.059*v*sin(17*u),Y-v*(.083+.154*sin(u*pi*folds)**2),Z+(s?1:-1)*(.026+.061*v*sin(24*u))]
      }
      for(const s of [0,1])skin(p,m===cover?keel:ash,24,2,(u,v)=>skirt(u,v,s),2.19,.25)
      for(const u of [.187,.683,.906])bend(p,hemp,v=>space(u,v,.022),10,.016,5)
    }
    for(const side of [0,1]) {
      const rib=detail?curve:bend
      rib(p,keel,u=>space(u,side,-.025),detail?10:3,.052)
      rib(p,cedar,v=>space(side,v),detail?14:6,.061)
    }
    if(detail) {
      for(let j=1;j<=7;j++) {
        const u=j/8
        curve(p,pitch,v=>space(u,v,-.054),10,.043)
        curve(p,cord,v=>space(u,v,.006),10,.012)
      }
      for(let i=1;i<8;i++) curve(p,timber,u=>space(u,i/8,.006),5,.015)
    }
    return space
  }
  // Tied-back sailcloth. Kept completely clear of the deck opening.
  function curtain(p,x,z,inset) {
    const wave=(u,v)=>{
      const r=.54+.46*clamp(Math.abs(v-.27)*3)
      return [x-Math.sign(x)*(.032+.451*u*r),.827+1.246*v+.014*sin(7*pi*u),
        z+inset+.022*sin(u*8*pi+v)*r+.006*sin(v*2*pi)]
    }
    skin(p,linen,24,14,wave)
    curve(p,cord,u=>wave(u,0),14,.008)
    curve(p,cord,u=>wave(u,.265),11,.009)
    const b=wave(.96,.265)
    rod(p,brass,b,[b[0],b[1]-.135,b[2]],.012)
  }
  function paddle(p,a,b) {
    rod(p,cedar,a,b,.037,10)
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const blade=group(p,...b)
    blade.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),dir)
    ball(blade,worn,.19,0,0,.41,.025,.13,12)
    rod(p,cord,a,[a[0]+dir.x*.15,a[1]+dir.y*.15,a[2]+dir.z*.15],.044)
  }

  // The sight line for 06-12 runs through one pane, without a centre mullion.
  const glass=new T.MeshPhysicalMaterial({color:0x89bbce,transparent:true,opacity:.125,side:T.DoubleSide,
    depthWrite:false,roughness:.14,metalness:.16,clearcoat:.58})
  function passenger() {
    const p=group(base,0,0,3.8)
    p.name='离港客船 · 同一扇窗'
    hull(p,7,3.6,1.67,[-1,1],true)
    const roof=canopy(p,0,.47,4.22,2.96,2.21,.52,cover)
    for(const z of [-.6,1.64]) {
      box(p,pitch,0,.367,z,3.4,.734,.087)
      for(let i=0;i<10;i++) {
        const x=(i-4.5)*.33
        box(p,[timber,wet,keel][i%3],x,.365,z,.319,.613,.099)
      }
      for(const y of [.08,.728,2.085,2.18])box(p,y===.728?lacquer:keel,0,y,z,3.52,.104,.137)
      for(const x of [-1.69,-1.18,-.65,.65,1.18,1.69]) {
        box(p,Math.abs(x)>1.6?pole:lacquer,x,1.182,z,.091,2.357,.106)
        if(Math.abs(x)>1.6) {
          box(p,brass,x,.756,z,.101,.033,.132)
          rod(p,timber,[x,2.114,z],[Math.sign(x)*1.972,2.319,z],.045)
        }
      }
      for(const x of [-1.435,-.9175,0,.9175,1.435]) {
        const w=x===0?1.225:.447
        box(p,glass,x,1.401,z,w,1.24,.013)
        for(const d of [-1,1])box(p,lacquer,x+d*(w/2-.013),1.405,z,.027,1.256,.064)
        for(const y of [.792,1.954,2.027])box(p,lacquer,x,y,z,w,.036,.083)
        if(x!==0||z>0) {
          for(const y of [1.044,1.764])box(p,lacquer,x,y,z,w,.026,.058)
          for(const d of [-1,1])box(p,lacquer,x+d*w*.289,1.4,z,.023,1.166,.052)
        }
      }
    }
    for(const z of [-.6,1.64]) {
      box(p,timber,0,2.319,z,3.997,.121,.099)
      box(p,keel,0,2.385,z,3.918,.047,.145)
    }
    for(const x of [-1.696,1.696]) {
      box(p,timber,x,2.19,.5,.139,.16,2.34)
      curtain(p,x,-.6,.058)
      curtain(p,x,1.64,-.023)
      rod(p,iron,[x,2.174,.5],[x,2.724,.5],.014)
      lamp(p,x*.781,2.237,1.204,.72)
      rod(p,cord,[x*.781,2.405,1.204],roof(.5+x*.781/4.22,.75),.013)
    }
    coil(p,3.354,.004,1.585,.11)
    paddle(p,[-3.12,.162,1.742],[-.517,.109,1.745])
    for(const s of [-1,1]) {
      cyl(p,pole,3.399*s,.17,1.562,.068,.081,.34)
      for(let j=0;j<4;j++)hoop(p,cord,3.399*s,.11+.033*j,1.562,.083,.019)
      rod(p,keel,[3.397*s,.32,1.431],[3.397*s,.32,1.693],.035)
    }
  }
  passenger()
  const bench=move(group(base,.05,0,5.17))
  bench.name='周之之 · 舱内最后一条窄凳'
  for(const x of [-.383,.383]) {
    for(const d of [-1,1]) {
      rod(bench,pole,[x,.035,d*.122],[x*.94,.411,d*.087],.033)
      cyl(bench,iron,x,.025,d*.122,.034,.035,.05,8)
    }
    box(bench,keel,x,.168,0,.059,.054,.24)
    box(bench,cedar,x,.389,0,.09,.047,.288)
  }
  box(bench,wet,0,.172,0,.773,.042,.049)
  box(bench,cedar,0,.431,0,1.04,.058,.3)
  for(const d of [-1,1])box(bench,brass,0,.446,d*.151,1.043,.014,.006)
  for(const x of [-.427,.427])for(const z of [-.084,.084])
    cyl(bench,brass,x,.461,z,.012,.012,.003,8)

  // Small shops on the two joined narrow boats. The northern edge is
  // deliberately open, including the sight line across the four metres of water.
  function stall(x,s) {
    const p=group(base,x,0,5.3)
    p.name=s<0?'西舟 · 翻垫试秤':'东舟 · 渡口双面图'
    hull(p,7,2.6,1.6,[s],true)
    for(const d of [-1,1]) {
      const x=d*1.22
      cyl(p,pole,x,1.1,1.19,.047,.064,2.2)
      for(const y of [.075,.739,2.024])cyl(p,iron,x,y,1.19,.069,.069,.041)
      rod(p,timber,[x,2.14,1.29],[x,2.187,-.204],.037)
      rod(p,timber,[x,1.77,1.19],[x,2.143,.667],.04)
      rope(p,[x,2.185,-.177],[x,2.252,1.22],.032,.012)
    }
    box(p,keel,0,2.133,1.203,2.63,.093,.104)
    // Cross rail between the two cantilevers carries the lamp and shingle.
    rod(p,timber,[-1.22,2.16,.588],[1.22,2.16,.588],.033)
    const sunshade=(u,v)=>[(u-.5)*2.89,
      2.204+.091*v-.077*sin(u*pi)+.018*sin(u*12*pi)*v+.034*sin(v*pi)*cos(u*13+s),
      .056+v*1.38]
    const bindings=group(p)
    for(const u of [.074,.518,.924]){
      bend(bindings,hemp,v=>{
        const [X,Y,Z]=sunshade(u,v)
        return [X,Y+.011,Z]
      },9,.014,5)
      if(u!==.518)rod(bindings,bamboo,sunshade(u,0),sunshade(u,1),.027)
    }
    const hem=(u,v)=>{
      const [X,Y,Z]=sunshade(u,1)
      return [X,Y-v*(.123+.061*cos(27*u+s)+.053*sin(16*u)),Z+.035*sin(19*u)*v]
    }
    skin(bindings,s<0?cover:linen,31,3,hem,2.1,.278)
    bend(bindings,hemp,u=>hem(u,1),31,.009,5)
    for(const d of [-1,1]){
      // The after lashings never cross the north-facing working edge.
      bend(bindings,hemp,t=>[1.221*d+.059*cos(tau*3*t),1.898+.094*t,1.19+.059*sin(tau*3*t)],28,.014,5)
      bend(bindings,hemp,t=>[d*(1.221+1.127*t),1.91-1.836*t-.331*sin(pi*t),1.23+.053*t],14,.012,5)
      box(bindings,keel,d*2.351,.041,1.254,.102,.096,.138)
    }
    rigid(bindings)
    const cloth=s<0?cover:linen
    skin(p,cloth,24,5,sunshade,1.92,1)
    skin(p,cloth,32,2,(u,v)=>{
      const [x,y,z]=sunshade(u,0)
      return [x,y-v*(.178+.021*sin(20*pi*u)),z+.026*sin(16*pi*u)*v]
    })
    for(const d of [-1,1]) {
      const z=.679
      for(const side of [-1,1])box(p,pole,d*.88,.385,z+side*.224,.077,.77,.077)
      box(p,keel,d*.88,.188,z,.066,.072,.58)
    }
    box(p,pitch,0,.198,.68,1.85,.062,.065)
    box(p,keel,0,.723,.68,1.998,.126,.557)
    for(let i=0;i<3;i++)box(p,i%2?timber:worn,0,.798,.68+(i-1)*.196,2.096,.072,.19)
    for(const d of [-1,1])box(p,cedar,0,.784,.68+d*.293,2.105,.049,.014)
    rod(p,cord,[-.915,2.16,.611],[-.915,1.903,.611],.01)
    lamp(p,-.915,1.69,.611,.906)
    box(p,timber,.86,1.715,.556,.403,.582,.045)
    face(p,s<0?'试秤':'绘图',.86,1.715,.529,.306,.507)
    label(p,s<0?'试秤':'绘图',.86,1.715,.581,.306,.507)
    for(const dx of [-.13,.13])rod(p,cord,[.86+dx,1.959,.556],[.86+dx,2.164,.556],.01)
    for(let i=0;i<4;i++) {
      const xx=s*(2.116+i*.157)
      cyl(p,iron,xx,.11,1.154,.052,.072,.215)
      hoop(p,cord,xx,.182,1.154,.054,.012,10)
    }
    coil(p,s*2.7,.008,.77)
    paddle(p,[s*3.426,.18,1.224],[s*1.15,.102,1.127])
    return p
  }
  const west=stall(14,-1),east=stall(21,1)
  box(base,keel,17.5,-.016,4.95,.046,.032,1.413)
  for(const s of [-1,1]) {
    box(base,iron,17.5,.005,4.95+s*.598,.347,.014,.1)
    for(const d of [-1,1])cyl(base,brass,17.5+d*.121,.015,4.95+s*.598,.018,.018,.01,8)
  }

  // A removable, bevel-sided shim and pivoted balance. Each pan hangs
  // from the end pin in world gravity, including while the beam rocks.
  const balance=group(west,0,.835,.631)
  box(balance,keel,0,.034,0,.688,.068,.369)
  box(balance,brass,0,.067,0,.6,.018,.34)
  cyl(balance,iron,0,.136,0,.069,.109,.121)
  cyl(balance,brass,0,.374,.047,.037,.045,.395)
  for(const y of [.215,.41,.482])cyl(balance,iron,0,y,.047,.046,.046,.023)
  // Ø60 axle and Ø67 end fit the 74 mm bore of the removable shim.
  rod(balance,brass,[0,.533,-.143],[0,.533,.098],.03)
  const beam=move(group(balance,0,.533,0))
  box(beam,brass,0,0,0,1.063,.037,.043)
  box(beam,keel,0,0,-.025,.951,.013,.008)
  rod(beam,brass,[0,.025,0],[0,.165,0],.011)
  ball(beam,vermilion,0,.174,0,.021,.026,.021)
  const shim=move(group(balance,0,.533,-.106))
  shim.name='试秤 · 可翻垫片'
  ring(shim,brass,0,0,0,.051,.014,16)
  box(shim,vermilion,0,.057,0,.042,.025,.023)
  rod(balance,iron,[0,.533,-.164],[0,.533,-.139],.0335,18)
  box(balance,brass,0,.533,-.166,.051,.009,.008)
  // Contrasting faces on the removable shim, marked with a small red tab.
  ring(shim,iron,0,0,.013,.053,.011,24)
  for(let i=0;i<8;i++){
    const a=i*tau/8
    ball(shim,brass,.053*cos(a),.053*sin(a),-.014,.0045,.0045,.0028,6)
  }
  const panAlloy=mat(0xad7541,.47,.67,'bronze')
  for(let i=-18;i<=18;i++){
    const h=i%3===0?.018:.01
    box(beam,brass,i*.024,-.004,-.03,.002,h,.004)
  }
  for(const d of [-1,1]) {
    ring(balance,brass,0,.393+d*.029,.047,.043,.005,18).rotation.x=half
    box(balance,iron,0,.075,d*.134,.536,.003,.004)
    for(const j of [-1,1])cyl(balance,brass,j*.266,.078,d*.136,.015,.015,.009)
  }
  const pans=[-1,1].map(s=>{
    const p=move(group(balance,s*.483,.533,0))
    ring(p,brass,0,0,0,.024,.006,12)
    for(let i=0;i<3;i++)rod(p,iron,[0,-.01,0],[.166*cos(i*tau/3),-.31,.166*sin(i*tau/3)],.005,6)
    skin(p,panAlloy,36,5,(u,v)=>{
      const r=.005+.168*v
      return [r*cos(tau*u),-.363+.052*v*v*v,r*sin(tau*u)]
    },2,1)
    cyl(p,panAlloy,0,-.365,0,.093,.071,.009,20)
    for(let i=0;i<3;i++){
      const a=i*tau/3
      ball(p,iron,.166*cos(a),-.309,.166*sin(a),.009,.012,.009,8)
    }
    hoop(p,brass,0,-.303,0,.177,.008)
    return p
  })
  for(let j=0;j<4;j++) {
    const x=.712+j*.073
    cyl(balance,iron,x,.046,0,.027,.036,.088)
    cyl(balance,brass,x,.095,0,.018,.018,.015)
  }
  // Turning the same leaf exposes the other bank approach. Both routes
  // converge on the ferry. The path does not go through a solid wall.
  const mapDesk=group(east,0,.835,.659)
  const chart=move(group(mapDesk,0,.003,0))
  function fold(x,z){
    const ridge=1-Math.min(1,Math.abs(x)*49)
    return .0024*ridge+.0021*Math.pow(Math.abs(x)/.356,6)+.0018*Math.cos(27*z+7*x)
  }
  // Ink on both sides of the same folded sheet, with the old table,
  // dream stall and the two gangways in the exact order of the walk.
  function drawMap(back) {
    const page=document.createElement('canvas'),c=page.getContext('2d',{willReadFrequently:true})
    page.width=1408;page.height=848
    c.fillStyle='#f4d499';c.fillRect(0,0,1408,848)
    const dark='#462c1c',blue='#5d7369',red='#9d3120'
    c.lineWidth=4;c.strokeStyle=dark
    c.strokeRect(28,30,1352,788);c.lineWidth=2;c.strokeRect(38,40,1332,768)
    function stroke(points,color,w) {
      c.beginPath();c.lineWidth=w;c.strokeStyle=color
      points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
      c.stroke()
    }
    function text(s,x,y,px,color=dark) {
      c.font='700 '+px+'px "Noto Serif CJK SC",serif'
      c.fillStyle=color;c.textAlign='center';c.fillText(s,x,y)
    }
    const title=back?'渡口图  乙':'渡口图  甲'
    text(title,696,134,72)
    stroke([[83,108],[464,108]],dark,3);stroke([[927,108],[1314,108]],dark,3)
    for(let j=0;j<5;j++){
      const x=176+j*261
      text(['渡口','旧饭桌','修梦','秤铺','当铺'][j],x,235,48)
      c.fillStyle=dark;c.fillRect(x-69,291,138,46)
      stroke([[x-106,280],[x-65,280],[x-49,253],[x+49,253],[x+65,280],[x+106,280]],dark,12)
      for(let i=-2;i<=2;i++) {
        c.fillStyle='#ebc889';c.fillRect(x-9+i*25,296,18,32)
      }
    }
    c.fillStyle='#b6be9e';c.fillRect(51,481,1306,321)
    stroke([[53,475],[1357,475]],blue,8)
    let n=17
    const rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
    for(let j=0;j<173;j++) {
      const x=85+1227*rand(),y=493+288*rand()
      stroke([[x-15,y],[x-4,y-3],[x+8,y-1],[x+26,y-3]],blue,1.7)
    }
    for(const x of [176,698,959]) {
      c.fillStyle='#f4d499';c.fillRect(x-28,465,56,207)
      for(const d of [-1,1])stroke([[x+d*27,468],[x+d*27,674]],dark,4)
      for(let i=0;i<9;i++)stroke([[x-27,479+i*21],[x+27,479+i*21]],dark,2)
      c.fillStyle=dark;c.fillRect(x-124,657,248,13)
      stroke([[x-122,669],[x-95,701],[x+95,701],[x+122,669]],dark,15)
      text(x===176?'客船':x===698?'试秤':'绘图',x,769,43)
    }
    const px=back?959:698
    stroke([[857,661],[px,661],[px,410],[176,410],[176,350]],red,13)
    stroke([[151,379],[176,347],[201,379]],red,11)
    c.strokeStyle=red;c.lineWidth=8;c.strokeRect(1196,631,105,112)
    text('林序',1248,698,43,red)
    // Edge handling, water rings and the lighter crushed fibres on the fold.
    const a=c.createLinearGradient(0,0,1408,0)
    for(const [v,t] of [[0,.36],[.048,0],[.48,.02],[.496,.08],[.5,.25],[.504,.03],[.534,0],[.97,.02],[1,.27]])a.addColorStop(v,'rgba(88,41,14,'+t+')')
    c.fillStyle=a;c.fillRect(0,0,1408,848)
    for(let j=0;j<13500;j++){
      const x=1408*rand(),y=848*rand()
      c.fillStyle=j%2?'rgba(116,69,31,.116)':'rgba(255,250,210,.211)'
      c.fillRect(x,y,1+rand()*9,.5+rand()*2)
    }
    for(let j=0;j<3;j++){
      c.strokeStyle='rgba(120,62,25,.081)';c.lineWidth=4-j;c.beginPath()
      c.arc(1074+j,97,79+j,1.18,4.73);c.stroke()
    }
    stroke([[701,0],[701,848]],'rgba(255,243,225,.56)',3)
    c.fillStyle='rgba(128,41,9,.09)';c.fillRect(0,417,1408,4)
    const map=new T.CanvasTexture(page)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const m=paper.clone()
    m.map=map;m.color.setRGB(1,1,1)
    const sheet=new T.PlaneGeometry(.712,.431,38,16),pos=sheet.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getY(i)
      pos.setZ(i,(back?-1:1)*fold(-x,back?-z:z)+.00048)
    }
    sheet.computeVertexNormals()
    const inks=new T.Mesh(sheet,m)
    inks.rotation.set(back?half:-half,pi,0,'YXZ')
    chart.add(inks)
  }
  drawMap(false);drawMap(true)
  chart.name='绘图 · 双面渡口图'
  // Sample both actual skins after their local UV-facing transforms.
  // The lowest point moves across the folded paper as the sheet turns.
  const profile=[],vertex=new T.Vector3()
  for(const skin of chart.children){
    skin.updateMatrix()
    const pos=skin.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      vertex.fromBufferAttribute(pos,i).applyMatrix4(skin.matrix)
      profile.push(vertex.y,vertex.z)
    }
  }
  function turnChart(angle){
    if(chart.userData.angle===angle)return
    const c=cos(angle),s=sin(angle)
    let low=Infinity
    for(let i=0;i<profile.length;i+=2)low=Math.min(low,c*profile[i]-s*profile[i+1])
    chart.rotation.x=angle
    chart.position.y=(.798+.072/2)-mapDesk.position.y-low
    chart.userData.angle=angle
  }
  for(let j=0;j<3;j++) {
    const x=-.479-j*.079
    rod(mapDesk,paper,[x,.039,-.206],[x,.039,.206],.039,16)
    rod(mapDesk,vermilion,[x,.039,-.018],[x,.039,.018],.04,16)
  }
  ball(mapDesk,ink,.635,.025,.038,.133,.028,.098)
  cyl(mapDesk,lacquer,.861,.108,.125,.063,.053,.206)
  for(let j=0;j<5;j++)rod(mapDesk,j%2?cedar:keel,[.862,.133,.124],[.861+.034*(j-2),.327+.081*sin(j),.128+.074*cos(j)],.009)
  rod(mapDesk,timber,[.412,.014,-.181],[.476,.014,.147],.012)
  rod(mapDesk,ink,[.412,.014,-.181],[.404,.014,-.228],.007)
  // Match the pawn and ferry trays. Keep the trial weight separate
  // from the fee. A tray stops showing a payment when its owner leaves.
  const coinMat=mat('#efb551',.24,.68,'bronze')
  const shape=new T.Shape(),cut=new T.Path()
  shape.absarc(0,0,.035,0,tau,false)
  cut.moveTo(-.009,.009);cut.lineTo(.009,.009);cut.lineTo(.009,-.009);cut.lineTo(-.009,-.009);cut.closePath()
  shape.holes.push(cut)
  const blank=new T.ExtrudeGeometry(shape,{depth:.004,curveSegments:8,bevelSegments:1,bevelThickness:.0008,bevelSize:.0007})
  function fee(p,x,z) {
    const cash=move(new T.InstancedMesh(blank,coinMat,10))
    p.add(cash)
    cash.position.set(x,.001,z)
    const m=new T.Matrix4()
    for(let j=0;j<10;j++) {
      m.makeRotationFromEuler(new T.Euler(-half,0,j*.643))
      m.setPosition(.083*(j%5),0,.083*(j>=5?1:0))
      cash.setMatrixAt(j,m)
    }
    return cash
  }
  const wages=fee(balance,-.925,-.201),sales=fee(mapDesk,.558,-.224)

  // Three independently descending shutters on the ferry. The raised
  // slats roll into a chest, and each plank emerges below the spindle.
  function bridge(x,width,length) {
    const p=group(base,x,0,0),n=Math.round(length/.19)
    for(let j=0;j<n;j++) {
      const z=length*(j+.5)/n
      box(p,deck[(j*3+2)%7],0,-.039,z,width,.078,length/n-.009)
      for(const s of [-1,1])cyl(p,iron,s*(width/2-.137),.001,z,.012,.012,.004,6)
    }
    for(const d of [-1,1]) {
      const off=d*(width/2-.112)
      box(p,keel,off,-.157,length/2,.169,.191,length)
      for(const z of [.32,length-.344]) {
        const x=d*(width/2+.116)
        cyl(p,pole,x,-.74,z,.091,.113,2.442,10)
        for(let j=0;j<4;j++)hoop(p,cord,x,.171+.034*j,z,.098,.018,12)
        cyl(p,iron,x,.486,z,.096,.096,.046)
        rod(p,pole,[x,-.33,z],[off,-.133,z],.064)
      }
      if(length>2)rope(p,[d*(width/2+.116),.266,.32],[d*(width/2+.116),.266,length-.344],.147,.028)
    }
    return p
  }
  for(const x of [14,21])bridge(x,1.8,4)
  const gates=[-2.5,0,2.5].map((x,i)=>{
    const p=bridge(x,1.3,2)
    for(const s of [-1,1]) {
      const edge=s*.758
      box(p,pole,edge,.455,1,.173,4.41,.191)
      for(const z of [.937,1.063])box(p,brass,s*.677,1.146,z,.071,2.277,.025)
      for(const y of [.091,2.239,2.611])box(p,iron,edge,y,1,.2,.084,.23)
      // Knees flank the descending leaf, leaving the whole throat clear
      // through 2.10 m. A brace in the centre would foul a moving shutter.
      for(const z of [.88,1.12])rod(p,timber,[edge,2.109,z],[s*.426,2.315,z],.052)
    }
    box(p,pitch,0,2.471,1,1.793,.416,.433)
    for(const z of [.754,1.246]) {
      box(p,timber,0,2.481,z,1.779,.297,.058)
      for(const y of [2.32,2.624])box(p,cedar,0,y,z,1.889,.035,.077)
    }
    for(const d of [-1,1])box(p,keel,0,2.711,1+d*.193,2.01,.062,.426).rotation.x=d*.246
    box(p,wet,0,2.781,1,2.102,.063,.086)
    const mark=['壹','贰','叁'][i]
    face(p,mark,0,2.474,.716,.302,.257)
    label(p,mark,0,2.474,1.284,.302,.257)
    const slats=move(new T.InstancedMesh(new T.BoxGeometry(),timber,14))
    p.add(slats)
    slats.frustumCulled=false
    const lower=move(box(p,iron,0,2.276,1,1.331,.091,.097))
    const matrix=new T.Matrix4()
    return q=>{
      const depth=2.23*q
      lower.position.y=2.276-depth
      slats.count=Math.ceil(14*q)
      const step=2.23/14
      for(let j=0;j<slats.count;j++) {
        const h=Math.min(step,depth-j*step)
        matrix.makeScale(1.335,Math.max(.0001,h-.005),.077).setPosition(0,lower.position.y+.041+j*step+h/2,1)
        slats.setMatrixAt(j,matrix)
      }
      slats.instanceMatrix.needsUpdate=true
      slats.computeBoundingSphere()
    }
  })

  // Lower scale is at the water, the upper brass pointer mirrors that
  // level above the kerb so it stays readable from the stalls.
  const gauge=group(base,4.5,0,.25)
  gauge.name='水尺 · 开市 −1.25 至闭市 −0.36'
  const signal=lit(0xff572b,2)
  box(gauge,pole,0,-.206,.041,.281,3.016,.197)
  for(const d of [-1,1]) {
    const z=.041+d*.104
    for(const yy of [0,1.552]) {
      box(gauge,keel,0,-.839+yy,z,.453,1.098,.074)
      for(let j=0;j<=18;j++) {
        const l=j%3===0?.167:.081
        box(gauge,chalk,d*(.186-l/2),-1.25+j*.05+yy,z+d*.041,l,.011,.011)
      }
      for(const [height,mark] of [[-1.122,'一'],[-.856,'二'],[-.59,'三'],[-.36,'闭市']]) {
        const end=height===-.36
        box(gauge,end?signal:brass,0,height+yy,z+d*.045,.51,end?.023:.015,.021)
        const w=end?.322:.14,h=end?.13:.1,y=height+yy+(end?.074:.061)
        if(d>0)label(gauge,mark,-.078,y,z+d*.067,w,h)
        else face(gauge,mark,.078,y,z+d*.067,w,h)
      }
    }
    box(gauge,iron,d*.23,.734,z,.025,1.105,.05)
  }
  box(gauge,pitch,0,1.322,.041,.542,.062,.428)
  box(gauge,keel,0,1.374,.041,.465,.045,.332)
  // A seated signal lamp has no hanging tassel or post inside the shade.
  lamp(gauge,0,1.603,.041,.846,true,false)
  for(const d of [-1,1])for(const side of [-1,1])
    box(gauge,keel,d*.195,1.609,.041+side*.131,.027,.424,.027)
  for(const y of [1.399,1.813])cyl(gauge,brass,0,y,.041,.081,.081,.019,12)
  box(gauge,keel,0,1.846,.041,.573,.05,.453)
  const pointer=move(group(gauge))
  box(pointer,brass,0,0,-.131,.481,.034,.019)
  box(pointer,bead,0,0,-.147,.265,.012,.007)
  box(pointer,brass,0,-1.552,.214,.488,.03,.021)
  rod(pointer,brass,[.245,0,-.131],[.245,-1.552,.214],.013)
  ball(pointer,vermilion,.246,-1.552,.214,.061,.043,.061,10)

  // Floating receiving cradle with an independent fixed grating and
  // wet ladder. Do not include the moving load in the walking surface.
  const hoist=group(base,18.7,0,0)
  hoist.name='秤铺水斗 · 短梯、双链和手摇绞盘'
  for(const s of [-1,1]) {
    const x=.765*s
    box(hoist,pitch,x,-.106,.57,.103,.212,1.14)
    cyl(hoist,pole,x,-.389,.942,.083,.107,2.98)
    for(const y of [.104,.914])cyl(hoist,iron,x,y,.942,.096,.096,.056)
    rod(hoist,keel,[x,-.13,.866],[x,1.672,1.829],.073,10)
    rod(hoist,keel,[x,.019,.179],[x,1.68,1.831],.065,10)
    rod(hoist,iron,[x,.693,.232],[x,1.254,1.625],.027)
    box(hoist,pole,.524*s,.459,.524,.084,.919,.127)
    box(hoist,iron,.524*s,.841,.524,.101,.142,.183)
    rod(hoist,pole,[.524*s,.118,.911],[.524*s,.795,.532],.046)
    rod(hoist,brass,[.524*s,.772,.793],[.524*s,.939,.793],.015)
  }
  for(let j=0;j<19;j++)box(hoist,iron,(j-9)*.079,-.033,.556,.041,.062,1.112)
  for(const z of [.042,.561,1.057])box(hoist,keel,0,-.124,z,1.692,.128,.078)
  for(const x of [-1.282,-.862])rod(hoist,iron,[x,.228,.758],[x,-1.496,.819],.026)
  for(let j=0;j<6;j++)rod(hoist,brass,[-1.317,-j*.251,.769+j*.009],[-.833,-j*.251,.769+j*.009],.021)
  for(const z of [.651,.837])box(hoist,iron,-1.013,-.021,z,.603,.037,.064)
  rod(hoist,iron,[-.942,1.685,1.831],[.942,1.685,1.831],.074,12)
  rod(hoist,timber,[-.728,.841,.524],[.728,.841,.524],.107,16)
  for(const s of [-1,1]) {
    const x=.521*s
    rod(hoist,iron,[x-.063,1.685,1.831],[x+.063,1.685,1.831],.145,18)
    for(const d of [-1,1]) {
      const edge=x+d*.049
      ring(hoist,brass,edge,1.685,1.831,.136,.021,18).rotation.y=half
      ring(hoist,iron,(.279+d*.031)*s,.841,.524,.132,.027,16).rotation.y=half
    }
    rod(hoist,iron,[x,.916,.411],[x,1.812,1.754],.021)
  }
  rod(hoist,brass,[0,.841,.114],[0,.841,.478],.046)
  const crank=move(group(hoist,0,.841,.211))
  k.crank=crank
  ring(crank,iron,0,0,0,.225,.024,24)
  for(let i=0;i<3;i++)rod(crank,brass,[0,0,0],[.222*sin(tau*i/3),.222*cos(tau*i/3),0],.016)
  rod(crank,pole,[0,.218,-.016],[0,.218,-.133],.034)
  ball(crank,brass,0,.218,-.131,.038,.038,.038,8)
  // The links are not stretched. A full link goes over each sheave
  // as a matching portion of chain winds onto the drum.
  const links=move(new T.InstancedMesh(new T.TorusGeometry(1,.263,5,10),iron,116))
  links.frustumCulled=false
  hoist.add(links)
  const cradle=move(group(hoist,0,0,1.963))
  box(cradle,wet,0,-.052,0,1.211,.105,.826)
  for(const d of [-1,1]) {
    box(cradle,keel,0,.117,d*.398,1.24,.254,.054)
    box(cradle,cedar,0,.251,d*.398,1.254,.041,.067)
    box(cradle,timber,d*.58,.119,0,.067,.241,.77)
    rod(cradle,pitch,[d*.401,-.133,-.449],[d*.401,-.133,.449],.147,12)
    for(const s of [-1,1]) {
      rod(cradle,brass,[d*.521,.501,0],[d*.521,.14,s*.394],.015,6)
      box(cradle,iron,d*.521,.102,s*.429,.053,.251,.014)
    }
  }
  // The throat of the flume runs above the shaft and below the top
  // sheaves. A hinged tray rises inside the cradle and empties in three rows.
  const fruit=[],fruitWood=[0xc57729,0x988d46,0x9c4a23].map(v=>mat(v,.71))
  const tray=move(group(hoist,0,0,1.963))
  box(tray,cedar,0,.014,0,.54,.028,.58)
  for(const d of [-1,1])box(tray,iron,d*.247,.063,0,.021,.104,.58)
  for(let j=0;j<9;j++)fruit.push(move(ball(hoist,fruitWood[j%3],0,0,0,.066,.069,.066,10)))
  const lip=[[0,1.342,1.59],[0,1.233,.54],[.215,1.195,.334],[.468,1.158,.222]]
  for(let i=1;i<lip.length;i++){
    const [x,y,z]=lip[i-1],[X,Y,Z]=lip[i],a=group(hoist,(x+X)/2,(y+Y)/2,(z+Z)/2)
    const L=Math.hypot(x-X,y-Y,z-Z)
    a.rotation.order='YXZ';a.rotation.y=Math.atan2(x-X,z-Z);a.rotation.x=-Math.asin((y-Y)/L)
    box(a,wet,0,-.018,0,.496,.036,L+.042)
    for(const d of [-1,1])box(a,brass,d*.244,.042,0,.018,.088,L+.014)
  }
  for(const d of [-1,1])rod(hoist,iron,[d*.52,.84,.524],[d*.21,1.29,1.35],.017)
  const axis=new T.Matrix4()
  function updateLift(y) {
    if(y===cradle.position.y&&links.count<116)return
    cradle.position.y=y
    crank.rotation.z=-y*9.346
    let j=0
    for(const s of [-1,1]) {
      for(let i=0;y+.5+.058*i<1.69;i++) {
        axis.makeRotationY((i%2)*half+.09).scale(linkScale).setPosition(s*.521,y+.501+.058*i,1.963)
        links.setMatrixAt(j++,axis)
      }
    }
    links.count=j
    links.instanceMatrix.needsUpdate=true
    links.computeBoundingSphere()
  }
  const linkScale=new T.Vector3(.024,.036,.027)

  // Lower-detail skiffs along the opposite embankment form the
  // secondary silhouettes of the ferry shot. Keep the central span open.
  const cabinPaper=mat(0xc48c58,.88,0,'paper').clone();
  cabinPaper.emissive.set(0xf19952);cabinPaper.emissiveMap=cabinPaper.map;
  function skiff(roof) {
    const p=new T.Group()
    hull(p,5.69,1.92,1.036,[-1,1],false)
    const cargo=roof===keel
    canopy(p,cargo?-.084:.196,0,cargo?4.05:3.553,2.075,1.672,cargo?.284:.477,roof,false)
    if(cargo){
      // The freight carrier has an open after bay and two covered loads.
      // A windbreak rolls down over the other end in place of paper lights.
      for(const x of [-.824,.414]){
        const h=x<0?.83:.65
        box(p,timber,x,h*.5,0,1.137,h,1.31)
        for(const d of [-1,1]){
          box(p,keel,x,.4*h,d*.654,1.161,.071,.036)
          box(p,keel,x+d*.439,.5*h,0,.089,h+.079,1.364)
        }
      }
      skin(p,ash,13,8,(u,v)=>[.89-1.421*u,1.681-v*(.683+.044*sin(13*u)),.837+.063*sin(17*u+1.39*v)*v])
      box(p,bamboo,.178,1.003,.841,1.491,.064,.068)
    }
    for(const s of [-1,1]) {
      box(p,pitch,.1,1.768,s*.815,3.227,.133,.107)
      box(p,keel,.324,.309,s*.815,2.491,.62,.077)
      box(p,timber,.324,1.671,s*.815,2.54,.096,.088)
      box(p,lacquer,.324,.625,s*.815,2.59,.082,.09)
      if(!cargo){
        box(p,cabinPaper,.324,1.148,s*.794,2.42,1.021,.036)
        for(const y of [.775,1.094,1.476])box(p,pitch,.325,y,s*.824,2.43,.026,.026)
        for(let i=0;i<10;i++)box(p,keel,-.812+.249*i,1.139,s*.826,.016,.993,.02)
      }
      for(const x of [-1.434,1.646]){
        bend(p,cord,t=>[x+.068*cos(6*pi*t),.373+.095*t,s*.862+.068*sin(6*pi*t)],25,.019,5)
        rod(p,pitch,[x-.06,.12,s*.864],[x+.16,.34,s*.867],.039)
      }
      bend(p,cord,t=>[-1.454-1.326*t,1.697-1.478*t-.264*t*(1-t),s*(.873-.011*t)],8,.013,5)
      bend(p,cord,t=>[1.63+1.22*t,1.706-1.499*t-.392*t*(1-t),s*(.874-.014*t)],8,.014,5)
      rod(p,timber,[-2.88,.148,s*.957],[2.88,.148,s*.957],.056)
      for(let j=0;j<10;j++)box(p,keel,-2.66+.583*j,.094,s*.931,.075,.201,.054)
      for(let j=0;j<=5;j+=cargo?5:1)box(p,j%5?lacquer:pole,-.924+j*.498,1.123,s*.849,.073,1.113,.081)
      rod(p,pole,[-1.457,.003,s*.866],[-1.457,1.821,s*.866],.043)
      rod(p,pole,[1.638,.003,s*.866],[1.638,1.821,s*.866],.043)
    }
    for(const d of [-1,1]) {
      box(p,timber,1.638,.317,d*.39,.098,.634,.81)
      box(p,pole,1.637,1.177,d*.64,.097,1.148,.096)
      box(p,cedar,1.637,1.598,d*.382,.096,.083,.775)
      box(p,cedar,1.637,.76,d*.382,.096,.066,.775)
      box(p,cargo?cover:cabinPaper,1.619,1.124,d*.394,.045,.986,.77)
      box(p,keel,1.696,1.175,d*.28,.067,.866,.034)
      box(p,lacquer,1.686,1.432,d*.392,.041,.036,.769)
      rod(p,keel,[-1.457,1.283,d*.866],[-1.074,1.721,d*.866],.038)
    }
    paddle(p,[-1.764,1.165,-.511],[-3.584,-.45,-1.616])
    rod(p,cord,[-1.457,1.728,-.866],[-1.457,1.411,-.866],.011)
    lamp(p,-1.457,1.217,-.866,.828,false)
    if(roof===cover){
      // Sweep through the starboard rowlock. Blade reaches below the waterline.
      rod(p,iron,[2.017,.102,-.922],[2.017,.496,-.922],.036)
      ring(p,brass,2.017,.496,-.922,.091,.023,12).rotation.y=1.32
      paddle(p,[1.39,.826,-.604],[4.059,-.596,-1.956])
      coil(p,2.271,.032,.351,.262)
      cyl(p,pole,3.476,.512,0,.051,.061,.412,7)
      rod(p,pitch,[3.476,.629,-.157],[3.476,.629,.157],.031)
      bend(p,hemp,t=>[3.476-.822*t,.634-.177*t-.149*sin(t*pi),.117+.367*t],7,.019)
      for(const d of [-1,1]){
        bend(p,hemp,t=>[3.455-1.827*t,.615+.337*t-.276*sin(pi*t),d*(.116+.727*t)],9,.013,5)
        box(p,keel,.285,.831,d*.853,2.482,.047,.036)
        box(p,cedar,.285,1.478,d*.853,2.482,.038,.03)
      }
      rope(p,[1.13,.227,-.877],[2.019,.473,-.888],.093,.016,7)
      for(let d of [-1,1])rod(p,pole,[2.504,.041,d*.463],[2.651,.446,d*.51],.036)
      box(p,worn,2.655,.457,0,.178,.067,1.198)
    }
    rigid(p,true)
    return p
  }
  // A squat vented lamp stands on the thwart. Its flame is visible
  // through the chimney and the bail folds away from the oars.
  function hurricane(p){
    const f=group(p,-1.62,.56,-.714)
    const lens=glass.clone()
    lens.color.set(0xffd598);lens.opacity=.24;lens.roughness=.17
    lens.emissive.set(0xff892b);lens.emissiveIntensity=.35
    const profile=[.064,.086,.091,.087,.079,.073,.069]
    skin(f,lens,18,6,(u,v)=>{
      const r=profile[Math.round(v*6)]
      return [r*cos(tau*u),v*.233-.11,r*sin(tau*u)]
    })
    cyl(f,iron,0,-.226,0,.109,.121,.052,16)
    cyl(f,brass,0,-.157,0,.077,.108,.092,16)
    cyl(f,pitch,0,-.114,0,.095,.089,.018,16)
    cyl(f,brass,0,-.092,0,.04,.052,.031,12)
    cyl(f,iron,0,.137,0,.071,.098,.046,16)
    cyl(f,brass,0,.166,0,.042,.067,.026)
    cyl(f,iron,0,.19,0,.055,.045,.024)
    for(const h of [-.209,-.118,.12])hoop(f,brass,0,h,0,h<-.2?.108:.096,.006,16)
    for(const s of [-1,1]){
      bend(f,iron,u=>[.015*sin(u*pi),-.177+.326*u,s*(.082+.032*sin(pi*u))],9,.009)
      bend(f,brass,t=>[.053+.044*sin(pi*t),-.117+.244*t,s*.077*cos(pi*t)],9,.004,5)
    }
    bend(f,iron,u=>[-.071*sin(u*pi),.116+.201*sin(pi*u),.109*cos(pi*u)],17,.006)
    ball(f,fire,0,-.016,0,.041,.076,.04,14)
    ball(f,bead,.005,-.039,0,.038,.042,.034,10)
    const haze=glow(f,.035,0,0,1.13,'#ff9c4a',.43)
    haze.material.toneMapped=false
    spills.push(haze.material)
  }
  // The woven hood is stretched over split bamboo, with the port panel
  // rolled up around a pole and tied off. Its front lip is free of the ribs.
  function hood(p){
    const at=(u,v)=>{
      const q=2*v-1,slack=sin(u*8*pi)**2
      return [2.682-3.212*u+.02*sin(v*19)*u,
        1.514+.457*(1-q*q)-.028*slack+.015*sin(33*v+5*u)-.032*v,1.078*q]
    }
    skin(p,ash,32,22,at,2.02,1.32)
    for(let i=0;i<=8;i++){
      const u=i/8
      bend(p,i===8?bamboo:pitch,v=>{
        const [x,y,z]=at(u,v)
        return [x,y-.041,z]
      },20,i===8?.047:.034)
      if(i%2===0)bend(p,hemp,v=>at(u,v),18,.016)
    }
    for(const j of [0,.12,.84,1]) {
      bend(p,keel,u=>{
        const [x,y,z]=at(u,j)
        return [x,y-.047,z]
      },18,.039)
    }
    const lip=(u,v)=>{
      const [x,y,z]=at(1,u),fold=.5+.5*sin(43*u+.79*sin(18*u))
      return [x-v*(.088+.042*fold),y-v*(.057+.081*fold+.04*sin(13*u)),z+.029*sin(8*u)*v]
    }
    skin(p,cover,50,3,lip,1.8,.15)
    bend(p,hemp,u=>lip(u,1),46,.011,5)
    for(const u of [.087,.311,.726,.908]){
      bend(p,hemp,t=>{
        const [x,y,z]=at(1,u)
        return [x-.087*cos(tau*t),y-.036+.082*sin(tau*t),z+.013*t]
      },13,.009)
    }
    const roll=(u,a,r)=>[-.59+3.27*u,1.475-.076*sin(pi*u)+r*cos(a),.926+r*sin(a)]
    skin(p,linen,32,18,(u,v)=>roll(u,tau*v,.122+.011*sin(19*u+v*4)+.009*cos(31*v)),2.1,.46)
    rod(p,bamboo,[-.684,1.476,.926],[2.749,1.476,.926],.053)
    for(let j=0;j<4;j++){
      const u=.053+j*.289
      bend(p,hemp,t=>roll(u+.013*t,tau*2*t,.133),30,.012)
      rod(p,hemp,roll(u,.07,.128),[3.27*u-.59,1.69,.915],.012,6)
    }
    for(const u of [0,1])bend(p,cover,t=>roll(u,4*pi*t,.047+.071*t),38,.021)
    bend(p,hemp,u=>[-.439+.088*sin(u*4),1.529-.343*u,.842+.063*u],9,.011)
  }
  function foredeck(p){
    // The stem extends past the rising strakes. Its line leads through
    // the bow eye to the bitt and lies in loose turns on the wet deck.
    rod(p,keel,[-4.247,.458,0],[-4.412,.884,0],.071,9)
    rod(p,worn,[-4.336,.72,-.154],[-4.336,.72,.154],.039)
    for(const d of [-1,1]){
      rod(p,soaked,[-4.377,.608,d*.042],[-3.58,.191,d*.423],.043,8)
      rod(p,bamboo,[-3.218,.331,d*.904],[3.002,.331,d*.904],.022,8)
      for(let j=0;j<10;j++){
        const x=-3.057+j*.632+.088*sin(8*j+d)
        rod(p,j%3?soaked:worn,[x,.341,d*.906],[x+.1+.222*(1+cos(j*7)),.341,d*.906],.011,5)
      }
      bend(p,hemp,u=>[-4.355+1.233*u,.723-.336*u-.163*sin(u*pi),d*(.122+.091*sin(5*u))],12,.017)
    }
    bend(p,hemp,t=>[-3.12+.092*cos(tau*5*t),.202+.171*t,.092*sin(tau*5*t)],76,.017)
    bend(p,hemp,t=>{
      const a=t*13*pi,r=.119+t*.207+.031*sin(a*3.1)
      return [-2.421+r*cos(a)+.032*sin(a*2),.031+.024*(1+cos(a*2.37))+.094*t,.217+r*.87*sin(a)+.022*cos(a*.3)]
    },142,.022)
    bend(p,hemp,t=>[-2.75-.37*t,.144+.177*t-.051*sin(t*pi),.217-.127*t],9,.022)
    bend(p,hemp,t=>[-2.31+.081*sin(9*t),.038-.013*sin(t*pi),.217-.554*t],14,.02)
    for(let j=0;j<4;j++){
      const x=-2.91+.351*j
      box(p,soaked,x,.012,-.441,.312,.022,.47)
      for(const d of [-1,1])cyl(p,iron,x,.028,-.441+d*.175,.018,.018,.012,7)
    }
    bend(p,hemp,t=>[-2.84+.67*t,.035+.17*sin(pi*t),.236+.077*sin(t*tau)],12,.016)
    hurricane(p)
  }
  // View from below a low bamboo awning. This tender floats with the tide,
  // apart from the walkable ferries. The forward thwart carries both oars.
  function tender(){
    const p=new T.Group()
    hull(p,6.58,2.01,1.04,[-1,1],true)
    hood(p)
    const edge=[-.53,.48,1.56,2.67]
    for(const d of [-1,1]){
      for(const x of edge){
        const toe=d*.937,crown=d*.981
        rod(p,bamboo,[x-.024,.04,toe],[x,1.558,crown],.044,10)
        for(let i=0;i<4;i++){
          const y=.286+i*.309+.047*sin(x+i)
          rod(p,keel,[x-.024+.016*y,y,toe+.029*y*d],[x-.024+.016*y,y+.024,toe+.029*y*d],.048,7)
        }
        bend(p,hemp,t=>[x+.049*cos(tau*4*t),1.397+.093*t,crown+.049*sin(tau*4*t)],40,.012,5)
        rod(p,keel,[x,.161,d*.936],[x+.27,.011,d*.79],.028)
      }
      for(const y of [.114,.3])rod(p,wet,[-3.32,y,d*.937],[3.32,y,d*.937],.057,12)
      skin(p,pitch,10,3,(u,v)=>[(u-.5)*6.53,v*.298,d*.955])
      for(let j=0;j<=11;j++){
        const x=j*.553-3.024
        box(p,keel,x,.135,d*.887,.083,.298,.06)
        ball(p,iron,x,.21,d*.848,.014,.012,.011,7)
      }
      const tie=t=>[-.53-2.29*t,1.4-1.12*t-.468*t*(1-t),d*(.97-.036*t)]
      bend(p,hemp,tie,16,.016)
      for(const t of [.07,.91])rod(p,soaked,tie(t),tie(t+.038),.024)
      rod(p,wet,[-3.34,.052,d*.763],[-3.04,.291,d*.577],.052,12)
      for(const g of [-1,1])rod(p,pitch,[-3.77,.411,d*.542],[-2.91,.347,d*.83+g*.04],.035)
    }
    for(const x of [-1.62,1.55,2.47])box(p,keel,x,.277,0,.31,.061,1.862)
    paddle(p,[-.48,.393,.682],[-3.626,.411,.548])
    paddle(p,[.342,.375,-.466],[-3.635,.427,-.549])
    rod(p,iron,[-3.12,0,0],[-3.12,.536,0],.083)
    rod(p,iron,[-3.12,.433,-.192],[-3.12,.433,.192],.046)
    foredeck(p)
    rigid(p)
    return p
  }
  const boatTypes=[skiff(cover),skiff(keel)]

  const floaters=[
    // Leave clear water between the angled stern and the submerged steps
    // at x=2.604 even at the bottom of the roll on the opening tide.
    [-22,5.3,.12,1],[-6.3,13.682,-.189,.936],[3.64,11.84,.713,.855],
    [24.4,12.75,-.177,1],[34.61,6.547,pi-.087,.782],[46.611,11.158,-.12,.843]
  ].map(([x,z,a,r],i)=>{
    const b=i===3?tender():boatTypes[i%2].clone()
    base.add(b)
    b.position.set(x,0,z)
    b.rotation.y=a
    b.scale.setScalar(r)
    b.userData.live=true
    const pt=b.localToWorld(i===3?new T.Vector3(-1.62,.56,-.714):new T.Vector3(-1.457,1.217,-.866))
    const source=pt.toArray()
    b.userData.lantern=source
    b.userData.socket=new T.Vector3(...(i===3?[-1.62,.56,-.714]:[-1.457,1.217,-.866]))
    k.lamps?.push(source)
    return b
  })
  k.floatLights=floaters.map(b=>b.userData.lantern)
  for(const part of [beam,...pans,chart,crank,cradle,pointer,bench])rigid(part)
  let lastGate=-1,lastMood=-1
  return function sync(s,t=0) {
    const mood=(s.day?1:0)+(s.closed?2:0)
    if(mood!==lastMood) {
      lastMood=mood
      paperLights.forEach(m=>m.emissiveIntensity=s.day?.009:s.closed?.047:.188)
      fire.color.set(s.day?0xe4c197:s.closed?0xff943d:0xffb55e).multiplyScalar(s.day?.92:s.closed?1.15:2.27)
      spills.forEach(m=>m.opacity=s.day?.012:s.closed?.18:.51)
    }
    const ease=(name,t,start=0)=>s.action===name?T.MathUtils.smoothstep(s.actionTime||0,start,start+t):1
    const slide=s.promise===3?ease('bench',1.1):0
    bench.position.set(.05+1.05*slide,0,5.17-.08*slide)
    const tide=clamp(s.tide??0),water=-1.25+.89*tide
    pointer.position.y=water+1.552
    const fraction=clamp(s.hoist??0)
    const rise=(water+.071)*(1-fraction)+1.039*fraction
    updateLift(rise)
    const up=fraction===1?ease('winch',.205,1.92):0
    tray.position.y=rise+.302*up
    tray.rotation.x=-.108*up
    const time=s.action==='winch'?s.actionTime:4
    fruit.forEach((o,j)=>{
      const row=Math.floor(j/3),u=(j%3-1)*.147
      const p=up===1?clamp((time-2.125-row*.073)/.929):0
      const dz=(row-1)*.148
      const a=[[u,tray.position.y+.099+.108*up*dz,1.963+dz],
        [u,1.419,1.59],[u,1.309,.54],[.215+.73*u,1.271,.334],[.468+.55*u,1.234,.222],
        [.54+u,.349,-.55+dz]]
      const w=[0,.187,.431,.509,.59,1]
      let i=0;while(i<4&&p>w[i+1])i++;
      const t=(p-w[i])/(w[i+1]-w[i])
      const b=a[i].map((v,k)=>v+(a[i+1][k]-v)*(i===4&&k===1?t*t:t))
      o.position.set(...b);o.visible=p<1||time<3.2
    })
    const down=s.gate??(s.closed?3:0)
    if(down!==lastGate) {
      gates.forEach((gate,i)=>gate(clamp(down-i)))
      lastGate=down
    }
    const trim=s.repaired?ease('repair',.76,.76):0
    const tilt=.193*(1-trim)*cos(trim*7.85)
    beam.rotation.z=tilt
    // Pull clear of the pin before flipping, then return coaxially.
    // Pure scene only changes rendering. No elapsed time is consumed.
    const pull=s.repaired?ease('repair',.23)-ease('repair',.23,.53):0
    const turn=s.repaired?ease('repair',.30,.23):0
    shim.position.z=-.106-.21*pull;shim.rotation.y=turn*pi
    shim.visible=!s.hidePeople||pull===0
    pans.forEach((pan,j)=>{
      const dx=(j===0?-1:1)*.483
      pan.position.set(dx*cos(tilt),.533+dx*sin(tilt),0)
    })
    const leaf=s.maps?ease('maps',1.08):0
    turnChart(leaf*pi)
    const here=(i,x)=>!s.people||Math.hypot(s.people[i][0]-x,s.people[i][1]-5.21)<.76
    wages.visible=trim===1&&here(3,14)&&(!s.coins||s.coins[3]>=10)
    sales.visible=s.maps?here(4,21)&&(!s.coins||s.coins[4]>=10):!s.started||s.index>=9
    sales.count=leaf===1?10:9
    // After the map changes hands the buyer takes it away.
    chart.visible=!s.maps||(s.action==='maps'&&here(4,21)&&(!s.hidePeople||leaf===0||leaf===1))
    floaters.forEach((b,i)=>{
      b.position.y=water+.481*b.scale.x+.023*sin(.767*t+i)
      b.rotation.x=.021*sin(.574*t+i*2.5)
    })
  }
}
