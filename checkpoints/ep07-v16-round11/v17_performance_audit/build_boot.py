from pathlib import Path
p=Path(__file__).parent
s=(p/'far-static.before.js').read_text()
s=s.replace('G.installEP07FarStatic=function(T,shipObj){','G.installEP07FarStatic=function(T,shipObj,opt={}){',1)
a='''   const attr=Object.keys(g.attributes).sort().join('|');'''
b='''   // The temporary boot merge is strictly smaller than the established
   // resident far view merge. Never change object-local/custom shader
   // coordinate semantics, instance identity, skin/morph, or depth hooks.
   if(opt.bootOnly&&(!m.isMeshStandardMaterial||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
      m.displacementMap||m.clippingPlanes?.length||m.wireframe||o.isSkinnedMesh||
      o.onBeforeShadow!==T.Object3D.prototype.onBeforeShadow||o.onAfterShadow!==T.Object3D.prototype.onAfterShadow||
      o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.onAfterRender!==T.Object3D.prototype.onAfterRender||
      Object.values(g.morphAttributes).some(a=>a?.length)||Object.values(g.attributes).some(a=>a.isInterleavedBufferAttribute)))continue;
   const attr=Object.keys(g.attributes).sort().join('|');'''
assert a in s;s=s.replace(a,b,1)
# In a failed build clean up any partial geometry before retrying unbatched boot.
a=''' for(const f of [shipObj.upper,shipObj.lower]){'''
b=''' try{for(const f of [shipObj.upper,shipObj.lower]){'''
assert a in s;s=s.replace(a,b,1)
a=''' let enabled=false;
 function canBatch()'''
b=''' }catch(err){for(const r of records){r.b.removeFromParent();r.b.geometry.dispose();}throw err;}
 let enabled=false,disposed=false;
 function canBatch()'''
assert a in s;s=s.replace(a,b,1)
a=''' function canBatch(){for(const r of records)for(const q of r.items)if(q.o.material!==r.b.material||q.o.geometry!==q.g)return false;return true;}'''
b=''' function canBatch(){
  for(const r of records){
   if(opt.bootOnly)r.scope.updateWorldMatrix(true,true);
   const inv=opt.bootOnly?r.scope.matrixWorld.clone().invert():null;
   for(const q of r.items){
    if(q.o.material!==r.b.material||q.o.geometry!==q.g)return false;
    // Relative geometry may have changed on an early direct-page input while
    // awaiting an older GPU frame. Unknown transform means native frame.
    if(opt.bootOnly&&(!r.scope.getObjectById(q.o.id)||!mat.multiplyMatrices(inv,q.o.matrixWorld).elements.every((x,i)=>Math.abs(x-q.world.elements[i])<1e-8)))return false;
   }
  }return true;}
'''
assert a in s;s=s.replace(a,b,1)
a=''' function setFar(far){far=!!far&&canBatch();'''
b=''' function setFar(far){if(disposed)return false;far=!!far&&canBatch();'''
assert a in s;s=s.replace(a,b,1)
a=''' return {update,setFar,records,srcNodes,stats(){'''
b=''' function dispose(){if(disposed)return;setFar(false);disposed=true;for(const r of records){r.b.removeFromParent();r.b.geometry.dispose();}records.length=0;srcNodes.clear();}
 return {update,setFar,dispose,records,srcNodes,stats(){'''
assert a in s;s=s.replace(a,b,1)
(p/'far-static.js').write_text(s)
s=(p/'main.before.js').read_text()
a='''async function presentInitialFrame(){'''
b='''async function presentInitialFrame(bootStatic=null){'''
assert a in s;s=s.replace(a,b,1)
a=''' const t=performance.now();renderer.render(scene,cam);bootStatus.marks.firstRenderCPU=performance.now()-t;'''
b=''' const t=performance.now();
 // Only the synchronous render submission owns the temporary display representation.
 // Original visible meshes are restored before GPU waiting yields to the event loop.
 try{bootStatic?.update(cam,false);if(bootStatic)bootStatus.initialStatic=bootStatic.stats();renderer.render(scene,cam);}
 finally{bootStatic?.setFar(false);}
 bootStatus.marks.firstRenderCPU=performance.now()-t;'''
assert a in s;s=s.replace(a,b,1)
a='''await presentInitialFrame();bootStatus.resizePending=false;'''
b='''let initialStatic=null;
 // Real initial dock camera already uses the same far criterion as the
 // mature renderer. This temporary equivalent geometry exists ONLY for the
 // actual initial GPU frame, and is restored before any Ready/input/photo work.
 try{if(window.installEP07FarStatic){initialStatic=installEP07FarStatic(T,shipObj,{bootOnly:true});markBoot('initialStaticPrepared');}}
 catch(e){initialStatic?.dispose?.();initialStatic=null;bootStatus.initialStatic={fallback:true,reason:e.message};}
 try{await presentInitialFrame(initialStatic);}finally{initialStatic?.dispose?.();}
 bootStatus.resizePending=false;'''
assert a in s;s=s.replace(a,b,1);(p/'main.js').write_text(s)
