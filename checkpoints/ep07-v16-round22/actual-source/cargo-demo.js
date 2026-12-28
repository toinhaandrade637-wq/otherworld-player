/* EP07 S6 independent industrial load demonstration. All dimensions/poses
 * are in the real island-local (+Y gravity-up) coordinate system.
 * The story's inspection bucket/red-pigment mechanism is a different asset.
 * No game state, random route, timer or result is read or mutated here. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EP07CargoDemo=api})(globalThis,function(){'use strict';
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=cl(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,TAU=2*Math.PI;
function create(o){
 const T=o.THREE,parent=o.parent,path=o.path,left=o.left,right=o.right,sx=o.side===-1?-1:1,yRail=o.yRail,srcZ=o.sourceZ,mat=o.materials;
 if(!T||!parent||!path||path.length!==left?.length||left.length!==right?.length||!Number.isFinite(srcZ))throw Error('cargo requires real rail geometry');
 const g=new T.Group();g.name='S6 cargo operation · independent from game evidence';parent.add(g);
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=v(0,1,0),X=v(1,0,0),Z=v(0,0,1),unitBox=new T.BoxGeometry(1,1,1),unitCylinder=new T.CylinderGeometry(1,1,1,16);
 const coat=mat.coat,head=mat.head,oxide=mat.oxide,wood=mat.wood,darkwood=mat.darkwood,rubber=mat.rubber||oxide,skipM=mat.skip.clone();skipM.side=T.DoubleSide;
 // All driven rollers share one cheap 128x64 grayscale axial machining
 // texture. Circumferential rings vary along v (cylinder longitudinal axis).
 // A metal BRDF is distinct from oxide frame paint and black tire rubber.
 const N=128,M=64,rd=new Uint8Array(N*M*4);let rng=94731;
 const r01=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
  const a=.85+.075*Math.sin(j*2.1)+.025*Math.sin(j*.74)+.035*(r01()-.5);
  const v=Math.max(0,Math.min(255,Math.round(a*255))),k=4*(j*N+i);
  rd[k]=rd[k+1]=rd[k+2]=v;rd[k+3]=255;
 }
 const rt=new T.DataTexture(rd,N,M,T.RGBAFormat);rt.colorSpace=T.NoColorSpace;rt.wrapS=T.RepeatWrapping;rt.wrapT=T.ClampToEdgeWrapping;rt.minFilter=T.LinearMipmapLinearFilter;rt.magFilter=T.LinearFilter;rt.generateMipmaps=true;rt.needsUpdate=true;
 const rollerMat=new T.MeshStandardMaterial({name:'S6 machined steel powered roller',color:0xa6a9a8,roughness:.46,metalness:.87,map:rt,roughnessMap:rt});
 rollerMat.userData={ep07Texture:'S6ActualMachinedRoller',physicalTile:true};
 // Existing freight circumferential metal strapping, not broad gloss plastic.
 // Kept actual original strap envelope; surface is satin zinc steel.
 const strapMat=new T.MeshStandardMaterial({name:'S6 satin galvanized cargo strapping',color:0x7b8382,roughness:.51,metalness:.78,map:rt,roughnessMap:rt});
 strapMat.userData={ep07Texture:'S6ActualStrappingSteel',physicalTile:true};
 const rollerR=.047,deckLowSrc=.34,deckLowDst=.40,deckHigh=7.75,baseW=1.75,baseD=1.35,topW=2.80,topD=2.10,H=1.54,gateDelta=(topD-baseD)/2,gateAngle=Math.atan2(H,gateDelta),palletLen=1.10,palletW=1.54;
 const groups={};function group(p,name,pos=null){let b=new T.Group();b.name=name;if(pos)b.position.set(...pos);p.add(b);return b;}
 function mesh(p,geometry,material,name){let q=new T.Mesh(geometry,material);q.name=name;q.castShadow=q.receiveShadow=true;p.add(q);return q;}
 function box(p,xyz,size,m,name='cargo structural part'){let q=mesh(p,unitBox,m,name);q.position.set(...xyz);q.scale.set(...size);return q;}
 function rod(p,a,b,r,m,name='cargo rigid member',rect=false){let A=v(...a),B=v(...b),d=B.clone().sub(A),q=mesh(p,rect?unitBox:unitCylinder,m,name);q.position.copy(A.add(B).multiplyScalar(.5));q.quaternion.setFromUnitVectors(up,d.clone().normalize());q.scale.set(rect?r:r,d.length(),rect?r:r);return q;}
 function cyl(p,pos,r,len,m,axis=X,name='cargo roller'){let c=mesh(p,unitCylinder,m,name);c.position.set(...pos);c.quaternion.setFromUnitVectors(up,axis);c.scale.set(r,len,r);return c;}
 function spin(q,a){q.rotateY(a);}
 function wall(p,pts,m,name){let a=[],u=[],n=v(...pts[1]).sub(v(...pts[0])).cross(v(...pts[2]).sub(v(...pts[0]))),axis=Math.abs(n.x)>Math.abs(n.z)?2:0;for(let i of [0,1,2,0,2,3]){let x=pts[i];a.push(...x);u.push(x[axis]*.58,x[1]*.58);}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.computeVertexNormals();return mesh(p,geo,m,name);}
 const trolley=groups.trolley=group(g,'cargo.trolley.chassis'),skip=groups.skip=group(g,'cargo.skip.single'),gate=groups.gate=group(skip,'cargo.skip.endgate.hinge',[0,-.055,-baseD/2]),source=groups.source=group(g,'cargo.source.powered_roller_table',[sx*50,.03,srcZ-3.05]),cart=groups.cart=group(g,'cargo.receiving.powered_cart',[sx*14.4,.12,52]),payload=groups.payload=group(g,'cargo.payload.unique');
 // Chassis and winch. The four individually articulated wheel centers are
 // placed on the exact left/right rail head lines, not a guessed rigid arc.
 box(trolley,[0,.51,0],[1.74,.22,1.50],coat,'trolley structural chassis');
 for(let x of [-.48,.48]){box(trolley,[x,.72,0],[.18,.34,.56],coat,'winch bearing housing');cyl(trolley,[x,.93,0],.29,.07,head,X,'winch retaining flange');}
 const spoolPivot=group(trolley,'winch drum axis',[0,.93,0]);spoolPivot.quaternion.setFromUnitVectors(up,X);
 const spool=mesh(spoolPivot,unitCylinder,oxide,'winch cable drum');spool.scale.set(.21,.85,.21);
 for(let j=0;j<10;j++){let q=mesh(spoolPivot,unitCylinder,head,'winch wound cable');q.position.y=-.36+j*.08;q.scale.set(.218,.016,.218);}
 box(trolley,[0,.07,0],[.38,.17,.42],head,'winch cable guide');
 const wheelGroups=[];for(let side of [-1,1])for(let axle of [-1,1]){
   const hub=group(g,'cargo.trolley.wheel '+side+'/'+axle),wheel=mesh(hub,unitCylinder,head,'trolley wheel tread');
   wheel.scale.set(.235,.12,.235);
   const flange=mesh(hub,unitCylinder,oxide,'trolley outer flange');flange.position.y=side*.073;flange.scale.set(.258,.035,.258);
   wheelGroups.push({hub,wheel,flange,side,axle});
 }
 // Skip floor is a real roller deck. Side plates remain tapered open steel.
 box(skip,[0,-.105,0],[baseW,.10,baseD],coat,'skip structural floor');
 const deckRoll=[];for(let i=0;i<9;i++)deckRoll.push(cyl(skip,[0,-rollerR,-.56+i*.14],rollerR,1.62,rollerMat,X,'skip powered support roller'));
 for(let side of [-1,1]){
   const a=[side*baseW/2,-.12,-baseD/2],b=[side*baseW/2,-.12,baseD/2],c=[side*topW/2,H-.055,topD/2],d=[side*topW/2,H-.055,-topD/2];
   wall(skip,[a,b,c,d],skipM,'skip tapered side steel');
   rod(skip,a,b,.09,coat,'skip base sill',true);rod(skip,d,c,.09,head,'skip rim',true);rod(skip,a,d,.105,coat,'skip end stiffener',true);rod(skip,b,c,.105,coat,'skip end stiffener',true);
   for(let k=1;k<=2;k++){let t=k/3,bb=[side*baseW/2,-.09,mix(-baseD/2,baseD/2,t)],tt=[side*topW/2,H-.055,mix(-topD/2,topD/2,t)];rod(skip,bb,tt,.065,coat,'skip pressed side stiffener',true);}
 }
 const backA=[-baseW/2,-.12,baseD/2],backB=[baseW/2,-.12,baseD/2],backC=[topW/2,H-.055,topD/2],backD=[-topW/2,H-.055,topD/2];
 wall(skip,[backA,backB,backC,backD],skipM,'skip fixed rear plate');rod(skip,backD,backC,.09,head,'skip rear rim',true);
 // Hinged front panel is a real load-bearing ramp: exactly horizontal when
 // open, and the tapered shape seals the original skip when closed.
 const gatePts=[[-baseW/2,0,0],[baseW/2,0,0],[topW/2,H,-gateDelta],[-topW/2,H,-gateDelta]];
 const gatePlane=group(gate,'gate actual planar sheet');gatePlane.rotation.x=-Math.atan2(gateDelta,H);const gateLength=Math.hypot(H,gateDelta);
 wall(gatePlane,[[-baseW/2,0,0],[baseW/2,0,0],[topW/2,gateLength,0],[-topW/2,gateLength,0]],skipM,'hinged end plate / loading ramp');
 for(let i=0;i<4;i++)rod(gate,gatePts[i],gatePts[(i+1)%4],.068,coat,'gate boxed edge',true);
 const norm=v(0,gateDelta,H).normalize(),gateRoll=[];for(let i=0;i<11;i++){let t=.04+i*.092;
   gateRoll.push(cyl(gate,[0,t*H+norm.y*.008,-t*gateDelta+norm.z*.008],rollerR,1.58+Math.min(.2,t*.2),rollerMat,X,'gate support roller'));
 }
 for(let side of [-1,1]){
   cyl(skip,[side*.67,-.055,-baseD/2],.084,.18,head,X,'gate hinge pin');
   box(skip,[side*1.10,H-.19,-.96],[.12,.16,.16],oxide,'gate latch');
   // Four lifting chains should not obstruct the load path when lowered.
   for(let end of [-1,1])rod(skip,[side*topW*.40,H-.055,end*topD*.40],[side*.29,H+1.185,end*.25],.022,head,'skip suspension sling');
 }
 box(skip,[0,H+1.215,0],[.68,.14,.60],coat,'single lifting spreader');
 const cableMeshes=[];for(let side of [-1,1]){let c=mesh(g,unitCylinder,head,'cargo independent wire rope');c.scale.set(.016,1,.016);cableMeshes.push({mesh:c,side});}
 // Fixed source station and wheeled receiving station share actual roller
 // support. No duplicate payload remains at either end.
 function rollerTable(p,top,mobile){let rollers=[],w=1.70,d=1.62;
   box(p,[0,top-.115,0],[w,.12,d],coat,mobile?'receiving cart steel frame':'source table steel frame');
   for(let i=0;i<11;i++)rollers.push(cyl(p,[0,top-rollerR,-.70+i*.14],rollerR,1.62,rollerMat,X,'table driven roller'));
   for(let side of [-1,1])box(p,[side*.84,top-.055,0],[.055,.105,d+.06],oxide,'table edge guide');
   return rollers;
 }
 const srcRoll=rollerTable(source,deckLowSrc-.03,false);
 for(let x of [-.71,.71])for(let z of [-.68,.68]){box(source,[x,.11,z],[.14,.22,.14],coat,'source anchored leg');box(source,[x,.025,z],[.26,.05,.23],head,'source foot plate');}
 // Actual fixed operator station beside the source roller table, outside
 // skip/cargo envelope and independent of the existing inner staff aisle.
 const controlX=sx*2.30,controlZ=-.25;
 box(source,[controlX,.045,controlZ],[.45,.09,.42],coat,'source operator pedestal foot');
 box(source,[controlX,.51,controlZ],[.18,.92,.20],coat,'source operator pedestal');
 box(source,[controlX,1.095,controlZ],[.32,.32,.45],coat,'source operator control box');
 box(source,[controlX+sx*.172,1.095,controlZ],[.025,.27,.39],oxide,'source control face');
 const controlGo=new T.MeshStandardMaterial({color:0x5c844a,emissive:0x6b9b2d,emissiveIntensity:.02,roughness:.38}),controlStop=new T.MeshStandardMaterial({color:0x9a4535,emissive:0xa23226,emissiveIntensity:.25,roughness:.35});
 cyl(source,[controlX+sx*.194,1.15,controlZ-.105],.035,.025,controlGo,X,'source actual feed-ready state lamp');
 cyl(source,[controlX+sx*.194,1.15,controlZ+.105],.035,.025,controlStop,X,'source actual inactive state lamp');
 cyl(source,[controlX+sx*.20,1.039,controlZ],.061,.05,oxide,X,'source stop control mushroom');
 rod(source,[controlX,.073,controlZ],[sx*.70,.073,controlZ],.022,head,'source conduit under work zone');
 rod(source,[sx*.70,.073,controlZ],[sx*.70,.17,controlZ],.022,head,'source conduit to roller frame');
 const cartTop=deckLowDst-.12,cartRoll=rollerTable(cart,cartTop,true),cartWheels=[];
 // Real indoor receiving buffer: the same unique pallet passes off the
 // parked powered cart onto its matching fixed roller bed. No replacement
 // crate, floating vehicle or warehouse forklift needed.
 const receiverZ=65.90,cartStopZ=64.05,receiverSlide=receiverZ-cartStopZ;
 const receiver=groups.receiver=group(g,'cargo.warehouse.fixed receiving roller bed',[sx*8.86,.24,receiverZ]),receiverRoll=rollerTable(receiver,cartTop,false);
 for(let x of [-.68,.68])for(let z of [-.62,.62]){
  box(receiver,[x,.0775,z],[.10,.155,.10],coat,'receiver grounded box leg');box(receiver,[x,.018,z],[.25,.036,.23],head,'receiver anchored foot plate');
 }
 for(let s of [-1,1])rod(receiver,[s*.68,.04,-.62],[s*.68,.14,.62],.055,coat,'receiver longitudinal bracing',true);
 box(receiver,[0,cartTop+.041,.81],[1.63,.082,.073],oxide,'receiver pallet motion stop');
 // Fixed electrical drive enclosure under bed, supported by frame.
 box(receiver,[.48,.127,0],[.25,.17,.48],coat,'receiver motor gearbox');
 box(receiver,[.88,.22,.24],[.115,.17,.18],oxide,'receiver control isolator');
 rod(receiver,[.84,.15,.25],[.48,.11,0],.014,oxide,'receiver drive conduit');

 box(cart,[0,.16,0],[1.30,.12,1.11],coat,'powered receiving cart chassis');
 for(let x of [-.68,.68])for(let z of [-.58,.58]){
   const swivel=group(cart,'receiving caster swivel',[x,.105,z]);box(swivel,[0,.068,0],[.105,.10,.10],oxide,'caster bearing');
   const w=cyl(swivel,[0,0,0],.105,.095,rubber,X,'receiving cart solid rubber tire');for(let side of [-1,1])cyl(swivel,[side*.041,0,0],.056,.014,head,X,'receiving cart machined wheel hub');cartWheels.push({swivel,w,x,z});
 }
 box(cart,[0,.19,0],[.46,.14,.38],coat,'cart drive motor enclosure');
 // Control handle physically attached to rear, no person or invisible
 // force hand. The cart has a self-propelled wheel-driven transfer.
 rod(cart,[.60,.24,-.78],[.60,.71,-.94],.028,head,'cart control handle');box(cart,[.60,.72,-.94],[.18,.07,.11],oxide,'cart pendant control');
 // One cargo pallet. Its skids contact roller surfaces at local y=0.
 for(let x of [-.50,0,.50])box(payload,[x,.025,0],[.13,.05,palletLen],darkwood,'unique pallet skid');
 for(let z of [-.38,0,.38])box(payload,[0,.080,z],[palletW,.06,.25],wood,'unique pallet deck');
 // Dedicated cargo-grade unpainted pine; physical board grain follows each
 // individual piece's longest axis. Do not paste the entire architectural
 // plank photo onto every little lid plank. No change to cargo envelope.
 const cratePine=new T.MeshStandardMaterial({name:'S6 packing crate actual individual pine boards',color:0xa28962,roughness:.83});
 cratePine.userData={ep07PBR:'cratePineV16',ep07Texture:'cratePineV16',physicalTile:true};
 cratePine.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCrateP,vCrateS,vCrateN; varying float vCrateSeed;').replace('#include <begin_vertex>',`#include <begin_vertex>
  vCrateS=vec3(1.);vCrateSeed=0.;
  #ifdef USE_INSTANCING
  vCrateS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vCrateSeed=fract(dot(instanceMatrix[3].xyz,vec3(7.81,3.59,11.17)));
  #endif
  vCrateP=(position+.5)*vCrateS;vCrateN=normal;
  `);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 vCrateP,vCrateS,vCrateN;varying float vCrateSeed;
  float cH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float cN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cH(i),cH(i+vec2(1,0)),f.x),mix(cH(i+vec2(0,1)),cH(i+vec2(1,1)),f.x),f.y);}
  `).replace('#include <map_fragment>',`
  vec3 p=vCrateP;vec3 sc=vCrateS;
  vec3 n=abs(vCrateN);
  float ax=sc.x>sc.z&&sc.x>sc.y?0.:sc.z>sc.y?2.:1.;
  float na=n.x>n.y&&n.x>n.z?0.:n.z>n.y?2.:1.;
  bool endgrain=abs(na-ax)<.1;
  vec2 G=ax<.5?vec2(p.x,na>1.5?p.y:p.z):ax>1.5?vec2(p.z,na<.5?p.y:p.x):vec2(p.y,na<.5?p.z:p.x);
  if(endgrain) G=na<.5?p.yz:na>1.5?p.xy:p.xz;
  float pix=max(length(dFdx(G)),length(dFdy(G))),vis=1.-smoothstep(.004,.028,pix);
  float seed=vCrateSeed*17.3;
  float warp=.004*(cN(vec2(G.x*2.6,G.y*5.)+seed)-.5);
  float layer=cN(vec2(G.x*2.1,(G.y+warp)*93.)+seed);
  float fibers=mix(.5,cN(vec2(G.x*11.,G.y*270.)+seed),vis);
  float endRings=sin(length(G+vec2(seed*.002,-.017))*350.+3.*layer)*.5+.5;
  float detail=endgrain?endRings:layer;
  float tone=1.00+.16*(vCrateSeed-.5)+.23*(detail-.5)*vis+.095*(fibers-.5);
  diffuseColor.rgb*=tone;
  float cR=clamp(.78+.13*(detail-.5)*vis+.10*(fibers-.5),.63,.94);
  float cHgt=.00035*(detail-.5)*vis+.00015*(fibers-.5);
  `).replace('#include <roughnessmap_fragment>','float roughnessFactor=cR;').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  vec3 cPos=-vViewPosition,cA=cross(dFdy(cPos),normal),cB=cross(normal,dFdx(cPos));
  float cDet=dot(dFdx(cPos),cA);
  normal=normalize(max(abs(cDet),.000001)*normal-sign(cDet)*(dFdx(cHgt)*cA+dFdy(cHgt)*cB));
  `);
 };
 cratePine.customProgramCacheKey=()=> 'S6CratePineV17';
 // Individual nailed board faces and a continuous structural core,
 // with exact old overall crate width/depth; grain and seams are physical.
 box(payload,[0,.11+.52*.5,0],[1.252,.52,.872],cratePine,'unique crate inner timber shell');
 for(let h=0;h<5;h++){let yy=.11+(h+.5)*.108;for(let z of [-.443,.443])box(payload,[0,yy,z],[1.28,.105,.014],cratePine,'crate individual horizontal plank face');for(let x of [-.633,.633])box(payload,[x,yy,0],[.014,.105,.872],cratePine,'crate matched end plank');}
 for(let i=0;i<6;i++)box(payload,[-.64+(i+.5)*1.28/6,.643,0],[1.28/6-.002,.014,.90],cratePine,'crate individual plank lid');
 for(let x of [-.61,.61])for(let z of [-.42,.42])box(payload,[x,.38,z],[.055,.54,.055],darkwood,'crate corner brace');
 for(let x of [-.40,.40]){box(payload,[x,.663,0],[.055,.028,.91],strapMat,'payload top strap');for(let z of [-.46,.46])box(payload,[x,.38,z],[.055,.54,.025],strapMat,'payload vertical strap');}
 // Flush dark steel nail heads on actual plank faces, 6mm radius.
 for(let h=0;h<5;h++)for(let x of [-.53,.53])for(let z of [-.448,.448])cyl(payload,[x,.11+(h+.5)*.108,z],.006,.003,head,Z,'crate flush nail head');
 // All crate boards/straps are rigidly attached to the same payload.
 // Preserve real separated faces without one draw per board, no copying
 // payload entities and no changing the mechanical transform.
 const cargoParts=new Map();for(let o of payload.children){let key=o.geometry.uuid+o.material.uuid;if(!cargoParts.has(key))cargoParts.set(key,[]);cargoParts.get(key).push(o);}
 for(let parts of cargoParts.values())if(parts.length>1){let batch=new T.InstancedMesh(parts[0].geometry,parts[0].material,parts.length);batch.name='same unique cargo rigid components';batch.castShadow=batch.receiveShadow=true;for(let i=0;i<parts.length;i++){let o=parts[i];o.updateMatrix();batch.setMatrixAt(i,o.matrix);payload.remove(o);}batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere();payload.add(batch);}
 // Real rail arclength, same interpolation on center and two rail sides.
 const del=[],cum=[0];for(let i=1;i<path.length;i++){let d=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);del.push(d);cum.push(cum[i-1]+d);}
 const total=cum[cum.length-1],s0=srcZ-path[0][1],s1=total-1.35,axle=.61;
 function sample(s,arr=path){s=cl(s,0,total);let i=0;while(i<del.length-1&&s>cum[i+1])i++;let t=(s-cum[i])/del[i];return [mix(arr[i][0],arr[i+1][0],t),mix(arr[i][1],arr[i+1][1],t)];}
 function railPose(s){
   const rear=sample(s-axle),front=sample(s+axle),centre=[(rear[0]+front[0])*.5,(rear[1]+front[1])*.5],
   yaw=Math.atan2(front[0]-rear[0],front[1]-rear[1]);return{centre,yaw};
 }
 const terminal=railPose(s1),src=railPose(s0); // terminal: x = +/-10.95, exact destination ramp 3.05m behind.
 const cartRoute=[[sx*14.4,52],[sx*14.4,55.85],[sx*8.86,55.85],[sx*8.86,64.05]],cartPlan=[];
 // This exact ramp profile is modeled as a solid threshold wedge in islands.js.
 // Flat receiving court -> shallow 1:23.5 rise -> actual indoor slab.
 const ramp={x:sx*8.86,z0:55.95,z1:58.77,y0:.12,y1:.24,width:3.65};
 const groundAt=(x,z)=>Math.abs(x-ramp.x)<ramp.width*.5?ramp.y0+(ramp.y1-ramp.y0)*cl((z-ramp.z0)/(ramp.z1-ramp.z0)):(z>=57?.16:.12);
 let cp=cartRoute[0],cyaw=terminal.yaw,ct=0,cdist=0;
 const deltaYaw=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 for(let i=1;i<cartRoute.length;i++){
   let q=cartRoute[i],yaw=Math.atan2(q[0]-cp[0],q[1]-cp[1]),d=Math.hypot(q[0]-cp[0],q[1]-cp[1]),turn=deltaYaw(cyaw,yaw),rt=Math.max(.50,Math.abs(turn)/.85)+.70;
   cartPlan.push({type:'turn',a:cp,b:cp,yaw0:cyaw,yaw1:cyaw+turn,t0:ct,t1:ct+rt,d0:cdist,d1:cdist});ct+=rt;cyaw+=turn;
   let mt=d/.68;cartPlan.push({type:'move',a:cp,b:q,yaw0:cyaw,yaw1:cyaw,t0:ct,t1:ct+mt,d0:cdist,d1:cdist+d});ct+=mt;cdist+=d;cp=q;
 }
 // Cart enters through the actual 4.1m opening, climbs the dedicated ramp and parks inside.
 const phases=[['lower_empty',4.2],['open_source_gate',1.25],['load_roller_transfer',4.0],['close_loaded_gate',1.25],['raise_loaded',4.2],['rail_transport',(s1-s0)/1.70],['lower_loaded',4.2],['open_receiving_gate',1.25],['unload_roller_transfer',4.0],['close_empty_gate',1.25],['raise_empty',4.2],['cart_to_warehouse',ct],['receiver_roller_transfer',3.8],['received',.9]];
 let duration=0;const timeline=phases.map(([name,len])=>{let t0=duration;duration+=len;return{name,len,t0,t1:duration};});
 let time=0,running=false,last=null;
 const stepProgress=(q,t)=>q.type==='turn'?ease((t-q.t0-.35)/(q.t1-q.t0-.70)):ease((t-q.t0)/(q.t1-q.t0));
 function poseCart(t){let p=cartPlan.find(q=>t<=q.t1)||cartPlan.at(-1);let f=stepProgress(p,t);const pos=[mix(p.a[0],p.b[0],f),mix(p.a[1],p.b[1],f)],yaw=mix(p.yaw0,p.yaw1,f),turn=p.type==='turn',turning=turn?p.yaw1-p.yaw0:0;
   // Each steerable wheel rolls its own arc length; no stationary skating.
   const wheel=cartWheels.map(w=>{let a=0,rotation=0;for(let q of cartPlan){let d=stepProgress(q,t);if(q.type==='turn'){
     let delta=q.yaw1-q.yaw0,sg=Math.sign(delta);if(q===p&&sg){let steer=Math.min(ease((t-q.t0)/.35),ease((q.t1-t)/.35));a=Math.atan2(sg*w.z,-sg*w.x)*steer;}rotation+=Math.abs(delta)*Math.hypot(w.x,w.z)*d/.105;
    }else if(q.t0<t){let dist=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]);const dz=Math.max(0,Math.min(1,d)),x0=q.a[0],x1=mix(q.a[0],q.b[0],dz),z0=q.a[1],z1=mix(q.a[1],q.b[1],dz);
      // Integrate exact line + slope for each hub over piecewise planar profile.
      const zz0=z0+Math.cos(q.yaw0)*w.z-Math.sin(q.yaw0)*w.x,zz1=z1+Math.cos(q.yaw0)*w.z-Math.sin(q.yaw0)*w.x;
      let planar=dist*d;if(Math.abs(zz1-zz0)>1e-6&&Math.abs(x1-x0)<.001&&Math.abs(x0-ramp.x)<.01){const overlap=Math.max(0,Math.min(Math.max(zz0,zz1),ramp.z1)-Math.max(Math.min(zz0,zz1),ramp.z0));planar+=overlap*(Math.hypot(1,(ramp.y1-ramp.y0)/(ramp.z1-ramp.z0))-1);}
      rotation+=planar/.105;
    }if(q===p)break;}return{a,rotation};});
   let hs=cartWheels.map(w=>groundAt(pos[0]+Math.cos(yaw)*w.x+Math.sin(yaw)*w.z,pos[1]-Math.sin(yaw)*w.x+Math.cos(yaw)*w.z)),y=hs.reduce((a,b)=>a+b,0)/4,pitch=-Math.atan2((hs[1]+hs[3]-hs[0]-hs[2])*.5,1.16),roll=Math.atan2((hs[2]+hs[3]-hs[0]-hs[1])*.5,1.36);
   return{pos,y,pitch,roll,yaw,dist:mix(p.d0,p.d1,f),turn,turning,wheel};}
 function solve(t){
   t=cl(t,0,duration);let phase=timeline.find(q=>t<q.t1)||timeline.at(-1),u=ease((t-phase.t0)/phase.len),k=phases.findIndex(q=>q[0]===phase.name);
   let ss=k<=4?s0:k===5?mix(s0,s1,u):s1,deckY=deckHigh,gateOpen=0,loadLocalZ=0,owner='source',carrier='source',cartState={pos:cartRoute[0],y:.12,pitch:0,yaw:terminal.yaw,dist:0,turn:false,turning:0,wheel:cartWheels.map(()=>({a:0,rotation:0}))};
   if(k===0)deckY=mix(deckHigh,deckLowSrc,u);if(k===1||k===2||k===3)deckY=deckLowSrc;if(k===4)deckY=mix(deckLowSrc,deckHigh,u);
   if(k===6)deckY=mix(deckHigh,deckLowDst,u);if(k>=7&&k<=9)deckY=deckLowDst;if(k===10)deckY=mix(deckLowDst,deckHigh,u);
   if(k===1||k===7)gateOpen=u;else if(k===2||k===8)gateOpen=1;else if(k===3||k===9)gateOpen=1-u;
   if(k<2){owner='source';loadLocalZ=-3.05;}
   else if(k===2){owner='source_to_skip';carrier='skip';loadLocalZ=mix(-3.05,0,u);}
   else if(k<8){owner='skip';carrier='skip';loadLocalZ=0;}
   else if(k===8){owner='skip_to_cart';carrier='skip';loadLocalZ=mix(0,-3.05,u);}
   else {owner='cart';carrier='cart';loadLocalZ=0;}
   if(k>=11)cartState=poseCart(k===11?t-phase.t0:ct);
   if(k===12){owner='cart_to_receiver';carrier='receiver';loadLocalZ=receiverSlide*u;}else if(k>=13){owner='receiver';carrier='receiver';loadLocalZ=receiverSlide;}
   return{t,phase:phase.name,phaseIndex:k,progress:u,s:ss,deckY,gateOpen,loadLocalZ,owner,carrier,cartState};
 }
 function setCylinderBetween(q,A,B){let a=v(...A),b=v(...B),d=b.clone().sub(a);q.position.copy(a.add(b).multiplyScalar(.5));q.quaternion.setFromUnitVectors(up,d.clone().normalize());q.scale.y=d.length();}
 function localPoint(c,yaw,x,y,z){return[c[0]+Math.cos(yaw)*x+Math.sin(yaw)*z,y,c[1]-Math.sin(yaw)*x+Math.cos(yaw)*z];}
 function seek(t){
   const a=solve(t);time=a.t;const rp=railPose(a.s),yaw=rp.yaw,c=rp.centre;
   trolley.position.set(c[0],yRail,c[1]);trolley.rotation.y=yaw;skip.position.set(c[0],a.deckY,c[1]);skip.rotation.y=yaw;gate.rotation.x=-gateAngle*a.gateOpen;
   spoolPivot.quaternion.setFromUnitVectors(up,X);spoolPivot.rotateY((deckHigh-a.deckY)/.21);
   for(let w of wheelGroups){let sn=a.s+w.axle*axle,l=sample(sn,left),r=sample(sn,right),p=w.side===-1?l:r,axis=v(r[0]-l[0],0,r[1]-l[1]).normalize();w.hub.position.set(p[0],yRail+.025+.075/2+.235,p[1]);w.hub.quaternion.setFromUnitVectors(up,axis);w.wheel.rotation.y=w.flange.rotation.y=(a.s-s0)/.235;}
   for(let f of cableMeshes){let A=localPoint(c,yaw,f.side*.14,yRail-.01,0),B=localPoint(c,yaw,f.side*.14,a.deckY+H+1.285,0);setCylinderBetween(f.mesh,A,B);}
   let cartState=a.cartState;cart.position.set(cartState.pos[0],cartState.y,cartState.pos[1]);cart.rotation.set(cartState.pitch,cartState.yaw,cartState.roll||0,'YXZ');
   for(let i=0;i<cartWheels.length;i++){let w=cartWheels[i],k=cartState.wheel[i];w.swivel.position.y=.105;let wp=w.swivel.position.clone().applyQuaternion(cart.quaternion).add(cart.position);w.swivel.position.y+=(groundAt(wp.x,wp.z)+.105-wp.y)/Math.cos(cartState.pitch)/Math.cos(cartState.roll||0);w.swivel.rotation.y=k.a;w.w.quaternion.setFromUnitVectors(up,X);w.w.rotateY(k.rotation);}
   let pp,py;if(a.carrier==='source'){pp=[sx*50,deckLowSrc,srcZ-3.05];py=src.yaw;}
   else if(a.carrier==='cart'){pp=v(0,cartTop,0).applyQuaternion(cart.quaternion).add(cart.position).toArray();py=cartState.yaw;}
   else if(a.carrier==='receiver'){pp=[sx*8.86,.24+cartTop,cartStopZ+a.loadLocalZ];py=0;}
   else {pp=localPoint(c,yaw,0,a.deckY,a.loadLocalZ);py=yaw;}
   payload.position.set(...pp);payload.rotation.set(a.carrier==='cart'?cartState.pitch:0,py,a.carrier==='cart'?(cartState.roll||0):0,'YXZ');
   const loadSlide=a.phaseIndex===2?3.05*a.progress:(a.phaseIndex>2?3.05:0),unloadSlide=a.phaseIndex===8?3.05*a.progress:(a.phaseIndex>8?3.05:0);
   for(let q of srcRoll){q.quaternion.setFromUnitVectors(up,X);q.rotateY(loadSlide/rollerR);}
   controlGo.emissiveIntensity=a.phaseIndex===2?.85:.02;controlStop.emissiveIntensity=a.phaseIndex===2?.02:.40;
   for(let q of [...deckRoll,...gateRoll]){q.quaternion.setFromUnitVectors(up,X);q.rotateY((loadSlide-unloadSlide)/rollerR);}
   const receiveSlide=a.phaseIndex===12?receiverSlide*a.progress:(a.phaseIndex>12?receiverSlide:0);
   for(let q of cartRoll){q.quaternion.setFromUnitVectors(up,X);q.rotateY((receiveSlide-unloadSlide)/rollerR);}
   for(let q of receiverRoll){q.quaternion.setFromUnitVectors(up,X);q.rotateY(receiveSlide/rollerR);}
   g.updateMatrixWorld(true);
   last={...a,railCenter:[...c],yaw,payload:pp,payloadYaw:py,payloadCount:1,cart:cartState.pos.slice(),wheelCenters:wheelGroups.map(q=>q.hub.position.toArray()),cableLengths:cableMeshes.map(q=>q.mesh.scale.y)};
   return inspect();
 }
 function inspect(){return{...last,duration,source:[sx*50,.03,srcZ-3.05],destination:[sx*14.4,.12,52],warehouseReceipt:[sx*8.86,.24,receiverZ],cartPark:[sx*8.86,.24,cartStopZ],running,storyIndependent:true};}
 function play(){if(time>=duration)return false;running=true;return true;}function pause(){running=false;return true;}function reset(){pause();return seek(0);}
 function update(dt){if(!running)return inspect();seek(time+Math.max(0,Math.min(.5,Number(dt)||0)));if(time>=duration)pause();return inspect();}
 function cameraAt(){
  let p=last,c=p.railCenter,y=p.deckY,k=p.phaseIndex,q=p.cart;
  // Intentional shot cuts between load handoff, raised travel, unloading and
  // true warehouse delivery. No movement through structural walls.
  if(k>=11){
   if(k>=12)return{eye:[sx*13.5,3.05,68.4],target:[sx*8.86,.8,65.0],fov:48};
   if(q[1]>58.9)return{eye:[sx*11.41,2.8,68],target:[q[0],.86,q[1]],fov:49};
   if(q[1]<54.6&&Math.abs(q[0])>13.5)return{eye:[sx*20.1,3.8,45],target:[q[0],.85,q[1]],fov:45};
   // Ground-level receiving bay view: keep the camera below the new
   // open rain shelter while the cart turns and enters the original door.
   // This is one fixed inspection cut, not a moving route change.
   return{eye:[sx*12,3.1,54.2],target:[q[0],.85,q[1]],fov:48};
  }
  if(k>=7&&k<=9)return{eye:[c[0]+sx*9,4.5,c[1]-4],target:[c[0]+sx*1.25,1.15,c[1]],fov:45};
  if(k>=1&&k<=3){
   // B's actual source frame otherwise blocks its own roller and gate.
   // Fixed clear observer outside that frame; keep A's original clear cut.
   if(sx===-1)return{eye:[c[0]-sx*5,9,c[1]-8],target:[c[0],1.50,c[1]-1.3],fov:45};
   return{eye:[c[0]+sx*9,6,c[1]-8],target:[c[0],1.50,c[1]-1.3],fov:45};
  }
  if(k===5){
   // One real side-follow shot for the actual raised skip+running trolley.
   // The previous overhead eye looked down through the longitudinal
   // oxide rail. Stay below/aside the rail and follow the same physical
   // centre through its curve. A and B have different real clear passages.
   return{eye:[c[0]-sx*12,10,c[1]-(sx===-1?10:16)],target:[c[0],11.40,c[1]],fov:60};
  }
  if(k===0||k===4)return{eye:[c[0]+sx*18,13,c[1]+12],target:[c[0],7,c[1]],fov:52};
  return{eye:[c[0]+sx*18,13,c[1]-12],target:[c[0],7,c[1]],fov:52};
 }
 seek(0);
 return{group:g,groups,seek,inspect,play,pause,update,reset,cameraAt,duration,timeline:timeline.map(t=>({...t})),get active(){return running;},mechanical:{railLength:total,s0,s1,axle,gauge:o.gauge,deckLowSrc,deckLowDst,deckHigh,gateAngle,palletW,palletLen,sourceBedTop:deckLowSrc,cartBedTop:deckLowDst,warehouseBedTop:.24+cartTop,receiverZ,cartStopZ,receiverSlide,cartRoute:cartRoute.map(q=>q.slice()),ramp,groundAt,poseCart,railSample:sample,solve,railPose}};
}
return{create};});
