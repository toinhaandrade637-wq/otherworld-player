global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={tick38,paint(){applyMirrorFrame(performance.now());syncWorld(state,state.elapsed);applyOpeningGateActors();pose38();cam.updateMatrixWorld(true)},rows:()=>openingGatePose?.rows.length,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}
setTimeout(()=>{
 const a=require('node:assert/strict'),P=ep07.track38,all=P.list(),L=all.slice(0,83);
 a.equal(all.length,95);a.equal(all.filter(x=>x.shot==='beam-eye47').length,1);a.equal(all.slice(83).filter(x=>x.shot==='voyage42').length,11);a.equal(L.length,83);a.equal(new Set(L.map(x=>x.ch)).size,12);
 let n=0;
 for(const p of L){
  a.ok(P.start(p.id),p.title);
  const times=p.detail?[.4]:[0,.28,.92,.16,1];
  for(let f of times){
   const t=f*p.duration;P.seek(t);
   Q.paint();a.ok(ep07.cam.position.toArray().every(Number.isFinite));
   a.ok(Math.abs(P.state().t-t)<1e-5);
   if(p.shot==='keycustody'){a.ok(Math.abs(Q.game.currentState().elapsed-p.at)<.001);a.equal(P.flip(),false);a.ok(ep07.keyCustodyStatus()?.certified===false);}
   else if(p.shot==='scanoptic41'){a.equal(P.flip(),false);a.equal(P.state().dual,false);a.ok(Q.game.currentState().elapsed>=735&&Q.game.currentState().elapsed<736);}
   else if(p.station){
    a.ok(Math.abs(Q.game.currentState().elapsed-(p.at+t))<.001);
    const face=P.state().face;P.flip();Q.paint();
    a.notEqual(face,P.state().face);a.equal(t,P.state().t);
    a.equal(Math.sign(ep07.cam.up.y),face==='upper'?-1:1);
    if(p.shot==='receive'){
     const s=Q.game.currentState(),c=Q.crewWindow61(s,true),k=EP07Game.PLAYERS.findIndex(x=>x.id===p.receiver);
     for(let i of [k,k+6]){
      const m=Q.actorBlocking61(c,k,p.receiver,i>=6,s,Q.st[p.station-1]);
      const w=Q.ship.localToWorld(m.foot.clone()),pos=Q.ppl[i].getWorldPosition(new THREE.Vector3());
      a.ok(w.distanceTo(pos)<.18,p.title+' '+w.distanceTo(pos));a.ok(Q.ppl[i].visible);
      if(m.lo===(P.state().face==='lower')){
       for(let h of [0,1.74]){
        const v=w.clone();v.y+=h*(m.lo?-1:1);v.project(ep07.cam);
        a.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z>0&&v.z<1,JSON.stringify(v));
       }
      }
     }
    }
   }
   if(p.shot==='palm')a.equal(!!ep07.stage5RealPalmState()?.contact?.ok,t>1.21);
   if(['swap','gate'].includes(p.shot))a.equal(Q.rows(),p.shot==='gate'&&t<8.9?6:12);
   n++;
  }
  if(!p.detail){
   a.equal(P.state().playing,false);P.toggle();a.equal(P.state().t,0);P.speed(.5);Q.tick38(.1);a.equal(P.state().t,.05);P.toggle();Q.tick38(.1);a.equal(P.state().t,.05);
  }
  P.stop();a.equal(P.state(),null);console.log('ok',p.id,p.title);
 }
 console.log('PASS',L.length,n);process.exit(0);
},250);
