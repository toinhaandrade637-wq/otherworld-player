/* Scale only the existing, objectively miniature distant facade.
 * Original building floor grid 0.34m, windows 0.202m, towers 3.7–4.76m.
 * Factor 9 restores real 3.06m storeys, 1.818m windows, 33–43m towers.
 * Scale distance and skyline backdrop together about the room ground origin,
 * so approximate angular proportions stay. No residential, courtyard,
 * path, light, game prop or collision geometry altered; no new mesh/data.
 * Camera far plane is render-only, and the original near/FOV stay.
 */
(function(root){
'use strict';
function apply(T,world,scene,camera,opt={}){
 const g=world?.root?.getObjectByName('courtyardRebuilt'),scale=opt.factor??9;
 if(!g||!camera?.isPerspectiveCamera||!(scale>=8&&scale<=10))return{ok:false,reason:'actual courtyard, perspective camera and physically reasonable storey scale required'};
 if(g.userData.ep01DistantCityScale)return g.userData.ep01DistantCityScale;
 const sky=g.getObjectByName('courtyardDaylightBackground'),facade=g.getObjectByName('courtyardDistantFacadeWindows');
 const buildings=g.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&o.geometry?.type==='BoxGeometry'&&o.position.x< -17.5&&o.position.x> -22.5&&o.position.y>0&&o.castShadow===false);
 if(!sky?.isMesh||!facade?.isInstancedMesh||buildings.length!==10)return{ok:false,reason:'exact existing distant architecture pattern not found',buildingParts:buildings.length};
 const b=o=>{const q=new T.Box3().setFromObject(o,true);return{min:q.min.toArray(),max:q.max.toArray(),size:q.getSize(new T.Vector3()).toArray()};};
 world.root.updateWorldMatrix(true,true);
 const oldFar=camera.far,oldNear=camera.near,oldFov=camera.fov,rows=[];
 for(const o of [...buildings,facade,sky]){
  const before=b(o),beforePos=o.position.toArray(),beforeScale=o.scale.toArray();
  o.position.multiplyScalar(scale);o.scale.multiplyScalar(scale);o.updateMatrix();o.updateMatrixWorld(true);
  rows.push({name:o.name||'existing distant building face',before,after:b(o),beforePos,beforeScale,afterPos:o.position.toArray(),afterScale:o.scale.toArray(),originalGeometryPreserved:true,castShadow:o.castShadow});
 }
 camera.far=Math.max(oldFar,300);camera.updateProjectionMatrix();
 const report={ok:true,version:'distant-city-world-scale-v1-candidate',factor:scale,originalStoreyMetres:.34,actualStoreyMetres:.34*scale,windowHeightMetres:.202*scale,towerHeightsMetres:[3.7*scale,4.76*scale],originalFloorPlaneY:0,preservedOriginalInstanceCount:facade.count,geometryChanges:'distant render-only transforms; original meshes, indices and UVs untouched',relativeScenePosition:'scaled about ground origin, not perspective image stretch',buildingParts:buildings.length,rows,camera:{farBefore:oldFar,farAfter:camera.far,nearPreserved:camera.near===oldNear,fovPreserved:camera.fov===oldFov},actualSunOrLightsChanged:false,gameRoomChanged:false,requiresGpuVisualAndDepthQA:true};
 g.userData.ep01DistantCityScale=report;return report;
}
root.EP01DistantCityScale={apply};
})(window);
