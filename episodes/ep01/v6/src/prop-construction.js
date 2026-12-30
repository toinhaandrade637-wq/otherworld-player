/* EP01 round-four localized material/construction candidate.
 * Preserves existing anchors and classification. No fabricated light rays.
 * Run after EP01MicroLook so it reuses the authored physical-scale textures.
 * No additional render pass, no external assets, no gameplay state write.
 */
(function(root){'use strict';
function rampStrip(T,D,center,end,taut){
 const P=[],U=[],I=[],rows=25,cols=5,w=.010,h=.00032,dist=Math.hypot(end[0]-center[0],end[2]-center[2]),
 dx=(end[0]-center[0])/dist,dz=(end[2]-center[2])/dist;
 // Join the outer, loaded side of the real ring, NOT through its bore.
 const a=[center[0]+dx*.00645,center[1],center[2]+dz*.00645],L=Math.hypot(end[0]-a[0],end[2]-a[2]);
 const sag=taut?.0010:.0031;
 for(let side=0;side<2;side++)for(let i=0;i<=rows;i++){
  const t=i/rows,x=a[0]+(end[0]-a[0])*t,z=a[2]+(end[2]-a[2])*t;
  const y=Math.max(D.floorHeight([x,z])+.00125,(a[1]+(end[1]-a[1])*t)-sag*Math.sin(Math.PI*t));
  // A 10mm ribbon narrows to a folded 4mm sewn loop where it meets
  // the circumference; avoid laying any opaque fabric in the bore.
  const width=w*(.40+.60*Math.min(1,t*8));
  for(let j=0;j<cols;j++){
   let f=j/(cols-1)*2-1,xx=x-dz*width*.5*f,zz=z+dx*width*.5*f,yy=y-side*h-.000065*Math.pow(Math.abs(f),4);
   P.push(xx,yy,zz);U.push((f*.5+.5)*width/.025,t*L/.025);
   if(i&&j){const k=side*(rows+1)*cols+i*cols+j;if(side)I.push(k-cols-1,k,k-cols,k-cols-1,k-1,k);else I.push(k-cols-1,k-cols,k,k-cols-1,k,k-1);}
  }
 }
 const layer=(rows+1)*cols;
 for(let i=0;i<rows;i++)for(let j of [0,cols-1]){let k=i*cols+j;I.push(k,k+layer,k+cols,k+cols,k+layer,k+layer+cols);}
 for(let i of [0,rows])for(let j=0;j<cols-1;j++){let k=i*cols+j;I.push(k,k+1,k+layer,k+1,k+layer+1,k+layer);}
 return{P,U,I,root:a,width:w,thickness:h,length:L};
}
function replaceGeometry(T,g,d){
 for(let [key,arr,size] of [['position',d.P,3],['uv',d.U,2]]){let a=g.getAttribute(key);if(!a||a.array.length!==arr.length)g.setAttribute(key,new T.Float32BufferAttribute(arr,size));else{a.array.set(arr);a.needsUpdate=true;}}
 if(!g.index||g.index.count!==d.I.length)g.setIndex(d.I);
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
}
function reuvBox(g,scaleX,scaleY,longAxis=null){
 const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;if(!p||!n||!u)return;
 for(let i=0;i<p.count;i++){let V=[p.getX(i),p.getY(i),p.getZ(i)],N=[Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i))],face=N.indexOf(Math.max(...N)),a=[0,1,2].filter(k=>k!==face),x=a.includes(longAxis)?longAxis:a[0],y=a.find(v=>v!==x);u.setXY(i,V[x]/scaleX+.53,V[y]/scaleY+.57);}
 u.needsUpdate=true;
}
function bevelBox(T,g,b){
 g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3()),w=size.x,h=size.y,d=size.z,c=Math.min(b,w*.16,h*.23,d*.16),sh=new T.Shape();
 sh.moveTo(-w/2+c,-h/2+c);sh.lineTo(w/2-c,-h/2+c);sh.lineTo(w/2-c,h/2-c);sh.lineTo(-w/2+c,h/2-c);sh.closePath();
 let o=new T.ExtrudeGeometry(sh,{depth:d-2*c,bevelEnabled:true,bevelThickness:c,bevelSize:c,bevelSegments:2,steps:1,curveSegments:1});o.translate(0,0,-d/2+c);return o;
}
function materialBy(stage,rx){let out=null;stage.traverse(o=>{if(!out&&o.isMesh)for(let m of Array.isArray(o.material)?o.material:[o.material])if(m&&rx.test(m.name||'')){out=m;break}});return out;}
function appearance(src,target,name){
 const m=target.clone();m.name=name||target.name;
 for(let k of ['map','normalMap','roughnessMap'])if(src[k])m[k]=src[k];
 if(m.isMeshStandardMaterial&&src.normalMap){m.bumpMap=null;m.normalScale.copy(src.normalScale);}
 m.needsUpdate=true;return m;
}
function addMesh(T,parent,g,m,p,name){const o=new T.Mesh(g,m);o.name=name;o.position.set(...p);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
function apply(T,world,view,D){
 if(view.stage.userData.ep01PropConstruction)return view.stage.userData.ep01PropConstruction;
 const stage=view.stage,report={cupGeometryChanged:false,anchorChanged:false,materialSources:{},beveled:[],guideMounts:0,hingeSleeves:0,wood:0,textile:0,stripGeometry:'actual 0.32mm thick sewn side attachment; no ring-centre penetration'};
 const wood=materialBy(stage,/^sofa_aged_oak$/),end=materialBy(stage,/^solid_wood_longitudinal_grain_sawn_end$/),flax=materialBy(stage,/^coarse_flax_weave_0p39mm$/);
 let metal=null;stage.traverse(o=>{if(!metal&&o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.userData?.propMetal){metal=m;break}});
 report.materialSources={wood:wood?.name,flax:flax?.name,metal:metal?.name||'stage physical metal'};
 const all=[];stage.traverse(o=>{if(o.isMesh)all.push(o)});
 const textureClones=new Map();
 function adapt(source,target){if(!textureClones.has(target))textureClones.set(target,appearance(source,target));return textureClones.get(target);}
 // Box bevels keep original envelope and centres; actual hand target
 // at the face is still on the same broad plate, not a moved button.
 const metalPattern=/^Buckle(SatinFace|DarkReverse|Rail)$|^RescueMarkCopper$|^DeskReturnLoop(Handle)?$/;
 for(const o of all){
  if(metalPattern.test(o.name)&&o.geometry.type==='BoxGeometry'){
   const g=bevelBox(T,o.geometry,.00013);reuvBox(g,o.name.startsWith('DeskReturn')?.025:.0083,o.name.startsWith('DeskReturn')?.025:.0083);
   o.geometry=g;report.beveled.push(o.name);
  }
  // Real-scale authored microtexture on desk mechanism materials. Existing
  // tint, metalness, roughness and original contact classification retained.
  const m=o.material;if(!Array.isArray(m)&&metal&&/^desk_(guide_brushed_steel|buckle_tarnished_brass|latch_dark_oxidized_steel)$/.test(m?.name||'')){
   o.material=adapt(metal,m);if(o.geometry.type==='BoxGeometry')reuvBox(o.geometry,.0083,.0083);
   if(o.geometry.type==='CylinderGeometry'){
    const {radiusTop,radiusBottom,height}=o.geometry.parameters,uv=o.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2*Math.PI*Math.max(radiusTop,radiusBottom)/.0083,uv.getY(i)*height/.0083);uv.needsUpdate=true;
   }
  }else {
   const mats=Array.isArray(o.material)?o.material:[o.material],isWood=mats.some(x=>/^desk_guide_(aged_longgrain|endgrain)$/.test(x?.name||'')),isFlax=mats.some(x=>/^desk_return_flax_039mm_weave$/.test(x?.name||''));
   if(wood&&isWood){
    const changed=mats.map(x=>/^desk_guide_aged_longgrain$/.test(x?.name||'')?adapt(wood,x):end&&/^desk_guide_endgrain$/.test(x?.name||'')?adapt(end,x):x);o.material=Array.isArray(o.material)?changed:changed[0];
    if(o.geometry.type==='BoxGeometry'){o.geometry.computeBoundingBox();const v=o.geometry.boundingBox.getSize(new T.Vector3()),d=[v.x,v.y,v.z];reuvBox(o.geometry,.20,.06,d.indexOf(Math.max(...d)));}
   }
   if(flax&&isFlax){o.material=adapt(flax,mats[0]);if(o.geometry.type==='BoxGeometry')reuvBox(o.geometry,.025,.025);}
   // Old taper had a colour map but no UV at all. Add the actual metre
   // coordinates across the 31mm ramp; vertex positions remain untouched.
   if(wood&&o.name==='DeskSeamCarpetTaper'){
    o.material=adapt(wood,mats[0]);const v=o.geometry.attributes.position;
    if(!o.geometry.attributes.uv)o.geometry.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.count*2),2));
    const uv=o.geometry.attributes.uv;for(let i=0;i<v.count;i++)uv.setXY(i,(v.getX(i)-3.625)/.20+.31,(v.getZ(i)-1.307)/.06+.52);uv.needsUpdate=true;
   }
  }
 }
 const face=stage.getObjectByName('BuckleSatinFace'),hinge=stage.getObjectByName('BuckleHinge');
 if(face&&hinge){
  // Actual pin and alternating sleeve knuckles, each occupying the old
  // 24mm barrel envelope. Axle has a smaller radius, sleeves fit over it.
  const m=hinge.material,g0=hinge.geometry,rad=g0.parameters.radiusTop,len=g0.parameters.height;
  hinge.geometry=new T.CylinderGeometry(.00058,.00058,len,24);
  const shell=new T.LatheGeometry([new T.Vector2(.00064,-.00175),new T.Vector2(rad,-.00175),new T.Vector2(rad,.00175),new T.Vector2(.00064,.00175),new T.Vector2(.00064,-.00175)],24);
  for(let j=0;j<6;j++){addMesh(T,hinge,shell,m,[0,-.010+j*.004,0],'buckle_hinge_steel_knuckle');report.hingeSleeves++;}
  // Two flush-swaged rivets visible on the stamped face, each less than
  // 0.1mm higher than the broad palm-touch area and away from its anchor.
  for(let z of [-.0068,.0068]){
   addMesh(T,face,new T.CylinderGeometry(.00048,.00055,.00012,20),m,[-.0030,.00061,z],'buckle_flush_swaged_rivet');
  }
 }
 // Existing guide pins were centred outside the wood base. Interlocking
 // narrow mounting ears now connect both pin bases to the primary wood;
 // retain every pin centre/radius/height and the original guide path.
 const pins=all.filter(o=>o.name==='SecondBeltGuidePin');
 for(const pin of pins){
  const mat=pin.material,p=pin.position;
  addMesh(T,pin.parent,new T.BoxGeometry(.0085,.0017,.008),mat,[p.x,p.y-.00415,p.z],'guide_mounting_steel_ear');
  addMesh(T,pin.parent,new T.CylinderGeometry(.00315,.00315,.00038,24),mat,[p.x,p.y-.00285,p.z],'guide_pin_base_lock_washer');
  report.guideMounts++;
 }
 // Preserve all actual chair wood geometry (including ray targets). Apply
 // real-scale UVs so an 18.5mm peg does not get a full-sized oak plank.
 if(wood){
  for(const name of ['ThirdChairBarb','ThirdChairDowelCollar','ThirdChairExposedTenon','ThirdChairMainCleat','ThirdChairBearingFoot']){
   const o=world.root.getObjectByName(name);if(!o||!o.isMesh)continue;const src=Array.isArray(o.material)?o.material[0]:o.material;
   const m=appearance(wood,src,name+'_longitudinal_oak');o.material=m;
   if(o.geometry.type==='CylinderGeometry'){
    const g=o.geometry,uv=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal,{radiusTop,radiusBottom,height}=g.parameters;
    let cap=end?appearance(end,src,name+'_cross_cut_oak'):m;
    for(let i=0;i<uv.count;i++){if(Math.abs(n.getY(i))>.92)uv.setXY(i,p.getX(i)/.04+.5,p.getZ(i)/.04+.5);else uv.setXY(i,uv.getY(i)*height/.20+.34,uv.getX(i)*2*Math.PI*Math.max(radiusTop,radiusBottom)/.060+.22);}uv.needsUpdate=true;
    if(end&&g.groups.length>=3)o.material=[m,cap,cap];
   }else if(o.geometry.attributes.uv){o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.getSize(new T.Vector3()),a=[b.x,b.y,b.z];reuvBox(o.geometry,.20,.06,a.indexOf(Math.max(...a)));}
   report.wood++;
  }
 }
 const ring=stage.getObjectByName('ThirdRealLinenRing'),strap=stage.getObjectByName('ThirdHookTensionStrip'),carrier=stage.getObjectByName('ThirdChipClothCarrier'),knot=stage.getObjectByName('ThirdLoopStitchedJoint');
 if(flax){
  const texMat=flax.clone();texMat.name='third_flax_real_0p39mm_weave';texMat.color.setHex(0xe8d8bf);texMat.roughness=.98;texMat.side=T.DoubleSide;
  for(const o of [ring,strap,carrier,knot])if(o){o.material=texMat;report.textile++;}
  if(ring){const uv=ring.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.PI*2*.0065/.025,uv.getY(i)*Math.PI*2*.0009/.025);uv.needsUpdate=true;}
  if(carrier)reuvBox(carrier.geometry,.025,.025);
  // The original controller meshes still own all visible transitions.
  // Replace only the *already visible* linen strip with a thickness/UV
  // construction driven by the same seated ring and old join endpoint.
  if(ring&&strap&&view.thirdView?.render){
   const original=view.thirdView.render,oldGeometry=strap.geometry,refined=new T.BufferGeometry();let signature=null;
   view.thirdView.render=function(q){
    strap.geometry=oldGeometry;original.call(this,q);
    if(!strap.visible||!q.live?.third?.loop?.seated)return;
    const center=ring.position.toArray(),b=[1.11,D.floorHeight([1.11,1.643])+.00146,1.643],taut=!!q.live.third.drive||q.live.third.state==='hauling',key=center.join(':')+':'+taut;
    // Reuse the actual computed cloth geometry until state/anchor changes;
    // don't allocate a second strip on every physics step or video frame.
    if(key!==signature){replaceGeometry(T,refined,rampStrip(T,D,center,b,taut));signature=key;}
    strap.geometry=refined;
   };
  }
 }
 if(root.EP01PropFinishes&&metal&&flax&&end)report.finish=root.EP01PropFinishes.apply(T,world,view,D,metal,flax,end);
 stage.userData.ep01PropConstruction=report;return report;
}
const api={apply,rampStrip,replaceGeometry,reuvBox,bevelBox};if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01PropConstruction=api;
})(globalThis);
