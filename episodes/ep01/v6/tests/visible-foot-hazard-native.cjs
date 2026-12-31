const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const base=process.env.EP01_ROOT||path.resolve(__dirname,'..'),T=require(path.join(base,'src/three.min.js'));global.window=global;global.THREE=T;global.self=global;global.location={search:''};global.Path2D=class {constructor(d){this.d=d;}};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)}}
global.document={addEventListener(){},createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
const C={group:new T.Group(),update:()=>{}}; /* Cat is outside this test scope; no collision or rendering claim. */global.EP01RiggedCat={build:()=>C};
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
for(const [,file] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)){
 if(file==='src/main.js'||file==='src/three.min.js')continue;
 const use=path.resolve(base,file);
 vm.runInThisContext(fs.readFileSync(use,'utf8'),{filename:file});
}
const L=EP01Layout,D=EP01Story,R=EP01ActorRealism,TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.Texture({width:512,height:320}))});
const W=buildEP01World(T,L,TX),V=EP01StageView.create(T,L,D,W,TX);V.thirdView.bind(V,W);EP01SofaGlass.mount(T,W,V.foil);EP01Residence.fitOut(T,W,V,TX);W.root.updateMatrixWorld(true);
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
function pose(t){let q=D.sample(t);V.render(q);W.root.updateMatrixWorld(true);return q;}
const main=fs.readFileSync(process.env.EP01_MAIN||path.join(base,'src/main.js'),'utf8'),source=main.slice(main.indexOf('function actualFootCrossing'),main.indexOf('function actualPalmBlock'));
const Space=EP01Space,candidate=new Function('T','stageView','Story','Space',source+';return actualFootCrossing')(T,V,D,Space);
function visibleCrossing(id,next,yaw) {
 const a=V.actors[id],rig=V.cast.native(a),delta=yaw===undefined?0:yaw-a.rotation.y,co=Math.cos(delta),si=Math.sin(delta),v=new T.Vector3();let best=null;
 for(const side of ['L','R']){
  const foot=rig['foot'+side],points=[];let sole=Infinity;
  foot.updateWorldMatrix(true,true);
  foot.traverse(m=>{if(!m.isMesh||!visible(m)||!m.geometry?.attributes?.position)return;const pos=m.geometry.attributes.position;for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);points.push({p:v.toArray(),name:m.name});sole=Math.min(sole,v.y)}});
  if(sole-D.floorHeight([a.position.x,a.position.z])>.003)continue;
  for(let {p,name} of points)if(p[1]<=sole+.0015){let x=p[0]-a.position.x,z=p[2]-a.position.z,q=[next[0]+co*x+si*z,next[1]-si*x+co*z],clear=Space.beltClearance(q);if(!best||clear<best.clearance)best={side,point:q,clearance:clear,soleY:sole,name};}
 }
 return best&&best.clearance<0?best:null;
}
const controls=[];
for(const [id,t,yaw] of [['aye',50,5.890486225480863],['cheng',1310,5.105088062083414],['ji',1310,4.71238898038469]]){
 pose(t);const a=V.actors[id],p0=a.position.clone(),q=[-5.877000000000001,1.07];let values=[];
 for(const [trial,shift,raise] of [['crossing',0,0],['clear',-.008,0],['deepCross',.009,0],['raised',0,.02]]){
  const p=[q[0]+shift,q[1]];a.position.set(p[0],D.floorHeight(p)+(p0.y-D.floorHeight([p0.x,p0.z]))+raise,p[1]);a.updateWorldMatrix(true,true);
  const fix=candidate(id,p,yaw),truth=visibleCrossing(id,p,yaw);
  assert.equal(!!fix,!!truth,id+' '+trial);
  if(fix)assert(Math.abs(fix.clearance-truth.clearance)<1e-12);
  if(trial==='clear'||trial==='raised')assert(!fix,id+' '+trial);
  if(trial==='deepCross')assert(fix,id+' '+trial);
  if(trial==='crossing')assert(fix,id+' actual visible foot must cross');
  values.push({trial,fix,truth});
 }
 controls.push({id,t,yaw,values});
}
const stateControls=[];
for(const [id,t,yaw] of [['aye',50,5.890486225480863],['cheng',1310,5.105088062083414],['ji',1310,4.71238898038469]]){
 for(const [trial,shift,raise,expect] of [['crossing',0,0,true],['clear',-.008,0,false],['raised',0,.02,false]]){
  pose(t);const a=V.actors[id],p0=a.position.clone(),p=[-5.877000000000001+shift,1.07];a.position.set(p[0],D.floorHeight(p)+(p0.y-D.floorHeight([p0.x,p0.z]))+raise,p[1]);a.rotation.y=yaw;a.updateWorldMatrix(true,true);
  const controller=new EP01FirstLive.FirstLive({footCrossing:candidate});
  controller.actors[id].p=p;controller.actors[id].lastSafe=[p[0]-.04,p[1]];controller.actors[id].allowDanger=true;
  const before=controller.game.elapsed;
  controller.afterRender();
  assert.equal(!!controller.game.out[id],expect,id+' '+trial+' actual callback');
  assert.equal(controller.game.elapsed,before);assert.equal(controller.game.getState().chipsIn,0);
  if(expect){assert(controller.pod.occupants[id]);assert(!controller.can(id));assert(controller.lastHazard.foot.clearance<0);}
  stateControls.push({id,trial,out:!!controller.game.out[id],eligible:controller.can(id),clockUnchanged:controller.game.elapsed===before,chips:controller.game.getState().chipsIn});
 }
}

console.log(JSON.stringify({scope:'actual native stage geometry, canvas pixel and cat host stubs; rigid pose translation near actual belt and actual FirstLive.afterRender guard; no browser movement or full acceptance',controls,stateControls},null,2));
