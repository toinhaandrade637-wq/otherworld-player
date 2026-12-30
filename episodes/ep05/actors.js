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
  const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.045})
  const brass=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.36})
  const sphere=new T.SphereGeometry(1,10,7),fine=new T.SphereGeometry(1,18,12),cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,10)
  function actor([name,height,shoulder,skin,hair,coat,trim,pants],id){
    const puppet=id>5,female=id===1||id===2,scl=height/1.769,root=new T.Group(),bones=[]
    let part,seed=3491+id
    function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
    const p=[],n=[],rgb=[],idx=[],si=[],sw=[]
    const position=v(),normal=v(),color=new T.Color(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3(),q=new T.Quaternion(),rot=new T.Euler()
    function joint(label){
      const b=new T.Bone();b.name=label;bones.push(b);root.add(b);part=bones.length-1;return b
    }
    function mesh(g,c,x,y,z,w=1,h=1,d=1,a=0,b=0,f=0){
      const first=p.length/3,at=g.attributes
      if(a.isQuaternion)q.copy(a);else q.setFromEuler(rot.set(a,b,f))
      matrix.compose(position.set(x,y,z),q,normal.set(w,h,d));normalMatrix.getNormalMatrix(matrix)
      color.setHex(c)
      for(let j=0;j<at.position.count;j++){
        position.fromBufferAttribute(at.position,j).applyMatrix4(matrix)
        normal.fromBufferAttribute(at.normal,j).applyNormalMatrix(normalMatrix)
        const occl=.972+.07*normal.y+.064*(rand()-.5)
        p.push(position.x,position.y,position.z);n.push(normal.x,normal.y,normal.z)
        rgb.push(color.r*occl,color.g*occl,color.b*occl)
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
    root.name=name
    const hip=joint('骨盆')
    profile(pants,[[-.099,.07,.051],[-.089,.137,.084],[-.036,.166,.115],[.05,.154,.105],[.09,.14,.093]])
    const chest=joint('躯干')
    const w=shoulder,waist=female?.125:.148
    profile(coat,[[.02,.152,.112],[.08,.154,.12],[.102,waist+.005,.105],[.165,waist,.1],[.215,waist+.012,.119],[.259,w-.021,.118,-.01],[.315,w-.011,.12,-.014],[.36,w-.005,.125,-.011],[.393,w,.11],[.454,w+.004,.088],[.477,w-.018,.073],[.509,.074,.074]],18)
    profile(deep,[[.055,.161,.124],[.109,.16,.12]])
    box(silver,0,.082,-.129,.063,.038,.011);box(deep,0,.082,-.136,.044,.023,.006)
    disk(skin,0,.532,-.004,.061,.127)
    disk(coat,0,.513,0,.086,.044)
    disk(trim,0,.538,0,.087,.009)
    if(!puppet){
      // Matching race jackets with the shared red piping and personal trim.
      for(let s of sides){
        box(trim,s*.118,.092,-.094,.058,.075,.037,0,-s*.439,0)
        rod(trim,.011,[s*(w-.018),.448,-.052],[s*.056,.405,-.126])
        rod(red,.004,[s*(w-.018),.429,-.065],[s*.059,.388,-.134])
        rod(trim,.008,[s*(w-.046),.198,-.066],[s*.115,.135,-.071])
        rod(trim,.012,[s*w,.445,.042],[s*.041,.337,.116])
        rod(red,.005,[s*w,.424,.05],[s*.041,.316,.121])
      }
      rod(deep,.006,[0,.111,-.113],[0,.212,-.123]);rod(deep,.006,[0,.212,-.123],[0,.35,-.139]);rod(deep,.006,[0,.35,-.139],[0,.49,-.085])
      box(silver,0,.441,-.111,.017,.033,.008)
      box(deep,.071,.35,-.128,.08,.05,.012,0,-.26)
      for(let k=0;k<3;k++)box(k===0?red:bone,.051+k*.016,.35,-.142+k*.004,.009,.025,.005,0,-.26,-.15)
      if(id===1){
        profile(pants,[[-.115,.205,.151],[-.097,.201,.146],[.047,.162,.118]])
        profile(trim,[[-.103,.206,.154],[-.089,.205,.149]])
        for(let j=0;j<3;j++){
          const h=.405-.055*j;rod(red,.007,[-.071,h,-.134],[.068,h,-.131]);disk(gold,.04,h,-.142,.009,.01,'z')
        }
        disk(gold,-.109,.133,-.095,.039,.02,'z');disk(coal,-.109,.133,-.109,.026,.012,'z')
        for(let i=0;i<8;i++)box(gold,-.109+.04*Math.sin(i*pi/4),.133+.04*Math.cos(i*pi/4),-.095,.012,.012,.019,0,0,-i*pi/4)
      }else if(id===2){
        oval(trim,0,.486,.006,.135,.064,.116)
        oval(bone,.071,.407,-.121,.036,.084,.024,-.34,.25,.28)
        oval(trim,.047,.43,-.121,.038,.069,.027,-.36,.33,-.14)
        oval(bone,.061,.469,-.116,.042,.034,.03)
      }else if(id===3||id===5){
        oval(coat,0,.449,.089,.184,.107,.086)
        for(let s of sides)rod(bone,.0035,[s*.054,.464,-.099],[s*.048,.352,-.145])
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
    // Chin, temporal taper, brow ridge, eyelids and a separate nose plane.
    profile(skin,[[-.132,.024,.033,-.039],[-.116,.056,.068,-.028],[-.079,.082,.087,-.009],[-.034,.095,.108],[.016,.094,.111],[.047,.093,.11],[.09,.083,.087],[.12,.058,.062],[.138,.01,.015]],22)
    for(let s of sides){
      oval(skin,s*.092,-.017,0,.016,.033,.019)
      oval(puppet?gold:0xad6c50,s*.099,-.017,-.006,.006,.019,.01)
      if(!puppet){
        oval(bone,s*.037,.003,-.102,.018,.007,.006,0,-s*.35)
        oval(deep,s*.036,.003,-.108,.006,.006,.004)
        oval(bone,s*.034,.005,-.112,.0016,.0016,.0016)
        oval(hair,s*.038,.022,-.104,.026,.005,.005,0,-s*.37,s*.09)
        oval(skin,s*.039,-.005,-.102,.02,.003,.005,0,-s*.36)
      }else{
        disk(deep,s*.043,.004,-.102,.027,.025,'z');disk(gold,s*.043,.004,-.119,.021,.016,'z');disk(coal,s*.043,.004,-.131,.011,.011,'z')
        disk(bone,s*.041,.009,-.138,.004,.005,'z');disk(gold,s*.105,-.015,0,.025,.023,'x')
        box(umber,s*.062,-.086,-.075,.006,.052,.006,.29,-s*.35)
      }
    }
    oval(skin,0,-.013,-.109,.013,.034,.011,-.29)
    oval(puppet?umber:skin,0,-.032,-.117,.016,.011,.015)
    oval(puppet?coal:female?0xac5150:0x8e5341,0,-.064,-.101,.025,.004,.004)
    if(!puppet){
      mesh(fine,hair,0,.057,.009,.106,.099,.119)
      oval(hair,0,.008,.068,.102,.107,.062)
      const shine=id===5?0xce5025:id===2?0x805038:id===3?0x313449:0x40302e
      for(let s of sides){
        oval(hair,s*.088,.039,-.022,.016,.073,.059)
        if(id===1||id===2||id===3){
          oval(hair,s*.088,-.037,.047,.033,.117,.071,-.13)
          braid(hair,[s*.077,.081,-.053],[s*.095,id===1?-.14:-.085,-.065],.021)
        }
        if(id===1){disk(gold,s*.11,-.041,-.02,.009,.012,'x');oval(red,s*.109,-.064,-.02,.007,.015,.008)}
      }
      for(let j=0;j<12;j++){
        const s=(j-5.5)/5.5,m=Math.abs(s),dx=s*.089,dh=id===0?.052:id===4?.043:.022
        let end=[dx,dh+.022*rand()-.034*m,-.112+.043*m*m]
        if(id===4||id===2)end[1]+=.042*(1-m)
        braid(j%4?hair:shine,[dx*.6+.037,.13-rand()*.015,-.029],end,.019+.008*rand())
      }
      if(id===0||id===5)for(let j=0;j<9;j++){
        let u=(j-4)*.021
        braid(j%3?hair:shine,[u,.087,-.035],[u-.032,.173-.048*Math.abs(j-4)/4+.016*rand(),-.021-rand()*.067],.027)
      }
      if(id===0)rod(0x844533,.002,[-.054,-.024,-.088],[-.074,-.053,-.062])
      if(id===1){
        oval(red,-.079,.064,-.076,.019,.033,.012,.23,.41,.59)
        disk(gold,-.083,.069,-.085,.01,.008,'z')
      }
      if(id===2||id===3){
        const len=id===2?.354:.205
        for(let j=-3;j<=3;j++)braid(j%3?hair:shine,[j*.024,.047,.082],[j*.027,-len+.021*Math.abs(j),.175+rand()*.025],.036)
      }
      if(id===3){
        mesh(new T.TorusGeometry(.117,.012,6,20,pi),coal,0,.049,.003,1,1,1)
        for(let s of sides){
          disk(deep,s*.116,-.006,0,.059,.047,'x')
          disk(trim,s*.14,-.006,0,.048,.015,'x')
          disk(coal,s*.151,-.006,0,.035,.012,'x')
          disk(silver,s*.161,-.006,0,.017,.008,'x')
        }
      }
      if(id===4){
        for(let s of sides){
          mesh(new T.TorusGeometry(.033,.0027,5,18),silver,s*.039,.003,-.119,1,.79,1,0,-s*.19)
          rod(silver,.0026,[s*.071,.012,-.111],[s*.103,.012,.008])
        }
        rod(silver,.0025,[-.011,.006,-.122],[.011,.006,-.122])
      }
    }else{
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
      oval(coat,0,0,0,.071,.073,.082)
      profile(coat,[[-.305,.05,.051],[-.265,.058,.066],[-.242,.057,.062],[-.226,.065,.066],[-.208,.058,.064],[-.122,.07,.075],[-.072,.075,.074],[0,.067,.073]])
      disk(trim,0,-.071,0,.079,.023)
      disk(red,0,-.091,0,.079,.009)
      if(!puppet)box(deep,s*.067,-.151,0,.012,.08,.091)
      const fore=joint(side+'前臂')
      oval(puppet?gold:coat,0,0,0,.059,.058,.062)
      if(puppet){
        disk(skin,0,-.147,0,.042,.237)
        for(let h of [-.063,-.23])disk(gold,0,h,0,.047,.026)
      }else{
        profile(id===0?skin:coat,[[-.257,.033,.032],[-.21,.038,.038],[-.15,.043,.045],[-.096,.054,.05],[-.054,.055,.058],[0,.053,.056]])
        disk(trim,0,-.066,0,.058,.031)
        disk(deep,0,-.216,0,.043,.042)
        if(s===-1){
          disk(gold,0,-.232,0,.045,.007);disk(gold,0,-.201,0,.045,.007)
          disk(deep,-.04,-.216,0,.021,.015,'x');disk(red,-.051,-.216,0,.014,.01,'x')
        }
      }
      const hand=joint(side+'手')
      oval(skin,0,.012,0,.032,.057,.043)
      for(let j=0;j<4;j++){
        const z=(j-1.5)*.018
        oval(skin,-s*.007,-.037,z,.012,.032,.012,0,0,-s*.29)
        oval(skin,-s*.029,-.056,z,.024,.012,.011,0,0,-s*.18)
      }
      oval(skin,-s*.029,.009,-.029,.022,.031,.016,0,.2,-s*.43)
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
      limbs.push({s,upper,fore,hand,thigh,shin,shoe})
    }
    const g=new T.BufferGeometry()
    for(let [k,a,size] of [['position',p,3],['normal',n,3],['color',rgb,3],['skinWeight',sw,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,size))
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
      const y=mode==='repair'?.512:seated?.099:push?.8-crouch:pull?.90:mode==='brace'?.865:brake?.818:walk?.918+.015*rise*rise:.958
      const lean=mode==='repair'?-.89:push?-.58:pull?-.19:mode==='brace'?-.31:brake?(seated?-.068:-.45):seated?-.086:walk?-.113:-.019
      hip.position.set(0,y,0);chest.position.copy(hip.position)
      chest.rotation.set(lean,walk?.088*stride:0,brake?(seated?-.232:.235):0)
      function relative(x,y,z){return v(x,y,z).applyQuaternion(chest.quaternion).add(hip.position)}
      skull.position.copy(relative(0,.666,-.01));skull.rotation.set(brake?-.47:load?-.21:push?-.19:walk?-.079:-.044,mode.toLowerCase().endsWith('receive')?-.69:mode.toLowerCase().endsWith('give')?.69:.041*Math.sin(phase),0)
      for(let {s,upper,fore,hand,thigh,shin,shoe} of limbs){
        const isRear=id===1||id===3
        const z=walk?s*stride*(push||pull?.217:.281):s*.041,up=walk?.13*Math.max(0,-s*rise):0
        let foot=v(s*(push?.153:.105),.089+up-z*grade,z)
        let knee=v(s*.087,0,-1)
        if(mode==='repair')foot.set(s*.186,.089,s<0?.32:-.31)
        if(seated){
          let offset=[.212,.212,.184,.324,.308,.308,.18,.17][id]
          let fore=[.45,.373,.377,.389,.356,.334,.363,.371][id]
          foot.set(s*(isRear?.208:.125)/scl,(.089-offset)/scl,-fore/scl)
          knee.set(s*(isRear?.226:.087),.25,-1)
        }
        solve(thigh,shin,shoe,hip.position.clone().add(v(s*.091,0,0)),foot,knee,.442,.436)
        shoe.rotation.set(walk?Math.atan(grade)-up*.82:seated?-.053:0,-s*.07,0)
        const anchor=relative(s*shoulder,.435,0)
        let handPos=v(s*(shoulder+.071),y-.169,-.113-(walk?s*stride*.278:0))
        let elbow=v(.47*s,-.45,1)
        if(seated){
          const contacts=[[.17,.359,-.285],[.235,.27,-.303],[.252,.268,-.352],[.32,.291,-.341],[.17,.334,-.481],[.256,.216,-.289],[.256,.232,-.314],[.222,.316,-.267]][id]
          handPos.set(s*contacts[0],contacts[1],contacts[2]).divideScalar(scl)
        }
        if((load||brake&&seated)&&id===2){handPos.set(s*.265,.445,-.292).divideScalar(scl);elbow.set(s,.15,.5)}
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
      const {upper,fore,hand}=limbs[side===1?1:0]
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
    root.userData.pose=pose
    root.userData.hand=side=>limbs[side===1?1:0].hand.getWorldPosition(v())
    root.userData.height=height
    return pose()
  }
  return profiles.map(actor)
}
