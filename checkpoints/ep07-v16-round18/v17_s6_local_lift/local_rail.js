// Independent station-six physical continuation. No scoring, no clue UI.
// Same actual body on same supported flanges; movable terminal carriage
// stays on rail during vertical travel.
module.exports=function(T,carrier,m){
 const s=carrier.stations.get(6),g=s.g,V=(...q)=>new T.Vector3(...q),p=s.curve.getPointAt(1),t=s.curve.getTangentAt(1);
 const end=V(2.85,0,13.68),a=p.clone().addScaledVector(t,.40),f=end.clone().add(V(0,0,.75)), b=f.clone().add(V(0,0,.40));
 const fixed=new T.CurvePath();fixed.add(new T.LineCurve3(p,a));fixed.add(new T.CubicBezierCurve3(a,a.clone().addScaledVector(t,1.30),b.clone().add(V(0,0,2.1)),b));fixed.add(new T.LineCurve3(b,f));const tablePath=new T.LineCurve3(f,end), C=new T.CurvePath();for(let q of fixed.curves)C.add(q);C.add(tablePath);
 // Stop point p1 remains exactly the original observation position.
 const steel=new T.MeshStandardMaterial({color:0x536266,roughness:.71,metalness:.58}),iron=new T.MeshStandardMaterial({color:0x414f53,roughness:.78,metalness:.50}),rails=[],supports=[];
 const mk=(parent,name,at,size,mat=steel)=>{let o=new T.Mesh(new T.BoxGeometry(...size),mat);o.name=name;o.position.copy(at);parent.add(o);return o;};
 const beam=(name,a,b,w=.14,parent=g)=>{let d=b.clone().sub(a),o=mk(parent,name,a.clone().lerp(b,.5),[w,d.length(),w],iron);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());supports.push(o);return o;};
 function rail(parent,curve){let N=Math.ceil(curve.getLength()/.035);for(let i=0;i<N;i++){let a=curve.getPointAt(i/N),b=curve.getPointAt((i+1)/N),d=b.clone().sub(a),mid=a.clone().lerp(b,.5);for(let [y,h,w,name] of [[4.985,.043,.155,'running flange'],[5.05,.11,.028,'rail web'],[5.115,.035,.135,'upper flange']]){let o=mk(parent,'local six '+name,mid.clone().add(V(0,y,0)),[d.length()+.004,h,w]);o.rotation.y=-Math.atan2(d.z,d.x);if(name==='running flange')rails.push(o);}}}
 // Preserve old p1 endpoint but replace obsolete permanent loading stairs
 // and guard with the new local two-level terminal (not yet approved).
 const removed=g.children.slice(g.children.indexOf(s.landing)).filter(o=>o!==carrier.body);
 for(let o of removed)o.removeFromParent();
 // Fixed rail stops 0.75m before boarding center; vertical table has
 // 1.5m rail length and four locked steel guide wheels.
 const split=fixed.getLength()/C.getLength();
 // Moving rail is an actual spatial frame preserving the bucket's world pose.
 const elevator=new T.Group();elevator.name='local inspection lift moving rail frame';g.add(elevator);
 rail(g,fixed);rail(elevator,tablePath);rail(elevator,new T.LineCurve3(end.clone(),end.clone().add(V(0,0,-.34))));
 // At full height the same movable rail overlaps no fixed body except contact seam.
 const roots=[];
 // Existing six shoreline steel posts at x3.8/4.32,z20.90 and real
 // station6 landing's pontoon-supported chords at x2.15/4.91,z12.995
 // are the physical interfaces. New ties run above the inverted deck
 // (negative local y), outside actor and elevator swept volume.
 const portalZ=14.0, guideX=[1.40,4.30], yBase=-.42, top=5.78;
 for(let i=0;i<2;i++){let x=guideX[i],ax=[3.80,4.32][i],px=[2.15,4.91][i];
  beam('real local lift portal upright',V(x,yBase,portalZ),V(x,top,portalZ),.15);
  if(i===0)beam('local lift shore anchor tie',V(x,yBase,portalZ),V(ax,yBase,20.9),.24);else{beam('local lift shore anchor elbow',V(x,yBase,portalZ),V(4.90,yBase,14.55),.24);beam('local lift outside shore anchor tie',V(4.90,yBase,14.55),V(4.90,yBase,18.40),.24);beam('local lift shore anchor return',V(4.90,yBase,18.40),V(ax,yBase,20.9),.24);}
  beam('local lift platform load tie',V(x,yBase,portalZ),V(px,yBase,12.95),.22);
  beam('shore anchor contact rise',V(ax,yBase,20.9),V(ax,-.20,20.9),.12);
  beam('pontoon chord contact rise',V(px,yBase,12.95),V(px,-.17,12.95),.12);
  roots.push(V(ax,-.20,20.9),V(px,-.17,12.95));
 }
 beam('actual fixed lift portal crown',V(1.4,top,portalZ),V(4.3,top,portalZ),.24);
 // Continuous fixed rail support above wheels ties to original physical
 // p1 overhead beam and the new station portal.
 const N=Math.ceil(fixed.getLength()/.28);
 for(let j=0;j<N;j++){let a=fixed.getPointAt(j/N),b=fixed.getPointAt((j+1)/N);beam('continuous local inspection girder',a.clone().add(V(0,5.42,0)),b.clone().add(V(0,5.42,0)),.21);}
 for(let j=0;j<=Math.ceil(fixed.getLength()/.55);j++){let p=fixed.getPointAt(j/Math.ceil(fixed.getLength()/.55));beam('local rail upper flange hanger',p.clone().add(V(0,5.1325,0)),p.clone().add(V(0,5.33,0)),.025);}
 beam('p1 original girder connection',p.clone().add(V(0,5.30,0)),p.clone().add(V(0,5.42,0)),.095);
 beam('terminal upper girder brace',f.clone().add(V(0,5.42,0)),V(4.30,5.78,portalZ),.17);
 const moving=beam('actual moving lift crosshead',V(1.4,5.44,portalZ),V(4.3,5.44,portalZ),.18,elevator);
 beam('moving rail suspension',V(2.85,5.1325,portalZ),V(2.85,5.36,portalZ),.025,elevator);
 beam('moving rail upper longitudinal frame',V(2.85,5.42,14.35),V(2.85,5.42,13.34),.18,elevator);
 for(let x of guideX){let sleeve=mk(elevator,'steel traveling guide sleeve',V(x,5.44,portalZ),[.24,.27,.24],iron);supports.push(sleeve);}
 const drive=mk(g,'sealed local lift brake and drive',V(2.85,5.91,portalZ),[.43,.26,.35],iron);supports.push(drive);
 const cables=guideX.map(x=>mk(g,'physical moving lift tension cable',V(x,5.63,portalZ-.13),[.018,.31,.018],iron));
 supports.push(...cables);

 // Preserve real gate, give inward sweep physical clearance to adjacent guard.
 carrier.gate.position.z=-.505;carrier.gate.scale.z=1.01/1.10;mk(carrier.body,'local gate hinge backing plate',V(.52,carrier.dimensions.floorY+.55,-.5325),[.055,.17,.055],iron);
 const sill=new T.Group();sill.name='physical six boarding sill hinge';sill.position.set(.60,carrier.dimensions.floorY+.019,0);carrier.body.add(sill);mk(sill,'physical 90mm boarding threshold',V(.045,-.009,0),[.09,.018,.94],iron);sill.rotation.z=Math.PI/2;
 let lift=0;function gatePose(q,canOpen){if(lift>1e-6&&lift<.999999)return false;if(!carrier.setLocalSixGatePosition(Math.min(1,q*2),elevator,canOpen))return false;sill.rotation.z=Math.PI/2*(1-Math.max(0,q*2-1));carrier.body.updateWorldMatrix(true,true);return true;}function gate(open,canOpen){return gatePose(open?1:0,canOpen);}
 function setLift(q){if(!(q>=0&&q<=1))throw Error('bad lift stroke');if(q!==lift&&(Math.abs(carrier.gate.rotation.y)>1e-6||Math.abs(sill.rotation.z-Math.PI/2)>1e-6))throw Error('actual gate/sill must shut before lift');lift=q;elevator.position.y=-carrier.dimensions.floorY*q;for(let c of cables){let h=5.78-(5.44+elevator.position.y);c.position.y=5.78-h*.5;c.scale.y=h/.31;}g.updateWorldMatrix(true,true);}
 function verify(body){body.updateWorldMatrix(true,true);let obs=[];s.g.traverse(o=>{if(o.name==='inspection_running_flange')obs.push(o)});obs.push(...rails);let ok=true;body.traverse(o=>{if(o.name!=='inspection_wheel')return;let p=o.getWorldPosition(V()),dir=V(1,0,0).transformDirection(body.matrixWorld),gap=Infinity;for(let off of [0,.004,-.004,.008,-.008,.012,-.012,.016,-.016]){let hit=new T.Raycaster(p.clone().addScaledVector(dir,off),V(0,1,0),.001,.1).intersectObjects(obs,false)[0];if(hit)gap=Math.min(gap,Math.abs(hit.distance-Math.sqrt(.055*.055-off*off)));}if(gap>.003){console.log('wheel gap',gap,p.toArray());ok=false;}});return ok;}
 tablePath.updateArcLengths();setLift(0);g.updateWorldMatrix(true,true);return{g,C,fixed,tablePath,elevator,rails,supports,removed,roots,setLift,gate,gatePose,sill,verify,end,split};
};
