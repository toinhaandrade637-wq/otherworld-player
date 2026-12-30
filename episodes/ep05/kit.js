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
 if(r>2.35)for(const side of [-1,1]){
   const disk=put05(g,new THREE.Group(),0,0,side*d*.49);
   for(const f of [.227,.737,.879])tor05(disk,'flange',0,0,0,r*f,r*.009,48,5);
   for(let k=0;k<8;k++){
    let spoke=put05(disk,new THREE.Group());spoke.rotation.z=k*TAU/8;
    for(let e of [-1,1]){
     block(spoke,'gunmetal',r*.489,r*.042*e,-side*d*.093,r*.546,r*.014,.24*d);
     block(spoke,'antique',r*.687,r*.078*e,-side*d*.11,r*.204,r*.016,.19*d).rotation.z=e*.408;
     cyl05(spoke,'flange',r*.802,e*r*.042,side*d*.02,r*.011,d*.174,'z',6);
    }
    block(spoke,'iron',r*.73,0,-side*d*.1,.079*r,.115*r,.27*d);
    for(let k of [.327,.58,.73])cyl05(spoke,'gold',k*r,0,side*d*.01,.012*r,.18*d,'z',8);
    cyl05(spoke,'antique',.198*r,0,side*d*.29,.013*r,.147*d,'z',6);
   }
 }
 cyl05(g,'copper',0,0,0,r*.218,d*1.55,'z',24);cyl05(g,'brass',0,0,0,r*.169,d*1.67,'z',24);cyl05(g,'iron',0,0,0,r*.114,d*2,'z');return g
}
function initMat05(){
 const T=THREE,src=window.SURFACE05||{},ld=new T.TextureLoader();
 function photo(n,clr){let t=ld.load(src[n]||(n.startsWith('white_')||n.startsWith('cobble')?'../ep07/v38/textures/v45/':'surfaces/')+n+'.webp',()=>window.invalidate05?.());
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(clr)t.colorSpace=T.SRGBColorSpace;return t}
 let white=photo('white_plaster_rough_01_color',1),grain=photo('white_plaster_rough_01_relief'),pave=photo('cobblestone_pavement_color',1),pgr=photo('cobblestone_pavement_relief');
 // Prefabricated tile sets keep boot independent of procedural sampling.
 const pair=n=>[photo(n,1),photo(n+'H'),photo(n+'N')];
 const steel=pair('ferrous'),metal=pair('roller'),masonry=pair('mason'),roof=pair('slate'),wood=pair('sawn'),road=pair('causeway');
 seed05=1025459029;
 function material(id,color,me,ro,tex,scale,bump,extra={}){
  if(tex===metal&&['iron','gunmetal','paint','flange'].includes(id))tex=steel;
  const m=new T.MeshStandardMaterial({color,metalness:me,roughness:ro,...(tex?{map:tex[0],bumpMap:tex[1],bumpScale:bump,roughnessMap:tex[1]}:{}),...extra});
  if(me>.4&&(tex===metal||tex===steel))m.metalnessMap=tex[1];
  if(tex?.[2]){
   m.normalMap=tex[2];const n=me>.4?.52:id==='wood'||id==='oilwood'?.64:.87;
   m.normalScale.set(n,n);
  }
  m.name='TG/'+id;m.userData.metres=scale;palette05[id]=m;
 }
 material('stone',0xe7c9a0,.02,.96,masonry,4.25,.062);
 material('light',0xefdcbc,.01,.97,[white,grain],2.2,.041);
 material('dark',0x8a7660,.04,.94,masonry,4.25,.069);
 material('tile',0xe7ceae,.04,.88,[pave,pgr],2.7,.061);
 material('causeway',0xbdae96,.06,.80,road,3.72,.053);
 material('gunmetal',0x514940,.89,.55,metal,.81,.012);
 material('antique',0xc89857,.92,.50,metal,.67,.008);
 material('oilwood',0x834928,.02,.74,wood,2.12,.032);
 material('boot',0x754834,.02,.77,[white,grain],.34,.008);
 material('flange',0x8a775c,.86,.45,metal,1.12,.009);
 material('roof',0x9b4e31,.04,.96,roof,3.15,.07);
 material('wood',0xb67543,.01,.89,wood,2.21,.031);
 material('iron',0x575553,.88,.69,metal,1.31,.013);
 material('brass',0xd8ad67,.94,.55,metal,1.05,.009);
 material('gold',0xeec47e,.93,.43,metal,.75,.009);
 material('copper',0xbf7855,.92,.61,metal,1.32,.013);
 material('paint',0x32575a,.11,.82,metal,1.2,.022);
 material('black',0x211d1b,.35,.84,null,0,0);
 material('glass',0x94c1c8,.34,.23,null,0,0,{transparent:true,opacity:.38,depthWrite:false,emissive:0xffcf81,emissiveIntensity:.23,side:T.DoubleSide});
 material('hot',0xffc66f,0,.4,null,0,0,{emissive:0xff901d,emissiveIntensity:3.1});
 material('line',0xe7ad41,.18,.77,[white,grain],1.55,.012);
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
    if(stone)shade*=1-.36*clamp05((2.25-pt.y)*.4);
    if(id==='TG/causeway'&&a.uv){
      // UV is across and along the carriageway, including the bend.
      const cross=a.uv.getX(j),run=a.uv.getY(j);
      uv[(vi+j)*2]=cross*3.975/size;uv[(vi+j)*2+1]=run/size;
      shade*=1-.3*Math.pow(Math.abs(cross),5)
    }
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
