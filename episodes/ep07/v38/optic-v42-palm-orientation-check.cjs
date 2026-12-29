global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,castFactory,st,getPalm:()=>stage5RealPalmRun,getLens:()=>lensAction41,getOptic:()=>lensPreview41,getPose:()=>lensPose41,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}




setTimeout(()=>{
const R=window.Q,T=THREE,V=(...a)=>new T.Vector3(...a),assert=require('node:assert/strict'),tr=ep07.track38,row=tr.list().find(x=>x.shot==='scanoptic41');assert(tr.start(row.id));if(tr.state().playing)tr.toggle();
const solved=JSON.stringify(R.game.currentState().solved),out=[],role=R.ppl.find(x=>x.name==='orig:ji');let palmId=null;
for(const t of [5.6,5.8,5.9,6.0,6.1,6.2,6.3,6.35,6.4,5.8]){
 tr.seek(t);const run=R.getPalm().director,fx=run.fx,p=run.snapshot(),palm=fx.palm,center=palm.getWorldPosition(V()),obj=R.getOptic().objectiveCamera.position.clone(),front=V(0,0,-1).transformDirection(palm.matrixWorld).dot(obj.sub(center).normalize());palmId??=palm.uuid;
 assert.equal(palm.uuid,palmId);assert.equal(p.identity,role.uuid);assert(p.contact?.ok&&p.show?.paintPreserved);assert(Math.abs(p.elapsed-(735+t))<.101);assert.equal(JSON.stringify(R.game.currentState().solved),solved);
 if(t<=5.8)assert(front<-.95,'actual hand BACK facing optical entrance');
 if(t>=6.3)assert(front>.95,'actual red PALM facing optical entrance');
 out.push({t,front,show:p.show.front,elapsed:p.elapsed,palmUUID:palm.uuid});
}
tr.stop();assert.equal(R.getPalm(),null);assert.equal(R.getOptic(),null);console.log(JSON.stringify({scope:'real native palm and physical optical camera orientation, no GPU pixel claim, director no score',samples:out}));process.exit(0);
},30)
