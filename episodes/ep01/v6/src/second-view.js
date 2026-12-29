/* EP01 A15.04 desk guide. Geometry is driven by the same measured live positions as the controller. */
(function(root){
 'use strict';
 function create(T,stage,D){
 const group=new T.Group();group.name='A15.04_deskSeamMechanism';stage.add(group);
 const V=(p)=>new T.Vector3(...p), F=D.floorHeight;
 const metal=new T.MeshStandardMaterial({color:0xa5a29a,metalness:.7,roughness:.54}),wood=new T.MeshStandardMaterial({color:0xb6a078,roughness:.76}),edge=new T.MeshStandardMaterial({color:0x3b3a34,roughness:.88}),brass=new T.MeshStandardMaterial({color:0xb98e46,roughness:.46,metalness:.8}),cloth=new T.MeshStandardMaterial({color:0xb4a58c,roughness:.92,side:T.DoubleSide});
 const tex=document.createElement('canvas');tex.width=tex.height=64;const x=tex.getContext('2d');x.fillStyle='#b7aa90';x.fillRect(0,0,64,64);for(let i=0;i<64;i+=4){x.fillStyle=i%8===0?'#8c7f6c':'#c6b89f';x.fillRect(i,0,1,64);x.fillRect(0,i,64,1)}const weave=new T.CanvasTexture(tex);weave.wrapS=weave.wrapT=T.RepeatWrapping;cloth.map=weave;
 function box(name,p,s,m,parent=group){const o=new T.Mesh(new T.BoxGeometry(...s),m);o.name=name;o.position.set(...p);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 function cylinder(name,p,r,h,m,parent=group){let o=new T.Mesh(new T.CylinderGeometry(r,r,h,16),m);o.name=name;o.position.set(...p);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 function beam(name,a,b,w,h,m){let p=V(a),r=V(b),delta=r.clone().sub(p),mid=p.add(r).multiplyScalar(.5);let o=box(name,mid.toArray(),[delta.length(),h,w],m);o.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),delta.normalize());return o;}
 // These rails represent the low oblique lifting edge, flush to the floor.
 // Segmented through the carpet edge rather than a floating, long plank.
 const seam=[[4.032,1.558],[3.47,1.307]];
 for(let i=1;i<seam.length;i++){let a=seam[i-1],b=seam[i];let l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/.035);
 for(let j=0;j<n;j++){let p=a.map((v,k)=>v+(b[k]-v)*j/n),q=a.map((v,k)=>v+(b[k]-v)*(j+1)/n);beam('DeskSeamLiftedEdge',[p[0],Math.max(F(p),.006*Math.max(0,Math.min(1,(3.656-p[0])/.031)))+.00045,p[1]],[q[0],Math.max(F(q),.006*Math.max(0,Math.min(1,(3.656-q[0])/.031)))+.00045,q[1]],.004,.0008,edge);}}
 // A shallow taper climbs the real 6mm carpet edge and supports the
 // full 42mm shaft width. A 6mm vertical snap would violate the spindle physics.
 {const a=[3.656,1.307+(3.656-3.47)*(.251/.562)],b=[3.625,1.307+(3.625-3.47)*(.251/.562)],w=.027;
 const P=[a[0],0,a[1]-w,a[0],0,a[1]+w,b[0],.006,b[1]+w,b[0],.006,b[1]-w,b[0],0,b[1]+w,b[0],0,b[1]-w];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex([0,1,2,0,2,3,1,4,2,0,3,5,3,2,4,3,4,5]);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x9d8163,roughness:.93,side:T.DoubleSide}));m.name='DeskSeamCarpetTaper';m.receiveShadow=m.castShadow=true;group.add(m);}
 // Guide cheek and actual translucent screen at the far side of the pod;
 // chip remains on the far side outside the refuge. A 16mm gap is left
 // below the edge of the screen for the 25mm ribbon laid flat horizontally.
 const screenMat=new T.MeshPhysicalMaterial({color:0xabc5cf,transparent:true,opacity:.23,roughness:.24,metalness:0,side:T.DoubleSide,depthWrite:false});
 box('SecondChipScreen',[4.405,.029,1.30],[.002,.046,.064],screenMat);
 for(let z of [1.267,1.333]){box('ScreenUpright',[4.405,.027,z],[.005,.054,.005],metal);box('ScreenFoot',[4.405,.0015,z],[.016,.003,.016],wood)}
 box('ScreenTop',[4.405,.050,1.30],[.005,.004,.066],metal);
 const rails=[[4.08,1.535],[4.16,1.385],[4.39,1.37]];
 for(let [i,p] of rails.entries()){box('SecondBeltGuideBase',[p[0],F(p)+.0015,p[1]],[.023,.003,.025],wood);for(let z of [-.014,.014])cylinder('SecondBeltGuidePin',[p[0],F(p)+.006,p[1]+z],.0025,.010,metal);}
 // A separate linen loop reaches Ji's grasp pad; Zhou keeps the
 // primary return tail, so their hands are separated rather than overlapped.
 beam('DeskReturnLoop',[4.080,.004,1.535],[4.115,.004,1.580],.008,.001,cloth);
 box('DeskReturnLoopHandle',[4.115,.004,1.580],[.009,.002,.009],cloth);
 // The moving buckle, rescue mark, and its wood shaft are attached to the
 // real spindle position. Two wound turns disappear only as the roll unwinds.
 const buckle=new T.Group();buckle.name='SecondBeltHingedBuckle';group.add(buckle);
 box('BuckleSatinFace',[.004,0,0],[.013,.0012,.020],brass,buckle);
 box('BuckleDarkReverse',[.004,-.0008,0],[.012,.0006,.020],edge,buckle);
 for(let z of [-.009,.009])box('BuckleRail',[.004,.001,z],[.016,.002,.002],metal,buckle);
 const hinge=cylinder('BuckleHinge',[0,0,0],.0015,.024,metal,buckle);hinge.rotation.x=Math.PI/2;
 const mark=new T.Group();group.add(mark);mark.name='SecondRescueMark';
 box('RescueMarkCopper',[0,0,0],[.0038,.0005,.009],brass,mark);
 box('RescueMarkCross1',[0,.0004,0],[.0034,.0003,.0012],edge,mark);
 box('RescueMarkCross2',[0,.0004,0],[.0012,.0003,.007],edge,mark);
 const crank=new T.Group();crank.name='DeskReverseCrankPeg';group.add(crank);
 for(let z of [-.022,.022]){const pin=cylinder('DeskCrankPeg',[.0023,0,z],.0014,.003,brass,crank);pin.rotation.x=Math.PI/2;}
 const wraps=new T.Group();wraps.name='SecondTwoBeltWraps';group.add(wraps);
 const wrapMeshes=[];
 for(let n=0;n<2;n++){let g=new T.CylinderGeometry(.0038+n*.00055,.0038+n*.00055,.025,36,1,true,Math.PI/12,Math.PI*1.92);g.rotateX(Math.PI/2);let m=new T.Mesh(g,cloth);m.castShadow=true;wraps.add(m);wrapMeshes.push(m)}
 const pocket=box('SecondFlatCarrier',[0,0,0],[.014,.0007,.014],cloth);
 buckle.visible=mark.visible=wraps.visible=pocket.visible=crank.visible=false;
 function render(q){
  const live=q.live?.second,show=!!live&&live.active&&live.stage!=='slotted';buckle.visible=mark.visible=wraps.visible=crank.visible=show&&live.attached; pocket.visible=show&&['hauling','onAxle'].includes(live.state);
  if(!show)return;
  const p=q.props.spool,z=q.live.yaw,support=F(p)+q.live.support;
  if(live.attached){
    // Target coordinates are provided by the state, so palm contact and
    // visible latch trajectory use the identical hinge frame.
    buckle.position.set(...live.buckle);buckle.rotation.set(0,z,0);buckle.rotateZ(live.flip*Math.PI);
    mark.position.set(p[0],support+.006,p[1]);mark.rotation.y=z;mark.visible=live.turns>=2;
    crank.position.set(p[0],support+.003,p[1]);crank.rotation.set(0,z,0);crank.rotateZ(q.live.spin);
    wraps.position.set(p[0],support+.003,p[1]);wraps.rotation.set(0,z,0);wraps.rotateZ(q.live.spin);
    wrapMeshes[0].visible=live.turns<2;wrapMeshes[1].visible=live.turns<1;
    wrapMeshes[0].geometry.setDrawRange(0,Math.ceil(Math.max(0,Math.min(1,2-live.turns))*36)*6);
    wrapMeshes[1].geometry.setDrawRange(0,Math.ceil(Math.max(0,1-live.turns)*36)*6);
  }
  if(pocket.visible){const c=q.props.chips[1];pocket.position.set(c[0],live.chipY-.00035,c[1]);pocket.rotation.y=live.state==='onAxle'?z:0}
 }
 return {group,render};
 }
 root.EP01SecondView={create};
})(globalThis);
