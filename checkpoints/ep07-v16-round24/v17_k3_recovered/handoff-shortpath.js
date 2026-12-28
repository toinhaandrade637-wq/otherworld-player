'use strict';
/** Rebuilt after cloud reset against V17 final-art source, NOT old lost candidate.
 * Preserve original recorder/selector/key slot and same six cabin identities.
 * Recess only the end of candidate-six's opaque side divider after its phone;
 * the new opaque returned corner remains a private room boundary. */
module.exports=function(T,s,darkUpper){
 const ship=s.group,V=(...x)=>new T.Vector3(...x),cut=require('../v17_canonical_early_recovered/cut_box.js'),desk=darkUpper.group.getObjectByName('continuous_steel_counter'),top=desk.children.find(o=>o.isMesh&&o.geometry.type==='ExtrudeGeometry'&&Math.abs(o.position.y+.071)<.001),walls=ship.getObjectByName('upper.walls'),booth=ship.getObjectByName('upper_candidate_6'),room=ship.getObjectByName('upper.handoff_room');
 if(!top||!walls||!booth||!room||ship.getObjectByName('K3 recovered single weather egress'))throw Error('wrong source or duplicate doorway');
 ship.updateWorldMatrix(true,true);const anchorBefore=Object.fromEntries(Object.entries(darkUpper.anchors).map(([k,v])=>[k,{id:v.uuid,m:v.matrixWorld.elements.slice()}]));const recorder=desk.getObjectByName('dual_reel_recorder'),recMatrix=recorder.matrixWorld.elements.slice(),phone=booth.getObjectByName('candidate.public_voice_terminal'),phoneMatrix=phone.matrixWorld.elements.slice();
 let cuts=[],changed=[];function carve(root,lo,hi,label,pred=()=>true){root.updateWorldMatrix(true,true);for(let o of root.children.slice()){if(!o.isMesh||!pred(o))continue;o.geometry.computeBoundingBox();let n=cut(T,o,ship,lo,hi);if(n)cuts.push({label,name:o.name,id:o.uuid,n});}}
 // Same original top, no relocation of record head, key, grip, slot or controls.
 const cap=1.160,old=top.geometry.parameters,sh=new T.Shape();sh.moveTo(-1.225,-.36);sh.lineTo(cap-.004,-.36);sh.lineTo(cap-.004,.36);sh.lineTo(-1.225,.36);sh.closePath();sh.holes=(Array.isArray(old.shapes)?old.shapes[0]:old.shapes).holes.slice();top.geometry=new T.ExtrudeGeometry(sh,old.options);top.geometry.computeBoundingBox();top.geometry.computeBoundingSphere();
 for(let o of desk.children){if(o===top||!o.isMesh)continue;o.geometry.computeBoundingBox();let b=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);if(b.max.x<=cap)continue;if(o.name==='contact.counter_leg'){if(o.position.x>0)o.position.x-=.038;changed.push(o.uuid);continue;}if(o.name!=='darkbox.static_batch')throw Error('unexpected counter end '+o.name);let g=o.geometry.clone(),P=g.attributes.position,inv=o.matrix.clone().invert();for(let i=0;i<P.count;i++){let q=V().fromBufferAttribute(P,i).applyMatrix4(o.matrix);if(q.x>1){q.x=1+(q.x-1)*.745;q.applyMatrix4(inv);P.setXYZ(i,q.x,q.y,q.z);}}P.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;changed.push(o.uuid);}
 // Exact local opaque chamber wall only: phone ends at z4.802, no cuts of
 // the original nested telephone. Rear window corner is returned and sealed.
 carve(booth,[-4.256,1.249,4.830],[-4.124,3.731,5.446],'booth opaque local side return');
 carve(booth,[-4.390,1.249,5.379],[-4.189,3.731,5.556],'booth rear corner termination');
 carve(walls,[-4.191,1.249,5.379],[-4.029,3.731,5.511],'non-candidate existing filler removal');
 const lo=5.05,hi=6.55,x=-4.03,y=1.25,H=2.14;
 carve(room,[x-.068,y-.001,lo],[x+.068,y+H,hi],'single weather door aperture');
 if(!cuts.some(o=>o.label==='booth opaque local side return')||!cuts.some(o=>o.label==='single weather door aperture'))throw Error('expected original wall body absent');
 const steel=new T.MeshStandardMaterial({color:0x596d70,roughness:.66,metalness:.55}),opaque=new T.MeshStandardMaterial({color:0x83918d,roughness:.79,metalness:.25}),deckMat=new T.MeshStandardMaterial({color:0x657875,roughness:.83,metalness:.50}),g=new T.Group();g.name='K3 recovered single weather egress';ship.add(g);const parts=[],wallsNew=[];
 function box(p,n,c,d,mat=steel){let o=new T.Mesh(new T.BoxGeometry(...d),mat);o.name=n;o.position.set(...c);p.add(o);parts.push(o);return o;}
 function beam(p,n,A,B,r=.035){let a=V(...A),b=V(...B),d=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),16),steel);o.name=n;o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());p.add(o);parts.push(o);return o;}
 function wall(A,B,name){let dx=B[0]-A[0],dz=B[1]-A[1],o=box(g,name,[(A[0]+B[0])/2,2.49,(A[1]+B[1])/2],[Math.hypot(dx,dz),2.48,.13],opaque);o.rotation.y=-Math.atan2(dz,dx);wallsNew.push(o);return o;}
 // This is a real closed L/chamfer, not opening a private booth. Corner
 // phone stays fixed; original glazing at side is capped by its opaque jamb.
 wall([-4.19,4.83],[-4.39,5.05],'opaque chamfer part of same candidate-six room');wall([-4.39,5.05],[-4.39,5.445],'opaque returned candidate-six divider');wall([-4.53,5.445],[-4.39,5.445],'opaque rear window edge return');
 const jamb=[];for(let z of [lo-.028,hi+.028])jamb.push(box(g,'actual weather load-bearing jamb',[x,y+H/2,z],[.18,H+.08,.056]));box(g,'actual weather steel header',[x,y+H+.047,(lo+hi)/2],[.18,.095,hi-lo+.112]);box(g,'truly flush threshold',[x,y-.006,(lo+hi)/2],[.18,.012,hi-lo],deckMat);
 box(g,'inside solid weather door parking track',[x+.10,y+H+.044,4.96],[.12,.065,3.22]);let leaf=new T.Group();leaf.name='one physical weather door leaf';g.add(leaf);box(leaf,'opaque steel door leaf',[0,y+H/2,0],[.065,H-.035,hi-lo-.022],opaque);box(leaf,'actual weather pull',[.075,y+1.03,.48],[.10,.22,.055]);let p=0;
 function door(q){p=Math.max(0,Math.min(1,q));leaf.position.set(x+.095,0,(lo+hi)/2-1.74*p);leaf.updateWorldMatrix(true,true);s.anchors.geometryRevision=(s.anchors.geometryRevision||0)+1;}
 // Original non-game port deck connects to one small protected observation
 // landing; no new scoring route or player identity. Same real ship datum.
 const x0=-5.55,x1=-4.09,z0=6.40,z1=7.72;const rail=ship.getObjectByName('upper.outer_rail');carve(rail,[x0,y+.020,6.38],[x1,y+1.12,6.86],'actual existing observation rail mouth');
 let landing=box(g,'real observation cantilever footplate',[(x0+x1)/2,y-.065,(z0+z1)/2],[x1-x0,.13,z1-z0],deckMat);let support=[];
 const existing=[];ship.traverseVisible(o=>{if(o.isMesh&&!o.material?.transparent&&!parts.includes(o)&&!o.name.includes('door leaf'))existing.push(o);});ship.updateWorldMatrix(true,true);
 for(let xx of [x0+.14,x1-.14]){let a=ship.localToWorld(V(xx,1.02,6.83)),dir=V(0,0,-1).transformDirection(ship.matrixWorld),hit=new T.Raycaster(a,dir,.005,.60).intersectObjects(existing,false)[0];if(!hit)throw Error('observation landing has no measured ship support '+xx);let A=ship.worldToLocal(hit.point.clone()),B=V(xx,y-.14,7.48);support.push({from:A.toArray(),to:B.toArray(),source:hit.object.name});beam(g,'actual observation cantilever compression strut',A.toArray(),B.toArray(),.055);box(g,'actual observation supporting footplate',[A.x,A.y,A.z+.01],[.16,.14,.023]);}
 let guards=[];function guard(A,B,parent=g){for(let h of [.48,1.04])guards.push(beam(parent,'actual observation guard',[A[0],y+h,A[1]],[B[0],y+h,B[1]],.029));for(let a of [A,B])guards.push(beam(parent,'actual observation guard post',[a[0],y,a[1]],[a[0],y+1.04,a[1]],.031));}
 guard([x0,z0],[x0,z1]);guard([x1,z0],[x1,z1]);guard([x0,z1],[x1,z1]);
 const gates=[];let qg=0;for(let side of [-1,1]){let G=new T.Group();g.add(G);G.name='real observation gate leaf '+side;G.position.set(side<0?x0:x1,y,6.56);const width=(x1-x0)/2-.028,dx=-side;for(let h of [.48,1.02])beam(G,'actual observation gate rail',[0,h,0],[dx*width,h,0],.028);beam(G,'actual observation gate end post',[dx*width,0,0],[dx*width,1.02,0],.032);gates.push({G,side});}
 function gate(q){qg=Math.max(0,Math.min(1,q));for(let a of gates){a.G.rotation.y=a.side*Math.PI/2*qg;a.G.updateWorldMatrix(true,true);}s.anchors.geometryRevision=(s.anchors.geometryRevision||0)+1;}
 function desc(o){o.geometry.computeBoundingBox();let b=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(ship.matrixWorld.clone().invert(),o.matrixWorld));return{face:'A',id:o.name+'_'+o.uuid,xMin:b.min.x,xMax:b.max.x,zMin:b.min.z,zMax:b.max.z,yMin:b.min.y,yMax:b.max.y,active:true};}
 const baseOb=s.getWalkObstacles.bind(s),baseSu=s.getWalkSurfaces.bind(s);
 function clip(d){if(d.face!=='A')return[d];let id=String(d.id),out=[];if(id.includes('upper_candidate_6')){
  if(Math.abs(d.xMin+4.255)<.02&&Math.abs(d.xMax+4.125)<.02&&d.zMax>4.83&&d.zMin<5.44){if(d.zMin<4.83)out.push({...d,zMax:4.83,id:id+'_kept'});return out;}
  if(d.zMin>=5.37&&d.zMax<=5.56&&d.xMax>-4.39&&d.xMin<-4.18){if(d.xMin<-4.39)out.push({...d,xMax:-4.39,id:id+'_rearKept'});return out;}}
  if(id.includes('upper.walls')&&Math.abs(d.xMin+4.19)<.02&&Math.abs(d.xMax+4.03)<.02&&Math.abs(d.zMin-5.38)<.02&&Math.abs(d.zMax-5.51)<.02)return[];
  if(id.includes('upper.handoff_room')&&d.xMin<x+.07&&d.xMax>x-.07&&d.xMax-d.xMin<.24&&d.zMax>lo&&d.zMin<hi){if(d.zMin<lo)out.push({...d,zMax:lo,id:id+'_door_before'});if(d.zMax>hi)out.push({...d,zMin:hi,id:id+'_door_after'});if(d.yMax>y+H)out.push({...d,zMin:Math.max(lo,d.zMin),zMax:Math.min(hi,d.zMax),yMin:y+H,id:id+'_header'});return out;}
  if(id.includes('upper.outer_rail')&&d.xMax>x0&&d.xMin<x1&&d.zMax>6.38&&d.zMin<6.86){if(d.xMin<x0)out.push({...d,xMax:x0,id:id+'_left'});if(d.xMax>x1)out.push({...d,xMin:x1,id:id+'_right'});return out;}return[d];}
 s.getWalkObstacles=()=>[...baseOb().flatMap(clip),...wallsNew.map(desc),...jamb.map(desc),...guards.map(desc),...leaf.children.filter(o=>o.isMesh).map(desc),...gates.flatMap(o=>o.G.children.filter(o=>o.isMesh).map(desc))];
 s.getWalkSurfaces=()=>[...baseSu(),{face:'A',id:'actual K3 observation deck',xMin:x0,xMax:x1,zMin:z0,zMax:z1,y,active:true}];door(0);gate(0);ship.updateWorldMatrix(true,true);
 let counterBounds=top.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(ship.matrixWorld.clone().invert(),top.matrixWorld));let unchanged=Object.entries(darkUpper.anchors).every(([k,v])=>anchorBefore[k].id===v.uuid&&v.matrixWorld.elements.every((x,i)=>Math.abs(x-anchorBefore[k].m[i])<1e-9))&&recMatrix.every((x,i)=>Math.abs(x-recorder.matrixWorld.elements[i])<1e-9)&&phoneMatrix.every((x,i)=>Math.abs(x-phone.matrixWorld.elements[i])<1e-9);if(!unchanged)throw Error('actual anchor or recorder or phone moved');
 return{g,door,gate,leaf,gates,landing,parts,cuts,changed,unchanged,counterBounds,support,scope:'independent recovered V17-art physical candidate; no game scoring modifications'};
};
