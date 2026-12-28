/** Original Bagua_Red eight-face rigid-hinge net. No remeshing, textures or material edits. */
export function createBaguaUnfold(T,model){
 const parent={Qian:null,Li:'Qian',Gen:'Qian',Zhen:'Qian',Xun:'Li',Dui:'Zhen',Kan:'Zhen',Kun:'Kan'},names=Object.keys(parent),faces={},records=[],center=new T.Vector3();
 model.updateMatrixWorld(true);
 for(const name of names){const panel=model.getObjectByName(name+'_Panel');if(!panel||panel.parent!==model)throw Error('缺少原卦面 '+name);center.add(panel.position);}
 center.multiplyScalar(1/8);
 let R=0;
 for(const name of names){const p=model.getObjectByName(name+'_Panel').position.clone().sub(center),sg=p.toArray().map(Math.sign),r=Math.abs(p.x)+Math.abs(p.y)+Math.abs(p.z);if(!R)R=r;if(Math.abs(r-R)>1e-6||sg.some(x=>!x)||p.toArray().some(x=>Math.abs(Math.abs(x)-R/3)>1e-6))throw Error('原卦面不满足正八面体');
  const vs=sg.map((s,i)=>{const v=center.clone();v.setComponent(i,v.getComponent(i)+s*R);return v});
  faces[name]={name,sg,vs,n:new T.Vector3(...sg).normalize(),parent:parent[name],meshes:[]};
 }
 const core=model.getObjectByName('Core');if(!core||core.parent!==model)throw Error('原核心缺失');
 const coreVisible=core.visible;let meshCount=0;
 model.traverse(o=>{if(!o.isMesh)return;meshCount++;if(o===core)return;const name=names.find(n=>o.name.startsWith(n+'_'));if(!name||o.parent!==model)throw Error('非原有平面组 '+o.name);o.updateMatrix();const rec={o,m:o.matrix.clone(),auto:o.matrixAutoUpdate,visible:o.visible};faces[name].meshes.push(rec);records.push(rec);});
 if(meshCount!==173||records.length!==172||names.some(n=>!faces[n].meshes.length))throw Error('原始面网格数量不符');
 const shared=(a,b)=>faces[a].vs.filter(v=>faces[b].vs.some(w=>v.distanceToSquared(w)<1e-14));
 let edges=0;for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++)if(shared(names[i],names[j]).length===2)edges++;
 if(edges!==12)throw Error('原八面体邻接异常');
 for(const name of names){const f=faces[name];if(!f.parent)continue;const e=shared(name,f.parent);if(e.length!==2)throw Error('展开棱不相邻');f.edge=e;f.axis=e[1].clone().sub(e[0]).normalize();f.angle=Math.atan2(f.axis.dot(f.n.clone().cross(faces[f.parent].n)),f.n.dot(faces[f.parent].n));}
 function matrices(p){const M={};for(const name of names){const f=faces[name];if(!f.parent){M[name]=new T.Matrix4();continue}const a=f.edge[0],rot=new T.Matrix4().makeRotationAxis(f.axis,f.angle*p),pivot=new T.Matrix4().makeTranslation(a.x,a.y,a.z).multiply(rot).multiply(new T.Matrix4().makeTranslation(-a.x,-a.y,-a.z));M[name]=M[f.parent].clone().multiply(pivot)}return M}
 const normal=faces.Qian.n.clone(),up=new T.Vector3(0,1,0).addScaledVector(normal,-normal.y).normalize(),right=up.clone().cross(normal).normalize(),full=matrices(1),tris={},project=v=>[v.dot(right),v.dot(up)];
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,z0=0,flat=0,normalDot=1;
 for(const name of names){const f=faces[name],pts=f.vs.map(v=>v.clone().applyMatrix4(full[name]));z0=pts[0].dot(normal);for(const v of pts){const [x,y]=project(v);xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);flat=Math.max(flat,Math.abs(v.dot(normal)-faces.Qian.vs[0].dot(normal)));}normalDot=Math.min(normalDot,f.n.clone().transformDirection(full[name]).dot(normal));tris[name]=pts.map(project);}
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),signed=P=>P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2;
 function clip(subject,polygon){let p=subject.slice(),c=signed(polygon)>=0?polygon:polygon.slice().reverse();for(let i=0;i<c.length&&p.length;i++){const a=c[i],b=c[(i+1)%c.length],out=[];for(let j=0;j<p.length;j++){const x=p[j],y=p[(j+1)%p.length],dx=cross(a,b,x),dy=cross(a,b,y),ix=dx>=-1e-10,iy=dy>=-1e-10;if(ix)out.push(x);if(ix!==iy){const k=dx/(dx-dy);out.push([x[0]+(y[0]-x[0])*k,x[1]+(y[1]-x[1])*k]);}}p=out;}return p}
 let overlap=0,maxHingeError=0;
 for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){const p=clip(tris[names[i]],tris[names[j]]);if(p.length>2)overlap=Math.max(overlap,Math.abs(signed(p)));}
 for(let t=0;t<=100;t++){const M=matrices(t/100);for(const n of names){const f=faces[n];if(f.parent)for(const v of f.edge)maxHingeError=Math.max(maxHingeError,v.clone().applyMatrix4(M[n]).distanceTo(v.clone().applyMatrix4(M[f.parent])));}}
 if(overlap>1e-7||flat>1e-7||maxHingeError>1e-7||normalDot<1-1e-7)throw Error('展开网几何校验失败');
 const viewCenter=right.clone().multiplyScalar((xmin+xmax)/2).addScaledVector(up,(ymin+ymax)/2).addScaledVector(normal,z0),halfW=(xmax-xmin)/2,halfH=(ymax-ymin)/2;
 let progress=0;
 function setProgress(value){progress=T.MathUtils.clamp(value,0,1);if(progress===0){for(const r of records){r.o.matrixAutoUpdate=r.auto;r.o.matrix.copy(r.m);r.o.visible=r.visible;}core.visible=coreVisible;}else{const M=matrices(progress);for(const name of names)for(const r of faces[name].meshes){r.o.matrixAutoUpdate=false;r.o.matrix.multiplyMatrices(M[name],r.m);r.o.matrixWorldNeedsUpdate=true;}core.visible=false;}model.updateMatrixWorld(true);return progress;}
 function inspect(){let residue=0;if(progress===0)for(const r of records)for(let i=0;i<16;i++)residue=Math.max(residue,Math.abs(r.o.matrix.elements[i]-r.m.elements[i]));return {progress,faces:8,edges,vertices:6,tree,meshCount,faceMeshCounts:Object.fromEntries(names.map(n=>[n,faces[n].meshes.length])),maxOverlapArea:overlap,maxFlatness:flat,maxHingeError,normalDotMin:normalDot,closedMatrixError:progress===0?residue:null,coreVisible:core.visible,edgeLength:R*Math.sqrt(2),netWidth:2*halfW,netHeight:2*halfH};}
 const tree=names.filter(n=>parent[n]).map(n=>[parent[n],n]);
 return {setProgress,inspect,getView(){return{center:viewCenter.clone(),normal:normal.clone(),up:up.clone(),halfWidth:halfW,halfHeight:halfH}},get progress(){return progress}};
}
