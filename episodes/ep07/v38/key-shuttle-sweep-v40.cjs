global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



vm.runInThisContext(fs.readFileSync('src/key-custody-sweep-v40.js','utf8'));
setTimeout(()=>{
 const T=THREE,V=(...a)=>new T.Vector3(...a),P=ep07.track38,p=P.list().find(p=>p.shot==='send'&&p.station===2);P.start(p.id);P.toggle();P.seek(4.95);Q.syncWorld(Q.game.currentState(),0);
 const ship=Q.ship,room=Q.darkboxes[0],key=ship.getObjectByName('ship.key_2'),blade=key.getObjectByName('Key.unique_cut_alloy'),route=process.argv[2]||'up';ship.updateMatrixWorld(true,true);
 const sh=EP07V61PhysicalShuttle.create(T,{ship:Q.shipObj,transfer:Q.centralTransfer});const from=key.position.clone(),q0=key.quaternion.clone(),start=sh.start({director:true,face:'original',route,configuredRoute:route,keyId:2,now:194,staged:true});if(!start)throw Error('not staged');
 const seat=sh.seatPose();key.position.copy(ship.worldToLocal(seat.position.clone()));key.quaternion.copy(ship.getWorldQuaternion(new T.Quaternion()).invert().multiply(seat.quaternion));key.updateWorldMatrix(true,true);if(!sh.seat())throw Error('seat failed');sh.setJaws(1);console.log('jawContact',sh.jawContact());
 const mov=[];sh.group.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position&&!o.name.includes('engraving'))mov.push(o)});console.log('moving',mov.map(o=>o.name));
 const clip=new T.Box3().setFromPoints(Q.centralTransfer.routes['original:'+route].curve.getPoints(70)).expandByScalar(.22),obs=[];
 ship.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent||Array.isArray(o.material))return;for(let n=o;n;n=n.parent){if(n===sh.group||n===key||/director_only_independent_slides|static_contact_shadows/.test(n.name))return;if(n.visible===false&&!n.name.includes('director_only_transparent_guide'))return;}
 if(/shadow|decal|marker|light_housing|guide_marks/i.test(o.name)||o.name.startsWith('Key.'))return;
 if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(!o.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(o.matrixWorld)).intersectsBox(clip))return;obs.push(o);});
 console.log('obstacles',obs.length,obs.filter(o=>/guide/i.test(o.name)).map(o=>o.name));
 const audit=EP07KeyCustodySweepV40.create(T,{root:ship,obstacles:obs,clip,step:.12}),prev=new Map(),all={},actual={};let N=Math.ceil(Q.centralTransfer.routes['original:'+route].curve.getLength()/(Number(process.argv[3])||.004)),maxBound=0,maxAngle=0,maxMove=0;
 for(let i=0;i<=N;i++){sh.sample(i/N);for(const o of mov){const old=prev.get(o),r=audit.query(o,old,.0004);prev.set(o,r.now);maxBound=Math.max(maxBound,r.bound);maxAngle=Math.max(maxAngle,r.angle);maxMove=Math.max(maxMove,r.translation);for(let h of r.hits){let k=o.name+' -> '+h.mesh+' / '+h.parent;all[k]??={first:i/N,last:0,n:0,maxBound:0};all[k].n++;all[k].last=i/N;all[k].maxBound=Math.max(all[k].maxBound,r.bound);if(!actual[k]){let one=audit.query(o,null,.0001);if(one.hits.some(a=>a.meshUUID===h.meshUUID))actual[k]=true}}}}
 console.log('SWEEP',JSON.stringify({route,N,stats:audit.stats(),maxBound,maxAngle,maxMove,all,actual}));process.exit(0)
},500);
