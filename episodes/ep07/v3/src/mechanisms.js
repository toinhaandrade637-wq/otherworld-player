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
 const bank=pgroup(G,"bank_"+name,y,20,flip), moving=pgroup(G,"bridge_"+name,y,20,flip);
 // fixed quay-end deck and pockets; never carry the dock with the ship
 box(bank,0,-.14,1.72,2.62,.28,3.85,mat.iron);
 for(let k=0;k<8;k++)box(bank,0,.01,.23+k*.43,2.58,.027,.40,mat.dry);
 for(const s of [-1,1]){
  box(bank,s*1.13,.75,1.36,.11,1.74,2.85,mat.iron);
  for(const z of [.08,1.38,2.75]){box(bank,s*1.13,.95,z,.20,1.99,.23,mat.steel); box(bank,s*1.13,-.26,z,.36,.09,.37,mat.rust)}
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
   let a=new T.Group();add(p,a,.21,off-.262,-D/2+.048);a.rotation.x=-Math.PI*.32;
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

 return {bank,moving,pieces,mark,move,y,flip};
}
const top=bridge("upper",1.25,false),bot=bridge("lower",-2.45,true);
const ship=new T.Group();ship.name="dock_side_ship_hardware";G.add(ship);ship.position.z=3.75;
// compact centre slide and lock assembly; boat's wall/windows belong to separate module
box(ship,-.92,-.58,3.18,.64,4.18,.14,mat.iron);
for(const x of [-1.20,-.64])box(ship,x,-.60,3.25,.065,4.20,.09,mat.brass);
for(const y of [-2.48,-.60,1.29])box(ship,-.92,y,3.24,.66,.10,.12,mat.iron);
const guard=box(ship,-.92,-.60,3.37,.54,3.86,.025,mat.glass);guard.castShadow=false;
const carrier=new T.Group();add(ship,carrier,-.92,-.58,3.31);
box(carrier,0,0,0,.34,.18,.11,mat.iron);for(const x of [-.18,.18])cyl(carrier,x,0,0,.045,.08,mat.brass);
box(carrier,0,.08,.04,.19,.034,.09,mat.pale);
let key=new T.Group();add(carrier,key,0,.10,.077);
tor(key,-.032,0,0,.014,.004,mat.key,18);box(key,.020,0,0,.082,.013,.007,mat.key);box(key,.043,-.012,0,.02,.019,.007,mat.key);box(key,.061,-.008,0,.014,.014,.007,mat.key);
const console=new T.Group();add(ship,console,-1.60,-.60,3.22);box(console,0,0,0,.45,.43,.16,mat.steel);box(console,0,.015,.09,.32,.30,.018,mat.black);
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
let specials=[], anim=[];const variantVisuals={text:[],v3:[]};
function obj(n,p,x,y,z){let q=new T.Group();q.name=n;add(p,q,x,y,z);specials.push(q);return q}
function evidenceGroup(b,idx,n){return obj(n,b.pieces[idx],0,0,0)}
if(id===1){
 const e=evidenceGroup(bot,2,"dry_board_support");box(e,0,-.39,-.28,.92,.135,.91,mat.dry);
 for(const x of [-.39,.39])point(e,[x,-.36,-.72],[x,-.63,.12],.065,mat.iron);
 const riv=cyl(e,.31,-.398,-.43,.028,.06,mat.brass);let plate=box(e,0,-.39,-.43,.35,.10,.38,mat.pale);
 const shutter=obj("occluding_dry_board",e,0,-.40,-.90);box(shutter,0,0,0,.98,.12,.44,mat.iron);
 anim.push((a,t,v)=>{shutter.position.z=-1.20+v*.54;riv.position.y=-.40+(v>.6?.008*Math.sin(t*8):0)});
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
 box(patch,-.12,0,0,.69,.88,.025,mat.glass);
 // Notch on the left as seen from the exterior viewing side; paper prop is not an identity proof alone.
 point(patch,[-.45,.36,.027],[-.22,.12,.027],.013,mat.pale);point(patch,[-.22,.12,.027],[-.08,-.14,.027],.013,mat.pale);
 for(const [i,b] of [top,bot].entries()){
  const p=evidenceGroup(b,2,"text02_witness_paper_"+i);variantVisuals.text.push(p);
  box(p,.76,.92,-.68,.36,.022,.28,mat.white);
  for(let k=0;k<3;k++)box(p,.76,.935,-.76+k*.05,.23,.004,.008,mat.black);
  box(p,.76+(i===1?-.12:.12),.935,-.59,.026,.005,.07,mat.rust);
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
 const gearBase=obj("station4_gear_assembly",G,2.80,-.53,19.40);
 box(gearBase,0,0,.48,2.67,3.55,.32,mat.iron);
 function gear(p,x,y,R,n,missing){let g=new T.Group();add(p,g,x,y,0);let ring=tor(g,0,0,0,R*.84,R*.125,mat.steel,48);let hub=cyl(g,0,0,0,R*.21,.33,mat.brass,24);hub.rotation.x=Math.PI/2;
  for(let i=0;i<n;i++){if(i===missing)continue;let a=i*Math.PI*2/n;let k=box(g,Math.cos(a)*R,Math.sin(a)*R,0,R*.24,R*.24,.21,mat.rust);k.rotation.z=a}
  for(let i=0;i<7;i++){let a=i*2*Math.PI/7;point(g,[Math.cos(a)*R*.24,Math.sin(a)*R*.24,0],[Math.cos(a)*R*.76,Math.sin(a)*R*.76,0],R*.06,mat.iron)}return g}
 const a=gear(gearBase,0,0,1.12,22,4),b=gear(gearBase,.75,1.23,.47,12,-1);
 let cam=obj("track_tongue",gearBase,-1.11,.30,-.24);box(cam,0,0,0,.15,1.75,.15,mat.brass);
 for(const q of [top,bot]){let b=q.bank;box(b,.56,-.39,.38,.12,.13,.76,mat.pale);for(let k=0;k<4;k++){let n=box(b,.55,-.40,.06+k*.14,.24,.12,.08,mat.rust);n.rotation.y=k*.05}}
 // A visible selector slider rides one vertical rail and can seat in only one of two rack sockets.
 const guide=obj("station4_selector_guide",G,2.05,-.60,20.36);
 for(const dx of [-.12,.12])box(guide,dx,0,0,.05,3.11,.11,mat.iron);
 for(const [label,y] of [["upper",.86],["lower",-2.06]]){
  const socket=obj("station4_"+label+"_connection_socket",G,1.47,y,20.36);
  box(socket,0,0,0,.66,.14,.21,mat.iron);box(socket,.25,.10,0,.18,.07,.19,mat.pale);
  box(socket,-.20,.10,0,.18,.07,.19,mat.rust);
  box(socket,-.44,-.10,0,.28,.10,.19,mat.iron);
 }
 const selector=obj("station4_moving_route_tongue",G,2.05,-2.06,20.36);
 box(selector,.0,0,0,.28,.25,.18,mat.brass);const pin=box(selector,-.22,.04,0,.52,.12,.14,mat.pale);
 // Source selection and raised/reseated pin are driven from current visit and game time, not camera.
 anim.push((on,t,v,upper,variant,state)=>{const local=Number(state.elapsed??t)-Number(state.dockStart??0);let p=upper?(on?clamp((local-4)/4):1):0;let smooth=p*p*(3-2*p);a.rotation.z=smooth*1.06;b.rotation.z=-a.rotation.z*2.38;cam.rotation.z=(smooth-.5)*.82;selector.position.y=-2.06+2.92*smooth;pin.position.x=(p>0&&p<1)?-.02:-.22;});
 anchors.gear=a;anchors.routeTongue=selector;anchors.routePin=pin;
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
 // marker existence indicates source path physically; brief first-island shield reveals only on evidence
 const showMarker=id!==1||(visit>=2&&v>.55);top.mark(routeUpper,showMarker);bot.mark(!routeUpper,showMarker);
 ship.visible=active&&p>.965;
 const q=active?clamp(state.keyProgress??0):0;
 const targetY=sel==="upper"?1.28:sel==="lower"?-2.45:-.58;
 carrier.position.y=-.58+(targetY+.58)*q;
 key.visible=ship.visible&&q>0&&(!complete||q<.97);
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
 }return list;}
return {group:G,update,anchors,upper:top,lower:bot,shipHardware:ship,specials,getWalkSurfaces};
};
})();
