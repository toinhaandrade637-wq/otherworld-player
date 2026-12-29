global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh,loadStation};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{try{
 const T=THREE,assert=require('node:assert/strict'),V=(...a)=>new T.Vector3(...a),ray=new T.Raycaster(),M=new T.Matrix4(),stats={faces:0,boards:0,points:0,miss:[],maxDrop:0,drains:[]};
 Q.loadStation(1);const st=Q.st[0];
 for(const face of ['A','B']){
  const g=st[face].group;g.updateWorldMatrix(true,true);stats.faces++;
  const ms=[];g.traverseVisible(o=>{if(o.isInstancedMesh&&o.material?.name?.startsWith('S1 V17 true fitted wharf boards'))ms.push(o)});
  assert(ms.length===4,face+' actual platform board batches '+ms.length);
  for(const m of ms){stats.boards+=m.count;const BBox=m.boundingBox.clone();const d=V(0,-1,0).transformDirection(g.matrixWorld),data=[];
   // Sample distinct actual board instances at regular indices. Across both
   // long-side and butt-end joints, including exact joint coordinates, ray
   // support must be a real upper surface and no >5mm unsupported groove.
   for(let k=0;k<16;k++){
    const i=Math.floor((k+.5)*m.count/16);m.getMatrixAt(i,M);
    const c=V(0,.5,0).applyMatrix4(M),p=V(),q=V(),sc=V();M.decompose(p,new T.Quaternion(),sc);
    for(let axis of ['x','z'])for(let sign of [-1,1]){
     const edge=c.clone();edge[axis]+=sign*sc[axis]*.5;
     if(edge.x<BBox.min.x+.015||edge.x>BBox.max.x-.015||edge.z<BBox.min.z+.015||edge.z>BBox.max.z-.015)continue;
     for(let dx of [-.005,-.002,0,.002,.005]){
      const local=edge.clone();local[axis]+=dx;const start=m.localToWorld(local.clone()).addScaledVector(d,-.15);ray.set(start,d);ray.near=.001;ray.far=.17;
      const h=ray.intersectObject(m,false)[0];stats.points++;
      if(!h){stats.miss.push({face,name:m.material.name,i,axis,dx,edge:edge.toArray(),code:'no_support'});continue;}
      const drop=h.distance-.15;stats.maxDrop=Math.max(stats.maxDrop,drop);
      if(drop>.0055||drop<-.001)stats.miss.push({face,name:m.material.name,i,axis,dx,drop,code:'bad_elevation'});
     }
    }
   }
  }
  const w=st[face].anchors.v41FishingShedDrain;assert(w&&w.gutter[3]>w.gutter[4]&&w.pipe[2]>w.splash[1]);
  const o=g.localToWorld(V(w.splash[0],w.splash[1]+.14,w.splash[2])),d=V(0,-1,0).transformDirection(g.matrixWorld),objs=[];
  g.traverseVisible(m=>{if(m.isMesh&&!m.userData.navExclude&&m.material?.opacity>.5)objs.push(m)});
  ray.set(o,d);ray.near=.001;ray.far=.20;const q=ray.intersectObjects(objs,false)[0];
  assert(q,'actual splash apron support');const local=g.worldToLocal(q.point.clone());stats.drains.push({face,gradeM:w.gutter[3]-w.gutter[4],outletClearanceM:w.pipe[2]-local.y,splashHitDeltaM:local.y-w.splash[1]});
 }
 console.log(JSON.stringify(stats));assert.equal(stats.miss.length,0);process.exit(0);
}catch(e){console.error(e);process.exit(1)}},30);
