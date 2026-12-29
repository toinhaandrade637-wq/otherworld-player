global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{try{
 const assert=require('node:assert/strict'),T=THREE,V=(...a)=>new T.Vector3(...a);
 ep07.reviewScene(6,2);const s=Q.st[4],m=s.m,anchor=s.B.anchors.s5BackStairPigment,chain=m.anchors.s5V61PaintChain;
 assert(anchor&&chain);
 const gates=[];for(let t of [734.9,735,735.2,740,745,750,1620]){
 Q.game.seek(t,{replay:true});Q.syncWorld(Q.game.currentState(),t);s.mg.updateWorldMatrix(true,true);
 gates.push({t,shore:anchor.group.visible,rail:chain.bankRailFilms.every(x=>x.visible),coupler:chain.joins.every(x=>x.visible),bridgePaint:m.anchors.v61RedRail.paintFilms.every(x=>x.visible)});
 }
 console.log('gating',JSON.stringify(gates),JSON.stringify({parent:m.group.parent?.name,found:m.group.parent?.getObjectByName('s5_back_stair_pigment_attached')?.uuid,uuid:anchor.group.uuid,anchorParent:anchor.group.parent?.name,anchorParentParent:anchor.group.parent?.parent?.name}));
 assert(gates[1].shore&&gates[1].rail&&gates[1].coupler&&gates[1].bridgePaint);
 Q.game.seek(735.2,{replay:true});Q.syncWorld(Q.game.currentState(),735.2);s.mg.updateWorldMatrix(true,true);
 const ray=new T.Raycaster(),results={supportPts:0,failed:[],maxOffset:0,chainJoints:[]};
 const roots=[];s.B.group.traverse(o=>{if(o.isMesh&&!o.userData.navExclude&&o.visible)roots.push(o)});
 for(const r of anchor.trace){let A=V(...r.start),B=V(...r.end),N=V(...r.normal),W=new T.Vector3().crossVectors(N,B.clone().sub(A)).normalize();
  for(let f of [.04,.2,.5,.8,.96])for(let k of [-.65,0,.65]){
   const base=A.clone().lerp(B,f).addScaledVector(W,r.halfWidth*k),world=s.B.group.localToWorld(base.clone()),normal=N.clone().transformDirection(s.B.group.matrixWorld);
   ray.set(world.clone().addScaledVector(normal,.012),normal.clone().negate());ray.far=.03;ray.near=0;
   const hit=ray.intersectObjects(roots,false)[0];results.supportPts++;
   if(!hit||Math.abs(hit.distance-.012)>.004)results.failed.push({kind:r.kind,base:base.toArray(),hit:hit?.object.name,dist:hit?.distance});
   else results.maxOffset=Math.max(results.maxOffset,Math.abs(hit.distance-.012));
  }
 }
 function fitFilm(film,rod){const pos=film.geometry.attributes.position;for(let i=0;i<pos.count;i+=3){
  const pt=V().fromBufferAttribute(pos,i),radial=V(pt.x,0,pt.z).normalize(),world=rod.localToWorld(pt.clone()),normal=radial.transformDirection(rod.matrixWorld);ray.set(world.clone().addScaledVector(normal,.010),normal.clone().negate());ray.far=.018;ray.near=0;
  const q=ray.intersectObject(rod,false)[0];results.supportPts++;if(!q||q.distance<.009||q.distance>.013)results.failed.push({kind:film.name,i,d:q?.distance});else results.maxOffset=Math.max(results.maxOffset,Math.abs(q.distance-.010));
 }}
 for(let i=0;i<chain.joins.length;i++)fitFilm(chain.joinPaint[i],chain.joins[i]);fitFilm(chain.bankRailFilms[0],chain.bankRail);fitFilm(chain.bankRailFilms[1],chain.endRail);
 // Actual bank-deck surface under every authored smear sample. Exclude other
 // film meshes; use only existing bank boards and slab (paint does not score).
 let bank=[];m.lower.bank.traverse(o=>{if(o.isMesh&&!o.userData.navExclude&&o!==chain.bankRail&&o!==chain.endRail&&o.visible)bank.push(o)});
 for(const film of chain.bankDeckRubs){const p=film.geometry.attributes.position;for(let i=0;i<p.count;i+=3){
  const q=film.localToWorld(V().fromBufferAttribute(p,i)),normal=V(0,1,0).transformDirection(m.lower.bank.matrixWorld);ray.set(q.clone().addScaledVector(normal,.006),normal.clone().negate());ray.near=0;ray.far=.018;
  const h=ray.intersectObjects(bank,false)[0];results.supportPts++;if(!h||Math.abs(h.distance-.0072)>.003)results.failed.push({kind:film.name,i,d:h?.distance,hit:h?.object.name});else results.maxOffset=Math.max(results.maxOffset,Math.abs(h.distance-.006));
 }}
 console.log('support-before-seat',JSON.stringify({tested:results.supportPts,maxOffset:results.maxOffset,failedCount:results.failed.length,failed:results.failed.slice(0,20)}));
 const nativeRails=[0,1,2].map(i=>m.lower.pieces[i].getObjectByName(i===2?'S5 real paint contact tube':'S5 real lower rail contact tube '+i));assert(nativeRails.every(Boolean));
 function insideRod(p,rod){const v=rod.worldToLocal(p.clone()),G=rod.geometry.parameters;return Math.hypot(v.x,v.z)<=G.radiusTop+.001&&Math.abs(v.y)<=G.height/2+.002}
 for(let i=0;i<2;i++){const o=chain.joins[i],h=o.geometry.parameters.height*.5,A=o.localToWorld(V(0,-h+.002,0)),B=o.localToWorld(V(0,h-.002,0)),ok=insideRod(A,nativeRails[i])&&insideRod(B,nativeRails[i+1]);results.chainJoints.push({i,ok});if(!ok)results.failed.push({kind:'coupler does not seat',i})}
 // Fixed exterior rail overlaps the non-folding shore cap rail at z~20.
 const end=chain.bankRail.localToWorld(V(0,-chain.bankRail.geometry.parameters.height*.5+.004,0));const railSeat=insideRod(end,nativeRails[0]);results.chainJoints.push({fixedBank:railSeat});if(!railSeat)results.failed.push({kind:'fixed bank rail does not seat'})
 console.log(JSON.stringify({supportPts:results.supportPts,maxOffsetM:results.maxOffset,failedCount:results.failed.length,failed:results.failed.slice(0,25),chainJoints:results.chainJoints,scope:'actual island surfaces, bank boards, real rail seating and visible staging only'}));assert.equal(results.failed.length,0);
 process.exit(0);
 }catch(e){console.error(e);process.exit(1)}},30)
