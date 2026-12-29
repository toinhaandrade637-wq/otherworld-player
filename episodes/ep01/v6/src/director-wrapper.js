/* Native director packaging paper, one metallised face, actual sheet.
 * 34 by 26mm torn laminate, .16mm thickness; never a light/score marker.
 * Same pure piecewise-triangular height field drives shoe support and mesh. */
(function(root){
 'use strict';
 const W=.034,H=.026,TH=.00016,U=14,V=12;
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 function vertex(s,i,j){
  const u=2*i/U-1,v=2*j/V-1,crease=clamp(s.crease||0),press=clamp(s.press||0);
  // Irregular paper-cut edge only; the physical sheet's interior is fixed.
  const x=u*W*.5+.00027*Math.pow(Math.abs(u),8)*Math.sin(v*9.4+.7)*Math.sign(u),
        z=v*H*.5+.00024*Math.pow(Math.abs(v),8)*Math.cos(u*10.1-.4)*Math.sign(v);
  // Permanent diagonal wrinkles and one shallow crumpled corner; pressure
  // compresses the actual 3–6mm sole patch, not the whole sheet or floor.
  const foldA=Math.exp(-Math.pow((u*.61-v*.74-.07)/.083,2)),foldB=Math.exp(-Math.pow((u*.78+v*.46+.19)/.10,2)),
   corner=Math.pow(Math.max(0,(u+v-1.18)/.82),2),curl=.00020*Math.pow(Math.max(0,Math.abs(u)*Math.abs(v)-.58)/.42,2);
  const local=(s.pressLocal||[0,0]),dx=x-local[0],dz=z-local[1],sole=Math.exp(-Math.pow(dx/.0046,4)-Math.pow(dz/.0062,4));
  let rise=(curl+crease*(.00078*foldA+.00038*foldB+.00052*corner))*(1-press*sole*.98);
  return[x,TH+Math.max(0,rise),z];
 }
 const TRI=[];
 for(let i=0;i<U;i++)for(let j=0;j<V;j++){let a=i*(V+1)+j,b=a+V+1,c=b+1,d=a+1;TRI.push(a,d,b,b,d,c);}
 function coordinates(s){const a=[];for(let i=0;i<=U;i++)for(let j=0;j<=V;j++)a.push(vertex(s,i,j));return a;}
 const cache=new WeakMap();
 function loc(s){const key=[s.crease||0,s.press||0,...(s.pressLocal||[0,0])].join(','),q=cache.get(s);if(q?.key===key)return q.p;const p=coordinates(s);cache.set(s,{key,p});return p;}
 function area(a,b,x,z){return(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);}
 function triangleY(p,a,b,c,x,z){const A=p[a],B=p[b],C=p[c],den=area(A,B,C[0],C[2]);if(Math.abs(den)<1e-16)return null;
  const w=area(B,C,x,z)/den,u=area(C,A,x,z)/den,v=1-w-u;if(w<-1e-8||u<-1e-8||v<-1e-8)return null;return w*A[1]+u*B[1]+v*C[1];}
 function supportY(s,x,z){if(!s?.p||s.visible===false)return null;const yaw=s.yaw||0,dx=x-s.p[0],dz=z-s.p[2],X=Math.cos(yaw)*dx-Math.sin(yaw)*dz,Z=Math.sin(yaw)*dx+Math.cos(yaw)*dz;
  if(Math.abs(X)>W*.5+.0004||Math.abs(Z)>H*.5+.0004)return null;const p=loc(s),I=Math.floor((X/W+.5)*U),J=Math.floor((Z/H+.5)*V);
  for(let i=Math.max(0,I-1);i<=Math.min(U-1,I+1);i++)for(let j=Math.max(0,J-1);j<=Math.min(V-1,J+1);j++){let a=i*(V+1)+j,b=a+V+1,c=b+1,d=a+1;let y=triangleY(p,a,d,b,X,Z);if(y===null)y=triangleY(p,b,d,c,X,Z);if(y!==null)return s.p[1]+y;}return null;
 }
 function makeTexture(T,kind){const N=128,data=new Uint8Array(N*N*4);let seed=8171;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=(y*N+x)*4,n=(rand()-.5),v=Math.sin(x*.31+y*.018)*2+Math.sin(y*.44+x*.15)*1.4;
   if(kind==='foil'){data.set([190+v+n*7,184+v+n*6,169+v+n*5,255],i);}
   else if(kind==='paper'){data.set([209+v+n*7,194+v+n*6,164+v+n*5,255],i);}
   else{let q=kind==='rough'?156+v*4+n*18:128+v*4+n*16;data.set([q,q,q,255],i);}}
  const t=new T.DataTexture(data,N,N,T.RGBAFormat,T.UnsignedByteType);t.colorSpace=['foil','paper'].includes(kind)?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t;
 }
 function create(T,stage){
  const group=new T.Group();group.name='A15_DirectorPhysicalPackagingWrapper';stage.add(group);
  const foil=new T.MeshPhysicalMaterial({name:'one_sided_metallised_packaging_film',color:0xffffff,map:makeTexture(T,'foil'),roughnessMap:makeTexture(T,'rough'),bumpMap:makeTexture(T,'bump'),bumpScale:.000035,roughness:1,metalness:.88,specularIntensity:1,anisotropy:.16,envMapIntensity:.52,side:T.FrontSide});
  const paper=new T.MeshStandardMaterial({name:'packaging_uncoated_cellulose_back',color:0xffffff,map:makeTexture(T,'paper'),roughness:.99,metalness:0,envMapIntensity:.12,side:T.FrontSide});
  const paperEdge=new T.MeshStandardMaterial({name:'packaging_actual_cut_laminate_edge',color:0xb2a184,roughness:.98,metalness:0,side:T.DoubleSide});
  const n=(U+1)*(V+1),upper=new T.BufferGeometry(),lower=new T.BufferGeometry(),edgeG=new T.BufferGeometry(),uv=[];
  for(let i=0;i<=U;i++)for(let j=0;j<=V;j++)uv.push(i/U,j/V);
  for(const g of [upper,lower]){g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));}
  upper.setIndex(TRI);lower.setIndex(TRI.reduce((a,v,i)=>{if(i%3===0)a.push(TRI[i],TRI[i+2],TRI[i+1]);return a;},[]));
  const boundary=[];for(let i=0;i<=U;i++)boundary.push(i*(V+1));for(let j=1;j<=V;j++)boundary.push(U*(V+1)+j);for(let i=U-1;i>=0;i--)boundary.push(i*(V+1)+V);for(let j=V-1;j>0;j--)boundary.push(j);
  const E=new Float32Array(boundary.length*6),edgeIdx=[];edgeG.setAttribute('position',new T.BufferAttribute(E,3));for(let i=0;i<boundary.length;i++){let a=i*2,b=a+1,c=((i+1)%boundary.length)*2,d=c+1;edgeIdx.push(a,b,c,c,b,d);}edgeG.setIndex(edgeIdx);
  const top=new T.Mesh(upper,foil),bottom=new T.Mesh(lower,paper),edge=new T.Mesh(edgeG,paperEdge);top.name='DirectorSteppedMetallisedWrapperTop';bottom.name='DirectorWrapperUncoatedPaperBack';edge.name='DirectorWrapperTrueLaminateEdge';
  for(const m of [top,bottom,edge]){m.castShadow=m.receiveShadow=true;group.add(m);}group.visible=false;let key='';
  function render(q){const s=q?.directorWrapper;group.visible=!!s?.p&&s.visible!==false;if(!group.visible)return;group.position.set(...s.p);group.rotation.y=s.yaw||0;
   const k=[s.crease||0,s.press||0,...(s.pressLocal||[0,0])].join(',');if(k===key){group.updateMatrixWorld(true);return;}key=k;const a=loc(s);
   for(let i=0;i<a.length;i++){let p=a[i];upper.attributes.position.setXYZ(i,p[0],p[1],p[2]);lower.attributes.position.setXYZ(i,p[0],p[1]-TH,p[2]);}
   for(let i=0;i<boundary.length;i++){let p=a[boundary[i]];edgeG.attributes.position.setXYZ(i*2,p[0],p[1],p[2]);edgeG.attributes.position.setXYZ(i*2+1,p[0],p[1]-TH,p[2]);}
   for(const g of [upper,lower,edgeG]){g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();}group.updateMatrixWorld(true);
  }
  function rayNormal(x,z){group.updateMatrixWorld(true);let p=new T.Vector3(x,group.position.y+.05,z),h=new T.Raycaster(p,new T.Vector3(0,-1,0),.000001,.10).intersectObject(top,false)[0];if(!h)return null;return{point:h.point.toArray(),normal:h.face.normal.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(top.matrixWorld)).normalize().toArray(),mesh:top.name};}
  return{group,top,bottom,edge,render,supportY,rayNormal,thickness:TH};
 }
 root.EP01Wrapper={create,supportY,coordinates,TH,W,H};
})(globalThis);
