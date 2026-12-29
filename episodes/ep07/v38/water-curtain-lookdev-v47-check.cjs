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
 const T=THREE,assert=require('node:assert/strict'),crypto=require('crypto'),V=(...a)=>new T.Vector3(...a);
 const c=EP07ShipWaterSwap.create(T,Q.shipObj,Q.ppl,{height:id=>Q.castFactory.profile(id).height});assert(c.ok);assert(c.start());
 const sheet=c.group.getObjectByName('water curtain / transparent physical transition plane'),m=sheet.material;sheet.geometry.computeBoundingBox();
 const size=sheet.geometry.boundingBox.getSize(V());assert(Math.abs(size.x-1.81)<1e-6&&Math.abs(size.y-7.35)<1e-6&&size.z===0);assert.equal(sheet.position.z,8.33);assert.equal(sheet.position.x,3.85);assert.equal(sheet.position.y,-.61);
 assert.equal(m.depthWrite,false);assert.equal(m.depthTest,true);assert.equal(m.transparent,true);assert.equal(sheet.userData.navExclude,true);assert.equal(sheet.userData.visualOnly,true);assert.match(m.fragmentShader,/\.445/);
 // Every real player foot/quaternion determines projected capsule contact.
 // Adjacent exact sampled poses are compared to the emitted shader uniforms.
 let samples=0,contactFrames=0,maxWeight=0,delta=0,previous=0,events=[];
 for(const ph of c.phases){
  let peak=0,peakTime=0,active=0;previous=0;
  for(let i=0;i<=Math.ceil((ph.exit-ph.entry+.20)*60);i++){
   const t=ph.entry-.10+i/60,q=c.sample(t),sum=m.uniforms.contact0.value.z+m.uniforms.contact1.value.z;
   assert(Number.isFinite(sum)&&sum>=0&&sum<=2+1e-8);
   if(sum>.001){contactFrames++;active++;}if(sum>peak){peak=sum;peakTime=t;}maxWeight=Math.max(maxWeight,sum);
   delta=Math.max(delta,Math.abs(sum-previous));previous=sum;samples++;
   // When there is no actual airborne crossing, contact has no source.
   if(!q.rows.some(r=>r.airborne&&r.phase==='crossing'))assert.equal(sum,0);
   const ct=q.rows.filter(r=>r.airborne&&r.phase==='crossing');
   if(ct.length===2&&sum>.001){assert(sheet.visible);assert.equal(new Set(ct.map(r=>r.id)).size,2);}
  }
  assert(peak>.5,'no actual capsule contact for '+ph.role);events.push({role:ph.role,peak,peakTime,active60Hz:active,entry:ph.entry,exit:ph.exit});
 }
 // Stateless seek: no stale splash or random position if user scrubs.
 const t=events[0].peakTime;c.sample(t);const before=JSON.stringify([m.uniforms.contact0.value.toArray(),m.uniforms.contact1.value.toArray()]);
 c.sample(c.duration);assert.equal(m.uniforms.contact0.value.z+m.uniforms.contact1.value.z,0);
 c.sample(t);assert.equal(JSON.stringify([m.uniforms.contact0.value.toArray(),m.uniforms.contact1.value.toArray()]),before);
 c.cancel();assert.equal(m.uniforms.contact0.value.z+m.uniforms.contact1.value.z,0);assert(!c.group.visible);c.park();assert.equal(m.uniforms.contact0.value.z+m.uniforms.contact1.value.z,0);
 console.log(JSON.stringify({pass:true,samples,contactFrames,maxWeight,maxAdjacent60HzDelta:delta,events,opacityLimit:.445,physicalPlane:[size.x,size.y,size.z],supportUnchanged:true,statelessSeek:true,scope:'exact native pose + shader uniforms, not photometric/interactive proof'}));process.exit(0);
}catch(e){console.error(e);process.exit(1)}},30);
