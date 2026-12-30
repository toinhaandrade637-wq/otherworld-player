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
    [1.035,'#ae5333','#464047','#edb978','#773725','#d99066'],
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
  const ceremony=pose==='graduate',graduate=ceremony||pose==='arrival', dine=pose==='dining', legs=[],arms=[];
  // Portrait materials are private. A shared skin or thread colour must not
  // retag paint used on the set or in a keepsake.
  function portrait(name,color,roughness,vertexColors=false){
    return cached(materials,['cast',name,color,roughness,vertexColors].join('|'),()=>{
      const m=new THREE.MeshStandardMaterial({color,roughness,vertexColors});
      m.userData.finish=name;
      return m
    })
  }
  const complexion=portrait('castSkin',skin,.623);
  const hairMat=portrait('castHair',hair,.558);
  function cloth(tint){
    return cached(materials,'tailor'+tint,()=>{
      const m=new THREE.MeshStandardMaterial({color:tint,roughness:.971,
        normalMap:textures.cloth?.normalMap||null,roughnessMap:textures.cloth?.roughnessMap||null});
      m.normalScale.setScalar(.234);m.userData.finish='castCloth';return m;
    })
  }
  coat=cloth(coat);pants=cloth(pants);
  const sit=dine||pose==='sit'||pose==='cheerSit', walk=pose==='walk', soup=pose==='soup';
  const slim=[3,4,6,9,12,13,15].includes(i), suit=i===6||i===10, sport=i===1,
    broad=sport||i===5||i===8, boot=i===4||suit, ivory='#eee9de', ink='#251d22';
  root.userData.performer=true;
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
    const m=new THREE.Mesh(geom,color===skin?complexion:color===hair?hairMat:typeof color==='string'?matOf(color):color);
    m.castShadow=m.receiveShadow=true;
    p.add(m);return m;
  }
  // Section rings [height, transverse radius, depth radius, depth offset, lateral offset].
  function loft(p,color,rows,n=12) {
    const tailored=color===coat||color===pants;
    if(tailored)n=Math.max(n,color===coat?20:14);
    const verts=[],faces=[],uv=[];
    for(let j=0;j<rows.length;j++) {
      const [h,w,d=w,dz=0,dx=0]=rows[j];
      for(let k=0;k<n;k++){
        const a=k*2*pi/n;
        // Oblique compression folds interrupt cylindrical bands at the elbow,
        // knees and waist. Keep the placket, cuffs and grip-side seams fixed.
        const fold=tailored&&j&&j<rows.length-1;
        const radial=fold?.0023*Math.sin(a*5+h*17)*Math.sin(pi*j/rows.length):0;
        const drape=fold?.005*Math.sin(3*a-h*11)*Math.sin(j*pi/rows.length)*Math.sin(a):0;
        verts.push(dx+Math.sin(a)*(w+radial),h+drape,dz+Math.cos(a)*(d+radial));
        uv.push(k/n,tailored?(h-rows[0][0])*2.4:j/(rows.length-1));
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
    // Ease the sleeve cap into the shoulder instead of overlapping two lobes.
    const cap=m===coat&&(r>.07||pose==='sit'||pose==='stand'&&i===6)&&r>.064;
    const rows=cap?[[-.814*r,.235*r],[-.72*r,.48*r],[-.52*r,.743*r],[-.251*r,.905*r],[.09*r,.978*r],[l*.17,r],[l*.43,r*.92],[l*.61,(r+R)*.5]]:
      [[-.58*r,r*.56],[-r*.20,r*.92],[l*.14,r],[l*.43,r*.92],[l*.61,(r+R)*.5]];
    if(wrinkle) rows.push([l*.72,R*1.07],[l*.76,R*1.16],[l*.79,R*.98],[l*.84,R*1.12]);
    rows.push([l*.96,R],[l+.14*R,R*.89],[l+.38*R,R*.61]);
    loft(f,m,rows,cap&&(sit||i===6)?16:10);return [f,l];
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
  // Dye darkens in the underarm fold, below the hood and at the seat.
  // Work in the original garment coordinates, before static batching.
  const jacket=loft(torso,coat,jacketRows,16);
  const shell=jacket.geometry.attributes.position;
  const shades=new Float32Array(shell.count*3);
  const gaussian=x=>Math.exp(-x*x);
  for(let j=0;j<shell.count;j++){
    const x=shell.getX(j),y=shell.getY(j),z=shell.getZ(j);
    const underarm=gaussian((Math.abs(x)-half)/.038)*gaussian((y-1.29)/.135);
    const back=z<0?gaussian(x/.132)*gaussian((y-1.389)/.078):0;
    const crease=gaussian((y-.954)/.022)+.41*gaussian((y-1.092)/.038);
    const value=1-.265*underarm-(i===2||i===5?.36:.096)*back-.127*crease;
    shades.set([value,value,value],j*3)
  }
  jacket.geometry.setAttribute('color',new THREE.BufferAttribute(shades,3));
  jacket.material=cached(materials,'yoke-'+i,()=>{const m=coat.clone();m.vertexColors=true;return m});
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
      if(j){
        const descending=y<pts[(j-2)*3+1];
        if(descending)faces.push(j-2,j,j-1,j,j+1,j-1);
        else faces.push(j-2,j-1,j,j,j-1,j+1)
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));g.setIndex(faces);g.computeVertexNormals();
    mesh(g,material,torso);
  }
  // Stitched waist welt and shadowed zipper tape follow the body profile.
  if(sport||i===2||i===5){
    const zip=jacketRows.slice(1,-1).map(r=>[0,r[0]]);
    ribbon(zip,.014,'#292329',.004);
    ribbon(zip,.0028,'steel',.006);
    const pull=box(0,1.398,front(0,1.398)+.008,.01,.029,.004,'steel',.0017,torso);
    pull.rotation.x=-.185;
  }else if(i!==4){
    const placket=jacketRows.slice(1,-1).map(r=>[-.012,r[0]]);
    ribbon(placket,.003,paint('#70605a',.84),.003);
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
  const folded=suit||[0,3,7,8].includes(i);
  const shirting=cloth(i===3?'#ece4d9':'#dfdfdb');
  loft(torso,folded?shirting:coat,[[1.448,.092,.087],[1.464,.079,.076],[1.493,.069,.066],[1.501,.066,.063]],28);
  if(folded){
    // Folded collar, inset shirt and notched lapels. Cross-sections are
    // sampled on the curved chest so the fabric stays clear of the buttons.
    const facing=cloth(suit?'#34333b':i===0?'#667888':i===3?'#c49b79':trim);
    function fold(side,rows,mat,rise){
      const xyz=[],uv=[],ix=[];
      for(let j=0;j<rows.length;j++){
        const [y,inner,outer]=rows[j];
        for(let k=0;k<=4;k++){
          const t=k/4,x=side*(inner+t*(outer-inner)),n=xyz.length/3;
          xyz.push(x,y,front(x,y)+rise+.0024*Math.sin(pi*t));uv.push(x*2,y*2);
          if(j&&k)ix.push(...(side>0?[n-6,n-1,n-5,n-5,n-1,n]:[n-6,n-5,n-1,n-5,n,n-1]))
        }
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
      mesh(g,mat,torso);
    }
    fold(1,[[1.478,-.065,.065],[1.438,-.069,.069],[1.39,-.053,.053],[1.295,-.023,.023],[1.235,-.003,.003]],shirting,.0037);
    for(const s of [-1,1]){
      fold(s,[[1.476,.051,.066],[1.449,.06,.101],[1.439,.061,.088],[1.431,.059,.103],[1.39,.049,.092],[1.353,.039,.074],[1.295,.019,.048],[1.256,.008,.028],[1.221,.001,.014],[1.206,.001,.002]],facing,.0067);
      fold(s,[[1.481,.021,.054],[1.466,.009,.072],[1.443,.024,.078],[1.412,.054,.063],[1.405,.058,.059]],shirting,.011);
      if(i===3)ribbon([[.022*s,1.207],[.04*s,1.09],[.057*s,1.01],[.068*s,.948]],.019,ivory,.007);
    }
    ribbon([[0,1.451],[0,1.439],[0,1.39],[0,1.295],[0,1.258]],.002,paint('#bfb9ae',.89),.0068);
  }
  if(i===4){
    for(let j=0;j<5;j++){
      const y=1.414-j*.065,z=front(0,y)+.003;
      joint(torso,trim,[-.046,y,z],[.046,y,z],.004);
      peb(torso,'brass',0,y,z,.007,.007,.006,7);
    }
    loft(torso,ink,[[1.019,.185,.134],[1.073,.178,.125]]);
    box(0,1.046,.133,.063,.042,.008,'steel',.003,torso);
  }else if(!sport&&i!==2&&i!==5){
    for(const Y of [1.379,1.299,1.211,1.128,1.044,.961])
      peb(torso,suit?'brass':trim,0,Y,front(0,Y)+(folded&&Y>1.25?.008:.003),.0045,.0045,.0023,10);
  }
  if(i<=5){
    if(ceremony&&i===0)for(const s of [-1,1]){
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

    let elbow=new V(s*(half+.035),1.103,-.019-s*advance*.119);
    let wrist=new V(s*(half+.045),.852,.047-s*advance*.221);
    let palm=new V(s*(half+.046),.797,.061-s*advance*.234);
    if(i===6&&pose==='stand'&&roomID==='class'){
      // Rest the arms asymmetrically, preserving the shoulder–elbow and
      // elbow–wrist lengths measured on the original standing rig.
      const u=elbow.distanceTo(shoulder),l=wrist.distanceTo(elbow),m=palm.distanceTo(wrist);
      elbow.set(.14*s,-1,-.095+s*.04).setLength(u).add(shoulder);
      wrist.set(-.112*s,-1,.42+.1*s).setLength(l).add(elbow);
      palm.set(-.19*s,-1,.15).setLength(m).add(wrist)
    }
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
    if(ceremony&&i===3&&s===-1){
      elbow.set(-.304,1.141,-.078);wrist.set(-.398,.904,.001);palm.set(-.398,.85,.001);
    }
    if(ceremony&&i===0){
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
    const grip=presenting||waving||taking||receiving||dine&&s===-1||ceremony&&(i===3&&s===-1||i===0);
    peb(hand,skin,0,.046,0,.027,.059,.039);
    for(let j=0;j<4;j++){
      const len=[.047,.054,.052,.044][j];
      const f=peb(hand,skin,-s*(grip?.023:.008),.079+len*.38,(j-1.5)*.016,.011,len*.65,.009,8);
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
    if(ceremony&&i===3&&s===-1)root.userData.grip=group(-.397,.839,.001,torso);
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
  if(pose==='sit'&&roomID==='class'&&i<6){
    // Eye-line to the lecturer or the centre of the written choice. Share
    // large turns with the shoulders, keeping the hips on the seat.
    const writing=i===1||i===2||i===4;
    const dx=(writing?0:1.38)-x,dz=(writing?-4.99:-3.253)-z;
    const aim=Math.atan2(-dx,-dz);
    torso.rotation.y=clamp(aim*.29,-.18,.18);
    head.rotation.y=aim-torso.rotation.y;
    const eyes=(1.522+.106-drop)*scale;
    head.rotation.x=-Math.atan2((writing?1.99:1.564)-eyes,Math.hypot(dx,dz));
    head.rotation.z=[.029,-.044,.026,.051,-.031,-.046][i]
  }
  // The orbit, cheek, nose, mouth and chin share a single surface. Profile
  // measurements below are in mm from the underside of the jaw. Local +Z faces out.
  const elder=i>=6&&i!==7, crop=i===1, swept=[0,6,8,10,13].includes(i);
  const jaw=[.98,1.08,.945,.95,.887,1.03,.935,1.04,1.13,.995][i]??(slim?.925:1.01);
  const eyeY=[108,105,110,103,108,106,109,108,104,104][i]??(slim?104:107);
  const eyeX=[31.5,33,31.2,31.6,30,31.6,31.4,32.5,33,32][i]??32;
  const smile=holds.length?.2:ceremony&&i===3?1.05:[3,5,7,8,9,13,14,15].includes(i)?.77:.17;
  const profile=[
    [-1,0,44,44],[0,18,70,16],[3,29,82,8],[9,39,85,0],[16,49,85,-8],[23,56,84,-19],
    [32,62,88,-31],[43,66,90,-46],[55,68,88,-59],[65,70,87,-70],
    [78,72,86,-81],[93,75,86,-92],[108,74,86,-98],[121,73,89,-101],
    [139,73,89,-102],[157,74,87,-99],[179,69,80,-91],[201,58,65,-76],
    [218,40,44,-53],[227,19,19,-29],[230,1,0,-2]
  ];
  function at(y) {
    let n=1;
    while(n<profile.length-1&&profile[n][0]<y)n++;
    const a=profile[n-1],b=profile[n],d=(y-a[0])/(b[0]-a[0]);
    const f=k=>a[k]+d*(b[k]-a[k]);
    return [f(1)*(1+(jaw-1)*clamp((130-y)/95,0,1)),f(2),f(3)]
  }
  const fall=(x,y=0)=>Math.exp(-x*x-y*y);
  function relief(x,y){
    const w=Math.abs(x),e=w-eyeX;
    return 4.6*fall((w-42)/19,(y-87)/14)-5.5*fall(e/17,(y-eyeY)/9)
      +3.1*fall(e/23,(y-eyeY-12)/7)-1.5*fall(e/17,(y-eyeY+10)/4)
      +12*fall(w/8,(y-88)/23)+(slim?14:17)*fall(w/10,(y-70)/7.6)
      +8*fall((w-11)/5.7,(y-65)/5.3)+3*fall((w-3.8)/2.8,(y-55)/6)
      -1.7*fall((w-20)/5,(y-50)/13)+2*fall(w/21,(y-36)/5);
  }
  function depth(x,y){
    const [w,z,b]=at(y);
    return b+.5*(z-b)*(1+Math.max(0,1-(x/w)**2)**.54)+relief(x,y)
  }
  function patch(parent,mat,n,m,point){
    const pts=[],uv=[],indices=[],colors=[];
    for(let k=0;k<=m;k++)for(let j=0;j<=n;j++){
      const [x,y,z,r,g,b]=point(j/n,k/m);
      pts.push(x*.001,y*.001,z*.001);uv.push(j/n,k/m);
      if(r!==undefined)colors.push(r,g,b);
      const a=k*(n+1)+j;
      if(k&&j)indices.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    if(colors.length)g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setIndex(indices);g.computeVertexNormals();return mesh(g,mat,parent)
  }
  const tint=(name,roughness)=>portrait(name,0xffffff,roughness,true);
  const warmth=new THREE.Color(skin);
  const levels=[-1,0,3,9,16,23,30,36,39,42,46,50,55,59,62,65,68,71,74,78,83,88,93,98,101,104,107,110,113,117,121,127,133,139,149,157,169,179,190,201,218,227,230];
  patch(head,tint('castSkin',.623),72,levels.length-1,(u,v)=>{
    const y=levels[Math.round(v*(levels.length-1))],a=pi*(u*2-1)-.44*Math.sin(pi*(u*2-1)),s=Math.sin(a),c=Math.cos(a);
    const [w,f,b]=at(y),x=w*s,d=Math.abs(x);
    const z=c>0&&w>0?depth(x,y):b+(f-b)*.5*(1+c);
    const socket=fall((d-eyeX)/21,(y-eyeY)/12);
    const shade=1-.26*socket-.27*fall(d/19,(y-61)/3)-.08*fall(d/16,(y-31)/5)
      -.17*fall(d/90,(y-165)/14)-.11*fall((d-65)/9,(y-50)/30);
    const rose=fall((d-44)/21,(y-84)/14)+.8*fall(x/15,(y-70)/9);
    const temple=fall((d-63)/12,(y-124)/32),chin=fall(x/39,(y-18)/11);
    const pigment=1-.077*temple-.049*chin;
    return [x,y,z,
      warmth.r*shade*pigment*(1+.051*rose),warmth.g*shade*pigment*(1-.153*rose),warmth.b*shade*pigment*(1-.121*rose)]
  });
  // Camera targets stay in the moving head frame even when the lids blink.
  head.userData.eyes=[-1,1].map(s=>[s*eyeX*.001,(eyeY+1.6)*.001,(depth(s*eyeX,eyeY+1.6)+4.8)*.001]);
  const lids=group(0,eyeY*.001,0,head);
  const lip=slim?'#aa6960':sport?'#905440':'#b27661',brow=paint(hair,.84),lash=paint('#48292a',.84);
  function curve(mat,x0,x1,line,half,z=1.3){
    patch(head,mat,18,2,(u,v)=>{
      const x=x0+(x1-x0)*u, y=line(u)+(v-.5)*2*half*(.08+.92*Math.sin(pi*u)**.54);
      return [x,y,depth(x,y)+z+.37*Math.sin(v*pi)]
    })
  }
  const mouth=u=>41+smile*4.4*(2*u-1)**2+.8*Math.cos(4*pi*u);
  curve(lip,-21,21,u=>mouth(u)-.5,slim?5:4.12,1.22);
  curve(slim?'#8f4c44':'#9c6453',-20,20,u=>mouth(u)+1.48,slim?2.54:2.07,1.71);
  curve('#522d2e',-22,22,mouth,.8,2.51);
  for(const s of [-1,1]){
    const X=eyeX*s;
    peb(head,skin,s*.075,.087,-.003,.012,.025,.014,14);
    peb(head,'#b3715c',s*.082,.09,.002,.005,.016,.008,10);
    peb(head,skin,s*.078,.084,.009,.006,.012,.006,10);
    curve('#824b3d',s*8-3.7,s*8+3.7,u=>63+s*(u-.5)*1.75,1.21,1.9);
    const shape=(u,v)=>{
      const q=2*u-1,x=q*15.5+X;
      const span=Math.max(0,1-q*q)**.86;
      const h=(i===4?1.54:i===8?.77:1.16)*q*s+(v*(elder?8.3:slim?9.7:8.94)-3.42)*span;
      return [x,h,depth(x,eyeY+h)+2.26+2.6*span*Math.sin(v*pi)]
    };
    patch(lids,tint('castEye',.235),36,9,(u,v)=>{
      const [x,y,z]=shape(u,v),r=Math.hypot(x-X+s*.56,y-1.64);
      const F=.5+.47*Math.sin(pi*u)-.29*v;
      const a=r<2.9||r>5.22&&r<6.05?[.009,.006,.005]:r<6?[.085,.046,.033]:[.80*F,.72*F,.67*F];
      return [x,y,z,...a]
    });
    patch(lids,lash,28,1,(u,v)=>{
      const [x,y,z]=shape(u,1);
      return [x,y+(v-.45)*(1.2+.94*Math.sin(pi*u)),z+.67]
    });
    const [px,py,pz]=shape(.5-s*.054,.61);
    peb(lids,ivory,px*.001,py*.001,(pz+.49)*.001,.00104,.00084,.0005,6);
    curve('#b1735b',X-15,X+15,u=>eyeY+3+(1-(u*2-1)**2)*5.54+s*(u-.5)*2,.67,1.08);
    curve(brow,X-20,X+20,u=>eyeY+(elder?15:14)+4.1*Math.sin(pi*u)+(sport?5:slim?-1.62:-2.85)*s*(u-.5),slim?2.15:2.76,1.18);
    if(i===0||i===6||i===13){
      const metal=paint(i===6?'#977253':'#566270',.28,.76);
      const y=eyeY*.001;
      loop(head,metal,s*.033,y,.101,.023,.00129,1.16,.895).rotation.y=s*.169;
      joint(head,metal,[s*.06,y+.005,.096],[s*.086,.102,-.004],.00161);
      joint(head,metal,[0,y+.004,.106],[s*.009,y+.004,.105],.00139);
    }
  }
  // Sculpt the fringe as tapered overlapping locks following the part. Raised
  // ridges and varying roughness separate the hair from the skin under side light.
  const sheen=new THREE.Color(hair),hairTint=tint('castHair',.558);
  // Follow the original eight head sections. Taper the hairline into the
  // nape and open narrow channels between strands without enlarging the head.
  const rings=[[.045,.061,.047,-.05],[.091,.079,.069,-.043],[.144,.087,.084,-.025],[.181,.084,.101,-.01],[.207,.075,.092,-.011],[.232,.057,.062,-.016],[.242,.031,.038,-.017],[.244,.005,.012]];
  const sectors=104,cap=loft(head,hairTint,rings,sectors);
  const scalp=cap.geometry.attributes.position,dye=new Float32Array(3*scalp.count);
  for(let j=0;j<scalp.count;j++){
    const row=Math.floor(j/sectors),v=row/(rings.length-1),a=2*pi*(j%sectors)/sectors;
    const comb=a+.127*v+.022*Math.sin(a*5+v*3+i);
    const streak=Math.cos(19*comb+Math.sin(4*comb))+.48*Math.sin(37*comb+v*1.53);
    const groove=Math.min(1,Math.max(0,streak*.82));
    const notch=.00158*groove*(1-v*v);
    const line=row===0?.004+.0028*Math.sin(5*a)+.0056*groove:0;
    scalp.setXYZ(j,scalp.getX(j)-notch*Math.sin(a),scalp.getY(j)+line,scalp.getZ(j)-notch*Math.cos(a));
    const tone=(.79+.21*Math.sin(pi*v))*(1-.27*groove+.093*Math.sin(9*comb+i));
    dye.set([sheen.r*tone,sheen.g*tone,sheen.b*tone],3*j)
  }
  cap.geometry.setAttribute('color',new THREE.BufferAttribute(dye,3));
  cap.geometry.computeVertexNormals();
  if([2,3,4,9,12,13,15].includes(i)){
    const long=i===3||i===15, blunt=i===4||i===13;
    const len=long?.17:i===2?.088:blunt?.035:.06;
    patch(head,hairTint,106,12,(u,v)=>{
      const wave=u+.008*Math.sin(14*u+2*v+i)+.0033*Math.sin(47*u-3*v);
      const a=(.51+u*.98)*pi, edge=1.62*Math.cos(42*pi*wave)+1.23*Math.sin(73*pi*wave);
      const r=86+edge+9*(1-v)-11*v**6,x=r*Math.sin(a),z=(r+5)*Math.cos(a)-14;
      const taper=(1-v)**5*(long?1:.48)*(7.8+6.3*Math.sin(29*u+i)+3.2*Math.sin(63*u)+5.8*Math.cos(13*u-i));
      const y=-len*1000+(len*1000+177)*v+edge*1.94*(1-v)+taper;
      const tone=(.86+.16*Math.sin(v*pi))*(1+.115*edge+.11*Math.sin(57*wave));
      return [x,y,z,sheen.r*tone,sheen.g*tone,sheen.b*tone]
    }).material.side=THREE.DoubleSide;
    for(const s of [-1,1])for(let n=0;n<4;n++){
      const x=(.089-.004*n)*s,z=-.012+.019*n;
      const lock=loft(head,hairMat,[[-len+.014*n,.002,.002,z+.027,x*1.15],[-len*.57,.009,.017,z+.023,x*1.1],[.015,.014,.026,z,x],[.091,.011,.019,z,x*.96],[.152,.016,.021,z,x*.88],[.173,.004,.009,z,x*.81]],9);
      lock.rotation.z=s*.015*n;
    }
  }
  const part=swept?.34:crop?-.36:i===3?.06:-.19;
  for(let j=-8;j<=8;j++){
    const v=j/8,h=Math.sign(v-part),edge=Math.abs(v),gap=Math.abs(v-part);
    const tipY=(crop?170:swept?161:140)-edge**3*36+17*fall(gap/.27)+5.5*Math.sin(j*13.3);
    const tipX=81*v+(crop?0:3.5*Math.sin(j*3.61));
    const base=part*68+v*42;
    const tint=i===4&&j===5?'#932831':'#'+sheen.clone().multiplyScalar(1.04+.17*Math.sin(2.6*j)).getHexString();
    const lockMat=portrait('castHair',tint,.558);
    const rows=[];
    for(let k=0;k<=9;k++){
      const q=k/9,arc=Math.sin(pi*q),x=tipX*(1-q)+base*q+h*10.1*arc;
      const y=tipY+(229-tipY)*q+11*arc;
      const z=(93-75*edge**2)*(1-q)+24*q+(crop?21:28)*arc-12*edge*arc;
      const w=.88+(12.4+2.15*Math.sin(j))*(Math.min(1,q*4.65))*(1-.49*q*q);
      rows.push([y*.001,w*.001,w*.0008,z*.001,x*.001]);
    }
    loft(head,lockMat,rows,8)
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
    joint(head,'brass',[.077,.072,.007],[.107,.073,.033],.0021);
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
  // A seated student follows the chalkboard and the director, not the desktop.
  // Keep the brother looking at the plate, then briefly meet Lin Xu's gaze.
  if(sit&&!dine&&i<6){
    head.rotation.x=-.048;
    head.rotation.y=clamp(Math.atan2(x-1.38,Math.abs(z+3.25)),-.43,.43);
  }
  if(dine)head.rotation.x=.31;
  if(holds.length)head.rotation.x=[.18,.057,.134,.041,.129,.071][i];
  // Only the head and lids have idle movement. Keep palms, props and shoes
  // registered to their supports. Collection and procession poses own their gaze.
  const headBase=head.rotation.clone();
  head.userData.live=true;
  motion(t=>{
    if(!graduate&&pose!=='collect'){
      const wait=.5+.5*Math.sin(1.153*t+i*.97);
      head.rotation.x=headBase.x+.013*Math.cos(1.7*t+i*.67)+wait*.019;
      head.rotation.y=headBase.y+.049*Math.sin(.83*t+i);
      head.rotation.z=.018*Math.sin(1.11*t+i*.4);
      if(dine){
        const glance=.5-.5*Math.cos(pi*clamp((t-1.75)/.96,0,1));
        head.rotation.x-=.313*glance;
        head.rotation.y-=.071*glance;
      }
    }
    const period=3.13+.23*(i%5),blink=(t+i*1.37+.84)%period;
    lids.scale.y=1-.948*fall((blink-.38)/.061);
  });
  if(!graduate)packGraduation08([head,lids]);
  if(graduate){
    packGraduation08([torso,head,lids,...legs.flatMap(b=>[b.thigh,b.shin,b.shoe]),...arms.flatMap(a=>[a.upper,a.lower,a.hand])]);
    const axis=new V(0,1,0),yaw0=head.rotation.y;
    // Forward distance is in metres. The stance foot travels backwards by
    // exactly one half-cycle in body space. Solve the two leg segments at the knee.
    root.userData.walk=(d,weight,look,tilt)=>{
      const step=.528*scale, phase=d/step,beat=phase%1;
      const liftHip=(.006+.05*(2*beat-1)**2)*weight;
      torso.position.y=ceremony&&i===3?0:-liftHip;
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
        if(ceremony&&(i===0||i===3&&s===-1))continue;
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
  if(pose==='arrival')root.userData.arrivalRig={body,torso,head,arms,legs,scale};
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
    const finger=(a,b,c)=>{
      segment(a,b,.0088);segment(b,c,.0079);
      oval(...b,.0082,.0084,.0081,skin,hand);
      oval(...c,.0076,.0077,.0076,skin,hand)
    };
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
      oval(s*.09,.046,-.015,.003,.008,.006,paint('#dfa590',.66),hand).rotation.x=.33;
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
    const pet=cached(materials,'bottle-pet',()=>{
      const m=new THREE.MeshStandardMaterial({color:'#c0e2eb',roughness:.18,transparent:true,opacity:.42,depthWrite:false});
      m.side=THREE.DoubleSide;if(renderer.cpu){m.transparent=false;m.depthWrite=true;m.opacity=1}return m
    }),cap=paint('#275b84',.42);
    lathe([[0,.011],[.027,.009],[.031,.014],[.029,.021],[.0305,.032],[.03,.061],[.03,.145],[.031,.161],[.03,.176],[.029,.181],[0,.18]],paint('#7ba7b3',.18),32);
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
    const woven=(name,tone,roughness)=>cached(materials,'coat-'+name,()=>{
      const {normalMap,roughnessMap}=textures.cloth||{};
      const m=new THREE.MeshStandardMaterial({color:tone,roughness});
      if(normalMap){
        m.normalMap=normalMap;m.roughnessMap=roughnessMap;
        m.normalScale.setScalar(name==='shell'?.38:.18);
      }
      return m
    });
    const cloth=woven('shell','#28232b',.93),lining=woven('lining','#942331',.64);
    box(0,.025,0,.414,.05,.31,cloth,.024,p);
    box(0,.049,0,.356,.014,.269,lining,.007,p);
    for(const s of [-1,1]){
      const g=group(s*.155,.039,.002,p);
      g.rotation.y=s*.1;
      // Pinned fold turned under the cuff. The underside stays flat against
      // the palm while shallow diagonal ridges follow the fabric on top.
      const rows=[[0,.048,.018],[.023,.05,.029],[.04,.055,.03],[.074,.053,.03],[.087,.052,.029],[.096,.05,.031],[.116,.052,.031],[.14,.05,.032],[.156,.051,.031],[.174,.05,.029],[.18,.049,.03],[.202,.049,.031],[.225,.05,.03],[.249,.047,.03],[.263,.047,.029],[.277,.044,.026],[.29,.041,.017],[.295,.028,.007]];
      const pts=[],uv=[],faces=[];
      for(let k=0;k<rows.length;k++){
        const [t,w,d]=rows[k];
        for(let j=0;j<=24;j++){
          const a=j*pi/12,dx=Math.cos(a),dy=Math.sin(a);
          const x=w*Math.sign(dx)*Math.sqrt(Math.abs(dx));
          const y=.002+d*Math.sign(dy)*Math.sqrt(Math.abs(dy));
          const z=t-.147;
          const fold=Math.sin(a)**2*Math.max(0,dy)*Math.sin(pi*t/.295);
          pts.push(x,y+fold*(.004*Math.sin(t*96+x*28)+.002*Math.cos(t*157-x*40)),z);
          uv.push(j/24,t*2.8);
          const n=k*25+j;
          if(j&&k)faces.push(n-26,n-25,n,n-26,n,n-1);
        }
      }
      const sleeve=new THREE.BufferGeometry();
      sleeve.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
      sleeve.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      const last=(rows.length-1)*25;
      for(let j=1;j<23;j++)faces.push(0,j+1,j,last,last+j,last+j+1);
      sleeve.setIndex(faces);sleeve.computeVertexNormals();
      object(sleeve,cloth,0,0,0,g);
      box(-s*.046,.028,0,.006,.004,.252,red,.002,g);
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
    // A split ring, five independent oval links, pierced bows and cut
    // blades. Local y=0 is the underside of the keys, not the wire centre.
    const nickel=paint('#d0c8bc',.236,.922);nickel.envMapIntensity=1.67;
    for(const [y,angle] of [[.0056,0],[.0083,pi]]){
      const loop=object(new THREE.TorusGeometry(.027,.00134,10,80,pi*1.93),nickel,0,y,0);
      loop.rotation.set(pi/2,0,angle+.37)
    }
    for(let k=0;k<5;k++){
      const a=[-1.403,-.684,-.035,.684,1.33][k],key=group(0,0,0,p);
      key.rotation.y=a;
      const link=object(new THREE.TorusGeometry(.0054,.0006,8,38),nickel,0,.006,.0302,key);
      link.rotation.y=pi/2;
      const alloy=paint(['#cc9a56','#c9bda8','#d0cabe','#e3b063','#a5aab2'][k],.286+.027*k,.864);alloy.envMapIntensity=1.56;
      const shape=new THREE.Shape(),L=[.082,.076,.092,.087,.079][k],b=.00027,h=.00243;
      shape.moveTo(-.0041,.0292);
      shape.lineTo(.0041,.0292);shape.quadraticCurveTo(.0114,.0296,.0114,.0382);
      shape.lineTo(.0114,.042);shape.lineTo(.0063,.0485);shape.lineTo(.0046,.049);
      shape.lineTo(.0046,.053);shape.lineTo(.00365,.054);
      const cuts=[[3,1,2,0,2],[2,2,1,3,1],[3,2,1,0,1,2],[0,2,0,3,2],[0,2,1,1,3]][k];
      cuts.forEach((d,j)=>{
        const z=L-.0035-(cuts.length-1-j)*.0041;
        shape.lineTo(.00365,z-.00188);
        shape.lineTo(.0029-d*.00078,z);
        shape.lineTo(.00365,z+.00179)
      });
      shape.lineTo(.0012,L);shape.lineTo(-.0025,L);shape.lineTo(-.0041,L-.0026);
      shape.lineTo(-.0041,.053);shape.lineTo(-.0057,.052);shape.lineTo(-.0057,.0486);
      shape.lineTo(-.0114,.042);shape.lineTo(-.0114,.037);
      shape.quadraticCurveTo(-.0114,.0302,-.0041,.0292);
      const hole=new THREE.Path();hole.absarc(0,.0344,.00391,0,2*pi,true);shape.holes.push(hole);
      const cut=new THREE.ExtrudeGeometry(shape,{depth:h,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:12});
      const blank=object(cut,alloy,0,h+b,0,key);blank.rotation.x=pi/2;
      const face=h+b*2;
      for(const side of [-1,1]){
        const ridge=box(-.00196+side*.00089,face+.00016,(L+.048)/2,.00056,.00033,L-.053,alloy,.000105,key);
        ridge.rotation.z=.072*side
      }
      for(let j=-1;j<2;j++)box(0,face+.00014,.0418+.0018*j,.015-.0016*(j+1),.00029,.00063,alloy,.00012,key);
    }
    if(renderer.cpu)shade(0,.025,.174,.135,.00035,p);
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
      if(o.isMesh&&!o.material.transparent&&!o.material.map&&!o.geometry.attributes.color){
        const k=o.material.userData.finish?.startsWith('cast')?o.material.userData.finish:
          o.material.metalness>.3?'metal':o.material.normalMap?'woven':o.material.roughness>.72?'fibre':'matte';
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
