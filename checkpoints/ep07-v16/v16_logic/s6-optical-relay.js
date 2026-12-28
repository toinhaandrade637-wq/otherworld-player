/* Experimental sealed video-periscope, director-only until script/physical fit
   approved. It never alters water, route markers, actors, game state or curtains.
   Rendering real lower-side scenery (not a generated answer). */
(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.EP07S6Relay=api;})(globalThis,function(){
'use strict';
function create(T,{ship,darkbox,renderer,scene,readContext,deployment=null,ocularFactory=null}){
 const group=new T.Group(),out=new T.Group(),lens=new T.Group();
 group.name='EP07 experimental sealed lower inspection optical relay';
 out.name='sealed optical display behind existing upper slit';
 lens.name='lower pressure housing and optical front glass';
 ship.add(group);group.add(lens);const slit=darkbox.parts.wall.getObjectByName('observation_window_1');
 if(!slit)throw Error('existing 9cm aperture required');slit.add(out);
 const color=new T.MeshStandardMaterial({color:0x34464a,metalness:.75,roughness:.47}),rubber=new T.MeshStandardMaterial({color:0x111619,roughness:.9});
 function box(g,n,size,p,mat=color){let o=new T.Mesh(new T.BoxGeometry(...size),mat);o.name=n;o.position.set(...p);g.add(o);return o;}
 const camera=new T.PerspectiveCamera(46,1.6,.035,100);
 // Optic front pupil is the tested real lower-face eye; body behind the exit pupil.
 const eye=new T.Vector3(-3.2,-3.25,7.45),aim=new T.Vector3(-3.005514110279483,-4.195187304669177,17.403330909690073);
 lens.position.copy(eye);const z=aim.clone().sub(eye).normalize();lens.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),z);
 box(lens,'opaque waterproof lens body',[.16,.16,.20],[0,0,-.117]);
 box(lens,'sealed lens front annulus top',[.16,.025,.025],[0,.067,-.015],rubber);
 box(lens,'sealed lens front annulus bottom',[.16,.025,.025],[0,-.067,-.015],rubber);
 for(let x of [-.067,.067])box(lens,'sealed lens front annulus side',[.025,.11,.025],[x,0,-.015],rubber);
 const glass=new T.Mesh(new T.CircleGeometry(.048,32),new T.MeshPhysicalMaterial({color:0x90ccd0,metalness:.12,roughness:.05,transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide}));glass.position.z=-.005;lens.add(glass);
 const rt=new T.WebGLRenderTarget(960,600,{depthBuffer:true});rt.texture.colorSpace=T.LinearSRGBColorSpace;
 let screen=new T.Mesh(new T.PlaneGeometry(.136,.085),new T.MeshBasicMaterial({map:rt.texture,color:0xffffff,toneMapped:false}));screen.name='actual live optical image behind pane';screen.position.set(0,0,-.031);out.add(screen);
 // The original aperture remains unchanged. Opaque surround prevents lateral
 // visibility of this tiny display except through the existing slit.
 box(out,'sealed back', [.166,.108,.025],[0,0,-.080],rubber);
 for(let x of [-.08,.08])box(out,'sealed opaque side',[.022,.108,.064],[x,0,-.051],rubber);
 for(let y of [-.049,.049])box(out,'sealed opaque lip',[.143,.013,.064],[0,y,-.051],rubber);
 // Conduit is an enclosed electrical/video route, not an imagined transparent beam.
 // Preliminary outside-hull path only; final mounting/penetration needs layout approval.
 ship.updateWorldMatrix(true,true);const exit=ship.worldToLocal(out.getWorldPosition(new T.Vector3()));exit.z=6.52;
 const route=[eye.clone().addScaledVector(z,-.22),new T.Vector3(-3.2,-3.25,6.77),new T.Vector3(-3.2,-2.45,6.77),new T.Vector3(-3.2,2.325,6.77),new T.Vector3(exit.x,2.325,6.77),exit];
 for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],d=b.clone().sub(a);let o=new T.Mesh(new T.CylinderGeometry(.027,.027,d.length(),12),color);o.name='sealed signal conduit';o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());group.add(o);}
 if(deployment){group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});group.clear();} // actual telescopic fixture owns housing, no duplicate
 let ocular=null;if(ocularFactory){screen.removeFromParent();screen.geometry.dispose();screen.material.dispose();ocular=ocularFactory.install(T,slit,rt.texture);screen=ocular.image;}
 let lastKey=null,dirty=false;
 function authorized(c){return !!(c&&c.scope==='director'&&c.station===6&&c.docked===true&&c.originalSender===true&&c.originalSeat===true&&c.windowOpen===true&&c.observationAuthorized===true&&c.carrierFinished===true&&c.carrierOwner===6&&c.pigment===true&&c.viewSessionToken&&c.windowVisitToken&&!c.formal&&!c.walking&&!c.playing);}
 function key(c){return c.viewSessionToken+'|'+c.windowVisitToken;}
 function blank(){screen.visible=false;out.visible=false;group.visible=false;lastKey=null;dirty=true;}
 function sync(c=readContext?.()){if(!authorized(c)){blank();return false;}if(lastKey!==key(c)){blank();lastKey=key(c);dirty=true;}group.visible=out.visible=true;return true;}
 function render(){
   const c=readContext?.();if(!sync(c))return false;
   // Never use another scope's cached pixels: screen remains hidden until new render succeeds.
   screen.visible=false;
   camera.fov=c.opticalZoom==='detail'?8:46;camera.updateProjectionMatrix();ship.updateWorldMatrix(true,false);camera.position.copy(deployment?deployment.lensPupil.getWorldPosition(new T.Vector3()):ship.localToWorld(eye.clone()));camera.up.set(0,-1,0);camera.lookAt(ship.localToWorld(aim.clone()));camera.updateMatrixWorld(true);
   const prior=renderer.getRenderTarget(),xr=renderer.xr?.enabled,shadow=renderer.shadowMap?.autoUpdate;
   try{if(renderer.xr)renderer.xr.enabled=false;if(renderer.shadowMap)renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);const after=readContext?.();if(!authorized(after)||key(after)!==lastKey){blank();return false;}dirty=false;screen.visible=true;return true;}
   catch(e){blank();throw e;}
   finally{renderer.setRenderTarget(prior);if(renderer.xr)renderer.xr.enabled=xr;if(renderer.shadowMap)renderer.shadowMap.autoUpdate=shadow;}
 }
 blank();return {group,out,lens,screen,rt,camera,eye,aim,route,authorized,sync,render,blank,inspect(){return {visible:screen.visible,scopeKey:lastKey,dirty}},dispose(){blank();out.removeFromParent();group.removeFromParent();ocular?.dispose();rt.dispose();for(const g of [out,group])g.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}};
}
return{create};
});
