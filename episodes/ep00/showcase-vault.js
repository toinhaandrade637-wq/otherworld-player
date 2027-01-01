// The western threshold, stacks and helical stair share a single local coordinate system.
// Angles start at the west door and increase towards the north gallery.
export function vault(K,root){
 const {T,mat,group,mesh,cyl,rod,box,ring,ball,light,glow}=K;
 const pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos;
 const bay=tau/20,step=tau/96,landing=step*5,finish=step*134,inner=3.54,outer=6.05;
 const pt=(a,r,y)=>[-r*cos(a),y,-r*sin(a)];
 const station=(a,r,y=0)=>group(root,...pt(a,r,y),-pi/2-a);
 const slab=mat('limestone',0x7b9398,.72,.03,'stone',1.1);
 const stone=mat('slate',0x61757e,.65,.08,'stone',1);
 const paving=mat('flag',0x708790,.74,.02,'stone',.62);
 const edge=mat('cut stone',0x95a5a4,.59,.05,'stone',.95);
 const brick=mat('wet brick',0x4d656f,.72,.06,'brick',1.45);
 const base=mat('deep masonry',0x283f47,.65,.1,'brick',1.6);
 const joint=mat('recess',0x17242a,.9,0,'stone',.8);
 const black=mat('blackened bronze',0x344146,.49,.64,'metal');
 const copper=mat('aged copper',0xad7040,.4,.67,'metal');
 const gold=mat('gilded relief',0xe3b173,.34,.65,'metal');
 const oak=mat('library oak',0x503227,.61,.11,'wood');
 const spines=[0x644035,0x375059,0x86583b,0x43272b,0x66664e].map(c=>mat('leather binding',c,.7,.04,'wood',.42));
 const lamp=new T.MeshBasicMaterial({color:0xffce84,toneMapped:false});
 const pearl=mat('enamel',0xe4cd95,.35,.2);
 const water=mat('ink pool',0x0d3945,.17,.43,'stone',2.7);
 water.normalScale.set(.13,.13);
 const ripple=mat('ripple',0x397482,.23,.4);
 const tread=mat('blue granite',0x58707d,.78,.02,'stone',.65);
 const materials=[stone,slab,paving,stone,paving];
 let seed=837;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

 // True annular masonry. Faces have independent UVs for the cut top, riser and sides.
 const sections=new Map();
 function arc(m,r,R,y,h,a,span,n=1,parent=root){
  const key=[r,R,h,span,n].join('/');
  if(!sections.has(key)){
   const positions=[],uv=[],index=[];
   const face=(A,B,C,D,u,v)=>{
    const i=positions.length/3;positions.push(...A,...B,...C,...D);
    uv.push(0,0,u,0,u,v,0,v);index.push(i,i+1,i+2,i,i+2,i+3);
   };
   for(let j=0;j<n;j++){
    const b=j*span/n,c=(j+1)*span/n;
    const A=pt(b,r,0),B=pt(c,r,0),C=pt(c,R,0),D=pt(b,R,0);
    const a1=pt(b,r,-h),b1=pt(c,r,-h),c1=pt(c,R,-h),d1=pt(b,R,-h);
    face(A,B,C,D,R*(c-b),R-r);face(d1,c1,b1,a1,R*(c-b),R-r);
    face(a1,b1,B,A,r*(c-b),h);face(c1,d1,D,C,R*(c-b),h);
    if(!j)face(d1,a1,A,D,R-r,h);
    if(j===n-1)face(b1,c1,C,B,R-r,h);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(index);g.computeVertexNormals();sections.set(key,g);
  }
  const block=mesh(parent,sections.get(key),m,0,y,0);block.rotation.y=-a;return block;
 }
 // 120 positions on the helix, 20 descending treads followed by a level landing.
 // Lower treads may lie under the entry bridge. The previous foot height selects the turn.
 const height=i=>-.15*(Math.floor(i/24)*20+Math.min(i%24,20));
 function ground(x,z,feetY=0){
  if(!Number.isFinite(x+z+feetY))return null;
  const r=Math.hypot(x,z),a=Math.atan2(-z,-x);
  const level=Math.abs(feetY)<.245;
  if(level){
   // Keep a margin for feet at the rubble and around the four parapet piers.
   if(Math.abs(z)>6.46&&Math.abs(z)<7.94&&Math.abs(Math.abs(x-axis)-1.30)<.34)return null;
   if(onSpan(x,z))return 0;
   if(x> -8.66&&x< -7.17&&Math.abs(Math.abs(z)-1.41)<.32)return null;
   // The jambs of the clock arcade narrow the deck before the gallery opens.
   if(x>=-13.51&&x<=-7.79&&Math.abs(z)<=(x<-12.32?1.38:1.04))return 0;
   if(r>=7.79&&r<=10.61)return 0;
   if(x>=-7.94&&x<=-5.54&&Math.abs(z)<=1.08)return 0;
  }
  if(r<inner+.29||r>outer-.29)return null;
  const u=(a+tau+landing)%tau-landing;
  if(level&&u>=-landing+.066&&u<landing)return 0;
  for(let t=u;t<finish-.063;t+=tau){
   if(t<landing)continue;
   const h=height(Math.min(120,Math.floor((t-landing)/step)+1));
   if(Math.abs(h-feetY)<.235)return h;
  }
  return null;
 }

 // Upper ambulatory with individually jointed courses.
 // Mortar is recessed 12 mm under the flags, including at the bridge mouths.
 arc(joint,7.39,12.48,-.012,.863,0,tau,120);
 for(let j=0;j<100;j++){
  const a=j*tau/100;
  for(let k=0;k<5;k++){
   const r=7.41+k*.90;
   arc(materials[Math.floor(random()*5)],r,r+.893,0,.052,a+(k%2)*tau/200,tau/100-.00094);
  }
 }
 arc(slab,7.36,7.57,-.1,.34,0,tau,120);
 arc(copper,7.35,7.37,-.28,.042,0,tau,120);
 for(let j=0;j<20;j++){
  const a=j*bay,p=station(a+bay/2,11.4);
  // Founding piers support both the upper arcade and the buried gallery.
  for(let k=0;k<3;k++){
   const y=-7*k;
   box(p,k?base:brick,0,y+.05,.22,.77,7,.94);
   for(let i=0;i<3;i++)box(p,i===1?black:stone,0,y+.46-i*.18,.04,.94-i*.09,.17,1.06-i*.06);
  }
  box(p,edge,0,3.66,.16,.91,.24,1.11);
  box(p,brick,0,-14.72,.22,.81,4.4,1.01);
  arc(base,7.37,12.3,-.68,16.4,a-bay/2,bay,4);
  if(j){
   arc(brick,11.95,12.5,3.72,3.88,a-bay/2,bay,4);
   arc(stone,11.74,12.5,3.91,.2,a-bay/2,bay,4);
  }
 }
 // Short bridge from the door to the annulus, then a separate cantilever to the first tread.
 box(root,stone,-12.61,-.352,0,1.78,.68,3.6);
 box(root,base,-6.84,-.322,0,1.86,.62,2.94);
 for(const [x,len,width,n] of [[-12.62,1.76,3.6,4],[-7.17,2.5,2.94,6]]){
  for(let j=0;j<n;j++)for(let s of [-1,1]){
   box(root,j%2?slab:stone,x+len*((j+.5)/n-.5),-.018,width*s/4,len/n-.008,.05,width/2-.01);
  }
 }
 arc(stone,inner,outer,0,.56,-landing,2*landing,10);
 for(let i=0;i<120;i++){
  const a=landing+i*step,y=height(i+1);
  arc(i%5===3?stone:i%7===0?paving:tread,inner,outer,y,.36,a,step);
  arc(i%24===0?copper:edge,inner,outer,y+.004,.032,a,.009);
 }
 arc(stone,inner,outer,height(120),.39,landing+120*step,9*step,9);

 function rail(x,y,z,finial=false){
  cyl(root,black,x,y+.515,z,.037,.045,1.04,6);
  cyl(root,black,x,y+.075,z,.07,.092,.15,6);
  if(finial){
   cyl(root,copper,x,y+.965,z,.089,.074,.105,8);
   ball(root,gold,x,y+1.086,z,.077,.091,.077,7);
  }
 }
 function hand(A,B,lower=false){
  const at=(v,d)=>[v[0],v[1]+d,v[2]];
  rod(root,lower?black:copper,at(A,lower?.38:1.01),at(B,lower?.38:1.01),lower?.025:.048,undefined,6);
 }
 function fence(points,skip=1){
  for(let i=0;i<points.length;i++){
   if(i%skip===0||i===points.length-1)rail(...points[i],i%10===0||i===points.length-1);
   if(i){hand(points[i-1],points[i]);hand(points[i-1],points[i],true)}
  }
 }
 const sequence=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
 const gate=Math.asin(1.41/7.45);
 // Two separate remains of a north–south crossing. They sit above the spiral,
 // east of its axis, so the shallowest descending treads still have headroom.
 const axis=1.12,half=1.34,lip=2.68,stop=3.15;
 // Absolute z coordinates along each broken edge, from west to east.
 const cuts=[
  [2.52,2.3,2.42,1.98,2.21,1.76,2.08,1.97,2.37,2.55,2.26,2.63,2.57],
  [2.29,2.58,2.28,2.45,2.06,2.29,1.99,2.19,1.84,2.02,2.33,2.27,2.55]
 ];
 const onSpan=(x,z)=>Math.abs(x-axis)<=half-.33&&Math.abs(z)>=lip&&Math.abs(z)<=8.01;
 function ruin(){
  const lo=Math.acos(-(axis-half+.04)/7.45),hi=Math.acos(-(axis+half-.04)/7.45);
  for(const [a,b] of [[gate,lo],[hi,tau-hi],[tau-lo,tau-gate]]){
   fence(sequence(Math.ceil((b-a)*12),t=>pt(a+t*(b-a),7.45,0)));
   arc(stone,7.36,7.59,.096,.18,a,b-a,Math.ceil((b-a)*16));
  }
  const chalk=mat('split limestone',0xb3ad99,.81,.04,'stone',1.65);
  const face=mat('fresh break',0x918979,.86,0,'stone',1.03);
  const cap=mat('parapet',0x8c9693,.68,.15,'stone',.66);
  const deck=[cap,slab,edge,stone,cap];
  let k=421;
  const rand=()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296);
  const xs=i=>axis-half+i*half/6;
  for(const s of [-1,1]){
   const z=i=>s*cuts[+(s>0)][i];
   // A thick masonry core with a stepped, irregular underside. Its top skin
   // follows the same polyline, so neither face spans the void.
   function block(points,y,d,m){
    const outline=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    const g=new T.ExtrudeGeometry(outline,{depth:d,bevelEnabled:false});
    g.rotateX(-pi/2);
    mesh(root,g,m,0,y-d,0);
   }
   for(let j=0;j<4;j++){
    const a=j*3,b=a+3;
    const path=Array.from({length:4},(_,i)=>[xs(a+i),z(a+i)]);
    const row=path.map(([x,w])=>[x,w+s*(.05+.17*rand())]);
    // Fill the joints to the same level as the gallery bed. Keep the soffit
    // fixed for the stair below, and stop at each individual fracture.
    block([...row,[xs(b),s*7.65],[xs(a),s*7.65]],-.012,.362+.1*rand(),j%2?face:base);
    block([...path,[xs(b),s*2.92],[xs(a),s*2.92]],.014,.091,j%2?chalk:edge);
   }
   for(let i=0;i<12;i++){
    const x=(xs(i)+xs(i+1))*.5,t=(z(i)+z(i+1))*.5;
    const piece=mesh(root,new T.DodecahedronGeometry(.144),i%3?face:chalk,x,-.13-rand()*.125,t+.055*s);
    piece.scale.set(1.18,.67+rand()*.9,1.02);piece.rotation.z=rand();
    if(i%3!==2)rod(root,joint,[xs(i),.017,z(i)],[xs(i)+rand()*.25-.13,.017,z(i)+s*(.18+rand()*.38)],.009,.005,4);
   }
   for(let row=0;row<8;row++){
    const baseZ=2.92+row*.58;
    const cols=row%2?4:3;
    for(let j=0;j<cols;j++){
     const w=2*half/cols;
     box(root,deck[Math.floor(rand()*deck.length)],axis-half+(j+.5)*w,-.033,s*(baseZ+.29),w-.012,.09,.57);
    }
   }
   for(const sign of [-1,1]){
    const x=axis+sign*(half-.04),rootZ=Math.sqrt(7.45**2-x*x);
    box(root,cap,x,.054,s*5.14,.184,.117,4.54);
    box(root,copper,x-sign*.153,.017,s*5.17,.041,.009,4.46);
    const last=sign===s?3.20:3.63;
    const pts=sequence(8,t=>[x,0,s*(rootZ+(last-rootZ)*t)]);
    fence(pts);
    const tip=[x+sign*.12,sign===s?.62:.31,s*(last-.71)];
    rod(root,copper,[x,1.01,s*last],tip,.049,.031,7);
    rod(root,black,[x,.38,s*last],[x+.055*sign,.23,s*(last-.43)],.025,.014,6);
    const p=group(root,x,0,s*rootZ);
    box(p,slab,0,.49,0,.32,.97,.32);
    box(p,edge,0,1,0,.415,.106,.415);
    box(p,black,0,1.1,0,.29,.11,.29);
    cyl(p,lamp,0,1.31,0,.116,.087,.32,6);
    cyl(p,copper,0,1.52,0,.034,.18,.13,6);
    glow(p,0,1.31,0,0xffb165,1.27,.42);
    rod(root,black,[x,-1.64,s*7.48],[x,-.4,s*6.5],.101,.085,7);
    for(let j=0;j<12;j++){
     const r=.042+rand()*.089;
     const rock=mesh(root,new T.DodecahedronGeometry(r),j%3?chalk:face,
       axis+sign*(.85+rand()*.38),.02+r*.41,s*(2.69+rand()*.66));
     rock.scale.set(1.13,.62,1.37);rock.rotation.y=rand()*pi;
    }
   }
  }
 }
 ruin();
 for(let s of [-1,1]){
  fence(sequence(3,t=>[-13.48+1.9*t,0,s*1.72]));
  fence(sequence(5,t=>[-8.33+2.51*t,0,s*1.41]));
  box(root,slab,-7.08,.046,1.397*s,2.52,.11,.15);
  box(root,black,-7.18,.011,s*1.215,2.53,.007,.153);
  for(const dz of [.056,-.056])
   box(root,gold,-7.18,.016,s*1.215+dz,2.53,.007,.021);
  for(let j=0;j<12;j++)box(root,copper,-8.311+j*.208,.017,s*1.215,.058,.008,.058,pi/4);
  box(root,copper,-12.61,.012,s*1.532,1.72,.013,.055);
 }
 const innerR=inner+.065,outerR=outer-.065;
 for(const radius of [innerR,outerR]){
  if(radius===innerR)fence(sequence(4,t=>pt(landing*(2*t-1),radius,0)));
  else for(let s of [-1,1]){
   const start=Math.asin(1.41/radius);
   fence([pt(start*s,radius,0),pt(landing*s,radius,0)]);
  }
  const points=sequence(129,(_,i)=>pt(landing+i*step,radius,height(Math.min(i,120))));
  fence(points,2);
 }
 for(const [a,y] of [[-landing,0],[finish,height(120)]]){
  fence(sequence(4,t=>pt(a,innerR+(outerR-innerR)*t,y)));
 }
 // The inner flight is supported from the drum, never from the walkable stair surface.
 for(let i=1;i<120;i+=4){
  const a=landing+(i+.5)*step,y=height(i+1)-.37,p=station(a,0,y);
  box(p,black,0,-.085,5.53,.148,.17,3.8);
  box(p,copper,0,-.113,3.71,.17,.24,.065);
  rod(p,black,[0,-2.47,7.43],[0,-.16,4.13],.103,.077,6);
 }
 for(let i=0;i<3;i++){
  arc(black,7.21,7.43,-1.7-6*i,.18,0,tau,80);
  arc(stone,7.25,7.47,-1.91-6*i,.25,0,tau,80);
  for(let j=0;j<20;j++){
   const p=station(j*bay+bay/2,7.32,-1.14-5.98*i);
   box(p,base,0,-2.79,0,.61,5.56,.32);
   box(p,stone,0,-1.05,0,.76,.37,.52);
   box(p,black,0,-1.28,0,.68,.1,.4);
   if(i<2&&j%2===0){
    const q=station(j*bay,7.02,-3.22-6*i);
    box(q,black,0,0,.13,.24,.53,.28);
    box(q,lamp,0,0,-.08,.13,.34,.15);
    box(q,copper,0,.218,-.08,.24,.094,.22);
   }
  }
 }
 // A dark pool at the bottom remains visible from the bridge and across the run.
 cyl(root,water,0,-16.4,0,7.51,7.51,.12,96);
 for(let i=0;i<17;i++){
  const r=.13+i*.095;
  const wave=mesh(root,new T.RingGeometry(r,r+.012+i*.0016,64),ripple,.19,-16.334+i*.00013,-.28);
  wave.rotation.x=-pi/2;
 }
 // Side shelves are recessed behind paired masonry piers. The two-centred arch
 // leaves a pointed opening, with each voussoir aligned to its own tangent.
 const pointed=(t,sign)=>[sign*(2.33*cos(t*1.10)-1.064),1.67+1.65*sin(t*1.10)];
 function arcade(a){
  const p=station(a,11.99);
  box(p,joint,0,1.62,-.15,2.85,3.24,.19);
  for(const s of [-1,1]){
   box(p,oak,s*1.21,1.32,-.42,.13,2.64,.49);
   box(p,slab,s*1.5,.91,-.62,.37,1.82,.56);
   box(p,stone,s*1.5,.175,-.62,.55,.35,.74);
   cyl(p,stone,s*1.35,.99,-.906,.142,.159,1.56,9);
   cyl(p,copper,s*1.35,1.67,-.906,.184,.171,.104,8);
   box(p,edge,s*1.42,1.79,-.68,.55,.15,.78);
   for(let i=0;i<9;i++){
    const [x,y]=pointed(i/9,s),[u,v]=pointed((i+1)/9,s);
    const o=box(p,i%3?stone:slab,(x+u)/2,(y+v)/2,-.77,Math.hypot(u-x,v-y)+.026,.31,.41);
    o.rotation.z=Math.atan2(v-y,u-x);
    rod(p,black,[x,y,-.994],[u,v,-.994],.036,.036,5);
   }
  }
  box(p,edge,0,3.22,-.833,.28,.37,.41);
  box(p,gold,0,3.19,-1.066,.086,.136,.036).rotation.z=pi/4;
  box(p,oak,0,.18,-.39,2.48,.34,.57);
  for(let j=0;j<7;j++){
   const y=.34+j*.362,w=j<5?2.29:j===5?1.88:1.32;
   box(p,oak,0,y,-.443,w+.06,.064,.45);
   for(let x=-w/2;x<w/2-.14;){
    const b=.071+.074*random(),h=.18+.108*random();
    const pos=x+b/2,d=-.433-.025*random();
    box(p,spines[Math.floor(random()*spines.length)],pos,y+.034+h/2,d,b-.007,h,.31);
    if(random()<.18)box(p,copper,pos,y+.082,d-.156,b-.016,.014,.013);
    x+=b;
   }
  }
 }
 for(let j=1;j<20;j++)if(j!==1&&j!==19)arcade(j*bay);
 function watch(a){
  const p=station(a,11.98);
  box(p,joint,0,1.76,-.17,2.68,3.44,.24);
  box(p,oak,0,1.64,-.364,2.26,3.18,.32);
  for(let s of [-1,1]){
   box(p,black,1.22*s,1.64,-.46,.265,3.28,.54);
   cyl(p,copper,1.14*s,1.54,-.791,.108,.11,2.91,10);
   for(let j of [.17,3.03])cyl(p,gold,1.14*s,j,-.791,.141,.142,.094,10);
  }
  for(let [y,r] of [[.09,2.72],[.225,2.59],[3.16,2.69],[3.29,2.8]])
   box(p,y<.3?oak:copper,0,y,-.59,r,.104,.88);
  const disc=(m,x,y,d,r,thick,n=44)=>{
   const o=cyl(p,m,x,y,d,r,r,thick,n);o.rotation.x=-pi/2;return o;
  };
  box(p,black,0,.691,-.56,1.02,.848,.136);
  box(p,gold,0,.84,-.685,.038,.6,.034);
  disc(copper,0,.532,-.697,.209,.094,24);
  disc(gold,0,.532,-.756,.162,.026,24);
  const center=2.054;
  disc(copper,0,center,-.693,1.036,.274);
  disc(pearl,0,center,-.842,.891,.036);
  for(const r of [.73,.892,1.0])ring(p,r===.73?black:gold,0,center,-.869,r,r===.73?.012:.025,40);
  disc(black,0,center,-.875,.694,.04);
  for(let j=0;j<60;j++){
   const a=tau*j/60,major=j%5===0;
   box(p,black,-.806*sin(a),center+.806*cos(a),-.903,major?.044:.014,major?.113:.042,.04).rotation.z=a;
   if(major)box(p,gold,-.574*sin(a),center+.574*cos(a),-.917,.076,.076,.042).rotation.z=pi/4+a;
  }
  for(let [a,h] of [[-.981,.45],[1.056,.63]]){
   box(p,gold,-h/2*sin(a),center+h/2*cos(a),-.95,.052,h,.06).rotation.z=a;
   box(p,pearl,-h*sin(a),center+h*cos(a),-.962,.084,.084,.038).rotation.z=a+pi/4;
  }
  disc(gold,0,center,-1.006,.104,.066,14);
 }
 watch(bay);watch(-bay);
 function lantern(p,x,y,z,halo){
  box(p,black,x,y+.05,z+.15,.106,.34,.38);
  cyl(p,copper,x,y+.26,z,.054,.215,.2,6);
  cyl(p,gold,x,y+.154,z,.223,.221,.045,6);
  cyl(p,lamp,x,y-.04,z,.166,.117,.36,6);
  cyl(p,black,x,y-.26,z,.15,.047,.101,6);
  for(let i=0;i<6;i++){
   const a=tau*i/6;
   rod(p,black,[x+.17*sin(a),y+.153,z+.17*cos(a)],[x+.123*sin(a),y-.219,z+.123*cos(a)],.014,.014,4);
  }
  if(halo){
   glow(p,x,y,z-.1,0xffa34f,1.62,.59);
   light(p,x,y,z-.26,0xffb46c,2.35,3.85);
  }
 }
 // Each lantern casts a soft patch on the flags without introducing twenty
 // dynamic point lights. All the patches share one instanced ground plane.
 const falloff=K.tex(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');
  g.addColorStop(.52,'rgba(255,255,255,.36)');
  g.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=g;c.fillRect(0,0,64,64);
 });
 const wash=new T.MeshBasicMaterial({color:0xff8f37,map:falloff,blending:T.AdditiveBlending,
  opacity:.245,transparent:true,depthWrite:false,toneMapped:false});
 const patch=new T.PlaneGeometry(3.15,2.97);
 for(let j=0;j<20;j++){
  const p=station((j+.5)*bay,11.39);
  const pool=mesh(p,patch,wash,0,.013,-1.1);
  pool.rotation.x=-pi/2;pool.userData.contact=true;
  lantern(p,0,2.11,-.622,j%2===0||j===19);
 }
 for(let i=0;i<6;i++){
  const a=landing+(i*20+8)*step,p=station(a,outerR,height(i*20+8));
  cyl(p,black,0,.922,0,.044,.068,1.846,7);
  lantern(p,0,1.736,-.018,true);
 }


 // The archway over the entrance and the gallery are lifted together in survey mode.
 const roof=group(root);
 roof.name='Lantern gallery and coffered vault';
 roof.visible=false;
 roof.userData.live=true;
 arc(base,12.06,12.51,8.45,4.77,0,tau,80,roof);
 arc(stone,11.37,12.5,4.07,.24,0,tau,80,roof);
 arc(black,11.34,12.09,3.87,.073,0,tau,80,roof);
 arc(edge,11.42,12.5,8.31,.18,0,tau,80,roof);
 arc(copper,11.4,12.33,8.145,.065,0,tau,80,roof);
 const glass=new T.MeshBasicMaterial({color:0x628691});
 const enamel=new T.MeshBasicMaterial({color:0xa4c2bd});
 const windowShape=new T.Shape();
 windowShape.moveTo(-.95,0);windowShape.lineTo(.95,0);windowShape.lineTo(.95,1.84);
 windowShape.quadraticCurveTo(.95,2.52,0,3.08);
 windowShape.quadraticCurveTo(-.95,2.52,-.95,1.84);
 windowShape.closePath();
 const pane=new T.ShapeGeometry(windowShape,6);
 const spring=(t,s)=>[s*.95*(1-t*t),6.11+1.36*t-.12*t*t];
 for(let j=0;j<20;j++){
  const a=j*bay,p=group(roof,...pt(a,11.96,0),-pi/2-a);
  const post=group(roof,...pt(a+bay*.5,11.88,0),-pi/2-a-bay*.5);
  box(post,brick,0,6.18,-.16,.67,4.27,.7);
  box(post,slab,0,4.37,-.23,.88,.54,.87);
  box(post,stone,0,7.89,-.28,.86,.52,.86);
  cyl(post,copper,0,6.21,-.6,.087,.115,3.46,7);
  const windowPlane=mesh(p,pane,j%4===0?enamel:glass,0,4.27,-.14);
  windowPlane.rotation.y=pi;
  for(const side of [-1,1]){
   box(p,stone,side*1.06,5.21,-.26,.23,1.89,.48);
   box(p,black,side*.436,5.49,-.194,.045,2.45,.093);
   box(p,edge,side*1.06,6.09,-.3,.38,.13,.55);
   for(let k=0;k<6;k++){
    const [x,y]=spring(k/6,side),[u,v]=spring((k+1)/6,side);
    const ashlar=box(p,k%2?stone:slab,(x+u)*.5,(y+v)*.5,-.31,Math.hypot(x-u,y-v)+.025,.186,.33);
    ashlar.rotation.z=Math.atan2(v-y,u-x);
   }
   for(const s of [-1,1]){
    const truss=box(p,black,side*.425+s*.18,6.24,-.24,.056,1.05,.066);
    truss.rotation.z=.4*s;
   }
  }
  box(p,black,0,5.78,-.207,.08,3.02,.08);
  box(p,black,0,5.75,-.212,1.93,.059,.091);
  box(p,copper,0,6.76,-.292,.35,.35,.077).rotation.z=pi/4;
  box(p,edge,0,4.19,-.45,2.78,.21,.56);
  for(let k=-4;k<=4;k++)box(p,black,k*.317,4.58,-.54,.057,.69,.065);
  box(p,copper,0,4.92,-.54,3.06,.082,.107);
 }
 // A hollow three-course dome and radial stone ribs surround a glazed oculus.
 const profile=[[11.83,8.27],[10.94,9.53],[8.33,10.84],[4.34,11.31]];
 for(let i=1;i<profile.length;i++){
  const [R,y]=profile[i-1],[r,Y]=profile[i];
  const g=new T.CylinderGeometry(r,R,Y-y,80,1,true);
  const indices=g.index.array,normals=g.attributes.normal.array;
  for(let k=0;k<indices.length;k+=3)[indices[k],indices[k+1]]=[indices[k+1],indices[k]];
  for(let k=0;k<normals.length;k++)normals[k]*=-1;
  const dome=mesh(roof,g,joint,0,(Y+y)/2,0);dome.castShadow=false;
  arc(i===3?copper:stone,r-.065,r+.126,Y,.164,0,tau,80,roof).castShadow=false;
  for(let j=0;j<20;j++){
   const a=bay*(j+.5);
   rod(roof,stone,pt(a,R,y-.061),pt(a,r,Y-.061),.119,.093,6).castShadow=false;
  }
 }
 cyl(roof,glass,0,11.35,0,4.42,4.42,.055,72);
 for(let j=0;j<20;j++){
  const a=bay*(j+.5);
  rod(roof,black,pt(a,4.34,11.235),pt(a,.72,11.22),.064,.039,6);
 }
 arc(copper,.69,.835,11.29,.126,0,tau,36,roof);
 cyl(roof,enamel,0,11.264,0,.686,.686,.047,40);
 return {ground,roof,ruin:{axis,stop,onSpan}};
}
