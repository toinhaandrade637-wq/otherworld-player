process.chdir(__dirname);
global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={voyageFrame:()=>voyageFrame42,mode:()=>mode,tick38,paint(){applyMirrorFrame(performance.now());syncWorld(state,state.elapsed);applyOpeningGateActors();pose38();cam.updateMatrixWorld(true)},rows:()=>openingGatePose?.rows.length,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{try{
 const a=require('node:assert/strict'),P=ep07.track38,p=P.list().find(q=>q.voyageKind==='complete'),T=THREE;
 for(const f of ['voyage-dock-route-data-v42','voyage-white-route-data-v42','voyage-interval-v42','voyage-white-v42','voyage-series-v42'])vm.runInThisContext(fs.readFileSync('src/'+f+'.js','utf8'),{filename:f+'.js'});
 a(P.start(p.id));let rows=[];
 const stops=(process.argv[2]||"0,1,2,3,4,5,6,9").split(",").map(Number);
 for(const stop of stops)for(const u of [.5,5.2,12,25,29]){
  P.seek(stop*180+u);Q.paint();const q=Q.voyageFrame(),station=q.station,target=q.rows.find(x=>x.id.startsWith('orig:')&&x.stationRole==='receiver'),focus=P.state().voyageCameraFocus;
  a.equal(focus.role,target.id);a.equal(focus.face,target.face);a.equal(Q.mode(),target.face);a.equal(Math.sign(ep07.cam.up.y),target.face==='lower'?-1:1);
  const sign=target.face==='lower'?-1:1,chest=target.foot.clone().add(new T.Vector3(0,sign*1.34,0)),head=target.foot.clone().add(new T.Vector3(0,sign*1.64,0));
  const eye=ep07.cam.position.clone(),points=[chest,head];let tests=[];
  for(const v of points){const dir=v.clone().sub(eye),dist=dir.length(),ray=new T.Raycaster(eye,dir.normalize(),.04,Math.max(.04,dist-.10)),candidates=[],bb=new T.Box3();
   for(const root of [Q.ship,Q.st[station-1]?.mg,Q.st[station-1]?.up,Q.st[station-1]?.dn]){if(!root)continue;root.updateWorldMatrix(true,true);root.traverseVisible(o=>{if(!o.isMesh||!o.geometry||o.userData?.visualOnly||o.material?.transparent||o.material?.opacity<.8||/wake|spray|ghost|projection|screen|photo|film|shadow/i.test(o.name))return;
     const b=o.isInstancedMesh?(o.boundingBox||(o.computeBoundingBox(),o.boundingBox)):(o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox));if(b&&ray.ray.intersectsBox(bb.copy(b).applyMatrix4(o.matrixWorld)))candidates.push(o);});}
   const hit=ray.intersectObjects(candidates,false).find(h=>h.distance<dist-.10),screen=v.clone().project(ep07.cam);tests.push({ndc:screen.toArray(),hit:hit?{name:hit.object.name,dist:hit.distance}:null});
  }
  const visible=tests.some(x=>!x.hit&&Math.abs(x.ndc[0])<=1&&Math.abs(x.ndc[1])<=1&&x.ndc[2]>=-1&&x.ndc[2]<=1);
  rows.push({station,visit:q.visit,u,focus,local:target.local,visible,tests});console.log(JSON.stringify(rows.at(-1)));
 }
 P.stop();console.log('RESULT',rows.length,rows.filter(x=>x.visible).length,'external',rows.filter(x=>x.focus.kind==='recipient-exterior'&&x.visible).length,rows.filter(x=>x.focus.kind==='recipient-exterior').length);a.equal(rows.length,5*stops.length);a.equal(rows.filter(x=>x.visible).length,rows.length);process.exit(0);
}catch(e){console.error(e);process.exit(1)}},250);
