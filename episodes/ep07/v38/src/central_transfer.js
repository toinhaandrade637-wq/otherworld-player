(function(G){'use strict';function install(T,ship,rooms){const root=ship.group,old=ship.getWalkObstacles.bind(ship),V=(...p)=>new T.Vector3(...p);ship.getWalkObstacles=()=>{root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),out=old();for(let i=0;i<2;i++){let d=rooms[i],cell=d.parts.cell,face=i?'B':'A',sg=i?-1:1,base=i?-2.45:1.25;cell.room.traverseVisible(o=>{if(!o.isMesh||o.material?.transparent)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();let b=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)),low=Math.min(sg*(b.min.y-base),sg*(b.max.y-base)),high=Math.max(sg*(b.min.y-base),sg*(b.max.y-base));if(high<.025||low>2.15)return;out.push({face,id:'V61.darkbox.'+o.id,xMin:b.min.x,xMax:b.max.x,yMin:b.min.y,yMax:b.max.y,zMin:b.min.z,zMax:b.max.z,active:true,dynamic:true});});}return out;};return old;}
G.EP07V61RoomCollision={install};if(typeof module==='object'&&module.exports)module.exports=G.EP07V61RoomCollision;})(typeof window!=='undefined'?window:globalThis);

/* V6.1 A22.03: actual permanent input switch tongues + branch rails.
 * Experimental mechanical coupon (not gameplay). No correctAt, no route query,
 * original and mirror source materials remain the one m1 source object each. */
(function(G){'use strict';function build(T,{ship,station,sourceHeight=.82}){
 const root=ship.group||ship,V=(...p)=>new T.Vector3(...p),q=V(),g=new T.Group();g.name='A22.03 physical original mirror rail switch';root.add(g);
 const iron=new T.MeshStandardMaterial({color:0x475659,roughness:.72,metalness:.61}),steel=new T.MeshStandardMaterial({color:0x768180,roughness:.61,metalness:.65}),seal=new T.MeshStandardMaterial({color:0x282c2d,roughness:.94,metalness:.1,side:T.DoubleSide});
 const base={upper:1.25,lower:-2.45},P={upper:V(-2.40,1.25+sourceHeight,6.97),lower:V(-2.40,-2.45-sourceHeight,6.97)},E={upper:V(-1.365,1.195,7.02),lower:V(-1.365,-2.395,7.02)},sg={upper:1,lower:-1},len=.24,ang=.55,branch={},outputs={};
 function box(name,A,B,w=.065,h=.075,mat=steel,group=g){let d=B.clone().sub(A),o=new T.Mesh(new T.BoxGeometry(w,h,d.length()),mat);o.name=name;o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());group.add(o);o.castShadow=o.receiveShadow=true;return o;}
 function rodPath(name,points,group=g){let seg=[];for(let i=0;i<points.length-1;i++){const A=points[i],B=points[i+1];seg.push(box(name,A,B,.065,.075,steel,group));if(i>0){let joint=new T.Mesh(new T.SphereGeometry(.047,10,8),steel);joint.name='actual fixed arc-rail join';joint.position.copy(A);group.add(joint);}}return seg;}
 const signs={upper:1,lower:-1};function sourceEnd(a,b){let p=P[a];return p.clone().add(V(Math.sin(ang*signs[b])*len,0,Math.cos(ang)*len));}function outEnd(a,b){let p=E[b];return p.clone().add(V(-Math.sin(ang*signs[a])*len,0,Math.cos(ang)*len));}
 for(let a of ['upper','lower'])for(let b of ['upper','lower']){let S=sourceEnd(a,b),S2=S.clone().add(S.clone().sub(P[a]).normalize().multiplyScalar(.08)),F=outEnd(a,b),cross=a!==b,z=cross?(a==='upper'?7.62:8.10):7.35,x=cross?(a==='upper'?-2.94:-3.66):-2.13;
  let points=a==='lower'&&b==='lower'?[S,S2,V(S2.x,S2.y,z),V(-2.75,S.y,z),V(-2.75,F.y-.16,z),V(F.x,F.y-.16,z),V(F.x,F.y-.16,F.z),F]:[S,S2,V(S2.x,S2.y,z),V(x,S.y,z),V(x,F.y,z),V(F.x,F.y,z),F];points=points.filter((p,i)=>i===0||p.distanceTo(points[i-1])>1e-5);let group=new T.Group();group.name=`actual ${a} input to ${b} output fixed branch`;g.add(group);let rails=rodPath('actual fixed steel branch',points,group);branch[a+'|'+b]={points,rails,group};}
 function makeTongue(name){let p=new T.Group();p.name=name;g.add(p);let deck=box('actual pivoting rail tongue',V(0,0,0),V(0,0,len),.105,.076,iron,p);let contact=new T.Object3D();contact.position.z=len;p.add(contact);let axis=new T.Mesh(new T.CylinderGeometry(.050,.086,.035,16),steel);axis.position.y=-.048;p.add(axis);return {group:p,tip:contact};}
 for(let b of ['upper','lower'])outputs[b]=makeTongue('actual output selection tongue '+b);
 // Two real existing source markers mounted once to persistent moving tongues.
 const original=station.routePhysicalMarkers.original,mirror=station.routePhysicalMarkers.mirror;
 const carriers={original:makeTongue('unique original input rail tongue'),mirror:makeTongue('unique mirror input rail tongue')};
 for(let [id,o] of [['original',original],['mirror',mirror]]){let c=carriers[id];c.group.add(o);o.position.set(0,0,-.008);o.rotation.set(0,Math.PI/2,0);o.visible=true;let back=new T.Mesh(new T.BoxGeometry(.128,.135,.012),seal);back.position.set(0,0,.016);c.group.add(back);c.marker=o;}
 station.routePhysicalMarkers.shipHeadOwned=true;
 // Permanent neutral casing: opaque marine plate, physically seam-closed.
 // The existing guide/tongue geometry and all source/output datums remain.
 const housing=new T.Group();housing.name='same opaque track service enclosure';g.add(housing);
 const paint=new T.MeshStandardMaterial({name:'marine epoxy service shaft paint',color:0x68787c,metalness:.09,roughness:.75,side:T.DoubleSide}),joint=new T.MeshStandardMaterial({name:'marine sealed weld seam and gasket',color:0x394540,metalness:.03,roughness:.89}),fastener=new T.MeshStandardMaterial({name:'marine satin captive flange fastener',color:0x9ba5a2,metalness:.80,roughness:.48}),supportMat=new T.MeshStandardMaterial({name:'marine welded load-bearing bracket primer and paint',color:0x656f6d,metalness:.12,roughness:.69});
 // Low-frequency oxide-free paint variation, subtle drip streaks and true
 // roughness variation; no baked illumination or texture-mapped fake geometry.
 function finishMaps(){const W=256,H=256,c=new Uint8Array(W*H*4),r=new Uint8Array(c.length),n=new Uint8Array(c.length),height=new Float32Array(W*H);
  const hash=(i,j)=>{let h=Math.imul(i+317,374761393)^Math.imul(j+911,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){let k=(j*W+i)*4,u=i/W,v=j/H,l=3*Math.sin(u*17+v*2.5)+2.4*Math.sin(u*61-v*4)+2*(hash(i,j)-.5),d=hash(i,j)-.5;
   const salt=9*Math.exp(-Math.pow((v-.600)/.045,2))*(.35+.65*hash(i>>2,11)),wet=5*Math.exp(-Math.pow((v-.55)/.10,2));c[k]=Math.round(104+l+salt-wet);c[k+1]=Math.round(119+l+salt-wet);c[k+2]=Math.round(124+l+salt-wet);c[k+3]=255;r[k]=r[k+1]=r[k+2]=Math.round(179+7*l+7*d);r[k+3]=255;height[j*W+i]=d*.00008;}
  const at=(i,j)=>height[((j+H)%H)*W+(i+W)%W];for(let j=0;j<H;j++)for(let i=0;i<W;i++){let k=(j*W+i)*4,a=(at(i+1,j)-at(i-1,j))*64,b=(at(i,j+1)-at(i,j-1))*64,l=Math.hypot(a,b,1);n[k]=Math.round(127.5-127.5*a/l);n[k+1]=Math.round(127.5-127.5*b/l);n[k+2]=Math.round(127.5+127.5/l);n[k+3]=255;}
  function tex(data,color){let t=new T.DataTexture(data,W,H,T.RGBAFormat);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;}
  paint.map=tex(c,true);paint.roughnessMap=tex(r,false);paint.normalMap=tex(n,false);paint.color.setHex(0xffffff);paint.roughness=1;paint.normalScale.set(.7,.7);paint.userData.marineFinish='sealed marine epoxy';
 }
 finishMaps();
 function metreUV(o){const g0=o.geometry,p=g0.attributes.position,n=g0.attributes.normal,uv=g0.attributes.uv;if(!p||!n||!uv)return;for(let i=0;i<p.count;i++){const x=p.getX(i)+o.position.x,y=p.getY(i)+o.position.y,z=p.getZ(i)+o.position.z,ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));uv.setXY(i,ax>az&&ax>ay?(z-zFront)/(zBack-zFront):(x-xL)/(xR-xL),ay>az&&ay>ax?(z-zFront)/(zBack-zFront):(y-yL)/(yH-yL));}uv.needsUpdate=true;}
 function plate(name,p,size,mat=paint,parent=housing){let o=new T.Mesh(new T.BoxGeometry(...size),mat);o.name=name;o.position.copy(V(...p));o.castShadow=o.receiveShadow=true;parent.add(o);if(mat===paint)metreUV(o);return o;}
 const xL=-4.000,xR=-1.0425,yL=-3.595,yH=2.395,zFront=7.0925,zBack=8.480,cx=(xL+xR)/2,cY=(yL+yH)/2,cz=(zFront+zBack)/2;
 // Actual steel face overlaps corner seams instead of leaving a 0.29m
 // opening on the offshore/right joint. The inward baffle retains mouths.
 plate('fixed port-facing opaque side',[xL+.03,cY,cz],[.06,yH-yL,zBack-zFront]);
 plate('fixed high opaque hood',[cx,yH-.03,cz],[xR-xL,.06,zBack-zFront]);plate('fixed low opaque hood',[cx,yL+.03,cz],[xR-xL,.06,zBack-zFront]);
 // The offshore face is the removable yard-service hatch face. Real steel
 // is split around each access panel; gasket overlaps the through seam.
 const hatchX=-2.52,hw=.94,hh=.94,hatchYs=[-2.83,1.63],zWall=8.45,px0=xL+.03,px1=xR;
 let xs=[px0,hatchX-hw/2,hatchX+hw/2,px1],ys2=[yL,...hatchYs.flatMap(y=>[y-hh/2,y+hh/2]),yH];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys2.length-1;j++){const isHatch=i===1&&(j===1||j===3);if(!isHatch)plate('fixed offshore opaque structural plate',[(xs[i]+xs[i+1])/2,(ys2[j]+ys2[j+1])/2,zWall],[xs[i+1]-xs[i],ys2[j+1]-ys2[j],.06]);}
 const serviceHatches=[];
 function bolt(x,y,z){let o=new T.Mesh(new T.CylinderGeometry(.012,.012,.017,6),fastener);o.rotation.x=Math.PI/2;o.position.set(x,y,z);o.name='sealed captive stainless fastener';o.castShadow=o.receiveShadow=true;housing.add(o);}
 for(let y of hatchYs){
  let h=plate('actual removable offshore service hatch plate',[hatchX,y,zWall],[hw-.006,hh-.006,.06]);serviceHatches.push(h);
  for(let s of [-1,1]){
   plate('physical compressed vertical hatch seal',[hatchX+s*hw/2,y,8.486],[.022,hh+.018,.018],joint);
   plate('physical compressed horizontal hatch seal',[hatchX,y+s*hh/2,8.486],[hw+.018,.022,.018],joint);
   for(let d of [-1,1])bolt(hatchX+s*(hw/2-.06),y+d*(hh/2-.06),8.482);
   // Real structural hat-section reinforcement welded outside the skin.
   plate('offshore hatch supporting flat-bar stiffener',[hatchX+s*(hw/2+.11),y,8.49],[.045,hh+.19,.035],supportMat);
  }
 }
 // Corner closing bars and symmetric transverse welded stiffeners. No
 // route-dependent color, exposed original marker, or glowing decoration.
 for(let x of [xL+.035,xR-.034])plate('offshore welded corner seam',[x,cY,8.486],[.055,yH-yL,.022],joint);
 for(let y of [-2.45,-.60,1.25])plate('welded transverse casing stiffener',[cx,y,8.49],[xR-xL-.08,.045,.027],supportMat);
 // Fixed front and right plates preserve the source/output datum geometry.
 function panelX(name,x,ya,yb,za,zb){if(yb>ya&&zb>za)plate(name,[x,(ya+yb)/2,(za+zb)/2],[.055,yb-ya,zb-za]);}
 const openY=[[-2.30,-2.00],[1.045,1.345]],ys=[yL,openY[0][0],openY[0][1],openY[1][0],openY[1][1],yH];for(let i=0;i<ys.length-1;i++){let hole=i===1||i===3;panelX('actual fixed side outlet casing',-1.07,ys[i],ys[i+1],hole?7.32:6.95,zBack);if(hole)panelX('outlet short forward lip',-1.07,ys[i],ys[i+1],6.95,7.00);}
 const cy=[P.lower.y,P.upper.y],frontOpenings=[
  ...cy.map(y=>({x0:-2.61,x1:-2.19,y0:y-.16,y1:y+.16})),
  ...['upper','lower'].map(face=>({x0:E[face].x-.215,x1:E[face].x+.215,y0:E[face].y-.13,y1:E[face].y+.13}))
 ];
 const fx=[-3.94,...frontOpenings.flatMap(q=>[q.x0,q.x1]),-1.0975].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-6),fy=[yL,...frontOpenings.flatMap(q=>[q.y0,q.y1]),yH].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-6);
 for(let i=0;i<fx.length-1;i++)for(let j=0;j<fy.length-1;j++){const x=(fx[i]+fx[i+1])/2,y=(fy[j]+fy[j+1])/2;if(!frontOpenings.some(o=>x>o.x0&&x<o.x1&&y>o.y0&&y<o.y1))plate('actual opaque throat casing',[x,y,7.12],[fx[i+1]-fx[i],fy[j+1]-fy[j],.055]);}
 for(let y of cy){
  for(let x of [-2.62,-2.18])plate('matte baffled source throat side',[x,y,7.04],[.04,.34,.26],seal);
  for(let dy of [-.18,.18])plate('matte source throat cap',[-2.4,y+dy,7.04],[.46,.04,.26],seal);
  // The existing .33x.25m shutter had a wider throat than its leaf.
  // An overlapping physical seat frame retains a 0.30 x 0.22 metre clear
  // aperture, sufficient for the real 0.128x0.135m marker/tongue.
  for(let s of [-1,1]){
   plate('actual source shutter side seat',[-2.4+s*.181,y,6.900],[.062,.34,.032],seal);
   plate('actual source shutter cap seat',[-2.4,y+s*.145,6.900],[.36,.070,.032],seal);
  }
 }
 // Two independent identical outlet shutters physically slide on the outer
 // side of the right wall, neutral and linked only to same-face openness.
 const outputPrivacy={};for(const face of ['upper','lower']){const y=face==='upper'?1.195:-2.15,leaf=plate('identical neutral actual outlet shutter '+face,[-1.029,y,7.16],[.026,.34,.36],seal);
  const e=E[face],frontLeaf=plate('actual identical front outlet closure '+face,[e.x,e.y,6.874],[.47,.30,.026],seal);
   outputPrivacy[face]={leaf,y,frontLeaf,frontY:e.y};
   // 0.43x0.26m slot remains true clearance, with physical outer shutter
   // and guides clearing rotation of both output tongues.
   for(let dx of [-.249,.249])plate('front output closure welded vertical track',[e.x+dx,e.y+.19*sg[face],6.98],[.025,.69,.24],supportMat);for(let z of [6.969,7.351])plate('actual outlet shutter welded exterior guide',[-1.028,y+.19*sg[face],z],[.035,.69,.020],supportMat);
 }
 // Four paired welded cantilever brackets land on the *actual* ship skin.
 // They live below the deck lips, outside the legitimate standing surface.
 const mounts=[],hullSkin=root.getObjectByName('hull.curved_plates_1');
 root.updateWorldMatrix(true,true);
 function hullHit(x,y){if(!hullSkin)return null;const r=new T.Raycaster(root.localToWorld(V(x,y,9.5)),V(0,0,-1).transformDirection(root.matrixWorld),0,7),hits=r.intersectObject(hullSkin,false);return hits[0]?root.worldToLocal(hits[0].point.clone()):null;}
 function weldPoint(x,y){const h=hullHit(x,y);if(!h)return null;plate('actual hull welded bracket foot',[x,y,h.z+.008],[.19,.18,.035],supportMat);return h;}
 function beamBetween(name,A,B,w,h){const d=B.clone().sub(A);let o=new T.Mesh(new T.BoxGeometry(w,h,d.length()),supportMat);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());o.name=name;o.castShadow=o.receiveShadow=true;housing.add(o);return o;}
 for(let x of [-3.73,-1.39])for(let s of [-1,1]){const y=-.60+s*1.53,foot=weldPoint(x,y),braceFoot=weldPoint(x,y-s*.32);
  if(!foot||!braceFoot)throw Error('service enclosure support has no actual hull skin '+x+' '+y);
  const end=V(x,y,7.09);
  beamBetween('actual cantilever casing support girder',foot.clone().add(V(0,0,.019)),end,.115,.11);
  beamBetween('actual triangulated casing support brace',braceFoot.clone().add(V(0,0,.019)),end,.075,.075);
  plate('actual casing bracket seat plate',[x,y,7.098],[.20,.19,.036],supportMat);
  mounts.push({x,y,foot:foot.toArray(),braceFoot:braceFoot.toArray(),end:end.toArray(),hullUUID:hullSkin.uuid});
 }
 // Real opaque source slit shutters, one per physical window. The marker
 // remains the same physical object, never hidden by changing marker.visible.
 const sourceSeals={};for(let face of ['upper','lower']){let c=P[face],s=new T.Group();s.name='actual neutral source port shield '+face;g.add(s);s.position.set(c.x,c.y,c.z-.10);let blade=new T.Mesh(new T.BoxGeometry(.33,.25,.027),seal);blade.name='actual opaque source rail inspection shutter';s.add(blade);for(let x of [-.18,.18]){let r=new T.Mesh(new T.BoxGeometry(.025,.64,.038),iron);r.name='actual source shutter guide';r.position.set(x,sg[face]*.15,0);s.add(r);}sourceSeals[face]={s,blade};}
 function setSourceOpen(face,value){let q=Math.max(0,Math.min(1,+value||0));sourceSeals[face].blade.position.y=sg[face]*.31*q;sourceSeals[face].s.updateWorldMatrix(true,true);outputPrivacy[face].leaf.position.y=outputPrivacy[face].y+sg[face]*.36*q;outputPrivacy[face].leaf.updateWorldMatrix(true,false);outputPrivacy[face].frontLeaf.position.y=outputPrivacy[face].frontY+sg[face]*.34*q;outputPrivacy[face].frontLeaf.updateWorldMatrix(true,false);return q;}
 function closeSources(){setSourceOpen('upper',0);setSourceOpen('lower',0);}
const state={source:{original:'upper',mirror:'lower'},route:{upper:'upper',lower:'lower'},moving:false};
 function seat(id,input,output){let c=carriers[id];c.group.position.copy(P[input]);c.group.rotation.set(0,ang*signs[output],0);}
 function seatOut(out,input){let c=outputs[out];c.group.position.copy(E[out]);c.group.rotation.set(0,-ang*signs[input],0);}
 function setDockPermutation(originalInput,originalOutput){if(state.moving)throw Error('physical rail is still moving');if(!P[originalInput]||!E[originalOutput])throw Error('actual input/output frame required');if(originalInput!==state.source.original)throw Error('source cabin changed: explicit physical exchange required');let mi=originalInput==='upper'?'lower':'upper',mo=originalOutput==='upper'?'lower':'upper';state.route={[originalInput]:originalOutput,[mi]:mo};seat('original',originalInput,originalOutput);seat('mirror',mi,mo);seatOut(originalOutput,originalInput);seatOut(mo,mi);root.updateMatrixWorld(true);return state;}
 // Physical exchange path through two distinct vertical guide lanes. The
 // exact track circuit is moved with the same original/mirror mesh; no clone.
 function exchangePlan(){let a=state.source.original,b=state.source.mirror,rows=[],r=(id,A,B,dt)=>rows.push({id,A,B,dt});let A=P[a],B=P[b],ag=V(-2.78,A.y,7.52),bg=V(-3.57,B.y,7.92),ag2=V(ag.x,B.y,ag.z),bg2=V(bg.x,A.y,bg.z);// Pass the actual opaque throat square-on before lateral exchange. The
  // original diagonal entered the steel side jamb with the real marker.
  const aIn=V(A.x,A.y,7.31),bIn=V(B.x,B.y,7.31);
  r('mirror',B,bIn,.36);r('mirror',bIn,bg,.84);r('original',A,aIn,.32);r('original',aIn,ag,.53);r('original',ag,ag2,3.0);r('mirror',bg,bg2,3.0);r('original',ag2,bIn,.53);r('original',bIn,B,.32);r('mirror',bg2,aIn,.84);r('mirror',aIn,A,.36);let total=rows.reduce((n,r)=>n+r.dt,0),resetDuration=.20,startAngles={original:carriers.original.group.rotation.y,mirror:carriers.mirror.group.rotation.y};for(let r of rows)r.dt*=((total-resetDuration)/total);return {rows,motionTotal:total,total:total+.45,a,b,resetDuration,startAngles};}
 function applyExchange(plan,t){state.moving=true;let poses={original:P[plan.a].clone(),mirror:P[plan.b].clone()},elapsed=plan.resetDuration;for(let r of plan.rows){if(t>=elapsed+r.dt)poses[r.id]=r.B.clone();else if(t>=elapsed){let u=(t-elapsed)/r.dt;poses[r.id]=r.A.clone().lerp(r.B,u*u*(3-2*u));break;}else break;elapsed+=r.dt;}for(let [id,v] of Object.entries(poses)){let c=carriers[id];c.group.position.copy(v);let dest=id==='original'?plan.b:plan.a,settle=Math.max(0,Math.min(1,(t-plan.motionTotal)/.45));let reset=Math.max(0,Math.min(1,t/plan.resetDuration));reset=reset*reset*(3-2*reset);c.group.rotation.y=plan.startAngles[id]*(1-reset)+ang*signs[state.route[dest]||dest]*settle*settle*(3-2*settle);}root.updateMatrixWorld(true);if(t>=plan.total){state.source={original:plan.b,mirror:plan.a};state.moving=false;return setDockPermutation(plan.b,state.route[plan.b]||plan.b);}return state;}
 function switchPlan(originalOutput){if(state.moving)throw Error('physical rail already moving');if(!E[originalOutput])throw Error('physical output required');let a=state.source.original,b=state.source.mirror,mo=originalOutput==='upper'?'lower':'upper';return{a,b,originalOutput,mo,old:{...state.route},duration:.65};}
function applySwitch(p,t){let q=Math.max(0,Math.min(1,t/p.duration));q=q*q*(3-2*q);state.moving=q<1;for(let [id,f,output] of [['original',p.a,p.originalOutput],['mirror',p.b,p.mo]])carriers[id].group.rotation.y=ang*(signs[p.old[f]]*(1-q)+signs[output]*q);for(let [o,input] of [[p.originalOutput,p.a],[p.mo,p.b]]){let oldInput=Object.keys(p.old).find(k=>p.old[k]===o);outputs[o].group.rotation.y=-ang*(signs[oldInput]*(1-q)+signs[input]*q);}root.updateMatrixWorld(true);if(q===1){state.moving=false;return setDockPermutation(p.a,p.originalOutput);}return state;}
function contacts(){let result=[];for(let [id,input] of Object.entries(state.source)){let out=state.route[input],b=branch[input+'|'+out],c=carriers[id],o=outputs[out];result.push({id,input,out,startGap:root.worldToLocal(c.tip.getWorldPosition(V())).distanceTo(b.points[0]),endGap:root.worldToLocal(o.tip.getWorldPosition(V())).distanceTo(b.points.at(-1)),sourceUUID:c.marker.uuid});}return result;}
 setDockPermutation('upper','upper');return{group:g,housing,serviceHatches,mounts,outputPrivacy,carriers,outputs,branch,state,sourcePorts:P,outputPorts:E,sourceEnd,outEnd,setDockPermutation,exchangePlan,applyExchange,switchPlan,applySwitch,contacts,sourceSeals,setSourceOpen,closeSources};}
G.EP07V61RailCoupling={build};if(typeof module==='object'&&module.exports)module.exports=G.EP07V61RailCoupling;})(typeof window!=='undefined'?window:globalThis);

/* Independent real local berth adapter. Do not call until actual docking and
 * real beam target identified. Source track marker never reparented here. */
(function(G){'use strict';function connect(T,{root,port,target}){root.updateWorldMatrix(true,true);target.updateWorldMatrix(true,false);const V=(...p)=>new T.Vector3(...p),a=port.clone(),b=root.worldToLocal(target.getWorldPosition(V())),g=new T.Group();g.name='A22.03 actual berth steel L coupling to physical last beam';root.add(g);const mat=new T.MeshStandardMaterial({name:'actual marine steel coupling',color:0x687778,roughness:.61,metalness:.68});
 const mid=V(a.x,b.y,b.z),dir=b.clone().sub(mid),ray=new T.Raycaster(root.localToWorld(mid.clone()),dir.clone().transformDirection(root.matrixWorld).normalize(),.001,dir.length()+.001);let candidates=[];target.parent.traverseVisible(o=>{if(o.isMesh&&o.name==='last_beam_gusset')candidates.push(o);});const hit=ray.intersectObjects(candidates,false)[0];if(!hit)throw Error('real outer last-beam gusset contact absent');const end=root.worldToLocal(hit.point.clone());if(end.distanceTo(mid)<.012)throw Error('actual adapter gap too short');const points=[a,mid,end],parts=[];for(let i=0;i<2;i++){let A=points[i],B=points[i+1],D=B.clone().sub(A),mesh=new T.Mesh(new T.BoxGeometry(.05,.05,D.length()),mat);mesh.name='actual last-beam short steel coupling segment';mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(V(0,0,1),D.normalize());g.add(mesh);mesh.castShadow=mesh.receiveShadow=true;parts.push(mesh);}
 let elbow=new T.Mesh(new T.SphereGeometry(.047,12,8),mat);elbow.name='actual installed coupling elbow';elbow.position.copy(mid);g.add(elbow);root.updateMatrixWorld(true);return{group:g,points,parts,source:port,target,physicalContact:{mesh:hit.object,point:end},disconnect(){g.removeFromParent();}};}
G.EP07V61DockLink={connect};if(typeof module==='object'&&module.exports)module.exports=G.EP07V61DockLink;})(typeof window!=='undefined'?window:globalThis);

/* V19 same physical ship, one canonical original/mirror source pair.
 * Loaded by central_transfer before any station constructor; no main patch. */
(function(G){'use strict';function create(T,ship,rooms){const root=ship.group,S=new Map();const mechanicallyCertified=false;let rail=null,original=null,mirror=null,oldDetached=[],active=null,last=null,transition=null,proof=null,ready=false,sourceOpen=0,visualReady=false,link=null;
 G.EP07V61RoomCollision.install(T,ship,rooms);
 function register(id,m){if(S.has(id)&&S.get(id)!==m)throw Error('duplicate station instance');S.set(id,m);let R=m.routePhysicalMarkers;if(!R)return;R.shipHeadOwned=true;if(!rail){rail=G.EP07V61RailCoupling.build(T,{ship,station:m});original=rail.carriers.original.marker;mirror=rail.carriers.mirror.marker;rail.closeSources();}else{for(let o of [R.original,R.mirror])if(o!==original&&o!==mirror){o.removeFromParent();oldDetached.push(o);}}R.canonicalSource={original,mirror,host:true};}
 // Infer only from actual as-built physical station feature ancestors. The
 // source/correct answer table and state.route are intentionally never read.
 function actualLayer(m,o){if(!o?.isObject3D)return null;for(let p=o;p;p=p.parent){if(p===m.upper?.moving||p===m.upper?.bank)return'upper';if(p===m.lower?.moving||p===m.lower?.bank)return'lower';}return null;}
 function physicalPort(id){let m=S.get(id);if(!m)return null;let a=null,k='';if(id===2){a=m.anchors.v61WetRail?.railContactAnchors?.at(-1);k='actual upper wet rail';}if(id===3){a=m.stage3Ice?.throat;k='actual drain terminal';}if(id===5){a=m.anchors.v61RedRail?.handContact;k='actual red rail grip';}if(id===6){a=m.anchors.lastBeam;k='actual lower flange';}if(id===4){let t=m.anchors.routeTongue,p=m.anchors.routePin;if(!t||!p)return null;let y=t.position.y;let layer=Math.abs(y-.86)<.004?'upper':Math.abs(y+2.06)<.004?'lower':null;if(layer&&Math.abs(p.position.x+.22)<.004)return{layer,anchor:t,proofKey:'actual geared dispatch pin seated',complete:false};return null;}if(!a)return null;let layer=actualLayer(m,a);return layer?{layer,anchor:a,proofKey:k,complete:false}:null;}
 function originalInput(s){let v=G.ep07?.game?.senderWindowLayer?.('original',s.station,s.visit);return v==='upper'||v==='lower'?v:null;}
 function startTransition(kind,plan){transition={kind,plan,elapsed:0};ready=false;visualReady=false;}
 function observe(id,s){if(!S.has(id)||!rail)return;if(s.variant!=='v3'){rail.closeSources();rail.group.visible=false;active=null;ready=false;return;}rail.group.visible=true;let t=Number(s.elapsed);if(!Number.isFinite(t))return;let dt=last==null?0:Math.max(0,Math.min(.10,t-last));if(last!==null&&(t<last-.01||t-last>2))dt=0;last=t;active={...s,id};let wanted=originalInput(s),port=physicalPort(id);proof=port?{layer:port.layer,key:port.proofKey,complete:false}:null;
 // No later correct answer can create a fake physical receipt. All current
 // station evidence chains are still unverified, so formal stays denied.
 ready=false;visualReady=false;if(!mechanicallyCertified){sourceOpen=0;rail.closeSources();return;}if(!wanted){sourceOpen=0;rail.closeSources();return;}
 if(transition){sourceOpen=Math.max(0,sourceOpen-dt*3);for(let f of ['upper','lower'])rail.setSourceOpen(f,sourceOpen);if(sourceOpen>.002)return;transition.elapsed+=dt;let q=transition;if(q.kind==='source')rail.applyExchange(q.plan,Math.min(q.plan.total,q.elapsed));else rail.applySwitch(q.plan,Math.min(q.plan.duration,q.elapsed));if(q.elapsed>=(q.kind==='source'?q.plan.total:q.plan.duration))transition=null;return;}
 if(wanted!==rail.state.source.original){sourceOpen=Math.max(0,sourceOpen-dt*3);for(let f of ['upper','lower'])rail.setSourceOpen(f,sourceOpen);if(!s.docked)startTransition('source',rail.exchangePlan());return;}
 if(port&&rail.state.route[wanted]!==port.layer){startTransition('switch',rail.switchPlan(port.layer));return;}visualReady=!!s.docked&&s.progress>.965&&!!port&&G.ep07?.sessionKind?.()==='director';sourceOpen=Math.max(0,Math.min(1,sourceOpen+(visualReady?1:-1)*dt*3));for(let f of ['upper','lower'])rail.setSourceOpen(f,sourceOpen);
 }
 function roomPolicy(face){return {communicationOpen:false,observationOpen:visualReady,observationProgress:sourceOpen};}
 function formalReady(){return false;}
 function status(){return{ready,mechanicallyCertified,visualReady,sourceOpen,active,proof,transition:transition?{kind:transition.kind,elapsed:transition.elapsed}:null,source:rail?{original:original.uuid,mirror:mirror.uuid,parents:[original.parent.uuid,mirror.parent.uuid],state:{...rail.state}}:null,detached:oldDetached.map(o=>({uuid:o.uuid,parent:o.parent?.uuid??null})),markerCount:root.getObjectsByProperty('name','unique_physical_original_solid_round').length,roomCount:rooms.length};}
 return{register,observe,roomPolicy,formalReady,status,get rail(){return rail;},physicalPort};}
 G.EP07V61CanonicalHostFactory={create};})(typeof window!=='undefined'?window:globalThis);

(function(){'use strict';
/* EP07 V8 one fixed, hull-owned, dual-private-input transfer assembly.
 * All metres in ship.root docking datum; not a station child. No rule decisions.
 * Deck apertures are geometrically clipped, opaque guards prevent route leakage.
 */
window.EP07CentralTransfer={build(ctx,shipObj,darkboxes){
 const T=ctx.THREE||window.THREE,root=shipObj.group,group=new T.Group();group.name='ship.fixed_private_central_transfer';root.add(group);root.updateMatrixWorld(true);
 const V=(p)=>new T.Vector3(...p),metal=(c,r=.68,m=.5)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const dark=metal(0x343c40,.77,.26),frame=metal(0x717d80,.54,.65),track=metal(0x8d9188,.45,.72),bronze=metal(0x887353,.5,.68),seal=metal(0x242927,.94,.02),coat=metal(0x526167,.69,.09),brass=metal(0xc7ac68,.49,.73),clear=new T.MeshPhysicalMaterial({color:0xaac4ca,roughness:.18,metalness:0,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
 const shell=new T.Group(),guards=new T.Group(),internal=new T.Group(),moving=new T.Group();shell.name='fixed_structural_mounts';guards.name='opaque_privacy_service_panels';internal.name='director_only_transparent_guide';moving.name='director_only_independent_slides';group.add(shell,guards,internal,moving);
 function mesh(g,m,p,pos,q,name){let o=new T.Mesh(g,m);o.position.copy(pos||new T.Vector3());if(q)o.quaternion.copy(q);o.castShadow=!m.transparent;o.receiveShadow=true;o.name=name||'';p.add(o);return o;}
 function box(size,pos,m,p=group,q=null,name){return mesh(new T.BoxGeometry(...size),m,p,V(pos),q,name);}
 function rod(a,b,r,mat,p=group,name=''){let A=V(a),B=V(b),d=B.clone().sub(A);if(d.length()<1e-6)return null;return mesh(new T.CylinderGeometry(r,r,d.length(),12),mat,p,A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),name);}
 function ringBase(cx,y,cz,sz=.27){for(let sx of [-1,1]){box([.045,.035,sz],[cx+sx*(sz-.045)/2,y,cz],frame,shell);box([sz-.09,.035,.045],[cx,y,cz+sx*(sz-.045)/2],frame,shell);for(let sz0 of [-1,1]){let o=mesh(new T.CylinderGeometry(.012,.012,.018,8),track,shell,V([cx+sx*(sz/2-.024),y+.018,cz+sz0*(sz/2-.024)]));}}}
 // Geometrically subtract a rectangular access hole from each actual deck mesh.
 // Sutherland/Hodgman splitting in mesh-local coordinates preserves UV and normals.
 function punchDeck(mesh0,worldX,worldZ,rx,rz){const geom=mesh0.geometry,at=geom.attributes,idx=geom.index;mesh0.updateWorldMatrix(true,false);const inv=mesh0.matrixWorld.clone().invert(),centre=root.localToWorld(V([worldX,0,worldZ])).applyMatrix4(inv);let x0=centre.x-rx,x1=centre.x+rx,z0=centre.z-rz,z1=centre.z+rz;
   const output={p:[],n:[],uv:[]};let changed=0;
   function vertex(i){return{p:new T.Vector3().fromBufferAttribute(at.position,i),n:new T.Vector3().fromBufferAttribute(at.normal,i),uv:new T.Vector2().fromBufferAttribute(at.uv,i)}}
   function mix(a,b,t){return{p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),uv:a.uv.clone().lerp(b.uv,t)}}
   function split(poly,axis,lim,sign){let inside=[],outside=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],aa=(a.p[axis]-lim)*sign,bb=(b.p[axis]-lim)*sign,ia=aa>=-1e-8,ib=bb>=-1e-8;(ia?inside:outside).push(a);if(ia!==ib){let v=mix(a,b,aa/(aa-bb));inside.push(v);outside.push(v);}}return{inside,outside};}
   function emit(poly){for(let j=1;j<poly.length-1;j++)for(let v of [poly[0],poly[j],poly[j+1]]){output.p.push(...v.p.toArray());output.n.push(...v.n.toArray());output.uv.push(...v.uv.toArray())}}
   const count=idx?idx.count:at.position.count;
   for(let i=0;i<count;i+=3){let P=[vertex(idx?idx.getX(i):i),vertex(idx?idx.getX(i+1):i+1),vertex(idx?idx.getX(i+2):i+2)];let ax=P.map(v=>v.p.x),az=P.map(v=>v.p.z);if(Math.max(...ax)<x0||Math.min(...ax)>x1||Math.max(...az)<z0||Math.min(...az)>z1){emit(P);continue}let inside=P;for(let [axis,lim,sign] of [['x',x0,1],['x',x1,-1],['z',z0,1],['z',z1,-1]]){if(inside.length<3)break;let s=split(inside,axis,lim,sign);emit(s.outside);inside=s.inside;}if(inside.length>=3)changed++;}
   if(changed){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(output.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(output.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(output.uv,2));g.computeBoundingSphere();mesh0.geometry=g;geom.dispose();}return changed;
 }
function punchWall(T,mesh,datum,lo,hi){
 mesh.updateWorldMatrix(true,false);datum.updateWorldMatrix(true,false);let g=mesh.geometry,at=g.attributes,ix=g.index,mat=new T.Matrix4().multiplyMatrices(datum.matrixWorld.clone().invert(),mesh.matrixWorld),V=(...a)=>new T.Vector3(...a);
 if(!g.boundingBox)g.computeBoundingBox();let bb=g.boundingBox.clone().applyMatrix4(mat);if(!bb.intersectsBox(new T.Box3(V(...lo),V(...hi))))return 0;
 const read=i=>({p:V().fromBufferAttribute(at.position,i),n:V().fromBufferAttribute(at.normal,i),uv:at.uv?new T.Vector2().fromBufferAttribute(at.uv,i):new T.Vector2()});
 const mix=(a,b,t)=>({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),uv:a.uv.clone().lerp(b.uv,t)});
 function split(P,axis,lim,sg){let inside=[],outside=[];for(let i=0;i<P.length;i++){let a=P[i],b=P[(i+1)%P.length],av=(a.p.clone().applyMatrix4(mat).getComponent(axis)-lim)*sg,bv=(b.p.clone().applyMatrix4(mat).getComponent(axis)-lim)*sg,aa=av>=-1e-7,bb=bv>=-1e-7;(aa?inside:outside).push(a);if(aa!==bb){let t=mix(a,b,av/(av-bv));inside.push(t);outside.push(t);}}return [inside,outside];}
 let p=[],n=[],uv=[],removed=0;const emit=P=>{for(let i=1;i<P.length-1;i++)for(let a of [P[0],P[i],P[i+1]]){p.push(...a.p.toArray());n.push(...a.n.toArray());uv.push(...a.uv.toArray());}};
 for(let j=0;j<(ix?ix.count:at.position.count);j+=3){let P=[read(ix?ix.getX(j):j),read(ix?ix.getX(j+1):j+1),read(ix?ix.getX(j+2):j+2)];for(let a=0;a<3&&P.length>=3;a++)for(let k=0;k<2&&P.length>=3;k++){let [inside,outside]=split(P,a,k?hi[a]:lo[a],k?-1:1);if(outside.length>=3)emit(outside);P=inside;}if(P.length>=3)removed++;}
 if(removed){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeBoundingBox();geo.computeBoundingSphere();mesh.geometry=geo;}
 return removed;
}
 function localAnchor(a){return root.worldToLocal(a.getWorldPosition(new T.Vector3())).toArray()}
 const ins=darkboxes.map(d=>({start:localAnchor(d.anchors.keyUnder),slot:localAnchor(d.anchors.keySlot)}));
 const deckY=[shipObj.anchors.upperDeck[1],shipObj.anchors.lowerDeck[1]],outY=[2.32,-3.52],outZ=6.91,riseZ=[5.55,6.01];
 const centers=[[-.92,-.48,riseZ[0]],[-.92,-.74,riseZ[1]]],outputs=[[-.45,.45],[-.45,.45]].map((a,i)=>a.map(x=>[x,outY[i],outZ]));
 const wallApertures=[];
 for(let r=0;r<2;r++){const room=root.getObjectByName(r?'lower.handoff_room':'upper.handoff_room');const wall=[];room.traverse(o=>{if(o.isMesh&&o.geometry?.attributes?.normal)wall.push(o);});for(let [x,y,z] of outputs[r]){for(let o of wall){const n=punchWall(T,o,root,[x-.115,y-.115,6.55],[x+.115,y+.115,6.89]);if(n)wallApertures.push({face:r?'lower':'upper',mesh:o.uuid,x,y,triangles:n});}}}
 const routes={},segments=[],apertures=[],punchStats=[];
 for(let i=0;i<2;i++){
   let face=i===0?'upper':'lower',d=root.getObjectByName('deck.'+face+'.walk'),p=ins[i].start;
   if(!d)throw new Error('Missing actual ship deck: '+face);
   let holes=[[p[0],p[2]],[-.45,riseZ[0]],[.45,riseZ[1]]];
   for(let [x,z] of holes){let n=punchDeck(d,x,z,.11,.105);if(!n)throw new Error('No physical deck aperture at '+face+' '+x+','+z);punchStats.push({face,x,z,triangles:n});ringBase(x,deckY[i],z,.255);apertures.push({face,x,z,y:deckY[i],width:.22,depth:.21});}
 }
 // Rectangular ducts made as genuine four-wall hollow steel sleeves along each
 // straight component. Rounded elbows share the same path and physical contact.
 // Privacy cover is removed only by explicit director inspection, never player mode.
 function rounded(points,r=.10){const cv=new T.CurvePath();for(let i=0;i<points.length-1;i++){let a=V(points[i]),b=V(points[i+1]);let p=a.clone(),q=b.clone();if(i>0)p.add(b.clone().sub(a).normalize().multiplyScalar(Math.min(r,a.distanceTo(b)*.25)));if(i<points.length-2)q.add(a.clone().sub(b).normalize().multiplyScalar(Math.min(r,a.distanceTo(b)*.25)));if(i>0){let prev=cv.curves.at(-1).getPoint(1);cv.add(new T.QuadraticBezierCurve3(prev,a,p));}cv.add(new T.LineCurve3(p,q));}return cv;}
 function straightGuide(a,b,width=.20){let A=V(a),B=V(b),mid=A.clone().add(B).multiplyScalar(.5),len=A.distanceTo(B);if(len<.001)return;let q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize()),v=(p)=>mid.clone().add(V(p).applyQuaternion(q)).toArray();
   // side plates, real open central channel; never a solid filled beam.
   for(let s of [-1,1]){box([.019,len,.18],v([s*(width-.019)/2,0,0]),frame,shell,q);box([width-.038,len,.016],v([0,0,s*.082]),s<0?seal:coat,s<0?shell:guards,q);}
   // Guide rods with positive wall separation. The carriage is narrower than both guides.
   for(let s of [-1,1]){let C=A.clone().add(V([s*.066,0,0]).applyQuaternion(q)),D=B.clone().add(V([s*.066,0,0]).applyQuaternion(q));rod(C.toArray(),D.toArray(),.009,track,internal,'actual linear carriage guide rail');}
 }
 const seen=new Set(),nodes=new Map();const idOf=p=>p.map(v=>v.toFixed(3)).join(',');function addSegment(a,b){if(V(a).distanceTo(V(b))<.001)return;const code=[a,b].map(idOf).sort().join('|');if(seen.has(code))return;seen.add(code);segments.push({a,b});for(let [u,v] of [[a,b],[b,a]]){let k=idOf(u),n=nodes.get(k)||{p:u,dirs:[],r:.16};n.dirs.push(V(v).sub(V(u)).normalize());n.r=Math.min(n.r,V(u).distanceTo(V(v))*.45);nodes.set(k,n);}}
 function buildJunctions(){
   // Sleeve straight sections stop before real open junction chambers. No overlapped
   // solid elbow walls bisect the key path as with ordinary overlapping cuboids.
   for(let {a,b} of segments){let A=V(a),B=V(b),d=B.clone().sub(A).normalize(),na=nodes.get(idOf(a)),nb=nodes.get(idOf(b));let aa=A.addScaledVector(d,na.dirs.length>1?na.r:0),bb=B.addScaledVector(d,-(nb.dirs.length>1?nb.r:0));if(aa.distanceTo(bb)>.008)straightGuide(aa.toArray(),bb.toArray());}
   for(let n of nodes.values())if(n.dirs.length>1){let p=V(n.p),r=n.r;for(let axis=0;axis<3;axis++)for(let sg of [-1,1]){let norm=new T.Vector3();norm.setComponent(axis,sg);if(n.dirs.some(d=>d.dot(norm)>.90))continue;let pos=p.clone().addScaledVector(norm,r),size=[2*r+.012,2*r+.012,2*r+.012];size[axis]=.018;
   // Small blind-side chamber enlargement at the real lower two-axis elbow.
   // Existing adjacent sealing plates extend with the widened chamber; no
   // wall is removed, and both active aperture mouths keep their old datum.
   const lowerElbow=Math.abs(p.x-ins[1].start[0])<1e-5&&Math.abs(p.y+2.06)<1e-5&&Math.abs(p.z-riseZ[1])<1e-5;
   if(lowerElbow){const widening=.072;if(axis===0&&sg<0)pos.x-=widening;else if(axis!==0){pos.x-=widening*.5;size[0]+=widening;}}
   box(size,pos.toArray(),axis===2&&sg===1?coat:frame,axis===2&&sg===1?guards:shell,null,'hollow_transfer_junction_wall');}}
 }
 function anchor(name,p){let a=new T.Object3D();a.name=name;a.position.copy(V(p));group.add(a);return a;}
 const anchors={intakeUpper:anchor('ship.transfer.original_intake',ins[0].start),intakeLower:anchor('ship.transfer.mirror_intake',ins[1].start),centre:anchor('ship.transfer.shared_central_housing',[-.92,-.61,5.70]),coupler:anchor('ship.transfer.dock_coupler',[-.92,-.58,6.57])};
 // Shared fixed steel housing; two private parallel internal guide cells with no exposed route indicator.
 box([.54,.07,.60],[-.92,-.91,5.70],dark,shell);box([.54,.07,.60],[-.92,-.31,5.70],dark,shell);
 for(let x of [-1.16,-.68])for(let y of [-.86,-.36])rod([x,y,5.41],[x,y,5.99],.024,frame,shell);
 // brackets fasten to underside/deck plating via real long uprights, no floating box.
 for(let x of [-1.19,-.65])for(let z of [5.43,5.97]){rod([x,-.28,z],[x,1.25,z],.035,dark,shell);box([.16,.03,.14],[x,1.237,z],frame,shell);
  // Lower aft pair must stay inside the solid central case base but clear the
  // real mirror-side carriage lane at z=6.01. Shift bearing feet and posts,
  // preserving both original load paths instead of deleting the supports.
  const lowerZ=z===5.97?5.74:z;rod([x,-.94,lowerZ],[x,-2.45,lowerZ],.035,dark,shell,'fixed lower structural service post');box([.16,.03,.14],[x,-2.437,lowerZ],frame,shell,null,'fixed lower structural service foot');}
 // Shared hatch cover and divider between mirrored cells. The hatch itself is not a new puzzle input.
 box([.56,.62,.04],[-.92,-.61,5.37],coat,shell);box([.56,.62,.04],[-.92,-.61,6.19],coat,guards);box([.49,.032,.54],[-.92,-.61,5.70],dark,shell);
 // Coupled docking feature inside original shell, solid mount, no additional independently moving station carrier.
 // Actual shaft is short and ends inside the hull; exterior docking sleeve is supplied by station owner.
 rod([-.92,-.58,6.00],[-.92,-.58,6.57],.055,frame,shell,'fixed_dock_coupler');
 rod([-.92,-.58,6.00],[-.92,-.58,6.57],.028,bronze,internal);
 // Two independently powered drives, bolted into the one shared hull machine case.
 // Housings/shafts/cables remain inboard (z<=5.39), away from both guide lanes.
 const driveCoat=metal(0x435052,.72,.23),machined=metal(0x8c9291,.42,.78),jointSeal=metal(0x262f31,.84,.12);driveCoat.name='EP07 service motor cast paint';machined.name='EP07 service bearing machined steel';
 function axisCylinder(r,h,x,y,z,m,name){let q=mesh(new T.CylinderGeometry(r,r,h,28),m,shell,V([x,y,z]),new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2),name);return q;}
 for(let [x,y] of [[-1.07,-.465],[-.77,-.755]]){
  axisCylinder(.088,.055,x,y,5.338,machined,'sealed gearbox mount flange');axisCylinder(.061,.19,x,y,5.225,driveCoat,'two private carriage electric drives');axisCylinder(.052,.045,x,y,5.104,driveCoat,'motor rear bearing cover');axisCylinder(.024,.050,x,y,5.075,machined,'shaft gland');
  for(let j=0;j<5;j++)axisCylinder(.069,.009,x,y,5.155+j*.034,machined,'functional cooling rib');
  for(let i=0;i<4;i++){let a=Math.PI/4+i*Math.PI/2;axisCylinder(.011,.013,x+.067*Math.cos(a),y+.067*Math.sin(a),5.302,frame,'gearbox flange hex fastener');}
  box([.08,.052,.10],[x,y+.085,5.20],driveCoat,shell,null,'motor sealed terminal box');
  rod([x,y+.107,5.20],[x,y+.16,5.20],.009,seal,shell,'motor cable strain relief');rod([x,y+.16,5.20],[-1.26,y+.16,5.20],.008,jointSeal,shell);
 }
 // Existing under-deck upright supports also carry real electrical conduit/maintenance clips.
 rod([-1.26,-.595,5.20],[-1.26,1.23,5.20],.008,jointSeal,shell,'maintenance power conduit');
 for(let y of [-.35,.05,.48,.93]){box([.038,.035,.045],[-1.26,y,5.214],frame,shell);rod([-1.26,y,5.214],[-1.19,y,5.43],.008,frame,shell);}
 // Real removable hatch face, flush captive bolts around the sealed panel.
 for(let x of [-1.15,-.69])for(let y of [-.84,-.38]){axisCylinder(.012,.009,x,y,5.348,frame,'removable hatch captive fastener');}
 // Input channels: one per isolated candidate deck, from exact under-slot exit vertically through its actual aperture.
 // They share one housing, but two concealed lanes maintain independent side interactions.
 for(let side=0;side<2;side++){
   const p=ins[side].start,cy=centers[side][1],core=centers[side],fy=side?-2.06:.84;const fork=[p[0],fy,p[2]];
   for(let route=0;route<2;route++){
     const out=outputs[route][side],x=out[0],y=out[1],straight=side===route;
     // Same gravity face travels in its own underdeck service plane (never crosses water).
     // Crossing branch traverses real common neutral box exactly once.
     const points=straight?[p,fork,[p[0],fy,riseZ[side]],[x,fy,riseZ[side]],[x,y,riseZ[side]],out]:[p,fork,[p[0],cy,p[2]],[p[0],cy,core[2]],core,[x,cy,core[2]],[x,y,riseZ[side]],out];
     for(let i=0;i<points.length-1;i++)addSegment(points[i],points[i+1]);
     const id=(side?'mirror':'original')+':'+(route?'down':'up');routes[id]={points,curve:rounded(points),side,route,fork,straight};
     anchors[id.replace(':','_')]=anchor('ship.transfer.outlet.'+id,out);
   }
 }
 buildJunctions();
 // Receiver mouths are identical and permanent. Orientation and shape match the
 // station side; no active light or route-dependent opening on the recipient side.
 const outputLeaves=[];for(let r=0;r<2;r++)for(let s=0;s<2;s++){
   let [x,y,z]=outputs[r][s];for(let sg of [-1,1]){box([.035,.20,.12],[x+sg*.092,y,z-.035],frame,shell);box([.153,.025,.12],[x,y+sg*.088,z-.035],frame,shell);}let f=box([.153,.15,.024],[x,y,z+.045],seal,shell,null,'identical_privacy_flap');outputLeaves.push({f,x,sg:x<0?-1:1});
 }
 function setOutletPrivacyOpen(q){q=Math.max(0,Math.min(1,+q||0));for(let o of outputLeaves)o.f.position.x=o.x+o.sg*.19*q;group.updateWorldMatrix(true,true);return q;}
function carriage(side){let g=new T.Group();g.name='transparent_private_slide_'+side;moving.add(g);box([.116,.15,.035],[0,0,-.021],frame,g);for(let s of [-1,1])box([.012,.15,.09],[s*.052,0,0],clear,g);box([.116,.15,.009],[0,0,.045],clear,g);for(let y of [-.070,.070])box([.116,.012,.09],[0,y,0],frame,g);
   let k=new T.Group();g.add(k);k.name='transfer_key_graphic_fallback_for_isolated_QA';let tor=mesh(new T.TorusGeometry(.018,.004,8,20),brass,k,V([0,.05,.02]));box([.010,.093,.006],[0,-.007,.02],brass,k);for(let y of [-.04,-.057])box([.025,.011,.006],[.011,y,.02],brass,k);g.visible=false;return g;}
 const carriers=[carriage('original'),carriage('mirror')];
 // Actual authored cut key body and face inscription, from source hero assets.
 // Only the functional key blade and engraving enter a slot; hanging storage cord stays behind.
 const keyTemplates=Array.from({length:6},(_,i)=>root.getObjectByName('ship.key_'+(i+1))||null);
 function setPhysicalKey(g,n){n=Math.max(1,Math.min(6,Math.floor(Number(n)||1)));if(g.userData.keyIndex===n)return;let src=keyTemplates[n-1];if(!src)return;let h=g.getObjectByName('transfer_key_graphic_fallback_for_isolated_QA')||g.getObjectByName('actual_transit_key');if(!h)return;h.clear();h.name='actual_transit_key';h.position.set(0,.029,.021);for(let o of src.children)if(o.isMesh&&o.name.startsWith('Key.')){let q=o.clone(false);q.visible=true;h.add(q);}g.userData.keyIndex=n;}
 
 function normalSide(side){return side==='mirror'||side===1?1:0}
 const serviceLights=new T.Group();serviceLights.name='director_service_light_housing';internal.add(serviceLights);const lens=new T.MeshStandardMaterial({color:0xfff1db,emissive:0xffe6cf,emissiveIntensity:1.6,roughness:.7});for(let x of [-2.9,-.35]){box([.30,.095,.16],[x,1.09,5.0],frame,serviceLights);box([.24,.032,.12],[x,1.028,5.0],lens,serviceLights);let light=new T.PointLight(0xffe6cf,27,4.5,2);light.position.set(x,.94,5.0);serviceLights.add(light);}
 let inspect=false;function setInspection(on){inspect=!!on;guards.visible=!inspect;internal.visible=inspect;moving.visible=inspect;serviceLights.visible=inspect;for(let l of serviceLights.children)if(l.isLight)l.intensity=inspect?27:0;return inspect;}
 function update(s={}){setInspection(s.inspection===true&&!s.playerActive);for(let g of carriers)g.visible=false;if(!inspect||!s.docked)return false;const arr=Array.isArray(s.transfers)?s.transfers:[s];for(let a of arr){let side=normalSide(a.side),route=a.route==='up'||a.route==='upper'?'up':a.route==='down'||a.route==='lower'?'down':null,p=Math.max(0,Math.min(1,Number(a.progress)||0));if(!route||p<=0||p>=1)continue;let r=routes[(side?'mirror':'original')+':'+route],g=carriers[side],pos=r.curve.getPointAt(p),tan=r.curve.getTangentAt(p).normalize();setPhysicalKey(g,a.station??s.station??1);g.position.copy(pos);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tan);g.visible=true;}return true;}
 // Tight actual static guards extend through the aperture, never treat a hole as walkable.
 const oldObs=shipObj.getWalkObstacles.bind(shipObj),bounds=apertures.map((a,i)=>({face:a.face==='upper'?'A':'B',id:'fixed_transfer_penetration_'+i,active:true,xMin:a.x-.13,xMax:a.x+.13,zMin:a.z-.13,zMax:a.z+.13,yMin:a.face==='upper'?a.y-.015:(i%3===0?ins[1].start[1]-.008:a.y-1.09),yMax:a.face==='upper'?(i%3===0?ins[0].start[1]+.008:a.y+1.09):a.y+.015}));
 shipObj.getWalkObstacles=()=>oldObs().concat(bounds);
 setInspection(false);window.EP07V61CanonicalHost=window.EP07V61CanonicalHostFactory.create(T,shipObj,darkboxes);return{group,anchors,update,setInspection,routes,segments,punchStats,apertures,carriers,inputs:ins,outputs,centres:centers,wallApertures,outputLeaves,setOutletPrivacyOpen};
}};
})();
