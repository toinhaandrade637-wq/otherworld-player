'use strict';
const fs=require('fs'),vm=require('vm'),A=require('assert/strict');
const base=fs.readFileSync('../v17_final_art_candidate/water.js','utf8'),next=fs.readFileSync('water.js','utf8');
const old='maxW=softGL&&!captureMode?Math.min(384,opts.maxReflection||1280):(opts.maxReflection||1280)',nv='maxW=softGL?Math.min(captureMode?640:384,opts.maxReflection||1280):(opts.maxReflection||1280)';
A.equal(base.replace(old,nv),next);
function setup(src,softGL,dw,dh,near,opts={maxReflection:960,reflectionScale:.65}){
 const l=src.indexOf(' function updateTarget(){'),r=src.indexOf(' // A/B hull contact',l);A(l>=0&&r>l);
 const calls=[],sandbox={size:{x:0,y:0},R:{getDrawingBufferSize(v){v.x=dw;v.y=dh},domElement:{clientWidth:dw,clientHeight:dh},capabilities:{isWebGL2:true}},nearRT:false,p:{x:0,y:near?8:80,z:0},U:{uWake:{value:{x:0,y:0}},uTexel:{value:{set(){}}}},target:{samples:0,width:256,height:144,setSize(w,h){this.width=w;this.height=h;calls.push(['size',w,h])},dispose(){calls.push(['dispose'])}},opts,softGL,captureMode:false,dirty:false};
 vm.createContext(sandbox);vm.runInContext(src.slice(l,r),sandbox);const target=sandbox.target;
 return {calls,run(hi){sandbox.captureMode=hi;vm.runInContext('updateTarget()',sandbox);A.equal(sandbox.target,target);return[sandbox.target.width,sandbox.target.height,sandbox.target.samples]}};
}
const settings=[
 ['soft distant',true,1280,800,false,[384,240,0],[832,520,0],[640,400,0]],
 ['soft near',true,1280,800,true,[384,240,0],[960,600,0],[640,400,0]],
 ['hardware distant',false,1280,800,false,[832,520,2],[832,520,2],[832,520,2]],
 ['hardware near',false,1280,800,true,[960,600,2],[960,600,2],[960,600,2]],
 ['soft small',true,384,240,false,[250,156,0],[250,156,0],[250,156,0]],
 ['soft wide',true,1600,900,true,[384,216,0],[960,540,0],[640,360,0]],
 ['soft portrait',true,800,1280,true,[384,614,0],[728,1165,0],[640,1024,0]]
];
const out=[];
for(const [name,softGL,dw,dh,near,lo,oldHi,newHi] of settings){
 const a=setup(base,softGL,dw,dh,near),b=setup(next,softGL,dw,dh,near),flags=[false,false,true,true,false,false],aa=flags.map(h=>a.run(h)),bb=flags.map(h=>b.run(h));
 A.deepEqual(aa,[lo,lo,oldHi,oldHi,lo,lo]);A.deepEqual(bb,[lo,lo,newHi,newHi,lo,lo]);A.equal(b.calls.filter(x=>x[0]==='size').length,JSON.stringify(lo)===JSON.stringify(newHi)?1:3);out.push({name,original:aa,candidate:bb,originalAllocations:a.calls,candidateAllocations:b.calls});
}
console.log(JSON.stringify({source:'exact function updateTarget extracted and CPU tested using stub renderer, no GPU',sameShader:true,sameTarget:true,tests:out},null,2));
