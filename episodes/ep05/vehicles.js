// EP05 • fabricated vehicles. Metres, +Y up, travel towards -Z.
// All geometry and surface patterns authored here. Chassis, brake linkage,
// tyre assemblies, ballast and the power core keep separate local pivots.
function makeVehicles(){
  const T=THREE, pi=Math.PI,tau=2*pi, V=(...p)=>new T.Vector3(...p), sides=[-1,1]
  let seed=78511
  function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
  const iron=0x514b44,steel=0x827b6d,black=0x282725,copper=0xa96642,bronze=0x956834,brass=0xc49b60,wood=0x6c462c,leather=0x634332,tan=0x745137,ivory=0xffefcb,tyre=0x343333,white=0xfff7dc,red=0x973822,green=0x404538;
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
    const drip=field[(v>>2)*N+u],dust=Math.max(0,h*.57+drip*.34+.16)
    const crack=Math.min(1,Math.max(0,(h+grain*.48+drip*.18-1.62)*2.9))
    const cold=247+grain*9-4*h
    glaze.set([sat(cold-111*crack-dust*12),sat(cold-159*crack-dust*23),sat(cold-183*crack-dust*27),255],4*i)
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
    glass=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.23,metalness:.19,roughness:.17,depthWrite:false})
  // Share the shop's finishes while retaining per-piece alloy/tanning colours.
  function finish(name,fallback){
    const source=typeof palette05!=='undefined'&&palette05[name]
    if(!source)return fallback
    const m=source.clone();m.vertexColors=true;m.color.setHex(0xffffff)
    return m
  }
  const cast=finish('gunmetal',metal),alloy=finish('antique',metal),
    boot=hide,walnut=finish('oilwood',matte)
  // Merge indexed parts within *one* articulated body only.
  function batch(parent,name,x=0,y=0,z=0){
    const o=new T.Group();o.name=name;o.position.set(x,y,z);if(parent)parent.add(o)
    o.parts=new Map();return o
  }
  const axisY=V(0,1,0),axisX=V(1,0,0),q=new T.Quaternion(),rot=new T.Euler(),m4=new T.Matrix4(),norm=new T.Matrix3(),v=V(),k=V(),col=new T.Color()
  function add(g,geo,c,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,mat){
    if(!mat)mat=c===white||c===ivory?enamel:c===tan||c===leather?boot:c===tyre?matte:c===wood?walnut:c===brass||c===bronze||c===copper?alloy:cast
    let a=g.parts.get(mat)
    if(!a){a={p:[],n:[],c:[],u:[],i:[]};g.parts.set(mat,a)}
    if(rx.isQuaternion)q.copy(rx);else q.setFromEuler(rot.set(rx,ry,rz))
    m4.compose(v.set(x,y,z),q,k.set(sx,sy,sz));norm.getNormalMatrix(m4);col.setHex(c).multiplyScalar(.95+.1*rand())
    const at=geo.attributes,start=a.p.length/3,du=rand(),dv=rand()
    for(let j=0;j<at.position.count;j++){
      v.fromBufferAttribute(at.position,j).applyMatrix4(m4);k.fromBufferAttribute(at.normal,j).applyNormalMatrix(norm)
      a.p.push(v.x,v.y,v.z);a.n.push(k.x,k.y,k.z)
      const f=(mat===enamel?.97+.03*rand():.91+.09*rand())+.075*k.y
      const wear=at.soil?at.soil.getX(j):0
      a.c.push(f*col.r*(1-.52*wear),f*col.g*(1-.69*wear),f*col.b*(1-.8*wear))
      const tile=mat===boot?1.25:1
      a.u.push(du+tile*at.uv.getX(j),dv+tile*at.uv.getY(j))
    }
    if(geo.index)for(const i of geo.index.array)a.i.push(start+i)
    else for(let j=0;j<at.position.count;j++)a.i.push(start+j)
  }
  function bake(g){
    for(let [mat,d] of g.parts){
      const a=new T.BufferGeometry()
      for(const [key,k,n] of [['position','p',3],['normal','n',3],['color','c',3],['uv','u',2]])a.setAttribute(key,new T.Float32BufferAttribute(d[k],n))
      a.setIndex(d.i);a.userData.coachwork=true;const m=new T.Mesh(a,mat);m.receiveShadow=true;m.castShadow=mat!==glass;g.add(m)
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
    let p=[],uv=[],ind=[],soil=[],geo=new T.BufferGeometry()
    // Break the long tapered wall into short courses. Otherwise a single
    // diagonal runs all the way from the strap saddle to the rolled lip.
    if(c===ivory){
      const P=profile;profile=[]
      for(let i=0;i<P.length;i++){
        if(i===5||i===12){
          const a=P[i-1],b=P[i]
          for(let j=1;j<6;j++)profile.push([...Array.from({length:4},(_,k)=>(a[k]||0)*(1-j/6)+(b[k]||0)*j/6),i-.5])
        }
        profile.push([...P[i].slice(0,3),P[i][3]||0,i])
      }
    }
    for(let i=0;i<profile.length;i++){
      const [r,h,d=r,rise=0]=profile[i]
      for(let j=0;j<=segments;j++){
        const a=tau*j/segments,s=Math.sin(a),co=Math.cos(a)
        p.push(r*s,h+rise*Math.pow((co+1)*.5,5),d*co)
        if(c===ivory){
          const layer=Math.floor(profile[i][4])
          uv.push(j/segments*5,(h-.36)*1.61+(layer>8?.027:0))
          const stain=.53*Math.exp(-Math.abs(co+.341)*18)+.4*Math.exp(-Math.abs(co-.12)*10)
          soil.push(Math.min(.92,([.85,.8,.66,.42,.15,.18,.05,0,0,.02,.12,.17,.13,.19,.34,.32][layer]+(layer<7?stain:0))*(.56+noise[j*6+i])))
        }
        else uv.push(j/segments*3,i/(profile.length-1))
        if(i&&j){let b=i*(segments+1)+j;ind.push(b-segments-2,b-segments-1,b,b-segments-2,b,b-1)}
      }
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals()
    if(soil.length)geo.setAttribute('soil',new T.Float32BufferAttribute(soil,1))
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
      const a=s*len*.5;ball(g,bronze,x,y+(vertical?a:0),z+(vertical?0:a),r,vertical?r*.41:r,vertical?r:r*.41)
      const band=(q,c,R,b)=>drum(g,c,x,y+(vertical?q:0),z+(vertical?0:q),r*R,b,ax,20)
      band(a*.7,iron,1.08,.031);band(a*.7,steel,1.086,.006);band(a,brass,1.025,.009)
      band(a+s*r*.382,iron,.44,.018);band(a+s*r*.51,bronze,.31,.024)
      drum(g,steel,x,y+(vertical?a+s*r*.66:0),z+(vertical?0:a+s*r*.66),.2*r,.024,ax,6)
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
    rod(g,iron,.035,a,[x,y+h*.14,z+.021])
    rod(g,brass,.029,[x,y+h*.14,z+.021],[x,y+h*.177,z+.026])
    rod(g,iron,.03,[x,y+h*.9,z+.135],b)
    let rim=new T.TorusGeometry(.17,.016,7,32)
    add(g,rim,wood,...b,-1.26)
    add(g,new T.TorusGeometry(.156,.0037,5,32),bronze,...b,-1.26)
    for(let j=0;j<3;j++){
      let a=tau*j/3
      const end=[x+.17*Math.cos(a),b[1]+.052*Math.sin(a),b[2]-.162*Math.sin(a)]
      rod(g,brass,.009,b,end)
      rod(g,bronze,.016,b,b.map((n,i)=>n+.4*(end[i]-n)))
      rod(g,iron,.018,end,end.map((n,i)=>n+.12*(b[i]-n)))
    }
    ball(g,brass,...b,.035)
  }
  function seat(g,x,y,z,deluxe=false){
    const w=deluxe?.55:.43,h=deluxe?.59:.23,top=y+(deluxe?.38:.405)
    // The stuffed pad and bent plywood back use their own swept superellipse.
    // The dish, welt and tacks are all evaluated on that same curved surface.
    function pad(back){
      const soft=!back||deluxe,W=w*.5,D=back?h*.5:.199,M=back?top:y+.049
      const centre=back?z+.244:z,n=32,ex=back?.44:.62
      const point=(u,v,b)=>{
        if(!back)return [x+W*u,M+b+.007*u*u+.004*v*v,centre+D*v]
        const rise=D*v+(deluxe?.055:.014)*(1-u*u)*Math.max(0,v)
        const d=b+(deluxe?.067:.038)*u*u
        return [x+W*u*(1-.04*v),M+rise*.984+d*.179,centre+rise*.179-d*.984]
      }
      const rim=a=>[Math.sin(a),Math.cos(a)].map(v=>Math.sign(v)*Math.pow(Math.abs(v),ex))
      const p=[],uv=[],idx=[],creases=[],geo=new T.BufferGeometry(),line=[]
      let shape=soft?[[.001,-.036],[.84,-.037],[.95,-.031],[1,-.012],[1,.013],[.967,.026],[.927,.027],[.874,.036],[.78,.041],[.63,.045],[.51,.036],[.41,.039],[.28,.043],[.001,.036]]:[[.001,-.024],[.66,-.023],[.95,-.022],[1,-.014],[1,.009],[.964,.018],[.63,.017],[.001,.016]]
      for(let i=0;i<shape.length;i++){
        let [r,a]=shape[i]
        for(let j=0;j<=n;j++){
          const [U,V]=rim(j*tau/n),u=r*U,v=r*V
          const fold=soft?Math.sin(j*2.93+1.3*r)*.0035*Math.pow(r,4):0
          const tuft=soft&&i>7?Math.exp(-60*((Math.abs(u)-.58)**2+(Math.abs(v)-.48)**2)):0
          p.push(...point(u,v,a+fold-.013*tuft))
          uv.push(.5+.47*u,.5+.47*v)
          creases.push(.5*tuft+(i===6&&soft?.54:0)+Math.max(0,v)*.08)
          if(i===5&&soft&&j<n)line.push(point(u,v,a+fold+.001))
          if(i&&j){const b=i*(n+1)+j;idx.push(b-n-2,b-n-1,b,b-n-2,b,b-1)}
        }
      }
      for(const [name,data,size] of [['position',p,3],['uv',uv,2],['soil',creases,1]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
      geo.setIndex(idx);geo.computeVertexNormals()
      add(g,geo,deluxe?leather:soft?tan:wood,0,0,0)
      if(soft){
        const path=new T.CatmullRomCurve3(line.map(p=>V(...p)),true)
        add(g,new T.TubeGeometry(path,48,.0037,5,true),deluxe?tan:leather,0,0,0)
        for(let i=0;i<48;i+=2){
          const a=path.getPointAt(i/48),b=path.getPointAt((i+.69)/48)
          rod(g,0xb39365,.00125,a.toArray(),b.toArray(),4)
        }
      }
      for(const s of sides)for(const j of sides){
        if(soft){
          const d=point(s*.58,j*.48,.036)
          drum(g,deluxe?bronze:leather,...d,.011,.01,back?'z':'y',10)
        }else drum(g,steel,...point(s*.813,j*.47,.02),.011,.012,'z',6)
      }
    }
    bevel(g,wood,x,y-.008,z,w*.938,.038,.365,.012)
    pad(false);pad(true)
    for(let s of sides){
      const side=x+s*w*.406
      pipe(g,deluxe?iron:wood,.021,[[side,y-.023,z+.106],[side,y+.042,z+.181],[side,y+.263,z+.24],[side,y+.469,z+.253]],10)
      drum(g,iron,side,y,z+.133,.033,.049,'x',12)
      drum(g,brass,side+s*.026,y,z+.133,.019,.017,'x',6)
      if(deluxe){
        const arm=x+s*.298
        rod(g,iron,.021,[x+s*.238,y,z-.081],[arm,y+.263,z-.08])
        rod(g,iron,.021,[arm,y+.261,z-.08],[arm,y+.28,z+.245])
        bevel(g,leather,arm,y+.303,z+.08,.09,.053,.36,.018)
        pipe(g,bronze,.016,[[side,y+.42,z+.25],[x+s*.24,y+.56,z+.35],[x+s*.24,y+.57,z+.51]],7)
        rod(g,tyre,.023,[x+s*.24,y+.57,z+.375],[x+s*.24,y+.57,z+.52])
        rod(g,bronze,.014,[side,y+.237,z+.253],[arm,y+.28,z+.245])
        for(let v of [-.066,.061,.202])drum(g,bronze,arm+s*.043,y+.302,z+v,.008,.011,'x',8)
        pipe(g,wood,.024,[[side,y+.25,z+.256],[side,y+.486,z+.26],[side*.97,y+.64,z+.281],[x+s*.139,y+.68,z+.282]],10)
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
      for(let dz of [-.08,.08]){
        drum(g,steel,x+s*.14,y+.164,z+dz,.032,.027,'y',6)
        drum(g,bronze,x+s*.14,y+.186,z+dz,.024,.017,'y',8)
      }
      drum(g,iron,x+s*.073,y,z+.166,.068,.046,'z',18)
      drum(g,steel,x+s*.073,y,z+.191,.051,.016,'z',18)
      drum(g,black,x+s*.073,y,z+.209,.028,.022,'z',6)
      pipe(g,black,.009,[[x+s*.06,y+.146,z-.09],[x+s*.038,y+.193,z+.05],[x+s*.083,y+.169,z+.176],[x+s*.074,y+.014,z+.216]],9)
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
    const front=dz(-.93)
    pipe(g,bronze,.016,[[0,.835,front],[0,1.067,front],[0,1.136,front+.034],[0,1.14,front+.103],[0,1.092,front+.13]])
    drum(g,brass,0,1.084,front+.13,.026,.021);drum(g,brass,0,.868,front,.043,.056)
    for(let s of sides){
      drum(g,bronze,s*.102,.87,front,.032,.084)
      drum(g,iron,s*.102,.86,front,.041,.016,'y',12)
      drum(g,brass,s*.102,.902,front,.024,.029,'y',6)
      rod(g,brass,.012,[s*.102-.036,.916,front],[s*.102+.036,.916,front])
      rod(g,brass,.01,[s*.102,.916,front-.035],[s*.102,.916,front+.035])
      drum(g,steel,s*.102,.928,front,.012,.013,'y',8)
      rod(g,bronze,.015,[s*.102,.869,front],[0,.869,front])
      gauge(g,s*.145,.785,dz(-1),.041)
      rod(g,bronze,.012,[s*.145,.785,dz(-1)],[s*.122,.785,dz(-.882)])
      pipe(g,iron,.009,[[s*.145,.748,dz(-1)],[s*.151,.687,dz(-1)],[s*.075,.608,dz(-.943)],[0,.59,dz(-.901)]],10)
      const pz=dz(-.315)
      pipe(g,leather,.026,[[s*.24,.322,pz],[s*.36,.47,pz],[s*.408,.72,pz],[s*.43,.844,pz],[s*.39,.875,pz],[s*.355,.824,pz],[s*.337,.67,pz]],12)
      box(g,bronze,s*.437,.798,pz,.021,.089,.069);drum(g,brass,s*.456,.793,pz,.018,.027,'x',6)
      ball(g,bronze,s*.356,.705,dz(-.532),.022,.038,.069)
      belt(g,s*.447,[.644,dz(.115),.096],[.624,pz,.048],2.45)
      for(const [h,z] of [[.644,dz(.115)],[.624,pz]]){
        drum(g,bronze,s*.407,h,z,.054,.044,'x',18)
        rod(g,iron,.015,[s*.41,h,z],[s*.276,.331,z])
      }
      box(g,iron,s*.275,.327,oz,.098,.113,L*1.61)
      spring(g,s*.262,.265,dz(-.68),.176)
      // Hinged saddle and anchor from strap to the underside of the bath.
      for(let j of [-1,1])drum(g,steel,s*.431,.8,pz+j*.035,.009,.033,'z',8)
      box(g,bronze,s*.318,.361,pz,.057,.082,.077)
      drum(g,steel,s*.353,.356,pz,.021,.026,'x',6)
      if(!short){
        // Return line, pressure bottle cradle and rigid feeds for both taps.
        pipe(g,iron,.011,[[s*.103,.858,front],[s*.124,.769,front],[s*.097,.471,dz(-.812)],[s*.11,.326,dz(-.737)],[s*.185,.309,dz(-.677)]],10)
        for(let z of [.203,.399]){
          rod(g,iron,.03,[s*.301,.322,z],[s*.503,.393,z],8)
          rod(g,steel,.013,[s*.457,.412,z],[s*.401,.578,z],8)
        }
        pipe(g,copper,.012,[[s*.51,.454,.096],[s*.498,.453,.054],[s*.439,.426,.018],[s*.368,.369,.036],[s*.279,.321,.024]],9)
        pipe(g,black,.014,[[s*.51,.454,.502],[s*.421,.452,.567],[s*.359,.41,.751],[s*.231,.54,1.069]],10)
        rod(g,iron,.036,[s*.266,.302,-.735],[s*.481,.231,-.737])
        rod(g,bronze,.02,[s*.262,.189,dz(-.68)],[s*.362,.231,-.737])
        drum(g,steel,s*.398,.231,-.737,.069,.094,'x',14)
      }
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
      rod(g,iron,.036,[s*.346,.423,.837],[s*.376,.553,.84])
      rod(g,steel,.039,[s*.38,.561,.837],[s*.387,.6,.849])
      pipe(g,iron,.017,[[s*.417,.802,.947],[s*.367,.819,.937],[s*.19,.724,1.074]],7)
      rod(g,bronze,.041,[s*.412,.765,.928],[s*.42,.81,.95])
      rod(g,iron,.034,[s*.351,.469,.832],[s*.218,.555,1.091])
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
    // Fabricated yoke and enclosed rack spanning the two suspended fork legs.
    bevel(g,green,0,.705,-.916,.323,.067,.115,.012)
    drum(g,bronze,0,.746,-.921,.07,.05,'y',16)
    rod(g,iron,.03,[0,.756,-.912],[0,.82,-.912])
    drum(g,iron,0,.282,-.927,.082,.192,'x',16)
    for(let s of sides){
      const x=s*.283
      box(g,green,x,.386,-.127,.062,.137,.983)
      for(let j=0;j<5;j++)drum(g,bronze,x+s*.038,.392,-.481+j*.187,.021,.019,'x',6)
      rod(g,iron,.043,[x,.418,-.544],[s*.112,.764,-.945])
      rod(g,green,.05,[x,.413,-.56],[s*.127,.724,-.917])
      rod(g,bronze,.014,[x+s*.024,.463,-.544],[s*.137,.756,-.91])
      pipe(g,black,.008,[[s*.238,.776,-.882],[s*.187,.638,-.833],[s*.236,.402,-.609],[s*.28,.326,-.281],[s*.308,.374,.285]],12)
      drum(g,bronze,s*.12,.701,-.927,.041,.067,'y',6)
      drum(g,iron,s*.12,.282,-.927,.066,.056,'x',12)
      drum(g,steel,s*.156,.282,-.927,.032,.034,'x',6)
      rod(g,steel,.013,[s*.118,.282,-.929],[s*.131,.355,-1.019])
      drum(g,bronze,s*.127,.355,-1.019,.022,.023,'x',6)
      rod(g,steel,.023,[s*.12,.282,-.926],[s*.12,.703,-.927])
      spring(g,s*.12,.517,-.927,.232,.046)
      rod(g,iron,.041,[s*.12,.282,-.926],[0,.282,-.926])
      rod(g,iron,.031,[x,.539,.596],[x,.364,.313])
      tank(g,s*.381,.624,.12,.072,.292,true)
      for(let h of [.523,.725])rod(g,iron,.023,[s*.263,h,.218],[s*.367,h,.134])
      pipe(g,bronze,.012,[[s*.381,.813,.12],[s*.373,.843,.126],[s*.346,.852,.216],[s*.314,.763,.248],[s*.236,.65,.254]],9)
      pipe(g,black,.013,[[s*.303,1.03,.19],[s*.356,.929,.251],[s*.339,.683,.289],[s*.342,.356,.286]],8)
      pipe(g,copper,.019,[[s*.381,.45,.12],[s*.365,.334,.085],[s*.312,.284,-.19],[s*.298,.341,-.412]])
      cog(g,s*.343,.346,.286,.095,bronze)
      drum(g,iron,s*.374,.512,.539,.099,.161,'x',20)
      cog(g,s*.357,.512,.539,.133,iron,22)
      drum(g,bronze,s*.437,.512,.539,.086,.071,'x',16)
      drum(g,steel,s*.476,.512,.539,.053,.041,'x',8)
      rod(g,bronze,.011,[s*.381,.31,.286],[s*.378,.403,.538],8)
      rod(g,steel,.027,[s*.39,.517,.543],[s*.241,.606,.928])
      drum(g,brass,s*.252,.742,-.894,.027,.063)
      rod(g,bronze,.014,[s*.252,.762,-.894],[s*.252,.823,-.720])
      rod(g,tyre,.022,[s*.252,.811,-.742],[s*.252,.845,-.617])
      rod(g,bronze,.015,[s*.292,.996,.23],[s*.32,1.121,.079]);ball(g,leather,s*.32,1.121,.079,.031)
      drum(g,bronze,s*.307,1.002,.232,.026,.047,'x',8)
      rod(g,iron,.038,[s*.271,.387,.235],[s*.259,.601,.243])
      pipe(g,bronze,.02,[[s*.31,.76,.699],[s*.511,.95,.723],[s*.583,1.044,.69],[s*.581,1.072,.492],[s*.554,1.049,.391]])
      box(g,wood,s*.581,1.066,.569,.095,.026,.139,.059)
      // Pressed splash guard, with a rolled bead on its outer edge.
      for(let i=-4;i<=4;i++){
        const a=i*.118,x=s*.579,y=.512+.543*Math.cos(a),z=.539+.543*Math.sin(a)
        box(g,green,x,y,z,.095,.012,.068,a)
        box(g,steel,x+s*.045,y,z,.005,.021,.068,a)
        if(i%4===0)rod(g,iron,.01,[x-s*.042,y,z],[s*.327,.727,.533])
      }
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
      for(let i=-3;i<=3;i++)box(g,steel,s*.147,.38,-.717+i*.032,.13,.008,.008)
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
        for(let j of sides){
          box(g,0xb39871,x+j*w*.185,y+.056,off,.006,.007,d*.345)
          box(g,0xb39871,x,y+.056,off+j*d*.172,w*.373,.007,.005)
        }
        const ax=x+s*w*.245
        box(g,bronze,ax,y,off,.043,.065,.11)
        drum(g,steel,ax+s*.018,y,off,.012,.123,'z',10)
        for(let j of sides)drum(g,brass,ax+s*.026,y,off+.039*j,.011,.029,'x',6)
      }
      // Cabinet pulls on the original top edge.
      const az=z-d*.5-.006
      pipe(g,brass,.009,[[x-.081,y,az],[x-.061,y-.032,az-.029],[x+.061,y-.032,az-.029],[x+.081,y,az]],9)
      for(let f of sides)drum(g,bronze,x+f*.081,y,az,.022,.014,'z',8)
      // Corner shoes and recessed countersinks under the old enamel.
      for(const f of sides){
        const u=x+s*w*.214,v=z+f*(d/2-.042)
        box(g,iron,u,y+.05,v,w*.06,.01,.066)
        box(g,iron,u,y,v+f*.037,w*.06,.095,.013)
        drum(g,steel,u,y+.063,v,.017,.018,'y',6)
        drum(g,bronze,u,y,v+f*.05,.014,.018,'z',8)
      }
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
    // Turned iron receiver and lower race. All rings share the insertion axis.
    const dark=0x322f2b,oxide=0x61472e,edge=0xb08958
    function turn(c,profile,n=48){sweep(g,c,0,0,0,profile,n)}
    turn(dark,[[.001,0],[.371,0],[.404,.013],[.428,.044],[.429,.103],[.415,.161],[.001,.161]])
    turn(steel,[[.393,.015],[.433,.028],[.436,.054],[.426,.056]])
    turn(iron,[[.42,.115],[.453,.123],[.455,.142],[.451,.149],[.418,.153],[.412,.164],[.408,.292],[.41,.318],[.389,.337],[.275,.337]])
    turn(iron,[[.265,.634],[.387,.634],[.407,.65],[.408,.785],[.412,.809],[.437,.812],[.442,.819],[.442,.842],[.434,.847],[.001,.847]])
    for(const y of [.159,.304,.637,.657,.667,.801])drum(g,y===.159?steel:dark,0,y,0,.412,.006,'y',48)
    // The two pairs of hands bear on a curved rail, clear of the inspection glass.
    pipe(g,bronze,.008,Array.from({length:25},(_,j)=>[.418*Math.sin((j-12)*pi/36),.399,.418*Math.cos((j-12)*pi/36)]),32)
    // Window jambs widen into the two turned rings, exposing a sunken
    // governor behind a common curved pane. The bronze liner follows the cut.
    drum(g,0xeddbb7,0,.486,0,.392,.309,'y',48,glass)
    drum(g,dark,0,.487,0,.142,.834,'y',24)
    for(const [y,r,h,c] of [[.349,.34,.03,bronze],[.384,.344,.043,brass],[.411,.299,.028,edge],[.442,.29,.031,dark],[.475,.276,.034,iron],[.51,.314,.026,dark],[.536,.325,.019,bronze],[.561,.319,.028,edge],[.581,.304,.015,0xffa852],[.605,.289,.039,copper],[.628,.326,.013,steel]]){
      drum(g,c,0,y,0,r,h,'y',48,c===0xffa852?shine:metal)
      if(y===.349||y===.51)for(let j=0;j<72;j++){
        const a=j*tau/72
        box(g,y===.349?brass:steel,Math.sin(a)*r,y,Math.cos(a)*r,.016,h,.013,0,a)
      }
    }
    // The upper gear is annular. A smaller pressure plate sits inside the
    // machined recess, keyed to the spindle by three short radial dogs.
    drum(g,dark,0,.874,0,.251,.097,'y',40)
    turn(bronze,[[.318,.943],[.32,.93],[.431,.93],[.447,.939],[.449,.985],[.441,1.001],[.318,1.001],[.313,.994],[.318,.943]])
    turn(iron,[[.003,.898],[.184,.898],[.2,.946],[.204,.976],[.199,.998],[.18,1.004],[.003,1.004]])
    for(let r of [.136,.188,.33,.403])ring(g,r<.2?bronze:edge,0,1.003,0,r,.004,'y',40)
    for(let j=0;j<48;j++){
      const a=j*tau/48,s=Math.sin(a),c=Math.cos(a)
      const at=(r,h,u=0)=>[s*r+c*u,h,c*r-s*u]
      box(g,oxide,...at(.366,1.001),.003,.003,j%4?.037:.061,0,a)
      if(j%2===0){
        box(g,j%4?bronze:oxide,...at(.437,.97),.072,.068,.058,0,a)
        box(g,edge,...at(.438,1.004),.069,.004,.049,0,a)
        drum(g,steel,...at(.376,.856),.012,.027,'y',6)
      }
      if(j%3===0){
        // Sectioned claw shoes wrap the bottom shoulder. Alignment with
        // each radial drain is fixed on the collar, independent of the lid.
        box(g,iron,...at(.43,.098),.076,.064,.044,0,a) // seat below flange
        box(g,steel,...at(.431,.051),.08,.075,.046,0,a)
        box(g,bronze,...at(.445,.076),.08,.01,.016,0,a)
        const b=a+pi/16,X=Math.sin(b),Z=Math.cos(b)
        rod(g,black,.024,[X*.418,.09,Z*.418],[X*.435,.09,Z*.435])
        rod(g,j%2?steel:bronze,.013,[X*.43,.09,Z*.43],[X*.442,.09,Z*.442],6)
        drum(g,iron,...at(.326,.411),.009,.019,'y',6)
      }
      if(j%4===0){
        drum(g,bronze,...at(.302,.469),.009,.114,'y',8)
        box(g,oxide,...at(.163,1.005),.004,.004,.04,0,a)
      }
      if(j%16===0){
        box(g,bronze,...at(.264,.963),.052,.024,.151,0,a)
        drum(g,steel,...at(.259,.98),.021,.025,'y',6)
      }
      if(j%8!==0)continue
      const path=[[-.084,.313],[-.064,.318],[-.05,.331],[-.045,.362],[-.045,.591],[-.05,.616],[-.065,.632],[-.084,.643]]
      for(const side of sides){
        const points=path.map(([d,y])=>at(.4,y,side*d))
        pipe(g,steel,.0054,points,12)
        const p=[],uv=[],idx=[],web=new T.BufferGeometry()
        for(let j=0;j<path.length;j++){
          let [d,h]=path[j],l=2*j
          p.push(...at(.405,h),...at(.4,h,side*d));uv.push(0,h*2,-d*2,h*2)
          if(j)idx.push(...(side===1?[l-1,l-2,l,l-1,l,l+1]:[l-2,l-1,l,l,l-1,l+1]))
        }
        web.setAttribute('position',new T.Float32BufferAttribute(p,3));web.setAttribute('uv',new T.Float32BufferAttribute(uv,2));web.setIndex(idx);web.computeVertexNormals()
        add(g,web,iron,0,0,0)
      }
      box(g,oxide,...at(.407,.484),.05,.649,.032,0,a)
      box(g,bronze,...at(.423,.483),.043,.634,.008,0,a)
      for(const h of [.183,.779]){
        box(g,bronze,...at(.415,h),.064,.062,.048,0,a)
        drum(g,steel,...at(.426,h+(h>.5?-.036:.036)),.019,.03,'y',6)
      }
      drum(g,iron,...at(.383,.892),.023,.101,'y',10)
      for(let r=0;r<7;r++)drum(g,steel,...at(.383,.853+r*.011),.026,.005,'y',10)
      // Hinge, pivot pin and folded bail, through-bolted into the upper ring.
      box(g,iron,...at(.431,.99),.094,.074,.068,0,a)
      rod(g,steel,.017,at(.434,1.027,-.052),at(.434,1.027,.052))
      pipe(g,steel,.011,[at(.438,1.026,-.036),at(.469,.97,-.036),at(.465,.875,-.03),at(.465,.875,.03),at(.469,.97,.036),at(.438,1.026,.036)],14)
      for(const u of [-.031,.031]){
        box(g,iron,...at(.46,.965,u),.032,.043,.03,0,a)
        rod(g,steel,.01,at(.472,.964,u),at(.48,.964,u),6)
      }
      const t=a+pi/6,X=Math.sin(t),Z=Math.cos(t),p=(r,h,d=0)=>[X*r+Z*d,h,Z*r-X*d]
      // Recessed hose coupling and graduated pressure gauge.
      for(const [y,r,front,c] of [[.233,.062,.413,dark],[.233,.057,.419,bronze],[.233,.037,.42,dark],[.233,.025,.421,0x11100e],[.734,.041,.417,dark],[.734,.036,.428,bronze],[.734,.03,.429,0xc8b389]]){
        rod(g,c,r,p(.399,y),p(front,y),20)
      }
      for(let j=0;j<8;j++){
        const angle=j*pi/4,up=Math.cos(angle),side=Math.sin(angle)
        rod(g,black,.0043,p(.417,.233+.047*up,.047*side),p(.421,.233+.047*up,.047*side),6)
        if(j!==4)rod(g,iron,.0014,p(.43,.734+.022*up,.022*side),p(.43,.734+.027*up,.027*side),5)
      }
      rod(g,black,.0025,p(.431,.729,-.004),p(.431,.751,.012),6)
      rod(g,bronze,.009,p(.414,.681),p(.414,.707))
    }
    drum(g,steel,0,1.013,0,.028,.023,'y',12)
    drum(g,brass,0,1.031,0,.019,.017,'y',6)
    return bake(g)
  }
  return {cars:[makeTub(),makeChair(),makeDoors()],combo:makeCombo(),core:makeCore()}
}
