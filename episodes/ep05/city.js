// The skyline is made of arcades, engine stacks, red tiled buildings and cliffs.
// Districts are merged separately for view-frustum culling.
function makeCity(scene,road){
 // Isolate the city's procedural variation from vehicles and performers.
 const previousSeed=seed05;seed05=2558582431;
 let T=THREE,random=rand05,plumes=[],rolls=[],all=[];
 function sector(){let p=new T.Group();all.push(p);return p}
 // Window inserts sit on the actual wall. Use a cut arch for the open belfries.
 const arch=geo05('bellarch',()=>{
   const s=new T.Shape();s.moveTo(-2.42,0);s.lineTo(-1.93,0);
   s.absarc(0,0,1.93,Math.PI,0,true);s.lineTo(2.42,0);
   s.lineTo(2.42,2.2);s.lineTo(-2.42,2.2);s.closePath();
   return new T.ExtrudeGeometry(s,{depth:.48,bevelEnabled:false,curveSegments:5})
 });
 const pane=geo05('wallArch',()=>{
   const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(.5,1.6);
   s.absarc(0,1.6,.5,0,Math.PI,false);s.closePath();
   return new T.ShapeGeometry(s,3)
 });
 const sash=geo05('wallSash',()=>new T.PlaneGeometry());
 const dome=geo05('cityDome',()=>new T.SphereGeometry(1,16,6,0,TAU,0,Math.PI/2));
 const pitch=geo05('cityPitch',()=>new T.CylinderGeometry(.045,1,1,4,1,false,Math.PI/4));
 function campanile(g,x,y,z,w,near=false){
   const t=put05(g,new T.Group(),x,y,z),s=w/5;
   t.scale.setScalar(s);
   const height=(y+34)/s+6;
   block(t,'stone',0,6-height/2,0,5,height,5);
   const top=Math.sin(x*.56+z*.24);
   for(let i=0;i<4;i++){
    const p=put05(t,new T.Group());p.rotation.y=i*Math.PI/2;
    for(let b of [-1,1]){
     m05(p,pane,'black',b*.64,1.34,2.53).scale.set(.93,1.79,1);
     if(near){
      block(p,'dark',b*2.16,-5,2.48,.52,21.5,.31);
      for(let j=0;j<4;j++){
       let h=-3.74-j*3.86;
       m05(p,pane,'iron',b*.7,h,2.54).scale.set(.89,1.12,1);
       block(p,'stone',b*.7,h-.11,2.61,1.15,.2,.37)
      }
     }
    }
    block(p,'light',2.21,7.43,2.21,.68,2.77,.68);
    block(p,'stone',2.19,8.51,2.19,.98,.34,.98);
    m05(p,arch,'stone',0,8.61,1.98);
    if(near){
      m05(p,geo05('bellBand',()=>new T.TorusGeometry(2,.13,4,12,Math.PI)),'light',0,8.61,2.47);
      block(p,'light',0,10.37,2.48,.39,.88,.3)
    }
   }
   for(let h of [1,5.8,10.8]){
    block(t,h===5.8?'dark':'light',0,h,0,5.74,.42,5.74);
    block(t,'dark',0,h-.31,0,5.43,.21,5.43)
   }
   if(near)for(let h of [-15.9,-7.9,-.38])block(t,'stone',0,h,0,5.78,.46,5.78);
   cyl05(t,'iron',0,9.67,0,.21,2.16,'',8);
   cyl05(t,'brass',0,8.11,0,1.16,2.07,'',12,.55);
   cyl05(t,'copper',0,7.06,0,1.35,.22,'',12);
   cyl05(t,'iron',0,6.88,0,.22,.44,'',8);
   let crown=14.12;
   if(top<-.28){
    m05(t,pitch,'roof',0,13.02,0).scale.set(4.09,4.3,4.09);crown=15.16
   }else{
    cyl05(t,'dark',0,11.21,0,2.61,.62,'',16);
    cyl05(t,'brass',0,11.51,0,2.7,.18,'',16);
    m05(t,dome,top>.77?'copper':'paint',0,11.57,0).scale.set(2.61,2.68,2.61)
   }
   cyl05(t,'brass',0,crown+.16,0,.43,.55,'',8);
   cyl05(t,'gold',0,crown+1,0,.16,1.66,'',8,.06)
 }
 function house(g,x,top,z,w,h,d,turn){
   const p=put05(g,new T.Group(),x,top,z);p.rotation.y=turn;
   const m=['stone','light','dark','stone','stone'][Math.floor(random()*5)];
   block(p,m,0,-h/2,0,w,h,d);
   block(p,'dark',0,-.29,0,w+.28,.55,d+.28);
   const type=random(),span=type<.54?2.76:1.57;
   if(type<.82){
    let roof=geo05('citySlope',()=>new T.CylinderGeometry(.37,1,1,4,1,false,Math.PI/4));
    m05(p,type<.32?pitch:roof,type<.1?'paint':'roof',0,span*.49,0).scale.set(.764*w,span,.764*d);
    block(p,'copper',0,span-.04,0,w*(type<.32?.053:.406),.18,d*(type<.32?.053:.406))
   }else{
    block(p,'tile',0,.07,0,w+.32,.22,d+.32);
    for(let b of [-1,1]){
     block(p,m,0,.42,b*d*.5,w,.56,.3);
     block(p,m,b*w*.5,.42,0,.3,.56,d)
    }
    m05(p,pitch,'roof',w*.18,1.05,0).scale.set(w*.38,1.96,d*.55)
   }
   block(p,m,w*.32,1.18,d*.24,1.12,3.76,1.12);
   block(p,'dark',w*.32,3.13,d*.24,1.4,.26,1.4);
   if(w>8&&random()<.3)cyl05(p,'copper',-w*.34,-3,d*.5,.33,Math.min(12,2*h+2),'',8);
   for(let j=0;j<4;j++){
    const a=put05(p,new T.Group());a.rotation.y=j*Math.PI/2;
    let size=j%2?d:w,depth=(j%2?w:d)*.5,n=Math.max(2,Math.round(size/3));
    for(let i=0;i<n;i++){
      let u=(i+.5-n/2)*size/n;
      m05(a,pane,'black',u,-3.73,depth+.047).scale.set(1.24,1.22,1);
      if(h>7)m05(a,sash,'iron',u,-6.38,depth+.047).scale.set(1.14,2.42,1);
      if(h>12)m05(a,pane,'black',u,-11.36,depth+.047).scale.set(1.34,1.32,1)
    }
    block(a,'dark',0,-4.14,depth,size+.34,.23,.54);
    if(h>11)block(a,'stone',0,-7.99,depth,size+.24,.26,.51)
   }
 }
 function viaduct(g,x,y,z,count,sz,turn){
   let p=put05(g,new T.Group(),x,y,z);p.rotation.y=turn;
   let shape=geo05('aquaduct',()=>{
     let s=new T.Shape();s.moveTo(-.51,0);s.lineTo(.51,0);s.lineTo(.51,-.57);s.lineTo(.4,-.57);s.absarc(0,-.57,.4,0,Math.PI,false);s.lineTo(-.51,-.57);s.closePath();return new T.ExtrudeGeometry(s,{depth:.21,bevelEnabled:false,curveSegments:8}).translate(0,0,-.105)
   });
   for(let i=0;i<count;i++){
    let x=i*sz;
    m05(p,shape,'stone',x,0,0).scale.setScalar(sz);
    for(let s of [-1,1])m05(p,geo05('arcline',()=>new T.TorusGeometry(.413,.024,4,14,Math.PI)),'light',x,-.57*sz,s*.11*sz).scale.setScalar(sz);
    block(p,'dark',x-sz*.5,-sz*.57-35,0,sz*.205,70,sz*.22);block(p,'stone',x-sz*.5,-sz*.56,0,sz*.26,.92,sz*.3);
    block(p,'iron',x-sz*.5,.86,0,.4,2,.4)
   }
   let end=(count-.5)*sz;
   block(p,'dark',end,-sz*.57-35,0,sz*.205,70,sz*.22);
   block(p,'stone',end,-sz*.56,0,sz*.26,.92,sz*.3);
   block(p,'iron',end,.86,0,.4,2,.4);
   block(p,'dark',(count-1)*sz*.5,0,0,count*sz,.52,sz*.25);
   for(let s of [-1,1])cyl05(p,'copper',(count-1)*sz*.5,.66,s*sz*.095,.45,count*sz,'x',8)
 }
 function engine(g,x,y,z,w,h){
   const root=put05(g,new T.Group(),x,y,z);
   const skin=Math.cos(z)>.75?'paint':'iron',neck=.32*w,chimney=w*(1.67+.32*Math.sin(z));
   cyl05(root,skin,0,-h*.5,0,w,h,'',20);
   for(let i=0;i<6;i++){
    const v=-h*i/6;
    cyl05(root,'iron',0,v,0,w*1.12,.69,'',20);
    for(let k of [-1,1])cyl05(root,i%2?'brass':'copper',0,v+k*.31,0,w*1.135,.13,'',20);
    if(i===0&&h>30)for(let j=0;j<12;j++){
     const a=j*TAU/12;
     cyl05(root,'brass',w*1.063*Math.sin(a),v+.39,w*1.063*Math.cos(a),.115,.19,'',6)
    }
   }
   m05(root,dome,'copper',0,0,0).scale.set(w,w*.76,w);
   for(let i=0;i<8;i++){
    const p=put05(root,new T.Group());p.rotation.y=i*Math.PI/4;
    cyl05(p,'copper',0,-h*.5,w,w*.071,h,'',8);
    for(let k of [0,1])cyl05(p,'iron',0,-h*k/6-.48,w,w*.097,.53,'',8);
    if(i%2===0 && h>30){
     // Paired return lines with elbows, collars and supports against the shell.
     const r=.103*w;
     const bend=m05(p,geo05('returnBend',()=>new T.TorusGeometry(.31,.103,6,8,Math.PI)),'copper',0,-1.1,w*1.026);
     bend.scale.setScalar(w);bend.rotation.y=-Math.PI/2;
     cyl05(p,'copper',0,-h*.5-.55,w*1.336,r,h-1.1,'',10);
     for(let j=0;j<5;j++){
      const v=-1.34-j*h/6;
      cyl05(p,'brass',0,v,w*1.336,r*1.38,.24,'',10);
      block(p,'iron',0,v,w*1.14,.32,.51,w*.39)
     }
    }
   }
   // Inspection ledges at the first pressure collars on the larger condensers.
   if(h>30 && [7,36,-20,80,83].includes(x)){
    const level=-h/6,edge=w*1.48+.36;
    cyl05(root,'iron',0,level,0,edge,.32,'',24);
    cyl05(root,'copper',0,level-.13,0,edge+.04,.09,'',24);
    for(const v of [.67,1.19])tor05(root,v>1?'brass':'iron',0,level+v,0,edge-.12,.057,24,4).rotation.x=Math.PI/2;
    for(let j=0;j<12;j++){
     const saddle=put05(root,new T.Group());saddle.rotation.y=(j+.5)*TAU/12;
     block(saddle,'iron',0,level+.66,edge-.12,.096,1.21,.096);
     beam05(saddle,'iron',V(0,level-1.74,w*.96),V(0,level-.1,edge-.23),.2,.23)
    }
   }
   cyl05(root,'iron',0,w*.56+chimney*.5,0,neck,chimney,'',16,.84);
   for(let i of [0,.21,.88,1]){
    const v=w*.56+i*chimney;
    cyl05(root,i===1?'iron':'brass',0,v,0,neck*(i===0?1.63:1.08),i===1?.52:.19,'',16)
   }
   cyl05(root,'black',0,w*.56+chimney+.28,0,neck*.85,.05,'',16);
   cyl05(root,'dark',0,-h+3,0,w*1.37,7,'',12);
   // Palaces have their own rotation and origin, while steam is in world space.
   const outlet=root.localToWorld(V(0,w*.56+chimney+.28,0));
   plumes.push([outlet,V(.14,1,.04)])
 }
 // Protected corridor includes the workshop, the three race legs and the tower fans.
 const wheels=[[-10,13,52,15,.65],[67,13,18,22,-.33],[-35,15,-66,17,.23],[78,21,-124,24,-.47],[-90,17,-91,22,.11],[6,9,114,16,-.14]];
 function buildable(x,z){
   // Keep roof corners clear of rotating wheels, including in reverse views.
   for(const [cx,,cz,r,rot] of wheels){
     const dx=x-cx,dz=z-cz,c=Math.cos(rot),s=Math.sin(rot);
     if(Math.abs(dx*c-dz*s)<r+10 && Math.abs(dx*s+dz*c)<12)return false
   }
   if(x<-43&&x>-105&&z>-62&&z<97)return false;
   if(z<-31&&z>-162&&x>-29&&x<69)return false;
   if(z>-35&&z<51&&x>-3&&x<69)return false;
   if(z>46&&z<107&&x>-57&&x<75)return false;
   if(z>-2&&z<19&&x>-45)return false;
   return true
 }
 for(let i=-3;i<=3;i++)for(let j=-3;j<=2;j++){
   let g=sector();
   for(let n=0;n<16;n++){
     let x=i*60+(n%4)*15-29+random()*4,z=j*60+Math.floor(n/4)*15-29+random()*4;
     if(!buildable(x,z))continue;
     let rise=Math.max(0,Math.hypot(x+6,z+20)-104)*.19,base=-17+rise+Math.sin(x*.068)*7+Math.sin(z*.071)*5;
     let top=base+random()*13+4;
     block(g,'dark',x,base*.5-23,z,16.5,46+base,16.5);
     house(g,x,top,z,8+random()*5,top-base+2,8+random()*5,(random()-.5)*.32);
     if(n%5===1&&random()>.62)campanile(g,x+3,top+2,z,4+random()*3.2)
   }
 }
 let g=sector();
 viaduct(g,-176,18,-177,16,22,0);viaduct(g,-124,10,-142,15,20,-Math.PI/2);viaduct(g,111,12,-158,15,20,-Math.PI/2);
 viaduct(g,-138,12,121,16,18,0);viaduct(g,-48,6,-140,4,16,-Math.PI/2);
 // A lower service bridge carries a pair of return lines across the canal.
 viaduct(g,-15.5,-9,23,3,9,0);
 for(let x of [-20,7]){
   const z=x===7?35:36;
   block(g,'dark',x,-21,23,3.6,25,3.6);
   block(g,'stone',x,-8.81,23,4.1,.76,4.1);
   block(g,'iron',x,-8.22,23,2.6,1.81,3.32);
   for(let offset of [-.86,.86]){
    cyl05(g,'copper',x+offset,-8.34,(23+z)/2,.45,z-23,'z',12);
    for(let j of [25,28,31])cyl05(g,'brass',x+offset,-8.34,j,.55,.2,'z',12)
   }
   beam05(g,'iron',V(x,-13,23),V(x,-9,28),.53,.57);
   block(g,'iron',x,-9,28,3,.51,.68)
 }
 for(let [x,y,z,w,h] of [[7,14,35,3,48],[36,15,26,4,49],[45,10,19,3.3,44],[-16,9,45,4.2,45],[-20,19,36,3,55],[75,18,54,4,54],[64,8,6,4,44],[-40,18,-75,5,55],[80,24,-98,6,62],[-102,7,40,4.5,41],[83,28,59,4.8,63],[94,15,52,3,49]])engine(g,x,y,z,w,h);
 for(let [x,y,z,w] of [[-2,6,60,6],[63,1,39,4],[51,0,-1,4],[-30,4,66,5],[-5,2,-25,4.5],[44,2,-25,5],[-23,11,-84,6],[62,11,-84,6]])campanile(g,x,y,z,w,true);
 for(let [x,y,z,r,rot] of wheels){
   let o=put05(scene,new T.Group(),x,y,z);o.rotation.y=rot;
   let hub=finishStatic(gear(r,60));o.add(hub);rolls.push([hub,(random()+.5)*.036]);
   let tr=put05(g,new T.Group(),x,y,z);tr.rotation.y=rot;
   const offset=r*.15+1.39,foot=-y-14,span=.49*r;
   cyl05(tr,'iron',0,0,0,r*.086,2*offset+3.1,'z',20);
   for(let a of [-1,1]){
    const z0=a*offset;
    // Paired bearing housings at opposite ends, clear of the wheel's swept rim.
    block(tr,'iron',0,-.14*r,z0,.44*r,.115*r,2.33);
    cyl05(tr,'iron',0,0,z0,r*.165,2.12,'z',24);
    cyl05(tr,'brass',0,0,z0+a*1.08,r*.154,.21,'z',24);
    cyl05(tr,'iron',0,0,z0+a*1.24,r*.129,.24,'z',24);
    cyl05(tr,'copper',0,0,z0+a*1.44,r*.087,.3,'z',16);
    cyl05(tr,'brass',0,0,z0+a*1.64,r*.052,.16,'z',8);
    for(let i=0;i<12;i++){
     const b=i*TAU/12;
     cyl05(tr,'gold',r*.108*Math.sin(b),r*.108*Math.cos(b),z0+a*1.43,r*.012,.22,'z',6)
    }
    for(let s of [-1,1]){
     const x0=span*s,u=V(s*r*.092,-.16*r,z0),v=V(x0,foot,z0);
     beam05(tr,'iron',u,v,1.44,1.63);
     beam05(tr,'brass',u.clone().add(V(0,0,a*.8)),v.clone().add(V(0,0,a*.8)),.28,.19);
     block(tr,'dark',x0,foot-10,z0,4.65,20,4.4);
     block(tr,'stone',x0,foot,z0,5,.86,4.84);
     block(tr,'iron',x0,foot+.57,z0,2.39,.58,2.94);
     for(let f of [.32,.68])block(tr,'copper',u.x*(1-f)+x0*f,u.y*(1-f)+foot*f,z0,2.1,.74,2)
    }
    for(let f of [.32,.68]){
     let w=r*.092*(1-f)+span*f,h=-.16*r*(1-f)+foot*f;
     block(tr,'iron',0,h,z0,w*2,.53,1.23);
     for(let s of [-1,1])beam05(tr,'iron',V(s*w,h,z0),V(0,h+4.5,z0),.42,.38)
    }
    block(tr,'iron',0,foot,z0,span*2,1.2,1.7);
    block(tr,'iron',0,(foot-.16*r)/2,z0,.57,-foot-.16*r,.7)
   }
 }
 // High citadel is west of the track; its stepped silhouette is visible past the main wheel.
 for(let [x,z,rot] of [[-156,11,1.35],[144,-50,-.92],[-101,-222,.36],[57,172,Math.PI]]){
  let p=put05(g,new T.Group(),x,0,z);p.rotation.y=rot;
  const height=x< -130?1.19:x<0?.84:z>0?.93:1.07;
  for(let k=0;k<4;k++){
    let w=64-12*k,y=14+11*k*height;
    block(p,'stone',0,(y-32)/2,0,w,32+y,w*.7);block(p,'dark',0,y,0,w+1,.62,w*.7+1);
    for(let l=0;l<4;l++){
     let side=put05(p,new T.Group());side.rotation.y=l*Math.PI/2;let span=l%2?.7*w:w;
     for(let i=1;i<Math.floor(span/4);i++) {
       let xx=i*4-span/2,zz=(l%2?1:.7)*w/2;
       m05(side,pane,'iron',xx,y-9.1,zz+.08).scale.set(2.55,3.52,1);cyl05(side,'light',xx-1.9,y-5,zz,.53,10,'',8)
     }
    }
    if(k===0||k===3)for(let s of [-1,1])campanile(p,s*(w/2-1),y+1,w*.35-1,7);
  }
  engine(p,-2,27+33*height,-8,4,22);
  // The palace wheel projects in front of the facade, on a continuous bearing.
  const wheelX=z>0?21:-21;
  cyl05(p,'iron',wheelX,24,21,3.12,21,'z');
  cyl05(p,'brass',wheelX,24,31.51,3.3,1.43,'z');
  put05(p,gear(24,64),wheelX,24,27.45);
  block(p,'dark',wheelX,-7,23.03,9.1,60,2.15);
  for(let s of [-1,1])beam05(p,'iron',V(wheelX,24,31.43),V(wheelX+s*9,-2,31.43),1.78,1.62);
  block(p,'dark',wheelX,-17.9,31.43,23,34,4.2);
 }
 // Two distant ridges. Correlated radial offsets make layered rock shelves
 // rather than separate boulders. The saddle to the north frames the main tower.
 function ridge(radius,amplitude,phase){
  const n=400,rings=[[0,0],[.43,.56],[.48,.59],[.69,.67],[.74,.85],[.93,.9],[1,1],[1.32,.54],[1.62,0]];
  const pos=[],color=[],ix=[];
  for(let i=0;i<n;i++){
   const a=TAU*i/n,noise=(k,b=0)=>Math.sin(a*k+phase+b);
   const relief=.49+.19*noise(5)+.14*noise(9,1.1)+.09*noise(16)+.05*noise(31)+.04*noise(59,1)+.025*noise(121)+random()*.061;
   const notch=1-.72*Math.pow(Math.max(0,-Math.cos(a+.06)),20);
   const h=amplitude*notch*relief,base=radius+18*noise(7)+8*noise(20)+4*noise(47);
   for(let j=0;j<rings.length;j++){
    const [t,v]=rings[j],r=base+t*93+5*random(),y=-39+v*(43+h)+random()*3;
    pos.push(r*Math.sin(a),y,r*Math.cos(a)-22);
    let c=.36+.28*random()+v*.14+.08*noise(39);
    color.push(c*.56,c*.99,c*1.38);
    const u=i*rings.length+j,b=((i+1)%n)*rings.length+j;
    if(j)ix.push(u-1,u,b-1,b-1,u,b)
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setIndex(ix);geo.computeVertexNormals();m05(g,geo,'dark',0,0,0)
 }
 ridge(231,45,.2);ridge(326,76,1.77);
 block(g,'paint',0,-32,0,1400,.8,1400);
 for(let p of all)if(p.children.length)scene.add(finishStatic(p));
 let tex=document.createElement('canvas');tex.width=tex.height=128;let c=tex.getContext('2d'),gr=c.createRadialGradient(64,64,0,64,64,64);
 for(let [s,a] of [[0,.82],[.33,.59],[.72,.13],[1,0]])gr.addColorStop(s,'rgba(255,255,255,'+a+')');
 c.fillStyle=gr;c.fillRect(0,0,128,128);let mist=new T.CanvasTexture(tex),steam=[];
 // Each kernel is also a bounded density volume on capable hardware. The
 // sprite doubles as a fallback for software WebGL and a reference for Cycles.
 let materials=[.26,.35,.49,.62].map(opacity=>new T.SpriteMaterial({map:mist,color:0xfff5e1,transparent:true,opacity,depthWrite:false}));
 for(let [i,[p,d]] of [...road.vents,...plumes].entries()){
  const pipe=i<road.vents.length,count=pipe?8:9;
  for(let j=0;j<count;j++){
   let o=new T.Sprite(materials[3-j%4]);scene.add(o);
   o.userData.vapour={pipe,seed:random()*31+i,height:0};
   steam.push({o,p,d,off:(j+random()*.5)/count,ph:i*1.4,pipe})
  }
 }
 seed05=previousSeed;
 return t=>{
  for(let [r,s] of rolls)r.rotation.z=t*s;
  for(let {o,p,d,off,ph,pipe} of steam){
   const f=(t*(pipe?.63:.107)+off)%1,h=o.userData.vapour,
    burst=pipe?.46+.54*Math.pow(.5+.5*Math.sin(t*2+ph),2):1;
   h.height=f;
   const curl=f*(pipe?.32:1.45);
   o.position.copy(p).addScaledVector(d,f*(pipe?4.5:11.2)*burst);
   o.position.y+=f*f*(pipe?1.85:1.07)+curl*.63*Math.sin(ph+f*9);
   o.position.x+=curl*Math.cos(ph+f*6.7)+(pipe?0:6.43*f*f);
   o.position.z+=curl*Math.sin(h.seed+f*5.3);
   const rise=Math.min(1,Math.sqrt(f*9)),fade=Math.min(1,(1-f)*3.25);
   o.scale.setScalar((pipe?(.69+3.96*f):(2.35+11*f))*rise*fade*burst)

  }
 }
}
