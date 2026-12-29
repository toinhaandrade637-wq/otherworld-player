global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={evidence:()=>s1Evidence47,hear:hear61,tick38,paint(){applyMirrorFrame(performance.now());syncWorld(state,state.elapsed);applyOpeningGateActors();pose38();cam.updateMatrixWorld(true)},rows:()=>openingGatePose?.rows.length,camKey:()=>camKey,crewWindow61,actorBlocking61,shipReceiverTongue:()=>shipReceiverTongue61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{try {
 const assert=require('assert'),crypto=require('crypto'),P=ep07.track38;
 const routes=[1,2].map(visit=>P.list().find(x=>x.station===1&&x.visit===visit&&x.shot==='receive'));
 const read=()=>ep07.s1EvidenceStatus(),frame=()=>{Q.tick38(.05);Q.paint();};
 const playTo=(r,u)=>{let limit=700;while(P.state().t+r.at-r.berth<u-1e-7&&limit-->0)frame();assert(limit>0,'actual track did not advance');};
 const hash=clip=>clip&&crypto.createHash('sha256').update(Buffer.from(clip.channels[0].buffer)).digest('hex');
 assert(!read().firstReady&&!read().returnReady);
 assert(!Q.evidence().read('old'));assert(!Q.evidence().read('compare'));
 assert(!Q.hear('old'),'no invented replay before real capture');
 assert(P.start(routes[0].id));Q.paint();
 playTo(routes[0],6.75);
 const first=read(),clip=Q.evidence().read('old'),fingerprint=hash(clip);
 assert(first.firstReady&&first.firstContacts>=2);assert(clip.duration>0);assert(fingerprint);
 console.log("FIRST",JSON.stringify({first,clipSeconds:clip.duration,hash:fingerprint}));
 P.stop();
 document.getElementById("variant").onchange({target:{value:"text"}});
 const legacy={scope:ep07.sessionKind(),version:Q.game.currentState().variant,status:ep07.s1EvidenceStatus(),stored:!!Q.evidence().read("old"),hash:hash(Q.evidence().read("old"))};
 console.log("LEGACY",JSON.stringify(legacy));assert.equal(legacy.status,null);assert.equal(legacy.stored,false);
 document.getElementById("variant").onchange({target:{value:"v3"}});
 const restored={scope:ep07.sessionKind(),version:Q.game.currentState().variant,status:ep07.s1EvidenceStatus(),stored:!!Q.evidence().read("old"),hash:hash(Q.evidence().read("old"))};
 console.log("RESTORED",JSON.stringify(restored));assert.equal(restored.status.firstReady,false);assert.equal(restored.stored,false);
 document.getElementById("retry").onclick();console.log("RETRY",JSON.stringify(ep07.s1EvidenceStatus()));
 process.exit(0);
}catch(e){console.error(e);process.exit(1)}},250)
