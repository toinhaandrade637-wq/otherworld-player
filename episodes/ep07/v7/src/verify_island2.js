const path=require('path'),base=__dirname,T=require(path.join(base,'three.min.js'));global.window=global;global.THREE=T;require(path.join(base,'scan_rocks.js'));require(path.join(__dirname,'islands.js'));
const houses={A:[[-35,46,9.2,8.6,4.5],[-17.1,49,9.8,9.3,4.2],[0,45.8,10.2,9.2,4.6],[17,48.7,9,8.6,4.4],[34.2,46.5,9.7,9.1,4.22]],B:[[-32,48,9.3,10,4.25],[-16,45.3,9.8,8.6,4.6],[0,49,10.5,9,4.55],[17.1,44.5,8.8,8.7,4.2],[34,49.7,10,9.2,4.7]]};
for(let face of ['A','B']){
 const o=buildIsland({THREE:T},2,face),g=o.group;g.updateMatrixWorld(true);let wall=[],glass=[],floor=[],all=[],blocks=[];
 g.traverse(m=>{if(!m.isMesh)return;all.push(m);if(m.material?.name?.match(/ChalkHouse\.(lime|stone)$/))wall.push(m);if(m.material?.name==='EP07 chalk cottage glazing')glass.push(m);if(m.material?.name?.match(/ChalkHouse\.(lime|stone|door|sash|slate|lead)$/))blocks.push(m);});
 let checks=0,glassHits=0,wallHits=0,pathSamples=0,pathMiss=0,pathWall=0;
 function ray(origin,dir,far,meshes){let r=new T.Raycaster(new T.Vector3(...origin),new T.Vector3(...dir),0,far);return r.intersectObjects(meshes,false);}
 function test(origin,dir,label,expectGlass=true){let hits=ray(origin,dir,.55,wall);if(hits.length){wallHits++;console.log('BLOCK',face,label,origin,hits[0].distance);}
 if(expectGlass){if(ray(origin,dir,.55,glass).length)glassHits++;else console.log('MISSING_GLASS',face,label,origin);}checks++;}
 function pathSegment(a,b,label,margin=.28){let dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(len/.25)),ux=dx/len,uz=dz/len;
 for(let j=0;j<=n;j++){let t=j/n,x=a[0]+t*dx,z=a[2]+t*dz,y=a[1]+t*(b[1]-a[1]);let down=ray([x,y+.36,z],[0,-1,0],.85,all);if(!down.length||Math.abs(down[0].point.y-y)>.27){pathMiss++;if(pathMiss<10)console.log('SUPPORT',face,label,x,y,z,down[0]?.point.y);}
 // Actual forward/left/right shoulder reach vs all new masonry, trim, sash, roof and downpipe geometry.
 for(let [ex,ez] of [[ux,uz],[-uz,ux],[uz,-ux]]){let hit=ray([x,y+1.0,z],[ex,0,ez],margin,blocks);if(hit.length){pathWall++;if(pathWall<10)console.log('CLEARANCE',face,label,x,y,z,hit[0].object.material.name);}}
 pathSamples++;}
 }
 const A=houses[face];
 for(let j=0;j<A.length;j++){let [x,z,w,d,H]=A[j],y=.20+(j%3)*.11,F=z-d/2,K=z+d/2,doorX=x-w*.25,i=x<-25?0:x<-9?1:x<8?2:x<25?3:4,gableFront=j%3!==2;
 test([doorX,y+1.06,F-.26],[0,0,1],'door',false);
 let fronts=i===1||i===4?[[x+w*.12,.90,1.15],[x+w*.34,.88,1.12]]:[[x+w*.22,i===2?1.75:1.28,i===2?1.32:1.16]];if(i===0||i===3)fronts.push([x-w*.4,.74,.96]);
 for(let [X,W,Q] of fronts)test([X+.16,y+1.76,F-.26],[0,0,1],'front');
 let bx=x+(i%2?1.4:-1.1);test([bx+.17,y+1.76,K+.26],[0,0,-1],'back');
 for(let s of [-1,1])test([x+s*(w/2+.18),y+1.77,z+(i%2?.9:-.6)+.16],[-s,0,0],'side');
 if(i===0||i===2||i===4){for(let s of [-1,1])if(gableFront)test([x+.15,y+H+.88,z+s*(d/2+.26)],[0,0,-s],'attic');else test([x+s*(w/2+.26),y+H+.88,z+.16],[-s,0,0],'attic');}
 pathSegment([x,.12,35],[x,.12,36.8],'side lane to approach');
 pathSegment([x,.12,36.8],[doorX,y,F-1.12],'approach');
 pathSegment([doorX,y,F-1.12],[doorX,y,F+.2],'veranda and doorstep',.20);pathSegment([doorX,y,F+.2],[doorX,y+.07,F+2.10],'occupiable cottage threshold to internal stop',.20);pathSegment([doorX,y+.07,F+2.10],[x,y+.07,F+2.10],'internal clear stopping zone',.20);
 }
 pathSegment([0,0,29],[0,.12,39],'main axis');pathSegment([-37,.12,35],[37,.12,35],'harbour transverse');if(face==='A'){for(let dZ of [-1.4,-.9,-.45,.45,.9,1.4])pathSegment([31,.12,35+dZ],[36,.12,35+dZ],'graded quay shoulder');}
 const result={face,checks,glassHits,expectedGlass:checks-A.length,wallHits,pathSamples,pathMiss,pathWall};console.log(JSON.stringify(result));
 if(wallHits||glassHits!==checks-A.length||pathMiss||pathWall)process.exitCode=1;
}
