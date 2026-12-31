/* EP01 · Sewing, chased silver and cinnabar lacquer.
 * All drawn motifs and height fields are local, deterministic and in metric space.
 * Loaded before prop-construction. The story/live controllers remain authoritative. */
(function(root){
'use strict';
const pi=Math.PI, tau=pi*2;
function canvas(w,h=w){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
}
function texture(T,c,isColor=false){
 const t=new T.CanvasTexture(c.canvas);t.colorSpace=isColor?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t;
}
function noise(i,j){
 let a=Math.imul(i,374761393)^Math.imul(j,668265263);
 a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296;
}
function normal(T,h,w,d,gain){
 const ctx=canvas(w,d),im=ctx.createImageData(w,d),p=im.data;
 for(let y=0;y<d;y++)for(let x=0;x<w;x++){
  const k=x+y*w,i=k*4,a=(h[x?w*y+x-1:k]-h[x<w-1?k+1:k])*gain,
   b=(h[y<d-1?k+w:k]-h[y?k-w:k])*gain,s=127/Math.hypot(a,b,1);
  p[i]=128+a*s;p[i+1]=128+b*s;p[i+2]=128+s;p[i+3]=255;
 }
 ctx.putImageData(im,0,0);return texture(T,ctx);
}
function line(ctx,d,col,width,fill){
 const path=new Path2D(d);ctx.lineCap=ctx.lineJoin='round';
 if(fill){ctx.fillStyle=fill;ctx.fill(path);}
 if(width){ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke(path);}
}
function disc(ctx,x,y,r,fill){
 ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=fill;ctx.fill();
}
// The green textile has 8 columns and 7 rows. Each square carries a shallow
// padded bias ripple, a recessed joint and a two-sided line of saddle stitches.
function weave(T,w,d){
 const W=1536,H=Math.round(W*d/w),ctx=canvas(W,H),im=ctx.createImageData(W,H),p=im.data;
 const b=.094,px=(w-2*b)/8,pz=(d-2*b)/7,height=new Float32Array(W*H);
 // The material already has a submillimetre hessian sampler. Bake the
 // larger yarn bundles and the slight pull of a seam into these same two
 // maps. All relief stays in the tangent frame, including on the insert.
 function loom(n,span,seed){
  const dye=new Float32Array(n),pull=new Float32Array(n);
  for(let k=0;k<n;k++){
   const m=(k+.5)*span/n;
   dye[k]=(noise(k,seed)-.5)*6+(noise(k>>1,seed+1)-.5)*2;
   pull[k]=.00055*Math.sin(m*91+seed)+.00026*Math.sin(m*289+seed);
  }
  return {dye,pull};
 }
 const warp=loom(W,w,17),weft=loom(H,d,31);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const k=j*W+i,X=(i+.5)*w/W,Z=(j+.5)*d/H,edge=Math.min(X,w-X,Z,d-Z);
  let tint=[36,84,57],f=(noise(i,j)-.5)*10,h=0;
  if(edge>b){
   const u=Math.min(7.999999,Math.max(0,(X-b+weft.pull[j])/px));
   const v=Math.min(6.999999,Math.max(0,(Z-b+warp.pull[i])/pz));
   const s=Math.floor(u),t=Math.floor(v),r=u-s,q=v-t;
   const x=Math.min(r,1-r)*px,z=Math.min(q,1-q)*pz,dist=Math.min(x,z);
   const dye=noise(s,t),taupe=(s+t)%2===0;
   const fold=Math.sin(18*r+q*(18*dye+3)+Math.sin(7*q)+s+t)*Math.sin(6*q+2*r+t);
   const along=x<z?Z:X,dent=Math.max(0,1-dist/.004);
   const thread=Math.max(0,1-Math.abs(dist-.0027)/.0016);
   const stitch=thread*Math.min(1,Math.max(0,(.0028-Math.abs(along%.008-.004))/.0016));
   const gather=dist<.024?(1-dist/.024)*Math.sin(365*along+184*dist+fold):0;
   const yarn=warp.dye[i]+weft.dye[j];
   tint=taupe?[156,145,91]:[39,66,52];
   f=f*.55+yarn+(dye-.5)*14+fold*5+Math.sin(41*q+2*Math.sin(12*r+q))*1.8-dent*24+stitch*22+gather*5;
   h=1.3*Math.sin(pi*r)*Math.sin(pi*q)+fold*.7-dent*1.28+stitch*.36+gather*.22+yarn*.009;
  }else{
   let side=Math.min(X,w-X)<Math.min(Z,d-Z),along=side?Z:X;
   h=.35;
   if(edge<.016){
    const a=Math.sin(along*540+(edge<.008?edge:.016-edge)*475);
    tint=[30,107,64];h=1.0+a*.9;f+=a*16;
   }else if(Math.abs(edge-.021)<.002||Math.abs(edge-.086)<.002){tint=[175,154,86];h=.75;}
  }
  height[k]=h+f*.01;
  p[k*4]=tint[0]+f;p[k*4+1]=tint[1]+f;p[k*4+2]=tint[2]+f;p[k*4+3]=255;
 }
 ctx.putImageData(im,0,0);
 ctx.save();ctx.scale(W/w,H/d);
 for(let i=0;i<4;i++){
  ctx.save();ctx.translate(i===1||i===2?w:0,i>=2?d:0);ctx.rotate(i*pi/2);
  const length=(i%2?d:w)-.044,n=Math.round(length/.071);
  ctx.translate(.022,.024);ctx.scale(length/n,.059);
  for(let j=0;j<n;j++){
   line(ctx,'M0 .05 H.92 V.92 H.21 V.31 H.68 V.69 H.44 V.53','#b69f59',.076);
   ctx.translate(1,0);
  }
  ctx.restore();
 }
 ctx.restore();return {color:texture(T,ctx,true),normal:normal(T,height,W,H,.5/(1000*w/W)),patches:56,size:[W,H],patchMetres:[px,pz]};
}
// Four small frog knots. Each pair of parallel cords passes alternately
// over and under the centre. Local Y is constrained to the cushion seam.
function cornerKnots(T,mat,cloth){
 const {width:w,height:h,depth:d}=mat.geometry.parameters;
 const yarn=cloth.clone();yarn.color.setHex(0x349457);yarn.roughness=.97;
 const pieces=[];
 for(let o=0;o<4;o++)for(let i=0;i<2;i++){
  const a=o*pi/2,r=.012+.005*i,points=[];
  for(let k=0;k<=30;k++){
   const theta=(k/30-.5)*pi*1.86,x=Math.sin(theta)*r,z=.029+.019*Math.cos(theta);
   points.push(new T.Vector3(x*Math.cos(a)+z*Math.sin(a),.002+.0016*Math.sin(theta),-x*Math.sin(a)+z*Math.cos(a)));
  }
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),32,.00265,6,false);
  pieces.push(g);
 }
 for(let i=0;i<4;i++){
  const g=new T.TubeGeometry(new T.LineCurve3(new T.Vector3(-.014+i*.006,.001,.014),new T.Vector3(.014,.003-i*.0007,-.014+i*.006)),3,.003,6,false);
  pieces.push(g);
 }
 const pos=[],uv=[],index=[];
 for(const g of pieces){
  const offset=pos.length/3;
  pos.push(...g.attributes.position.array);uv.push(...g.attributes.uv.array);
  for(const j of g.index.array) index.push(j+offset);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(index);g.computeVertexNormals();
 for(const a of [-1,1])for(const b of [-1,1])mesh(T,mat,g,yarn,[a*(w/2-.153),h/2,b*(d/2-.153)],'quilt_double_frog_knot');
}
function mesh(T,parent,g,m,p,name){
 const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;o.position.set(...p);parent.add(o);return o;
}
function lathe(T,profile,n=64){return new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x*.001,y*.001)),n);}
function tiger(ctx,enamel=false){
 const lo=enamel?'#33271b':'#293033',mid=enamel?'#db8122':'#a4a4a4',hi=enamel?'#ffe2a6':'#e9e9e9',ground=enamel?'#1c5158':'#414141';
 ctx.save();
 for(let i of [-1,1]){
  ctx.save();ctx.scale(i,1);
  disc(ctx,51,-42,25,mid);disc(ctx,51,-42,17,lo);disc(ctx,51,-42,12,hi);
  ctx.restore();
 }
 line(ctx,'M0 -63 C49 -64 67 -41 65 3 Q63 56 0 72 Q-63 56 -65 3 C-67 -41 -49 -64 0 -63Z',lo,6,mid);
 for(let i of [-1,1]){
  ctx.save();ctx.scale(i,1);
  line(ctx,'M9 -7 Q28 -35 54 -31 Q56 -19 47 -4 Q32 14 12 6Z',lo,4,hi);
  disc(ctx,31,-9,10,lo);disc(ctx,29,-12,3,hi);
  line(ctx,'M11 -12 Q25 -33 48 -29',hi,6);
  line(ctx,'M56 2 L36 14 58 12 M50 24 L36 27 45 33 M13 -49 L33 -41 13 -41 M14 -35 L27 -28 12 -29',lo,3,lo);
  line(ctx,'M0 32 Q6 13 23 21 C40 30 30 52 8 45 L0 39Z',lo,3,hi);
  for(const [x,y] of [[13,32],[21,28],[22,37]])disc(ctx,x,y,1.8,lo);
  ctx.restore();
 }
 line(ctx,'M-2 -56 L0 -24 4 -56Z',lo,3,lo);
 line(ctx,'M-14 17 L-6 -13 Q0 -21 6 -13 L14 17Z',mid,1,hi);
 line(ctx,'M-15 20 Q0 14 15 20 L0 33Z',lo,3,ground);
 line(ctx,'M-17 54 Q0 68 17 54',lo,4);
 ctx.restore();
}
function icon(ctx,id){
 if(id===0)return tiger(ctx);
 if(id===1){
  const cloud='M-89 18 C-54 -9 -51 46 -16 27 C-6 22 -10 7 -20 10 C-26 21 -38 9 -33 -3 Q-32 -12 -20 -14 C-17 -33 17 -33 20 -14 Q32 -12 33 -3 C38 9 26 21 20 10 C10 7 6 22 16 27 C51 46 54 -9 89 18';
  line(ctx,cloud,'#1a1a1a',22);line(ctx,cloud,'#adadad',15);line(ctx,cloud,'#f8f8f8',6);
  return;
 }
 for(let i=0;i<2;i++){
  ctx.save();ctx.rotate(pi*i-.41);
  line(ctx,'M-54 13 C-104 -50 -36 -95 20 -79 Q63 -71 68 -33 C27 -24 -35 -38 -44 9 L-35 31 L-52 21 L-65 35Z','#282828',4,'#bcbcbc');
  line(ctx,'M22 -76 Q-4 -61 20 -34 M67 -44 L54 -43', '#444444',4);
  disc(ctx,34,-57,9,'#eeeeee');disc(ctx,34,-57,5,'#323232');
  for(let a=0;a<6;a++){
   ctx.save();ctx.rotate(-.04-a*.25);
   for(let t=-1;t<=1;t++)line(ctx,'M4 '+(-59+t*11-5)+' q-12 5 0 10','#616161',2.7);
   ctx.restore();
  }
  line(ctx,'M-63 -41 Q-63 -73 -24 -80','#e8e8e8',2.8);
  ctx.restore();
 }
 disc(ctx,0,0,15,'#787878');disc(ctx,0,0,11,'#dfdfdf');
}
// Stamp from a three-scale blurred die. The low frequencies move actual
// vertices. The fine tool edges affect the tangent normal and roughness.
function strike(T,group,id,metal){
 const n=256,die=canvas(n),albedo=canvas(n),rough=canvas(n),blur=canvas(n);
 die.fillStyle='#545454';die.fillRect(0,0,n,n);die.translate(n/2,n/2);die.scale(1.19,1.19);icon(die,id);
 const masks=[.9,2.3,5.2].map(radius=>{
  blur.filter='blur('+radius+'px)';blur.drawImage(die.canvas,0,0);
  return blur.getImageData(0,0,n,n).data;
 });
 const base=albedo.createImageData(n,n),r=rough.createImageData(n,n),height=new Float32Array(n*n),macro=new Float32Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,I=4*k,fine=masks[0][I],mid=masks[1][I],low=masks[2][I];
  const sand=noise(i,j)-.5,scuff=noise(i>>2,j>>2)-.5,cut=fine-low;
  const brown=(255-low)/255,shade=118+.33*mid+.56*cut+36*sand+16*scuff;
  const g=181-77*mid/255+48*sand;
  base.data.set([shade+5,shade-2-6*brown,shade-5-10*brown,255],I);
  r.data.set([g,g,g,255],I);
  height[k]=.65*fine+.34*mid-.75*low+4*sand;
  macro[k]=.002616+.000384*Math.min(1,Math.max(0,(low-35)/166));
 }
 albedo.putImageData(base,0,0);rough.putImageData(r,0,0);
 const silver=new T.MeshStandardMaterial({name:'chased_silver_'+['tiger','cloud','koi'][id],map:texture(T,albedo,true),
  normalMap:normal(T,height,n,n,.031),roughnessMap:texture(T,rough),normalScale:new T.Vector2(.95,.95),
  roughness:.9,metalness:.76,envMapIntensity:.56});
 // Remove obsolete enamel/square/three dots entirely, including ray targets.
 const body=group.getObjectByName('milled_chip_bevels');
 for(const item of [...group.children])if(item!==body){group.remove(item);item.geometry.dispose();}
 const edge=metal.clone();edge.color.setHex(0xaaa69e);edge.metalness=.82;edge.roughness=.53;
 body.material=edge;
 const bezel=lathe(T,[[4.12,2.20],[4.58,2.02],[4.86,2.24],[4.85,2.53],[4.76,2.72],[4.58,2.82],[4.36,2.79],[4.23,2.72],[4.11,2.63],[4.04,2.4],[4.12,2.20]]);
 mesh(T,group,bezel,edge,[0,0,0],'silver_burnished_bezel');
 const geom=new T.RingGeometry(.000001,.00416,48,11);geom.rotateX(-pi/2);
 const pos=geom.attributes.position,uv=geom.attributes.uv;
 for(let i=0;i<pos.count;i++){
  const u=.5+pos.getX(i)/.00832,v=.5-pos.getZ(i)/.00832;
  const ix=Math.max(0,Math.min(n-1,Math.floor(u*n))),iy=Math.max(0,Math.min(n-1,Math.floor((1-v)*n)));
  const key=Math.min(1,Math.max(0,(1-Math.hypot(u-.5,v-.5)*2)*14));
  pos.setY(i,.002605+key*(macro[ix+iy*n]-.002605));
  if(i<49){pos.setX(i,0);pos.setZ(i,0);}
  uv.setXY(i,u,v);
 }
 geom.computeVertexNormals();mesh(T,group,geom,silver,[0,0,0],'die_'+['tiger','cloud','double_fish'][id]);
}
function enamelKey(T,key,metal){
 const pin=metal.clone();pin.color.setHex(0xb08144);pin.metalness=.82;pin.roughness=.43;
 for(const o of key.children)o.material=pin;
 // The blade and three teeth meet on their narrow edges. Their outer
 // silhouette still fits the same bore and the tip remains at local 9.5 mm.
 const blade=key.children[1];
 blade.position.x=.0047;
 for(const part of key.children.slice(1)){
  const isBlade=part===blade;
  if(!isBlade)part.position.z=-.0021;
  const box=new T.BoxGeometry(isBlade?.0096:.001,.0014,isBlade?.0018:.0024);
  const bevel=root.EP01PropConstruction.bevelBox(T,box,.00009);
  root.EP01PropConstruction.reuvBox(bevel,.0083,.0083);
  part.geometry.dispose();part.geometry=bevel;box.dispose();
 }
 const face=canvas(256);face.translate(128,128);disc(face,0,0,128,'#254f56');
 for(let i=0;i<8;i++){
  face.save();face.rotate(i*pi/4);
  line(face,'M-50 -106 Q0 -70 50 -106 Q0 -120 -50 -106Z','#deb867',4,'#386b79');
  disc(face,0,-102,5,'#ffca72');face.restore();
 }
 face.rotate(-pi/2);face.scale(1.13,1.13);tiger(face,true);
 const glaze=new T.MeshPhysicalMaterial({map:texture(T,face,true),roughness:.4,clearcoat:.53,clearcoatRoughness:.31,metalness:.12});
 // Two faces surround the original hand target, no change to teeth, axis
 // or orientation. Key turns about its measured grip into the same aperture.
 for(let side of [-1,1]){
  const cameo=new T.CircleGeometry(.00289,64);cameo.rotateX(-side*pi/2);
  mesh(T,key,cameo,glaze,[-.004,.001+side*.00046,0],'enameled_tiger_key_face');
 }
 const cheek=lathe(T,[[2.76,-.47],[2.97,-.58],[3.16,-.56],[3.22,0],[3.16,.56],[2.97,.58],[2.76,.47],[2.76,-.47]]);
 mesh(T,key,cheek,pin,[-.004,.001,0],'key_inner_filleted_setting');
 const bezel=key.children[0].geometry,base=bezel.attributes.position;
 for(let i=0;i<base.count;i++){
  const x=base.getX(i),z=base.getZ(i),theta=Math.atan2(x,z);
  const scale=1+.078*Math.sin(3*theta+.45)*Math.cos(3*theta+.45)+.062*Math.cos(6*theta);
  base.setX(i,x*scale);base.setZ(i,z*scale);
 }
 bezel.computeVertexNormals();
 const stones=new T.MeshPhysicalMaterial({color:0x006b78,roughness:.37,clearcoat:.4,metalness:.22});
 for(let j=0;j<16;j++){
  const a=j*pi/8,stone=new T.OctahedronGeometry(.00046,1);stone.scale(1,.50,1); // Keep the cabochons inside the spring well's real thickness.
  for(const s of [-1,1])mesh(T,key,stone,j%2?pin:stones,[-.004+Math.cos(a)*.00347,.001+s*.00045,Math.sin(a)*.00347],'turquoise_cabochon');
 }
 for(let j=0;j<3;j++){
  const o=mesh(T,key,new T.CylinderGeometry(.00110,.00110,.00035,20),pin,[.001+j*.00077,.001,0],'key_grip_knurl');
  o.rotation.z=pi/2;o.scale.x=.62; // Flatten only the thickness axis; retain the raised lateral collars.
 }
}
// An automatic cover travels on each of the six existing stops.
// This is a visual linkage: use *the same* hatch travel supplied by both
// modes, including partial starts, scrubbing backwards, replay and reset.
function palmBank(T,view,pad,metal,sheet){
 const lacquer=new T.MeshPhysicalMaterial({name:'palm_lacquer',color:0x8d281f,metalness:.08,roughness:.44,clearcoat:.44,clearcoatRoughness:.29});
 const brass=metal.clone();brass.color.setHex(0xe9bd7a);brass.roughness=.5;brass.metalness=.79;
 const shutters=[],glyph=canvas(192);glyph.translate(96,96);
 disc(glyph,0,0,96,'#323436');
 line(glyph,'M-39 -8 V-50 Q-30 -65 -22 -49 V-17 V-67 Q-14 -83 -6 -67 V-17 V-72 Q4 -87 12 -72 V-17 V-59 Q20 -72 29 -59 V-4 L43 -18 Q64 -34 62 -10 L32 42 L24 57 L-20 57 Q-41 24 -39 -8Z','#cba781',4,'#b6aa8c');
 const contact=new T.MeshStandardMaterial({map:texture(T,glyph,true),metalness:.33,roughness:.53});
 // Each cap rides two narrow guide rails outside the sensing surface.
 const rail=new T.BoxGeometry(.015,.00075,.00031);
 const stamp=new T.CircleGeometry(.00174,32);stamp.rotateX(-pi/2);
 const rim=lathe(T,[[2.7,2.3],[4,2.30],[4,2.51],[3.9,2.56],[2.7,2.56],[2.7,2.3]],36);
 const cap=lathe(T,[[0,3.02],[3.29,3.02],[3.35,3.08],[3.32,3.24],[3.2,3.30],[0,3.30]],36);
 const bead=new T.TorusGeometry(.0028,.000094,6,36);bead.rotateX(pi/2);
 for(const ring of view.palmRings){
  const {x,z}=ring.position;
  mesh(T,pad,rim,lacquer,[x,0,z],'sensor_lacquer_collar');
  for(const side of [-1,1])mesh(T,pad,rail,brass,[x+.004,.00267,z+side*.00312],'shutter_brass_guide');
  mesh(T,pad,stamp,contact,[x,.00259,z],'inlaid_palm');
  const capMesh=mesh(T,pad,cap,lacquer,[x,0,z],'palm_sliding_shield');
  mesh(T,capMesh,bead,brass,[0,.00332,0],'shutter_gilded_thread');
  shutters.push({capMesh,x,z});
 }
 const hatch=pad.getObjectByName('keySlidingHatch'),render=view.render;
 view.render=function(q,...args){
  const result=render.call(this,q,...args);sheet(q);
  const travel=Math.max(0,Math.min(1,hatch.position.x/.03));
  for(const {capMesh,x} of shutters)capMesh.position.x=x+.008*travel;
  return result;
 };
 return shutters.length;
}
function spindle(T,view,linen,end){
 const shaft=view.roll.getObjectByName('turned_wooden_shaft_real_end_grain');
 // Leave exposed walnut shoulders at both ends. The wound sleeve follows
 // the single rolling parent and stays below the 3 mm ferrule radius.
 const wood=shaft.material[0].clone();wood.color.setHex(0xba8365);wood.roughness=.83;
 shaft.material=[wood,end,end];
 const m=linen.clone();m.color.setHex(0x769160);m.roughness=.98;
 const profile=[[2.78,-15.5]];
 for(let i=0;i<83;i++){
  const z=-15.5+31*i/83,rad=2.927+.039*noise(i,12);
  profile.push([2.806,z],[rad,z+.133],[rad-.01,z+.23],[2.84,z+.34]);
 }
 profile.push([2.78,15.5]);
 const wrap=lathe(T,profile,24),uv=wrap.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.73,uv.getY(i)*1.24);
 mesh(T,view.roll,wrap,m,[0,0,0],'spindle_olive_flax').rotation.x=pi/2;
 // Expose a narrow thread running along the roll, replacing the buried
 // alignment stripe. Its highest corners stay inside the 6 mm envelope.
 const mark=view.roll.getObjectByName('shaft_longitudinal_witness_mark');
 mark.geometry.dispose();mark.geometry=new T.BoxGeometry(.00032,.00011,.0306);
 mark.position.y=.002934;mark.material=linen;
}
function buckle(T,stage,metal){
 const face=stage.getObjectByName('BuckleSatinFace');
 if(!face)return;
 const m=metal.clone();m.color.setHex(0xbcbab1);m.roughness=.55;
 const dark=m.clone();dark.color.setHex(0x3d3c39);
 // Stamped notches wrap the existing central finger pad. Rivets and
 // steel sleeve stay attached to the same rotating half of the clasp.
 const sh=new T.Shape();
 [[-5,-8],[-1,-8],[1,-6],[5,-6],[5,-3.8],[2,-2.6],[2,2.6],[5,3.8],[5,6],[1,6],[-1,8],[-5,8]].forEach(([x,y],i)=>sh[i?'lineTo':'moveTo'](x*.001,y*.001));
 sh.closePath();
 const g=new T.ExtrudeGeometry(sh,{depth:.00010,bevelSegments:2,bevelThickness:.00005,bevelSize:.00005});
 g.rotateX(-pi/2);const uv=g.attributes.uv,p=g.attributes.position;
 for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/.009,p.getZ(i)/.009);
 face.material=dark;
 mesh(T,face,g,m,[0,.00063,0],'buckle_stamp');
 for(const o of face.children)if(o.name==='buckle_flush_swaged_rivet'){o.position.y=.000805;o.material=dark;}
}
// 01-07 · One sheet retains its thickness when Cheng Xi rolls two grooves.
// The displaced cross-section returns displaced volume into adjacent lips.
function starterSheet(T,view,D,metal){
 const anchor=[-3.843,.34],base=D.floorHeight(anchor);
 const foil=metal.clone();foil.color.setHex(0xc3c9c6);foil.metalness=.76;foil.roughness=.55;
 // The free edge projects beyond the cloth to meet Aye's planted foot.
 const g=new T.BoxGeometry(.010,.00035,.0255,8,1,104);
 g.translate(0,0,-.00625);
 const p=g.attributes.position;
 const initial=p.array.slice(),uv=g.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/.0083,p.getZ(i)/.0083);
 const sheet=mesh(T,view.stage,g,foil,[anchor[0],base+.000175,anchor[1]],'chengxi_rolled_aluminium_starter');
 let last=-1;
 return q=>{
  const f=q.live?(q.live.reshapeDepth??Number(!!q.live.formed)):Math.max(0,Math.min(1,(q.t-74)/4));
  if(f!==last){
   for(let i=0;i<p.count;i++){
    const u=(Math.abs(p.getZ(i)+.0075)-.0085)/.00054;
    const slope=-Math.exp(-u*u)+.5*Math.exp(-((u-1.35)**2))+.5*Math.exp(-((u+1.35)**2));
    p.setY(i,initial[3*i+1]+f*.00015*slope);
   }
   p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();last=f;
  }
  // The live operation precedes the flap. In the director take the loose
  // ramp is already under Cheng Xi. It is folded above the plate at 88s.
  const laid=!q.live&&view.clothRamp.visible&&q.t<88;
  sheet.rotation.z=laid?view.clothRamp.rotation.z:0;
  sheet.position.y=base+.000175+(laid?.003-.018*Math.tan(.055)+.00050/Math.cos(.055):.00013*f);
 };
}
// Domestic sweet tin, distinct from the six functional switches. The lid
// bears the same chasing process as the badges, with no spurious sensors.
function lacquerTin(T,world,linen){
 const wall=world.root.getObjectByName('openRedTinWall'),lid=world.root.getObjectByName('redTinEngravedLid');
 if(!wall||!lid)return;
 const x=wall.position.x,z=wall.position.z,group=wall.parent;
 const sweet=group.children.filter(o=>o.name==='foldedTinContents');
 const m=new T.MeshPhysicalMaterial({name:'cinnabar_lacquer_coat',color:0x882b21,roughness:.38,metalness:.05,clearcoat:.62,clearcoatRoughness:.28,envMapIntensity:.63});
 const previous=wall.material;
 // Shift base, floor, wall and rim together onto the 6 mm carpet.
 for(const o of group.children){
  if(o.material===previous)o.material=m;
  if(o.isMesh&&Math.abs(o.position.x-x)<1e-6&&Math.abs(o.position.z-z)<1e-6&&o.position.y<.104)o.position.y+=.005;
 }
 // Lid underside touches the floor and far rolled rim.
 const a=Math.asin(.100/.398);lid.rotation.z=-a;
 lid.position.y=.006+.202*Math.sin(a)+.01*Math.cos(a);
 for(const child of lid.children)if(child.material===previous)child.material=m;
 const art=canvas(512,96);
 for(let k=0;k<4;k++){
  art.save();art.translate(64+128*k,48);
  for(let s of [-1,1]){
   art.save();art.scale(s,1);
   line(art,'M0 24 Q8 9 34 -9 M13 9 Q16 -8 28 -19 M6 16 Q10 0 5 -16','#edc9a2',2);
   for(const [x1,y1,r] of [[34,-9,.83],[26,-17,.5],[9,-18,-.24],[32,6,1.28],[20,14,1.21]]){
    art.save();art.translate(x1,y1);art.rotate(r);
    line(art,'M0 1 Q-8 -7 0 -15 Q8 -7 0 1Z',null,0,'#eac7a0');art.restore();
   }
   art.restore();
  }
  art.restore();
 }
 const print=texture(T,art,true);print.wrapS=T.RepeatWrapping;print.repeat.x=4;
 const ink=new T.MeshStandardMaterial({map:print,alphaTest:.35,metalness:.28,roughness:.56});
 const ornament=mesh(T,wall,new T.CylinderGeometry(.20999,.2093,.054,96,1,true),ink,[0,.050,0],'lacquer_gilt_leaf_transfers');
 ornament.userData.nonSolidDecal=true;ornament.castShadow=false;
 if(!sweet.length)return;
 // Original wrappers were intersecting and suspended. Seat two layers of
 // folded rice paper on the tin floor with a small gusset between pieces.
 const paper=linen.clone();paper.color.setHex(0xfffbef);paper.normalScale.set(.14,.14);
 const shape=sweet[0].geometry;
 for(const o of sweet)o.removeFromParent();
 const uv=shape.attributes.uv,p=shape.attributes.position;
 for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/.052+p.getY(i)/.052,p.getZ(i)/.052);
 for(let layer=0;layer<2;layer++)for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++){
  if(Math.hypot(Math.abs(i)*.084+.041,Math.abs(j)*.051+.025)>.191||layer&&noise(i+8,j)<.2)continue;
  const sweet=mesh(T,group,shape,paper,[x+i*.084,.0355+layer*.019,z+j*.051],'foldedTinContents');
  sweet.rotation.y=(noise(i+17,j+layer)-.5)*.058;
 }
}
// Interpolate the receiver's measured light visibility in the same UVs.
// Area lighting must not read a missing vertex attribute on the insert.
function transferVisibility(T,source,receiver){
 const vis=source.attributes.ep01LightVis;
 if(!vis)return;
 const uv=source.attributes.uv,n=source.attributes.normal,data=receiver.attributes.uv;
 const out=new Float32Array(data.count*3);
 for(let i=0;i<data.count;i++){
  const u=data.getX(i),v=data.getY(i);
  for(let k=0;k<vis.count;k++)if(n.getY(k)>.99){
   const wt=(uv.getX(k)>.5?u:1-u)*(uv.getY(k)>.5?v:1-v);
   for(let c=0;c<3;c++)out[3*i+c]+=wt*vis.array[k*3+c];
  }
 }
 receiver.setAttribute('ep01LightVis',new T.BufferAttribute(out,3));
}
function apply(T,world,view,D,metal,linen,end){
 const stage=view.stage,pad=stage.getObjectByName('A16_036x024');
 const main=world.hooks.greenMat,top=main.material[2],board=pad.getObjectByName('rubber_pad_with_recesses'),lip=pad.getObjectByName('worn_2mm_tapered_rubber_lip');
 // Continue the same numbered pieces over the actuator housing. The mesh
 // is still bored through for all three coins and the central spring hatch.
 if(top){
  for(const o of [board,lip]){
   const {uv,position:p}=o.geometry.attributes,{width:w,depth:d}=main.geometry.parameters;
   for(let i=0;i<uv.count;i++)uv.setXY(i,.5+p.getX(i)/w,.5-p.getZ(i)/d);
   uv.needsUpdate=true;
   transferVisibility(T,main.geometry,o.geometry);
  }
  board.material[0]=top;lip.material=top;
  cornerKnots(T,main,linen);
 }
 for(let i=0;i<3;i++)strike(T,view.chipGroups[i],i,metal);
 enamelKey(T,view.key,metal);
 spindle(T,view,linen,end);
 buckle(T,stage,metal);
 lacquerTin(T,world,linen);
 const shutters=palmBank(T,view,pad,metal,starterSheet(T,view,D,metal));
 return {shutters,dieFaces:3,cordLoops:4,spindleTurns:83};
}
root.EP01PropFinishes={weave,apply};
})(globalThis);
