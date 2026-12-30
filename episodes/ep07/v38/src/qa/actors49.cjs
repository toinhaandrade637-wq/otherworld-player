// node src/qa/actors49.cjs [path/to/v48/characters.js]
// Local Three.js geometry, no DOM or GPU. Tests the rig contract separately
// from appearance and optional direct comparison against the previous rig.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../three.min.js');
function load(file){
  const c={THREE:T};c.window=c;
  const run=vm.runInThisContext('(function(window){\n'+fs.readFileSync(file,'utf8')+'\n})',{filename:file});
  run(c);
  return c.EP07Characters.create(T);
}
const current=load(require.resolve('../characters.js')),before=process.argv[2]?load(process.argv[2]):null;
const poses=['idle','walk','run','waterBrace','swim','sit','reach','listen','hold','crouch','press','carry'];
const metrics={frames:0,baseline:!!before,draws:0,vertices:0,triangles:0,blinks:0,shirts:0,heights:{}};
function samePosition(A,B){
  assert.deepEqual(A.matrixWorld.elements,B.matrixWorld.elements,A.name+' transform');
  if(A.isMesh)assert.deepEqual(A.geometry.attributes.position.array,B.geometry.attributes.position.array,A.name+' vertex');
}
function compareSockets(A,B){
  for(const part of ['head','handL','handR','foot.L','foot.R','hips','chest','forearm.L','forearm.R']) {
    const a=A.getObjectByName(part),b=B.getObjectByName(part);
    assert(a&&b,part);samePosition(a,b);
  }
  // Functional eye and earpiece geometry use the same local reference.
  const a=A.getObjectByName('head'),b=B.getObjectByName('head');
  for(const x of [-1,1])for(const [u,y,z] of [[.032,.105,.093],[.083,.087,0]]){
    assert(a.localToWorld(new T.Vector3(u*x,y,z)).equals(b.localToWorld(new T.Vector3(u*x,y,z))));
  }
}
for(const id of current.ids){
  const a=current.make('orig:'+id),b=current.make('mirror:'+id),c=before?.make('orig:'+id);
  const p=a.getObjectByName(id+'/portrait'),q=b.getObjectByName(id+'/portrait');
  assert.equal(a.userData.characterId,b.userData.characterId);
  assert.equal(p.geometry,q.geometry);assert.notEqual(p.morphTargetInfluences,q.morphTargetInfluences);
  assert.equal(p.geometry.morphAttributes.position.length,1);
  assert(p.geometry.morphAttributes.position[0].array.every(Number.isFinite));
  a.traverse(m=>{
    if(!m.isMesh)return;
    const twin=b.getObjectByName(m.name),g=m.geometry;
    assert.equal(m.material,twin.material);
    if(m.userData.jointShell)assert.notEqual(g,twin.geometry);else assert.equal(g,twin.geometry);
    if(c&&/ (palm|fingers|shoe|sandal|cuff)$|bracelet\//.test(m.name))samePosition(m,c.getObjectByName(m.name));
    for(const x of Object.values(g.attributes))assert(x.array.every(Number.isFinite),m.name);
    if(g.index)assert(g.index.array.every(i=>i<g.attributes.position.count),m.name);
    if(m.material.userData.ep07CharacterFinishV45==='cloth')assert.equal(g.attributes.epFold.count,g.attributes.position.count);
    if(m.userData.jointShell){
      metrics.shirts++;
      const n=m.userData.radial;
      for(let j=1;j<m.userData.rings;j++)assert(g.attributes.uv.getY(j*n)<g.attributes.uv.getY((j-1)*n),m.name+' reversed textile UV');
    }
    metrics.draws++;
    metrics.vertices+=g.attributes.position.count;metrics.triangles+=g.index.count/3;
  });
  for(const layer of ['upper','lower'])for(const kind of poses)for(const t of [0,1/30,2/30,.25,.5,.75,1.2]){
    const pose={layer,position:[.4,.015*t,2.5],yaw:.23,kind,time:t,force:true,charges:0};
    if(kind==='hold')pose.handTargetWorld=[.21,layer==='upper'?1.13:-1.13,2.88];
    current.update(a,pose).updateMatrixWorld(true);current.update(b,pose).updateMatrixWorld(true);
    compareSockets(a,b);assert.equal(p.morphTargetInfluences[0],q.morphTargetInfluences[0]);
    if(c){before.update(c,pose).updateMatrixWorld(true);compareSockets(a,c);}
    a.traverse(m=>{
      if(!m.userData.jointShell)return;
      assert(m.geometry.attributes.position.array.every(Number.isFinite));
      samePosition(m,b.getObjectByName(m.name));
    });
    metrics.frames++;
  }
  let max=0;
  for(let i=0;i<=300;i++){
    current.native(a).blink(i/60);
    max=Math.max(max,p.morphTargetInfluences[0]);
  }
  assert(max>.97,id+' blink');metrics.blinks++;
  current.update(a,{kind:'idle',position:[0,0,0],layer:'upper',yaw:0,force:true,time:.8});
  const box=new T.Box3().setFromObject(a,true);
  assert(Math.abs(box.min.y)<.005,id+' sole');
  assert(Math.abs(box.max.y-current.height[id])<.01,id+' crown');
  metrics.heights[id]=Number(box.max.y.toFixed(4));
  console.log('PASS',id,metrics.frames);
}
console.log(JSON.stringify(metrics,null,2));
