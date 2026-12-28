(function(){
"use strict";
window.upgradeShipProps=function(ctx,shipObj){
 const T=ctx.THREE||window.THREE, ship=shipObj.group||shipObj, old=ship.getObjectByName("ship.upper.aft_key_station");
 if(!old)throw Error("hero: missing ship.upper.aft_key_station");
 const outer=old.parent, originalTransform={position:old.position.clone(),quaternion:old.quaternion.clone(),scale:old.scale.clone()};outer.remove(old);
 const hero=new T.Group();hero.name="ship.upper.aft_key_station";hero.position.copy(originalTransform.position);hero.quaternion.copy(originalTransform.quaternion);hero.scale.copy(originalTransform.scale);outer.add(hero);
 let state=884421;function rand(){state=(1664525*state+1013904223)>>>0;return state/4294967296;}
 function material(color,roughness,metalness,extra={}){return new T.MeshStandardMaterial({color,roughness,metalness,...extra});}
 function paintedTexture(kind){
  if(typeof document==="undefined")return null;
  let cvs=document.createElement("canvas");cvs.width=cvs.height=512;let c=cvs.getContext("2d");
  const bases={bronze:"#7f7052",steel:"#a7aaab",blue:"#80969d",wood:"#504235",paper:"#d5d0c3",edge:"#c0ab7d"};c.fillStyle=bases[kind]||"#838383";c.fillRect(0,0,512,512);
  for(let i=0;i<18000;i++){let x=rand()*512,y=rand()*512,v=rand(),r=kind==="wood"?1+rand()*13:.7+rand()*2.9;
   c.fillStyle=v<.52?'rgba(18,20,17,'+(rand()*.10)+')':'rgba(223,220,205,'+(rand()*.16)+')';c.fillRect(x,y,r,.5+rand()*2.4);}
  if(kind==="bronze"||kind==="edge"){for(let i=0;i<180;i++){let x=rand()*512,y=rand()*512,r=1+rand()*9;c.fillStyle='rgba(44,90,78,'+(rand()*.10)+')';c.beginPath();c.ellipse(x,y,r,r*.75,rand()*6,0,6.29);c.fill();}}
  if(kind==="steel"){for(let i=0;i<720;i++){let x=rand()*512,y=rand()*512;c.strokeStyle="rgba(235,238,237,.14)";c.lineWidth=.4;c.beginPath();c.moveTo(x,y);c.lineTo(x+5+rand()*56,y+.12+rand()*.8);c.stroke();}}
  if(kind==="blue"){for(let i=0;i<350;i++){let x=rand()*512,y=rand()*512,r=.8+rand()*3;c.fillStyle="rgba(105,65,37,.14)";c.beginPath();c.ellipse(x,y,r,r*.60,rand()*6,0,6.29);c.fill();}}
  if(kind==="wood"){for(let i=0;i<180;i++){let y=rand()*512;c.strokeStyle='rgba(19,14,10,.17)';c.lineWidth=.6+rand()*.9;c.beginPath();c.moveTo(0,y);for(let x=0;x<512;x+=32)c.lineTo(x,y+3*Math.sin(x*.04+i));c.stroke();}}
  let tx=new T.CanvasTexture(cvs);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=8;return tx;
 }
 const tex={};for(let k of ["bronze","steel","blue","wood","paper","edge"])tex[k]=paintedTexture(k);
 const M={
  bronze:material(0x8b7958,.48,.47,tex.bronze?{map:tex.bronze,color:0xe9ddc8}:{}),
  edge:material(0xc0aa79,.34,.52,tex.edge?{map:tex.edge,color:0xf3e9d6}:{}),
  cavity:material(0x3e4238,.73,.31),patina:material(0x46564a,.71,.32),
  steel:material(0xccd0d1,.36,.48,tex.steel?{map:tex.steel,color:0xf6f6f6}:{}),
  steelDark:material(0x596464,.69,.24),charcoal:material(0x242b28,.76,.20),
  blue:material(0x83979c,.69,.08,tex.blue?{map:tex.blue,color:0xf5f5ef}:{}),
  blueDark:material(0x56686b,.72,.11),rust:material(0x785741,.80,.16),ropeA:material(0x703c32,.86,0),
  ropeB:material(0xa76050,.88,0),ropeC:material(0x4c2b25,.89,0),
  paper:material(0xd8d5c7,.95,0,tex.paper?{map:tex.paper,color:0xf6f3e9}:{}),paperEdge:material(0xbab7a8,.96,0),
  cover:material(0x6c756f,.90,.01),binding:material(0x73655c,.94,.01),
  wood:material(0x6b5944,.86,.02,tex.wood?{map:tex.wood,color:0xe1c6a8}:{}),eye:material(0x211d18,.16,.10),iris:material(0x96703b,.26,.18)
 };
 // Material identity tags let the shared physical pipeline retain the intended metal and wood distinctions.
 M.blue.name='EP07 hero painted steel';M.blueDark.name='EP07 dark paint';M.steel.name='EP07 steel';M.steelDark.name='EP07 steel dark';M.bronze.name='EP07 bronze';M.edge.name='EP07 brass';M.wood.name='EP07 solid wood';M.rust.name='EP07 rust';M.bronze.color.set(0x8b7958);M.edge.color.set(0xb39a64);
 function g(name,par=hero){let x=new T.Group();x.name=name;par.add(x);return x;}
 function m(geo,mat,pos,par=hero,name=""){let x=new T.Mesh(geo,mat);x.castShadow=true;x.receiveShadow=true;if(pos)x.position.set(...pos);x.name=name;par.add(x);return x;}
 function bx(w,h,d,x,y,z,mat,par){return m(new T.BoxGeometry(w,h,d),mat,[x,y,z],par);}
 function cy(r,h,x,y,z,mat,par,r2=r,seg=24){return m(new T.CylinderGeometry(r2,r,h,seg),mat,[x,y,z],par);}
 function sp(r,x,y,z,mat,par,scale=[1,1,1],seg=28){let q=m(new T.SphereGeometry(r,seg,Math.floor(seg*.65)),mat,[x,y,z],par);q.scale.set(...scale);return q;}
 function rod(a,b,r,mat,par,r2=r,seg=10){let va=new T.Vector3(...a),vb=new T.Vector3(...b),q=m(new T.CylinderGeometry(r2,r,va.distanceTo(vb),seg),mat,null,par);q.position.copy(va.clone().add(vb).multiplyScalar(.5));q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vb.clone().sub(va).normalize());return q;}
 function tor(rad,tub,x,y,z,mat,par,axis="z",seg=48){let q=m(new T.TorusGeometry(rad,tub,8,seg),mat,[x,y,z],par);if(axis==="x")q.rotation.y=Math.PI/2;else if(axis==="y")q.rotation.x=Math.PI/2;return q;}
 function tube(pts,r,mat,par,seg=32,closed=false){return m(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed),seg,r,8,closed),mat,null,par);}
 function roundedShape(w,d,r){let s=new T.Shape(),a=w/2,b=d/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s;}
 function plate(w,d,h,x,y,z,mat,par,r=.018){let q=m(new T.ExtrudeGeometry(roundedShape(w,d,r),{depth:h,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:Math.min(.005,h*.25),bevelThickness:Math.min(.004,h*.25),curveSegments:8}),mat,[x,y,z],par);q.rotation.x=-Math.PI/2;return q;}
 function bolthead(x,y,z,r,mat,par,axis='y'){let b=cy(r,r*.42,x,y,z,mat,par,r,6);if(axis==='z')b.rotation.x=Math.PI/2;else if(axis==='x')b.rotation.z=Math.PI/2;return b;}
 function loftX(rows,mat,par,segments=44){let p=[],uv=[],idx=[];for(let i=0;i<rows.length;i++){let [x,y,ry,rz]=rows[i];for(let j=0;j<=segments;j++){let a=j/segments*Math.PI*2;p.push(x,y+Math.cos(a)*ry,Math.sin(a)*rz);uv.push(i/(rows.length-1),j/segments);if(i<rows.length-1&&j<segments){let k=i*(segments+1)+j;idx.push(k,k+1,k+segments+1,k+1,k+segments+2,k+segments+1);}}}let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(p,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return m(geo,mat,null,par);}
 function feather(start,end,w,side,par,mat=M.bronze,groove=true){
   // Volumetric tapering feather plate in the bird's side plane, bevel-like central raised shaft.
   let a=new T.Vector3(...start),b=new T.Vector3(...end),d=b.clone().sub(a),normal=new T.Vector3(-d.y,d.x,0).normalize(),pts=[],verts=[],uv=[],idx=[];
   const widths=[.42,.82,1,.88,.55,.08];
   for(let i=0;i<6;i++){let f=i/5,c=a.clone().lerp(b,f),h=w*widths[i]*.5;let l=c.clone().addScaledVector(normal,h),r=c.clone().addScaledVector(normal,-h),ridge=c.clone();ridge.z+=side*(.006*(1-f)+.001);verts.push(l.x,l.y,l.z,ridge.x,ridge.y,ridge.z,r.x,r.y,r.z);uv.push(0,f,.5,f,1,f); if(i<5){let k=i*3;idx.push(k,k+3,k+1,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5);}if(i>0&&i<5)pts.push([ridge.x,ridge.y,ridge.z+side*.0012]);}
   let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();mat.side=T.DoubleSide;m(geo,mat,null,par);
   if(groove){let c0=a.clone().lerp(b,.14),c1=a.clone().lerp(b,.9);tube([[c0.x,c0.y,c0.z+side*.008],[pts[1][0],pts[1][1],pts[1][2]],[c1.x,c1.y,c1.z+side*.004]],.0015,M.edge,par,10);}
 }
 function createBird(name,par,options={}){
  let b=g(name,par);
  // real gull-like slender ellipsoidal fuselage, small head, horizontal long pointed bill.
  let bodyRows=[[-.299,.272,.012,.008],[-.264,.279,.048,.040],[-.219,.293,.074,.076],[-.153,.305,.100,.104],[-.078,.310,.115,.116],[.015,.318,.112,.112],[.086,.325,.102,.093],[.149,.333,.077,.064],[.185,.354,.035,.025],[.191,.361,.003,.002]];
  loftX(bodyRows,M.bronze,b,44);
  // Tapered neck rising out of the chest; transition built via curved shell profiles, not a cylinder.
  let neckRows=[[.069,.345,.048,.051],[.105,.372,.084,.067],[.141,.420,.103,.066],[.177,.457,.112,.056],[.209,.491,.087,.046],[.221,.504,.055,.036],[.226,.511,.012,.010]];
  loftX(neckRows,M.bronze,b,36);
  sp(.071,.207,.518,0,M.bronze,b,[1.34,1.07,.89],36);
  // Separate upper/lower mandible with shallow down-turned end and actual seam.
  let billRows=[[.258,.505,.030,.037],[.285,.502,.025,.031],[.328,.500,.019,.022],[.378,.495,.013,.014],[.410,.486,.004,.006],[.415,.482,.0015,.002]];
  loftX(billRows,M.edge,b,28);for(let side of [-1,1]){
   tube([[.257,.497,.034*side],[.287,.495,.028*side],[.333,.491,.019*side],[.379,.486,.012*side],[.413,.477,.002*side]],.0016,M.charcoal,b,16);
   sp(.005,.288,.514,.031*side,M.charcoal,b,[1.8,.55,.42],12);
   // Recessed narrow metal eyelid ring, actual iris/glossy dark pupil (not cartoon dot).
   tor(.0138,.0027,.225,.531,.059*side,M.edge,b,"z",28);
   sp(.0106,.225,.531,.061*side,M.eye,b,[1,.91,.60],24);
   sp(.006,.227,.532,.066*side,M.iris,b,[1,.9,.36],18);
   sp(.003,.229,.534,.069*side,M.eye,b,[1,.93,.42],16);
   tube([[.171,.548,.038*side],[.197,.568,.043*side],[.232,.566,.038*side],[.252,.552,.034*side]],.0015,M.edge,b,18);
   tube([[.114,.413,.050*side],[.132,.435,.057*side],[.161,.449,.062*side]],.0017,M.edge,b,12);
   // Circular shoulder mechanics sit within a cutaway wing region; gear teeth, concentric rings and open spokes.
   const wing=g("wing_axis_"+side,b);
   const gx=.026,gy=.338,gz=.111*side;
   sp(.074,gx,gy,gz,M.cavity,wing,[1,.98,.28],30);tor(.075,.006,gx,gy,gz+side*.020,M.edge,wing,"z",56);tor(.062,.0036,gx,gy,gz+side*.025,M.steelDark,wing,"z",42);tor(.019,.0043,gx,gy,gz+side*.032,M.edge,wing,"z",32);
   let ax=cy(.011,.020,gx,gy,gz+side*.035,M.steel,wing,.011,16);ax.rotation.x=Math.PI/2;
   for(let j=0;j<16;j++){let a=j/16*Math.PI*2;let q=bx(.012,.012,.007,gx+.053*Math.cos(a),gy+.053*Math.sin(a),gz+side*.027,M.edge,wing);q.rotation.z=a;}
   for(let j=0;j<6;j++){let a=j/6*Math.PI*2;rod([gx+Math.cos(a)*.02,gy+Math.sin(a)*.02,gz+side*.033],[gx+Math.cos(a)*.048,gy+Math.sin(a)*.048,gz+side*.032],.003,M.edge,wing,.002,8);}
   // Smaller offset gear, visible triangular truss links, etched fastener ring.
   const gx2=gx-.081,gy2=gy-.020;tor(.027,.0038,gx2,gy2,gz+side*.018,M.edge,wing,"z",32);
   for(let j=0;j<10;j++){let a=j*Math.PI/5;let q=bx(.007,.008,.006,gx2+Math.cos(a)*.025,gy2+Math.sin(a)*.025,gz+side*.017,M.edge,wing);q.rotation.z=a;}
   for(let j=0;j<8;j++){let a=j*Math.PI/4;let q=cy(.004,.004,gx+.071*Math.cos(a),gy+.071*Math.sin(a),gz+side*.026,M.edge,wing,.004,6);q.rotation.x=Math.PI/2;}
   rod([gx-.052,gy-.044,gz+side*.016],[-.186,.292,gz*.70],.007,M.dark||M.cavity,wing,.005);
   rod([gx-.091,gy+.016,gz+side*.018],[-.209,.351,gz*.75],.005,M.edge,wing,.004);
   // Wing plates overlap in correct feather direction: rooted shoulders to pointed tail tips.
   for(let j=0;j<8;j++){let A=[-.025-j*.019,.396-j*.010,side*(.127-j*.004)],B=[-.304-j*.016,.322-j*.012,side*(.091-j*.004)];feather(A,B,.038,side,b,j%3===0?M.edge:M.bronze,j%2===0);}
   for(let j=0;j<7;j++){let A=[.014-j*.024,.427-j*.010,side*(.126-j*.004)],B=[-.162-j*.024,.357-j*.011,side*(.126-j*.005)];feather(A,B,.036,side,b,j%3===1?M.edge:M.bronze,true);}
   // Scalelike collar plates and stamped feather lines follow chest, never a toy wing decal.
   for(let j=0;j<4;j++){let z=side*(.083+j*.005),xx=.087-j*.018,yy=.393-j*.012;tube([[xx+.009,yy+.040,z*.91],[xx-.01,yy,z],[xx-.018,yy-.041,z*.91]],.0014,M.edge,b,12);}
   tube([[.144,.402,.046*side],[.094,.358,.084*side],[.027,.281,.101*side],[-.065,.234,.096*side]],.0016,M.edge,b,24);
  }
  // Four overlapping tail plates slope downward behind fuselage.
  for(let j=-2;j<=2;j++){let A=[-.229,.292,j*.018],B=[-.416+(Math.abs(j)*.014),.260-Math.abs(j)*.005,j*.030];let blade=sp(.085,(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,M.bronze,b,[1.15,.13,.18],20);blade.rotation.z=.16;rod(A,B,.0021,M.edge,b,.0013,8);}
  // Detailed articulated metal legs, true separated toes and swept claws.
  for(let side of [-1,1]){let z=side*.058;
   rod([-.044,.243,z],[-.006,.155,z+side*.008],.018,M.bronze,b,.012);sp(.018,-.006,.151,z+side*.008,M.edge,b,[1.05,.90,.85],18);
   rod([-.006,.145,z+side*.008],[-.025,.071,z+side*.013],.011,M.edge,b,.008);tor(.012,.002,-.006,.148,z+side*.021,M.dark||M.cavity,b,"z",18);
   let ankle=[-.025,.065,z+side*.013];sp(.012,...ankle,M.bronze,b,[1.15,.8,1],18);
   for(let j=-1;j<=1;j++){let kn=[.011,.051,ankle[2]+j*.015],tip=[.070-Math.abs(j)*.011,.044,ankle[2]+j*.027];rod(ankle,kn,.007,M.bronze,b,.005);rod(kn,tip,.005,M.edge,b,.0038);tube([tip,[tip[0]+.010,.040,tip[2]],[tip[0]+.012,.035,tip[2]]],.0033,M.cavity,b,8);}
   rod(ankle,[-.077,.051,ankle[2]-side*.018],.006,M.edge,b,.0038);
  }
  // Stepped beveled oval pedestal with actual fastener heads.
  let geom=new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(.135,0),new T.Vector2(.144,.005),new T.Vector2(.144,.018),new T.Vector2(.132,.024),new T.Vector2(.126,.033),new T.Vector2(0,.033)],56);
  let base=m(geom,M.bronze,[0,0,0],b);base.scale.x=1.45;
  let rim=tor(.132,.0032,0,.024,0,M.edge,b,"y",64);rim.scale.x=1.45;
  for(let j=0;j<6;j++){let a=j/6*Math.PI*2;bolthead(.15*Math.cos(a),.035,.098*Math.sin(a),.008,M.edge,b);}
  b.rotation.y=options.angle||0;if(options.scale)b.scale.setScalar(options.scale);return b;
 }
 // Key table and cabinet preserve the anchor geometry; authentic edge details and restrained saline wear.
 const table=g("hero.key_table"),cab=g("hero.storage_cabinet"),stool=g("hero.stool");
 plate(1.73,.89,.045,-9.90,.816,1.27,M.blue,table,.045);
 // thin oxidized bronze rim wraps the tabletop, real ledge below surface.
 for(let s of [-1,1]){bx(1.66,.032,.015,-9.90,.821,1.27+s*.442,M.edge,table);bx(.015,.032,.81,-9.90+s*.858,.821,1.27,M.edge,table);}
 for(let dx of [-.71,.71])for(let dz of [-.34,.34]){bx(.065,.79,.055,-9.90+dx,.40,1.27+dz,M.blueDark,table);plate(.13,.10,.012,-9.90+dx,.012,1.27+dz,M.steelDark,table,.015);bolthead(-9.9+dx,.028,1.27+dz,.012,M.rust,table);
  for(let k of [-1,1]){let q=rod([-9.90+dx,.67,1.27+dz],[-9.90+dx*.79,.79,1.27+dz+k*.07],.015,M.steelDark,table);}}
 for(let s of [-1,1]){bx(1.50,.043,.043,-9.9,.265,1.27+s*.34,M.blueDark,table);bx(.043,.043,.68,-9.9+s*.71,.265,1.27,M.blueDark,table);for(let j=0;j<7;j++)bolthead(-10.65+j*.245,.82,1.27+s*.45,.008,M.steel,table,"z");}
 plate(.89,.65,.022,-8.47,.009,2.05,M.blueDark,cab,.026);bx(.86,.855,.60,-8.47,.448,2.05,M.blue,cab);plate(.92,.67,.037,-8.47,.89,2.05,M.blue,cab,.027);
 for(let side of [-1,1]){let xx=-8.47+side*.219;bx(.412,.775,.02,xx,.446,1.738,M.blueDark,cab);bx(.398,.761,.028,xx,.446,1.719,M.blue,cab);boxCabHandle(xx-side*.12,.45,1.691,cab);for(let yy of [.15,.72]){let q=cy(.018,.08,xx+side*.18,yy,1.694,M.rust,cab,.018,12);}}
 function boxCabHandle(x,y,z,p){bx(.035,.13,.025,x,y,z,M.steelDark,p);rod([x,y-.04,z-.018],[x,y+.04,z-.018],.010,M.edge,p);}
 for(let j=0;j<18;j++){let x=-8.88+rand()*.82,y=.11+rand()*.70;bx(.003+rand()*.017,.004+rand()*.021,.004,x,y,1.701,M.rust,cab);}
 // Rounded seat, underside support ring, four splayed weathered legs with feet.
 let seat=m(new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(.235,0),new T.Vector2(.253,.015),new T.Vector2(.25,.044),new T.Vector2(.235,.065),new T.Vector2(0,.065)],52),M.wood,[-8.85,.453,.77],stool);
 for(let j=0;j<4;j++){let a=j*Math.PI/2+.4;rod([-8.85+Math.cos(a)*.133,.46,.77+Math.sin(a)*.133],[-8.85+Math.cos(a)*.22,.014,.77+Math.sin(a)*.22],.035,M.wood,stool,.028,12);}
 tor(.166,.020,-8.85,.23,.77,M.wood,stool,"y",40);
 let cabinetBird=createBird("ship.cabinet_bird",hero,{scale:1.02,angle:0});cabinetBird.position.set(-8.47,.935,2.04);
 // Each hollow cylinder retains a real open rim, thick copper wall, separate baseplate and fasteners.
 function holder(i,x,z){
  const base=.865, R=.082, H=.255,p=g("key_holder_"+(i+1),hero);
  p.position.set(x,base,z);plate(.211,.221,.017,0,.002,0,M.bronze,p,.025);plate(.191,.204,.009,0,.019,0,M.edge,p,.022);
  for(let a of [-1,1])for(let d of [-1,1])bolthead(a*.087,.023,d*.086,.008,M.steelDark,p);
  const v=[new T.Vector2(0,.015),new T.Vector2(R-.010,.015),new T.Vector2(R-.006,.021),new T.Vector2(R-.006,H-.011),new T.Vector2(R-.005,H-.004),new T.Vector2(R,H),new T.Vector2(R+.005,H-.006),new T.Vector2(R+.005,.025),new T.Vector2(R+.009,.017),new T.Vector2(R+.008,.013),new T.Vector2(0,.013)];
  let q=m(new T.LatheGeometry(v,64),M.bronze,[0,.022,0],p);q.material.side=T.DoubleSide;
  tor(R-.003,.0039,0,H+.017,0,M.edge,p,"y",64);tor(R+.004,.0042,0,.039,0,M.edge,p,"y",64);
  cy(R-.010,.013,0,.039,0,M.cavity,p,R-.010,44);
  for(let k=0;k<5;k++){let a=(-1.4+rand()*.7);let xx=Math.cos(a)*(R+.006),zz=Math.sin(a)*(R+.006);tube([[xx,.069+rand()*.13,zz],[xx+.001,.078+rand()*.13,zz]],.00085,M.edge,p,8);}
  return p;
 }
 function braidedCord(path,r,par){
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
  m(new T.TubeGeometry(curve,44,r*.63,10,false),M.ropeC,null,par);
  const pts=curve.computeFrenetFrames(72,false);for(let s=0;s<3;s++){let v=[];for(let i=0;i<=72;i++){let t=i/72,p=curve.getPointAt(t),ang=s*2*Math.PI/3+t*2*Math.PI*21;p.addScaledVector(pts.normals[i],Math.cos(ang)*r*.63);p.addScaledVector(pts.binormals[i],Math.sin(ang)*r*.63);v.push(p.toArray());}tube(v,r*.48,[M.ropeA,M.ropeB,M.ropeA][s],par,72);}
 }
 const patterns=[[.006,.013,.005],[.014,.005,.011],[.009,.015,.003],[.003,.009,.016],[.014,.013,.004],[.006,.004,.014]];
 function key(i,x,y,z){
  let q=g("ship.key_"+(i+1),hero);q.position.set(x,y,z);q.rotation.z=(i-2.5)*.028;q.rotation.y=i%2?.045:-.025;
  const s=new T.Shape();s.moveTo(0,.034);s.bezierCurveTo(.025,.034,.032,.016,.025,.000);s.quadraticCurveTo(.021,-.013,.010,-.017);s.lineTo(.010,-.029);
  let yy=-.030;for(let j=0;j<3;j++){s.lineTo(.010+patterns[i][j],yy);s.lineTo(.010+patterns[i][j],yy-.006);s.lineTo(.010,yy-.009);s.lineTo(.010,yy-.013);yy-=.015;}
  s.lineTo(.009,-.084);s.lineTo(.005,-.091);s.lineTo(-.009,-.091);s.lineTo(-.010,-.019);s.quadraticCurveTo(-.028,-.012,-.029,.009);s.bezierCurveTo(-.031,.025,-.020,.034,0,.034);s.closePath();
  const hole=new T.Path();hole.absarc(0,.016,.0082,0,Math.PI*2,true);s.holes.push(hole);
  let k=m(new T.ExtrudeGeometry(s,{depth:.0035,bevelEnabled:true,bevelThickness:.0010,bevelSize:.0011,bevelSegments:2,steps:1,curveSegments:20}),M.steel,[0,0,-.0018],q);
  for(let side of [-1,1]){bx(.0032,.053,.0008,-.004,-.050,side*.0027,M.steelDark,q);tor(.0088,.0009,0,.016,side*.0028,M.edge,q,"z",28);}
  return q;
 }
 for(let i=0;i<6;i++){let x=-10.59+i*.276,z=1.55;holder(i,x,z);let keyY=.865+.103,keyZ=z-.089;
   const d=(i%2===0?-.006:.008);braidedCord([[x+d,.865+.248,z+.043],[x+d,.865+.288,z+.006],[x,.865+.290,z-.032],[x,.865+.271,z-.077],[x+.004,.865+.21,z-.094],[x+d*.5,.865+.168,z-.098],[x,.865+.142,z-.097],[x,.865+.124,z-.095],[x,keyY+.016,keyZ]],.0052,hero);
   // Compact wrapped knot and loop through the key bow hole, distinct curved tails.
   for(let j=0;j<3;j++)tor(.0055,.0023,x,.865+.145+j*.005,z-.096,M.ropeA,hero,"y",18);
   tube([[x,.865+.133,z-.098],[x+.01,.865+.112,z-.099],[x+.006,keyY+.015,z-.09],[x-.005,keyY+.014,z-.089]],.0032,M.ropeB,hero,18);
   key(i,x,keyY,keyZ);
 }
 // Open sewn ledger on tabletop, separate bound cover(s), page layers and slightly curved facing sheets.
 const book=g("hero.open_ledger"),bookX=-9.90,bookZ=1.045;
 plate(.681,.386,.012,bookX,.866,bookZ,M.cover,book,.015);
 plate(.655,.369,.014,bookX,.879,bookZ,M.binding,book,.010);
 for(let i=0;i<8;i++){let dy=.892+i*.002;for(let s of [-1,1]){let q=plate(.316-(i%3)*.001,.353-i*.0007,.0018,bookX+s*.161,dy,bookZ+(i%2)*.0006,i%4===0?M.paperEdge:M.paper,book,.005);q.rotation.z=s*(.008+i*.001);}}
 // Actual legible ledger, not randomly generated glyphs. The geometry and page edges are unchanged.
 function ledgerMat(side){if(typeof document==='undefined')return M.paper;let c=document.createElement('canvas');c.width=512;c.height=560;let q=c.getContext('2d');q.fillStyle='#d8d0bc';q.fillRect(0,0,512,560);q.strokeStyle='#a6a28e';for(let y=60;y<545;y+=43){q.beginPath();q.moveTo(32,y);q.lineTo(480,y);q.stroke()}q.fillStyle='#3f443d';q.font='bold 33px sans-serif';q.fillText(side<0?'领钥登记':'交接须知',32,47);q.font='26px sans-serif';let rows=side<0?['01  陈默 → 阿野','02  周之之 → 程希','03  阿野 → 周之之','04  林序 → 陈默','05  程希 → 纪衡','06  纪衡 → 林序']:['每站只收本站钥匙','靠泊 30 秒','双方在位才验','错交退钥 · 锁 90 秒','录音不能验人','六人共同离场'];rows.forEach((t,i)=>q.fillText(t,37,100+i*62));let m=M.paper.clone();let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;m.map=tx;m.color.set(0xffffff);m.side=T.DoubleSide;return m;}
 // Page surfaces flex from spine toward broad edges; no hard toy-like slabs.
 for(let side of [-1,1]){let p=[],uv=[],idx=[];for(let i=0;i<=12;i++){let f=i/12,x=side*(.006+.317*f),y=.909+.012*Math.sin(f*Math.PI)*Math.exp(-f*1.8)+.002*f;for(let j=0;j<=6;j++){let t=j/6;let z=-.173+t*.346;p.push(bookX+x,y+.001*Math.pow(t-.5,2),bookZ+z);uv.push(side<0?1-f:f,1-t);if(i<12&&j<6){let n=i*7+j;idx.push(n,n+1,n+7,n+1,n+8,n+7);}}}let gg=new T.BufferGeometry();gg.setAttribute("position",new T.Float32BufferAttribute(p,3));gg.setAttribute("uv",new T.Float32BufferAttribute(uv,2));gg.setIndex(idx);gg.computeVertexNormals();M.paper.side=T.DoubleSide;m(gg,ledgerMat(side),null,book);
   tube([[bookX+side*.322,.911,bookZ-.173],[bookX+side*.322,.912,bookZ],[bookX+side*.322,.911,bookZ+.173]],.0009,M.paperEdge,book,10);}
 tube([[bookX,.906,bookZ-.180],[bookX,.911,bookZ],[bookX,.906,bookZ+.18]],.0019,M.binding,book,12);
 // Upgrade both ship-tail bronze birds as the same casting family; retain named original transforms.
 for(const nm of ["ship.gate_bird_-1","ship.gate_bird_1"]){let oldBird=ship.getObjectByName(nm);if(oldBird){let par=oldBird.parent,p=oldBird.position.clone(),r=oldBird.quaternion.clone(),sz=oldBird.scale.clone();par.remove(oldBird);let fresh=createBird(nm,par);fresh.position.copy(p);fresh.quaternion.copy(r);fresh.scale.copy(sz);}}
 // Batch static sibling meshes per material only, retaining all interactable named groups.
 function batch(parent){
  parent.children.slice().forEach(c=>{if(c.isGroup)batch(c);});
  const bs=new Map();for(let c of parent.children.slice()){if(!c.isMesh||c.isInstancedMesh||c.name||Array.isArray(c.material)||!c.geometry.attributes.position||!c.geometry.attributes.normal)continue;let key=c.material.uuid+"|"+c.castShadow+"|"+c.receiveShadow;if(!bs.has(key))bs.set(key,[]);bs.get(key).push(c);}
  for(let xs of bs.values()){if(xs.length<3)continue;let p=[],n=[],uv=[],idx=[],N=0;
   for(let o of xs){o.updateMatrix();let a=o.geometry.attributes,nm=new T.Matrix3().getNormalMatrix(o.matrix);
    for(let i=0;i<a.position.count;i++){let v=new T.Vector3().fromBufferAttribute(a.position,i).applyMatrix4(o.matrix),vn=new T.Vector3().fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();p.push(v.x,v.y,v.z);n.push(vn.x,vn.y,vn.z);if(a.uv)uv.push(a.uv.getX(i),a.uv.getY(i));else uv.push(0,0);}
    if(o.geometry.index)for(let i=0;i<o.geometry.index.count;i++)idx.push(N+o.geometry.index.getX(i));else for(let i=0;i<a.position.count;i++)idx.push(N+i);N+=a.position.count;}
   let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(p,3));geo.setAttribute("normal",new T.Float32BufferAttribute(n,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);let out=new T.Mesh(geo,xs[0].material);out.name="hero.static_batch";out.castShadow=xs[0].castShadow;out.receiveShadow=xs[0].receiveShadow;for(let q of xs){parent.remove(q);q.geometry.dispose();}parent.add(out);
  }
 }
 batch(hero);for(const name of ["ship.gate_bird_-1","ship.gate_bird_1"]){const b=ship.getObjectByName(name);if(b)batch(b);}
 return {group:hero,birds:[ship.getObjectByName("ship.cabinet_bird"),ship.getObjectByName("ship.gate_bird_-1"),ship.getObjectByName("ship.gate_bird_1")],keys:Array.from({length:6},(_,i)=>ship.getObjectByName("ship.key_"+(i+1))),holders:Array.from({length:6},(_,i)=>ship.getObjectByName("key_holder_"+(i+1)))};
};
})();
