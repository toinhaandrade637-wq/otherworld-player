/* Native director packaging paper, one metallised face, actual sheet.
 * 34 by 26mm torn laminate, .16mm thickness; never a light/score marker.
 * Same pure piecewise-triangular height field drives shoe support and mesh. */
(function(root){
 'use strict';
 const W=.034,H=.026,TH=.00016,U=14,V=12;
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 // Measured, constant local opening in the torn folded-back paper layer.
 // The first layer stays physically present and metallised below the opening;
 // the opaque paper flaps are another real laminate thickness outside it.
 const validWindow=s=>Array.isArray(s.foldback)&&s.foldback.length===4&&s.foldback.every(Number.isFinite)&&s.foldback[0]<s.foldback[1]&&s.foldback[2]<s.foldback[3]?s.foldback:null;
 function inWindow(f,x,z){return f&&x>f[0]+1e-10&&x<f[1]-1e-10&&z>f[2]+1e-10&&z<f[3]-1e-10;}
 function clip3(poly,ax,limit,sign){
  const out=[];if(!poly.length)return out;let a=poly.at(-1),fa=sign*(a[ax]-limit);
  for(const b of poly){let fb=sign*(b[ax]-limit);if((fa>=-1e-12)!==(fb>=-1e-12)){let u=clamp(fa/(fa-fb));out.push(a.map((n,i)=>n+(b[i]-n)*u));}if(fb>=-1e-12)out.push(b);a=b;fa=fb;}
  return out;
 }
 // Piecewise planar triangles clipped against the exact opening. Adjacent
 // lateral folds use their real raised surface, rather than alpha or masks.
 function topTriangles(s,p){
  const f=validWindow(s),out=[[],[]];
  for(let k=0;k<TRI.length;k+=3){const tri=[p[TRI[k]],p[TRI[k+1]],p[TRI[k+2]]];
   if(!f){out[0].push(tri);continue;}
   // 3x3 disjoint planar cells. Cutting on their lines keeps the original
   // wrinkles and triangle heights exactly, including at the foil border.
   const cuts=[[f[0],f[1]],[f[2],f[3]]];
   for(let xi=0;xi<3;xi++)for(let zi=0;zi<3;zi++){
    let poly=tri;for(let [axis,cell,c] of [[0,xi,cuts[0]],[2,zi,cuts[1]]]){
     if(cell>0)poly=clip3(poly,axis,c[cell-1],1);if(cell<2)poly=clip3(poly,axis,c[cell],-1);
    }
    if(poly.length<3)continue;const folded=(xi!==1||zi!==1),layer=folded?TH:0;
    for(let j=1;j<poly.length-1;j++){const a=poly[0],b=poly[j],c=poly[j+1];if(Math.abs(area(a,b,c[0],c[2]))<1e-13)continue;
     out[folded?1:0].push([a,b,c].map(v=>[v[0],v[1]+layer,v[2]]));}
   }
  }
  return out;
 }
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
 function loc(s){const key=[s.crease||0,s.press||0,...(s.pressLocal||[0,0]),...(validWindow(s)||[])].join(','),q=cache.get(s);if(q?.key===key)return q.p;const p=coordinates(s);cache.set(s,{key,p});return p;}
 function area(a,b,x,z){return(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);}
 function triangleY(p,a,b,c,x,z){const A=p[a],B=p[b],C=p[c],den=area(A,B,C[0],C[2]);if(Math.abs(den)<1e-16)return null;
  const w=area(B,C,x,z)/den,u=area(C,A,x,z)/den,v=1-w-u;if(w<-1e-8||u<-1e-8||v<-1e-8)return null;return w*A[1]+u*B[1]+v*C[1];}
 function supportY(s,x,z){if(!s?.p||s.visible===false)return null;const yaw=s.yaw||0,dx=x-s.p[0],dz=z-s.p[2],X=Math.cos(yaw)*dx-Math.sin(yaw)*dz,Z=Math.sin(yaw)*dx+Math.cos(yaw)*dz;
  if(Math.abs(X)>W*.5+.0004||Math.abs(Z)>H*.5+.0004)return null;const p=loc(s),I=Math.floor((X/W+.5)*U),J=Math.floor((Z/H+.5)*V);
  for(let i=Math.max(0,I-1);i<=Math.min(U-1,I+1);i++)for(let j=Math.max(0,J-1);j<=Math.min(V-1,J+1);j++){let a=i*(V+1)+j,b=a+V+1,c=b+1,d=a+1;let y=triangleY(p,a,d,b,X,Z);if(y===null)y=triangleY(p,b,d,c,X,Z);if(y!==null)return s.p[1]+y+(validWindow(s)&&!inWindow(validWindow(s),X,Z)?TH:0);}return null;
 }
 function makeTexture(T,kind,foilFinish=false){const N=128,data=new Uint8Array(N*N*4);let seed=8171;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=(y*N+x)*4,n=(rand()-.5),v=Math.sin(x*.31+y*.018)*2+Math.sin(y*.44+x*.15)*1.4;
   if(kind==='foil'){data.set([(foilFinish?231:204)+v+n*7,(foilFinish?232:206)+v+n*6,(foilFinish?234:209)+v+n*5,255],i);}
   else if(kind==='paper'){data.set([209+v+n*7,194+v+n*6,164+v+n*5,255],i);}
   else{let q=kind==='rough'?156+v*4+n*18:128+v*4+n*16;data.set([q,q,q,255],i);}}
  const t=new T.DataTexture(data,N,N,T.RGBAFormat,T.UnsignedByteType);t.colorSpace=['foil','paper'].includes(kind)?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t;
 }
 function create(T,stage){
  const group=new T.Group();group.name='A15_DirectorPhysicalPackagingWrapper';stage.add(group);
  // Explicit comparison only: conductor albedo and roughness, not light,
  // geometry, crease/support, paper back, or the optical/gameplay solver.
  const foilFinish=new URLSearchParams(globalThis.location?.search||'').get('foilFinish')==='1';
  const foil=new T.MeshPhysicalMaterial({name:'one_sided_metallised_packaging_film',color:0xffffff,map:makeTexture(T,'foil',foilFinish),roughnessMap:makeTexture(T,'rough'),bumpMap:makeTexture(T,'bump'),bumpScale:.000008,roughness:foilFinish?.34:.53,metalness:.96,specularIntensity:1,anisotropy:.16,envMapIntensity:.52,side:T.FrontSide});
  const paper=new T.MeshStandardMaterial({name:'packaging_uncoated_cellulose_back',color:0xffffff,map:makeTexture(T,'paper'),roughness:.99,metalness:0,envMapIntensity:.12,side:T.FrontSide});
  const paperEdge=new T.MeshStandardMaterial({name:'packaging_actual_cut_laminate_edge',color:0xb2a184,roughness:.98,metalness:0,side:T.DoubleSide});
  const n=(U+1)*(V+1),upper=new T.BufferGeometry(),lower=new T.BufferGeometry(),edgeG=new T.BufferGeometry(),uv=[];
  for(let i=0;i<=U;i++)for(let j=0;j<=V;j++)uv.push(i/U,j/V);
  for(const g of [upper,lower]){g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));}
  upper.setIndex(TRI);lower.setIndex(TRI.reduce((a,v,i)=>{if(i%3===0)a.push(TRI[i],TRI[i+2],TRI[i+1]);return a;},[]));
  const boundary=[];for(let i=0;i<=U;i++)boundary.push(i*(V+1));for(let j=1;j<=V;j++)boundary.push(U*(V+1)+j);for(let i=U-1;i>=0;i--)boundary.push(i*(V+1)+V);for(let j=V-1;j>0;j--)boundary.push(j);
  const E=new Float32Array(boundary.length*6),edgeIdx=[];edgeG.setAttribute('position',new T.BufferAttribute(E,3));for(let i=0;i<boundary.length;i++){let a=i*2,b=a+1,c=((i+1)%boundary.length)*2,d=c+1;edgeIdx.push(a,b,c,c,b,d);}edgeG.setIndex(edgeIdx);
  const top=new T.Mesh(upper,[foil,paper]),bottom=new T.Mesh(lower,paper),edge=new T.Mesh(edgeG,paperEdge);top.name='DirectorSteppedMetallisedWrapperTop';bottom.name='DirectorWrapperUncoatedPaperBack';edge.name='DirectorWrapperTrueLaminateEdge';
  for(const m of [top,bottom,edge]){m.castShadow=m.receiveShadow=true;group.add(m);}group.visible=false;let key='';
  function render(q){const s=q?.directorWrapper;group.visible=!!s?.p&&s.visible!==false;if(!group.visible)return;group.position.set(...s.p);group.rotation.y=s.yaw||0;
   const k=[s.crease||0,s.press||0,...(s.pressLocal||[0,0]),...(validWindow(s)||[])].join(',');if(k===key){group.updateMatrixWorld(true);return;}key=k;const a=loc(s);
   const f=validWindow(s),tris=topTriangles(s,a),pos=[],uvTop=[],indices=[];
   upper.clearGroups();
   for(let k=0;k<tris.length;k++){let start=indices.length;for(const tri of tris[k])for(const p of tri){indices.push(pos.length/3);pos.push(...p);uvTop.push(p[0]/W+.5,p[2]/H+.5);}upper.addGroup(start,indices.length-start,k);}
   upper.setAttribute('position',new T.Float32BufferAttribute(pos,3));upper.setAttribute('uv',new T.Float32BufferAttribute(uvTop,2));upper.setIndex(indices);
   for(let i=0;i<a.length;i++){let p=a[i];lower.attributes.position.setXYZ(i,p[0],p[1]-TH,p[2]);}
   // Outer cut edge closes both layers. Along the opening, a real vertical
   // .16mm paper edge joins the foil floor to the returned paper layer.
   const edgeP=[],edgeI=[];
   function side(p,q,h0,h1){let i=edgeP.length/3;edgeP.push(p[0],p[1]+h0,p[2],p[0],p[1]+h1,p[2],q[0],q[1]+h0,q[2],q[0],q[1]+h1,q[2]);edgeI.push(i,i+1,i+2,i+2,i+1,i+3);}
   for(let i=0;i<boundary.length;i++)side(a[boundary[i]],a[boundary[(i+1)%boundary.length]],f?TH:0,-TH);
   if(f){
    for(let k=0;k<TRI.length;k+=3){const tri=[a[TRI[k]],a[TRI[k+1]],a[TRI[k+2]]],poly=clip3(clip3(clip3(clip3(tri,0,f[0],1),0,f[1],-1),2,f[2],1),2,f[3],-1);
     for(let j=0;j<poly.length;j++){const m=poly[j],n=poly[(j+1)%poly.length];if(Math.hypot(m[0]-n[0],m[2]-n[2])>1e-8&&[[0,f[0]],[0,f[1]],[2,f[2]],[2,f[3]]].some(([axis,x])=>Math.abs(m[axis]-x)<1e-9&&Math.abs(n[axis]-x)<1e-9))side(m,n,TH,0);}
    }
   }
   edgeG.setAttribute('position',new T.Float32BufferAttribute(edgeP,3));edgeG.setIndex(edgeI);
   for(const g of [upper,lower,edgeG]){g.deleteAttribute('normal');g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();}group.updateMatrixWorld(true);
  }
  function rayNormal(x,z){group.updateMatrixWorld(true);let p=new T.Vector3(x,group.position.y+.05,z),h=new T.Raycaster(p,new T.Vector3(0,-1,0),.000001,.10).intersectObject(top,false)[0];if(!h)return null;return{point:h.point.toArray(),normal:h.face.normal.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(top.matrixWorld)).normalize().toArray(),mesh:top.name,material:top.material[h.face.materialIndex]?.name};}
  return{group,top,bottom,edge,render,supportY,rayNormal,thickness:TH};
 }
 root.EP01Wrapper={create,supportY,coordinates,TH,W,H};
})(globalThis);
