/* Track centre and support meshes share the same distance sampler. */
function makeRoad(scene,surfaces=[]){
 const T=THREE, g=new T.Group(),pivots=[],vents=[],gates=[],trunnions=[];
 const curve=new T.CatmullRomCurve3([[-75,0,66],[-75,0,74],[-69,0,81],[-54,0,83],[-30,1,85],[2,2,91],[32,3.5,85],[51,3.4,68],[50,2.6,52],[28,1.2,38],[20,1,27],[20,1,21]].map(a=>V(...a)));
 curve.arcLengthDivisions=600;
 const start=curve.getLength(),air=start+9,end=start+83;
 function point(d,jump=true){
  if(d<0)return V(-75,0,66+d);
  if(d<start){let p=curve.getPointAt(d/start);p.y=Math.max(0,p.y);return p}
  // Ease the vertical curve into the launch hinge. A sharp crest here
  // catches the cabinet car's chain on the closed span during staging.
  const z=21-(d-start),u=(17-z)/5;
  const y=z>=17?1:z>=12?1+u*u*(2.8-1.85*u):z>=5?1.95-(12-z)*.95/7+(jump?1.48*4*(12-z)*(z-5)/49:0):z>=-6?(z+6)/11:0;
  return V(20,y,z)
 }
 function at(d,x=0,h=0){
  let p=point(d),v=point(d+.05).sub(point(d-.05)).normalize(),l=V(-v.z,0,v.x).normalize();
  p.addScaledVector(l,x);p.y+=h;return p
 }
 function along(d){let v=point(d+.08).sub(point(d-.08));return Math.atan2(-v.x,-v.z)}
 const line=(a,b,m,x,y,r)=>beam05(g,m,at(a,x,y),at(b,x,y),r);
 function deck(a,b,x,w,h,k,m){
  const geo=new T.BufferGeometry(),arr=[],ix=[],uv=[];let cnt=Math.ceil((b-a)/.52);
  for(let i=0;i<=cnt;i++){
   let d=a+(b-a)*i/cnt;
   for(let [l,j] of [[-1,0],[1,0],[1,-1],[-1,-1],[-1,0]]){arr.push(...at(d,x+l*w/2,h+j*k).toArray());uv.push(l,d)}
   if(!i)continue;
   for(let j=0;j<4;j++){let t=(i-1)*5+j;ix.push(t,t+1,t+5,t+1,t+6,t+5)}
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);let mesh=geo.toNonIndexed();mesh.computeVertexNormals();m05(g,mesh,m,0,0,0);
 }
 // The test lanes converge on one paved departure apron.
 block(g,'dark',-75,-17,77,36,33.94,10);block(g,'tile',-75,-.12,77,36,.24,10);
 for(let x of [-9,9]){const path=new T.CatmullRomCurve3([V(-75+x,.0005,66),V(-75+x,.0005,74),V(-69+x*.5,.0005,78.5),V(-59,.0005,81)]);m05(g,new T.TubeGeometry(path,26,.004,5,false),'line',0,0,0)}
 // Recess the two abutments beyond the swept underside of a lowered leaf.
 // Thin, replaceable landing plates cantilever up to the hinge barrels.
 const pocket=.98;
 for(let s of [-1,1]){
   const hinge=s>0?air:air+7, a=hinge-s*pocket,b=hinge-s*.022;
   deck(Math.min(a,b),Math.max(a,b),0,7.95,.006,.016,'iron');
   for(let x of [-1.2,1.2])deck(Math.min(a,b),Math.max(a,b),x,.13,.009,.012,'brass');
   cyl05(g,'brass',20,s===1?1.932:.982,s===1?12:5,.022,7.97,'x',12);
   block(g,'brass',20,s===1?1.95:1,s===1?12:5,7.95,.008,.044)
 }
 for(let [a,b] of [[0,air-pocket],[air+7+pocket,end-3]]){
  deck(a,b,0,8.4,-.26,1.2,'iron');deck(a,b,0,7.95,.006,.32,'causeway');
  // Separate stone cartway, abrasion strips, cast gutters and outer rocker.
  // The neutral carriageway keeps the old wheel-contact triangles intact.
  for(let s of [-1,1]){
   for(let [x,w,y,k,m] of [[3.94,.31,.21,.63,'dark'],[4.1,.22,-.52,.18,'brass'],[3.01,.095,.012,.025,'line'],[1.2,.12,.008,.025,'iron'],[1.22,.036,.009,.024,'brass']])deck(Math.max(a,31),b,s*x,w,y,k,m);
   let c=Math.ceil((b-a)/3);
   for(let j=0;j<c;j++){
    let d=a+(b-a)*j/c,e=a+(b-a)*(j+1)/c;
    if(d<31)continue;
    let p=at(d,3.92*s,.73);
    cyl05(g,'iron',...p.toArray(),.094,1.22,'',8);
    line(d,e,'brass',3.92*s,1.17,.066);line(d,e,'iron',3.92*s,.58,.046);
    line(d,e,'copper',4.26*s,.62,.265);
    // Bronze socket cast around each rail foot; double bead at the cap.
    const upright=put05(g,new T.Group(),...at(d,3.92*s).toArray());
    upright.rotation.y=along(d);
    block(upright,'gunmetal',0,.285,0,.296,.21,.31);
    cyl05(upright,'flange',0,.43,0,.139,.181,'',8,.72);
    for(let y of [.59,1.17])cyl05(upright,'antique',0,y,0,.118,.119,'',8);
    if(j%4!==0)cyl05(upright,'flange',0,1.347,0,.116,.12,'',8,.43);
    const edge=(run,x,y,width,height,span,m,angle=0)=>{
      const obj=block(g,m,...at(run,x*s,y).toArray(),width,height,span,along(run));
      obj.rotation.order='YXZ';
      obj.rotation.x=Math.atan2(at(run+.12).y-at(run-.12).y,.24);
      obj.rotation.z=angle;
      return obj
    };
    // Sump at the edge of each third bay. Keep the central running lane clear.
    if(j%3===1){
      const mid=(d+e)*.5;
      edge(mid,3.46,.012,.43,.014,1.32,'black');
      for(let a of [-1,1])edge(mid,3.46+a*.211,.024,.04,.04,1.35,'flange');
      for(let q=-6;q<=6;q++)edge(mid+q*.105,3.46,.029,.393,.033,.042,'gunmetal');
    }
    if(j%2===0){
      edge(d,3.93,.19,.361,.193,.42,'flange');
      edge(d,3.44,.016,.54,.025,.084,'flange');
      for(const l of [3.23,3.66])cyl05(g,'antique',...at(d,l*s,.033).toArray(),.03,.016,'',6);
    }
    // Riveted utility feed and a second insulated return.
    line(d,e,'gunmetal',4.20*s,1.012,.054);
    if(j%3!==0)line(d,e,'iron',4.28*s,-.26,.082);
    if(j%4===0){
      for(let i of [-1,1]){
       block(upright,'gunmetal',.122*i,3.01,0,.031,.56,.041);
       block(upright,'gunmetal',0,3.01,.122*i,.041,.56,.031)
      }
      cyl05(upright,'gunmetal',0,2.58,0,.084,.33,'',8,1.83);
      cyl05(upright,'antique',0,3.76,0,.049,.184,'',8,.1);
    }
    beam05(g,'gunmetal',at(d,4.26*s,.62),at(d+.047,4.26*s,.62),.367);
    beam05(g,'gunmetal',at(d+.148,4.26*s,.62),at(d+.201,4.26*s,.62),.367);
    for(let t of [-1,1])beam05(g,'antique',at(d-.036,3.93*s,.62+.11*t),at(d+.244,3.93*s,.62+.11*t),.036);
    beam05(g,'brass',at(d,4.26*s,.62),at(d+.16,4.26*s,.62),.326);
    beam05(g,'iron',at(d,4.26*s,-.97),at(e,4.26*s,-2.5),.117);
    line(d,e,'iron',4.26*s,-2.51,.15);
    if(j%4===0){cyl05(g,'brass',p.x,p.y+1,p.z,.074,2.4,'',8);cyl05(g,'hot',p.x,p.y+2.31,p.z,.144,.48,'',8);
     for(let y of [2.04,2.6])cyl05(g,'iron',p.x,p.y+y,p.z,.25,.09,'',8);
     cyl05(g,'paint',p.x,p.y+2.79,p.z,.28,.35,'',8,.08)}
   }
  }
  for(let d=a+12-(a?pocket:0);d<=b-2;d+=14){
    let p=at(d),parent=put05(g,new T.Group(),...p.toArray());parent.rotation.y=along(d);
    block(parent,'iron',0,-1.82,0,6.75,1.26,3.1);block(parent,'dark',0,-20,0,5.6,34,4.2);block(parent,'stone',0,-3,0,8.8,1.15,5.3);
    for(let s of [-1,1]){
     block(parent,'stone',s*2.54,-18,1.97,1.2,29.8,.96);
     beam05(parent,'iron',V(s*2.25,-7,0),V(s*4,-1.55,5),.43,.49);
     beam05(parent,'iron',V(s*2.25,-7,0),V(s*4,-1.55,-5),.43,.49)
    }
  }
 }
 // Closed leaves rotate down around their actual opposite end hinges.
 for(let s of [-1,1]){
  let root=put05(scene,new T.Group(),20,s===1?1.95:1,s===1?12:5);root.name=s>0?'起跳桥叶':'落地桥叶';
  let leaf=new T.Group();block(leaf,'iron',0,-.38,-s*1.92,8.1,.63,3.16);
  for(let i=0;i<9;i++){const cut=i?0:.023;block(leaf,'wood',0,-.05,-s*((i+.5)*3.5/9+cut/2),8,.1,3.5/9-cut)}
  for(let x of [-3.76,-1.2,1.2,3.76])block(leaf,'brass',x,-.006,-s*1.75,.16,.021,3.45);
  // The sloping span length belongs to the leaf; its hinge stays at the
  // support edge. Leave the central wheel path clear of the two stub axles.
  for(let x of [-3.66,-1.22,1.22,3.66]){
    block(leaf,'iron',x,-.73,-s*1.8,.14,.22,3.35);
    for(let j of [1,4,7])cyl05(leaf,'brass',x,-.873,-s*(j+.5)*3.5/9,.083,.097,'',6)
  }
  leaf.scale.z=Math.hypot(7,.95)/7;
  root.add(finishStatic(leaf));gates.push(root);
  let z=s===1?12:5,y=s===1?1.95:1;
  for(let j of [-1,1]){
   let x=20+j*4.22;beam05(g,'iron',V(x,-11,z+s*9),V(20,-11.5,s===1?22:-7),.62,.68);
   beam05(g,'iron',V(x,-8,z+s*9),V(x,-11,z+s*9),.53,.55);
   beam05(g,'iron',V(x,y-1,z),V(x,-11,z+s*9),.64,.7);
   beam05(g,'copper',V(x,y-2,z),V(x,-8,z+s*9),.27);
   cyl05(g,'iron',x,y+1.62,z+s*.42,.36,4.7);
   cyl05(g,'brass',x,y+3.88,z+s*.42,.52,.2);
   cyl05(g,'hot',x,y+4.13,z+s*.42,.3,.41);
   cyl05(g,'iron',x,y+4.68,z+s*.42,.56,.83,'',12,.07);
   const casing=put05(g,new T.Group(),x,y,z);
   cyl05(casing,'iron',j*.22,0,0,.238,1.65,'x',16);
   cyl05(casing,'brass',j*.13,0,0,.41,.31,'x',16);
   const hub=put05(scene,new T.Group(),x+j*.57,y,z);hub.rotation.y=Math.PI/2;
   const pinion=finishStatic(gear(1.14,18));hub.add(pinion);trunnions.push([pinion,s]);
   cyl05(casing,'gold',j*1.01,0,0,.19,.12,'x',12);
   beam05(casing,'iron',V(0,-.23,0),V(0,-1.79,s*1.95),.22,.31);
   beam05(g,'iron',V(x,-11,z+s*9),V(20+j*3.75,s===1?-.21:-1.21,z+s*15),.54,.46);
   block(g,'stone',x,-21,z+s*9,1.28,22,1.3);
   block(g,'dark',x,-10.97,z+s*9,1.8,.52,1.86);
  }
 }
 function wheel(parent,x,y,z,r,teeth,speed,ang=0){
   const wheel=finishStatic(gear(r,teeth)),o=put05(parent,new T.Group(),x,y,z);o.rotation.y=ang;o.add(wheel);pivots.push([wheel,speed,r,teeth]);return wheel
 }
 // Porticos. The open central envelope is at least 4.5 m wide at axle height.
 for(let [d,rad] of [[35,7],[96,8],[start-28,6.5],[start+48,5.7]]){
   let a=put05(g,new T.Group(),...at(d).toArray()),b=put05(scene,new T.Group(),...at(d).toArray());a.rotation.y=b.rotation.y=along(d);
   for(let s of [-1,1]){
    let x=s*(rad+.42);
    block(a,'dark',x,-16,0,2.8,37,4.6);block(a,'stone',x,2.1,0,2.99,1.52,4.95);
    cyl05(a,'iron',x,4,0,.73,3.1);cyl05(a,'copper',x,3.1,0,.93,.4);
    for(let k=0;k<2;k++)cyl05(a,'brass',x,3.36+k*1.49,0,.83,.18);
    beam05(a,'iron',V(x,3,0),V(x*.67,rad+4,0),.54,.57)
   }
   for(let k=0;k<20;k++){let angle=(k+.5)*Math.PI/20;
    block(a,k===9||k===10?'brass':'iron',Math.cos(angle)*rad,Math.sin(angle)*rad+4,0,rad*.161,.96,2.2).rotation.z=angle+Math.PI/2;
    for(let s of [-1,1])cyl05(a,'gold',Math.cos(angle)*rad,Math.sin(angle)*rad+4,s*1.1,.116,.26,'z',6)
   }
   for(let s of [-1,1])m05(a,new T.TorusGeometry(rad-.4,.152,6,32,Math.PI),'copper',0,4,s*1.12);
   // The arch is a pair of riveted steel webs joined across a ventilated
   // barrel. Anchor both spring points to the masonry bearing below.
   for(const face of [-1,1]){
    for(const [dr,thick,m] of [[.43,.11,'gunmetal'],[.26,.065,'antique'],[-.23,.045,'flange']])
     m05(a,geo05('rib'+rad+dr,()=>new T.TorusGeometry(rad+dr,thick,5,48,Math.PI)),m,0,4,face*1.109);
    for(let n=0;n<20;n++){
     const theta=(n+.5)*Math.PI/20;
     const web=put05(a,new T.Group(),Math.cos(theta)*rad,4+Math.sin(theta)*rad,face*1.117);
     web.rotation.z=theta;
     block(web,'gunmetal',0,.071*rad,0,1.026,.126,.128);
     for(let q of [-1,1])cyl05(web,'flange',q*.326,.071*rad,.08*face,.057,.073,'z',6)
    }
    for(let s of [-1,1]){
     let x=s*(rad+.42);
     block(a,'gunmetal',x,3.85,face*.95,.87,2.56,.446);
     for(let j=0;j<3;j++){
      block(a,'antique',x,3.04+j*.86,face*.95,1.19,.113,.69);
      cyl05(a,'flange',x,3.47+j*.86,face*1.174,.233,.113,'z',12)
     }
     for(let j of [-1,1])beam05(a,'gunmetal',V(x+j*.48,2.81,face*1.07),V(x-s*rad*.165,4+rad*.45,face*.71),.124,.144);
    }
   }
   const lower=d>start,ax=lower?6:rad*.49,h=lower?4.78:rad+2,r=lower?3.56:ax*1.038;
   // Overhead gears run on the approach face of the arch. Side gears have
   // backplates, bearing blocks and a clear central throat of 4.88 m.
   for(const sign of [-1,1]){
    const x=ax*sign,bracket=sign*(rad+.42),front=lower?3.13:2.02;
    wheel(b,x,h,front,r,32,sign*(lower?.42:.22));
    beam05(a,'iron',V(bracket,3.21,-.64),V(x,h,-.64),.47,.68);
    beam05(a,'iron',V(x,h,-.64),V(sign*rad*.72,4+rad*.71,-.64),.54,.67);
    block(a,'iron',x,h,0,1.63,1.4,2.26);
    for(let dz of [-1.24,1.21])cyl05(a,'brass',x,h,dz,.76,.27,'z',16);
    cyl05(a,'iron',x,h,(front-.98)*.5,.328,front+2.81,'z',16);
    cyl05(a,'copper',x,h,front+.66,.43,.19,'z',16);
    cyl05(a,'gold',x,h,front+.8,.28,.16,'z',8);
    for(let i=0;i<6;i++){
     const angle=i*TAU/6;
     cyl05(a,'iron',x+.356*Math.cos(angle),h+.356*Math.sin(angle),front+.78,.05,.096,'z',6)
    }
   }
 }
 for(let d of [start-46,start-38,start-30,start-19,start-9,start+65])for(let s of [-1,1]){
   let p=at(d,s*5.2),u=at(d,s*3.66,1.48);cyl05(g,'copper',p.x,p.y-3.3,p.z,.47,9.6);
   for(let j=0;j<4;j++)cyl05(g,'brass',p.x,p.y+.87-j*1.7,p.z,.57,.18);
   beam05(g,'copper',V(p.x,p.y+1.48,p.z),u,.31);beam05(g,'iron',u,at(d,s*3.92,1.48),.38);
   // Flanged steam nozzle, return line and saddle tied to the track girder.
   const outlet=at(d,s*3.55,1.48);
   beam05(g,'gold',u,outlet,.39);
   beam05(g,'black',outlet,at(d,s*3.54,1.48),.272);
   beam05(g,'iron',V(p.x,p.y-1.62,p.z),at(d,s*3,-1.62),.39,.54);
   beam05(g,'iron',V(p.x,p.y-4.72,p.z),at(d,s*3,-1.66),.21,.24);
   beam05(g,'copper',V(p.x,p.y-7.74,p.z),at(d,s*3.16,-1.48),.31);
   for(let t of [-1,1])beam05(g,'brass',V(p.x,p.y-2.43,p.z),at(d+1.28*t,4.03*s,-.89),.078);
   // Bolted flanges and a radial grease ring at the live steam ports.
   const mouth=put05(g,new T.Group(),...u.toArray());mouth.rotation.y=along(d);
   cyl05(mouth,'gunmetal',-s*.137,0,0,.364,.027,'x',20);
   cyl05(mouth,'black',-s*.158,0,0,.288,.017,'x',24);
   tor05(mouth,'copper',-s*.18,0,0,.256,.019,24,5).rotation.y=Math.PI/2;
   for(let j=0;j<10;j++){
    const theta=TAU*j/10;
    cyl05(mouth,'flange',-s*.178,.323*Math.sin(theta),.323*Math.cos(theta),.031,.063,'x',6)
   }
   vents.push([u,at(d,s*1.2,2.4).sub(u).normalize()])
 }
 function stripe(z,col){block(g,col,20,.008,z,7.5,.003,.18)}
 for(let z of [-11,-36,-61]){
  for(let j of [-2,0,2])stripe(z+j,j?'line':'chalk');
  // Distinctive twin, triple and finish flags remain readable in silhouette.
  for(const side of [-1,1]){
    const x=20+side*3.63,N=z===-11?1:z===-36?2:3;
    cyl05(g,'iron',x,1.45,z,.068,2.9,'',10);
    cyl05(g,'brass',x,2.93,z,.119,.13,'',10);
    for(let n=0;n<N;n++){
     block(g,N===1?'paint':N===2?'red':'iron',x-side*.288,2.58-.342*n,z,.58,.315,.062);
     block(g,'chalk',x-side*.29,2.58-.342*n,z,.384,.06,.069)
    }
  }
  for(let j=0;j<14;j++)block(g,'black',16.76+j*.5,.009,z+(j%2?-.20:.20),.48,.004,.4)
 }
 // Plaza and 3 approach fans. A single central socket always receives the core.
 block(g,'dark',20,-17.12,-67,75,34,18);block(g,'tile',20,-.14,-67,75,.28,18);
 for(let i of [-1,0,1]){
  let x=20+32*i;
  cyl05(g,'dark',x,-17.22,-66,10,34.16,'',48);cyl05(g,'stone',x,-.16,-66,10.18,.28,'',56);
  cyl05(g,'iron',x,-.026,-66,8.2,.06,'',80);cyl05(g,'wood',x,-.008,-66,7.84,.04,'',72);
  // Flush bronze rings are inlays, not cylindrical obstacles.
   for(let r of [.85,2.38,5.76,6.09,7.45,8.12])m05(g,geo05('tray'+r,()=>new T.RingGeometry(r-.016,r+.016,80)),'brass',x,.013,-66).rotation.x=-Math.PI/2;
  for(let j=0;j<48;j++){let a=j*TAU/48;block(g,'brass',x+7.78*Math.sin(a),.006,-66+7.78*Math.cos(a),.13,.014,.43,a)}
  if(i){
   block(g,'tile',x,-.18,-77,7.6,.35,2.3);
   const branch=new T.CatmullRomCurve3([V(20,-.26,-39),V(20+10*i,-.26,-46),V(x-4*i,-.26,-54),V(x,-.26,-64)]);
   for(let j=0;j<22;j++){
    let a=branch.getPointAt(j/22),b=branch.getPointAt((j+1)/22);
    let o=block(g,'dark',...a.clone().lerp(b,.5).toArray(),6,.48,a.distanceTo(b)+.36,Math.atan2(b.x-a.x,b.z-a.z));
    for(let s of [-1,1]){let u=V(2.85*s,.24,0).applyQuaternion(o.quaternion);beam05(g,'brass',a.clone().add(u),b.clone().add(u),.039)}
    if(j%7===4)cyl05(g,'stone',a.x,-16.95,a.z,2.18,33.1);
   }
  }
 }
 block(g,'line',25,.09,-67,.12,.025,7);block(g,'wood',26,.93,-69,2.35,.14,1.22);
 for(let s of [-1,1])for(let j of [-1,1])block(g,'iron',26+s,.45,-69+j*.45,.09,.9,.09);
 scene.add(finishStatic(g));
 function update(t,opening){
   for(let [w,s] of pivots)w.rotation.z=s*t+(s<0?.63*TAU/32:0);
   for(let [wheel,side] of trunnions)wheel.rotation.z=-side*opening*1.36;
   gates.forEach((o,i)=>o.rotation.x=-Math.atan(.95/7)+(i?-1:1)*opening*1.36)
 }
 // Closed leaves contribute to support for the two groups crossing before
 // the race. The stunt retains its prescribed airborne arc between the banks.
 update(0,0);
 const probe=makeDeckProbe05([g,...surfaces],gates);
 function seat(car,k,d){
   const wheels=car.userData.wheels;
   const stunt=k===9&&d>air-1.3&&d<air+8.3;
   let gaps=probe.measure(car,k);
   if(!stunt&&Math.abs(car.rotation.z)<.001){
     // Fit the front and rear contact planes, including unequal wheel radii.
     let front=Infinity,rear=Infinity,fz=0,rz=0;
     for(let i=0;i<gaps.length;i++){
      const z=wheels[i][0].position.z;
      if(z<0){front=Math.min(front,gaps[i]);fz=z}
      else{rear=Math.min(rear,gaps[i]);rz=z}
     }
     const diff=rear-front;
     if(Number.isFinite(diff)&&Math.abs(diff)>.001&&rz-fz>.1){
       car.rotation.x+=clamp05(diff/(rz-fz),-.055,.055);
       gaps=probe.measure(car,k)
     }
   }
   let dy=.0004-Math.min(...gaps);
   if(!Number.isFinite(dy))return;
   if(stunt)dy=Math.max(dy,Math.min(0,dy)*clamp05(Math.max(air-d-.8,d-air-7.8)*2));
   car.position.y+=dy
 }
 return {at,point,along,air,start,end,fixed:g,update,vents,pivots,gates,trunnions,pocket,probe,seat,exchanges:[start+32,start+57,start+82]}
}
// Vertical tyre clearance. For two projected triangles the difference of
// heights is affine, hence its minimum lies at a vertex of their intersection.
// Clip the tyre face by the three vertical planes of the paving triangle.
function makeDeckProbe05(roots,leaves){
 const cells=new Map(),cache=new WeakMap(),working=new Float64Array(42);
 let serial=0,faces=0;
 function collect(root,movable){
   root.updateWorldMatrix(true,true);
   root.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry,pos=g.attributes.position,ids=g.index?.array;
    const a=V(),b=V(),c=V();
    for(let i=0;i<(ids?.length||pos.count);i+=3){
     a.fromBufferAttribute(pos,ids?ids[i]:i).applyMatrix4(o.matrixWorld);
     b.fromBufferAttribute(pos,ids?ids[i+1]:i+1).applyMatrix4(o.matrixWorld);
     c.fromBufferAttribute(pos,ids?ids[i+2]:i+2).applyMatrix4(o.matrixWorld);
     const high=Math.max(a.y,b.y,c.y),low=Math.min(a.y,b.y,c.y);
     if(high<-.1||low>8.1)continue;
     const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z,det=dx*ez-ex*dz;
     if(det>=-1e-10)continue;
     const sx=((b.y-a.y)*ez-(c.y-a.y)*dz)/det,sz=(dx*(c.y-a.y)-ex*(b.y-a.y))/det;
     if(sx*sx+sz*sz>1)continue;
     const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x),z0=Math.min(a.z,b.z,c.z),z1=Math.max(a.z,b.z,c.z);
     if(x0>59||x1< -93||z0>104||z1< -119)continue;
     const plane={x0,x1,z0,z1,sx,sz,bias:a.y-sx*a.x-sz*a.z,high,low,movable,
       edge:[a.x,a.z,dx,dz,b.x,b.z,c.x-b.x,c.z-b.z,c.x,c.z,-ex,-ez],stamp:-1};
     ++faces;
     for(let ix=Math.floor(x0);ix<=x1;ix++)for(let iz=Math.floor(z0);iz<=z1;iz++){
       const key=ix*512+iz;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(plane)
     }
    }
   })
 }
 roots.forEach(o=>collect(o,false));leaves.forEach(o=>collect(o,true));
 function clip(t,p,i,j,k){
   let a=0,b=21,count=3;
   working.set(p.subarray(i,i+3),0);working.set(p.subarray(j,j+3),3);working.set(p.subarray(k,k+3),6);
   for(let n=0;n<12;n+=4){
     const e=t.edge,x=e[n],z=e[n+1],dx=e[n+2],dz=e[n+3];
     let last=a+3*(count-1),prev=dz*(working[last]-x)-dx*(working[last+2]-z),num=0;
     for(let h=a;h<a+3*count;h+=3){
       const val=dz*(working[h]-x)-dx*(working[h+2]-z);
       if((val>=0)!==(prev>=0)){
         const f=prev/(prev-val);
         for(let v=0;v<3;v++)working[b+3*num+v]=working[last+v]+f*(working[h+v]-working[last+v]);
         num++
       }
       if(val>=0){for(let v=0;v<3;v++)working[b+3*num+v]=working[h+v];num++}
       prev=val;last=h
     }
     if(!num)return Infinity;
     count=num;const tmp=a;a=b;b=tmp
   }
   let d=Infinity;
   for(let n=a;n<a+3*count;n+=3)d=Math.min(d,working[n+1]-t.sx*working[n]-t.sz*working[n+2]-t.bias);
   return d
 }
 function gap(w,r,closed){
   const m=w.matrixWorld.elements,x=m[12],y=m[13]-r,z=m[14];
   let planes=[],best=Infinity;++serial;
   for(let ix=Math.floor(x-r);ix<=x+r;ix++)for(let iz=Math.floor(z-r);iz<=z+r;iz++){
     const ls=cells.get(ix*512+iz);if(!ls)continue;
     for(const p of ls){
      if(p.stamp===serial)continue;p.stamp=serial;
      if((p.movable&&!closed)||p.low>y+.25||p.high<y-.32||p.x0>x+r||p.x1<x-r||p.z0>z+r||p.z1<z-r)continue;
      const near=y-p.sx*x-p.sz*z-p.bias;
      if(near>=-.19&&near<=.34)planes.push(p)
     }
   }
   if(!planes.length)return Infinity;
   let hull=cache.get(w);
   if(!hull){
    hull=[];
    for(const o of w.children){
     if(!o.isMesh)continue;
     const geo=o.geometry,p=geo.attributes.position.array,order=geo.index.array,ix=[];
     for(let i=0;i<order.length;i+=3){
       if([order[i],order[i+1],order[i+2]].some(k=>Math.hypot(p[3*k+1],p[3*k+2])>r*.89))
         ix.push(3*order[i],3*order[i+1],3*order[i+2])
     }
     if(ix.length)hull.push({p,ix,world:new Float64Array(p.length)})
    }
    cache.set(w,hull)
   }
   for(const {p,ix,world:q} of hull){
    for(let i=0;i<p.length;i+=3){
      const u=p[i],v=p[i+1],l=p[i+2];
      for(let j=0;j<3;j++)q[i+j]=m[j]*u+m[j+4]*v+m[j+8]*l+m[j+12]
    }
    for(let n=0;n<ix.length;n+=3){
      const i=ix[n],j=ix[n+1],k=ix[n+2],minY=Math.min(q[i+1],q[j+1],q[k+1]);
      if(minY>y+.145)continue;
      const x0=Math.min(q[i],q[j],q[k]),x1=Math.max(q[i],q[j],q[k]),z0=Math.min(q[i+2],q[j+2],q[k+2]),z1=Math.max(q[i+2],q[j+2],q[k+2]);
      for(const t of planes){
       if(x0>t.x1||x1<t.x0||z0>t.z1||z1<t.z0||minY-t.high>=best)continue;
       const lo=minY-(t.sx*(t.sx>0?x1:x0)+t.sz*(t.sz>0?z1:z0)+t.bias);
       if(lo>=best)continue;
       best=Math.min(best,clip(t,q,i,j,k))
      }
    }
   }
   return best
 }
 function measure(car,k){
   car.updateWorldMatrix(true,false);
   return car.userData.wheels.map(([w,r])=>{w.updateWorldMatrix(false,false);return gap(w,r,k<9)})
 }
 return {measure,faces}
}
