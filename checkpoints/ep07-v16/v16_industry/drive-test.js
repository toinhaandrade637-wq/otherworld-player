'use strict';const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),T=require('../v15_release_snapshot/three.min.js');global.window=global;global.THREE=T;const N=require('../v15_release_snapshot/island_nav.js');const load=p=>{vm.runInThisContext(fs.readFileSync(p,'utf8'),{filename:p});return buildIsland};
let orig=load('base-islands.js'),candidate=load('islands.js');
const eps=1e-6,baseV=new T.Vector3(),q=new T.Matrix4();
const getBox=o=>new T.Box3().setFromObject(o);
function walk(nav,points){let count=0,dist=0;for(let [x,z] of points){while(Math.hypot(x-nav.position[0],z-nav.position[2])>eps){let dx=x-nav.position[0],dz=z-nav.position[2],d=Math.hypot(dx,dz),m=Math.min(.065,d);let r=nav.move(dx/d*m,dz/d*m);assert(r.ok,JSON.stringify({point:[x,z],at:nav.position,reason:r.blocked}));count++;dist+=m;}}return {count,dist};}
for(const face of ['A','B']){
 let a=orig({THREE:T},4,face),b=candidate({THREE:T},4,face);assert.deepEqual(a.anchors,b.anchors);let F=b.factoryFlow;assert.equal(F.duration,42);let lastx=null,peak=0,lastWheel=0,checks=0,guardGap=1e3;
 const wx=face==='B'?7:-3;
 for(let j=0;j<=420;j++){const p=j/420,S=F.setProgress(p);assert.deepEqual(S,a.factoryFlow.setProgress(p));const x=S.load[0];
   const w=(62.66-x)/.082/F.ratio,roll=w*F.ratio;
   assert(Math.abs(F.driveWheel.rotation.z-w)<eps);assert(Math.abs(F.driveRoller.rotation.z-roll)<eps);for(let z of F.sprockets)assert(Math.abs(z.rotation.z-w)<eps);
   if(lastx!==null){assert(x<=lastx+eps);peak=Math.max(peak,Math.abs(lastx-x)/.1);assert(F.driveWheel.rotation.z>=lastWheel-eps);}
   if(p<=.68)assert(Math.abs(w)<eps);
   for(let i=0;i<F.chain.count;i++){F.chain.getMatrixAt(i,q);baseV.setFromMatrixPosition(q);assert(Math.abs(baseV.z-66.55)<eps*8);const d=Math.abs(baseV.x-wx);assert(d<.466);guardGap=Math.min(guardGap,.555-d-.081);checks++;}
   lastx=x;lastWheel=w;
 }
 assert(guardGap>0);F.setProgress(0);assert(F.driveWheel.rotation.z===0&&F.driveRoller.rotation.z===0);
 const nav=N.create(T,b.group,{bounds:[-70,70,30,78]});assert(nav.spawn(63.5,35.5,.12).ok);let r=walk(nav,[[63.5,67.7],[63.5,71.4],[63.5,73.0],[-63.5,73.0],[-63.5,35.5]]);console.log('rear route',face,r);
 let nav2=N.create(T,b.group,{bounds:[-70,70,29,75]});let k=face==='B'?-16:18;assert(nav2.spawn(k,29.35,.12).ok);console.log('stair',face,walk(nav2,[[k,44.15],[k,29.35]]));
 console.log('drive',face,{checks,peak,guardGap,finalRollAngle:(62.66-50)/.082,ratio:F.ratio,frameSamples:421});
}
