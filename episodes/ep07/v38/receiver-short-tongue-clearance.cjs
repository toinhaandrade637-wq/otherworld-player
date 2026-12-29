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
 const assert=require('node:assert/strict'),T=THREE,V=(...a)=>new T.Vector3(...a);
 const existing=Q.ship.getObjectByName('V40 ship-owned receiver short toe platform');if(existing)existing.visible=false;const toe=EP07ShipReceiverShortTongue.build(T,Q.ship),hits=[],all={frames:0,ray:0,maxRayErr:0,comparisons:0,triangles:0};
 const ray=new T.Raycaster(),tri=new T.Triangle(),bbox=new T.Box3(),mat=new T.Matrix4();
 const groupMeshes=g=>{let o=[];g.traverseVisible(q=>{if(q.isMesh&&q.material?.opacity>.5&&!q.userData?.navExclude)o.push(q)});return o;};
 function broad(o){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);}
 for(let station of [1,5]){
   Q.loadStation(station);const st=Q.st[station-1];let stop=station===1?1080:720;
   Q.game.seek(stop+20,{replay:true});Q.syncWorld(Q.game.currentState(),stop+20);
   for(let k=0;k<=600;k++){
    let t=k*.05,time=stop+t,pro=Math.min(1,t/3.8,(30-t)/3.5);st.m.update({variant:"v3",station,docked:true,dockProgress:pro,route:"lower",visit:station===1?2:1,elapsed:time,auto:true,evidence:1},time);
    // The actual native state drives the moving bridge. Ship matrix follows actual current berth.
    toe.update('v3',station,t);toe.group.updateWorldMatrix(true,true);st.m.group.updateWorldMatrix(true,true);all.frames++;
    const bridge=st.m;
    if(t>=25.9&&t<=28.9){
      for(const face of toe.faces)for(let x of [-.45,.45,1.16])for(let z of [7.55,8.05]){
       const d=face.face==='A'?1:-1,base=face.face==='A'?1.25:-2.45,origin=Q.ship.localToWorld(V(x,base+d*.50,z)),dir=V(0,-d,0).transformDirection(Q.ship.matrixWorld);
       ray.set(origin,dir);ray.far=1;const h=ray.intersectObject(face.walking,false)[0];all.ray++;
       if(!h){hits.push({kind:'unsupported toe',station,t,face:face.face,x,z});continue;}
       all.maxRayErr=Math.max(all.maxRayErr,Math.abs(h.distance-.492));
      }
    }
    for(const face of toe.faces){const b=face.face==='A'?bridge.upper:bridge.lower,ms=groupMeshes(b.pieces[2]);const platform=groupMeshes(face.deck).map(o=>({o,bb:broad(o),inverse:o.matrixWorld.clone().invert()}));
     for(const a of ms){const ab=broad(a);for(const p of platform){if(!ab.intersectsBox(p.bb))continue;all.comparisons++;const g=a.geometry,idx=g.index?.array,pos=g.attributes.position;const n=idx?.length??pos.count;mat.multiplyMatrices(p.inverse,a.matrixWorld);const pb=p.o.geometry.boundingBox.clone().expandByScalar(-.001);
      for(let j=0;j<n;j+=3){tri.a.fromBufferAttribute(pos,idx?idx[j]:j).applyMatrix4(mat);tri.b.fromBufferAttribute(pos,idx?idx[j+1]:j+1).applyMatrix4(mat);tri.c.fromBufferAttribute(pos,idx?idx[j+2]:j+2).applyMatrix4(mat);all.triangles++;
       if(pb.intersectsTriangle(tri)){hits.push({kind:'bridge/platform',station,t,face:face.face,platform:p.o.name,bridge:a.name||a.geometry.type,progress:pro});break;}
      }
     }}
    }
   }
 }
 console.log(JSON.stringify({all,hitCount:hits.length,hitFirst:hits.slice(0,25),hitByPart:hits.reduce((r,h)=>{const key=h.station+'|'+h.t+'|'+h.platform;r[key]=(r[key]||0)+1;return r;},{})}));process.exit(hits.length?1:0)
}catch(e){console.error(e);process.exit(1)}},30);
