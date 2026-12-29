global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}




vm.runInThisContext(fs.readFileSync("src/key-custody-limb-v40.js","utf8"));
vm.runInThisContext(fs.readFileSync("src/key-custody-sweep-v40.js","utf8"));
setTimeout(()=>{
const assert=require('node:assert/strict'),T=THREE,V=(...a)=>new T.Vector3(...a),root=Q.shipObj.group,rail=EP07V61CanonicalHost.rail;
Q.game.seek(8,{replay:true});Q.syncWorld(Q.game.currentState(),8);root.updateMatrixWorld(true);
console.log('mounts',JSON.stringify(rail.mounts));assert.equal(rail.mounts.length,4);assert.equal(rail.serviceHatches.length,2);
const housing=[],limbs=[];rail.housing.traverse(o=>{if(o.isMesh)housing.push(o);});const tri=EP07KeyLimbV40.create(T,{root,meshes:housing,step:.17,clip:new T.Box3(V(-4.2,-3.8,6.5),V(-.8,2.6,8.7))});console.log('housing',tri.stats());
const rows=[],cons=[],prev=new Map(),continuous=EP07KeyCustodySweepV40.create(T,{root,obstacles:housing,clip:new T.Box3(V(-4.2,-3.8,6.5),V(-.8,2.6,8.7)),step:.12});function scan(tag,sec){for(let o of [...Object.values(rail.carriers),...Object.values(rail.outputs)]){o.group.traverse(x=>{if(!x.isMesh||x.visible===false)return;let h=tri.test(x);let w=continuous.query(x,prev.get(x),.0001);prev.set(x,w.now);if(w.hits.length)cons.push({tag,sec,owner:o.group.name,mesh:x.name,hit:w.hits.map(z=>z.mesh),bound:w.bound});if(h.hits.length)rows.push({tag,sec,owner:o.group.name,name:x.name,hits:h.hits.map(t=>t.name)});});}}
rail.closeSources();let switches=0,exchangeSteps=0;
for(let cycle=0;cycle<2;cycle++){
 for(let o of ['upper','lower']){let p=rail.switchPlan(o);for(let i=0;i<=32;i++){let t=p.duration*i/32;rail.applySwitch(p,t);scan('switch-'+cycle+'-'+o,t);switches++;}}
 let p=rail.exchangePlan();for(let i=0;i<=680;i++){let t=p.total*i/680;rail.applyExchange(p,t);scan('exchange-'+cycle,t);exchangeSteps++;}
}
const counts={};for(let a of rows){let k=[a.tag.split('-')[0],a.owner,a.name,...a.hits].join('|');counts[k]=(counts[k]||0)+1;}console.log('all closed shell canonical dynamic contacts',JSON.stringify({switches,exchangeSteps,hits:rows.length,counts,first:rows.slice(0,12),conservativeCandidateCount:cons.length,conservativeCandidates:cons.slice(0,10)}));assert.equal(rows.length,0);assert.equal(cons.length,0);
const branches=[];for(const [key,b] of Object.entries(rail.branch)){for(let o of b.rails){let h=tri.test(o);if(h.hits.length)branches.push({key,name:o.name,hits:h.hits.map(t=>t.name)});}}
console.log('static actual rail intersections with shell',JSON.stringify(branches));assert.equal(branches.length,0);
const leaves=[...Object.values(rail.sourceSeals).map(o=>o.blade),...Object.values(rail.outputPrivacy).flatMap(o=>[o.leaf,o.frontLeaf])],fixed=housing.filter(o=>!leaves.includes(o));for(let q of Object.values(rail.sourceSeals))q.s.traverse(o=>{if(o.isMesh&&!leaves.includes(o))fixed.push(o)});
 const leafAudit=EP07KeyLimbV40.create(T,{root,meshes:fixed,step:.10,clip:new T.Box3(V(-4.2,-4.2,6.5),V(-.8,3,8.7))}),leafHits=[];
 for(let i=0;i<=60;i++){rail.setSourceOpen('upper',i/60);rail.setSourceOpen('lower',i/60);for(let o of leaves){let q=leafAudit.test(o);if(q.hits.length)leafHits.push({i,leaf:o.name,hits:q.hits.map(x=>x.name)});}}rail.closeSources();
 console.log('physical neutral shutters travel',JSON.stringify({samples:61,meshTests:61*leaves.length,hits:leafHits.length,examples:leafHits.slice(0,10)}));assert.equal(leafHits.length,0);
 const rays=[];let from=[V(-5,0,7.8),V(0,0,8.1),V(-2.5,0,10),V(-2.5,3.1,7.8),V(-2.5,-4.4,7.8),V(-2.4,2.07,6.55),V(-2.4,-3.27,6.55)];
for(let a of from){let p=V(-2.7,-.6,7.65);let aw=root.localToWorld(a.clone()),pw=root.localToWorld(p);let d=pw.clone().sub(aw),r=new T.Raycaster(aw,d.clone().normalize(),.001,d.length());let hit=r.intersectObjects(housing,false)[0];rays.push({from:a.toArray(),hit:hit?.object.name||null});}
console.log('privacy starter',JSON.stringify(rays));assert(rays.every(x=>x.hit));
process.exit(0);
},100)
