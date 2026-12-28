 // Geometry-only correctly split prototype: all calculations in original ship root datum.
 const gravityCutStats=[];
 function gravitySubtract(mesh0,lo,hi,kind){
  mesh0.updateWorldMatrix(true,false);const at=mesh0.geometry.attributes,idx=mesh0.geometry.index;
  const inv=root.matrixWorld.clone().invert(),m=new T.Matrix4().multiplyMatrices(inv,mesh0.matrixWorld),nm=new T.Matrix3().getNormalMatrix(m),geo=mesh0.geometry;
  const b0=new T.Box3().setFromBufferAttribute(at.position).applyMatrix4(m);if(!b0.intersectsBox(new T.Box3(new T.Vector3(...lo),new T.Vector3(...hi))))return;
  const read=i=>({p:new T.Vector3().fromBufferAttribute(at.position,i),n:new T.Vector3().fromBufferAttribute(at.normal,i),uv:at.uv?new T.Vector2().fromBufferAttribute(at.uv,i):new T.Vector2()});
  const mix=(a,b,t)=>({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),uv:a.uv.clone().lerp(b.uv,t)});
  function planes(poly,axis,limit,sg){let yes=[],no=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],av=(a.p.clone().applyMatrix4(m).getComponent(axis)-limit)*sg,bv=(b.p.clone().applyMatrix4(m).getComponent(axis)-limit)*sg,ai=av>=-1e-7,bi=bv>=-1e-7;(ai?yes:no).push(a);if(ai!==bi){let v=mix(a,b,av/(av-bv));yes.push(v);no.push(v);}}return [yes,no];}
  let outputs=Array.from({length:6},()=>({p:[],n:[],uv:[]})),removed=0,kept=0;
  const write=(P,o)=>{for(let j=1;j<P.length-1;j++)for(let a of [P[0],P[j],P[j+1]]){o.p.push(...a.p.toArray());o.n.push(...a.n.toArray());o.uv.push(...a.uv.toArray());}};
  const count=idx?idx.count:at.position.count;
  for(let i=0;i<count;i+=3){let P=[read(idx?idx.getX(i):i),read(idx?idx.getX(i+1):i+1),read(idx?idx.getX(i+2):i+2)];for(let axis=0;axis<3&&P.length>=3;axis++){for(let k=0;k<2&&P.length>=3;k++){const [inside,outside]=planes(P,axis,k?hi[axis]:lo[axis],k?-1:1);if(outside.length>=3){write(outside,outputs[axis*2+k]);kept++;}P=inside;}}if(P.length>=3)removed++;}
  if(!removed)return;
  let parent=mesh0.parent,name=mesh0.name||kind;
  const pieces=[];
  for(let o of outputs){if(!o.p.length)continue;let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2));g.computeBoundingBox();g.computeBoundingSphere();const piece=new T.Mesh(g,mesh0.material);piece.name=name+'_actual_cut_piece_'+pieces.length;piece.position.copy(mesh0.position);piece.quaternion.copy(mesh0.quaternion);piece.scale.copy(mesh0.scale);piece.castShadow=mesh0.castShadow;piece.receiveShadow=mesh0.receiveShadow;parent.add(piece);pieces.push(piece);}
  // Central transfer later expects a single named connected deck mesh. Merge its clipped triangles without altering transform.
  if(kind==='deck'){let p=[],n=[],uv=[];for(let o of outputs){p.push(...o.p);n.push(...o.n);uv.push(...o.uv);}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();mesh0.geometry=g;for(let q of pieces)parent.remove(q);}
  else parent.remove(mesh0);
  gravityCutStats.push({name,kind,removed,pieces:pieces.length,kept});geo.dispose();
 }
 root.updateMatrixWorld(true);
 // Deck opening sized to actual spherical-section curved shell at deck plane,
 // not the entire bounding rectangle. z accommodates .8m shifted lanes.
 const gravityHole={x0:-.61,x1:2.99,z0:-.065,z1:1.665};
 for(let face of ['upper','lower']){const deck=root.getObjectByName('deck.'+face+'.walk');gravitySubtract(deck,[gravityHole.x0,-9,gravityHole.z0],[gravityHole.x1,9,gravityHole.z1],'deck');}
 for(let layer of layers){for(let name of [layer===upper?'upper.gravity_editable_return_partition':'lower.gravity_editable_return_partition',layer===upper?'upper.gravity_editable_forward_port_jamb':'lower.gravity_editable_forward_port_jamb']){let g=root.getObjectByName(name);if(!g)throw Error('gravity editable wall missing');let original=[];g.traverse(o=>{if(o.isMesh)original.push(o)});for(let o of original)gravitySubtract(o,[-1.16,-4.63,-.065],[3.42,3.43,1.665],'editable_wall');}}
 // Actual trimmed steel opening frame. Side members sit outside the cut;
 // actual track supports at end connect to retained deck, not hidden collider.
 for(let [L,base,sign] of [[upper.layer,U,1],[lower.layer,-2.45,-1]]){
  const frame=named('gravity.actual_deck_cut_steel_frame',L);
  for(let z of [gravityHole.z0-.055,gravityHole.z1+.055])box(gravityHole.x1-gravityHole.x0+.22,.15,.11,(gravityHole.x0+gravityHole.x1)/2,-.095,z-OFFSET,M.steel,frame);
  for(let x of [gravityHole.x0-.055,gravityHole.x1+.055])box(.11,.15,gravityHole.z1-gravityHole.z0+.22,x,-.095,(gravityHole.z1+gravityHole.z0)/2-OFFSET,M.steel,frame);
 }
