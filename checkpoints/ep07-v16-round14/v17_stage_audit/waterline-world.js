const fs=require('fs'),path=require('path'),assert=require('assert');
const src=path.resolve(process.argv[2]||path.join(__dirname,'../v17_material_clip_candidate'));
const T=require(src+'/three.min.js');global.window=global;global.THREE=T;global.EP07BedrockCut=require(src+'/terrain_clip.js');require(src+'/islands.js');
const water=fs.readFileSync(src+'/water.js','utf8'),start=water.indexOf(' function collectPlaneSegments('),end=water.indexOf(' function refreshHull(',start);
assert(start>=0&&end>start);const collect=new Function('T',water.slice(start,end)+'return collectPlaneSegments;')(T);
const report=[];
for(let station=1;station<=6;station++)for(const face of ['A','B']){
 const a=Math.PI/2-(station-1)*Math.PI/3,parent=new T.Group();parent.position.set(Math.cos(a)*410,0,Math.sin(a)*410);parent.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));
 const island=buildIsland({THREE:T},station,face),g=island.group;
 // Exact main.js loadStation A/B local transform; actual station yaw+radius.
 if(face==='A')g.position.y+=1.25;else{g.rotation.z+=Math.PI;g.position.y-=2.45;}
 parent.add(g);parent.updateWorldMatrix(true,true);
 const terrain=g.getObjectByName('V2 continuous coastal bedrock'),geom=terrain.geometry,pa=geom.attributes.position;
 assert(geom.userData.ep07WaterlineEdges&&geom.userData.ep07WaterlineLoop);
 let max=0,minY=Infinity,maxY=-Infinity,edgeCount=0,sumLength=0;
 for(const [i,j] of geom.userData.ep07WaterlineEdges){
  assert(Number.isInteger(i)&&Number.isInteger(j)&&i>=0&&i<pa.count&&j>=0&&j<pa.count);
  const A=new T.Vector3().fromBufferAttribute(pa,i).applyMatrix4(terrain.matrixWorld),B=new T.Vector3().fromBufferAttribute(pa,j).applyMatrix4(terrain.matrixWorld);
  max=Math.max(max,Math.abs(A.y),Math.abs(B.y));assert(Math.abs(A.y)<.00001&&Math.abs(B.y)<.00001);
  if(A.distanceTo(B)>1e-5){edgeCount++;sumLength+=Math.hypot(A.x-B.x,A.z-B.z);}
 }
 for(let i=0;i<pa.count;i++){const P=new T.Vector3().fromBufferAttribute(pa,i).applyMatrix4(terrain.matrixWorld);minY=Math.min(minY,P.y);maxY=Math.max(maxY,P.y);}
 assert(face==='A'?minY>=-.00001:maxY<=.00001,'bedrock in correct half-space');
 let actual=0,len=0;const n=collect(terrain,terrain.matrixWorld,(a,b)=>{actual++;len+=Math.hypot(a[0]-b[0],a[1]-b[1]);});
 assert(n===actual&&n===edgeCount&&Math.abs(sumLength-len)<1e-8,'actual water collector consumes exact transformed edges');
 const row={station,face,edgeCount,maxWaterPlaneErrorM:max,worldY:[minY,maxY],shoreLengthM:len,loopVertices:geom.userData.ep07WaterlineLoop.length};report.push(row);console.log(JSON.stringify(row));
}
console.log('PASS all 12 physical faces, actual transformed shoreline collector, local A/B clipping mapped to world y=0');
