// Run with node mechanism_candidate_test.js <three.min.js> <baseline mechanisms.js> <candidate mechanisms.js>.
// Exact station anchor/path regression; no browser rendering or real-world load safety guarantee.
const fs=require('fs'),vm=require('vm'),path=require('path');
const args=process.argv.slice(2);if(args.length!==3){console.error('Usage: node mechanism_candidate_test.js three.min.js baseline.js candidate.js');process.exit(2);}
const T=require(path.resolve(args[0]));
function load(file){const sandbox={window:{THREE:T},globalThis:{THREE:T},Number,Math,Array,Object,console};vm.runInNewContext(fs.readFileSync(file,'utf8'),sandbox);return sandbox.window.buildMechanisms}
const old=load(args[1]),next=load(args[2]);let cases=0,crashes=[];const wp=o=>o.getWorldPosition(new T.Vector3()).toArray();
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-6);
for(let id=1;id<=6;id++){
 const a=old({},id),b=next({},id);let tris=0,draw=0;
 b.group.traverse(o=>{if(!o.isMesh)return;draw++;const g=o.geometry;for(const x of g.attributes.position.array)if(!Number.isFinite(x))crashes.push('bad vertex '+id);tris+=(g.index?.count??g.attributes.position.count)/3*(o.count??1);if(o.instanceMatrix)for(const x of o.instanceMatrix.array)if(!Number.isFinite(x))crashes.push('bad instance '+id)});
 for(const variant of ['text','v3'])for(const route of ['lower','upper'])for(const t of [0,2,4,5,6,7,8,15,30])for(const progress of [0,.1,.85,1]){
  const s={station:id,variant,route,elapsed:1620+t,dockStart:1620,dockProgress:progress,docked:progress===1,evidence:.9,selectedRoute:route,solved:Array(6).fill(false)};
  a.update(s,s.elapsed);b.update(s,s.elapsed);
  if(JSON.stringify(a.getWalkSurfaces())!==JSON.stringify(b.getWalkSurfaces().filter(x=>!x.id.startsWith("mirror"))))crashes.push('walk surface change '+id);
  if(JSON.stringify(Object.keys(a.anchors))!==JSON.stringify(Object.keys(b.anchors)))crashes.push('anchor ID change '+id);
  for(const n of Object.keys(a.anchors)){
    if(id===1&&variant==='text'&&n==='dryBoard'){
      const expected=new T.Vector3(0,-.42,-.25).applyMatrix4(b.upper.pieces[2].matrixWorld).toArray();
      if(!same(wp(b.anchors[n]),expected))crashes.push('dryBoard fixed upper input incorrect '+id);
    }else if(!same(wp(a.anchors[n]),wp(b.anchors[n])))crashes.push('anchor coordinate change '+id+' '+n);
  }
  b.group.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))crashes.push('world matrix '+id+' '+o.name);});cases++;
 }
 console.log('Island',id,'triangles',Math.round(tris),'mesh',draw);
}
console.log(JSON.stringify({cases,errors:crashes.length,samples:crashes.slice(0,5)}));if(crashes.length)process.exit(1);
