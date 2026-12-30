import {height,cast} from './rules.js';
import {seat,scaleSeat,basketPosition,benchCenter,fishSale,tradeClock} from './route.js';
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
 // A split elm seat with worn end grain, a housed skirt and splayed
 // tenons. Keep the seat top at 458 mm and the leg centres unchanged.
 const elm=mat(0x674632),sap=mat(0x977051),umber=mat(0x40291f);
 for(const d of [-1,1]){
  const outline=new T.Shape();
  const corners=[[-.208,-.084],[-.146,-.086],[-.136,-.083],[.198,-.086],[.209,-.078],[.209,.077],[.202,.085],[-.193,.085],[-.209,.078]];
  corners.forEach(([x,z],i)=>i?outline.lineTo(x,z):outline.moveTo(x,z));outline.closePath();
  const board=new T.ExtrudeGeometry(outline,{depth:.036,bevelThickness:.005,bevelSize:.004,bevelSegments:2});
  board.rotateX(-pi/2);
  const uv=board.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.6+.29,uv.getY(i)*1.6+.41+d*.2);
  const plank=new T.Mesh(board,d>0?elm:mat(0x73503a));
  plank.position.set(0,.417,.0906*d);stool.add(plank);
  box(stool,umber,0,.386,.128*d,.317,.053,.018);
  box(stool,elm,.143*d,.382,0,.021,.061,.273);
  box(stool,sap,0,.399,.139*d,.296,.003,.003);
  for(const c of [-1,1]){
   rod(stool,elm,[.172*d,.004,.148*c],[.144*d,.43,.13*c],.025);
   rod(stool,umber,[.172*d,.002,.148*c],[.17*d,.038,.146*c],.0254);
   cyl(stool,umber,.144*d,.4579,.13*c,.012,.012,.001,10);
   box(stool,sap,.144*d,.45845,.13*c,.003,.0005,.018);
   rod(stool,sap,[.164*d,.17,.141*c],[.161*d,.177,.14*c],.0257);
  }
  rod(stool,elm,[.161*d,.19,-.141],[.161*d,.19,.141],.018);
 }
 box(stool,elm,0,.194,0,.345,.04,.023);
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
 const fabric=[0xf6d1c4,0xc74636,0x253f83,0x9a8870,0xf6efce,0x933536,0x545158,0x3b554f,0x53666a,0x6d4b30,0x343a4d,0x3e6259];
 const lining=[0xf7e2d6,0x231f30,0xe5e7a6,0xbcaf91,0xe5d4b8,0xad5547,0x98745a,0xc6b098,0xe6d0a2,0x815735,0x554e42,0x9b8251];
 const signatures=[0xe9a7ff,0xff7d49,0xc54668,0xf4f9ff,0x95dcff,0xffbf3f];
 const shadowMap=new T.MeshBasicMaterial({color:0x150a0c,map:k.halo,transparent:true,opacity:.94,depthWrite:false});
 const common=new T.MeshStandardMaterial({vertexColors:true,roughness:.76});
 const complexion=common.clone();complexion.roughness=.79;
 const grain=k.texture('paper');
 for(const m of [complexion,common]){
  m.userData.personal=true;
  m.roughnessMap=grain.roughnessMap;m.aoMap=grain.aoMap;m.normalMap=grain.normalMap;
  m.normalScale.setScalar(m===complexion?.058:.14)
 }
 // A shallow, wrapped diffuse response from the hemisphere, with a
 // softer terminator at the cheek. Specular still follows the normal.
 complexion.onBeforeCompile=g=>{
  g.fragmentShader=g.fragmentShader.replace('#include <opaque_fragment>',`
   float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   vec3 skinLight=reflectedLight.indirectDiffuse*vec3(.53,.61,.63);
   outgoingLight+=skinLight*(.71+.29*facing);
   #include <opaque_fragment>`)
 };
 // Use the tube's distance coordinate for root-to-tip streaks. The
 // pigment and fibre roughness stay registered as the head moves.
 const locks=common.clone(),strand=new Uint8Array(128*128*4);
 for(let j=0;j<128;j++)for(let l=0;l<128;l++){
  const p=4*(128*j+l),v=j*pi/64,u=l*pi/64;
  const wave=sin(v*11+sin(u))+sin(v*31+.65*sin(2*u))+sin(v*43+cos(3*u));
  const grey=200+16*wave-23*cos(u);
  strand[p]=strand[p+1]=strand[p+2]=min(255,grey);strand[p+3]=255
 }
 const fibres=new T.DataTexture(strand,128,128);
 fibres.wrapS=fibres.wrapT=T.RepeatWrapping;fibres.generateMipmaps=true;
 fibres.minFilter=T.LinearMipmapLinearFilter;fibres.magFilter=T.LinearFilter;
 fibres.anisotropy=4;fibres.needsUpdate=true;
 locks.userData.personal=true;locks.roughness=.88;locks.map=locks.roughnessMap=fibres;
 const weave=mat(0xffffff,.89,0,'cloth').clone();weave.vertexColors=true;
 // The canopy's four pixel checker reads as chainmail on a close sleeve.
 // Keep the diffuse threads and soften specular variations over the yarn.
 weave.userData.personal=true;weave.bumpMap=null;weave.normalScale.setScalar(.21);
 // A garment has a finer, quieter weave than the awnings outside.
 const plain=weave.map.image,threads=plain.data.slice();
 for(let i=0;i<threads.length;i+=4)for(let j=0;j<3;j++)threads[i+j]=177+threads[i+j]*.222;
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
   g.setAttribute('color',new T.Float32BufferAttribute(col,3));if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,j)=>j));
   a.push(g);o.removeFromParent()
  }
  if(!a.length)return;
  const result=new T.Mesh(mergeGeometries(a),cloth?weave:common);
  node.add(result);return result
 }
 // Preserve grain and roughness through batching. A small contact
 // shadow stays attached to each foot when the calendar is wedged in.
 const seatFinish=mat(0xffffff,.65,0,'wood').clone();seatFinish.vertexColors=true;
 merge(stool).material=seatFinish;merge(full);merge(crate).material=seatFinish;
 for(const x of [-.172,.172])for(const z of [-.148,.148]){
  const shadow=new T.Mesh(new T.PlaneGeometry(.23,.2),shadowMap);
  shadow.rotation.x=-pi/2;shadow.position.set(x,.004,z);stool.add(shadow)
 }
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
 // Procedural jacquard, printed dots, checks and horizontal bands. The cloth
 // UVs follow the stand-in, so the design stays put when they lean and turn.
 function print(fn){
  const m=weave.clone(),n=256,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const c=fn(x/n,y/n),p=(y*n+x)*4,l=threads[4*(y*plain.width+x)]/224;
   data[p]=min(255,l*(c>>16));data[p+1]=min(255,l*((c>>8)&255));data[p+2]=min(255,l*(c&255));data[p+3]=255
  }
  const map=new T.DataTexture(data,n,n);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  m.map=map;return m
 }
 // One rig serves three customers. Only the dye changes on the animated
 // garment meshes. The hats and neckwear have separate silhouettes.
 const dyes=[0x864334,0x354d70,0x416557].map(color=>{
  const m=weave.clone();m.color.setHex(color);return m
 });
 const dots=print((u,v)=>{
  const x=(u*13+(Math.floor(v*12)%2)*.5)%1-.5,y=v*12%1-.5;
  return x*x+y*y<.063?0xf9f7e2:0xa9c675
 });
 const plaid=(base,band,thread)=>print((u,v)=>{
  const x=u*6%1,y=v*12%1;
  return x<.036||y<.038||abs(y-.49)<.009?thread:
    x>.62&&x<.89||y>.16&&y<.4?band:base
 });
 const blueCheck=plaid(0x442f46,0x902f43,0x92b3d9),brownCheck=plaid(0x3a2924,0x685348,0xbbab8d);
 const stripes=print((u,v)=>v*8%1<.414?0x75ac71:0xf2e9b5);
 const ivory=mat(0xf2e8d5),white=mat(0xffffff),slate=mat(0x202631);
 const listeners=[];k.eyes=[];
 // Elliptical sections with a shaped hem, shoulder line and neck. UVs tied to
 // the cloth survive the change between the two renderers.
 function sections(parent,m,rows,fold=0,segments=20){
  const p=[],uv=[],ix=[],shade=[];
  for(let j=0;j<rows.length;j++){
   const [y,a,b,z=0,base=1]=rows[j];
   for(let l=0;l<=segments;l++){
    const angle=2*pi*l/segments,crease=sin(6*angle+j*.28)+.39*sin(4*angle-j*.64);
    const gather=sin(3*angle+j*.19)+.61*sin(8*angle-j*.51);
    const wrinkle=fold*(crease+.49*gather);
    const tilt=fold*(.85*sin(3*angle+j*.1)+.6*cos(2*angle-j*.18));
    p.push((a+wrinkle)*sin(angle),y+tilt,z+(b+wrinkle)*cos(angle));uv.push(l/segments,y);
    const light=base*(1+(crease+.52*gather)*min(.14,22*fold));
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
  // Identical normals across the duplicated front UV boundary.
  const n=geom.attributes.normal;
  for(let j=0;j<rows.length;j++){
   const a=j*(segments+1),b=a+segments;
   const normal=v().fromBufferAttribute(n,a).add(v().fromBufferAttribute(n,b)).normalize();
   n.setXYZ(a,normal.x,normal.y,normal.z);n.setXYZ(b,normal.x,normal.y,normal.z)
  }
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
  const who=active(group(root,x,0,z));who.name=cast[i]||['船工','旧饭桌摊主','卖梦婆婆','秤铺掌柜','当铺掌柜','买鱼客'][i-6];
  const size=(height[i]||[1.68,1.7,1.66,1.78,1.73,1.71][i-6])/1.76,body=group(who);
  body.scale.setScalar(size);
  const skin=mat([0xc49889,0x926550,0xbc9181,0xab806f,0xc59988,0xbd8064][i]||(i===10?0xa77d6a:0xa77f70));
  const hair=mat(i===5?0x2b201e:i===1?0x522525:i===8?0x817b73:i===0?0x291c1e:0x211b1e);
  const edge=mat(i===5?0x46302a:i===1?0x703c30:i===8?0xb8afa2:i===0?0x392826:0x332927);
  const jacket=i===11?white:mat(fabric[i]),trim=mat(lining[i]),pants=mat([0xe2b297,0xc4b8a7,0xcab1a5,0x68605c,0xa6babd,0x20273c][i]||0x252533);
  const metal=i===3||i===4?silver:gold,torsoPivot=group(body),torso=group(torsoPivot,0,-.88,0);
  const trimB=mat(i===0?0xd9988b:i===5?0x5f2327:i===4?0x528862:i===3?0x655647:i===2?0x932932:0x161827);
  let drape;
  const long=i>=6,young=i===0||i===2,hem=long?.664:young?.926:.871;
  
  const width=young?.867:i===4?.954:i===1?1.056:1;
  const bodyShape=[
   [hem,.204,.131,0,.62],[hem+.012,.212,.133,0,.92],[hem+.023,.213,.129,0,.96],
   ...(long?[[.76,.213,.124,-.003,.87],[.825,.2,.127,0,.82]]:[]),
   [.961,.198,.125,.002,.86],[.977,.195,.121,0,.69],
   [.994,.2,.128,.003,.92],[1.022,.191,.124,0,.97],[1.047,.186,.116,0,.72],
   [1.069,.184,.119,0,.81],[1.102,.179,.114,0,.89],
   [1.16,.179,.119,0,.91],[1.21,.178,.123,.003,.98],[1.263,.183,.12,.007],
   [1.313,.191,.115,.006,.94],[1.35,.207,.104,.002,.92],
   [1.374,.212,.096,0,.89],[1.387,.202,.091,-.001,.87],[1.403,.185,.081,-.003,.91],
   [1.421,.149,.076,-.004,.83],[1.438,.092,.064,0,.71],[1.443,.035,.04,0,.5]
  ].map(([h,w,l,z,t])=>[h,w*width-(i===0?.031*Math.exp(-((h-1.02)**2)/.013):0),l,z,t]);
  const shell=sections(torso,jacket,bodyShape,.0045,32);
  const patterned=(mesh,cloth)=>{
   mesh.removeFromParent();
   const holder=group(torso);holder.add(mesh);mesh.material=cloth
  };
  if(i===4)patterned(shell,stripes);
  const neck=group(torso);
  sections(neck,skin,[[1.41,.085,.071,0,.53],[1.438,.063,.062,0,.77],[1.458,.054,.054,0,.88],[1.484,.049,.054,-.004,.79],[1.534,.056,.061,-.007,.5]]);merge(neck);
  if(i===0||i===2){
   const skirt=group(body);skirt.name='裙褶';
   const lower=i===0?.644:.637;
   let rows=i===0?[
    [lower,.226,.167,.017,.69],[lower+.008,.227,.168,.017,.96],[lower+.024,.225,.166,.014],
    [.714,.22,.16,.009],[.789,.213,.155,.005],[.876,.207,.15],[.923,.199,.145],[.949,.193,.142],
    [.979,.175,.135],[1.002,.16,.131],[1.012,.157,.131,0,.58],[1.016,.155,.129]
   ]:[
    [lower,.252,.173,0,.85],[.657,.253,.173],[.677,.25,.169],[.719,.234,.165],[.729,.212,.146,0,.6],
    [.742,.235,.161,0,.87],[.761,.227,.16],[.809,.222,.151],[.82,.211,.14,0,.69],
    [.867,.204,.14],[.912,.198,.137],[.954,.184,.134],[.973,.182,.134]
   ];
   const cloth=sections(skirt,i===0?dots:blueCheck,rows,.004,80);
   if(i===2){
    const pos=cloth.geometry.attributes.position;
    for(let j=0;j<pos.count;j++){
     const a=j%81/80*pi*2,q=1+.072*sin(20*a)*(1-smooth(pos.getY(j),.755,.961));
     pos.setXYZ(j,pos.getX(j)*q,pos.getY(j),pos.getZ(j)*q)
    }
    cloth.geometry.computeVertexNormals()
   }
   drape=skirt;
   if(i===0){
    sections(torso,trim,[[1.372,.114,.104,.006],[1.382,.116,.101,.006],[1.425,.101,.091,.007],[1.437,.069,.079,.003],[1.434,.054,.059,0,.8]],.001);
    for(const d of [-1,1]){
     sweep(torso,ivory,[[.079*d,1.428,.049],[.103*d,1.401,.069],[.065*d,1.374,.087],[0,1.37,.092]],.005);
     sweep(torso,trim,[[.088*d,1.366,.091],[.108*d,1.302,.112],[.091*d,1.199,.11],[.054*d,1.058,.114]],.0044);
     sweep(torso,trim,[[.053*d,1.419,-.071],[.112*d,1.36,-.094],[.1*d,1.204,-.103],[.06*d,1.006,-.109]],.003)
    }
    for(let j=0;j<6;j++)ball(torso,ivory,0,1.322-j*.055,.132,.006,.006,.004,6)
   }else{
    sections(torso,trim,[[1.39,.106,.096,.011],[1.413,.094,.092,.009],[1.446,.064,.072,.003],[1.446,.052,.053,0,.77]],.001);
    for(let j=0;j<3;j++){
     const x=[.072,-.036,-.086][j],y=[1.321,1.236,1.108][j],z=.13-.003*j;
     ring(torso,j===1?ivory:trimB,x,y,z,.031,.004,14);
     for(let a=0;a<8;a++)box(torso,j===1?trim:metal,x+.03*sin(a*pi/4),y+.03*cos(a*pi/4),z,.01,.016,.005).rotation.z=-a*pi/4;
     ball(torso,trimB,x,y,z,.009,.009,.005,7)
    }
    for(const x of [-.123,.087])for(let j=0;j<3;j++)ball(torso,ivory,x,1.245-j*.067,.099,.007,.007,.004,6)
   }
  }else if(i===3){
   // Undershirt, ribbed vest, and the soft fabric visible beneath each armhole.
   sections(torso,ivory,[[.808,.2,.131,.003,.71],[.822,.214,.14,.005],[.85,.211,.137,.003],[.892,.195,.122,.002]],.005);
   sections(torso,ivory,[[1.381,.115,.099,.01],[1.423,.096,.092,.007],[1.442,.063,.072,.003]],.001);
   for(const d of [-1,1]){
    sweep(torso,trim,[[d*.085,1.435,.054],[d*.07,1.398,.09],[d*.039,1.347,.113],[0,1.306,.129]],.016,.006);
    sweep(torso,trimB,[[d*.136,1.412,.041],[d*.176,1.369,.057],[d*.172,1.29,.055],[d*.175,1.183,.022]],.0075,.005)
   }
   sections(torso,trim,[[.87,.213,.132],[.879,.22,.137],[.913,.21,.133]],.002)
  }else if(i===1||i===4||i===5){
   const hood=i===4||i===5,base=i===1?slate:ivory;
   if(i===4)sections(torso,ivory,[[.802,.191,.128],[.823,.215,.135],[.856,.213,.138],[.903,.199,.124]],.005);
   sections(torso,base,[[1.342,.069,.12,.012],[1.391,.1,.101,.011],[1.417,.096,.092,.008],[1.44,.063,.079,.005],[1.434,.052,.052,0,.71]],.001);
   if(hood){
    sections(torso,trimB,[[1.111,.011,.01,-.124,.42],[1.19,.102,.028,-.12,.59],[1.259,.142,.054,-.119,.68],[1.369,.149,.075,-.088],[1.432,.114,.058,-.078,.82],[1.45,.053,.03,-.058,.62]],.004);
    const hoodMesh=sections(torso,jacket,[[1.13,.019,.013,-.132],[1.164,.061,.025,-.13],[1.229,.126,.045,-.134],[1.293,.149,.06,-.124,.81],[1.338,.158,.059,-.113,.65],[1.37,.165,.068,-.102],[1.41,.143,.08,-.089,.93],[1.455,.111,.074,-.078,.71],[1.463,.092,.061,-.072,.52]],.006);
    if(i===4)patterned(hoodMesh,stripes);
    // The folded return of the hood meets the back of the collar.
    sections(torso,trimB,[[1.436,.085,.069,-.075,.72],[1.45,.103,.065,-.074,.77],[1.465,.101,.069,-.073,.85],[1.461,.067,.046,-.066,.51],[1.44,.012,.01,-.061,.32]],.0012,24);
    for(const a of [-1,1])sweep(torso,jacket,[[a*.036,1.44,-.12],[a*.098,1.407,-.148],[a*.111,1.335,-.151],[a*.049,1.255,-.171],[.005*a,1.18,-.161]],.004,.004);
    if(i===5){
     const p=hoodMesh.geometry.attributes.position;
     for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      const weight=1-smooth(y,1.22,1.46);
      p.setXYZ(j,x+.017*weight,y+.012*sin(19*x)*weight,z+.012*weight*sin(46*x+15*y));
     }
     hoodMesh.geometry.computeVertexNormals();
    }
   }
   for(const d of [-1,1]){
    sweep(torso,trimB,[[d*.08,1.452,-.028],[d*.119,1.424,-.1],[d*.136,1.361,-.153],[d*.081,1.319,-.176],[0,1.334,-.19]],.011);
    const parts=[[d*.086,1.446,-.039],[d*.104,1.446,.042],[d*.074,1.39,.094],[d*.044,1.315,.122],[d*.006,1.254,.133]];
    sweep(torso,jacket,parts,.036,.019);sweep(torso,trimB,parts.map(([x,y,z])=>[x,y,z+.014]),.005);
    if(hood){
     rod(torso,trim,[d*.067,1.38,.116],[d*.047,1.205+.017*d,.136],.0035);
     ball(torso,metal,d*.047,1.203+.017*d,.136,.004,.009,.004,6)
    }
    sweep(torso,trimB,[[d*.079,1.073,.121],[d*.089,1.007,.12],[d*.142,.938,.099]],.005);
    sweep(torso,trim,[[d*.085,1.071,.123],[d*.098,1.01,.121],[d*.148,.941,.102]],.002);
   }
   if(i===4){
    const tie=mat(0x7a3533);
    ball(torso,tie,0,1.396,.105,.022,.027,.019,9);
    sweep(torso,tie,[[0,1.388,.104],[.003,1.336,.122],[0,1.26,.131]],.018,.007)
   }
   sweep(torso,trimB,[[0,1.263,.131],[0,1.202,.13],[0,1.141,.12],[0,1.004,.132],[0,.882,.139]],.006);
   sweep(torso,metal,[[0,1.263,.136],[0,1.202,.136],[0,1.141,.127],[0,1.004,.138],[0,.882,.144]],.0028);
   box(torso,metal,0,1.241,.14,.011,.034,.005)
  }else{
   sections(torso,trimB,[[hem,.21,.128,0,.68],[hem+.007,.217,.132],[hem+.019,.216,.132]],.003);
   sections(torso,trimB,[[.957,.202,.129,0,.63],[.963,.206,.135],[.988,.205,.134],[.995,.205,.131,0,.7]],.002);
   sections(torso,trim,[[1.39,.105,.096],[1.425,.102,.089],[1.445,.087,.078],[1.451,.079,.069],[1.448,.071,.063,0,.86],[1.43,.054,.049,0,.51]],.003,20);
   for(const d of [-1,1])sweep(torso,trim,[[d*.082,1.438,.054],[d*.067,1.39,.093],[d*.048,1.345,.109],[d*.006,1.302,.13]],.013,.006);
   for(let j=0;j<4;j++)rod(torso,trim,[-.051,1.27-j*.067,.123],[.051,1.27-j*.067,.123],.005);
   sections(torso,trim,[[.727,.224,.137],[.749,.219,.139]],.003)
  }
  const coat=merge(torso,true),dyed=[coat],costumes=[];
  let wearing=-1;
  // Facial planes are a continuous surface from jaw to temples. Socket,
  // bridge, cheeks, philtrum and chin are shaped in the same vertex grid.
  const head=group(torso,0,1.608,.009);
  head.scale.set(young?.77:.785,.893,.93);
  const lip=mat(young?0xb1655f:0x965d53),line=mat(0x522e2b);
  const profile=[
   [-.131,.005,.005,.048],[-.127,.028,.03,.036],[-.119,.044,.06,.013],
   [-.108,.057,.072,.006],[-.094,young?.067:.071,.081,.002],
   [-.082,young?.076:.079,.088,0],[-.073,young?.082:.084,.092,-.001],[-.065,.088,.094,-.001],
   [-.053,.094,.097,-.001],[-.043,.098,.099,-.001],[-.036,.1,.1,-.001],
   [-.025,.103,.102,-.001],[-.015,.105,.103,-.001],[-.007,.105,.103,-.001],
   [.003,.106,.104,-.001],[.013,.106,.105,-.001],[.024,.105,.104,-.001],
   [.041,.104,.103,-.001],[.064,.1,.098,-.002],[.09,.092,.088,-.006],
   [.111,.077,.071,-.009],[.133,.053,.055,-.015],[.141,.005,.005,-.019]
  ];
  // Sample the same jaw profile more densely around the eyelids and
  // underside of the nose. Extra rows are reserved for the speaking cast.
  const faceRows=[];
  for(let r=0;r<profile.length;r++){
   const b=profile[r],a=profile[r-1];
   if(a&&(i<6||i===10)&&b[0]<.066)faceRows.push(a.map((q,k)=>(q+b[k])*.5));
   faceRows.push(b)
  }
  const res=i<6||i===10?76:44;
  sections(head,skin,faceRows,0,res);
  const face=head.children[0].geometry,pts=face.attributes.position,tones=[];
  const bell=(u,r)=>Math.exp(-(u*u)/(r*r));
  for(let j=0;j<pts.count;j++){
   const [y,w,depth,z0]=faceRows[Math.floor(j/(res+1))],u=((j%(res+1))/res-.5)*2;
   const theta=pi*(.31*u+.69*u**3),front=max(cos(theta),0);
   const jawline=bell(y+.095,.039);
   const x=sin(theta)*w*(1+jawline*([-.023,.091,-.042,-.011,.029,.047][i]||0)),X=abs(x);
   const socket=bell(X-.041,.024)*bell(y+.005,.016);
   const cheek=bell(X-.058,.031)*bell(y+.035,.025);
   const brow=bell(X-.042,.035)*bell(y-.017,.012);
   const wing=bell(X-.013,.008)*bell(y+.041,.007);
   const nostril=bell(X-.01,.006)*bell(y+.046,.004);
   const fold=bell(X-.021+.57*(y+.046),.004)*bell(y+.055,.013);
   const bridge=(young?.011:.014)*bell(y+.016,.042)+(young?.012:.015)*bell(y+.034,.011);
   const nose=bridge*bell(x,.013)+.009*wing-.003*nostril;
   const dip=bell(x,.004)*bell(y+.057,.008);
   const cushion=bell(x,.039)*(.0045*bell(y+.068,.018)+.006*bell(y+.111,.017));
   const hollow=bell(X-.07,.022)*bell(y+.072,.021);
   const mature=i===8||i===10;
   const smileLine=bell(X-.019+.65*(y+.046),.004)*bell(y+.06,.018);
   const surface=cushion+nose+.005*cheek-.0056*socket+.0036*brow-.0016*dip-.002*hollow-.0011*fold
    -(mature?.0016:.00045)*bell(y+.02-5*(X-.04)**2,.0028)*bell(X-.041,.019)-(mature?.002:.0006)*smileLine;
   pts.setXYZ(j,x,y,z0+depth*cos(theta)+front*surface);
   // Soft occlusion under bangs, vermilion border, orbital crease and jaw.
   // Warmer cheeks and ears, cooler lower face. No portrait texture.
   const fringe=bell(y-(i===5||i===2?.033:.063),.032);
   const under=bell(y+.048,.005)*bell(x,.023);
   const rim=bell(y+.018,.006)*bell(X-.039,.018);
   const chin=bell(y+.082,.005)*bell(x,.023);
   const tint=.49+.574*front-.29*socket-.52*nostril-.26*under-.156*rim-.122*fold
    -.27*fringe-.176*bell(X-.016,.006)*bell(y+.026,.016)+.119*bell(x,.008)*bell(y+.026,.023)
    -.134*hollow-.148*chin-.096*dip-.08*jawline+.025*brow
    -(mature?.12:.034)*smileLine-(mature?.147:.102)*bell(y+.02-5*(X-.04)**2,.003)*bell(X-.041,.019);
   const warmth=(young?.163:i===10?.087:.109)*cheek+.125*bell(X,.02)*bell(y+.036,.013)+.095*wing;
   const beard=young?0:bell(y+.09,.031)*(i>=6?.19:.106);
   const tone=max(.112,tint+.009*sin(447*x+139*y)*sin(183*y));
   tones.push(max(.06,tone+.073*cheek-beard),max(.055,tone-warmth-.62*beard),max(.05,tone-.78*warmth-.24*beard))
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
  // Anchor fine contours to the sampled cheek and brow surface. A tube with
  // an independent depth left stray lines hanging in front of the cheeks.
  function faceZ(x,y){
   let r=1;
   while(r<faceRows.length-1&&faceRows[r][0]<y)r++;
   const f=clamp((y-faceRows[r-1][0])/(faceRows[r][0]-faceRows[r-1][0]));
   const sample=row=>{
    let j=row*(res+1)+res/2;
    while(pts.getX(j+1)<abs(x)&&j<(row+1)*(res+1)-2)j++;
    return mix(pts.getZ(j),pts.getZ(j+1),clamp((abs(x)-pts.getX(j))/max(.00001,pts.getX(j+1)-pts.getX(j))))
   };
   return mix(sample(r-1),sample(r),f)
  }
  function patch(parent,m,w,h,build,reverse=false){
   const P=[],C=[],U=[],I=[];
   for(let j=0;j<=h;j++)for(let n=0;n<=w;n++){
    const u=n/w,v=j/h,k=j*(w+1)+n;
    const [x,y,z,r=1,g=r,b=r]=build(u,v);
    P.push(x,y,z);U.push(u,v);C.push(r,g,b);
    if(n&&j){
     const a=k-w-2,b=k-w-1;
     if(reverse)I.push(a,k,b,a,k-1,k);else I.push(a,b,k,a,k,k-1)
    }
   }
   const g=new T.BufferGeometry();
   for(const [name,data,size] of [['position',P,3],['color',C,3],['uv',U,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
   g.setIndex(I);g.computeVertexNormals();parent.add(new T.Mesh(g,m))
  }
  const mouth=group(head,0,-.068,.096),jaw=group(mouth),eyeMovers=[];
  const eyes=group(head,0,-.007,0),iris=mat(0x644539),lash=mat(0x26191b);
  const blush=mat(young?0xb76e62:0x995a49),crease=mat(young?0x774136:0x6c392d);
  // Shape a shallow almond over the inset socket. The iris moves on its own
  // but the sclera, lashes and eyelid fold close about the same pivot.
  function sclera(eye,side){
   const pos=[],uv=[],indices=[],color=[];
   for(let r=0;r<5;r++)for(let n=0;n<=12;n++){
    const x=n/6-1,y=r/2-1,t=(1-x*x)**.78;
    const h=(y>0?.0053:.0042)*t*y*(i===10?.85:1)+.00035*t*(.5-x*side);
    pos.push(.0182*x,h,.0013+.0045*t*(1-.46*y*y));
    uv.push(n/12,r/4);
    const light=.72-.35*max(0,y)-.3*x*x;
    color.push(light+.128*max(0,-x*side),light,light);
    const k=13*r+n;
    if(n&&r)indices.push(k-14,k-13,k,k-14,k,k-1)
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('color',new T.Float32BufferAttribute(color,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(indices);g.computeVertexNormals();
   eye.add(new T.Mesh(g,mat(i===10?0xb7a18f:0xcac0ae)))
  }
  for(const a of [-1,1]){
   ball(head,skin,.101*a,-.019,-.008,.014,.031,.016).rotation.z=-a*.18;
   ball(head,blush,.11*a,-.018,-.004,.006,.02,.012,10);
   ball(head,crease,.114*a,-.019,-.002,.003,.011,.007,9);
   sweep(head,skin,[[a*.11,-.036,-.003],[a*.115,-.025,-.017],[a*.115,-.005,-.02],
    [a*.112,.008,-.008],[a*.108,.002,.005],[a*.106,-.012,.007]],.0043,.004,11);
   sweep(head,skin,[[a*.115,-.03,.004],[a*.116,-.018,-.009],[a*.115,-.006,-.006]],.0029);
   if(young)ball(head,metal,.106*a,-.05,.002,.004,.008,.004,8);
   const eye=group(eyes,.040*a,0,.092);
   eye.rotation.y=.36*a;eye.rotation.z=(i===10?.025:.067)*a;
   sclera(eye,a);
   const pupil=group(eye);eyeMovers.push(pupil);
   // A flattened iris tucked under the upper lid. The dark limbus,
   // amber lower arc and pupil share one mesh instead of layered spheres.
   patch(pupil,iris,16,5,(u,v)=>{
    const a0=2*pi*u,r=[.0001,.47,.56,.74,.89,1][Math.round(v*5)];
    const y=sin(a0),x=cos(a0),shade=(.71-.42*y)*(.91+.12*sin(11*a0))*[.17,.17,.73,1,.61,.22][Math.round(v*5)];
    return [-.00124*a+x*r*.0068,.00055+y*r*.0046,.0071-.0015*r*r,shade,shade,shade+.059]
   },true);
   ball(pupil,mat(0xf0d9be),-.0026,.00176,.00694,.00088,.00082,.00052,6);
   merge(pupil);
   // Conforming lid margins conceal the ends of the iris on a blink.
   patch(eye,skin,14,3,(u,v)=>{
    const x=2*u-1,t=(1-x*x)**.78,h=.0055*t*(i===10?.85:1)+.00065*t*(.5-x*a);
    const f=.57+.37*sin(v*pi);
    return [.0182*x,h+(.00025+.0046*t)*v,.0014+.0042*t-.003*v+.001*sin(pi*v),f,f*.93,f*.91]
   });
   patch(eye,lash,14,2,(u,v)=>{
    const x=2*u-1,q=(1-x*x)**.78,w=(young?.00225:.00168)*q;
    return [.0188*x,.00527*q*(i===10?.85:1)+w*(v-.43)+.0004*(.5-x*a)*q,
      .00156+.0051*q+.00033*sin(pi*v),1.33+.39*x*x]
   });
   sweep(eye,crease,[[-a*.015,.0055,.002],[-a*.006,.0098,.004],[a*.006,.009,.0039],[a*.017,.004,.001]],.00055,.0005,8);
   sweep(eye,blush,[[-a*.017,-.0003,.0018],[0,-.0043,.0055],[a*.018,-.0004,.0017]],.0009,.0009,9);
   const browMat=mat(i===8?0x776359:i===1?0x532d24:young?0x583733:0x392624);
   patch(head,browMat,18,3,(u,v)=>{
    const x=.0165+.056*u,curve=sin(pi*u),arch=young?.006:.004;
    const y=.016+arch*curve+.0013*u-.003*smooth(u,.68,1)+
      (.0005+(young?.0056:.0078)*curve**.54*(1.37-.83*u))*(v-.55)+.0004*sin(44*u+a*i);
    const tone=.94+.81*(1-curve)+.145*cos(34*u+v*2)+.33*v;
    return [a*x,y,faceZ(x,y)+.00063+.0007*sin(pi*v),tone,tone,tone];
   },a<0);
   patch(head,line,8,2,(u,v)=>{
    const x=.0065+.0073*u,y=-.0447+.0018*(u-.5)+.00215*(v-.5)*sin(pi*u);
    return [x*a,y,faceZ(x,y)+.00063,.93+.5*(1-sin(pi*u))]
   },a<0);
   if(i===4){
    ring(head,silver,a*.044,-.007,.116,.032,.0023,18);
    rod(head,silver,[a*.077,0,.116],[a*.108,.013,-.007],.0024)
   }
   if(i===3){
    ball(head,dark,a*.115,-.006,-.007,.036,.054,.05);
    ring(head,silver,a*.146,-.006,-.007,.026,.003,14).rotation.y=pi/2;
    rod(head,trim,[a*.119,.022,-.002],[a*.067,.13,-.017],.012)
   }
  }
  // Two shaped lip surfaces share a closed seam, following the jaw profile
  // out to the commissures. Only the lower surface moves on vowels.
  const smile=i===0||i===5?.0019:.0006;
  function lipEdge(x){return .00022-.00093*bell(x,.24)+smile*x*x}
  for(const upper of [false,true]){
   patch(upper?mouth:jaw,lip,22,5,(u,v)=>{
    const t=2*u-1,x=t*(young?.025:.027),b=abs(t),q=1-b*b;
    const h=upper?.0059+.0017*bell(b-.28,.17)-.0013*bell(b,.15):.0074;
    const y=lipEdge(t)+(upper?v:v-1)*h*q;
    const k=upper?v:1-v;
    const z=faceZ(x,y-.068)-.096+.0004+q*(.003*(1-k)+(upper?.0013:.0021)*sin(pi*k));
    const tone=(upper?.72:.92)+.2*sin(pi*k)+.04*cos(55*t)+.24*k*k;
    return [x,y,z,tone,tone,tone];
   })
  }
  patch(mouth,line,20,1,(u,v)=>{
   const t=2*u-1,x=t*(young?.025:.027),y=lipEdge(t)+(.00021+.00095*(1-t*t))*(v-.5);
   return [x,y,faceZ(x,y-.068)-.096+.00073+.00345*(1-t*t),1]
  });
  merge(mouth);merge(jaw);
  if(i===4)rod(head,silver,[-.012,.001,.116],[.012,.001,.116],.0026);
  const scalp=group(head);
  // The edge descends near the temples and breaks at each part.
  // Keep roots registered to the skull as it turns or nods.
  function hairline(x){
   const part=i===0?.002:i===1?.024:i===4?-.034:-.016;
   const base=i===0?.063:i===3?.058:i===1?.048:i===10?.064:.059;
   return base-.027*(x/.085)**2-.012*bell(x-part,.018)
     +.0018*sin(217*x+2*i)+.0024*sin(104*x+i)
  }
  function cap(parent,rows,fold,steps){
   const mesh=sections(parent,hair,rows,fold,steps);
   const uv=mesh.geometry.attributes.uv;
   if(parent===scalp&&i!==5&&i!==2){
    const attr=mesh.geometry.attributes.position;
    for(let n=0;n<attr.count;n++){
     const x=attr.getX(n),y=attr.getY(n),z=attr.getZ(n);
     const weight=smooth(z,.003,.048);
     if(!weight||y<.021||y>.11)continue;
     const contour=hairline(x);
     const next=mix(y,y<.05?contour-.018:y<.085?contour+.01:y,weight);
     const lift=y<.05?0:y>.085?.005:i===0?.032:.011;
     attr.setXYZ(n,x,next,z+lift*weight)
    }
    mesh.geometry.computeVertexNormals();
   }
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getY(j)*2,uv.getX(j)*6)
  }
  // Sculpted occiput and crown, with side swept hair growing from one part.
  cap(scalp,[[-.115,.022,.015,-.081],[-.094,.084,.051,-.067],[-.053,.102,.066,-.067],[-.012,.111,.089,-.048],[.038,.115,.112,-.032],[.069,.114,i===0?.101:.124,-.015],[.098,.102,.108,-.014],[.128,.081,.081,-.012],[.151,.044,.05,-.011],[.159,.002,.002,-.011]],.0025,26);
  // The nape breaks into tapered clumps. Expose the ear, feather the
  // hairline and leave room above the collar when the head pitches down.
  for(let j=-12;j<=12;j++){
   const a=j*.142,s=sin(a),c=cos(a),w=.108*s;
   const tip=i===5?-.113+.063*s*s+.015*sin(4*j+i)+.009*sin(1.7*j):-.119+.076*s*s+.009*sin(4*j+i);
   const path=[[.021,.15,-.009],[.082*s,.131,-.011-.087*c],[w,.088,-.014-.116*c],
    [.115*s,.028,-.042-.111*c],[.107*s,-.042,-.061-.079*c],
    [.089*s+.008*sin(2*j),tip,-.059-.058*c-.015*sin(j)]];
   if(i===5||i===10){
    const drift=.009*sin(j*1.57+i);
    path[4][0]+=drift;path[5][0]+=drift*1.8;
    path[5][2]-=.008*c+.008*sin(j*2.1);
    const strand=path.map(([x,y,z],n)=>[x+.005*s+drift*n*.18,y-.004*n,z-.009*c]);
    sweep(scalp,i===10&&abs(j)>7?mat(0x75635a):edge,strand,.0039,.0031,14);
    const wisps=strand.map(([x,y,z],n)=>[x+.004*sin(j+n),y+.01*sin(j),z-.002*cos(n)]);
    sweep(scalp,hair,wisps,.0024,.0018,12);
   }
   sweep(scalp,j%6===1?edge:hair,path,i===5?.014:.017,i===5?.012:.015,i===5?14:9);
   if(i===5||i===0||i===11){
    sweep(scalp,j%3?edge:hair,path.map(([x,y,z])=>[x+.009*s,y-.004,z-.011*c]),.0028,.0021,8)
   }
  }
  const part=young?.004:i===5?-.042:i===4?-.034:i===1?.018:-.021;
  if(i!==5&&i!==2){
   // Blend the hairline into the larger locks. Stray ends seldom project
   // more than a few millimetres in front of the forehead.
   for(let l=-10;l<=10;l++){
    const x=l*.0072,side=x>=part?1:-1,tip=hairline(x)-.002-.004*sin(i+2.43*l);
    const mid=x-.008*side,root=x-.014*side;
    sweep(scalp,l%5===2?edge:hair,[[root,.1,.091-.028*(root/.071)**2],
      [mid,tip+.023,faceZ(mid,tip+.023)+.002],
      [x,tip+.008,faceZ(x,tip+.008)+.0016],
      [x+.003*side,tip,faceZ(x+.003*side,tip)+.00035]],.0043,.0025,4);
   }
  }
  for(const side of [-1,1]){
   for(let j=0;j<9;j++){
    const t=j/8,vary=.008*sin(i+2.41*j)+.004*cos(j*.72+side+i),mid=side*(.028+.061*t);
    const fall=i===1?.024:i===4?.011:i>=6?.013:i===5?.013:0;
    const end=side*(.03+.075*t+.008*sin(j+side+i))+(i===4?-.013:i===1?.009:0),tip=(young?.037:i===3?.011:i===4?.016:.028)+fall+vary-(t>.78?.062:0);
    const front=.111-.061*t*t;
    const points=i===0?
     [[part,.142,-.019+.054*t],[part+.024*side,.135,.084-.034*t],
      [side*(.052+.035*t),.091,.095-.038*t],[side*(.085+.022*t),.044+vary,.077-.052*t],
      [side*(.091+.019*t),-.062+.016*t+vary,.047-.013*t]]:
     [[part,.143-.013*t,-.023+.057*t],[part+mid*.54,.137-.025*t,.071],[mid,.097-.023*t,front],[end,tip,max(front-.005,(abs(end)<.088?faceZ(end,tip)+.003:.012))]];
    sweep(scalp,j%5===1?edge:hair,points,.018-.005*t,.012,10);
    if(i<6)sweep(scalp,j%2?edge:hair,points.map(([x,y,z],k)=>[x+side*(.004+.001*k*sin(j+k)),y+.004-.00065*k*k,z+.005]),.0018,.0013,7)
   }
   if(young)sweep(scalp,hair,[[.066*side,.107,.063],[.103*side,.034,.037],[.099*side,-.056,.049],[.09*side,-.117,.061]],.015,.015,9)
  }
  if(i===3||i===8){
   for(let j=0;j<8;j++){
    const a=2*pi*j/8;
    sweep(scalp,j===2||j===6?edge:hair,[[.038*sin(a),.071,-.116],[.053*sin(a),-.024,-.145+.035*cos(a)],[.021*sin(a),-.09,-.148+.023*cos(a)],[.043*sin(a)-.007,i===0?-.185:-.137,-.171+.039*cos(a)],[.022*sin(a)+.012,i===0?-.319-.023*sin(j):-.165,-.19+.022*cos(a)]],.031,.038,12)
   }
   ring(head,trim,0,-.09,-.145,.041,.007,14).rotation.x=pi/2
  }
  if(i===0){
   // The hair at the back sits on the shoulders, independently of the
   // shorter strands at the cheekbones which turn with the face.
   const lengths=group(torso);
   cap(lengths,[[1.106,.041,.005,-.153],[1.163,.104,.029,-.141],[1.219,.127,.043,-.129],[1.308,.123,.042,-.124],[1.39,.103,.05,-.106],[1.521,.084,.046,-.077],[1.582,.071,.033,-.063]],.008,28);
   for(let j=-9;j<=9;j++){
    const a=j/9,w=.122*a;
    sweep(lengths,j%3?hair:edge,[[w*.54,1.57,-.094],[w*.71,1.47,-.131],[w+.005,1.343,-.163+.034*a*a],[w-.004,1.211,-.166+.032*a*a],[w+.011,1.073+.036*sin(j*4),-.154+.041*a*a]],j%2?.008:.016,.011,12)
   }
   for(const side of [-1,1])for(let j=0;j<5;j++){
    const shift=.008*j,x=side*(.094+shift);
    const wave=side*.023*sin(j*1.32),len=1.217+.011*j+.031*side+.037*sin(3.67*j);
    const path=[[side*.072,1.61,.024],[x*.9,1.504,.043],[x,1.43,.073],[x+.004*side+.31*wave,1.381,.092],
      [x+wave,1.335,.113-.006*j],[x+.017*side+wave*.72,len,.085-.012*j]];
    sweep(lengths,hair,path,.012,.016,13);
    sweep(lengths,j%2?edge:hair,path.map(([x,y,z])=>[x+.004,y+.003,z+.009]),.0011,.0013,12)
   }
   merge(lengths).material=locks
  }
  if(i===1){
   for(let j=-9;j<=9;j++){
    const u=j/9,x=.102*u,peak=.164-u*u*.062;
    sweep(scalp,j%2?hair:edge,[[x*.78,.087,.031],[x,.126-u*u*.057,.057],[x+.011,peak,.04],[x+.018,peak+.006*sin(j),.019]],.012,.015)
   }
   sweep(head,mat(0xce9a85),[[.074,.015,.071],[.069,.003,.08],[.067,-.017,.08]],.0028)
  }
  if(i===2){
   cap(scalp,[[-.172,.091,.023,-.07],[-.148,.123,.057,-.069],[-.074,.125,.074,-.053],[-.016,.12,.087,-.039],[.058,.11,.114,-.026]],.002);
   for(let j=-7;j<=7;j++){
    const x=.012*j;
    sweep(scalp,j%3?hair:edge,[[x*.77,.111,.043],[x,.091,.085-.029*(j/7)**2],[x-.004,.055,.109-.035*(j/7)**2],[x-.01,.009+.004*sin(j*3),.111-.039*(j/7)**2]],.013,.012)
   }
   // Folded silk loops and a contrasting seed stitch motif.
   for(const d of [-1,1]){
    const knot=group(head,.099*d,.148,.019);knot.rotation.z=.33*d;
    ball(knot,ivory,0,0,0,.113,.069,.033,16);
    ball(knot,trimB,.003,-.01,.03,.061,.013,.005,10);
    for(let j=-3;j<=3;j++)for(let m=-1;m<=1;m++){
     const x=j*.024,y=m*.032+.007*(j%2);
     ball(knot,[ivory,trimB,jacket,trim][(j+m+4)%4],x,y,.035*sqrt(max(.01,1-(x/.12)**2-(y/.07)**2)),.006,.006,.004,6)
    }
    merge(knot);
   }
   ball(head,ivory,0,.128,.038,.033,.034,.026,10);
   ball(head,trimB,0,.129,.062,.012,.012,.007,8)
  }
  // Tuck the crown inside the knit hat, leaving
  // sideburns and nape free.
  const hairMesh=merge(scalp);hairMesh.material=locks;
  if(i===5){
   const a=hairMesh.geometry.attributes.position;
   for(let n=0;n<a.count;n++){
    const y=a.getY(n),q=smooth(y,.028,.145),r=1-.159*q;
    const x=a.getX(n),z=a.getZ(n);
    const nape=(1-smooth(y,-.108,-.028))*(1-smooth(z,-.066,-.019));
    const cut=.016*sin(117*x+17*z)+.007*cos(184*x-41*z);
    a.setXYZ(n,x*r*(1-.11*nape),y-.015*q+nape*cut,z*r-.012*q+.012*nape)
   }
   hairMesh.geometry.computeVertexNormals()
  }
  if(i===5){
   const hat=group(head,0,.007,-.006),wool=mat(0x60583c),rib=mat(0x49462e);
   sections(hat,wool,[[.011,.116,.127],[.027,.131,.139],[.073,.134,.145],[.091,.13,.137],[.112,.132,.135],[.134,.121,.118,-.013],[.175,.084,.091,-.038],[.195,.053,.068,-.043],[.205,.003,.004,-.049]],.0037,40);
   sections(hat,rib,[[.009,.132,.131],[.011,.139,.138],[.017,.141,.143],[.059,.141,.153],[.063,.14,.154],[.069,.133,.147]],.0014,48);
   for(let j=0;j<58;j++){
    const a=j*pi/29,c=cos(a),h=sin(a);
    sweep(hat,wool,[[h*.14,.012,c*.139],[h*.142,.031,c*.15],[h*.143,.056,c*.155],[h*.137,.068,c*.15]],.0034,.003,4)
   }
   for(let j=0;j<7;j++){
    const a=j*2*pi/7,h=sin(a),c=cos(a);
    sweep(hat,rib,[[h*.13,.066,c*.14],[h*.127,.106,c*.133],[h*.098,.161,-.026+c*.101],[h*.054,.19,-.042+c*.069],[0,.205,-.049]],.0035,.0038)
   }
   hat.rotation.x=-.073;merge(hat,true)
  }
  if(i===11){
   // The customer in reed green wears a cloth band. The next two have a
   // tied kerchief and a brimmed felt cap respectively. Nothing hand-held.
   for(const j of [0,1,2]){
    const hat=group(head),collar=group(torso);
    costumes.push([hat,collar]);hat.visible=collar.visible=false;
    hat.name=['赭衣·结巾','靛衣·毡帽','青衣·束带'][j];
    const cloth=mat([0xcc9565,0x433838,0x6c4634][j]),lining=mat([0x672f28,0xb99773,0xbfaf8e][j]);
    if(j===1){
     sections(hat,cloth,[[.026,.136,.153],[.033,.149,.171],[.039,.155,.182],[.045,.14,.158],[.048,.13,.152],[.13,.129,.139,-.004],[.162,.103,.105,-.013],[.178,.077,.081,-.021],[.171,.001,.001,-.018]],.0024,32);
     sections(hat,lining,[[.049,.136,.155],[.057,.137,.156],[.072,.135,.154]],.0013,32)
    }else{
     sections(hat,cloth,[[.018,.119,.133,-.005,.52],[.023,.13,.146,-.003],[.034,.128,.144,-.003,.79],[.043,.13,.147,-.005],[.052,.125,.138,-.009],
      ...(j===0?[[.072,.13,.149],[.123,.122,.137],[.147,.103,.117],[.17,.074,.088],[.173,.002,.002]]:[])],.003,28);
     ball(hat,cloth,.048,.024,-.146,.036,.032,.024,9);
     for(const d of [-1,1])sweep(hat,cloth,[[.046,.034,-.15],[.041+.021*d,-.015,-.162],[.044+.033*d,-.073,-.157],[.044+.028*d,-.117+.014*d,-.144]],.025,.012)
    }
    const band=j===2?lining:j===1?mat(0x899093):mat(0xd5b288);
    sections(collar,band,[[1.359,.103,.12,.0,.53],[1.395,.125,.127,-.004],[1.416,.115,.115,-.006,.71],[1.435,.123,.11,-.005],[1.465,.096,.091,-.016],[1.47,.067,.074,-.009,.58]],.007,28);
    if(j!==2)for(const d of [-1,1]){
     const a=d*.057;
     sweep(collar,band,[[a,1.431,-.107],[a,1.349,-.121],[a-.021,1.228,-.134],[a-.033,1.113+d*.067,-.134]],.033,.012)
    }
    if(j===0)hat.scale.set(1.07,1.04,1.07);
    collar.scale.z=1.08;merge(hat,true);merge(collar,true)
   }
  }
  merge(head).material=complexion;
  const syllable=i===0||i===5||i===4?ball(mouth,line,0,-.001,.001,.018,.009,.0015,10):null;
  k.eyes.push({who,eyes});
  for(const o of eyes.children)merge(o);
  const shade=new T.Mesh(new T.PlaneGeometry(1.1,.73),shadowMap);shade.rotation.x=-pi/2;shade.position.y=.009;who.add(shade);
  const limbs=[];
  // A single sleeve runs over each shoulder and elbow. Easing the two bones
  // through a quadratic join avoids exposed joint beads during a high reach.
  // Cross-sections have a fixed seam and local creases, never screen-space.
  function garment(d,arm){
   const rings=arm?[
    [-.226,.016,.46],[-.18,.052,.76],[-.123,.068,.88],[-.052,.076,.97],
    [.033,.078,.99],[.103,.078,.97],[.122,.078,.94],[.141,.078,.96],
    [.202,.075,.98],[.312,.072,.96],[.46,.068,.89],[.56,.067,.9],
    [.621,.069,.94],[.67,.064,.62],[.718,.068,.94],[.78,.062,.72],
    [.86,.066,.89],[.94,.064,.82],[1,.062,.96],[1.08,.061,.81],
    [1.14,.058,.68],[1.206,.062,.97],[1.269,.058,.72],[1.32,.061,.92],
    [1.41,.059,.95],[1.56,.056,.97],[1.67,.054,.84],[1.71,.055,1],
    [1.76,.05,.74],[1.81,.053,1],[1.845,.048,.68],[1.879,.049,.87],
    [1.9,.042,.63],[1.91,.041,.86],[1.986,.039,.76],[2,.037,.63],[2.004,.001,.48]
   ]:[
    [-.15,.022,.55],[-.08,.075,.7],[0,.084,.83],[.13,.091,.96],[.21,.092,.88],
    [.29,.091,.98],[.42,.086,.93],[.52,.083,.79],[.54,.085,.91],[.6,.081,.92],
    [.69,.078,.79],[.77,.073,.84],[.86,.073,.91],[.91,.067,.71],[.96,.071,.89],
    [1.01,.071,.93],[1.09,.068,.81],[1.16,.065,.69],[1.21,.068,.88],[1.35,.065,.95],
    [1.44,.066,.86],[1.6,.061,.91],[1.71,.055,.88],[1.78,.052,.78],[1.81,.054,.95],
    [1.84,.051,.71],[1.87,.053,.88],[1.9,.048,.65],[1.94,.05,.96],[1.97,.047,.79],
    [2.01,.048,.69],[2.02,.035,.53],[2.024,.001,.48]
   ];
   const N=i<6?16:12,L=N+1;
   const geom=new T.BufferGeometry(),section=[],uv=[],ix=[],palette=[];
   const width=arm?(young?.887:i===1?1.07:1):young?.938:1;
   const pt=new T.BufferAttribute(new Float32Array(rings.length*L*3),3);
   const nm=new T.BufferAttribute(new Float32Array(rings.length*L*3),3);
   pt.setUsage(T.DynamicDrawUsage);nm.setUsage(T.DynamicDrawUsage);
   const tint=arm?jacket.color:pants.color;
   for(let r=0;r<rings.length;r++){
    const [f,rad,luma]=rings[r],shine=1-.6*min(1,abs(1-f));
    for(let j=0;j<=N;j++){
     const a=2*pi*(j%N)/N,cs=cos(a),sn=sin(a);
     const w=sin(5*a+f*2.1+i)*.55+.36*sin(8*a-f*1.3)+.49*sin(3*a+f*5+d);
     const pleat=.48*w+(.8*shine+.23)*sin(a*2+f*14+d);
     let fit=width;
     if(arm){
      if(i===0)fit*=1+.296*sin(pi*clamp((f+.15)/.99))-.31*smooth(f,.72,.95);
      if(i===1)fit*=1.07;
      if(i===5||i===10){
       // Follow the shoulder slope instead of inflating a ball over the seam.
       const shoulder=smooth(f,-.12,.45);
       fit*=mix(.818,i===5?1.028:.984,shoulder);
      }
      if(i===2)fit*=f<.64?1.088:.959;
      if(i===3)fit*=1-.29*smooth(f,.81,.94);
     }else if(i===0||i===2||i===1&&f>1.09){
      fit*=.82-.139*smooth(f,.81,1.23)+.084*sin(pi*clamp((f-1.1)/.8));
      if(i===2&&f>1.42)fit*=1.5;
     }else if(i===1)fit*=1.089;
     else if(i===3||i===4||i===5)fit*=1+.44*smooth(f,.44,1.86);
     const bare=arm?(i===0&&f>.85||i===3&&f>.83):(i===0&&f<=1.69||i===1&&f>1.09||i===2&&f<=.94);
     const radius=fit*rad*(1+(bare?.006:.057)*pleat);
     const seam=!arm&&f>1.96&&f<1.985;
     let linen=seam?trimB.color:tint;
     if(arm){
      if(i===0)linen=f<.72?jacket.color:f<.85?trim.color:skin.color;
      if(i===1&&f<1.71&&d*sn>.88&&sin(f*22)>.4)linen=slate.color;
      if(i===2&&f>.7)linen=trim.color;
      if(i===3)linen=f<.83?ivory.color:skin.color;
      if(i===4)linen=white.color;
     }else{
      if(i===0)linen=f>1.69?ivory.color:skin.color;
      if(i===1&&f>1.09)linen=skin.color;
      if(i===2)linen=f>.94&&f<1.42?(r%3===0?trimB.color:r%3===1?jacket.color:ivory.color):f>=1.42?ivory.color:skin.color;
      if(i===3)linen=white.color;
     }
     const edge=j===N/2?.79:j===N/2-1?1.046:1;
     const tuck=arm?.154*bell(f-.077,.155)*(1-.67*d*sn):.032*bell(f-.1,.19);
     const level=bare?.98+.07*d*sn:luma*(1+.134*pleat)*edge*(1+(arm?.112:.082)*d*sn)*(1-tuck);
     palette.push(linen.r*level,linen.g*level,linen.b*level);
     const slope=bare?0:.108*shine*sin(3*a+f*7.3+d);
     section.push([sn*radius,cs*radius*(arm?1:1.106),.15*rad*w,sn+slope*cs,cs-slope*sn,bare?0:-.139*pleat]);
     uv.push(j/N*.47,f*.318);
     const n=r*L+j;
     if(r&&j)ix.push(n-L-1,n-L,n,n-L-1,n,n-1)
    }
   }
   // Each moving sleeve needs a closed upper seam even when the arm lifts
   // beyond the shoulder yoke. Reuse the animated ring itself so there is
   // no independent cap to drift away from the first or last cross-section.
   const endRing=(rings.length-1)*L;
   for(let j=1;j<N-1;j++){
    ix.push(0,j+1,j,endRing,endRing+j,endRing+j+1)
   }
   geom.setAttribute('position',pt);geom.setAttribute('normal',nm);geom.setIndex(ix);
   geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geom.setAttribute('color',new T.Float32BufferAttribute(palette,3));
   geom.boundingSphere=new T.Sphere(v(0,arm?1.18:.53,.12),arm?.95:.86);
   const mesh=new T.Mesh(geom,arm&&i===4?stripes:!arm&&i===3?brownCheck:weave);
   mesh.name=who.name+(d<0?'·右':'·左')+(arm?'袖':'裤腿');body.add(mesh);
   if(i===11&&arm)dyed.push(mesh);
   const A=v(),B=v(),axis=v(),U=v(),V=v(),C=v(),normal=v();
   return (a,b,c)=>{
    A.subVectors(b,a);B.subVectors(c,b);
    const bend=clamp((1-A.dot(B)/max(.001,A.length()*B.length()))*.7);
    for(let r=0;r<rings.length;r++){
     const f=rings[r][0],t=clamp((f-.665)/.67);
     if(t<=0)C.copy(a).addScaledVector(A,f);
     else if(t>=1)C.copy(b).addScaledVector(B,f-1);
     else C.copy(b).addScaledVector(A,-.335*(1-t)**2).addScaledVector(B,.335*t*t);
     axis.lerpVectors(A,B,t).normalize();
     // The cap enters the shoulder seam toward the spine, not the outer arm.
     if(arm&&f<.1){
      const q=1-smooth(f,-.24,.1);C.x-=.067*q*d;
      C.y+=(i===5||i===10?-.018:.007)*q;
      if(i===5||i===10)C.x-=.011*d*q;
     }
     U.set(1,0,0).addScaledVector(axis,-axis.x);
     if(U.lengthSq()<.001)U.set(0,1,0).addScaledVector(axis,-axis.y);
     U.normalize();V.crossVectors(U,axis);
     const slope=r===0?-.8:r===rings.length-1?1:
       T.MathUtils.clamp((rings[r-1][1]-rings[r+1][1])/(rings[r+1][0]-rings[r-1][0])/(arm?.32:.412),-1.54,1.54);
     const gather=1+bend*.122*sin(pi*t);
     for(let j=0;j<=N;j++){
      const n=r*L+j,[x,z,y,sn,cs,crease]=section[n];
      pt.setXYZ(n,C.x+gather*(x*U.x+z*V.x)+y*axis.x,C.y+gather*(x*U.y+z*V.y)+y*axis.y,C.z+gather*(x*U.z+z*V.z)+y*axis.z);
      normal.copy(U).multiplyScalar(sn).addScaledVector(V,cs).addScaledVector(axis,slope+crease).normalize();
      nm.setXYZ(n,normal.x,normal.y,normal.z);
     }
    }
    pt.needsUpdate=nm.needsUpdate=true
   }
  }
  const local=(x,y,z)=>{
   const a=who.rotation.y,dx=x-who.position.x,dz=z-who.position.z;
   return v((dx*cos(a)-dz*sin(a))/size,y/size,(dx*sin(a)+dz*cos(a))/size)
  };
  for(const d of [-1,1]){
   const right=d<0;
   const sleeve=garment(d,true),trouser=garment(d,false);
   const contact=new T.Mesh(new T.PlaneGeometry(.25,.46),shadowMap);
   contact.rotation.x=-pi/2;body.add(contact)

   const shoe=group(body),hand=group(body),fingers=group(hand,0,.035,0);
   hand.name=(cast[i]||who.name)+(right?'·右掌':'·左掌');
   shoe.name=who.name+(right?'·右鞋':'·左鞋');
   const slider=i===1;
   const drops=[];
   if(right&&i===4){
    const wet=k.lit(0xb9d9db,.44);
    for(let n=0;n<7;n++){
     const o=ball(body,wet,0,.04,0,.004,.015,.004,6);
     o.visible=false;drops.push(o)
    }
   }
   // A rolled outsole and stitched vamp retain a planted heel at Y=0.
   const leather=mat([0xab3433,0xc7cb46,0x24242a,0x392924,0xd4e0bc,0xbe824a][i]||0x292531);
   sections(shoe,dark,[[0,.042,.1,.026],[.003,.053,.119,.032],[.013,.058,.123,.034],[.021,.057,.122,.034],[.026,.052,.114,.032]],0,16);
   sections(shoe,slider?skin:leather,[[.021,.056,.121,.033],[.032,.056,.116,.033],[.05,.053,.107,.026],[.067,.051,.09,.012],[.085,.047,.072,-.001],[.096,.046,.055,-.008],[.105,.037,.045,-.011]],0,14);
   if(slider){
    for(let j=-2;j<=2;j++)ball(shoe,skin,.019*j,.037,.129-.003*j*j,.01,.013,.018,7);
    ball(shoe,leather,0,.058,.087,.062,.03,.071,14);
    for(let j=-2;j<=2;j++)ball(shoe,trimB,.018*j,.087-.002*j*j,.085,.004,.002,.006,6)
   }else if(i===0){
    ball(shoe,ivory,0,.078,.034,.045,.029,.048,11);
    box(shoe,leather,0,.1,.035,.089,.005,.016);box(shoe,gold,-d*.04,.099,.035,.014,.007,.02)
   }else{
    const cord=i===5?mat(0x986641):mat(0x736359);
    for(let n=0;n<4;n++)rod(shoe,cord,[-.027,.085-.006*n,.031+n*.015],[.027,.086-.006*n,.037+n*.015],.0024,5);
    for(let side of [-1,1])sweep(shoe,cord,[[side*.041,.078,.017],[side*.05,.052,.045],[side*.046,.041,.09],[side*.018,.044,.127]],.0019)
   }
   const palm=sections(hand,skin,[[-.058,.026,.015,0,.72],[-.039,.035,.017,0,.8],[-.012,.04,.02],[.009,.041,.019],[.027,.039,.016],[.041,.034,.012],[.045,.02,.009]],0,14);
   // Model thenar warmth and separate the knuckles in the pigment,
   // preserving the envelope of both hands against the glass and counter.
   const palmPts=palm.geometry.attributes.position,palmTint=palm.geometry.attributes.color;
   for(let n=0;n<palmPts.count;n++){
    const x=palmPts.getX(n)*d,y=palmPts.getY(n);
    const red=.19*bell(y-.028,.012)+.134*bell(x-.023,.01)*bell(y,.032);
    const light=palmTint.getX(n)*(.95+.07*cos(x*312));
    palmTint.setXYZ(n,light+.3*red,light-red,light-.8*red)
   }
   const pinky=group(hand,-d*.029,.032,0);
   const bends=[];
   function digit(parent,x,len,r){
    const q=sections(parent,skin,[[-.012,.67*r,.7*r],[.001,r,r],[.018,.94*r,r],[.029,.97*r,r,0,.84],[.035,.91*r,.93*r],[.71*len,.85*r,.88*r,-.001],[.91*len,.74*r,.77*r,-.002],[len,.16*r,.19*r,-.003]],0,8);
    const tint=q.geometry.attributes.color;
    for(let j=0;j<tint.count;j++){
     const row=Math.floor(j/9),column=j%9;
     const nail=(row===5||row===6)&&abs(column-4)<=1;
     const luma=tint.getX(j),red=row===3?.149:row>=5?.095:0;
     if(nail)tint.setXYZ(j,1.14,1.056,1.09);
     else tint.setXYZ(j,luma+red*.41,luma-red,luma-red*.8)
    }
    q.position.x=x;q.rotation.z=-x*1.6;
    const last=parent===pinky,child=group(parent,x,0,0);
    q.removeFromParent();q.position.x=0;child.add(q);merge(child).material=complexion;
    const g=child.children[0].geometry,pt=g.attributes.position,nm=g.attributes.normal;
    if(last)child.children[0].name=who.name+(right?"·右小指":"·左小指");
    const pos=pt.array.slice(),norm=nm.array.slice();
    g.boundingSphere=new T.Sphere(v(0,.028,0),.11);
    let prev=NaN;
    bends.push((curl,hook)=>{
     const bend=last?hook:curl;if(prev===bend)return;prev=bend;
     for(let n=0;n<pt.count;n++){
      const j=n*3,Y=pos[j+1],Z=pos[j+2],ly=Y-len*.39;
      const angle=ly>0?-bend*.85*smooth(Y,len*.29,len):0;
      const c=cos(angle),s=sin(angle);
      pt.setXYZ(n,pos[j],len*.39+ly*c-Z*s,ly*s+Z*c);
      nm.setXYZ(n,norm[j],norm[j+1]*c-norm[j+2]*s,norm[j+1]*s+norm[j+2]*c)
     }
     pt.needsUpdate=nm.needsUpdate=true
    })
   }
   for(let j=0;j<3;j++)digit(fingers,d*(.026-.018*j),[.069,.078,.071][j],.0093);
   digit(pinky,0,.059,.0082);
   ball(hand,skin,.04*d,.007,.002,.013,.034,.013,12).rotation.z=-d*.55;
   ball(hand,skin,.055*d,.033,.002,.011,.019,.011,10).rotation.z=-d*.44;
   const wristBase=ball(body,skin,0,0,0,.03,.025,.025,10);
   merge(shoe);merge(hand).material=complexion;merge(fingers);merge(pinky);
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
    const {buyer,gait,phase,hipY,bend,seatPhase,watching,lean,own,elapsed,signing,cranking,carrying,shake,t,slip,reachChair,stabilise}=pose;
    const b=d<0?phase:phase+pi,a=(b+pi*.5)%(2*pi);
    // Stance speed equals the root displacement for half a stride. The
    // trailing foot leaves the ground only during its return swing.
    const swing=a>pi?(a-pi)/pi:0;
    const reach=a<=pi?.29-.58*a/pi:-.29+.58*(swing*swing*(3-2*swing));
    const foot=v(d*.099,.086+(swing?.108*sin(pi*swing)*gait:0),.032*d+gait*reach);
    if(seatPhase){
     const fidget=sin(t*5)*.013*(1-smooth(tradeClock(s),108,120));
     foot.lerp(v(d*.105,.086+max(0,fidget*d),.395+d*.045),seatPhase)
    }
    if(i===0&&stabilise&&right){
     const x=counterSeat.position.x+.161,z=counterSeat.position.z;
     const yaw=who.rotation.y;
     foot.lerp(local(x-.108*sin(yaw),.208+.086*size,z-.108*cos(yaw)),stabilise)
    }
    if(watching&&right&&s.watch>=53&&s.watch<57&&tradeClock(s)<=57){
     const push=smooth(s.watch,53,54)*(1-smooth(s.watch,55.25,57));
     foot.lerp(local(counterSeat.position.x-.222,.086*size,counterSeat.position.z-.13),push)
    }
    const empty=i===4&&right&&own==='drain'?smooth(elapsed,.21,.86)*(1-smooth(elapsed,1.36,1.99)):0;
    if(empty)foot.lerp(v(-.154,.283,.255),empty);
    drops.forEach((o,j)=>{
     const t=elapsed-.746-j*.08;
     o.visible=!!empty&&t>=0&&t<.22;
     if(o.visible)o.position.set(foot.x-.042+.013*sin(j*12),.238-4.9*t*t,foot.z+.094+.175*t)
    });
    shoe.position.copy(foot);shoe.position.y-=.086;
    contact.position.set(foot.x,.008,foot.z+.026);
    contact.visible=shoe.position.y<.044;shoe.rotation.z=empty*.83;
    shoe.rotation.x=.485*empty+.19*gait*sin(pi*swing)*cos(pi*swing);
    const hip=v(d*.096,hipY,0),knee=hinge(hip,foot,v(.07*d,0,1),.428);
    trouser(hip,knee,foot);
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
     const handPoint=local((i===0?1:-1)*mix(.05,.018,grip),y,-3.515+(i===0?1:-1)*mix(.117,.017,grip));
     wrist.lerp(handPoint,offer);
     pitch=mix(2.79,0,offer);yaw=roll=-pi*.5*grip;
     // The second player studies his empty right palm as the brush changes hands.
     if(i===5&&a>2.26){
      const f=smooth(a,2.26,2.52);
      wrist.lerp(v(-.138,1.175,.366),f);pitch=mix(pitch,1.24,f);roll=.42*f
     }
     const take=i===0?smooth(a,2.49,2.83):0;
     wrist.lerp(local(.277,1.128,-3.57),take);
     pitch=mix(pitch,1.51,take);curl=hook=.84*grip+.96*take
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
      // Locate the shaft in the gap between the index finger and
      // thumb. Hand scale and the rising nib share one moving anchor.
      pitch=1.1;roll=.43;curl=1.29;hook=.91;
      const point=brush.localToWorld(v(.026,.118,.056));
      const pinch=v(-.041,.044,-.001).applyEuler(new T.Euler(pitch,yaw,roll,'YXZ'));
      wrist.copy(local(point.x,point.y,point.z)).sub(pinch)
     }else{
      if(i===1&&s.action==='sign'&&k.returnedTicket?.visible){
       const p=k.returnedTicket.position;
       wrist.copy(local(p.x+.053,p.y+.062,p.z+.079));
       pitch=1.7;curl=hook=.21
      }else{wrist.copy(local(-.172,.978,-4.61));pitch=1.57;curl=hook=0}
     }
    }else if(reachChair){
     const pos=-3.29-.64*smooth(elapsed,0,.85);
     wrist.copy(local(who.position.x-.141*d,.865,pos+.039));
     pitch=1.92;curl=hook=.7;
     const letGo=smooth(elapsed,.59,.88);
     wrist.lerp(v(.242*d,.893,.18),letGo)
    }else if(own==='repair'&&right){
     const out=smooth(elapsed,0,.23)-smooth(elapsed,.53,.76);
     const turn=smooth(elapsed,.23,.53);
     wrist.copy(local(14,1.368,5.825-.210*out-.037));
     pitch=.89;yaw=pi*turn;roll=.43;curl=hook=1.23
    }else if(own==='maps'&&right){
     // The sheet rotates about X. Pinch the raised edge, then release
     // it before it crosses the far side of the desk.
     const a=smooth(elapsed,0,1.08)*pi,letGo=smooth(a,pi*.41,pi*.69);
     const edge=local(20.74,.853+.451*sin(a),5.959-.237*cos(a));
     wrist.copy(edge).lerp(v(-.25,.96,.359),letGo);
     pitch=1.59-a*(1-letGo);curl=hook=-.62*(1-letGo)
    }else if(own==='bench'){
     const [bx,bz]=benchCenter(s),slide=smooth(elapsed,0,1.1);
     const edge=bx+(right?.246:.46)-.116*slide;
     wrist.copy(local(edge,.488,bz-.116));pitch=1.65;curl=hook=-.4
    }else if(own==='take'&&right){
     const q=smooth(elapsed,0,.62);wrist.copy(local(21.556-.041*q,.935+.127*q,-4.578+.224*q));pitch=1.66;curl=hook=.87
    }else if(own==='redeem'&&right){
     // The memory returns before the matching half-palm shift.
     const shift=smooth(elapsed,1.77,2.39);
     wrist.copy(local(28.29+shift*.047,.922,-4.555));pitch=1.57;curl=0;
     hook=.37*smooth(elapsed,2.32,2.58)*(1-smooth(elapsed,2.79,3.19))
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
     wrist.lerp(v(-.314,1.24,.329),1-smooth(elapsed,.5,1.23));pitch=.71
    }else if(s.prep&&i===1){
     wrist.set(.23*d,1.26,.434);pitch=.13
    }else if(s.prep&&i===2){
     wrist.set(.032*d,1.056+(right?.055:0),.369);pitch=1.66;curl=1.29
    }else if(s.prep&&i===4&&right){
     wrist.set(-.169,1.22,.411);pitch=.93
    }else if(own&&right&&!['leave','meet','handshake','board','atGate','pass','end','swap','show','support','hand','touch','winch','drain','witness'].includes(own)){
     wrist.set(-.199,1.012,.456);pitch=1.67
    }else if(i===8&&right&&s.steam&&s.action==='steam'&&elapsed<2.13){
     const g=k.bite,lift=smooth(elapsed,.14,2.04),theta=lift*1.55;
     const contact=g?g.localToWorld(v(0,.092,-.206)):
       v(13.969-.206*sin(theta),1.173+.377*lift,-4.828-.557*lift-.206*cos(theta));
     wrist.copy(local(contact.x,contact.y+.034,contact.z));
     pitch=pi/2;roll=pi/2;curl=hook=-1.37;yaw=theta
    }else if(buyer&&k.purchase&&(right||buyer.last)){
     const point=k.purchase.getWorldPosition(v());
     const a=buyer.angle,dx=buyer.last ? .155*d : 0;
     const grasp=local(point.x+dx*cos(a)-.057*sin(a),point.y+(buyer.last ? .074 : .026),
       point.z-dx*sin(a)-.057*cos(a));
     wrist.lerp(grasp,buyer.reach);pitch=mix(2.91,1.5,buyer.reach);
     roll=-d*1.23*buyer.reach;curl=hook=-1.05*buyer.reach
    }else if(i>=6){
     wrist.set(d*.14,1.021,.313);pitch=1.9
    }
    for(const close of bends)close(curl,hook);
    pinky.rotation.set(-hook*.61,0,d*hook*.31);fingers.rotation.x=-curl*.73;
    const end=wrist.clone();
    // Keep the cuff behind the palm plane, 13 mm of glass separates the hands.
    if(tapping){end.y-=.042;end.z-=.061}
    else if(shake&&right&&s.greeting>.51&&s.greeting<2.26){
     end.add(v(0,-.041,0).applyEuler(new T.Euler(pitch,yaw,roll,'YXZ')))
    }
    else{end.y-=.038*cos(pitch);end.z-=.038*sin(pitch)}
    // Optional measurement in the mesh audit. No extra state in a live playthrough.
    k.measureArm?.(i,right,shoulder.distanceTo(end)*size,.638*size);
    const elbow=hinge(shoulder,end,pole,.319);
    sleeve(shoulder,elbow,end);
    hand.position.copy(wrist);hand.rotation.set(pitch,yaw,roll,'YXZ');
    wristBase.position.lerpVectors(end,wrist,.51);
    band.position.lerpVectors(elbow,end,.854);
    band.quaternion.setFromUnitVectors(up,v().subVectors(end,elbow).normalize());
    leds.forEach((o,j)=>o.visible=s.charges[i]>j&&s.started&&!s.won&&!s.closed)
   })
  }
  listeners.push((s,t)=>{
   if(s.hidePeople){who.visible=false;return}
   const elapsed=s.actionTime||0,moving=s.moving===i||s.clearance>0&&s.sidestep.some(q=>q.actor===i);
   let own=false;
   const buyer=i===11?fishSale(s):null;
   if(i===11){
    if(!buyer){who.visible=false;return}
    if(wearing!==buyer.item){
     wearing=buyer.item;
     for(const mesh of dyed)mesh.material=dyes[wearing];
     costumes.forEach(([hat,collar],id)=>hat.visible=collar.visible=id===wearing)
    }
    who.position.set(buyer.position[0],0,buyer.position[1]);who.rotation.y=buyer.angle
   }
   if(i<6){
    who.visible=(s.started||s.figures)&&i!==s.hideActor;if(!who.visible)return;
    const [u,w]=s.people[i];who.position.set(u,0,w);who.rotation.y=s.yaw[i];
    if(!moving&&s.action&&s.pose===i&&elapsed<(s.action==='redeem'?3.42:s.action==='drain'?2.15:1.73))own=s.action
   }else{who.visible=s.started||s.figures;if(!who.visible)return}
   // A failed watch resets the hourglass only. The seat, its occupant,
   // the calendar and the steadying shoe stay where they actually are.
   const market=tradeClock(s),atScale=market>=54&&market<180;
   const seatPhase=i===5&&atScale?smooth(market,62.5,63.7)*(1-smooth(market,168.34,169.88)):0;
   const stabilise=i===0&&atScale?smooth(market,69,71)*(1-smooth(market,176.9,178)):0;
   const watching=i===4&&s.watching;
   const shake=(i===0||i===5)&&s.greeting!=null&&abs(who.position.x)<.16&&!moving;
   const slip=!moving&&(s.showSlip&&i===5||s.sealBack&&i===0);
   const signing=s.greeting==null&&brush.visible&&i<6&&s.pose===i;
   const carrying=i===1&&crate.position.y>.1;
   const cranking=i===1&&s.action==='winch'&&elapsed<1.93&&!moving;
   const reachChair=own==='chair'&&elapsed<.89;
   const bend=buyer ? .135+.27*buyer.reach*(1-buyer.carry) : signing?.58:reachChair?.52+.43*smooth(elapsed,.1,.67):cranking?.93:own==='bench'?.88:own==='maps'?.58:own==='take'?.46:own==='redeem'?.39:slip?.1:carrying?.075:i>=6?.129:moving?.08:.016;
   const phase=(buyer?buyer.stride:s.stride[i]||0)*pi/.58;
   const gait=buyer?buyer.gait:moving?1:0;
   const bob=moving?-.033*(sin(phase)**2):.004*sin(t*2+i);
   const effort=cranking?.213:own==='bench'?.309:reachChair?.073:0;
   const hipY=mix(.91+bob-effort,.535,seatPhase),lean=cranking?.065:reachChair?.042:0;
   if(slip)who.rotation.y=i===0?-2.53:2.72;
   if(own==='bench')who.rotation.y=-.922+1.523*smooth(elapsed,0,1.1);
   if(i===0&&(s.watching||atScale))who.rotation.y=-1.135+.322*stabilise;
   if(i===5&&atScale&&market>54){
    // The route marks the seat centre. Stand a half-step in front before
    // lowering onto it, then walk around its west corner on the way up.
    const turn=smooth(market,169.88,171.13);
    const back=smooth(market,54,56.3)*(1-seatPhase);
    who.position.x-=.504*back*sin(turn*pi/2)*(1-smooth(market,178,180));
    who.position.z+=back*(.427+.087*sin(turn*pi))*cos(turn*pi/2);
    who.rotation.y=pi*(1-smooth(market,57.2,59.97))-1.96*turn;
   }
   if(drape){
    drape.position.y=hipY-.91;drape.rotation.z=.044*gait*cos(phase);
    drape.scale.z=1+gait*.36+effort*1.43;drape.position.z=lean+effort*.22
   }
   torsoPivot.position.set(0,hipY,lean);torsoPivot.rotation.x=bend;
   const glance=slip||signing||s.prep||own==='maps'||own==='take';
   const looking=shake?smooth(s.greeting,1.96,2.43):0;
   const scaleGlance=watching?(1-smooth(s.watch,1.8,4))*.38+smooth(s.watch,55,57)*(1-smooth(s.watch,59,64))*.24:0;
   const softSmile=shake&&i===0?smooth(s.greeting,.91,1.5)*(1-smooth(s.greeting,2,2.63)):
     i===4&&s.watching?smooth(s.watch,172,174):s.touch&&i===0?smooth(s.clasp||0,.4,.98):0;
   const eyeTarget=shake?.02:glance?.08:.065;
   head.rotation.y=eyeTarget*sin(t+i)+(i===5&&s.watching?-.33:i===0&&s.watching?-.39:s.prep&&i===0?-.55:0);
   head.rotation.x=-.68*bend+(glance?.27:s.touch?i===0?-.074:.021:seatPhase?.093:i>=6?.17:.043)+.265*looking+scaleGlance;
   // A shopkeeper follows the approaching guests on the customer side.
   // Use smooth weights instead of jumping to the nearest guest at a tie.
   // There is no hidden pose accumulator that could lag the timeline on H.
   if(i>=6&&i<=10){
    let weight=0,yaw=0;
    for(const [px,pz] of s.people){
     const dx=px-who.position.x,dz=pz-who.position.z;
     const w=(1-smooth(hypot(dx,dz),1.96,3.73))*smooth(dz,.63,1.44);
     weight+=w;yaw+=w*Math.atan2(dx,dz)
    }
    const engagement=smooth(weight,0,.89);
    const rest=i===10?-.31:i===8?.09:-.16;
    head.rotation.y+=mix(rest,Math.max(-.68,Math.min(.68,yaw/max(.01,weight))),engagement);
    head.rotation.x+=mix(i===10?.112:.069,-.144,engagement)
   }
   if(i===0&&s.action==='redeem'&&!moving&&s.moving!==5){
    head.rotation.x=.632-.573*smooth(elapsed,2.9,3.38);
    head.rotation.y=-.26+.74*smooth(elapsed,2.9,3.38)
   }
   if(own==='drain')head.rotation.x=.085+.41*smooth(elapsed,.16,.69)*(1-smooth(elapsed,1.36,2.04));
   if(own==='redeem'){
    const glance=smooth(elapsed,2.81,3.38);
    head.rotation.x+=.17-.42*glance;head.rotation.y-=1.07*glance
   }
   head.rotation.z=.013*cos(t*1.28+i)+(shake&&i===0?.078*looking:0);
   const quiet=.002*sin(t*1.47+i);
   for(const pupil of eyeMovers){
    pupil.position.x=.0012*sin(t*.611+i*4);pupil.position.y=quiet*.32-.001*looking
   }
   if(syllable){
    const q=clamp(((s.clasp||0)-(i===5?.01:.34))/.338);
    const vowels=s.touch?sin(pi*q):shake&&i===5?sin(pi*clamp((s.greeting-2.13)/.49)):
      watching&&s.watch>171?sin(pi*clamp((s.watch-171.97)/.77)):0;
    const openness=vowels*.0074+.0024*softSmile;
    syllable.visible=openness>.0001;
    jaw.position.y=-openness*.9;mouth.scale.x=1+.18*softSmile-.11*vowels;
    syllable.position.y=-.001-.5*openness;syllable.scale.y=openness*.65;
    syllable.scale.x=.016-.006*vowels;
   }
   const blink=(t+i*1.37)%(3.51+i*.19);
   eyes.scale.y=(1-.93*sin(pi*clamp(blink/.134)))*(1-.21*softSmile);
   const pose={buyer,gait,phase,hipY,bend,seatPhase,watching,lean,own,elapsed,signing,cranking,carrying,shake,t,slip,reachChair,stabilise};
   for(const fn of limbs)fn(s,pose)
  })
 }
 for(let i=0;i<6;i++)player(i);
 player(11);
 for(let j=0;j<5;j++)player(j+6,j===2?13.969:j*7+.55,j===2?-5.565:-5.94);
 return (s,t)=>{
  const [x,z]=seat(s),[cx,cz]=scaleSeat(s),[bx,bz]=basketPosition(s);
  stool.position.set(x,0,z);counterSeat.position.set(cx,0,cz);
  calendar.visible=tradeClock(s)>=67;
  const down=s.loan!==2||hypot(bx-19.24,bz+.55)<.005;
  full.visible=s.loaded&&s.hoist===1&&s.loan===2&&(s.action!=='winch'||s.actionTime>=3.2);
  crate.position.set(bx,down?0:.738,bz);crate.rotation.y=down?0:s.yaw[1];
  const elapsed=s.actionTime||0;
  brush.visible=(s.action==='joint'||s.action==='sign')&&s.pose>=0&&s.moving!==s.pose&&elapsed<1.2;
  if(s.greeting!=null){
   brush.visible=s.greeting<2.97;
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
