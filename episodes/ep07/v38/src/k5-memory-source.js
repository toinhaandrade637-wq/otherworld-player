(function(global){'use strict';
const ease=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function makeMemory(T){
 const S=new T.Scene();S.background=new T.Color(0x5d5555);S.fog=new T.Fog(0x5d5555,7,19);
 const C=new T.PerspectiveCamera(32,16/9,.1,26);C.position.set(1.20,1.72,4.0);C.lookAt(-.40,1.15,-.12);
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
 ch.root.position.set(.05,.212,-.68);mother.root.position.set(-1.18,0,1.65);mother.root.rotation.y=Math.PI-.25;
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
global.EP07K5MemorySource={makeMemory};})(typeof window!=='undefined'?window:globalThis);
