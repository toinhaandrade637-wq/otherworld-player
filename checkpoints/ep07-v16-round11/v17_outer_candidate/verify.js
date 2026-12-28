const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),path=require('path'),assert=require('assert');
const T=require(path.resolve('v17_structure_integrated/three.min.js'));global.window=global;
const load=(f)=>{vm.runInThisContext(fs.readFileSync(f,'utf8'));return buildEP07OuterCoast(T);};
const a=load('v17_structure_integrated/outer-coast.js'),b=load('v17_outer_candidate/outer-coast.js');
const hash=(g)=>{let h=crypto.createHash('sha256');for(const o of g.children){for(const k of ['position','normal','color'])h.update(Buffer.from(o.geometry.attributes[k].array.buffer));h.update(Buffer.from(o.geometry.index.array.buffer))}return h.digest('hex');};
assert.equal(hash(a),hash(b));console.log('same exact vertex, normal, color, index SHA',hash(a));
for(const [eye,rev,expect] of [[22,false,[true,false]],[-22,false,[false,true]],[.1,true,[true,true]],[-.1,true,[true,true]],[0,true,[true,true]],[-100,false,[false,true]],[100,false,[true,false]]]){
 b.userData.setViewerSide(eye,rev);assert.deepEqual(b.children.map(m=>m.visible),expect);console.log(eye,rev,expect)
}
const c=new T.PerspectiveCamera(45,1280/800,.05,5000);
let th=Math.PI/2-Math.PI/3,yaw=Math.atan2(Math.cos(th),Math.sin(th)),v=new T.Vector3(-8,2.4+1.25,44).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(new T.Vector3(Math.cos(th)*410,0,Math.sin(th)*410));c.position.set(259.5563324412958,21.25,206.43524478543748);c.lookAt(v);c.updateMatrixWorld(true);b.updateMatrixWorld(true);
function probe(g){let hit=[];for(let x of [400,450,500,550,580])for(let y of [314,318,322,326,330]){let r=new T.Raycaster();r.setFromCamera(new T.Vector2(x/640-1,1-y/400),c);let h=r.intersectObjects(g.children.filter(m=>m.visible));if(h.length)hit.push(h[0].object.name);}return hit;}
assert.equal(probe(a).length,15);assert.equal(probe(b).length,0);console.log('25 actual pixel ray samples baseline lower underside15, post physical side selection0');
b.userData.setViewerSide(22,true);assert.equal(probe(b).length,15);console.log('section/transit both physically still present'); 
