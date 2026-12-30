/* Track centre and support meshes share the same distance sampler. */
function makeRoad(scene){
 const T=THREE, g=new T.Group(),pivots=[],vents=[],gates=[],trunnions=[];
 const curve=new T.CatmullRomCurve3([[-75,0,66],[-75,0,74],[-69,0,81],[-54,0,83],[-30,1,85],[2,2,91],[32,3.5,85],[51,3.4,68],[50,2.6,52],[28,1.2,38],[20,1,27],[20,1,21]].map(a=>V(...a)));
 curve.arcLengthDivisions=600;
 const start=curve.getLength(),air=start+9,end=start+83;
 function point(d,jump=true){
  if(d<0)return V(-75,0,66+d);
  if(d<start){let p=curve.getPointAt(d/start);p.y=Math.max(0,p.y);return p}
  let z=21-(d-start), y=z>=17?1:z>=12?1+(17-z)*.19:z>=5?1.95-(12-z)*.95/7+(jump?1.48*4*(12-z)*(z-5)/49:0):z>=-6?(z+6)/11:0;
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
 for(let x of [-9,9]){const path=new T.CatmullRomCurve3([V(-75+x,.023,66),V(-75+x,.023,74),V(-69+x*.5,.023,78.5),V(-59,.023,81)]);m05(g,new T.TubeGeometry(path,26,.012,5,false),'line',0,0,0)}
 // Recess the two abutments beyond the swept underside of a lowered leaf.
 // Thin, replaceable landing plates cantilever up to the hinge barrels.
 const pocket=.98;
 for(let s of [-1,1]){
   const hinge=s>0?air:air+7, a=hinge-s*pocket,b=hinge-s*.022;
   deck(Math.min(a,b),Math.max(a,b),0,7.95,.006,.016,'iron');
   for(let x of [-1.2,1.2])deck(Math.min(a,b),Math.max(a,b),x,.13,.013,.012,'brass');
   cyl05(g,'brass',20,s===1?1.95:1,s===1?12:5,.022,7.97,'x',10);
 }
 for(let [a,b] of [[0,air-pocket],[air+7+pocket,end-3]]){
  deck(a,b,0,8.4,-.26,1.2,'iron');deck(a,b,0,7.95,.006,.32,'tile');
  for(let s of [-1,1]){
   for(let [x,w,y,k,m] of [[3.94,.31,.21,.63,'dark'],[4.1,.22,-.52,.18,'brass'],[3.01,.095,.012,.025,'line'],[1.2,.12,.013,.03,'iron'],[1.22,.036,.017,.024,'brass']])deck(Math.max(a,31),b,s*x,w,y,k,m);
   let c=Math.ceil((b-a)/3);
   for(let j=0;j<c;j++){
    let d=a+(b-a)*j/c,e=a+(b-a)*(j+1)/c;
    if(d<31)continue;
    let p=at(d,3.92*s,.73);
    cyl05(g,'iron',...p.toArray(),.094,1.22,'',8);
    line(d,e,'brass',3.92*s,1.17,.066);line(d,e,'iron',3.92*s,.58,.046);
    line(d,e,'copper',4.26*s,.62,.265);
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
  for(let x of [-3.76,-1.2,1.2,3.76])block(leaf,'brass',x,.01,-s*1.75,.16,.05,3.45);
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
   vents.push([u,at(d,s*1.2,2.4).sub(u).normalize()])
 }
 function stripe(z,col){block(g,col,20,.018,z,7.5,.008,.18)}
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
  for(let j=0;j<14;j++)block(g,'black',16.76+j*.5,.024,z+(j%2?-.20:.20),.48,.008,.4)
 }
 // Plaza and 3 approach fans. A single central socket always receives the core.
 block(g,'dark',20,-17.12,-67,75,34,18);block(g,'tile',20,-.14,-67,75,.28,18);
 for(let i of [-1,0,1]){
  let x=20+32*i;
  cyl05(g,'dark',x,-17.22,-66,10,34.16,'',48);cyl05(g,'stone',x,-.16,-66,10.18,.28,'',56);
  cyl05(g,'iron',x,-.026,-66,8.2,.06,'',80);cyl05(g,'wood',x,-.008,-66,7.84,.04,'',72);
  for(let r of [.85,2.38,5.76,6.09,7.45,8.12])tor05(g,'brass',x,.018,-66,r,.012,80).rotation.x=Math.PI/2;
  for(let j=0;j<48;j++){let a=j*TAU/48;block(g,'brass',x+7.78*Math.sin(a),.016,-66+7.78*Math.cos(a),.13,.03,.43,a)}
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
 return {at,point,along,air,start,end,update,vents,pivots,gates,trunnions,pocket,exchanges:[start+32,start+57,start+82]}
}
