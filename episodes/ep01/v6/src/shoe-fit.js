/* Independent Ji left-shoe geometry experiment. Native boot exterior
 * preserved except verified collar cover triangles, not applied by default.
 * Shoe/foot contact must be separately retested before any game integration. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ShoeFit=api;})(globalThis,()=>{
'use strict';
function openJiBoot(T,geometry){const g=geometry.clone(),p=g.attributes.position,ix=g.index;
 if(!ix)throw Error('unexpected native shoe indexing');const list=[];let removed=0;
 for(let i=0;i<ix.count;i+=3){let a=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)];if(a.every(k=>Math.abs(p.getY(k)-.051)<1e-6)){removed++;continue;}list.push(...a);}
 if(removed!==12)throw Error('native collar topology changed: '+removed);
 g.setIndex(list);g.computeVertexNormals();g.computeBoundingBox();g.userData.openCollarRemoved=removed;return g;}
function bareJiFoot(T){const g=new T.SphereGeometry(1,24,16);
 // Foot sized against actual native shoe interior, not its external AABB.
 g.scale(.034,.0185,.094);g.translate(0,-.025,.051);g.computeBoundingBox();g.computeVertexNormals();return g;}
return{openJiBoot,bareJiFoot};
});
