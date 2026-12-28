(function(){'use strict';
/* EP07 V8 one fixed, hull-owned, dual-private-input transfer assembly.
 * All metres in ship.root docking datum; not a station child. No rule decisions.
 * Deck apertures are geometrically clipped, opaque guards prevent route leakage.
 */
window.EP07CentralTransfer={build(ctx,shipObj,darkboxes){
 const T=ctx.THREE||window.THREE,root=shipObj.group,group=new T.Group();group.name='ship.fixed_private_central_transfer';root.add(group);root.updateMatrixWorld(true);
 const V=(p)=>new T.Vector3(...p),metal=(c,r=.68,m=.5)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const dark=metal(0x343c40,.77,.26),frame=metal(0x717d80,.54,.65),track=metal(0x8d9188,.45,.72),bronze=metal(0x887353,.5,.68),seal=metal(0x242927,.94,.02),coat=metal(0x526167,.69,.09),brass=metal(0xc7ac68,.49,.73),clear=new T.MeshPhysicalMaterial({color:0xaac4ca,roughness:.18,metalness:0,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
 const shell=new T.Group(),guards=new T.Group(),internal=new T.Group(),moving=new T.Group();shell.name='fixed_structural_mounts';guards.name='opaque_privacy_service_panels';internal.name='director_only_transparent_guide';moving.name='director_only_independent_slides';group.add(shell,guards,internal,moving);
 function mesh(g,m,p,pos,q,name){let o=new T.Mesh(g,m);o.position.copy(pos||new T.Vector3());if(q)o.quaternion.copy(q);o.castShadow=!m.transparent;o.receiveShadow=true;o.name=name||'';p.add(o);return o;}
 function box(size,pos,m,p=group,q=null,name){return mesh(new T.BoxGeometry(...size),m,p,V(pos),q,name);}
 function rod(a,b,r,mat,p=group,name=''){let A=V(a),B=V(b),d=B.clone().sub(A);if(d.length()<1e-6)return null;return mesh(new T.CylinderGeometry(r,r,d.length(),12),mat,p,A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),name);}
 function ringBase(cx,y,cz,sz=.27){for(let sx of [-1,1]){box([.045,.035,sz],[cx+sx*(sz-.045)/2,y,cz],frame,shell);box([sz-.09,.035,.045],[cx,y,cz+sx*(sz-.045)/2],frame,shell);for(let sz0 of [-1,1]){let o=mesh(new T.CylinderGeometry(.012,.012,.018,8),track,shell,V([cx+sx*(sz/2-.024),y+.018,cz+sz0*(sz/2-.024)]));}}}
 // Geometrically subtract a rectangular access hole from each actual deck mesh.
 // Sutherland/Hodgman splitting in mesh-local coordinates preserves UV and normals.
 function punchDeck(mesh0,worldX,worldZ,rx,rz){const geom=mesh0.geometry,at=geom.attributes,idx=geom.index;mesh0.updateWorldMatrix(true,false);const inv=mesh0.matrixWorld.clone().invert(),centre=root.localToWorld(V([worldX,0,worldZ])).applyMatrix4(inv);let x0=centre.x-rx,x1=centre.x+rx,z0=centre.z-rz,z1=centre.z+rz;
   const output={p:[],n:[],uv:[]};let changed=0;
   function vertex(i){return{p:new T.Vector3().fromBufferAttribute(at.position,i),n:new T.Vector3().fromBufferAttribute(at.normal,i),uv:new T.Vector2().fromBufferAttribute(at.uv,i)}}
   function mix(a,b,t){return{p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),uv:a.uv.clone().lerp(b.uv,t)}}
   function split(poly,axis,lim,sign){let inside=[],outside=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],aa=(a.p[axis]-lim)*sign,bb=(b.p[axis]-lim)*sign,ia=aa>=-1e-8,ib=bb>=-1e-8;(ia?inside:outside).push(a);if(ia!==ib){let v=mix(a,b,aa/(aa-bb));inside.push(v);outside.push(v);}}return{inside,outside};}
   function emit(poly){for(let j=1;j<poly.length-1;j++)for(let v of [poly[0],poly[j],poly[j+1]]){output.p.push(...v.p.toArray());output.n.push(...v.n.toArray());output.uv.push(...v.uv.toArray())}}
   const count=idx?idx.count:at.position.count;
   for(let i=0;i<count;i+=3){let P=[vertex(idx?idx.getX(i):i),vertex(idx?idx.getX(i+1):i+1),vertex(idx?idx.getX(i+2):i+2)];let ax=P.map(v=>v.p.x),az=P.map(v=>v.p.z);if(Math.max(...ax)<x0||Math.min(...ax)>x1||Math.max(...az)<z0||Math.min(...az)>z1){emit(P);continue}let inside=P;for(let [axis,lim,sign] of [['x',x0,1],['x',x1,-1],['z',z0,1],['z',z1,-1]]){if(inside.length<3)break;let s=split(inside,axis,lim,sign);emit(s.outside);inside=s.inside;}if(inside.length>=3)changed++;}
   if(changed){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(output.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(output.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(output.uv,2));g.computeBoundingSphere();mesh0.geometry=g;geom.dispose();}return changed;
 }
 function localAnchor(a){return root.worldToLocal(a.getWorldPosition(new T.Vector3())).toArray()}
 const ins=darkboxes.map(d=>({start:localAnchor(d.anchors.keyUnder),slot:localAnchor(d.anchors.keySlot)}));
 const deckY=[shipObj.anchors.upperDeck[1],shipObj.anchors.lowerDeck[1]],outY=[2.32,-3.52],outZ=6.65,riseZ=[5.55,6.01];
 const centers=[[-.92,-.48,riseZ[0]],[-.92,-.74,riseZ[1]]],outputs=[[-.45,.45],[-.45,.45]].map((a,i)=>a.map(x=>[x,outY[i],outZ]));
 const routes={},segments=[],apertures=[],punchStats=[];
 for(let i=0;i<2;i++){
   let face=i===0?'upper':'lower',d=root.getObjectByName('deck.'+face+'.walk'),p=ins[i].start;
   if(!d)throw new Error('Missing actual ship deck: '+face);
   let holes=[[p[0],p[2]],[-.45,riseZ[0]],[.45,riseZ[1]]];
   for(let [x,z] of holes){let n=punchDeck(d,x,z,.11,.105);if(!n)throw new Error('No physical deck aperture at '+face+' '+x+','+z);punchStats.push({face,x,z,triangles:n});ringBase(x,deckY[i],z,.255);apertures.push({face,x,z,y:deckY[i],width:.22,depth:.21});}
 }
 // Rectangular ducts made as genuine four-wall hollow steel sleeves along each
 // straight component. Rounded elbows share the same path and physical contact.
 // Privacy cover is removed only by explicit director inspection, never player mode.
 function rounded(points,r=.10){const cv=new T.CurvePath();for(let i=0;i<points.length-1;i++){let a=V(points[i]),b=V(points[i+1]);let p=a.clone(),q=b.clone();if(i>0)p.add(b.clone().sub(a).normalize().multiplyScalar(Math.min(r,a.distanceTo(b)*.25)));if(i<points.length-2)q.add(a.clone().sub(b).normalize().multiplyScalar(Math.min(r,a.distanceTo(b)*.25)));if(i>0){let prev=cv.curves.at(-1).getPoint(1);cv.add(new T.QuadraticBezierCurve3(prev,a,p));}cv.add(new T.LineCurve3(p,q));}return cv;}
 function straightGuide(a,b,width=.20){let A=V(a),B=V(b),mid=A.clone().add(B).multiplyScalar(.5),len=A.distanceTo(B);if(len<.001)return;let q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize()),v=(p)=>mid.clone().add(V(p).applyQuaternion(q)).toArray();
   // side plates, real open central channel; never a solid filled beam.
   for(let s of [-1,1]){box([.019,len,.18],v([s*(width-.019)/2,0,0]),frame,shell,q);box([width-.038,len,.016],v([0,0,s*.082]),s<0?seal:coat,s<0?shell:guards,q);}
   // Guide rods with positive wall separation. The carriage is narrower than both guides.
   for(let s of [-1,1]){let C=A.clone().add(V([s*.066,0,0]).applyQuaternion(q)),D=B.clone().add(V([s*.066,0,0]).applyQuaternion(q));rod(C.toArray(),D.toArray(),.009,track,internal);}
 }
 const seen=new Set(),nodes=new Map();const idOf=p=>p.map(v=>v.toFixed(3)).join(',');function addSegment(a,b){if(V(a).distanceTo(V(b))<.001)return;const code=[a,b].map(idOf).sort().join('|');if(seen.has(code))return;seen.add(code);segments.push({a,b});for(let [u,v] of [[a,b],[b,a]]){let k=idOf(u),n=nodes.get(k)||{p:u,dirs:[],r:.16};n.dirs.push(V(v).sub(V(u)).normalize());n.r=Math.min(n.r,V(u).distanceTo(V(v))*.45);nodes.set(k,n);}}
 function buildJunctions(){
   // Sleeve straight sections stop before real open junction chambers. No overlapped
   // solid elbow walls bisect the key path as with ordinary overlapping cuboids.
   for(let {a,b} of segments){let A=V(a),B=V(b),d=B.clone().sub(A).normalize(),na=nodes.get(idOf(a)),nb=nodes.get(idOf(b));let aa=A.addScaledVector(d,na.dirs.length>1?na.r:0),bb=B.addScaledVector(d,-(nb.dirs.length>1?nb.r:0));if(aa.distanceTo(bb)>.008)straightGuide(aa.toArray(),bb.toArray());}
   for(let n of nodes.values())if(n.dirs.length>1){let p=V(n.p),r=n.r;for(let axis=0;axis<3;axis++)for(let sg of [-1,1]){let norm=new T.Vector3();norm.setComponent(axis,sg);if(n.dirs.some(d=>d.dot(norm)>.90))continue;let pos=p.clone().addScaledVector(norm,r),size=[2*r+.012,2*r+.012,2*r+.012];size[axis]=.018;box(size,pos.toArray(),axis===2&&sg===1?coat:frame,axis===2&&sg===1?guards:shell,null,'hollow_transfer_junction_wall');}}
 }
 function anchor(name,p){let a=new T.Object3D();a.name=name;a.position.copy(V(p));group.add(a);return a;}
 const anchors={intakeUpper:anchor('ship.transfer.original_intake',ins[0].start),intakeLower:anchor('ship.transfer.mirror_intake',ins[1].start),centre:anchor('ship.transfer.shared_central_housing',[-.92,-.61,5.70]),coupler:anchor('ship.transfer.dock_coupler',[-.92,-.58,6.57])};
 // Shared fixed steel housing; two private parallel internal guide cells with no exposed route indicator.
 box([.54,.07,.60],[-.92,-.91,5.70],dark,shell);box([.54,.07,.60],[-.92,-.31,5.70],dark,shell);
 for(let x of [-1.16,-.68])for(let y of [-.86,-.36])rod([x,y,5.41],[x,y,5.99],.024,frame,shell);
 // brackets fasten to underside/deck plating via real long uprights, no floating box.
 for(let x of [-1.19,-.65])for(let z of [5.43,5.97]){rod([x,-.28,z],[x,1.25,z],.035,dark,shell);box([.16,.03,.14],[x,1.237,z],frame,shell);rod([x,-.94,z],[x,-2.45,z],.035,dark,shell);box([.16,.03,.14],[x,-2.437,z],frame,shell);}
 // Shared hatch cover and divider between mirrored cells. The hatch itself is not a new puzzle input.
 box([.56,.62,.04],[-.92,-.61,5.37],coat,shell);box([.56,.62,.04],[-.92,-.61,6.19],coat,guards);box([.49,.032,.54],[-.92,-.61,5.70],dark,shell);
 // Coupled docking feature inside original shell, solid mount, no additional independently moving station carrier.
 // Actual shaft is short and ends inside the hull; exterior docking sleeve is supplied by station owner.
 rod([-.92,-.58,6.00],[-.92,-.58,6.57],.055,frame,shell,'fixed_dock_coupler');
 rod([-.92,-.58,6.00],[-.92,-.58,6.57],.028,bronze,internal);
 // Two independently powered drives, bolted into the one shared hull machine case.
 // Housings/shafts/cables remain inboard (z<=5.39), away from both guide lanes.
 const driveCoat=metal(0x435052,.72,.23),machined=metal(0x8c9291,.42,.78),jointSeal=metal(0x262f31,.84,.12);driveCoat.name='EP07 service motor cast paint';machined.name='EP07 service bearing machined steel';
 function axisCylinder(r,h,x,y,z,m,name){let q=mesh(new T.CylinderGeometry(r,r,h,28),m,shell,V([x,y,z]),new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2),name);return q;}
 for(let [x,y] of [[-1.07,-.465],[-.77,-.755]]){
  axisCylinder(.088,.055,x,y,5.338,machined,'sealed gearbox mount flange');axisCylinder(.061,.19,x,y,5.225,driveCoat,'two private carriage electric drives');axisCylinder(.052,.045,x,y,5.104,driveCoat,'motor rear bearing cover');axisCylinder(.024,.050,x,y,5.075,machined,'shaft gland');
  for(let j=0;j<5;j++)axisCylinder(.069,.009,x,y,5.155+j*.034,machined,'functional cooling rib');
  for(let i=0;i<4;i++){let a=Math.PI/4+i*Math.PI/2;axisCylinder(.011,.013,x+.067*Math.cos(a),y+.067*Math.sin(a),5.302,frame,'gearbox flange hex fastener');}
  box([.08,.052,.10],[x,y+.085,5.20],driveCoat,shell,null,'motor sealed terminal box');
  rod([x,y+.107,5.20],[x,y+.16,5.20],.009,seal,shell,'motor cable strain relief');rod([x,y+.16,5.20],[-1.26,y+.16,5.20],.008,jointSeal,shell);
 }
 // Existing under-deck upright supports also carry real electrical conduit/maintenance clips.
 rod([-1.26,-.595,5.20],[-1.26,1.23,5.20],.008,jointSeal,shell,'maintenance power conduit');
 for(let y of [-.35,.05,.48,.93]){box([.038,.035,.045],[-1.26,y,5.214],frame,shell);rod([-1.26,y,5.214],[-1.19,y,5.43],.008,frame,shell);}
 // Real removable hatch face, flush captive bolts around the sealed panel.
 for(let x of [-1.15,-.69])for(let y of [-.84,-.38]){axisCylinder(.012,.009,x,y,5.348,frame,'removable hatch captive fastener');}
 // Input channels: one per isolated candidate deck, from exact under-slot exit vertically through its actual aperture.
 // They share one housing, but two concealed lanes maintain independent side interactions.
 for(let side=0;side<2;side++){
   const p=ins[side].start,cy=centers[side][1],core=centers[side],infeed=[p,[p[0],cy,p[2]],[p[0],cy,core[2]],core];
   for(let i=0;i<infeed.length-1;i++)addSegment(infeed[i],infeed[i+1]);
   for(let route=0;route<2;route++){
     const out=outputs[route][side],x=out[0],y=out[1],z=out[2],via=[core,[x,cy,core[2]],[x,y,riseZ[side]],out];
     for(let i=0;i<via.length-1;i++)addSegment(via[i],via[i+1]);
     const id=(side?'mirror':'original')+':'+(route?'down':'up'),points=infeed.concat(via.slice(1));routes[id]={points,curve:rounded(points),side,route};
     anchors[id.replace(':','_')]=anchor('ship.transfer.outlet.'+id,out);
   }
 }
 buildJunctions();
 // Receiver mouths are identical and permanent. Orientation and shape match the
 // station side; no active light or route-dependent opening on the recipient side.
 for(let r=0;r<2;r++)for(let s=0;s<2;s++){
   let [x,y,z]=outputs[r][s];for(let sg of [-1,1]){box([.035,.20,.12],[x+sg*.092,y,z-.035],frame,shell);box([.153,.025,.12],[x,y+sg*.088,z-.035],frame,shell);}box([.153,.15,.024],[x,y,z+.027],seal,shell,null,'identical_privacy_flap');
 }
 function carriage(side){let g=new T.Group();g.name='transparent_private_slide_'+side;moving.add(g);box([.116,.15,.035],[0,0,-.021],frame,g);for(let s of [-1,1])box([.012,.15,.09],[s*.052,0,0],clear,g);box([.116,.15,.009],[0,0,.045],clear,g);for(let y of [-.070,.070])box([.116,.012,.09],[0,y,0],frame,g);
   let k=new T.Group();g.add(k);k.name='transfer_key_graphic_fallback_for_isolated_QA';let tor=mesh(new T.TorusGeometry(.018,.004,8,20),brass,k,V([0,.05,.02]));box([.010,.093,.006],[0,-.007,.02],brass,k);for(let y of [-.04,-.057])box([.025,.011,.006],[.011,y,.02],brass,k);g.visible=false;return g;}
 const carriers=[carriage('original'),carriage('mirror')];
 // Actual authored cut key body and face inscription, from source hero assets.
 // Only the functional key blade and engraving enter a slot; hanging storage cord stays behind.
 const keyTemplates=Array.from({length:6},(_,i)=>root.getObjectByName('ship.key_'+(i+1))||null);
 function setPhysicalKey(g,n){n=Math.max(1,Math.min(6,Math.floor(Number(n)||1)));if(g.userData.keyIndex===n)return;let src=keyTemplates[n-1];if(!src)return;let h=g.getObjectByName('transfer_key_graphic_fallback_for_isolated_QA')||g.getObjectByName('actual_transit_key');if(!h)return;h.clear();h.name='actual_transit_key';h.position.set(0,.029,.021);for(let o of src.children)if(o.isMesh&&o.name.startsWith('Key.')){let q=o.clone(false);q.visible=true;h.add(q);}g.userData.keyIndex=n;}
 
 function normalSide(side){return side==='mirror'||side===1?1:0}
 const serviceLights=new T.Group();serviceLights.name='director_service_light_housing';internal.add(serviceLights);const lens=new T.MeshStandardMaterial({color:0xfff1db,emissive:0xffe6cf,emissiveIntensity:1.6,roughness:.7});for(let x of [-2.9,-.35]){box([.30,.095,.16],[x,1.09,5.0],frame,serviceLights);box([.24,.032,.12],[x,1.028,5.0],lens,serviceLights);let light=new T.PointLight(0xffe6cf,27,4.5,2);light.position.set(x,.94,5.0);serviceLights.add(light);}
 let inspect=false;function setInspection(on){inspect=!!on;guards.visible=!inspect;internal.visible=inspect;moving.visible=inspect;serviceLights.visible=inspect;for(let l of serviceLights.children)if(l.isLight)l.intensity=inspect?27:0;return inspect;}
 function update(s={}){setInspection(s.inspection===true&&!s.playerActive);for(let g of carriers)g.visible=false;if(!inspect||!s.docked)return false;const arr=Array.isArray(s.transfers)?s.transfers:[s];for(let a of arr){let side=normalSide(a.side),route=a.route==='up'||a.route==='upper'?'up':a.route==='down'||a.route==='lower'?'down':null,p=Math.max(0,Math.min(1,Number(a.progress)||0));if(!route||p<=0||p>=1)continue;let r=routes[(side?'mirror':'original')+':'+route],g=carriers[side],pos=r.curve.getPointAt(p),tan=r.curve.getTangentAt(p).normalize();setPhysicalKey(g,a.station??s.station??1);g.position.copy(pos);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tan);g.visible=true;}return true;}
 // Tight actual static guards extend through the aperture, never treat a hole as walkable.
 const oldObs=shipObj.getWalkObstacles.bind(shipObj),bounds=apertures.map((a,i)=>({face:a.face==='upper'?'A':'B',id:'fixed_transfer_penetration_'+i,active:true,xMin:a.x-.13,xMax:a.x+.13,zMin:a.z-.13,zMax:a.z+.13,yMin:a.face==='upper'?a.y-.015:(i%3===0?ins[1].start[1]-.008:a.y-1.09),yMax:a.face==='upper'?(i%3===0?ins[0].start[1]+.008:a.y+1.09):a.y+.015}));
 shipObj.getWalkObstacles=()=>oldObs().concat(bounds);
 setInspection(false);return{group,anchors,update,setInspection,routes,segments,punchStats,apertures,carriers,inputs:ins,outputs,centres:centers};
}};
})();
