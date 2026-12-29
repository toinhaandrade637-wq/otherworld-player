global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,tableKeys,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,action:darkboxAction38,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



for(const f of ['actual-shuttle.js','key-custody-contact-v40.js','key-custody-sweep-v40.js','key-custody-limb-v40.js','key-custody-v40.js'])vm.runInThisContext(fs.readFileSync('src/'+f,'utf8'));

vm.runInThisContext(fs.readFileSync('src/native-key-ledger-v42.js','utf8'));

vm.runInThisContext(fs.readFileSync('src/native-k2-transaction-v43.js','utf8'));
vm.runInThisContext(fs.readFileSync('src/native-key-keeper-v44.js','utf8'));

setTimeout(()=>{
 const assert=require('assert/strict'),T=THREE,V=(...a)=>new T.Vector3(...a),actual=new EP07Game({auto:false,variant:'v3'});actual.advance(23.043);
 Q.selectStation(1,true);Q.syncWorld(actual.currentState(),0);const ship=Q.ship,cast=Q.castFactory,root=Q.ppl.find(o=>o.name==='orig:aye'),S=Q.st[0],g=S.B.group,phase='lower',hw=EP07RecipientGripsV41.install(T,{ship:Q.shipObj,transfer:Q.centralTransfer}).get('lower','original'),a=ship.worldToLocal(hw.anchor.getWorldPosition(V())),actualEnd=V(a.x,-2.458,a.z+.44),old=V(-.45,-2.457999945,7.55),delta=actualEnd.clone().sub(old);
 console.log('ENDPOINT_MEASURE',JSON.stringify({old:old.toArray(),actual:actualEnd.toArray(),difference:delta.length(),clock:actual.elapsed,anchorUUID:hw.anchor.uuid}));
 const fromShip=p=>g.worldToLocal(ship.localToWorld(V(...p))),p=fromShip([.05,-2.45,7]),q=fromShip([1.96,-2.45,9]),bounds=[Math.min(p.x,q.x)-3,Math.max(p.x,q.x)+3,Math.min(p.z,q.z)-3,Math.max(p.z,q.z)+3],nav=EP07IslandNav.create(T,g,{minHeight:g.worldToLocal(V(0,0,0)).y+.035,radius:.25,height:1.79,step:.205,maxSlope:38,extraGroups:[S.m.lower.bank,...S.m.lower.pieces,S.m.shipHardware,Q.getReceiving().group,Q.getShort().group].filter(Boolean),bounds});
 const support=[];for(let i=0;i<=40;i++){const f=old.clone().lerp(actualEnd,i/40),w=g.worldToLocal(ship.localToWorld(f.clone())),r=nav.legal(w.x,w.y,w.z,true);support.push({i,valid:r.ok,heightError:r.ok?Math.abs(r.position[1]-w.y):null,foot:f.toArray(),reason:r.reason});}
 console.log('EXTENSION_SUPPORT',JSON.stringify({count:support.length,fail:support.filter(x=>!x.valid||x.heightError>.035),maxHeightError:Math.max(...support.map(x=>x.heightError??99)),maxStep:delta.length()/40}));
 // Physically check the actual original human rig at both ends and through
 // a smooth directional transfer, in the existing geometry. This is an
 // isolated geometry study; no key ledger or gameplay receipt is claimed.
 const clip=new T.Box3(V(-1.25,-4.5,6.8),V(.6,-2.45,8.35)),obs=[],parts=[];
 for(const group of [ship,S.mg])group.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent)return;for(let a=o;a;a=a.parent)if(a===root||/director_only|shadow|contact/.test(a.name)||/^orig:|^mirror:/.test(a.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(o.matrixWorld)).intersectsBox(clip))obs.push(o);});
 root.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position&&!/shadow|shoe|sole/.test(o.name))parts.push(o);});
 const strips=obs.filter(o=>o.name==='receiver physical traction strip'),sb=o=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(o.matrixWorld));};console.log('STRIPS',JSON.stringify(strips.map(o=>({uuid:o.uuid,b:[sb(o).min.toArray(),sb(o).max.toArray()]}))));
 const audit=EP07KeyLimbV40.create(T,{root:ship,meshes:obs,clip,step:.08}),heading=Math.atan2(delta.x,delta.z),workYaw=Math.PI,dyaw=Math.atan2(Math.sin(workYaw-heading),Math.cos(workYaw-heading)),iYaw=Math.atan2(Math.sin(heading-workYaw),Math.cos(heading-workYaw));let hits=[],stripContacts=[],plateContacts=[],maxAngle=0,last=null;
 // Approach begins facing previous route heading, then turns to the
 // physical receiving handle, before any contact. No pose teleport.
 for(let i=0;i<=60;i++){const u=i/60,foot=old.clone().lerp(actualEnd,u*u*(3-2*u)),yaw=heading+dyaw*Math.min(1,Math.max(0,(u-.45)/.55));cast.update(root,{position:ship.localToWorld(foot.clone()),yaw:ship.rotation.y+yaw,layer:phase,kind:'walk',time:u*.25,amount:Math.sin(Math.PI*u)*.45,force:true,visible:true,motionPosition:foot,motionFrame:ship.uuid});
  const r=root.quaternion.clone();if(last)maxAngle=Math.max(maxAngle,last.angleTo(r));last=r;
  for(const part of parts){for(const h of audit.test(part).hits){if(/sandal|shoe/.test(part.name)&&h.name==='receiver physical traction strip'){const strip=strips.find(o=>o.uuid===h.uuid);const b=sb(part),c=sb(strip);stripContacts.push({i,part:part.name,ySole:b.max.y,yStrip:c.min.y,penetration:b.max.y-c.min.y,sample:h.point});continue;}if(/sandal|shoe/.test(part.name)&&h.name==='receiver short tongue walk plate'){const plate=obs.find(o=>o.uuid===h.uuid),b=sb(part),c=sb(plate);plateContacts.push({i,part:part.name,penetration:b.max.y-c.min.y,sample:h.point});continue;}hits.push({i,part:part.name,against:h.name,n:h.n});if(hits.length>20)break;}if(hits.length>20)break;}
  if(hits.length>20)break;
 }
 console.log('TRACTION_CONTACT_MEASURE',JSON.stringify({contacts:stripContacts.length,minDepth:Math.min(...stripContacts.map(x=>x.penetration)),maxDepth:Math.max(...stripContacts.map(x=>x.penetration)),samples:stripContacts.slice(0,5)}));
 console.log('EXTENSION_BODY',JSON.stringify({actualParts:parts.length,environment:obs.length,triangles:audit.stats().triangles,frames:61,hits,maxAngle}));
 assert(support.every(s=>s.valid&&s.heightError<=.035));assert(!hits.length,'real body extension blocked');console.log('SOLE_CONTACT_CLASSIFIED',JSON.stringify({traction:stripContacts.length,plate:plateContacts.length,plateContacts,maxTractionDepth:Math.max(...stripContacts.map(x=>x.penetration)),scope:'actual 4mm rib contact only; geometric mesh is retained; visually verify flexible sole'}));
 assert(stripContacts.every(x=>x.penetration<=.00401),'traction-rib contact exceeds real 4mm protrusion');
 assert(plateContacts.every(x=>x.penetration<=.0006),'actual walking-plate penetration exceeds contact epsilon');
 process.exit(0);
},500);
