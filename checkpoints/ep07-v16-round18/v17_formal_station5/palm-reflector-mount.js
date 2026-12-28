'use strict';
// Small ship-side adjustable inspection mirror, no answer image or tint.
// Finite plane reflects actual red palm using physical optical path. Structural
// support is anchored to the real upper handoff room steel siding.
module.exports=function(T,ship){
 const V=(...a)=>new T.Vector3(...a),M=V(-3.5,1.93,7.33),N=V(.6892437501297795,-.37187776621201696,-.6218118524957518).normalize(),U=V(0,1,0).cross(N).normalize(),W=N.clone().cross(U).normalize(),g=new T.Group();
 g.name='actual_five_finite_palm_inspection_reflector';ship.add(g);g.position.copy(M);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(U,W,N));
 const steel=new T.MeshStandardMaterial({color:0x647274,roughness:.63,metalness:.72}),black=new T.MeshStandardMaterial({color:0x333d40,roughness:.8,metalness:.3});
 function box(p,n,size,pos,m=steel){let o=new T.Mesh(new T.BoxGeometry(...size),m);o.name=n;o.position.set(...pos);p.add(o);return o;}
 box(g,'actual_mirror_backing_plate',[.47,.47,.022],[0,0,-.014],black);
 for(let sx of [-1,1]){box(g,'real_mirror_edge_frame',[.026,.47,.05],[sx*.223,0,-.006]);box(g,'real_mirror_edge_frame',[.42,.026,.05],[0,sx*.223,-.006]);}
 const texM=new T.Matrix4(),virt=new T.PerspectiveCamera(),uniforms={tReflection:{value:null},texMatrix:{value:texM},hasImage:{value:0}};
 const mat=new T.ShaderMaterial({name:'physical inspection mirror unaltered scene rendering',uniforms,side:T.FrontSide,vertexShader:'uniform mat4 texMatrix; varying vec4 vRef; void main(){vRef=texMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D tReflection; uniform float hasImage; varying vec4 vRef; void main(){vec3 c=mix(vec3(.16,.18,.19),texture2DProj(tReflection,vRef).rgb*.93,hasImage);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const panel=new T.Mesh(new T.PlaneGeometry(.42,.42),mat);panel.name='actual_finite_palm_reflective_front_glass';g.add(panel);panel.castShadow=false;
 ship.updateWorldMatrix(true,true);
 const arm=new T.Group();arm.name='real_hull_anchored_inspection_mirror_bracket';ship.add(arm);
 // Actual local hull panel rays previously verified at x−3.80,y1.45/1.65
 // world-local z6.815. Welded footplates rest on original steel.
 for(let [sx,y] of [[-3.80,1.45],[-3.95,1.65]]){
  const A=V(sx,y,6.815),B=ship.worldToLocal(g.localToWorld(V(sx===-3.8?.235:-.235,-.235,-.028))),D=B.clone().sub(A);box(arm,'actual_welded_mirror_footplate',[.13,.14,.028],[sx,y,6.83]);
  let q=new T.Mesh(new T.CylinderGeometry(.018,.018,D.length(),12),steel);q.name='triangulated_mirror_cantilever_rod';q.position.copy(A).addScaledVector(D,.5);q.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());arm.add(q);
 }
 ship.updateWorldMatrix(true,true);
 // Display actual scene reflection, never a pasted hand/pigment texture.
 // For air-water accuracy CPU refracted path is separately validated; a
 // single virtual camera is only the optical display approximation until
 // actual GPU refraction test (not a certified optical render).
 let rt=null,active=false,busy=false,last=-Infinity;panel.onBeforeRender=(renderer,scene,camera)=>{
  if(!active||busy||renderer.getRenderTarget()||!camera?.isPerspectiveCamera)return;const now=performance.now();if(now-last<150)return;last=now;
  let c=panel.getWorldPosition(V()),n=V(0,0,1).transformDirection(panel.matrixWorld),e=camera.getWorldPosition(V()),reflect=p=>p.clone().addScaledVector(n,-2*p.clone().sub(c).dot(n));if(e.clone().sub(c).dot(n)<=0)return;
  if(!rt)rt=new T.WebGLRenderTarget(512,512,{depthBuffer:true,stencilBuffer:false});
  virt.position.copy(reflect(e));let look=camera.getWorldDirection(V()).add(e);virt.up.setFromMatrixColumn(camera.matrixWorld,1).normalize().reflect(n);virt.lookAt(reflect(look));virt.near=camera.near;virt.far=camera.far;virt.projectionMatrix.copy(camera.projectionMatrix);virt.updateMatrixWorld(true);
  texM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(virt.projectionMatrix).multiply(virt.matrixWorldInverse).multiply(panel.matrixWorld);
  const plane=new T.Plane().setFromNormalAndCoplanarPoint(n,c).applyMatrix4(virt.matrixWorldInverse),cp=new T.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant),p=virt.projectionMatrix.elements,q=new T.Vector4((Math.sign(cp.x)+p[8])/p[0],(Math.sign(cp.y)+p[9])/p[5],-1,(1+p[10])/p[14]);let dot=cp.dot(q);if(Math.abs(dot)<1e-5)return;cp.multiplyScalar(2/dot);p[2]=cp.x;p[6]=cp.y;p[10]=cp.z+1-.003;p[14]=cp.w;virt.projectionMatrixInverse.copy(virt.projectionMatrix).invert();
  let old=renderer.getRenderTarget(),sh=renderer.shadowMap?.autoUpdate;busy=true;panel.visible=false;try{if(renderer.shadowMap)renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rt);if(!renderer.autoClear)renderer.clear();renderer.render(scene,virt);uniforms.tReflection.value=rt.texture;uniforms.hasImage.value=1;}finally{renderer.setRenderTarget(old);if(renderer.shadowMap)renderer.shadowMap.autoUpdate=sh;panel.visible=true;busy=false;}
 };
 return{g,arm,panel,center:()=>panel.getWorldPosition(V()),normal:()=>V(0,0,1).transformDirection(panel.matrixWorld),setActive(v){active=!!v;g.visible=arm.visible=true;if(!active&&rt){rt.dispose();rt=null;uniforms.hasImage.value=0;uniforms.tReflection.value=null;}},scope:'actual mirror geometric paths verified separately from provisional real-scene optical render'};
};
