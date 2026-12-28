'use strict';const fs=require('fs'),vm=require('vm'),A=require('assert/strict'),T=require('../v15_release_snapshot/three.min.js');global.window=global;global.THREE=T;const N=require('../v15_release_snapshot/island_nav.js'),V=(...q)=>new T.Vector3(...q);
const load=(file,demo)=>{global.EP07CargoDemo=require(demo);vm.runInThisContext(fs.readFileSync(file,'utf8'),{filename:file});return buildIsland;};let b=load('base-islands.js','./base-cargo-demo.js'),c=load('islands.js','./cargo-demo.js');
for(let face of ['A','B']){let sx=face==='A'?1:-1;global.EP07CargoDemo=require('./base-cargo-demo.js');let old=b({THREE:T},6,face);global.EP07CargoDemo=require('./cargo-demo.js');let o=c({THREE:T},6,face),d=o.cargoDemo,orig=old.cargoDemo;for(let k of Object.keys(old.anchors))if(k!=='cargoTerminal')A.deepEqual(o.anchors[k],old.anchors[k],k);
let ph=d.timeline.find(q=>q.name==='receiver_roller_transfer'),oldPh=orig.timeline.find(q=>q.name==='received');A.equal(ph.t0,oldPh.t0);let prev=null,maxDelta=0,frames=0;
for(let t=0;t<ph.t0-.0001;t+=.025){let r=d.seek(t),q=orig.seek(t);for(let k of ['phase','phaseIndex','progress','s','deckY','gateOpen','loadLocalZ','owner','carrier','cartState','railCenter','yaw','payload','payloadYaw','payloadCount','cart','wheelCenters','cableLengths'])A.deepEqual(r[k],q[k],k);frames++;}
const cart=d.groups.cart,recv=d.groups.receiver,p=d.groups.payload;
let axis=(owner)=>owner.children.filter(o=>o.name==='table driven roller').map(q=>({y:q.getWorldPosition(V()).y+.047,z:q.getWorldPosition(V()).z,x:q.getWorldPosition(V()).x}));
let minMargin=99,maxHeight=0,col=0,maxStep=0;
for(let i=0;i<=500;i++){
 let r=d.seek(ph.t0+ph.len*i/500),z=r.payload[2],y=r.payload[1],roll=[...axis(cart),...axis(recv)].filter(q=>Math.abs(q.z-z)<=.55+1e-7).sort((a,b)=>a.z-b.z);
 A(roll.length>=2,'support count '+i);let distance=Math.min(z-roll[0].z,roll.at(-1).z-z);A(distance>=-.002,'centre falls beyond supporting rollers '+i);minMargin=Math.min(minMargin,distance);
 for(let q of roll){maxHeight=Math.max(maxHeight,Math.abs(q.y-y));A(Math.abs(q.x-sx*8.86)<.0001);}
 if(prev)maxDelta=Math.max(maxDelta,Math.abs(z-prev));prev=z;A.equal(r.payloadCount,1);
}
let final=d.seek(d.duration);A.equal(final.owner,'receiver');A.equal(final.payload[2],65.90);A.equal(final.cart[1],64.05);A(!d.play());
let bb=new T.Box3().setFromObject(cart),rr=new T.Box3().setFromObject(recv);console.log(face,'pre-receipt exact frames',frames,'support 501 positions min CoM support margin',minMargin,'max support height error',maxHeight,'max frame delta',maxDelta,'cart and receiver bbox gap',rr.min.z-bb.max.z,'final',final.payload);A(rr.min.z>=bb.max.z-.001);A(maxHeight<1e-7);
let nav=N.create(T,o.group,{bounds:[-25,25,30,75]});let sp=nav.spawn(sx*12.4,55.45,.12);A(sp.ok);let dist=0;
for(let [x,z] of [[sx*10.2,57.1],[sx*10.15,59.1],[sx*10.15,65.0],[sx*10.15,67.25],[sx*8.86,67.75],[sx*8.86,69.5],[sx*10.15,67.75],[sx*10.15,60.7]]){let q=nav.position,r=nav.move(x-q[0],z-q[2]);A(r.ok,JSON.stringify({face,x,z,r}));dist+=r.moved;}console.log('staff lane',face,dist);
let finish=d.cameraAt(), e=V(...finish.eye),aim=V(...final.payload).add(V(0,.6,0)),ray=aim.clone().sub(e),L=ray.length();d.group.visible=false;let staticNav=N.create(T,o.group,{bounds:[-25,25,55,75]});let hit=staticNav.trace(e.toArray(),ray.normalize().toArray(),L-.1);A(!hit,'camera obscured');
}
