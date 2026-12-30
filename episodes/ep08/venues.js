// EP08 • the straight, the auditorium and the ocean loggia. Metres, Y up.
// All story beats are staged on the same footprint, including reverse angles.
function venue(i,phase,resolvedDay=false,transition='') {
  const nightCut=transition==='nightCut'&&phase===3;
  const pi=Math.PI,{sin,cos}=Math,night=phase>=2,parting=phase>=4;
  let seed=175+i;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function mesh(g,m,p=world){
    const o=new THREE.Mesh(g,typeof m==='string'?matOf(m):m); p.add(o);return o;
  }
  function coat(m){const c=(typeof m==='string'?matOf(m):m).clone(); c.side=THREE.DoubleSide;return c;}
  function lit(hex,k=1){
    return new THREE.MeshBasicMaterial({color:new THREE.Color(hex).multiplyScalar(k),side:THREE.DoubleSide});
  }
  // Parametric skins. The point function takes [0,1] coordinates.
  function skin(nx,ny,f,m,p=world) {
    const verts=[],uv=[],idx=[];
    for(let j=0;j<=ny;j++)for(let k=0;k<=nx;k++){
      const u=k/nx,v=j/ny,a=j*(nx+1)+k;
      verts.push(...f(u,v));uv.push(u,v);
      if(k<nx&&j<ny)idx.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    return mesh(g,m,p);
  }
  const hot=lit('#ffd09a',2.7),ice=lit('#c2ddff',3),gold=paint('#bd8b48',.29,.65);
  function paperMap(w,h,fn) {
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    fn(c.getContext('2d'),w,h);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
  }
  // Single low-detail crowd geometry for the background. Each seat has its
  // own view direction, posture, hair and palette, but no live actor rig.
  function audience(){
    const v=[],col=[],idx=[];
    function form(x,y,z,sx,sy,sz,ang,hue,steps,angle=0){
      const a=sin(ang),b=cos(ang),c=new THREE.Color(hue),begin=v.length/3;
      for(let j=0;j<steps.length;j++) {
        const [dy,r]=steps[j];
        for(let k=0;k<6;k++){
          const q=k*pi/3+angle,xx=cos(q)*sx*r,zz=sin(q)*sz*r,l=begin+j*6+k,m=begin+j*6+(k+1)%6;
          v.push(x+b*xx+a*zz,y+sy*dy,z-a*xx+b*zz);
          const factor=.7+dy*.3;
          col.push(c.r*factor,c.g*factor,c.b*factor);
          if(j)idx.push(l,m,l-6,m,m-6,l-6);
        }
      }
    }
    const wear=i===1?['#2f4761','#ba803a','#8e9daa','#8f3335','#365e72','#adaba4','#324539','#a47567']:['#23232b','#896e65','#31394e','#301e1f','#867669','#29394b'];
    const skin=['#bb8262','#edc09b','#d48c6d','#d6a680','#ab7058'];
    function person(x,y,z,yaw,far=false) {
      const h=.475+rand()*.13, a=sin(yaw), b=cos(yaw), tint=wear[Math.floor(rand()*wear.length)], face=skin[Math.floor(rand()*skin.length)];
      const dx=x+.05*a,dz=z+.05*b;
      if(!far){
        for(const side of [-1,1]){
          const px=x+.107*b*side,pz=z-.107*a*side;
          form(px+.157*a,y+.395,pz+.157*b,.098,.163,.28,yaw,'#282938',[[0,.77],[.52,1],[1,.84],[1.02,.0]]);
          form(px+.341*a,y+.046,pz+.341*b,.078,.43,.091,yaw,'#282938',[[0,.76],[1,1]]);
          form(px+.381*a,y,pz+.381*b,.082,.094,.161,yaw,'#d8cec0',[[0,1],[.74,.91],[1,0]]);
          const ax=x+.193*b*side, az=z-.193*a*side;

          form(ax+.044*a,y+.55,az+.044*b,.068,h-.07,.112,yaw,tint,[[0,.74],[.73,1],[1,0]]);
          form(ax+.159*a,y+.536,az+.159*b,.054,.081,.16,yaw,face,[[0,.87],[.58,1],[1,.1]]);
        }
      }
      form(x,y+.41,z,.23,h,.15,yaw,tint,[[0,.86],[.8,1],[1,.44]]);
      if(!far){
        form(dx,y+.41+h,dz,.112,.20,.108,yaw,face,[[0,.59],[.63,1],[1,.62]]);
        form(dx-.019*a,y+.469+h,dz-.019*b,.125,.181,.132,yaw,['#372022','#251915','#594338','#30262a'][Math.floor(Math.abs(11*z+8*x))%4],[[.14,.35],[.52,1],[.8,.83],[1.02,0]]);
        if(i===1){
          for(const t of [-1,1])form(dx+.099*a+.045*t*b,y+.52+h,dz+.099*b-.045*t*a,.009,.012,.009,yaw,'#382e2a',[[0,1],[1,1]]);
          form(dx+.095*a,y+.465+h,dz+.095*b,.018,.009,.007,yaw,'#834139',[[0,1],[1,1]]);
        }
      }else{
        form(dx,y+.41+h,dz,.118,.22,.112,yaw,'#564034',[[0,.75],[.72,1],[1,0]]);
        if(i===1 && x>0)form(x+.15*a,y+.01,z+.15*b,.195,.422,.26,yaw,'#283345',[[0,.69],[1.,1]]);
      }
    }
    function done() {
      if(!v.length)return;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
      mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.97,side:THREE.DoubleSide})).userData.performer=true;
    }
    return {person,done};
  }
  if(i===1){
    // 60 m straight. Lane seven is X=0, lines at +/- .61 m.
    const throwing=phase===1||phase===3,bench=phase>=4;
    const action=[
      [0,.13,30.47,0,31.34],[.04,1.26,-31.4,0,-30.73],
      [0,.13,30.47,0,31.34],[.04,1.26,-31.4,0,-30.73],
      [2.73,1.53,-31.37,1.97,-31.37],[3.132,.59,-30.66,2.31,-30.66]
    ][phase];
    const far=phase>=4;
    room({bounds:[parting?-7.86:-1.83,2.89,-38,36],
      start:far?[.06,1.6,-30.48,3.04,1.26,-31.2]:[0,1.6,33,0,.18,28],
      shots:[
        ['七道起跑器',.87,.48,31.73,0,.14,30.43],
        ['直道全景',-12,8,35,-1,1,-7],
        ['终点回望',-1.55,1.31,-34,.1,.9,-28.33],
        phase===5?['看台边的水瓶',2.518,.809,-30.509,3.132,.573,-30.66,38]:['看台与水瓶',1.21,1.41,-30.93,throwing?.04:3.08,throwing?1.35:.98,throwing?-31.55:-31.27]
      ],sky:night?'night':'day',sun:night?[-44,43,-34]:[-47,37,17],
      intensity:night?1.17:3.18,ambient:night?.62:1.54,span:84});
    const step=phase===3&&!nightCut?lifeBeat08(i,phase,['再次越线，接水','把水还给父亲']):0;
    if(action)target(...action);
    if(night){
      light(-2,5.9,29,'#dceaff',89,21);
      light(-.7,5.8,-31,'#e8f0ff',143,23);
      light(3.8,2.7,-31,'#ffbe81',17,9);
    }
    const chalk=paint('#eee8d8',.89),brick=paint('#c65140',.91),turn=paint('#a64031',.89);
    const tartan=paperMap(256,256,(c,w,h)=>{
      c.fillStyle='#b94838';c.fillRect(0,0,w,h);
      for(let n=0;n<20000;n++){
        c.fillStyle=rand()>.44?'rgba(47,13,8,.17)':'rgba(255,204,156,.21)';c.fillRect(rand()*w,rand()*h,1.3,1.7);
      }
    });
    tartan.wrapS=tartan.wrapT=THREE.RepeatWrapping;tartan.repeat.set(8,61.2);
    const granules=new THREE.MeshStandardMaterial({map:tartan,roughness:.94,bumpMap:tartan,bumpScale:.009});
    box(-3.05,-.063,0,9.76,.12,76,brick);
    const run=mesh(new THREE.PlaneGeometry(9.76,76),granules);run.receiveShadow=true;run.position.x=-3.05;run.rotation.x=-pi/2;
    box(-37,-.14,0,102,.22,168,'#537450');
    for(let q=0;q<12;q++) box(-10.49-5*q,-.05,0,5.01,.065,75.97,q%2?'#578454':'#669057');
    box(3.19,-.068,0,2.72,.136,76,'#8a3930');
    // White kerb on the turf side. Burnished track-side photo-finish lenses.
    box(-7.99,.022,0,.098,.047,76,'ivory');
    for(const x of [-65,-10.76])box(x,.001,0,.106,.008,68,chalk);
    for(const z of [-34,0,34])box(-37.88,.001,z,54.3,.008,.11,chalk);
    skin(52,1,(u,v)=>[-37.88+cos(2*pi*u)*(9.1+.105*v),.001,sin(2*pi*u)*(9.1+.105*v)],coat(chalk));
    for(let q=0;q<38;q++)box(-8.21,.002,2*q-37,.086,.006,.36,'#f9da78');

    box(-72.81,-.07,0,9.76,.14,76,turn);
    for(let n=0;n<=8;n++){
      box(-7.93+1.22*n,.0017,0,.047,.0034,76, chalk);
      box(-67.93-1.22*n,.0017,0,.047,.0034,76, chalk);
    }
    for(const side of [-1,1]){
      const arc=(r,w,y,m)=>skin(88,1,(u,v)=>[-37.93+(r+w*v)*cos(u*pi),y,side*(38+(r+w*v)*sin(u*pi))],m);
      arc(30,9.76,0,coat(turn));
      const stripe=coat(chalk);
      for(let q=0;q<=8;q++)arc(29.976+1.22*q,.047,.004,stripe);
      box(-3.05,.003,side*30,9.76,.006,.053,chalk);
      for(let q=0;q<8;q++){
        const x=1.22-q*1.22;
        const mark=panel(x,.0048,side*30-1.13,.55,.84,String(8-q),'#f9eee5','transparent');mark.rotation.x=-pi/2;
        box(x-.61,.0044,side*30-.39,.1,.004,.76,chalk);
      }
      // Curved upper bowl and sun louvers continue around the bends.
      const fascia=coat('#354f65'),rim=coat('ivory');
      const bowl=(u,r,y)=>{
        const a=Math.asin(6.5/r);
        const t=a+u*(pi-2*a);return [-37.93+r*cos(t),y,side*(38+r*sin(t))];
      };
      for(let n=0;n<7;n++){
        const r=42+n*1.08;
        skin(88,1,(u,v)=>bowl(u,r+1.08*v,.73+n*.63),n%2?fascia:rim);
        skin(88,1,(u,v)=>bowl(u,r,.73+n*.63-v*.72),fascia);
      }
      arc(42.1,11,8.52,rim);
      skin(88,1,(u,v)=>[-37.93+42.1*cos(u*pi),8.52+v*.39,side*(38+42.1*sin(u*pi))],fascia);
      for(let j=1;j<20;j++){
        const t=j*pi/20;
        rod([-37.93+49*cos(t),0,side*(38+49*sin(t))],[-37.93+49*cos(t),8.52,side*(38+49*sin(t))],.21,'steel');
        rod([-37.93+49*cos(t),4.53,side*(38+49*sin(t))],[-37.93+42.1*cos(t),8.52,side*(38+42.1*sin(t))],.107,'steel');
      }
      const score=group(-10.7,0,side*64.3);
      score.rotation.y=side===1?pi:0;
      for(const x of [-5,5])box(x,4,0,.39,8,.42,'steel',0,score);
      box(0,8,0,16,5.5,.54,'black',.12,score);
      panel(0,8,.29,15.5,4.99,night?'60 M    /    07':'60 M    ·    FINAL','#f5e6d3','#132634',score);
    }
    for(let q=0;q<8;q++){
      const x=1.22-q*1.22;
      const g=group(x,0,30.10);
      box(0,.035,.41,.078,.068,.82,satin08(),.008,g);
      for(const a of [.025,.797]){
        box(0,.013,a,.108,.025,.067,'rubber',.005,g);
        cyl(0,.0698,a,.009,.004,'chrome',.009,g);
        box(0,.072,a,.012,.001,.002,'rubber',0,g).rotation.y=a*4;
      }
      for(let k=0;k<13;k++)box(0,.071,.06+.055*k,.067,.006,.014,'rubber',0,g);
      for(const d of [-1,1]){
        const z=.43+d*.136;
        box(d*.117,.035,z,.18,.065,.24,'steel',.012,g);
        box(d*.119,.115,z,.165,.23,.045,'steel',.009,g).rotation.x=.59;
        const heel=group(d*.119,.127,z-.023,g);heel.rotation.x=.59;
        box(0,0,0,.142,.207,.026,'rubber',.008,heel);
        for(const edge of [-1,1]){
          box(edge*.067,0,-.013,.004,.189,.003,'#403e42',.001,heel);
          cyl(edge*.052,.081,-.013,.005,.002,'steel',.005,heel).rotation.x=pi/2;
        }
        for(let k=0;k<8;k++)box(0,-.085+.021*k,-.014,.125,.004,.004,'#49474a',.001,heel);
        cyl(d*.184,.069,z,.027,.061,'chrome',.027,g).rotation.z=pi/2;
      }
      if(x!==0||!throwing)block(x,30.51,.436,.81);
      shade(x,30.51,.72,1.21);
      box(x,.003,-28.76,.15,.004,.058,'#ffc347');
    }
    for(let s=-20;s<30;s+=10)box(-3.05,.004,s,9.76,.002,.031,chalk);
    // The background sprinters stay in lanes three and five. Motion is
    // tied to the runner's floor contact, never to a scouting camera or timer.
    // Two-link knees solve for the track contact point on every stride.
    function athlete(x,kit,bib,skinTone,factor){
      const root=group(x,0,30.55);
      root.userData.performer=true;
      const shirt=paint(kit,.88),shorts=paint('#22283a',.86),skin=paint(skinTone,.73);
      const v=(y,z)=>new THREE.Vector3(0,y,z),Y=v(1,0);
      const body=group(0,0,0,root);
      oval(0,.025,0,.156,.124,.121,shorts,body);
      cyl(0,.289,0,.134,.46,shirt,.174,body).scale.z=.687;
      cyl(0,.079,0,.135,.034,'#f0ede7',.138,body).scale.z=.7;
      cyl(0,.541,0,.069,.162,skin,.073,body);
      const head=group(0,.554,0,body);
      oval(0,.132,.005,.108,.138,.115,skin,head);
      oval(0,.209,.012,.117,.092,.123,'#281d1c',head);
      oval(0,.117,-.104,.015,.027,.019,skin,head);
      for(const side of [-1,1]){
        oval(side*.106,.123,.001,.019,.033,.022,skin,head);
        oval(side*.042,.144,-.101,.008,.006,.005,'black',head);
      }
      rod([-.021,.077,-.098],[.021,.077,-.098],.003,'#68362a',head);
      panel(0,.318,-.118,.165,.115,bib,'#142737','#f5edd5',body).rotation.y=pi;
      panel(0,.332,.119,.179,.133,bib,'#142737','#f5edd5',body);
      const crew=[];
      const limb=(r,m)=>cyl(0,0,0,r,1,m,r*1.21,root);
      function connect(o,A,B,s){
        o.position.copy(A).lerp(B,.5);o.position.x=s;
        o.quaternion.setFromUnitVectors(Y,A.clone().sub(B).normalize());
        o.scale.y=Math.max(.001,A.distanceTo(B)+.028);
      }
      for(const s of [-1,1]){
        const uniform=limb(.071,shorts),thigh=limb(.059,skin),calf=limb(.049,skin);
        const shoe=oval(s*.102,.06,0,.061,.062,.153,'ivory',root);
        const sleeve=limb(.051,skin),forearm=limb(.038,skin),hand=oval(0,0,0,.045,.056,.05,skin,root);
        crew.push((u,launch,hip,lean)=>{
          const angle=(u+(s===1?.5:0))%1, stride=2*pi*angle;
          const t=clamp((angle-.29)/.71,0,1);
          const reach=(angle<=.29?(angle/.29-.5):.5-t*t*(3-2*t))*1.04;
          const swing=Math.max(0,sin(pi*t));
          const ankle=v(.123,.014+s*.132).lerp(v(.08+.5*swing*(1.32-.75*t),reach+.12*sin(2*pi*t)),launch);
          const off=ankle.clone().sub(hip),d=Math.max(.001,off.length()),bend=Math.sqrt(Math.max(0,.49*.49-d*d*.25));
          const knee=hip.clone().lerp(ankle,.5).addScaledVector(v(-off.z,off.y),bend/d);
          const hem=hip.clone().lerp(knee,.57);
          connect(uniform,hip,hem,s*.092);connect(thigh,hem,knee,s*.092);connect(calf,knee,ankle,s*.092);
          shoe.position.copy(ankle);shoe.position.x=s*.102;
          shoe.rotation.x=-.47*(1-launch)-.71*swing*launch;
          const shoulder=hip.clone().add(v(.46*cos(lean),.46*sin(lean)));
          const a=-.18+.95*sin(stride-.81);
          const elbow=v(.33,-.444).lerp(shoulder.clone().add(v(-.302*cos(a),-.302*sin(a))),launch);
          const wrist=v(.052,-.485).lerp(elbow.clone().add(v(.273*sin(a),-.273*cos(a))),launch);
          connect(sleeve,shoulder,elbow,s*.186);connect(forearm,elbow,wrist,s*.186);
          hand.position.copy(wrist);hand.position.x=s*.186;
        });
      }
      shade(0,0,.62,1.13,.008,root);
      function stride(){
        const z=typeof feet!=='undefined'?feet.z:31.34;
        const d=throwing?clamp(31.34-z,0,62.07)*factor:0;
        const launch=Math.min(1,d/1.18),u=(d/3.58)%1;
        const lean=-1.719+launch*1.505;
        const hip=v(.719+launch*(.161-.053*cos((u-.144)*4*pi)),0);
        root.position.z=30.55-d;
        body.position.copy(hip);body.rotation.x=lean;head.rotation.x=.45*(1-launch)+.14;
        crew.forEach(fn=>fn(u,launch,hip,lean));
      }
      stride();
      if(throwing){
        // Static sun shadows are cached. Move only a contact shadow with each
        // athlete, never leave an old shadow on the starting line.
        root.traverse(o=>{if(o.isMesh)o.castShadow=false});
        motion(stride,root);
      }
    }
    if(!parting){
      athlete(-2.44,'#29649c','105','#d49c74',.888);
      athlete(-4.88,'#d4803c','103','#aa6848',.824);
    }
    const crowd=audience(),teal=paint('#22455c',.7);
    // Two banks of raked seating and trussed shade canopies.
    for(const side of [1,-1]){
      const edge=side>0?4.52:-79.38;
      const X=(d)=>edge+side*d;
      for(let row=0;row<11;row++){
        let y=.24+.39*row;
        box(X(.46+row*.92),y-.23,0,.93,.45,89,'concrete');
        box(X(.6+row*.92),y+.27,0,.36,.5,89,(row%4===2)?'#537b87':teal);
        if(!parting)for(let k=0;k<131;k++){
          if(k%17>14||rand()<.09||row>5&&k%2)continue;
          if(side<0&&k%2)continue;
          crowd.person(X(.46+row*.92),y,-43+k*.66,-side*pi/2,side<0||row>1);
        }
      }
      box(X(10.4),4.05,0,1,8.1,89,'#32404a');
      box(X(5.06),9,0,15.4,.36,91,'ivory').rotation.z=-.11*side;
      box(X(-2.57),9.81,0,.2,.16,91,'#293839');
      box(X(-2.59),9.67,0,.16,.06,91,ice);
      for(let s=-44;s<=44;s+=8){
        rod([X(9.6),4.4,s],[X(10.2),10.47,s],.18,'steel');
        rod([X(9.7),5.04,s],[X(-2.4),9.58,s],.105,'steel');
        rod([X(10.2),10.47,s],[X(-2.4),10.029,s],.061,'steel');
        for(let k=0;k<5;k++) {
          const x=X(-2+k*1.74);
          rod([x,9.67-.193*k,s],[x,9.43-.65*k,s],.042,'steel');
        }
      }
      for(let s=-40;s<=40;s+=10){
        if(side===1&&s===-30)continue;
        box(X(-.20),.49,s,.2,.96,9.92,teal,.04);
        box(X(-.31),.95,s,.05,.045,9.8,ice);
        for(let k=0;k<4;k++)box(X(-.311),.47,s+k*.22-3.95,.03,.66,.12,'#dca972').rotation.x=.35;
      }
      for(const z of [-37,0,37]){
        rod([X(10),0,z],[X(10),16,z],.18,'steel');
        box(X(10),16.23,z,.5,2.2,5.5,'black');
        for(let q=0;q<12;q++){
          box(X(9.68),15.76+Math.floor(q/6)*.92,z+q%6*.86-2.15,.16,.75,.74,ice);
        }
      }
    }
    crowd.done();
    // The fixed tunnel return lies beyond the timing bench, outside the lanes.
    box(4.416,1.288,-33.505,.238,2.576,1.713,teal,.023);
    box(4.405,2.596,-33.505,.281,.057,1.752,'steel',.012);
    for(const s of [-1,1])box(4.288,1.288,-33.505+s*.795,.047,2.566,.038,'steel',.009);
    // Timing beam and a grounded, slatted front-row bench for the last handoff.
    for(let q=0;q<7;q++)box(3.05+.082*q,.426,-31.26,.061,.068,3.08,'walnut',.009);
    for(const z of [-32.56,-31.29,-30.05]){
      box(3.29,.374,z,.55,.06,.057,'steel');
      for(const x of [3.08,3.5])box(x,.172,z,.053,.35,.059,'steel');
    }
    shade(3.29,-31.27,1.01,3.9);
    if(throwing){
      const father=actor(8,.236,-31.94,0,'give');
      if(resolvedDay||step){
        // On both runs, transfer the bottle at the finish, not at the start.
        const runner=step?lifeCarrier08(1,'receive'):actor(1,-.18,-30.74,pi,'receive');
        const bottle=father.userData.bottle;
        runner.userData.grip.add(bottle);
        bottle.position.set(0,-.092,0);bottle.scale.setScalar(.98/1.025);
        runner.userData.bottle=bottle;delete father.userData.bottle;
        if(!step)shade(-.18,-30.74,.82,.71).userData.performer=true;
      }
      shade(.236,-31.94,1.11,.68).userData.performer=true;block(.236,-31.94,.52,.39);
    }else{
      if(bench)block(2.73,-31.37,.44,.5);
      actor(8,bench?2.73:3.26,-31.37,-pi/2,phase===4?'cheer':bench?'stand':'cheerSit');
    }
    if(phase===5)prop(1,3.132,.46,-30.66);
    for(const z of [-32.56,-31.29,-30.05])for(const x of [3.08,3.5]){
      box(x,.009,z,.122,.018,.122,'rubber',.004);shade(x,z,.32,.26);
      for(const d of [-1,1])cyl(x+.043*d,.021,z,.008,.007,'steel');
      cyl(x,.46,z,.008,.002,'steel');
    }
    for(const x of [-8.42,2.57]){
      box(x,.032,-30,.27,.064,.38,'black',.017);
      box(x,.49,-30,.087,.93,.11,'#e1bf43',.012);
      box(x,.94,-30,.15,.17,.18,'#262330',.016);
      cyl(x-Math.sign(x)*.077,.94,-30,.052,.012,'steel').rotation.z=pi/2;
      cyl(x-Math.sign(x)*.085,.94,-30,.035,.012,hot).rotation.z=pi/2;
      block(x,-30,.27,.38);
    }
    if(nightCut)nightCut08(i);
    return;
  }
  if(i===2){
    const blackout=nightCut||phase>=4,mic=phase===1||phase===4;
    room({bounds:[-7.9,7.9,-3.6,2.51],
      start:[-5.28,1.6,2.21,-.59,2.58,-3.08],
      shots:[
        ['发布会全场',-8.7,4.02,13.8,0,3.11,-1.28],
        ['舞台反打',.04,1.56,-1.42,.28,1.67,8],
        phase>=5?['话筒与作品页',-1.9,1.378,-.638,-1.861,.969,-.862,41]:['作者栏',-2.35,1.31,.21,-2.26,1.14,-.91],
        ['麦克风',-.86,1.51,.81,.34,1.39,.27]
      ],sky:'night',sun:[-6,12,-4],intensity:0,ambient:blackout?.31:.59,span:16});
    const step=phase===5?lifeBeat08(i,phase,['把话筒放回桌上的托架','取走署名作品页']):0;
    if(phase<6){
      if(mic)target(.05,1.449,.18,.03,1.02);
      else if(phase===5&&!step)target(-1.968,.977,-.88,-1.968,-.09);
      else if(phase===5)target(-1.774,.963,-.838,-1.774,-.09);
      else if(phase===3)target(-2.48,.988,-.731,-2.48,-.122);
      else target(-2.23,1.11,-1.05,-2.25,-.122);
    }
    light(-2.4,4.43,.11,'#ffc591',blackout?31:74,9);
    light(1.41,4.72,2.61,'#daeeff',blackout?55:85,11);
    light(.1,3.03,-3.1,'#97baf2',blackout?1:61,10);
    const carbon=paint('#27272c',.8),black=paint('#171822',.57),balcony=paint('#7a4f3a',.68),red=paint('#8f5640',.8);
    const uplight=blackout?.037:.093;
    for(const m of [balcony,red]){m.emissive.set('#985435');m.emissiveIntensity=uplight}
    const rimLight=paint('#c18353',.38,.4);
    rimLight.emissive.set('#c0956b');rimLight.emissiveIntensity=uplight*2;
    const dove=paint('#454350',.57),shell=paint('#3e3638',.87);
    shell.emissive.set('#3f3944');shell.emissiveIntensity=uplight;
    scene.environmentIntensity=blackout?.12:.23;
    box(0,4.75,-5.25,27,12,.29,black);
    box(0,4.75,22.7,27,12,.3,carbon);
    box(0,10.51,8.76,26,.36,28.3,black);box(0,-.91,8.76,26,.44,28.3,carbon);
    // The thrust apron, back wall, and screen use different curvatures.
    const apron=u=>3.59-1.05*(2*u-1)**2;
    skin(48,1,(u,v)=>[17.6*u-8.8,0,-4.91+(apron(u)+4.91)*(1-v)],coat(dove)).receiveShadow=true;
    skin(48,1,(u,v)=>[17.6*u-8.8,-.69+v*.69,apron(u)],coat(balcony));
    skin(48,1,(u,v)=>[17.6*u-8.8,-.069+v*.025,apron(u)+.007],hot);
    for(const s of [-1,1]){
      box(s*10.3,-.343,-1.2,3.02,.69,7.49,carbon);
      box(s*8.73,.108,1.63,.45,.213,.4,'black',.04).rotation.z=s*-.08;
      for(let j=0;j<5;j++){
        box(s*10.06,-.091-j*.138,2.67+j*.29,2.5,.091,.29,'walnut');
        box(s*10.06,-.041-j*.138,2.8+j*.29,2.49,.015,.036,hot);
      }
      const pot=group(s*8.57,0,-2.69);
      cyl(0,.22,0,.4,.44,carbon,.54,pot);
      cyl(0,.445,0,.478,.014,'#221912',.478,pot);
      for(let k=0;k<9;k++){
        let x=rand()*1.75-.875,y=1.54+rand()*1.7,z=rand()-.5;
        rod([0,.451,0],[x*.34,1.39,z*.6],.045,'walnut',pot);
        rod([x*.34,1.39,z*.6],[x,y,z],.025,'walnut',pot);
        for(let l=0;l<11;l++){
          const a=rand()*pi*2;
          oval(x+.21*cos(a),y+rand()*.33,z+.23*sin(a),.17,.068,.12,k%2?'#586238':'#374636',pot).rotation.z=.5*sin(a);
        }
      }
    }
    const title=blackout?null:paperMap(1536,640,(c,w,h)=>{
      const gradient=c.createLinearGradient(0,0,.2*w,h);
      for(const [p,s] of [[0,'#101b31'],[.6,'#344764'],[1,'#be8668']])gradient.addColorStop(p,s);
      c.fillStyle=gradient;c.fillRect(0,0,w,h);
      c.save();c.translate(w*.5,h*.49);
      c.strokeStyle='rgba(255,224,181,.46)';
      for(let n=0;n<26;n++){
        c.beginPath(); c.ellipse(0,0,430+n*1.8,220+n*.58,n*.011-.105,0,2*pi);c.stroke();
      }
      c.fillStyle='#ffddb0';c.textAlign='center';c.font='26px serif';
      c.fillText('I N D E P E N D E N T    G A M E S',0,-117);
      c.font='77px "Noto Serif CJK SC",serif';c.fillStyle='#fff7ed';c.fillText('独 立 游 戏 发 布 会',0,-6);
      c.fillRect(-43,37,86,3);
      c.font='48px serif';c.fillText(phase<2?'作者　陈默':'作者　　　 ',0,122);
      c.restore();
    });
    const screen=blackout?coat('#14141a'):new THREE.MeshBasicMaterial({map:title,side:THREE.DoubleSide});
    skin(54,1,(u,v)=>[(u-.5)*15.7,.62+6.61*v,-4.82+.86*(2*u-1)**2],screen);
    // Raked radial seating, kept outside the acting floor.
    const crowd=audience();
    for(let row=0;row<13;row++){
      const R=15.9+row*1.03,theta=Math.asin(10.32/R),a=.194*row-.69;
      const circle=(u,r,y)=>[r*sin((2*u-1)*theta),y,r*cos((2*u-1)*theta)-7];
      const line=coat(row%2===0?carbon:shell);
      skin(32,1,(u,v)=>circle(u,R-.54+v*1.03,a),line);
      skin(32,1,(u,v)=>circle(u,R-.54,a-.194+.194*v),line);
      skin(32,1,(u,v)=>circle(u,R-.54+.044*v,a+.004),hot);
      for(let k=-17;k<=17;k++){
        if(Math.abs(k)===11||Math.abs(k)===12||k===0)continue;
        const yaw=Math.asin(.57*k/R),x=R*sin(yaw),z=R*cos(yaw)-7;
        const chair=group(x,a,z);chair.rotation.y=yaw;
        box(0,.19,0,.147,.38,.31,black,0,chair);
        box(0,.403,-.027,.48,.106,.44,red,0,chair);
        box(0,.657,.203,.494,.674,.11,balcony,.046,chair).rotation.x=.09;
        box(-.258,.566,-.027,.062,.128,.474,carbon,0,chair);
        box(0,.984,.232,.464,.014,.082,rimLight,0,chair);
        box(-.258,.634,-.027,.066,.021,.45,balcony,0,chair);
        if(rand()<.88)crowd.person(x,a,z,yaw+pi,row>5);
      }
    }
    crowd.done();
    // Wall washers and lit truss. The shafts use an analytic additive falloff.
    function haze(from,to,r,tint,amount){
      const v=new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
      const glow=new THREE.ShaderMaterial({
        uniforms:{hue:{value:new THREE.Color(tint)},amount:{value:amount}},
        vertexShader:'varying vec2 tuv; varying float rim; void main(){tuv=uv;vec4 p=modelViewMatrix*vec4(position,1.);rim=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
        fragmentShader:'varying vec2 tuv; varying float rim;uniform vec3 hue; uniform float amount;void main(){gl_FragColor=vec4(hue,pow(tuv.y,2.)*pow(rim,1.2)*amount);}',
        blending:THREE.AdditiveBlending,transparent:true,depthWrite:false
      });
      const beam=mesh(new THREE.CylinderGeometry(.047,r,v.length(),20,1,true),glow);
      beam.position.set(...from).addScaledVector(v,.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),v.clone().normalize());
      beam.castShadow=false;
    }
    const cone=paperMap(128,256,(c,w,h)=>{
      c.fillStyle='#120b05';c.fillRect(0,0,w,h);
      for(let k=0;k<h;k++){
        const a=k/h,b=w*(.023+a*.37);
        const g=c.createLinearGradient(.5*w-b,k,.5*w+b,k);
        for(const [q,value] of [[0,.018],[.18,.17],[.5,1],[.82,.17],[1,.018]]){
          g.addColorStop(q,'rgba(255,161,72,'+value*(1-a)**2+')');
        }
        c.fillStyle=g;c.fillRect(0,k,w,1);
      }
    });
    const wash=new THREE.MeshBasicMaterial({map:cone,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    for(const side of [-1,1]){
      for(let j=0;j<12;j++){
        let z=-3.93+j*2.26,x=side*(11.63+.64*sin(j*.33));
        box(x,4.72,z,.58,11.34,2.28,j%3===0?balcony:shell);
        box(x-side*.37,4.85,z,.4,.23,2.41,'walnut');
        box(x-side*.61,4.93,z,.09,.034,2.43,gold);
        for(const y of [4.6,9.44]){
          box(x-side*.48,y,z,.37,.077,.24,carbon);
          box(x-side*.48,y-.044,z,.17,.017,.12,hot);
          const glow=mesh(new THREE.PlaneGeometry(2.14,4.07),wash);
          glow.position.set(x-side*.3,y-2.1,z);glow.rotation.y=-side*pi/2;
          glow.castShadow=false;
        }
        if(j%3===0)for(let k=0;k<18;k++)box(x-side*.34,1.92,z+k*.12-1.02,.054,5.17,.046,'walnut');
        box(x-side*.38,5.02,z-1.1,.1,10.35,.117,black);
      }
    }
    for(const z of [-2.9,1.3,5.4,10.7,16]){
      box(0,9.54,z,23.5,.097,.097,carbon);
      box(0,9.84,z,23.5,.097,.097,carbon);
      for(let k=0;k<46;k++)box(-11.35+.5*k,9.69,z,.57,.036,.049,black).rotation.z=(k%2?1:-1)*.55;
      for(let k=-5;k<=5;k++){
        const x=k*1.88;
        cyl(x,9.19,z,.167,.61,carbon,.194);
        cyl(x,8.882,z,.109,.024,k%2?ice:hot);
        if(z<6&&k%2!==0)haze([x,8.85,z],[x*.57,.16,z>0?0:-4.1],1.2,'#bad9ff',blackout?.11:.22);
      }
    }
    // Presenter, clicker laptop and live microphone at human scale.
    actor(10,1.29,.02,-.75);block(1.29,.02,.55,.42);shade(1.29,.02,1,.69).userData.performer=true;
    const desk=group(-2.06,0,-.91);
    box(0,.92,0,1.11,.081,.59,'walnut',.021,desk);
    box(0,.844,0,.99,.071,.48,black,.009,desk);
    for(const side of [-1,1])box(side*.438,.41,0,.08,.82,.44,carbon,.018,desk);
    shade(-2.06,-.91,1.59,.89);block(-2.06,-.91,1.11,.59);
    const laptop=group(-.177,.9675,-.025,desk);
    box(0,0,0,.388,.015,.258,'steel',.005,laptop);
    for(let k=0;k<5;k++)for(let q=0;q<15;q++)box((q-7)*.021,.008,-.094+.023*k,.019,.002,.02,black,0,laptop);
    box(0,.008,.072,.121,.0018,.069,'#667480',0,laptop);
    const lid=group(0,.011,-.122,laptop);lid.rotation.x=-.22;
    box(0,.127,0,.383,.26,.011,black,.005,lid);
    const lcd=mesh(new THREE.PlaneGeometry(.366,.215),screen,lid);lcd.position.set(0,.128,.0066);
    if(phase<6)prop(2,.286,.9605,.072,desk);
    // Felt cradle between the laptop and Chen's signed page. The mic goes
    // here after the final sentence; the centre-stage clip stays empty.
    const rest=group(.092,.9605,.03,desk);
    box(0,.004,0,.08,.008,.261,'rubber',.004,rest);
    for(const sign of [-1,1]){
      box(.022*sign,.012,.021,.012,.011,.16,carbon,.004,rest);
      box(.011*sign,.012,-.056,.008,.013,.083,carbon,.003,rest);
    }
    for(const x of [-.138,.138])cyl(x,.01,-.121,.009,.066,'steel',.009,laptop).rotation.z=pi/2;
    for(const x of [-.173,.173])for(let n=0;n<13;n++)
      box(x,.0079,-.095+.011*n,.014,.001,.0018,carbon,0,laptop);
    box(-.399,.973,.179,.089,.025,.041,black,.009,desk);
    cyl(-.42,.986,.179,.012,.004,blackout?'rubber':hot,.012,desk);
    const pole=group(.05,0,.18);
    cyl(0,.018,0,.152,.036,carbon,.139,pole);shade(.05,.18,.51,.51);
    cyl(0,.54,0,.012,1.06,black,.012,pole);cyl(0,1.17,0,.009,.38,'steel',.009,pole);
    cyl(0,.981,0,.019,.088,black,.019,pole);
    rod([0,1.35,0],[0,1.39,.01],.026,black,pole);
    // The grille and capsule stay together on the clip or in Chen Mo's hand.
    for(const s of [-1,1])rod([0,1.371,.002],[.023*s,1.416,.038],.006,black,pole);
    // One complete microphone, attached to the same recipient as its grille.
    let handset;
    if(resolvedDay||phase===5&&!step){
      const speaker=resolvedDay?actor(2,-.101,.965,pi,'receive'):lifeCarrier08(2,'receive');
      if(resolvedDay)shade(-.101,.965,.82,.72).userData.performer=true;
      handset=group(0,0,0,speaker.userData.grip);
      handset.rotation.x=.67;
    }else if(phase>=5){
      handset=group(0,.03945,-.015,rest);handset.rotation.x=pi/2-.055;
      shade(0,.006,.109,.29,.0083,rest);
    }else{
      handset=group(0,1.396,.011,pole);handset.rotation.x=1.056;
    }
    handset.name='陈默 · 话筒';
    cyl(0,-.003,0,.017,.205,black,.021,handset);
    cyl(0,-.105,0,.017,.005,'rubber',.017,handset);
    box(0,.035,.019,.011,.027,.003,carbon,.001,handset);
    box(0,.035,.021,.007,.011,.002,'steel',.001,handset);
    cyl(0,.074,0,.021,.009,'brass',.021,handset);
    const grille=paperMap(256,128,c=>{
      c.fillStyle='#383b3f';c.fillRect(0,0,256,128);
      for(const slope of [-1,1]){
        c.lineWidth=1.55;c.strokeStyle=slope===1?'#b4b9bb':'#83878c';
        c.beginPath();
        for(let k=-32;k<96;k++){c.moveTo(4*k,0);c.lineTo(4*k+slope*128,128)}
        c.stroke();
      }
    });
    const cap=new THREE.MeshStandardMaterial({map:grille,roughness:.43,metalness:.76,bumpMap:grille,bumpScale:.00047});
    const capsule=mesh(new THREE.SphereGeometry(1,40,22),cap,handset);
    capsule.position.y=.116;capsule.scale.set(.032,.038,.032);
    capsule.castShadow=capsule.receiveShadow=true;
    for(let k=-3;k<=3;k++){
      const r=.0324*Math.sqrt(1-(k*.25)**2);
      const rim=mesh(new THREE.TorusGeometry(r,k?.0008:.002,4,20),carbon,handset);
      rim.position.y=.116+k*.0095;rim.rotation.x=pi/2;
    }
    block(.05,.18,.28,.28);
    if(nightCut)nightCut08(i);
    return;
  }
  // Seaside dinner, low western light. The loggia is open on two sides.
  room({bounds:[-5.78,5.79,-5.98,6.64],
    start:[.497,1.6,4.43,-1.23,1.17,-4.74],
    shots:[
      ['海风与长桌',.52,1.26,3.74,-1.1,1.23,-5.47],
      phase===5?['手机来信',.653,.994,1.563,.415,.783,1.55,36]:['桌边的人',-3.81,1.49,1.58,.09,1.01,-1.01],
      ['日历特写',.466,1.001,2.196,.367,.781,2.19],
      ['回头望',-3.19,1.7,-5,.87,1.12,1.77]
    ],sky:night?'night':'dusk',sun:[-3.04,1.6,-16],
    intensity:night?.86:3.46,ambient:night?.495:1.47,span:11});
  const step=phase===5?lifeBeat08(i,phase,['把手机调成静音','带走空白日历']):0;
  if(phase===0)target(-.02,.7745,2.97,-.02,3.73);
  if(phase>=1&&phase<=4)target(.367,.795,2.19,1.242,2.19);
  if(phase===5&&!step)target(.415,.783,1.55,1.24,1.55);
  if(phase===5&&step){
    layout.shots[1][0]='手机已静音';
    target(.367,.781,2.19,1.242,2.19)
  }
  light(.09,2.44,2.24,'#ffd49a',night?10:2.83,6.3);
  light(.54,2.81,-1.73,'#ffca7a',night?13:3.4,7.3);
  light(3.42,2.54,-3.32,'#edc086',night?9:2.8,6);
  // Filtered, moving wave slopes. Reflections use the same solar azimuth as
  // the sky; the roughness footprint grows toward the horizon.
  const water=new THREE.ShaderMaterial({
    uniforms:{tm:{value:0},n:{value:night?1:0}},
    vertexShader:`
      varying vec3 pos;
      void main(){
        vec4 v=modelMatrix*vec4(position,1.);
        pos=v.xyz;
        gl_Position=projectionMatrix*viewMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 pos;
      uniform float tm,n;
      float hash(vec2 x){
        vec3 q=fract(vec3(x.xyx)*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 st){
        vec2 i=floor(st),a=fract(st);a=a*a*(3.-2.*a);
        return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
      }
      float swell(vec2 st,float att){
        mat2 m=mat2(1.9,.54,-.49,1.86);
        vec2 v=st*vec2(.72,1.57);
        float q=0.,k=.68;
        for(int a=0;a<4;a++){
          q+=noise(v+vec2(tm*.074*(float(a)+1.),-tm*.26))*k;
          v=m*v+13.82;
          k*=att*.53;
        }
        return q;
      }
      void main(){
        vec3 V=normalize(cameraPosition-pos),L=normalize(vec3(-.19,.10,-1.));
        float D=length(cameraPosition-pos),att=1.-smoothstep(25.,140.,D);
        float h=swell(pos.xz,att);
        vec3 N=normalize(vec3(h-swell(pos.xz+vec2(.12,0.),att),.74,h-swell(pos.xz+vec2(0.,.08),att)));
        vec3 R=reflect(-V,N);
        float F=pow(max(1.-dot(V,N),.0),4.);
        float toward=pow(max(0.,dot(normalize(-V.xz),normalize(L.xz))),20.);
        float sun=max(dot(R,L),0.);
        vec3 c=mix(vec3(.022,.082,.109),vec3(.14,.254,.355),clamp(.4+h*.42+N.z*.8,0.,1.));
        c+=vec3(.27,.17,.108)*toward*(.83+N.z)+F*vec3(.091,.087,.081);
        c=mix(c,vec3(.299,.32,.361)+toward*vec3(.22,.132,.072),smoothstep(64.,236.,D)*.86);
        c+=vec3(1.,.57,.25)*(pow(sun,58.)*.54+pow(sun,1180.)*6.);
        c=mix(c,c*vec3(.049,.092,.163),n);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sea=mesh(new THREE.PlaneGeometry(580,580),water);
  sea.rotation.x=-pi/2; sea.position.y=-3.1; sea.castShadow=false;
  bindSea08(sea,water,night);coast08(night);
  motion(t=>{water.uniforms.tm.value=t},sea);
  const stone=paint('#d7c9b6',.6), join=paint('#9e8e7e',.64), soffit=coat('ivory');
  const paving=['#fff4de','#f8eddf','#f4e6d4','#f1e3d4'].map(color=>{
    const m=matOf('concrete').clone();m.color.set(color).multiplyScalar(2.85);m.normalScale.set(.18,.18);m.roughness=.71;return m;
  });
  box(0,-.234,0,14,.386,14.98,join,.06);
  for(let l=0;l<14;l++)for(let k=0;k<10;k++)box(k*1.4-6.3,-.032,l*1.068-6.942,1.396,.064,1.064,paving[Math.floor(rand()*4)]);
  for(const a of [-1,1]){
    box(a*6.72,.217,0,.56,.434,14.92,stone,.053);
    box(a*6.435,.187,0,.02,.019,14.91,hot);
  }
  box(0,.178,-7.158,12.91,.36,.64,stone,.044);
  box(0,.147,-6.825,12.88,.012,.026,hot);
  box(0,2.24,7.42,14,4.48,.12,'ivory');
  box(0,2.24,7.21,10.1,4.48,.24,'walnut');
  for(let k=0;k<96;k++)box(-4.99+k*.105,2.21,7.043,.059,4.42,.1,'oak');
  box(0,3.89,6.981,10.1,.023,.036,hot);
  for(let k=0;k<7;k++){
    const s=group(6.39,0,-5.83+2.01*k);s.rotation.y=-pi/2;
    box(0,2.171,0,2.017,4.341,.042,'glass',0,s);
    box(-1.006,2.17,0,.048,4.34,.088,'steel',0,s);
  }
  // Twin cantilever ribs transition into the curved roof edge.
  function edge(u){return -2.46-4.62*u+2.68*sin((u+.13)*pi);}
  for(const y of [4.32,4.7]){
    skin(68,3,(u,v)=>[u*14-7,y,edge(u)+(7.49-edge(u))*(1-v)],soffit);
  }
  skin(68,2,(u,v)=>[u*14-7,4.32+.38*v,edge(u)],soffit);
  skin(68,1,(u,v)=>[u*14-7,4.358+.021*v,edge(u)-.009],night?hot:coat(gold));
  for(const d of [0,9.81]){
    const arch=(u,s,f)=>{
      const x=5.84-5.39*(1-cos(u*pi*.5)),y=4.47*sin(u*pi*.5);
      return [x-s*.76*cos(u*pi*.5),y-.47*s*sin(u*pi*.5)*(1-u**4),-4.77+d+f*.53+.5*sin(pi*u)+(d===0?3.88:.46)*u*u];
    };
    for(const k of [0,1]){
      skin(39,1,(u,v)=>arch(u,k,v),soffit);
      skin(39,1,(u,v)=>arch(u,v,k),soffit);
      skin(39,1,(u,v)=>arch(u,1.004,.038+.026*v+.88*k),coat(gold));
    }
    block(5.42,-4.505+d,.98,.74);
    shade(5.42,-4.5+d,1.79,1.36);
  }
  // A thick, bowed oak plank with end grain and shaped steel trestles.
  const bend=z=>.057*(z-1.56)**2-.14;
  const tray=(u,s,y)=>[bend(6.6*u-3.3)+.766*s,y,6.6*u-3.3];
  const oak=coat('oak'),endgrain=coat('walnut');
  oak.roughness=.79;oak.color.set('#e5c4a3');oak.envMapIntensity=.79;
  const face=skin(56,6,(u,v)=>tray(u,2*v-1,.77),oak);face.receiveShadow=true;
  // Align grain along the length of this 6.6 m slab. Keep its projected
  // scale independent of the short endgrain and the chair legs.
  const grain=face.geometry.attributes.uv;
  for(let j=0;j<grain.count;j++)grain.setX(j,grain.getX(j)*3.62);
  skin(56,1,(u,v)=>tray(u,2*v-1,.69),oak);
  for(const s of [-1,1]){
    skin(56,1,(u,v)=>tray(u,s,.69+.08*v),endgrain);
    skin(56,1,(u,v)=>tray(u,s*1.002,.729+.005*v),coat(gold));
    skin(1,1,(u,v)=>tray((s+1)*.5,2*u-1,.69+.08*v),endgrain);
  }
  for(let j=0;j<22;j++){const z=-3.15+j*.3;block(bend(z),z,1.576,.309);}
  for(const z of [-2.61,-.42,2.46]){
    const x=bend(z);
    shade(x,z,2.23,.73);
    box(x,.067,z,1.19,.134,.185,'walnut',.023);
    for(const s of [-1,1]){
      box(x+s*.34,.346,z,.13,.746,.152,'walnut',.024).rotation.z=s*.509;
      box(x+s*.5,.013,z,.105,.026,.169,gold,.006);
    }
    box(x,.63,z,1.24,.12,.18,'walnut',.018);
  }
  // Chair, charging plate, linen folds, water stem and cutlery.
  const china=paint('#efe9dd',.27),cloth=coat('linen'),clear=coat('glass');
  for(const [z,side,guest] of [[-2.45,-1,13],[-2.45,1,-1],[-1.32,1,14],[-1.32,-1,-1],[-.16,-1,15],[-.16,1,-1],[1.13,-1,-1],[2.35,-1,-1]]){
    const x=bend(z)+side*1.089,yaw=-side*pi/2,chair=group(x,0,z);chair.rotation.y=yaw;
    if(guest>=0)actor(guest,x,z,yaw,'sit');
    block(x,z,.59,.61);
    shade(x,z,.91,.97);
    for(const a of [-1,1]){
      for(const b of [-1,1]){
        rod([a*.248,.011,b*.221],[a*.198,.409,b*.172],.021,'walnut',chair);
        cyl(a*.248,.006,b*.221,.022,.012,'rubber',.021,chair).name='海台 · 脚垫';
        shade(a*.248,b*.221,.137,.126,.00065,chair)
      }
      rod([a*.244,.633,-.229],[a*.244,.618,.156],.022,'oak',chair);
      rod([a*.244,.618,.156],[a*.216,.421,.163],.017,'walnut',chair);
      rod([a*.218,.412,-.18],[a*.244,.819,-.253],.023,'walnut',chair);
    }
    box(0,.39,0,.504,.067,.43,'walnut',.023,chair);
    box(0,.44,.008,.487,.04,.442,'linen',.017,chair);
    skin(14,1,(u,v)=>[(2*u-1)*.249,.628+.211*v,-.274+(2*u-1)**2*.039-.017*v],endgrain,chair);
    box(0,.831,-.268,.51,.036,.049,'walnut',.015,chair);
    const setting=group(bend(z)+side*.456,.77,z);setting.rotation.y=yaw;
    shade(0,0,.47,.45,.0005,setting);shade(-.141,.194,.116,.123,.0007,setting);
    for(const s of [-1,1])shade(.193*s,0,.052,.289,.0004,setting);
    cyl(0,.006,0,.108,.012,china,.166,setting);
    cyl(0,.016,0,.124,.009,gold,.124,setting);
    cyl(0,.022,0,.125,.006,china,.135,setting);
    skin(26,12,(u,v)=>[(u-.5)*.213,.028+.012*(1+sin(u*16+v)+.21*cos(v*8)),(v-.5)*.143+.025*sin(5*u)],cloth,setting);
    for(const a of [-1,1]){
      box(.193*a,.004,0,.017,.007,.205,'chrome',.003,setting);
      if(a===-1)for(let j=-1;j<2;j++)box(.193*a+.009*j,.007,.113,.0036,.003,.045,'chrome',0,setting);
      else box(.184*a,.006,.072,.019,.003,.089,'chrome',.001,setting);
    }
    cyl(-.141,.004,.194,.037,.008,'glass',.037,setting);
    cyl(-.141,.054,.194,.0035,.105,'chrome',.0035,setting);
    const cup=mesh(new THREE.LatheGeometry([[.003,.098],[.033,.108],[.041,.131],[.04,.16],[.031,.203]].map(a=>new THREE.Vector2(...a)),18),clear,setting);
    cup.position.set(-.141,0,.194);
    const rim=mesh(new THREE.TorusGeometry(.031,.0012,5,19),matOf('steel'),setting);
    rim.position.set(-.141,.201,.194);rim.rotation.x=pi/2;
  }
  // A cupped petal tapers into the calyx. Vary the tilt of the corollas
  // independently of the positions so the travel-print seed stays stable.
  const buds=[],centres=[],leaves=[],pollen=[],garden=rng08(528067);
  function blade(length,width,green){
    const g=new THREE.PlaneGeometry(1,1,width,length),tints=[];
    for(let j=0;j<=length;j++)for(let k=0;k<=width;k++){
      const t=j/length,u=2*k/width-1;
      // Narrow petiole, convex midrib and rolled sides. The tip of each
      // petal is rounded and ruffled rather than ending in a polygonal notch.
      const w=green?Math.pow(sin(pi*t),.84):.067+Math.pow(sin(pi*t),.46)*(.65+.48*t);
      const vein=.043*Math.cos(13*u+1.8*t)*t;
      const h=green?.39*sin(t*pi)-.22*u*u+.09*cos(5*u)-.45*t*t:
        .56*t*t+.115*u*u*w+vein+.074*sin(6*t+u);
      g.attributes.position.setXYZ(j*(width+1)+k,u*w+.07*t*t,h,t);
      if(green)tints.push(.72+.16*t,.76+.21*t+.12*Math.exp(-u*u*57),.64+.29*t);
      else tints.push(1,.55+.45*Math.sqrt(t),.31+.69*Math.sqrt(t))
    }
    g.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
    g.computeVertexNormals();
    return g
  }
  const petal=blade(10,6,false),leaf=blade(8,4,true);
  // Hollow porcelain with a rolled lip, a recessed foot ring and a
  // darker inner glaze. Stems flare out only once clear of the neck.
  const vessel=new THREE.LatheGeometry([[0,.004],[.048,.004],[.05,0],[.065,0],
    [.067,.002],[.067,.005],[.077,.009],[.082,.016],[.083,.039],
    [.072,.086],[.057,.111],[.054,.126],[.056,.133],[.055,.136],
    [.052,.137],[.05,.135],[.049,.126],[.052,.109],[.067,.085],
    [.077,.038],[.074,.019],[.069,.014],[0,.014]].map(p=>new THREE.Vector2(...p)),36);
  const clay=paint('#c9b298',.412);
  for(const z of [-1.9,-.64,.45]){
    const vase=group(bend(z),.77,z);shade(0,0,.285,.273,.0006,vase);
    vase.name='海台 · 插花瓶';
    mesh(vessel,clay,vase).castShadow=true;
    cyl(0,.08,0,.067,.003,'#44503a',.067,vase);
    for(let j=0;j<14;j++){
      const a=j*2.4+.22*garden(),r=.48+.53*garden();
      const x=.169*r*cos(a),y=.217+.127*rand()+.045*(1-r),q=.148*r*sin(a);
      const mouth=[.036*cos(a),.14,.033*sin(a)];
      rod([.026*cos(a),.014,.023*sin(a)],mouth,.00165,'#566644',vase);
      rod(mouth,[x,y,q],.00165,'#566644',vase);
      const u=bend(z)+x,v=.77+y,w=z+q;
      const tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(.68*sin(a),0,-.64*cos(a)));
      const rot=new THREE.Euler().setFromQuaternion(tilt);
      const heart=v3(0,.0042,0).applyQuaternion(tilt).add(v3(u,v,w));
      centres.push([...heart.toArray(),.009,.006,.009,rot.x,rot.y,rot.z,j%3?'#a77526':'#a65f1d']);
      for(let k=0;k<18;k++){
        const angle=k*2.39996,d=.007*Math.sqrt(k/18);
        const pt=v3(d*cos(angle),.006-.002*k/18,d*sin(angle)).applyQuaternion(tilt).add(heart);
        pollen.push([...pt.toArray(),.0013,.00155,.0013,rot.x,rot.y,rot.z,k%2?'#f6c355':'#ef9930']);
      }
      for(let l=0;l<2;l++){
        const t=.39+l*.29;
        leaves.push([bend(z)+mouth[0]*(1-t)+x*t,.91+(y-.14)*t,z+mouth[2]*(1-t)+q*t,
          .009+.006*garden(),.019,.036+.026*garden(),-.3+.52*garden(),a+1.2+3.04*l,.55*garden(),
          l?'#7a893f':'#526138']);
      }
      const size=.031+.012*garden();
      for(let l=0;l<10;l++){
        const axis=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.02+.17*sin(l+j),a+l*pi*.2,.18*garden()-.09,'YXZ'));
        const turn=new THREE.Euler().setFromQuaternion(axis.premultiply(tilt));
        const tint=j%2?(l%2?'#fff1d8':'#fffbeb'):(l%2?'#da785b':'#ef9f73');
        buds.push([u,v+.001,w,size*.37,size*.5,size*(.94+.11*garden()),turn.x,turn.y,turn.z,tint]);
      }
    }
  }
  const tissue=new THREE.MeshStandardMaterial({roughness:.73,side:THREE.DoubleSide,vertexColors:true});
  tissue.userData.finish='paper';
  coastScatter08(petal,buds,world,tissue);
  coastScatter08(leaf,leaves,world,tissue);
  coastScatter08(new THREE.SphereGeometry(1,14,8),centres);
  if(!renderer.cpu)coastScatter08(new THREE.IcosahedronGeometry(1,0),pollen);
  // Small original travel prints. No reference art is projected on the set.
  for(const [k,x,z] of [[0,-.02,2.97],[1,-.37,2.71],[2,.291,2.85],[3,.282,1.79],[4,-.181,1.45],[5,-.107,2.29],[6,.026,1.02]]){
    const print=group(x,.7722,z);print.rotation.y=k*.313-.67;
    shade(0,0,.414,.314,-.0018,print);
    box(0,0,0,.258,.004,.183,'paper',0,print);
    const map=paperMap(432,288,(c,w,h)=>{
      c.scale(1.5,1.5);w=288;h=192;
      c.fillStyle=['#e2ad87','#7fb5d6','#83615a'][k%3];c.fillRect(0,0,w,h);
      c.fillStyle='#ffedba';c.beginPath();c.arc(65+k*19,59,21,0,2*pi);c.fill();
      for(let j=0;j<3;j++){
        c.beginPath();c.moveTo(0,163);
        for(let a=0;a<289;a+=4)c.lineTo(a,106+16*j+21*sin(a*.057+j+k)+rand()*9);
        c.lineTo(288,192);c.lineTo(0,192);c.fillStyle=['#99837c','#4b5d63','#1c424d'][j];c.fill();
      }
      c.fillStyle='#285f79';c.fillRect(0,141,w,51);
      c.fillStyle='#fff2cc';for(let a=0;a<64;a++)c.fillRect(rand()*w,143+rand()*48,rand()*14,1);
      const m=37*(k+1);
      c.fillStyle='#fff9d3';c.beginPath();c.moveTo(m,151);c.lineTo(m,109);c.lineTo(m+20,149);c.fill();
      c.fillStyle='#3d3228';c.fillRect(m-4,154,32,5);
      // Cliffs, pines, small port lights and different horizons on the prints.
      if(k%2){
        for(let j=0;j<30;j++){
          const x=rand()*w,y=128+12*sin(j),a=5+rand()*16;
          c.fillStyle=j%3?'#b68b65':'#cebda4';c.fillRect(x,y-a,12,a+6);
          c.fillStyle='#74372b';c.beginPath();c.moveTo(x-2,y-a);c.lineTo(x+6,y-a-7);c.lineTo(x+14,y-a);c.fill();
          c.fillStyle='#f2c277';c.fillRect(x+2,y-a+2,3,4);
        }
      }else{
        for(let j=0;j<32;j++){
          const x=(k%3?1:-1)*(rand()*109)+(k%3?0:w),a=rand()*67+16;
          c.fillStyle='#233736';c.fillRect(x,171-a,2,a);
          for(let h=0;h<4;h++){
            c.beginPath();c.moveTo(x,164-a+h*8);c.lineTo(x-5-h,180-a+h*8);c.lineTo(x+5+h,180-a+h*8);c.fill();
          }
        }
      }
      const haze=c.createLinearGradient(0,0,0,192);haze.addColorStop(0,'#192e5c8e');haze.addColorStop(.45,'#ffd99216');haze.addColorStop(1,'#1a24365e');c.fillStyle=haze;c.fillRect(0,0,w,h);
      for(let j=0;j<700;j++){c.fillStyle=j%2?'#ffe5c33d':'#16243322';c.fillRect(rand()*w,rand()*h,rand()*3,.7)}
    });
    const printFace=mesh(new THREE.PlaneGeometry(.235,.151),new THREE.MeshStandardMaterial({map,roughness:.35}),print);
    printFace.rotation.x=-pi/2;printFace.position.y=.0023;
    printFace.receiveShadow=true;
  }
  for(const [x,z] of [[.467,3.19],[-.181,1.88]]){
    skin(26,12,(u,v)=>[x+(u-.5)*.409,.786+.027*sin(u*pi)*(.94+cos(20*u+3*v))-.032*Math.max(0,v-.7),z+.28*(v-.5)+.055*sin(5*u)],cloth);
    shade(x,z,.47,.365,.771);
  }
  const diary=group(.367,.7703,2.19);diary.rotation.y=pi/2;
  if(phase<6)prop(5,0,0,0,diary,phase===5?0:1);
  rod([.461,.777,2.462],[.23,.777,2.415],.006,'walnut');
  rod([.461,.777,2.462],[.486,.777,2.467],.004,'brass');
  // Centre the writing inside Jan 18, on the same grid as the printed diary.
  if(resolvedDay||phase===3&&!nightCut){
    const note=paperMap(192,96,c=>{
      c.fillStyle='#fff6df';c.fillRect(0,0,192,96);c.fillStyle='#932e23';
      c.textAlign='center';c.font='bold 75px serif';c.fillText('空着',96,75);
    });
    const written=mesh(new THREE.PlaneGeometry(.032,.015),new THREE.MeshBasicMaterial({map:note,transparent:true,depthWrite:false}),diary);
    written.position.set(0,.01115,.0163);written.rotation.x=-pi/2;
    motion(t=>{written.material.opacity=1-clamp((t-1.24)*1.42,0,1)},written);
  }
  if(nightCut||phase>=4){
    // The discarded page sits ON the timber, not below it. Avoid the prints
    // to the left of the binding and the linen at the next place setting.
    const scrap=group(-.47,0,.169,diary);scrap.rotation.y=.165;
    scrap.name='纪衡 · 撕下的日历页';
    shade(0,0,.317,.219,.0001,scrap);
    const leaf=skin(30,16,(u,v)=>[(u-.5)*.241,
      .00032+.0035*(1+sin(10*u+v*3))*v**4+.01*(1-v)**14,
      (v-.5)*.173+.0035*(1-v)**6*cos(28*pi*u)],coat('paper'),scrap);
    leaf.receiveShadow=true;
    for(let d=0;d<16;d++)oval((d-7.5)*.0146,.0064,-.083,.0023,.0004,.0029,'#845237',scrap);
  }
  const phone=group(.415,.7757,1.55);shade(.415,1.55,.245,.16,.7708);phone.rotation.y=1.33;
  phone.name='纪衡 · 手机';
  box(0,0,0,.081,.011,.162,'steel',.005,phone);
  box(0,.0055,0,.079,.002,.16,paint('#10181f',.14,.17),.0009,phone);
  if(phase===5&&!step){
    const messages=paperMap(368,720,c=>{
      const g=c.createLinearGradient(0,0,300,720);
      g.addColorStop(0,'#243247');g.addColorStop(1,'#796959');c.fillStyle=g;c.fillRect(0,0,368,720);
      c.fillStyle='#121819';c.fillRect(131,12,106,22);
      c.font='bold 37px sans-serif';c.fillStyle='#fff2db';c.fillText('消息',29,122);
      for(const [k,who] of ['朋友','同事','家人'].entries()){
        const y=168+155*k;
        c.fillStyle='#f3ede7';c.fillRect(21,y,326,138);
        c.fillStyle='#7a4f3a';c.font='bold 28px sans-serif';c.fillText(who,43,y+50);
        c.fillStyle='#2e3746';c.font='31px sans-serif';c.fillText('明天做什么？',43,y+106);
      }
    });
    const screen=mesh(new THREE.PlaneGeometry(.074,.15),new THREE.MeshBasicMaterial({map:messages}),phone);
    screen.position.y=.0069;screen.rotation.x=-pi/2;
  }
  if(nightCut)nightCut08(i);
}

// Single-colour instances share geometry. The software path can only draw
// individual meshes, so keep their transforms identical to the GPU batches.
function coastScatter08(g,parts,parent=world,finish=null){
 if(!parts.length)return;
 const batch=renderer.cpu?null:new THREE.InstancedMesh(g,finish||new THREE.MeshStandardMaterial({roughness:.91,side:THREE.DoubleSide}),parts.length);
 const tmp=new THREE.Object3D();
 parts.forEach(([x,y,z,w,h,d,u,v,t,color],i)=>{
  const o=batch?tmp:new THREE.Mesh(g,paint(color,.91));
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(u,v,t);o.updateMatrix();
  if(batch){batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,new THREE.Color(color))}
  else parent.add(o);
 });
 if(batch){batch.computeBoundingSphere();parent.add(batch)}
}

// The table is on a terrace, 3.1 m above the tide. This distant headland
// gives the water a real silhouette to reflect. No new exit or interaction.
function coast08(night){
 const rnd=rng08(8485),pi=Math.PI;
 const rock=paint('#504d4b',.947),rail=paint('#403e38',.7,.32),copper=paint('#9f5e39',.567,.41);
 const lamp=new THREE.MeshBasicMaterial({color:new THREE.Color(night?3.62:1.5,night?1.81:.88,.43)});
 scene.fog=new THREE.FogExp2(night?'#243651':'#e8c4ae',night?.011:.0068);
 const stone=matOf('concrete').clone();stone.color.set('#c0b8a8');stone.normalScale.setScalar(.44);
 // The terrace is carried by curved ribs, with the tide flowing underneath.
 box(0,-.425,0,13.83,.312,14.78,stone,.15);
 for(let x of [-5.27,0,5.27])for(let z of [-5.24,0,5.24]){
  cyl(x,-2.381,z,.57,3.8,stone,.834);
  cyl(x,-1.013,z,.8,.97,stone,1.79);
  cyl(x,-.71,z,1.48,.08,rail,1.54);
  cyl(x,-2.87,z,.646,.13,rail)
 }
 box(0,-.369,-7.401,13.641,.092,.07,rail);
 // Oblique bedding undercuts the coast. Continuous Cartesian sampling
 // avoids radial normals at the summit and the identical tips of tidal rocks.
 rock.userData.finish='limestone';
 function banding(m){
  m.userData.finish='limestone';
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 outcrop=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    // The packed finish tile supplies non-periodic distortion at outcrop
    // scale. The same metre coordinates continue across separate stones.
    vec2 axis=vec2(outcrop.x-.41*outcrop.z,outcrop.y+.26*outcrop.z);
    float fold=texture2D(relief08,axis*.061).b-.5;
    float salt=texture2D(relief08,axis*.181+vec2(.38,.13)+fold*.031).b-.5;
    float wet=1.-smoothstep(-3.08,-2.48,outcrop.y+.23*salt);
    float seam=outcrop.y*5.6+outcrop.x*.79+.28*outcrop.z+3.1*fold+1.32*salt;
    float veins=smoothstep(.79,1.,sin(seam))*smoothstep(-.21,.27,fold+salt);
    float mineral=.86+.79*fold+.53*salt+.24*veins;
    diffuseColor.rgb*=max(.24,mineral)*mix(vec3(1.),vec3(.34,.38,.44),wet);
    roughnessFactor=clamp(roughnessFactor-wet*.43-veins*.11,.16,1.);
   `);
  };
  return m
 }
 banding(rock);
 function crag(x,z,w,d,h,seed){
  const big=w>7,n=big?146:24,m=big?84:18;
  const g=new THREE.PlaneGeometry(1,1,n,m),p=g.attributes.position;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const a=2.52*(i/n-.5),b=2.52*(j/m-.5);
   const X=w*a,Z=d*b,q=X*.83+Z*.64+seed,r=Z*.94-X*.31+seed;
   const fissure=.087*Math.sin(q*1.21)+.065*Math.sin(2.12*r+.46*Math.cos(q*3.3))+
     .035*Math.sin(5.64*q+2.78*r)+.018*Math.cos(11.31*r+6.42*q);
   const squeeze=.072*Math.cos(seed+X*.61);
   const u=a-.116+squeeze+.064*b,v=b+fissure*.43;
   const crest=big?1-u*u*.89-v*v*1.02+fissure*.67:
     .78-u*u*.79-v*v*.78+.32*u*Math.sin(seed)+fissure;
   const c=Math.max(0,crest),rise=Math.min(1,Math.pow(c,.76)*1.29);
   const shelf=(.092*Math.sin(19*rise+q*.4)+.063*Math.sin(41*rise+Z))*(big?1:.6);
   const y=-4.09+h*rise+(big?1.19:.73)*fissure+shelf;
   p.setXYZ(j*(n+1)+i,X+.129*rise+fissure*.57,y,Z+.082*Math.sin(y*8+.4*q))
  }
  g.computeVertexNormals();
  const o=mesh(g,rock,x,0,z);o.material.side=THREE.DoubleSide;o.castShadow=false;
  return o
 }
 // Eroded saddles continue below the waterline. Offset the spurs fore
 // and aft so the mountain silhouette never terminates on a vertical wall.
 const horizon=new THREE.MeshStandardMaterial({roughness:1,vertexColors:true});
 for(let j=0;j<7;j++){
  const x=-91+j*34,z=-137-rnd()*35,w=38+rnd()*27,d=31,h=4+rnd()*12;
  const n=104,m=7,g=new THREE.PlaneGeometry(1,1,n,m),p=g.attributes.position,tints=[];
  for(let k=0;k<=m;k++)for(let i=0;i<=n;i++){
   const a=i*2/n-1,b=k*2/m-1,r=a+.092*b+3.5*j;
   const fold=.72+.15*Math.sin(6*r)+.091*Math.cos(14*r)+.048*Math.sin(31*r)+.027*Math.cos(67*r)+.016*Math.sin(122*r);
   const y=h*fold*Math.pow(1-a*a,.62)*Math.pow(1-b*b,.82);
   p.setXYZ(k*(n+1)+i,w*a,y-4.09,d*(b+.13*Math.sin(r*8)));
   const c=new THREE.Color(night?'#303c51':'#78747b').lerp(new THREE.Color(night?'#4d5c72':'#bba294'),Math.max(0,.55-y*.051+.12*Math.cos(12*r)));
   tints.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  g.computeVertexNormals();
  const o=mesh(g,horizon,x,0,z);o.castShadow=o.receiveShadow=false;
 }
 const x=-25,z=-46;
 const headland=crag(x,z,14.4,7.2,6.36,.31);
 for(let k=0;k<16;k++)crag(x-15+1.98*k,z+4+rnd()*3,1.46+rnd()*2.02,1.59,1.18+rnd()*1.15,k);
 // Painted steel light tower on a concrete collar. Lens and railing are
 // separate so the open lantern gallery reads against the sky.
 const X=x+2,Z=z+.2;
 headland.updateMatrixWorld(true);
 const place=new THREE.Raycaster(),down=v3(0,-1,0);
 function ground(a,b){
  place.set(v3(a,10,b),down);
  return place.intersectObject(headland,false)[0]?.point.y??-4
 }
 // Smooth the worn facets and shear each strata template separately.
 function worn(seed){
  const g=new THREE.SphereGeometry(1,12,8),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const t=1+.14*Math.sin(7*x+seed+3*y)*Math.cos(5*z+seed)+.08*Math.cos(12*y+z);
   p.setXYZ(i,x*t+y*.18,Math.min(.74,y*t)+x*.13,z*t);
  }
  g.computeVertexNormals();return g;
 }
 const shades=['#645c54','#68594e','#75695d','#534e49','#434345'],shelves=[[],[],[]];
 for(let k=0;k<296;k++){
  const a=-38.8+rnd()*27.36,b=-45+rnd()*6.53;
  const y=ground(a,b);
  if(y< -3.65||Math.hypot(a-X,b-Z)<2.31)continue;
  const r=.21+rnd()**2*.94;
  shelves[k%3].push([a,y-.074,b,r*1.15,.13+r*.37,.21+r*.43,.25*rnd(),rnd()*.68-.32,rnd()*.36-.06,shades[k%5]]);
 }
 const shale=banding(new THREE.MeshStandardMaterial({roughness:.875,side:THREE.DoubleSide}));
 shelves.forEach((parts,i)=>coastScatter08(worn(i),parts,world,shale));
 cyl(X,1.07,Z,2.41,2.57,stone,2.18);
 cyl(X,1.95,Z,2.24,1.4,stone,2.1);
 cyl(X,6.48,Z,1.694,7.68,'ivory',1.04);
 for(const h of [2.69,10.28,10.47,12.24])cyl(X,h,Z,h<4?1.78:1.48,.169,rail);
 cyl(X,11.39,Z,.768,1.74,'glass');
 cyl(X,11.41,Z,.421,1.297,lamp);
 cyl(X,12.65,Z,1.41,.782,copper,.224);
 rod([X,12.86,Z],[X,14.198,Z],.032,rail);
 for(let k=0;k<16;k++){
  const a=k*pi/8,dx=Math.sin(a),dz=Math.cos(a);
  rod([X+dx*1.39,10.49,Z+dz*1.39],[X+dx*1.39,11.239,Z+dz*1.39],.025,rail);
  if(k%2===0)rod([X+dx*.79,10.49,Z+dz*.79],[X+dx*.79,12.24,Z+dz*.79],.051,rail);
  if(k<6){
   const y=3.45+k*1.05,z=Z+1.6-k*.088;
   box(X+.44,y,z,.269,.542,.19,rail,.018);
   box(X+.44,y-.281,z+.073,.364,.064,.216,'ivory',.014)
  }
 }
 for(const y of [10.933,11.22])mesh(new THREE.TorusGeometry(1.39,.028,6,36),rail,X,y,Z).rotation.x=pi/2;
 // Set every trunk onto the irregular rock with a vertical triangle test.
 // Salt wind bends the trunks towards shore. Staggered overlapping
 // boughs leave glimpses of sky under their crowns.
 const breeze=rng08(8785),needles=[],bark=[],green=['#344638','#485338','#25372b','#47513d'];
 for(let k=0;k<13;k++){
  const x=-34.4+.614*k,z=-46+rnd()*2.22,h=1.06+rnd()*2.37;
  const foot=ground(x,z);
  if(foot< -1.3)continue;
  const lean=.12+breeze()*.24,H=h*.94;
  bark.push([x+H*lean*.5,foot+H*.5-.09,z,.085,H*Math.hypot(1,lean)+.21,.085,0,0,-Math.atan(lean),'#41372e']);
  // A continuous branch starts on the leaning trunk. Tapered sprays
  // overlap the branch along its outer two thirds, in the prevailing wind.
  for(let j=0;j<16;j++){
   const t=.32+.66*(j+breeze()*.65)/16,a=j*2.39+k;
   const len=(.19+.53*(1-t))*(.69+breeze()*.65)*Math.sqrt(H*.64);
   const dx=len*(Math.cos(a)+.21),dz=len*Math.sin(a);
   const by=foot+t*H,dy=len*(.44+breeze()*.36);
   const ax=x+lean*H*t;
   const rot=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0,1,0),v3(dx,dy,dz).normalize()));
   bark.push([ax+dx*.5,by+dy*.5,z+dz*.5,.036,Math.hypot(dx,dy,dz),.036,rot.x,rot.y,rot.z,'#564438']);
   for(let n=1;n<=3;n++){
    const u=.19+n*.255,w=.09+(.125+.073*breeze())*Math.sqrt(len);
    needles.push([ax+dx*u,by+dy*u,z+dz*u,w*1.57,w*.88,w,.28*breeze(),-a,breeze()*.51,green[(j+n+k)%4]]);
   }
  }
 }
 coastScatter08(new THREE.CylinderGeometry(.36,1,1,6),bark);
 // Crossed branchlets with jagged terminal whorls, lit on both faces.
 const twigs=[];
 for(let j=0;j<17;j++){
  const a=j*2.39996,u=.39+breeze()*.65,xx=Math.cos(a)*u,zz=Math.sin(a)*u;
  const yy=.22+breeze()*.89;
  twigs.push(0,-.24,0,xx,yy,zz,xx*.45-zz*.5,.09,zz*.45+xx*.5);
  twigs.push(0,-.24,0,xx*.45+zz*.5,.09,zz*.45-xx*.5,xx,yy,zz);
 }
 const sprays=new THREE.BufferGeometry();
 sprays.setAttribute('position',new THREE.Float32BufferAttribute(twigs,3));sprays.computeVertexNormals();
 coastScatter08(sprays,needles);
 layout.shots.push(['海面与远岸',-4.59,1.305,-5.88,-17.2,1.108,-40.3,42],
                   ['从海上回望',-11.59,-.41,-19.65,-1.69,.812,-2.67,43])
}
