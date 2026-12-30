/* EP07 island walking contract.
 *
 * This module is deliberately independent from the scene renderer and the
 * rules engine. buildIsland attaches its output to the generated group so a
 * navigation implementation can consume the same landmark IDs for both
 * exterior faces. A/B geometry may have different authored coordinates, but
 * semantic IDs and face transforms remain stable and machine-checkable.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.EP07IslandWalkManifest=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
 const VERSION='ep07-island-walk-v1';
 const FACES=Object.freeze(['A','B']);
 const FACE_TRANSFORMS=Object.freeze({
  A:Object.freeze({rotationZ:0,translationY:1.25}),
  B:Object.freeze({rotationZ:Math.PI,translationY:-2.45})
 });
 const STATION_CONTRACT=Object.freeze({
  1:Object.freeze({name:'高脚木屋渔村',serviceSlots:12,doorSlots:7}),
  2:Object.freeze({name:'五栋白屋',serviceSlots:17,doorSlots:5}),
  3:Object.freeze({name:'晒网场长栈桥',serviceSlots:7,doorSlots:8}),
  4:Object.freeze({name:'巨轮齿轮机械港',serviceSlots:2,doorSlots:0}),
  5:Object.freeze({name:'背梯石壁港',serviceSlots:17,doorSlots:4}),
  6:Object.freeze({name:'吊斗轨道高架港',serviceSlots:7,doorSlots:1})
 });
 const finite=n=>Number.isFinite(Number(n));
 const point=p=>{if(Array.isArray(p)&&p.length===3&&p.every(finite))return p.map(Number);if(p&&finite(p.x)&&finite(p.y)&&finite(p.z))return [Number(p.x),Number(p.y),Number(p.z)];return null;};
 const clonePoint=p=>point(p);
 const clonePath=p=>Array.isArray(p)?p.map(clonePoint).filter(Boolean):[];
 const id=(station,kind,index)=>`s${station}.${kind}${index==null?'':'.'+index}`;
 function pathRows(station,kind,paths,slots=null){
  const rows=[],source=Array.isArray(paths)&&paths.length&&point(paths[0])?[paths]:(paths||[]),count=Math.max(source.length,Number(slots)||0);
  for(let i=0;i<count;i++){
   const pts=clonePath(source[i]);rows.push({id:id(station,kind,i),kind,index:i,points:pts,present:pts.length>1});
  }return rows;
 }
 function makeManifest(station,face,anchors={}){
  const s=Number(station),f=face==='B'?'B':'A',contract=STATION_CONTRACT[s];
  if(!contract)throw Error('Unknown EP07 island station '+station);
  const doors=Array.isArray(anchors.buildingDoors)?anchors.buildingDoors.map(clonePoint).filter(Boolean):[];
  const landmarks={
   dock:{id:id(s,'dock'),kind:'dock',point:clonePoint(anchors.dock||anchors.landing)},
   landing:{id:id(s,'landing'),kind:'landing',point:clonePoint(anchors.landing||anchors.dock)},
   interface:{id:id(s,'interface'),kind:'interface',bounds:anchors.interfaceBounds||null},
   outerRing:pathRows(s,'outer',anchors.paths,1),
   servicePaths:pathRows(s,'service',anchors.servicePaths,contract.serviceSlots),
   buildingDoors:Array.from({length:Math.max(doors.length,contract.doorSlots)},(_,i)=>({id:id(s,'door',i),kind:'buildingDoor',index:i,point:doors[i]||null,present:!!doors[i]}))
  };
  // The authored outer path is the island-to-landing bridge datum. Keep it
  // separate from the outer-ring rows so consumers can style or validate the
  // bridge without guessing from coordinates.
  landmarks.bridge={id:id(s,'bridge'),kind:'bridge',points:clonePath(landmarks.outerRing[0]?.points||[]),present:(landmarks.outerRing[0]?.points||[]).length>1};
  const all=[];
  for(const q of [landmarks.dock,landmarks.landing,landmarks.interface,landmarks.bridge,...landmarks.outerRing,...landmarks.servicePaths,...landmarks.buildingDoors])if(q)all.push(q);
  return {schema:VERSION,station:s,face:f,canonicalFace:'A',stationName:contract.name,
   transform:FACE_TRANSFORMS[f],bounds:anchors.groundBounds||null,landmarks,all,
   correspondence:{pairKey:`s${s}`,counterpart:`s${s}.${f==='A'?'B':'A'}`,semanticIds:all.map(q=>q.id)}};
 }
 function rectForSegment(a,b,width=3){
  const p=point(a),q=point(b);if(!p||!q)return null;const w=Math.max(.5,Number(width)||3)/2;
  return {x0:Math.min(p[0],q[0])-w,x1:Math.max(p[0],q[0])+w,z0:Math.min(p[2],q[2])-w,z1:Math.max(p[2],q[2])+w,y:p[1],y0:p[1]-.24,y1:p[1]+.24};
 }
 function surfaceSpecs(manifest,anchors){
  const rows=[];
  const add=(prefix,paths,width)=>{const source=Array.isArray(paths)&&paths.length&&point(paths[0])?[paths]:(paths||[]);for(let i=0;i<source.length;i++){const pts=source[i].points||source[i];for(let j=1;j<pts.length;j++){const rect=rectForSegment(pts[j-1],pts[j],width);if(rect)rows.push({id:`${prefix}.${i}.${j-1}`,frame:'island',layer:manifest.face==='B'?'lower':'upper',rect,source:'landmark-path'});}}};
  const b=anchors.interfaceBounds;
  if(b?.x&&b?.z){const y=Array.isArray(b.y)?b.y[0]:Number(b.y??0);rows.push({id:`s${manifest.station}.interface`,frame:'island',layer:manifest.face==='B'?'lower':'upper',rect:{x0:b.x[0],x1:b.x[1],z0:b.z[0],z1:b.z[1],y,y0:y-.24,y1:y+.24},source:'dock-interface'});}
  add(`s${manifest.station}.bridge`,manifest.landmarks.bridge.points,3);add(`s${manifest.station}.outer`,manifest.landmarks.outerRing,4);add(`s${manifest.station}.service`,manifest.landmarks.servicePaths,3);return rows;
 }
 function attach(group,station,face,anchors){
  if(!group)throw Error('Island walk manifest requires a group');
  const manifest=makeManifest(station,face,anchors||{}),surfaces=surfaceSpecs(manifest,anchors||{});
  const provider={schema:VERSION,station:manifest.station,face:manifest.face,anchors,manifest,
   getWalkLandmarks:()=>manifest.all.map(x=>({...x})),getWalkSurfaces:()=>surfaces.map(x=>({...x,rect:{...x.rect}})),
   getWalkObstacles:()=>Array.isArray(anchors?.walkObstacles)?anchors.walkObstacles.slice():[],
   getWalkNavSpec:()=>({group,manifest,terrain:group,landmarks:manifest.all})};
  group.userData=group.userData||{};group.userData.ep07WalkManifest=manifest;group.userData.ep07WalkProvider=provider;
  anchors.walkManifest=manifest;anchors.walkProvider=provider;return provider;
 }
 function compare(a,b){
  if(!a||!b||a.station!==b.station||a.face!=='A'||b.face!=='B'||a.canonicalFace!=='A'||b.canonicalFace!=='A')return {ok:false,reason:'invalid_pair'};
  const ta=FACE_TRANSFORMS.A,tb=FACE_TRANSFORMS.B,transformOk=a.transform?.rotationZ===ta.rotationZ&&a.transform?.translationY===ta.translationY&&b.transform?.rotationZ===tb.rotationZ&&b.transform?.translationY===tb.translationY;
  if(!transformOk)return {ok:false,station:a.station,reason:'face_transform_mismatch'};
  const ai=a.all.map(x=>x.id),bi=b.all.map(x=>x.id),same=ai.length===bi.length&&ai.every((x,i)=>x===bi[i]);
  return {ok:same,station:a.station,idsA:ai,idsB:bi,reason:same?null:'semantic_landmarks_mismatch'};
 }
 function stableSnapshot(m){return JSON.stringify({schema:m.schema,station:m.station,face:m.face,stationName:m.stationName,transform:m.transform,bounds:m.bounds,ids:m.all.map(x=>x.id),counts:{outer:m.landmarks.outerRing.length,service:m.landmarks.servicePaths.length,doors:m.landmarks.buildingDoors.length}});}
 return {VERSION,FACES,FACE_TRANSFORMS,STATION_CONTRACT,makeManifest,attach,compare,stableSnapshot,rectForSegment};
});
