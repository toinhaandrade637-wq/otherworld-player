global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,receiverTongue:()=>shipReceiverTongue61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{
 const T=THREE,V=(...a)=>new T.Vector3(...a);Q.selectStation(6);Q.game.seek(905,{replay:true});Q.syncWorld(Q.game.currentState(),905);
 const m=Q.st[5].m,F=m.anchors.v61FlagEvidence,cloth=F.cloth,beam=m.group.getObjectByName('v61_last_load_bearing_crossbeam'),last=F.railPieces[2];
 const candidates=[],points=[];for(let i=0;i<=12;i++){let x=-.335+.67*i/12;points.push(beam.localToWorld(V(x,-.043,0)));}
 for(let x of [1.5,1.65,1.8,2.0,2.4,2.8])for(let y of [-.40,-.36,-.32,-.28,-.24])for(let z of [2.8,3.2,3.6,4,4.4,4.8,5.2]){
  let eye=last.localToWorld(V(x,y,beam.position.z+z));candidates.push({x,y,z,eye,pre:[],post:[]});
 }
 const meshes=[];for(let g of [m.group,Q.ship])g.traverseVisible(o=>{if(o.isMesh&&o.geometry&&!o.material.transparent&&o!==cloth){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();meshes.push({o,b:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)});}});
 function ray(eye,p){const d=p.clone().sub(eye),r=new T.Raycaster(eye,d.normalize(),.001,eye.distanceTo(p)+.05);let box=new T.Box3().setFromPoints([eye,p]),maybe=meshes.filter(({b})=>box.intersectsBox(b)&&r.ray.intersectsBox(b)).map(x=>x.o);maybe.push(cloth);const first=r.intersectObjects(maybe,false)[0];return first?.object===cloth?'flag':first?.object===beam?'beam':first?first.object.name||first.object.parent?.name||'other':null;}
 F.poseFlag(0,905);cloth.updateWorldMatrix(true,true);cloth.geometry.computeBoundingBox();console.log('actual bounds',F.lift,cloth.geometry.boundingBox.min.toArray(),cloth.geometry.boundingBox.max.toArray(),'beam',beam.position.toArray());
 for(const c of candidates)c.pre=points.map(p=>ray(c.eye,p));
 F.poseFlag(1,909);cloth.updateWorldMatrix(true,true);cloth.geometry.computeBoundingBox();
 for(const c of candidates)c.post=points.map(p=>ray(c.eye,p));
 for(const c of candidates)c.gain=c.pre.reduce((n,x,i)=>n+(x==='flag'&&c.post[i]==='beam'),0);
 candidates.sort((a,b)=>b.gain-a.gain);console.log(JSON.stringify(candidates.slice(0,16),null,2));if(process.env.EP07_QA_OUT){fs.mkdirSync(process.env.EP07_QA_OUT,{recursive:true});fs.writeFileSync(require('path').join(process.env.EP07_QA_OUT,'flag-eye-scan-shore.json'),JSON.stringify(candidates.slice(0,16),null,2));}const q=candidates.find(x=>x.x===1.5&&x.y===-.32&&x.z===3.2);require('assert')(q?.gain>=8);process.exit(0);
},100);
