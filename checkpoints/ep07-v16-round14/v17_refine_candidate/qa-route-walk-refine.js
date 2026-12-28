'use strict';const fs=require('fs'),vm=require('vm'),A=require('assert/strict'),T=require('./three.min.js');global.window=global;global.THREE=T;require('./scan_rocks.js');global.EP07CargoDemo=require('./cargo-demo.js');global.EP07BedrockCut=require('./terrain_clip.js');const N=require('./island_nav.js');
const load=f=>{vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:f});return buildIsland;};
const before=load('../v16_next_review_source/islands.js'),after=load('islands.js');
function sampleRoute(nav,route){
 let p=route[0],r=nav.legal(p[0],p[1],p[2],true),steps=0,dist=0;
 if(!r.ok)return{ok:false,seg:0,last:r,steps,dist};
 p=r.position;
 for(let i=1;i<route.length;i++){
  const q=route[i],P=p.slice(),L=Math.hypot(q[0]-P[0],q[2]-P[2]),n=Math.max(1,Math.ceil(L/.065));
  for(let j=1;j<=n;j++){
   const x=P[0]+(q[0]-P[0])*j/n,z=P[2]+(q[2]-P[2])*j/n;
   r=nav.legal(x,p[1],z);if(!r.ok)return{ok:false,seg:i,step:j,last:r,steps,dist};
   p=r.position;steps++;dist+=L/n;
  }
  if(Math.abs(p[1]-q[1])>.27)return{ok:false,seg:i,last:{code:'arrival_level',actual:p,expected:q},steps,dist};
 }
 return{ok:true,steps,dist,end:p};
}
let count=0,pass=0,baselineFail=0,regressions=0,steps=0,dist=0;
for(let id=1;id<=6;id++)for(let face of ['A','B']){
 const b=before({THREE:T},id,face),c=after({THREE:T},id,face),a=b.anchors;
 // Island local static route only; exact ship and mechanism moving
 // footpoints separately exercised in actual passenger12 / full campaign.
 if(b.cargoDemo)b.cargoDemo.group.visible=false;if(c.cargoDemo)c.cargoDemo.group.visible=false;
 const nav0=N.create(T,b.group,{bounds:[-100,100,5,95]}),nav1=N.create(T,c.group,{bounds:[-100,100,5,95]});
 const routes=[['main_nominal_shore_edge',a.paths],['main_land_from_actual_dock',[a.walkSpawns?.dock||[0,.0235,20.6],...a.paths.slice(1)]],...a.servicePaths.map((r,i)=>['service'+i,r]),...(a.upperWalkRoutes||[]).map((r,i)=>['upper'+i,r.points||r]),...(a.walkDoorSpawns||[]).map((r,i)=>['door'+i,[r.approach,r.interior]]),...Object.entries(a.netFishingWorkflow?.paths||{})];
 if(id===4){let g=a.factoryGalleryV10;routes.push(['actualHighGallery',[g.start,g.landing,g.end]]);routes.push(['rear', [[-63.5,.3,73],[63.5,.3,73]]]);}
 for(let [name,r] of routes){
  if(!Array.isArray(r)||r.length<2||!r.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))){console.log(JSON.stringify({id,face,name,skipped:'invalid registered shape'}));continue;}
  const runCandidate=id===3&&name==='foldToStorage'?c.anchors.netFishingWorkflow.paths.foldToStorage:r;let p0=sampleRoute(nav0,r),p1=sampleRoute(nav1,runCandidate);count++;steps+=p1.steps;dist+=p1.dist;
  if(p0.ok&&!p1.ok)regressions++;if(!p0.ok)baselineFail++;if(p1.ok)pass++;
  console.log(JSON.stringify({id,face,name,before:p0,after:p1}));
 }
}
console.log(JSON.stringify({count,pass,baselineFail,regressions,steps,dist}));A.equal(regressions,0);
