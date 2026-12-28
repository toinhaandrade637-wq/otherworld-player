const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
global.window=global;global.THREE=require('./three.min.js');const T=THREE;
function build(f,face){vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:f});let o=buildIsland({THREE:T},3,face);o.group.updateMatrixWorld(true);return o;}
const p=process.argv[2]||path.join(__dirname,'../../v5/src/islands.js'),q=process.argv[3]||path.join(__dirname,'islands.js');
for(let face of ['A','B']){
 let old=build(p,face),o=build(q,face);assert.deepStrictEqual(old.anchors,o.anchors);
 let ray=new T.Raycaster(),D=new T.Vector3(0,-1,0),hit=0,total=0,miss=[],max=0;
 function cast(x,z,y,tag){total++;ray.set(new T.Vector3(x,y+1.2,z),D);ray.near=0;ray.far=1.45;let a=ray.intersectObject(o.group,true).find(v=>Math.abs(v.point.y-y)<=.125);if(a){hit++;max=Math.max(max,Math.abs(a.point.y-y));}else miss.push({x,z,y,tag});}
 const segment=(a,b,tag)=>{let N=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.2));for(let i=0;i<=N;i++){let v=i/N;cast(a[0]+(b[0]-a[0])*v,a[2]+(b[2]-a[2])*v,a[1]+(b[1]-a[1])*v,tag);}};
 for(let i=0;i<o.anchors.paths.length-1;i++)segment(o.anchors.paths[i],o.anchors.paths[i+1],'main');
 for(let a of o.anchors.servicePaths)for(let i=0;i<a.length-1;i++)segment(a[i],a[i+1],'service');
 for(let x=-42.8;x<=-1.0;x+=1.1)for(let z of [38.44,38.72,39.0,39.28,39.48])cast(x,z,.13,'left closed transition');
 for(let x=2.2;x<=41.5;x+=1.1)for(let z of [38.44,38.80,39.2,39.6,39.97])cast(x,z,.13,'right closed transition');
 console.log(JSON.stringify({face,anchorsUnchanged:true,total,hit,max,miss}));assert.equal(total,hit);
}
