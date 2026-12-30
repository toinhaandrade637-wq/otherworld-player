// Run with Node 22+ from the checked out repository. No dependencies or network.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const hash=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
const local=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const info=JSON.parse(local('v18.html').match(/const info=(\{.+?\});/)[1]);
const base=require('node:zlib').gunzipSync(Buffer.concat(info.parts.map((file,i)=>{
 const match=local(file).trim().match(/\[(\d+)\]="([A-Za-z0-9+/=]+)";$/);
 assert.equal(+match[1],i);return Buffer.from(match[2],'base64');
})));
assert.equal(hash(base),info.sha256);
require('./v19.js');
const source=base.toString(),html=EP02V19(source),s=source.split('\n');
console.log('V19 bytes',Buffer.byteLength(html),'sha256',hash(html));
if(process.argv[2]==='--export'){
 fs.writeFileSync(process.argv[3]||'EP02_V19.html',html,{flag:'wx'});process.exit(0);
}
// Include the two geometry constants consumed by the headless pathfinder.
let logic='';
for(const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)){
 new Function(script);
 if(/G\.(EPSpace|EPGame|EPDynamics|EPGuide|EPTape)=\{/.test(script))logic+='\n'+script;
}
global.window=global;
new Function(s.slice(9161,9182).join('\n')+'\n'+logic.replace(/\n(?=\(function\(G\)\{.use strict.;\s*const U=G.EPSpace,\{field,)/,'\n'+s.slice(13777,13793).join('\n')+'\n})(global);\n'))();
const R=EPGame,U=EPSpace,T=EPTape,D=EPDynamics,G=EPGuide;
assert.equal(T.scenes.length,12);
for(const k of T.all)for(const part of [0,.5,.99999]){
 const q=T.read(k.start+part*k.duration);
 assert.equal(q.k.key,k.key);assert.equal(q.v.key,k.key);assert.ok(Number.isFinite(q.s.t));
}
console.log('Scenes',T.scenes.length,'shots',T.all.length,'new cameras',T.shelf[0][1].length);
for(let t=90;t<1440;t+=90){
 const a=U.field(t-.001),b=U.field(t);
 assert.ok(!U.field(t-10.001).warning&&U.field(t-10).warning&&a.warning&&!b.warning);
 assert.ok(a.index!==b.index&&a.nextIndex===b.index);
 assert.equal(a.vector.reduce((sum,x,i)=>sum+x*b.vector[i],0),0);
 for(const k of ['blue','yellow','plateW','plateE'])assert.equal(U.gravityAt(...U.pad[k],{room:'city',field:b})[1],-1);
}
const cue=t=>D.scripted(t,t);
assert.equal(cue(840).firstSlot,null);assert.ok(cue(840).dockE&&!cue(840).blueIn);
assert.ok(cue(1360).yellowIn&&!cue(1360).blueIn);
assert.equal(cue(1374).firstSlot,'W');assert.ok(cue(1374).blueIn);
assert.equal(cue(1411).last,4.5);assert.equal(cue(1411).both,0);
assert.ok(!cue(1424.999).win&&cue(1425).win);
let steps=0;
for(let i=0;i<G.routes.length;i++){
 const r=G.leg(i),n=Math.ceil(r.total/.05),m=G.foot(r);
 for(let j=0;j<=n;j++){
  r.u=j/n;const p=G.foot(r),x=q=>r.s.room==='dice'?q.x:U.layoutX(q.x,q.z);
  assert.ok(U.clear(p.x,p.z,r.s,[m.x,m.z]),r.name+' #'+j);
  U.step(m,x(p)-x(m),p.z-m.z,r.s);
  assert.ok(Math.hypot(x(p)-x(m),p.z-m.z)<.001,r.name+' #'+j);steps++;
 }
}
console.log('Routes',G.routes.length,'samples',steps);
assert.ok(!U.visibleLine([-1.253,-.044],[1.256,.041],G.still('glass')));
let checks=0;
for(const [path,a,b] of [[U.paths.runHomeZ,424,431.5],[U.paths.south,1340,1372]]){
 let prev;
 for(let j=0;j<(b-a)*1000;j+=5){
  const t=a+j/1000,s=cue(t),f=(t-a)/(b-a),k=.13;
  const u=path===U.paths.south?s.jog.u:f<k?f*f/(2*k*(1-k)):f>1-k?1-(1-f)**2/(2*k*(1-k)):(f-k*.5)/(1-k);
  const p=U.along(path,u);assert.ok(U.clear(p[0],p[1],s,prev),'walk '+t);prev=p;checks++;
 }
}
console.log('Actor route checks',checks);
function run(early,late=false){
 const m=R.fresh();
 for(let i=0;i<130;i++){
  const o=R.goal(m),k=o.id;
  if(k==='wait'){
   if(m.phase==='opening')R.tick(m,U.threshold.openDuration-m.transition);
   else if(m.phase==='prep'){
    assert.ok(!R.move(m,1,0)&&!R.act(m)&&!R.skill(m,'zhou'));
    R.tick(m,9.999);assert.equal(m.phase,'prep');R.tick(m,.001);assert.equal(m.t,0);
    for(const tied of [false,true]){
     const a=structuredClone(m),p=a.pawns.W,x=U.layoutX(p.x,p.z);
     if(tied)assert.ok(R.clip(a));
     for(const t of [90.15,90.5,91]){
      R.tick(a,t-a.t);
      const slide=U.layoutX(p.x,p.z)-x;
      assert.ok(Math.abs(slide-(tied?0:Math.min(2.35,4.905*(t-90)**2)))<1e-6);
     }
    }
    const lost=structuredClone(m);
    for(const actor of Object.keys(lost.charge))R.fall(lost,actor);
    assert.equal(lost.phase,'lost');
   }else if(m.win)R.tick(m,Math.max(.01,o.until));
   else if(!R.advance(m))R.tick(m,Math.max(.01,o.until-m.t));continue;
  }
  if(k==='sync'){
   for(const d of ['W','E']){
    const a=structuredClone(m);R.press(a,d);R.tick(a,.5);R.press(a,d==='E'?'W':'E');R.tick(a,4.5);
    assert.equal(a.both,4.5);R.release(a,d);
    assert.ok(!a.hE&&!a.hW&&!a.hold.E&&!a.hold.W&&!a.both);
    R.tick(a,.5);assert.equal(a.both,0);R.act(a);R.tick(a,4.999);assert.ok(!a.win);R.tick(a,.001);assert.ok(a.win);
   }
   for(const t of [1435,1435.001]){
    const a=structuredClone(m);R.tick(a,t-a.t);R.press(a,'W');R.press(a,'E');R.tick(a,5.01);
    assert.equal(a.phase,t===1435?'won':'lost');
   }
   R.act(m);R.tick(m,5);assert.ok(m.win);continue;
  }
  if(k==='map'){
   const side=early?'E':'W';assert.ok(m.win&&m.claimed&&m.firstSlot===side&&m.side===side);
   for(const [id,n] of Object.entries(m.charge))assert.equal(n,id==='aye'||id==='ji'?1:2);
   console.log('Map',side,'win',m.t,'late',late);
   R.tick(m,31);assert.equal(m.preview,0);assert.ok(!R.act(m,'preview'));return;
  }
  assert.ok(R.walkTo(m),k+' route '+m.t);
  for(let j=0;m.route&&j<3500;j++){R.steer(m,.05);R.tick(m,.05);}
  assert.ok(R.at(m,o),k+' reach '+m.t);
  if(late&&k==='meet')R.tick(m,350.1-m.t);
  if(k==='dockE')assert.ok(!m.firstSlot&&m.tag.eastFirst!=null);
  assert.ok(k==='dockE'&&early?R.early(m):R.act(m,k),k+' action '+m.t);
  if(k==='lightened')assert.ok(Math.abs(U.layoutX(...m.swapFrom)-U.layoutX(...m.swapTo)-6)<1e-5);
  if(k==='rescue'){
   for(const op of ['release','move','exchange']){
    const a=structuredClone(m);R.tick(a,44.999);assert.ok(a.rescuing&&a.rescue===44.999);
    if(op==='move')R.move(a,.1,0);else R[op](a);assert.ok(!a.rescue&&a.outList.includes('aye'));
   }
   const now=m.t;R.tick(m,45);assert.ok(!m.outList.length&&Math.abs(m.t-now-45)<1e-6);
  }
  R.tick(m,.1);
 }
 throw Error('No map at '+m.t);
}
run(false);run(true);run(false,true);
