/* EP01 only: mutually exclusive, reversible, in-place render probes.
 * Explicit debug opt-in. Default production scene is unchanged. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.EP01RenderDiagnostic=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const modes=Object.freeze({baseline:'原画面对照',direct:'只关闭 HDR 后处理',environment:'只关闭环境反射',area:'只关闭矩形面积光'});
  const names=new Set(['EP01Grade3_westSkyAperture','EP01Grade3_ceilingArea']);
  function create({scene,photo,enabled=false,onChange=()=>{}}={}){
    const active=enabled===true;
    let mode='baseline',undo=null;
    function areas(){return scene.children.filter(l=>l.isRectAreaLight&&names.has(l.name));}
    function available(next){
      if(next==='baseline')return true;
      if(next==='direct')return !!photo.depth&&typeof photo.setDiagnosticDirect==='function';
      if(next==='environment')return mode==='environment'||!!scene.environment;
      if(next==='area')return areas().length===2;
      return false;
    }
    function set(next){
      if(!active||typeof next!=='string'||!Object.prototype.hasOwnProperty.call(modes,next))return false;
      if(next===mode)return true;
      if(!available(next))return false;
      if(undo){undo();undo=null;}
      if(next==='direct'){
        if(photo.setDiagnosticDirect(true)!==true)return false;
        undo=()=>photo.setDiagnosticDirect(false);
      }else if(next==='environment'){
        const old=scene.environment;
        scene.environment=null;
        undo=()=>{scene.environment=old;};
      }else if(next==='area'){
        const snapshot=areas().map(l=>[l,l.visible]);
        for(const [l] of snapshot)l.visible=false;
        undo=()=>{for(const [l,v] of snapshot)l.visible=v;};
      }
      mode=next;onChange();
      return true;
    }
    return Object.freeze({enabled:active,set,group:()=>({id:'render-probe',label:'渲染排查 · 单因素测试（非正式画质）',items:Object.entries(modes).map(([k,label])=>({id:'ep01:renderProbe:'+k,label,type:'button',active:mode===k,disabled:!available(k)}))}),state:()=>({enabled:active,mode})});
  }
  return Object.freeze({create});
});
