/* Director-only folded spare belt: authored safe polyline, two actual
 * endpoints, real 7mm width / .3mm thickness. No rule or live score. */
(function(root){root.EP01DirectorAssistBelt={create};
function create(T,stage,material){const g=new T.BufferGeometry(),m=new T.Mesh(g,material||new T.MeshStandardMaterial({color:0x9e8b6d,roughness:.94}));m.name='second_return_Ji_folded_belt';m.castShadow=m.receiveShadow=true;m.visible=false;stage.add(m);
 const grip=new T.Mesh(new T.TorusGeometry(.0025,.00045,8,20),m.material);grip.name='Ji_actual_belt_grip_loop';grip.visible=false;stage.add(grip);
 function render(q){const a=q.directorAssist;m.visible=grip.visible=!!a&&!q.live;if(!m.visible)return;const path=a.path.map(p=>new T.Vector3(...p)),P=[],UV=[],idx=[];let rows=[],length=0;
 for(let j=0;j<path.length-1;j++){const u=path[j],v=path[j+1],n=18;for(let i=0;i<n;i++){if(j&&i===0)continue;rows.push({p:u.clone().lerp(v,i/(n-1)),width:j===path.length-2?.0015:.0035});}} 
 const cols=3,normals=[];let oldWidth=null;for(let i=0;i<rows.length;i++){
 const v=rows[i].p,pre=rows[Math.max(0,i-1)].p,next=rows[Math.min(rows.length-1,i+1)].p,tangent=next.clone().sub(pre).normalize(),h=Math.hypot(tangent.x,tangent.z);
 const width=h>1e-6?new T.Vector3(-tangent.z/h,0,tangent.x/h):(oldWidth?.clone()||new T.Vector3(0,0,1));
 if(oldWidth&&width.dot(oldWidth)<0)width.negate();oldWidth=width.clone();const normal=width.clone().cross(tangent).normalize();normals.push(normal);if(i)length+=v.distanceTo(pre);
 for(let j=0;j<cols;j++){let k=1-j,pt=v.clone().addScaledVector(width,k*rows[i].width).addScaledVector(normal,-.0001*Math.abs(k));P.push(...pt.toArray());UV.push(j*.5,length/.025);if(i&&j){let z=i*cols+j;idx.push(z-cols-1,z-cols,z,z-cols-1,z,z-1)}}}
 const layer=P.length/3,top=idx.slice();for(let i=0;i<layer;i++){const n=normals[Math.floor(i/cols)];P.push(P[i*3]-.0003*n.x,P[i*3+1]-.0003*n.y,P[i*3+2]-.0003*n.z);UV.push(UV[i*2],UV[i*2+1]);}for(let i=0;i<top.length;i+=3)idx.push(top[i]+layer,top[i+2]+layer,top[i+1]+layer);for(let i=0;i<rows.length-1;i++)for(let j of [0,cols-1]){let k=i*cols+j;idx.push(k,k+layer,k+cols,k+cols,k+layer,k+layer+cols)}
 if(!g.attributes.position){g.setAttribute('position',new T.Float32BufferAttribute(P,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2).setUsage(T.DynamicDrawUsage));g.setIndex(idx);}else{g.attributes.position.array.set(P);g.attributes.position.needsUpdate=true;g.attributes.uv.array.set(UV);g.attributes.uv.needsUpdate=true;}g.computeVertexNormals();g.computeBoundingSphere();grip.position.set(...a.gripTarget);
 }return{mesh:m,grip,render};}
})(globalThis);
