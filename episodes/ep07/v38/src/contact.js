/*
 * EP07 restrained geometry-derived grounding shadows.
 * Drawn just above real deck surfaces. Neither baseColor, screen-space AO nor collisions are changed.
 * Static contact source uses the same per-object bounds as the walk system, before draw-call batching.
 * The optional extraGroups array adds static props (e.g. actual darkbox). Dynamic gates/doors excluded.
 */
(function(){'use strict';
function buildContactPatches(obstacles,surfaces,opt={}){
 const floorEpsilon=opt.floorEpsilon??.038,cap=opt.maxSourceCount??1200,patches=[],used=[],counts={eligible:0,skipped:0,patches:0,A:0,B:0};let sourceN=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=x=>Number.isFinite(x);
 for(const o of obstacles||[]){
   if(sourceN>=cap)break;
   if(!o||o.dynamic||o.active===false||/door|gate|leaf|apron|return_exit|threshold|lamp/i.test(o.id||'')){counts.skipped++;continue;}
   if(!['A','B'].includes(o.face)||!['xMin','xMax','zMin','zMax','yMin','yMax'].every(k=>num(o[k]))){counts.skipped++;continue;}
   const w=o.xMax-o.xMin,d=o.zMax-o.zMin,h=o.yMax-o.yMin,sign=o.face==='A'?1:-1;
   // Exclude trim, flat decals, broad floor panels and overhead fixtures.
   if(w<.018||d<.018||h<.09||Math.min(w,d)>1.35||Math.max(w,d)>38){counts.skipped++;continue;}
   const wall=Math.min(w,d)<=.28&&Math.max(w,d)>=.55&&h>=.4,foot=Math.max(w,d)<=.34,bulk=!wall&&!foot;
   let r=wall?opt.wallRadius??.115:foot?opt.footRadius??.087:opt.bulkRadius??.12;
   let alpha=wall?opt.wallAlpha??.23:foot?opt.footAlpha??.30:opt.bulkAlpha??.21;
   r=clamp(r,.025,.22);alpha=clamp(alpha,0,.38);
   const ss=(surfaces||[]).filter(s=>s.face===o.face&&num(s.y)&&num(s.xMin)&&num(s.xMax)&&num(s.zMin)&&num(s.zMax));
   const eligible=ss.filter(s=>{
     const lo=Math.min(sign*(o.yMin-s.y),sign*(o.yMax-s.y)),hi=Math.max(sign*(o.yMin-s.y),sign*(o.yMax-s.y));
     // Grounded only: no floating furniture and no fixture reaching through deck.
     return lo>=-.11&&lo<=floorEpsilon&&hi>=.085&&o.xMax+r>s.xMin&&o.xMin-r<s.xMax&&o.zMax+r>s.zMin&&o.zMin-r<s.zMax;
   });
   if(!eligible.length){counts.skipped++;continue;}
   const x0=o.xMin-r,x1=o.xMax+r,z0=o.zMin-r,z1=o.zMax+r,cx=(o.xMin+o.xMax)/2,cz=(o.zMin+o.zMax)/2;
   // Clip to the UNION of actual physical deck rectangles: no overlapping duplicate quads, no shadow floating above water.
   // Keep a small margin from outer unsupported edge; adjacent real zones still join seamlessly.
   const levels=new Map();
   for(let s of eligible){let k=s.y.toFixed(4),arr=levels.get(k)||[];arr.push(s);levels.set(k,arr);}
   let added=0;
   for(const [yy,arr] of levels){let y=+yy+sign*(opt.lift??.004);
     const xs=[x0,x1],zs=[z0,z1];
     for(const s of arr){xs.push(clamp(s.xMin,x0,x1),clamp(s.xMax,x0,x1));zs.push(clamp(s.zMin,z0,z1),clamp(s.zMax,z0,z1));}
     const X=[...new Set(xs)].sort((a,b)=>a-b),Z=[...new Set(zs)].sort((a,b)=>a-b);
     for(let i=0;i<X.length-1;i++)for(let j=0;j<Z.length-1;j++){let ax=X[i],bx=X[i+1],az=Z[j],bz=Z[j+1];if(bx-ax<.0002||bz-az<.0002)continue;let px=(ax+bx)/2,pz=(az+bz)/2;if(!arr.some(s=>px>=s.xMin&&px<=s.xMax&&pz>=s.zMin&&pz<=s.zMax))continue;
       patches.push({face:o.face,id:o.id||'',x0:ax,x1:bx,z0:az,z1:bz,y,cx,cz,hx:w/2,hz:d/2,r,alpha});added++;
     }
   }
   if(added){sourceN++;counts.eligible++;counts[o.face]++;counts.patches+=added;used.push({id:o.id||'',face:o.face,wall,foot,source:{xMin:o.xMin,xMax:o.xMax,zMin:o.zMin,zMax:o.zMax,yMin:o.yMin,yMax:o.yMax},patches:added});}
 }
 return {patches,counts,used};
}
function collectExtras(root,shipObj,extraGroups,T){
 root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),out=[];
 for(const item of extraGroups||[]){const g=item.group||item;let f=item.face;if(!g?.traverse||!['A','B'].includes(f))continue;g.updateWorldMatrix(true,true);
   g.traverse(o=>{if(!o.isMesh||!o.visible||o.isInstancedMesh||!o.geometry?.attributes?.position||o.material?.transparent||o.material?.isMeshBasicMaterial)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
     let mat=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),b=o.geometry.boundingBox.clone().applyMatrix4(mat);if(b.isEmpty())return;
     out.push({face:f,id:'extra.'+(o.name||o.parent?.name||'prop')+'::'+o.id,xMin:b.min.x,xMax:b.max.x,zMin:b.min.z,zMax:b.max.z,yMin:b.min.y,yMax:b.max.y,dynamic:false,active:true});
   });
 }
 return out;
}
window.EP07Contact={buildContactPatches};
window.applyContacts=function(shipObj,opt={}){
 const T=opt.THREE||window.THREE,root=shipObj?.group||shipObj;if(!T||!root?.isObject3D||!shipObj.getWalkObstacles||!shipObj.getWalkSurfaces)return {ok:false,reason:'Missing real deck surfaces or geometry bounds'};
 let old=root.getObjectByName('EP07_static_contact_shadows');
 if(old){old.traverse(o=>{if(o.isMesh){o.geometry?.dispose();o.material?.dispose()}});old.removeFromParent();}
 let input=shipObj.getWalkObstacles().filter(x=>!x.dynamic);
 input=input.concat(collectExtras(root,shipObj,opt.extraGroups,T));
 const result=buildContactPatches(input,shipObj.getWalkSurfaces(),opt),group=new T.Group();group.name='EP07_static_contact_shadows';root.add(group);
 for(const face of ['A','B']){
   const a=result.patches.filter(p=>p.face===face);if(!a.length)continue;const pos=[],local=[],params=[],idx=[];
   for(const s of a){let i=pos.length/3;for(const [x,z] of [[s.x0,s.z0],[s.x1,s.z0],[s.x1,s.z1],[s.x0,s.z1]]){pos.push(x,s.y,z);local.push(x-s.cx,z-s.cz);params.push(s.hx,s.hz,s.r,s.alpha);}idx.push(i,i+2,i+1,i,i+3,i+2);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('rectLocal',new T.Float32BufferAttribute(local,2));g.setAttribute('rectParams',new T.Float32BufferAttribute(params,4));g.setIndex(idx);g.computeBoundingSphere();
   const m=new T.ShaderMaterial({name:'EP07 local geometry contact',transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-.5,polygonOffsetUnits:-1,toneMapped:false,
     uniforms:{strength:{value:clamp01(opt.strength??1)}},
     vertexShader:'attribute vec2 rectLocal; attribute vec4 rectParams; varying vec2 vRectLocal; varying vec4 vRect; void main(){vRectLocal=rectLocal;vRect=rectParams;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:'uniform float strength; varying vec2 vRectLocal; varying vec4 vRect; void main(){vec2 d=max(abs(vRectLocal)-vRect.xy,vec2(0.)); float dist=length(d); float a=vRect.w*pow(1.-smoothstep(0.,vRect.z,dist),1.65)*strength; if(a<.002)discard; gl_FragColor=vec4(.029,.033,.034,a); }'
   });
   const mesh=new T.Mesh(g,m);mesh.name='EP07_contacts_'+face;mesh.castShadow=false;mesh.receiveShadow=false;mesh.renderOrder=-3;mesh.userData={nonInteractive:true,contactOverlay:true,face};group.add(mesh);
 }
 group.userData={contactOverlay:true,counts:result.counts};return {ok:true,group,...result,drawCalls:group.children.length,triangles:result.patches.length*2};
};
function clamp01(x){return Math.max(0,Math.min(1,x));}
})();
