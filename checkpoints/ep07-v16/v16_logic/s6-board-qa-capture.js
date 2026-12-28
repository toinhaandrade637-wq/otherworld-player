/* Playwright addInitScript, isolated ?qa=1 page only. Captures the actual main
   factory at page load, without source patch or duplicated character rig. */
(function(){if(new URLSearchParams(location.search).get('qa')!=='1')return;
 let value;Object.defineProperty(window,'EP07Characters',{configurable:true,get(){return value},set(v){value=v;if(!v?.create)return;const f=v.create;v.create=function(...args){const actual=f.apply(this,args);window.__ep07QaActualCastFactory=actual;return actual};}});
})();
