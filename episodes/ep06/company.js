import {height,cast} from './rules.js';
import {seat,scaleSeat,basketPosition,benchCenter} from './route.js';
import {mergeGeometries} from '../../assets/props/vendor/three-r170/utils/BufferGeometryUtils.js';

// The stage plane, not the centre of a mesh, is the reference for every pose.
// A prop shared with a hand is evaluated in world space before posing either arm.
export function company(k){
 const {T,mat,group,root,box,ball,cyl,ring,rod}=k,pi=Math.PI;
 const {sin,cos,abs,hypot,min,max,sqrt}=Math;
 const smooth=T.MathUtils.smoothstep,mix=T.MathUtils.lerp;
 const dark=mat(0x221f29,.81),silver=mat(0xe6ddd4,.36,.65),gold=mat(0xda995a,.43,.5),wood=mat(0x93532b,.6,0,'wood');
 const active=g=>(g.userData.live=true,g),v=(...a)=>new T.Vector3(...a),up=v(0,1,0);
 const stool=active(group(root)),crate=active(group(root));
 stool.name='置换凳';crate.name='借筐';
 for(let d of [-1,1]){
  for(let c of [-1,1])rod(stool,wood,[.172*d,0,.148*c],[.144*d,.43,.13*c],.025);
  rod(stool,wood,[.161*d,.19,-.141],[.161*d,.19,.141],.018);
  box(stool,wood,0,.435,d*.091,.428,.046,.18)
 }
 box(stool,wood,0,.194,0,.345,.04,.023);
 const reed=mat(0xd29954,.85,0,'cloth');
 for(let j=0;j<15;j++)ring(crate,j%3?wood:reed,0,.02+j*.023,0,.19+.005*j,.014).rotation.x=pi/2;
 for(let j=0;j<18;j++){
  let a=j*pi/9;rod(crate,reed,[.19*cos(a),0,.19*sin(a)],[.26*cos(a),.36,.26*sin(a)],.008)
 }
 for(const d of [-1,1]){
  for(const c of [-1,1])rod(crate,reed,[d*.249,.27,c*.081],[d*.264,.369,c*.081],.016);
  rod(crate,wood,[d*.264,.369,-.081],[d*.264,.369,.081],.015)
 }
 const full=group(crate);
 for(let j=0;j<9;j++)ball(full,mat([0xc57729,0x988d46,0x9c4a23][j%3],.71),(j%3-1)*.147,.349,(Math.floor(j/3)-1)*.148,.066,.069,.066,10);
 const fabric=[0xd6cbc0,0x302630,0x271f2a,0x263958,0x627d91,0x723844,0x545158,0x3b554f,0x53666a,0x6d4b30,0x343a4d];
 const lining=[0xbc754f,0x873940,0xb02447,0x7186a6,0xa3b2b4,0xb98766,0x98745a,0xc6b098,0xe6d0a2,0x815735,0x554e42];
 const signatures=[0xe9a7ff,0xff7d49,0xc54668,0xf4f9ff,0x95dcff,0xffbf3f];
 const shadowMap=new T.MeshBasicMaterial({color:0x150a0c,map:k.halo,transparent:true,opacity:.94,depthWrite:false});
 const common=new T.MeshStandardMaterial({vertexColors:true,roughness:.72});
 const weave=mat(0xffffff,.89,0,'cloth').clone();weave.vertexColors=true;
 // A garment has a finer, quieter weave than the awnings outside.
 const plain=weave.map.image,threads=plain.data.slice();
 for(let i=0;i<threads.length;i+=4)for(let j=0;j<3;j++)threads[i+j]=159+threads[i+j]*.31;
 weave.map=new T.DataTexture(threads,plain.width,plain.height);
 weave.map.colorSpace=T.SRGBColorSpace;weave.map.wrapS=weave.map.wrapT=T.RepeatWrapping;
 weave.map.generateMipmaps=true;weave.map.minFilter=T.LinearMipmapLinearFilter;
 weave.map.magFilter=T.LinearFilter;weave.map.needsUpdate=true;
 function merge(node,cloth=false){
  node.updateWorldMatrix(true,true);let inv=node.matrixWorld.clone().invert(),a=[];
  for(const o of node.children.slice())if(o.isMesh){
   const g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)),col=[];
   const tint=g.attributes.color?.array,c=o.material.color;
   for(let i=0;i<g.attributes.position.count;i++){
    if(tint)col.push(c.r*tint[3*i],c.g*tint[3*i+1],c.b*tint[3*i+2]);
    else c.toArray(col,col.length)
   }
   g.setAttribute('color',new T.Float32BufferAttribute(col,3));a.push(g.index?g:g.toNonIndexed());o.removeFromParent()
  }
  if(a.length)node.add(new T.Mesh(mergeGeometries(a.map(g=>g.index?g.toNonIndexed():g)),cloth?weave:common))
 }
 merge(stool);merge(full);merge(crate);
 const counterSeat=stool.clone();root.add(counterSeat);counterSeat.name='秤铺凳';
 const calendar=group(counterSeat);
 box(calendar,mat(0xe4c896,.8,0,'paper'),-.17,.006,.147,.094,.012,.105);
 for(let j=0;j<3;j++)box(calendar,mat(0x8a4f3d),-.188,.0124,.125+j*.019,.05,.001,.002);
 const brush=active(group(root));brush.name='亲登笔';
 const nib=[0,.0,0],cap=[.061,.278,.131];
 rod(brush,mat(0x26435c),nib,[.007,.033,.016],.0035);
 rod(brush,gold,[.007,.033,.016],[.011,.048,.023],.009);
 rod(brush,wood,[.010,.045,.021],cap,.007);
 ball(brush,dark,...cap,.007,.008,.007,7);merge(brush);
 const listeners=[];k.eyes=[];
 // Elliptical sections with a shaped hem, shoulder line and neck. UVs tied to
 // the cloth survive the change between the two renderers.
 function sections(parent,m,rows,fold=0,segments=20){
  const p=[],uv=[],ix=[],shade=[];
  for(let j=0;j<rows.length;j++){
   const [y,a,b,z=0,base=1]=rows[j];
   for(let l=0;l<=segments;l++){
    const angle=2*pi*l/segments,crease=sin(6*angle+j*.28)+.39*sin(4*angle-j*.64);
    const wrinkle=fold*crease;
    const tilt=fold*(.85*sin(3*angle+j*.1)+.6*cos(2*angle-j*.18));
    p.push((a+wrinkle)*sin(angle),y+tilt,z+(b+wrinkle)*cos(angle));uv.push(l/segments,y);
    const light=base*(1+crease*min(.096,18*fold));
    shade.push(light,light,light);
    const t=j*(segments+1)+l;
    if(j&&l)ix.push(t-segments-2,t-segments-1,t,t-segments-2,t,t-1)
   }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setAttribute('color',new T.Float32BufferAttribute(shade,3));
  geom.setIndex(ix);geom.computeVertexNormals();
  const mesh=new T.Mesh(geom,m);parent.add(mesh);return mesh
 }
 const clamp=t=>max(0,min(1,t));
 // The arm and leg planes bend toward different pole vectors. Keep a
 // consistent length as the lifted foot, seat and handles change height.
 function hinge(a,b,pole,length){
  const direction=v().subVectors(b,a),span=direction.length();
  direction.normalize();
  pole.addScaledVector(direction,-pole.dot(direction)).normalize();
  return v().lerpVectors(a,b,.5).addScaledVector(pole,sqrt(max(.00032,length*length-span*span*.25)))
 }
 function player(i,x=0,z=0){
  const who=active(group(root,x,0,z));who.name=cast[i]||['船工','旧饭桌摊主','卖梦婆婆','秤铺掌柜','当铺掌柜'][i-6];
  const size=(height[i]||[1.68,1.7,1.66,1.78,1.73][i-6])/1.76,body=group(who);
  body.scale.setScalar(size);
  const skin=mat([0xc49889,0x926550,0xbc9181,0xab806f,0xc59988,0xb88978][i]||0xa77f70);
  const hair=mat(i===5?0x452629:i===8?0xaaa49e:i===0?0x352427:0x221c20);
  const edge=mat(i===5?0x7d463b:i===8?0xddd4b8:i===0?0x53383a:0x382a2c);
  const jacket=mat(fabric[i]),trim=mat(lining[i]),pants=mat(i===0?0xa89d8f:i===3?0x142135:0x252533);
  const metal=i===3||i===4?silver:gold,torsoPivot=group(body),torso=group(torsoPivot,0,-.88,0);
  const trimB=mat(i===0?0xc8a786:i===5?0x502631:i===4?0x48667a:0x161827);
  const long=i===0||i===2||i>=6;
  const hem=long?.674:.859;
  const silhouette=i===0||i===2;
  const darts=silhouette?.015:0;
  sections(torso,jacket,[
   [hem,.206,.125,0,.48],[hem+.009,.211,.128,0,.88],[hem+.028,.209,.125,0,.92],
   ...(long?[[.76,.207,.123,-.002,.8],[.825,.192,.121,0,.81]]:[]),
   [.904,.19,.124,0,.92],[.926,.182,.118,0,.65],[.937,.181,.12,0,.84],
   [.957,.167,.115,0,.53],[.992,.165,.112,0,.52],
   [1.01,.169,.12,0,.76],[1.023,.17,.12,0,1],[1.039,.156,.11,0,.65],
   [1.053,.163,.116,0,.86],[1.073,.153,.108,0,.77],[1.103,.16-darts,.109],
   [1.155,.17-darts,.111,0,.88],[1.215,.175,.114,.004],[1.26,.184,.118,.006,1.03],
   [1.312,.188,.12,.003,.91],[1.36,.206,.108,-.004,.82],
   [1.397,.192,.091,-.006,.84],[1.427,.145,.084,-.006,.76],
   [1.447,.083,.072,0,.66],[1.451,.02,.01,0,.49]
  ],.0052,28);
  sections(torso,trimB,[[hem,.21,.128,0,.68],[hem+.007,.217,.132],[hem+.019,.216,.132]],.003);
  sections(torso,trimB,[[.957,.174,.121,0,.63],[.963,.176,.122],[.988,.174,.121],[.995,.17,.119,0,.7]],.002);
  sections(torso,trim,[[1.39,.105,.096],[1.425,.102,.089],[1.445,.087,.078],[1.451,.079,.069]],.004);
  const neck=group(torso);
  sections(neck,skin,[[1.435,.084,.069,0,.52],[1.453,.061,.057,0,.66],[1.472,.051,.053,-.002,.7],[1.487,.049,.054,-.004,.68],[1.525,.056,.058,-.007,.52]]);merge(neck);
  for(const d of [-1,1]){
   ball(torso,jacket,d*.175,1.352,-.003,.066,.061,.073,12);
   sweep(torso,trim,[[d*.082,1.438,.054],[d*.067,1.39,.093],[d*.048,1.345,.109],[d*.006,1.302,.13]],.013,.006);
   sweep(torso,trimB,[[d*.067,1.43,-.063],[d*.157,1.406,-.057],[d*.198,1.383,-.056],[d*.218,1.34,-.035]],.004,.005);
   if(i===0||i===4||i===5){
    rod(torso,trimB,[d*.091,1.43,.064],[d*.121,1.313,.104],.009);
    rod(torso,trim,[d*.122,1.311,.104],[d*.006,1.247,.13],.006)
   }
   rod(torso,trimB,[d*.155,1.054,.059],[d*.1,1.019,.11],.007)
  }
  sweep(torso,trim,[[0,1.302,.128],[.003,1.231,.13],[.001,1.107,.116],[0,1.02,.126],[0,.948,.129]],.004);
  if(i===5||i===1){
   // Short hood, contrast facing, two drawstrings and a stitched front pouch.
   sections(torso,trimB,[[1.14,.017,.01,-.123,.57],[1.19,.102,.024,-.116,.58],[1.28,.136,.047,-.115,.72],[1.37,.147,.071,-.089],[1.432,.117,.058,-.076,.83],[1.45,.059,.034,-.06,.63]],.004);
   sections(torso,jacket,[[1.132,.006,.006,-.125],[1.16,.05,.016,-.124],[1.224,.108,.03,-.127],[1.314,.144,.053,-.117,.81],[1.342,.152,.051,-.112,.66],[1.39,.159,.064,-.106],[1.434,.12,.061,-.091,.94],[1.451,.088,.033,-.067,.49]],.006);
   for(const d of [-1,1])sweep(torso,trimB,[[d*.09,1.439,.012],[d*.141,1.419,-.084],[d*.121,1.38,-.145],[d*.046,1.355,-.173],[0,1.347,-.172]],.009);
   for(let d of [-1,1]){
    rod(torso,trim,[d*.052,1.381,.104],[d*.042,1.222,.125],.004);
    ball(torso,gold,d*.042,1.219,.125,.005,.013,.005,6)
   }
  }else for(let j=0;j<4;j++)ball(torso,metal,.019,1.267-j*.085,.126,.007,.007,.006,8);
  if(i===0){
   rod(torso,trim,[.112,1.412,.077],[-.142,.971,.113],.016);
   box(torso,trimB,-.152,.943,.085,.091,.113,.068);
   box(torso,gold,-.152,.951,.126,.027,.027,.009);
   for(let d of [-1,1])rod(torso,trim,[d*.04,.987,.128],[d*.083,.727,.128],.009)
  }else if(i===2){
   for(const [x,y,r] of [[.08,1.327,.03],[.114,1.273,.021],[-.088,.991,.037]]){
    ring(torso,metal,x,y,.121,r,.005,16);
    for(let a=0;a<8;a++)box(torso,metal,x+r*sin(a*pi/4),y+r*cos(a*pi/4),.122,.008,.014,.008).rotation.z=-a*pi/4
   }
   for(let j=-3;j<=3;j++)rod(torso,trim,[.036*j,.944,.103-.004*j*j],[.061*j,.694,.134-.006*j*j],.006)
  }else if(i===3||i===4){
   box(torso,trimB,.078,1.226,.108,.103,.111,.013);
   box(torso,trim,.078,1.284,.119,.11,.012,.01);
   if(i===3)rod(torso,dark,[-.145,1.402,.082],[.121,.989,.1],.021)
  }else if(i>=6){
   for(let j=0;j<4;j++)rod(torso,trim,[-.051,1.27-j*.067,.118],[.051,1.27-j*.067,.118],.005);
   sections(torso,trim,[[.727,.224,.137],[.749,.219,.139]],.003)
  }
  merge(torso,true);
  // Facial planes are a continuous surface from jaw to temples. Socket,
  // bridge, cheeks, philtrum and chin are shaped in the same vertex grid.
  const head=group(torso,0,1.608,.009),young=i===0||i===2;
  head.scale.set(young?.745:.783,.873,.911);
  const lip=mat(young?0x8e534e:0x784742),line=mat(0x603b39);
  const faceRows=[
   [-.131,.005,.005,.048],[-.125,.033,.035,.023],[-.118,.046,.065,.009],
   [-.106,.064,.073,.006],[-.09,young?.071:.081,.082,.002],
   [-.08,.082,.089,0],[-.073,.087,.093,-.002],[-.065,.089,.094,-.001],
   [-.053,.094,.097,-.001],[-.043,.098,.099,-.001],[-.036,.1,.1,-.001],
   [-.025,.103,.102,-.001],[-.015,.105,.103,-.001],[-.007,.105,.103,-.001],
   [.003,.106,.104,-.001],[.013,.106,.105,-.001],[.024,.105,.104,-.001],
   [.041,.104,.103,-.001],[.064,.1,.098,-.002],[.09,.092,.088,-.006],
   [.111,.077,.071,-.009],[.133,.053,.055,-.015],[.141,.005,.005,-.019]
  ];
  sections(head,skin,faceRows,0,44);
  const face=head.children[0].geometry,pts=face.attributes.position,tones=[];
  const bell=(u,r)=>Math.exp(-(u*u)/(r*r));
  for(let j=0;j<pts.count;j++){
   const [y,w,depth,z0]=faceRows[Math.floor(j/45)],u=((j%45)/44-.5)*2;
   const theta=pi*(.33*u+.67*u**3),x=sin(theta)*w,X=abs(x),front=max(cos(theta),0);
   const socket=bell(X-.041,.024)*bell(y+.005,.016),cheek=bell(X-.059,.028)*bell(y+.037,.022);
   const bridge=.014*bell(y+.016,.036)+.018*bell(y+.035,.009);
   const nose=bridge*bell(x,.012)+.010*bell(X-.013,.009)*bell(y+.042,.006);
   const mouth=bell(x,.035)*(.004*bell(y+.068,.017)+.009*bell(y+.111,.015));
   const surface=mouth+nose+.007*cheek-.0055*socket+.003*bell(y-.017,.011);
   pts.setXYZ(j,x,y,z0+depth*cos(theta)+front*surface);
   const tint=.56+.37*front-.23*socket-.28*bell(y+.048,.006)*bell(x,.022)
    -.17*bell(y-.056,.026)-.16*bell(X-.015,.006)*bell(y+.026,.017)+.13*bell(x,.007)*bell(y+.026,.021);
   tones.push(tint+.038*cheek,tint-.095*cheek,tint-.068*cheek)
  }
  face.setAttribute('color',new T.Float32BufferAttribute(tones,3));face.computeVertexNormals();
  // Tapered, swept sections for brows, lips and hair. The direction of each
  // lock is fixed to the scalp, so highlights read in a moving close-up.
  function sweep(parent,m,points,width,depth=width,steps=7){
   const path=new T.CatmullRomCurve3(points.map(a=>v(...a)));
   const g=new T.TubeGeometry(path,steps,1,6,false),p=g.attributes.position;
   for(let j=0;j<=steps;j++){
    const t=j/steps,c=path.getPointAt(t),scale=(.14+.86*sin(pi*t)**.57)*(1-.45*t);
    for(let l=0;l<7;l++){
     const n=j*7+l;
     p.setXYZ(n,c.x+(p.getX(n)-c.x)*width*scale,c.y+(p.getY(n)-c.y)*width*scale,c.z+(p.getZ(n)-c.z)*depth*scale)
    }
   }
   g.computeVertexNormals();parent.add(new T.Mesh(g,m))
  }
  const eyes=group(head,0,-.007,0),iris=mat(0x4d342c),lash=mat(0x38282a);
  for(const a of [-1,1]){
   ball(head,skin,.101*a,-.019,-.008,.014,.031,.016).rotation.z=-a*.18;
   ball(head,lip,.106*a,-.018,.002,.007,.017,.007,8);
   if(young)ball(head,metal,.106*a,-.05,.002,.004,.008,.004,8);
   const eye=group(eyes,.041*a,0,.091);
   eye.rotation.y=.36*a;eye.rotation.z=.067*a;
   ball(eye,mat(0xc9bcb0),0,0,0,.019,.0064,.0053,12);
   ball(eye,iris,-.001*a,.0005,.003,.0071,.0061,.003,10);
   ball(eye,dark,-.001*a,.0005,.005,.0045,.0049,.002,8);
   ball(eye,mat(0xffedd4),-.003,.002,.007,.0017,.0016,.0013,6);
   sweep(eye,lash,[[-a*.019,0,0],[-a*.007,.006,.004],[a*.007,.006,.004],[a*.021,0,0]],.00165);
   sweep(eye,lip,[[-a*.016,-.001,.003],[0,-.006,.004],[a*.018,-.001,.003]],.00084);
   sweep(head,lash,[[a*.018,.014,.104],[a*.04,.021,.1],[a*.059,.022,.088],[a*.075,.017,.076]],young?.0046:.0058,.003);
   ball(head,line,a*.01,-.044,.106,.0041,.0015,.002,7);
   if(i===4){
    ring(head,silver,a*.044,-.007,.116,.032,.0023,18);
    rod(head,silver,[a*.077,0,.116],[a*.108,.013,-.007],.0024)
   }
   if(i===3){
    ball(head,dark,a*.115,-.006,-.007,.036,.054,.05);
    ring(head,silver,a*.146,-.006,-.007,.026,.003,14).rotation.y=pi/2;
    rod(head,trim,[a*.119,.022,-.002],[a*.067,.13,-.017],.012)
   }
   if(i===8)sweep(head,lip,[[a*.021,-.049,.102],[a*.037,-.061,.087],[a*.038,-.082,.082]],.0014);
   sweep(head,lip,[[0,-.064,.098],[a*.008,-.063,.098],[a*.019,-.066,.096],[a*.028,-.067,.091]],.0045,.0037)
  }
  const smile=i===0||i===5?.004:.001;
  sweep(head,lip,[[-.026,-.069,.093],[0,-.074,.097],[.026,-.069,.093]],.0058,.0039);
  sweep(head,line,[[-.029,-.069+smile,.092],[0,-.068,.101],[.029,-.069+smile,.092]],.0017,.0015);
  if(i===4)rod(head,silver,[-.012,.001,.116],[.012,.001,.116],.0026);
  // Sculpted occiput and crown, with side swept hair growing from one part.
  sections(head,hair,[[-.115,.022,.015,-.081],[-.094,.084,.051,-.067],[-.053,.102,.066,-.067],[-.012,.111,.089,-.048],[.038,.115,.112,-.032],[.069,.114,.124,-.015],[.098,.102,.108,-.014],[.128,.081,.081,-.012],[.151,.044,.05,-.011],[.159,.002,.002,-.011]],.0025,26);
  for(let j=-12;j<=12;j++){
   const a=j*.235,w=.107*sin(a),z=-.016-.109*cos(a);
   const tip=cos(a)>.2?-.092:.03;
   sweep(head,j%3===0?edge:hair,[[.021,.15,-.009],[.071*sin(a),.131,-.011-.079*cos(a)],[w,.088,z],[w*1.08,.053,z-.012],[w*.94,tip,z-.016]],.003,.0035,8)
  }
  const part=young?.024:i===5?-.042:-.021;
  for(const side of [-1,1]){
   for(let j=0;j<9;j++){
    const t=j/8,vary=.007*sin(i+3.1*j),mid=side*(.028+.061*t);
    const end=side*(.048+.061*t),tip=(young?.055:.031)+vary-(t>.78?.065:0);
    const front=.11-.063*t*t;
    const points=[[part,.143-.013*t,-.023+.057*t],[part+mid*.54,.137-.025*t,.071],[mid,.097-.023*t,front],[end,tip,front-.008]];
    sweep(head,j%5===1?edge:hair,points,.019-.005*t,.012,8);
    if(i<6)sweep(head,j%2?edge:hair,points.map(([x,y,z])=>[x+side*.004,y+.004,z+.008]),.002,.0014,7);
   }
   if(young)sweep(head,hair,[[.066*side,.107,.063],[.103*side,.034,.037],[.099*side,-.056,.049],[.09*side,-.117,.061]],.015,.015,9)
  }
  if(i===0||i===3||i===8){
   for(let j=0;j<8;j++){
    const a=2*pi*j/8;
    sweep(head,j===2||j===6?edge:hair,[[.038*sin(a),.071,-.116],[.053*sin(a),-.024,-.145+.035*cos(a)],[.021*sin(a),-.09,-.148+.023*cos(a)],[.043*sin(a)-.007,i===0?-.185:-.137,-.171+.039*cos(a)],[.022*sin(a)+.012,i===0?-.319-.023*sin(j):-.165,-.19+.022*cos(a)]],.031,.038,12)
   }
   ring(head,trim,0,-.09,-.145,.041,.007,14).rotation.x=pi/2
  }
  merge(head);
  const syllable=i===0||i===5?ball(head,line,0,-.069,.101,.018,.009,.003,10):null;
  k.eyes.push({who,eyes});
  for(const o of eyes.children)merge(o);
  const shade=new T.Mesh(new T.PlaneGeometry(1.1,.73),shadowMap);shade.rotation.x=-pi/2;shade.position.y=.009;who.add(shade);
  const limbs=[];
  function joint(m,r,l){
   // Tapered sleeves and trousers gather near the elbow and cuff.
   const sleeve=m===jacket,distal=r<.05;
   const profile=distal?
    [[-.5,.83,.61],[-.44,.94,.84],[-.32,.98,.93],[-.21,1.05,1],[.01,1.04,.96],[.19,1.01,.83],[.24,1.03,.96],[.31,.93,.63],[.35,1.02,1],[.39,.89,.76],[.42,.82,.71],[.5,.84,.69]]:
    [[-.5,.9,.61],[-.42,.97,.82],[-.27,1.04,1],[-.1,1.02,.97],[.11,.98,.92],[.23,.99,.91],[.29,1.04,1],[.34,.93,.61],[.39,1,.87],[.44,.93,.8],[.5,.87,.64]];
   const o=group(body),dir=v();
   const rows=profile.map(([y,u,tint])=>{
    const w=mix(l,r,y+.5)*u*(sleeve&&young?.9:1);
    return [y,w,w*(sleeve?.97:1.09),0,tint]
   });
   // Close the cloth at both joints even when the upper arm is raised.
   rows.unshift([-.532,.001,.001,0,.73],[-.517,l*.65,l*.66,0,.8]);
   rows.push([.512,r*.58,r*.59,0,.75],[.519,.001,.001,0,.62]);
   sections(o,m,rows,.0029,14);
   if(distal&&sleeve){
    const cuff=group(o);
    sections(cuff,skin,[[.427,.032,.031],[.506,.032,.031],[.545,.029,.028]],0,10);
    merge(cuff)
   }
   merge(o,true);
   return (a,b)=>{dir.subVectors(b,a);o.position.lerpVectors(a,b,.5);o.scale.y=dir.length()+.014;o.quaternion.setFromUnitVectors(up,dir.normalize())}
  }
  const local=(x,y,z)=>{
   const a=who.rotation.y,dx=x-who.position.x,dz=z-who.position.z;
   return v((dx*cos(a)-dz*sin(a))/size,y/size,(dx*sin(a)+dz*cos(a))/size)
  };
  for(const d of [-1,1]){
   const right=d<0;
   const upper=joint(jacket,.061,.072),fore=joint(jacket,.041,.057),thigh=joint(pants,.068,.079),leg=joint(pants,.043,.066);
   const elbowCap=ball(body,jacket,0,0,0,.052,.052,.05,12),kneeCap=ball(body,pants,0,0,0,.062,.062,.061,12);
   const shoe=group(body),hand=group(body),fingers=group(hand,0,.035,0);
   hand.name=(cast[i]||who.name)+(right?'·右掌':'·左掌');
   const slider=i===1;
   // A rolled outsole and stitched vamp retain a planted heel at Y=0.
   const leather=slider?trimB:mat(i===0?0x563c38:i===4?0x353640:0x292531);
   sections(shoe,dark,[[0,.042,.1,.026],[.003,.053,.119,.032],[.013,.058,.123,.034],[.021,.057,.122,.034],[.026,.052,.114,.032]],0,16);
   sections(shoe,slider?skin:leather,[[.021,.056,.121,.033],[.032,.056,.116,.033],[.05,.053,.107,.026],[.067,.051,.09,.012],[.085,.047,.072,-.001],[.096,.046,.055,-.008],[.105,.037,.045,-.011]],0,14);
   if(slider){
    for(let j=-2;j<=2;j++)ball(shoe,skin,.019*j,.037,.129-.003*j*j,.01,.013,.018,7);
    ball(shoe,trimB,0,.061,.071,.06,.024,.039,12)
   }else{
    const cord=i===0?mat(0xab9782):mat(0x62616a);
    for(let n=0;n<4;n++)rod(shoe,cord,[-.027,.085-.006*n,.031+n*.015],[.027,.086-.006*n,.037+n*.015],.0024,5);
    for(let side of [-1,1])sweep(shoe,cord,[[side*.041,.078,.017],[side*.05,.052,.045],[side*.046,.041,.09],[side*.018,.044,.127]],.0019)
   }
   sections(hand,skin,[[-.058,.026,.015,0,.72],[-.039,.035,.017,0,.8],[-.012,.04,.02],[.009,.041,.019],[.027,.039,.016],[.041,.034,.012],[.045,.02,.009]],0,14);
   const pinky=group(hand,-d*.029,.032,0);
   function digit(parent,x,len,r){
    const q=sections(parent,skin,[[-.012,.67*r,.7*r],[.001,r,r],[.018,.94*r,r],[.029,.97*r,r,0,.84],[.035,.91*r,.93*r],[.71*len,.85*r,.88*r,-.001],[.91*len,.74*r,.77*r,-.002],[len,.16*r,.19*r,-.003]],0,8);
    q.position.x=x;q.rotation.z=-x*1.6;
   }
   for(let j=0;j<3;j++)digit(fingers,d*(.026-.018*j),[.069,.078,.071][j],.0093);
   digit(pinky,0,.059,.0082);
   ball(hand,skin,.04*d,.007,.002,.013,.034,.013,12).rotation.z=-d*.55;
   ball(hand,skin,.055*d,.033,.002,.011,.019,.011,10).rotation.z=-d*.44;
   const wristBase=ball(body,skin,0,0,0,.03,.025,.025,10);
   merge(shoe);merge(hand);merge(fingers);merge(pinky);
   const band=group(body),leds=[];
   cyl(band,trimB,0,0,0,.041,.044,.038,16);
   cyl(band,trim,0,.015,0,.042,.043,.004,16);
   if(i<6&&!right){
    const glyph=mat(signatures[i]);
    box(band,dark,.047,0,0,.014,.049,.06);
    const mark=(ax,ay,bx,by)=>rod(band,glyph,[.056,ay,ax],[.056,by,bx],.0023,5);
    // Icon plus two individual charge windows. Players wear one band each.
    if(i===0){
     for(const q of [-1,1])ring(band,glyph,.055,.005,.009*q,.012,.002,12).rotation.y=pi/2
    }else if(i===5||i===1){
     for(const q of [-1,1]){
      const side=i===1?1:q;
      mark(-.024,.007+q*.007,.023,.007+q*.007);
      for(const r of [-1,1])mark(.023*side,.007+q*.007,.013*side,.007+q*.007+r*.006)
     }
    }else{
     for(let j=0;j<(i===3?2:1);j++){
      const y=.005+j*.01;
      mark(-.024,y,-.008,y+.009);mark(-.008,y+.009,.005,y-.007);mark(.005,y-.007,.023,y+.009)
     }
    }
   }
   merge(band);
   if(i<6&&!right)for(let j=0;j<2;j++)leds.push(box(band,k.lit(signatures[i],1.7),.056,-.017,j*.028-.014,.004,.007,.022));
   limbs.push((s,pose)=>{
    const {gait,phase,hipY,bend,seatPhase,watching,lean,own,elapsed,signing,cranking,carrying,shake,t,slip,reachChair,stabilise}=pose;
    const b=d<0?phase:phase+pi,a=(b+pi*.5)%(2*pi);
    // Stance speed equals the root displacement for half a stride. The
    // trailing foot leaves the ground only during its return swing.
    const swing=a>pi?(a-pi)/pi:0;
    const reach=a<=pi?.29-.58*a/pi:-.29+.58*(swing*swing*(3-2*swing));
    const foot=v(d*.099,.086+(swing?.108*sin(pi*swing)*gait:0),.032*d+gait*reach);
    if(seatPhase){
     const fidget=sin(t*5)*.013*(1-smooth(s.watch,108,120));
     foot.lerp(v(d*.105,.086+max(0,fidget*d),.395+d*.045),seatPhase)
    }
    if(i===0&&stabilise&&right){
     const x=counterSeat.position.x+.161,z=counterSeat.position.z;
     const yaw=who.rotation.y;
     foot.lerp(local(x-.108*sin(yaw),.208+.086*size,z-.108*cos(yaw)),stabilise)
    }
    if(watching&&right&&s.watch>=53&&s.watch<57){
     const push=smooth(s.watch,53,54)*(1-smooth(s.watch,55.25,57));
     foot.lerp(local(counterSeat.position.x-.222,.086*size,counterSeat.position.z-.13),push)
    }
    shoe.position.copy(foot);shoe.position.y-=.086;
    const hip=v(d*.096,hipY,0),knee=hinge(hip,foot,v(.07*d,0,1),.428);
    kneeCap.position.copy(knee);thigh(hip,knee);leg(knee,foot);
    const shoulder=v(d*.19,hipY+.48*cos(bend),lean+.48*sin(bend)),wrist=v(.237*d,hipY-.135,.061-.184*gait*sin(b));
    let pitch=2.91,roll=0,yaw=0,curl=.28,hook=.21,pole=v(.19*d,-1,-.91),tapping=false;
    const tap=(i===0&&s.touch&&right)||(i===5&&s.hand&&right);
    if(tap){
     tapping=true;
     const peel=s.peel||0;
     const reach=i===5?1-smooth(peel,.32,.98):1-smooth(peel,.11,.82);
     const slide=i===5?.048*(1-smooth(s.palmTime||0,.01,.52)):0;
     const cx=(i===5?1:-1)*.029*size+slide+(i===0?.065*smooth(peel,0,.52):0);
     const target=local(cx,1.378,3.2+(i===5?1:-1)*(.0065+.02*size));
     if(i===0&&peel>.27)target.z=min(target.z,(.59-.035)/size);
     wrist.lerp(target,reach);
     hook=s.touch?smooth(s.clasp||0,i===5?.18:0,i===5?.56:.34)*(1-smooth(peel,0,.36)):0;
     curl=0;pitch=2.65*smooth(peel,.37,1)
    }else if(shake&&i===5&&!right){
     const offer=smooth(s.greeting,2.39,2.89);
     wrist.copy(local(.277,1.146,-3.721+.124*offer));
     roll=.51;pitch=1.37;curl=hook=1.32-.74*smooth(s.greeting,2.86,3)
    }else if(shake&&right){
     const a=s.greeting,grip=smooth(a,.52,.94)*(1-smooth(a,1.91,2.27));
     const offer=i===0?smooth(a,0,.35)*(1-smooth(a,2.64,3)):smooth(a,.41,.86)*(1-smooth(a,1.98,2.46));
     const bumps=sin((a-.92)*pi*4)*.045*grip;
     const y=mix(1.398,1.162,grip)+bumps;
     const handPoint=local((i===0?1:-1)*mix(.05,.018,grip),y,-3.515+(i===0?1:-1)*mix(.117,.022,grip));
     wrist.lerp(handPoint,offer);
     pitch=mix(2.79,grip*1.19,offer);roll=mix(0,-.61*grip,offer);
     const take=i===0?smooth(a,2.53,3):0;
     wrist.lerp(local(.268,1.126,-3.485),take);
     pitch=mix(pitch,1.51,take);curl=hook=.91*grip+1.19*take
    }else if(slip&&((i===5&&!right)||(i===0&&right))){
     // Hold each blank margin at the turn axis, leaving the seals legible.
     wrist.copy(local(i===5?22.321:22.612,1.211,-3.938));
     yaw=pi-who.rotation.y;pitch=pi/2;curl=hook=-.21;roll=d*pi/2
    }else if(watching){
     const g=right?k.weightGrip:k.beamGrip;
     const target=g?g.localToWorld(v(0,right?-.379:0,.205)):v(right?21.49:21,right?1.22:1.62,-4.485);
     // Thumb and fingers wrap around the handle, palm lies against its top.
     wrist.copy(local(target.x,target.y+.038*size,target.z));
     pitch=pi/2;roll=-d*pi/2;curl=hook=-1.52;pole.set(d*.37,-1,-.43)
    }else if(carrying){
     wrist.set(d*.264/size,(crate.position.y+.395)/size,.43/size);
     roll=d*pi/2;pitch=pi/2;curl=hook=-1.61
    }else if(cranking&&right){
     const turn=k.crank?.rotation.z??-9.346*((-1.25+.89*s.tide+.071)*(1-s.hoist)+.034*s.hoist);
     wrist.copy(local(18.7-.218*sin(turn),.841+.218*cos(turn)+.043,.08));
     roll=pi/2;pitch=pi/2;curl=hook=-1.55
    }else if(signing){
     if(right){
      wrist.copy(local(brush.position.x+.024,1.074,brush.position.z+.064));
      pitch=1.79;roll=.43;curl=hook=1.49
     }else{
      wrist.copy(local(-.172,.978,-4.61));pitch=1.57;curl=hook=0
     }
    }else if(reachChair){
     const pos=-3.29-.64*smooth(elapsed,0,.85);
     wrist.copy(local(who.position.x-.141*d,.865,pos+.039));
     pitch=1.92;curl=hook=.7;
     const letGo=smooth(elapsed,.59,.88);
     wrist.lerp(v(.242*d,.893,.18),letGo)
    }else if(own==='repair'&&right){
     wrist.copy(local(14,1.367,5.767));pitch=.89;roll=.43+elapsed*1.61;curl=hook=1.23
    }else if(own==='maps'&&right){
     // The sheet rotates about X. Pinch the raised edge, then release
     // it before it crosses the far side of the desk.
     const a=smooth(elapsed,0,1.08)*pi,letGo=smooth(a,pi*.41,pi*.69);
     const edge=local(20.74,.853+.451*sin(a),5.959-.237*cos(a));
     wrist.copy(edge).lerp(v(-.25,.96,.359),letGo);
     pitch=1.59-a*(1-letGo);curl=hook=-.62*(1-letGo)
    }else if(own==='bench'){
     const [bx,bz]=benchCenter(s),slide=smooth(elapsed,0,1.1);
     const edge=bx+(right?.229:.46)-.098*slide;
     wrist.copy(local(edge,.488,bz-.116));pitch=1.65;curl=hook=-.4
    }else if(own==='take'&&right){
     wrist.copy(local(21.55,.938,-4.638));pitch=1.66;curl=hook=.87
    }else if(own==='redeem'&&right){
     wrist.copy(local(28.29+smooth(elapsed,0,.6)*.047,.923,-4.555));pitch=1.57;curl=0;hook=smooth(elapsed,.4,.9)*.83
    }else if(i===5&&s.watching&&s.watch>169&&s.watch<172&&right){
     // The warning comes while he is reaching. He never takes the load.
     wrist.lerp(v(-.28,1.19,.476),smooth(s.watch,169,171));pitch=1.37
    }else if(i===5&&s.watching&&s.watch>=172){
     wrist.set(d*.061,.87,-.184);pitch=2.39;roll=-d*.46
    }else if(seatPhase){
     wrist.lerp(v(d*.137,.685,.237),seatPhase);pitch=1.82
    }else if(i===0&&s.inside&&!s.hand&&!s.end&&right&&who.position.z>2.25&&who.position.z<2.85){
     const salute=1-smooth(abs(who.position.x),.29,1.31);
     wrist.lerp(v(-.235,1.396,.296),salute);pitch*=1-salute;curl=hook=0
    }else if(i===0&&s.action==='swap'&&right&&elapsed<1.23){
     wrist.lerp(v(-.32,1.24,.34),1-smooth(elapsed,.5,1.23));pitch=.71
    }else if(s.prep&&i===1){
     wrist.set(.23*d,1.26,.434);pitch=.13
    }else if(s.prep&&i===2){
     wrist.set(.032*d,1.056+(right?.055:0),.369);pitch=1.66;curl=1.29
    }else if(s.prep&&i===4&&right){
     wrist.set(-.169,1.22,.411);pitch=.93
    }else if(own&&right&&!['leave','meet','handshake','board','atGate','pass','end','swap','show','support','hand','touch','winch'].includes(own)){
     wrist.set(-.199,1.012,.456);pitch=1.67
    }else if(i===8&&right&&s.steam&&s.action==='steam'&&elapsed<2.13){
     const g=k.bite,lift=smooth(elapsed,.14,2.04),theta=lift*1.55;
     const contact=g?g.localToWorld(v(0,.092,-.206)):
       v(13.969-.206*sin(theta),1.173+.377*lift,-4.828-.557*lift-.206*cos(theta));
     wrist.copy(local(contact.x,contact.y+.034,contact.z));
     pitch=pi/2;roll=pi/2;curl=hook=-1.37;yaw=theta
    }else if(i>=6){
     wrist.set(d*.14,1.021,.313);pitch=1.9
    }
    pinky.rotation.set(-hook*.75,0,d*hook*.39);fingers.rotation.x=-curl;
    const end=wrist.clone();
    // Keep the cuff behind the palm plane, 13 mm of glass separates the hands.
    if(tapping){end.y-=.042;end.z-=.061}
    else{end.y-=.038*cos(pitch);end.z-=.038*sin(pitch)}
    const elbow=hinge(shoulder,end,pole,.319);
    elbowCap.position.copy(elbow);upper(shoulder,elbow);fore(elbow,end);
    hand.position.copy(wrist);hand.rotation.set(pitch,yaw,roll,'YXZ');
    wristBase.position.lerpVectors(end,wrist,.51);
    band.position.lerpVectors(elbow,end,.854);
    band.quaternion.setFromUnitVectors(up,v().subVectors(end,elbow).normalize());
    leds.forEach((o,j)=>o.visible=s.charges[i]>j&&s.started&&!s.won&&!s.closed)
   })
  }
  listeners.push((s,t)=>{
   if(s.hidePeople){who.visible=false;return}
   const elapsed=s.actionTime||0,moving=s.moving===i;
   let own=false;
   if(i<6){
    who.visible=(s.started||s.figures)&&i!==s.hideActor;if(!who.visible)return;
    const [u,w]=s.people[i];who.position.set(u,0,w);who.rotation.y=s.yaw[i];
    if(!moving&&s.action&&s.pose===i&&elapsed<1.73)own=s.action
   }else{who.visible=s.started||s.figures;if(!who.visible)return}
   const seatPhase=i===5&&s.watching?smooth(s.watch,60,61.2)*(1-smooth(s.watch,168.34,169.88)):0;
   const stabilise=i===0&&s.watching?smooth(s.watch,69,71)*(1-smooth(s.watch,176.9,178)):0;
   const watching=i===4&&s.watching;
   const shake=(i===0||i===5)&&s.greeting!=null&&abs(who.position.x)<.16&&!moving;
   const slip=!moving&&(s.showSlip&&i===5||s.sealBack&&i===0);
   const signing=s.greeting==null&&brush.visible&&i<6&&s.pose===i;
   const carrying=i===1&&crate.position.y>.1;
   const cranking=i===1&&s.action==='winch'&&elapsed<1.93&&!moving;
   const reachChair=own==='chair'&&elapsed<.89;
   const bend=signing?.58:reachChair?.52+.43*smooth(elapsed,.1,.67):cranking?.93:own==='bench'?.88:own==='maps'?.58:own==='take'?.46:own==='redeem'?.39:slip?.1:carrying?.075:i>=6?.129:moving?.08:.016;
   const phase=(s.stride[i]||0)*pi/.58;
   const gait=moving?1:0;
   const bob=moving?-.033*(sin(phase)**2):.004*sin(t*2+i);
   const effort=cranking?.213:own==='bench'?.309:reachChair?.073:0;
   const hipY=mix(.91+bob-effort,.535,seatPhase),lean=cranking?.065:reachChair?.042:0;
   if(slip)who.rotation.y=i===0?-2.53:2.72;
   if(own==='bench')who.rotation.y=-.94+.887*smooth(elapsed,0,1.1);
   if(i===0&&s.watching)who.rotation.y=-1.135+.322*stabilise;
   if(i===5&&s.watching&&s.watch>54){
    // The route marks the seat centre. Stand a half-step in front before
    // lowering onto it, then walk around its west corner on the way up.
    const turn=smooth(s.watch,169.88,171.13);
    const back=smooth(s.watch,54,56.3)*(1-seatPhase);
    who.position.x-=.504*back*sin(turn*pi/2)*(1-smooth(s.watch,178,180));
    who.position.z+=back*(.427+.087*sin(turn*pi))*cos(turn*pi/2);
    who.rotation.y=pi*(1-smooth(s.watch,57.2,59.97))-1.96*turn;
   }
   torsoPivot.position.set(0,hipY,lean);torsoPivot.rotation.x=bend;
   const glance=slip||signing||s.prep||own==='maps'||own==='take';
   head.rotation.y=(shake?0:glance?.065:.071)*sin(t+i)+(i===5&&s.watching?-.33:i===0&&s.watching?-.39:s.prep&&i===0?-.55:0);
   head.rotation.x=-.68*bend+(glance?.27:s.touch?-.045:seatPhase?.093:i>=6?.17:.043);
   if(syllable){
    const q=clamp(((s.clasp||0)-(i===5?.01:.34))/.338);
    syllable.visible=s.touch&&q>0&&q<1;
    syllable.scale.y=.009*sin(pi*q);syllable.scale.x=.019-.006*sin(pi*q);
   }
   const blink=(t+i*1.37)%(3.51+i*.19);eyes.scale.y=1-.93*sin(pi*clamp(blink/.134));
   const pose={gait,phase,hipY,bend,seatPhase,watching,lean,own,elapsed,signing,cranking,carrying,shake,t,slip,reachChair,stabilise};
   for(const fn of limbs)fn(s,pose)
  })
 }
 for(let i=0;i<6;i++)player(i);
 for(let j=0;j<5;j++)player(j+6,j===2?13.969:j*7+.55,j===2?-5.565:-5.94);
 return (s,t)=>{
  const [x,z]=seat(s),[cx,cz]=scaleSeat(s),[bx,bz]=basketPosition(s);
  stool.position.set(x,0,z);counterSeat.position.set(cx,0,cz);
  calendar.visible=s.watch>=67;
  const down=s.loan!==2||hypot(bx-19.24,bz+.55)<.005;
  full.visible=s.loaded&&s.hoist===1&&s.loan===2&&(s.action!=='winch'||s.actionTime>=3.2);
  crate.position.set(bx,down?0:.738,bz);crate.rotation.y=down?0:s.yaw[1];
  const elapsed=s.actionTime||0;
  brush.visible=(s.action==='joint'||s.action==='sign')&&s.pose>=0&&s.moving!==s.pose&&elapsed<1.2;
  if(s.greeting!=null){
   brush.visible=true;
   brush.position.set(.248,1.002,-3.746+.124*smooth(s.greeting,2.39,2.89));
  }else if(brush.visible){
   const n=s.names.length-1,f=smooth(elapsed,0,1.16),theta=f*pi*9;
   brush.position.set(.102+f*.129+.009*sin(theta),.954+.005*max(0,sin(theta*2)), -4.794+((204+87*n)/768-.5)*.424+.009*cos(theta));
  }
  if(s.hidePeople)brush.visible=false;
  crate.visible=down||!s.hidePeople;
  listeners.forEach(fn=>fn(s,t))
 }
}
