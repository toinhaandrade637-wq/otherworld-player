// Dynamic vertex topology invalidation: same geometry and position buffer,
// actual vertex mutation changes welded seam connectivity in both directions.
const assert=require('node:assert/strict'),path=require('node:path');
const src=process.env.EP01_SRC||path.resolve(__dirname,'../src'),T=require(path.join(src,'three.min.js')),P=require(path.join(src,'key-drop-physics.js'));
const root=new T.Group(),key=new T.Group(),actor=new T.Group();root.add(key,actor);
const mat=new T.MeshBasicMaterial();key.add(new T.Mesh(new T.BoxGeometry(.02,.02,.02),mat));
const geo=new T.BoxGeometry(.004,.004,.004),p=geo.attributes.position,initial=[];
for(let i=0;i<4;i++)initial.push(p.getX(i));
const state=open=>{for(let i=0;i<4;i++)p.setX(i,initial[i]+(open?.001:0));p.needsUpdate=true;};
state(true);const object=new T.Mesh(geo,mat);object.name='changing_seam';actor.add(object);
const physics=P.create(T,key,()=>[]),check=()=>physics.bodyCrossings({fixture:actor}),fresh=()=>P.create(T,key,()=>[]).bodyCrossings({fixture:actor});
const first=check();assert.equal(first.count,0);
state(false);const second=check(),freshClosed=fresh();assert.equal(second.surfaceCount,0);assert.equal(second.containmentCount,1);assert.equal(second.count,freshClosed.count);
state(true);const third=check(),freshOpen=fresh();assert.equal(third.count,0);assert.equal(third.count,freshOpen.count);
state(false);const fourth=check();assert.equal(fourth.containmentCount,1);
console.log(JSON.stringify({scope:'same BufferGeometry and position BufferAttribute, open→closed→open→closed with needsUpdate; cached and fresh exact Three geometry agree',first,second,freshClosed,third,freshOpen,fourth},null,2));
