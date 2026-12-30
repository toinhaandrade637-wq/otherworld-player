// The windward headlands have an exposed stone face and dark, sheltered
// stands on the leeward terraces. Work in each island's local metre frame.
(function(G){
'use strict';
let templates;
function stand(T,seed){
 let a=seed>>>0;const rnd=()=>((a=Math.imul(a,1664525)+1013904223>>>0)/4294967296);
 const P=[],C=[],V=(x,y,z,c,w)=>{P.push(x,y,z);C.push(c.r*w,c.g*w,c.b*w)};
 const bark=new T.Color(0x544336),pine=new T.Color([0x38564a,0x4b6649,0x405946,0x5b704a][seed%4]);
 const lean=.04+rnd()*.13,h=.86+rnd()*.15;
 const axis=y=>lean*y*y-Math.sin(y*4)*.014;
 for(let j=0;j<5;j++){
  const u=j*1.256637,v=u+1.256637;
  V(Math.cos(u)*.026,-.12,Math.sin(u)*.026,bark,.46);
  V(axis(h),h,0,bark,.92);
  V(Math.cos(v)*.026,-.12,Math.sin(v)*.026,bark,.58);
 }
 // Irregular overlapping fans grow out of the leader, with visible gaps
 // between whorls. All facets are solid, including reflected silhouettes.
 for(let j=0;j<27;j++){
  const y=(.18+.78*j/27)*h,theta=j*2.39996+rnd()*.55,x=axis(y);
  const length=(.075+.25*Math.sin(Math.pow(y/h,.69)*Math.PI))*(.62+.48*rnd());
  const X=x+Math.cos(theta)*length,Z=Math.sin(theta)*length;
  const fall=y+length*(rnd()*.22-.19),c=pine.clone().lerp(new T.Color(0x8a924d),rnd()*.19);
  for(let k=0;k<5;k++){
   const p=k*1.256637, q=p+1.256637,t=length*.47;
   V(x*.32+X*.68,fall+t*.95,Z*.68,c,1.16+y*.28);
   V(X+Math.cos(q)*t,fall-t*(.14+rnd()*.47),Z+Math.sin(q)*t,c,.46+y*.38);
   V(X+Math.cos(p)*t,fall-t*(.14+rnd()*.40),Z+Math.sin(p)*t,c,.55+y*.38);
   V(x,y-.017,0,c,.4);V(X+Math.cos(p)*t,fall,Z+Math.sin(p)*t,c,.74);V(X+Math.cos(q)*t,fall,Z+Math.sin(q)*t,c,.85);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.computeVertexNormals();
 const n=geo.attributes.normal;for(let i=0;i<n.count;i++){
  const v=new T.Vector3(n.getX(i)*.33+P[i*3],.52+n.getY(i)*.40,n.getZ(i)*.33+P[i*3+2]).normalize();n.setXYZ(i,v.x,v.y,v.z);
 }
 return geo;
}
G.EP07Headlands49=function({T,g,s,B,w,d,cy,surface,noise2,terrain}){
 const rand=(x,z)=>noise2(x+14.3*s,z+(B?89.7:3.1));
 const sm=T.MathUtils.smoothstep,baseZ=[74,71,75,88,88,91][s-1],trees=[[],[],[],[]];
 const patches=(x,z)=>.56*rand(x*.053,z*.047)+.27*rand(x*.14+111,z*.17)+.17*rand(x*.34,z*.42+18);
 const a=terrain.geometry.attributes,c=a.color;
 // Coherent ground under the canopy and a cooler, salt-scoured cliff.
 if(c)for(let i=0;i<c.count;i++){
  const x=a.position.getX(i),z=a.position.getZ(i),y=a.position.getY(i);
  if(z<baseZ-7||y<.5)continue;
  const mix=sm(z,baseZ-7,baseZ+1)*sm(y,.5,3.5),up=Math.abs(a.normal.getY(i)),p=patches(x,z);
  const soil=sm(up,.37,.86)*sm(p,.21,.61),shade=.54+rand(x*.155,z*.2)*.33;
  const col=new T.Color(c.getX(i),c.getY(i),c.getZ(i));
  const tint=col.clone().multiplyScalar(shade).multiply(new T.Color(.83,.94,.98)).lerp(new T.Color(.065,.098,.049).multiplyScalar(shade),soil*.84);
  col.lerp(tint,mix);c.setXYZ(i,col.r,col.g,col.b);
 }
 if(c)c.needsUpdate=true;
 // No contact with paths, decks, ramps or mechanical clearances. Keep a
 // clear corridor in the central industrial valley on both gravity faces.
 let count=0;
 for(let z=baseZ;z<cy+d-4;z+=2.17)for(let x=-w*.91;x<w*.89;x+=2.03){
  const X=x+1.42*(rand(x*11,z*7)-.5),Z=z+1.83*(rand(z*9,x*15)-.5);
  const p=patches(X,Z),k=rand(X*3,Z*2.3);
  if(p<.35+.20*k||(s>=4&&Math.abs(X)<29&&Z<107))continue;
  const h=surface(X,Z,false,true);if(!h||h.y<2.4||h.n.y<.49)continue;
  const exposure=sm(h.y,14,34),height=(.66+k*2.1+3.7*sm(p,.36,.68))*(1-exposure*.60)*sm(h.n.y,.33,.81);
  if(height<.58)continue;
  const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),k*2.71-1.2),span=height*(.68+.41*rand(Z*3,X*3));
  const M=new T.Matrix4().compose(new T.Vector3(X,h.y-.025,Z),rot,new T.Vector3(span,height,span));
  trees[Math.floor(4*rand(x*11.1,z*18.2))%4].push({M,k,p});count++;
 }
 if(!templates)templates=[1,2,3,4].map(i=>stand(T,i*379));
 const mat=new T.MeshStandardMaterial({name:'Maritime pine · shaded needles',vertexColors:true,side:T.DoubleSide,roughness:.96,metalness:0});
 for(let i=0;i<4;i++){
  const rows=trees[i];if(!rows.length)continue;
  const inst=new T.InstancedMesh(templates[i],mat,rows.length);inst.name='EP07 windward pine '+s+(B?'B':'A')+' '+i;
  rows.forEach(({M,k,p},j)=>{inst.setMatrixAt(j,M);inst.setColorAt(j,new T.Color(.57+k*.51,.66+p*.57,.78+k*.26))});
  inst.castShadow=inst.receiveShadow=true;inst.userData.visualOnly=true;inst.computeBoundingSphere();g.add(inst);
 }
 g.userData.headlands49={trees:count,baseZ};
};
})(window);
