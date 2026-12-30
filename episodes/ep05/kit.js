// All dimensions in metres. Local tackle: a gear lies in XY, its axle is Z.
const TAU = Math.PI*2, PI05=Math.PI, V=(...a)=>new THREE.Vector3(...a);
const clamp05=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
let seed05=52205;
function rand05(){seed05=(Math.imul(seed05,1664525)+1013904223)>>>0;return seed05/4294967296}
const palette05={},geometry05=new Map();
function mat(n){return palette05[n] || palette05.stone}
function geo05(k,f){if(!geometry05.has(k))geometry05.set(k,f());return geometry05.get(k)}
function put05(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
function m05(g,geo,n,x,y,z){return put05(g,new THREE.Mesh(geo,typeof n=='string'?mat(n):n),x,y,z)}
function block(g,n,x,y,z,a,b,c,r=0){let o=m05(g,geo05('box',()=>new THREE.BoxGeometry()),n,x,y,z);o.scale.set(a,b,c);o.rotation.y=r;return o}
function cyl05(g,n,x,y,z,r,h,side='',s=16,top=1){
 let o=m05(g,geo05('cy'+s+'_'+top,()=>new THREE.CylinderGeometry(top,1,1,s)),n,x,y,z);
 o.scale.set(r,h,r);if(side==='x')o.rotation.z=Math.PI/2;if(side==='z')o.rotation.x=Math.PI/2;return o
}
function beam05(g,n,a,b,r,rect=0){
 let v=b.clone().sub(a),p=a.clone().lerp(b,.5);
 let o=rect?block(g,n,...p.toArray(),r,v.length(),rect):cyl05(g,n,...p.toArray(),r,v.length(),'',8);
 o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
}
function tor05(g,n,x,y,z,r,t,s=48,j=6){return m05(g,geo05(['tor',r,t,s,j].join('|'),()=>new THREE.TorusGeometry(r,t,j,s)),n,x,y,z)}
function gear(r,count=28){
 const g=new THREE.Group(),d=r*.15;
 const a=geo05('tooth'+count,()=>{
   const sh=new THREE.Shape();
   for(let i=0;i<count;i++)for(let [q,rad] of [[0,.9],[.15,.9],[.23,1],[.64,1],[.72,.9]]){
     let u=(i+q)*TAU/count;sh[i===0&&q===0?'moveTo':'lineTo'](Math.cos(u)*rad,Math.sin(u)*rad);
   }
   sh.closePath();let hole=new THREE.Path();hole.absarc(0,0,.765,0,TAU,true);sh.holes.push(hole);
   return new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false,curveSegments:24}).translate(0,0,-.5)
 });
 m05(g,a,'iron',0,0,0).scale.set(r,r,d);
 for(let s of [-1,1]){tor05(g,'brass',0,0,s*d*.48,r*.842,r*.021,48);tor05(g,'copper',0,0,s*d*.46,r*.766,r*.028,48)}
 for(let i=0;i<8;i++){let u=i*TAU/8,dx=Math.cos(u),dy=Math.sin(u);block(g,'iron',dx*.47*r,dy*.47*r,0,r*.65,r*.097,d*.76).rotation.z=u;
 block(g,'brass',dx*.47*r,dy*.47*r,0,r*.65,r*.022,d*.86).rotation.z=u;
 cyl05(g,'gold',dx*.805*r,dy*.805*r,0,r*.019,d*1.2,'z',6)}
 cyl05(g,'copper',0,0,0,r*.218,d*1.55,'z',24);cyl05(g,'brass',0,0,0,r*.169,d*1.67,'z',24);cyl05(g,'iron',0,0,0,r*.114,d*2,'z');return g
}
function initMat05(){
 const T=THREE,src=window.SURFACE05||{},ld=new T.TextureLoader();
 function photo(n,clr){let t=ld.load(src[n]||'../ep07/v38/textures/v45/'+n+'.webp',()=>window.invalidate05?.());
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(clr)t.colorSpace=T.SRGBColorSpace;return t}
 let white=photo('white_plaster_rough_01_color',1),grain=photo('white_plaster_rough_01_relief'),pave=photo('cobblestone_pavement_color',1),pgr=photo('cobblestone_pavement_relief');
 const canvas=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
 function field(kind){
 let c=canvas(512,512),ctx=c.getContext('2d'),rc=canvas(512,512),rx=rc.getContext('2d');
 let noise=Float32Array.from({length:65536},()=>rand05());
 function sample(x,y,n){x*=n;y*=n;let i=x|0,j=y|0,u=x-i,v=y-j;let k=a=>noise[(a%n)*256+i%n]*(1-u)+noise[(a%n)*256+(i+1)%n]*u;return k(j)*(1-v)+k(j+1)*v}
 let al=ctx.createImageData(512,512),rl=rx.createImageData(512,512);
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
   let u=i/512,v=j/512,k=4*(j*512+i),a=sample(u,v,8)*.42+sample(u,v,16)*.2+sample(u,v,64)*.21+sample(u,v,128)*.1+rand05()*.07;
   let verd=clamp05((a-.617)*8),base=160+95*a+rand05()*27,ht=a;
   // Patina accumulates in long streaks. Leave clean bronze between them.
   const drip=sample(u,.25*Math.sin(TAU*v)+.5,64)*.29+sample(u,v,8)*.39+sample(u,v,32)*.32;
   verd=clamp05((.42*drip+.58*a-.575)*6.2);
   let rolled=base-17+28*(sample(u,v,4)-.5)+13*(sample(u,0,128)-.5);
   let rgb=[rolled-verd*137,rolled-verd*41,rolled-verd*24];
   if(kind==='metal'){
     const brush=sample(u*.04+.14,v,256),scuff=Math.pow(Math.abs(brush-.5)*2,4);
     const oxide=clamp05((drip+.6*a-.936)*4.6);
     rgb=[rolled*(1-.65*oxide)-verd*57,rolled*(1-.17*oxide)-verd*17,rolled*(1-.08*oxide)+verd*8];
     for(let k=0;k<3;k++)rgb[k]+=10*scuff-9*oxide;
     ht=.39*a+.24*drip+.19*verd+.14*brush+.04*scuff
   }
   if(kind==='wood'){
     let t=v*12,board=Math.floor(t),line=t-board;
     let warped=sample(u,v,4)*.68+a*.34+.14*Math.sin(TAU*v*5);
     let grain=Math.sin((v*67+warped)*TAU)*7+Math.sin((v*145+warped*2)*TAU)*4;
     let seam=clamp05(Math.min(line,1-line)*39),value=(base-20+grain+26*(noise[board]-.5))*(.44+.56*seam);
     rgb=[value,value*.954,value*.888];ht=.42*a+grain*.005+.32*seam
   }
   if(kind==='block'||kind==='roof'){
      let rows=kind==='roof'?15:8,cols=kind==='roof'?16:4,iy=Math.floor(v*rows),ux=u*cols+.5*(iy%2),ix=Math.floor(ux),dx=ux-ix,dy=v*rows-iy;
      let seam=clamp05(Math.min(Math.min(1-dx,dx)*rows/cols,Math.min(dy,1-dy))*34+(a-.5)*2);
      let t=kind==='roof'?(.78+.2*Math.sin(dx*TAU)+.14*dy):(.93+.12*noise[iy*16+ix%cols]);
      let water=clamp05((drip-.51)*3)*Math.pow(1-dy,2),chip=clamp05((a-.53)*7)*(1-seam);
      let b=t*(base-8)*(.61+.39*seam)*(1-.21*water-.2*chip);
      rgb=[b,b*(.986+.012*water),b*(.951+.029*water)];ht=.34*a+.39*seam+(t-.97)-chip*.2;
   }
   al.data[k]=rgb[0];al.data[k+1]=rgb[1];al.data[k+2]=rgb[2];al.data[k+3]=255;
   rl.data[k]=255*ht;rl.data[k+1]=kind==='metal'?101+114*drip+verd*105+28*sample(u,v,64):185+76*a;rl.data[k+3]=255
 }
 ctx.putImageData(al,0,0);rx.putImageData(rl,0,0);
 if(kind==='metal')for(let i=0;i<1500;i++){let x=rand05()*512,y=rand05()*512;ctx.strokeStyle=rand05()<.5?'#4c280f45':'#fcf9d966';ctx.lineWidth=.5+rand05();ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand05()*23-6,y+rand05()*7-3.5);ctx.stroke()}
 let pair=[new T.CanvasTexture(c),new T.CanvasTexture(rc)];pair[0].colorSpace=T.SRGBColorSpace;
 pair.forEach(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4});return pair
 }
 const metal=field('metal'),masonry=field('block'),roof=field('roof'),wood=field('wood');
 function material(id,color,me,ro,tex,scale,bump,extra={}){
  const m=new T.MeshStandardMaterial({color,metalness:me,roughness:ro,...(tex?{map:tex[0],bumpMap:tex[1],bumpScale:bump,roughnessMap:tex[1]}:{}),...extra});
  m.name='TG/'+id;m.userData.metres=scale;palette05[id]=m;
 }
 material('stone',0xedd5b1,.02,1,masonry,5,.11);
 material('light',0xffefd8,.01,1,[white,grain],2.7,.045);
 material('dark',0x74604f,.05,1,masonry,4.5,.13);
 material('tile',0xf2d9b7,.04,.94,[pave,pgr],3.4,.083);
 material('roof',0xb06142,.04,.93,roof,5,.09);
 material('wood',0xb5713c,.01,.87,wood,2.5,.048);
 material('iron',0x555259,.81,.56,metal,1.8,.019);
 material('brass',0xe1ae6b,.86,.435,metal,1.35,.013);
 material('gold',0xffcc88,.78,.37,metal,.75,.009);
 material('copper',0xc37c51,.83,.49,metal,1.7,.022);
 material('paint',0x305255,.33,.68,metal,1.2,.022);
 material('black',0x211d1b,.35,.84,null,0,0);
 material('glass',0x94c1c8,.34,.23,null,0,0,{transparent:true,opacity:.38,depthWrite:false,emissive:0xffcf81,emissiveIntensity:.23,side:T.DoubleSide});
 material('hot',0xffc66f,0,.4,null,0,0,{emissive:0xff901d,emissiveIntensity:3.1});
 material('line',0xf6bf55,.3,.51);
 material('chalk',0xfffcdd,.12,.82);
 material('red',0xab3420,.25,.7);
}
// Static batches preserve vertex normals, UV and material seams. Use metre UVs on scenery only.
function finishStatic(root) {
 const T=THREE, groups=new Map(),other=[];
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert();
 root.traverse(o=>{
  if(o===root)return;
  if(o.isLight||o.isSprite){other.push(o);return}
  if(!o.isMesh)return;
  if(o.isInstancedMesh||Array.isArray(o.material)){other.push(o);return}
  let key=o.material;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(o)
 });
 other.forEach(o=>root.attach(o));root.clear();other.forEach(o=>root.add(o));
 for(let [material,ls] of groups){
  let v=0,n=0;for(const {geometry:g} of ls){v+=g.attributes.position.count;n+=g.index?.count||g.attributes.position.count}
  let pos=new Float32Array(v*3),nor=new Float32Array(v*3),uv=new Float32Array(2*v),idx=new (v>65534?Uint32Array:Uint16Array)(n),rgb=new Float32Array(v*3);
  let vi=0,ii=0,pt=V(),no=V(),matrix=new T.Matrix4(),nm=new T.Matrix3();
  let size=material.userData?.metres||0,mod=!!size||ls.some(o=>o.geometry.attributes.color);
  for(const o of ls){
   let g=o.geometry;if(!g.attributes.normal)g.computeVertexNormals();
   let a=g.attributes,p=a.position,len=p.count,mul=size?.88+rand05()*.2:1;
   matrix.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(matrix);
   const id=material.name,stone=id==='TG/stone'||id==='TG/light'||id==='TG/dark',
    axial=g.type==='CylinderGeometry'&&a.uv&&size&&g.parameters.radialSegments>=8;
   const circumference=axial?TAU*.5*(g.parameters.radiusTop+g.parameters.radiusBottom)*V().setFromMatrixColumn(matrix,0).length():0;
   const high=axial?g.parameters.height*V().setFromMatrixColumn(matrix,1).length():0;
   // Anchor UVs to an individual piece. Moving teeth and rollers keep their patina.
   const phase=Math.abs(matrix.elements[12]*.1421+matrix.elements[14]*.1741+matrix.elements[13]*.1177)%1;
   for(let j=0;j<len;j++){
    pt.fromBufferAttribute(p,j).applyMatrix4(matrix);no.fromBufferAttribute(a.normal,j).applyMatrix3(nm).normalize();
    let k=(vi+j)*3;pt.toArray(pos,k);no.toArray(nor,k);
    let u=0,w=0;
    if(size){
      const ax=Math.abs(no.x),ay=Math.abs(no.y),az=Math.abs(no.z);
      u=(ax>=az&&ax>ay?pt.z:pt.x)/size;w=(ay>ax&&ay>=az?pt.z:pt.y)/size;
      if(axial&&Math.abs(a.normal.getY(j))<.995){
       u=a.uv.getX(j)*Math.max(1,Math.round(circumference/size))+phase;w=a.uv.getY(j)*high/size
      }else if(stone){u+=Math.floor(phase*4)*.25;w+=Math.floor(phase*4)*.25}
      else if(material.metalness>.4){u+=phase;w+=phase*.43}
    }else if(a.uv){u=a.uv.getX(j);w=a.uv.getY(j)}
    uv[(vi+j)*2]=u;uv[(vi+j)*2+1]=w;
    let shade=mul*(size&&no.y<-.15?.76:1);
    if(stone)shade*=1-.3*clamp05((1.6-pt.y)*.56);
    if(material.metalness>.4)shade*=.88+.17*clamp05(no.y+.45);
    for(let l=0;l<3;l++)rgb[k+l]=shade*(a.color?a.color.array[j*a.color.itemSize+l]:1)
   }
   let count=g.index?.count||len;
   for(let j=0;j<count;j++)idx[ii++]=vi+(g.index?g.index.array[j]:j);
   if(matrix.determinant()<0)for(let j=ii-count;j<ii;j+=3){let temp=idx[j];idx[j]=idx[j+2];idx[j+2]=temp}
   vi+=len
  }
  let geo=new T.BufferGeometry();
  for(let [k,b,s] of [['position',pos,3],['normal',nor,3],['uv',uv,2]])geo.setAttribute(k,new T.BufferAttribute(b,s));
  let m=material;
  if(mod){geo.setAttribute('color',new T.BufferAttribute(rgb,3));m=material.clone();m.vertexColors=true}
  geo.setIndex(new T.BufferAttribute(idx,1));geo.computeBoundingSphere();
  let obj=new T.Mesh(geo,m);obj.castShadow=!m.transparent;obj.receiveShadow=true;root.add(obj)
 }
 return root
}
