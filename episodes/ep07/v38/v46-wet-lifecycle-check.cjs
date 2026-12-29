/* HISTORICAL ONLY: first V44 P0 anti-blank-wall fix while the default
 * dock overview selected the old attic route point. The final V44 correctly
 * starts dock walking on the real shoreline landmark instead.
 * Use ordinary-dock-landmark-v44-check.cjs for production regression.
 * Only run --historical-snapshot on the archived intermediate source.
 */
global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});function addEvt(typ,fn){(this.events??={})[typ]??=[];this.events[typ].push(fn)}; const el=()=>new Proxy({events:{},addEventListener:addEvt,removeEventListener:no,width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],events:{},addEventListener:addEvt,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={cam,renderer,getWalkSpec,walkSpawnIsland,enterScope,camKey:()=>camKey,crewWindow61,actorBlocking61,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,walker,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
if(name==='main.js')code=code.replace('window.ep07.islandWalk=EP07IslandWalkUI.mount({','window.ep07.islandWalk=QA_mount({');if(name==='main.js')global.QA_mount=api=>{global.QA_walkAPI=api;return EP07IslandWalkUI.mount(api)};
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}




setTimeout(async()=>{try{const assert=require('assert'),Q=window.Q;Q.selectStation(2,true);Q.changeMode('upper');const sync=t=>{Q.game.seek(t,{replay:true});Q.syncWorld(Q.game.currentState(),t);ep07.scene.updateMatrixWorld(true);};const read=()=>{let g=Q.ship.getObjectByName('S2 actual sleeve wet contact and released water');return{active:g?.visible,drop:g?.getObjectByName('S2 released sleeve water')?.visible,bead:g?.getObjectByName('S2 rail water bead')?.visible,status:ep07.wetRailV46?.status?.phase,reason:ep07.wetRailV46?.status?.reason,docked:Q.game.currentState().docked,elapsed:Q.game.currentState().elapsed};};const log=[];
sync(190.12);let pre=read();assert(pre.active&&pre.drop&&pre.status==='released');log.push(['drop',pre]);
sync(220);let a=read();assert(!a.active&&!a.drop&&!a.bead&&a.reason==='inactive');log.push(['same station depart',a]);
sync(190.12);a=read();assert(a.active&&a.drop);log.push(['seek back',a]);
const fig=document.getElementById('figures');fig.onclick();a=read();assert(!a.active&&!a.drop);sync(190.12);assert(!read().active);log.push(['hide figures',read()]);
fig.onclick();sync(190.12);a=read();assert(a.active&&a.drop);log.push(['show figures',a]);
sync(185);a=read();assert(a.active&&!a.drop&&!a.bead);log.push(['rewind before contact',a]);
sync(190.12);assert(read().drop);Q.setCamera('dock',true);const ok=await ep07.openWalkAtCamera();Q.syncWorld(Q.game.currentState(),190.12);a=read();assert(ok&&ep07.islandWalkState().active&&!a.active&&!a.drop);log.push(['actual ordinary walk entered',a]);ep07.closeWalk();sync(190.12);a=read();assert(a.active&&a.drop);log.push(['ordinary walk exit / seek',a]);
sync(370);a=read();assert(!a.active&&!a.drop&&!a.bead);log.push(['change station',a]);
console.log(JSON.stringify({pass:true,log},null,2));process.exit(0)}catch(e){console.error(e);process.exit(1)}},10);