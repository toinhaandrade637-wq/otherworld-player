/* Actual unique source key visual/mechanical rehearsal only, not gameplay.
 * Same source key group and rope meshes; no clone or synthetic score. */
(function(G){'use strict';function create(T,{ship,transfer}){const root=ship.group||ship,V=(...p)=>new T.Vector3(...p),g=new T.Group();g.name='real same-key gimballed shuttle';transfer.group.add(g);const mat=new T.MeshStandardMaterial({name:'marine sliding carriage steel',color:0x6e7c7d,metalness:.68,roughness:.58});
 const bronze=new T.MeshStandardMaterial({name:'marine guide roller bronze',color:0x887353,metalness:.82,roughness:.4});
 const lining=new T.MeshStandardMaterial({name:'opposing oil-resistant jaw pads',color:0x242927,metalness:0,roughness:.83});
 const pin=new T.MeshStandardMaterial({name:'burnished shuttle spindle',color:0x8d9188,metalness:.88,roughness:.34});
 function box(name,p,d,parent=g,material=mat){let o=new T.Mesh(new T.BoxGeometry(...d),material);o.name=name;o.position.copy(V(...p));parent.add(o);return o;}
 for(let x of [-.062,.062])box('physical shuttle runner', [x,0,-.037],[.006,.105,.018]);for(let y of [-.050,.050])box('physical shuttle cross strap',[0,y,-.037],[.125,.006,.018]);
 const rollers=[];
 // The old wheels sat 3 mm clear of the runners. Offset brackets and
 // spindles keep both ends captive without widening the guide envelope.
 for(const x of [-.066,.066])for(const y of [-.044,.044]){
  box('roller fork cheek',[Math.sign(x)*.058,y,-.024],[.004,.009,.020]);
  const axle=new T.Mesh(new T.CylinderGeometry(.0022,.0022,.016,12),pin);
  axle.name='guide wheel spindle';axle.rotation.z=Math.PI/2;
  axle.position.set(Math.sign(x)*.064,y,-.017);g.add(axle);
  const wheel=new T.Mesh(new T.CylinderGeometry(.008,.008,.012,24),bronze);
  wheel.name='physical shuttle guide roller';wheel.rotation.order='ZYX';wheel.rotation.z=Math.PI/2;
  wheel.position.set(x,y,-.017);g.add(wheel);rollers.push(wheel);
 }
 const tip=new T.Group();tip.name='actual telescoping load yoke';g.add(tip);const swivel=new T.Group();swivel.name='actual key gimbal pivot';tip.add(swivel);let bearing=new T.Mesh(new T.CylinderGeometry(.012,.012,.026,16),mat);bearing.rotation.x=Math.PI/2;bearing.position.z=-.025;tip.add(bearing);
 // 120 mm marine outlet stroke. The original carrier remains supported in its
 // channel; a pair of actual keyed extension rods guides the jaw/gimbal.
 // Retracted sleeve stays within the carriage and no extra bridge is added.
 const extensions=[],stroke=.12,L=.058;box('bolted moving extension crossbeam',[0,0,-.027],[.076,.012,.016],tip);
 // Actual three-stage telescopic rods: 40mm per stage, 18mm mechanical
 // overlap at maximum extension, each sleeve has a real open bore.
 function hollow(r,inner){return new T.LatheGeometry([[inner,-L/2],[r,-L/2],[r,L/2],[inner,L/2],[inner,-L/2]].map(q=>new T.Vector2(...q)),16);}
 for(const x of [-.030,.030]){const sleeve=new T.Mesh(hollow(.010,.0078),mat),mid=new T.Mesh(hollow(.0074,.0057),mat),inner=new T.Mesh(hollow(.0053,.0041),mat),rod=new T.Mesh(new T.CylinderGeometry(.0037,.0037,L,16),mat);
  sleeve.name='actual outer telescoping load sleeve';mid.name='actual first nested extension guide sleeve';inner.name='actual second nested extension guide sleeve';rod.name='actual final telescoping load rod';
  for(const q of [sleeve,mid,inner,rod]){q.position.set(x,-L/2,-.027);g.add(q);}extensions.push({mid,inner,rod});}
 function extensionPose(d){const u=Math.min(.04,d),v=Math.min(.04,Math.max(0,d-u)),w=Math.max(0,d-u-v);tip.position.y=d;for(let {mid,inner,rod} of extensions){mid.position.y=-L/2+u;inner.position.y=-L/2+u+v;rod.position.y=-L/2+u+v+w;}g.updateWorldMatrix(true,true);}
 // Keyed jaws clamp the actual flat alloy stem; this is no longer a key
 // visually floating at a child transform. Bottom seat holds the tip first.
 box('native jaw backplate connected to actual bearing',[0,-.018,-.013],[.064,.052,.008],swivel);const jawParts=[];for(const sg of [-1,1]){const mount=new T.Group();mount.name='actual opposing keyed jaw '+sg;swivel.add(mount);mount.position.set(0,-.018,.022+sg*.017);
 const pad=box('native alloy jaw contact pad',[0,0,0],[.014,.014,.004],mount,lining);
 box('native jaw side support',[0,0,sg*.004],[.060,.009,.006],mount);
 jawParts.push({mount,pad,sg});}
 for(let x of [-.028,.028]){let o=new T.Mesh(new T.CylinderGeometry(.003,.003,.058,12),mat);o.name='actual keyed jaw guide pin';o.position.set(x,-.018,.015);o.rotation.x=Math.PI/2;swivel.add(o);}
 // The foot is welded to the backplate, clear of the extraction side.
 box('tip seat back strap',[0,-.055,-.013],[.018,.024,.006],swivel);
 box('tip seat load return',[0,-.068,0],[.018,.004,.032],swivel);
 box('native key tip seat',[0,-.068,.022],[.023,.005,.014],swivel);
 function jawsPose(f){for(let w of jawParts){const centre=w.sg<0?.01708:.02673;w.mount.position.z=(.022+w.sg*.017)*(1-f)+centre*f;}g.updateWorldMatrix(true,true);return f;}
 function jawContact(){if(!key)return null;key.updateWorldMatrix(true,true);const blade=key.getObjectByName('Key.unique_cut_alloy');if(!blade)return null;const R=new T.Raycaster();return jawParts.map(({pad,sg})=>{const origin=pad.localToWorld(V(0,0,-sg*.002)),d=V(0,0,-sg).transformDirection(pad.matrixWorld);R.set(origin,d);R.near=.000001;R.far=.025;const hit=R.intersectObject(blade,false)[0];return {side:sg,padUUID:pad.uuid,actualKeyUUID:key.uuid,gap:hit?.distance??null};});}
 const forkGates={};for(let face of ['original','mirror']){let r=transfer.routes[face+':'+(face==='original'?'up':'down')],p=V(...r.fork),sg=face==='original'?1:-1,bs=face==='original'?5.55:6.01;
  let straight=new T.Group(),cross=new T.Group();straight.name='physical same-face slide gate '+face;cross.name='physical across-face slide gate '+face;transfer.group.add(straight,cross);
  straight.position.set(p.x,p.y,p.z+Math.sign(bs-p.z)*.09);box('solid route gate leaf',[0,0,0],[.146,.128,.012],straight);
  cross.position.set(p.x,p.y-sg*.10,p.z);cross.rotation.x=Math.PI/2;box('solid cross-water gate leaf',[0,0,0],[.146,.128,.012],cross);forkGates[face]={straight,cross,baseX:p.x};}
 // Apply metric maps only to the moving hardware, before any key is
 // parented here. The blade retains its own original brushed finish.
 for(const part of [g,...Object.values(forkGates).flatMap(x=>[x.straight,x.cross])]){
  G.EP07PBR?.finishTransfer?.(part);
  part.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
 }
 function gate(face,route){let f=forkGates[face],same=(face==='original'&&route==='up')||(face==='mirror'&&route==='down');f.straight.position.x=f.baseX+(same?.18:0);f.cross.position.x=f.baseX+(same?0:.18);transfer.group.updateWorldMatrix(true,true);}
 // For the actual staged conveyor use parallel-transported frames. The
 // legacy minimum-vector quaternion has a 180° roll discontinuity when the
 // vertical descending rail starts its first bend.
 const frameCache=new WeakMap();
 function frames(route){let f=frameCache.get(route);if(f)return f;
   const N=Math.max(512,Math.ceil(route.curve.getLength()/.003)),ts=Array.from({length:N+1},(_,i)=>route.curve.getTangentAt(i/N).normalize()),out=[];
   let j=1;while(j<N&&ts[0].dot(ts[j])>.9999)j++;
   let seed=new T.Quaternion().setFromUnitVectors(V(0,1,0),ts[j]);seed.premultiply(new T.Quaternion().setFromUnitVectors(ts[j],ts[0])).normalize();out.push(seed);
    // Keep the carrier axes aligned with the *actual straight rectangular
   // conduit* on both sides. Half-turn symmetry is physical for the two rails;
   // select the equivalent continuous frame instead of drifting around tangent.
   const half=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI);
   for(let i=1;i<=N;i++){let nominal=new T.Quaternion().setFromUnitVectors(V(0,1,0),ts[i]),flip=nominal.clone().multiply(half),prev=out[i-1];if(Math.abs(prev.dot(flip))>Math.abs(prev.dot(nominal)))nominal=flip;out.push(nominal.normalize());}
   f={N,ts,out};frameCache.set(route,f);return f;
 }
 function frameAt(route,p,t){const f=frames(route),u=Math.max(0,Math.min(f.N,p*f.N)),i=Math.min(f.N-1,Math.floor(u)),q=f.out[i].clone().slerp(f.out[i+1],u-i),dir=V(0,1,0).applyQuaternion(q);return q.premultiply(new T.Quaternion().setFromUnitVectors(dir,t)).normalize();}
 let key=null,restore=null,oldCord=null,active=null,lockedUntil=0,lastAngle=0;g.visible=false;function choose(face,route,now){if(active||now<lockedUntil||!forkGates[face]||!['up','down'].includes(route))return false;gate(face,route);return true;}
 function basis(t){let a=V(0,0,1).cross(t).normalize();if(a.lengthSq()<.1)a=V(0,1,0).cross(t).normalize();return[a,t.clone().cross(a).normalize()];}
 function prepareCord(q){if(q.userData?.attachedLanyard===false&&q.userData?.pickupVerticalRelease===true){if(q.children.some(o=>o.geometry?.type==='TubeGeometry'))throw Error('bare rack key contains undeclared cord');return{entries:[],L:0,knot:null,knotOriginal:null,bare:true};}let core=q.children.find(o=>o.geometry?.type==='TubeGeometry'&&o.geometry.attributes.position.count===495),braid=q.children.find(o=>o.geometry?.attributes?.position?.count===1971);if(!core?.geometry?.parameters?.path||!braid)throw Error('actual original rope profile absent');let path=core.geometry.parameters.path,L=path.getLength(),N=320,ref=[];for(let i=0;i<=N;i++){let f=i/N;ref.push({f,p:path.getPointAt(f),t:path.getTangentAt(f).normalize()});}let entries=[];for(let m of [core,braid]){m.updateMatrix();let inv=m.matrix.clone().invert(),a=m.geometry.attributes.position,original=a.array.slice(),points=[];for(let i=0;i<a.count;i++){let p=V().fromBufferAttribute(a,i).applyMatrix4(m.matrix),best=ref[0],dist=Infinity;for(let r of ref){let d=p.distanceToSquared(r.p);if(d<dist){dist=d;best=r;}}let [u,v]=basis(best.t),d=p.clone().sub(best.p);points.push({f:best.f,u:d.dot(u),v:d.dot(v)});}entries.push({m,a,original,points,inv});}
  let knot=q.getObjectByName('lanyard_knot'),knotOriginal=knot?.position.clone();return{entries,L,knot,knotOriginal};}
 function poseCord(phase){if(!oldCord)return;if(oldCord.bare)return 0;const anchor=V(0,.016,0),sway=.005*Math.sin(phase*Math.PI),base=[V(-.014,.024,.017+sway),V(-.034,.005,.021),V(-.035,-.038,.023),V(-.010,-.064,.026),V(.028,-.060,.021),V(.038,-.017,.018),V(.028,.018,.017),anchor];let curve=new T.CatmullRomCurve3(base),r=oldCord.L/curve.getLength();curve=new T.CatmullRomCurve3(base.map(p=>anchor.clone().add(p.clone().sub(anchor).multiplyScalar(r))));
 for(let e of oldCord.entries){for(let i=0;i<e.points.length;i++){let q=e.points[i],p=curve.getPointAt(q.f),tan=curve.getTangentAt(q.f).normalize(),[u,v]=basis(tan);p.addScaledVector(u,q.u).addScaledVector(v,q.v).applyMatrix4(e.inv);e.a.setXYZ(i,p.x,p.y,p.z);}e.a.needsUpdate=true;e.m.geometry.computeVertexNormals();e.m.geometry.computeBoundingBox();}
 if(oldCord.knot)oldCord.knot.position.copy(curve.getPointAt(.82));return curve.getLength();}
 const nativePermit=Symbol('native observed key seat');
 function start({face='original',route='down',configuredRoute=route,keyId=1,now=0,director=false,staged=false,permit=null,nativeObject=null,nativeOutput=null}={}){if(director!==true&&permit!==nativePermit||active||now<lockedUntil||!choose(face,configuredRoute,now)||!['up','down'].includes(route))return false;key=permit===nativePermit?nativeObject:root.getObjectByName('ship.key_'+keyId);if(!key)return false;restore={parent:key.parent,pos:key.position.clone(),quat:key.quaternion.clone(),scale:key.scale.clone(),visible:key.visible};oldCord=prepareCord(key);if(!staged){swivel.add(key);key.position.set(0,.027,.022);key.quaternion.identity();key.scale.set(1,1,1);key.visible=true;}extensionPose(0);
 // An isolated route starts already loaded. Keep the same jaws, liners
 // and telescopic supports in view as in a hand-loaded transfer.
 jawsPose(staged?0:1);g.visible=true;active={face,route,configuredRoute,keyId,routeObj:transfer.routes[face+':'+route],progress:0,now,uuid:key.uuid,children:key.children.map(o=>o.uuid),stopAt:1,gateHit:null,returning:false,staged,seated:!staged,released:false,extension:0,presentation:0,presentationTurn:null,jaws:staged?0:1,nativeOutput:permit===nativePermit?nativeOutput:null};if(route!==configuredRoute){let r=active.routeObj,prev=null,ray=new T.Raycaster(),N=1200;for(let i=0;i<=N;i++){let q=r.curve.getPointAt(i/N);if(prev){let dir=q.clone().sub(prev),L=dir.length();const wa=root.localToWorld(prev.clone()),wb=root.localToWorld(q.clone()),worldDir=wb.sub(wa);ray.set(wa,worldDir.clone().normalize());ray.near=.00001;ray.far=worldDir.length()-.00001;let hit=ray.intersectObjects([forkGates[face].straight,forkGates[face].cross],true)[0];if(hit){active.stopAt=Math.max(0,(i-1)/N+hit.distance/r.curve.getLength()-.082/r.curve.getLength());active.gateHit={mesh:hit.object.name,point:root.worldToLocal(hit.point.clone()).toArray()};break;}}prev=q;}if(!active.gateHit){restoreSource(true);return false;}}lastAngle=0;sample(0);return true;}
 function startNative({face,route,key,ledger,keyId,holder,now,selector,nativeOutput}={}){
 const witness=ledger?.verify?.('K'+keyId);if(!witness?.ok||witness.holderId!==holder||witness.keyUUID!==key?.uuid||key?.name!=='ship.key_'+keyId||key.userData.keyIndex!==keyId||selector?.route!==route||selector?.atDetent!==true||typeof nativeOutput!=='function') return false;
 return start({face,route,configuredRoute:route,keyId,now,staged:true,permit:nativePermit,nativeObject:key,nativeOutput});
 }
 function sample(p){if(!active)throw Error('actual source key not loaded');if(active.released||(!active.seated||active.staged&&active.jaws<.99999)&&p>1e-8||active.extension>1e-7&&p<1-1e-8)throw Error('native key not seated or outlet extension still open');p=Math.max(0,Math.min(active.stopAt,p));const f=active.route===active.configuredRoute?Math.max(0,Math.min(1,(p-.92)/.035)):0;transfer.setOutletPrivacyOpen?.(f*f*(3-2*f));active.nativeOutput?.(f*f*(3-2*f));let r=active.routeObj,pos=r.curve.getPointAt(p),tan=r.curve.getTangentAt(p).normalize();g.position.copy(pos);g.quaternion.copy(frameAt(r,p,tan));
   for(const wheel of rollers)wheel.rotation.y=-p*r.curve.getLength()/.008;
   g.updateWorldMatrix(true,true);let gravity=V(0,pos.y>=0?-1:1,0).applyQuaternion(g.quaternion.clone().invert());let a=Math.hypot(gravity.x,gravity.y)>.2?Math.atan2(gravity.x,-gravity.y):lastAngle;while(a-lastAngle>Math.PI)a-=Math.PI*2;while(a-lastAngle<-Math.PI)a+=Math.PI*2;let q=Math.min(1,Math.max(0,Math.abs(pos.y)/.14));// During transit the seated key is trapped by the keyed jaws;
   // latch the swivel at the intake detent rather than let a gravity projection
   // singularity swing the original key through the carriage wall.
   if(!active.seated)lastAngle+=(a-lastAngle)*(.15+.85*q);swivel.rotation.z=lastAngle;let L=active.seated&&(!active.staged||oldCord?.entries.some(e=>e.m.visible))?poseCord(p):oldCord?.L;g.updateWorldMatrix(true,true);active.progress=p;return{pos:pos.toArray(),gravity:pos.y>=0?-1:1,gimbal:lastAngle,cordLength:L,keyUUID:key.uuid,keyParent:key.parent.uuid};}
 // Staged path: source retains the very same key until its rigid pose reaches
 // the physical carriage seat. Never reparent across a gap.
 function seatPose(){if(!active)return null;g.updateWorldMatrix(true,true);return{position:swivel.localToWorld(V(0,.027,.022)),quaternion:swivel.getWorldQuaternion(new T.Quaternion()),scale:swivel.getWorldScale(V(1,1,1))};}
 function seat(){if(!active?.staged||active.seated||active.progress!==0||key.uuid!==active.uuid)return false;
  const p=seatPose(),kp=key.getWorldPosition(V()),kq=key.getWorldQuaternion(new T.Quaternion()),ks=key.getWorldScale(V());
  if(kp.distanceTo(p.position)>.001||kq.angleTo(p.quaternion)>.01||ks.distanceTo(p.scale)>.001)return false;
  swivel.attach(key);active.seated=true;key.visible=true;return true;
 }
 function setJaws(f){if(!active?.staged||!active.seated||active.released||!Number.isFinite(f))return false;if(active.progress>1e-7&&active.progress<.999999)return false;active.jaws=jawsPose(Math.max(0,Math.min(1,f)));return true;}
 function extractFromSeat(parent){if(!active?.staged||!active.seated||active.progress>1e-7||active.released||active.jaws>.00001||!parent?.isObject3D)return false;
  parent.attach(key);active.seated=false;return true;
 }
 function extendReceiver(delta){if(!active?.staged||!active.seated||active.released||active.progress<.999999||!Number.isFinite(delta)||delta<0||delta>stroke+.000001)return false;extensionPose(delta);active.extension=delta;return true;}
 function orientReceiver(f){if(!active?.staged||!active.seated||active.released||active.progress<.999999||active.extension<stroke-.0001||!Number.isFinite(f))return false;
  f=Math.max(0,Math.min(1,f));if(active.presentationTurn===null){const axis=V(0,1,0).applyQuaternion(key.getWorldQuaternion(new T.Quaternion())),out=V(0,0,1).transformDirection(root.matrixWorld);active.presentationTurn=axis.dot(out)<0?Math.PI:0;}
  swivel.rotation.z=lastAngle+active.presentationTurn*f;active.presentation=f;g.updateWorldMatrix(true,true);return true;}
 function receiveByHand(hand){if(!active?.staged||!active.seated||active.released||active.progress<.999999||active.extension<stroke-.0001||active.presentation<.9999||active.jaws>.00001||!hand?.isObject3D)return false;
  hand.attach(key);active.released=true;return true;
 }
 function requestNativeReturn(){if(!active?.staged||!active.seated||active.released||active.extension>1e-7||active.presentation>1e-7)return false;active.returning=true;active.returnFrom=active.progress;return true;}
 function sampleNativeReturn(f){if(!active?.returning||!Number.isFinite(active.returnFrom))return null;return sample(active.returnFrom*(1-Math.max(0,Math.min(1,f))));}
 function reject(now){if(!active||active.route===active.configuredRoute||!active.gateHit||active.progress<active.stopAt-.001)return false;active.returning=true;return true;}
 function sampleReturn(q,now){if(!active?.returning)return null;q=Math.max(0,Math.min(1,q));let p=active.stopAt*(1-q),out=sample(p);if(q>=1){lockedUntil=Math.max(lockedUntil,now+90);active.returnComplete=true;}return out;}
 function restoreSource(force=false){if(!active||!force&&active.route!==active.configuredRoute&&!active.returnComplete)return false;transfer.setOutletPrivacyOpen?.(0);active.nativeOutput?.(null);for(let e of oldCord.entries){e.a.array.set(e.original);e.a.needsUpdate=true;e.m.geometry.computeVertexNormals();e.m.geometry.computeBoundingBox();}if(oldCord.knot)oldCord.knot.position.copy(oldCord.knotOriginal);restore.parent.add(key);key.position.copy(restore.pos);key.quaternion.copy(restore.quat);key.scale.copy(restore.scale);key.visible=restore.visible;extensionPose(0);g.visible=false;active=null;oldCord=null;return true;}
 function finishNative({ledger,keyId,holder}={}){
  const w=ledger?.verify?.('K'+keyId);if(!active?.nativeOutput||!w?.ok||w.holderId!==holder||w.keyUUID!==key?.uuid||!(active.released||!active.seated&&active.progress<=1e-7))return false;
  // The same native key stays in its actual hand for the next station.
  // Never use director restoreSource/cancel after an accepted real transfer.
  transfer.setOutletPrivacyOpen?.(0);active.nativeOutput(null);extensionPose(0);g.visible=false;active=null;oldCord=null;restore=null;key=null;return true;
 }
 function dispose(){if(active)return false;const mats=new Set(),roots=[g,...Object.values(forkGates).flatMap(f=>[f.straight,f.cross])];for(const r of roots){r.removeFromParent();r.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)mats.add(m)}})}for(const m of mats)m.dispose();return true;}
 return {group:g,swivel,forkGates,dispose,start,startNative,finishNative,sample,seatPose,seat,setJaws,jawContact,extractFromSeat,extendReceiver,orientReceiver,receiveByHand,requestNativeReturn,sampleNativeReturn,reject,sampleReturn,restoreSource:()=>restoreSource(false),cancel:()=>restoreSource(true),get stroke(){return stroke;},get active(){return active;},get lockedUntil(){return lockedUntil;},get key(){return key;}};}
G.EP07V61PhysicalShuttle={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07V61PhysicalShuttle;})(typeof window!=='undefined'?window:globalThis);
