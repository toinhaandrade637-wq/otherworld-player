const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require(path.resolve(process.env.ROOT||path.join(__dirname,'../../../../..'),'episodes/ep01/v6/src/three.min.js'));
// Isolate the exact primitive predicates from actual audit, not a substitute
// for the 83336-vertex actual skin or actual actor pose.
const src=fs.readFileSync(__dirname+'/r8_cat_human_actual_audit.js','utf8');
const part=src.slice(src.indexOf('const ca=P()'),src.indexOf('function minVertexFace'));
const build=new Function('T','P','catPos',part+';return {seg,hitPair,setCat,setHuman};');
const P=(...x)=>new T.Vector3(...x),catPos=new Float64Array([0,0,0,.01,0,0,0,.01,0]);
const m=build(T,P,catPos);
const norm=P(0,0,1),A=P(0,0,0),B=P(.01,0,0),C=P(0,.01,0);
assert.equal(m.seg(P(.002,.002,-.003),P(.002,.002,.003),A,B,C,norm).proper,true);
assert.equal(m.seg(P(.002,.002,0),P(.002,.002,.003),A,B,C,norm).proper,false);
assert.equal(m.seg(P(.02,.02,-.003),P(.02,.02,.003),A,B,C,norm),null);
m.setCat(0,3,6);m.setHuman({a:{arr:new Float64Array([.002,.002,-.003,.002,.002,.003,.005,.002,.003])},i:0,k:3,l:6});assert(m.hitPair().proper);
console.log('PASS exact segment / triangle crossing, tangent and separated negative geometry; offline primitive only.');
