/* One QA frame attribution. No visual change/culling. Temporary renderer
 * renderBufferDirect wrapper records actual count deltas, restored finally.
 * Call only on separately approved GPU screenshot/test run, not production. */
(function(G){'use strict';
function capture(ep,draw=()=>ep.draw()){
 const renderer=ep.renderer,mainCamera=ep.cam,orig=renderer.renderBufferDirect,bins=new Map(),cams=new Map();if(typeof orig!=='function')throw Error('renderBufferDirect unavailable');
 const category=o=>{if(!o)return 'unknown';let id='scene',part='';for(let p=o;p;p=p.parent){const n=p.name||'';if(/^island[1-6][AB]$/.test(n)){id=n;break;}if(/^orig:|^mirror:/.test(n)){id='actor';part=n;break;}if(n==='ship.continuous_shell'){id='ship';part='shell';break;}if(/^ship\.(upper|lower)$/.test(n)){id='ship';part=n;break;}if(/dark.?box/.test(n)){id='darkbox';part=n;break;}if(n==='ship.one_hull'){id='ship';part=part||'other';break;}if(/岸台|station|gravity|海岸|sea|return/i.test(n)&&!part)part=n.slice(0,80);}
 return id+(part?'/'+part:'');};
 renderer.renderBufferDirect=function(camera,scene,geometry,material,object,group){
  let ri=renderer.info.render,c0=ri.calls??0,t0=ri.triangles??0,tm=performance.now();try{return orig.apply(this,arguments);}
  finally{let delta=Math.max(0,(ri.calls??0)-c0),tri=Math.max(0,(ri.triangles??0)-t0),dt=performance.now()-tm;
   const shadow=material?.isMeshDepthMaterial||material?.isMeshDistanceMaterial,pass=shadow?'shadow':camera===mainCamera?'main-color':'secondary-color',k=pass+'|'+category(object);
   let a=bins.get(k)||{pass,category:category(object),invocations:0,calls:0,triangles:0,cpuDirectMs:0};a.invocations++;a.calls+=delta;a.triangles+=tri;a.cpuDirectMs+=dt;bins.set(k,a);
   const ck=camera?.uuid||'no-camera',C=cams.get(ck)||{camera:camera?.name||'',kind:camera?.type||'',calls:0,invocations:0};C.calls+=delta;C.invocations++;cams.set(ck,C);
  }
 };
 let result,started=performance.now();try{result=draw();}finally{renderer.renderBufferDirect=orig;}
 return {result,ms:performance.now()-started,bins:[...bins.values()].sort((a,b)=>b.calls-a.calls),cams:[...cams.values()].sort((a,b)=>b.calls-a.calls),reported:renderer.info.render.calls,triangles:renderer.info.render.triangles};
}
G.EP07ProfileFrame={capture};
})(globalThis);
