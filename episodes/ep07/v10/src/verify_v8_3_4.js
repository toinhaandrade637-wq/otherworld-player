'use strict';const fs=require('fs'),vm=require('vm'),T=require('./three.min.js');global.window=global;global.THREE=T;require('./mechanisms.js');const N=require('./island_nav.js');
function load(p){vm.runInThisContext(fs.readFileSync(require('path').join(__dirname,p),'utf8'),{filename:p});return buildIsland;}
const old=load('../v7_integrated/islands.js'),candidate=load('islands.js');
function walk(nav,pts){let count=0,length=0;for(const [x,z] of pts){for(let k=0;k<6000;k++){let p=nav.position,d=Math.hypot(x-p[0],z-p[2]);if(d<1e-5)break;let m=Math.min(.12,d),r=nav.move((x-p[0])*m/d,(z-p[2])*m/d);count++;length+=r.moved;if(!r.ok)return{ok:false,target:[x,z],count,length,position:r.position,blocked:r.blocked}}}return{ok:true,count,length,position:nav.position};}
let out={results:[],comparison:[]};for(const s of [3,4])for(const face of ['A','B']){
 let a=old({THREE:T},s,face),b=candidate({THREE:T},s,face);
 for(const k of ['dock','landing','paths','interfaceBounds','clearMechanism','landmark','boatSide'])if(JSON.stringify(a.anchors[k])!==JSON.stringify(b.anchors[k]))throw Error('rule anchor changed '+s+face+k);
 let groups=[a,b],counts=[];for(let ob of groups){let instances=0,triangles=0,meshes=0;ob.group.traverse(o=>{if(!o.isMesh)return;meshes++;let n=o.isInstancedMesh?o.count:1;instances+=n;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)*n/3;});counts.push({meshes,instances,triangles});}
 out.comparison.push({s,face,old:counts[0],candidate:counts[1],anchors:b.anchors.pierV8||b.anchors.factoryV8});
 // Actual static mesh collision in local gravity space for the new
 // public pier, central working alley and safe factory maintenance approach.
 const settle=b.group;settle.position.set(30,face==='B'?-2.45:1.25,-20);settle.rotation.z=face==='B'?Math.PI:0;settle.rotation.y=.37;settle.updateMatrixWorld(true);
 const routes=s===3?[b.anchors.servicePaths[0].map(x=>[x[0],x[2]]),[[0,34],[0,52],[0,55.55],[0,67.35]]]:[[[0,35.5],[face==='B'?-53:53,35.5]],[[0,42],[face==='B'?-16:18,42],[face==='B'?-16:18,44.2]]];
 const me=buildMechanisms({THREE:T},s);me.group.position.set(30,0,-20);me.group.rotation.y=.37;me.group.updateMatrixWorld(true);
 for(let i=0;i<routes.length;i++){let nav=N.create(T,settle,{bounds:s===3?[-66,66,9,70]:[-65,65,19,65],extraGroups:[face==='B'?me.lower.bank:me.upper.bank]});let spawned=nav.spawn(0,20.6,0);let r=spawned.ok?walk(nav,routes[i]):{ok:false,spawned};let record={s,face,route:i,...r};console.log(JSON.stringify(record));out.results.push(record);}
}
console.log('RESULT',JSON.stringify(out));if(out.results.some(x=>!x.ok))process.exitCode=1;
