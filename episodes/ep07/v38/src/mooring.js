/* Independent tension-moored dolphins, not extended island land. Both physical
 * gravity sides use the same pontoon/guide assembly and their own contact pads.
 * Non-scoring; never adds a floor path or changes the state machine. */
(function(G){'use strict';
 const cache=new WeakMap(), clamp=v=>Math.min(1,Math.max(0,v)), smooth=v=>v*v*(3-2*v);
 G.EP07Mooring={build(T,shipObj,parent,station,R=410){
  const ship=shipObj.group, shell=ship.getObjectByName('ship.continuous_shell');
  let spec=cache.get(ship);if(!spec){
   ship.updateWorldMatrix(true,true);const inv=ship.matrixWorld.clone().invert(),p=new T.Vector3(),m=new T.Matrix4();let radial=0;
   ship.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;m.multiplyMatrices(inv,o.matrixWorld);const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(m);radial=Math.max(radial,Math.hypot(p.x,R+p.z));}});
   const front=Math.max(7.38,radial-R+.31),pads=[];
   const nearest=G.EP07HullProbe48?.(T,shell,true)??(ray=>ray.intersectObject(shell,true)[0]);
   for(const x of [-8.8,9.6])for(const y of [.67,-1.78]){
    const contacts=[];for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){
     const q=new T.Vector3(x+(i-3)*.075,y+(j-3)*.070,20),v=new T.Vector3(0,0,-1).transformDirection(ship.matrixWorld),ray=new T.Raycaster(q.applyMatrix4(ship.matrixWorld),v,0,25);
     const hit=nearest(ray);if(!hit)throw Error('Mooring pad not on actual hull '+x+'/'+y);contacts.push(hit.point.clone().applyMatrix4(inv).z);
    }
    pads.push({x,y,contact:Math.max(...contacts),min:Math.min(...contacts),samples:contacts.length});
   }
   spec={radial,front,pads};cache.set(ship,spec);
  }
  const g=new T.Group();g.name='EP07 actual tension-moored dolphins';parent.add(g);
  const mat=(color,roughness,metalness)=>new T.MeshStandardMaterial({color,roughness,metalness}),steel=mat(0x52615e,.76,.55),dark=mat(0x35423f,.83,.33),rub=mat(0x262c2b,.91,.02),rope=mat(0x8a8677,.94,.08),edge=mat(0x7e8980,.74,.50);
  function mesh(geom,m,x,y,z,name){let o=new T.Mesh(geom,m);o.name=name;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
  function box(x,y,z,w,h,d,m,name){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,name)}
  function bar(a,b,r,m,name){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),o=mesh(new T.CylinderGeometry(r,r,d.length(),8),m,...A.clone().add(B).multiplyScalar(.5).toArray(),name);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
  // Welded marine float: rounded plan corners, rolled shoulders and a narrow
  // waterline paint system. All ring positions lie inside the old solid
  // envelope and the original guide/plunger/shore stays keep their anchors.
  function floatShell(x,z){
   const g0=new T.BufferGeometry(),v=[],ind=[],N=32;
   const h=[[-1.92,.89,1.22],[-1.84,.95,1.30],[-1.65,.95,1.30],[-.16,.95,1.30],[-.035,.95,1.30],[.035,.95,1.30],[.16,.95,1.30],[.60,.95,1.30],[.68,.89,1.22],[.76,.89,1.22]];
   for(const [y,w,d] of h){const r=.14;for(let k=0;k<4;k++)for(let j=0;j<8;j++){const a=(k*Math.PI/2)+(j/7)*Math.PI/2;v.push(([1,-1,-1,1][k])*(w/2-r)+r*Math.cos(a),y,([1,1,-1,-1][k])*(d/2-r)+r*Math.sin(a));}}
   for(let k=0;k<h.length-1;k++){const start=ind.length;for(let j=0;j<N;j++){let a=k*N+j,b=k*N+(j+1)%N,c=a+N,d=b+N;ind.push(a,c,b,b,c,d);}g0.addGroup(start,ind.length-start,k===4?2:k===3||k===5?1:0);}
   for(let k of [0,h.length-1]){let center=v.length/3;v.push(0,h[k][0],0);let start=ind.length;for(let j=0;j<N;j++){let a=k*N+j,b=k*N+(j+1)%N;ind.push(center,...(k===0?[a,b]:[b,a]));}g0.addGroup(start,ind.length-start,0);}
   g0.setAttribute('position',new T.Float32BufferAttribute(v,3));g0.setIndex(ind);g0.computeVertexNormals();g0.computeBoundingBox();
   const coat=mat(0x657b79,.76,.42),waterline=mat(0x586c60,.88,.22),wet=mat(0x3d5248,.69,.25);
   const obj=mesh(g0,[coat,waterline,wet],x,0,z,'mooring independent buoyant pontoon');
   return obj;
  }
  function cable(a,b){const A=new T.Vector3(...a),B=new T.Vector3(...b),M=A.clone().lerp(B,.5);M.y-=.12;let o=mesh(new T.TubeGeometry(new T.CatmullRomCurve3([A,M,B]),12,.023,5,false),rope,0,0,0,'mooring tension stay to true quay');return o;}
  const pads=[];
  for(const x of [-8.8,9.6]){
   const z=spec.front+.78;
   // Closed displacement pontoon across the shared membrane, with steel
   // end caps and two through-frame guide columns; no artificial shore.
   floatShell(x,z);
   for(const [y,sg] of [[.78,1],[-1.94,-1]]){box(x,y,z,1.05,.10,1.36,steel,'mooring welded end cap');
     // Removable inspection cover recessed into the end cap. Flush, within
     // its old outer surface, and identical on the two gravity sides.
     const plate=mesh(new T.CylinderGeometry(.185,.185,.012,32),edge,x,y+sg*.044,z+.14,'mooring flush inspection plate');
     for(let i=0;i<6;i++){const a=i*Math.PI/3;const bolt=mesh(new T.CylinderGeometry(.009,.009,.008,8),dark,x+.154*Math.cos(a),y+sg*.046,z+.14+.154*Math.sin(a),'mooring inspection plate fastener');bolt.castShadow=false;}
   }
   for(const sx of [-1,1]){box(x+sx*.39,-.58,z+.08,.11,2.66,.16,edge,'mooring guide column');}
   // A mooring line cannot end on an imaginary continuous seawall: timber/steel
   // piers have open underdecks. Four real shared steel anchor posts engage both
   // gravity quay decks at a verified solid surface z=20.90. Their caps are flush
   // with the existing walk floors, never new traversal or an obstruction.
   for(const sx of [-1,1]){
     const bx=x+sx*.38,zPost=20.90;
     const post=box(bx,-.60,zPost,.20,3.60,.20,dark,'mooring shared structural anchor post');post.userData.actualAnchor={x:bx,z:zPost,top:1.25,bottom:-2.45};
     for(const [face,y,sg] of [['A',1.25,1],['B',-2.45,-1]]){
       const cap=box(bx,y-sg*.035,zPost,.37,.070,.39,steel,'mooring actual flush quay anchor cap '+face);cap.userData.actualDeckAnchor={face,x:bx,z:zPost,y};
       for(const dx of [-.125,.125])for(const dz of [-.135,.135]){const bolt=mesh(new T.CylinderGeometry(.015,.015,.021,8),edge,bx+dx,y-sg*.011,zPost+dz,'mooring flush anchor fastener');bolt.castShadow=false;}
     }
     for(const [face,y,dest] of [['A',.28,1.16],['B',-1.34,-2.36]]){
       bar([bx,y,z+.53],[bx,y,20.37],.028,rope,'mooring tension stay');
       const bracket=box(bx,y,20.44,.14,.20,.18,steel,'mooring quay anchor bracket');
       const arm=box(bx,y,20.70,.14,.19,.60,steel,'mooring actual shore anchor gusset');
       bar([bx,y,20.45],[bx,dest,zPost],.052,dark,'mooring diagonal load brace');
       bracket.userData.actualLoadPath={face,x:bx,y,z:20.44,postZ:zPost};arm.userData.actualLoadPath=bracket.userData.actualLoadPath;
     }
   }
   for(const s of spec.pads.filter(p=>p.x===x)){
    const housing=mesh(new T.CylinderGeometry(.095,.095,.54,10),steel,x,s.y,spec.front+.34,'mooring guided cylinder');housing.rotation.x=Math.PI/2;
    const plunger=mesh(new T.CylinderGeometry(.048,.048,1,10),edge,x,s.y,0,'mooring sliding plunger');plunger.rotation.x=Math.PI/2;
    const backing=box(x,s.y,0,.54,.47,.085,steel,'mooring pad backing');
    const rubber=box(x,s.y,0,.46,.43,.18,rub,'mooring compliant hull fender');
    pads.push({...s,plunger,backing,rubber});
   }
  }
  function update(docked,localT){
   // Dock-position is stationary in the existing ring. Press before the
   // passenger telescopes begin travel, withdraw after they retract.
   const phase=docked?smooth(clamp(Math.min(localT/.20,(30-localT)/.18))):0;
   for(const p of pads){
    const face=spec.front+(p.contact-.002-spec.front)*phase,thick=.18-.026*phase;
    p.rubber.scale.z=thick/.18;p.rubber.position.z=face+thick*.5;
    p.backing.position.z=face+thick+.0425;
    const a=face+thick+.085,b=spec.front+.40,len=Math.max(.025,b-a);
    p.plunger.scale.y=len;p.plunger.position.z=(a+b)*.5;
   }
   return phase>=.999;
  }
  update(false,0);return {group:g,spec,pads,update};
 }};
})(typeof window!=='undefined'?window:globalThis);
