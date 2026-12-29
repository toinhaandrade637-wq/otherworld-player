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
 const T=THREE,V=(...a)=>new T.Vector3(...a);
 Q.selectStation(6);Q.game.seek(911,{replay:true});let s=Q.game.currentState();Q.syncWorld(s,911);
 const m=Q.st[5].m,F=m.anchors.v61FlagEvidence,bank=m.anchors.s6BeamInspection47,part=F.railPieces[2].parent,cloth=F.cloth;
 const chartMeshes=[],others=[];bank.group.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();chartMeshes.push(o);}});
 const relevant=[m.upper.bank,...m.upper.pieces,m.lower.bank,...m.lower.pieces,Q.ship];
 for(const g of relevant)g.traverseVisible(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.geometry&&!o.material.transparent){for(let p=o;p;p=p.parent)if(p===bank.group)return;o.geometry.computeBoundingBox();others.push(o);}});
 const edgeCache=new Map();
 function edges(o){let data=edgeCache.get(o.geometry);if(data)return data;let v=o.geometry.attributes.position,ids=o.geometry.index,tri=ids?.count??v.count,out=[],seen=new Set();for(let i=0;i<tri;i+=3){let k=[ids?ids.getX(i):i,ids?ids.getX(i+1):i+1,ids?ids.getX(i+2):i+2];for(let j=0;j<3;j++){let a=k[j],b=k[(j+1)%3],h=Math.min(a,b)+','+Math.max(a,b);if(seen.has(h))continue;seen.add(h);out.push([V().fromBufferAttribute(v,a),V().fromBufferAttribute(v,b)])}}edgeCache.set(o.geometry,out);return out;}
 function edgeCross(a,b){const bounds=b.geometry.boundingBox.clone().applyMatrix4(b.matrixWorld),mat=b.material;if(Array.isArray(mat))return false;const old=mat.side;mat.side=T.DoubleSide;try{for(const [p,q] of edges(a)){let x=p.clone().applyMatrix4(a.matrixWorld),y=q.clone().applyMatrix4(a.matrixWorld);if(Math.max(x.x,y.x)<bounds.min.x||Math.min(x.x,y.x)>bounds.max.x||Math.max(x.y,y.y)<bounds.min.y||Math.min(x.y,y.y)>bounds.max.y||Math.max(x.z,y.z)<bounds.min.z||Math.min(x.z,y.z)>bounds.max.z)continue;let v=y.sub(x),l=v.length();if(l<.0001)continue;let ray=new T.Raycaster(x,v.normalize(),.0003,l-.0003);let hit=ray.intersectObject(b,false)[0];if(hit)return true;}}finally{mat.side=old;}return false;}
 const hits=[],broad=[],supports=[];
 Q.ship.updateWorldMatrix(true,true);m.group.updateWorldMatrix(true,true);const frames=[];
 for(let i=0;i<=120;i++)frames.push([i/120,900+i/120*3.8]);
 for(let i=1;i<=153;i++)frames.push([1,903.8+i/30]);
 frames.push([1,909],[1,912],[1,914],[1,920],[1,924.5]);
 for(let i=1;i<=33;i++)frames.push([1,924.5+i/30]);
 for(let i=1;i<=120;i++)frames.push([1-i/120,926.5+i/120*3.5]);
 for(let [p,t] of frames){
  m.update({variant:'v3',station:6,docked:true,dockProgress:p,elapsed:t},t);cloth.geometry.computeBoundingBox();edgeCache.delete(cloth.geometry);
  m.group.updateWorldMatrix(true,true);
  const b=chartMeshes.map(o=>new T.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
  const whole=new T.Box3();b.forEach(x=>whole.union(x));
  for(const other of others){
   let bb=new T.Box3().copy(other.geometry.boundingBox).applyMatrix4(other.matrixWorld);
   if(!whole.intersectsBox(bb))continue;
   for(let n=0;n<b.length;n++)if(b[n].intersectsBox(bb)){
    let c=chartMeshes[n];if(c.name.includes('clamp')||c.name.includes('triangulated support')){let own=false;for(let a=other;a;a=a.parent)if(a===part){own=true;break;}if(own&&!other.parent?.name.includes('flag'))continue;}broad.push({p,t,c:c.name,o:other.name,parent:other.parent?.name});
    if(edgeCross(c,other)||edgeCross(other,c))hits.push({p,t,c:c.name,o:other.name,parent:other.parent?.name});
   }
  }
 }
 const q={samples:frames.length,meshes:chartMeshes.length,foreign:others.length,broad:broad.length,hits:hits.length,firstHits:hits.slice(0,30),firstBroad:broad.slice(0,20)};
 if(process.env.EP07_QA_OUT){fs.mkdirSync(process.env.EP07_QA_OUT,{recursive:true});fs.writeFileSync(require('path').join(process.env.EP07_QA_OUT,'s6-mirror-sweep-v47.json'),JSON.stringify(q,null,2));}console.log(JSON.stringify(q,null,2));const assert=require('assert');assert.equal(q.samples,432);assert.equal(q.hits,0);process.exit(0);
},100);
