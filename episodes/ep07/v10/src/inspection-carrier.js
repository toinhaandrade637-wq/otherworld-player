/* A22.08 same inspection bucket, two photographed local rails. The unseen
 * inter-island transport route is deliberately NOT modeled or represented
 * as continuous movement. No score, route or identity outcome is emitted. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP07InspectionCarrier=api;})(globalThis,function(){'use strict';
function create(T){
 const steel=new T.MeshStandardMaterial({name:'weathered inspection rail',color:0x536266,roughness:.71,metalness:.58}), iron=new T.MeshStandardMaterial({name:'oxidized steel',color:0x40484a,roughness:.85,metalness:.55}), floor=new T.MeshStandardMaterial({name:'wet bucket bottom',color:0x686f71,roughness:.76,metalness:.45}), painted=new T.MeshStandardMaterial({name:'physically transferred red pigment',color:0xca322b,roughness:.7,metalness:0});
 const v=(...p)=>new T.Vector3(...p),stations=new Map();let owner=0,p=1,pigment=false,trace=[],sign=null;
 const body=new T.Group();body.name='A22.08 unique inspection bucket';
 const mesh=(g,geo,mat,pos)=>{let o=new T.Mesh(geo,mat);o.position.set(...pos);o.castShadow=o.receiveShadow=true;g.add(o);return o;};
 const box=(g,pos,dim,mat=steel)=>mesh(g,new T.BoxGeometry(...dim),mat,pos);
 const beam=(g,a,b,w,d=w,mat=steel)=>{let A=v(...a),B=v(...b),D=B.clone().sub(A),o=box(g,A.clone().lerp(B,.5).toArray(),[w,D.length(),d],mat);o.quaternion.setFromUnitVectors(v(0,1,0),D.normalize());return o;};
 const marker=(g,name,pos)=>{let o=new T.Object3D();o.name=name;g.add(o);o.position.set(...pos);return o;};
 const railY=3.65, bottomY=2.584, lipZ=.238;
 // One rigid suspended steel bin with open top, reinforced underside, and
 // actual carrying axle over the I-rail. Paint initially absent.
 box(body,[0,railY-.17,0],[.29,.16,.30],iron);
 for(const z of [-.057,.057])for(const x of [-.10,.10]){let w=mesh(body,new T.CylinderGeometry(.055,.055,.026,20),iron,[x,railY+.012,z]);w.rotation.x=Math.PI/2;w.name='inspection_wheel';}
 for(const z of [-.104,.104])box(body,[0,railY-.105,z],[.30,.19,.028],iron);
 for(const x of [-.10,.10])beam(body,[x,railY+.012,-.11],[x,railY+.012,.11],.018,.018,iron);
 for(const x of [-.07,.07])beam(body,[x,railY-.24,0],[x,bottomY+.32,0],.018,.018,iron);
 box(body,[0,bottomY+.04,0],[.43,.08,.476],floor);
 for(const x of [-.225,.225])box(body,[x,bottomY+.17,0],[.025,.29,.476],steel);
 for(const z of [-.225,.225])box(body,[0,bottomY+.17,z],[.43,.29,.025],steel);
 const contact=marker(body,'bucket_bottom_actual_contact',[0,bottomY,lipZ]);
 const red=box(body,[0,bottomY-.0008,.192],[.115,.0016,.089],painted);red.visible=false;red.name='contact acquired red trace only';
 const localPaths={
  5:[[5.08,0,21.31],[8.65,0,21.31],[9.5,0,22.16],[9.5,0,27.35]],
  6:[[5.45,0,27.45],[5.45,0,22.75],[4.7,0,22.0],[2.85,0,20.90]]
 };
 function curveOf(points){const V=points.map(q=>v(...q));let parts=[];for(let i=0;i<V.length-1;i++){let A=V[i],B=V[i+1];if(i===0){};parts.push(new T.LineCurve3(A,B));}return parts;}
 function at(s,p){let d=stations.get(s).curve.getPointAt(Math.max(0,Math.min(1,p)));return d;}
 function register(s,m){
  if(stations.has(s))return stations.get(s);if(![5,6].includes(s)||!m?.group)throw Error('actual stage geometry required');
  let g=new T.Group();g.name='A22.08_inspection_rail_B_'+s;g.position.y=-2.45;g.rotation.z=Math.PI;m.group.add(g);
  const curve=new T.CatmullRomCurve3(localPaths[s].map(q=>v(...q)),false,'centripetal');
  // One curved rail and underside running flange. Constant center height.
  const segments=[];for(let i=0;i<72;i++)segments.push([curve.getPointAt(i/72),curve.getPointAt((i+1)/72)]);
  segments.unshift([curve.getPointAt(0).addScaledVector(curve.getTangentAt(0),-.16),curve.getPointAt(0)]);segments.push([curve.getPointAt(1),curve.getPointAt(1).addScaledVector(curve.getTangentAt(1),.16)]);
  for(const [A,B] of segments){const d=B.clone().sub(A),mid=A.clone().lerp(B,.5),a=-Math.atan2(d.z,d.x);
   for(const [y,h,w] of [[railY,.11,.028],[railY-.065,.043,.155],[railY+.065,.035,.135]]){const b=box(g,[mid.x,y,mid.z],[d.length()+.006,h,w],steel);b.rotation.y=a;if(y<railY)b.name='inspection_running_flange';}
  }
  // Heavy column outside sign turning/bypass and the maintenance stairs.
  let columns=s===5?[[9.9,22.55],[9.9,27.85]]:[[5.9,22.75],[5.9,27.8]];
  for(const [x,z] of columns){box(g,[x,.06,z],[.58,.12,.58],floor);box(g,[x,railY*.5,z],[.19,railY,.22],iron);beam(g,[x,railY,z],[x-.55,railY,z],.16,.19);beam(g,[x,railY-.8,z],[x-.55,railY,z],.09,.11);}
  if(s===5){beam(g,[9.9,railY+.30,22.55],[5.08,railY+.30,21.31],.19,.21);beam(g,[9.9,railY-.55,22.55],[7.75,railY+.30,21.85],.12,.12);beam(g,[5.08,railY+.30,21.31],[5.08,railY,21.31],.12,.10);}
  else{beam(g,[5.9,railY+.30,22.75],[2.85,railY+.30,20.9],.17,.19);beam(g,[2.85,railY+.30,20.9],[2.85,railY,20.9],.12,.10);}
  stations.set(s,{g,curve});if(s===5)sign=m.stationSign;return stations.get(s);
 }
 function place(s,q){if(!stations.has(s))return false;owner=s;p=Math.max(0,Math.min(1,q));const g=stations.get(s).g;if(body.parent!==g)g.add(body);body.position.copy(at(s,p));let tangent=stations.get(s).curve.getTangentAt(p);body.rotation.set(0,-Math.atan2(tangent.z,tangent.x),0);body.visible=g.visible;g.updateWorldMatrix(true,true);return true;}
 function reset(){owner=0;p=1;pigment=false;red.visible=false;trace=[];body.removeFromParent();return true;}
 function start(){if(owner!==0)return false;return place(5,1);}
 function travel(q){if(!owner||Math.abs(q-p)>.050001||!Number.isFinite(q)||q<0||q>1)return false;return place(owner,q);}
 function rub(){if(owner!==5||p>1e-6||!sign?.state.text||sign.state.flip<.999||!sign.state.stamped)return false;const a=contact.getWorldPosition(v()),b=sign.paintEdge.getWorldPosition(v());const distance=a.distanceTo(b);if(distance>.008)return false;pigment=true;red.visible=true;trace.push({kind:'paint_contact',station:5,entity:body.uuid,distance,point:a.toArray()});return true;}
 function cutToSix(){if(owner!==5||p<.999||!pigment||!stations.has(6))return false;trace.push({kind:'editorial_cut_unseen_transport_not_simulated',from:5,to:6,entity:body.uuid});return place(6,0);}
 return {register,start,travel,rub,cutToSix,reset,body,contact,red,stations,setVariant(text){for(const q of stations.values())q.g.visible=!!text;body.visible=!!text;},inspect(){return {owner,progress:p,pigment,entity:body.uuid,trace:trace.slice(),nonScoring:true,interIslandRouteModeled:false};}};
}
return{create};});
