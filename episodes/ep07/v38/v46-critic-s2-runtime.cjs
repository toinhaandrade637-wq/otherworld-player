global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={action:()=>darkboxAction38?.status(),camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{try{
const T=THREE,V=(...a)=>new T.Vector3(...a),A=require('node:assert/strict'),P=ep07.track38,p=P.list().find(q=>q.station===2&&q.visit===1&&q.shot==='receive');
A(P.start(p.id));let results=[];
for(let u of [8.65,8.8,9.45,10.06,10.12,10.24,10.35]){
 P.seek(180+u-p.at);Q.syncWorld(Q.game.currentState(),180+u);ep07.scene.updateMatrixWorld(true);
 let z=Q.ppl.find(o=>o.name==='orig:zhou'),c=Q.ppl.find(o=>o.name==='orig:cheng'),head=Q.castFactory.native(z).head,eye=head.localToWorld(V(.032,.105,.093)),rail=Q.st[1].m.anchors.v61WetRail.wetTraces[2],status=ep07.wetRailV46?.status,field=ep07.ship.getObjectByName('S2 actual sleeve wet contact and released water'),drop=field?.getObjectByName('S2 released sleeve water'),bead=field?.getObjectByName('S2 rail water bead'),inspect=EP07WetRailV46.inspect(T,c,Q.ship,rail);
 let target=(u<10.03&&inspect.ok)?Q.ship.localToWorld(inspect.point.clone()):drop?.visible?drop.getWorldPosition(V()):null;if(!target){results.push({u,status:status?.phase,visible:false});continue;}
 let D=target.clone().sub(eye),dir=D.clone().normalize(),r=new T.Raycaster(eye,dir,.002,D.length()+.002),line=new T.Box3().setFromPoints([eye,target]),ms=[];ep07.scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry||o.material?.transparent||o.material?.opacity<.55)return;for(let p=o;p;p=p.parent)if(p===z)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();let B=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);if(line.intersectsBox(B)&&r.ray.intersectsBox(B))ms.push(o);});
 let h=r.intersectObjects(ms,false)[0],front=V(0,0,1).transformDirection(head.matrixWorld),angle=front.angleTo(dir)*180/Math.PI,block=h&&h.distance<D.length()-.003;
 results.push({u,status:status?.phase,eye:Q.ship.worldToLocal(eye.clone()).toArray(),visible:!block,mesh:h?.object.name,parent:h?.object.parent?.name,delta:h?h.distance-D.length():null,gaze:angle,bead:!!bead?.visible,drop:!!drop?.visible});
}
console.log('RECEIVE',JSON.stringify(results));
const send=P.list().find(q=>q.station===2&&q.visit===1&&q.shot==='send');A(P.start(send.id));let order=[];
for(const u of [9.0,9.7,10.0,10.65,11.5,11.649,11.65,11.8,13.3]){
 P.seek(180+u-send.at);Q.syncWorld(Q.game.currentState(),180+u);const a=Q.action(),s=Q.game.currentState();
 order.push({u,elapsed:s.elapsed,selector:Q.darkboxes[0].parts.selector.rotation.x,select:s.selections?.original?.route??null,status:a?.phase??null,active:a?.active??false,track:P.state()?.mechanismAction});
}
console.log('SEND-ORDER',JSON.stringify(order));process.exit(0);
}catch(e){console.error(e);process.exit(1)}},100)
