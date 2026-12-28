(function(){
window.buildMechanisms=function(ctx,stationId){
const T=window.THREE||globalThis.THREE, id=+stationId, G=new T.Group(); G.name="EP07_Mechanisms_"+id;
const M=(c,r=.72,m=.38,more={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...more});
const mat={steel:M(0x5e686b),iron:M(0x313c40,.65,.65),pale:M(0x939d9b,.6,.45),rust:M(0x80604b,.91,.3),wood:M(0x54483c,.94,.03),dry:M(0x6e6252,.9,.02),brass:M(0x8c7953,.47,.72),black:M(0x202729,.94,.15),red:M(0x852f23,.65,.1),wet:M(0x314247,.23,.45),ice:M(0xb7d9db,.15,.05,{transparent:true,opacity:.72,depthWrite:false}),glass:M(0xa7ced2,.18,.04,{transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide}),cloth:M(0x66777a,.98,0,{side:T.DoubleSide}),white:M(0xd9d6c8,.86,.1),key:M(0xadb9bb,.35,.75),bulb:M(0xbbd5cc,.42,.1),alarm:M(0x773326,.38,.2)};
const clamp=(x)=>Math.max(0,Math.min(1,+x||0)), add=(p,o,x,y,z)=>{o.position.set(x,y,z);p.add(o);return o};
const mesh=(p,geo,m,x=0,y=0,z=0)=>{let o=new T.Mesh(geo,m);o.castShadow=true;o.receiveShadow=true;return add(p,o,x,y,z)};
const box=(p,x,y,z,a,b,c,m=mat.steel)=>mesh(p,new T.BoxGeometry(a,b,c),m,x,y,z);
const cyl=(p,x,y,z,r,h,m=mat.steel,seg=12)=>mesh(p,new T.CylinderGeometry(r,r,h,seg),m,x,y,z);
const tor=(p,x,y,z,R,r,m=mat.steel,seg=32)=>mesh(p,new T.TorusGeometry(R,r,8,seg),m,x,y,z);
const point=(p,a,b,r,m=mat.steel)=>{let A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);let o=mesh(p,new T.CylinderGeometry(r,r,d.length(),8),m,...A.clone().add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o};
const pgroup=(p,n,y,z,flip=false)=>{let q=new T.Group();q.name=n;add(p,q,0,y,z);if(flip)q.rotation.z=Math.PI;return q};
const anchor=(p,name,x,y,z)=>{let o=new T.Object3D();o.name=name;return add(p,o,x,y,z)};
const D=13/3, anchors={}; const beamMats=[mat.iron,mat.steel,mat.pale,mat.rust];
function bridge(name,y,flip){
 const bank=pgroup(G,"bank_"+name,y,20,flip), moving=pgroup(G,"bridge_"+name,y,20,flip);let maintenanceGate=null;
 // fixed quay-end deck and pockets; never carry the dock with the ship
 box(bank,0,-.14,1.72,2.62,.28,3.85,mat.iron);
 for(let k=0;k<8;k++)box(bank,0,.01,.23+k*.43,2.58,.027,.40,mat.dry);
 for(const s of [-1,1]){
  const access=id===4&&name==="lower"&&s===-1;
  if(access){
   // The mirror egress is an actual cut in the bank side-wall, closed by a hinged
   // safety leaf until the independent maintenance stair has a supported landing.
   for(const [a,b] of [[-.065,.34],[1.56,2.785]])box(bank,s*1.13,.75,(a+b)/2,.11,1.74,b-a,mat.iron);
   for(const z of [.08,.29,1.62,2.75]){box(bank,s*1.13,.95,z,.20,1.99,.18,mat.steel);box(bank,s*1.13,-.26,z,.36,.09,.33,mat.rust);}
   maintenanceGate=new T.Group();maintenanceGate.name="station4_mirror_egress_safety_leaf";add(bank,maintenanceGate,s*1.13,0,.34);
   box(maintenanceGate,0,.76,.61,.076,1.70,1.19,mat.iron);for(const z of [.055,1.16])box(maintenanceGate,0,.76,z,.11,1.7,.09,mat.steel);
   for(const hh of [.23,1.42])cyl(maintenanceGate,0,hh,0,.047,.13,mat.brass,12);
  }else{
   box(bank,s*1.13,.75,1.36,.11,1.74,2.85,mat.iron);
   for(const z of [.08,1.38,2.75]){box(bank,s*1.13,.95,z,.20,1.99,.23,mat.steel); box(bank,s*1.13,-.26,z,.36,.09,.37,mat.rust)}
  }
  point(bank,[s*1.22,-.24,.30],[s*1.22,-1.22,2.65],.083,mat.iron);
 }
 box(bank,0,2.02,1.39,2.60,.16,2.92,mat.iron);
 const pieces=[], markers=[];
 for(let i=0;i<3;i++){
  const p=new T.Group();p.name=name+"_telescoping_"+i;moving.add(p);pieces.push(p);
  const w=2.10+.20*(2-i), rail=w/2+.035, off=-i*.009;
  box(p,0,off-.10,0,w,.20,D+.018,mat.iron);
  for(let j=0;j<7;j++)box(p,0,off+.013,-D/2+.18+j*D/7,w-.02,.026,D/7-.018,j%4===0?mat.dry:mat.wood);
  for(const s of [-1,1]){
   box(p,s*(rail-.00),off-.12,0,.10,.27,D+.035,mat.steel);
   box(p,s*rail,off+.10,0,.07,.18,D+.018,mat.rust);
   point(p,[s*rail,.99+off,-D/2+.03],[s*rail,.99+off,D/2-.03],.039,mat.pale);
   point(p,[s*rail,.55+off,-D/2+.03],[s*rail,.55+off,D/2-.03],.028,mat.steel);
   for(const j of [-.44,0,.44]){
    const z=j*D;box(p,s*rail,.49+off,z,.066,.97,.066,mat.iron);box(p,s*rail,.03+off,z,.13,.046,.14,mat.rust);
    for(const k of [-1,1])cyl(p,s*(rail-.038),off+.059,z+k*.038,.012,.014,mat.brass,8);
   }
   // independent low steel guide, visible on the underside from the inspection window
   box(p,s*.56,off-.30,0,.125,.115,D+.018,mat.pale);
   for(let j=0;j<4;j++)box(p,s*.56,off-.238,-D/2+.22+j*.63,.32,.07,.09,mat.iron);
  }
  if(i===2){
   // Fixed input rail identifier, NOT a tag on a switched output bridge.
   // The original-vs-mirror mark is independent of where the downstream route exits.
   const a=new T.Group();a.name=name+"_fixed_input_marker";add(bank,a,.21,-.262,.048);a.rotation.x=-Math.PI*.32;
   let s=cyl(a,0,0,0,.135,.035,mat.brass,32);const h=tor(a,0,.022,0,.114,.022,mat.brass);h.rotation.x=Math.PI/2;markers.push({solid:s,hollow:h});
   box(p,0,off+.005,-D/2-.012,w,.055,.12,mat.pale);
  }
 }
 function move(q){q=clamp(q);const u=clamp(q/.84),f=u*u*(3-2*u),k=clamp((q-.84)/.16),lift=k*k*(3-2*k);for(let i=0;i<3;i++){pieces[i].position.z=(D*.5+.10+i*.045)*(1-f)-D*(i+.5)*f;pieces[i].position.y=-i*.31*(1-lift);}moving.visible=q>0.001;}
 function mark(isSolid,visible){for(const c of markers){c.solid.visible=!!isSolid&&visible;c.hollow.visible=!isSolid&&visible}}
 move(0);anchors[name+"Bank"]=anchor(bank,name+"Bank",0,0,0);anchors[name+"Grip"]=new T.Object3D();anchors[name+"Grip"].position.set(0,y+(flip?-1:1)*1.04,7);G.add(anchors[name+"Grip"]);
 for(const [side,x] of [["Original",-.45],["Mirror",.45]]){
   anchors[name+side+"Grip"]=anchor(G,name+side+"Grip",x,y+(flip?-1:1)*1.04,7.11);
   anchors[name+side+"Sender"]=anchor(G,name+side+"Sender",x,y+(flip?-1:1)*1.04,6.55);
 }

 return {bank,moving,pieces,mark,move,y,flip,maintenanceGate};
}
const top=bridge("upper",1.25,false),bot=bridge("lower",-2.45,true);
const ship=new T.Group();ship.name="dock_side_ship_hardware";G.add(ship);ship.position.z=3.75;
// compact centre slide and lock assembly; boat's wall/windows belong to separate module
box(ship,-.92,-.58,3.18,.64,4.18,.14,mat.iron);
for(const x of [-1.20,-.64])box(ship,x,-.60,3.25,.065,4.20,.09,mat.brass);
for(const y of [-2.48,-.60,1.29])box(ship,-.92,y,3.24,.66,.10,.12,mat.iron);
// Receiver side has a sealed service casing. Track and selected route are not
// optically observable. Only an explicitly requested director cutaway may reveal it.
const guard=box(ship,-.92,-.56,3.48,.61,4.13,.055,mat.steel);guard.name='sealed_key_conveyor_maintenance_cover';guard.castShadow=true;
for(const x of [-1.215,-.625]){box(ship,x,-.56,3.30,.048,4.13,.345,mat.iron);for(let j=0;j<6;j++){let q=cyl(ship,x,-2.43+j*.74,3.511,.014,.012,mat.pale,8);q.rotation.x=Math.PI/2;}}
for(const y of [-2.58,1.46])box(ship,-.92,y,3.30,.61,.085,.345,mat.iron);
const carrier=new T.Group();add(ship,carrier,-.92,-.58,3.31);
box(carrier,0,0,0,.34,.18,.11,mat.iron);for(const x of [-.18,.18])cyl(carrier,x,0,0,.045,.08,mat.brass);
box(carrier,0,.08,.04,.19,.034,.09,mat.pale);
let key=new T.Group();add(carrier,key,0,.10,.077);
tor(key,-.032,0,0,.014,.004,mat.key,18);box(key,.020,0,0,.082,.013,.007,mat.key);box(key,.043,-.012,0,.02,.019,.007,mat.key);box(key,.061,-.008,0,.014,.014,.007,mat.key);
const console=new T.Group();add(ship,console,-1.60,-.60,3.22);box(console,0,0,0,.45,.43,.16,mat.steel);
const accessLid=box(console,0,.015,.09,.36,.34,.025,mat.iron);accessLid.name='sealed_junction_lid';
for(let x of [-.15,.15])for(let y of [-.12,.15]){let b=cyl(console,x,y,.109,.012,.009,mat.pale,8);b.rotation.x=Math.PI/2;}
const lockMat=mat.alarm.clone(),led=mesh(console,new T.SphereGeometry(.025,12,8),lockMat,0,.10,.13);
const lever=new T.Group();add(console,lever,0,-.10,.115);point(lever,[0,0,0],[.08,.17,0],.019,mat.brass);mesh(lever,new T.SphereGeometry(.037,12,8),mat.black,.08,.17,0);
const flaps=[];
for(const [name,y,s] of [["upper",1.25,1],["lower",-2.45,-1]]){
 const q=pgroup(ship,"hands_"+name,y,3.25,s<0);
 for(const x of [-.45,.45]){
  // Two independently accessible handles; actual geometry and trigger anchors agree.
  for(const z of [-.45,.11]){
   box(q,x,1.04,z-.045,.18,.12,.055,mat.iron);
   const h=tor(q,x,1.04,z,.055,.013,mat.brass,20);h.rotation.y=Math.PI/2;
   point(q,[x-.05,1.04,z],[x+.05,1.04,z],.016,mat.pale);
  }
 }
 const flap=new T.Group();add(q,flap,0,1.80,.05);
 for(let i=0;i<9;i++)box(flap,-.44+i*.11,-.46,0,.108,.92,.045,mat.cloth);
 flap.scale.y=.001;flaps.push(flap);
}
anchors.centralSlot=anchor(ship,"centralSlot",-.92,-.58,3.40);
anchors.carrier=key;anchors.selector=lever;
let specials=[], anim=[],mirrorEgress=null;const variantVisuals={text:[],v3:[]};
function obj(n,p,x,y,z){let q=new T.Group();q.name=n;add(p,q,x,y,z);specials.push(q);return q}
function evidenceGroup(b,idx,n){return obj(n,b.pieces[idx],0,0,0)}
if(id===1){
 const e=evidenceGroup(bot,2,"dry_board_support");box(e,0,-.39,-.28,.92,.135,.91,mat.dry);
 for(const x of [-.39,.39])point(e,[x,-.36,-.72],[x,-.63,.12],.065,mat.iron);
 // The text source board is above; only the loose rivet appears at the lower exit.
 // The AGY graphic version retains its lower board. Keep the same evidence anchors.
 const exitRivet=obj("lower_exit_loose_rivet",bot.pieces[2],0,0,0);
 const riv=cyl(exitRivet,.31,-.398,-.43,.028,.06,mat.brass);box(exitRivet,0,-.39,-.43,.35,.10,.38,mat.pale);
 const shutter=obj("occluding_dry_board",e,0,-.5225,-.28);box(shutter,0,0,0,.98,.10,.95,mat.iron);
 anim.push((a,t,v,upper,variant)=>{const target=(variant==="text"?top:bot).pieces[2];if(e.parent!==target)target.add(e);shutter.position.z=-.28-v*1.0;riv.position.y=-.40+(v>.6?.008*Math.sin(t*8):0)});
 anchors.dryBoard=anchor(e,"dryBoard",0,-.42,-.25); anchors.looseRivet=riv;
}
if(id===2){
 const drops=[], wetTraces=[];for(let i=0;i<3;i++){
  let e=evidenceGroup(top,i,"wet_hand_rail_"+i);variantVisuals.v3.push(e);
  wetTraces.push(box(e,.77,.995,0,.045,.045,D-.02,mat.wet));
  for(let j=0;j<7;j++){let d=mesh(e,new T.SphereGeometry(.018,7,5),mat.ice,.76,.965,-D*.46+j*D/7);d.scale.y=1.7;drops.push(d)}
  wetTraces.push(box(e,.56,-.365,0,.064,.02,D-.02,mat.wet));
 }
 anim.push((a,t,v)=>{wetTraces.forEach((o,i)=>o.visible=a&&v>.05+i*.10);drops.forEach((d,i)=>{d.visible=a&&v>.15+i/drops.length*.28;d.position.y=.985-.085*((t*1.1+i*.17)%1)})});
 anchors.wetRail=anchor(top.pieces[2],"wetRail",.77,.98,-.7);
 // Text version: physical mirror/observation opening, paired witness papers; dimensions illustrative.
 const patch=obj("text02_cracked_observation_glass",bot.bank,1.3,1.05,.45);variantVisuals.text.push(patch);
 for(const x of [-.48,.48])box(patch,x,0,0,.06,.98,.08,mat.iron);
 box(patch,0,-.48,0,.99,.06,.08,mat.iron);box(patch,0,.48,0,.99,.06,.08,mat.iron);
 // True missing upper-left corner in the pane itself, with a finite-thickness
 // fracture edge. No fake painted white line over a complete rectangle.
 const sh=new T.Shape();sh.moveTo(-.455,-.44);sh.lineTo(.455,-.44);sh.lineTo(.455,.44);sh.lineTo(-.218,.44);sh.lineTo(-.329,.345);sh.lineTo(-.455,.244);sh.closePath();
 const geo=new T.ExtrudeGeometry(sh,{depth:.022,bevelEnabled:false,steps:1});geo.translate(0,0,-.011);
 mesh(patch,geo,mat.glass).name='text02.true_missing_glass_corner';
 const edgeMat=M(0xc2c9c2,.24,.06,{transparent:true,opacity:.54,depthWrite:false});
 point(patch,[-.218,.44,.010],[-.329,.345,.010],.0022,edgeMat);point(patch,[-.329,.345,.010],[-.455,.244,.010],.0022,edgeMat);
 for(const [i,b] of [top,bot].entries()){
  const p=evidenceGroup(b,2,"text02_witness_paper_"+i);variantVisuals.text.push(p);
  box(p,.76,.92,-.68,.36,.022,.28,mat.white);
  // Both witnesses draw the same frame, one chipped left and one chipped right.
  // No fabricated vessel-name text and no color-coded identity answer.
  const strokes=[[-.132,-.10],[.132,-.10],[.132,.10],[ -.065,.10],[-.132,.040],[-.132,-.10]];
  const sign=i===1?1:-1;for(let j=0;j<strokes.length-1;j++){let a=strokes[j],c=strokes[j+1];point(p,[.76+sign*a[0],.935,-.68+a[1]],[.76+sign*c[0],.935,-.68+c[1]],.0018,mat.black);}
  point(p,[.67,.935,-.72],[.84,.935,-.72],.0014,mat.black);
 }

}
if(id===3){
 const cart=obj("ice_cart",bot.bank,1.9,0,.95);const trailGroups=[];
 box(cart,0,.30,0,1.02,.10,1.33,mat.wood);for(const x of [-.41,.41]){
  box(cart,x,.45,0,.08,.30,1.33,mat.iron);
  for(const z of [-.44,.44]){let w=cyl(cart,x,.13,z,.15,.09,mat.iron,16);w.rotation.z=Math.PI/2;tor(cart,x,.13,z,.105,.012,mat.rust).rotation.y=Math.PI/2}
 }
 for(let k=0;k<10;k++){let b=mesh(cart,new T.IcosahedronGeometry(.15+(k%3)*.018,0),mat.ice,-.28+(k%3)*.28,.43+Math.floor(k/6)*.19,-.42+Math.floor(k/3)%3*.35);b.scale.set(1.25,.8,.92);b.rotation.set(k*.73,k*.31,k*.8)}
 const ice=[], melt=[];for(let i=0;i<3;i++){let e=evidenceGroup(bot,i,"melt_trail_"+i);trailGroups.push(e);melt.push(box(e,.55,.035,0,.18,.011,D-.03,mat.wet));for(let j=0;j<11;j++){let o=mesh(e,new T.IcosahedronGeometry(.028+(j%4)*.01,0),mat.ice,.53+(j%3)*.045,.065,-D*.47+j*D/11);o.scale.set(1.2,.62,.9);o.rotation.y=j;ice.push(o)}}
 anim.push((a,t,v,upper,variant)=>{const b=variant==="text"?top:bot;if(cart.parent!==b.bank)b.bank.add(cart);for(let i=0;i<3;i++)if(trailGroups[i].parent!==b.pieces[i])b.pieces[i].add(trailGroups[i]);cart.position.z=.95-v*.72;melt.forEach((o,i)=>o.visible=a&&v>.08+i*.24);ice.forEach((o,i)=>o.visible=a&&v>i/ice.length*.75)});
 anchors.iceCart=cart;anchors.iceTrail=anchor(trailGroups[2],"iceTrail",.57,.08,-.8);
 // Text version: brass net tie establishes connection to source; ice-water trail is upper-route relative to ship.
 const net=obj("text03_brass_net_knot",top.pieces[2],1.22,.4,0);variantVisuals.text.push(net);
 for(let j=0;j<7;j++)point(net,[-.12,-.40,-.94+j*.30],[-.12,.40,-.94+j*.30],.014,mat.brass);
 for(let j=0;j<4;j++)point(net,[-.12,-.37+j*.24,-1.0],[-.12,-.37+j*.24,1.0],.014,mat.brass);
 const knot=tor(net,-.12,.08,-.18,.09,.026,mat.brass);knot.rotation.y=Math.PI/2;

}
if(id===4){
 // AGY V3 p.7–8 central section: one coupled missing-tooth selector at the quay,
 // not two separate decorative gears or a second distant landmark flywheel.
 // All interactive anchors, bridge datums, game transition times and waterline stay unchanged.
 const gearBase=obj("station4_gear_assembly",G,2.80,-.53,19.40);
 const named=(n,c,r,m)=>{let q=M(c,r,m);q.name=n;return q};
 const iron= named('station4 cast iron graphite',0x4a5354,.76,.22);
 const flange= named('station4 steel machined faces',0x788486,.39,.78);
 const coat= named('station4 paint flaked blue grey',0x526467,.78,.05);
 const oxide= named('station4 rust oxide',0x765647,.91,.03);
 const brass= named('station4 bronze bearing alloy',0x86714c,.55,.62);
 const grease= named('station4 grease iron seal',0x242d2d,.92,.05);
 const enamel= named('station4 paint weathered ivory enamel',0x939c91,.86,.03);
 const rubber= named('station4 iron seal',0x22282a,.9,0);
 function bevel(w,h,d,r=.025){r=Math.min(r,w*.22,h*.22,d*.22);let x=w/2-r,y=h/2-r,shape=new T.Shape();shape.moveTo(-x,-y);shape.lineTo(x,-y);shape.lineTo(x,y);shape.lineTo(-x,y);shape.closePath();let g=new T.ExtrudeGeometry(shape,{depth:d-r*2,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:2,steps:1,curveSegments:1});g.translate(0,0,-d/2+r);return g}
 function plate(p,x,y,z,w,h,d,m=coat,r=.025,name='fabricated plate'){let q=mesh(p,bevel(w,h,d,r),m,x,y,z);q.name=name;return q}
 function disc(p,x,y,z,r,len,m=flange,seg=48){let q=cyl(p,x,y,z,r,len,m,seg);q.rotation.x=Math.PI/2;return q}
 function hex(p,x,y,z,r,len,m=flange){let q=disc(p,x,y,z,r,len,m,6);q.rotation.y+=Math.PI/6;return q}
 function boltRing(p,r,n,z,head=.046){let washer=new T.CylinderGeometry(head*1.32,head*1.32,.018,14);washer.rotateX(Math.PI/2);let nut=new T.CylinderGeometry(head,head,.052,6);nut.rotateX(Math.PI/2);for(let [g,m,zz] of [[washer,grease,z],[nut,flange,z-.024]]){let q=new T.InstancedMesh(g,m,n),mat4=new T.Matrix4();for(let i=0;i<n;i++){let a=(i+.5)*Math.PI*2/n;mat4.makeRotationZ(a+.16*jitter(i));mat4.setPosition(Math.cos(a)*r,Math.sin(a)*r,zz);q.setMatrixAt(i,mat4)}q.instanceMatrix.needsUpdate=true;q.computeBoundingBox();q.computeBoundingSphere();q.castShadow=true;q.receiveShadow=true;p.add(q)}}
 function jitter(i){return Math.sin(i*1.618)*.8}
 function ring(p,x,y,z,outer,inner,depth,m=iron,be=.013){
  let sh=new T.Shape();sh.absarc(0,0,outer,0,Math.PI*2);let path=new T.Path();path.absarc(0,0,inner,0,Math.PI*2,true);sh.holes.push(path);
  let geo=new T.ExtrudeGeometry(sh,{depth:depth-2*be,bevelEnabled:true,bevelSize:be,bevelThickness:be,bevelSegments:2,curveSegments:64});geo.translate(0,0,-depth/2+be);return mesh(p,geo,m,x,y,z);
 }
 // Fixed load frame: two continuous deep girders behind the rotating gear, bolted end feet,
 // cross members and gussets. No giant unbroken plastic background slab.
 for(let x of [-1.22,1.22]){
  plate(gearBase,x,0,.59,.16,3.46,.25,coat,.014,'vertical frame web');
  for(let z of [.42,.76])plate(gearBase,x,0,z,.38,3.49,.072,iron,.008,'I beam flange');
  for(let y of [-1.64,1.64]){plate(gearBase,x,y,.57,.62,.13,.66,iron,.012,'joint flange');for(let dz of [.30,.82])for(let sx of [-1,1]){let q=cyl(gearBase,x+sx*.20,y+(y>0?-.09:.09),dz,.045,.082,flange,6);}}
 }
 // Sole plates span the last measured gap to each actual inverted/normal deck bearing surface.
 for(let x of [-1.22,1.22])for(const [y,ht] of [[1.68,.20],[-1.80,.24]]){plate(gearBase,x,y,.60,.47,ht,.60,iron,.012,'quay deck anchored sole plate');for(let k of [-1,1]){let q=cyl(gearBase,x+k*.14,y,.46,.044,ht+.08,flange,6);q.name='quay foundation anchor stud';}}
 for(let y of [-1.59,1.59]){plate(gearBase,0,y,.58,2.68,.16,.36,coat,.014,'horizontal beam web');plate(gearBase,0,y-.13,.58,2.68,.075,.52,iron,.009);plate(gearBase,0,y+.13,.58,2.68,.075,.52,iron,.009);}
 // Reinforced mounting backplate, only behind the gear centre and pinion bearings.
 plate(gearBase,0,0,.61,2.22,2.30,.17,coat,.026,'central machined bearing bulkhead');
 for(let x of [-.92,.92])for(let y of [-.92,.92])hex(gearBase,x,y,.494,.073,.10,flange);
 for(let x of [-1.12,1.12])for(let y of [-1.46,1.46]){
  const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(-Math.sign(x)*.30,0);sh.lineTo(0,-Math.sign(y)*.27);sh.closePath();const ge=new T.ExtrudeGeometry(sh,{depth:.072,bevelEnabled:false});let q=mesh(gearBase,ge,oxide,x,y,.37);q.name='welded triangular gusset';
 }
 // Derived spur-gear geometry. Common-module 19:8 pair (pitch distance 1.441m) matches
 // the old mechanism ratio ~2.38 with actual tapered teeth and clearance, no cubical glued blocks.
 const centerDist=Math.hypot(.75,1.23),module=centerDist*2/27,r1=module*19/2,r2=module*8/2;
 function gear(p,x,y,R,n,missing,phase){
  const g=new T.Group();add(p,g,x,y,0);g.name=missing>=0?'station4 forged missing-tooth gear':'station4 pinion gear';
  const step=Math.PI*2/n,root=R-module*1.13,outer=R+module*.88,inner=Math.max(R*.55,root*.66),sh=new T.Shape();
  // Approximate smooth involute-like flank taper; root, pitch, tip use three radii,
  // tooth is integral to a single extrusion and one position is genuinely absent.
  let first=true;
  for(let j=0;j<n;j++){
   let aa=phase+j*step;
   let profile=(j===missing)?[[-.50,root],[-.32,root],[0,root],[.32,root],[.50,root]]:[[-.50,root],[-.32,root],[-.26,R*.985],[-.17,outer],[-.07,outer*1.001],[.07,outer*1.001],[.17,outer],[.26,R*.985],[.32,root],[.50,root]];
   for(const [f,rr] of profile){let x=Math.cos(aa+f*step)*rr,y=Math.sin(aa+f*step)*rr;first?(sh.moveTo(x,y),first=false):sh.lineTo(x,y)}
  }sh.closePath();
  let hole=new T.Path();hole.absarc(0,0,inner,0,2*Math.PI,true);sh.holes.push(hole);
  const depth=n>10?.28:.24,be=.016,geo=new T.ExtrudeGeometry(sh,{depth:depth-2*be,bevelEnabled:true,bevelSize:be,bevelThickness:be,bevelSegments:3,curveSegments:64,steps:1});geo.translate(0,0,-depth/2+be);
  let rim=mesh(g,geo,[iron,flange]);rim.name='single forged toothed ring, recessed flanks, missing segment';rim.userData={pitchRadius:R,module,toothCount:n,missingTooth:missing};
  // Stacked machined rim face, real separate central hub and 6 tapering cast spokes.
  ring(g,0,0,-depth/2-.025,root*.96,inner*.995,.073,flange,.009);
  ring(g,0,0,depth/2+.025,root*.96,inner*.995,.072,iron,.009);
  const hubR=n>10?R*.245:R*.35;
  disc(g,0,0,0,hubR,.42,iron);disc(g,0,0,-.256,hubR*.76,.13,brass);ring(g,0,0,-.326,hubR*.58,hubR*.29,.045,flange,.006);
  const endR=inner+.035,spokeN=n>10?6:4;
  for(let i=0;i<spokeN;i++){let aa=i*Math.PI*2/spokeN+.13,sp=new T.Shape(),w0=hubR*.36,w1=R*.085;sp.moveTo(hubR*.63,-w0);sp.lineTo(endR,-w1);sp.lineTo(endR,w1);sp.lineTo(hubR*.63,w0);sp.closePath();let gg=new T.ExtrudeGeometry(sp,{depth:.16,bevelEnabled:true,bevelThickness:.017,bevelSize:.017,bevelSegments:2,steps:1});gg.translate(0,0,-.08);let o=mesh(g,gg,iron);o.rotation.z=aa;
   let rib=plate(g,Math.cos(aa)*(hubR+inner)*.50,Math.sin(aa)*(hubR+inner)*.50,-.107,(inner-hubR)*.68,R*.037,.039,oxide,.008,'cast reinforcing rib');rib.rotation.z=aa;}
  boltRing(g,hubR*.84,n>10?8:6,-.226,n>10?.036:.025);
  // Shaft goes through bearing bulkhead, split seals and locknut, not floating from the plate.
  const shaft=obj('station4 rotating shaft',g,0,0,.34);disc(shaft,0,0,0,hubR*.35,.78,flange,32);disc(shaft,0,0,.37,hubR*.55,.14,brass,24);
  let dust=ring(g,0,0,-.332,hubR*.79,hubR*.63,.045,oxide,.004);dust.name='oxidized central bearing edge';
  if(missing>=0){const aa=phase+missing*step,notch=obj('missing tooth inspection edge',g,Math.cos(aa)*(root-.025),Math.sin(aa)*(root-.025),-.155);notch.rotation.z=aa;plate(notch,0,0,0,.045,.095,.021,oxide,.004);plate(notch,-.045,.0,-.002,.025,.056,.021,flange,.004);}
  return g
 }
 const a=gear(gearBase,0,0,r1,19,4,-.10),b=gear(gearBase,.75,1.23,r2,8,-1,Math.PI/8);
 for(const [x,y,r] of [[0,0,r1*.31],[.75,1.23,r2*.46]]){
  const carrier=obj('fixed split bearing assembly',gearBase,x,y,.40);
  ring(carrier,0,0,0,r,r*.71,.15,iron,.012);
  disc(carrier,0,0,.02,r*.61,.10,brass,40);
  for(let sx of [-1,1]){plate(carrier,sx*r*.86,0,.04,r*.52,r*.39,.20,coat,.012,'split flange foot');hex(carrier,sx*r*.95,0,-.14,.046,.09,flange);}
 }
 // Existing rocking cam takes the shaft rotation; manufacture as a keyed steel link with
 // a raised bushing, bronze roller and replaceable end tip instead of a brass solid stick.
 let cam=obj("track_tongue",gearBase,-1.11,.30,-.24);
 plate(cam,0,0,0,.18,1.70,.16,iron,.022,'actual track rocking arm');
 ring(cam,0,0,-.065,.145,.068,.055,flange,.006);disc(cam,0,0,-.13,.067,.16,brass,24);hex(cam,0,0,-.226,.047,.049,flange);
 plate(cam,0,.80,-.015,.23,.24,.18,oxide,.018,'replaceable contact head');
 plate(cam,0,-.82,-.024,.22,.22,.18,flange,.014,'replaceable bottom wear plate');
 // Steel channel and replaceable rack segments beneath the bank. Keep each rack clear of walking level.
 for(const q of [top,bot]){let bank=q.bank;plate(bank,.56,-.39,.38,.14,.16,.78,flange,.010,'fixed coupling rack');
  for(let k=0;k<4;k++){let d=plate(bank,.55,-.40,.06+k*.14,.24,.12,.08,iron,.009,'separate rack tooth');d.rotation.y=k*.05;}
 }
 // Original vertical connection guide, same geometry datum and alignment; add backing, U-channel lips,
 // wet contact track and genuine keyed socket openings, leaving the transfer approach clear.
 const guide=obj("station4_selector_guide",G,2.05,-.60,20.36);
 plate(guide,.06,0,.084,.42,3.11,.12,coat,.013,'guide backplate');
 for(const dx of [-.14,.14]){plate(guide,dx,0,0,.09,3.11,.15,iron,.008,'vertical C-channel flange');plate(guide,dx,0,-.075,.06,3.04,.028,flange,.003,'replaceable rail wear strip');}
 for(let y=-1.34;y<=1.35;y+=.45)for(let x of [-.16,.16])hex(guide,x,y,-.08,.026,.045,oxide);
 // Small dispatch index plate is neutral; it follows real selector, never highlights the correct person.
 plate(guide,.51,0,.10,.50,3.03,.076,coat,.018,'dispatch scale carrier');
 for(const [label,y] of [["upper",.86],["lower",-2.06]]){
  const socket=obj("station4_"+label+"_connection_socket",G,1.47,y,20.36);
  // U-shaped pass-through receiver: two flanking sides and base, with empty keyway in centre.
  plate(socket,0,-.055,0,.65,.09,.25,iron,.009,'receiver bed');
  for(const z of [-.095,.095]){plate(socket,0,.050,z,.66,.12,.072,flange,.008,'receiver side guide');for(const x of [-.24,.24])hex(socket,x,.12,z,.024,.030,oxide);}
  plate(socket,.25,.11,0,.18,.07,.19,flange,.009,'back stop');plate(socket,-.44,-.10,0,.28,.10,.20,iron,.008,'bridge side bracket');
 }
 const selector=obj("station4_moving_route_tongue",G,2.05,-2.06,20.36);
 plate(selector,0,0,0,.29,.25,.19,iron,.019,'sliding carriage body');
 for(let sx of [-1,1])for(let yy of [-.10,.10]){disc(selector,sx*.135,yy,-.075,.046,.038,flange,20);hex(selector,sx*.11,yy,-.108,.023,.03,brass);}
 // Pin is still a moving Object3D with exactly the old local x positions. A real steel keyed
 // tongue and chamfered contact nose give a visible place for the bridge-side receiver to engage.
 const pin=obj('station4_route_pin',selector,-.22,.04,0);
 plate(pin,0,0,0,.52,.115,.135,flange,.018,'machined coupling tongue');
 plate(pin,.20,0,0,.13,.15,.18,brass,.014,'retaining key shoulder');
 plate(pin,-.264,0,0,.055,.091,.105,oxide,.01,'front worn contact');
 // Mechanical scale follows carriage but is not a success indicator. No colored answer lights.
 plate(selector,.37,0,.005,.42,.075,.07,flange,.012,'mechanical dispatch index');
 plate(selector,.59,0,-.035,.10,.060,.16,enamel,.008,'neutral index tip');
 for(let y of [-1.46,1.46])plate(guide,.51,y,-.018,.35,.095,.045,enamel,.008,'neutral end scale');
 // Visible articulated coupler: each end recalculated from its current parent transform.
 // The link depicts the authored kinematic sequence, not new gameplay or machine dynamics.
 const link=obj('station4 telescoping mechanical linkage',G,0,0,0);
 const sleeve=mesh(link,new T.CylinderGeometry(.073,.073,1,16),coat);const innerRod=mesh(link,new T.CylinderGeometry(.042,.042,1,16),flange);
 function followLink(){let aa=cam.localToWorld(new T.Vector3(0,.62,.18));let bb=selector.localToWorld(new T.Vector3(.02,0,.12));G.worldToLocal(aa);G.worldToLocal(bb);let q=bb.clone().sub(aa),len=q.length();if(len<.01)return;link.position.copy(aa);link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.clone().normalize());sleeve.position.y=len*.27;sleeve.scale.y=len*.54;innerRod.position.y=len*.75;innerRod.scale.y=len*.50;}
 
 // Source selection / pin seating preserved. Only pinion gear ratio refined to actual 19:8;
 // game timing, gear rotation and route tongue movement remain the original source-state contract.
 anim.push((on,t,v,upper,variant,state)=>{const local=Number(state.elapsed??t)-Number(state.dockStart??0);let p=upper?(on?clamp((local-4)/4):1):0;let smooth=p*p*(3-2*p);a.rotation.z=smooth*1.06;b.rotation.z=-a.rotation.z*(19/8);cam.rotation.z=(smooth-.5)*.82;selector.position.y=-2.06+2.92*smooth;pin.position.x=(p>0&&p<1)?-.02:-.22;followLink();});
 anchors.gear=a;anchors.routeTongue=selector;anchors.routePin=pin;
 // Text finale ONLY: a mechanically released folding maintenance stair on the
 // fixed lower bank, NOT carried by the telescoping bridge. It remains supported
 // when ship and transfer bridge retract. No additional scoring/win condition.
 const safety=obj("station4_mirror_egress",G,0,0,0);
 const hx=2.12,hy=-2.45,hz=20.03,run=1.72,rise=.56,N=8,step=run/N,dh=rise/N;
 const folding=obj("folding_maintenance_stair",safety,hx,hy,hz);
 const quayY=hy,landingY=hy+rise,x0=1.45,x1=5.4,z0=17.17,z1=18.55;
 // Real welded hinge shoes are attached to the existing quay front, and a
 // tread threshold is supported by the existing lower bank/shore deck.
 box(safety,hx,hy+.045,20.23,1.43,.10,.40,mat.iron);
 for(let dx of [-.57,.57]){let x=hx+dx;box(safety,x,hy+.06,hz+.07,.18,.13,.25,mat.iron);let shaft=cyl(safety,x,hy,hz,.057,.17,mat.brass,20);shaft.rotation.z=Math.PI/2;}
 // Gate-side turn/approach actually touches the established quay (z>=20).
 box(safety,1.88,hy-.008,20.96,1.48,.016,1.30,mat.pale);
 for(let k=0;k<8;k++)box(safety,1.31+k*.16,hy-.017,20.96,.012,.005,1.25,mat.iron);
 // Each of eight walkable treads is one actual serrated step, not an arbitrary
 // diagonal ladder texture. Lower-gravity down is world +Y; feet touch min-Y.
 for(let i=0;i<N;i++){let yy=(i+1)*dh,zz=-(i+.5)*step;
  box(folding,0,yy+.036,zz,1.18,.072,step+.004,mat.pale);
  for(let j=0;j<4;j++)box(folding,0,yy-.001,zz-step*.36+j*step*.23,1.10,.004,.008,mat.iron);
  for(let side of [-1,1]){box(folding,side*.57,yy+.061,zz,.085,.078,step+.008,mat.iron);if(i===0||i===N-1||i===3)point(folding,[side*.62,yy+.03,zz],[side*.62,yy-.85,zz],.026,mat.iron);}
 }
 for(const side of [-1,1]){point(folding,[side*.62,.02,.015],[side*.62,rise+.02,-run],.075,mat.iron);point(folding,[side*.62,-.85,0],[side*.62,rise-.85,-run],.032,mat.steel);}
 const footPads=[];
 for(let x of [-.51,.51]){let pad=box(folding,x,rise+.032,-run+.058,.20,.064,.19,mat.iron);pad.name="ladder.support_foot";footPads.push(anchor(folding,"egress_foot_contact",x,rise,-run+.058));}
 // Fixed inspection landing, welded outriggers/triangular braces tie it into
 // the actual existing shore deck instead of making a floating decorative step.
 box(safety,(x0+x1)/2,landingY+.07,(z0+z1)/2,x1-x0,.14,z1-z0,mat.iron);
 for(let j=0;j<6;j++)box(safety,(x0+x1)/2,landingY-.004,z0+.11+j*.21,x1-x0-.04,.008,.014,mat.pale);
 for(let x of [1.68,3.42,5.10]){
  box(safety,x,landingY+.20,18.87,.24,.24,3.20,mat.iron);
  point(safety,[x,landingY+.16,17.32],[x,quayY+.24,20.28],.092,mat.iron);
  box(safety,x,quayY+.24,20.28,.34,.43,.20,mat.steel);
  for(let y of [quayY+.12,quayY+.34]){let b=cyl(safety,x,y,20.173,.025,.016,mat.pale,8);b.rotation.x=Math.PI/2;}
 }
 // Permanent fixed return stair at opposite end of landing. Every tread is in
 // the same lower gravity and joins the genuine quay at z=20.03.
 const rx0=4.15,rx1=5.30,rx=(rx0+rx1)/2,rz0=18.55,rz1=20.03,rstep=(rz1-rz0)/N;
 for(let i=0;i<N;i++){let yy=landingY-(i+1)*dh,zz=rz0+(i+.5)*rstep;box(safety,rx,yy+.052,zz,rx1-rx0,.104,rstep+.005,mat.pale);
  for(let x of [rx0+.03,rx1-.03])box(safety,x,yy+.095,zz,.106,.13,rstep+.01,mat.iron);
  if(i===0||i===N-1||i===3)for(let x of [rx0,rx1])point(safety,[x,yy+.02,zz],[x,yy-.88,zz],.028,mat.steel);
 }
 for(let x of [rx0,rx1])point(safety,[x,landingY-.88,rz0],[x,quayY-.88,rz1],.029,mat.steel);
 // Platform safety guardrails leave only stair mouths clear; no invisible wall.
 function rail(a,b){point(safety,[a[0],landingY-.90,a[1]],[b[0],landingY-.90,b[1]],.029,mat.steel);point(safety,[a[0],landingY-.47,a[1]],[b[0],landingY-.47,b[1]],.021,mat.steel);for(let k=0;k<=2;k++){let u=k/2,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;point(safety,[x,landingY+.025,z],[x,landingY-.90,z],.025,mat.iron);}}
 rail([x0,z0],[x1,z0]);rail([x0,z0],[x0,z1]);rail([x1,z0],[x1,z1]);rail([2.74,z1],[4.10,z1]);
 const logic={released:0,deployed:0,ready:false,active:false};let fixedSurfaces=[];
 function addSurface(name,xMin,xMax,zMin,zMax,y){fixedSurfaces.push({id:name,face:"B",xMin,xMax,zMin,zMax,y,active:false});}
 addSurface("mirrorAccessSide",.94,2.78,20.30,21.62,hy);addSurface("mirrorApproachTurn",1.48,2.77,19.995,21.64,hy);
 for(let i=0;i<N;i++)addSurface("mirrorFoldingStep"+i,hx-.55,hx+.55,hz-(i+1)*step,hz-i*step,hy+(i+1)*dh);
 addSurface("mirrorSupportedLanding",x0+.07,x1-.07,z0+.07,z1+.01,landingY);
 for(let i=0;i<N;i++)addSurface("mirrorReturnStep"+i,rx0+.02,rx1-.02,rz0+i*rstep,rz0+(i+1)*rstep,landingY-(i+1)*dh);
 addSurface("mirrorReturnQuay",rx0+.02,rx1-.02,20.03,21.2,quayY);
 const landingAnchor=anchor(safety,"mirror_safety_landing",hx,landingY,(z0+z1)*.5),returnAnchor=anchor(safety,"mirror_safe_quay_exit",rx,quayY,20.82);
 mirrorEgress={group:safety,folding,gate:bot.maintenanceGate,footPads,landing:landingAnchor,exit:returnAnchor,logic,
  surfaces:()=>fixedSurfaces.map(s=>({...s,active:logic.ready})),
  needsUpdate:s=>s.variant==="text"&&s.station===4&&s.visit===2&&!!s.solved?.[3]&&!logic.ready};
 anim.push((on,t,v,upper,variant,state)=>{
  const now=Number(state.elapsed??t),visit=Number(state.visit??(now>=1080?2:1)),text=variant==="text",final=text&&visit===2&&now>=1620;if(!text){safety.visible=false;logic.ready=false;logic.released=logic.deployed=0;bot.maintenanceGate.rotation.y=0;return;}
  safety.visible=true;logic.active=final;logic.released=final?clamp((now-1620)/4):0;
  const done=(Array.isArray(state.solved)?!!state.solved[3]:!!state.solved);
  let confirmed=Number(state.keys?.[3]?.confirmedAt);if(!Number.isFinite(confirmed)||confirmed<1620)confirmed=1642;
  let start=state.auto===false?confirmed:Math.max(1642,confirmed);
  let pp=final&&done?clamp((now-start)/6):0;logic.deployed=pp;let ss=pp*pp*(3-2*pp);folding.rotation.x=-(1-ss)*Math.PI*.5;
  logic.ready=pp>=.999999;let gateProgress=clamp((pp-.87)/.13);bot.maintenanceGate.rotation.y=-gateProgress*Math.PI*.5;
 });

}
if(id===5){
 const e=top.pieces[2], panel=obj("independent_reflection_baffle",e,0,1.05,-.24);
 box(panel,0,.32,0,1.26,.64,.06,mat.black);box(panel,0,.32,.033,1.22,.6,.022,mat.glass);
 for(const x of [-.66,.66])point(panel,[x,0,-.08],[x,0,.08],.027,mat.brass);
 const paint=evidenceGroup(bot,2,"fresh_contact_paint");
 box(paint,.77,.985,0,.058,.04,D-.05,mat.red);for(let i=0;i<5;i++){let s=box(paint,.56,-.30,-.92+i*.43,.09,.032,.19,mat.red);s.rotation.y=.13*i;}
 const sign=obj("red_stone_stair_sign",bot.bank,2.02,.89,1.11);box(sign,0,0,0,.76,.45,.06,mat.red);box(sign,0,0,-.04,.76,.45,.027,mat.iron);point(sign,[0,-1.12,0],[0,.24,0],.045,mat.iron);
 anim.push((a,t,v)=>{panel.rotation.x=-v*Math.PI*.46;paint.visible=a&&v>.25});anchors.baffle=panel;anchors.redPalm=anchor(paint,"redPalm",.77,.97,-.68);
}
if(id===6){
 const f=obj("wet_cloth_last_beam",bot.bank,-.63,.75,.03);point(f,[0,0,0],[0,1.12,0],.035,mat.iron);
 const flap=new T.Group();add(f,flap,0,1.05,0);
 const cloth=box(flap,.57,-.34,0,1.13,.70,.027,mat.cloth);cloth.castShadow=false;
 const t=bot.pieces[0];box(t,.56,-.33,D*.43,.13,.13,.27,mat.pale);
 const crane=obj("suspended_bucket_track_demo",bot.bank,2.05,.04,1.93);box(crane,0,1.80,0,.15,.15,2.26,mat.iron);for(const z of [-1.08,1.03])box(crane,0,.89,z,.20,1.80,.2,mat.iron);
 const trolley=new T.Group();add(crane,trolley,0,1.64,0);box(trolley,0,0,0,.28,.18,.30,mat.rust);point(trolley,[0,0,0],[0,-.84,0],.016,mat.iron);box(trolley,0,-.94,0,.62,.19,.5,mat.steel);box(trolley,0,-1.05,0,.42,.02,.29,mat.red);
 anim.push((a,t,v)=>{flap.rotation.x=-v*1.44+.045*Math.sin(t*2);trolley.position.z=Math.min(.85,Math.max(-.85,Math.sin(t*.11)*.68));});
 anchors.flag=flap;anchors.lastBeam=anchor(bot.pieces[0],"lastBeam",.56,-.31,D*.42);anchors.bucket=trolley;
}
const localRoute=(v)=> (v==="v3"?[null,"lower","upper","lower","lower","lower","lower"]:[null,"lower","lower","upper","lower","lower","lower"])[id];
let walkProgress=0;
function update(state={},t=0){
 const active=state.station==null||+state.station===id;
 const p=active?clamp(state.dockProgress??(state.docked==null?1:Number(state.docked))):0;
 const variant=state.variant==="v3"?"v3":"text";
 const route=active?(state.route||state.correctRoute||localRoute(variant)):localRoute(variant);
 for(const [mode,list] of Object.entries(variantVisuals))for(const object of list)object.visible=mode===variant;
 const routeUpper=route==="upper"||route==="up";
 const visit=Number(state.visit??state.visitIndex??(Number(state.elapsed??t)>=1080?2:1));const v=active&&!(id===1&&visit<2)?clamp(state.evidence??0):0;
 const complete=Array.isArray(state.solved)?Boolean(state.solved[id-1]):!!state.solved;
 const locked=!!state.locked||(active&&Number(state.lockedUntil)>Number(state.elapsed??t));
 const sel0=state.selectedRoute??state.selected??""; const sel=sel0==="up"?"upper":sel0==="down"?"lower":sel0;
 const phase=String(state.phase??"").toLowerCase();
 const curtain=active&&(locked||complete||Boolean(sel)||/select|submit|processing|reject|fail|verify|pass|sealed|depart/.test(phase));
 walkProgress=p;top.move(p);bot.move(p);
 // Mark the fixed input paths, never label the receiving outcome. Route changes
 // and mode switches do not alter the identity of the physical input markers.
 const showMarker=id!==1||(visit>=2&&v>.55);top.mark(true,showMarker);bot.mark(false,showMarker);
 ship.visible=active&&p>.965;
 const q=active?clamp(state.keyProgress??0):0;
 const targetY=sel==="upper"?1.28:sel==="lower"?-2.45:-.58;
 carrier.position.y=-.58+(targetY+.58)*q;
 const inspection=state.directorCutaway===true;
 guard.visible=!inspection;accessLid.visible=!inspection;carrier.visible=inspection;led.visible=inspection;lever.visible=inspection;
 key.visible=inspection&&ship.visible&&q>0&&(!complete||q<.97);
 lever.rotation.z=sel==="upper"?.54:sel==="lower"?-.54:0;
 for(const f of flaps)f.scale.y=curtain?1:.001;
 lockMat.color.set(locked?0xb54428:0x473d3c);lockMat.emissive.set(locked?0x7a1e13:0x000000);lockMat.emissiveIntensity=locked?.65:0;
 for(const f of anim)f(active&&p>.90,t,v,routeUpper,variant,state);
 G.updateMatrixWorld(true);
}
update({station:id,docked:true},0);
function getWalkSurfaces(){const list=[];for(const [name,bridge,face] of [["upper",top,"A"],["lower",bot,"B"]]){const y=bridge.y,sgn=face==="A"?1:-1;
 list.push({id:name+"Bank",face,active:true,xMin:-1.0,xMax:1.0,zMin:20,zMax:23.60,y});
 for(let i=0;i<3;i++){let z=20+bridge.pieces[i].position.z;list.push({id:name+"Segment"+i,face,active:walkProgress>.995,xMin:-1.0,xMax:1.0,zMin:z-D/2,zMax:z+D/2,y:y+sgn*(bridge.pieces[i].position.y-i*.009)});}
 }if(mirrorEgress)list.push(...mirrorEgress.surfaces());return list;}
return {group:G,update,anchors,upper:top,lower:bot,shipHardware:ship,specials,getWalkSurfaces,mirrorEgress};
};
})();
