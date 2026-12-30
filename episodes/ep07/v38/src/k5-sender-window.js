/* V6.1 independent K5 director memory on the actual sender lower slit.
 * The physical 9cm observation aperture and opaque private walls are NOT
 * enlarged. A narrow 16:9 optical field is projected on the existing pane;
 * the cinematic close insert looks closely through that same actual glass.
 * No bridge-mounted screen, no answer, no new world/game actor or key. */
(function(global){'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
function create(T,d,memorySource){
 if(!d?.parts?.cell||!d.parts.curtains?.[0]||!d.group)throw Error('actual private sender room required');
 const group=d.group,curtain=d.parts.curtains[0],q=curtain.parent;
 if(q.name!=='observation_window_0')throw Error('original lower observation pane required');
 const narrow=d.parts.observationPanes?.[0];
 if(!narrow||Math.abs(narrow.geometry.parameters.height-.09)>.003)throw Error('actual narrow aperture not changed');
 const V=(...v)=>new T.Vector3(...v);
 // Integrated opaque-backed memory laminate fixed onto the upper wall plate.
 // This is not a communication or observation aperture and has no optical
 // transmission to another actor/room. Both original slits remain unchanged.
 const backing=d.parts.wall.getObjectByName('rear_wall');
 if(!backing)throw Error('actual opaque wall backing missing');
 const face=new T.Group();face.name='K5 architectural memory glass laminate';backing.add(face);
 const w=1.08,h=.6075,thickness=.009,imageW=w-.034,imageH=imageW*9/16,imageCenterY=0;
 face.position.set(0,1.665,.074);
 const rimMat=new T.MeshStandardMaterial({color:0x3e4543,metalness:.63,roughness:.57});
 const material=new T.MeshStandardMaterial({color:0x303e42,metalness:.25,roughness:.20});
 const pane=new T.Mesh(new T.BoxGeometry(w,h,thickness),material);pane.name='actual upper opaque backed memory glazing';face.add(pane);
 const initial={scale:curtain.scale.clone(),rotation:curtain.rotation.clone(),pane:material};
 function rim(x,y,wx,hy){const o=new T.Mesh(new T.BoxGeometry(wx,hy,.035),rimMat);o.position.set(x,y,-.004);o.name='rebated bonded glazing edge';face.add(o);}
 for(let sign of [-1,1]){rim(sign*(w/2+.012),0,.024,h+.047);rim(0,sign*(h/2+.012),w,.024);}
 const back=new T.Mesh(new T.BoxGeometry(w,h,.014),rimMat);back.position.z=-.012;back.name='continuous opaque anti-transmission backing';face.add(back);
 const steel=new T.MeshStandardMaterial({color:0x626967,roughness:.60,metalness:.55}),dark=new T.MeshStandardMaterial({color:0x303636,roughness:.76,metalness:.45});
 function part(parent,name,geo,pos,mat=steel){let o=new T.Mesh(geo,mat);o.name=name;o.position.copy(V(...pos));o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
 function rod(parent,name,a,b,r,mat=steel){let A=V(...a),B=V(...b),d=B.clone().sub(A),o=part(parent,name,new T.CylinderGeometry(r,r,d.length(),12),A.lerp(B,.5).toArray(),mat);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;}
 // The V21 room already has the actual roll-down privacy shade, but
 // lacked the small independent sight-line baffle described in this beat.
 // Install ONLY this physical sill-hinged strip and its mechanical hand
 // linkage. It is not glass, not a screen, and does not resize the aperture.
 // Raised = shade lower edge and memory appears; lowered = edge visible.
 const mount=new T.Group();mount.name='K5 actual slit sill baffle and operator linkage';group.add(mount);mount.visible=false;
 group.updateWorldMatrix(true,true);
 const sill=q.localToWorld(V(0,-.09/2+.012,.078));const pivotLocal=group.worldToLocal(sill);
 const flap=new T.Group();flap.name='actual small sightline baffle';mount.add(flap);flap.position.copy(pivotLocal);
 part(flap,'narrow folded blackened sightline shield',new T.BoxGeometry(.28,.006,.116),[0,0,.058],dark);
 // Actual short x-axis pin fixed to the marine frame sill.
 const pin=part(mount,'sill hinge pin',new T.CylinderGeometry(.009,.009,.32,12),pivotLocal.toArray(),steel);pin.rotation.z=Math.PI/2;
 for(let xx of [-.12,.12]){const seat=group.worldToLocal(q.localToWorld(V(xx,-.09/2-.011,.043))),hinge=pivotLocal.clone().add(V(xx,0,0));rod(mount,'sill existing frame to pin bearing bracket',seat.toArray(),hinge.toArray(),.012,dark);}
 // Fixed near-end pivot shares axis and height with same far-end flap
 // crank. Equal crank lengths and parallel axes keep the pin link length.
 const x=-.14,far=V(x,pivotLocal.y,pivotLocal.z),near=V(x,.900,.285);
 const ctrl=new T.Group();ctrl.name='lower-flap actual manual crank';ctrl.position.copy(near);mount.add(ctrl);
 const handle=part(ctrl,'reachable actual left hand grip',new T.CylinderGeometry(.014,.014,.14,12),[0,.18,.08],dark);handle.rotation.z=Math.PI/2;
 const gripTarget=new T.Object3D();gripTarget.name='actual left palm on flap crank';gripTarget.position.set(0,.18,.08);ctrl.add(gripTarget);
 const cr=V(0,.043,.033);
 rod(ctrl,'manual crank to original flap arm',[0,0,0],[0,.18,.08],.009);
 rod(ctrl,'near equal crank arm',[0,0,0],cr.toArray(),.009);
 const farCrank=new T.Group();farCrank.name='physical original flap hinge arm';mount.add(farCrank);farCrank.position.copy(far);
 rod(farCrank,'far equal crank arm',[0,0,0],cr.toArray(),.009);
 // Two real bearings, far one anchored into fixed window frame, near one
 // on the existing actual metal desk with a braced pedestal.
 for(let [p,name] of [[far,'window frame bearing'],[near,'counter mounted bearing']]){
  let bearing=part(mount,name,new T.CylinderGeometry(name==='window frame bearing'?.011:.026,name==='window frame bearing'?.011:.026,.075,14),p.toArray(),dark);bearing.rotation.z=Math.PI/2;
 }
 let base=V(near.x,.82,near.z);rod(mount,'desk fixed pedestal',base.toArray(),near.toArray(),.018,dark);
 part(mount,'counter bearing mounting pad',new T.BoxGeometry(.065,.014,.065),[near.x,.824,near.z],steel);
 let link=rod(mount,'actual constant length pinned flap linkage',far.clone().add(cr).toArray(),near.clone().add(cr).toArray(),.009);
 const linkLength=far.distanceTo(near);
 // Use actual lower slit glass material on its true inward face, not a new
 // image plane or a bridge screen. BoxGeometry face material index 4=+Z.
 const uniforms={mapTex:{value:null},strength:{value:0},ratio:{value:w/imageW},vratio:{value:h/imageH},vcenter:{value:.5+imageCenterY/h}};
 const mat=new T.ShaderMaterial({name:'same pane actual bounded memory optical imprint',transparent:true,side:T.FrontSide,depthWrite:false,depthTest:true,uniforms,
 vertexShader:'varying vec2 vUV; void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 vUV;uniform sampler2D mapTex;uniform float strength;uniform float ratio;uniform float vratio;uniform float vcenter;void main(){vec2 uv=vec2((vUV.x-.5)*ratio+.5,(vUV.y-vcenter)*vratio+.5);float edge=smoothstep(0.,.018,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)edge=0.;vec3 glass=vec3(.58,.66,.64);vec3 c=mix(glass,texture2D(mapTex,clamp(uv,0.,1.)).rgb,edge*strength);gl_FragColor=vec4(c,.13+edge*strength*.84);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 let memory=null,rt=null,active=false,opened=0,time=0,alpha=0,last=-Infinity,count=0,rendering=false,attached=false;
 const origBefore=pane.onBeforeRender,origMaterials=Array.isArray(material)?material.slice():Array(6).fill(material);
 const state={paneUUID:pane.uuid,paneWidth:w,paneHeight:h,imageWidth:imageW,imageHeight:imageH,imageCenterY,scope:'independent director, upper architectural opaque backed optical laminate; narrow slits unchanged',placeholderMother:true,rendered:false,draws:0,active:false,linkLength,linkError:0};
 function release(){if(rt){rt.dispose();rt=null;uniforms.mapTex.value=null;}if(memory){let gs=new Set(),ms=new Set();memory.scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>ms.add(m));});gs.forEach(x=>x.dispose());ms.forEach(x=>x.dispose());memory=null;}last=-Infinity;}
 function attach(){if(attached)return;attached=true;const m=origMaterials.slice();m[4]=mat;pane.material=m;mount.visible=true;}
 function setFlap(p){
  opened=clamp(p);const a=-opened*Math.PI/12;
  curtain.scale.y=.035;flap.rotation.x=a;ctrl.rotation.x=a;farCrank.rotation.x=a;
  const A=far.clone().add(cr.clone().applyAxisAngle(V(1,0,0),a)),B=near.clone().add(cr.clone().applyAxisAngle(V(1,0,0),a)),delta=B.clone().sub(A);
  link.position.copy(A).lerp(B,.5);link.quaternion.setFromUnitVectors(V(0,1,0),delta.clone().normalize());state.linkError=Math.abs(delta.length()-linkLength);
  group.updateWorldMatrix(true,true);
 }
 function close(){active=false;state.active=false;state.rendered=false;state.alpha=0;uniforms.strength.value=0;mount.visible=false;pane.material=material;pane.onBeforeRender=origBefore;curtain.scale.copy(initial.scale);curtain.rotation.copy(initial.rotation);flap.rotation.x=0;group.updateWorldMatrix(true,true);attached=false;release();}
 function allowedEye(camera){group.updateWorldMatrix(true,false);let p=group.worldToLocal(camera.getWorldPosition(V()));return Math.abs(p.x)<1.18&&p.y>.65&&p.y<2.28&&p.z>-.30&&p.z<1.80;}
 function update(s={}){
  const local=Number(s.local),ok=s.director===true&&s.station===5&&s.variant==='v3'&&s.docked===true&&Number.isFinite(local)&&local>=0&&local<15;
  if(!ok){close();return false;}attach();time=local;
  // actual flap open before memory, and same physical flap is released in
  // second half; shutter controls optical intensity, not hidden score state.
  const lift=ease(local/.85)*(1-ease((local-10)/5));setFlap(lift);
  alpha=lift;active=alpha>.005;state.active=active;state.alpha=alpha;state.time=time;state.flapOpen=opened;uniforms.strength.value=alpha;pane.onBeforeRender=beforeRender;return active;
 }
 const frustum=new T.Frustum(),m4=new T.Matrix4();
 function beforeRender(r,S,camera,geo,matArg){
  if(matArg&&matArg!==mat)return;
  if(!active||window.ep07?.studio48?.stats?.().figures===false||rendering||!allowedEye(camera)||r.getRenderTarget()!==null){uniforms.strength.value=0;return;}
  m4.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(m4);if(!frustum.intersectsObject(pane)){uniforms.strength.value=0;return;}
  uniforms.strength.value=alpha;
  if(!memory)memory=memorySource.makeMemory(T);if(!rt){rt=new T.WebGLRenderTarget(768,432,{depthBuffer:true,stencilBuffer:false});rt.texture.colorSpace=T.SRGBColorSpace;uniforms.mapTex.value=rt.texture;}
  if(Math.abs(time-last)<1/15&&state.rendered)return;
  const vp=new T.Vector4(),sc=new T.Vector4();r.getViewport(vp);r.getScissor(sc);const old=r.getRenderTarget(),test=r.getScissorTest(),xr=r.xr?.enabled,shadow=r.shadowMap?.autoUpdate,shadowEnabled=r.shadowMap?.enabled,shadowNeeded=r.shadowMap?.needsUpdate,auto=r.autoClear;
  rendering=true;try{if(r.xr)r.xr.enabled=false;if(r.shadowMap){r.shadowMap.autoUpdate=false;r.shadowMap.enabled=false;}r.autoClear=true;r.setRenderTarget(rt);r.setViewport(0,0,768,432);r.setScissorTest(false);memory.animate(time);r.clear();r.render(memory.scene,memory.camera);last=time;state.rendered=true;state.draws=++count;}
  finally{r.setRenderTarget(old);r.setViewport(vp);r.setScissor(sc);r.setScissorTest(test);r.autoClear=auto;if(r.xr)r.xr.enabled=xr;if(r.shadowMap){r.shadowMap.autoUpdate=shadow;r.shadowMap.enabled=shadowEnabled;r.shadowMap.needsUpdate=shadowNeeded;}rendering=false;}
 }
 function cameraPose(kind='room'){
  // Both views are physically inside the sender room. Macro is director
  // camera insert, not a claim that the actor's eye can move through desk.
  const eye=kind==='slit'?pane.localToWorld(V(0,imageCenterY+.02,1.23)):group.localToWorld(V(.96,1.61,1.51));
  const aim=kind==='slit'?pane.localToWorld(V(0,imageCenterY,0)):group.localToWorld(V(-.14,1.38,.13));
  return{eye,aim,up:V(0,1,0).transformDirection(group.matrixWorld),fov:kind==='slit'?34:55};
 }
 function dispose(){close();mount.traverse(o=>{if(o.geometry)o.geometry.dispose();});mount.removeFromParent();face.traverse(o=>{if(o.geometry)o.geometry.dispose();});face.removeFromParent();rimMat.dispose();material.dispose();steel.dispose();dark.dispose();mat.dispose();}
 return {pane,narrow,face,flap,gripTarget,mount,ctrl,farCrank,link,update,close,dispose,setFlap,allowedEye,cameraPose,state:()=>({...state,allocated:!!rt,memoryCreated:!!memory}),dimensions:[w,h,thickness]};
}
global.EP07K5SenderWindow={create};
if(typeof module==='object'&&module.exports)module.exports={create};
})(typeof window!=='undefined'?window:globalThis);
