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
// Station hardware is only the docking adaptor and the two private gripping
// windows. The real transport/central carrier is ONE independent ship-owned
// assembly. No second vertical conveyor, false lever or exterior result lamp.
const ship=new T.Group();ship.name="dock_side_ship_hardware";G.add(ship);ship.position.z=3.75;
const coupler=new T.Group();coupler.name="central_short_dock_coupling";add(ship,coupler,-.92,-.58,3.40);
const dockStart=6.57-7.15,collarMat=M(0x6e7874,.68,.53),collarDark=M(0x343c3a,.78,.15);
box(coupler,0,0,dockStart/2,.255,.195,-dockStart,collarMat);
for(const z of [dockStart+.018,-.018]){
 box(coupler,0,0,z,.33,.27,.036,collarDark);
 for(const x of [-.137,.137])for(const y of [-.108,.108]){let b=cyl(coupler,x,y,z+.02,.013,.010,mat.pale,8);b.rotation.x=Math.PI/2;}
}
for(const x of [-.098,.098])box(coupler,x,0,dockStart/2,.020,.158,-dockStart+.002,mat.iron);
const dockCouplingInput=anchor(coupler,"shared_ship_machine_fixed_coupler",0,0,dockStart);
// Keep legacy hook positions for source/camera/test compatibility. These are
// hidden pose markers, not a second model or a rule input. The ship owns the key.
const carrier=new T.Object3D();carrier.name="legacy_station_carrier_pose_marker";add(ship,carrier,-.92,-.58,3.31);
const key=new T.Object3D();key.name="legacy_station_key_pose_marker";add(carrier,key,0,.10,.077);
const lever=new T.Object3D();lever.name="legacy_station_selector_pose_marker";add(ship,lever,-1.60,-.70,3.335);
const outputMouths={},outputCovers=[];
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
  // Both sides have equal, physical concealed output mouths at the shared
  // interface. Actual anchors x±.45, y2.32/-3.52, ship z6.65, face z6.93.
  // They sit behind the original hand-contact plane z7.11, not on a hand.
  const mouth=new T.Group(),worldX=s<0?-x:x,side=worldX<0?"original":"mirror";mouth.name=name+"_"+side+"_sealed_output_adapter";add(q,mouth,x,1.07,-.21);
  for(let dx of [-.105,.105])box(mouth,dx,0,0,.033,.14,.28,mat.iron);
  for(let yy of [-.054,.054])box(mouth,0,yy,0,.18,.030,.28,mat.steel);
  // Actual finite-depth rectangular throat and mechanical leaf. Opaque cover
  // never follows success/selection; only explicit director cutaway reveals it.
  let sh=new T.Shape();sh.moveTo(-.121,-.073);sh.lineTo(.121,-.073);sh.lineTo(.121,.073);sh.lineTo(-.121,.073);sh.closePath();
  let aperture=new T.Path();aperture.moveTo(-.083,-.023);aperture.lineTo(-.083,.023);aperture.lineTo(.083,.023);aperture.lineTo(.083,-.023);aperture.closePath();sh.holes.push(aperture);
  const ge=new T.ExtrudeGeometry(sh,{depth:.018,bevelEnabled:false,steps:1});ge.translate(0,0,-.009);
  mesh(mouth,ge,collarMat,0,0,.14);
  let cover=box(mouth,0,0,.15,.169,.050,.012,collarDark);cover.name="opaque_output_mouth_leaf";outputCovers.push(cover);
  for(let dx of [-.097,.097])for(let yy of [-.05,.05]){let b=cyl(mouth,dx,yy,.155,.008,.010,mat.pale,8);b.rotation.x=Math.PI/2;}
  outputMouths[name+":"+side]={input:anchor(mouth,"ship_connector_input",0,0,-.14),mouth:anchor(mouth,"recipient_adapter_mouth",0,0,.14),cover};
 }
 const flap=new T.Group();add(q,flap,0,1.80,.05);
 for(let i=0;i<12;i++)box(flap,-.605+i*.11,-.46,0,.108,.92,.045,mat.cloth);
 flap.scale.y=.001;flaps.push(flap);
}
anchors.centralSlot=anchor(ship,"centralSlot",-.92,-.58,3.40);
anchors.carrier=key;anchors.selector=lever;
let specials=[], anim=[],mirrorEgress=null,stationSign=null;const variantVisuals={text:[],v3:[]};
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
 // AGY V3 p05/p06: low transport cart follows lower bridge, residual ice only
 // reaches seams after the actual cart passes. The text version instead follows
 // an upper source-to-net copper tie. Art/docking never decides the answer.
 const railSteel=M(0x61696a,.61,.65),railOx=M(0x68645d,.84,.07),
 wetFilm=M(0x4d5a58,.34,.02,{transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide}),
 iceSkin=new T.MeshPhysicalMaterial({color:0xb1c7c5,roughness:.28,metalness:0,transparent:true,opacity:.74,ior:1.31,clearcoat:.28,clearcoatRoughness:.24,depthWrite:false}),
 ropeMat=M(0x747366,.91,0),brassLine=M(0x8d7950,.59,.58),patina=M(0x585b4b,.86,.02);
 function curved(parent,pts,r,mat,name=''){let c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));let q=mesh(parent,new T.TubeGeometry(c,Math.max(12,pts.length*3),r,6,false),mat);if(name)q.name=name;return q;}
 // Low gauge rail is outside the principal ±1m corridor; true rails and
 // supporting brackets telescope with each bridge piece.
 let tracks=[];
 function track(parent,z0,z1,yy){let q=obj("AGY03.low_ice_side_track",parent,0,0,0);variantVisuals.v3.push(q);tracks.push(q);
  for(let x of [1.41,1.77])box(q,x,yy-.003,(z0+z1)/2,.050,.062,z1-z0+.015,railSteel);
  for(let z=z0+.14;z<z1-.09;z+=.49){box(q,1.45,yy-.075,z,.46,.055,.090,railOx);point(q,[1.06,yy-.25,z],[1.79,yy-.06,z],.047,mat.iron);}
 }
 track(bot.bank,0,2.1,0);
 for(let i=0;i<3;i++)track(bot.pieces[i],-D/2,D/2,-i*.009);
 const cart=obj("AGY03.real_low_ice_cart",G,-1.59,-2.478,21.18);cart.rotation.z=Math.PI;variantVisuals.v3.push(cart);
 box(cart,0,.245,0,.46,.060,.92,mat.wood);for(let x of [-.205,.205]){box(cart,x,.335,0,.042,.155,.92,railOx);for(let z of [-.30,.30]){let w=cyl(cart,x*.878,.11,z,.11,.042,railSteel,24);w.rotation.z=Math.PI/2;let q=tor(cart,x*.878,.11,z,.092,.008,mat.iron,24);q.rotation.y=Math.PI/2;}}
 for(let z of [-.30,.30])point(cart,[-.21,.11,z],[.21,.11,z],.021,mat.iron);
 for(let z of [-.455,.455])box(cart,0,.335,z,.42,.155,.040,railOx);
 // A small real chipped-ice drainage lip extends just over the outer board edge.
 curved(cart,[[-.18,.285,-.18],[-.36,.268,-.18],[-.52,.225,-.18],[-.55,.13,-.18]],.018,mat.iron,"cart drainage lip to bridge seam");
 function chip(p,x,y,z,w,h,d,seed){let geo=new T.BoxGeometry(w,h,d,2,1,2),at=geo.attributes.position;for(let k=0;k<at.count;k++){let q=Math.sin(at.getX(k)*177+at.getZ(k)*119+seed*17),v=Math.cos(at.getY(k)*233+at.getX(k)*79+seed*9);at.setXYZ(k,at.getX(k)+w*.065*q,at.getY(k)+h*.08*v,at.getZ(k)+d*.055*(q+v)*.5)}at.needsUpdate=true;geo.computeVertexNormals();let e=mesh(p,geo,iceSkin,x,y,z);e.rotation.y=seed*.71;e.castShadow=false;return e}
 for(let j=0;j<5;j++)chip(cart,(j%2-.5)*.16,.304+Math.floor(j/4)*.035,-.33+Math.floor(j/2)*.23,.15+(j%3)*.04,.09+(j%2)*.037,.22,j+2);
 const residue=[],trailGroups=[];
 for(let i=0;i<3;i++){
  const e=evidenceGroup(bot,i,"melt_trail_"+i);trailGroups.push(e);let h=-i*.009;
  for(let j=0;j<6;j++){
   let z=-D*.35+j*D*.135,sh=new T.Shape(),cx=.94-(j%3)*.027,w=.11+(j%2)*.025,L=.13+(j%3)*.03;
   sh.moveTo(cx-w*.5,z-L*.4);sh.lineTo(cx+w*.5,z-L*.5);sh.lineTo(cx+w*.35,z+L*.42);sh.lineTo(cx-w*.35,z+L*.5);sh.closePath();
   let geo=new T.ShapeGeometry(sh);let wet=mesh(e,geo,wetFilm,0,h+.027,0);wet.rotation.x=Math.PI/2;
   // Shape's v is -z after rotation. Preserve the actual local seam coordinate.
   wet.rotation.x=-Math.PI/2;wet.scale.y=-1;wet.castShadow=false;
   const ice=chip(e,cx,h+.044,z,.047+(j%3)*.022,.030,.047+(j%2)*.015,j+i*8);
   residue.push({e,z,wet,ice,i});
  }
 }
 anchors.iceCart=cart;anchors.iceTrail=anchor(trailGroups[2],"iceTrail",.57,.08,-.8);
 // Text-only upper trace. Real open fibres on the outer guard, not a copper
 // fence: the lone yellow brass wire is tied around the net and physically
 // follows the guide beneath the bridge to the fixed solid-circle input.
 const source=obj("text03_upper_ice_source",top.bank,.78,0,2.10);variantVisuals.text.push(source);
 chip(source,0,.077,0,.26,.13,.29,32);const srcWet=box(source,0,.005,0,.38,.008,.40,wetFilm);
 const net=obj("text03_brass_net_knot",top.pieces[2],1.13,.40,0);variantVisuals.text.push(net);
 let grid=[];for(let j=0;j<=6;j++){let row=[];for(let i=0;i<=10;i++){let u=Math.min(1,(i+(j%2)*.5)/10),v=j/6;row.push([.016*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),.39-.72*v-.09*Math.sin(Math.PI*u),-1+u*2]);}grid.push(row);}
 for(let j=0;j<6;j++)for(let i=0;i<=10;i++){point(net,grid[j][i],grid[j+1][i],.0047,ropeMat);if(j%2===0&&i>0)point(net,grid[j][i],grid[j+1][i-1],.0047,ropeMat);if(j%2&&i<10)point(net,grid[j][i],grid[j+1][i+1],.0047,ropeMat);}
 curved(net,grid[0],.010,ropeMat);curved(net,grid[6],.010,ropeMat);
 for(let j of [0,5,10]){let p=grid[0][j];curved(net,[[0,.57,p[2]],[.018,.55,p[2]],[.018,.39,p[2]],p],.010,ropeMat);}
 // Two opposed loops through one mesh intersection, two trailing ends, not a
 // bright decorative torus; copper tie meets the actual under-rail continuation.
 curved(net,[[-.018,-.28,-.20],[-.015,-.10,-.21],[.00,.025,-.16],[.040,.057,-.09],[.056,.004,-.055],[.013,-.049,-.10],[-.021,-.017,-.16],[-.016,.053,-.21],[.019,.08,-.25],[.044,.04,-.28],[.011,-.02,-.25],[-.02,-.12,-.17]],.006,brassLine,'text03_actual_copper_net_tie');
 curved(net,[[-.02,-.12,-.17],[-.032,-.37,-.13],[-.15,-.60,-.14],[-.57,-.74,-.14]],.006,brassLine,'net tie to underside guide');
 // Continuous route along actual telescoped upper members; short overlap
 // sleeves at joints permit telescoping. Original marker stays independent.
 const routeBank=obj("text03_copper_from_fixed_solid_input",top.bank,0,0,0);variantVisuals.text.push(routeBank);curved(routeBank,[[.21,-.26,.048],[.35,-.30,.02],[.56,-.34,.00]],.007,brassLine);
 for(let i=0;i<3;i++){let p=obj("text03_copper_underbridge_"+i,top.pieces[i],0,0,0);variantVisuals.text.push(p);const end=i===2?-.14:-D/2;curved(p,[[.56,-.34,D/2],[.56,-.34,0],[.56,-.34,end]],.007,brassLine);box(p,.56,-.34,D/2-.018,.024,.025,.07,patina);}
 // Actual dye-neutral wet footprints are staged only after the upper ice source
 // is reached, following the source to the rail. No second decorative ice cart.
 const wetSteps=[];for(let i=0;i<3;i++){let p=obj('text03_upper_melt_footpath_'+i,top.pieces[i],0,0,0);variantVisuals.text.push(p);for(let j=0;j<6;j++){let z=-D*.40+j*D*.14,x=.61+(j%2)*.09;
  let e=mesh(p,new T.CircleGeometry(.073,14),wetFilm,x,-i*.009+.027,z);e.rotation.x=-Math.PI/2;e.scale.set(.72,1.35,1);e.castShadow=false;wetSteps.push({e,i,j});
 }}
 anim.push((on,t,v,upper,variant)=>{
  let agy=variant==='v3',branch=agy?bot:top;
  for(let i=0;i<3;i++)if(trailGroups[i].parent!==branch.pieces[i])branch.pieces[i].add(trailGroups[i]);
  // Only the AGY transport branch has a moving ice cart; never duplicate it into
  // the text world. Its support is the separate rail, not the player's floor.
  cart.visible=agy&&on;let cz=21.18-v*13.63;
  const yRail=z=>{for(let i=0;i<3;i++){let center=20+bot.pieces[i].position.z;if(z>=center-D/2-.001&&z<=center+D/2+.001)return -2.45-bot.pieces[i].position.y-(-i*.009+.028);}return -2.478;};
  let fY=yRail(cz+.30),bY=yRail(cz-.30);cart.position.set(-1.59,(fY+bY)/2,cz);cart.rotation.x=Math.atan2(bY-fY,.60);
  // A camera witness anchor follows the actual evidence, not a hidden old
  // pose. This is not a receiver/handhold anchor.
  if(agy){if(anchors.iceTrail.parent!==trailGroups[2])trailGroups[2].add(anchors.iceTrail);anchors.iceTrail.position.set(.913,.016,-D*.35+D*.135);}else{if(anchors.iceTrail.parent!==net)net.add(anchors.iceTrail);anchors.iceTrail.position.set(.020,.025,-.18);}
  for(const o of residue){let zz=o.e.parent.position.z+20+o.z,passed=cart.position.z<zz-.30;o.wet.visible=agy&&on&&passed;o.ice.visible=agy&&on&&passed;}
  srcWet.visible=!agy&&on&&v>.12;
  for(const o of wetSteps)o.e.visible=!agy&&on&&v>(o.i*6+o.j)/23;
 });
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
 // Graphic variant independent reflection baffle and lower wet contact trace.
 const e=top.pieces[2], panel=obj("independent_reflection_baffle",e,0,1.05,-.24);variantVisuals.v3.push(panel);
 box(panel,0,.32,0,1.26,.64,.06,mat.black);box(panel,0,.32,.033,1.22,.6,.022,mat.glass);
 for(const x of [-.66,.66])point(panel,[x,0,-.08],[x,0,.08],.027,mat.brass);
 const paint=evidenceGroup(bot,2,"fresh_contact_paint");variantVisuals.v3.push(paint);
 box(paint,.77,.985,0,.058,.04,D-.05,mat.red);for(let i=0;i<5;i++){let s=box(paint,.56,-.30,-.92+i*.43,.09,.032,.19,mat.red);s.rotation.y=.13*i;}
 // ONE actual sign on the B gravity face, coordinated with island-nav's
 // x=+4.2,z21.6,ground=0 mounting pads. B is physically flipped around Z.
 // No small stage-bank red sign. Red face and grey reverse are the same sheet.
 const sign=obj("station5_unique_working_red_sign",G,-4.2,-2.45,21.6);sign.rotation.z=Math.PI;
 const baseY=0,pivotY=1.925,ww=2.80,hh=1.35;
 const edge=M(0x646966,.73,.48),frame=M(0x545c59,.82,.15),pivotMat=M(0x89918b,.49,.60);
 const backMat=M(0x878b84,.77,.05),arrowMat=M(0x60645e,.82,.04),redRub=M(0x8c3833,.57,.03);
 // Fresh red paint over steel, calm diffuse brush variations; no puzzle glow.
 const pix=new Uint8Array(256*128*4),rough=new Uint8Array(pix.length);for(let y=0;y<128;y++)for(let x=0;x<256;x++){let u=x/255,v=y/127,k=(x+y*256)*4,w=Math.sin(u*53+v*5)*.5+.5,n=Math.sin(x*44.37+y*73.11)*.5+.5,ed=Math.min(u,v,1-u,1-v),chip=ed<.009&&n>.70;pix[k]=chip?93:Math.round(139+7*w+5*n);pix[k+1]=chip?94:Math.round(51+4*w+3*n);pix[k+2]=chip?86:Math.round(47+4*w+3*n);pix[k+3]=255;rough[k]=rough[k+1]=rough[k+2]=chip?210:Math.round(150+n*22);rough[k+3]=255;}
 function tex(data,srgb){let t=new T.DataTexture(data,256,128,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;}
 const redFace=new T.MeshStandardMaterial({name:'Sign.facePigmentLocal',color:0xffffff,map:tex(pix,true),roughnessMap:tex(rough,false),roughness:1,metalness:0});redFace.userData.localFinish=true;
 // Foundations (matching env x±1.10), splayed steel supports keep bearings
 // outside panel sweep, with upright clearance above the board's bottom.
 for(const side of [-1,1]){
  let foot=box(sign,side*1.10,baseY+.024,0,.32,.048,.32,edge);foot.name='red_sign.flush_foot';
  for(let x of [-.115,.115])for(let z of [-.113,.113])cyl(sign,side*1.10+x,baseY+.055,z,.025,.027,pivotMat,8);
  point(sign,[side*1.10,baseY+.035,0],[side*1.54,1.23,0],.068,frame);
  box(sign,side*1.54,(1.23+pivotY+.15)/2,0,.13,pivotY+.15-1.23,.15,frame);
  point(sign,[side*1.10,baseY+.055,.13],[side*1.54,1.16,.035],.038,edge);
  let b=cyl(sign,side*1.54,pivotY,0,.105,.22,pivotMat,24);b.rotation.z=Math.PI/2;
  let r=tor(sign,side*1.42,pivotY,0,.076,.018,mat.iron,28);r.rotation.y=Math.PI/2;
 }
 const rot=new T.Group();rot.name="red_sign.horizontal_turning_panel";add(sign,rot,0,pivotY,0);
 // Steel sheet and real independent surfaces, front sea-facing -Z, reverse grey +Z.
 box(rot,0,0,0,ww,hh,.075,frame);
 box(rot,0,0,-.044,ww-.035,hh-.032,.012,redFace);
 box(rot,0,0,.044,ww-.035,hh-.032,.012,backMat);
 for(let sy of [-1,1]){box(rot,0,sy*(hh/2-.018),0,ww,.038,.095,edge);box(rot,sy*(ww/2-.018),0,0,.038,hh-.04,.095,edge);}
 point(rot,[-1.48,0,0],[1.48,0,0],.039,pivotMat);
 for(let u of [-1.27,1.27])for(let y of [-.57,.57]){for(let z of [-.052,.052]){let v=cyl(rot,u,y,z,.013,.008,pivotMat,8);v.rotation.x=Math.PI/2;}}
 function arr(cx,dir){const p=[[-.47,-.095],[.125,-.095],[.125,-.223],[.46,0],[.125,.223],[.125,.095],[-.47,.095]],s=new T.Shape();for(let i=0;i<p.length;i++){let [x,y]=p[i];if(i===0)s.moveTo(dir*x+cx,y);else s.lineTo(dir*x+cx,y);}s.closePath();let geo=new T.ShapeGeometry(s);mesh(rot,geo,arrowMat,0,0,.051).name='grey_reverse_arrow';}
 arr(-.65,-1);arr(.65,1);
 function Ugrip(x,y,side,mat){for(const dx of [-.10,.10]){box(rot,x+dx,y,side*.055,.045,.066,.025,edge);point(rot,[x+dx,y,side*.060],[x+dx,y,side*.135],.018,mat);}point(rot,[x-.10,y,side*.135],[x+.10,y,side*.135],.018,mat);return anchor(rot,side<0?'red_face_contact_grip':'grey_reverse_grip',x,y,side*.135);}
 const redGrip=Ugrip(-.94,-.45,-1,redRub),backGrip=Ugrip(.94,.45,1,frame),imprintPoint=anchor(rot,"grey_reverse_real_palm_contact",.82,.34,.058);
 // Actual palm-shaped pigment decal, never a success icon. It is initially
 // invisible and cannot be stamped by a different or remote hand.
 const data=new Uint8Array(128*128*4);
 function ellipse(x,y,cx,cy,rx,ry){return ((x-cx)/rx)**2+((y-cy)/ry)**2;}
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){let u=x/127,v=y/127,di=ellipse(u,v,.48,.34,.24,.24);const digits=[[.23,.52,.062,.21],[.38,.64,.058,.29],[.52,.69,.058,.31],[.66,.65,.056,.28],[.77,.56,.052,.23]];for(const d of digits)di=Math.min(di,ellipse(u,v,...d));di=Math.min(di,ellipse(u,v,.16,.31,.11,.09));let k=(x+y*128)*4;data[k]=136;data[k+1]=48;data[k+2]=43;data[k+3]=di<1?Math.round((1-Math.pow(di,8))*(175+45*(.5+.5*Math.sin(x*2.31+y*1.17)))):0;}
 const handTex=new T.DataTexture(data,128,128,T.RGBAFormat);handTex.colorSpace=T.SRGBColorSpace;handTex.needsUpdate=true;
 const stampMat=new T.MeshStandardMaterial({name:'Sign.actualTransferredPigment',map:handTex,color:0xffffff,roughness:.68,metalness:0,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
 const stamp=mesh(rot,new T.PlaneGeometry(.19,.23),stampMat,.82,.34,.053);stamp.name='actual_contact_palmprint';stamp.castShadow=false;stamp.visible=false;
 let signState={text:false,flip:0,holder:null,stamped:false,manual:null,lastTime:null};
 function flip(p){signState.flip=clamp(p);rot.rotation.x=signState.flip*Math.PI;G.updateMatrixWorld(true);return signState.flip;}
 function contact(hand,target){if(!hand?.isObject3D)return false;return hand.getWorldPosition(new T.Vector3()).distanceTo(target.getWorldPosition(new T.Vector3()))<=.075;}
 stationSign={group:sign,panel:rot,redGrip,backGrip,imprintPoint,state:signState,
  previewFlip(p){if(!signState.text)return false;signState.manual=clamp(p);flip(p);return true;},
  touchRed(hand){if(!signState.text||!contact(hand,redGrip))return false;signState.holder=hand.uuid;return true;},
  stampPalm(hand){if(!signState.text||signState.flip<.95||hand?.uuid!==signState.holder||!contact(hand,imprintPoint))return false;signState.stamped=true;stamp.visible=true;return true;},
  reset(){signState.manual=null;signState.holder=null;signState.stamped=false;stamp.visible=false;}
 };
 // Old redPalm was exclusively a camera witness anchor. In text it now
 // follows the real reverse palm/contact target; graph mode retains old rail.
 anchors.baffle=panel;anchors.redPalm=anchor(paint,"redPalm",.77,.97,-.68);
 anim.push((a,t,v,upper,variant,state)=>{
  const text=variant==="text",now=Number(state.elapsed??t);if(signState.text!==text||signState.lastTime!==null&&now<signState.lastTime){stationSign.reset();signState.flip=0;signState.text=text;}signState.lastTime=now;
  // The same physical sign stays on the island in both art modes; only the
  // text scene has a flip/contact action. AGY uses the separate baffle.
  panel.rotation.x=-v*Math.PI*.46;paint.visible=!text&&a&&v>.25;
  let f=text?(signState.manual!==null?signState.manual:(a&&state.auto!==false?clamp((v-.23)/.49):signState.flip)):0;
  if(!text){stationSign.reset();f=0;}flip(f);stamp.visible=text&&signState.stamped;
  if(text){if(anchors.redPalm.parent!==rot)rot.add(anchors.redPalm);anchors.redPalm.position.set(.82,.34,.058);}
  else{if(anchors.redPalm.parent!==paint)paint.add(anchors.redPalm);anchors.redPalm.position.set(.77,.97,-.68);}
 });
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
 // No former external red result panel or duplicate keyed carrier. Geometry
 // of every recipient adapter stays identical until a deliberate cutaway.
 for(const o of outputCovers)o.visible=!inspection;
 carrier.visible=key.visible=lever.visible=false;
 lever.rotation.z=sel==="upper"?.54:sel==="lower"?-.54:0;
 for(const f of flaps)f.scale.y=curtain?1:.001;
 // Public key total is ship-owned. No recipient-side result material.
 for(const f of anim)f(active&&p>.90,t,v,routeUpper,variant,state);
 G.updateMatrixWorld(true);
}
update({station:id,docked:true},0);
function getWalkSurfaces(){const list=[];for(const [name,bridge,face] of [["upper",top,"A"],["lower",bot,"B"]]){const y=bridge.y,sgn=face==="A"?1:-1;
 list.push({id:name+"Bank",face,active:true,xMin:-1.0,xMax:1.0,zMin:20,zMax:23.60,y});
 for(let i=0;i<3;i++){let z=20+bridge.pieces[i].position.z;list.push({id:name+"Segment"+i,face,active:walkProgress>.995,xMin:-1.0,xMax:1.0,zMin:z-D/2,zMax:z+D/2,y:y+sgn*(bridge.pieces[i].position.y-i*.009)});}
 }if(mirrorEgress)list.push(...mirrorEgress.surfaces());return list;}
return {group:G,update,anchors,upper:top,lower:bot,shipHardware:ship,specials,getWalkSurfaces,mirrorEgress,stationSign,shipInterface:{dockCouplingInput,dockCouplingEnd:anchors.centralSlot,outputMouths,soleCarrierOwnedByShip:true}};
};
})();
