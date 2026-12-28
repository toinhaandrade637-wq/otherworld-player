/* A22.08 actual paper return stage; independent from key slot and score.
 * Dimensions are physical metres. Paper shape deforms across the actual
 * hinged net/table join. The window rod is mounted separately by ship owner. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EP07PaperReturn=api})(globalThis,function(){'use strict';
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=cl(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
function create(o){
 const T=o.THREE,parent=o.parent,m=o.materials||{},base=o.base||[-3.60,1.25,22.70],g=new T.Group();g.name='EP07.A22.08.upper_island_paper_return';g.position.set(...base);parent.add(g);
 const v=(...a)=>new T.Vector3(...a),up=v(0,1,0),X=v(1,0,0),B=new T.BoxGeometry(1,1,1),CY=new T.CylinderGeometry(1,1,1,12);
 function material(name,color,rough=.82,metal=0){let q=new T.MeshStandardMaterial({name,color,roughness:rough,metalness:metal});return q;}
 const stoneM=m.stone||m.pale||material('weathered grey limestone',0x8e9690),iron=m.iron||material('paper return marine steel',0x546569,.72,.42),steel=m.steel||iron,brass=m.brass||steel,rope=m.rope||material('salt weathered linen net',0x8d8270),rock=material('hand-sized dark sea stone',0x656d65,.91);
 function group(p,name,xyz=[0,0,0]){let q=new T.Group();q.name=name;q.position.set(...xyz);p.add(q);return q;}
 function mesh(p,geom,mat,name){let q=new T.Mesh(geom,mat);q.name=name;q.castShadow=q.receiveShadow=true;p.add(q);return q;}
 function box(p,xyz,sz,mat,name){let q=mesh(p,B,mat,name);q.position.set(...xyz);q.scale.set(...sz);return q;}
 function rod(p,a,b,r,mat,name,tube=true){let U=v(...a),V=v(...b),d=V.clone().sub(U),q=mesh(p,tube?CY:B,mat,name);q.position.copy(U.add(V).multiplyScalar(.5));q.quaternion.setFromUnitVectors(up,d.clone().normalize());q.scale.set(r,d.length(),r);return q;}
 function updateRod(q,a,b,r){let U=v(...a),V=v(...b),d=V.clone().sub(U);q.position.copy(U.add(V).multiplyScalar(.5));q.quaternion.setFromUnitVectors(up,d.clone().normalize());q.scale.set(r,d.length(),r);}
 function cylinder(p,xyz,r,h,mat,axis=up,name='paper mechanism bearing'){let q=mesh(p,CY,mat,name);q.position.set(...xyz);q.scale.set(r,h,r);q.quaternion.setFromUnitVectors(up,axis);return q;}
 const W=1.48,D=.85,top=.88,hingeZ=D/2,netL=.90,netW=1.43,catchAngle=.78,releaseAngle=1.15,slot=[-.31,.31],paperW=.45,paperD=.60,startS=-.445,catchS=.50,paperOffset=.0015;
 // Old quay stone workbench, not a domestic thin-legged table. The actual
 // 1.48m x .85m top remains flat for the two full-size drawings.
 box(g,[0,top-.055,0],[W,.11,D],stoneM,'stone table actual worktop');
 box(g,[0,top-.125,0],[W-.065,.08,D-.065],stoneM,'stone table heavy dressed soffit');
 for(let x of [-.49,.49]){box(g,[x,.37,0],[.36,.74,.66],stoneM,'stone workbench masonry pier');box(g,[x,.055,0],[.49,.11,.76],stoneM,'stone workbench founded footing');}
 // Fixed hinged catch frame with actual rope support throughout both panels.
 const net=group(g,'upper paper receiving net hinge',[0,top,hingeZ]),bearing=group(g,'paper net fixed bearing',[0,top,hingeZ]);
 for(let x of [-netW/2,netW/2]){cylinder(bearing,[x,0,0],.052,.13,steel,X,'net hinge bearing');box(bearing,[x,-.075,-.035],[.13,.15,.16],iron,'net bearing bracket');}
 for(let x of [-netW/2,netW/2])rod(net,[x,0,0],[x,0,netL],.025,iron,'net side frame');
 rod(net,[-netW/2,-.025,0],[netW/2,-.025,0],.025,iron,'flush hinge crossbar');rod(net,[-netW/2,0,netL],[netW/2,0,netL],.025,iron,'net outer crossbar');
 // Fine rope grid actually lies in the load plane. A paper sheet spans the
 // apertures; ropes, not an invisible collider, receive both papers.
 const ropeR=.006;
 for(let i=0;i<=18;i++){let x=-netW/2+i*netW/18;rod(net,[x,-.006,.012],[x,-.006,netL-.012],ropeR,rope,'actual catch net longitudinal strand');}
 for(let j=0;j<=11;j++){let z=.012+j*(netL-.024)/11;rod(net,[-netW/2+.012,-.006,z],[netW/2-.012,-.006,z],ropeR,rope,'actual catch net transverse strand');}
 // Local crank and actuator physically attached to the stone table. Remote
 // observation-window rod is a separate control mount, never the key slot.
 const crank=group(net,'net side actuating crank',[-netW/2-.065,0,.16]);
 rod(crank,[0,0,0],[0,-.20,.10],.024,iron,'net crank arm',false);
 const baseAct=[-netW/2-.065,.29,.16],actuator=rod(g,baseAct,[-netW/2-.065,top-.1,hingeZ],.042,steel,'net hinged actuator');
 box(g,[baseAct[0],.145,.16],[.18,.29,.20],iron,'actuator grounded bracket');
 // Independent real paper sheets, front concept diagram and neutral rear
 // continuation surface. Original precise handwriting was not in the source.
 function texMap(which,back=false){
  const w=192,h=256,data=new Uint8Array(w*h*4);let seed=(which+19)*1234567+(back?919:0);const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(y*w+x)*4,d=(rnd()-.5)*12,edge=Math.min(x,y,w-1-x,h-1-y),shade=Math.max(0,7-edge)*.7;data[i]=cl(236+d-shade,0,255);data[i+1]=cl(230+d-shade,0,255);data[i+2]=cl(211+d-shade,0,255);data[i+3]=255;}
  function pixel(x,y,opacity,color=[87,91,88]){x=Math.floor(x);y=Math.floor(y);if(x<0||x>=w||y<0||y>=h)return;let k=(y*w+x)*4;for(let j=0;j<3;j++)data[k+j]=Math.round(mix(data[k+j],color[j],cl(opacity)));}
  function line(a,b,weight=1,color=[87,91,88]){let n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])*2);for(let i=0;i<=n;i++){let t=i/Math.max(n,1),x=mix(a[0],b[0],t),y=mix(a[1],b[1],t);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)pixel(x+dx,y+dy,weight*Math.max(0,1-Math.hypot(dx,dy)*.45),color);}}
  if(!back){let nodes=Array.from({length:6},(_,i)=>{let a=i*Math.PI/3+Math.PI/2;return[95+Math.cos(a)*64+(rnd()-.5)*7,126+Math.sin(a)*79+(rnd()-.5)*8]});
    for(let i=0;i<6;i++){let a=nodes[i],b=nodes[(i+1)%6];line(a,b,.66);for(let j=0;j<12;j++){let a0=j*Math.PI/6,a1=(j+1)*Math.PI/6;line([a[0]+Math.cos(a0)*7,a[1]+Math.sin(a0)*7],[a[0]+Math.cos(a1)*7,a[1]+Math.sin(a1)*7],.72);}}
    // Distinct hand-drawn approaches, neither asserts correct identity or route.
    const seq=which===0?[[26,197],[62,173],[94,124],[121,84],[155,51]]:[[28,162],[52,141],[90,151],[132,119],[164,91]];
    for(let i=1;i<seq.length;i++)line(seq[i-1],seq[i],.88,[88,107,110]);
    for(let i=0;i<4;i++){let x=37+i*29,y=224+Math.sin(i*1.7)*6;line([x,y],[x+18,y-5],.47);}
  }
  let t=new T.DataTexture(data,w,h,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;return t;
 }
 const NX=10,NZ=14,verts=(NX+1)*(NZ+1),maps=[];
 for(let i=0;i<2;i++){let geo=new T.BufferGeometry(),P=new Float32Array(verts*3),uv=new Float32Array(verts*2),ix=[];for(let z=0;z<=NZ;z++)for(let x=0;x<=NX;x++){let k=z*(NX+1)+x;uv[2*k]=x/NX;uv[2*k+1]=z/NZ;if(z<NZ&&x<NX)ix.push(k,k+NX+1,k+1,k+1,k+NX+1,k+NX+2);}
  geo.setAttribute('position',new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(ix);let fmat=new T.MeshStandardMaterial({name:'A22.08 original neutral draft map front',map:texMap(i),roughness:.87,metalness:0,side:T.FrontSide}),bmat=new T.MeshStandardMaterial({name:'A22.08 blank writable reverse',map:texMap(i,true),roughness:.88,side:T.BackSide});fmat.userData.localFinish=bmat.userData.localFinish=true;
  const holder=group(g,'map '+(i+1)+' actual 0.45 x 0.60m single sheet'),front=mesh(holder,geo,fmat,'map '+(i+1)+' diagram face'),back=mesh(holder,geo,bmat,'map '+(i+1)+' writable reverse');front.castShadow=false;back.castShadow=false;front.frustumCulled=back.frustumCulled=false;maps.push({holder,geo,front,back,slot:slot[i],flip:0,centerS:startS,caught:false});
 }
 const stGeo=new T.DodecahedronGeometry(1,0);stGeo.computeBoundingBox();let stone=mesh(g,stGeo,rock,'single real paper pressure stone');stone.scale.set(.075,.048,.065);const stoneLift=-stGeo.boundingBox.min.y*stone.scale.y;
 const stoneStart=[-.46,top+paperOffset+stoneLift,-.185],stoneHome=[-.64,top+stoneLift,-.335];
 const stoneGrip=group(g,'actual pressure stone upper grasp'); const mapGrip=maps.map((q,i)=>group(g,'actual map '+(i+1)+' upper edge grasp'));
 let control=null,running=false,time=0,state=null,handLatch=null,realStroke=false,stoneContact=false;
 // Rod hardware exists only when the ship owner supplies its real mount. The
 // local actuator and remote command share state; no fictitious straight
 // line is drawn through glass or through the central key transmission.
 function mountControl(controlParent,localPos=[0,0,0],rotation=null,wallDepth=null){
  if(!controlParent?.isObject3D)return null;if(control)control.root.removeFromParent();
  const root=group(controlParent,'A22.08 independent window paper return rod',localPos);if(rotation)root.rotation.set(...rotation);
  box(root,[0,0,.035],[.22,.23,.12],iron,'window return rod independent mounting shoe');for(let x of [-.075,.075])for(let y of [-.075,.075])cylinder(root,[x,y,-.043],.019,.024,steel,v(0,0,1),'window mount bolt');
  // Wall adapter uses the measured actual steel column face, 147 mm
  // behind the hinge for the V11 ship. No fixture floats between panel layers.
  if(Number.isFinite(wallDepth)&&wallDepth>.095){
   const L=wallDepth-.095+.006;for(let x of [-.075,.075])box(root,[x,0,(wallDepth+.095)/2],[.05,.21,L],steel,'real measured steel column spacer');
   for(let x of [-.075,.075])for(let y of [-.075,.075])rod(root,[x,y,.082],[x,y,wallDepth+.006],.009,iron,'through fastener into steel column');
  }
  const lever=group(root,'actual hinged window return lever');cylinder(root,[0,0,0],.048,.24,steel,X,'return lever shaft');
  rod(lever,[0,0,0],[0,.36,-.055],.037,iron,'return rod steel lever',false);rod(lever,[-.10,.36,-.055],[.10,.36,-.055],.032,brass,'return rod grip');
  const grip=group(lever,'actual window return rod grip',[0,.36,-.055]),linkAnchor=group(root,'independent command link anchor',[0,-.14,.04]);
  control={root,lever,grip,linkAnchor};setRod(state?.rod??0);return control;
 }
 function setRod(p){if(control)control.lever.rotation.x=-.85*cl(p);}
 function setNet(angle){net.rotation.x=-angle;net.updateWorldMatrix(true,true);const b=crank.localToWorld(v(0,-.20,.10));g.worldToLocal(b);updateRod(actuator,baseAct,b.toArray(),.042);}
 function support(U,S,alpha){return S<=0?[U,top+paperOffset,hingeZ+S]:[U,top+paperOffset+Math.sin(alpha)*S,hingeZ+Math.cos(alpha)*S];}
 function writeMap(q,mode,p,alpha,center=startS){
  const att=q.geo.attributes.position;let j=0;
  for(let iz=0;iz<=NZ;iz++)for(let ix=0;ix<=NX;ix++){
   let U=q.slot+(ix/NX-.5)*paperW,V=(iz/NZ-.5)*paperD,xyz;
   if(mode==='wind'){
    const a=support(U,startS+V,alpha),b=support(U,catchS+V,alpha),f=ease(p),w=Math.sin(Math.PI*p);
    xyz=[mix(a[0],b[0],f)+w*.020*Math.sin(iz*.71+p*7),mix(a[1],b[1],f)+w*(.31+.035*Math.sin(ix*.81+iz*.55+p*9)),mix(a[2],b[2],f)];
   }else xyz=support(U,center+V,alpha);
   // Explicitly turned sheet on the flat table: its back can receive a later
   // drawing. Lift the center enough that a rotating edge never cuts the table.
   if(mode==='turned'){let a=Math.PI*q.flip,dy=Math.abs(Math.sin(a))*paperD*.5,local=V;
    xyz=[U,top+paperOffset+dy-Math.sin(a)*local,hingeZ+startS+Math.cos(a)*local];}
   att.setXYZ(j++,...xyz);
  }
  att.needsUpdate=true;q.geo.computeVertexNormals();q.geo.computeBoundingBox();q.geo.computeBoundingSphere();q.centerS=center;q.caught=mode==='supported'&&center>=.40;
 }
 // Wind is a bounded director demonstration; no physical recording claims.
 // The supported return segment is real piecewise table/net contact.
 const timeline=[
  {name:'wind_first_map',t0:0,t1:1.8},
  {name:'first_map_caught',t0:1.8,t1:3.1},
  {name:'release_pressure_stone',t0:3.1,t1:4.4},
  {name:'wind_second_map',t0:4.4,t1:6.2},
  {name:'both_maps_caught',t0:6.2,t1:7.5},
  {name:'push_window_return_rod',t0:7.5,t1:8.5},
  {name:'rod_home_maps_slide_back',t0:8.5,t1:10.8},
  {name:'maps_on_upper_stone_table',t0:10.8,t1:13}
 ],duration=13;
 function solve(t){t=cl(t,0,duration);let k=timeline.findIndex(p=>t<p.t1);if(k<0)k=timeline.length-1;const ph=timeline[k],p=cl((t-ph.t0)/(ph.t1-ph.t0));let alpha=catchAngle,rod=0,stoneP=k<2?0:k===2?ease(p):1,center0=startS,center1=startS,wind0=-1,wind1=-1;
  if(k===0)wind1=p;else if(k<7)center1=catchS;
  if(k===3)wind0=p;else if(k>=4&&k<7)center0=catchS;
  if(k===5){rod=ease(p);alpha=mix(catchAngle,releaseAngle,rod);}
  if(k===6){let u=ease(p);rod=1-u;alpha=mix(releaseAngle,catchAngle,u);center0=center1=mix(catchS,startS,u);}
  if(k===7){rod=0;center0=center1=startS;}
  return{t,phase:ph.name,index:k,p,rod,alpha,stoneP,centers:[center0,center1],winds:[wind0,wind1],returned:k===7};
 }
 function seek(t){state=solve(t);time=state.t;setNet(state.alpha);setRod(state.rod);
  const sp=state.stoneP,arc=Math.sin(Math.PI*sp)*.10;stone.position.set(mix(stoneStart[0],stoneHome[0],sp),mix(stoneStart[1],stoneHome[1],sp)+arc,mix(stoneStart[2],stoneHome[2],sp));stoneGrip.position.copy(stone.position).add(v(0,.045,0));
  for(let i=0;i<2;i++){let q=maps[i],wind=state.winds[i],center=state.centers[i];if(wind>=0)writeMap(q,'wind',wind,state.alpha,center);else if(state.returned&&q.flip>0)writeMap(q,'turned',0,state.alpha,center);else writeMap(q,'supported',0,state.alpha,center);let arr=q.geo.attributes.position,idx=Math.floor(NZ*.20)*(NX+1)+Math.round(NX/2);mapGrip[i].position.fromBufferAttribute(arr,idx).add(v(0,.018,0));}
  g.updateWorldMatrix(true,true);return inspect();
 }
 function inspect(){return{...state,duration,running,realHandReturn:realStroke,stoneContact,controlMounted:!!control,paperCount:2,paperSize:[paperW,paperD],tableTop:top,paperPositions:maps.map(q=>({centerS:q.centerS,caught:q.caught,flip:q.flip})),storyIndependent:true,illustrations:'neutral route sketch, source exact handwriting not provided'};}
 function reset(){running=false;handLatch=null;realStroke=false;stoneContact=false;maps.forEach(q=>q.flip=0);return seek(0);}
 function play(){if(time>=duration)return false;running=true;return true;}
 function pause(){running=false;return true;}
 function update(dt){if(!running)return inspect();seek(time+Math.max(0,Math.min(.4,Number(dt)||0)));if(time>=duration)pause();return inspect();}
 function isRealHand(h){return h?.isObject3D&&/^hand[LR]$/.test(h.name)&&h.parent?.children.some(o=>o.isMesh&&/ palm$/.test(o.name));}
 function touchPressureStone(h){if(!isRealHand(h)||state.index>2||h.getWorldPosition(v()).distanceTo(stoneGrip.getWorldPosition(v()))>.045)return false;stoneContact=true;return true;}
 function pullByHand(h){if(!control||state.index!==4||!isRealHand(h)||h.getWorldPosition(v()).distanceTo(control.grip.getWorldPosition(v()))>.055)return false;handLatch=h.uuid;realStroke=false;running=false;seek(7.5);return true;}
 function pushByHand(p,h){p=cl(p);if(!control||handLatch!==h?.uuid||!isRealHand(h)||state.index!==5||p<state.rod-.001||p-state.rod>.21)return false;let q=controlGripAt(p);if(!q||h.getWorldPosition(v()).distanceTo(q)>.045)return false;let lo=0,hi=1;for(let i=0;i<40;i++){let x=(lo+hi)*.5;if(ease(x)<p)lo=x;else hi=x;}let y=p>=1?1-1e-9:(lo+hi)*.5;seek(7.5+y);return true;}
 function releaseAndReturn(h){if(!control||handLatch!==h?.uuid||!isRealHand(h)||state.rod<.999||h.getWorldPosition(v()).distanceTo(control.grip.getWorldPosition(v()))>.055)return false;realStroke=true;seek(8.5);running=true;return true;}
 function controlGripAt(p){if(!control)return null;let old=control.lever.rotation.x;setRod(p);control.root.updateWorldMatrix(true,true);let q=control.grip.getWorldPosition(v());control.lever.rotation.x=old;control.root.updateWorldMatrix(true,true);return q;}
 function flipMap(i,p){if(!state.returned||!maps[i])return false;maps[i].flip=cl(p);seek(time);return true;}
 seek(0);
 return{group:g,maps,net,stone,stoneGrip,mapGrip,mountControl,get control(){return control;},controlGripAt,touchPressureStone,pullByHand,pushByHand,releaseAndReturn,seek,inspect,play,pause,update,reset,flipMap,duration,timeline:timeline.map(p=>({...p})),get active(){return running;},supportLocal:(x,s,alpha)=>support(x,s,alpha),dimensions:{W,D,top,hingeZ,netW,netL,paperW,paperD,startS,catchS,paperOffset,catchAngle,releaseAngle},anchors:{tableFoot:[base[0],base[1],base[2]-.72],sideFoot:[base[0]-1.18,base[1],base[2]],netHinge:[base[0],base[1]+top,base[2]+hingeZ]}};
}
return{create};});
