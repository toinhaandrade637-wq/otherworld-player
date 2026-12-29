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

vm.runInThisContext(fs.readFileSync('src/voyage-dock-route-data-v42.js','utf8'));
const T=THREE,V=(...p)=>new T.Vector3(...p),RM=EP07ActorRouteMotion,ship=Q.shipObj.group,D=EP07ReceiverRouteData,report={segments:0,points:0,midpoints:0,rows:[],errors:[]},data={};
const keys={1:['A-Mirror','B-Original'],2:['A-Original','B-Mirror'],3:['A-Mirror','B-Original'],4:['A-Original','B-Mirror'],5:['A-Mirror','B-Original']};
for(const [id0,list] of Object.entries(keys)){const id=+id0;Q.selectStation(id,true);Q.game.seek((id-1)*180+8,{replay:true});Q.syncWorld(Q.game.currentState(),0);const S=Q.st[id-1];ship.updateWorldMatrix(true,true);S.mg.updateWorldMatrix(true,true);
 for(const k of list){const [f,circuit]=k.split('-'),sign=f==='A'?1:-1,layer=sign===1?'upper':'lower',h=sign===1?1.25:-2.45,key=id+'-'+k,frame=new T.Group();frame.scale.y=sign;ship.add(frame);frame.updateWorldMatrix(true,true);
 const nav=EP07IslandNav.create(T,frame,{extraGroups:[ship,S.mg],radius:.25,height:1.83,minHeight:0,step:.085,maxSlope:38,bounds:[-2,5,6.5,10.6]});
 const hw=Q.recipientGrips41.get(layer,circuit.toLowerCase()),a=ship.worldToLocal(hw.anchor.getWorldPosition(V())),grip=[a.x,h+sign*.008,a.z+.44];
 const segments=['grip'];if(id===1)segments.push('dry-grip');if(id===2&&f==='A')segments.push('wet-grip');if(id===4)segments.push('step-grip');
 for(const seg of segments){const name=key+':'+seg,old=D[name],errors=[];assertExists(old,name);
 const project=p=>{const q=nav.legal(p[0],p[1]*sign,p[2]);if(!q.ok){errors.push({phase:'project',p,q});return p;}return[q.position[0],q.position[1]*sign,q.position[2]];};let route;
 if(seg==='grip')route=RM.routeFromSamples(EP07VoyageDockRouteData[key]);
 else{let closest=0,dist=Infinity;for(let i=0;i<old.length;i++){const d=V(...old[i]).distanceTo(V(...grip));if(d<dist){dist=d;closest=i;}}
 let cut=closest,walk=0;while(cut>0&&walk<.30){walk+=V(...old[cut]).distanceTo(V(...old[cut-1]));cut--;}
 const pre=old[Math.max(0,cut-1)],start=old[cut],tail=RM.build([pre,start,grip],{corner:.035,sampleStep:.025,project}).points;route=RM.routeFromSamples(old.slice(0,Math.max(0,cut-1)).concat(tail));}
 for(let i=0;i<route.points.length;i++){const p=route.points[i],q=nav.legal(p[0],p[1]*sign,p[2]);report.points++;if(!q.ok)errors.push({phase:'point',p,q});if(i){const pre=route.points[i-1],m=p.map((x,j)=>(x+pre[j])*.5),r=nav.legal(m[0],m[1]*sign,m[2]);report.midpoints++;if(!r.ok)errors.push({phase:'midpoint',m,q:r});}}
 const windows=seg==='dry-grip'?.72:seg==='wet-grip'?2.9:seg==='step-grip'?1.55:2.2,tm=RM.timing(route.length,1.65,.25),startErr=V(...route.points[0]).distanceTo(V(...old[0])),endErr=V(...route.points.at(-1)).distanceTo(V(...grip));
 if(tm.duration>windows+1e-6)errors.push({phase:'timing',duration:tm.duration,windows});
 if(startErr>.002||endErr>.002)errors.push({phase:'endpoint',startErr,endErr});
 const row={name,old:old.at(-1),actual:route.points.at(-1),start:route.points[0],length:route.length,duration:tm.duration,windows,startErr,endErr,errors:errors.length};
 report.segments++;report.rows.push(row);if(errors.length)report.errors.push({name,count:errors.length,first:errors.slice(0,4)});else data[key+':native-'+seg+'47']=route.points;console.log('SEGMENT',JSON.stringify(row));
 }
 ship.remove(frame);
 }
}
console.log('SUMMARY',JSON.stringify(report));fs.writeFileSync(process.env.EP07_QA_OUTFILE||'candidate-v47-detailed-native-routes.js','/* V47 verified actual native transfer endpoint routes, preserve evidence start points. */\nObject.assign(globalThis.EP07ReceiverRouteData,'+JSON.stringify(data)+');\n');process.exit(report.errors.length?1:0);
function assertExists(v,n){if(!v||!v.length)throw Error('missing detailed route '+n);}
}catch(e){console.error(e);process.exit(1)}},25);
