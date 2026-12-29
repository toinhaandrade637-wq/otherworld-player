/* Walk only on the existing native steel plates; never on a raised wing or
 * a fictional floor. Fixed IDs are shared by free inspection and rule walk.
 * Rectangles are extracted in the ship's local metre frame from actual meshes.
 * This adapter does not certify the game preflight or grant clock permission. */
(function(G){'use strict';
const floors=new Set(['fixed receiver landing','folding threshold','receiver hinged seam tread','receiver actual inboard seam tread','receiver short tongue walk plate','receiver actual sliding seam closure']);
const hazards=/^(stanchion|outboard rail|sliding guard|sliding post|receiver fixed outside (?:stanchion|rail)|receiver safety slide upright|receiver sliding gate (?:vertical|cross rail))$/;
function bind(T,nav,ship,stage,short){
 const prefix='receiver-live-v41:';nav.clearPrefix(prefix);
 const sources=[stage?.group,short?.group].filter(Boolean),entries=[];
 for(const root of sources)for(const deck of root.children){const sign=deck.scale.y<0?-1:1,layer=sign===1?'upper':'lower',base=deck.position.y;
  deck.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||!floors.has(o.name)&&!hazards.test(o.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   entries.push({o,sign,layer,base,visible:false,floor:false,wall:false,rect:null,y:base});});}
 function recalc(){
  ship.updateWorldMatrix(true,false);for(const root of sources)root.updateWorldMatrix(false,true);let inv=ship.matrixWorld.clone().invert(),changed=false;
  for(const e of entries){const {o,sign,base}=e;let visible=true;for(let p=o;p;p=p.parent){if(!p.visible){visible=false;break;}if(p===ship)break;}
   const m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),b=o.geometry.boundingBox.clone().applyMatrix4(m),n=new T.Vector3(0,1,0).transformDirection(m),horizontal=Math.abs(n.y)>.99995,lo=Math.min(sign*(b.min.y-base),sign*(b.max.y-base)),hi=Math.max(sign*(b.min.y-base),sign*(b.max.y-base));
   const floor=visible&&floors.has(o.name)&&horizontal&&lo<.03&&hi>-.04&&hi<.08,wall=visible&&(hazards.test(o.name)||floors.has(o.name)&&!horizontal)&&hi>.075&&lo<1.85;
   const r={x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,y0:b.min.y,y1:b.max.y},y=sign>0?b.max.y:b.min.y;
   if(e.floor!==floor||e.wall!==wall||!e.rect||Object.keys(r).some(k=>Math.abs(r[k]-e.rect[k])>1e-6))changed=true;
   Object.assign(e,{visible,floor,wall,rect:r,y});
  }return changed;
 }
 recalc();
 for(let i=0;i<entries.length;i++){const e=entries[i];
  if(floors.has(e.o.name))nav.surface(prefix+'surface:'+i,'ship',e.layer,()=>e.rect,{enabled:()=>e.floor,y:()=>e.y});
  nav.obstacle(prefix+'obstacle:'+i,'ship',e.layer,()=>e.rect,{enabled:()=>e.wall});
 }
 nav.providerRefresh.push({id:prefix,refresh:recalc});return {entries,recalc};
}
G.EP07ReceiverLiveNavV41={bind};
if(typeof module==='object'&&module.exports)module.exports=G.EP07ReceiverLiveNavV41;
})(globalThis);
