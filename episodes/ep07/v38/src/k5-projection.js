(function(global){'use strict';
const ease=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function makeMemory(T){
 const S=new T.Scene();S.background=new T.Color(0x5d5555);S.fog=new T.Fog(0x5d5555,7,19);
 const C=new T.PerspectiveCamera(42,1.18/.86,.1,26);C.position.set(3.45,2.18,5.7);C.lookAt(.05,1.38,.25);
 const material=(c,r=.7,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const cloth=material(0xeee9df,.84),lining=material(0xd0c5b4,.91),seam=material(0xbeb3a2,.85),skin=material(0xdab09b,.75),stage=material(0x86715d,.83),curtain=material(0x5d4047,.94);
 const phoneCase=material(0x3a4443,.43),phoneLens=material(0x182021,.19,.2),phoneScreen=material(0x566161,.31);
 const box=(parent,w,h,d,x,y,z,mat,name)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),mat);q.position.set(x,y,z);q.name=name;parent.add(q);return q;};
 box(S,5.8,.20,3.8,0,.10,-.7,stage,'memory stage platform');
 for(let i=0;i<19;i++)box(S,5.80,.012,.194,0,.206,-2.55+i*.20,stage,'actual stage plank');
 box(S,7.8,.12,8.8,0,-.06,1.2,material(0x776d64,.88),'auditorium aisle');
 for(let i=0;i<22;i++){const x=-3.65+i*.35;const q=new T.Mesh(new T.CylinderGeometry(.18,.23,4.0,8,1,false,0,Math.PI*2),curtain);q.position.set(x,2,-2.85);S.add(q);}
 const sky=new T.HemisphereLight(0xffeddf,0x69616a,1.65);S.add(sky);
 const key=new T.DirectionalLight(0xffead2,2.2);key.position.set(-2.8,5.1,4.4);S.add(key);
 const rim=new T.DirectionalLight(0xdde4f2,1.0);rim.position.set(3.4,3.8,-4);S.add(rim);
 if(typeof global.createCast!=='function')throw Error('Native source rig missing');
 // Detached memory actors are never registered with EP07Characters/game roster.
 // Mother uses a generic adult woman resident rig as a placeholder, NOT an
 // assertion that the named resident is the mother or a source-accurate likeness.
 const cast=global.createCast({T,g(parent,x=0,y=0,z=0,n=''){const g=new T.Group();g.position.set(x,y,z);g.name=n;parent?.add(g);return g;},live(root){root.userData.memoryOnly=true;}});
 const ch=cast(S,'cheng'),mother=cast(S,'dyer');ch.root.name='memory_cheng_costume_study';mother.root.name='memory_mother_adult_base_placeholder';
 ch.root.userData.gameIdentity=false;mother.root.userData.gameIdentity=false;
 const model=ch.root.getObjectByName('local rig'),hips=model.getObjectByName('hips'),chest=model.getObjectByName('chest');
 if(!hips||!chest)throw Error('Native rig unavailable');
 ch.root.traverse(o=>{if(o.isMesh&&/cheng\/(seat|jacket|[LR] (upper leg|lower leg|jacket sleeve|cuff|articulated trousers|articulated sleeve))|bracelet\//.test(o.name))o.visible=false;});
 // Tailored dress shell: physical fabric with elliptical fitted bodice, waist
 // and flared panels. Side pocket is a real cut in the skirt shell, with
 // recessed lining. No painted fake pocket or white recolour of original outfit.
 function loft(parent,rows,open,name,mat){const N=64,P=[],I=[],uv=[];
  for(let i=0;i<rows.length;i++){const [y,w,d,fold]=rows[i];for(let j=0;j<=N;j++){const a=j/N*Math.PI*2,r=1+fold*(.62*Math.cos(10*a+i*.09)+.38*Math.cos(17*a+i*.18));P.push(w*r*Math.cos(a),y,d*r*Math.sin(a));uv.push(j/N,i/(rows.length-1));}}
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<N;j++){if(open&&open(i,j,N))continue;const n=i*(N+1)+j;I.push(n,n+1,n+N+1,n+1,n+N+2,n+N+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals();const q=new T.Mesh(g,mat);q.name=name;q.material.side=T.DoubleSide;parent.add(q);return q;}
 const bodice=loft(chest,[[-.055,.14,.10,.01],[.08,.145,.105,.01],[.25,.16,.116,.015],[.39,.17,.104,.012],[.435,.132,.080,.01]],null,'white dress fitted bodice',cloth);
 const skirtRows=[[.035,.147,.102,.01],[-.035,.175,.123,.025],[-.11,.202,.151,.04],[-.205,.235,.174,.055],[-.30,.261,.191,.065],[-.49,.31,.235,.10],[-.70,.34,.269,.12]];
 const skirt=loft(hips,skirtRows,(i,j,N)=>i>=2&&i<=3&&j>=30&&j<=33,'white dress flared skirt true pocket opening',cloth);
 const pocket=new T.Group();pocket.name='right side sewn pocket lining and mouth';hips.add(pocket);
 const mouth=new T.Object3D();mouth.name='actual pocket mouth hand target';mouth.position.set(-.232,-.175,.005);pocket.add(mouth);
 const pouch=box(pocket,.025,.16,.065,-.203,-.19,0,lining,'recessed sewn pocket pouch');pouch.rotation.z=-.12;
 for(const z of [-.040,.040]){const pipe=new T.Mesh(new T.CylinderGeometry(.004,.004,.16,7),seam);pipe.position.set(-.223,-.183,z);pipe.rotation.z=-.16;pocket.add(pipe);}
 for(const s of ['L','R']){const strap=box(chest,.035,.10,.15,s==='L'?.115:-.115,.442,0,cloth,'shoulder strap');strap.rotation.z=s==='L'?-.19:.19;
   // Original native limbs retain joints and hands, only dress costume skin
   // shell replaces the opaque sleeve geometry.
   const arm=model.getObjectByName('upper arm.'+s),fore=model.getObjectByName('forearm.'+s),calf=model.getObjectByName('calf.'+s);
   const limb=(parent,r0,r1,len,m,name)=>{const g=new T.CylinderGeometry(r0,r1,len,14);const q=new T.Mesh(g,m);q.position.y=-len/2;q.name=name;parent.add(q);};
   if(arm&&fore){limb(arm,.048,.036,.312,skin,'bare upper arm');limb(fore,.037,.027,.265,skin,'bare forearm');}
   if(calf){limb(calf,.049,.029,.425,skin,'visible lower leg');}
 }
 // Physical 153x72mm handset; held at the adult rig's actual right hand mark.
 const phone=new T.Group();phone.name='memory actual smartphone';mother.handR.add(phone);phone.position.set(0,.005,0);phone.rotation.x=Math.PI/2;
 box(phone,.153,.072,.0095,0,0,0,phoneCase,'phone shell');
 box(phone,.146,.066,.001,.0,0,-.0055,phoneScreen,'phone screen');
 box(phone,.035,.028,.003,-.052,.015,.0065,phoneLens,'camera module');
 for(const x of [-.061,-.047]){let q=new T.Mesh(new T.CylinderGeometry(.005,.005,.003,16),phoneLens);q.rotation.x=Math.PI/2;q.position.set(x,.015,.009);phone.add(q);}
 ch.root.position.set(.05,.212,-.68);mother.root.position.set(-1.25,0,2.0);mother.root.rotation.y=Math.PI-.25;
 const state={time:0,pocketError:null,clapError:null,phoneHeight:null};
 function target(actor,which,world){actor.root.updateWorldMatrix(true,true);actor.target(which,actor.root.worldToLocal(world.clone()));}
 function animate(time){const t=clamp(time,0,15);state.time=t;ch.root.rotation.y=-.28+1.12*ease((t-4.6)/4.4);
  ch.target('L',null);ch.target('R',null);ch.pose('idle',t,1,0,false);ch.root.updateWorldMatrix(true,true);
  const reveal=ease((t-5.1)/2.4);
  if(reveal>.001){const q=mouth.getWorldPosition(new T.Vector3()),R=ch.handR.getWorldPosition(new T.Vector3()).lerp(q,reveal);target(ch,'R',R);ch.pose('idle',t,1,0,false);ch.root.updateWorldMatrix(true,true);state.pocketError=ch.handR.getWorldPosition(new T.Vector3()).distanceTo(q);}else state.pocketError=null;
  // Phone raised to eye level for the turn, then lowered in the same held hand.
  mother.target('L',null);mother.target('R',null);mother.pose('hold',t,1,0,false);mother.root.updateWorldMatrix(true,true);
  const lower=ease((t-6.3)/1.2),rh=new T.Vector3(-.17,1.54-.46*lower,.33+.03*lower);mother.target('R',rh);mother.pose('idle',t,1,0,false);mother.root.updateWorldMatrix(true,true);
  const clap=lower*.5*(1+Math.cos((t-8.4)*Math.PI*1.65));if(lower>.01){const wrist=mother.handR.getWorldPosition(new T.Vector3()),p=mother.handL.getWorldPosition(new T.Vector3()).lerp(wrist,clamp(clap,0,1));target(mother,'L',p);mother.pose('idle',t,1,0,false);mother.root.updateWorldMatrix(true,true);state.clapError=mother.handL.getWorldPosition(new T.Vector3()).distanceTo(wrist);}else state.clapError=null;
  state.phoneHeight=phone.getWorldPosition(new T.Vector3()).y;S.updateMatrixWorld(true);return {...state};
 }
 animate(0);return {scene:S,camera:C,animate,state,actors:[ch.root,mother.root],ch,mother,mouth,skirt,bodice,phone,placeholderMother:true};
}
function create(T,parent,baffle,options={}){
 if(!parent?.isObject3D||!baffle?.isObject3D)throw Error('Actual bridge and baffle required');
 const w=1.18,h=.86,root=new T.Group();root.name='V61 fixed physical bridge observation glass';root.position.set(1.32,1.61,.86);root.rotation.y=-Math.PI/2;parent.add(root);
 const steel=new T.MeshStandardMaterial({color:0x576266,roughness:.55,metalness:.62}),rubber=new T.MeshStandardMaterial({color:0x252c2d,roughness:.92});
 const glass=new T.MeshPhysicalMaterial({name:'V61 physical observation glass IOR 1.5',color:0xd1e4df,roughness:.105,metalness:0,ior:1.5,clearcoat:.24,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide});
 const box=(w,h,d,x,y,z,m,n)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.name=n;q.castShadow=!m.transparent;q.receiveShadow=true;root.add(q);return q};
 const pane=box(w,h,.013,0,0,0,glass,'actual fixed marine glazing');
 const gripGroup=new T.Group();gripGroup.name='existing baffle real left-hand grip';baffle.add(gripGroup);gripGroup.position.set(-.43,.34,-.055);
 for(const x of [-.09,.09]){const q=new T.Mesh(new T.BoxGeometry(.034,.035,.075),steel);q.position.set(x,0,-.029);gripGroup.add(q);}
 const grip=new T.Mesh(new T.CylinderGeometry(.016,.016,.18,12),steel);grip.rotation.z=Math.PI/2;grip.position.z=-.067;gripGroup.add(grip);
 const gripTarget=new T.Object3D();gripTarget.name='left palm contact on actual baffle handle';gripTarget.position.z=-.076;gripGroup.add(gripTarget);
 for(const s of [-1,1]){box(w+.08,.046,.048,0,s*(h/2+.023),0,steel,'continuous frame');box(.046,h+.08,.048,s*(w/2+.023),0,0,steel,'continuous frame');box(.018,h,.024,s*(w/2-.008),0,0,rubber,'actual rubber seal');box(.054,.24,.078,s*(w/2+.023),-.56,-.04,steel,'rail post mount');}
 // Actual frame retains its supporting rail bracket. It stays on same bridge
 // segment and its main aperture is outside the 2m walk corridor.
 const uniforms={mapTex:{value:null},strength:{value:0}};
 const mat=new T.ShaderMaterial({name:'V61 finite glass memory projection',transparent:true,depthWrite:false,depthTest:true,side:T.FrontSide,uniforms,
  vertexShader:'varying vec2 vUV; varying vec3 vN; varying vec3 vV; void main(){vUV=uv; vec4 p=modelViewMatrix*vec4(position,1.);vV=-p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
  fragmentShader:'uniform sampler2D mapTex; uniform float strength; varying vec2 vUV; varying vec3 vN; varying vec3 vV; void main(){vec4 s=texture2D(mapTex,vUV);float f=pow(1.-max(0.,dot(normalize(vN),normalize(vV))),4.);float edge=smoothstep(0.,.022,min(min(vUV.x,vUV.y),min(1.-vUV.x,1.-vUV.y)));gl_FragColor=vec4(s.rgb,edge*strength*(.52+.27*f));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 // shader overlay is on the actual inward face, depth-tested by physical
 // pane frame/bridge/baffle; never a freestanding monitor or world actor.
 const image=new T.Mesh(new T.PlaneGeometry(w-.035,h-.035),mat);image.name='finite transparent film-free memory on physical pane';image.position.z=.0085;image.castShadow=false;image.renderOrder=3;image.visible=false;root.add(image);
 let memory=null,rt=null,active=false,inside=false,rendering=false,time=0,alpha=0,last=-Infinity,disposed=false,count=0;
 const state={eligible:false,rendered:false,time:0,alpha:0,draws:0,windowSide:'inward',mother:'generic adult base placeholder; not verified likeness'};
 function release(){if(rt){rt.dispose();rt=null;uniforms.mapTex.value=null;}if(memory){const g=new Set(),m=new Set();memory.scene.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(q=>m.add(q));});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());memory=null;}last=-Infinity;}
 function close(){active=false;image.visible=false;uniforms.strength.value=0;state.eligible=state.rendered=false;state.alpha=0;release();}
 function update(s={}){
  if(disposed)return false;const local=Number(s.local);const allowed=s.director===true&&s.station===5&&s.variant==='v3'&&s.docked===true&&Number.isFinite(local)&&local>=0&&local<15;
  if(!allowed){close();return false;}
  // The existing real flap angle owns optical strength; lower it and the
  // projected content naturally withdraws, leaving clear physical glass.
  const angle=Math.abs(baffle.rotation.x),hood=1-ease(clamp(angle/(Math.PI*.46),0,1));
  alpha=ease(local/.8)*hood;time=local;active=alpha>.001;state.eligible=active;state.time=time;state.alpha=alpha;uniforms.strength.value=alpha;image.visible=active;return active;
 }
 function allowedEye(camera){root.updateWorldMatrix(true,false);const eye=root.worldToLocal(camera.getWorldPosition(new T.Vector3()));return eye.z>.08&&eye.length()<9;}
 // An actual RTT only when the bounded pane is drawn by the main scene.
 // Water/reflection passes never allocate or render the memory recursively.
 const frustum=new T.Frustum(),clip=new T.Matrix4();
 image.onBeforeRender=(r,S,camera)=>{
  if(!active||disposed||rendering||!allowedEye(camera)){uniforms.strength.value=0;return;}
  uniforms.strength.value=alpha;
  if(r.getRenderTarget()!==null){uniforms.strength.value=0;return;}
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(clip);if(!frustum.intersectsObject(image)){uniforms.strength.value=0;return;}
  if(!memory)memory=makeMemory(T);
  if(!rt){rt=new T.WebGLRenderTarget(512,374,{depthBuffer:true,stencilBuffer:false,type:T.UnsignedByteType});rt.texture.colorSpace=T.SRGBColorSpace;uniforms.mapTex.value=rt.texture;}
  if(Math.abs(time-last)<1/15&&state.rendered)return;
  const vp=new T.Vector4(),sc=new T.Vector4();r.getViewport(vp);r.getScissor(sc);const old=r.getRenderTarget(),test=r.getScissorTest(),xr=r.xr?.enabled,shadow=r.shadowMap?.autoUpdate,shadowEnabled=r.shadowMap?.enabled,shadowNeeded=r.shadowMap?.needsUpdate,auto=r.autoClear;
  rendering=true;try{if(r.xr)r.xr.enabled=false;if(r.shadowMap){r.shadowMap.autoUpdate=false;r.shadowMap.enabled=false;}r.autoClear=true;r.setRenderTarget(rt);r.setViewport(0,0,512,374);r.setScissorTest(false);memory.animate(time);r.clear();r.render(memory.scene,memory.camera);last=time;state.rendered=true;state.draws=++count;}
  finally{r.setRenderTarget(old);r.setViewport(vp);r.setScissor(sc);r.setScissorTest(test);r.autoClear=auto;if(r.xr)r.xr.enabled=xr;if(r.shadowMap){r.shadowMap.autoUpdate=shadow;r.shadowMap.enabled=shadowEnabled;r.shadowMap.needsUpdate=shadowNeeded;}rendering=false;}
 };
 function dispose(){close();disposed=true;root.removeFromParent();gripGroup.removeFromParent();}
 return {root,pane,image,baffle,gripTarget,update,close,dispose,allowedEye,state:()=>({...state,allocated:!!rt,memoryCreated:!!memory,active}),dimensions:[w,h,.013],scope:'detached memory only; no third gameplay identity'};
}
global.EP07V61MemoryProjection={create,makeMemory};
})(typeof window!=='undefined'?window:globalThis);
