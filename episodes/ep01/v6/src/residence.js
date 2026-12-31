/* Microdust | the 01-01 flashforward is an untimed prologue, cut away to
 * the invitation hall before the players see the rules. Dimensions in m. */
(function(root){
'use strict';
const sat=x=>Math.min(1,Math.max(0,x)),smooth=x=>sat(x)*sat(x)*(3-2*sat(x));
const X=-4.01,Z=3.45;
const marks={zhou:[-.079,.01],ji:[-.056,-.019],aye:[-.018,-.009],chen:[.009,.006],lin:[.041,-.016],cheng:[.082,.016]};
function opening(Story,s){
 const q=Story.sample(-11),u=smooth((s-2)/2.8);
 q.beat={id:'01',start:-21,end:-11,label:'地板冷开 · 尚未计时',camera:'dust'};
 q.t=-21+s;q.cameraId='dust';q.cat={p:[X+.012,Z-.138],yaw:Math.PI/2,moving:false,lookDown:.87+.13*u};
 q.paw=smooth((s-8.15)/1.85);
 q.directorWrapper.visible=false;
 for(const [id,[x,z]] of Object.entries(marks)){
   const p=[X+x,Z+z],duck=(id==='aye'||id==='chen')?u*.48:0;
   q.players[id]={p,y:Story.floorHeight(p),moving:false,faceLocked:true,
     yaw:Math.atan2(-x,-.21)+Math.sin(s*1.8+37*x)*.062,poseTime:s+x*10,kind:id==='ji'?'kneel':id==='aye'?'crouch':id==='chen'?(u>.4?'crouch':'listen'):id==='cheng'?'point':'idle',amount:duck?Math.max(duck,.64):1,
     charges:2,out:false,task:'静止，观察猫耳'};
 }
 return q;
}
function cameraAt(s){
 // 36 mm horizontal gate at 14 mm, composed in 16:9. Cut to the space
 // between the two pairs for the last insert so the actors stay clear.
 const z=Z+.146+.042*smooth(s/7.95);
 // Keep the floor-level perspective while avoiding the ultra-wide stretch
 // that made the giant cat's chest and forelegs read as a long deformed body.
 // This is still below a human eye line, with a restrained documentary lens.
 const basePos=[X-.004,.090,z+.082], baseAt=[X,.090+.44*(z-Z+.11),Z-.11];
 // The late insert used to put the camera 90mm from its target, inside the
 // cat's depth envelope. Blend to a still-close pose with >=300mm clearance
 // so the chest and forelegs retain their native proportions in perspective.
 const cut=smooth((s-8.8)/1.2), closePos=[X-.004,.12,Z+.25], closeAt=[X+.006,.18,Z-.11];
 if(s<=8.8)return {pos:basePos,at:baseAt,fov:60};
 return {
   pos:basePos.map((v,i)=>v+(closePos[i]-v)*cut),
   at:baseAt.map((v,i)=>v+(closeAt[i]-v)*cut),
   fov:60-6*cut
 };
}
function fitOut(T,world,view,TX){
 const room=world.root;
 const shell=new T.Group();shell.name='residentialJoinery';room.add(shell);
 // Retain the original dust and artwork sequence independently of the rug.
 let seed=2980099979;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 // Separate fitted parts are attached to their owner and never to the camera.
 const V=(...p)=>new T.Vector3(...p);
 const material=(color,roughness=.77,metalness=0,props={})=>new T.MeshStandardMaterial({color,roughness,metalness,...props});
 const add=(parent,shape,m,x,y,z,name)=>{
   const o=new T.Mesh(shape,m);o.position.set(x,y,z);o.name=name||'joinery';o.castShadow=o.receiveShadow=true;
   parent.add(o);return o;
 };
 const ballGeometry=new T.SphereGeometry(1,24,16);
 function ball(p,m,x,y,z,a,b,c,label){
   const o=add(p,ballGeometry,m,x,y,z,label);o.scale.set(a,b,c);return o;
 }
 function timber(p,m,x,y,z,a,b,c,name){return add(p,new T.BoxGeometry(a,b,c),m,x,y,z,name)}
 function cord(p,m,points,r,name){
   const line=new T.CatmullRomCurve3(points.map(q=>V(...q)));
   return add(p,new T.TubeGeometry(line,Math.max(8,points.length*3),r,6),m,0,0,0,name);
 }
 function group(parent,x,y,z,name){
   const part=new T.Group();part.position.set(x,y,z);part.name=name;parent.add(part);return part;
 }
 const bronze=material(0x8f6236,.36,.71),silver=material(0xb4ac9b,.32,.8);
 const grain=material(0xb48353,.82,0,{map:TX.v6oakColor,normalMap:TX.v6oakNormal,roughnessMap:TX.v6oakRough});
 grain.normalScale.set(.34,.34);
 // Tinned spring frog and cat's-eye marble. Both sit BEHIND the 8 mm
 // aperture, outboard of the 50 mm through-lane and the travelling spindle.
 function underside(){
   const box=view.cavity;
   const frog=group(box,-.078,0,-.057,'springFrog');frog.rotation.y=.65;
   const enamel=new T.MeshPhysicalMaterial({color:0x194a34,roughness:.30,metalness:.29,clearcoat:.7});
   const cheek=material(0xd8b761,.5,.17),black=material(0x171717,.17);
   ball(frog,cheek,0,.010,0,.024,.008,.014);
   ball(frog,enamel,0,.013,0,.024,.011,.0155);
   ball(frog,enamel,.017,.018,0,.012,.010,.014);
   ball(frog,cheek,.020,.0154,0,.010,.006,.0138);
   for(let k of [-1,1]){
     ball(frog,enamel,.019,.026,.008*k,.005,.0047,.0048);
     ball(frog,cheek,.022,.027,.009*k,.003,.0029,.003);
     ball(frog,black,.024,.027,.010*k,.0017,.0022,.002);
     ball(frog,enamel,-.010,.009,.014*k,.013,.008,.005).rotation.z=.28;
     cord(frog,enamel,[[.011,.017,k*.010],[.014,.008,k*.017],[.020,.0018,k*.016],[.024,.0016,k*.017]],.00155);
     cord(frog,enamel,[[-.017,.008,k*.014],[-.020,.003,k*.018],[-.011,.002,k*.019],[-.004,.0016,k*.019]],.00155);
     for(let j=0;j<4;j++)ball(frog,cheek,.006-j*.006,.022-.0007*j,.006*k,.0015,.00063,.0012);
   }
   cord(frog,silver,[[0,.015,.014],[0,.015,.023]],.00125);
   for(let k of [-1,1])add(frog,new T.TorusGeometry(.0029,.0011,7,18),silver,k*.0032,.015,.023,'butterflyKey');
   // Opt-in test: an uncoated glass marble is a dielectric, not a
   // conductor. Keep legacy alpha, clearcoat and all geometry pending
   // actual close-up validation (this does not claim true refraction).
   const marbleDielectric=new URLSearchParams(root.location?.search||'').getAll('marbleDielectric');
   const glass=new T.MeshPhysicalMaterial({transparent:true,opacity:.34,color:0xaee1d9,envMapIntensity:1.65,roughness:.09,clearcoat:.93,metalness:marbleDielectric.length===1&&marbleDielectric[0]==='1'?0:.26,depthWrite:false});
   const mx=-.042,mz=.045;
   ball(box,glass,mx,.009,mz,.009,.009,.009,'swirlMarble');
   for(let k of [-1,1])cord(box,material(k===1?0x218998:0x78c8c0,.21),[[mx,.002,mz],[mx+k*.0035,.006,mz-.002],[mx-k*.003,.012,mz+.002],[mx,.016,mz]],.0013,'marbleRibbon');
   // Dustcover webbing with turned end and actual pair of anchoring staples.
   const belt=material(0x353427,.94,0,{map:TX.v6hessianColor,normalMap:TX.v6hessianNormal});
   for(let j=0;j<4;j++){
     const z=-.075+.05*j;
     timber(box,belt,-.069,.0644,z,.090,.0017,.014,'seatWebbing');
     timber(box,belt,-.1125,.0614,z,.0017,.007,.014);
     for(let q of [-1,1])timber(box,silver,-.1115,.0603,z+.003*q,.0006,.0008,.0038);
   }
   // A leaning bamboo dragonfly, hub and two opposing pitched vanes.
   const stick=group(box,-.047,0,-.028,'bambooRotor');
   cord(stick,grain,[[0,.0008,0],[-.023,.019,-.007],[-.048,.041,-.015]],.00085);
   for(let k of [-1,1]){
     const blade=ball(stick,grain,-.048,.041+.003*k,-.015+.013*k,.004,.001,.014);
     blade.rotation.x=-.23;blade.rotation.z=.43*k;
   }
   const mote=material(0xa69171,1);
   const granules=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),mote,150);
   const dust=new T.Object3D();
   for(let j=0;j<150;j++){
     const r=.00012+random()*.00056;
     dust.position.set(-.110+random()*.13,r*.53,(j%2?1:-1)*(.032+random()*.056));
     dust.scale.set(r,r*.55,r*1.5);dust.rotation.y=random()*6;dust.updateMatrix();granules.setMatrixAt(j,dust.matrix);
   }
   granules.name='sawdust';box.add(granules);
 }
 underside();
 // The household tiger echoes the northern print and the scratched picture
 // on the inner rail. The real animal retains its own neutral tabby markings.
 function tiger(){
   const seat=room.getObjectByName('corduroySeat'),chair=seat.parent;
   chair.updateWorldMatrix(true,true);
   const top=new T.Raycaster(chair.localToWorld(V(-.092,1,.086)),V(0,-1,0)).intersectObject(seat,false)[0];
   if(!top)return;
   const y=chair.worldToLocal(top.point).y;
   // Fit the original 309mm cloth mascot to its actual ribbed seat.
   // The centre ray alone sank one foot 18.4mm; this tiny fitted lean
   // gives the torso and both feet ~2mm textile compression.
   const toy=group(chair,-.092,y-.00041354416,.086,'clothTiger');
   toy.rotation.y=.92;toy.rotateX(-.08763001);toy.rotateZ(-.09774570);
   const fabric=c=>material(c,.93,0,{normalMap:TX.v6jerseyNormal,roughnessMap:TX.v6jerseyRough});
   const fur=fabric(0xd99332),dark=fabric(0x482a1d),belly=fabric(0xf4d8a5),red=fabric(0x9e2c1e),ink=material(0x1c1817,.28);
   ball(toy,red,0,.099,-.012,.091,.100,.079);
   ball(toy,belly,0,.096,.049,.052,.068,.023);
   ball(toy,fur,0,.213,.004,.105,.092,.085);
   for(let side of [-1,1]){
     ball(toy,fur,.069*side,.257,.007,.039,.047,.031);
     ball(toy,red,.072*side,.268,.026,.024,.027,.020);
     ball(toy,fur,.060*side,.030,.056,.035,.034,.059);
     ball(toy,belly,.061*side,.028,.092,.029,.024,.027);
     ball(toy,fur,.079*side,.118,.026,.022,.060,.022).rotation.z=.42*side;
     ball(toy,belly,.041*side,.224,.077,.034,.033,.013);
     ball(toy,ink,.041*side,.224,.087,.021,.022,.009);
     ball(toy,belly,.041*side-.005,.233,.096,.005,.005,.002);
     ball(toy,belly,.021*side,.180,.082,.032,.021,.017);
     for(let j=0;j<2;j++)ball(toy,dark,side*.084,.19+.023*j,.048,.023,.0055,.006).rotation.y=side*.78;
   }
   ball(toy,red,0,.197,.099,.014,.010,.008);
   for(let k=0;k<3;k++)ball(toy,dark,0,.25+.014*k,.080-k*.005,.019+k*.005,.003,.0038);
   cord(toy,dark,[[0,.247,.083],[0,.270,.075],[0,.285,.060]],.0035);
   cord(toy,red,[[-.069,.152,.047],[-.024,.137,.069],[.031,.138,.068],[.071,.151,.045]],.006);
   ball(toy,bronze,0,.125,.079,.012,.012,.012);
 }
 tiger();
 function drafting(){
   // Wrap the carpentry round the same structural model. Each eave retains
   // exposed rafters and a turned ridge above the half-built roof.
   const house=room.getObjectByName('deskArchitecturalTimberModel');
   const maple=material(0xd9b68b,.75,0,{map:TX.v6oakColor,normalMap:TX.v6oakNormal});
   const ochre=material(0x9d6140,.73,0,{map:TX.v6oakColor});
   for(const part of house.children)part.material=part.geometry.type==='BoxGeometry'?maple:grain;
   for(let side of [-1,1]){
     for(let z of [-.19,0,.19]){
       for(let j=0;j<3;j++){
         timber(house,j===1?grain:maple,side*(.17+.009*j),.198+.009*j,z,.033+.017*j,.008,.032,'dougong');
         timber(house,maple,side*.17,.038,z,.026,.040,.026,'postFoot');
       }
     }
     for(let i=0;i<3;i++){
       const x=.07+.07*i;
       timber(house,grain,side*x,.346-x*.53,0,.008,.010,.49,'purlin');
     }
     for(let k=0;k<=22;k++){
       const z=-.258+k*.0235;
       if(side<0 && k>=7&&k<=12)continue;
       const y=.031*Math.pow(z/.26,6);
       cord(house,k%4===0?grain:maple,[[0,.349,z],[side*.09,.301+y*.20,z],[side*.20,.25+y*.6,z],[side*.253,.237+y,z]],.0055,'sweptRafter');
     }
     cord(house,ochre,[-1,-.8,-.55,0,.55,.8,1].map(k=>[side*.248,.229+.031*k**6,k*.26]),.0056,'flyEave');
   }
   cord(house,grain,[[0,.375,-.28],[0,.36,-.226],[0,.356,0],[0,.36,.226],[0,.375,.28]],.009,'finialRidge');
   const ink=()=>{let c=document.createElement('canvas');c.width=640;c.height=896;return c.getContext('2d')};
   function sheet(g){
     const m=new T.CanvasTexture(g.canvas);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;
     return material(0xd7cdb9,.97,0,{map:m,normalMap:TX.v6linenNormal,normalScale:new T.Vector2(.06,.06),side:T.DoubleSide});
   }
   // Original linework on the actual warped leaves, using metres on the
   // desktop. Children’s coloured house and the adult's measured plan.
   function draw(which){
     const g=ink(),child=which===1,cover=which===2;
     const line=(points,col,w)=>{
       g.beginPath();g.strokeStyle=col;g.lineWidth=w;
       for(const p of points)g.lineTo(...p);g.stroke();
     };
     g.fillStyle=cover?'#a34127':'#efdfbb';g.fillRect(0,0,640,896);
     for(let n=0;n<8200;n++){
       g.fillStyle=random()>.5?'#6e321214':'#fff2dd24';g.fillRect(random()*640,random()*896,1+random()*4,1+random()*3);
     }
     g.lineWidth=3;g.strokeStyle=cover?'#ecbf76':'#ab8e6d';g.strokeRect(22,23,595,849);
     if(which===3){
       for(let j=0;j<100;j++){
         const a=j*.48,d=18+19*Math.sqrt(j),x=320+d*Math.cos(a),z=378+d*.93*Math.sin(a);
         g.beginPath();g.ellipse(x,z,28,7,a,0,Math.PI*2);g.fillStyle=['#344637a0','#68714ea0','#a9633470'][j%3];g.fill();
       }
       for(let i=0;i<8;i++)line([[118+i,755],[304,536-i],[331,319],[377,279]],'#4a4933',1.5);
       return sheet(g);
     }
     if(!child&&!cover){
       for(let j=0;j<17;j++)line([[57+31*j,164],[57+31*j,779]],'#8e8b7244',1.5);
       for(let j=0;j<21;j++)line([[54,163+30*j],[592,163+30*j]],'#8e8b7244',1.5);
       for(let j=0;j<5;j++){g.strokeStyle='#665645';g.lineWidth=3;g.strokeRect(80+j*94,650,90,96);}
       for(let z of [90,520])line([[z,568],[z,332],[z+20,332],[z+20,568]],'#394735',5);
     }
     const pen=child?'#ab3226':cover?'#f7c170':'#453e30';
     g.fillStyle=pen;g.font='bold 52px serif';
     g.fillText(cover?'大闹天宫':child?'我长大以后':'庭院构想',65,108);
     g.font='28px serif';if(!cover)g.fillText(child?'盖的房子':'西庭    1 / 50',350,818);
     for(let j=0;j<4;j++)line([[53,276+j*14],[123,299+j*13],[205,247+j*13],[321,167+j*13],[463,264+j*13],[528,298+j*13],[589,271+j*15]],pen,child?7:3);
     for(let x of [155,290,345,478])line([[x,300],[x,556]],pen,child?9:6);
     for(let k=0;k<4;k++)line([[91-k*14,560+k*12],[557+k*14,560+k*12]],pen,4);
     for(let j=0;j<10;j++)line([[156+j*13,333],[156+j*13,531]],pen,3);
     for(let j=0;j<4;j++)line([[155,333+j*61],[287,333+j*61]],pen,3);
     for(let j=0;j<40;j++)line([[375+random()*125,499+random()*70],[400+random()*140,378+random()*95]],child?'#749039':pen,child?5:1.7);
     if(child){g.beginPath();g.arc(524,171,42,0,Math.PI*2);g.fillStyle='#ffac18';g.fill();}
     return sheet(g);
   }
   const papers=[draw(0),draw(1),draw(2),draw(3)];let loose=0;
   let j=0;
   for(const o of room.children){
     if(o.name==='desktopOpenBook'){
       for(const leaf of o.children)if(leaf.geometry.type==='PlaneGeometry'){
         if(leaf.position.x>0)leaf.material=papers[j%2];else leaf.material.color.setHex(0xe3d3bb);
       }
       j++;
     }else if(o.name==='desktopBoundBook'&&o.position.y>.866){
       const f=add(o,new T.PlaneGeometry(.183,.263),papers[2],0,.0224,0,'inkBoundCover');f.rotation.x=-Math.PI/2;
     }else if(o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters.width===.23&&o.position.y>.77){
       const i=loose++;
       o.material=papers[[1,3,1,0][i%4]];
       o.position.x=[5.04,5.12,5.0,5.1][i%4];o.position.z=[.82,.70,.21,.335][i%4];
       o.rotation.y=[.11,-.15,-.23,.12][i%4];
     }
   }
   const square=group(shell,5.30,.779,-.633,'sevenWoodenPieces');square.rotation.y=.38;
   const pieces=[[[0,0],[4,0],[2,2]],[[0,0],[2,2],[0,4]],[[2,2],[3,1],[3,3]],[[4,0],[4,2],[3,3],[3,1]],[[0,4],[1,3],[2,4]],[[1,3],[2,2],[3,3],[2,4]],[[2,4],[4,2],[4,4]]];
   pieces.forEach((part,i)=>{
     const shape=new T.Shape(part.map(pt=>new T.Vector2(pt[0]*.043,pt[1]*.043)));
     const g=new T.ExtrudeGeometry(shape,{depth:.009,bevelThickness:.0006,bevelSize:.00065,bevelSegments:2});g.rotateX(-Math.PI/2);
     const mo=add(square,g,[maple,grain,ochre][i%3],(i===4?-.058:i*.002),.0006,-.002*i,'tangram');
     if(i===4)mo.rotation.y=.21;
   });
   const ruler=group(shell,5.036,.779,1.15,'brassScaleRule');
   ruler.rotation.y=.12;
   timber(ruler,grain,0,.003,0,.034,.006,.356);
   const ticks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),bronze,69),o=new T.Object3D();
   for(let j=0;j<69;j++){
     const len=j%10?.006:.017;
     o.scale.set(len,.00025,.001);o.position.set(.016-len/2,.0061,j*.005-.17);o.updateMatrix();ticks.setMatrixAt(j,o.matrix);
   }
   ruler.add(ticks);
 }
 drafting();


 return {shell};
}
root.EP01Residence={opening,cameraAt,fitOut};
})(window);
