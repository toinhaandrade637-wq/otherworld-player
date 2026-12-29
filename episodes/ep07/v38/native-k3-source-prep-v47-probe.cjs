global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,loadStation,tableKeys,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,action:darkboxAction38,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



for(const f of ['actual-shuttle.js','key-custody-contact-v40.js','key-custody-sweep-v40.js','key-custody-limb-v40.js','key-custody-v40.js'])vm.runInThisContext(fs.readFileSync('src/'+f,'utf8'));

vm.runInThisContext(fs.readFileSync('src/native-key-ledger-v42.js','utf8'));

vm.runInThisContext(fs.readFileSync('src/native-k2-transaction-v43.js','utf8'));
vm.runInThisContext(fs.readFileSync('src/native-key-keeper-v44.js','utf8'));

setTimeout(()=>{
 const assert=require('assert/strict'),T=THREE,V=(...a)=>new T.Vector3(...a),actual=new EP07Game({auto:false,variant:'v3'});actual.advance(363.59);Q.selectStation(3,true);Q.syncWorld(actual.currentState(),0);
 const root=Q.ppl.find(o=>o.name==='orig:aye'),ship=Q.ship,room=Q.darkboxes[0],cast=Q.castFactory,n=cast.native(root),oldKey=Q.tableKeys.find(k=>k.name==='ship.key_3'),key=Q.tableKeys.find(k=>k.name==='ship.key_1'),blade=oldKey.getObjectByName('Key.unique_cut_alloy'),W=p=>room.group.localToWorld(V(...p)),A=W([0,0,0]),Y=W([0,1,0]).sub(A).normalize(),Z=W([0,0,1]).sub(A).normalize(),X=Y.clone().cross(Z).normalize(),source=W([-.12,0,.60]),yaw=Math.atan2(A.x-W([0,0,.67]).x,A.z-W([0,0,.67]).z),pose={position:source,yaw,layer:'upper',kind:'hold',time:195,force:true,visible:true};
 cast.update(root,{...pose,kind:'walk',time:.25,amount:0});const lQ=n.handL.parent.getWorldQuaternion(new T.Quaternion());
 cast.update(root,pose);const first=EP07NativeKeyKeeperV44.install(T,{rig:root,side:'right'}),second=EP07NativeKeyKeeperV44.install(T,{rig:root,side:'left'}),left={point:root.localToWorld(V(.24,.96,.28)),worldQ:lQ,curl:.18};
 for(const [k,keeper] of [[oldKey,first],[key,second]]){const p=keeper.alignPose(k);keeper.group.attach(k);k.position.copy(keeper.group.worldToLocal(p.position));k.quaternion.copy(keeper.group.getWorldQuaternion(new T.Quaternion()).invert().multiply(p.quaternion));k.visible=true;k.updateWorldMatrix(true,true);}
 for(let i=0;i<=100;i++)assert(second.lockStep(key,i/100));assert(second.admit(key,()=>true));
 const gr=EP07NativeGraspV41.plate(T,oldKey);EP07NativeGraspV41.solve(T,cast,root,{...pose,handTargetsWorld:{L:left.point,R:gr.point}},{L:left,R:gr});n.handR.parent.attach(oldKey);
 const frame=new T.Matrix4().compose(oldKey.position,oldKey.quaternion,oldKey.scale),contact=EP07KeyContactV40.create(T,blade),from=oldKey.getWorldPosition(V()).addScaledVector(V(0,1,0).transformDirection(first.group.matrixWorld),.13),fromQ=oldKey.getWorldQuaternion(new T.Quaternion()),desiredQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)),ring=oldKey.getObjectByName('key.grip'),end=room.anchors.keySlot.getWorldPosition(V()).addScaledVector(Y,.117),rootQ=root.getWorldQuaternion(new T.Quaternion()),lq=q=>rootQ.clone().invert().multiply(q),LP=p=>root.worldToLocal(p.clone()),WP=p=>root.localToWorld(p.clone()),QW=q=>rootQ.clone().multiply(q),s0=LP(from.clone().add(ring.position.clone().applyQuaternion(fromQ))),q0=lq(fromQ),s1=LP(end),q1=lq(desiredQ);
 const clip=new T.Box3(V(-1.15,.3,-.7),V(1.15,2.1,1.15)),body=[],fixtures=[],env=[],arms=[],rp=n.handR.parent.children.filter(o=>o.isMesh&&/palm$|fingers$/.test(o.name));
 root.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let a=o;a;a=a.parent)if(a===oldKey)return;if(!rp.includes(o))body.push(o);if(/cuff|sleeve|palm|fingers|upper arm|forearm/.test(o.name))arms.push(o);});
 for(const g of [first.group,second.group])g.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;for(let a=o;a;a=a.parent)if(a===oldKey)return;fixtures.push(o);});
 const around=[ship,Q.st[2].mg];for(const g of around)g.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let a=o;a;a=a.parent)if(a===root||/^orig:|^mirror:/.test(a.name)||/shadow|contact|director_only/.test(a.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(root.matrixWorld.clone().invert().multiply(o.matrixWorld)).intersectsBox(clip))env.push(o);});
 const E=EP07KeyLimbV40.create(T,{root,meshes:env,clip,step:.07}),bounds=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(root.matrixWorld.clone().invert().multiply(o.matrixWorld));},F=EP07KeyLimbV40.create(T,{root,meshes:fixtures,clip,step:.025}),firstQ=q0.clone(),lastQ=q1.clone();
 function tryPose(x,q,pole=null,full=false){const wq=QW(q),P=WP(x).sub(ring.position.clone().applyQuaternion(wq)),H=new T.Matrix4().compose(P,wq,V(1,1,1)).multiply(frame.clone().invert()),point=n.handR.position.clone().applyMatrix4(H),hq=new T.Quaternion();H.decompose(V(),hq,V());EP07NativeGraspV41.solve(T,cast,root,{...pose,handTargetsWorld:{L:left.point,R:point}},{L:left,R:{point,worldQ:hq,curl:1.05,elbowPole:pole}});
  const bb=bounds(blade),K=EP07KeyLimbV40.create(T,{root,meshes:[blade],clip:bb.clone().expandByScalar(.007),step:.025}),hits=[];
  for(const o of body){if(!bounds(o).intersectsBox(bb))continue;for(const h of K.test(o).hits)hits.push(o.name+' vs key');}
  for(const o of arms){for(const h of F.test(o).hits)hits.push(o.name+' vs '+h.name);if(full)for(const h of E.test(o).hits){hits.push(o.name+' vs '+h.name);}}
  for(const h of E.test(blade).hits)hits.push('key vs '+h.name);
  const d=oldKey.getWorldPosition(V()).distanceTo(P),a=oldKey.getWorldQuaternion(new T.Quaternion()).angleTo(wq),gr=contact.hand(n,'R').ok;
  return {ok:d<.003&&a<.012&&gr&&!hits.length,err:d,angle:a,contact:gr,hits:hits.slice(0,8)};
 }
 const smooth=u=>u*u*(3-2*u),longRot=(a,b,u)=>{const B=b.clone();if(a.dot(B)>0)B.set(-B.x,-B.y,-B.z,-B.w);const t=Math.acos(Math.min(1,Math.max(-1,a.dot(B)))),s=Math.sin(t),p=Math.sin((1-u)*t)/s,q=Math.sin(u*t)/s;return new T.Quaternion(a.x*p+B.x*q,a.y*p+B.y*q,a.z*p+B.z*q,a.w*p+B.w*q).normalize();};
 console.log('DIAG_ONLY_S3_ACTUAL_MESHES_NO_GAME_HISTORY',JSON.stringify({s0:s0.toArray(),q0:q0.toArray(),s1:s1.toArray(),q1:q1.toArray(),left:LP(left.point).toArray(),qdiff:q0.angleTo(q1),env:env.length,body:body.length}));
 console.log('START',tryPose(s0,q0,null,true));console.log('END',tryPose(s1,q1,null,true));

 const def=V(-.96,-.76,-.36).normalize(),poles=[null,V(-1,-.6,1).normalize(),V(-1,-.1,.5).normalize(),V(-1,-.6,-1).normalize()];
 const candidates=[{p:[-.25,1.14,.22],long:true},{p:[-.25,1.14,.28],long:true},{p:[-.27,1.24,.28],long:true},{p:[-.15,1.35,.27],long:true}];
 function path(c,pole){const P=V(...c.p);let failed=null,f=0;function part(P0,Q0,P1,Q1,N,long=false,use=null){for(let i=1;i<=N;i++){const u=smooth(i/N),p=use?def.clone().lerp(use,Math.sin(Math.PI*u)).normalize():null,r=tryPose(P0.clone().lerp(P1,u),long?longRot(Q0,Q1,u):Q0.clone().slerp(Q1,u),p,true);f++;if(!r.ok){failed={f,p:r};return false;}}return true;}
  if(!tryPose(s0,q0,null,true).ok)return {f:0,reason:'start'};if(!part(s0,q0,P,q0,30))return failed;if(!part(P,q0,P,q1,60,c.long,pole))return failed;if(!part(P,q1,s1,q1,50))return failed;return null;
 }
 for(const c of candidates)for(const pole of poles){const r=path(c,pole);if(!r){console.log('FULL_SOURCE_PATH_PASS',JSON.stringify({c,pole:pole?.toArray()||null}));process.exit(0);}else console.log('FULL_SOURCE_PATH_FAIL',JSON.stringify({c,pole:pole?.toArray()||null,r}));}

 process.exit(0);
},500);
