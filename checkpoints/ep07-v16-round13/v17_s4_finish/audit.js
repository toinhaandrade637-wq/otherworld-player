const path=require('path'),fs=require('fs'),crypto=require('crypto'),assert=require('assert'),base=path.resolve(__dirname,'../v17_structure_integrated'),T=require(base+'/three.min.js'),Nav=require(base+'/island_nav.js');
global.window=global;global.THREE=T;require(base+'/materials.js');require('./islands.before.js');const before=window.buildIsland;require('./islands.js');const after=window.buildIsland;
const fpCache=new WeakMap();
function geomHash(g){if(fpCache.has(g))return fpCache.get(g);const h=crypto.createHash('sha256');h.update(g.type);for(const k of Object.keys(g.attributes).sort()){const a=g.attributes[k];h.update(k);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(g.index)h.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));const x=h.digest('hex');fpCache.set(g,x);return x;}
function fingerprint(o,m){return geomHash(o.geometry)+'|'+String(o.material?.name||'').replace(/ \/ S4 V17 .*$/,'')+'|'+m.elements.map(x=>x.toFixed(7)).join(',');}
function all(o){o.group.updateMatrixWorld(true);const M=new T.Matrix4(),local=new T.Matrix4(),res=new Map();for(const mesh of o.group.children){if(mesh.isInstancedMesh){for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,local);M.multiplyMatrices(mesh.matrixWorld,local);const k=fingerprint(mesh,M),q=res.get(k)||[];q.push({mesh,M:M.clone()});res.set(k,q);}}}return res;}
const out={};
for(const face of ['A','B']){
 const a=before({THREE:T},4,face),b=after({THREE:T},4,face);
 assert.deepStrictEqual(b.anchors,a.anchors,'all original spatial/functional anchors identical');
 const A=all(a),B=all(b),added=[];for(const [k,v]of A){const w=B.get(k);assert(w&&w.length>=v.length,'old static instance transform/geometry missing');w.splice(0,v.length);}
 for(const v of B.values())added.push(...v);assert(added.length===26,'Only 2 plates+24 bolt pieces added');
 const wx=face==='B'?7:-3,X=[wx-9.28,wx+9.28],z=45.82-.12,Y=.32+.66;
 for(const {mesh,M} of added){mesh.geometry.computeBoundingBox();const bb=mesh.geometry.boundingBox.clone().applyMatrix4(M),x=X.reduce((a,v)=>Math.abs(v-bb.getCenter(new T.Vector3()).x)<Math.abs(a-bb.getCenter(new T.Vector3()).x)?v:a);assert(bb.min.x>=x-.59-1e-5&&bb.max.x<=x+.59+1e-5&&bb.min.z>=z-.59-1e-5&&bb.max.z<=z+.59+1e-5,'new plate/bolt extends beyond original blocked footing');assert(bb.min.y>=Y-1e-5&&bb.max.y<=Y+.132,'new details are on plinth top');}
 console.log(face,'all original static meshes retained',A.size,'new parts',added.length,'contained by existing blocked plinth footprint');
 const materials=new Set();b.group.traverse(o=>{if(o.material?.userData?.s4V17Finish)materials.add(o.material);});
 assert(materials.size===3,'exactly slab and two static steel material families');
 const mm=[];for(const m of materials){
  const sh={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};m.onBeforeCompile(sh,null);
  const role=m.userData.s4V17Finish,token='float roughnessFactor=pfR;';
  assert(sh.fragmentShader.includes(token)&&sh.fragmentShader.includes('pfHeight+=')&&sh.uniforms.epPFMask.value?.image);
  assert(sh.fragmentShader.indexOf(role==='poured working surface'?'float s4Floor':'float s4PaintGrade')<sh.fragmentShader.indexOf(token));
  if(role==='poured working surface'){assert(sh.fragmentShader.includes('s4Grid=3.65')&&sh.fragmentShader.includes('smoothstep(.89,.98,vPFN.y)'));}
  else{assert(sh.fragmentShader.includes('float pfEdgeD')&&sh.fragmentShader.includes('s4EdgeChip'));}
  mm.push({role,name:m.name,key:m.customProgramCacheKey(),shaderSize:sh.fragmentShader.length});}
 // Existing actual moving equipment materials must be unaffected.
 b.factoryFlow.driveWheel.traverse(o=>{assert(!o.material?.userData?.s4V17Finish,'no new finish on rotating assembly')});
 const prior=mm.map(x=>x.name);applyMaterialPass(b.group);const seen=new Set();b.group.traverse(o=>{if(o.material?.userData?.s4V17Finish)seen.add(o.material.name)});assert.deepStrictEqual([...seen].sort(),prior.sort(),'existing material pass preserves special finishes');
 const cfg={bounds:[-70,70,19,84],radius:.25,height:1.79},gv=a.anchors.factoryGalleryV10;
 const paths=[...a.anchors.servicePaths,[gv.start,gv.landing,gv.end],[[-63.5,.30,73],[63.5,.30,73]]];
 const routeResult=[];
 for(const [i,points] of paths.entries()){
  function run(o){const n=Nav.create(T,o.group,cfg),p=points[0];let r=n.spawn(p[0],p[2],p[1]);if(!r.ok)return r;for(const pt of points.slice(1)){const x=n.position;r=n.move(pt[0]-x[0],pt[2]-x[2]);if(!r.ok)return r;if(Math.abs(n.position[1]-pt[1])>.27)return {ok:false,position:n.position};}return {ok:true,position:n.position};}
  const old=run(a),neu=run(b);assert(!old.ok||neu.ok,'registered route regressed');routeResult.push({old,neu});console.log(face,'route',i,old.ok,'=>',neu.ok);
 }
 out[face]={staticTransformFingerprintGroups:A.size,newParts:added.length,materials:mm,routeResult};
}
assert(out.A.materials.every(a=>!out.B.materials.some(b=>b.key===a.key)),'A/B shader keys independent');
for(const id of [3,5,6]){
 const a=before({THREE:T},id,'A'),b=after({THREE:T},id,'A');let A=all(a),B=all(b);assert.equal(A.size,B.size);for(const [k,v]of A)assert.equal(B.get(k)?.length,v.length);let n=0;b.group.traverse(o=>{if(o.material?.userData?.s4V17Finish)n++});assert(!n,'no S4 shader leakage');console.log('other island',id,'same static transforms/materials');
}
fs.writeFileSync(path.join(__dirname,'audit.json'),JSON.stringify(out,null,2));
