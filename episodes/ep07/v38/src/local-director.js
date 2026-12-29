// Isolated V30 K5 director local reconstruction. It uses caller's actual
// station mechanism and original rig, no actor duplicate and no game score.
// Source/story arrival is intentionally not certified by this reconstruction.
(function(g,f){if(typeof module==='object')module.exports=f();else g.EP07K5RealPalmDirector=f();})(globalThis,function(){
function create(T,{m,cast,actor,Nav,FX,authorize,observeFrom=null,extraGroups=[]}) {
 if(!m?.group||!actor||typeof authorize!=='function'||!authorize())return null;
 const frame=new T.Group();frame.name='K5 lower bridge navigation basis, not geometry';frame.position.y=-2.45;frame.rotation.z=Math.PI;m.group.add(frame);m.group.updateWorldMatrix(true,true);
 const nav=Nav.create(T,frame,{bounds:[-2,2,7,23],extraGroups:[m.group,...extraGroups],radius:.25,height:cast.profile('ji').height,step:.085});
 const origin=nav.spawn(-.72,8.08,0);if(!origin.ok){frame.removeFromParent();return null;}
 const ray=new T.Vector3(0,0,-1).transformDirection(m.group.matrixWorld),yaw=Math.atan2(ray.x,ray.z),V=(...x)=>new T.Vector3(...x);
 const fx=FX.create(T,{m,cast,actor,nav,frame,yaw,observeFrom,permit:(_,t)=>authorize()&&t>=720&&t<750});
 const grip=frame.worldToLocal(m.anchors.v61RedRail.handContact.getWorldPosition(V())),route=[[0,grip.z+.15],[.65,grip.z+.15]];
 let steps=0,distance=0,elapsed=734,index=0,contact=null,show=null,closed=false,blocked=null;
 function snapshot(){return{mode:'isolated_director_no_score',elapsed,steps,distance,contact,show,blocked,foot:nav.position,identity:actor.uuid,formal:false};}
 function close(){if(closed)return;closed=true;fx.close();frame.removeFromParent();}
 function sample(dt){if(closed||!authorize()){close();return false;}
  if(!Number.isFinite(dt)||dt<=0)return snapshot();dt=Math.min(dt,.10);let end=Math.min(746,elapsed+dt);
  while(elapsed<end-1e-9){let tick=Math.min(1/60,end-elapsed);elapsed+=tick;
   if(index<route.length){const [x,z]=route[index],p=nav.position,dx=x-p[0],dz=z-p[2],len=Math.hypot(dx,dz);
    if(len<.0001){index++;continue;}
    let d=Math.min(tick*1.55,len),q=nav.move(dx*d/len,dz*d/len);if(!q.ok){blocked=q.blocked;close();return snapshot();}
    steps++;distance+=d;cast.update(actor,{position:fx.actualFoot(),layer:'lower',yaw,kind:'walk',time:elapsed,force:true,visible:true});
   }else if(elapsed>=735.2&&!contact){contact=fx.touch(elapsed);if(!contact.ok){blocked=contact;close();return snapshot();}}
   else if(contact?.ok&&elapsed>=740.04){show=fx.show(elapsed,Math.max(0,Math.min(1,(elapsed-740.8)/.5)));}
  }
  return snapshot();
 }
 return {sample,snapshot,close,frame,fx,nav};
}
return{create};});
