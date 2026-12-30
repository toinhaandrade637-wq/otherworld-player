// The skyline is made of arcades, engine stacks, red tiled buildings and cliffs.
// Districts are merged separately for view-frustum culling.
function makeCity(scene,road){
 let T=THREE,random=rand05,plumes=[],rolls=[],all=[];
 function sector(){let p=new T.Group();all.push(p);return p}
 function campanile(g,x,y,z,w){
   let t=put05(g,new T.Group(),x,y,z);t.scale.setScalar(w/5);
   block(t,'stone',0,-15,0,5,42,5);
   for(let i=0;i<4;i++){
    let p=put05(t,new T.Group());p.rotation.y=i*Math.PI/2;
    block(p,'dark',0,3,2.52,1.14,4.9,.18);
    for(let j of [-1,1])block(p,'light',j*2.27,6.2,2.35,.58,8.3,.62)
   }
   for(let h of [1,5.8,10.6])block(t,h===5.8?'dark':'light',0,h,0,5.7,.48,5.7);
   cyl05(t,'brass',0,8.8,0,1.4,2.8,'',10,.55);
   let dome=m05(t,geo05('dome',()=>new T.SphereGeometry(1,12,6,0,TAU,0,Math.PI/2)),'paint',0,10.78,0);dome.scale.set(2.8,3,2.8);
   cyl05(t,'gold',0,14.05,0,.28,2.32,'',8,.12);
 }
 function house(g,x,top,z,w,h,d,turn){
   let p=put05(g,new T.Group(),x,top,z);p.rotation.y=turn;
   let m=['stone','light','dark','stone','stone'][Math.floor(random()*5)];
   block(p,m,0,-h/2,0,w,h,d);
   block(p,'dark',0,-.29,0,w+.28,.55,d+.28);
   let roof=geo05('slope',()=>new T.CylinderGeometry(.37,1,1,4,1,false,Math.PI/4));
   m05(p,roof,random()<.17?'paint':'roof',0,1.16,0).scale.set(.76*w,2.37,.76*d);
   block(p,'stone',w*.32,1.18,d*.24,1.3,3.76,1.3);
   if(w>8&&random()<.3)cyl05(p,'copper',-w*.34,-3,d*.5,.36,12,'',8);
   for(let j=0;j<2;j++){
    let a=put05(p,new T.Group());a.rotation.y=j*Math.PI/2;
    let size=j?d:w,depth=j?w:d,n=Math.max(2,Math.round(size/3));
    for(let side of [-1,1]){
     for(let i=0;i<n;i++){
      let u=(i+.5-n/2)*size/n;
      block(a,'black',u,-2.43,side*depth*.5,1.06,2.65,.12);
      if(h>7)block(a,'iron',u,-6.55,side*depth*.5,1.1,2.51,.12)
     }
     block(a,'dark',0,-4.14,side*depth*.5,size+.34,.23,.54)
    }
   }
 }
 function viaduct(g,x,y,z,count,sz,turn){
   let p=put05(g,new T.Group(),x,y,z);p.rotation.y=turn;
   let shape=geo05('aquaduct',()=>{
     let s=new T.Shape();s.moveTo(-.51,0);s.lineTo(.51,0);s.lineTo(.51,-.57);s.lineTo(.4,-.57);s.absarc(0,-.57,.4,0,Math.PI,false);s.lineTo(-.51,-.57);s.closePath();return new T.ExtrudeGeometry(s,{depth:.21,bevelEnabled:false,curveSegments:8}).translate(0,0,-.105)
   });
   for(let i=0;i<count;i++){
    let x=i*sz;
    m05(p,shape,'stone',x,0,0).scale.setScalar(sz);
    for(let s of [-1,1])m05(p,geo05('arcline',()=>new T.TorusGeometry(.413,.024,4,14,Math.PI)),'light',x,-.57*sz,s*.11*sz).scale.setScalar(sz);
    block(p,'dark',x-sz*.5,-sz*.57-35,0,sz*.205,70,sz*.22);block(p,'stone',x-sz*.5,-sz*.56,0,sz*.26,.92,sz*.3);
    block(p,'iron',x-sz*.5,.86,0,.4,2,.4)
   }
   block(p,'dark',(count-1)*sz*.5,0,0,count*sz,.52,sz*.25);
   for(let s of [-1,1])cyl05(p,'copper',(count-1)*sz*.5,.66,s*sz*.095,.45,count*sz,'x',8)
 }
 function engine(g,x,y,z,w,h){
   cyl05(g,'iron',x,y-h*.5,z,w,h,'',16);
   for(let i=0;i<6;i++){let v=y-h*i/6;cyl05(g,i%2?'brass':'copper',x,v,z,w*1.093,.45,'',16)}
   m05(g,geo05('dome',()=>new T.SphereGeometry(1,12,6,0,TAU,0,Math.PI/2)),'copper',x,y,z).scale.set(w,w*.78,w);
   for(let i=0;i<8;i++){let a=i*Math.PI/4;cyl05(g,'copper',x+w*Math.sin(a),y-h*.5,z+w*Math.cos(a),w*.086,h,'',8)}
   cyl05(g,'iron',x,y+w*.62,z,w*.42,w*1.7);plumes.push([V(x,y+w*1.47,z),V(.14,1,.04)])
 }
 // Protected corridor includes the workshop, the three race legs and the tower fans.
 function buildable(x,z){
   if(x<-43&&x>-105&&z>-62&&z<97)return false;
   if(z<-31&&z>-162&&x>-29&&x<69)return false;
   if(z>-35&&z<51&&x>-3&&x<69)return false;
   if(z>46&&z<107&&x>-57&&x<75)return false;
   if(z>-2&&z<19&&x>-45)return false;
   return true
 }
 for(let i=-3;i<=3;i++)for(let j=-3;j<=2;j++){
   let g=sector();
   for(let n=0;n<16;n++){
     let x=i*60+(n%4)*15-29+random()*4,z=j*60+Math.floor(n/4)*15-29+random()*4;
     if(!buildable(x,z))continue;
     let rise=Math.max(0,Math.hypot(x+6,z+20)-104)*.22,base=-17+rise+Math.sin(x*.068)*7+Math.sin(z*.071)*5;
     let top=base+random()*13+4;
     block(g,'dark',x,base*.5-23,z,16.5,46+base,16.5);
     house(g,x,top,z,8+random()*5,top-base+2,8+random()*5,(random()-.5)*.32);
     if(n%5===1&&random()>.62)campanile(g,x+3,top+2,z,4+random()*3.2)
   }
 }
 let g=sector();
 viaduct(g,-176,18,-177,16,22,0);viaduct(g,-124,10,-142,15,20,-Math.PI/2);viaduct(g,95,12,-158,15,20,-Math.PI/2);
 viaduct(g,-138,12,121,16,18,0);viaduct(g,-45,6,-124,7,16,-Math.PI/2);
 for(let [x,y,z,w,h] of [[7,14,35,3,48],[36,15,26,4,49],[45,10,19,3.3,44],[-16,9,45,4.2,45],[-20,19,36,3,55],[75,18,54,4,54],[62,8,12,4,44],[-40,18,-75,5,55],[80,24,-98,6,62],[-102,7,40,4.5,41],[83,28,59,4.8,63],[94,15,52,3,49]])engine(g,x,y,z,w,h);
 for(let [x,y,z,w] of [[-2,6,60,6],[63,1,39,4],[46,0,14,4],[-30,4,66,5],[-5,2,-25,4.5],[44,2,-25,5],[-23,11,-84,6],[62,11,-84,6]])campanile(g,x,y,z,w);
 for(let [x,y,z,r,rot] of [[-10,13,52,15,.65],[67,13,18,22,-.33],[-33,13,-66,17,.23],[78,21,-124,24,-.47],[-90,17,-91,22,.11],[6,9,114,16,-.14]]){
   let o=put05(scene,new T.Group(),x,y,z);o.rotation.y=rot;
   let hub=finishStatic(gear(r,60));o.add(hub);rolls.push([hub,(random()+.5)*.036]);
   let tr=put05(g,new T.Group(),x,y,z);tr.rotation.y=rot;
   for(let a of [-1,1]){
    cyl05(tr,'brass',0,0,0,r*.13,10,'z');
    for(let s of [-1,1])beam05(tr,'iron',V(0,0,a*4.32),V(r*s*.6,-y-24,a*4.32),1.39,1.69)
   }
 }
 // High citadel is west of the track; its stepped silhouette is visible past the main wheel.
 for(let [x,z,rot] of [[-149,18,1.35],[127,-52,-.92],[3,-216,0],[42,168,Math.PI]]){
  let p=put05(g,new T.Group(),x,0,z);p.rotation.y=rot;
  for(let k=0;k<4;k++){
    let w=64-12*k,y=14+11*k;
    block(p,'stone',0,(y-32)/2,0,w,32+y,w*.7);block(p,'dark',0,y,0,w+1,.62,w*.7+1);
    for(let l=0;l<4;l++){
     let side=put05(p,new T.Group());side.rotation.y=l*Math.PI/2;let span=l%2?.7*w:w;
     for(let i=1;i<Math.floor(span/4);i++) {
       let xx=i*4-span/2,zz=(l%2?1:.7)*w/2;
       block(side,'iron',xx,y-5.4,zz,2,7,.32);cyl05(side,'light',xx-1.9,y-5,zz,.53,10,'',8)
     }
    }
    if(k===0||k===3)for(let s of [-1,1])campanile(p,s*(w/2-1),y+1,w*.35-1,7);
  }
  engine(p,-2,60,-8,4,22);put05(p,gear(26,64),-22,24,23);
 }
 let rock=new T.IcosahedronGeometry(1,2),positions=rock.attributes.position;
 for(let i=0;i<positions.count;i++){let p=V().fromBufferAttribute(positions,i);p.multiplyScalar(1+Math.sin(p.x*12+p.z*9)*.08+Math.cos(p.y*19+p.z*21)*.07);positions.setXYZ(i,p.x,p.y,p.z)}rock.computeVertexNormals();
 for(let i=0;i<65;i++){
  let a=i*TAU/65,d=221+random()*61;
  let k=m05(g,rock,i%4?'dark':'iron',d*Math.sin(a),-22,d*Math.cos(a)-21);
  k.scale.set(50+random()*37,47+random()*57,50)
 }
 block(g,'paint',0,-32,0,1400,.8,1400);
 for(let p of all)if(p.children.length)scene.add(finishStatic(p));
 let tex=document.createElement('canvas');tex.width=tex.height=128;let c=tex.getContext('2d'),gr=c.createRadialGradient(64,64,0,64,64,64);
 for(let [s,a] of [[0,.82],[.33,.59],[.72,.13],[1,0]])gr.addColorStop(s,'rgba(255,255,255,'+a+')');
 c.fillStyle=gr;c.fillRect(0,0,128,128);let mist=new T.CanvasTexture(tex),steam=[];
 let materials=[.18,.32,.47,.64].map(opacity=>new T.SpriteMaterial({map:mist,color:0xfff6df,transparent:true,opacity,depthWrite:false,rotation:0}));
 for(let [i,[p,d]] of [...road.vents,...plumes].entries())for(let j=0;j<5;j++){
   let o=new T.Sprite(materials[3-Math.floor(j*.7)]);scene.add(o);steam.push({o,p,d,off:j/5+random()*.12,ph:i*1.4,pipe:i<road.vents.length})
 }
 return t=>{
  for(let [r,s] of rolls)r.rotation.z=t*s;
  for(let {o,p,d,off,ph,pipe} of steam){
   let f=(t*(pipe?.56:.11)+off)%1,burst=pipe?.35+.65*Math.max(0,Math.sin(t*2+ph)):1;
   o.position.copy(p).addScaledVector(d,f*(pipe?3:13)*burst);
   o.position.y+=f*f*(pipe?2:3);o.position.x+=Math.sin(ph+7*f)*f*(pipe?.5:1.7);
   let scale=(pipe?3.3:12)*Math.sin(Math.PI*Math.pow(f,.77))*burst;o.scale.setScalar(scale)
  }
 }
}
