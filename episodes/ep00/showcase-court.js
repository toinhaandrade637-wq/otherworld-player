import {makeSeated,seatDepths} from './lens/roles.js?v=r20';
// A single open-topped rotunda for the three-room overview. All dimensions are metres.
export function court(K,root,{setTable=true}={}){
 const {T,group,mesh,box,cyl,ball,rod,tube,mat,tex,shade,glow,light}=K;
 const {PI,sin,cos,abs,hypot,asin,sqrt}=Math, tau=PI*2, sides=[-1,1], doors=new Map();
 const finish=(name,...p)=>mat('showcase court / '+name,...p);
 const brass=finish('gilt',0xe8ad69,.29,.64,'metal'), copper=finish('copper',0xa55938,.33,.61,'metal'),
  ebony=finish('column',0x24161b,.29,.35,'marble',2),wood=finish('rosewood',0x43191d,.4,.1,'wood',2),
  wall=finish('porphyry',0x61181c,.53,.12,'marble',3),rim=finish('cut stone',0x79665a,.67,.09,'stone',2),
  dark=finish('antique bronze',0x44282a,.39,.43,'metal'),wine=finish('drapery',0x770c22,.76,.03,'velvet',3),
  cloth=finish('velour',0x631022,.71,.06,'velvet',2),paper=finish('parchment',0xffe2ae,.7,0,'paper'),
  pin=finish('ink',0x211016,.58,0),ember=new T.MeshBasicMaterial({color:new T.Color(3.75,1.67,.39)}),
  amber=new T.MeshBasicMaterial({color:new T.Color(1.63,.47,.095)});
 wine.side=cloth.side=wall.side=T.DoubleSide;
 const people=group(root),flames=[];people.name='seated guests';people.userData.live=true;
 const roof=group(root);roof.name='walk vault and lintels';roof.userData.live=true;roof.visible=false;
 function grid(parent,material,n,m,point){
  const g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position,uv=g.attributes.uv;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const [x,y,z,u=i/n,v=1-j/m]=point(i/n,j/m),k=j*(n+1)+i;
   p.setXYZ(k,x,y,z);uv.setXY(k,u,v);
  }
  g.computeVertexNormals();
  return mesh(parent,g,material);
 }
 const polar=(a,r,y=0)=>group(root,sin(a)*r,y,cos(a)*r,a+PI);
 function sweep(parent,m,r0,r1,y0,y1,start,end,n=24){
  // Follow one profile edge from bottom to top (or outside to inside on a cap).
  if(y1>y0&&r0<11.2)[end,start]=[start,end];
  return grid(parent,m,n,1,(u,v)=>{
   const a=start+(end-start)*u,r=r1+(r0-r1)*v;
   return [r*sin(a),y1+(y0-y1)*v,r*cos(a)];
  })
 }
 function turned(parent,m,x,z,profile,n=16){
  return mesh(parent,new T.LatheGeometry(profile.map(([h,r])=>new T.Vector2(r,h)),n),m,x,0,z);
 }
 function trim(parent,m,x,y,z,r,w,n=24){
  return mesh(parent,new T.TorusGeometry(r,w,5,n),m,x,y,z);
 }
 // Real marble normals and roughness remain at stone scale. The brass marquetry,
 // seams and soft pools of candle bounce share a single metre-aligned colour map.
 let randomState=29041;
 const random=()=>((randomState=Math.imul(randomState,1664525)+1013904223>>>0)/4294967296);
 const size=K.compact?1024:1536, floor=finish('inlaid marble',0xffffff,.41,.19,'marble',8).clone();
 floor.map=tex(size,size,(c,w)=>{
  c.translate(w/2,w/2);c.scale(w/23,w/23);
  const wash=(x,z,r,start,end)=>{
   const g=c.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,start);g.addColorStop(1,end);
   c.fillStyle=g;c.fillRect(x-r,z-r,2*r,2*r);
  };
  const line=(color,t,...pts)=>{
   c.beginPath();c.moveTo(...pts[0]);
   for(const p of pts.slice(1))c.lineTo(...p);
   c.lineWidth=t;c.strokeStyle=color;c.stroke();
  };
  c.fillStyle='#611824';c.fillRect(-12,-12,24,24);
  wash(0,0,11.7,'#782332','#270913');
  for(let i=0;i<62;i++)wash(random()*20-10,random()*20-10,random()*3+.5,i%2?'#eb9c7e17':'#15060e1a','#3d141100');
  for(let i=0;i<570;i++){
   const x=random()*22-11,z=random()*22-11,pts=[[x,z]];
   for(let j=1;j<17;j++)pts.push([x+.078*j+.1*sin(i+j*.45),z+.047*j+.034*random()+.08*sin(i-j*.58)]);
   line(i%3?'#bc826e43':'#260b1683',.008+random()*.014,...pts);
  }
  for(let i=0;i<11500;i++){
   const x=random()*22-11,z=random()*22-11;
   c.fillStyle=i%4?'#ffd3a141':'#3b0e1a80';c.fillRect(x,z,.015+random()*.043,.012+random()*.013);
  }
  for(let j=0;j<4;j++){
   c.rotate(PI/2);
   for(let s of sides){
    wash(s*5.05,8.24,1.46,'#ff9e575f','#fe763400');
    wash(s*8.24,5.05,1.46,'#ff93455f','#fe763400');
    wash(s*3.76,9.71,1.32,'#100408da','#15070a00');
   }
   for(let i=-3;i<=3;i++)line('#efb76f56',.018,[0,3.98],[i*.54,10.98]);
  }
  for(let i=0;i<32;i++){
   c.rotate(tau/32);line('#2a0a14b0',.045,[0,2.9],[0,11.3]);line('#e9b68c93',.021,[.012,3],[.012,11]);
   line('#eab1784e',.017,[0,9],[.42,9.56],[0,10.1],[-.42,9.56],[0,9]);
  }
  for(const r of [2.95,3.04,4.17,6.1,7.92,8,8.98,10.11,10.22,10.76]){
   c.lineWidth=r===8?.042:.025;c.strokeStyle='#e9b58896';c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
  }
  const ao=c.createRadialGradient(0,0,8.9,0,0,11.5);
  ao.addColorStop(0,'#10020900');ao.addColorStop(.65,'#10020936');ao.addColorStop(1,'#100209e3');
  c.fillStyle=ao;c.fillRect(-12,-12,24,24);
 });
 // Trim the tile edge to the three closed door planes so it cannot bleed onto a bridge.
 grid(root,floor,164,1,(u,v)=>{
  const a=u*tau,r=v*Math.min(11.34,10.94/Math.abs(sin(a)),10.94/-Math.min(-.01,cos(a)),11.08/Math.max(.01,cos(a)));
  const x=r*sin(a),z=r*cos(a);return [x,0,z,.5+x/23,.5-z/23];
 });
 sweep(root,ebony,11.28,11.28,-.48,-.01,0,tau,128);
 // Four true curved wall quadrants, upholstered bays, gilt panelling and stone coping.
 const posts=[];
 function column(g,h=5.86){
  turned(g,ebony,0,0,[[0,.46],[.12,.46],[.17,.39],[.3,.39],[.39,.33],[.53,.31],[h-.5,.29],[h-.42,.32],[h-.12,.43],[h,.43]]);
  for(const [y,r,d] of [[.06,.48,.065],[.3,.41,.059],[.51,.34,.042],[h-.49,.33,.049],[h-.16,.44,.062]])
   cyl(g,copper,0,y,0,r,r,d,16);
  for(const y of [.37,h-.4])cyl(g,brass,0,y,0,.348,.348,.028,16);
  cyl(g,rim,0,h+.04,0,.47,.47,.1,12);
 }
 function candles(g,scale=1){
  g.scale.setScalar(scale);
  turned(g,copper,0,0,[[0,.19],[.04,.22],[.1,.18],[.18,.064],[.94,.031],[1.04,.08],[1.16,.04],[1.22,.12]],10);
  for(const s of [-1,0,1]){
   const x=s*.21,y=s?1.18:1.34;
   if(s)tube(g,brass,[[0,.94,0],[x,.995,0],[x,y,0]],.024,6,5);
   else cyl(g,brass,0,1.26,0,.03,.03,.16,8);
   cyl(g,brass,x,y,0,.092,.047,.066,8);
   cyl(g,paper,x,y+.16,0,.049,.052,.27,8);
   ball(g,ember,x,y+.36,0,.034,.093,.034,7);
  }
  flames.push(glow(g,0,1.54,.02,0xff8a35,1.63,.72));
 }
 function curtain(g,sign,height=5.64){
  grid(g,wine,22,12,(u,v)=>{
   const k=Math.sin(PI*v)**2,f=.039*cos(u*40+v*1.1);
   return [sign*((u-.5)*(1.55-.85*k)+.21*k),height*(1-v)+.07,.18+f*(2+v)+.24*k];
  });
  const tie=cyl(g,copper,.21*sign,2.55,.42,.397,.397,.084,16);
  tie.scale.z=.19;
  rod(g,brass,[0,2.56,.49],[.12*sign,2.04,.51],.015,.026,6);
  cyl(g,brass,.12*sign,1.96,.51,.023,.063,.16,8);
 }
 const opening=asin(2.18/11.13);
 for(let q=0;q<4;q++){
  const a=q*PI/2+opening,b=(q+1)*PI/2-opening,mid=(a+b)*.5;
  for(const [m,r0,r1,y0,y1] of [
   [wall,11.1,11.1,-.12,6.12],[dark,11.5,11.5,-.46,6.12],[rim,11.5,11.1,6.12,6.12],
   [wood,10.99,10.99,0,1.13],[ebony,10.88,10.88,0,.24],[brass,10.87,10.87,.24,.28],
   [copper,11,10.84,1.12,1.17],[amber,10.88,10.88,1.17,1.27],[brass,10.86,10.86,1.27,1.31],
   [ebony,11.1,10.74,5.55,5.87],[brass,10.73,10.73,5.87,5.94],[wood,10.73,10.73,5.94,6.1],[rim,11.12,10.72,6.13,6.13],
   [copper,11.44,11.41,6.137,6.137],[dark,10.84,10.79,6.138,6.138],[brass,10.78,10.75,6.143,6.143]
  ])sweep(root,m,r0,r1,y0,y1,a,b);
  for(let j=0;j<26;j++){
   const joint=polar(a+(b-a)*j/26,11.121);
   box(joint,dark,0,6.14,0,.022,.012,.743);
   box(joint,dark,.122,6.14,0,.04,.013,.04,PI/4);
  }
  for(let j=0;j<=16;j++){
   const angle=a+(b-a)*j/16;
   box(polar(angle,10.965),copper,0,.69,0,.04,.89,.053);
   if(j%4===0)box(polar(angle,11.066),copper,0,3.37,0,.033,4.11,.052);
  }
  for(const s of sides){
   const angle=mid+s*.418,p=polar(angle,10.48);
   column(p);posts.push([p.position.x,p.position.z,.72]);
   curtain(polar(angle+s*.095,10.82),s);
   const lamp=polar(mid+s*.247,10.15);
   candles(lamp,1.16);
   posts.push([lamp.position.x,lamp.position.z,.53]);
   shade(polar(mid+s*.247,10.15),0,.008,0,.85,.81,.84);
  }
  grid(root,wine,42,14,(u,v)=>{
   const a=mid+(u-.5)*1.09,w=sin(PI*u),r=10.57-.095*cos(v*26+1.63*w)-.17*sin(v*PI);
   return [r*sin(a),5.98-v*(.48+1.1*w)-.53*w,r*cos(a)];
  });
  const fringe=Array.from({length:19},(_,i)=>{
   const u=i/18,a=mid+(u-.5)*1.09;
   return [10.54*sin(a),5.49-1.63*sin(u*PI),10.54*cos(a)];
  });
  tube(root,brass,fringe,.023,30,5);light(root,9.2*sin(mid),2.3,9.2*cos(mid),0xff8833,9,6);
  const cartouche=polar(mid,10.978);
  box(cartouche,ebony,0,2.895,0,.77,.77,.059,0).rotation.z=PI/4;
  trim(cartouche,copper,0,2.899,.069,.387,.046,24);
  trim(cartouche,brass,0,2.899,.069,.305,.019,24);
  for(let i=0;i<8;i++){
   const a=tau*i/8;
   ball(cartouche,copper,.154*sin(a),2.899+.154*cos(a),.102,.039,.109,.047,7).rotation.z=-a;
  }
 }
 // Each jamb is a rigid hinge. Both leaves swing towards the court, clear of the bridge rails.
 const load=new T.TextureLoader(),reliefs=[];
 function relief(name){
  const url=new URL('./art/'+name+'.webp',import.meta.url).href;
  let map;
  if(setTable)map=load.load(url);
  else reliefs.push(new Promise((resolve,reject)=>{map=load.load(url,resolve,undefined,reject)}));
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=K.compact?1:4;
  return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffdcb5,emissiveIntensity:.24,
   color:new T.Color(1.42,1.25,1.19),roughness:.41,metalness:.31,side:T.DoubleSide,bumpMap:map,bumpScale:.021});
 }
 function arch(g,name){
  const main=name==='main',r=2,spring=3.18,high=spring+r,leaves=[],art=name&&relief(name);
  // Cut only the lintel above each side door in the overhead view. The lower
  // jambs, turnable leaves and threshold remain visible in either mode.
  const cap=name&&!main?group(roof,g.position.x,0,g.position.z,g.rotation.y):g;
  function arc(sign,delta){
   return Array.from({length:21},(_,i)=>{
    const a=i*PI/40;
    return [sign*(r+delta)*cos(a),spring+(r+delta)*sin(a)*(1-.16*cos(a))];
   });
  }
  function solid(parent,m,points,z,d){
   const shape=new T.Shape(points.map(p=>new T.Vector2(...p)));shape.closePath();
   mesh(parent,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}),m,0,0,z);
  }
  for(const s of sides){
   const pts=arc(s,0);
   solid(cap,wall,[[0,6.13],[s*2.5,6.13],[s*2.5,spring],...pts],-.43,.59);
   box(g,wall,s*2.25,spring*.5,-.135,.5,spring,.59);
   box(g,dark,s*2.24,spring*.5,.24,.48,spring,.24);
   for(const y of [.49,.7,3.15])box(g,copper,s*2.258,y,.405,.53,.034,.049);
   solid(cap,dark,[...pts,...arc(s,.48).reverse()],.12,.24);
   for(const [w,k,m] of [[.036,.056,brass],[.135,.036,copper],[.38,.061,copper],[.472,.023,brass]]){
    cyl(g,m,s*(r+w),spring/2,.365,k,k,spring,8);
    tube(cap,m,arc(s,w).map(([x,y])=>[x,y,.365]),k,21,6);
   }
   for(let j=0;j<19;j++){
    const [x,y]=j<9?[s*2.252,.3+j*.33]:arc(s,.25)[(j-9)*2];
    const jewel=box(j<9?g:cap,brass,x,y,.37,.099,.099,.043);jewel.rotation.z=PI/4;
   }
   if(!name)continue;
   const hinge=group(g,s*r,0,0),leaf=group(hinge,-s*r,0,0);
   if(!main){hinge.userData.live=true;leaves.push([hinge,s]);hinge.name=name+' hinge';}
   solid(leaf,wood,[[s*.006,.023],[s*1.99,.023],...arc(s,-.011)],-.098,.196);
   for(const dir of main?[1]:sides){
    grid(leaf,art,24,3,(u,v)=>{
     const x=s*(.009+1.971*u),k=abs(x)*.5;
     const y=.038+(spring+2*sqrt(1-k*k)*(1-.16*k)-.064)*(1-v);
     return [x,y,dir*.105,.5+x/4,y/high];
    });
    box(leaf,copper,s*.038,2.55,dir*.133,.049,5.07,.037);
    box(leaf,copper,s*1,.125,dir*.133,1.94,.059,.052);
    if(!main){
     for(const y of [1.02,1.54])rod(leaf,copper,[s*.2,y,.11*dir],[s*.2,y,.24*dir],.042,.045,8);
     rod(leaf,brass,[s*.2,1.02,.24*dir],[s*.2,1.54,.24*dir],.034,.036,8);
    }
   }
   for(const y of [.54,1.91,2.83])cyl(leaf,brass,s*1.95,y,.116,.056,.062,.21,8);
  }
  if(main){
   rod(g,copper,[0,2.38,.11],[0,2.38,.257],1.23,1.22,44);
   mesh(g,new T.CircleGeometry(1.19,54),relief('seal'),0,2.38,.262);
   trim(g,brass,0,2.38,.265,1.21,.041,54);
  }
  if(name&&!main)doors.set(name==='garden'?-1:1,leaves);
  box(cap,rim,0,6.164,0,4.99,.082,.85);
  for(let i=-4;i<5;i++)box(cap,dark,i*.501,6.206,0,.024,.009,.849);
  for(const s of sides)box(cap,copper,0,6.209,s*.371,4.95,.007,.034);
  box(g,dark,0,-.04,0,4.3,.1,.82);
  for(const z of [-.291,-.232,.232,.291])box(g,brass,0,.014,z,4.01,.011,.024);
 }
 arch(group(root,0,0,-11),'main');
 for(const s of sides)arch(group(root,s*11,0,0,-s*PI/2),s<0?'garden':'museum');
 arch(group(root,0,0,11,PI));
 // The south approach is open up to the landing. Its floor joins exactly at the sill.
 box(root,wall,0,-.135,16.65,5.24,.256,11.28);
 box(root,cloth,0,.001,16.84,3.16,.014,10.93);
 for(const s of sides){
  box(root,wall,s*2.53,2.96,16.84,.38,6.16,11.3);
  box(root,rim,s*2.53,6.089,16.84,.49,.1,11.3);
  box(root,wood,s*2.3,.54,16.84,.15,1.08,11.3);
  for(const x of [1.42,1.51])box(root,brass,s*x,.011,16.84,.032,.005,10.93);
  for(const y of [.16,1.08,5.45])box(root,copper,s*2.2,y,16.84,.18,.076,11.3);
  for(const z of [12.15,15.18,18.21,21.28]){
   const p=group(root,s*2.2,0,z);p.scale.set(.7,1,.7);column(p);
   candles(group(root,s*1.9,1.62,z,-s*PI/2),.68);
   box(root,dark,s*2.05,1.55,z,.62,.11,.47);
  }
  for(const z of [13.68,16.7,19.73])curtain(group(root,s*2.32,0,z,-s*PI/2),s);
 }
 box(root,wood,0,2.98,22.33,4.97,6.1,.26);
 for(let i=-4;i<=4;i++)curtain(group(root,.52*i,0,22.18,PI),i%2?1:-1);
 // Beyond the sealed northern gate a short continuation of the central axis.
 box(root,wall,0,-.14,-14.81,5.24,.26,7.54);
 box(root,cloth,0,0,-14.85,3.08,.014,7.21);
 for(const s of sides){
  box(root,wall,2.52*s,3,-14.8,.39,6.13,7.63);
  box(root,rim,2.52*s,6.1,-14.8,.49,.09,7.63);
  for(const x of [1.38,1.48])box(root,copper,s*x,.011,-14.85,.048,.007,7.2);
  for(const z of [-12.15,-14.94,-17.72]){
   const p=group(root,s*2.2,0,z);p.scale.set(.7,1,.7);column(p);
   candles(group(root,s*1.74,0,z,-s*PI/2),.84);
  }
  for(const z of [-13.51,-16.34])curtain(group(root,s*2.32,0,z,-s*PI/2),s);
 }
 box(root,wood,0,3,-18.5,4.95,6.11,.24);
 for(const y of [.1,1.16,5.6])box(root,copper,0,y,-18.33,4.66,.08,.18);
 for(const x of [-1.9,-1,0,1,1.9])curtain(group(root,x,0,-18.3),x<0?-1:1);
 // A shallow ribbed dome rises from the cornice to a gilded oculus. The roof
 // never casts an exterior shadow through the cutaway when cameras change.
 const vault=finish('vault lining',0x42191a,.59,.18,'wood',3);
 vault.side=T.DoubleSide;
 function domePoint(a,v,d=0){
  const r=1.26+9.96*cos(v*PI*.5);
  return [r*sin(a),5.81+4.31*sin(v*PI*.5)-d,r*cos(a)];
 }
 grid(roof,vault,120,16,(u,v)=>domePoint(tau*u,v));
 for(let j=0;j<48;j++){
  const pts=Array.from({length:14},(_,i)=>domePoint(j*tau/48,i/13,.015));
  tube(roof,j%3?copper:brass,pts,j%3?.052:.091,14,6);
 }
 for(const [r,y,w,m] of [[10.78,5.85,.128,dark],[10.74,5.93,.044,brass],[1.39,10.02,.136,copper],[1.228,10.02,.049,brass]]){
  trim(roof,m,0,y,0,r,w,r>2?112:40).rotation.x=PI/2;
 }
 cyl(roof,ember,0,10.125,0,1.32,1.32,.041,44);
 for(const s of sides)for(const b of sides){
  const [x,,z]=strandAnchor(s,b);
  rod(roof,dark,[x*1.11,6.12,z*1.3],[x*1.11,10.01,z*1.3],.012,.012,6);
 }
 // The approach has its own barrel vault, below the height of the dome.
 function barrel(u,z){
  const a=u*PI;
  return [2.41*cos(a),4.05+1.98*sin(a),z];
 }
 grid(roof,vault,24,6,(u,v)=>barrel(u,10.94+11.55*v));
 for(const z of [11.48,12.16,15.18,18.21,21.28,22.3]){
  tube(roof,copper,Array.from({length:17},(_,i)=>barrel(i/16,z)),.074,20,6);
 }
 box(roof,vault,0,6.12,-14.73,5.09,.09,7.63);
 roof.traverse(o=>{o.castShadow=false});
 // The long table and its six places stay fixed when the occupants are hidden.
 const dieContact=group(root);
 if(setTable){
 const table=group(root);
 const minSeatClearance=x=>Math.min(abs(x+1.72),abs(x),abs(x-1.72));
 shade(table,0,.008,0,5.5,8.27,.84);
 box(table,wood,0,.6895,0,2.27,.12,5.86);
 for(const x of sides)for(const z of sides){
  turned(table,wood,x*.94,z*2.69,[[0,.107],[.09,.11],[.14,.075],[.47,.059],[.57,.12],[.63,.1]],10);
 }
 for(const s of sides){
  for(const end of [true,false]){
   const g=group(table,end?0:s*1.13,0,end?s*2.92:0,end?(s===1?0:PI):s*PI/2),d=end?2.27:5.83;
   grid(g,cloth,end?40:180,6,(u,v)=>{
    const local=(u-.5)*d;
    const recess=minSeatClearance(local);
    const f=end?1:T.MathUtils.smoothstep(recess,.43,.78);
    return [local,.738-v*(.065+.615*f),.007+v*(.048+.032*cos(tau*u*(end?9:23)))];
   });
   box(g,brass,0,.7355,.013,d,.028,.017);
  }
 }
 box(table,cloth,0,.7525,0,2.29,.025,5.87);
 // The dice prop is loaded separately. Its contact patches only appear
 // once the actual project model is present on this .765 m tabletop.
 table.add(dieContact);
 dieContact.visible=false;dieContact.userData.live=true;
 shade(dieContact,0,.7654,0,.35,.28,.52);
 shade(dieContact,0,.7657,0,.141,.091,.74);
 const vermilion=finish('lacquer pen',0xb21816,.31,.035,'wood');
 const damp=finish('page undercut',0x8a653e,.82,.04,'paper');
 const ochre=finish('leaf edge',0xd4b582,.82,.01,'paper');
 const cane=finish('bamboo slips',0xb48a55,.63,.01,'wood');
 const book=group(table,0,.765,2.10,-.037);
 const register=group(table,0,.765,-2.14,PI+.06);
 // The open binding has a fixed spine. Flexible pages curve into the gutter.
 box(book,wood,0,.008,0,.719,.016,.506);
 box(book,vermilion,0,.017,0,.70,.0035,.491);
 for(const i of sides){
  const sheet=group(book,i*.169,.019,0);
  box(sheet,ochre,0,.015,0,.333,.03,.468);
  for(let j=0;j<6;j++){
   box(sheet,damp,0,.003+j*.0049,0,.334+j*.0001,.00047,.4688+j*.00012);
  }
  const print=finish('register leaf '+i,0xe2d2b0,.86,0,'paper');
  print.map=tex(512,704,c=>{
   c.fillStyle='#fff7e5';c.fillRect(0,0,512,704);
   c.strokeStyle='#ae7d4f';c.lineWidth=2;c.strokeRect(39,45,434,615);
   c.strokeRect(46,52,420,601);
   c.strokeStyle='#ac885fa1';c.lineWidth=1.6;
   for(let k=1;k<12;k++)c.strokeRect(46+k*35,52,.1,601);
   c.fillStyle='#352821';c.font='500 24px serif';c.textAlign='center';
   for(const [k,ch] of Array.from(i===1?'万界骰庭':'人间乐园').entries())c.fillText(ch,448,100+k*33);
   c.strokeStyle='#a02123';c.lineWidth=4;c.strokeRect(69,572,53,54);
   c.fillStyle='#a02123';c.font='34px serif';c.fillText('庭',96,610);
  });
  const leaf=grid(sheet,print,24,4,(u,v)=>{
   const q=i<0?1-u:u;
   return [(u-.5)*.337,.0306+.009*sin(q*PI)+.0016*q+.0011*cos(v*PI),.472*(v-.5)];
  });
  leaf.material.side=T.DoubleSide;
 }
 box(book,vermilion,0,.050,.029,.011,.002,.533);
 for(const s of sides)for(const t of sides){
  box(book,brass,.341*s,.018,.245*t,.034,.003,.006);
  box(book,brass,.355*s,.018,.228*t,.006,.003,.04);
 }
 for(let i=0;i<18;i++){
  const x=(i-8.5)*.029;
  box(register,i%4===0?ochre:cane,x,.007,0,.028,.014,.331);
  box(register,dark,x,.0144,-.055,.003,.0009,.072+(i*7%6)*.012);
 }
 for(const z of [-.113,.111])rod(register,vermilion,[-.262,.015,z],[.262,.015,z],.003,.003,8);
 // A brush lies flat on the velvet. Brass bands and the taper have their own profiles.
 const pen=group(table,.415,.765,2.105,-.19);
 rod(pen,vermilion,[0,.009,-.14],[0,.009,.092],.009,.009,12);
 for(const z of [-.132,-.121,.073,.085])rod(pen,brass,[0,.009,z],[0,.009,z+.004],.0094,.0094,10);
 rod(pen,ebony,[0,.009,.092],[0,.009,.101],.009,.008,10);
 rod(pen,pin,[0,.009,.101],[0,.002,.139],.008,.0009,12);
 shade(pen,.002,-.004,0,.045,.391,.64);
 // The seat, the open space under the table and arm positions use the
 // same dimensions as the tabletop lens study. Leave people in their own
 // live group so hiding them also excludes their meshes from shadow passes.
 const halfWidth=2.29/2;
 const finialGeometry=new T.LatheGeometry([
  [0,.031],[.024,.042],[.031,.042],[.036,.035],[.051,.028],[.071,.043],[.081,.034],
  [.091,.018],[.108,.017],[.113,.03],[.12,.03],[.127,.02],[.141,.018],[.152,.001]
 ].map(([y,r])=>new T.Vector2(r,y)),18);
 let index=0;
 const castOrder=[1,0,2,5,4,3];
 for(const s of sides)for(const z of [1.72,0,-1.72]){
  const role=castOrder[index++],edge=seatDepths[role],sx=halfWidth+edge;
  const g=group(root,s*sx,0,z,-s*PI/2);
  shade(g,0,.008,0,1.39,1.47,.84);
  box(g,wood,0,.36,-.035,.75,.08,.52);
  box(g,wine,0,.425,-.035,.692,.05,.51);
  box(g,wood,0,.952,-.32,.737,1.196,.084);
  box(g,wine,0,.967,-.272,.639,1.082,.064);
  box(g,brass,0,1.552,-.316,.737,.019,.082);
  const cornice=Array.from({length:21},(_,q)=>[q*.032-.32,1.535+.052*cos((q-10)*.157),-.268]);
  tube(g,wood,cornice,.026,48,8);
  tube(g,brass,cornice.map(([x,y,z])=>[x,y-.016,z+.021]),.006,44,6);
  for(const s of sides){
   box(g,brass,s*.302,.981,-.236,.006,1.046,.009);
   box(g,wood,s*.327,.981,-.243,.044,1.132,.04);
  }
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
   const x=(col-1.5)*.137+(row%2?.026:-.026),y=.83+row*.174;
   ball(g,dark,x,y,-.239,.013,.013,.005,12);
  }
  for(const a of sides){
   box(g,wood,a*.358,.59,-.06,.058,.05,.535);
   for(const b of sides){
    const h=b>0?.58:1.573,legZ=b>0?.184:-.294;
    cyl(g,wood,.339*a,h*.5,legZ,.041,.032,h,8);
    cyl(g,brass,.339*a,.042,legZ,.048,.045,.079,8);
    if(b<0)mesh(g,finialGeometry,brass,.339*a,h,legZ);
    else cyl(g,brass,.339*a,h+.026,legZ,.033,.036,.016,12);
   }
   for(const y of [.92,1.14,1.36])ball(g,brass,.241*a,y,-.366,.026,.026,.017,7);
  }
  const seat=group(people,s*sx,0,z,-s*PI/2);
  const body=makeSeated(T,role);
  seat.add(body);
  // Contact patches live under the actor, not the table. Sample the actual
  // white mesh within 24 mm of the tabletop, so only resting limbs occlude it.
  const low=new Map(),v=new T.Vector3();
  body.updateMatrixWorld(true);
  body.traverse(o=>{
   if(!o.isMesh)return;
   const pos=o.geometry.attributes.position;
   for(let k=0;k<pos.count;k++){
    v.fromBufferAttribute(pos,k).applyMatrix4(o.matrixWorld);
    if(v.z<edge||v.y<.761||v.y>.789)continue;
    const cell=Math.round(v.x/.067)+'/'+Math.round(v.z/.067);
    if(!low.has(cell)||low.get(cell).y>v.y)low.set(cell,v.clone());
   }
  });
  // shade() adds 5 mm to the plane height. Keep the footprint inside
  // this seat’s table edge, including when the sitter is pulled closer.
  for(const v of low.values()){
   const radius=Math.min(.079,.027+.66*(v.z-edge));
   shade(seat,v.x,.7605,Math.max(v.z,edge+radius),.142,2*radius,.42);
  }
 }
 // Keep the clay studies neutral in the copper-lit hall. Vertex occlusion
 // and light intensity survive the desaturation, including the facial detail.
 people.traverse(o=>{
  if(!o.isMesh||o.userData.contact)return;
  let parent=o.parent;
  while(parent&&parent!==people&&!parent.userData.placeholder)parent=parent.parent;
  if(!parent?.userData.placeholder)return;
  const m=o.material;m.userData.clay=true;
  m.color.setHex(0xd8d8d8);
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight=vec3(dot(outgoingLight,vec3(.2126,.7152,.0722)));\n#include <opaque_fragment>');
  };
 });
 }
 // A continuous three-dimensional figure eight. The crossing strands sit at different heights.
 const pendant=group(root,0,3.13,0);
 // Keep the suspension and both loops together for overhead table cutaways.
 if(setTable)pendant.userData.live=true;
 function strand(t){return [1.06*sin(t),.112*cos(t),.43*sin(2*t)]}
 function strandAnchor(s,b){return strand((s>0?1:-1)*(b>0?PI/3:PI*2/3))}
 const path=Array.from({length:84},(_,i)=>strand(i*tau/84));
 tube(pendant,brass,path,.081,112,10,true);
 for(let i=0;i<66;i++){
  const t=i*tau/66,p=strand(t),v=new T.Vector3(...strand(t+.01)).sub(new T.Vector3(...p)).normalize();
  const band=trim(pendant,copper,...p,.08,.008,9);
  band.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v);
 }
 for(const s of sides)for(const b of sides){
  const [x,y,z]=strandAnchor(s,b);
  rod(pendant,dark,[x,y,z],[x*1.11,3,z*1.3],.012,.012,6);
  ball(pendant,brass,x,y+.082,z,.043,.042,.043,7);
 }
 return {people,roof,pendant,dieContact,reliefs,
  setDoor(side,t){
   const pair=doors.get(side);
   if(pair)for(const [hinge,s] of pair)hinge.rotation.y=s*Math.min(1,Math.max(0,t))*PI*.495;
  },
  ground(x,z){
   const u=abs(x),v=abs(z);
   if(u>8.68&&v>1.4&&v<2.5&&Math.abs(doors.get(x<0?-1:1)[0][0].rotation.y)>1.47)return null;
   if(u<=11.15&&u>9.86&&v<=1.4)return 0;
   if(u<1.64&&z>=9.8&&z<=21.53)return 0;
   if(hypot(x,z)>10.29||u<2.26&&v<3.21)return null;
   for(const [px,pz,r] of posts)if(hypot(x-px,z-pz)<r)return null;
   return 0;
  },
  update(t){
   for(let i=0;i<flames.length;i++){
    const k=1.63+.075*sin(i*4.36+t*5.34)+.037*sin(i*1.4+t*16.3);
    flames[i].scale.set(k,k,1);
   }
  }
 };
}
