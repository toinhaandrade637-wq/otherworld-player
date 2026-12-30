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
     if(near)opening(p,b*.685,1.42,2.51,.958,3.43,b<0?0:2);
     else m05(p,pane,'iron',b*.64,1.34,2.53).scale.set(.93,1.79,1);
     if(near){
      block(p,'dark',b*2.16,-5,2.48,.52,21.5,.31);
      for(let j=0;j<4;j++){
       let h=-3.74-j*3.86;
       opening(p,b*.743,h,2.52,.978,2.45,j===1?1:0);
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
   if(near){
    for(let i=0;i<4;i++){
     const f=put05(t,new T.Group());f.rotation.y=i*Math.PI/2;
     gallery(f,0,5.92,2.51,5.22,.74);
     block(f,'dark',0,5.243,2.48,5.08,.51,.28);
     for(let j=-3;j<=3;j++)block(f,'stone',j*.684,5.33,2.655,.339,.39,.355);
     block(f,'iron',1.658,-6.77,2.71,.097,24.2,.137);
     for(let j=0;j<4;j++)block(f,'copper',1.658,-14.28+j*4.35,2.71,.241,.29,.192)
    }
    for(let s of [-1,1])for(let i of [-1,1])block(t,'dark',s*2.24,-19.2,i*2.24,.91,10.4,.91)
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
 // Wall bays have a deep return, a narrow moulding and a separate recessed
 // light. Geometry is shared across streets; colour is linear per vertex.
 function tracer(key,draw){
   return geo05('urban/'+key,()=>{
    const pos=[],rgb=[],ix=[];
    const vertex=(pt,c)=>{pos.push(...pt);rgb.push(...c);return pos.length/3-1};
    function quad(a,b,c,d,colour){
      const i=vertex(a,colour);vertex(b,colour);vertex(c,colour);vertex(d,colour);
      ix.push(i,i+1,i+2,i,i+2,i+3)
    }
    draw(quad,vertex,ix);
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    shape.setIndex(ix);shape.computeVertexNormals();return shape
   })
 }
 function opening(p,x,y,z,w,h,style=0){
   const geo=tracer('sash'+style,(quad,v,ix)=>{
    const c=style===1?[.27,.152,.063]:style===2?[.075,.095,.103]:[.022,.027,.031],sash=[.135,.1,.064];
    const rect=(x0,y0,x1,y1,z,c)=>quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],c);
    function outline(r,z){
     const pts=[[-r,0,z],[r,0,z]];
     for(let i=0;i<=6;i++)pts.push([Math.cos(Math.PI*i/6)*r,1.72+Math.sin(Math.PI*i/6)*r,z]);
     return pts
    }
    const inner=outline(.47,.038),jamb=outline(.52,.24),rim=outline(.642,.24),outer=outline(.642,0);
    const center=v([0,1,.038],c),window=inner.map(pt=>v(pt,c));
    for(let i=0;i<inner.length;i++){
     const j=(i+1)%inner.length;
     ix.push(center,window[i],window[j]);
     quad(inner[i],jamb[i],jamb[j],inner[j],[.19,.166,.145]);
     quad(jamb[i],rim[i],rim[j],jamb[j],[.78,.67,.54]);
     quad(rim[i],outer[i],outer[j],rim[j],[.44,.36,.31])
    }
    rect(-.032,0,.032,2.18,.076,sash);
    for(let y of [.64,1.19,1.71])rect(-.48,y-.031,.48,y+.031,.072,sash);
    rect(-.695,-.12,.695,.002,.325,[.58,.44,.34]);
    quad([-.695,.002,.325],[.695,.002,.325],[.695,.002,0],[-.695,.002,0],[.89,.73,.61])
   });
   m05(p,geo,'light',x,y,z).scale.set(w,h/2.22,1)
 }
 function roofline(p,w,d,type,rise,near){
   // Two pitches meet on a long ridge with hipped ends. A narrow copper
   // flashing and overhanging eaves separate tile and plaster.
   const roof=tracer('hip'+(type<.3?'a':'b'),q=>{
    const l=type<.3?.212:.337,colour=[.9,.88,.78],shade=[.66,.68,.72];
    for(let s of [-1,1]){
     q([-.5*s,0,s*.5],[.5*s,0,s*.5],[s*l,1,.016*s],[-s*l,1,.016*s],colour);
     q([s*.5,0,.5*s],[s*.5,0,-.5*s],[s*l,1,-.016*s],[s*l,1,.016*s],shade)
    }
   });
   m05(p,roof,type<.092?'paint':'roof',0,-.012,0).scale.set(w+.88,rise,d+.88);
   const length=(w+.88)*(type<.3?.424:.674);
   block(p,'dark',0,rise,0,length+.18,.18,(d+.88)*.039);
   if(!near)return;
   block(p,'wood',0,-.143,0,w+.87,.24,d+.87);
   block(p,'stone',0,-.57,0,w+.33,.22,d+.33);
   for(let s of [-1,1])for(let t of [-1,1])
    beam05(p,'copper',V(s*(w+.88)*.5,.01,t*(d+.88)*.5),V(s*length*.5,rise,t*.016*(d+.88)),.112,.132);
   for(let s of [-1,1]){
    block(p,'copper',0,-.19,s*(d*.5+.44),w+.99,.16,.113);
    block(p,'iron',s*(w*.5-.28),-3.95,s*(d*.5+.17),.154,7.6,.16)
   }
 }
 function gallery(p,x,y,z,width,depth=1.19){
   const root=put05(p,new T.Group(),x,y,z);
   block(root,'iron',0,0,depth*.5,width,.185,depth);
   block(root,'wood',0,.109,depth*.5,width-.04,.051,depth-.07);
   for(const level of [.56,1.08])block(root,level>1?'copper':'iron',0,level,depth,width,.072,.073);
   const n=Math.max(2,Math.ceil(width/.93));
   for(let i=0;i<=n;i++){
    const u=width*(i/n-.5);
    block(root,'iron',u,.54,depth,.073,1.15,.075);
    if(!(i%2)||i===n)beam05(root,'iron',V(u,-1,-.14),V(u,0,depth-.054),.123,.128)
   }
   for(let s of [-1,1])block(root,'iron',s*width*.5,1.08,depth*.5,.075,.068,depth)
 }
 function masonry(p,x,y,z,w,h,d,kind){
   const geo=geo05('brickGrade'+kind,()=>{
    let b=new T.BoxGeometry(),a=b.attributes.position,t=[];
    for(let i=0;i<a.count;i++){
      const f=(a.getY(i)+.5)*.34+.566;
      t.push(f*(kind===1?.91:1),f*(kind===1?.79:.98),f*(kind===1?.61:.9))
    }
    b.setAttribute('color',new T.Float32BufferAttribute(t,3));return b
   });
   m05(p,geo,kind===2?'dark':'stone',x,y,z).scale.set(w,h,d)
 }
 function house(g,x,top,z,w,h,d,turn){
   const p=put05(g,new T.Group(),x,top,z);p.rotation.y=turn;
   const lot=Math.floor(random()*5),type=random(),hasPipe=w>8&&random()<.3;
   const near=(Math.abs(x)<87&&z>-150&&z<132)||(Math.abs(x+75)<40&&z>96&&z<120);
   const kind=lot===1?1:lot===2?2:0;
   masonry(p,0,-h/2,0,w,h,d,kind);
   block(p,'dark',0,-.29,0,w+.28,.55,d+.28);
   const rise=1.42+Math.min(w,d)*.108+type*.68;
   if(type<.86)roofline(p,w,d,type,rise,near);
   else{
    block(p,'tile',0,.07,0,w+.32,.22,d+.32);
    for(let b of [-1,1]){
     block(p,'dark',0,.42,b*d*.5,w,.56,.3);
     block(p,'stone',b*w*.5,.42,0,.3,.56,d)
    }
    m05(p,pitch,'roof',w*.18,1.05,0).scale.set(w*.38,1.96,d*.55)
   }
   const chimney=2.74+lot*.43;
   block(p,'dark',w*.32,chimney*.5,d*.24,1.12,chimney,1.12);
   block(p,'iron',w*.32,chimney,d*.24,1.42,.21,1.39);
   if(near){
    block(p,'stone',w*.32,chimney-.34,d*.24,1.24,.142,1.24);
    for(let side of [-1,1])cyl05(p,'copper',w*.32+side*.29,chimney+.43,d*.24,.216,.93,'',8,.85);
    if(type<.68){
     const sign=z>35?-1:1,u=-.252*w;
     block(p,'dark',u,1.33,sign*.234*d,2.2,1.84,d*.21);
     m05(p,pitch,'roof',u,2.61,sign*.234*d).scale.set(1.96,1.08,d*.213);
     const face=put05(p,new T.Group(),u,1.06,sign*.339*d);face.rotation.y=sign<0?Math.PI:0;
     opening(face,0,0,0,.82,1.04,lot%3)
    }
   }
   if(hasPipe)cyl05(p,'copper',-w*.34,-3,d*.5,.27,Math.min(12,2*h+2),'',8);
   for(let j=0;j<4;j++){
    const a=put05(p,new T.Group());a.rotation.y=j*Math.PI/2;
    const size=j%2?d:w,depth=(j%2?w:d)*.5,n=Math.max(2,Math.round(size/3));
    const detail=near&&(j===(z<12?0:2)||j===(x<-18?1:3));
    for(let i=0;i<n;i++){
     const u=(i+.5-n/2)*size/n;
     if(detail){
      opening(a,u,-3.72,depth,1.2,2.47,(i+lot)%6===0?1:2);
      if(h>7)opening(a,u,-7.61,depth,1.1,2.49,0);
      if(h>12)m05(a,pane,'iron',u,-11.36,depth+.047).scale.set(1.34,1.32,1)
     }else{
      m05(a,pane,lot%2?'iron':'black',u,-3.73,depth+.047).scale.set(1.24,1.22,1);
      if(h>7)m05(a,sash,'iron',u,-6.38,depth+.047).scale.set(1.14,2.42,1);
      if(h>12)m05(a,pane,'black',u,-11.36,depth+.047).scale.set(1.34,1.32,1)
     }
    }
    block(a,'dark',0,-4.14,depth,size+.34,.23,.54);
    if(h>11)block(a,'stone',0,-7.99,depth,size+.24,.26,.51);
    if(detail){
     for(const s of [-1,1])block(a,'dark',s*(size*.5-.21),-h*.5,depth,.46,h,.37);
     if(lot===1||lot===3)gallery(a,0,-4,depth,size*.71);
     else if(h>7)for(let s of [-1,1]){
      const e=put05(a,new T.Group(),s*(size*.5-.62),-5.25,depth);
      e.rotation.x=.38;block(e,'wood',-s*1.42,0,1,3.43,.142,2.26)
     }
    }
   }
 }
 function wheelHouse(tr,hub,r,front,span,foot,offset,heavy){
   // Dovetail splice plates, twin rivets and gussets belong to the rotating body.
   for(let i=0;i<16;i++){
    const rotor=put05(hub,new T.Group());rotor.rotation.z=i*TAU/16;
    for(const side of [-1,1]){
     const thick=i%2===0;
     block(rotor,thick?'iron':'copper',0,.793*r,side*.078*r,(thick?.085:.049)*r,.084*r,.016*r);
     if(thick)for(let s of [-1,1])beam05(rotor,'iron',V(0,.627*r,side*.042*r),V(s*.134*r,.768*r,side*.042*r),r*.028,r*.039);
     if(heavy||thick)cyl05(rotor,'brass',0,.807*r,side*.09*r,.011*r,.017*r,'z',6)
    }
   }
   for(const side of [-1,1]){
    const f=put05(tr,new T.Group(),0,0,offset*side);
    if(side<0)f.rotation.y=Math.PI;
    // A broad pedestal has to withstand bending loads beyond the axle itself.
    const h=-r*.227,cap=foot*.5;
    for(const s of [-1,1]){
     const x=s*span;
     masonry(f,x,(cap+foot)*.5,0,3.28,cap-foot,2.875,2);
     block(f,'stone',x,cap,0,3.85,.56,3.39);
     block(f,'iron',x,cap+.31,0,3.42,.27,2.43);
     beam05(f,'iron',V(x,cap+.31,0),V(s*.138*r,-.121*r,0),1.26,1.39);
     beam05(f,'copper',V(x,cap+.46,.65),V(s*.138*r,-.121*r,.65),.214,.124);
     block(f,'dark',x,foot*.797,.1,3.68,.49,2.99);
     block(f,'iron',x,cap-3.4,1.49,.496,6.5,.23);
     for(let m=0;m<4;m++){
       const t=(m+.5)/4;
       const bx=x*(1-t)+s*.138*r*t,by=(cap+.31)*(1-t)-.121*r*t;
       block(f,'copper',bx,by,.68,1.4,.33,.09);
       for(const u of [-1,1])cyl05(f,'brass',bx+u*.5,by,.76,.091,.11,'z',6)
     }
    }
    block(f,'iron',0,h-.5,.14,r*.68,1.02,1.59);
    block(f,'brass',0,h-.9,.96,r*.68,.105,.15);
    for(let s of [-1,1]){
     beam05(f,'iron',V(.334*r*s,h-.64,.18),V(.244*r*s,cap*.77,.22),.31,.45);
     block(f,'copper',s*.187*r,h*.71,.14,.5,.123*r,2.19);
     cyl05(f,'brass',s*.187*r,h*.34,.14,.184,.53,'',8)
    }
    if(side!==front&&!heavy)continue;
    gallery(f,0,h-.031,.86,r*.723,1.82);
    const edge=r*.315;
    for(const s of [-1,1]){
     const b=put05(f,new T.Group(),s*edge,h+.09,1.44);
     block(b,'iron',0,.57,0,.39,1.19,.39);
     cyl05(b,'brass',0,1.64,0,.088,1.25,'',8);
     cyl05(b,'hot',0,2.23,0,.154,.43,'',8);
     cyl05(b,'paint',0,2.52,0,.284,.27,'',8,.23)
    }
    const q=edge*.61;
    for(const s of [-1,1])block(f,'iron',q+s*.273,(h+cap)*.5,2.32,.073,h-cap+1.5,.084);
    for(let j=0;j<(h-cap)/.34+2;j++)block(f,'copper',q,cap+.34*j,2.33,.57,.065,.074);
    block(f,'iron',q,cap,1.14,1.59,.22,2.81);
    beam05(f,'iron',V(q,cap-2,.08),V(q,cap,2.33),.29,.27)
   }
 }
 function serviceDrum(root,w,h,level){
   // Sight tube beside a valve spindle. Both are accessible from the rail.
   for(let i=0;i<4;i++){
    const q=put05(root,new T.Group());q.rotation.y=(i+.5)*Math.PI/2;
    const y=level+1.42;
    block(q,'black',0,y,w,.97,2.88,.18);
    for(let k=0;k<8;k++)block(q,'iron',0,y-1.06+k*.291,w+.127,.916,.116,.24).rotation.x=.35;
    for(const side of [-1,1]){
     cyl05(q,'brass',side*.54,y,w+.077,.075,2.97,'',6);
     block(q,'copper',0,y+side*1.41,w+.13,1.16,.15,.22)
    }
    if(i%2)continue;
    const panel=put05(q,new T.Group(),1.21,y,w-.16);panel.rotation.y=.24;
    cyl05(panel,'iron',0,.86,0,.53,.52,'z',16);
    cyl05(panel,'brass',0,.86,.26,.48,.13,'z',16);
    cyl05(panel,'light',0,.86,.34,.391,.047,'z',16);
    block(panel,'black',-.078,.96,.377,.044,.34,.025).rotation.z=.66;
    cyl05(panel,'iron',0,-.26,.14,.22,.98,'z',10);
    tor05(panel,'red',0,-.26,.63,.424,.055,16,5);
    for(let j=0;j<3;j++)block(panel,'copper',0,-.26,.63,.072,.824,.05).rotation.z=j*Math.PI/3;
    cyl05(panel,'gold',0,-.26,.68,.109,.18,'z',6);
    for(let j=0;j<8;j++){
     const angle=.39+j*.693;
     block(panel,'iron',.32*Math.cos(angle),.86+.32*Math.sin(angle),.381,.062,.024,.021).rotation.z=angle
    }
   }
   for(let j=0;j<3;j++){
    const v=level-.28-j*h/6;
    for(let i=0;i<24;i++){
     const a=TAU*(i+.5)/24;
     const q=put05(root,new T.Group(),Math.sin(a)*w*1.122,v,Math.cos(a)*w*1.122);q.rotation.y=a;
     cyl05(q,'brass',0,.18,0,.088,.134,'z',6)
    }
   }
   for(let i=0;i<8;i++){
    const q=put05(root,new T.Group());q.rotation.y=(i+.5)*Math.PI/4;
    beam05(q,'iron',V(0,.18,w),V(0,w*.71,w*.39),.165,.16);
    block(q,'copper',0,w*.647,w*.41,.25,.39,.25)
   }
 }
 function viaduct(g,x,y,z,count,sz,turn){
   let p=put05(g,new T.Group(),x,y,z);p.rotation.y=turn;
   let shape=geo05('aquaduct',()=>{
     let s=new T.Shape();s.moveTo(-.51,0);s.lineTo(.51,0);s.lineTo(.51,-.57);s.lineTo(.4,-.57);s.absarc(0,-.57,.4,0,Math.PI,false);s.lineTo(-.51,-.57);s.closePath();return new T.ExtrudeGeometry(s,{depth:.21,bevelEnabled:false,curveSegments:8}).translate(0,0,-.105)
   });
   for(let i=0;i<count;i++){
    let x=i*sz;
    if(z===121||sz<14){
     // Projecting keystones and paired voussoirs support the pipe gallery.
     for(let side of [-1,1]){
      const f=.139*sz*side;
      for(let j=1;j<14;j++){
       const a=Math.PI*j/14,r=sz*.423,key=j===7;
       block(p,key?'dark':'stone',x+r*Math.cos(a),-sz*.57+r*Math.sin(a),f*.82,sz*(key?.105:.056),sz*.085,.34).rotation.z=a
      }
      block(p,'iron',x,-1.1,f*.76,sz,.34,.43);
      for(let j=-2;j<=2;j++)block(p,'iron',x+j*sz/5,-.52,f*.71,.18,1.15,.54)
     }
     for(let j=-2;j<=2;j++)block(p,'iron',x+j*sz/5,.54,0,.24,1.4,sz*.23)
    }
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
    serviceDrum(root,w,h,level);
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
 // Quays tie the water-side workshops, bell towers and boilers together.
 // The lower gallery sits above the high-water line with a projecting walk.
 function quay(x,z,w,d,y){
  const p=put05(g,new T.Group(),x,y,z);
  masonry(p,0,(-34-y)*.5,0,w,34+y,d,2);
  block(p,'stone',0,-.5,0,w+.67,1,d+.67);
  block(p,'tile',0,.02,0,w+.96,.24,d+.96);
  for(let h of [-7.2,-15])block(p,'iron',0,h,0,w+.57,.59,d+.57);
  for(let i=0;i<4;i++){
   const side=put05(p,new T.Group()),span=i%2?d:w,depth=(i%2?w:d)/2,n=Math.floor(span/4);
   side.rotation.y=i*Math.PI/2;
   for(let j=0;j<n;j++){
    const u=(j+.5-n/2)*span/n;
    opening(side,u,-6.72,depth,2.53,5.12,(i+j)%3);
    const xx=(j/n-.5)*span;
    block(side,'stone',xx,-11.74,depth,.88,21.71,.91);
    block(side,'iron',xx,-1.44,depth,1.43,1.56,1.37);
    beam05(side,'iron',V(xx,-4,depth+.23),V(xx,-.23,depth+1.27),.24,.22)
   }
   gallery(side,0,.08,depth,span,1.46);
   cyl05(side,'copper',0,-7.58,depth+.73,.41,span,'x',8)
  }
 }
 const quaySeed=seed05;
 quay(-14,65,47,18,-9);
 quay(-18,38,24,21,-11);
 quay(7,35,14,16,-10);
 quay(43,22,25,20,-10);
 quay(64,39,15,13,-13);
 quay(-5,-24,16,13,-14);
 quay(46,-24,17,13,-13);
 for(let [x,y,z,w,d] of [[-11,-.9,68,8.9,8],[-21,3.1,67,9.7,10],[4,-1.2,68,7.7,9],[-32.6,-.6,60,7,5.9]])
  house(g,x,y,z,w,9+y,d,0);
 viaduct(g,-1,-10,38,1,12,0);
 viaduct(g,7,-11,49.5,1,15,-Math.PI/2);
 // Cast-iron supply gallery across the eastern lock.
 viaduct(g,20,-11,29,2,10,0);
 // Flanged plinths at the junction of the pressure vessels and the dock.
 for(const [x,y,z,r] of [[7,-10,35,3],[36,-10,26,4],[45,-10,19,3.3],[-16,-11,45,4.2],[-20,-11,36,3]]){
   cyl05(g,'dark',x,y+.39,z,r*1.45,.76,'',12);
   cyl05(g,'iron',x,y+.87,z,r*1.35,.26,'',16);
   cyl05(g,'copper',x,y+1.06,z,r*1.29,.17,'',16);
   for(let i=0;i<12;i++){
    const arm=put05(g,new T.Group(),x,y,z);arm.rotation.y=(i+.5)*TAU/12;
    beam05(arm,'iron',V(0,1.03,r*1.25),V(0,2.62,r),.24,.28)
   }
 }
 seed05=quaySeed;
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
   let hub=gear(r,60);
   let tr=put05(g,new T.Group(),x,y,z);tr.rotation.y=rot;
   const offset=r*.15+1.39,foot=-y-14,span=.49*r;
   wheelHouse(tr,hub,r,z>100?-1:1,span,foot,offset,z>100||z>0&&x<0);
   finishStatic(hub);o.add(hub);rolls.push([hub,(random()+.5)*.036]);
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
 for(let [x,z,rot] of [[-156,11,1.35],[144,-50,-.92],[-101,-222,.36],[-58,189,2.65]]){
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
  const deck=14+33*height;
  // The lantern crowns the pumping hall. Smaller flues flank the roof line.
  const lantern=put05(p,new T.Group(),x>0?-6:6,deck,2.5);
  const shaft=14+7*Math.cos(x+z);
  masonry(lantern,0,shaft/2,0,10,shaft,10,1);
  for(let i=0;i<4;i++){
   const face=put05(lantern,new T.Group());face.rotation.y=i*Math.PI/2;
   for(let j=-1;j<=1;j++)opening(face,j*2.66,1,5.01,1.64,shaft-2.34,0);
   block(face,'light',4.67,shaft*.5,4.67,1.03,shaft,1.03);
   block(face,'brass',4.67,shaft+1.3,4.67,.48,4,.48)
  }
  for(let h of [-.98,0])block(lantern,h?'dark':'light',0,shaft+h,0,h?10.8:11.4,.64,h?10.8:11.4);
  m05(lantern,dome,x<0?'paint':'copper',0,shaft+.3,0).scale.set(5.3,8.9,5.3);
  cyl05(lantern,'brass',0,shaft+10,0,.69,5,'',8,.11);
  for(let i of [-1,1]){
   const h=19+i*3.14,b=deck-11*height;
   cyl05(p,'iron',i*18,b+h/2,-8,1.92,h,'',10,.71);
   for(let a of [.38,.84,1])cyl05(p,'brass',i*18,b+h*a,-8,2.1-.41*a,.79,'',10)
  }
  // The palace wheel projects in front of the facade, on a continuous bearing.
  if(z>150)continue;
  const wheelX=z>0?21:-21;
  cyl05(p,'iron',wheelX,24,21,3.12,21,'z');
  cyl05(p,'brass',wheelX,24,31.51,3.3,1.43,'z');
  put05(p,gear(24,64),wheelX,24,27.45);
  block(p,'dark',wheelX,-7,23.03,9.1,60,2.15);
  for(let s of [-1,1])beam05(p,'iron',V(wheelX,24,31.43),V(wheelX+s*9,-2,31.43),1.78,1.62);
  block(p,'dark',wheelX,-17.9,31.43,23,34,4.2);
 }
 // Three distant ridges. Correlated radial offsets make layered rock shelves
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
 ridge(213,58,.2);ridge(293,93,1.77);
 const ridgeSeed=seed05;ridge(389,131,3.62);seed05=ridgeSeed;
 // The old painted base sat below every arch. An open lock now reaches the
 // lower pipe galleries while all seven quay decks remain above it.
 const waterLevel=-18.65;
 const canal=new T.Mesh(new T.PlaneGeometry(1400,1400),new T.MeshStandardMaterial({
   color:0x17515b,roughness:.24,metalness:.22,side:T.FrontSide}));
 canal.position.y=waterLevel;canal.rotation.x=-Math.PI/2;canal.receiveShadow=true;
 canal.userData.canal=true;canal.name='下层水闸 · 运河';scene.add(canal);
 const lock=sector();
 // Scale cues at the wet line. Keep the dark apron low so no window is capped.
 for(const [x,z,w,d] of [[-14,65,47,18],[-18,38,24,21],[7,35,14,16],[43,22,25,20],[64,39,15,13],[-5,-24,16,13],[46,-24,17,13]]){
  block(lock,'paint',x,waterLevel+.023,z,w+.23,.83,d+.23);
  block(lock,'gunmetal',x,waterLevel+.458,z,w+.38,.13,d+.38);
  const edge=z+d/2;
  for(let side of [-1,1]){
   const a=x+side*(w*.5-1.2);
   for(let dx of [-.43,0,.43]){
    cyl05(lock,'oilwood',a+dx,waterLevel-1.1,edge+1.38,.218,5.8,'',10);
    for(let h of [.49,1.54,1.72])cyl05(lock,'iron',a+dx,waterLevel+h,edge+1.38,.24,.115,'',12)
   }
   block(lock,'gunmetal',a,waterLevel+1.89,edge+1.38,1.37,.15,.54);
   for(let h of [.5,1.47])beam05(lock,'iron',V(a,waterLevel+h,edge),V(a,waterLevel+h,edge+1.48),.16,.23);
   tor05(lock,'black',a,waterLevel+.79,edge+1.73,.46,.134,24,8);
   for(let s of [-1,1])beam05(lock,'antique',V(a+s*.25,waterLevel+1.2,edge+1.7),V(a+s*.42,waterLevel+1.9,edge+1.49),.046);
   if(side===1){
    cyl05(lock,'iron',a,waterLevel+2.22,edge+1.4,.123,.57);
    cyl05(lock,'hot',a,waterLevel+2.6,edge+1.4,.136,.3);
    for(let h of [2.45,2.77])cyl05(lock,'antique',a,waterLevel+h,edge+1.4,.199,.075);
   }else{
    block(lock,'line',a,waterLevel+1.11,edge+1.98,.19,2.38,.042);
    for(let j=0;j<=23;j++)block(lock,'black',a-.025,waterLevel+j*.1,edge+2.005,j%5?.058:.135,.031,.019);
    for(let h of [.67,1.87])block(lock,'iron',a,waterLevel+h,edge+1.68,.099,.08,.61)
   }
  }
 }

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
