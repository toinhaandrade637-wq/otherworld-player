// Identical CC0 source arrays to scan_rocks.js. Only resident coast meshes travel on the startup path.
(function(){
'use strict';
const A={"rock_face_01":{"source":"https://polyhaven.com/a/rock_face_01","authors":{"Dario Barresi":"All"},"license":"CC0 1.0","manifest":{"textures/rock_face_01_arm_1k.jpg":{"size":693610,"url":"https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/rock_face_01/rock_face_01_arm_1k.jpg","md5":"5799e7f5546350576b87bf67c34fb49f"},"textures/rock_face_01_nor_gl_1k.jpg":{"size":1023400,"url":"https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/rock_face_01/rock_face_01_nor_gl_1k.jpg","md5":"46e01f5c3b8ac4463aeef2b4c61d1cd4"},"textures/rock_face_01_diff_1k.jpg":{"size":853749,"url":"https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/rock_face_01/rock_face_01_diff_1k.jpg","md5":"98ee9f024a6383d7e6cab44ed41e1f15"},"rock_face_01.bin":{"size":476436,"url":"https://dl.polyhaven.org/file/ph-assets/Models/gltf/8k/rock_face_01/rock_face_01.bin","md5":"06caed23e725af568b64f8cbee210c1c"}},"meshes":[{"vertices":11106,"tri":20174}]},"coastal_cliff_01":{"source":"https://polyhaven.com/a/coastal_cliff_01","authors":{"Rob Tuytel":"Photography, processing","Rico Cilliers":"cleanup"},"license":"CC0 1.0","manifest":{"textures/coastal_cliff_01_diff_1k.jpg":{"size":699457,"url":"https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/coastal_cliff_01/coastal_cliff_01_diff_1k.jpg","md5":"a43df03bd9b94f0594551a42b7a24f1b"},"coastal_cliff_01.bin":{"size":13179840,"url":"https://dl.polyhaven.org/file/ph-assets/Models/gltf/8k/coastal_cliff_01/coastal_cliff_01.bin","md5":"d9f1e368b18c018e158d06ab9d924646"},"textures/coastal_cliff_01_arm_1k.jpg":{"size":640985,"url":"https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/coastal_cliff_01/coastal_cliff_01_arm_1k.jpg","md5":"ebd8e7dd1877230886bde89da565828e"},"textures/coastal_cliff_01_nor_gl_1k.jpg":{"size":853524,"url":"https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/coastal_cliff_01/coastal_cliff_01_nor_gl_1k.jpg","md5":"9257a41db772c4680a8b3cb87d0eaf04"}},"meshes":[{"vertices":29166,"tri":54677},{"vertices":23435,"tri":45040,"p":[0,140610],"n":[140612,70305],"uv":[210920,93740],"i":[304660,270240],"lo":[-13.998976707458496,-0.2936096290747325,-4.694749355316162],"hi":[14.998432159423828,9.67386277516683,4.535182952880859],"i32":false,"file":"coastal_cliff_01-1.bin","size":574900},{"vertices":20577,"tri":39193,"p":[0,123462],"n":[123464,61731],"uv":[185196,82308],"i":[267504,235158],"lo":[16.00047492980957,-0.6439401507377625,-3.7254605293273926],"hi":[43.99860382080078,9.449134826660156,4.629947821299235],"i32":false,"file":"coastal_cliff_01-2.bin","size":502662}]},"coast_rocks_03":{"source":"https://polyhaven.com/a/coast_rocks_03","authors":{"Rob Tuytel":"Photography, processing","Rico Cilliers":"cleanup"},"license":"CC0 1.0","manifest":{"textures/coast_rocks_03_nor_gl_1k.jpg":{"size":1163273,"url":"https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/coast_rocks_03/coast_rocks_03_nor_gl_1k.jpg","md5":"88fd53fd1e54e4a256d46ac3ef9e934a"},"textures/coast_rocks_03_diff_1k.jpg":{"size":642256,"url":"https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/coast_rocks_03/coast_rocks_03_diff_1k.jpg","md5":"02068da7767a356df88300099042e905"},"textures/coast_rocks_03_arm_1k.jpg":{"size":782251,"url":"https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/coast_rocks_03/coast_rocks_03_arm_1k.jpg","md5":"134f4164585bb230909c0dfb8efb6fda"},"coast_rocks_03.bin":{"size":23052416,"url":"https://dl.polyhaven.org/file/ph-assets/Models/gltf/8k/coast_rocks_03/coast_rocks_03.bin","md5":"d2a51492a0132d36c2ff8947ed0b36b7"}},"meshes":[{"vertices":27405,"tri":52613,"p":[0,164430],"n":[164432,82215],"uv":[246648,109620],"i":[356268,315678],"lo":[-9.497885704040527,-1.085338056087494,-14.88675308227539],"hi":[0.9999123811721802,1.7399636268615724,13.357389450073242],"i32":false,"file":"coast_rocks_03-0.bin","size":671946},{"vertices":22385,"tri":43427,"p":[0,134310],"n":[134312,67155],"uv":[201468,89540],"i":[291008,260562],"lo":[1.0004786252975464,-1.4110766053199768,-14.88942289352417],"hi":[11.392463684082031,1.6673918476811163,13.34615421295166],"i32":false,"file":"coast_rocks_03-1.bin","size":551570}]}};
const base='src/coast48/',cache=new Map(),jobs=[];
async function read(m){
 const r=await fetch(base+m.file,{priority:'low'});
 if(!r.ok)throw Error(m.file+' '+r.status);
 const buffer=await r.arrayBuffer();
 if(buffer.byteLength!==m.size)throw Error('扫描网格不完整');
 m.buffer=buffer;
}
for(const d of Object.values(A))for(const m of d.meshes)if(m.file)jobs.push(read(m));
function get(T,key,idx){
 const k=key+':'+idx;if(cache.has(k))return cache.get(k);
 const a=A[key],m=a.meshes[idx];
 const array=(type,name)=>new type(m.buffer,m[name][0],m[name][1]/type.BYTES_PER_ELEMENT);
 const qp=array(Uint16Array,'p'),qn=array(Int8Array,'n'),qu=array(Uint16Array,'uv'),
 p=new Float32Array(qp.length),norm=new Float32Array(qn.length),uv=new Float32Array(qu.length);
for(let i=0;i<qp.length;i++){let j=i%3;p[i]=m.lo[j]+qp[i]/65535*(m.hi[j]-m.lo[j]);norm[i]=qn[i]/127;}for(let i=0;i<qu.length;i++)uv[i]=qu[i]/65535;
let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(norm,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('uv1',new T.BufferAttribute(uv,2));geo.setIndex(new T.BufferAttribute(array(m.i32?Uint32Array:Uint16Array,'i'),1));geo.computeBoundingBox();geo.computeBoundingSphere();
let mat=cache.get(key);if(!mat){let loader=typeof document==='undefined'||window.EP07BootStatus?.device==='canvas-cpu'?null:new T.TextureLoader(),tex={};if(loader){for(let k of ['map','normalMap','arm']){let t=loader.load(base+key+'-'+k+'.webp');t.colorSpace=k==='map'?T.SRGBColorSpace:T.NoColorSpace;t.flipY=false;t.anisotropy=4;tex[k]=t;}}
mat=new T.MeshStandardMaterial({color:0xffffff,map:tex.map??null,normalMap:tex.normalMap??null,roughnessMap:tex.arm??null,aoMap:tex.arm??null,metalness:0,roughness:1,side:T.DoubleSide});mat.normalScale.set(.72,.72);mat.userData={ep07Scan: true,source:a.source,license:a.license};cache.set(key,mat);}
let out={geo,mat};cache.set(k,out);return out;}

window.EP07ScanReady48=Promise.all(jobs).then(()=>{
 window.EP07GeoScan={metadata:A,make(T,key,idx){let {geo,mat}=get(T,key,idx);let o=new T.Mesh(geo,mat);o.name='Poly Haven CC0 '+key+' '+idx;o.castShadow=true;o.receiveShadow=true;return o;}};
 return true;
}).catch(()=>new Promise(resolve=>{
 // Preserve the full original on a cold filesystem or incomplete asset rollout.
 const el=document.createElement('script');el.src='src/scan_rocks.js';
 el.onload=()=>resolve(!!window.EP07GeoScan);el.onerror=()=>resolve(false);
 document.head.appendChild(el);
}));
})();
