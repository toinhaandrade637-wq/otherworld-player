// EP05 • scale and action doubles. Each performer is a single skinned draw.
// Front is −Z, side +1 is local +X. Limbs solve to a contact, feet to the floor.
// A seated root is the top of the cushion. Bench, pedals and hands share metres.
function makeActors(){
  const T=THREE, pi=Math.PI, tau=2*pi, v=(...args)=>new T.Vector3(...args), Y=v(0,1,0),down=v(0,-1,0),X=v(1,0,0),sides=[-1,1]
  const profiles=[
    ['阿野',1.816,.204,0xbf7e55,0x281e1b,0x29272b,0xc03824,0x343236],
    ['程希',1.659,.171,0xe9b491,0x201d24,0x292634,0xa12035,0x22202a],
    ['周之之',1.752,.176,0xf2bf97,0x623923,0xf0dcbc,0xd88f65,0xbb9f83],
    ['陈默',1.769,.189,0xe1a17b,0x1b2029,0x202e40,0x4880ad,0x262a38],
    ['林序',1.801,.196,0xe3b392,0x2b2324,0x7b8895,0xd1dae0,0x38414e],
    ['纪衡',1.781,.199,0xd49a6c,0xb33620,0xa53b20,0xf5953c,0x483d3a],
    ['木偶师傅',1.569,.221,0xb17037,0x53341f,0x455b51,0xbf8147,0x473c33],
    ['机械居民',1.074,.193,0xcf9253,0x533421,0x347372,0xe4b761,0x694733]
  ]
  const deep=0x201d1d,red=0xbd3526,gold=0xd99545,bone=0xf3e5cc,coal=0x322e2a,silver=0xb9c6cc,umber=0x713c21
  // Cotton twill sampled in garment space. A neutral swatch keeps faces,
  // hair and hard trims free of the cloth's weave. No extra draws per actor.
  const texel=new Uint8Array(256*256*4),raise=new Uint8Array(texel.length)
  for(let y=0,j=0;y<256;y++)for(let x=0;x<256;x++,j+=4){
    const thread=Math.sin((2*x-y)*pi/4)*.68+.32*Math.cos(y*pi)
    const dye=((Math.imul(x+257*y,33737)>>>3)%127)/127-.5
    const smooth=x<10&&y<10,f=smooth?255:Math.round(238+10*thread+13*dye)
    texel.set([f,f,f,255],j)
    raise.set(smooth?[125,247,0,255]:[125+thread*42,219-thread*15+dye*30,0,255],j)
  }
  function weave(arr,srgb){
    const t=new T.DataTexture(arr,256,256);if(srgb)t.colorSpace=T.SRGBColorSpace
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true
    t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t
  }
  const grain=weave(raise,false)
  const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,map:weave(texel,true),bumpMap:grain,bumpScale:.00038,roughnessMap:grain})
  fabric.userData.metres=.17
  const brass=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.36})
  const sphere=new T.SphereGeometry(1,10,7),fine=new T.SphereGeometry(1,18,12),cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,10)
  function actor([name,height,shoulder,skin,hair,coat,trim,pants],id){
    const puppet=id>5,female=id===1||id===2,scl=height/1.769,root=new T.Group(),bones=[]
    let part,seed=3491+id
    function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
    const p=[],n=[],rgb=[],uv=[],idx=[],si=[],sw=[]
    const position=v(),normal=v(),color=new T.Color(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3(),q=new T.Quaternion(),rot=new T.Euler()
    function joint(label){
      const b=new T.Bone();b.name=label;bones.push(b);root.add(b);part=bones.length-1;return b
    }
    function mesh(g,c,x,y,z,w=1,h=1,d=1,a=0,b=0,f=0){
      const first=p.length/3,at=g.attributes,cloth=!puppet&&(c===coat||c===pants||c===trim)
      if(a.isQuaternion)q.copy(a);else q.setFromEuler(rot.set(a,b,f))
      matrix.compose(position.set(x,y,z),q,normal.set(w,h,d));normalMatrix.getNormalMatrix(matrix)
      color.setHex(c)
      for(let j=0;j<at.position.count;j++){
        position.fromBufferAttribute(at.position,j).applyMatrix4(matrix)
        normal.fromBufferAttribute(at.normal,j).applyNormalMatrix(normalMatrix)
        const occl=(.975+.07*normal.y+.025*(rand()-.5))*(at.color?at.color.getX(j):1)
        p.push(position.x,position.y,position.z);n.push(normal.x,normal.y,normal.z)
        let dye=cloth?1.08:1,rose=0
        if(cloth){
          const {x,y,z}=position
          uv.push((x+.67*z)*5.88,(y-.31*z)*5.88)
          // Large directional stress folds are in the surface. Vary the
          // dye along the ridge rather than drawing black stripes over it.
          dye*=1+.047*Math.cos(x*43+z*25+y*17+id)+.029*Math.sin(y*138+z*59+x*27)
        }else{
          uv.push(.018,.018)
          if(c===skin&&!puppet&&bones[part].name==='头'){
           const {x,y,z}=position
           const cheek=(Math.abs(x)-.041)/.025,depth=(y+.028)/.016
           rose=Math.exp(-cheek*cheek-depth*depth)*Math.min(1,Math.max(0,-z*15))
           dye=1-.095*Math.max(0,-.04-y)*12
          }
        }
        rgb.push(color.r*occl*dye*(1+.08*rose),color.g*occl*dye*(1-.14*rose),color.b*occl*dye*(1-.10*rose))
        si.push(part,0,0,0);sw.push(1,0,0,0)
      }
      if(g.index)for(let i of g.index.array)idx.push(first+i)
      else for(let i=0;i<at.position.count;i++)idx.push(first+i)
    }
    const oval=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>mesh(sphere,c,x,y,z,w,h,d,rx,ry,rz)
    const box=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>mesh(cube,c,x,y,z,w,h,d,rx,ry,rz)
    const disk=(c,x,y,z,r,h,a='y')=>mesh(tube,c,x,y,z,r,h,r,a==='z'?pi/2:0,0,a==='x'?pi/2:0)
    function rod(c,r,u,w){
      const a=v(...u),b=v(...w),m=a.clone().lerp(b,.5),dir=b.sub(a),len=dir.length()
      mesh(tube,c,m.x,m.y,m.z,r,len,r,q.setFromUnitVectors(Y,dir.normalize()))
    }
    function profile(c,arr,res=14){
      const ps=[],is=[],g=new T.BufferGeometry()
      for(let j=0;j<arr.length;j++){
        let [y,w,d=w,z=0,x=0]=arr[j]
        for(let i=0;i<res;i++){
          const a=tau*i/res,jitter=1+(rand()-.5)*.025
          ps.push(x+Math.sin(a)*w*jitter,y,z+Math.cos(a)*d*jitter)
          if(j){let l=(j-1)*res+i,k=(j-1)*res+(i+1)%res;is.push(l,k,k+res,l,k+res,l+res)}
        }
      }
      g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(is);g.computeVertexNormals()
      mesh(g,c,0,0,0)
    }
    function braid(c,start,end,r){
      let a=v(...start),b=v(...end),p=a.clone().lerp(b,.5),dir=b.sub(a),len=dir.length()
      oval(c,p.x,p.y,p.z,r,len*.56,r*.69,q.setFromUnitVectors(Y,dir.normalize()))
    }
    // Sample a continuous surface once in bone coordinates. Preserve one
    // skinned draw call per performer and bake local contact shade per vertex.
    function sheet(c,cols,rows,fn,wrap=false,flip=false){
      const g=new T.BufferGeometry(),ps=[],ix=[],shade=[]
      const pitch=cols+(wrap?0:1)
      for(let j=0;j<=rows;j++)for(let i=0;i<pitch;i++){
        let [x,y,z,l=1]=fn(i/cols,j/rows)
        ps.push(x,y,z);shade.push(l)
        if(j>0&&i<cols){
         let a=(j-1)*pitch+i,b=(j-1)*pitch+(i+1)%pitch
         if(flip)ix.push(a,b+pitch,b,a,a+pitch,b+pitch)
         else ix.push(a,b,b+pitch,a,b+pitch,a+pitch)
        }
      }
      g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('color',new T.Float32BufferAttribute(shade,1));g.setIndex(ix)
      g.computeVertexNormals();mesh(g,c,0,0,0)
    }
    function sweep(c,points,widths,depth=1,steps=10,edges=6,guide=[0,0,1]){
      const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)))
      let prev=v(...guide),centers=[],U=[],W=[]
      for(let j=0;j<=steps;j++){
        const t=j/steps,dir=curve.getTangent(t),normal=prev.clone().cross(dir)
        if(normal.lengthSq()<.0001)normal.copy(dir).cross(X)
        normal.normalize();prev=dir.clone().cross(normal).normalize()
        const r=Array.isArray(widths)?interpolate(widths,t):widths
        centers.push(curve.getPoint(t));U.push(normal.multiplyScalar(r));W.push(prev.clone().multiplyScalar(r*depth))
      }
      sheet(c,edges,steps,(u,t)=>{
       const j=Math.round(t*steps),a=u*tau
       return [...centers[j].clone().addScaledVector(U[j],Math.sin(a)).addScaledVector(W[j],Math.cos(a)).toArray(),.9+.1*Math.cos(a)]
      },true,true)
    }
    function interpolate(arr,t){
     const q=t*(arr.length-1),i=Math.min(arr.length-2,Math.floor(q)),u=q-i
     return arr[i]+(arr[i+1]-arr[i])*u
    }
    root.name=name
    const hip=joint('骨盆')
    profile(pants,[[-.099,.07,.051],[-.089,.137,.084],[-.036,.166,.115],[.05,.154,.105],[.09,.14,.093]])
    const chest=joint('躯干')
    const w=shoulder,waist=female?.125:.148
    if(puppet)profile(coat,[[.02,.152,.112],[.08,.154,.12],[.102,waist+.005,.105],[.165,waist,.1],[.215,waist+.012,.119],[.259,w-.021,.118,-.01],[.315,w-.011,.12,-.014],[.36,w-.005,.125,-.011],[.393,w,.11],[.454,w+.004,.088],[.477,w-.018,.073],[.509,.074,.074]],18)
    else{
      const broad=id===0||id===3||id===5
      const folds=[.024,.054,.083,.095,.114,.122,.133,.15,.176,.206,.254,.308,.355,.39,.433,.457,.474,.492,.512]
      const widths=[.153,.158,.155,.15,waist+.008,waist+.02,waist+.015,waist+.018,waist+.014,waist+.022,w-.014,w-.008,w+.001,w+.004,w+.02,w+.012,w-.009,w-.053,.074]
      const deepth=[.111,.119,.114,.107,.111,.127,.123,.118,.116,.124,.125,.131,.134,.128,.118,.101,.084,.073,.063]
      const shoulderTaper=[.01,.008,.01,.015,.011,.018][id]
      sheet(coat,40,folds.length-1,(u,t)=>{
        const j=Math.round(t*(folds.length-1)),a=tau*u,sy=Math.sin(a),cz=Math.cos(a),y=folds[j]
        const grain=Math.sin(9*a+y*25+id)+.62*Math.cos(14*a-y*37)-.26*Math.sin(a*19+y*16)
        const drape=.0023+.0033*Math.exp(-((y-.18)**2)*96)
        const stress=y<.12?.12:y<.4?1:.49
        const ripple=stress*drape*grain*(cz>0?1:.63)
        const hem=.014*Math.sin(a*2.8+id)*Math.exp(-((y-.153)**2)*170)
        const dart=.85+.087*Math.cos(4*a+id*.64)+.085*grain*stress
        const slope=Math.max(0,(y-.355)*7)*Math.abs(sy)*shoulderTaper
        return [(widths[j]+ripple)*sy,y+hem-slope,(deepth[j]+ripple)*cz-.005,(broad?1.06:1.09)*dart]
      },true)
      // Air between jacket tail and trouser seat, with a split centre seam.
      // Lower the rear only, so the front edge clears bent thighs on a seat.
      if(id!==1){
        const hem=[.061,0,.093,.107,.066,.116][id]
        const cut=(u,t)=>{
          const a=u*tau,sn=Math.sin(a),cs=Math.cos(a),rear=Math.max(0,cs)
          const y=.06-t*(.053+hem*(.27+.73*rear))+.013*t*Math.sin(5*a+id)+.023*t*rear**19
          const fold=t*(.005*Math.sin(9*a-id)+.003*Math.cos(13*a+t*2))
          return [sn*(.16+t*.054+fold),y,cs*(.12+t*(.032+.018*rear)+fold),.8+.15*t+.051*sn]
        }
        sheet(coat,36,5,cut,true,true)
        sheet(id===2?trim:coal,36,2,(u,t)=>{
          const [x,y,z,k]=cut(u,.914+.086*t);return [1.007*x,y,1.007*z,k]
        },true,true)
      }
      for(let s of sides){
        const shoulderEdge=[[s*.003,.386,.121],[s*.073,.389,.115],[s*(w-.044),.409,.094],[s*w,.439,.038]]
        sweep(id===1||id===5?trim:deep,shoulderEdge,[.002,.006,.007,.002],.45,11,6)
        const sideSeam=[[s*.12,.094,.074],[s*(waist-.02),.161,.084],[s*(w-.044),.257,.089],[s*(w-.043),.293,.094],[s*(w-.025),.369,.074]]
        sweep(coat,sideSeam,[.002,.009,.008,.002],.67,11,6)
        sweep(deep,sideSeam.map(([x,y,z])=>[x+.006*s,y,z+.002]),.0019,.4,10,4)
        // Trouser belts, belt keepers and patch pockets below the jacket.
        box(deep,.096*s,.082,.098,.019,.065,.014,0,s*.58)
        box(coal,.105*s,.081,-.097,.018,.066,.016,0,-s*.59)
        for(let dy of [.064,.102])disk(silver,.096*s,dy,.106,.0036,.007,'z')
      }
    }
    profile(deep,[[.055,.161,.124],[.109,.16,.12]])
    box(silver,0,.082,-.129,.063,.038,.011);box(deep,0,.082,-.136,.044,.023,.006)
    profile(skin,[[.473,.068,.062],[.519,.052,.052],[.568,.048,.05],[.618,.05,.049]],20)
    if(!puppet){
      const collar=id===1?.549:id===0?.499:.522
      profile(coat,[[.451,.107,.075],[.474,.097,.083],[.49,.086,.078],[collar,.077,.069],[collar+.004,.073,.063],[collar+.002,.056,.055]],24)
      profile(trim,[[collar-.009,.078,.071],[collar-.004,.079,.071],[collar,.078,.069]],24)
      // Garment panels follow the torso ellipse. Topstitching and worn
      // piping are distinct from raised mechanical straps.
      const band=id===4?.008:id===2?.012:.016
      const sidePanel=(s,back=1)=>[[s*(w-.025),.448,-.053*back],[s*(w-.065),.425,-.086*back],[s*.088,.407,-.106*back],[s*.048,.390,-.117*back],[s*.015,.38,-.122*back]]
      for(let s of sides){
        const pts=sidePanel(s)
        if(id!==1&&id!==2){
          sweep(trim,pts,[.007,band,band,.006],.25,12,6)
          sweep(id===4?deep:red,pts.map(([x,y,z])=>[x,y-.022,z-.005]),[.002,.0038,.0035],.35,11,5)
          sweep(deep,pts.map(([x,y,z])=>[x,y-.015,z-.006]),.0016,.4,11,5)
        }
        sweep(trim,sidePanel(s,-1),[.003,.009,.008,.004],.38,9,5)
        const dart=[[s*.109,.11,-.077],[s*.104,.175,-.071],[s*.114,.243,-.09],[s*.141,.304,-.101],[s*(w-.031),.388,-.075]]
        sweep(deep,dart,.0032,.45,12,5)
        sweep(trim,dart.map(([x,y,z])=>[x-s*.006,y,z-.004]),.0019,.6,11,5)
        if(id!==2){
          const fold=[[s*.114,.158,-.07],[s*.091,.187,-.091],[s*.07,.212,-.111]]
          sweep(deep,fold,.005,.44,8,5)
          sweep(trim,fold.map(([x,y,z])=>[x,y+.003,z-.002]),.0018,.6,8,5)
          box(silver,s*.076,.202,-.111,.008,.014,.004,0,-s*.3,-s*.4)
        }
        for(let h of [.048,.119]){
          sweep(coat,[[s*.037,h,-.116],[s*.082,h+.012,-.099],[s*.13,h+.006,-.067]], [.002,.006,.0005],.5,6,5)
        }
      }
      const zip=[[0,.115,-.109],[0,.218,-.123],[0,.31,-.135],[0,.353,-.138],[0,.399,-.113],[0,.449,-.094],[0,.486,-.086],[0,collar,-.071]]
      sweep(deep,zip,.006,.48,20,8)
      const line=new T.CatmullRomCurve3(zip.map(p=>v(...p)))
      for(let j=0;j<29;j++){
        const p=line.getPointAt(.044+j*.031)
        box(id===1?gold:silver,(j%2?1:-1)*.0018,p.y,p.z-.0025,.005,.0032,.0017)
      }
      box(silver,0,.438,-.102,.012,.019,.004)
      mesh(new T.TorusGeometry(.006,.0015,4,9),gold,0,.427,-.107)
      if(id!==1&&id!==2){
        const x=.085,y=.335,z=-.125
        disk(deep,x,y,z,.027,.008,'z')
        mesh(new T.TorusGeometry(.022,.0023,5,18),trim,x,y,z-.005)
        for(let j=0;j<3;j++)box(j===0?trim:bone,x-.009+j*.009,y,z-.006,.004,.015,.002,0,0,-.23)
      }
      if(id===1){
        profile(pants,[[-.115,.205,.151],[-.097,.201,.146],[.047,.162,.118]])
        profile(trim,[[-.103,.206,.154],[-.089,.205,.149]])
        for(let j=0;j<3;j++){
          const h=.405-.055*j,z=[-.111,-.139,-.135][j]
          sweep(red,[[-.071,h,z+.011],[-.031,h+.002,z],[.008,h,z-.003],[.035,h,z],[.069,h+.005,z+.009]],[.001,.0045,.004,.001],.8,12,6)
          disk(gold,.025,h,z-.005,.006,.007,'z')
        }
        disk(gold,-.109,.133,-.095,.039,.02,'z');disk(coal,-.109,.133,-.109,.026,.012,'z')
        for(let i=0;i<8;i++)box(gold,-.109+.04*Math.sin(i*pi/4),.133+.04*Math.cos(i*pi/4),-.095,.012,.012,.019,0,0,-i*pi/4)
      }else if(id===2){
        for(let j=0;j<3;j++){
          const y=.455+j*.021
          sweep(j===1?0xe6a980:trim,[[-.092,y+.025,.006],[-.068,y,-.062],[.032,y-.015,-.104],[.09,y+.002,-.067],[.084,y+.027,.023]],.023,.72,15,8)
        }
        for(let i of [-1,1]){
          const tail=[[.056,.444,-.113],[.065,.414,-.122],[.07+i*.013,.365,-.139],[.067+i*.028,.313+i*.024,-.134]]
          sweep(i===-1?0xf2d3b4:trim,tail,[.013,.022,.02,.014],.18,9,6)
          sweep(bone,tail.map(([x,y,z])=>[x+i*.012,y,z-.005]),.0019,.6,7,5)
        }
        oval(trim,.055,.432,-.113,.026,.029,.024)
      }else if(id===3||id===5){
        for(let j=0;j<3;j++){
         const y=.406+j*.031
         sweep(id===5&&j===0?0x853521:coat,[[-.094,y+.041,-.009],[-.131,y,.058],[0,y-.017,.134],[.131,y,.058],[.094,y+.041,-.009]],[.002,.036,.04,.036,.002],.91,18,8,[0,1,0])
        }
        for(let s of sides){
         const path=[[s*.074,.457,-.071],[s*.052,.422,-.109],[s*.039,.38,-.139],[s*.04,.346,-.148]]
         sweep(bone,path,.0025,1,10,5)
         disk(gold,s*.04,.341,-.148,.0035,.016)
        }
      }else if(id===4){
        for(let s of sides)rod(trim,.013,[s*.071,.488,-.069],[0,.396,-.134])
        oval(deep,0,.411,-.134,.016,.04,.009)
      }
    }else{
      profile(umber,[[-.105,.187,.147],[.044,.17,.14],[.181,.154,.126],[.33,.17,.143]])
      for(let s of sides){
        rod(umber,.023,[s*.112,.31,-.109],[s*.14,.48,-.067])
        disk(gold,s*.116,.313,-.124,.014,.008,'z')
      }
      box(coal,0,.164,-.132,.186,.092,.024)
      for(let j=0;j<3;j++)box(j===1?gold:trim,-.053+j*.051,.214,-.139,.021,.113,.014,0,0,.08*j)
      box(umber,0,.16,-.15,.171,.076,.012)
    }
    const skull=joint('头')
    if(!puppet){
      const faceWidth=[1.03,.93,.949,.958,.97,.995][id],jaw=[1.08,.88,.93,.97,.98,1][id]
      const brow=[-.002,.001,.003,-.002,.002,.002][id],tilt=[.001,.002,.0003,-.001,.001,.002][id]
      const iris=[0x62351f,0x713f37,0x8a5637,0x354658,0x5e4532,0x845029][id]
      const lips=female?(id===1?0xa24449:0xba6357):id===0?0x814937:0xa96250
      const shadow=female?0x894a39:0x683c2d,lipLine=female?0x6e3133:0x643326
      // Horizontal skull sections, from chin to crown. A continuous nose
      // bridge, nostril wings, cheek planes, eye recess and brow share normals.
      const keys=[[-.113,.008,.036,-.033],[-.108,.029,.052,-.036],[-.101,.041,.058,-.033],[-.086,.052,.078,-.019],[-.073,.063,.087,-.011],[-.047,.073,.099,-.001],[-.021,.080,.107,.002],[.003,.079,.110,.006],[.028,.080,.109,.006],[.061,.078,.105,.008],[.09,.064,.087,.011],[.114,.037,.051,.012],[.122,.002,.004,.011]]
      const section=y=>{
        let i=1;while(i<keys.length-1&&keys[i][0]<y)i++
        const a=keys[i-1],b=keys[i],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])))
        const m=k=>a[k]+(b[k]-a[k])*t
        return [m(1)*faceWidth*(1+(jaw-1)*Math.max(0,Math.min(1,(-y-.022)*17))),m(2),m(3)]
      }
      function gauss(x,y,w,h){return Math.exp(-(x*x/(w*w)+y*y/(h*h)))}
      function relief(x,y){
        const a=Math.abs(x)
        let n=(female?.011:.013)*gauss(x,y+.008,.009,.028)+.017*gauss(x,y+.027,.011,.009)
        n+=.008*gauss(a-.012,y+.031,.007,.005)-.002*gauss(a-.008,y+.036,.004,.002)
        n+=.005*gauss(a-.037,y+.023,.025,.018)-.0052*gauss(a-.033,y-.002,.021,.012)
        n+=.003*gauss(a-.033,y-.018,.025,.009)+.003*gauss(x,y+.054,.027,.013)
        n+=.002*gauss(x,y+.084,.018,.011)
        return n
      }
      function front(x,y){
        const [w,d,z]=section(y)
        return z-d*Math.pow(Math.max(0,1-(x/w)**2),.385)-relief(x,y)
      }
      sheet(skin,104,62,(u,t)=>{
        const a=u*tau,y=-.113+.235*t,[w,d,z]=section(y),x=w*Math.sin(a),b=Math.cos(a)
        const Z=b<0?front(x,y):z+d*b
        const occl=.99-.12*gauss(Math.abs(x)-.031,y-.002,.025,.013)-.22*gauss(x,y+.036,.013,.005)-.14*gauss(x,y-.063,.092,.021)-.15*gauss(x,y+.107,.056,.008)
        return [x,y,Z,occl]
      },true)
      for(let s of sides){
        const ear=s*.078*faceWidth
        oval(skin,ear,-.016,.001,.013,.028,.015,0,0,-s*.17)
        oval(female?0xc27c65:0xaf6b53,ear+s*.009,-.015,-.006,.004,.017,.009)
        sweep(skin,[[ear+s*.006,-.033,-.004],[ear+s*.012,-.009,.003],[ear+s*.009,.006,-.007],[ear,-.001,-.011]],.0024,1,8,5,[1,0,0])
        const ex=s*(female?.031:.032),ey=.001,ew=female?.017:.0158
        const eye=(t,h=0,offset=0)=>{
          const x=ex+s*t*ew,y=ey+t*tilt*.62+h,z=front(x,y)-.0017-.0028*(1-t*t)-offset
          return [x,y,z]
        }
        const top=t=>(female?.0075:.0061)*(1-t*t),bottom=t=>-(female?.0052:.0048)*(1-t*t)
        sheet(0xe8ded0,18,4,(u,w)=>{
          const t=u*2-1;return [...eye(t,bottom(t)*(1-w)+top(t)*w),.82+.18*Math.sin(pi*w)]
        },false,s===1)
        // Iris, limbal rim, pupil and highlights are clipped to the lid opening.
        for(let [r,c,d] of [[.0065,deep,.0005],[.0057,iris,.0007],[.0034,0x1e1718,.00095]]){
          sheet(c,16,5,(u,h)=>{
            const t=(u*2-1)*r/ew,a=Math.sqrt(Math.max(0,1-(2*u-1)**2))*r
            const hi=Math.min(a,top(t)),lo=Math.max(-a,bottom(t))
            return [...eye(t,lo+(hi-lo)*h,d),.88+.33*(1-h)]
          },false,s===1)
        }
        oval(0xfffbf0,...eye(-s*.139,.002,.00144),.00118,.00104,.00073)
        const points=fn=>Array.from({length:9},(_,i)=>fn(i*.25-1))
        sweep(female?0x392323:0x462e26,points(t=>eye(t,top(t),.0009)),[.0005,.0011,.00136,.0014,.00042],.69,14,6)
        sweep(skin,points(t=>eye(t,bottom(t)-.0003,.0004)),[.0002,.0012,.0013,.0004],.74,12,5)
        const line=points(t=>{
          const x=ex+s*t*.020,y=.017+brow+.0022*Math.cos((t-.09)*2.1)+tilt*t*.3
          return [x,y,front(x,y)-.001]
        })
        sweep(hair,line,[.0011,female?.0021:.0032,.0024,.00035],.46,13,6)
        oval(shadow,s*.009,-.034,front(s*.009,-.034)-.0007,.003,.0011,.001,0,s*.07,s*.18)
      }
      const mouth=t=>-.055+(id===5?.0038:id===2?.0026:.0008)*t*t
      for(let h of [-1,1])sheet(h===1?lips:female?0xc06d64:0xaf725d,25,4,(u,w)=>{
        const t=u*2-1,x=t*(female?.022:.023),y=mouth(t)+h*w*(1-t*t)*(h===1?.0034+.0018*Math.sin(5*t)**2:.0048)
        return [x,y,front(x,y)-(.001+.0026*Math.sin(w*pi))*(1-t*t),.87+.12*w]
      },false,h===1)
      sweep(lipLine,Array.from({length:11},(_,i)=>{let t=i*.2-1,x=t*(female?.022:.023),y=mouth(t);return [x,y,front(x,y)-.00155*(1-t*t)]}),[.00015,.0007,.00075,.00012],.73,12,5)
      // Swept scalp and individual tapered locks share the temple and nape.
      const shine=[0x47332c,0x433748,0x92583d,0x344150,0x544137,0xdf5a2f][id]
      const wh=.087*faceWidth,hh=id===0||id===5?.126:.116
      const scalp=(a,t,extra=0)=>{
        const side=Math.sin(a),b=Math.cos(a),max=1.64+.48*b+.086*Math.sin(a*3+id)
        const r=t*max
        return [(wh+extra)*side*Math.sin(r),.027+(hh+extra)*Math.cos(r),.006+(.117+extra)*b*Math.sin(r)]
      }
      sheet(hair,48,18,(u,t)=>scalp(tau*u,.001+t*.999),true,true)
      for(let j=0;j<28;j++){
        const angle=(j+.5)*tau/28,flow=(id===5?.5:id===0?-.51:.31)*(.7+rand()*.45),tail=.96+.15*rand()
        const pts=Array.from({length:7},(_,m)=>{
          const f=m/6,a=angle+flow*(1-f)
          return scalp(a,.075+(tail-.075)*f,.001+.007*Math.sin(pi*f))
        })
        const guide=[Math.sin(angle),.3,Math.cos(angle)]
        sweep(hair,pts,[.002,.009,.014,.013,.0005],.40,10,6,guide)
        if(j%3!==0)sweep(shine,pts.map(([x,y,z],i)=>[x+guide[0]*.005,y+.003,z+guide[2]*.005]),[.0001,.0007,.0014,.0003],.45,8,4,guide)
      }
      // A tapered nape joins the hairline to the neck. Keep the ears free.
      if(id!==2&&id!==3)for(let j=-6;j<=6;j++){
        const x=.0113*j,z=.111-.00095*j*j,fall=.087+.011*Math.cos(j*2+id)-.00062*j*j
        const path=[[x*.78,.065,z-.004],[x,.009,z+.007],[x*1.045,-.046,z],[x*.97,-fall,z-.019]]
        sweep(hair,path,[.008,.012,.011,.001],.73,9,6)
        if(j%2===0)sweep(shine,path.map(([a,b,c])=>[a,b,c+.006]),[.0002,.00094,.00053,.0001],.5,6,4)
      }
      for(let s of sides){
        if(id===1||id===2||id===3){
          const length=id===1?.139:id===2?.24:.118
          for(let j=0;j<8;j++){
            const z=-.051+j*.018,extent=length*(.88+rand()*.19)
            const pts=[[s*.044,.109,z*.53],[s*.079,.063,z],[s*.086,-.012,z],[s*.084,-extent*.61,z+.012],[s*(.068+rand()*.023),-extent,z+.025]]
            sweep(hair,pts,[.006,.016,.019,.017,.0009],.66,13,7,[s,0,0])
            sweep(shine,pts.map(([x,y,z])=>[x+s*.012,y,z]),[.0002,.00068,.001,.00014],.5,9,4,[s,0,0])
          }
        }
        if(id===1){disk(gold,s*.097,-.046,-.037,.007,.01,'x');oval(red,s*.101,-.062,-.037,.005,.013,.005)}
      }
      const fringe=[.067,.045,.063,.036,.052,.056][id]
      for(let j=0;j<12;j++){
        const t=(j-5.5)/5.5,dx=t*.077*faceWidth,fall=fringe+.012*rand()-.025*t*t+.012*Math.sin(t*3+id)
        const z=front(dx,fall)-.007
        const pts=[[dx*.36+(id===5?-.033:.035),.13,-.031],[dx*.63+(id===5?-.025:.024),.102,-.079+.026*t*t],[dx+(id===5?-.009:.009),.074,-.102+.037*t*t],[dx,fall,z]]
        sweep(hair,pts,[.004,.017,.013,.0005],.55,12,7)
        if(j%2===0)sweep(shine,pts.map(([x,y,z])=>[x+.003,y,z-.006]),[.0002,.001,.00035],.5,10,4)
      }
      if(id===0)sweep(0x8a4634,[[-.052,-.025,front(-.052,-.025)-.001],[-.048,-.033,front(-.048,-.033)-.001],[-.044,-.039,front(-.044,-.039)-.001]],[.00015,.001,.0002],.6,5,4)
      if(id===1){
        disk(red,-.069,.059,-.077,.017,.009,'z')
        disk(gold,-.069,.059,-.083,.008,.006,'z')
        for(let i=0;i<8;i++){const a=tau*i/8;box(gold,-.069+.016*Math.sin(a),.059+.016*Math.cos(a),-.083,.003,.006,.003,0,0,-a)}
      }
      if(id===2||id===3){
        const len=id===2?.338:.191
        for(let j=-5;j<=5;j++){
          const x=.014*j,z=.08-.00076*j*j
          const pts=[[x*.71,.09,z],[x,.011,z+.041],[x*1.13,-len*.42,z+.063],[x*1.22,-len*.78,z+.077],[x*1.1,-len+.012*Math.abs(j),z+.072]]
          sweep(hair,pts,[.015,.024,.023,.018,.0005],1.23,12,8)
          if(j%2)sweep(shine,pts.map(([x,y,z])=>[x,y,z+.026]),[.0001,.0012,.0006,.0001],.8,9,4)
        }
      }
      if(id===3){
        mesh(new T.TorusGeometry(.109,.012,6,20,pi),coal,0,.039,.003,1,1,1)
        for(let s of sides){
          disk(deep,s*.102,-.006,0,.052,.047,'x')
          disk(trim,s*.127,-.006,0,.043,.015,'x')
          disk(coal,s*.137,-.006,0,.031,.012,'x')
          disk(silver,s*.146,-.006,0,.013,.008,'x')
        }
      }
      if(id===4){
        for(let s of sides){
          mesh(new T.TorusGeometry(.027,.0019,6,22),silver,s*.033,.002,-.113,1,.82,1,0,-s*.21)
          rod(silver,.002,[s*.059,.009,-.108],[s*.089,.011,.008])
        }
        rod(silver,.0019,[-.008,.009,-.119],[.008,.009,-.119])
      }
    }else{
      profile(skin,[[-.132,.024,.033,-.039],[-.116,.056,.068,-.028],[-.079,.082,.087,-.009],[-.034,.095,.108],[.016,.094,.111],[.047,.093,.11],[.09,.083,.087],[.12,.058,.062],[.138,.01,.015]],22)
      for(let s of sides){
        disk(deep,s*.043,.004,-.102,.027,.025,'z');disk(gold,s*.043,.004,-.119,.021,.016,'z');disk(coal,s*.043,.004,-.131,.011,.011,'z')
        disk(bone,s*.041,.009,-.138,.004,.005,'z');disk(gold,s*.105,-.015,0,.025,.023,'x')
        box(umber,s*.062,-.086,-.075,.006,.052,.006,.29,-s*.35)
      }
      oval(umber,0,-.032,-.117,.016,.011,.015)
      oval(coal,0,-.064,-.101,.025,.004,.004)
      disk(umber,0,.076,0,.123,.043);disk(gold,0,.064,0,.135,.013)
      mesh(fine,coat,0,.091,0,.119,.09,.112)
      disk(gold,0,.187,0,.022,.026)
      if(id===6){
        for(let s of sides)oval(bone,s*.036,-.052,-.108,.048,.015,.019,0,-s*.35,-s*.208)
        oval(0xa89571,0,-.123,-.066,.051,.052,.031)
      }
    }
    const limbs=[]
    for(let s of sides){
      const side=s<0?'右':'左'
      const upper=joint(side+'上臂')
      profile(coat,[[-.105,.073,.073],[-.058,.079,.081],[-.017,.076,.081],[.013,.072,.076],[.034,.062,.066],[.05,.047,.049],[.058,.028,.03],[.06,.001,.001]],16)
      profile(coat,[[-.305,.05,.051],[-.265,.058,.066],[-.242,.057,.062],[-.226,.065,.066],[-.208,.058,.064],[-.122,.07,.075],[-.072,.075,.074],[0,.067,.073]])
      profile(trim,[[-.099,.074,.078],[-.095,.076,.079],[-.083,.079,.083],[-.079,.079,.083]],18)
      profile(id===2?0xd4af8f:red,[[-.113,.072,.077],[-.108,.075,.079]],16)
      if(!puppet){
       const sidePath=[[s*.038,.044,-.029],[s*.069,.004,-.031],[s*.072,-.072,-.035],[s*.064,-.14,-.032],[s*.053,-.245,-.022]]
       sweep(trim,sidePath,.00186,.6,11,5,[s,0,0])
       disk(deep,s*.065,-.156,.001,.035,.009,'x')
       mesh(new T.TorusGeometry(.03,.0018,4,14),trim,s*.07,-.156,0,1,1,1,0,1.57)
       for(let j=0;j<=id%3;j++)box(bone,s*.071,-.157,(j-id%3*.5)*.012,.003,.021,.006,.18)
       for(let j=0;j<3;j++){
        let y=-.243-.019*j
        sweep(coat,[[s*.048,y+.017,-.019],[s*.025,y-.007,-.053],[0,y,-.06],[-s*.041,y+.01,-.032]],[.002,.007,.005,.001],.6,8,5)
       }
      }
      if(!puppet){
       // Compression gathers at the elbow, over the single-weight seam.
       for(let j=0;j<3;j++){
        let h=-.247-j*.021
        sweep(coat,[[s*.042,h-.013,.04],[s*.018,h+.008,.060],[-s*.011,h+.019,.061],[-s*.044,h,.038]],[.001,.009,.007,.002],.63,8,6)
       }
       // A tapered set-in sleeve cap overlaps the rear armhole.
       profile(coat,[[-.093,.074,.077,.002],[-.073,.081,.085,.001],[-.038,.081,.082],[.002,.078,.08],[.025,.067,.071],[.039,.052,.059],[.049,.037,.038]],20)
      }
      const fore=joint(side+'前臂')
      oval(puppet?gold:coat,0,0,0,.059,.058,.062)
      if(puppet){
        disk(skin,0,-.147,0,.042,.237)
        for(let h of [-.063,-.23])disk(gold,0,h,0,.047,.026)
      }else{
        profile(id===0?skin:coat,[[-.257,.033,.032],[-.21,.038,.038],[-.15,.043,.045],[-.096,.054,.05],[-.054,.055,.058],[0,.053,.056]])
        profile(coat,[[-.061,.057,.059],[-.056,.059,.061],[-.021,.061,.063],[.004,.06,.061]],16)
        profile(trim,[[-.083,.055,.057],[-.079,.057,.058],[-.051,.061,.063],[-.048,.058,.061]],16)
        disk(deep,0,-.216,0,.043,.042)
        if(s===-1){
          disk(gold,0,-.232,0,.045,.007);disk(gold,0,-.201,0,.045,.007)
          disk(deep,-.04,-.216,0,.021,.015,'x');disk(red,-.051,-.216,0,.014,.01,'x')
        }
      }
      const hand=joint(side+'手'),digits=[]
      // The palm and fourteen phalanges share a real wrist pivot. Closed
      // fingers wrap around the tool centre. Resting hands uncurl separately.
      const palm=puppet?umber:skin
      profile(palm,[[-.028,.011,.029,.001,s*.023],[-.018,.016,.037,0,s*.024],[.012,.021,.039,0,s*.022],[.039,.023,.035,0,s*.014],[.064,.021,.029,0,s*.003],[.074,.018,.022,0,0]],12)
      oval(palm,0,.052,0,.024,.023,.032)
      for(let j=0;j<5;j++){
        const thumb=j===4
        const title=side+['食指','中指','无名指','小指','拇指'][j]
        const lengths=thumb?[.037,.031]:[[.034,.023,.017],[.038,.025,.018],[.035,.023,.017],[.028,.018,.016]][j]
        const radius=thumb?.0127:j===3?.0082:.009
        const chain=[]
        let parent=hand
        for(let h=0;h<lengths.length;h++){
          const bone=joint(title+(h+1)),len=lengths[h],r=radius*(1-h*.075)
          parent.add(bone);parent=bone;chain.push(bone)
          profile(palm,[[-len,.89*r],[-len+.003,r],[-len*.46,r*.97],[-.006,r*1.08],[0,r]],7)
          oval(puppet?gold:palm,0,0,0,r*1.08,r*.98,r*1.02)
          if(h===lengths.length-1){
           oval(palm,0,-len,0,r*.9,r*.84,r*.94)
           if(!puppet)oval(id===1?0x612f34:female?0xe1aaa0:0xd79d84,s*r*.82,-len*.67,0,.0016,.006,.0056)
          }
        }
        digits.push({j,thumb,lengths,chain})
      }
      function close(amount){
        for(const {j,thumb,lengths,chain} of digits){
          for(let h=0;h<chain.length;h++){
            const bone=chain[h]
            if(h)bone.position.set(0,-lengths[h-1],0)
            else if(thumb)bone.position.set(s*.008,.038,-.024)
            else bone.position.set(s*.025,-.017+(j===3?.006:0),(j-1.5)*.0182)
            if(thumb)bone.rotation.set(h?-.4-.28*amount:.27-.11*amount,0,-s*(h?.26:.54+amount*.38))
            else bone.rotation.set(h?0:(1.5-j)*.045*(1-amount),0,-s*([.11,.22,.11][h]+[.18,1.17,1.02][h]*amount+j*.035))
          }
        }
      }
      const thigh=joint(side+'大腿')
      oval(pants,0,-.029,0,.089,.101,.109)
      profile(pants,[[-.452,.06,.063],[-.421,.066,.077],[-.384,.071,.073],[-.36,.071,.076],[-.348,.077,.079],[-.276,.079,.088],[-.14,.093,.108],[-.084,.092,.109],[0,.085,.087]])
      if(!puppet){
        rod(trim,.006,[s*.092,-.072,.01],[s*.074,-.362,.003])
        if(id!==2&&id!==4){
          box(pants,s*.09,-.207,0,.039,.153,.132)
          box(coal,s*.109,-.164,0,.02,.052,.137)
          box(trim,s*.122,-.174,0,.008,.021,.033)
        }
      }
      const shin=joint(side+'小腿')
      oval(puppet?gold:pants,0,0,0,.068,.071,.078)
      if(!puppet){
        profile(id===0?skin:pants,[[-.444,.042,.046],[-.383,.044,.054],[-.354,.05,.056],[-.336,.044,.053],[-.228,.058,.069,.012],[-.171,.068,.077,.012],[-.092,.064,.066],[0,.063,.069]])
        if(id===1||id===3)disk(deep,0,-.344,0,.056,.14)
        if(id!==0){
          for(const [h,r] of [[-.024,.073],[-.072,.07],[-.25,.06]]){
            sweep(pants,[[s*r*.91,h+.016,r*.4],[s*r*.5,h-.01,r*.92],[0,h-.015,r*1.09],[-s*r*.65,h+.006,r*.85]], [.002,.008,.007,.002],.59,8,5)
          }
        }
        if(id===0)rod(0xa15e3a,.003,[s*.021,-.22,-.055],[s*.046,-.165,-.047])
      }else{
        disk(umber,0,-.232,0,.055,.371)
        for(let y of [-.085,-.353])disk(gold,0,y,0,.061,.058)
        disk(gold,s*.065,0,0,.042,.04,'x')
        disk(coal,s*.081,0,0,.024,.025,'x')
      }
      const shoe=joint(side+'鞋')
      oval(deep,0,-.068,-.047,.064,.021,.142)
      if(id===0){
        oval(skin,0,-.03,-.043,.057,.037,.129)
        oval(deep,0,-.023,-.084,.064,.043,.052)
        oval(red,0,.012,-.079,.05,.013,.023)
      }else{
        oval(id===2?bone:coal,0,-.034,-.042,.061,.054,.138)
        oval(id===2?bone:coal,0,.013,.004,.057,.068,.078)
        for(let j=0;j<3;j++)rod(trim,.004,[-.032,.023-j*.006,-.056-j*.019],[.032,.023-j*.006,-.056-j*.019])
      }
      limbs.push({s,upper,fore,hand,thigh,shin,shoe,close})
    }
    const g=new T.BufferGeometry()
    for(let [k,a,size] of [['position',p,3],['normal',n,3],['color',rgb,3],['uv',uv,2],['skinWeight',sw,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,size))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setIndex(idx)
    const body=new T.SkinnedMesh(g,puppet?brass:fabric)
    root.add(body)
    body.name=name+' · 排演';body.bind(new T.Skeleton(bones))
    body.castShadow=body.receiveShadow=true;body.boundingSphere=new T.Sphere(v(0,.6,0),1.62)
    root.scale.setScalar(scl)
    // The bones share the performer's coordinates. Each paired rigid segment
    // is aimed analytically, preserving length without accumulating rotations.
    function aim(b,a,z){b.position.copy(a);b.quaternion.setFromUnitVectors(down,z.clone().sub(a).normalize())}
    function solve(A,B,C,a,goal,hint,l1,l2){
      const dir=goal.clone().sub(a),d=Math.min(l1+l2-.0002,Math.max(.007+Math.abs(l1-l2),dir.length()))
      dir.normalize()
      const t=(d*d+l1*l1-l2*l2)/(2*d),mid=hint.addScaledVector(dir,-dir.dot(hint)).normalize().multiplyScalar(Math.sqrt(Math.max(0,l1*l1-t*t))).addScaledVector(dir,t).add(a)
      const end=a.clone().addScaledVector(dir,d)
      aim(A,a,mid);aim(B,mid,end);C.position.copy(end)
      C.quaternion.copy(B.quaternion)
    }
    function pose(mode='stand',phase=0,grade=0,crouch=0){
      const seated=mode.indexOf('sit')===0,push=mode==='push',pull=mode==='pull',load=mode==='sitLoad',brake=mode==='brake'||mode==='sitBrake'
      const walk=mode==='walk'||push||pull||mode==='carry'||mode==='brace',stride=Math.sin(phase),rise=walk?Math.cos(phase):0
      const idle=mode==='stand'&&!puppet,freeStep=mode==='walk'&&!puppet,weight=[-.8,.94,-.68,.71,-.8,.65,0,0][id]
      const scoop=mode==='collect'
      const y=scoop?.419:idle?.941+.003*id:mode==='repair'?.512:seated?.099:push?.8-crouch:pull?.90:mode==='brace'?.865:brake?.818:walk?.918+.015*rise*rise:.958
      const lean=scoop?-1.045:mode==='repair'?-.89:push?-.58:pull?-.19:mode==='brace'?-.31:brake?(seated?-.068:-.45):seated?-.086:walk?-.113:-.019
      hip.position.set(idle?.043*weight:freeStep?.018*rise:0,y,0);chest.position.copy(hip.position)
      hip.rotation.set(0,freeStep?-.08*stride:0,idle?.076*weight:freeStep?.041*rise:0)
      chest.rotation.set(idle?-.035-.018*Math.sin(id*2):lean,idle?-.14*weight:walk?.088*stride:0,idle?-.066*weight:brake?(seated?-.232:.235):freeStep?-.033*rise:0)
      function relative(x,y,z){return v(x,y,z).applyQuaternion(chest.quaternion).add(hip.position)}
      skull.position.copy(relative(0,.666,-.01));skull.rotation.set(brake?-.47:load?-.21:push?-.19:walk?-.079:-.044,mode.toLowerCase().endsWith('receive')?-.69:mode.toLowerCase().endsWith('give')?.69:.041*Math.sin(phase),0)
      if(idle)skull.rotation.set(-.093+.042*Math.sin(id*2),weight*.183,weight*.046)
      for(let {s,upper,fore,hand,thigh,shin,shoe,close} of limbs){
        close(seated||push||pull||mode==='hold'?.86:mode==='brace'?.38:.06+.03*Math.sin(phase+s))
        const isRear=id===1||id===3
        // On an unconstrained walk, plant through the entire stance half
        // of the gait. During recovery the toe clears the ground and passes.
        const u=phase+(s===-1?pi:0),cycle=((u/pi+.5)%2+2)%2
        const grounded=cycle<=1,pace=freeStep?.301:.281
        const step=grounded?2*cycle-1:Math.cos(pi*(cycle-1))
        const z=freeStep?step*pace:idle?s*weight*.117:walk?s*stride*(push||pull?.217:.281):s*.041
        const up=freeStep?.121*Math.max(0,-s*rise)**2:walk?.13*Math.max(0,-s*rise):0
        let foot=v(s*(push?.153:idle?.12+.015*Math.sin(id):.105),.089+up-z*grade,z)
        let knee=v(s*.087,0,-1)
        if(scoop){foot.set(s*.171,.089,s*.094);knee.set(.49*s,0,-1)}
        if(mode==='repair')foot.set(s*.186,.089,s<0?.32:-.31)
        if(seated){
          let offset=[.212,.212,.184,.324,.308,.308,.18,.17][id]
          let fore=[.45,.373,.377,.389,.356,.334,.363,.371][id]
          foot.set(s*(isRear?.208:.125)/scl,(.089-offset)/scl,-fore/scl)
          knee.set(s*(isRear?.226:.087),.25,-1)
        }
        solve(thigh,shin,shoe,hip.position.clone().add(v(s*.091,0,0)),foot,knee,.442,.436)
        shoe.rotation.set(walk?Math.atan(grade)-up*1.37:seated?-.053:0,-s*(idle?.156+.09*s*weight:.07),0)
        const anchor=relative(s*shoulder,.435,0)
        let handPos=v(s*(shoulder+.071),y-.169,-.113-(walk?s*stride*.278:0))
        let elbow=v(.47*s,-.45,1)
        if(idle){
          const rest=[.183,.179,.165,.167,.185,.172][id]
          handPos.set(s*(shoulder+.046)+.031*weight,y-rest+.027*s*weight,-.063+.085*s*weight)
          if(id===1&&s===-1||id===5&&s===1)handPos.set(s*.195,y+.065,-.132)
          if(id===4&&s===-1)handPos.set(-.116,y+.108,-.149)
          if(id===2&&s===1)handPos.set(.128,y+.184,-.167)
          elbow.set(.89*s,-.36,.73)
        }
        if(seated){
          const contacts=[[.17,.359,-.285],[.235,.27,-.303],[.252,.268,-.352],[.32,.291,-.341],[.17,.334,-.481],[.256,.216,-.289],[.256,.232,-.314],[.222,.316,-.267]][id]
          handPos.set(s*contacts[0],contacts[1],contacts[2]).divideScalar(scl)
        }
        if((load||brake&&seated)&&id===2){handPos.set(s*.265,.445,-.292).divideScalar(scl);elbow.set(s,.15,.5)}
        if(scoop)handPos.set(s*.19,.199,-.491)
        if(push)handPos.set(s*.227,.928,-.786)
        if(pull)handPos.set(s*.161,.966,.341)
        if(mode==='hold')handPos.set(s*.189,1.087,-.489)
        if(brake&&s===(seated?1:-1)){
          handPos=seated?v(.464,-.023,-.226).divideScalar(scl):v(-.291,.637,-.418)
          elbow.set(s*.22,-.7,.8)
        }
        if(s===1&&mode.toLowerCase().endsWith('receive')||s===-1&&mode.toLowerCase().endsWith('give')){
          handPos.set(s*.868,y+.337,-.112)
          elbow.set(0,-.51,1)
        }
        solve(upper,fore,hand,anchor,handPos,elbow,.304,.316)
      }
      return root
    }
    // Resolve against the live world-space handle after both roots are placed.
    // Keep anatomical segment lengths, including when a target is out of range.
    root.userData.grasp=(side,point,weight=1)=>{
      if(!point||weight<=0)return
      const {upper,fore,hand,close}=limbs[side===1?1:0];close(.14+.78*weight)
      const goal=hand.position.clone().lerp(root.worldToLocal(point.clone()),Math.min(weight,1))
      solve(upper,fore,hand,upper.position.clone(),goal,v(side*.61,-.74,.43),.304,.316)
    }
    root.userData.transition=(mode,t,phase=0)=>{
      if(t<=0)return
      if(t>=1){pose(mode,phase);return}
      const old=bones.map(b=>[b.position.clone(),b.quaternion.clone()])
      pose(mode,phase)
      bones.forEach((b,i)=>{b.position.lerp(old[i][0],1-t);b.quaternion.slerp(old[i][1],1-t)})
    }
    root.userData.knee=side=>limbs[side===1?1:0].shin.getWorldPosition(v())
    root.userData.shoulder=side=>limbs[side===1?1:0].upper.getWorldPosition(v())
    // At each stop the inner knee follows the pedal. Solve hip height from
    // the femur and place the ankle on the road by intersecting the shank arc.
    root.userData.kneel=(goal,ground,amount)=>{
      if(!amount)return
      const l=limbs[0],k=root.worldToLocal(goal.clone())
      const sub=k.clone().sub(l.thigh.position)
      const h=k.y+Math.sqrt(Math.max(.001,.442**2-sub.x**2-sub.z**2))
      const dy=(h-hip.position.y)*amount
      for(const b of [hip,chest,skull,...limbs.flatMap(x=>[x.thigh,x.upper,x.fore,x.hand])])b.position.y+=dy
      const space=z=>(ground(root.position.z+z*scl)-root.position.y)/scl+.089
      let lo=k.z,hi=k.z+.436
      for(let n=0;n<17;n++){
        const z=(lo+hi)*.5
        if((z-k.z)**2+(space(z)-k.y)**2<.436**2)lo=z
        else hi=z
      }
      const foot=v(k.x,space(hi),hi),pole=k.clone().sub(l.thigh.position)
      if(amount===1){
        aim(l.thigh,l.thigh.position.clone(),k)
        const tip=foot.clone().sub(k).setLength(.436).add(k)
        aim(l.shin,k,tip);l.shoe.position.copy(tip)
      }else solve(l.thigh,l.shin,l.shoe,l.thigh.position.clone(),l.shoe.position.clone().lerp(foot,amount),pole,.442,.436)
      l.shoe.rotation.set(Math.atan2(space(hi-.1)-space(hi+.1),.2),.06,0)
      const r=limbs[1]
      solve(r.thigh,r.shin,r.shoe,r.thigh.position.clone(),r.shoe.position.clone(),v(.1,0,-1),.442,.436)
      r.shoe.rotation.set(Math.atan2(space(r.shoe.position.z-.1)-space(r.shoe.position.z+.1),.2),-.06,0)
    }
    root.userData.look=(yaw,pitch,weight=1)=>{
      skull.rotation.y+=(yaw-skull.rotation.y)*weight
      skull.rotation.x+=(pitch-skull.rotation.x)*weight
    }
    root.userData.pose=pose
    root.userData.hand=side=>limbs[side===1?1:0].hand.getWorldPosition(v())
    root.userData.height=height
    return pose()
  }
  return profiles.map(actor)
}
