/* EP01 scene-local graphics quality: only drawing-buffer resolution changes.
 * Camera, light/material definitions, clocks, collisions, routes and gameplay
 * state are not affected. Auto preserves EP01's established walking heuristic.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.EP01GraphicsQuality=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const MODES=Object.freeze({auto:'自动',low:'流畅',standard:'标准',high:'高清'});
  const STORAGE_KEY='human-game:ep01:graphics-quality:v1';
  const valid=mode=>typeof mode==='string'&&Object.prototype.hasOwnProperty.call(MODES,mode);
  function create({renderer,viewport,devicePixelRatio,storage=null,deterministic=false}={}){
    if(!renderer||typeof renderer.setPixelRatio!=='function')throw new TypeError('EP01 graphics quality requires a renderer');
    const screen=()=>{const p=viewport?.()||{};return {w:Math.max(1,Number(p.width)||1),h:Math.max(1,Number(p.height)||1)};};
    const dpr=()=>{const n=Number(devicePixelRatio?.());return Number.isFinite(n)&&n>0?Math.min(2,n):1;};
    // Manual presets stay fixed during walking. A pixel-budget cap prevents
    // accidental huge render targets from a 4K/high-DPI or ultrawide window.
    // Auto retains the historical device-ratio baseline and motion adaptation.
    function nominal(mode){
      const ratio=dpr();
      if(mode==='auto')return ratio;
      const {w,h}=screen();
      const limit={low:1500000,standard:3300000,high:6000000}[mode];
      const desired=mode==='low'?Math.min(.8,ratio*.72):mode==='standard'?Math.min(1.25,Math.max(.75,ratio)):Math.max(1.5,ratio);
      return Math.min(desired,Math.sqrt(limit/(w*h)),4096/Math.max(w,h));
    }
    let antialias=null;
    try{const aa=renderer.getContext?.()?.getContextAttributes?.()?.antialias;if(typeof aa==='boolean')antialias=aa;}catch(_){}
    let mode='auto';
    if(!deterministic)try{const x=storage?.getItem(STORAGE_KEY);if(valid(x))mode=x;}catch(_){}
    let target=nominal(mode),ratio=target,slowFrames=0,fastFrames=0;
    renderer.setPixelRatio(ratio);
    function actualRatio(){
      const n=Number(renderer.getPixelRatio?.());
      return Number.isFinite(n)&&n>0?n:ratio;
    }
    function apply(next){
      if(Math.abs(ratio-next)<1e-9&&Math.abs(actualRatio()-next)<1e-9)return false;
      renderer.setPixelRatio(next);
      ratio=next;
      return true;
    }
    function set(next){
      if(!valid(next))return false;
      // Same selection must not reset Auto's running adaptation.
      if(next!==mode){
        const nextTarget=nominal(next);
        apply(nextTarget);
        mode=next;target=nextTarget;slowFrames=fastFrames=0;
      }else if(Math.abs(actualRatio()-ratio)>1e-9)apply(ratio);
      if(!deterministic)try{storage?.setItem(STORAGE_KEY,mode);}catch(_){}
      return true;
    }
    function resize(){
      const next=nominal(mode);
      if(Math.abs(next-target)<1e-9)return false;
      // A real viewport/DPI change starts a new measurement interval.
      const changed=apply(next);
      target=next;slowFrames=fastFrames=0;
      return changed;
    }
    function beforeFrame(moving,rawMs,renderMs){
      if(mode!=='auto'||deterministic)return false;
      if(!moving&&Math.abs(ratio-target)>1e-9){
        slowFrames=fastFrames=0;
        return apply(target);
      }
      const interval=Math.max(Number(rawMs)||0,Number(renderMs)||0);
      if(moving&&interval>75&&slowFrames>=2&&ratio>target*.61){
        slowFrames=0;
        return apply(Math.max(target*.60,ratio*.80));
      }
      if(moving&&renderMs<29&&fastFrames>=12&&ratio<target){
        fastFrames=0;
        return apply(Math.min(target,ratio*1.12));
      }
      return false;
    }
    function recordFrame(interval){
      if(mode!=='auto'||deterministic)return;
      slowFrames=interval>75?slowFrames+1:0;
      fastFrames=interval<29?fastFrames+1:0;
    }
    function state(){
      const canvas=renderer.domElement;
      const drawingBuffer=canvas&&Number.isFinite(canvas.width)&&Number.isFinite(canvas.height)?{width:canvas.width,height:canvas.height}:null;
      return {mode,label:MODES[mode],adaptive:mode==='auto'&&!deterministic,pixelRatio:actualRatio(),targetPixelRatio:target,drawingBuffer,antialias};
    }
    function group(){return {id:'quality',label:'画质',items:Object.entries(MODES).map(([value,label])=>({id:'ep01:quality:'+value,label,type:'button',active:mode===value}))};}
    // Evidence capture preserves legacy full device-ratio screenshots even if
    // the user's walk view is using a lower resolution; a manually selected
    // higher ratio may produce a sharper capture. Restore the real view after.
    function captureRatio(){return Math.max(dpr(),ratio);}
    return Object.freeze({set,resize,beforeFrame,recordFrame,state,group,captureRatio});
  }
  return Object.freeze({create,MODES,STORAGE_KEY});
});
