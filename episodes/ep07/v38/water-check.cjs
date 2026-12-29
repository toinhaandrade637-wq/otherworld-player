global.window=global; const T=global.THREE=require('./src/three.min.js');require('./src/characters');require('./src/water-gate');const W=EP07OpeningWaterGate,cast=EP07Characters.create(T),f=new T.Group(),world=new T.Group();let actors=W.IDs.flatMap(id=>['orig:','mirror:'].map(s=>cast.make(s+id,world))); const c=W.create(T,f,actors);
for(let l=0;l<2;l++){
c.start();let low=[50],headMin=[50],armMin=[50],near=[50],fmt=v=>v.toArray().map(q=>q.toFixed(2)).join(',');
for(let i=0;i<=184;i++){let t=i/10,q=c.sample(t); for(const r of q.rows)W.applyActor(T,cast,c.actor(r.id),r,t);
const v=(id,k)=>cast.native(c.actor(id))[k].getWorldPosition(new T.Vector3()),o='orig:cheng',m='mirror:cheng';
if(q.count<12)continue;
let a=v(o,'head'),b=v(m,'head'),h=a.distanceTo(b);let e=new T.PerspectiveCamera(48,16/9,.08,2600);e.position.copy(q.eye);e.quaternion.copy(q.quaternion);e.updateMatrixWorld(true);let ndc=b.clone().project(e);
let d=Math.min(...['handL','handR'].flatMap(ha=>['handL','handR'].map(hb=>v(o,ha).distanceTo(v(m,hb)))));
if(d<low[0])low=[d,t];if(h<headMin[0])headMin=[h,t];
for(let r of q.rows)for(let s of q.rows)if(r.id<s.id)for(let k of ['handL','handR','head'])for(let j of ['handL','handR','head']){let length=v(r.id,k).distanceTo(v(s.id,j));if(length<near[0])near=[length,r.id,k,s.id,j,t]; if(k==='head'&&j==='head'&&length<armMin[0])armMin=[length,r.id,k,s.id,j,t];}
if(l===0&& t>=8.9&&t<=11.3) console.log(t,fmt(v(o,'handL')),fmt(v(m,'handL')),fmt(ndc),d.toFixed(2));
}
if(armMin[0]<.5||l===0&&(low[0]>.36||low[1]>11))throw Error('water gate blocking');console.log('min hands,heads,all,all heads',low,headMin,near,armMin);c.finish();}
