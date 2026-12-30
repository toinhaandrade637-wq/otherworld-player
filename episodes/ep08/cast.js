// A02–A09. Staging figures in metres, local +Z is forward.
// The trouser, sleeve and shoe profiles follow each joint rather than scaling a whole posed figure.
function actor(index,x,z,yaw=0,pose='stand',y=0,parent=world,stride=0) {
  const i=index, root=group(x,y,z,parent), V=THREE.Vector3, pi=Math.PI;
  let [scale,coat,pants,trim,hair,skin]=[
    [1.01,'#8898a5','#384453','#d7e1df','#211f25','#e1ab8c'],
    [1.025,'#a72524','#25242b','#f05939','#241b1b','#be7850'],
    [.99,'#22314b','#17232e','#519aba','#16202a','#ddaa89'],
    [1,'#f5e5c8','#ba936e','#d59769','#543127','#efba99'],
    [.934,'#251e29','#27212b','#c52736','#201c26','#e1a280'],
    [1.035,'#c54b28','#464047','#ffc278','#96301e','#d99066'],
    [.96,'#23232d','#21222b','#c3b398','#28212a','#dda17d'],
    [1.015,'#a99e87','#484954','#e2ddcd','#282126','#dea580'],
    [.98,'#486a63','#514037','#dae1c7','#52423b','#c48961'],
    [.945,'#ac6761','#544654','#f9dba9','#49302b','#d99d7a'],
    [1.005,'#303846','#283140','#b89569','#2b2626','#d69b76'],
    [1,'#335460','#243944','#d6a664','#52423b','#d49b77'],
    [.973,'#ab6745','#342f39','#ffe4b4','#231e24','#e2ad8b'],
    [.94,'#708f91','#554855','#ede8d7','#77635a','#d89c7b'],
    [1.038,'#88614c','#232e39','#d8b281','#261d1a','#c98e68'],
    [.971,'#e8b573','#604640','#f2efcc','#483036','#e4ae8f']
  ][i];
  const holds=pose==='return'&&i<6?keepsake08(i,root,scale,skin):[];
  const graduate=pose==='graduate', dine=pose==='dining', legs=[],arms=[];
  // Cloth response uses the shared linear roughness and normal channels.
  function cloth(tint){
    if(!textures.cloth?.normalMap)return paint(tint,.87);
    return cached(materials,'tailor'+tint,()=>{
      const m=new THREE.MeshStandardMaterial({color:tint,roughness:.96,normalMap:textures.cloth.normalMap,roughnessMap:textures.cloth.roughnessMap});
      m.normalScale.setScalar(.17);return m;
    })
  }
  coat=cloth(coat);pants=cloth(pants);
  const sit=dine||pose==='sit'||pose==='cheerSit', walk=pose==='walk', soup=pose==='soup';
  const slim=[3,4,6,9,12,13,15].includes(i), suit=i===6||i===10, sport=i===1,
    broad=sport||i===5||i===8, boot=i===4||suit, ivory='#eee9de', ink='#251d22';
  root.name=['林序','阿野','陈默','周之之','程希','纪衡','徐主任','哥哥','父亲','母亲','主持人','街廊居民甲','街廊居民乙','纪衡母亲','朋友甲','朋友乙'][i];
  root.rotation.y=yaw;
  const body=group(0,0,0,root);
  body.scale.setScalar(scale);
  const advance=walk?Math.cos(stride):0,
        hip=sit?.46/scale+.076:.931-.046*advance**2,
        drop=.931-hip;
  const torso=group(0,-drop,0,body);
  torso.rotation.y=advance*.11;
  const half=slim?.159:broad?.196:.18, thick=slim?.85:broad?1.01:.94;
  function mesh(geom,color,p) {
    const m=new THREE.Mesh(geom,typeof color==='string'?matOf(color):color);
    m.castShadow=m.receiveShadow=true;
    p.add(m);return m;
  }
  // Section rings [height, transverse radius, depth radius, depth offset, lateral offset].
  function loft(p,color,rows,n=12) {
    const verts=[],faces=[],uv=[];
    for(let j=0;j<rows.length;j++) {
      const [h,w,d=w,dz=0,dx=0]=rows[j];
      for(let k=0;k<n;k++){
        const a=k*2*pi/n;
        verts.push(dx+Math.sin(a)*w,h,dz+Math.cos(a)*d);
        uv.push(k/n,j/(rows.length-1));
        if(j){const b=j*n+k,c=j*n+(k+1)%n;faces.push(b-n,c-n,b,c-n,c,b);}
      }
    }
    const end=(rows.length-1)*n;
    for(let k=1;k<n-1;k++) faces.push(0,k+1,k,end,end+k,end+k+1);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(faces);g.computeVertexNormals();
    return mesh(g,color,p);
  }
  function peb(p,m,x,y,z,a,b,c,n=9) {
    const o=mesh(new THREE.SphereGeometry(1,n,6),m,p);
    o.scale.set(a,b,c);o.position.set(x,y,z);return o;
  }
  function limb(p,m,a,b,r,R,wrinkle=0) {
    const d=new V().subVectors(b,a), l=d.length(), f=group(a.x,a.y,a.z,p);
    f.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());
    const rows=[[-.58*r,r*.56],[-r*.20,r*.92],[l*.14,r],[l*.43,r*.92],[l*.61,(r+R)*.5]];
    if(wrinkle) rows.push([l*.72,R*1.07],[l*.76,R*1.16],[l*.79,R*.98],[l*.84,R*1.12]);
    rows.push([l*.96,R],[l+.14*R,R*.89],[l+.38*R,R*.61]);
    loft(f,m,rows,10);return [f,l];
  }
  function joint(p,mat,a,b,r) { return rod(a,b,r,mat,p); }
  function loop(p,m,x,y,z,r,t,sx=1,sy=1) {
    const o=mesh(new THREE.TorusGeometry(r,t,5,20),m,p);
    o.position.set(x,y,z);o.scale.set(sx,sy,1);return o;
  }

  for(const s of [-1,1]){
    const swing=walk?Math.max(0,s*Math.sin(stride)):0;
    const footZ=sit?.408:walk?s*.273*advance:s*(sport||i===5?.085:.035);
    const footX=s*(sit?.118:sport?.147:slim?.086:.111);
    const lift=.076*swing, ankle=new V(footX,.097+lift,footZ);
    const upper=new V(.092*s,hip,0), k=new V((footX+.094*s)*.5,sit?.509:(hip+ankle.y)*.5,
      sit?.426:footZ*.49+.039+swing*.125);
    const [thigh,lt]=limb(body,pants,upper,k,.094*thick,.069*thick,1);
    const [shin,l]=limb(body,pants,k,ankle,.071*thick,.055*thick,1);
    loft(shin,pants,[[l-.055,.056],[l-.052,.059],[l-.021,.056],[l-.018,.054]],10);
    if(sport||i===2)joint(thigh,trim,[-s*.081,0,.008],[-s*.064,lt,.007],.004);
    const shoe=group(footX,lift,footZ,body);
    shoe.rotation.y=s*(walk?.036:.145);
    const slide=sport&&pose!=='run';
    const sole=boot?'#28262a':'#e1d9ca', upperColor=boot?'#211e26':sport?'#26232a':slim?'#fff2d9':pants;
    loft(shoe,'rubber',[[0,.054,.124,.062],[.008,.06,.132,.061],[.017,.06,.133,.061]]);
    loft(shoe,sole,[[.013,.06,.134,.061],[.03,.061,.135,.061],[.042,.059,.132,.061]]);
    if(slide) {
      loft(shoe,'#dedcd2',[[.04,.056,.121,.052],[.064,.054,.121,.052],[.08,.05,.093,.037],[.097,.048,.074,.014],[.12,.047,.055],[.134,.047,.052]]);
      box(0,.071,.102,.117,.061,.079,upperColor,.018,shoe);
      box(0,.1,.105,.104,.006,.009,trim,.002,shoe);
    } else loft(shoe,upperColor,[[.041,.057,.13,.061],[.064,.056,.127,.06],[.08,.053,.10,.037],[.097,.05,.074,.014],[.12,.049,.059],[boot?.183:.128,.052,.058]]);
    if(!suit&&!slide){
      for(let j=0;j<3;j++){
        const ly=.078+j*.009,lz=.133-j*.021;
        joint(shoe,ivory,[-.031,ly,lz],[.031,ly,lz],.0028);
        if(i===4)for(const h of [-1,1])peb(shoe,'chrome',h*.031,ly,lz,.005,.005,.005,6);
      }
      joint(shoe,trim,[s*.051,.05,.11],[s*.055,.085,.036],.005);
    }
    const shadow=shade(footX,footZ+.055,.22,.42,.003,body);
    if(graduate)legs.push({s,upper,k,thigh,shin,lt,l,shoe,shadow,ankle,footZ});
  }
  loft(torso,pants,[[.861,.137,.087],[.891,.174,.107],[.986,.171,.112],[1.04,.15,.102]]);
  const jacketRows=[
    [.921,.168,.115],[.933,.184,.126],[.954,.184,.124],[.963,.173,.119],
    [1.002,.182,.13],[1.041,.172,.123],[1.092,slim?.136:.164,.114],
    [1.195,slim?.142:.164,.111],[1.295,half,.132,.008],[1.39,half+.01,.117],
    [1.438,half,.10,-.006],[1.47,.128,.081],[1.482,.078,.068]
  ];
  loft(torso,coat,jacketRows,16);
  // Follow the actual front contour, including the waist and shoulder folds.
  function front(x,y) {
    const k=jacketRows.findIndex(r=>r[0]>=y);
    const b=jacketRows[k],a=jacketRows[k-1],t=(y-a[0])/(b[0]-a[0]);
    const mix=q=>(a[q]||0)*(1-t)+(b[q]||0)*t;
    return mix(3)+mix(2)*Math.sqrt(Math.max(0,1-(x/mix(1))**2));
  }
  function ribbon(path,width,material,rise=.003) {
    const pts=[],faces=[];
    for(const [x,y] of path) {
      const j=pts.length/3;
      for(const dx of [-width/2,width/2]) pts.push(x+dx,y,front(x+dx,y)+rise);
      if(j) faces.push(j-2,j,j-1,j,j+1,j-1);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));g.setIndex(faces);g.computeVertexNormals();
    mesh(g,material,torso);
  }
  if(i===2||i===5){
    const hood=loop(torso,coat,0,1.428,-.047,.119,.042,1.14,.95);
    hood.rotation.x=1.09;
    for(const s of [-1,1]){
      ribbon([[.055*s,1.44],[.05*s,1.392],[.052*s,1.33],[.049*s,1.294],[.049*s,1.253]],.006,ivory,.006);
      joint(torso,'steel',[.049*s,1.27,.14],[.049*s,1.249,.137],.004);
    }
  }
  loft(torso,skin,[[1.438,.067,.058],[1.48,.054,.052],[1.536,.05,.048,.009],[1.57,.058,.055,.014]]);
  loft(torso,suit?ivory:coat,[[1.448,.092,.087],[1.464,.079,.076],[1.493,.069,.066],[1.501,.066,.063]]);
  if(suit||i===3||i===7||i===8||i===0){
    for(const s of [-1,1]){
      ribbon([[.064*s,1.476],[.084*s,1.432],[.065*s,1.394],[.04*s,1.332],[.034*s,1.293],[.019*s,1.243],[.009*s,1.206]],suit?.039:.022,suit?'#3c3b43':trim);
      ribbon([[.058*s,1.477],[.049*s,1.446],[.021*s,1.392]],.03,ivory,.005);
      if(i===3)ribbon([[.022*s,1.207],[.04*s,1.09],[.057*s,1.01],[.068*s,.948]],.019,ivory,.007);
    }
  }
  if(i===4){
    for(let j=0;j<5;j++){
      const y=1.414-j*.065,z=front(0,y)+.003;
      joint(torso,trim,[-.046,y,z],[.046,y,z],.004);
      peb(torso,'brass',0,y,z,.007,.007,.006,7);
    }
    loft(torso,ink,[[1.019,.185,.134],[1.073,.178,.125]]);
    box(0,1.046,.133,.063,.042,.008,'steel',.003,torso);
  }else{
    for(const Y of [1.379,1.299,1.211,1.128,1.044,.961])
      peb(torso,suit?'brass':trim,0,Y,front(0,Y)+.002,.005,.005,.003,6);
  }
  if(i<=5){
    if(graduate&&i===0)for(const s of [-1,1]){
      const pocket=box(.109*s,1.013,.083,.112,.115,.036,coat,.016,torso);
      pocket.rotation.set(0,s*.48,-s*.35);
      joint(torso,trim,[s*.066,1.048,.126],[s*.151,1.076,.079],.005);
    }
    // Low-profile uniform seam and dormant wristband. No active power indicators.
    for(let j=0;j<3;j++){
      const a=.061+j*.021,b=a+.021;
      joint(torso,'#952928',[a,1.348,front(a,1.348)+.002],[b,1.348,front(b,1.348)+.002],.004);
    }
    for(const s of [-1,1])ribbon([[s*.125,1.10],[s*.108,1.067],[s*.083,1.038],[s*.075,1.009]],.011,trim,.004);
  }else if(suit){
    box(.098,1.347,.118,.064,.016,.004,'brass',.002,torso).rotation.y=.40;
  }

  for(const s of [-1,1]){
    const receiving=pose==='receive'&&s===-1,presenting=s===-1&&pose==='give', waving=s===-1&&(pose==='cheer'||pose==='cheerSit');
    const shoulder=new V(s*half,1.395,0);
    peb(torso,coat,s*(half-.012),1.39,-.005,.081*thick,.062,.076*thick);
    let elbow=new V(s*(half+.035),1.103,-.019-s*advance*.119);
    let wrist=new V(s*(half+.045),.852,.047-s*advance*.221);
    let palm=new V(s*(half+.046),.797,.061-s*advance*.234);
    if(sit){
      elbow.set(s*.222,1.10,.007);
      wrist.set(s*.137,1.046,.232);
      palm.set(s*.118,1.045,.295);
    }
    if(soup){
      elbow.set(.226*s,1.104,.028);wrist.set(.112*s,1.095,.252);palm.set(.06*s,1.096,.292);
    }
    const taking=s===-1&&pose==='collect';
    if(taking){
      elbow.set(-.23,1.102,.051);wrist.set(-.23,1.024,.305);palm.set(-.23,1.024,.375)
    }
    if(dine){
      if(s===-1){
        elbow.set(-.228,1.166,.207);wrist.set(-.149,1.301,.431);palm.set(-.109,1.315,.489);
      }else{
        elbow.set(.251,1.115,.055);wrist.set(.185,1.218,.292);palm.set(.156,1.218,.354);
      }
    }
    if(graduate&&i===3&&s===-1){
      elbow.set(-.304,1.141,-.078);wrist.set(-.398,.904,.001);palm.set(-.398,.85,.001);
    }
    if(graduate&&i===0){
      elbow.set(s*.246,1.133,-.109);wrist.set(s*.142,1.067,.085);palm.set(s*.103,1.017,.045);
    }
    if(receiving){
      elbow.set(-.266,1.205,.206);wrist.set(-.244,1.241,.429);palm.set(-.231,1.245,.488);
      root.userData.grip=group(-.213,1.248,.493,torso);
    }
    if(presenting){
      elbow.set(-.238,1.217,.234);wrist.set(-.216,1.238,.46);palm.set(-.212,1.25,.509);
    }
    if(waving){
      elbow.set(-.382,1.276,.127);wrist.set(-.343,1.515,.18);palm.set(-.324,1.571,.186);
    }
    const hold=holds.find(h=>h.s===s);
    if(hold){
      wrist.copy(hold.wrist);
      const d=wrist.clone().sub(shoulder),length=d.length(),a=.302,b=.256;
      if(length>a+b||length<Math.abs(a-b))throw Error('道具超出臂长 '+root.name);
      d.normalize();
      const along=(a*a-b*b+length*length)/(2*length);
      const bend=new V(s*.412,-.81,-.73);
      bend.addScaledVector(d,-d.dot(bend)).normalize();
      elbow.copy(shoulder).addScaledVector(d,along).addScaledVector(bend,Math.sqrt(a*a-along*along));
      hold.shoulder=shoulder;hold.elbow=elbow;
    }
    const [upper,upperLength]=limb(torso,coat,shoulder,elbow,.078*thick,.058,1);
    if(sport||i===2||i===5) loft(upper,trim,[[.096,.079*thick],[.12,.078*thick]]);
    const [lower,l]=limb(torso,sport?skin:coat,elbow,wrist,sport?.051:.061,sport?.032:.041,1);
    if(!sport) loft(lower,suit?ivory:trim,[[l-.039,.049],[l-.003,.046],[l+.005,.043]]);
    if(i<6&&s===-1) loft(lower,'steel',[[l-.014,.043],[l,.043],[l+.008,.038]]);
    if(sport&&s===1)joint(lower,'#cf9073',[.031,.087,.032],[.039,.124,.015],.002);
    if(hold){hold.upper=upper;hold.forearm=lower;continue}
    const hand=group(wrist.x,wrist.y,wrist.z,torso);
    hand.quaternion.setFromUnitVectors(new V(0,1,0),new V().subVectors(palm,wrist).normalize());
    if(taking){
      // Two-link arm: use the same contact point in local and world space.
      for(const part of [upper,lower,hand])part.userData.live=true;
      const axis=new V(0,1,0);
      root.userData.reach=(y,z)=>{
        wrist.set(-.23,y/scale,z/scale-.07);
        let d=wrist.clone().sub(shoulder),L=d.length();d.normalize();
        const along=(upperLength**2-l**2+L**2)/(2*L);
        const offset=Math.sqrt(Math.max(0,upperLength**2-along**2));
        const bend=new V(-.21,-d.z,d.y);bend.addScaledVector(d,-d.dot(bend)).normalize();
        elbow.copy(shoulder).addScaledVector(d,along).addScaledVector(bend,offset);
        upper.quaternion.setFromUnitVectors(axis,elbow.clone().sub(shoulder).normalize());
        lower.position.copy(elbow);
        lower.quaternion.setFromUnitVectors(axis,wrist.clone().sub(elbow).normalize());
        hand.position.copy(wrist);
        return Math.max(Math.abs(shoulder.distanceTo(elbow)-upperLength),Math.abs(wrist.distanceTo(elbow)-l))
      };
      root.userData.grip=group(0,.07,0,hand);
    }
    if(graduate)arms.push({s,upper,lower,hand,shoulder,elbow,wrist});
    const grip=presenting||waving||taking||receiving||dine&&s===-1||graduate&&(i===3&&s===-1||i===0);
    peb(hand,skin,0,.046,0,.027,.059,.039);
    for(let j=0;j<4;j++){
      const len=[.047,.054,.052,.044][j];
      const f=peb(hand,skin,-s*(grip?.023:.008),.079+len*.38,(j-1.5)*.016,.012,len*.65,.009,6);
      f.rotation.z=s*(grip?1.04:.24);
    }
    peb(hand,skin,-s*.024,.055,.027,.014,.034,.014,7).rotation.z=s*.54;
    if(dine&&s===-1){
      for(const sign of [-1,1]){
        const a=[-.153+sign*.013,1.365,.411],b=[-.018+sign*.004,1.216,.651];
        joint(torso,'#392418',a,b,.004);
        joint(torso,'brass',a,a.map((q,k)=>q+(b[k]-q)*.05),.0045);
      }
    }
    if(graduate&&i===3&&s===-1)root.userData.grip=group(-.397,.839,.001,torso);
    if(presenting||waving){
      const pos=presenting?[-.20,1.17,.54]:[-.315,1.50,.21];
      root.userData.bottle=prop(1,...pos,torso);
    }
  }
  if(soup)root.userData.bowl=prop(0,0,1.109,.303,torso);
  const head=group(0,1.522,i===2?.038:.019,torso);
  head.rotation.x=sit?.13:i===2?.115:0;
  if(pose==='collect'){root.userData.head=head;head.userData.live=true}
  head.rotation.y=[0,-.12,.055,-.084,.14,-.064,.01,.084,-.063,.021,.12,-.25,-.23,-.21,.19,-.16][i];
  loft(head,skin,[
    [0,.024,.032,.051],[.015,.046,.057,.03],[.039,.065,.074,.017],
    [.078,.078,.087,.009],[.103,.083,.092,.003],[.128,.085,.093,.001],
    [.16,.084,.094],[.184,.079,.083],[.21,.059,.067],[.229,.026,.032]
  ],16);
  loft(head,skin,[[.061,.009,.005,.093],[.069,.011,.012,.099],[.075,.008,.010,.098],[.106,.005,.005,.093]],8);
  const lip=slim?'#a4564a':'#8a5145';
  peb(head,lip,0,.044,.092,.016,.0027,.0024);
  for(const s of [-1,1]){
    peb(head,skin,s*.083,.083,0,.013,.023,.014);
    peb(head,'#af694f',s*.092,.084,.006,.004,.011,.006,6);
    const orbit=group(s*.032,.102,.087,head);
    orbit.rotation.y=s*.33;
    peb(orbit,'#f0dbca',0,0,0,.015,.0055,.0036);
    peb(orbit,ink,0,0,.002,.006,.0064,.0038);
    peb(orbit,ivory,.0018,.002,.0054,.0016,.0016,.001,6);
    peb(orbit,hair,0,.016,.0009,.021,.003,.0025).rotation.z=s*(sport?.15:i===6?.04:-.028);
    if([3,5,7,8,9].includes(i))peb(head,lip,.013*s,.046,.0915,.009,.0024,.0024,6).rotation.z=s*.31;
    if(i===0||i===6||i===13){
      const metal=paint('#d5d8dc',.23,.78);
      loop(head,metal,s*.034,.102,.099,.023,.0019,1.2,.94).rotation.y=s*.16;
      joint(head,metal,[s*.061,.108,.095],[s*.089,.102,-.004],.0019);
      joint(head,metal,[0,.105,.103],[s*.009,.105,.103],.0019);
    }
  }
  loft(head,hair,[[.048,.062,.047,-.048],[.091,.084,.067,-.04],[.144,.094,.087,-.021],[.181,.09,.095,-.012],[.207,.077,.091,-.011],[.232,.059,.062,-.016],[.242,.031,.038,-.017],[.244,.005,.012]],15);
  if(i===3||i===9||i===2||i===4||i===12||i===13||i===15){
    const long=i===3||i===15, blunt=i===4||i===13;
    const len=long?.191:i===2?.088:blunt?.037:.062;
    for(let j=-3;j<=3;j++) {
      const x=j*.031, z=-.089+j*j*.011;
      const b=loft(head,hair,[[-len,.011,.018,z-.023,x],[-len*.88,.032,.028,z-.011,x*.95],
        [.025,.031,.045,z,x],[.106,.022,.042,z+.004,x*.9],[.145,.013,.02,z,x*.85]],8);
      b.rotation.z=Math.sin(j)*.042;
    }
    if(long)for(const s of [-1,1]){
      const t=peb(head,hair,s*.094,-.014,.041,.024,.157,.034);
      t.rotation.x=-.25;
    }
  }
  const crop=i===1, swept=i===6||i===10||i===0||i===8;
  for(let j=-3;j<=3;j++) {
    const side=j/3;
    const lock=peb(head,hair,.0229*j,.191-(crop?.006:.023)*side**2,.066-.031*side**2,
      swept?.036:.026,crop?.025:.033,.048);
    lock.rotation.z=(swept?-.45:.13)+side*.31;
    lock.rotation.x=-.24-side*.14;
    if(!crop&&!swept){
      const b=peb(head,i===4&&j===2?trim:hair,.023*j,.177-.017*side**2,.088-.041*side**2,.019,.041+(j%2)*.005,.017);
      b.rotation.z=.38+side*.18;
      b.rotation.x=-.30;
    }
  }
  if(i===2){
    const band=mesh(new THREE.TorusGeometry(.108,.009,6,22,pi),'rubber',head);
    band.position.set(0,.111,-.009);band.scale.y=1.32;
    for(const s of [-1,1]) {
      for(const [d,r,m] of [[.097,.05,'rubber'],[.112,.042,coat],[.121,.032,'steel'],[.126,.026,'rubber']])
        cyl(d*s,.085,.002,r,.013,m,r,head).rotation.z=pi/2;
      loop(head,trim,.132*s,.085,.002,.024,.0019).rotation.y=pi/2;
    }
  }else if(i===6||i===13){
    peb(head,hair,0,.156,-.106,.063,.06,.055);
    joint(head,'steel',[-.093,.122,-.104],[.078,.177,-.104],.003);
  }else if(i===3||i===4){
    loop(head,'brass',.107,.057,.033,.016,.002);
    if(i===4) {
      for(let j=0;j<8;j++){
        const a=pi*j/4;
        box(.107+.017*Math.sin(a),.057+.017*Math.cos(a),.034,.006,.007,.003,'steel',0,head).rotation.z=-a;
      }
    }else{
      peb(head,ivory,.107,.033,.033,.007,.011,.007);
      for(let k=0;k<2;k++) joint(head,trim,[.072,.136+k*.01,.065],[.091,.161+k*.01,.035],.003);
    }
  }
  if(dine)head.rotation.x=.31;
  if(holds.length)head.rotation.x=[.18,.057,.134,.041,.129,.071][i];
  if(graduate){
    packGraduation08([torso,head,...legs.flatMap(b=>[b.thigh,b.shin,b.shoe]),...arms.flatMap(a=>[a.upper,a.lower,a.hand])]);
    const axis=new V(0,1,0),yaw0=head.rotation.y;
    // Forward distance is in metres. The stance foot travels backwards by
    // exactly one half-cycle in body space. Solve the two leg segments at the knee.
    root.userData.walk=(d,weight,look,tilt)=>{
      const step=.528*scale, phase=d/step,beat=phase%1;
      const liftHip=(.006+.05*(2*beat-1)**2)*weight;
      torso.position.y=i===3?0:-liftHip;
      head.rotation.y=yaw0+look;head.rotation.x=tilt+(i===2?.105:0);
      for(const leg of legs){
        const {s,upper,k,thigh,shin,lt,l,shoe,shadow,ankle,footZ}=leg;
        const u=(phase+(s===1?1:0))%2;
        const a=u<1?.5-u:-.5+(u-1)**2*(6-4*(u-1))-(u-1);
        const y=u<1?0:.092*Math.sin(pi*(u-1))**2;
        shoe.position.set(ankle.x,y*weight,(1-weight)*footZ+.528*a*weight);
        shadow.position.z=shoe.position.z+.055;
        shoe.rotation.y=s*(.145-.113*weight);
        ankle.copy(shoe.position);ankle.y+=.097;
        upper.y=hip-liftHip;thigh.position.copy(upper);
        const n=ankle.clone().sub(upper),dist=n.length();n.normalize();
        const along=(lt*lt-l*l+dist*dist)/(2*dist);
        const bend=new V(0,0,1).addScaledVector(n,-n.z).normalize();
        k.copy(upper).addScaledVector(n,along).addScaledVector(bend,Math.sqrt(Math.max(0,lt*lt-along*along)));
        thigh.quaternion.setFromUnitVectors(axis,k.clone().sub(upper).normalize());
        shin.position.copy(k);shin.quaternion.setFromUnitVectors(axis,ankle.clone().sub(k).normalize());
      }
      for(const {s,upper,lower,hand,shoulder,elbow,wrist} of arms){
        if(i===0||i===3&&s===-1)continue;
        const angle=s*.34*Math.cos(pi*phase)*weight;
        const v=elbow.clone().sub(shoulder).applyAxisAngle(new V(1,0,0),angle);
        upper.quaternion.setFromUnitVectors(axis,v.clone().normalize());
        lower.position.copy(shoulder).add(v);
        const fore=wrist.clone().sub(elbow).applyAxisAngle(new V(1,0,0),angle-.13*weight);
        lower.quaternion.setFromUnitVectors(axis,fore.clone().normalize());
        hand.position.copy(lower.position).add(fore);
        hand.rotation.set(pi-.24+angle-.13*weight,0,0);
      }
    };
  }
  return root;
}

// Contact geometry is in the prop's own metres. Scale the skeleton, never the item.
// The measured fingertip and wrist locations rotate together with the printed face.
function keepsake08(i,root,scale,skin) {
  const [x,y,z,pitch]=[
    [0,1.114*scale,.309,.064],[-.15,1.019*scale,.305,.067],
    [0,1.194*scale,.24,1.32],[-.398,0,.076,0],
    [0,1.155*scale,.295,.65],[0,1.068*scale,.269,.987]
  ][i];
  const item=prop(i,x,y,z,root,i===3?3:0),holds=[];
  item.rotation.x=pitch;
  if(i!==3)for(const part of item.children)if(part.material===materials.get('shadow'))part.visible=false;
  root.userData.keepsake=item;root.userData.holds=holds;
  for(const s of (i===1||i===3?[-1]:[-1,1])){
    const hand=group(x,y,z,root);hand.rotation.x=pitch;
    const segment=(a,b,r,width=r)=>{
      const v=v3(...a),w=v3(...b),dir=w.clone().sub(v),p=v.lerp(w,.5);
      const o=oval(p.x,p.y,p.z,r,dir.length()*.5+r*.57,width,skin,hand);
      o.quaternion.setFromUnitVectors(v3(0,1,0),dir.normalize());
    };
    const finger=(a,b,c)=>{segment(a,b,.009);segment(b,c,.008)};
    let wristLocal,contact,normal;
    if(i===0){
      // Rest the foot ring on the fingers with thumbs just outside the rim.
      wristLocal=[s*.127,-.031,-.047];
      segment(wristLocal,[s*.059,-.016,-.01],.021,.035);
      for(let k=0;k<4;k++){
        const d=(k-1)*.016;
        finger([s*.073,-.013,d],[s*.046,-.0073,d],[s*.016,-.0073,d]);
      }
      segment([s*.085,-.012,-.026],[s*.083,.02,-.026],.015);
      segment([s*.083,.017,-.026],[s*.081,.055,-.011],.011);
      contact=[s*.029,0,.0005];normal=[0,-1,0]
    }else if(i===1){
      wristLocal=[-.041,.105,-.064];
      segment(wristLocal,[-.049,.102,.015],.018,.036);
      for(let k=0;k<4;k++){
        const h=.077+.017*k;
        finger([-.046,h,.013],[-.033,h,.034],[-.009,h,.043]);
        segment([-.009,h,.043],[.013,h,.042],.008);
      }
      segment([-.039,.112,-.042],[.009,.134,-.048],.014);
      segment([.009,.134,-.048],[.039,.123,-.014],.011);
      contact=[-.0333,.107,0];normal=[-1,0,0]
    }else if(i===3){
      const g=item.userData.grip.position;
      wristLocal=[0,g.y+.057,g.z-.021];
      oval(0,g.y+.0392,g.z-.003,.042,.0285,.033,skin,hand);
      for(let k=0;k<4;k++){
        const d=(k-1.5)*.018;
        finger([d,g.y+.026,g.z+.009],[d,g.y-.013,g.z+.025],[d,g.y-.023,g.z-.006]);
      }
      segment([.031,g.y+.034,g.z-.023],[.027,g.y-.009,g.z-.024],.013);
      contact=[0,g.y+.012,g.z];normal=[0,1,0]
    }else if(i===4&&s===1){
      // One hand curls over the sleeve seam. The opposite palm carries the weight.
      wristLocal=[.224,-.054,.044];
      segment(wristLocal,[.241,.011,.039],.02,.034);
      for(let k=0;k<4;k++){
        const d=.037+.017*(k-1.5);
        finger([.226,-.021,d],[.188,-.008,d],[.152,-.007,d]);
      }
      segment([.242,.005,.015],[.235,.059,.027],.015);
      segment([.235,.059,.027],[.193,.083,.055],.013);
      contact=[.17,0,.0455];normal=[0,-1,0]
    }else if(i===4){
      // Cradle the folded coat, leaving the cut lining facing outward.
      wristLocal=[s*.159,-.048,.057];
      segment(wristLocal,[s*.111,-.021,.015],.021,.035);
      for(let k=0;k<4;k++){
        const d=.024*(k-1.5);
        finger([s*(.117+d),-.019,.019],[s*(.102+d),-.0076,-.021],[s*(.087+d),-.0066,-.05]);
      }
      segment([s*.153,-.029,.04],[s*.108,-.012,.074],.014);
      contact=[s*.108,0,-.032];normal=[0,-1,0]
    }else{
      // Grip the outer edges. The author credit and the empty calendar stay unobstructed.
      const r=i===2?.105:.135,d=i===2?.071:.018,h=i===2?.0022:.0105;
      wristLocal=[s*(r+.057),-.043,d+.036];
      segment(wristLocal,[s*(r+.015),-.017,d],.021,.036);
      for(let k=0;k<4;k++){
        const u=d+.017*(k-1.5);
        finger([s*(r+.02),-.016,u],[s*(r-.011),-.009,u],[s*(r-.041),-.008,u-.004]);
      }
      segment([s*(r+.03),-.011,d],[s*(r+.015),h+.013,d-.015],.015);
      segment([s*(r+.015),h+.013,d-.015],[s*(r-.023),h+.007,d-.032],.011);
      contact=[s*(r-.016),h,d-.028];normal=[0,1,0]
    }
    // Fill the transition from the cuff to the proximal end of the palm.
    oval(...wristLocal,.027,.025,.026,skin,hand);
    const wrist=v3(...wristLocal).applyQuaternion(hand.quaternion).add(hand.position).divideScalar(scale);
    holds.push({s,hand,wrist,contact:v3(...contact),normal:v3(...normal)})
  }
  return holds;
}

function closedRoster08(x,y,z,parent=world){return prop(6,x,y,z,parent,-1)}

// Six personal keepsakes and two shared objects. The origin is at the base on the supporting surface.
// marks: luggage 0 standing / 1 open / 2 laid flat, lining 0 cut / 1 intact,
// calendar 0 blank / 1 scheduled / 2 written, register -1 closed, 0–6 distinct consent marks.
function prop(index,x,y,z,parent=world,marks=0) {
  const p=group(x,y,z,parent), pi=Math.PI;
  p.name=['瓷碗','水瓶','作品页','行李箱','黑红外套','日历','点名册','钥匙'][index];
  const dark='#281f28', paper='#f4ebd3', red='#ac2130', gold='#b5894a';
  function object(geom,mat,a,b,c,r=p){
    const o=new THREE.Mesh(geom,typeof mat==='string'?matOf(mat):mat);
    o.castShadow=o.receiveShadow=true;
    o.position.set(a,b,c);r.add(o);return o;
  }
  function hoop(r,t,mat,a,b,c,parent=p){
    const h=object(new THREE.TorusGeometry(r,t,r<.025?5:7,r<.025?18:r<.06?30:40),mat,a,b,c,parent);
    h.rotation.x=pi/2;return h;
  }
  function lathe(rows,mat,n=40){
    return object(new THREE.LatheGeometry(rows.map(r=>new THREE.Vector2(...r)),n),mat,0,0,0);
  }
  // Each printed surface is fixed to the physical sheet, readable from its near edge at +Z.
  function print(x,y,z,w,d,paper,draw){
    const can=document.createElement('canvas');
    can.width=1024;can.height=Math.ceil(1024*d/w);
    const g=can.getContext('2d'),h=can.height;
    g.fillStyle=paper;g.fillRect(0,0,1024,h);
    const type=(str,a,b,size,col=dark,align='left',face='serif')=>{
      g.textBaseline='middle';g.textAlign=align;
      g.font='500 '+size+'px "Noto Serif CJK SC","Songti SC","Microsoft YaHei",'+face;
      g.fillStyle=col;g.fillText(str,a,b);
    };
    const line=(a,b,c,d,col,w=2)=>{
      g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();
    };
    draw(g,h,type,line);
    const map=new THREE.CanvasTexture(can);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    const m=new THREE.MeshStandardMaterial({map,roughness:.82});
    const sheet=object(new THREE.PlaneGeometry(w,d),m,x,y,z);
    sheet.rotation.x=-pi/2;sheet.castShadow=false;return sheet;
  }
  if(index===0){
    lathe([[.026,.008],[.026,0],[.032,0],[.032,.008],[.041,.012],[.052,.02],[.064,.032],[.072,.048],[.075,.064],[.074,.066],[.071,.066],[.07,.063],[.068,.049],[.06,.033],[.05,.023],[.04,.017],[.028,.013],[.014,.012],[0,.012]],'porcelain',60);
    for(const [r,h,t] of [[.0743,.06,.00095],[.0737,.056,.00055],[.032,.004,.0007]])
      hoop(r,t,'#2e5c74',0,h,0);
    hoop(.0715,.064*.01,gold,0,.0658,0);
    shade(0,0,.106,.106,.0005,p);
  }
  if(index===1){
    const pet=paint('#add1d8',.19,.08),cap=paint('#275b84',.32);
    lathe([[0,.009],[.022,0],[.03,0],[.034,.009],[.034,.018],[.032,.021],[.034,.027],[.034,.037],[.032,.041],[.033,.05],[.032,.068],[.032,.14],[.034,.145],[.033,.157],[.032,.16],[.034,.164],[.034,.172],[.032,.181],[.029,.19],[.023,.197],[.015,.204],[.015,.218]],pet);
    for(const h of [.026,.047,.059,.148,.169,.213])hoop(h===.213?.016:.033,.0012,'glass',0,h,0);
    cyl(0,.104,0,.0333,.072,'#eef2e9',.0333,p);
    cyl(0,.084,0,.0336,.024,'#28729b',.0336,p);
    for(let j=0;j<6;j++){
      const a=pi*j/3;
      rod([.033*Math.sin(a-.29),.108,.033*Math.cos(a-.29)],[.033*Math.sin(a),.128,.033*Math.cos(a)],.0017,'#438d9d',p);
      rod([.033*Math.sin(a),.128,.033*Math.cos(a)],[.033*Math.sin(a+.29),.108,.033*Math.cos(a+.29)],.0017,'#438d9d',p);
    }
    cyl(0,.225,0,.0168,.018,cap,.0168,p);hoop(.016,.001,cap,0,.214,0);
    for(let j=0;j<28;j++){
      const a=j*pi/14;
      box(.0168*Math.sin(a),.225,.0168*Math.cos(a),.0011,.012,.0011,cap,0,p).rotation.y=a;
    }
    shade(0,0,.114,.114,.0005,p);
  }
  if(index===2){
    box(0,.001,0,.21,.002,.297,'paper',0,p);
    print(0,.0022,0,.21,.297,'#f2f0e8',(g,h,type,line)=>{
      type('作品发布',71,88,37);type('01     /     01',950,88,27,dark,'right');
      line(72,139,950,139,dark,4);
      g.fillStyle='#273a4e';g.fillRect(72,187,878,688);
      // Perspective portal motif from the staging design.
      for(let j=0;j<23;j++){
        const w=334*.89**j;
        g.strokeStyle='hsl('+(194+j)+',38%,'+(70-j)+'%)';
        g.lineWidth=4;g.strokeRect(522-.6*w,530-w,1.2*w,2*w);
      }
      type('作者',76,1038,37,'#415563');
      type('陈默',76,1174,118,'#1a2935');
      line(72,1286,950,1286,dark,3);
      type('让每个人都能找到出口。',76,1355,36,'#3b515f');
    });
    shade(0,0,.28,.38,.0003,p);
  }
  if(index===3){
    const open=marks===1,flat=marks===2, shell=paint('#ded5bd',.33,.07),rib=paint('#eee3cd',.4),seal='#634e40';
    const chassis=group(0,open||flat?.12:.324,0,p);
    if(open||flat)chassis.rotation.x=-pi/2;
    for(const s of [-1,1]){
      const half=group(0,0,0,chassis);
      if(open&&s===1)half.rotation.z=pi;
      const side=open?-1:s;
      const layer=group(0,open?-.278:0,0,half);
      box(0,0,side*.108,.398,.542,.024,shell,.011,layer);
      for(let k=-4;k<=4;k++)
        box(.036*k,0,side*.118,.014,.452,.003,rib,.0014,layer);
      for(const sign of [-1,1]){
        box(.189*sign,0,side*.058,.021,.544,.112,shell,.009,layer);
        box(0,.261*sign,side*.058,.361,.021,.112,shell,.009,layer);
        box(.19*sign,0,side*.005,.017,.538,.009,seal,.003,layer);
        box(0,.262*sign,side*.005,.364,.016,.009,seal,.003,layer);
        for(const v of [-1,1])box(.183*sign,.252*v,side*.099,.034,.041,.041,seal,.009,layer);
      }
      box(0,.04,side*.118,.081,.029,.004,gold,.002,layer);
      if(open){
        box(0,0,-.089,.353,.494,.018,'linen',.006,layer);
        for(const t of [-1,1])box(0,0,-.078,.021,.555,.003,seal,0,layer).rotation.z=.59*t;
        box(0,0,-.075,.041,.034,.005,'steel',.002,layer);
      }
      for(const v of [-1,1]){
        box(v*.15,-.287,side*.075,.043,.042,.036,'rubber',.007,layer);
        cyl(v*.15,-.303,side*.075,.021,.026,'rubber',.021,layer).rotation.z=pi/2;
        cyl(v*.15,-.303,side*.075,.009,.028,'steel',.009,layer).rotation.z=pi/2;
      }
    }
    for(const k of [-1,1])box(k*.069,open?-.018:.258,-.064,.02,.027,.029,seal,.006,chassis);
    box(0,open?-.023:.265,-.064,.158,.023,.027,seal,.009,chassis);
    if(open)for(const k of [-1,1])box(k*.12,0,-.008,.055,.041,.013,'steel',.003,chassis);
    else box(.201,.11,0,.006,.096,.031,'steel',.002,chassis);
    if(marks===3){
      // Telescopic grip and rail caps. Keep the roller centres 21 mm above ground.
      const grip=p.userData.grip=group(0,.839,-.064,p);
      for(const sign of [-1,1]){
        box(.065*sign,.677,-.064,.017,.174,.021,'steel',.003,p);
        box(.065*sign,.793,-.064,.013,.091,.017,'chrome',.003,p);
        box(.065*sign,.754,-.064,.021,.014,.025,'rubber',.003,p);
        box(.065*sign,.832,-.064,.026,.026,.031,seal,.006,p);
      }
      box(0,0,0,.147,.023,.028,'rubber',.009,grip);
      for(let j=-4;j<=4;j++)box(j*.012,.011,0,.002,.002,.018,seal,0,grip);
    }
    shade(0,0,.61,open?1.54:flat?.85:.42,.001,p);
  }
  if(index===4){
    const cloth='#201b23', lining='#942331';
    box(0,.025,0,.414,.05,.31,cloth,.024,p);
    box(0,.049,0,.356,.014,.269,lining,.007,p);
    for(const s of [-1,1]){
      const g=group(s*.155,.039,.002,p);
      g.rotation.y=s*.1;
      box(0,.002,0,.113,.062,.296,cloth,.027,g);
      box(-s*.051,.028,0,.007,.004,.252,red,.002,g);
      box(0,.006,.115,.114,.065,.041,'#34242b',.015,g);
      box(0,.038,.103,.088,.004,.007,red,.001,g);
      cyl(0,.041,.116,.008,.005,'brass',.008,g);
      const lapel=box(s*.069,.059,-.076,.059,.03,.123,cloth,.012,p);
      lapel.rotation.y=-s*.49;
      rod([s*.07,.072,-.128],[s*.022,.074,-.029],.002,red,p);
      for(let j=0;j<6;j++)box(s*.091,.057,.09-.026*j,.0012,.0016,.016,gold,0,p);
    }
    if(marks===1){
      print(0,.057,.031,.155,.032,'#942331',(_,h,type)=>type('完全符合你的期待。',512,h/2,87,paper,'center'));
    }else{
      for(const s of [-1,1]){
        const edge=box(s*.012,.057,.043,.028,.009,.159,cloth,.004,p);
        edge.rotation.y=-s*.18;
        for(let j=0;j<12;j++){
          const z=.117-j*.013;
          rod([s*.022,.061,z],[s*(.03+.006*Math.sin(j)),.067,z+.007],.0008,'#cb6258',p);
        }
      }
    }
    shade(0,0,.58,.421,.001,p);
  }
  if(index===5){
    box(0,.002,0,.27,.004,.20,'#a86b43',.002,p);
    box(0,.007,0,.265,.007,.194,'paper',.001,p);
    for(let j=0;j<16;j++){
      const a=j*.015-.1125;
      const h=hoop(.008,.00085,'steel',a,.009,-.091);
      h.rotation.set(0,pi/2,0);
    }
    if(marks){
      print(0,.01075,.006,.261,.177,'#fff6df',(g,h,type,line)=>{
        type('明 年',37,72,57,red);
        type('01',979,67,64,red,'right');
        const dx=137,dy=98;
        for(let j=0;j<=7;j++)line(32+j*dx,129,32+j*dx,619,'#bea787',2);
        for(let j=0;j<=5;j++)line(32,129+j*dy,991,129+j*dy,'#bea787',2);
        for(let d=0;d<31;d++){
          const x=44+d%7*dx,y=151+Math.floor(d/7)*dy;
          type(d+1,x,y,22,d%7>4?red:dark);
          const blank=marks===2&&d===17;
          type(blank?'空着':['出发','会议','聚会','晚餐','返程','见面','出差','旅行'][d*5%8],x+60,y+39,blank?41:27,blank?red:'#67614f','center');
        }
      });
    }
    shade(0,0,.38,.29,.0006,p);
  }
  if(index===6){
    // A25. Narrow lacquered bamboo strips, two stitched cords and an unfilled seventh line.
    const lacquer=paint('#241e20',.31,.06);
    const closed=marks===-1,cols=closed?16:32,base=closed?.012:0,cx=closed?0:-.121;
    p.userData.closed=closed;
    for(let j=0;j<cols;j++){
      const a=(j-(cols-1)*.5)*.0156;
      if(closed)box(a,.018,0,.0151,.012,.32,j%3?lacquer:'#392e2c',.003,p);
      box(a,.006,0,.0151,.012,.32,j%3?lacquer:'#392e2c',.003,p);
      for(const s of [-1,1]){
        rod([a-.0078,base+.012,s*.145],[a+.0078,base+.012,s*.145],.0018,'#72332d',p);
        rod([a+.0071,base+.011,s*.151],[a+.0071,base+.011,s*.139],.00145,gold,p);
      }
    }
    box(cx,base+.012,0,.197,.005,.27,paint('#3a2827',.42),.002,p);
    print(cx,base+.0148,0,.19,.266,'#372625',(g,h,type,line)=>{
      const frame=(inset,v)=>{g.lineWidth=v;g.strokeStyle=gold;g.strokeRect(inset,inset,1024-2*inset,h-2*inset);};
      frame(37,4);frame(51,1.5);
      for(let j=0;j<8;j++){
        const a=j*pi/4,b=(j+1)*pi/4;
        line(512+162*Math.sin(a),315+162*Math.cos(a),512+162*Math.sin(b),315+162*Math.cos(b),gold,4);
      }
      type('点 名 册',512,743,127,'#dabb80','center');
      line(295,975,729,975,gold,4);
    });
    if(!closed){
      box(.115,.015,0,.203,.007,.267,'paper',.001,p);
      print(.115,.0187,0,.201,.264,paper,(g,h,type,line)=>{
        type('名 册', 80,112,70,'#63342a');
        line(63,188,962,188,red,4);
        const names=['林序','阿野','陈默','周之之','程希','纪衡',''];
        for(let j=0;j<7;j++){
          const y=268+j*144;
          type('0'+(j+1),84,y,40,'#a78664','left','sans-serif');
          type(names[j],236,y,63);
          line(64,y+70,959,y+70,'#b49a75',2);
        }
        g.lineCap=g.lineJoin='round';
        const y=1132;
        for(let k=0;k<Math.min(6,marks);k++){
          const x=413+k*94;
          if(k===0){g.fillStyle=red;g.beginPath();g.arc(x,y,14,0,pi*2);g.fill();}
          if(k===1){line(x-25,y+8,x+23,y-20,red,9);line(x-13,y+21,x+18,y+7,red,7);}
          if(k===2){g.lineWidth=8;g.strokeStyle=red;g.strokeRect(x-16,y-16,32,32);}
          if(k===3){line(x-17,y-19,x+17,y+16,red,8);line(x-17,y+14,x+17,y-18,red,8);}
          if(k===4){line(x-23,y-7,x-4,y+12,red,9);line(x-4,y+12,x+21,y-16,red,8);}
          if(k===5){line(x-22,y+6,x+24,y-4,red,9);}
        }
      });
      for(let j=-3;j<=3;j++){
        const h=hoop(.011,.0018,'brass',0,.013,.031*j);h.rotation.x=0;
      }
    }else for(let j=-3;j<=3;j++)hoop(.0125,.0018,'brass',-.122,.0143,.031*j).rotation.x=0;
    const px=closed?-.012:-.138;
    const pen=group(px,base+.0215,.074,p);
    pen.rotation.y=-.3;pen.name='红笔';p.userData.pen=pen;
    const enamel=paint('#bd1426',.24,.06);
    rod([-.054,0,0],[.055,0,0],.0057,enamel,pen);
    rod([-.066,0,0],[-.054,0,0],.003,'brass',pen);
    rod([-.069,0,0],[-.066,0,0],.0014,'steel',pen);
    rod([.019,0,0],[.067,0,0],.0064,enamel,pen);
    for(const a of [.019,.025,.065])rod([a,0,0],[a+.002,0,0],.0067,'brass',pen);
    rod([.024,.008,0],[.064,.006,0],.0012,'brass',pen);
    shade(px,.075,.19,.06,base+.0152,p);
    shade(0,0,closed?.36:.7,.43,.0005,p);
  }
  if(index===7){
    hoop(.027,.0024,'chrome',0,.006,0);
    hoop(.026,.0015,'steel',0,.009,0);
    for(let k=0;k<5;k++){
      const a=k*.67-1.34;
      const key=group(.027*Math.sin(a),.00281+k*.00008,.027*Math.cos(a),p);
      key.rotation.y=a;
      const m=['brass','steel','chrome','brass','steel'][k];
      hoop(.0105,.00295,m,0,0,.002,key);
      box(0,0,.017,.016,.005,.011,m,.002,key);
      const len=[.047,.035,.05,.037,.045][k];
      box(0,0,.017+len*.5,.007,.004,len,m,.001,key);
      box(-.002,.002,.017+len*.5,.002,.001,len,'rubber',0,key);
      for(let j=0;j<4;j++){
        box(.003+.001*((j+k)%3),0,.014+len-.005*j,.005+.002*((j+k)%3),.003,.003,m,.0006,key);
      }
    }
    shade(0,.025,.21,.155,.00035,p);
  }
  return p;
}

// Bake only inside rigid segments. Each segment keeps its joint pivot and
// transforms. Tint is stored per vertex to avoid a draw for every finger.
function packGraduation08(anchors){
  const roots=new Set(anchors);
  for(const root of roots){
    root.updateWorldMatrix(true,true);
    const items=new Map();
    const scan=o=>{
      if(o!==root&&roots.has(o))return;
      if(o.isMesh&&!o.material.transparent&&!o.material.map){
        const k=o.material.metalness>.3?'metal':o.material.normalMap?'woven':'matte';
        if(!items.has(k))items.set(k,[]);
        items.get(k).push(o);
      }
      o.children.forEach(scan);
    };
    scan(root);
    const inv=root.matrixWorld.clone().invert();
    for(const [key,list] of items){
      if(list.length<2)continue;
      const count=list.reduce((n,o)=>n+o.geometry.attributes.position.count,0);
      const pos=new Float32Array(3*count),norm=pos.slice(),color=pos.slice(),uv=new Float32Array(2*count),indices=[];
      const vec=v3(),nmat=new THREE.Matrix3();
      let at=0;
      for(const o of list){
        const m=inv.clone().multiply(o.matrixWorld),g=o.geometry,a=g.attributes;
        nmat.getNormalMatrix(m);
        for(let j=0;j<a.position.count;j++){
          vec.fromBufferAttribute(a.position,j).applyMatrix4(m).toArray(pos,3*(at+j));
          vec.fromBufferAttribute(a.normal,j).applyNormalMatrix(nmat).toArray(norm,3*(at+j));
          o.material.color.toArray(color,3*(at+j));
          if(a.uv){uv[2*(at+j)]=a.uv.getX(j);uv[2*(at+j)+1]=a.uv.getY(j)}
        }
        for(let j=0;j<(g.index?.count??a.position.count);j++)indices.push(at+(g.index?g.index.getX(j):j));
        at+=a.position.count;o.visible=false;
      }
      const geom=new THREE.BufferGeometry();
      for(const [n,v] of [['position',pos],['normal',norm],['color',color],['uv',uv]])geom.setAttribute(n,new THREE.BufferAttribute(v,n==='uv'?2:3));
      geom.setIndex(indices);
      const material=cached(materials,'graduation-'+key,()=>{
        const m=list[0].material.clone();m.color.set(0xffffff);m.vertexColors=true;return m;
      });
      const merged=new THREE.Mesh(geom,material);
      merged.castShadow=merged.receiveShadow=true;root.add(merged);
    }
  }
}
