// Empty observation train. Metres. +Z faces the platform, X runs along the train.
function coach08(stage,selected,people){
 const Z=-5.35,X=4.21,centres=[0,2*X,4*X],tail=centres[2];
 const train=layout.train={centres,axis:Z,threshold:-3.23,gangways:[X,3*X],driver:-4.35,doors:[],armrests:[]};
 const silver=satin08(),rubber=paint('#282522',.66),chrome=matOf('chrome'),
       hull=paint('#ecebe8',.263,.171),liner=paint('#f6f2ed',.355,.069),
       seal=paint('#433d36',.313,.515),bronze=paint('#bca78c',.284,.823),
       glow=matOf('glow'), glass=matOf('glass');
 const {sin,cos,abs}=Math, mix=(a,b,v)=>a+(b-a)*v;
 const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
 const spow=(x,a)=>Math.sign(x)*Math.pow(abs(x),a);
 // Tube density follows the actual visible cross-section, not the path length.
 // Preserve non-uniform samples round tight seams instead of redistributing by arc length.
 function line(N,f,r,m,p=world){
  if(N===1)return rod(f(0),f(1),r,m,p);
  const path=new THREE.CatmullRomCurve3(Array.from({length:N+1},(_,i)=>v3(...f(i/N))));
  path.getPointAt=path.getPoint;
  path.getTangentAt=path.getTangent;
  const n=r<.008?4:r<.024?6:8;
  const tube=mesh(new THREE.TubeGeometry(path,N,r,n),m,0,0,0,p);
  if(r<.009)tube.castShadow=false;
  return tube
 }
 // Group only rigid parts of the same finish. The door still moves as
 // one leaf, the hinge matrices remain independent, and the glass retains
 // its own transparent draw. Keep ordinary meshes for the offline baker.
 function consolidate(root){
  if(renderer.cpu)return;
  root.updateMatrixWorld(true);
  const groups=new Map(),origin=root.matrixWorld.clone().invert();
  root.traverse(o=>{
   if(!o.isMesh||o.material.transparent)return;
   const key=o.material.uuid+'|'+Number(o.castShadow);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(o)
  });
  for(const pieces of groups.values()){
   if(pieces.length<2)continue;
   let points=0,faces=0;
   for(const o of pieces){
    const g=o.geometry;
    points+=g.attributes.position.count;
    faces+=g.index?.count??g.attributes.position.count
   }
   const geometry=new THREE.BufferGeometry();
   const pos=new Float32Array(points*3),nor=new Float32Array(points*3),uv=new Float32Array(points*2);
   const f=points<65536?new Uint16Array(faces):new Uint32Array(faces);
   const p=v3(),mat=new THREE.Matrix4(),norm=new THREE.Matrix3();
   let base=0,next=0;
   for(const o of pieces){
    mat.multiplyMatrices(origin,o.matrixWorld);norm.getNormalMatrix(mat);
    const {index,attributes:{position,normal,uv:tex}}=o.geometry;
    for(let i=0;i<position.count;i++){
     p.fromBufferAttribute(position,i).applyMatrix4(mat).toArray(pos,3*(base+i));
     p.fromBufferAttribute(normal,i).applyNormalMatrix(norm).toArray(nor,3*(base+i));
     if(tex){uv[(base+i)*2]=tex.getX(i);uv[(base+i)*2+1]=tex.getY(i)}
    }
    for(let i=0,n=index?.count??position.count;i<n;i++)f[next++]=base+(index?index.getX(i):i);
    base+=position.count;o.removeFromParent()
   }
   geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));
   geometry.setAttribute('normal',new THREE.BufferAttribute(nor,3));
   geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
   geometry.setIndex(new THREE.BufferAttribute(f,1));
   const obj=mesh(geometry,pieces[0].material,0,0,0,root);
   obj.castShadow=pieces[0].castShadow
  }
 }
 // Continuous meridian, including the belly and the shoulder over the windscreen.
 // The same profile locates gaskets, framing and door skins; no straight window overlays.
 const profile=new THREE.SplineCurve([
  [.001,-.742],[.73,-.711],[1.38,-.556],[1.721,-.342],[1.92,-.039],[2.006,.303],
  [2.065,.674],[2.075,.927],[2.054,1.241],[1.994,1.61],[1.901,1.915],[1.79,2.18],
  [1.68,2.413],[1.394,2.632],[.932,2.804],[.44,2.865],[.001,2.875]
 ].map(a=>new THREE.Vector2(...a)));
 const at=k=>profile.getPoint(k/16);
 function contour(k,s,x,d=0){const a=at(k);return [x,a.y,Z+s*(a.x+d)]}
 function end(k,s,v,d=0){
  const a=at(k),r=a.x+d;
  return [(s>0?tail:0)+s*(X+(1.05+.107*Math.exp(-((k-7)**2)/9))*r*sin(PI*v)),a.y,Z+r*cos(PI*v)]
 }
 function run(k,r,m,start=1.003,d=.006){
  for(const s of [-1,1]){
   for(const x of centres)line(1,u=>contour(k,1,x+s*mix(start,X,u),d),r,m);
   line(28,u=>end(k,s,u,d),r,m)
  }
  line(1,u=>contour(k,-1,mix(-X,tail+X,u),d),r,m)
 }
 function shell(a,b,m){
  const n=Math.ceil((b-a)*3);
  for(let s of [-1,1]){
   surface08(64,n,(u,v)=>end(mix(a,b,v),s,u),m);
   if(a>=12||b<=4||s===-1){
    surface08(1,n,(u,v)=>contour(mix(a,b,v),s,mix(-X,tail+X,u)),m);
   }else{
    for(const x of centres)for(const j of [-1,1])
     surface08(1,n,(u,v)=>contour(mix(a,b,v),s,x+j*mix(1,X,u)),m)
   }
  }
 }
 // Enamel returns around each glazed panel. Only the two door jambs
 // interrupt the continuous waist rail. The back window wraps behind the cab.
 for(const [k,r,m,d] of [[5.64,.008,seal,.014],[5.82,.024,chrome,.012],
   [5.968,.021,rubber,.006],[6.05,.011,silver,.008],[10.929,.018,rubber,.003],
   [11.027,.021,chrome,.018],[11.163,.008,seal,.009],[12.67,.009,silver,.006]]){
   run(k,r,m,k>12?0:1.015,d)
 }
 shell(0,4,hull);shell(4,6,hull);shell(6,11,glass);shell(11,12,hull);shell(12,16,hull);
 // The outer rear corners of the glazing turn into the roof and sill.
 for(let s of [-1,1]){
  for(const x0 of centres)for(const j of [-1,1]){
   const from=j===1?1:0;
   const h=(t,d)=>contour(6+5*t,j,x0+s*(j===1?3.62:3.28),d);
   line(22,t=>h(t,-.012),.034,silver);
   line(22,t=>h(t,-.039),.012,seal);
   // The two mullions inside the cabin divide the outer bay into three views.
   const x=j===1?2.374:1.235;
   line(22,t=>contour(6+5*t,j,x0+s*(x-.058*t),-.012),.029,silver);
   line(22,t=>contour(6+5*t,j,x0+s*(x-.058*t),-.037),.011,rubber);
   surface08(1,8,(u,v)=>contour(4+v*2,j,x0+mix(from,X,u)*s,-.084),liner);
   line(1,u=>contour(6,j,x0+mix(from,X,u)*s,-.067),.059,liner);
   line(1,u=>contour(6.15,j,x0+mix(from,X,u)*s,-.086),.009,bronze);
   // Inner sill has its own gasket and a rolled metal skirting. Both
   // terminate at the same jamb as the outer skin, never across a door.
   for(const [k,r,m,d] of [[4.26,.031,silver,-.112],[4.44,.009,bronze,-.103],
                           [6.079,.016,chrome,-.12],[6.13,.009,seal,-.102],
                           [10.852,.019,silver,-.059],[10.782,.006,seal,-.047]]){
    line(1,u=>contour(k,j,x0+mix(from,X,u)*s,d),r,m)
   }
   // Formed shoulders turn through the glass reveals at the bulkheads.
   // No decal or solid cover over the window or the opening of a leaf.
   const half=X-.089;
   const stile=(v,d)=>{
    const e=Math.min(1,Math.min(v,1-v)*3.39);
    const radius=.398*(1-Math.sqrt(e*(2-e)));
    return contour(6+v*5,j,x0+s*(half-.103-radius),d)
   };
   for(const d of [-.062,.011]){
    surface08(1,36,(u,v)=>{
     const p=stile(v,d);
     p[0]=mix(p[0],x0+s*(X-.017),u);
     return p
    },d<0?liner:hull);
    line(36,t=>stile(t,d),.025,silver)
   }
   surface08(1,36,(u,v)=>stile(v,mix(-.062,.011,u)),seal);
   line(36,t=>stile(t,-.081),.012,seal)
  }
  // Vacuum-formed stainless capping along the windscreen shoulder.
  for(const k of [5.904,11.089]){
   surface08(58,3,(u,v)=>end(k+.095*(v-.5),s,u,.016+sin(PI*v)*.006),silver);
   line(56,t=>end(k,s,t,.024),.0048,chrome)
  }
  for(const j of [.278,.722]){
   line(16,u=>end(5.96+5.12*u,s,j,-.018),.027,silver);
   line(16,u=>end(5.96+5.12*u,s,j,-.042),.013,seal)
  }
  // Continuous rolled skin around the opening. Projection to the same
  // meridian as the glazing removes the polygonal, pasted-on jamb corners.
  const radius=.353,centre=1.191;
  function aperture(v,d){
   const corner=Math.min(1,Math.min(v,1-v)*4.4);
   return contour(6+v*5,1,s*(centre+radius*(1-Math.sqrt(corner*(2-corner)))),d)
  }
  const pier=(u,v)=>{
   const p=aperture(v,.012);
   p[0]=mix(s*.992,p[0],u);
   return p
  };
  const jamb=group();
  surface08(3,52,pier,hull,jamb);
  line(49,t=>aperture(t,.022),.022,chrome,jamb);
  line(49,t=>aperture(t,.036),.011,seal,jamb);
  line(49,t=>aperture(t,-.037),.036,liner,jamb);
  line(23,u=>contour(4+8*u,1,s*.996,-.032),.056,liner,jamb);
  line(23,u=>contour(4+8*u,1,s*.984,.014),.031,seal,jamb);
  // Rolled metal covers the exposed reveal, with the rain seal let into it.
  surface08(2,32,(u,v)=>contour(4.1+7.8*v,1,s*(1.013+.061*u),.025+.009*sin(PI*u)),silver,jamb);
  line(25,t=>contour(4.18+7.56*t,1,s*1.079,.024),.004,seal,jamb);
  // First displace the leaf outward, then slide it behind the jamb.
  const leaf=group();
  const skin=(x,k,d=0)=>contour(k,1,s*(x*.957+.009),.019+d);
  for(const [l,h,m] of [[4.11,5,hull],[5,11.31,glass],[11.31,11.89,hull]])
   surface08(1,Math.ceil((h-l)*3),(u,v)=>skin(u,mix(l,h,v)),m,leaf);
  for(let x of [0,1]){
   line(17,u=>skin(x,4.11+7.78*u),.032,chrome,leaf);
   line(17,u=>skin(x,4.11+7.78*u,-.023),.022,rubber,leaf)
  }
  for(let k of [4.13,5,11.3,11.88])line(1,u=>skin(u,k),.018,silver,leaf);
  // Rounded, inset corner beads leave the protective gasket continuous.
  for(const edge of [0,1])for(const top of [0,1]){
   const bead=(u,v,d=0)=>{
    const a=u*PI*.5,h=.165*(1-cos(a)),k=.564*(1-sin(a));
    return skin(edge?1-h*v:h*v,top?11.31-k*v:5+k*v,d)
   };
   surface08(14,1,(u,v)=>bead(u,v,.009),hull,leaf);
   line(14,u=>bead(u,1,.013),.012,seal,leaf);
   line(14,u=>bead(u,1,.022),.007,chrome,leaf);
  }
  // Both ends of the pull are seated against the glass on rubber washers.
  line(9,u=>skin(.115,7+1.36*u,-.066),.014,silver,leaf);
  for(let k of [7,8.36]){
   rod(skin(.115,k,-.066),skin(.115,k),.013,silver,leaf);
   rod(skin(.115,k,-.009),skin(.115,k),.025,seal,leaf);
   rod(skin(.115,k,-.017),skin(.115,k,-.008),.021,chrome,leaf)
  }
  surface08(1,4,(u,v)=>skin(u,4.19+.286*v,.002),silver,leaf);
  line(1,u=>skin(u,4.486,.003),.003,seal,leaf);
  consolidate(leaf);
  for(const x0 of centres){
   const part=x0===0?leaf:leaf.clone();
   if(x0)world.add(part);
   train.doors.push({x:x0,sign:s,part});
   motion(t=>{
    part.position.x=x0+s*1.041*(stage?1:smooth((t-.11)/.87));
    part.position.z=stage?.111:.111*smooth(t/.14)
   },part);
   if(x0){
    const frame=jamb.clone();frame.position.x=x0;world.add(frame)
   }
   // Double jamb blocks stop at the same distance from each threshold.
   block(x0+s*(X+.93)/2,-3.31,X-.93,.26)
  }
 }
 // Cabin ceiling, translucent perimeter band and its brushed recess.
 const lightStrip=new THREE.MeshBasicMaterial({color:new THREE.Color(4.15,3.19,2.34)});
 const ceiling=paint('#fffaf0',.317,.087).clone();
 // Approximate local glossy transport to the soffit. Intersect the reflected
 // view with the two curved side windows, including the cross frames. The
 // response follows camera, roof curvature and occlusion by each bulkhead.
 ceiling.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 roofPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec3 bounce=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float len=(1.996-(roofPoint.z+5.35)*sign(bounce.z))/max(abs(bounce.z),.001);
    vec3 hit=roofPoint+len*bounce;
    float dx=mod(hit.x+4.21,8.42)-4.21;
    float edge=(1.-smoothstep(3.788,4.193,abs(dx)))*(1.-smoothstep(5.,8.,len));
    float band=smoothstep(.473,.97,hit.y)*(1.-smoothstep(1.81,2.37,hit.y));
    float rib=abs(abs(dx)-(bounce.z<0.?1.21:2.34));
    float opening=edge*band*(.42+.58*smoothstep(.0,.36,rib));
    outgoingLight+=vec3(.143,.126,.103)*(.68+.32*smoothstep(1.99,2.73,roofPoint.y));
    outgoingLight+=vec3(.195,.216,.242)*opening;
    #include <opaque_fragment>`);
 };
 ceiling.side=THREE.DoubleSide;
 function linerPoint(u,s,x){
  const a=at(11+u*5);
  return [x,a.y-.131*u**.27-.016,Z+s*(a.x-.094*(1-u))]
 }
 for(const s of [-1,1]){
  surface08(1,32,(u,v)=>linerPoint(v,s,mix(-X,tail+X,u)),ceiling);
  line(1,u=>[mix(-X,tail+X,u),2.159,Z+s*1.736],.038,liner);
  line(1,u=>[mix(-X,tail+X,u),2.134,Z+s*1.738],.012,silver);
  for(const x0 of centres)for(const x of [-2.65,-.56,1.51]){
   line(21,u=>linerPoint(u,s,x0+x),.0035,silver)
  }
 }
 // One recess per carriage. The return of each soffit stops before the
 // partition; the light is a separate profile under the reveal.
 for(const x0 of centres){
  const cx=x0-(x0?.365:.692);
  const loop=(u,y,offset=0)=>{
   const a=2*PI*u;
   return [cx+(3.516+offset)*spow(cos(a),.317),y,Z+(.936+offset)*spow(sin(a),.321)]
  };
  const n=96;
  surface08(n,1,(u,v)=>{const p=loop(u,2.526,.059);
    return [mix(cx,p[0],v),p[1],mix(Z,p[2],v)]},ceiling);
  surface08(n,1,(u,v)=>loop(u,2.526+.201*v,.059),liner);
  line(n,t=>loop(t,2.525,.052),.008,silver);
  line(n,t=>loop(t,2.523,.004),.035,bronze);
  line(n,t=>loop(t,2.511),.028,lightStrip);
  line(n,t=>loop(t,2.525,-.039),.005,silver);
  // Narrow transverse expansion gaps close against the extrusion.
  for(const shift of [-1.87,.16,2.07]){
   const radius=.936*Math.pow(1-Math.pow(abs(shift/3.516),2/.317),.321/2);
   line(1,u=>[cx+shift,2.526,Z+radius*(2*u-1)],.0022,silver)
  }
 }
 // Cab and adjoining saloon share the same continuous train shell.
 const floor=matOf('concrete').clone();floor.color.set('#d3cec7');floor.normalScale.setScalar(.147);floor.roughness=.423;floor.metalness=.079;
 // Honed limestone carries only a fraction of the original dark aggregate albedo.
 // Keep its normal and roughness response without turning the deck into charcoal.
 if(renderer.cpu)floor.map=null;
 else floor.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
   '#include <map_fragment>\n diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,.255);')
 };
 box(tail/2,-.063,Z,X*6,.114,3.871,floor);
 for(const x of centres)for(const k of [-1,1])box(x,.0008,Z+k*.689,8.419,.003,.005,silver);
 for(let s of [-1,1]){
  surface08(40,1,(u,v)=>[(s>0?tail:0)+s*(X+1.99*sin(u*PI)*v),-.001,Z+1.894*cos(u*PI)*v],floor);
  for(const x0 of centres)for(let i=0;i<3;i++)box(x0+s*(.7+i*1.4),-.004,Z,1.396,.008,3.859,floor);
  const x=s<0?-4.812:tail+3.283;
  // The cross-section of the bulkhead follows the hull on both sides.
  // A separate curved opening carries the glass gasket and recessed sliding leaf.
  const reveal=(u,d=0)=>{
   const a=u*PI*2;
   return [x+d,1.199+1.148*spow(sin(a),.647),Z+1.605*spow(cos(a),.647)]
  };
  // Trim the visible face to the shell. Material inside the hull must not
  // poke through the external lower skirt or curved roof.
  const outer=(u,d=0)=>{
   const a=u*PI*2;
   const k=8+7.86*sin(a);
   const r=at(k);
   return [x+d,r.y,Z+Math.sign(cos(a))*Math.max(0,r.x-(x<0?.141:.044))]
  };
  surface08(96,1,(u,v)=>reveal(u).map((c,i)=>mix(c,outer(u)[i],v)),liner);
  line(96,u=>reveal(u,-s*.031),.052,liner);
  line(96,u=>reveal(u,-s*.072),.023,silver);
  line(96,u=>reveal(u,-s*.091),.011,seal);
  surface08(92,1,(u,v)=>{let p=reveal(u);return [x,mix(1.199,p[1],v),mix(Z,p[2],v)]},glass);
  const doorRim=(u,d=0)=>{
   const a=u*2*PI;
   return [x-s*.04,1.135+(1.094+d)*spow(sin(a),.197),Z+(.546+d)*spow(cos(a),.197)]
  };
  line(64,t=>doorRim(t),.021,seal);
  line(64,t=>doorRim(t,.028),.025,silver);
  line(64,t=>doorRim(t,.052),.006,chrome);
  box(x-s*.095,1.091,Z+.484,.034,.365,.028,chrome,.013);
  for(let y of [.922,1.26])box(x-s*.063,y,Z+.484,.073,.02,.031,silver,.009);
  box(x,.008,Z,.105,.016,1.647,'steel');
  block(x,Z,.168,3.911);

 }
 // Vacant driver's console. No passenger chairs in the cab.
 box(-5.67,.468,Z,.556,.936,1.952,liner,.22);
 box(-5.67,.96,Z,.66,.094,2.067,bronze,.04);
 for(let i=-1;i<=1;i++){
   box(-5.782,1.104,Z+i*.595,.079,.252,.566,seal,.03).rotation.z=.44;
   box(-5.738,1.123,Z+i*.595,.012,.214,.523,'black',.004).rotation.z=.44;
   for(let j=-2;j<=2;j++)box(-5.434,1.02,Z+i*.595+j*.091,.05,.021,.064,j?'steel':glow,.009)
 }
 // Car ends, cab and tail windows are not walkable. These solids join the
 // longitudinal side walls and backstop at the platform edge without gaps.
 block(tail/2,-7.25,6*X+.5,.23);
 for(const [l,r] of [[-11,-4.812],[tail+3.283,23]])block((l+r)/2,-5.15,r-l,4.1);
 block((-4.812-X)/2,-3.31,4.812-X,.26);
 // Continuous enclosed centre passage. Two one-piece bulkheads have an
 // actual aperture in the mesh, not a transparent door with removed collisions.
 for(const x of centres)block(x,-3.31,1.906,.26,2.1311,2.5);
 for(const x of train.gangways){
  for(const s of [-1,1]){
   // Leave a real recess in the stile for the handrail on each face.
   // The rail and its two sockets stay within the 200 mm collision band.
   for(const [near,far] of [[.64,.729],[.887,1.782]]){
    box(x,1.103,Z+s*(near+far)/2,.181,2.206,far-near,liner)
   }
   const pocket=Z+s*.808;
   box(x,.371,pocket,.181,.742,.158,liner);
   box(x,1.848,pocket,.181,.716,.158,liner);
   box(x,1.116,pocket,.016,.748,.158,silver,.006);
   block(x,Z+s*1.315,.20,1.390);
   // The outer flange meets the curved skin, including the floor return.
   surface08(1,26,(u,v)=>{
    const a=at(4+7*v);
    return [x,mix(0,2.211,v),Z+s*mix(1.782,Math.max(1.782,a.x-.089),u)]
   },liner);
   line(31,t=>contour(16*t,s,x,.004),.026,rubber);
   line(20,t=>contour(16*t,s,x-.065,.002),.016,silver);
   line(20,t=>contour(16*t,s,x+.065,.002),.016,silver);
  }
  box(x,2.329,Z,.181,.258,3.248,liner);block(x,Z,.181,3.248,2.2,2.458);
  for(const s of [-1,1])surface08(2,24,(u,v)=>{
   const a=at(11.1+v*4.9);return [x,a.y,Z+s*mix(0,Math.max(0,a.x-.061),u)]
  },liner);
  // Rounded upper corners and the actual thickness of the passage. The
  // tangent points lie outside the standing envelope (1.28 x 2.20 m).
  const r=.184;
  for(const side of [-1,1]){
   const arc=(u,d=0)=>[2.2-r+(r+d)*sin(u*PI/2),Z+side*(.64-r+(r+d)*cos(u*PI/2))];
   surface08(20,1,(u,v)=>[x+(v-.5)*.181,...arc(u)],liner);
   for(const face of [-1,1]){
    const edge=x+face*.0905;
    surface08(20,1,(u,v)=>{
     const [y,z]=arc(u);
     return [edge,mix(y,2.2,v),mix(z,Z+side*.64,v)]
    },liner);
    for(const [offset,width,finish] of [[.013,.012,silver],[.029,.004,seal],[.044,.008,bronze]]){
     const rail=edge-face*.004;
     const end=[rail,...arc(0,offset)];
     rod([rail,.018,end[2]],end,width,finish);
     line(19,t=>[rail,...arc(t,offset)],width,finish);
     rod([rail,...arc(1,offset)],[rail,2.2+offset,Z],width,finish)
    }
    // Stainless kick plate and a recessed vertical pull on both faces.
    box(edge+face*.004,.066,Z+side*1.242,.008,.117,1.075,silver);
    const z=Z+side*.808;
    const grip=x+face*.069;
    for(const y of [.811,1.421]){
     rod([x+face*.008,y,z],[x+face*.016,y,z],.035,seal);
     rod([x+face*.016,y,z],[grip,y,z],.018,silver)
    }
    rod([grip,.811,z],[grip,1.421,z],.018,silver);
    for(const y of [.848,1.384])rod([grip,y-.008,z],[grip,y+.008,z],.019,chrome)
   }
  }
  // Rebated trim. A 0.12 mm finish separates the coplanar surfaces.
  box(x,-.00388,Z,.257,.008,1.277,silver);
  for(const d of [-.105,-.07,0,.07,.105])box(x+d,-.00026,Z,.004,.001,1.258,rubber);
 }
 // Rail beams sit on transverse brackets tied to the platform spine.
 for(const side of [-1,1]){
  const z=Z+side*.782;
  box(tail/2,-1.069,z,6*X+2.21,.19,.18,'steel');
  box(tail/2,-.958,z,6*X+2.21,.032,.223,'steel');
  for(const x of centres)for(const k of [-1,1]){
   const wheel=x+k*2.794;
   cyl(wheel,-.682,z,.26,.149,'rubber').rotation.x=PI/2;
   if(side<0)box(wheel,-.562,Z,.6,.452,1.741,'steel')
  }
 }
 for(const x of centres)for(const s of [-1,1]){
  const support=x+s*2.794;
  box(support,-1.25,-4.317,.401,.213,4.27,'steel');
  box(support,-.945,-2.537,.401,.691,.458,'steel');
  box(support,-.525,Z,.354,.344,1.527,'steel')
 }
 // Rolled lower fairing follows the belly. The wheels remain functional
 // in the recess between the shell and each rail. No flat box ends.
 for(const side of [-1,1]){
  const trim=(u,v)=>{
   const a=(u-.5)*2,t=Math.abs(a),round=smooth((t-.888)/.112);
   const x=tail*.5+(3*X+.595)*a;
   const y=-.895+.347*v+.189*round*(1-v);
   return [x,y,Z+side*(.954+.318*v*v+.037*sin(PI*v)-.27*round)]
  };
  surface08(68,7,trim,hull);
  line(68,t=>trim(t,.047),.012,silver);
  surface08(68,1,(u,v)=>{
   const p=trim(u,0);p[2]=mix(Z+side*.888,p[2],v);return p
  },silver)
 }
 // Level anti-slip bridges meet all three openings, not just the lead car.
 for(const x of centres){
  box(x,-.066,-3.2,1.95,.132,.73,'steel',.015);
  for(let i=-7;i<=7;i++)box(x+i*.127,-.00380,-3.17,.016,.008,.56,'rubber');
  for(const s of [-1,1]){
   const w=X-.97;
   box(x+s*(.97+w/2),.008,-2.79,w,.012,.14,'steel');
   box(x+s*(.97+w/2),.021,-2.76,w,.01,.029,glow);
   for(let i=0;i<11;i++){
    const p=x+s*(1.141+i*.277);box(p,.004,-2.573,.202,.009,.042,silver);
    for(let d of [-1,1])cyl(p+.07*d,.006,-2.687,.019,.013,'steel')
   }
  }
 }
 // Filled cushions have a rounded seam shoulder, flattened contact patch and a pinched welt.
 function pad(x,y,z,w,h,d,m,p,curve=.56,detail=22){
  const f=(u,v)=>{
   const a=2*PI*u,b=(v-.5)*PI,s=spow(cos(b),curve),v1=spow(sin(b),curve);
   return [w*.5*s*spow(cos(a),curve),h*.5*v1,d*.5*s*spow(sin(a),curve)]
  };
  const seat=group(x,y,z,p);surface08(detail,12,f,m,seat);
  return seat
 }
 function binding(w,h,d,y,c,p,curve){
  // Trace the same superellipse as the cushion at the stitch latitude.
  const r=.5*Math.pow(1-Math.pow(abs(2*y/h),2/curve),curve*.5);
  line(40,t=>[w*r*spow(cos(t*2*PI),curve),y,d*r*spow(sin(t*2*PI),curve)],.0028,c,p)
 }
 // Different grain sizes and wax content for cabin napa and the outdoor pull-up hide.
 const leather=(color,roughness)=>{
  const m=upholstery08(color).clone();
  m.roughness=roughness;m.bumpScale=.00091;
  m.userData.finish='hide';m.envMapIntensity=.735;
  return m
 };
 const porcelain=leather('#f4ecdf',.809),cognac=leather('#ca632c',.788),deep=leather('#bf592a',.875);
 const creamLine=paint('#cbbba8',.69),umber=paint('#87401f',.74),gold=paint('#d38859',.73);
 // A fitted lounge beyond the last glazed partition, on a continuous
 // plinth. Concentric panel seams share exactly the same elliptical arc.
 const bow=tail+4.203;
 function ring(s,r,y){const a=(s-.5)*PI;return [bow+1.285*r*cos(a),y,Z+r*sin(a)]}
 function apron(profile,material){
  surface08(56,profile.length-1,(u,v)=>{
   const [r,y]=profile[Math.round(v*(profile.length-1))];
   return ring(u,r,y)
  },material);
  // End closures sit on the bulkhead-facing edge of the wrap.
  const r=profile.reduce((n,p)=>n+p[0],0)/profile.length;
  const y=profile.reduce((n,p)=>n+p[1],0)/profile.length;
  for(const end of [0,1])surface08(profile.length-1,1,(u,v)=>{
   const p=profile[Math.round(u*(profile.length-1))];
   return ring(end,mix(p[0],r,v),mix(p[1],y,v))
  },material)
 }
 apron([[.784,-.001],[.779,.012],[.775,.067],[.779,.078]],seal);
 apron([[.779,.078],[.751,.086],[.734,.108],[.73,.309],[.724,.352],
  [.748,.383],[1.617,.383],[1.644,.371],[1.641,-.001]],liner);
 line(44,u=>ring(u,.739,.103),.008,silver);
 line(48,u=>ring(u,.73,.331),.004,silver);
 apron([[1.508,.342],[1.611,.742],[1.649,.831],[1.671,.806],[1.628,.339]],liner);
 // Each cushion closes on a softly rolled perimeter with a small expansion
 // joint between upholstery panels. A common plinth carries all sections.
 for(let j=0;j<7;j++){
  const a=(j-3)*PI/7;
  const seat=(u,v,back)=>{
   const q=2*u-1,b=(v-.5)*2*PI;
   const wrap=spow(cos(b),.518),rise=spow(sin(b),.464);
   const edge=Math.pow(abs(q),5);
   const r=back?1.416+.125*wrap+.076*rise:1.099+.406*wrap;
   const h=back?.699+.272*rise:.427+.073*rise;
   const angle=(j+.5+.497*q*(1-.046*(1-abs(wrap))*edge))/7;
   return ring(angle,r+(back?.015*edge:.012*wrap*-edge),h-.015*edge)
  };
  for(const back of [true,false]){
   surface08(14,20,(u,v)=>seat(u,v,back),porcelain);
   for(const side of [0,1])surface08(20,1,(u,v)=>{
    const p=seat(side,u,back),q=seat(side,(u+.5)%1,back);
    return p.map((a,i)=>mix(a,.5*(a+q[i]),v))
   },porcelain)
  }
  if(abs(j-3)===2){
   const cushion=group(...ring((j+.5)/7,1.201,.676));
   cushion.rotation.set(0,-PI*.5-a,0);
   const pillow=pad(0,0,0,.409,.394,.158,cognac,cushion,.52,24);
   pillow.rotation.set(-.242,0,-.133*(j-3))
  }
 }
 // Swept trumpet pedestal turned from a single section. Feet are mounted
 // directly to the aft floor, whose actual height is -1 mm.
 const table=group(tail+4.413,-.001,Z);
 const part=(pts,m)=>mesh(new THREE.LatheGeometry(pts.map(v=>new THREE.Vector2(...v)),48),m,0,0,0,table);
 part([[.298,0],[.3,.008],[.298,.013],[.286,.017]],silver);
 part([[.286,.017],[.25,.051],[.186,.14],[.147,.229],[.133,.306],
  [.139,.364],[.173,.43],[.221,.489],[.324,.556],[.422,.594],
  [.44,.604],[.448,.613],[.448,.627],[.439,.636],[.404,.638],[0,.638]],liner);
 part([[.448,.613],[.45,.615],[.45,.619],[.448,.622]],silver);
 cyl(0,.652,0,.039,.028,bronze,.043,table);
 cyl(0,.674,0,.031,.016,chrome,.028,table);
 shade(tail+4.413,Z,1.183,1.205,.006);
 // Each wrap is a swept, upholstered horseshoe. Its top rises continuously from the
 // arm fronts into the headrest. The plinth flares into a floor-mounted swivel plate.
 function riseArm(pivot,x,z,i){
  train.armrests.push({x,z,pivot});
  motion(t=>{
   const step=stage?1:smooth((t-.055-i*.152)/.532);
   pivot.rotation.x=-1.817*step
  },pivot)
 }
 // Templates are local to the cushion mount. We build one upholstery set
 // per colour. The animated rests use the same hinge matrices on both paths.
 function armchair(cream){
  const a=new THREE.Group();
  const hide=cream?porcelain:cognac,welt=cream?creamLine:umber,thread=cream?creamLine:gold;
  // Low, nearly flush oval foot. A separate machined rim reflects the floor.
  for(const [y,r,t,h,m] of [[.008,.32,.33,.014,rubber],[.022,.337,.338,.017,chrome],[.038,.338,.331,.017,silver],[.052,.331,.316,.013,seal]]){
   const b=cyl(0,y,0,r,h,m,t,a);b.scale.z=1.09
  }
  const seatWell=pad(0,.216,0,.697,.362,.744,hide,a,.593,36);
  binding(.697,.362,.744,-.099,welt,seatWell,.593);
  // One continuous U-shaped welt. The section centre follows a curved back
  // and two parallel wings. The profile tapers inward at the mounting plate.
  const spine=new THREE.CatmullRomCurve3([
    [0,1.053,-.309],[.141,1.041,-.304],[.226,1.005,-.282],
    [.302,.896,-.215],[.342,.739,-.078],[.355,.661,.054],
    [.358,.636,.17],[.352,.601,.267],[.335,.52,.329],
    [.296,.396,.328]
  ].map(t=>v3(...t)));
  const side=(u,v)=>{
   const q=u*2-1,k=abs(q),sign=Math.sign(q),tip=smooth((k-.74)/.26);
   const p=spine.getPoint(k);
   const rise=.5+.5*spow(sin((v-.25)*2*PI),.459);
   const roll=spow(cos((v-.25)*2*PI),.815);
   const blend=smooth((k-.103)/.35),angle=blend*PI*.5+tip*.79;
   const nx=sign*sin(angle),nz=-cos(angle);
   const back=1-smooth((k-.128)/.45);
   const recess=.0066*back*smooth((rise-.52)/.12);
   // A compressed seam, subtle gathering under the rolled edge and a
   // gently convex outer back. Use local coordinates so folds move with it.
   const gathers=.0011*cos(213*k+8*rise)*smooth((rise-.77)/.21)*blend;
   const yoke=.0036*Math.exp(-((k-.322)**2)/.000037);
   const dr=(.059-.015*tip)*roll-.064*(1-rise)**3+recess+gathers-yoke;
   const bottom=.053+.036*k+.122*tip;
   const y=mix(bottom,p.y,rise)-.012*tip*(1-roll*roll);
   return [sign*p.x+dr*nx-(sign*.046*blend)*(1-rise)**4,y,
     p.z+dr*nz+(.038-.121*rise)*back-.004*tip]
  };
  // Round the arm-front upholstery into the seat base, rather than a cut end.
  surface08(68,28,side,hide,a);
  for(const t of [0,1]){
   const centre=side(t,.25);
   surface08(24,4,(u,v)=>side(t,u).map((n,c)=>mix(n,centre[c],v)+(c===2?.018*sin(v*PI/2):0)),hide,a)
  }
  line(72,u=>side(u,.422),.0021,welt,a);
  line(72,u=>side(u,.45),.0014,thread,a);
  for(const j of [-1,1]){
   line(21,t=>side(.5+j*(.149+.018*t),.09+t*.321),.0016,welt,a);
   line(21,t=>side(.5+j*(.154+.018*t),.09+t*.321),.0011,thread,a)
  }
  const base=pad(0,.383,.06,.644,.16,.723,hide,a,.474,40);
  binding(.644,.16,.723,.027,welt,base,.474);
  // Raised side bolsters and a recessed centre follow the lumbar profile.
  const back=group(0,.737,-.218,a);back.rotation.x=-.225;
  const cushion=(u,v)=>{
   const a=2*PI*u,b=(v-.5)*PI,d=spow(cos(b),.56),n=spow(sin(b),.56);
   const x=.301*d*spow(cos(a),.593),y=.586*n*.5;
   const valley=.014*Math.exp(-((y-.126)**2)/.000195);
   const crease=.0068*Math.exp(-((abs(x)-.141)**2)/.000107);
   const lumbar=.017*Math.exp(-((y+.137)**2)/.007);
   const taper=.02*smooth((abs(x)-.163)/.099);
   const z=(.101+lumbar-valley-crease-taper)*d*spow(sin(a),.61)+.019*(x/.304)**2;
   return [x,y,z]
  };
  surface08(40,30,cushion,hide,back);
  // Stitch lines sample the cushioned face at a single cross-section.
  for(const k of [.018,.026]){
   const v=.5+Math.asin(Math.pow((.105+k)/.293,1/.56))/PI;
   line(28,t=>cushion(.064+.372*t,v),k===.018?.002:.001,k===.018?welt:thread,back)
  }
  // Vertical seams run only through the lower back, ending at the yoke.
  for(const sign of [-1,1])line(22,t=>{
   const v=.206+.361*t,d=spow(cos((v-.5)*PI),.56);
   const u=Math.acos(sign*Math.pow(.141/(.301*d),1/.593))/(2*PI);
   return cushion(u,v)
  },.00135,welt,back);
  // Fixed axle through the side bolster and a collar on its inside face.
  // The pad clears the backrest as it rotates, including its leading edge.
  for(const j of [-1,1]){
   cyl(j*.312,.641,-.041,.034,.092,silver,.034,a).rotation.z=PI/2;
   cyl(j*.281,.641,-.041,.042,.011,seal,.042,a).rotation.z=PI/2
  }
  return a
 }
 function rest(cream){
  const a=new THREE.Group();
  const hide=cream?porcelain:cognac,welt=cream?creamLine:umber;
  cyl(0,0,0,.037,.047,silver,.037,a).rotation.z=PI/2;
  for(const j of [-1,1])cyl(j*.025,0,0,.028,.005,hide,.028,a).rotation.z=PI/2;
  // A short, padded forearm blade tilts toward the back as it folds.
  // Its nose stops below the yoke and its pin retains the original sweep.
  const blade=group(0,0,0,a);
  blade.rotation.x=-.113;
  box(0,-.004,.108,.032,.015,.219,silver,.007,blade);
  pad(0,.003,.108,.062,.053,.239,hide,blade,.521,20);
  for(const j of [-1,1])line(9,t=>[j*.030,.003,.027+.157*t],.00115,welt,blade);
  return a
 }
 function repeat(source,anchors,moving){
  // CPU rasterisation and offline light baking read ordinary mesh transforms.
  // Clones share both vertex buffers and materials. On WebGL each component
  // becomes one draw across all its mounts, including the 36 independent rests.
  if(renderer.cpu){
   for(const anchor of anchors)anchor.add(source.clone());
   return
  }
  consolidate(source);
  source.updateMatrixWorld(true);
  const parts=[],matrix=new THREE.Matrix4();
  source.traverse(o=>{
   if(!o.isMesh)return;
   const instances=new THREE.InstancedMesh(o.geometry,o.material,anchors.length);
   instances.castShadow=o.castShadow;instances.receiveShadow=o.receiveShadow;
   if(moving)instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   if(o.material.userData.finish==='hide'){
    for(let i=0;i<anchors.length;i++){
     const seed=rng08(8047+Math.floor(i/(moving?2:1))*811);
     const tone=.952+.084*seed();
     instances.setColorAt(i,new THREE.Color(tone,tone*(.986+.026*seed()),tone*(.984+.032*seed())))
    }
   }
   world.add(instances);parts.push([instances,o.matrixWorld])
  });
  function apply(){
   anchors.forEach((anchor,i)=>{
    anchor.updateWorldMatrix(true,false);
    for(const [o,local] of parts)o.setMatrixAt(i,matrix.multiplyMatrices(anchor.matrixWorld,local))
   });
   for(const [o] of parts){
    o.instanceMatrix.needsUpdate=true;
    o.boundingSphere=null;o.boundingBox=null
   }
  }
  apply();
  if(moving){
   let last=-1;
   motion(t=>{
    const progress=stage?1:Math.min(1,t);
    if(last!==progress){apply();last=progress}
   })
  }
 }
 layout.coachSeats=[];layout.trailerSeats=[];layout.benchSeats=[];
 const mounts=[[],[]],hinges=[[],[]];
 // Three opposing pairs per carriage. The door bay is clear on both sides.
 for(const x0 of centres)for(const side of [-1,1])[-2.93,-1.49,1.68].forEach((offset,i)=>{
  const x=x0+offset,z=Z+side*1.12,a=group(x,0,z),colour=Number((side===-1)===(i%2===0));
  a.rotation.y=side<0?0:PI;
  (x0?layout.trailerSeats:layout.coachSeats).push({x,z});
  block(x,z,.869,.899,0,1.15);
  shade(0,0,1.38,1.42,.006,a);
  mounts[colour].push(a);
  for(const sign of [-1,1]){
   const pivot=group(.253*sign,.641,-.041,a);
   riseArm(pivot,x,z,i);hinges[colour].push(pivot)
  }
 });
 for(const c of [0,1]){
  repeat(armchair(c),mounts[c],false);
  repeat(rest(c),hinges[c],true)
 }
 // A platform bench uses one continuous folded base and three separate hide pads.
 // All six centre pans have a level landing at the same height as the keyring.
 for(const s of [-1,1]){
  const x=3.4*s,a=group(x,0,-.59);
  block(x,-.59,2.32,.81,0,.887);
  // Separate bench saddles nest in a single folded aluminium runner.
  // Each pan carries its load to the rail through an undercut cleat.
  shade(0,0,3.164,1.361,.006,a);
  const cradle=paint('#84888c',.258,.915);
  box(0,.022,0,2.281,.043,.629,chrome,.021,a);
  box(0,.011,0,2.19,.022,.564,seal,.011,a);
  box(0,.078,0,1.934,.079,.476,cradle,.037,a);
  for(let i=-1;i<=1;i++){
   layout.benchSeats.push({x:x+.76*i,z:-.59});
   const c=group(.76*i,0,0,a);
   const foot=(u,v)=>{
    const a=u*2*PI;
    const r=.158+.173*(1-v)**4+.159*v**3;
    return [r*spow(cos(a),.533),.044+.287*v,.818*r*spow(sin(a),.637)]
   };
   surface08(44,20,foot,cradle,c);
   line(40,u=>foot(u,.036),.007,chrome,c);
   // Cross section from the downward-turned front to the back crown.
   // The level centre of the pan keeps the ring in contact at z=+0.100.
   const profile=new THREE.CatmullRomCurve3([
    [.376,.386,0],[.366,.424,0],[.322,.446,0],[.21,.450,0],
    [.097,.450,0],[-.026,.450,0],[-.105,.461,0],[-.154,.495,0],
    [-.179,.552,0],[-.209,.677,0],[-.246,.797,0],[-.281,.861,0],
    [-.316,.893,0],[-.332,.895,0]
   ].map(a=>v3(...a)));
   const sculpt=(u,v,d=0)=>{
    const t=2*u-1,w=abs(t),rear=smooth((v-.436)/.355);
    const p=profile.getPoint(v),corner=smooth((w-.67)/.33);
    const lip=smooth((v-.90)/.1),toe=smooth((.14-v)/.14);
    const radius=.5-.5*cos(PI*smooth(d/.076));
    const ease=.014*(1-Math.pow(2*radius-1,2));
    const x=t*(.356-.014*rear-.031*lip-.013*toe+ease);
    const z=p.x+.136*rear*w**3-.054*toe*corner-.69*d*rear+ease*toe;
    const y=p.y+.072*w**3+.006*w**5*sin(PI*v)-d*(1-.713*rear)-.086*lip*corner+ease*lip;
    // Keep a full extra strip of coplanar vertices outside the load area
    // (x ±.125, z 0… .206). Only the top skin eases into the side bolsters.
    const flat=d===0?(1-smooth((abs(x)-.151)/.146))*
      (1-smooth((z-.25)/.083))*(1-smooth((-z-.046)/.071)):0;
    return [x,mix(y,.45,flat),z]
   };
   surface08(30,42,sculpt,deep,c);
   surface08(26,30,(u,v)=>sculpt(u,v,.114),silver,c);
   // The visible rolled edge has a dark reveal between leather and alloy.
   const layer=[0,.076,.083,.111,.114];
   for(let k of [0,1])for(let edge of [0,1]){
    const p=(t,d)=>edge?sculpt(t,k,d):sculpt(k,t,d);
    for(let l=0;l<4;l++)surface08(35,l===0?7:1,(t,u)=>p(t,mix(layer[l],layer[l+1],u)),[deep,seal,silver,chrome][l],c);
    line(35,t=>p(t,.011),.0026,umber,c);
    line(35,t=>p(t,.018),.0012,gold,c)
   }
   box(0,.319,0,.514,.046,.339,cradle,.022,c)
  }
 }
}
