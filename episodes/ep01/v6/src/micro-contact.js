/* EP01 millimetre-scale ambient contact augmentation.
 * Non-interacting visual layer only. Actual sole/prop surface vertices generate
 * the projected footprint; support heights match existing physical surfaces.
 * No geometry or game state is moved. This is raster AO, not force simulation.
 * Attach only once after stage-view/room initialization. No new render passes.
 */
(function(root){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
// Pure helper; explicit piecewise surfaces use the scene's existing scale.
function supportAt(D,L,x,z,q={},mode='actor'){
 const A=D.anchors,g=L.GREEN_MAT,P=L.POD,dx=Math.abs(x-g.x),dz=Math.abs(z-g.z);
 let h=D.floorHeight([x,z]);
 // The thin game insert has a 3mm feathered lip. Keep the shadow just on
 // the actual rubber, not above it at the flat actor support proxy.
 if(mode==='padBase'&&dx<=g.w*.5&&dz<=g.d*.5)return g.h;
 if(dx<=.180&&dz<=.120){
   const t=Math.min(clamp((.180-dx)/.003),clamp((.120-dz)/.003));
   h=g.h+mix(.00025,.00230,t);
 }
 // Real plywood refuge base and dedicated separate exit ramp.
 if(x>=P.x-.060&&x<=P.x+.060&&Math.abs(z-P.z)<=.0625)h=Math.max(h,.005);
 else if(x>=P.x-.090&&x<P.x-.060&&z>=P.z+.011&&z<=P.z+.045)h=Math.max(h,.005*clamp((x-(P.x-.09))/.03));
 // The pressure-board support, 5mm actual top, and its approach wedge.
 if(Math.abs(z-A.lever[1])<=.012 && x>=A.lever[0]-.028&&x<=A.lever[0]+.0255)h=Math.max(h,.005*clamp((x-(A.lever[0]-.028))/.0125));
 // Sofa cloth geometric support is shared with stage-view. Only active
 // visible cloth receives the micro projection; no fabricated support.
 let clothActive=q.live?!!(q.flip>.02):(q.t>=88&&q.t<403);
 if(clothActive&&x>=-3.865&&x<=-3.785){
   const u=clamp((x+3.865)/.080),width=.050+.025*u*u,v=(z-.35)/width+.5;
   if(v>=0&&v<=1){
    const edge=Math.pow(Math.abs(v-.5)*2,3),pressed=q.live?!!q.live.pawPressed:(q.t>=110&&q.t<380),tension=q.live?!!q.live.beltPath:(q.t>=95&&q.t<380);
    h=Math.max(h,D.floorHeight([x,z])+.0013+.0044*u+(pressed?.0002:.005)*Math.sin(u*Math.PI/2)*edge+(tension?0:.0025)*Math.sin(Math.PI*u)*(1-edge));
   }
 }
 // The second mechanism has a real raised rail slope, not world floor.
 const second=q.live?.second;
 if(second?.active&&['slipping','risk','pushing','safe','unwinding','marked','flipping','flipped','hauling','loaded'].includes(second.stage)&&x>=3.625&&x<=3.656&&Math.abs(z-(1.307+(x-3.47)*(.251/.562)))<.035)h=Math.max(h,.006*clamp((3.656-x)/.031));
 // A seated token sits on the real recess bottom, not the rubber top.
 if(/^slot[0-2]$/.test(mode)){
  const i=+mode[4],p=A.slot[i];if(Math.hypot(x-p[0],z-p[1])<=.00598)return g.h+.001225;
 }
 if(mode==='refugeBase'&&x>=P.x-.092&&x<=P.x+.062&&Math.abs(z-P.z)<.065)return D.floorHeight([x,z]);
 return h;
}
function hull(points){
 const p=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(p.length<3)return p;
 const a=[],b=[];for(const v of p){while(a.length>1&&cross(a.at(-2),a.at(-1),v)<=0)a.pop();a.push(v)}
 for(let i=p.length-1;i>=0;i--){const v=p[i];while(b.length>1&&cross(b.at(-2),b.at(-1),v)<=0)b.pop();b.push(v)}
 return a.slice(0,-1).concat(b.slice(0,-1));
}
function strength(gap,maxGap=.0075){
 // No tight contact on a lifted foot. General small indirect shadow
 // fades over a few mm, exactly zero by the measured cutoff.
 if(gap>=maxGap)return 0;
 const t=1-clamp(gap/maxGap);return t*t;
}
function projectDetailed(D,L,worldVertices,q,mode,near=.0018,maxGap=.0075){
 let gmin=Infinity,pts=[];
 for(const v of worldVertices){const ground=supportAt(D,L,v[0],v[2],q,mode),gap=v[1]-ground;if(gap<gmin)gmin=gap;pts.push([v[0],v[2],gap]);}
 if(!Number.isFinite(gmin))return {valid:false,reason:'noVertices',gap:gmin};
 if(gmin<-.0012)return {valid:false,reason:'penetration',gap:gmin};
 if(gmin>maxGap)return {valid:false,reason:'lifted',gap:gmin};
 let plane=pts.filter(p=>p[2]<=gmin+near).map(p=>[p[0],p[1]]);
 let poly=hull(plane);
 if(poly.length<3){
  // A cylinder tangent can give two or a single sampled sole vertex.
  // Expand by 0.25mm (sub-millimetre ambient contact, not collision).
  const r=.00025;plane=plane.flatMap(p=>[[p[0]-r,p[1]],[p[0]+r,p[1]],[p[0],p[1]-r],[p[0],p[1]+r]]);poly=hull(plane);
 }
 if(poly.length<3)return {valid:false,reason:'degenerate',gap:gmin};
 if(poly.length>16){let s=[];for(let i=0;i<16;i++)s.push(poly[Math.floor(i*poly.length/16)]);poly=s}
 return {valid:true,gap:gmin,poly};
}
function project(...args){const p=projectDetailed(...args);return p.valid?p:null;}
function create(T,scene,world,view,D,L,options={}){
 const maxVertices=15000,pos=new Float32Array(maxVertices*3),alpha=new Float32Array(maxVertices);
 const geom=new T.BufferGeometry(),pa=new T.BufferAttribute(pos,3),aa=new T.BufferAttribute(alpha,1);pa.setUsage(T.DynamicDrawUsage);aa.setUsage(T.DynamicDrawUsage);geom.setAttribute('position',pa);geom.setAttribute('contactAlpha',aa);geom.setDrawRange(0,0);
 const material=new T.ShaderMaterial({
  transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false,
  vertexShader:'attribute float contactAlpha; varying float vContact; void main(){vContact=contactAlpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'varying float vContact; void main(){gl_FragColor=vec4(.050,.044,.035,clamp(vContact,0.,.80));}'});
 const mesh=new T.Mesh(geom,material);mesh.name='EP01_microContactAmbient';mesh.renderOrder=-20;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.userData.nonSolidDecal=true;mesh.raycast=()=>{};
 scene.add(mesh);
 let suppressedActors=new Set(),sampleCache=new WeakMap(),staticSources=null,count=0,stats={shadows:0,soles:0,body:0,props:0,static:0,vertices:0,lifted:0,penetrating:0,sourceGaps:[]};const v=new T.Vector3();
 function allVisible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
 function isOpaque(o){const m=Array.isArray(o.material)?o.material:[o.material];return m.some(x=>x&&(!x.transparent||x.opacity>.45))}
 function sourceSamples(o){
  const g=o.geometry,a=g?.attributes?.position;if(!a)return null;
  let s=sampleCache.get(g);if(s&&s.a===a)return s.ids;
  // At most 192 regularly distributed vertices, plus local extrema. Static
  // props and individual shoes are tiny; samples follow their actual matrices.
  const set=new Set();let step=Math.max(1,Math.floor(a.count/176));for(let i=0;i<a.count;i+=step)set.add(i);
  const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],ids=[0,0,0,0,0,0];
  for(let i=0;i<a.count;i++){let p=[a.getX(i),a.getY(i),a.getZ(i)];for(let j=0;j<3;j++){if(p[j]<bounds[j]){bounds[j]=p[j];ids[j]=i}if(p[j]>bounds[j+3]){bounds[j+3]=p[j];ids[j+3]=i}}}
  ids.forEach(i=>set.add(i));s={a,ids:[...set]};sampleCache.set(g,s);return s.ids;
 }
 function vertices(group){
  if(!group||!allVisible(group))return [];
  const out=[];group.updateWorldMatrix(true,true);
  group.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.userData.nonSolidDecal||!allVisible(o)||!isOpaque(o))return;
   const a=o.geometry?.attributes?.position;if(!a)return;for(const i of sourceSamples(o)||[]){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);out.push([v.x,v.y,v.z])}
  });
  return out;
 }
 function triangle(a,b,c){if(count+3>maxVertices)return;for(const p of [a,b,c]){pos[count*3]=p[0];pos[count*3+1]=p[1];pos[count*3+2]=p[2];alpha[count]=p[3];count++}}
 function shadow(poly,gap,q,mode,kind,amount,cam){
  let power=strength(Math.max(0,gap),kind==='static'?.004:.008);if(!power)return;
  const center=[poly.reduce((s,p)=>s+p[0],0)/poly.length,poly.reduce((s,p)=>s+p[1],0)/poly.length];
  const distance=cam?Math.hypot(cam.position.x-center[0],cam.position.z-center[1],cam.position.y-supportAt(D,L,center[0],center[1],q,mode)):0;
  // For human-scale distant views, tiny projected AO becomes subpixel.
  const fade=kind==='static'?clamp((5-distance)/2):clamp((2.7-distance)/1.1);if(fade<.02)return;
  const penumbra=(kind==='static'?.0020:.00085)+Math.max(0,gap)*.48,core=amount*power*fade;
  function point(p,expand,alpha){
   let dx=p[0]-center[0],dz=p[1]-center[1],len=Math.hypot(dx,dz)||1;
   const x=p[0]+dx/len*expand,z=p[1]+dz/len*expand;
   // Shadow is within 60 um of the actual named support, not on a
   // global billboard. Each vertex conforms to an actual sloped surface.
   let cy=supportAt(D,L,x,z,q,mode)+.00006;
   // Seated disc AO is confined to the real circular recess, not over
   // the rubber edge. Reject geometry outside the bore.
   if(/^slot[0-2]$/.test(mode)){const a=D.anchors.slot[+mode[4]],r=Math.hypot(x-a[0],z-a[1]);if(r>.00595)alpha=0;}
   return[x,cy,z,alpha];
  }
  // Keep projected triangles from bridging a discontinuous higher/lower
  // support (pad border, recess, ramp edge). The decal is intentionally
  // conservative: discard mismatched centroid/edge midpoints, never paint
  // a curtain through free air to imitate contact.
  function onSupport(a,b,c){
   for(const w of [[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5]]){
    const x=w[0]*a[0]+w[1]*b[0]+w[2]*c[0],z=w[0]*a[2]+w[1]*b[2]+w[2]*c[2],y=w[0]*a[1]+w[1]*b[1]+w[2]*c[1];
    if(Math.abs(y-supportAt(D,L,x,z,q,mode)-.00006)>.00036)return;
   }
   triangle(a,b,c);
  }
  const c=point(center,0,core*.66);for(let j=0;j<poly.length;j++){
   let a=poly[j],b=poly[(j+1)%poly.length],A=point(a,0,core),B=point(b,0,core),A1=point(a,penumbra*.55,core*.43),B1=point(b,penumbra*.55,core*.43),A2=point(a,penumbra,0),B2=point(b,penumbra,0);
   onSupport(c,A,B);onSupport(A,A1,B);onSupport(B,A1,B1);onSupport(A1,A2,B1);onSupport(B1,A2,B2);
  }
  stats.shadows++;stats[kind]++;
 }
 function drawGroup(group,q,mode,kind,amount,cam,near=.0018,maxGap=.0075){
   const p=projectDetailed(D,L,vertices(group),q,mode,near,maxGap);if(Number.isFinite(p.gap)&&stats.sourceGaps.length<50)stats.sourceGaps.push({name:group.name||'unnamed',kind,gapMm:Math.round(p.gap*1e6)/1e3,valid:p.valid,reason:p.reason||'contact'});if(p.valid)shadow(p.poly,p.gap,q,mode,kind,amount,cam);else if(p.reason==='lifted')stats.lifted++;else if(p.reason==='penetration')stats.penetrating++;
 }
 function supportStatic(q){
   const stage=view.stage,find=n=>stage.getObjectByName(n),list=[];
   const p=find('pressure_moulded_pad_base');if(p)list.push({o:p,mode:'padBase'});
   const r=find('A15.05_Refuge');if(r){const b=r.children.find(o=>o.isMesh);if(b)list.push({o:b,mode:'refugeBase'});}
   const cup=find('A15.06_Cup');if(cup){const b=cup.children.find(o=>o.isMesh);if(b)list.push({o:b,mode:'floor'})}
   // Actual static small timber supports which meet the floor. Don't paint
   // a black rectangle under the whole elevated sofa frame.
   const cav=view.cavity;
   if(cav){const B=new T.Box3(),S=new T.Vector3();cav.updateWorldMatrix(true,true);cav.traverse(o=>{if(o.isMesh&&!o.userData.nonSolidDecal&&isOpaque(o)){o.geometry.computeBoundingBox();B.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);B.getSize(S);const x=(B.min.x+B.max.x)/2,z=(B.min.z+B.max.z)/2,g=B.min.y-D.floorHeight([x,z]);if(g>=-.0008&&g<=.0014&&S.x>.006&&S.z>.006&&S.x*S.z<.018&&S.y>.002)list.push({o,mode:'floor'})}})}
   return list.slice(0,14).map(x=>({...x,footprint:project(D,L,vertices(x.o),q,x.mode,.0014,.004)})).filter(x=>x.footprint);
 }
 function drawSole(id,foot,q,cam){
  if(!foot)return;const shoe=foot.children.find(o=>o.isMesh&&/ shoe$| sandal$/.test(o.name)&&allVisible(o));
  if(shoe){drawGroup(shoe,q,'actor','soles',.58,cam,.0013,.0075);return}
  // A physically detached shoe is not still a shadow on owner's foot.
  const bare=Object.values(view.shoes||{}).find(s=>s.foot===foot&&s.bare&&allVisible(s.bare))?.bare;
  if(bare)drawGroup(bare,q,'actor','soles',.47,cam,.0015,.0065);
 }
 function update(camera,q=view.last?.()){
   if(!q||!q.players)return stats;count=0;stats={shadows:0,soles:0,body:0,props:0,static:0,vertices:0,lifted:0,penetrating:0,sourceGaps:[]};
   if(!staticSources)staticSources=supportStatic(q);
   for(const x of staticSources)shadow(x.footprint.poly,x.footprint.gap,q,x.mode,'static',.44,camera);
   for(const id of D.ids||[]){if(suppressedActors.has(id))continue;const a=view.actors[id],p=q.players[id];if(!a||!p)continue;
    if(camera&&Math.hypot(camera.position.x-p.p[0],camera.position.z-p.p[1])>2.9)continue;
    const rig=view.cast.native(a);drawSole(id,rig.footL,q,camera);drawSole(id,rig.footR,q,camera);
    // Kneel/sit/prone contacts use the actual calf, thigh and articulated
    // hand mesh (not a circular decal at the controller's hand target).
    if(['floorPress','prone','kneelPress','kneel','sit'].includes(p.kind)){
     const model=rig.footL?.parent;
     for(const side of ['L','R']){const calf=model?.getObjectByName('calf.'+side),thigh=model?.getObjectByName('thigh.'+side);
      if(calf)drawGroup(calf,q,'actor','body',.22,camera,.0010,.0033);
      if(thigh)drawGroup(thigh,q,'actor','body',.18,camera,.0010,.0030);
     }
     if(p.hand){const marker=p.hand==='L'?rig.handL:rig.handR,hand=marker?.parent;if(hand)drawGroup(hand,q,'actor','body',.29,camera,.0008,.0031);}
    }
   }
   const s=view.spool;if(s)drawGroup(s,q,'floor','props',.49,camera,.0014,.0060);
   for(let i=0;i<3;i++){
    const loaded=i===0?q.live?.chipState:i===1?q.live?.second?.state:q.live?.third?.state;
    if(loaded==='held')continue;const c=view.chipGroups[i];if(c)drawGroup(c,q,q.chips?.[i]?'slot'+i:'floor','props',.44,camera,.0016,.0055);
   }
   const key=view.key;if(key?.visible&&!q.live?.final?.holder&&!q.live?.final?.inserted&&q.key!=='inserted')drawGroup(key,q,'floor','props',.32,camera,.0014,.0042);
   for(const s of Object.values(view.shoes||{}))if(s.prop?.visible)drawGroup(s.prop,q,'floor','props',.34,camera,.0014,.0050);
   geom.setDrawRange(0,count);if(count){if(pa.addUpdateRange){pa.clearUpdateRanges();aa.clearUpdateRanges();pa.addUpdateRange(0,count*3);aa.addUpdateRange(0,count);}pa.needsUpdate=aa.needsUpdate=true;}stats.vertices=count;return stats;
 }
 // Scene hook: only runs for visible actual frames, never adds work to QA
 // controller step() or forces a second renderer/shadow-map pass.
 function attach(){if(world.root.userData.ep01MicroContact)return world.root.userData.ep01MicroContact;const previous=scene.onBeforeRender;
  scene.onBeforeRender=function(renderer,s,camera,renderTarget){previous?.call(this,renderer,s,camera,renderTarget);if(mesh.visible){if(camera.position.y>.65){geom.setDrawRange(0,0);stats.skipped='human-camera';}else update(camera);}};
  const api={mesh,update,setSuppressedActors(ids){suppressedActors=new Set(ids||[]);},stats:()=>({...stats}),detach(){scene.onBeforeRender=previous;scene.remove(mesh);geom.dispose();material.dispose();delete world.root.userData.ep01MicroContact;}};
  world.root.userData.ep01MicroContact=api;return api;
 }
 return {mesh,update,stats:()=>({...stats}),attach};
}
const api={create,supportAt,hull,strength,project,projectDetailed};
if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01MicroContact=api;
})(globalThis);
