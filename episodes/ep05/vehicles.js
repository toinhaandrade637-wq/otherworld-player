// EP05 • fabricated vehicles. Metres, +Y up, travel towards -Z.
// All geometry and surface patterns authored here. Chassis, brake linkage,
// tyre assemblies, ballast and the power core keep separate local pivots.
function makeVehicles(){
  const T=THREE, pi=Math.PI,tau=2*pi, V=(...p)=>new T.Vector3(...p), sides=[-1,1]
  let seed=78511
  function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
  const iron=0x51463a,steel=0x75695a,black=0x2b2926,copper=0xb35e34,bronze=0x926536,brass=0xd7a558,wood=0x824326,leather=0x4a3025,tan=0x965532,ivory=0xffebc0,tyre=0x302e2d,white=0xfff7dc,red=0x973822,green=0x39463d;
  // Tileable stains. Colour, normal and roughness carry different signals.
  const N=256,noise=Float32Array.from({length:N*N},rand),field=new Float32Array(N*N),patina=new Uint8Array(N*N*4),normal=patina.slice(),rough=patina.slice()
  for(let i=0;i<N*N;i++){
    let f=0
    for(let d=32;d>=1;d>>=1){
      const u=i%N/d,v=Math.floor(i/N)/d,x=Math.floor(u),y=Math.floor(v),s=u-x,t=v-y
      const n=(i,j)=>noise[(j%(N/d))*N+i%(N/d)]
      f+=((n(x,y)*(1-s)+n(x+1,y)*s)*(1-t)+(n(x,y+1)*(1-s)+n(x+1,y+1)*s)*t-.5)*Math.pow(d,.32)
    }
    field[i]=f
  }
  const sat=x=>Math.min(255,Math.max(x,0))
  for(let i=0;i<N*N;i++){
    const h=field[i],w=noise[i],edge=h>1.8?.34:h>1.3?.17:0,l=241-h*8+(w-.5)*22
    patina.set([sat(l-180*edge),sat(l-243*edge),sat(l-292*edge),255],i*4)
    normal.set([sat(128+(field[(i+1)%field.length]-h)*33),sat(128+(field[(i+N)%field.length]-h)*33),255,255],i*4)
    rough.set([255,sat(168+19*h+55*w+edge*80),255,255],i*4)
  }
  function texture(data,srgb=false){
    const m=new T.DataTexture(data,N,N)
    if(srgb)m.colorSpace=T.SRGBColorSpace
    m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;m.generateMipmaps=true;m.wrapS=m.wrapT=T.RepeatWrapping;m.needsUpdate=true;return m
  }
  const base={vertexColors:true,map:texture(patina,true),normalMap:texture(normal),roughnessMap:texture(rough),normalScale:new T.Vector2(.45,.45)}
  // Glaze flakes where the original shell was rolled. Leather has shallow
  // grain and oily highlights, with no orange oxide from the metalwork.
  const glaze=patina.slice(),glazeRough=rough.slice(),hideMap=glaze.slice(),hideRough=rough.slice(),grainN=normal.slice()
  for(let i=0;i<field.length;i++){
    const h=field[i],u=i%N,v=i>>8,grain=noise[i]-.5
    const crack=Math.min(1,Math.max(0,(h+grain*.7-1.21)*1.73))
    const cold=248+grain*7-5*h
    glaze.set([sat(cold-111*crack),sat(cold-159*crack),sat(cold-189*crack),255],4*i)
    glazeRough[4*i+1]=sat(121+103*crack+15*h)
    const pore=grain*47+10*h+6*Math.sin(1.3*u+.69*v+4*h)
    hideMap.set([sat(234+pore),sat(222+pore),sat(209+pore),255],4*i)
    hideRough[4*i+1]=sat(196+grain*69+12*h)
    grainN[4*i]=sat(128+grain*108);grainN[4*i+1]=sat(128+(noise[(i+17)%field.length]-.5)*114)
  }
  const metal=new T.MeshStandardMaterial({...base,roughness:.54,metalness:.74}),
    matte=new T.MeshStandardMaterial({...base,roughness:.86,metalness:.07}),
    hide=new T.MeshStandardMaterial({...base,map:texture(hideMap,true),normalMap:texture(grainN),roughnessMap:texture(hideRough),roughness:.74,metalness:0}),
    enamel=new T.MeshStandardMaterial({...base,map:texture(glaze,true),roughnessMap:texture(glazeRough),roughness:.48,metalness:.025,normalScale:new T.Vector2(.14,.14)}),
    shine=new T.MeshStandardMaterial({...base,roughness:.39,metalness:.67,emissive:0xe04f0e,emissiveIntensity:.6}),
    glass=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.18,metalness:.19,roughness:.17,depthWrite:false})
  // Merge indexed parts within *one* articulated body only.
  function batch(parent,name,x=0,y=0,z=0){
    const o=new T.Group();o.name=name;o.position.set(x,y,z);if(parent)parent.add(o)
    o.parts=new Map();return o
  }
  const axisY=V(0,1,0),axisX=V(1,0,0),q=new T.Quaternion(),rot=new T.Euler(),m4=new T.Matrix4(),norm=new T.Matrix3(),v=V(),k=V(),col=new T.Color()
  function add(g,geo,c,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,mat){
    if(!mat)mat=c===white||c===ivory?enamel:c===tan||c===leather?hide:c===tyre||c===wood?matte:metal
    let a=g.parts.get(mat)
    if(!a){a={p:[],n:[],c:[],u:[],i:[]};g.parts.set(mat,a)}
    if(rx.isQuaternion)q.copy(rx);else q.setFromEuler(rot.set(rx,ry,rz))
    m4.compose(v.set(x,y,z),q,k.set(sx,sy,sz));norm.getNormalMatrix(m4);col.setHex(c).multiplyScalar(.95+.1*rand())
    const at=geo.attributes,start=a.p.length/3,du=rand(),dv=rand()
    for(let j=0;j<at.position.count;j++){
      v.fromBufferAttribute(at.position,j).applyMatrix4(m4);k.fromBufferAttribute(at.normal,j).applyNormalMatrix(norm)
      a.p.push(v.x,v.y,v.z);a.n.push(k.x,k.y,k.z)
      const f=(mat===enamel?.97+.03*rand():.91+.09*rand())+.075*k.y
      a.c.push(f*col.r,f*col.g,f*col.b)
      const tile=mat===hide?2.5:1
      a.u.push(du+tile*at.uv.getX(j),dv+tile*at.uv.getY(j))
    }
    if(geo.index)for(const i of geo.index.array)a.i.push(start+i)
    else for(let j=0;j<at.position.count;j++)a.i.push(start+j)
  }
  function bake(g){
    for(let [mat,d] of g.parts){
      const a=new T.BufferGeometry()
      for(const [key,k,n] of [['position','p',3],['normal','n',3],['color','c',3],['uv','u',2]])a.setAttribute(key,new T.Float32BufferAttribute(d[k],n))
      a.setIndex(d.i);const m=new T.Mesh(a,mat);m.receiveShadow=true;m.castShadow=mat!==glass;g.add(m)
    }
    delete g.parts;return g
  }
  const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,8),cylinders={}
  function cyl(n){return cylinders[n]||(cylinders[n]=new T.CylinderGeometry(1,1,1,n))}
  function box(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat){add(g,cube,c,x,y,z,rx,ry,rz,w,h,d,mat)}
  function ball(g,c,x,y,z,w,h=w,d=w){add(g,sphere,c,x,y,z,0,0,0,w,h,d)}
  function drum(g,c,x,y,z,r,h,axis='y',n=16,mat){add(g,cyl(n),c,x,y,z,axis==='z'?pi/2:0,0,axis==='x'?-pi/2:0,r,h,r,mat)}
  function rod(g,c,r,a,b,n=8){
    let p=V(...a),dir=V(...b).sub(p),length=dir.length();p.addScaledVector(dir,.5)
    add(g,cyl(n),c,p.x,p.y,p.z,q.setFromUnitVectors(axisY,dir.normalize()),0,0,r,length,r)
  }
  function pipe(g,c,r,points,n=16){
    add(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(x=>V(...x))),n,r,7,false),c,0,0,0)
  }
  function ring(g,c,x,y,z,r,t,axis='y',n=28){
    add(g,new T.TorusGeometry(r,t,6,n),c,x,y,z,axis==='y'?pi/2:0,axis==='x'?pi/2:0)
  }
  // Sweep a profile around a vertical axis. The elliptical tub lip climbs at the headrest.
  function sweep(g,c,x,y,z,profile,segments=32,mat){
    let p=[],uv=[],ind=[],geo=new T.BufferGeometry()
    for(let i=0;i<profile.length;i++){
      const [r,h,d=r,rise=0]=profile[i]
      for(let j=0;j<=segments;j++){
        const a=tau*j/segments,s=Math.sin(a),co=Math.cos(a)
        p.push(r*s,h+rise*Math.pow((co+1)*.5,5),d*co)
        if(c===ivory)uv.push(j/segments*6,(h-.36)*2.45+(i>8?.18:0))
        else uv.push(j/segments*3,i/(profile.length-1))
        if(i&&j){let b=i*(segments+1)+j;ind.push(b-segments-2,b-segments-1,b,b-segments-2,b,b-1)}
      }
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals()
    add(g,geo,c,x,y,z,0,0,0,1,1,1,mat)
  }
  function bevel(g,c,x,y,z,w,h,d,r=.025,rx=0,ry=0,rz=0){
    r=Math.min(r,w*.45,h*.45,d*.45)
    const s=new T.Shape(),u=w/2-r,v=h/2-r
    s.moveTo(-u+r,-v);s.lineTo(u-r,-v);s.quadraticCurveTo(u,-v,u,-v+r);s.lineTo(u,v-r);s.quadraticCurveTo(u,v,u-r,v)
    s.lineTo(-u+r,v);s.quadraticCurveTo(-u,v,-u,v-r);s.lineTo(-u,-v+r);s.quadraticCurveTo(-u,-v,-u+r,-v)
    const e=new T.ExtrudeGeometry(s,{depth:d-2*r,curveSegments:2,bevelThickness:r,bevelSize:r,bevelSegments:2})
    e.translate(0,0,-d*.5+r);add(g,e,c,x,y,z,rx,ry,rz)
  }
  function cog(g,x,y,z,r,c=brass,n=18){
    drum(g,c,x,y,z,r,.033,'x',n)
    drum(g,iron,x,y,z,.8*r,.04,'x',n);drum(g,c,x,y,z,.45*r,.048,'x',12);drum(g,black,x,y,z,.22*r,.061,'x',6)
    for(let i=0;i<n;i++){const a=tau*i/n;box(g,c,x,y+r*Math.cos(a),z+r*Math.sin(a),.027,.18*r,pi*r/n,a)}
  }
  function gauge(g,x,y,z,r=.043){
    drum(g,brass,x,y,z,r,.043,'z',20);drum(g,ivory,x,y,z-.023,.83*r,.005,'z',20)
    box(g,red,x-.18*r,y+.25*r,z-.028,.07*r,.82*r,.004,0,0,.62)
    for(let i=-3;i<=3;i++)box(g,iron,x+.63*r*Math.sin(i*.57),y+.63*r*Math.cos(i*.57),z-.028,.057*r,.18*r,.004,0,0,-i*.57)
  }
  function spring(g,x,y,z,h,r=.048){
    drum(g,black,x,y,z,r*.72,h)
    const coil=Array.from({length:61},(_,j)=>[x+.89*r*Math.cos(tau*j/10),y+h*(j/68-.443),z+.89*r*Math.sin(tau*j/10)])
    pipe(g,steel,.14*r,coil,60)
    for(const s of sides)drum(g,bronze,x,y+s*h*.48,z,r*1.04,h*.077,'y',12)
  }
  function tank(g,x,y,z,r,len,vertical=false){
    let ax=vertical?'y':'z'
    drum(g,bronze,x,y,z,r,len,ax,20)
    for(let s of sides){
      const a=s*len*.5;ball(g,brass,x,y+(vertical?a:0),z+(vertical?0:a),r,vertical?r*.4:r,vertical?r:r*.4)
      drum(g,iron,x,y+(vertical?a*.7:0),z+(vertical?0:a*.7),1.08*r,.026,ax,20)
    }
  }
  function chassis(name){
    let g=batch(null,name);g.userData.wheels=[]
    g.userData.spin=distance=>{
      for(let [part,r] of g.userData.wheels){
        // The axle follows the pedals. A slipping tyre trails its painted hub.
        part.rotation.x=-distance/r-(part.userData.hub?.rotation.x||0)
      }
      g.userData.drive?.(distance)
      for(const {rotor,radius} of g.userData.pulleys||[])rotor.rotation.x=-distance/radius
    }
    g.userData.load=batch(g,'配重箱');g.userData.load.visible=false
    return g
  }
  function ballast(g,x,y,z,w=.46,h=.31,d=.41){
    const l=g.userData.load;l.position.set(x,y,z);l.userData.anchor=l.position.clone()
    bevel(l,green,0,h/2,0,w,h,d,.018)
    for(let s of sides){
      box(l,bronze,s*w*.34,h*.5,0,.03,h+.009,d+.008)
      box(l,iron,0,h*.5,s*d*.5,w+.008,.049,.018)
      pipe(l,brass,.012,[[s*w*.5,.16,-.08],[s*(w*.5+.048),.14,-.07],[s*(w*.5+.048),.14,.07],[s*w*.5,.16,.08]],8)
    }
    for(let j=-1;j<=1;j++)box(l,brass,j*w*.15,h+.004,0,.036,.008,d*.48,0,.35)
    bake(l)
  }
  function wheel(g,s,x,z,r,wide=false,mark=false){
    const w=batch(g,'轮缘',s*x,r,z);w.userData.seat=w.position.clone();g.userData.wheels.push([w,r])
    const t=wide?.033:r*.215,n=wide?56:40,hub=wide?.15:.37*r,dr=wide?.082:t*1.35
    // The tread blocks terminate at the nominal rolling radius.
    const depth=wide?.001:.0035
    add(w,new T.TorusGeometry(r-t,t-depth,12,n),tyre,0,0,0,0,pi/2)
    ring(w,steel,0,0,0,r-1.86*t,t*.45,'x',n)
    for(const face of (s?[s]:sides)){
      ring(w,iron,face*t*.6,0,0,r-1.52*t,t*.16,'x',n)
      ring(w,steel,face*t*.52,0,0,r-1.89*t,t*.068,'x',n)
      ring(w,tyre,face*(t-depth)*.955,0,0,r-1.19*t,.0018,'x',n)
      ring(w,tyre,face*(t-depth)*.932,0,0,r-.76*t,.0016,'x',n)
    }
    for(let j=0;j<n;j++){
      const a=tau*j/n
      for(const face of sides){
        const b=a+face*.019
        box(w,tyre,face*t*.308,(r-.0069)*Math.cos(b),(r-.0069)*Math.sin(b),t*.71,.012,t*(wide?.69:.39),b,face*.38)
      }
    }
    const center=mark?batch(w,'轮芯粉线'):w
    for(let i=0;i<(wide?20:6);i++){
      const a=tau*i/(wide?20:6),u=Math.cos(a),v=Math.sin(a)
      if(wide){
        const face=i%2?1:-1,b=a+face*.44
        rod(w,steel,.0055,[face*dr*.54,hub*Math.cos(b)*.86,hub*Math.sin(b)*.86],[0,u*(r-.054),v*(r-.054)],6)
        drum(w,bronze,0,u*(r-.068),v*(r-.068),.009,.027,'x',6)
      }else{
        box(w,iron,0,u*r*.46,v*r*.46,t*.78,r*.44,.029,a)
        box(w,steel,s*t*.375,u*r*.46,v*r*.46,.006,r*.266,.012,a)
      }
      if(wide&&i%2)continue
      drum(center,brass,s*dr*.74,hub*.72*u,hub*.72*v,.011,.02,'x',6)
    }
    drum(center,black,0,0,0,hub,dr*1.3,'x',n)
    drum(center,wide?copper:bronze,s*dr*.65,0,0,hub*.91,.017,'x',n)
    drum(center,steel,s*dr*.85,0,0,hub*.52,.029,'x')
    drum(center,brass,s*dr,0,0,hub*.28,.033,'x',6)
    for(const face of (s?[s]:sides)){
      ring(center,brass,face*(dr*.65+.01),0,0,hub*.896,.0028,'x',24)
      ring(center,iron,face*dr*.84,0,0,hub*.507,.0032,'x',24)
      for(let i=0;i<(wide?10:6);i++){
        const a=tau*i/(wide?10:6),u=hub*.72*Math.cos(a),v=hub*.72*Math.sin(a)
        drum(center,iron,face*(dr*.65+.009),u,v,.0145,.005,'x',10)
        drum(center,brass,face*(dr*.65+.015),u,v,.0107,.011,'x',6)
        box(center,black,face*(dr*.65+.021),u,v,.0015,.0028,.015,a+.62)
      }
    }
    if(mark){
      const chalk=w.userData.hub=center;
      box(chalk,white,s*(dr+.018),hub*.53,0,.009,hub*.76,.014)
      box(chalk,white,s*(dr+.024),hub*.08,0,.009,hub*.38,.012);bake(chalk);
      g.userData.chalk??=[];g.userData.chalk.push(chalk)
      box(w,white,s*t*.96,r-t,0,.008,t*1.05,.019)
    }
    bake(w)
  }
  function axle(g,x,z,r,wide=false,mark=false){
    drum(g,iron,0,r,z,.048,x*2,'x')
    for(let s of sides)wheel(g,s,x,z,r,wide,mark)
  }
  function steering(g,x,y,z,h=.58){
    const a=[x,y,z],b=[x,y+h,z+.15]
    rod(g,bronze,.023,a,b);drum(g,iron,x,y,z,.064,.062)
    let rim=new T.TorusGeometry(.17,.014,6,28)
    add(g,rim,wood,...b,-1.26)
    for(let j=0;j<3;j++){
      let a=tau*j/3
      rod(g,brass,.008,b,[x+.17*Math.cos(a),b[1]+.052*Math.sin(a),b[2]-.162*Math.sin(a)])
    }
    ball(g,brass,...b,.035)
  }
  function seat(g,x,y,z,deluxe=false){
    const w=deluxe?.55:.43,h=deluxe?.57:.23
    bevel(g,wood,x,y,z,w,.05,.4,.014)
    bevel(g,deluxe?leather:tan,x,y+.054,z,w,.09,.39,.036)
    const top=y+(deluxe?.38:.405)
    bevel(g,deluxe?leather:wood,x,top,z+.244,w,h,.086,.037,.18)
    // A raised welt follows the stitched edge, swept around each corner.
    function edge(width,depth,point){
      const path=[],r=.038
      for(let i=0;i<4;i++){
        const a=i*pi/2,cx=(i===0||i===3?1:-1)*(width/2-r),cz=(i<2?1:-1)*(depth/2-r)
        for(let j=0;j<=5;j++)path.push(point(cx+r*Math.cos(a+j*pi/10),cz+r*Math.sin(a+j*pi/10)))
      }
      const spline=new T.CatmullRomCurve3(path.map(p=>V(...p)),true)
      add(g,new T.TubeGeometry(spline,48,.0043,5,true),deluxe?tan:leather,0,0,0)
    }
    edge(w-.012,.38,(u,v)=>[x+u,y+.084,z+v])
    const panel=(u,v,d)=>[x+u,top+v*Math.cos(.18)-d*Math.sin(.18),z+.244+v*Math.sin(.18)+d*Math.cos(.18)]
    if(deluxe){
      edge(w-.049,h-.049,(u,v)=>panel(u,v,-.042))
      edge(w-.05,h-.05,(u,v)=>panel(u,v,.042))
      for(let count=-2;count<=2;count++){
        const u=count*.089
        rod(g,leather,.005,panel(u,-h*.37,-.043),panel(u,h*.37,-.043),6)
      }
    }
    for(const side of sides){
      for(let n=0;n<15;n++){
        const v=(n-7)*.021
        box(g,bronze,x+side*(w/2-.001),y+.063,z+v,.0025,.0025,.011)
        if(deluxe)box(g,bronze,...panel(side*(w/2-.045),v*1.46,-.043),.0025,.016,.0025,.18)
      }
      for(let n=0;n<4;n++)drum(g,bronze,x+side*(w*.5-.004),y,z-.108+n*.072,.007,.011,'x',8)
    }
    for(let s of sides){
      rod(g,wood,.027,[x+s*w*.406,y,z+.12],[x+s*w*.406,y+.47,z+.27])
      drum(g,bronze,x+s*w*.404,top+.04,z+.188,.013,.015,'z',8)
      if(deluxe){
        rod(g,iron,.021,[x+s*.298,y,z-.1],[x+s*.298,y+.263,z-.08])
        rod(g,iron,.021,[x+s*.298,y+.261,z-.08],[x+s*.298,y+.28,z+.245])
        bevel(g,leather,x+s*.298,y+.303,z+.08,.09,.053,.36,.018)
        pipe(g,bronze,.016,[[x+s*.24,y+.5,z+.31],[x+s*.24,y+.56,z+.35],[x+s*.24,y+.57,z+.51]],7)
        rod(g,tyre,.023,[x+s*.24,y+.57,z+.375],[x+s*.24,y+.57,z+.52])
        for(let j of sides)ball(g,bronze,x+s*.154,top+j*.152,z+.192+j*.027,.013)
      }
    }
  }
  // Open-belt transmission. Both straight spans are common tangents.
  // The pulley rims follow the same pitch speed as the driving axle.
  function belt(g,x,A,B,ratio=1){
    const [ay,az,ar]=A,[by,bz,br]=B
    const axis=Math.atan2(bz-az,by-ay),angle=Math.acos((ar-br)/Math.hypot(by-ay,bz-az))
    const side=Math.sign(x)
    function pulley([y,z,r],start,end){
      const rotor=batch(g,'带轮',x,y,z)
      drum(g,iron,x-side*.032,y,z,.025,.078,'x')
      drum(rotor,iron,0,0,0,r-.003,.024,'x',32)
      ring(rotor,bronze,side*.013,0,0,r-.007,.005,'x',32)
      for(let i=0;i<6;i++){
        const a=tau*i/6
        box(rotor,bronze,side*.014,.51*r*Math.cos(a),.51*r*Math.sin(a),.008,.76*r,.013,a)
        drum(rotor,brass,side*.022,.71*r*Math.cos(a),.71*r*Math.sin(a),.004,.009,'x',6)
      }
      drum(rotor,brass,side*.018,0,0,.34*r,.022,'x',16)
      drum(rotor,steel,side*.031,0,0,.21*r,.012,'x',6)
      bake(rotor)
      ;(g.userData.pulleys??=[]).push({rotor,radius:r*ratio})
      const point=t=>[x,y+r*Math.cos(t),z+r*Math.sin(t)]
      for(let j=0;j<18;j++){
        const sweep=(end-start)/18,t=start+sweep*(j+.5)
        box(g,leather,x,y+r*Math.cos(t),z+r*Math.sin(t),.025,.008,2*r*Math.tan(sweep/2)+.001,t)
      }
      return [point(start),point(end)]
    }
    const a=pulley(A,axis+angle,axis+tau-angle),b=pulley(B,axis-angle,axis+angle)
    for(const [p,q] of [[a[1],b[0]],[a[0],b[1]]]){
      const dy=q[1]-p[1],dz=q[2]-p[2]
      box(g,leather,x,p[1]+dy*.5,p[2]+dz*.5,.025,.008,Math.hypot(dy,dz),Math.atan2(-dy,dz))
    }
  }
  function engine(g,x,y,z){
    bevel(g,green,x,y,z,.39,.32,.28,.026)
    for(let i=0;i<6;i++)box(g,steel,x,y-.11+i*.04,z,.41,.01,.303)
    for(let s of sides){
      cog(g,x+s*.214,y,z,.117,bronze)
      pipe(g,copper,.019,[[x+s*.14,y+.15,z-.08],[x+s*.14,y+.228,z-.072],[x+s*.14,y+.23,z+.085],[x+s*.14,y+.156,z+.08]],8)
    }
  }
  function bathtub(g,oz=0,short=false){
    const L=short?.61:1.125, dz=n=>oz+n*L
    sweep(g,ivory,0,0,oz,[
      [.001,.375,.001],[.237,.375,.58*L],[.31,.404,.74*L],[.363,.442,.805*L],[.39,.521,.875*L],
      [.43,.792,.96*L,.178],[.449,.803,.985*L,.18],[.454,.838,L,.18],[.441,.86,.99*L,.18],
      [.416,.86,.978*L,.18],[.404,.837,.947*L,.18],[.401,.797,.937*L,.18],[.357,.56,.821*L],
      [.319,.495,.762*L],[.254,.459,.672*L],[.002,.458,.003]],88)
    // Chipping follows the rolled lip and the strap anchor zones. Keep the
    // oxide under the pale coating rather than scattering decals in midair.
    const lip=[]
    for(let i=0;i<80;i++){
      const t=i*tau/80,c=Math.cos(t)
      lip.push(V(.451*Math.sin(t),.815+.18*Math.pow((c+1)*.5,5),oz+.989*L*c))
    }
    add(g,new T.TubeGeometry(new T.CatmullRomCurve3(lip,true),96,.0046,6,true),bronze,0,0,0)
    for(let i=0;i<13;i++){
      const a=.13+i*2.4,x=.451*Math.sin(a),v=Math.cos(a),h=.81+.18*Math.pow((v+1)*.5,5)
      for(let j=0;j<5;j++){
        const t=a+(rand()-.5)*.076
        ball(g,j%2?bronze:iron,x+.451*(Math.sin(t)-Math.sin(a)),h+.017*rand(),oz+.991*L*Math.cos(t),.003+rand()*.006,.002+rand()*.007,.006+rand()*.008)
      }
    }
    const front=dz(-.93)
    pipe(g,bronze,.016,[[0,.835,front],[0,1.067,front],[0,1.136,front+.034],[0,1.14,front+.103],[0,1.092,front+.13]])
    drum(g,brass,0,1.084,front+.13,.026,.021);drum(g,brass,0,.868,front,.043,.056)
    for(let s of sides){
      drum(g,bronze,s*.102,.87,front,.032,.084)
      rod(g,brass,.012,[s*.102-.036,.916,front],[s*.102+.036,.916,front])
      rod(g,bronze,.015,[s*.102,.869,front],[0,.869,front])
      gauge(g,s*.145,.785,dz(-1),.041)
      pipe(g,iron,.009,[[s*.145,.748,dz(-1)],[s*.151,.687,dz(-1)],[s*.075,.608,dz(-.943)],[0,.59,dz(-.901)]],10)
      const pz=dz(-.315)
      pipe(g,leather,.026,[[s*.24,.322,pz],[s*.36,.47,pz],[s*.408,.72,pz],[s*.43,.844,pz],[s*.39,.875,pz],[s*.355,.824,pz],[s*.337,.67,pz]],12)
      box(g,bronze,s*.437,.798,pz,.021,.089,.069);drum(g,brass,s*.456,.793,pz,.018,.027,'x',6)
      ball(g,bronze,s*.367,.705,dz(-.532),.016,.043,.084)
      belt(g,s*.447,[.644,dz(.115),.096],[.624,pz,.048],2.45)
      for(const [h,z] of [[.644,dz(.115)],[.624,pz]]){
        drum(g,bronze,s*.407,h,z,.054,.044,'x',18)
        rod(g,iron,.015,[s*.41,h,z],[s*.276,.331,z])
      }
      box(g,iron,s*.275,.327,oz,.098,.113,L*1.61)
      spring(g,s*.262,.265,dz(-.68),.176)
    }
    pipe(g,copper,.023,[[0,.677,dz(-.90)],[0,.622,dz(-.94)],[0,.376,dz(-.83)],[0,.296,dz(-.65)],[0,.272,dz(-.53)]])
    drum(g,bronze,0,.662,dz(-.927),.053,.042,'z',12)
    box(g,iron,0,.376,oz,.655,.039,L*1.33)
    const pos=short?[oz+.028]:[-.27,.38]
    for(let z of pos){
      drum(g,iron,0,.532,z,.072,.152);seat(g,0,.571,z)
    }
    steering(g,0,.47,dz(-.705),.559)
  }
  function makeTub(){
    let g=chassis('01 · 浴缸车')
    axle(g,.531,-.737,.231,false,true);axle(g,.57,.806,.313)
    bathtub(g);engine(g,0,.544,1.102)
    for(let s of sides){
      tank(g,s*.51,.454,.301,.093,.281)
      pipe(g,copper,.033,[[s*.348,.45,.85],[s*.378,.56,.835],[s*.469,1.118,1.145],[s*.491,1.16,1.232]])
      rod(g,steel,.044,[s*.482,1.149,1.197],[s*.491,1.16,1.232])
      rod(g,black,.033,[s*.491,1.16,1.232],[s*.492,1.161,1.235])
      rod(g,iron,.028,[s*.272,.33,.66],[s*.43,.31,.806])
      spring(g,s*.425,.432,.767,.231)
      rod(g,iron,.024,[s*.425,.552,.767],[s*.194,.55,.96])
      box(g,bronze,s*.32,.32,.39,.06,.08,.492)
      for(let j=0;j<4;j++)drum(g,brass,s*.355,.32,.2+j*.12,.016,.018,'x',6)
    }
    ballast(g,0,.464,.072,.214,.247,.194)
    return bake(g)
  }
  // The sliding journal carries its own pin. The lower guide transmits
  // the stroke through a sleeved cable to a shoe on the rear tyre.
  function brake(g,x,y,z,s=1){
    const chair=x<.5,axleX=s*(chair?.579:.921),axleY=chair?.512:.531
    const rimZ=(chair?.539:1.081)-axleY
    let journal=batch(g,'刹杆轴座',s*x,y,z)
    drum(journal,iron,0,0,0,.064,.107,'x')
    drum(journal,brass,s*.066,0,0,.032,.024,'x',6)
    let b=batch(journal,'铜弯托')
    pipe(b,copper,.024,[[0,0,0],[s*.024,.151,-.039],[s*.049,.21,-.087],[s*.094,.238,-.172],[s*.145,.228,-.194]],14)
    rod(b,brass,.034,[s*.054,.21,-.087],[s*.095,.24,-.17])
    bevel(b,wood,s*.129,.238,-.182,.109,.044,.162,.016,.19,0,-s*.14)
    box(b,brass,s*.128,.251,-.178,.071,.021,.111,.19,0,-s*.14)
    rod(b,steel,.019,[0,0,0],[-s*.025,-.091,.121])
    bake(b);bake(journal)
    if(chair){
      for(const dz of [-.04,.04])rod(g,iron,.014,[x,.393,z+dz],[x,.808,z+dz])
      for(const h of [.419,.78]){
        box(g,bronze,x-.027,h,z,.04,.082,.114)
        for(const dz of [-.047,.047])drum(g,brass,x+.014,h,z+dz,.014,.042,'x',6)
      }
      rod(g,iron,.017,[.279,.391,-.128],[x,.78,z])
      rod(g,iron,.021,[.276,.374,z],[x,.419,z])
    }
    const shoe=batch(g,'刹瓦',axleX,axleY,rimZ-.05)
    box(shoe,tyre,0,0,.011,.053,.088,.018)
    box(shoe,bronze,0,0,-.004,.061,.091,.017)
    drum(shoe,steel,0,0,-.061,.011,.106,'z')
    bake(shoe)
    drum(g,iron,axleX,axleY,rimZ-.102,.023,.061,'z')
    drum(g,brass,axleX,axleY,rimZ-.074,.027,.013,'z',8)
    rod(g,iron,.018,[s*x,y,z],[axleX,axleY,rimZ-.12])
    pipe(g,copper,.009,[[s*x,y-.044,z+.046],[s*(x+.029),y-.035,z+.097],[axleX,axleY-.038,rimZ-.152],[axleX,axleY,rimZ-.121]],9)
    const link={journal,arm:b,shoe,rimZ,side:s,
      pad:()=>b.localToWorld(V(s*.129,.252,-.182)),
      stroke(t){
        b.rotation.x=-(chair?.62:.61)*t
        shoe.position.z=rimZ-.05+.03*t
      }}
    const links=g.userData.brakes??=[]
    links.push(link)
    g.userData.brakePad=(side=1)=>(links.find(l=>l.side===side)||links[0]).pad()
    g.userData.brake=t=>links.forEach(l=>l.stroke(t))
    return link
  }
  function makeChair(){
    const g=chassis('02 · 低刹轮椅车')
    axle(g,.579,.539,.512,true)
    wheel(g,0,0,-.927,.282)
    box(g,green,0,.341,-.04,.579,.101,1.253)
    box(g,green,0,.635,.412,.583,.183,.547)
    engine(g,0,.61,.921)
    for(let s of sides){
      const x=s*.283
      box(g,green,x,.386,-.127,.062,.137,.983)
      for(let j=0;j<5;j++)drum(g,bronze,x+s*.038,.392,-.481+j*.187,.021,.019,'x',6)
      rod(g,iron,.043,[x,.418,-.544],[s*.112,.764,-.945])
      rod(g,steel,.023,[s*.12,.282,-.926],[s*.12,.703,-.927])
      spring(g,s*.12,.517,-.927,.232,.046)
      rod(g,iron,.041,[s*.12,.282,-.926],[0,.282,-.926])
      rod(g,iron,.031,[x,.539,.596],[x,.364,.313])
      tank(g,s*.381,.624,.12,.072,.292,true)
      pipe(g,copper,.019,[[s*.381,.45,.12],[s*.365,.334,.085],[s*.312,.284,-.19],[s*.298,.341,-.412]])
      cog(g,s*.343,.346,.286,.095,bronze)
      drum(g,brass,s*.252,.742,-.894,.027,.063)
      rod(g,bronze,.014,[s*.252,.762,-.894],[s*.252,.823,-.720])
      rod(g,tyre,.022,[s*.252,.811,-.742],[s*.252,.845,-.617])
      rod(g,bronze,.015,[s*.292,.996,.23],[s*.32,1.121,.079]);ball(g,leather,s*.32,1.121,.079,.031)
      pipe(g,bronze,.02,[[s*.31,.76,.699],[s*.511,.95,.723],[s*.583,1.044,.69],[s*.581,1.072,.492],[s*.554,1.049,.391]])
      box(g,wood,s*.581,1.066,.569,.095,.026,.139,.059)
    }
    rod(g,iron,.024,[-.27,.758,-.894],[.27,.758,-.894]);gauge(g,0,.826,-.912,.059)
    seat(g,0,.461,-.32);seat(g,0,.731,.42,true)
    const lever=brake(g,.34,.419,-.278)
    g.userData.fit=t=>{
      lever.journal.position.y=.78-.361*t
      lever.journal.rotation.y=1.09*Math.max(0,1-3*t)
    }
    for(const s of sides){
      box(g,iron,s*.147,.362,-.717,.164,.031,.288);box(g,bronze,s*.205,.489,.016,.129,.034,.283)
      rod(g,steel,.021,[s*.147,.349,-.703],[s*.147,.341,-.522]);rod(g,steel,.02,[s*.205,.487,.016],[s*.276,.384,.036])
    }
    ballast(g,0,.932,-.573,.49,.249,.196)
    return bake(g)
  }
  function doorBed(g,w,d,y,z){
    for(let s of sides){
      const x=w*s*.25
      bevel(g,ivory,x,y,z,w*.494,.096,d,.019)
      for(let f of sides){
        const off=z+f*d*.231
        box(g,bronze,x,y+.047,off,w*.401,.004,d*.375)
        box(g,ivory,x,y+.049,off,w*.389,.004,d*.368)
        box(g,ivory,x,y+.057,off,w*.364,.013,d*.34)
        const ax=x+s*w*.245
        box(g,bronze,ax,y,off,.043,.065,.11)
        drum(g,steel,ax+s*.018,y,off,.012,.123,'z',10)
        for(let j of sides)drum(g,brass,ax+s*.026,y,off+.039*j,.011,.029,'x',6)
      }
      // Cabinet pulls on the original top edge.
      const az=z-d*.5-.006
      pipe(g,brass,.009,[[x-.081,y,az],[x-.061,y-.032,az-.029],[x+.061,y-.032,az-.029],[x+.081,y,az]],9)
      for(let f of sides)drum(g,bronze,x+f*.081,y,az,.022,.014,'z',8)
    }
    for(let j of [-.401,-.104,.31]){
      const a=z+j*d
      box(g,iron,0,y-.071,a,w*.98,.058,.068)
      box(g,bronze,0,y+.063,a,w,.011,.047)
      for(let s of sides){
        box(g,bronze,w*s*.501,y,a,.021,.139,.047)
        drum(g,steel,w*s*.503,y,a,.015,.031,'x',6)
        for(let f of [.453,.124])drum(g,iron,w*s*f,y+.074,a,.018,.015,'y',6)
      }
    }
  }
  function makeDoors(){
    const g=chassis('03 · 双扇柜门车')
    doorBed(g,1.509,2.28,.431,0)
    for(let a of [-.809,.81])axle(g,.57,a,.184)
    const links=g.userData.links=[]
    rod(g,wood,.028,[-.7,.902,1.14],[.7,.902,1.14],14)
    for(let s of sides){
      box(g,iron,s*.338,.289,0,.081,.11,1.72)
      const x=s*.34,z=s*.29+.05
      drum(g,iron,x,.61,z,.046,.229);drum(g,bronze,x,.507,z,.095,.027)
      seat(g,x,.711,z)
      tank(g,s*.427,.691,.896,.09,.331,true)
      rod(g,bronze,.018,[s*.427,.886,.895],[s*.216,.729,.955])
      rod(g,iron,.027,[s*.62,.485,.94],[s*.62,.902,1.14])
      drum(g,brass,s*.62,.902,1.14,.039,.063,'x')
      rod(g,leather,.032,[s*.161,.902,1.14],[s*.572,.902,1.14])
      // Each rocker and crank share a constant-length connecting rod.
      // Solve the intersection of their arcs instead of stretching the link.
      const pivot=z-.187,shaftZ=z+.262,shaftY=.575
      const arm=batch(g,'划杆',s*.617,.54,pivot)
      rod(arm,steel,.024,[0,0,0],[-s*.029,.468,-.128])
      ball(arm,wood,-s*.029,.468,-.128,.043)
      for(let h of [.102,.142])drum(arm,bronze,0,h,0,.018,.068,'x',10)
      drum(arm,brass,0,0,0,.037,.087,'x',12);bake(arm)
      drum(g,iron,s*.617,.54,pivot,.047,.059,'x',12)
      box(g,iron,s*.617,.519,pivot,.052,.09,.061)
      const crank=batch(g,'偏心曲柄',s*.617,shaftY,shaftZ)
      cog(crank,0,0,0,.065,bronze,14)
      drum(crank,brass,0,.038,0,.015,.095,'x',8);bake(crank)
      box(g,iron,s*.617,.539,shaftZ,.064,.114,.049)
      const length=Math.hypot(shaftZ-pivot,.54+.142-shaftY)
      const bar=batch(g,'连杆')
      rod(bar,copper,.013,[0,0,0],[0,0,length])
      for(const d of [0,length]){
        drum(bar,brass,0,0,d,.024,.024,'x')
        drum(bar,steel,s*.013,0,d,.014,.027,'x',6)
      }
      bake(bar)
      links.push({s,arm,crank,bar,length,handle:()=>arm.localToWorld(V(-s*.029,.468,-.128)),
        move(distance,fit){
          const phase=-distance/(.184*3)*(s===1?1:1+.19*(1-fit))
          const r=.142-(s===1?0:.04*(1-fit))
          crank.rotation.x=phase
          const y=shaftY+.038*Math.cos(phase)-.54,d=shaftZ+.038*Math.sin(phase)-pivot
          const radius=Math.hypot(y,d)
          const angle=Math.atan2(d,y)-Math.acos(Math.max(-1,Math.min(1,(radius*radius+r*r-length*length)/(2*radius*r))))
          arm.rotation.x=angle
          const h=r*Math.cos(angle),w=r*Math.sin(angle)
          bar.position.set(s*.661,.54+h,pivot+w)
          bar.rotation.x=Math.atan2(h-y,d-w)
        }})
      for(let f of sides){
        const p=x+f*.081,b=z-.412
        rod(g,iron,.014,[p,.498,b],[p,.592,b-.056]);box(g,tyre,p,.599,b-.061,.055,.016,.093,.831)
      }
    }
    let distance=0,fit=0
    g.userData.grip=side=>links[side===1?1:0].handle()
    g.userData.drive=d=>{distance=d;links.forEach(l=>l.move(d,fit))}
    g.userData.fit=t=>{fit=t;g.userData.drive(distance)}
    g.userData.drive(0)
    steering(g,-.34,.498,-.871,.646);engine(g,0,.676,.951)
    for(const s of sides){
      belt(g,s*.429,[.184,-.809,.079],[.184,.81,.079],.184/.079)
      for(const z of [-.809,.81]){
        box(g,iron,s*.334,.279,z,.133,.195,.112)
        drum(g,bronze,s*.339,.184,z,.071,.13,'x',18)
        for(const j of sides)drum(g,steel,s*.336,.365,z+j*.036,.014,.049,'y',6)
      }
    }
    ballast(g,.34,.498,-.742,.45,.295,.44)
    return bake(g)
  }
  function drawing(g){
    // Pencil annotations and traced outline of Zhou's hand on worn paper.
    const cv=document.createElement('canvas');cv.width=384;cv.height=512
    const ctx=cv.getContext('2d')
    ctx.fillStyle='#f5deb3';ctx.fillRect(0,0,384,512)
    for(let i=0;i<16000;i++){ctx.fillStyle=rand()>.5?'rgba(130,70,25,.08)':'rgba(60,40,30,.052)';ctx.fillRect(rand()*384,rand()*512,2,2)}
    ctx.strokeStyle='#945835';ctx.lineWidth=1.4;ctx.strokeRect(19,18,346,476);ctx.strokeRect(24,23,336,466)
    function line(pts,c='#514537',w=2){
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath()
      for(let [x,y] of pts)ctx.lineTo(x,y);ctx.stroke()
    }
    function circle(x,y,r,c='#514537'){
      ctx.strokeStyle=c;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.stroke()
    }
    ctx.fillStyle='#4c3c30';ctx.font='bold 22px serif';ctx.fillText('V   /   05      —      09',45,59)
    line([[24,74],[360,74]])
    for(let j=0;j<9;j++)line([[38,95+j*35],[344,95+j*35]],'#c8b68f',.6)
    for(let j=0;j<5;j++)circle(112,302,65-12*j)
    for(let j=0;j<6;j++)circle(112+29*Math.cos(j*pi/3),302+29*Math.sin(j*pi/3),5)
    line([[112,302],[163,224],[227,212],[272,181],[312,180]],'#553d2d',10)
    line([[112,302],[163,224],[227,212],[272,181],[312,180]],'#d6af77',5)
    const hand=[[335,219],[282,217],[261,229],[221,237],[206,226],[215,216],[236,208],[178,189],[173,180],[178,175],[233,185],[174,154],[174,145],[183,143],[245,169],[198,129],[199,121],[209,121],[259,157],[235,126],[239,119],[247,120],[279,152],[305,172],[335,177]]
    line(hand,'#a1412a',3);line(hand.map(([x,y])=>[x+rand()*4-3,y+rand()*3-1]),'#9d694b',1)
    line([[45,390],[315,390],[315,250]],'#a14c30')
    line([[47,380],[47,400]]);line([[315,380],[315,400]]);line([[230,340],[304,340],[244,290],[230,340]])
    ctx.font='17px serif';ctx.fillText('R  54',121,336);ctx.fillText('185',163,384);ctx.fillText('1 : 2',56,457)
    line([[188,436],[323,436]]);line([[188,450],[310,450]]);line([[188,464],[322,464]])
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const mat=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.91})
    const paper=new T.Mesh(new T.PlaneGeometry(.368,.496,4,8),mat)
    let pos=paper.geometry.attributes.position
    for(let i=0;i<pos.count;i++)pos.setZ(i,.023*Math.pow(2*pos.getY(i)/.496,6)+rand()*.005)
    paper.geometry.computeVertexNormals();paper.rotation.set(-pi*.5,0,-.08);paper.position.set(.76,.642,-.27)
    paper.name='共有图纸';paper.receiveShadow=true;paper.castShadow=true;g.add(paper)
    rod(g,wood,.008,[.936,.668,-.464],[.907,.659,-.256]);rod(g,black,.005,[.907,.659,-.256],[.905,.657,-.24])
    box(g,bronze,.758,.653,-.253,.398,.013,.023,0,.073);box(g,iron,.934,.658,-.266,.036,.024,.037)
  }
  function makeCombo(){
    const g=chassis('合体车 · 托架、柜门与弯托')
    axle(g,.708,-1.206,.254,false,true)
    axle(g,.921,1.081,.531,true,true)
    for(let s of sides){
      box(g,iron,s*.452,.423,-.104,.093,.117,2.91)
      box(g,bronze,s*.39,.312,-1.196,.093,.218,.129)
      rod(g,iron,.042,[s*.452,.411,.672],[s*.69,.548,1.077])
      rod(g,iron,.032,[s*.721,.539,1.069],[s*.391,.831,1.066])
      tank(g,s*.514,.762,1.19,.112,.298,true)
      spring(g,s*.388,.608,1.087,.244)
      cog(g,s*.569,.418,.711,.145,bronze)
      rod(g,steel,.029,[s*.311,.86,1.391],[s*.602,1.24,1.706])
      rod(g,tyre,.037,[s*.566,1.197,1.666],[s*.655,1.29,1.763])
      // Hand rails and trailing bar.
      rod(g,iron,.034,[s*.471,.411,1.265],[s*.668,.75,1.611])
      rod(g,iron,.03,[s*.665,.756,1.611],[s*.66,.819,1.753])
    }
    rod(g,wood,.041,[-.912,.819,1.753],[.912,.819,1.753])
    bathtub(g,-1.173,true)
    doorBed(g,1.953,1.34,.568,.037)
    seat(g,0,.866,1.056,true)
    bevel(g,green,0,.795,1.068,.722,.129,.731,.021)
    engine(g,0,.65,1.326)
    drum(g,iron,0,.635,0,.529,.03,'y',48)
    ring(g,brass,0,.647,0,.51,.015,'y',48)
    for(let i=0;i<8;i++){
      const a=tau*i/8,x=.52*Math.sin(a),z=.52*Math.cos(a)
      box(g,iron,x,.698,z,.087,.126,.056,0,a);box(g,brass,x,.748,z,.101,.028,.068,0,a)
      drum(g,steel,x,.771,z,.024,.028,'y',6)
    }
    for(const s of sides)brake(g,.942,.538,.336,s)
    drawing(g)
    ballast(g,0,.65,0,.62,.462,.62)
    return bake(g)
  }
  function makeCore(){
    const g=batch(null,'动力核心 · 黄铜笼鼓')
    // Filleted annular shoes, two shell drums and the internal governor.
    function flange(y,r,t,c){
      sweep(g,c,0,y,0,[[.012,0],[r-.013,0],[r,.008],[r,t-.008],[r-.014,t],[.012,t]],48)
    }
    flange(0,.428,.13,iron);flange(.115,.458,.036,steel);flange(.146,.407,.206,iron)
    flange(.35,.414,.018,bronze);flange(.651,.407,.189,iron);flange(.641,.413,.016,bronze)
    flange(.828,.438,.037,steel);flange(.928,.449,.058,bronze)
    drum(g,steel,0,.497,0,.142,.861,'y',28)
    drum(g,0xf0c886,0,.501,0,.397,.29,'y',48,glass)
    for(let [y,r,c] of [[.399,.354,brass],[.451,.276,iron],[.511,.224,brass],[.573,.317,bronze],[.613,.282,brass]]){
      drum(g,c,0,y,0,r,.029,'y',48)
      if(c!==iron)for(let j=0;j<40;j++){
        const a=j*tau/40
        box(g,c,r*Math.sin(a),y,r*Math.cos(a),.023,.03,.028,0,a)
      }
    }
    for(let j=0;j<3;j++)drum(g,0xffa852,0,.466+.056*j,0,.218,.018,'y',40,shine)
    for(let j=0;j<24;j++){
      const a=tau*j/24,s=Math.sin(a),c=Math.cos(a)
      box(g,j%2?steel:bronze,s*.418,.071,c*.418,.074,.124,.061,0,a)
      box(g,bronze,s*.433,.977,c*.433,.078,.057,.059,0,a)
      box(g,brass,s*.392,.985,c*.392,.015,.014,.039,0,a)
      drum(g,iron,s*.408,1.008,c*.408,.012,.012,'y',6)
      if(j%4===0){
        const x=s*.405,z=c*.405
        box(g,bronze,x,.49,z,.06,.69,.037,0,a)
        for(let h of [.174,.788]){
          box(g,brass,x,h,z,.079,.065,.058,0,a)
          rod(g,steel,.019,[x,h,z],[s*.446,h,c*.446],6)
        }
        spring(g,x,.89,z,.111,.029)
        const t=a+pi/6,u=Math.sin(t),v=Math.cos(t)
        rod(g,bronze,.063,[u*.396,.233,v*.396],[u*.436,.233,v*.436],16)
        rod(g,black,.046,[u*.432,.233,v*.432],[u*.437,.233,v*.437],16)
        rod(g,brass,.037,[u*.39,.744,v*.39],[u*.431,.744,v*.431],16)
        rod(g,ivory,.028,[u*.428,.744,v*.428],[u*.433,.744,v*.433],16)
        rod(g,black,.0025,[u*.435,.744,v*.435],[u*.435+v*.012,.762,v*.435-u*.012],6)
        // Folded carrying loops attached to six top hinge blocks.
        const at=(r,h,d)=>[s*r+c*d,h,c*r-s*d]
        pipe(g,steel,.011,[at(.436,1.017,-.031),at(.466,.982,-.031),at(.464,.883,-.028),at(.465,.883,.028),at(.466,.982,.031),at(.436,1.017,.031)],12)
        box(g,iron,s*.434,1.017,c*.434,.091,.03,.059,0,a)
      }
    }
    flange(.985,.249,.081,iron);flange(1.057,.23,.042,bronze)
    ring(g,brass,0,1.099,0,.189,.01,'y',40)
    drum(g,iron,0,1.108,0,.044,.043,'y',12);drum(g,brass,0,1.135,0,.029,.03,'y',6)
    for(let j=0;j<6;j++){
      const a=j*pi/3
      box(g,bronze,.114*Math.sin(a),1.102,.114*Math.cos(a),.014,.014,.151,0,a)
    }
    return bake(g)
  }
  return {cars:[makeTub(),makeChair(),makeDoors()],combo:makeCombo(),core:makeCore()}
}
