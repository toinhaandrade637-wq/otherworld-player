/* A29 cat: reconstructed articulated tabby with coherent adult-cat dimensions.
 * No source scan face or chair fragments. Forepaw and elbow stay connected. */
(function(root){
'use strict';
function build(T){
 const group=new T.Group();group.name='cat';
 const seed={v:751};const rnd=()=>((seed.v=(seed.v*1664525+1013904223)>>>0)/4294967296),PI=Math.PI;
 function tex(){
  const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');
  const im=x.createImageData(1024,1024);for(let y=0;y<1024;y++)for(let i=0;i<1024;i++){let u=i/1024,v=y/1024,base=109+13*Math.sin(u*31+Math.sin(v*16)*.7)+5*Math.sin(v*52),stripe=Math.pow(Math.max(0,Math.sin((u*8+Math.sin(v*5)*.22)*PI*2)),5)*32;
   let n=(rnd()-.5)*23,idx=(y*1024+i)*4;im.data.set([base-stripe+n,base*.83-stripe*.75+n,base*.65-stripe*.55+n,255],idx);}
  x.putImageData(im,0,0);
  for(let i=0;i<34000;i++){let a=rnd()*1024,b=rnd()*1024;x.strokeStyle=i%3?'rgba(190,169,135,.18)':'rgba(38,33,30,.26)';x.lineWidth=.45+rnd()*.45;x.beginPath();x.moveTo(a,b);x.lineTo(a+3+rnd()*8,b+1+rnd()*2);x.stroke();}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
 }
 const f=tex(),b=f.clone();b.colorSpace=T.NoColorSpace;b.needsUpdate=true;
 const mat=(color,r=.94)=>new T.MeshStandardMaterial({color,roughness:r,envMapIntensity:.3});
 const fur=new T.MeshStandardMaterial({map:f,bumpMap:b,bumpScale:.00045,roughness:.97,envMapIntensity:.27,color:0xdfd1bc});
 const pale=new T.MeshStandardMaterial({color:0xbda995,roughness:.96,bumpMap:b,bumpScale:.00025,envMapIntensity:.25});
 const dark=mat(0x392e2b),pink=mat(0x9a746b,.83),nose=mat(0x6b4745,.56),eye=mat(0x9ca04c,.23),pupil=mat(0x151812,.22),glint=new T.MeshBasicMaterial({color:0xf9f3df});
 function mesh(g,m,p,par=group){const o=new T.Mesh(g,m);o.position.set(...p);o.castShadow=true;o.receiveShadow=true;par.add(o);return o}
 const sphere=(m,p,s,par=group)=>{const o=mesh(new T.SphereGeometry(1,48,32),m,p,par);o.scale.set(...s);return o;};
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 // One continuous torso, swept oval cross-sections; no disconnected plush spheres.
 const sections=[[.095,.142,.048,.057],[.145,.144,.072,.079],[.215,.139,.085,.090],[.290,.130,.087,.091],[.370,.121,.077,.086],[.435,.120,.054,.064],[.474,.118,.009,.012]];
 function loft(rows,m,par){let p=[],uv=[],idx=[],n=48;for(let i=0;i<rows.length;i++){const [x,y,ry,rz]=rows[i];for(let j=0;j<=n;j++){let a=j/n*PI*2;p.push(x,y+Math.cos(a)*ry,Math.sin(a)*rz);uv.push(i/(rows.length-1),j/n);if(i&&j){let k=i*(n+1)+j;idx.push(k,k-1,k-n-2,k,k-n-2,k-n-1);}}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(g,m,[0,0,0],par)}
 const body=loft(sections,fur,group);
 // Neck and rounded head with narrower jaw, bifurcated muzzle pads.
 const head=new T.Group();head.name='catHead';head.position.set(.087,.179,0);group.add(head);
 const skull=sphere(fur,[0,0,0],[.080,.069,.074],head);
 sphere(fur,[.055,-.026,0],[.071,.060,.065],head);
 for(let side of [-1,1])sphere(pale,[-.054,-.022,side*.021],[.027,.020,.023],head);
 sphere(pale,[-.042,-.039,0],[.027,.014,.036],head);
 // Small triangular nose, not a protruding sphere.
 const ns=new T.Shape();ns.moveTo(-.012,.006);ns.quadraticCurveTo(0,.010,.012,.006);ns.lineTo(.004,-.007);ns.quadraticCurveTo(0,-.010,-.004,-.007);ns.closePath();
 const no=mesh(new T.ExtrudeGeometry(ns,{depth:.003,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:2,curveSegments:10}),nose,[-.083,-.009,0],head);no.rotation.y=-PI/2;
 // Eyelids sit flush against the skull; almond apertures face forward and outward.
 for(let side of [-1,1]){
  const eyeGroup=new T.Group();eyeGroup.position.set(-.058,.017,side*.036);eyeGroup.rotation.y=-side*.40;head.add(eyeGroup);
  sphere(dark,[0,0,0],[.009,.011,.017],eyeGroup);
  sphere(eye,[-.0045,0,0],[.006,.009,.014],eyeGroup);
  sphere(pupil,[-.009,0,0],[.0018,.0078,.0023],eyeGroup);
  sphere(glint,[-.011,.003,-.003],[.0008,.0011,.0011],eyeGroup);
 }
 // Tapered, folded ear shells. The interior is recessed instead of conical horns.
 const ears=[];
 for(let side of [-1,1]){
  const e=new T.Group();e.position.set(.026,.059,side*.043);e.rotation.x=side*.13;head.add(e);ears.push(e);
  const shape=new T.Shape();shape.moveTo(-.031,0);shape.quadraticCurveTo(-.027,.036,-.010,.075);shape.quadraticCurveTo(-.006,.079,-.002,.074);shape.quadraticCurveTo(.029,.034,.032,0);shape.closePath();
  let shell=mesh(new T.ExtrudeGeometry(shape,{depth:.008,bevelEnabled:true,bevelSize:.003,bevelThickness:.002,bevelSegments:3,curveSegments:14}),fur,[.008,0,0],e);shell.rotation.y=-PI/2;
  let inner=mesh(new T.ExtrudeGeometry(shape,{depth:.001,bevelEnabled:false,curveSegments:14}),pink,[.0007,.007,0],e);inner.rotation.y=-PI/2;inner.scale.set(.62,.69,1);
 }
 // whiskers, small follicle marks, fine taper; actual 3D curves.
 for(let side of [-1,1])for(let i=0;i<7;i++){
  let a=V(-.071,-.018+i*.0032,side*.037),b=V(-.106,-.011+i*.004,side*.070),c=V(-.133,-.014+i*.006,side*(.098+i*.004));
  const curve=new T.QuadraticBezierCurve3(a,b,c),m=mesh(new T.TubeGeometry(curve,12,.00022,5,false),mat(0xe0d7c5,.82),[0,0,0],head);m.castShadow=false;
  sphere(dark,[-.070,-.018+i*.003,side*.037],[.0015,.0013,.0013],head);
 }
 // Paw joints and foreleg mesh remain connected at every lift.
 const paws=[];
 function leg(a,b,r1=.030,r2=.020){const o=mesh(new T.CylinderGeometry(r2,r1,1,18),fur,[0,0,0]);return {o,a,b,r1,r2};}
 function placeLeg(l,a,b){let d=b.clone().sub(a);l.o.position.copy(a.clone().add(b).multiplyScalar(.5));l.o.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());l.o.scale.y=d.length();}
 for(let i=0;i<2;i++){
  const side=i?1:-1,p=new T.Group();p.name='frontPaw_'+i;group.add(p);
  sphere(fur,[0,.008,0],[.032,.015,.020],p);
  for(let j=0;j<4;j++)sphere(pale,[-.021,.006,(j-1.5)*.010],[.016,.009,.007],p);
  const upper=leg(null,null,.031,.022),fore=leg(null,null,.022,.014);paws.push({p,upper,fore,side});
 }
 for(let side of [-1,1]){sphere(fur,[.345,.057,side*.061],[.070,.046,.043]);sphere(pale,[.305,.015,side*.062],[.044,.014,.023]);}
 const tailCurve=new T.CatmullRomCurve3([V(.423,.124,0),V(.503,.130,-.025),V(.584,.148,-.052),V(.639,.174,-.073),V(.665,.194,-.077)]);
 const tail=mesh(new T.TubeGeometry(tailCurve,48,.018,16,false),fur,[0,0,0]);
 // tapered tail along the existing spline; adjust tube vertices around its centre.
 const tp=tail.geometry.attributes.position;for(let i=0;i<=48;i++){const c=tailCurve.getPointAt(i/48),f=1-.70*(i/48);for(let j=0;j<=16;j++){let k=i*17+j;tp.setXYZ(k,c.x+(tp.getX(k)-c.x)*f,c.y+(tp.getY(k)-c.y)*f,c.z+(tp.getZ(k)-c.z)*f)}}tail.geometry.computeVertexNormals();
 // Fine hair silhouette, instanced along true surface normals. Restrained length.
 function hair(parent,centre,radii,count){const g=new T.ConeGeometry(.00022,.0021,4),m=mat(0x7e6b57,.98),inst=new T.InstancedMesh(g,m,count),o=new T.Object3D();
  for(let i=0;i<count;i++){let z=rnd()*2-1,a=rnd()*PI*2,r=Math.sqrt(1-z*z);let n=V(r*Math.cos(a),z,r*Math.sin(a));o.position.set(centre[0]+n.x*radii[0],centre[1]+n.y*radii[1],centre[2]+n.z*radii[2]);o.quaternion.setFromUnitVectors(V(0,1,0),n);o.scale.set(.7+rnd()*.4,.5+rnd()*.8,.7+rnd()*.4);o.updateMatrix();inst.setMatrixAt(i,o.matrix);inst.setColorAt(i,new T.Color().setHSL(.075,.14,.31+rnd()*.18));}
  inst.castShadow=false;inst.receiveShadow=true;parent.add(inst);}
 hair(head,[0,0,0],[.080,.069,.074],1500);
 function update(q){
  let f=q.paw||0;for(let i=0;i<paws.length;i++){const {p,upper,fore,side}=paws[i],y=.006+(i===0?f*.041:0),z=i===0?0:.071; p.position.set(i===0?0:.025,y,z);
   const shoulder=V(.151,.128,side*.051),elbow=V(.083,.061+(i===0?f*.027:0),z+side*.007),wrist=V(p.position.x+.022,y+.013,z);
   placeLeg(upper,shoulder,elbow);placeLeg(fore,elbow,wrist);}
  let attention=q.t>=58&&q.t<403||q.t>=1390&&q.t<1618;head.rotation.y=attention?.09*Math.sin(q.t*.48):0;ears[0].rotation.z=attention?.12*Math.sin(q.t*1.8):0;
 }
 // Fallback is also a neutral white sculptural study, never a coloured
 // rendition of a scan. Its separate geometry is not a contact-proof rig.
 const clay=new T.MeshStandardMaterial({name:'EP01_cat_white_clay',color:0xe7e5df,roughness:.88,metalness:0,envMapIntensity:.34,vertexColors:false});
 group.traverse(o=>{if(o.isMesh){o.material=clay;if(o.isInstancedMesh)o.instanceColor=null;}});
 update({paw:0,t:0});return{group,update};
}
root.EP01Cat={build};
})(window);
