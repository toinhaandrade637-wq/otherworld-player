process.chdir(__dirname);
global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,crewWindow61,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,recipientGrips41,centralTransfer,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{try{
vm.runInThisContext(fs.readFileSync('src/voyage-dock-route-data-v42.js','utf8'));const T=THREE,V=(...a)=>new T.Vector3(...a),RM=EP07ActorRouteMotion,ship=Q.shipObj.group,report={routes:0,samples:0,midpoints:0,errors:[],maxFootErr:0,changed:[]},data={};
for(let id=1;id<=6;id++){Q.selectStation(id,true);Q.game.seek((id-1)*180+8,{replay:true});Q.syncWorld(Q.game.currentState(),0);const S=Q.st[id-1];ship.updateWorldMatrix(true,true);S.mg.updateWorldMatrix(true,true);
for(const face of ['A','B']){const sign=face==='A'?1:-1,layer=sign===1?'upper':'lower',h=sign===1?1.25:-2.45,frame=new T.Group();frame.scale.y=sign;ship.add(frame);frame.updateWorldMatrix(true,true);
 const nav=EP07IslandNav.create(T,frame,{extraGroups:[ship,S.mg],radius:.25,height:1.83,minHeight:0,step:.085,maxSlope:38,bounds:[-2,5,6.5,10]});
 for(const circuit of ['Original','Mirror']){const key=id+'-'+face+'-'+circuit,g=ship.worldToLocal(Q.recipientGrips41.get(layer,circuit.toLowerCase()).anchor.getWorldPosition(V())),grip=[g.x,h+sign*.008,g.z+.44],stage=[1.96,h+sign*.008,8.05],old=globalThis.EP07VoyageDockRouteData?.[key];

 const prev=V(...old.at(-1)),delta=prev.distanceTo(V(...grip)),errors=[];
 const project=p=>{const q=nav.legal(p[0],p[1]*sign,p[2]);if(!q.ok){errors.push({p,q});return p;}return[q.position[0],q.position[1]*sign,q.position[2]];};
 let route;
 if(delta<=.002)route=RM.routeFromSamples(old);
 else {
  // Do not walk to obsolete window and turn back. Preserve already validated
  // approach up to a short arc before its closest passage to current grip,
  // then connect continuously to the real new grip. This changes only the
  // stale tail; both endpoints and all connector samples come from actual nav.
  let closest=0,dist=Infinity;for(let i=0;i<old.length;i++){const d=V(...old[i]).distanceTo(V(...grip));if(d<dist){dist=d;closest=i;}}
  let cut=closest,walk=0;while(cut>0&&walk<.30){walk+=V(...old[cut]).distanceTo(V(...old[cut-1]));cut--;}
  const pre=old[Math.max(0,cut-1)],start=old[cut],tail=RM.build([pre,start,grip],{corner:.035,sampleStep:.025,project}).points;
  const merged=old.slice(0,Math.max(0,cut-1)).concat(tail);route=RM.routeFromSamples(merged);
 }
 for(let i=0;i<route.points.length;i++){const p=route.points[i],q=nav.legal(p[0],p[1]*sign,p[2]);report.samples++;if(!q.ok)errors.push({p,q});else report.maxFootErr=Math.max(report.maxFootErr,Math.abs(q.position[1]*sign-p[1]));if(i){const prev=route.points[i-1],m=p.map((v,j)=>(v+prev[j])*.5),r=nav.legal(m[0],m[1]*sign,m[2]);report.midpoints++;if(!r.ok)errors.push({p:m,q:r});}}
 if(!errors.length)data[key]=route.points;report.routes++;
 if(delta>.002){const oldLength=RM.routeFromSamples(old).length,newLength=route.length,timing=RM.timing(newLength,1.65,.25),windows=(id===1||id===5)?[28.85-(id===1?24.5:26.05),28.85-26.05]:id===4?[26.14-23.30,26.14-24.05]:[26.14-22.80];
 report.changed.push({key,old:old.at(-1),actualGrip:grip,final:route.points.at(-1),delta,oldLength,newLength,duration:timing.duration,windows,within:windows.every(w=>timing.duration<=w+1e-6),errors:errors.length});}if(errors.length)report.errors.push({key,n:errors.length,first:errors.slice(0,3)});}
 ship.remove(frame);console.log('FACE',id,face,JSON.stringify({valid:Object.keys(data).filter(k=>k.startsWith(id+'-'+face)),errors:report.errors.filter(z=>z.key.startsWith(id+'-'+face))}));
}}
console.log(JSON.stringify({...report,errorCount:report.errors.length}));if(process.argv.includes('--emit'))fs.writeFileSync((process.env.EP07_QA_OUTFILE||'candidate-dock-route-s1.js'),'/* Actual window approach route, no key or scoring. */\n(function(G){G.EP07VoyageDockRouteData='+JSON.stringify(data)+';})(globalThis);\n');process.exit(report.errors.length?1:0)
}catch(e){console.error(e);process.exit(1)}},25);
