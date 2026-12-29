global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={tick38,paint(){applyMirrorFrame(performance.now());syncWorld(state,state.elapsed);applyOpeningGateActors();pose38();cam.updateMatrixWorld(true)},rows:()=>openingGatePose?.rows.length,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{try{
 const a=require('node:assert/strict'),P=ep07.track38,L=P.list(),list=L.filter(p=>p.shot==='voyage42');a.equal(L.filter(p=>p.shot!=='voyage42').length,83);a.equal(list.length,11);a.deepEqual(list.map(x=>x.id),[83,84,85,86,87,88,89,90,91,92,93]);
 // Actual sync API creates a pending state even when data has not loaded.
 a(P.start(list[0].id));a(P.state()?.voyageLoading);P.stop();a.equal(P.state(),null);
 for(const f of ['voyage-dock-route-data-v42','voyage-white-route-data-v42','voyage-interval-v42','voyage-white-v42','voyage-series-v42'])vm.runInThisContext(fs.readFileSync('src/'+f+'.js','utf8'),{filename:f+'.js'});
 let n=0,report=[];
 for(const p of list){const before=JSON.stringify(Q.game.currentState());a(P.start(p.id),p.title);a.equal(P.state()?.voyageLoading,false);a.equal(P.flip(),false);a.equal(P.state().dual,false);
  for(const fraction of [0,.43,1,.16]){P.seek(p.duration*fraction);Q.paint();const st=P.state();a.equal(st.voyageError,null,JSON.stringify({p:p.id,st}));a(Math.abs(st.t-p.duration*fraction)<1e-5);a(ep07.cam.position.toArray().every(Number.isFinite));n++;}
  a.equal(JSON.stringify(Q.game.currentState()),before,'non-scoring game state changed');report.push({id:p.id,title:p.title,stage:P.state().voyageStage});P.stop();a.equal(P.state(),null);
 }
 console.log(JSON.stringify({legacy:83,new:list.length,samples:n,pendingCancel:true,report}));process.exit(0);
}catch(e){console.error(e);process.exit(1)}},250);
