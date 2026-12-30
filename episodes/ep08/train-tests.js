// G1 · Run on a fresh test page after pausing its animation loop. Geometry,
// hinges, controller and route planner are the same ones used while playing.
function testTrain08(){
 const expect=(ok,what)=>{if(!ok)throw Error('EP08/G1 train '+what)};
 const point=(x,z)=>({x,z}),round=n=>+n.toFixed(4);
 const results={doors:[],gangways:[],seatHeights:[],samples:0,crossings:0};
 preview=0;story=opening08();blocking=false;crossing=null;buildWorld();
 const {centres,threshold,axis,gangways,driver,doors,armrests}=layout.train;
 const advance=t=>{elapsed=t;moves.forEach(f=>f(t,.02));world.updateMatrixWorld(true)};
 expect(centres.length===3&&gangways.length===2&&doors.length===6&&armrests.length===36,'missing moving parts');
 expect(layout.coachSeats.length===6&&layout.trailerSeats.length===12,'seat count');
 advance(0);
 expect(doors.every(d=>Math.abs(d.part.position.x-d.x)<.001),'leaf initially displaced');
 expect(armrests.every(o=>Math.abs(o.pivot.rotation.x)<.001),'armrests already raised');
 for(const t of [.04,.51,.955,1.019]){
  advance(t);
  for(const x of centres){
   expect(!stands(x,threshold),'early door '+x);
   expect(!segment(point(x,axis),point(x,-1.6)),'premature crossing '+x)
  }
 }
 advance(1.02);
 expect(doors.every(d=>Math.abs(d.part.position.x-d.x-d.sign*1.041)<.001),'incomplete travel');
 expect(armrests.every(o=>o.pivot.rotation.x< -1.81),'incomplete rest lift');
 // Include the physical glass, even though it is transparent. Exclude decals,
 // contact shadows and reflective overlays. Restrict raycasts to the coach.
 const solids=[],bb=new THREE.Box3();
 world.traverseVisible(o=>{
  if(!o.isMesh||o.material.isShaderMaterial||o.material.transparent&&!o.material.userData.lowIron)return;
  bb.setFromObject(o);
  if(bb.min.z<5&&bb.min.y<=3&&bb.max.y>=-.08)solids.push(o)
 });
 const caster=new THREE.Raycaster();
 function read(x,y,z,i,j,k,max=3){
  caster.far=max;caster.set(v3(x,y,z),v3(i,j,k));
  const hit=caster.intersectObjects(solids,false)[0];
  expect(hit,'ray escaped '+[x,y,z,i,j,k]);return hit.distance
 }
 function clearance(x,z,cross){
  const dx=Number(cross),dz=1-dx;
  const width=[.31,1.20,1.89].map(y=>round(read(x,y,z,dx,0,dz)+read(x,y,z,-dx,0,-dz)));
  const height=[-.39,0,.39].map(n=>round(.36+read(x+n*dx,.36,z+n*dz,0,1,0)));
  let walkWidth=2*radius08;
  for(const sign of [-1,1]){
   let lo=0,hi=1.41;
   for(let n=0;n<18;n++){
    const mid=(lo+hi)*.5;
    if(stands(x+dx*mid*sign,z+dz*mid*sign))lo=mid;else hi=mid
   }
   walkWidth+=lo
  }
  expect(Math.min(...height)>=2.10,'headroom '+[x,z,height]);
  expect(Math.min(...width)>=.90&&walkWidth>=.9&&walkWidth<Math.min(...width)+.005,'width '+[x,z,width,walkWidth]);
  return {x,z,width,height,walkWidth:round(walkWidth)}
 }
 // The exterior doorway bends inwards with increasing height. Scan at its
 // meridian, then check the lowest lintel along the direction of travel.
 for(const x of centres){
  const widths=[[.31,-3.344],[1.20,-3.295],[1.89,-3.443]].map(([y,z])=>
   round(read(x,y,z,1,0,0)+read(x,y,z,-1,0,0)));
  const heights=[-.65,0,.65].map(dx=>round(.36+read(x+dx,.36,-3.59,0,1,0)));
  let hi=1.35,lo=0;
  for(let n=0;n<18;n++){
   const mid=(lo+hi)*.5;if(stands(x+mid,threshold)&&stands(x-mid,threshold))lo=mid;else hi=mid
  }
  const walkWidth=round(2*(lo+radius08));
  expect(Math.min(...heights)>=2.1,'boarding headroom '+[x,heights]);
  expect(Math.min(...widths)>=.9&&walkWidth>=.90&&walkWidth<Math.min(...widths)+.005,'jamb '+[x,widths,walkWidth]);
  results.doors.push({x,widths,heights,walkWidth})
 }
 for(const x of gangways){
  results.gangways.push(clearance(x,axis,false));
  for(const d of [-1,1])expect(!stands(x,axis+.61*d),'walk through bulkhead')
 }
 for(const p of [...layout.coachSeats,...layout.trailerSeats]){
  const height=round(.847-read(p.x,.847,p.z,0,-1,0));
  expect(height>=.425&&height<=.49&&!stands(p.x,p.z),'seat '+[p.x,p.z,height]);
  results.seatHeights.push(height)
 }
 // The five milled blanks must be seated on the centre pad, including
 // their distal ends. Ray origins are in the air gap above the receiver;
 // filter out the key itself so this cannot pass against its own top.
 const support=solids.filter(node=>{for(let p=node;p;p=p.parent)if(p===layout.keyRing)return false;return true});
 const grip=layout.keyRing;let maxSeatError=0,points=0;
 grip.traverse(o=>{
  if(!o.isMesh||o.geometry.type!=='ExtrudeGeometry')return;
  const pos=o.geometry.attributes.position,local=v3(),test=new Map();
  for(let i=0;i<pos.count;i++){
   local.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
   if(local.y>grip.position.y+.00001)continue;
   test.set(Math.round(100*local.z),local.clone())
  }
  for(const p of test.values()){
   caster.set(v3(p.x,p.y+.018,p.z),v3(0,-1,0));caster.far=.035;
   const hit=caster.intersectObjects(support,false)[0];expect(hit,'unsupported key blank');
   maxSeatError=Math.max(maxSeatError,Math.abs(hit.distance-.018));points++
  }
 });
 expect(points>=12&&maxSeatError<.00012,'key and cushion '+[points,maxSeatError]);
 results.keys={points,maxErrorMM:+(maxSeatError*1000).toFixed(4)};
 const routeCheck=(a,b)=>{
  const path=route(a,b);expect(path,'unreachable '+JSON.stringify([a,b]));
  let prev=a,metres=0;
  for(const p of path){
   expect(segment(prev,p),'blocked segment');
   const length=distance(prev,p),n=Math.ceil(length/.26);
   for(let k=0;k<=n;k++){
    const x=prev.x+(p.x-prev.x)*k/n,z=prev.z+(p.z-prev.z)*k/n;
    expect(stands(x,z),'illegal foot '+[x,z]);
    const floor=.12-read(x,.12,z,0,-1,0,.20);
    expect(Math.abs(floor)<.026,'floor '+[x,z,floor]);
    results.samples++
   }
   metres+=length;prev=p
  }
  return round(metres)
 };
 const end=point(centres[2]+2.56,axis),cab=point(driver,axis);
 expect(segment(end,cab)&&!stands(-4.89,axis)&&!stands(20.55,axis),'train ends');
 results.toCab=routeCheck(end,cab);
 for(const x of centres){
  const a=point(x,axis),b=point(x,-1.60);
  expect(segment(a,b)&&segment(b,a),'missing bridge');
  routeCheck(a,b);routeCheck(b,a);results.crossings+=2;
  routeCheck(b,point(3.4,.19));
  for(const d of [-1,1])expect(!stands(x+1.18*d,threshold),'off edge')
 }
 for(const [x,z] of [[-7,-4],[22,-5.35],[15,8],[14,13],[22.9,0]])
  expect(!stands(x,z),'unsupported floor '+[x,z]);
 // The outside of the rail tray must clear the moving equipment. Sample
 // the air gap above the outboard rail, separately from the painted belly.
 const tray=[],road=[],roof=[];
 world.traverseVisible(o=>{
  if(!o.isMesh||o.material.transparent||o.material.isShaderMaterial)return;
  for(let p=o;p;p=p.parent)if(p===layout.bus)return;
  bb.setFromObject(o);
  if(bb.min.y<-.02&&bb.min.z<0)tray.push(o);
  if(bb.max.x>11.2&&bb.max.z>7&&bb.min.y<=0&&bb.max.y>=-.01)road.push(o);
  if(bb.max.y>2.15&&bb.max.z>=10&&bb.min.z<26.8)roof.push(o);
 });
 for(const panel of layout.apron){
  bb.setFromBufferAttribute(panel.geometry.attributes.position).applyMatrix4(panel.matrixWorld);
  expect(bb.min.z>=-3.2,'hull embedded in rail bed '+bb.min.z);
 }
 caster.far=.122;
 for(const x of centres){
  caster.set(v3(x,-.906,-6.132),v3(0,-1,0));
  const floor=caster.intersectObjects(tray,false)[0];
  expect(floor&&floor.point.y<-.89&&floor.point.y> -1.00,'rail gap '+[x,floor?.point.y]);
 }
 let views=0;
 // Check the top edge of the invitation and both corners of each screen.
 for(const [x,z] of [[0,9.04],[-3.08,10.31],[layout.shots[5][1],layout.shots[5][3]],[0,18.6]]){
  const eye=v3(x,eye08,z);
  const targets=[-2.18,0,2.18].map(x=>v3(x,4.963,26.792));
  for(let j=0;j<6;j++)for(const side of [-1,1])targets.push(v3(j*2.132-5.33+side,4.534,26.803));
  for(const p of targets){
   const d=p.clone().sub(eye);caster.far=d.length()-.03;caster.set(eye,d.normalize());
   const hit=caster.intersectObjects(roof,false)[0];
   expect(!hit,'screen blocked '+[x,z,p.x,p.y,hit?.point.toArray()]);views++
  }
 }
 // Follow the live shuttle for an entire 28 s cycle, including both
 // reversals. Probe the actual road underneath all four wheel centres.
 const bus=layout.bus,first=bus.position.clone(),last=v3();
 let topSpeed=0,contacts=0,error=0;
 for(let step=0;step<=112;step++){
  elapsed=step*.25;moves.forEach(f=>f(elapsed,.25));
  bus.updateMatrixWorld(true);
  if(step===0)first.copy(bus.position);
  else topSpeed=Math.max(topSpeed,last.distanceTo(bus.position)*4);
  if(step>=44&&step<=68)expect(bus.position.distanceTo(v3(13.61,0,15))<.0001,'stop');
  last.copy(bus.position);
  for(const x of [-1.22,1.22])for(const z of [-2.6,2.6]){
   caster.set(v3(x,.16,z).applyMatrix4(bus.matrixWorld),v3(0,-1,0));caster.far=.22;
   const hit=caster.intersectObjects(road,false)[0];
   expect(hit,'bus over void '+[step,x,z]);
   error=Math.max(error,Math.abs(hit.point.y));contacts++
  }
 }
 expect(error<.00015&&first.distanceTo(last)<.001&&topSpeed<10.1,'shuttle continuity '+[error,topSpeed]);
 results.transit={views,contacts,topSpeed:round(topSpeed),maxErrorMM:round(error*1000)};
 return results
}
