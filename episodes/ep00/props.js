import * as T from 'three';
// Reuse the studio's exact public Bagua_Red. It loads only on request.
export async function originalDie(root){
 const {GLTFLoader}=await import('../../assets/props/vendor/three-r170/loaders/GLTFLoader.js');
 const chunks=await Promise.all([0,1,2,3].map(async i=>{
  const r=await fetch('../../assets/props/bagua-red/part-00'+i+'.bin',{cache:'force-cache'});
  if(!r.ok)throw Error('原版骰分卷未能读取');
  return new Uint8Array(await r.arrayBuffer())
 }));
 const all=new Uint8Array(19613764);let offset=0;
 for(const bytes of chunks){all.set(bytes,offset);offset+=bytes.length}
 if(offset!==all.length)throw Error('原版骰不完整');
 if(crypto.subtle){
  const digest=await crypto.subtle.digest('SHA-256',all);
  if([...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('')!=='638318a17e89fc4508650bc0ce579d848cf9812b651a6c8aa8065c05363b7f2c')throw Error('原版骰校验失败')
 }
 const model=(await new GLTFLoader().parseAsync(all.buffer,location.href)).scene;
 const sphere=new T.Box3().setFromObject(model,true).getBoundingSphere(new T.Sphere());
 const centre=new T.Group(),floating=new T.Group();centre.add(model);centre.position.copy(sphere.center).negate();
 floating.add(centre);
 let radius=0;model.updateWorldMatrix(true,true);
 const p=new T.Vector3();
 model.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)radius=Math.max(radius,p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).length())}});
 if(!(radius>0&&Number.isFinite(radius)))throw Error('原始骰网格不可用');
 floating.position.set(3.6,5.6,0);floating.scale.setScalar(1.6/radius);root.add(floating);return floating
}
export function approaches(K,root){
 const {group,box,cyl,ring,rod,ball,mat}=K,g=group(root),m=mat('入场铜嵌条',0xb23924,.48,.37);
 const ink=new T.MeshBasicMaterial({color:0xffb366});
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const x=s*(2+3*i),z=1.7*(1-i),u=s*(2.73+i*1.1);
  const p=[[x,7.5],[u,4.42],[u,z+1.05],[s*2.71,z]];
  for(let j=1;j<p.length;j++)rod(g,m,[p[j-1][0],.016,p[j-1][1]],[p[j][0],.016,p[j][1]],.022,.022,6);
  ring(g,ink,s*2.71,.026,z,.312,.015).rotation.x=Math.PI/2;
  rod(g,ink,[s*2.71,.06,z],[s*2.71,1.64,z],.009);ball(g,ink,s*2.71,1.64,z,.042)
 }
 g.visible=false;return g
}
