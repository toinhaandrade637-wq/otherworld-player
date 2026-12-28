const path=require('path'),base=path.resolve(__dirname+'/../v16_station_candidate'),T=require(base+'/three.min.js');global.window=global;global.THREE=T;require(base+'/mechanisms.js');require(base+'/state.js');
const g=new EP07Game({auto:true,variant:'text'});g.seek(1080,{replay:true});let s=g.directorState(),m=buildMechanisms({THREE:T},1);m.update({...s,station:1,docked:true,dockProgress:1,elapsed:1090,variant:'text',visit:2,evidence:.7},0);
let scene=new T.Group();scene.add(m.group);scene.updateMatrixWorld(true);const canonical=require('./canonical_stage1')(T,m),src=[canonical.original,canonical.mirror,canonical.board,canonical.rivet,canonical.stud],ids=src.map(o=>({uuid:o.uuid,parent:o.parent.uuid}));
const A=require('./bridge_cassette')(T,m,'A',scene),B=require('./bridge_cassette')(T,m,'B',scene);A.fold(1);B.fold(1);A.stack(1);B.stack(1);
const plan=require('./paired_schedule')(A,B,c=>require('./bridge_motion_hatch')(T,c)),V=(...a)=>new T.Vector3(...a),n=Math.ceil(plan.total*60),overlap=[],hits=[],max={A:0,B:0},prev={};
function boxes(o){let r=[];o.traverse(q=>{if(q.isMesh){if(!q.geometry.boundingBox)q.geometry.computeBoundingBox();r.push({o:q,b:q.geometry.boundingBox.clone().applyMatrix4(q.matrixWorld)});}});return r;}
for(let i=0;i<=n;i++){let q=plan.pose(i*plan.total/n);for(let c of [A,B]){c.setPose(...q[c.face].p);if(prev[c.face])max[c.face]=Math.max(max[c.face],c.group.position.distanceTo(prev[c.face]));prev[c.face]=c.group.position.clone();}
 // Conservative object-bounds first. Resolve all possible contacts against actual source triangle surfaces.
 let aa=new T.Box3().setFromObject(A.group,true),bb=new T.Box3().setFromObject(B.group,true);if(!aa.intersectsBox(bb))continue;overlap.push(i);
 const as=boxes(A.group),bs=boxes(B.group);let seen=false;
 for(let x of as){for(let y of bs){if(!x.b.intersectsBox(y.b))continue;let p=x.b.getCenter(V()),sz=x.b.getSize(V());for(let k=0;k<3;k++){let d=V(0,0,0);d.setComponent(k,1);let h=new T.Raycaster(p.clone().addScaledVector(d,-sz.getComponent(k)/2-.001),d,0,sz.getComponent(k)+.002).intersectObject(y.o,false)[0];if(h){seen=true;if(hits.length<20)hits.push({i,from:x.o.name||x.o.parent.name,to:y.o.name||y.o.parent.name,point:h.point.toArray()});break;}}if(seen)break;}if(seen)break;}
}
console.log(JSON.stringify({total:plan.total,order:plan.order,frames:n+1,coarseOverlapFrames:overlap.length,firstOverlap:overlap[0],lastOverlap:overlap.at(-1),hits,max,ids:src.map((o,i)=>({same:o.uuid===ids[i].uuid,parentSame:o.parent.uuid===ids[i].parent})),clock:g.currentState().elapsed,route:s.correctRoute},null,2));
