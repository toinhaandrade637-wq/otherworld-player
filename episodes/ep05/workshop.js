/* EP05. The foundry court, stores, coachworks and three proof lanes.
   Local metres, +Z towards the starting line. All traveller paths are at y=0. */
function makeWorkshop(){
  const T=THREE, pi=Math.PI, tau=pi*2, V=T.Vector3;
  const hall=new T.Group(), cache=new Map();
  hall.name='天工 · 工场、料架、三联车间';
  let seed=742;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const unit=new T.BoxGeometry();
  const S='stone', L='light', D='dark', I='iron', B='brass', C='copper', W='wood', G='gold', P='paint', K='black', R='roof';
  function geo(k,f){if(!cache.has(k))cache.set(k,f());return cache.get(k)}
  function add(p,o,x,y,z){o.position.set(x,y,z);p.add(o);return o}
  function group(p,x,y,z,rot=0){const g=add(p,new T.Group(),x,y,z);g.rotation.y=rot;return g}
  function mesh(p,m,g,x,y,z){const o=add(p,new T.Mesh(g,typeof m==='string'?mat(m):m),x,y,z);o.castShadow=m!=='glass';o.receiveShadow=true;return o}
  function box(p,m,x,y,z,w,h,d){const o=mesh(p,m,unit,x,y,z);o.scale.set(w,h,d);return o}
  function cyl(p,m,x,y,z,r,h,n=12,top=1){const o=mesh(p,m,geo('c'+n+':'+top,()=>new T.CylinderGeometry(top,1,1,n)),x,y,z);o.scale.set(r,h,r);return o}
  function axial(p,m,x,y,z,r,h,n=12){const o=cyl(p,m,x,y,z,r,h,n);o.rotation.x=pi/2;return o}
  function bar(p,m,a,b,w,d=w){
    const A=new V(...a),v=new V(...b).sub(A),c=A.addScaledVector(v,.5);
    const obj=box(p,m,c.x,c.y,c.z,w,v.length(),d);
    obj.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return obj
  }
  function annulus(p,m,x,y,z,r,thick,n=40){
    const o=mesh(p,m,geo('a'+[r,thick,n],()=>new T.RingGeometry(r-thick,r,n)),x,y,z);
    o.rotation.x=-pi/2;o.castShadow=false;return o
  }
  // Masonry voussoirs use the same radius at every joint. The ring and wall
  // behind it are independent solids so the edges also read from the back.
  function slab(p,m,points,thickness,key){
    const g=geo('e'+key,()=>{
      const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
      const geom=new T.ExtrudeGeometry(path,{depth:thickness,bevelEnabled:false,steps:1});
      geom.translate(0,0,-thickness/2);return geom
    });return mesh(p,m,g,0,0,0)
  }
  function arch(p,x,y,z,r,cap,depth,rim=.35,segments=15,skin=S){
    const a=group(p,x,y,z),id=[r,cap,depth,rim,segments].join(':');
    const curve=[[r,cap],[-r,cap]];
    for(let i=0;i<=segments;i++){
      const t=pi*(1-i/segments);
      curve.push([r*Math.cos(t),r*Math.sin(t)])
    }
    slab(a,skin,curve,depth,id);
    for(let i=0;i<segments;i++){
      const t=pi*i/segments+.009/r,u=pi*(i+1)/segments-.009/r;
      const key=i===(segments-1)*.5, low=r-(key?.15:.045),high=r+rim+(key?.22:0);
      slab(a,key?L:(i%3===1?S:skin),[[Math.cos(t)*low,Math.sin(t)*low],[Math.cos(u)*low,Math.sin(u)*low],[Math.cos(u)*high,Math.sin(u)*high],[Math.cos(t)*high,Math.sin(t)*high]],depth+(key?.45:.24),id+'w'+i);
    }
    return a
  }
  function pier(p,x,z,h,w,d=w,flute=true){
    box(p,S,x,h/2,z,w,h,d);
    for(const [y,sz,f,m] of [[.17,.34,1.27,D],[.46,.24,1.15,S],[.65,.14,1.2,L],[h-.62,.17,1.1,S],[h-.33,.4,1.16,S],[h-.07,.14,1.33,L]])
      box(p,m,x,y,z,w*f,sz,d*f);
    if(flute){
      for(const sign of [-1,1]){
        box(p,L,x+sign*w*.36,h*.5,z,w*.14,h-1.28,d*1.11);
        box(p,S,x,h*.5,z+sign*d*.52,w*.39,h-1.17,.1)
      }
    }
  }
  function pipe(p,x,y,z,len,r,collars){
    axial(p,C,x,y,z,r,len,14);
    for(let i=0;i<=collars;i++){
      const dz=z-len*.5+.06+(len-.12)*i/collars;
      axial(p,I,x,y,dz,r*1.26,r*.45);
      axial(p,B,x,y,dz,r*1.32,r*.15)
    }
  }
  // A split sheave with actual gaps around each spoke and a turned hub.
  function wheel(p,x,y,z,r,n=6,metal=B,depth=.18,phase=.1){
    const a=group(p,x,y,z);a.rotation.z=phase;
    const o=mesh(a,metal,geo('wh'+n,()=>new T.TorusGeometry(.935,.065,5,n*3)),0,0,0);
    o.scale.set(r,r,r*depth/.13);
    axial(a,I,0,0,0,r*.225,r*(depth+.07),10);
    axial(a,B,0,0,0,r*.13,r*(depth+.16),10);
    for(let j=0;j<n;j++){
      const t=j*tau/n;
      box(a,metal,Math.sin(t)*.52*r,Math.cos(t)*.52*r,0,r*.087,r*.81,r*.106).rotation.z=-t;
    }
    return a;
  }
  function highWindow(p,x,y,z,w,h){
    const a=group(p,x,y,z);
    box(a,'glass',0,h/2,0,w,h,.042);
    for(let i=-2;i<=2;i++)box(a,I,w*i/5,h*.5,0,i===0?.11:.06,h,.095);
    for(let i=0;i<=4;i++)box(a,i===0?D:I,0,h*i/4,0,w,i===0?.2:.063,.086)
  }
  function turret(p,x,z,base,r){
    const a=group(p,x,base,z);
    cyl(a,S,0,1.38,0,r*.82,2.76,8);
    for(const y of [.2,2.04,2.7])cyl(a,L,0,y,0,r,.19,8);
    cyl(a,I,0,3.46,0,r*.64,1.4,12);
    for(let i=0;i<8;i++)cyl(a,B,Math.cos(i*pi/4)*r*.72,3.47,Math.sin(i*pi/4)*r*.72,.058,1.44,6);
    cyl(a,B,0,4.15,0,r*.91,.14,12);
    cyl(a,I,0,4.42,0,r*.86,.5,12,.82);
    cyl(a,I,0,4.94,0,r*.706,.54,12,.22);
    cyl(a,G,0,5.58,0,.15,.9,8,.16)
  }
  function clock(p,x,y,z,r){
    const a=group(p,x,y,z,pi);
    axial(a,B,0,0,0,r*1.22,.72,44);
    axial(a,I,0,0,.39,r*1.12,.17,44);
    axial(a,G,0,0,.47,r*.98,.11,44);
    axial(a,L,0,0,.56,r*.92,.12,44);
    for(let j=0;j<48;j++){
      const t=tau*j/48;
      box(a,I,Math.sin(t)*r*.76,Math.cos(t)*r*.76,.637,j%4?.035:.098,r*(j%4?.08:.25),.045).rotation.z=-t;
    }
    for(const [t,k] of [[.78,.7],[-1,.56]]){
      box(a,K,Math.sin(t)*k*r*.4,Math.cos(t)*k*r*.4,.69,.123,k*r*1.2,.102).rotation.z=-t;
    }
    axial(a,B,0,0,.73,r*.104,.16,12)
  }
  function gearSet(p,x,y,z,r,n){
    const g=add(p,gear(r,n),x,y,z);
    g.rotation.z=.125;
    return g;
  }
  function rail(p,x,z,width,y=0){
    box(p,I,x,y+.92,z,width,.08,.068);box(p,B,x,y+1,z,width,.072,.126);
    box(p,I,x,y+.25,z,width,.065,.072);
    const count=Math.ceil(width/.42);
    for(let i=0;i<=count;i++)box(p,I,x+width*(i/count-.5),y+.5,z,.059,1,.059);
  }
  // West and east retaining arcades above the city. A continuous stone
  // foundation under the working surface avoids suspended interiors.
  for(const [center,len,width] of [[-30,37,39.2],[-.75,21.5,32],[27,34,36],[58,28,33]]){
    box(hall,D,0,-17.45,center,width-.5,33.1,len);
    box(hall,S,0,-.75,center,width+.18,.5,len);
    box(hall,center===-.75?W:'tile',0,-.25,center,width,.5,len);
    for(let i=0;i<2;i++){
      const sign=i*2-1,x=sign*(width/2-.21);
      for(let j=0;j<len/8;j++){
        const z=center-len*.5+1.7+j*7.9;
        box(hall,S,x,-17.4,z,1.68,32.65,1.88);
        box(hall,L,x,-3.3,z,2.34,.45,2.34);
        box(hall,S,x,-2,z,2.16,2.18,2.16);
      }
      box(hall,L,x,-1,center,1.26,.32,len)
    }
  }
  // Arrival court with flush turntable and engraved radial inlays.
  const court=group(hall,0,0,-30);
  for(const [r,m,t] of [[13.5,D,.23],[13,B,.075],[12.55,D,.08],[10.3,B,.12],[8.7,D,.06],[6.3,B,.3],[5.9,I,.16],[5.4,G,.055],[3.55,D,.13],[2.55,B,.12],[1.85,I,.36]])
    annulus(court,m,0,.013,0,r,t,80);
  for(let i=0;i<72;i++){
    const a=group(court,0,0,0,i*pi/36);
    box(a,i%3===0?B:D,0,.012,11.36,i%3===0?.158:.075,.016,i%3===0?1.92:.56);
    if(i%3===0)box(a,B,0,.013,3.1,.13,.017,1.96)
  }
  for(const sign of [-1,1]){
    const side=group(court,sign*18.4,0,0,-sign*pi/2);
    for(let j=0;j<=4;j++){
      const x=-17.6+8.8*j;
      pier(side,x,0,5.5,1.6,1.78);
      box(side,S,x,7.96,0,1.6,4.92,1.78);
      if(j%2===0)turret(side,x,0,10.37,1.04);
      if(j===4)continue;
      arch(side,x+4.4,5.5,0,3.6,4.9,1.72,.48);
      rail(side,x+4.4,0,7.2);
      box(side,S,x+4.4,.17,0,7.2,.34,1.38)
    }
    box(side,L,0,10.39,0,36.65,.38,2.32);
    pipe(group(side,0,11.36,.77,pi/2),0,0,0,36.7,.58,12);
    for(const x of [-15.8,-7,1.8,10.6])box(side,B,x,10.73,.77,.37,.33,.65);
    const end=group(court,sign*11.64,0,-17.9);
    rail(end,0,0,15.2);
    for(const j of [-1,1]){pier(end,j*7.45,0,2.4,1.2,1.2,false);turret(end,j*7.45,0,2.39,.76)}
  }
  // Triumph gate. The wheel floats clear of the clock frame on a through axle.
  const gate=group(hall,0,0,-12);
  for(const s of [-1,1]){
    pier(gate,4.95*s,0,7.2,2.1,2.8);
    box(gate,S,4.95*s,10.68,0,2.1,6.96,2.8);
    box(gate,L,4.95*s,14.18,0,2.54,.36,3.1);
    for(const [w,h,y] of [[1.78,6.4,17.52],[1.3,1.8,21.61],[2,.32,20.61]]){
      box(gate,S,6.35*s,y,.5,w,h,2.36)
    }
    box(gate,S,6.35*s,12.2,.5,1.78,4.4,2.36);
    turret(gate,6.35*s,.5,22.4,.97);
    for(const x of [3.83,5.82]){
      cyl(gate,L,s*x,6.9,-1.48,.295,13.8);
      for(const y of [.39,1.02,6.74,7.27,13.07,13.82])cyl(gate,S,s*x,y,-1.48,.41,.24);
    }
    arch(gate,9.9*s,5.18,0,3.9,5.14,1.82,.48,17);
    pier(gate,14.89*s,0,5.18,2.18,2.13);
    box(gate,S,14.89*s,7.74,0,2.18,5.12,2.13);
    box(gate,L,11*s,10.34,0,10.32,.42,2.54);
    turret(gate,14.89*s,0,10.53,1.25);
    pipe(group(gate,s*10.04,11.13,.28,pi/2),0,0,0,9.18,.57,4);
    box(gate,P,4.94*s,4.25,-1.426,.66,4.17,.072);
    box(gate,B,4.94*s,6.36,-1.51,1.18,.15,.18);
    box(gate,B,4.94*s,2.09,-1.51,.73,.092,.11);
    wheel(gate,4.94*s,5.44,-1.54,.27,6,G);
    bar(gate,I,[s*6.34,16,0],[0,20.4,0],.94,.72);
    bar(gate,B,[s*5.54,13.82,-1.2],[0,16.25,-1.2],.39,.44);
    wheel(gate,2.76*s,12.69,-1.22,.75,7,C)
  }
  arch(gate,0,7.2,0,3.9,6.8,2.2,.54,19);
  box(gate,L,0,13.96,0,11,.41,2.66);
  axial(gate,I,0,20.4,-.55,.76,3.75,16);
  box(gate,I,0,20.4,.48,12.74,.75,.62);
  gearSet(gate,0,20.4,-1.21,5.92,48);
  axial(gate,C,0,20.4,-1.89,1.21,1.14,24);
  wheel(gate,0,20.4,-2.52,1.21,10,B);
  clock(gate,0,13.76,-1.4,1.75);

  // High clerestories over the parts street, a tiled sawtooth roof and
  // open trussed lanterns over each of the vehicle bays.
  function roofTruss(parent,x,z,w,h,rise){
    const a=group(parent,x,h,z);
    box(a,W,0,0,0,w+.28,.33,.29);
    box(a,I,0,-.25,0,w+.35,.13,.34);
    box(a,I,0,rise*.51,0,.21,rise+.23,.28);
    for(const s of [-1,1]){
      bar(a,W,[s*w*.5,0,0],[0,rise,0],.32,.38);
      bar(a,W,[s*w*.34,.01,0],[s*w*.22,rise*.56,0],.16,.2);
      bar(a,W,[0,0,0],[s*w*.22,rise*.56,0],.17,.2);
      for(const xx of [.5,.335])box(a,I,s*w*xx,0,0,.32,.47,.36)
    }
  }
  function gable(p,x,z,len,w,h,rise){
    for(const s of [-1,1]){
      for(const [left,right,m] of [[0,.18,R],[.18,.56,'glass'],[.56,1,R]]){
        const u=(left+right)*.5;
        const o=box(p,m,x+s*w*.5*u,h+rise*(1-u)+.21,z,Math.hypot(w*.5,rise)*(right-left),m===R?.24:.046,len);
        o.rotation.z=-s*Math.atan2(rise,w*.5);
      }
      for(const k of [0,.18,.37,.56,.79,1])box(p,W,x+s*w*.5*k,h+rise*(1-k)+.07,z,.135,.21,len);
      for(let q=-len*.5;q<=len*.5;q+=1.8){
        bar(p,I,[x+w*.09*s,h+rise*.82+.2,z+q],[x+w*.28*s,h+rise*.44+.2,z+q],.066,.076)
      }
    }
    box(p,C,x,h+rise+.38,z,.42,.24,len+.15)
  }
  function shed(p,center,len,w,bays){
    for(const sign of [-1,1]){
      const a=group(p,sign*w,0,center,-sign*pi/2);
      const span=len/bays;
      for(let i=0;i<=bays;i++){
        const u=-len/2+i*span;
        pier(a,u,0,5.55,1.28,1.1);
        box(a,S,u,8.62,0,1.28,6.14,1.08);
        if(i<bays){
          const x=u+span*.5;
          arch(a,x,5.55,0,(span-1.28)/2,6.12,1.07,.42,13);
          box(a,S,x,1.19,0,span-1.28,2.38,1.07);
          highWindow(a,x,2.38,0,span-1.28,3.17+(span-1.28)*.5);
          box(a,L,x,2.38,0,span-.98,.16,1.29);
        }
      }
      box(a,L,0,11.7,0,len+1.54,.33,1.68);
      box(a,S,0,12.35,0,len+1.6,1.15,1.19);
      box(a,L,0,12.96,0,len+1.85,.19,1.5)
    }
  }
  shed(hall,-.8,20.8,15.31,3);
  shed(hall,26.9,33.8,17.25,4);
  gable(hall,0,-.8,21.5,31.65,13,3.85);
  for(const z of [-10.5,-5.45,0,4.97,9.44])roofTruss(hall,0,z,30.67,13,3.85);
  for(const x of [-9,0,9]){
    gable(hall,x,26.92,34.68,9,13.24,3.1);
    for(let j=0;j<=5;j++)roofTruss(hall,x,10+j*6.7,9,13.24,3.1);
  }
  for(const s of [-1,1]){
    const xf=s*15.73;
    box(hall,R,xf,13.36,26.92,4.46,.25,34.68).rotation.z=s*.09;
    for(const x of [s*4.5,s*13.5]){
      box(hall,I,x,12.97,26.88,.36,.45,34.9);
      box(hall,B,x,12.72,26.88,.45,.08,35);
      box(hall,W,x,11.98,26.88,.42,.22,34.87);
      for(let i=0;i<17;i++){
        bar(hall,I,[x,12,(10+i*2)],[x,12.92,(11+i*2)],.135,.135);
        bar(hall,I,[x,12.92,(11+i*2)],[x,12,(12+i*2)],.135,.135)
      }
    }
    pipe(hall,s*13.62,7.55,17.1,53.72,.37,13);
    pipe(hall,s*13.66,6.75,17.1,53.72,.19,9);
    for(const z of [-7.5,5.22,16.65,30.18,40.88]){
      cyl(hall,I,s*13.63,9.67,z,.071,6.41,6);
      box(hall,B,s*13.63,6.46,z,.55,.14,.35)
    }
    // Side arcades frame a narrower street for close work, with parts
    // reachable on each side and no piers projecting into the centre.
    const nave=group(hall,s*6.94,0,-.78,-s*pi/2);
    for(let i=0;i<=3;i++){
      const x=-10.32+i*6.88;
      pier(nave,x,0,6.53,1.15,1.27);
      if(i<3){
        arch(nave,x+3.44,6.53,0,2.865,3.58,1.03,.37,13);
        box(nave,S,x,8.32,0,1.15,3.58,1.04);
        for(const dx of [1.53,5.17]){
          cyl(nave,I,x+dx,11.62,0,.103,3.1,8);
          box(nave,B,x+dx,11.31,0,.31,.31,.31)
        }
      }
    }
    box(nave,L,0,10.13,0,21.6,.28,1.46);
    const wall=group(hall,0,0,9.48);
    pier(wall,s*3.62,0,4.5,1.34,1.77);
    box(wall,S,s*3.62,8.81,0,1.34,8.62,1.6);
    arch(wall,s*9.63,6.53,0,5.34,6.61,1.54,.55,17);
    box(wall,S,15.97*s,6.52,0,2,13.04,1.52);
    box(wall,L,14.98*s,6.44,0,.83,.22,1.92);
  }
  arch(hall,0,4.5,9.48,2.95,3.68,1.54,.42,15);
  box(hall,L,0,8.15,9.48,8.87,.34,2.02);
  for(let k=-1;k<=1;k++){
    highWindow(hall,k*1.95,8.34,9.48,1.95,4.66);
    box(hall,S,k*1.95+.94,10.63,9.47,.26,4.85,1.41);
  }
  // Three aisles have identical clear widths from the building line to
  // the test area. Each gable has glazed lights inset above the cornice.
  for(const x of [-13.5,-4.5,4.5,13.5]){
    pier(hall,x,43.36,6.78,1.66,1.7);
    box(hall,S,x,9.19,43.36,1.66,4.82,1.66);
    box(hall,W,x,12.47,43.36,1.66,1.74,.84);
    for(const side of [-1,1]){
      const shaft=group(hall,x,0,43.36+side*.89);
      wheel(shaft,0,5.08,0,.42,6,C);
      cyl(shaft,I,0,2.91,0,.042,4.25,6);
      box(shaft,B,0,1.19,0,.26,.43,.14)
    }
  }
  for(const x of [-9,0,9]){
    arch(hall,x,6.78,43.36,3.67,4.79,1.62,.53,19);
    highWindow(hall,x,11.64,43.36,7.34,1.63);
    for(let j=-5;j<=5;j++){
      const h=2.83-Math.abs(j)*.51;
      box(hall,'glass',x+j*.74,13.3+h*.5,43.36,.75,h,.06);
      box(hall,I,x+j*.74,13.3+h*.5,43.36,.069,h,.125)
    }
    box(hall,W,x,14.46,43.36,6.37,.08,.15);
  }
  box(hall,L,0,11.51,43.37,35.82,.31,2.03);
  for(const s of [-1,1]){
    box(hall,S,s*15.77,6.35,43.36,2.91,12.7,1.36);
    box(hall,D,s*15.77,.55,43.36,2.96,1.1,1.6);
    turret(hall,s*15.87,43.36,12.69,1.32);
  }
  // Fittings are close-up scale. Plane of each cabinet face is local +Z.
  function cabinet(a,x,y,z,w,h,cols,rows){
    const s=group(a,x,y,z),cw=(w-.18)/cols,ch=(h-.25)/rows;
    box(s,K,0,h/2,0,w-.09,h-.15,.56);
    for(const sign of [-1,1])box(s,W,sign*(w*.5-.036),h/2,0,.082,h,.67);
    box(s,W,0,h-.05,0,w+.1,.15,.73);
    box(s,I,0,.073,0,w+.07,.13,.65);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const u=(i-(cols-1)*.5)*cw,v=.14+(j+.5)*ch,d=rnd()<.95?.32:.52;
      box(s,rnd()<.83?W:P,u,v,d,cw-.024,ch-.024,.097);
      box(s,B,u,v,d+.067,cw*.35,ch*.33,.044);
      box(s,K,u,v,d+.095,cw*.19,ch*.1,.032)
    }
  }
  function keg(a,x,y,z,r,h,m){
    cyl(a,m,x,y+h/2,z,r,h,10);
    for(const u of [.14,.87])cyl(a,I,x,y+h*u,z,r*1.04,h*.075,10);
    cyl(a,B,x+r*.49,y+h,z,r*.19,.08,8)
  }
  function crate(a,x,y,z,w,h,d){
    box(a,W,x,y+h/2,z,w,h,d);
    for(const s of [-1,1]){
      box(a,I,x+s*w*.36,y+h/2,z,.052,h+.024,d+.022);
      box(a,W,x,y+h*.5+s*h*.39,z,w+.038,.069,d+.045)
    }
    box(a,L,x,y+.44*h,z+d*.5+.007,w*.29,h*.305,.017)
  }
  function lamp(a,x,y,z,h){
    cyl(a,I,x,y-h/2,z,.022,h,6);
    cyl(a,C,x,y-h,z,.115,.21,8,.75);
    cyl(a,P,x,y-h-.14,z,.32,.18,12,.3);
    cyl(a,'hot',x,y-h-.263,z,.153,.086,10,.82);
    cyl(a,B,x,y-h-.227,z,.338,.036,12)
  }
  function table(a,x,z,withPlan=false){
    const p=group(a,x,0,z);
    box(p,W,0,.864,0,3.2,.12,1.17);
    box(p,I,0,.758,0,2.96,.127,1.01);
    for(const s of [-1,1]){
      for(const t of [-1,1])box(p,W,s*1.31,.366,t*.402,.134,.734,.135);
      box(p,I,s*1.31,.122,0,.17,.096,.95);
      box(p,B,s*1.35,.754,.538,.19,.114,.039)
    }
    box(p,W,0,.24,0,2.7,.09,.82);
    crate(p,-.72,.29,0,.83,.36,.62);
    const vise=group(p,1.04,.924,.28);
    cyl(vise,K,0,.055,0,.17,.11,10);
    box(vise,I,0,.16,0,.24,.12,.56);
    for(const v of [-.18,.21]){
      box(vise,I,0,.235,v,.27,.22,.115);
      box(vise,B,0,.31,v,.31,.056,.122)
    }
    axial(vise,B,0,.166,.283,.035,.28,8);
    box(vise,I,0,.166,.42,.031,.33,.026).rotation.z=.42;
    if(withPlan){
      const q=group(p,-.29,.928,0,.12);
      box(q,'chalk',0,0,0,1.02,.01,.67);
      for(const u of [-.275,.275]){
        annulus(q,P,u,.008,0,.154,.011,16);
        annulus(q,P,u,.008,0,.102,.006,16)
      }
      for(const u of [-.23,.23])box(q,P,0,.007,u,.84,.002,.012);
      box(q,'red',.37,.017,.08,.016,.016,.27).rotation.y=.42;
      cyl(q,L,-.522,.056,0,.059,.665,9).rotation.x=pi/2;
    }else{
      axial(p,I,-.64,1.075,-.15,.139,.65,10).rotation.z=pi/2;
      wheel(p,-.64,1.074,.21,.153,5,B);
      box(p,I,.12,.972,.17,.07,.091,.55).rotation.y=.46;
      box(p,C,.24,.979,.418,.32,.104,.1).rotation.y=.46;
      for(let j=0;j<3;j++)cyl(p,j===1?B:C,-1.26+j*.16,1.023,-.32,.07,.21,8)
    }
  }
  function pulley(a,x,y,z,r,drop,side=1){
    const p=group(a,x,y,z);
    wheel(p,0,0,0,r,8,B);
    axial(p,I,0,0,0,.13,.88);
    for(const s of [-1,1]){
      bar(p,I,[0,0,s*.35],[r*side*1.38,r*1.04,s*.35],.127,.128);
      bar(p,W,[0,0,s*.35],[r*side*1.62,0,s*.35],.18,.19);
      cyl(p,K,r*s*.94,-drop/2,0,.028,drop,6)
    }
    axial(p,C,0,-drop,0,.116,r*2.03,8).rotation.y=pi/2;
    const hook=mesh(p,B,geo('hook',()=>new T.TorusGeometry(.17,.041,4,10,pi*1.62)),0,-drop-.236,0);
    hook.rotation.z=pi*.46;
  }
  for(const s of [-1,1]){
    const aisle=group(hall,s*5.67,0,-.83,-s*pi/2);
    for(let j=0;j<3;j++){
      const u=(j-1)*6.74;
      cabinet(aisle,u-1.77,0,0,1.96,3.97,4,8);
      table(aisle,u+1.01,.23,j===2);
      box(aisle,W,u+1.12,1.98,-.22,3.21,2.1,.21);
      for(const h of [1.77,2.97,3.22])box(aisle,W,u+1.12,h,.07,3.37,.095,.59);
      box(aisle,C,u+1.1,3.01,.37,3.38,.052,.04);
      for(let k=0;k<6;k++){
        const dx=u-.35+k*.54;
        const h=.19+.48*rnd();
        cyl(aisle,[I,B,W,C][k%4],dx,1.83+h*.5,.06,.076+rnd()*.087,h,8);
        cyl(aisle,B,dx,1.85+h,.06,.063,.074,8)
      }
      for(let k=0;k<3;k++){
        const dx=u+.08+k*1.06;
        wheel(aisle,dx,2.52,.34,.29+rnd()*.15,6,k===1?C:I,.23,rnd());
        bar(aisle,B,[dx-.25,1.37,.04],[dx+.29,1.37,.04],.12);
        crate(aisle,dx,3.29,.01,.61+rnd()*.39,.31+rnd()*.44,.55)
      }
      keg(aisle,u-1.95,.01,1.03,.31,.92,j===1?C:P);
      if(j!==1)crate(aisle,u-1.12,0,1.15,.72,.52,.56);
      lamp(aisle,u+1.1,6.42,.79,2.18+rnd()*.32);
      box(aisle,I,u+1.1,6.48,.21,.16,.15,1.27);
      wheel(aisle,u-1.63,5.08,.33,.81+rnd()*.29,8,j%2===0?B:I,.176,rnd());
      axial(aisle,C,u-1.63,5.08,-.42,.16,1.59);
      if(j!==1)wheel(aisle,u-.09,5.99,.17,.55,6,C);
    }
    const rr=s===-1?2.89:1.84,zz=s===-1?2.16:-5.6;
    gearSet(hall,s*5.85,rr+.12,zz,rr,32);
    axial(hall,B,s*5.85,rr+.12,zz,.28,1.48);
    for(const d of [-1,1])bar(hall,I,[s*4.1,.09,zz+d*.38],[s*5.85,rr+.12,zz+d*.38],.28);
    for(const z of [-5.43,4.97]){
      box(hall,W,s*4.16,10.34,z,6.15,.37,.39);
      bar(hall,I,[s*1.85,10.35,z],[s*1.85,13.03,z],.127);
      pulley(hall,s*2.74,9.29,z,.91,2.76,s)
    }
    for(const k of [0,1]){
      const p=group(hall,s*(3.45+k*.65),0,7.42,-s*.76);
      const q=group(p,0,.008,0);q.rotation.x=-.23;
      box(q,L,0,.86,0,.604,1.73,.064);
      for(const y of [.47,1.25])box(q,W,0,y,.046,.47,.65,.035);
      for(const y of [.47,1.25])box(q,L,0,y,.071,.37,.55,.02);
      cyl(q,B,.244,.87,.104,.053,.1,8).rotation.x=pi/2;
    }
    // A second line of benches against the outer brickwork, visible in
    // reverse angles past the rows of suspended wheels.
    for(let j=0;j<3;j++){
      const a=group(hall,s*13.66,0,-8+j*7,-s*pi/2);
      box(a,W,0,2.29,0,4.7,4.58,.33);
      for(let k=0;k<3;k++){
        box(a,I,0,.47+k*1.51,.3,4.72,.13,.85);
        for(let b=0;b<3;b++)crate(a,-1.51+b*1.52,.535+k*1.51,.34,1.37,.52+rnd()*.71,.7)
      }
    }
  }
  for(const z of [-7.6,0,6.87]){
    box(hall,I,0,10.76,z,13.83,.35,.23);
    lamp(hall,0,10.61,z,3.52)
  }
  function testPost(p,x,z,n){
    const a=group(p,x,0,z);
    for(const s of [-1,1]){
      bar(a,I,[s*.36,.08,-.1],[0,1.23,0],.088);
      box(a,C,s*.36,.07,-.1,.29,.13,.26)
    }
    bar(a,I,[0,.06,.43],[0,1.23,0],.082);
    cyl(a,B,0,1.27,0,.128,.32,10);
    axial(a,B,0,1.65,0,.43,.27,16);
    axial(a,I,0,1.65,0,.354,.33,16);
    axial(a,L,0,1.65,0,.312,.349,16);
    for(let i=0;i<n;i++)box(a,P,(i-(n-1)*.5)*.12,1.65,0,.064,.297,.369);
    for(let k=0;k<2;k++){
      const dx=-.23+k*.57;
      const b=mesh(a,I,geo('weight',()=>new T.SphereGeometry(.25,10,7)),dx,.235,-.5);
      b.scale.y=.94;
      cyl(a,B,dx,.475,-.5,.075,.09,8);
      mesh(a,B,geo('ring',()=>new T.TorusGeometry(.082,.023,4,10)),dx,.577,-.5)
    }
  }
  for(const s of [-1,1]){
    // Clear of the two-metre envelope on either side of each centreline.
    for(const j of [0,1,2,3]){
      const z=13.69+j*8.38;
      const line=group(hall,s*14.96,0,z,-s*pi/2);
      table(line,-1.22,0,j%2===0);
      if(j%2===0)cabinet(line,1.64,0,0,2.11,2.69,4,6);
      else{
        wheel(line,1.87,1.21,.15,1.18,8,I);
        axial(line,B,1.87,1.21,-.48,.16,1.85);
        keg(line,.85,.005,.77,.32,.92,C)
      }
      for(let k=0;k<2;k++)crate(line,1.78+k*.315,k*.46,-.84,1.12-k*.18,.46,.68);
      pier(hall,s*13.5,z-3.56,7.87,1.28,1.56);
      box(hall,W,s*13.5,9.92,z-3.56,.87,4.2,1.09);
      const p=group(hall,s*13.5,0,z-3.56);
      box(p,W,-s*1.57,9.36,0,3.7,.38,.46);
      bar(p,I,[0,7.44,0],[-s*2.24,9.35,0],.21);
      lamp(p,-s*3.17,9.31,0,2.95);
      pulley(p,-s*1.71,8.18,0,1.12,1.86,s);
    }
    for(const z of [15.36,35.31]){
      const p=group(hall,s*4.5,0,z);
      box(p,I,0,11.68,0,.56,.42,3.52);
      wheel(p,0,10.85,0,.92,8,B);
      axial(p,I,0,10.85,0,.26,1.45);
      for(const side of [-1,1])box(p,I,0,11.18,side*.52,.37,1.26,.18);
      for(const off of [-.83,.83])cyl(p,K,off,8.32,0,.029,5.07,6);
      box(p,B,0,5.79,0,1.94,.15,.145);
      lamp(p,0,5.79,0,.65)
    }
    table(group(hall,s*4.5,0,23.38,-s*pi/2),0,0,true);
    table(group(hall,s*4.5,0,18.43,-s*pi/2),0,0);
    keg(hall,s*4.5,0,20.85,.37,.93,P);
    crate(hall,s*4.5,0,25.7,1.14,.88,.88);
    const outer=group(hall,s*15.94,0,58,-s*pi/2);
    rail(outer,0,0,27.95);
    box(outer,S,0,.205,0,28,.41,.71);
    pipe(hall,s*15.38,1.57,58,28,.33,7);
    for(const z of [45,50,55,60,65,70]){
      box(hall,D,s*15.38,.68,z,.78,1.36,.61);
      box(hall,B,s*15.38,1.25,z,.84,.16,.68)
    }
  }
  for(const lane of [-1,0,1]){
    const x=lane*9;
    const a=group(hall,x,0,0);
    for(const s of [-1,1]){
      testPost(a,s*3.01,41.56,lane+2);
      box(a,D,s*3.67,.007,27.3,.105,.014,28.4);
      box(a,B,s*3.48,.009,27.3,.078,.017,28.4);
      for(const z of [16,23,30,37,47,54,61,68]){
        box(a,I,s*3.25,.011,z,.44,.019,.11)
      }
      box(a,P,s*2.87,.008,57.85,.167,.016,27.9);
      box(a,B,s*2.58,.01,57.85,.074,.017,27.9);
      for(let j=0;j<27;j++){
        const w=j%5===0?.53:.25;
        box(a,'chalk',s*(2.43-w*.5),.009,45+j,w,.019,.073)
      }
      for(const z of [47.36,63.42]){
        const b=group(a,s*3.2,0,z);
        box(b,I,0,.74,0,.16,1.48,.16);
        cyl(b,B,0,.18,0,.19,.36,8);
        for(let k=0;k<4;k++)box(b,k%2===0?'line':K,0,.57+k*.28,0,.181,.277,.18);
        cyl(b,'hot',0,1.59,0,.116,.21,10);
        cyl(b,P,0,1.74,0,.196,.13,10,.42)
      }
    }
    for(const z of [19.38,33.2]){
      annulus(a,D,0,.013,z,2.34,.086);
      annulus(a,B,0,.016,z,2.13,.042);
      for(let j=0;j<8;j++){
        const tick=group(a,0,.017,z,j*pi/4);
        box(tick,B,0,0,2.23,.18,.012,.16)
      }
    }
    for(const z of [14.14,39.07,49.7]){
      for(let k=0;k<lane+2;k++)box(a,P,(k-(lane+1)*.5)*.391,-.003,z,.155,.013,1.23);
      for(const d of [-1,1])box(a,D,0,-.003,z+d*.63,.61+lane*.39,.013,.075)
    }
    for(const z of [44.62,67.73]){
      box(a,D,0,-.002,z,5.43,.009,.24);
      box(a,'line',0,.0001,z,5.46,.008,.11)
    }
    for(const z of [54.2,57.8]){
      box(a,W,0,.009,z,4.47,.02,.4);
      for(const side of [-1,1])box(a,B,side*1.91,.018,z,.13,.017,.38)
    }
  }
  // Workshop trade stalls and the geared dial give the court a scale change
  // from individual tools up to the machine above the gates.
  function standard(p,x,y,z,drop){
    const a=group(p,x,y,z);
    box(a,C,0,0,0,1.46,.09,.109);
    box(a,P,0,-drop*.5,.03,1.125,drop,.061);
    for(const s of [-1,1])box(a,B,s*.502,-drop*.5,.03,.041,drop+.028,.071);
    for(const u of [.19,.34,drop-.135])box(a,G,0,-u,.03,1.13,.043,.072);
    wheel(a,0,-drop*.49,.013,.342,8,G,.29);
  }
  for(const s of [-1,1]){
    box(gate,S,s*17.16,5.22,.09,2.56,10.44,1.71);
    box(gate,L,s*17.16,10.42,.09,2.66,.31,2.1);
    box(gate,L,s*14.92,4.05,-1.08,1.83,7.94,.31);
    for(const h of [.32,1.43,7.96,8.31,10.54]){
      box(gate,h===1.43?S:L,14.91*s,h,-.27,2.45,.24,2.49);
    }
    standard(gate,14.92*s,7.83,-1.319,4.61);
    box(gate,S,s*4.97,9.81,-1.46,1.15,3.81,.27);
    for(const h of [8.32,11.56])box(gate,L,s*4.97,h,-1.67,1.58,.21,.49);
    axial(gate,I,s*4.97,10.05,-1.628,.46,.179,18);
    axial(gate,'hot',s*4.97,10.05,-1.728,.335,.102,18);
    wheel(gate,s*4.97,10.05,-1.8,.46,8,B);
    bar(gate,L,[s*2.16,14.15,-1.1],[s*5.53,11.15,-1.1],.29,.46);
    box(gate,S,s*6.36,13.81,.43,1.93,.38,2.62);
    box(gate,L,s*6.36,17.35,.43,1.95,.22,2.62);
    box(gate,C,s*6.36,17.01,.43,1.94,.13,2.57);
    for(const h of [14.24,18.52])box(gate,L,s*6.35,h,-.763,.81,3.19,.26);
    for(const j of [-1,1]){
      const u=9.91*s+j*4.04;
      cyl(gate,L,u,2.77,-1.03,.233,5.51,10);
      for(const v of [.24,.68,4.96,5.29])cyl(gate,S,u,v,-1.03,.375,.218,10)
    }
    for(const u of [-1,1])bar(gate,I,[s*9.93+u*2.32,8.23,.37],[s*9.93+u*1.34,6.99,.37],.18,.28);
    wheel(gate,s*9.93,7.52,-.42,1.42,8,B);
    axial(gate,I,s*9.93,7.52,0,.205,1.67);
    box(gate,I,s*9.93,7.52,.37,5.62,.26,.24);
    for(const j of [-1,1])wheel(gate,s*9.93+j*2.09,7.24,-.47,.71,6,C);
    for(const z of [-39,-28,-19.5]){
      const a=group(hall,s*15.86,0,z,-s*pi/2);
      for(const u of [-2.24,2.24]){
        box(a,W,u,1.88,-.88,.157,3.76,.16);
        box(a,I,u,.255,-.88,.225,.51,.227);
        bar(a,W,[u,2.16,-.81],[u,3.14,1.38],.142,.165);
        bar(a,W,[u,3.71,-1.15],[u,3.08,1.75],.162,.17);
      }
      const roof=box(a,R,0,3.54,.27,5.31,.162,3.24);
      roof.rotation.x=.215;
      box(a,W,0,3.13,1.83,5.43,.2,.18);
      for(let k=0;k<8;k++)box(a,k%2===0?P:W,-2.357+k*.669,2.935,1.83,.661,.231,.09);
      if(z===-28){
        table(a,.26,.12,true);
        keg(a,-1.88,.003,.32,.42,1.06,C)
      }else{
        for(let k=0;k<3;k++)crate(a,(k-1)*1.48,0,.07,1.24,.64+rnd()*.24,1.09);
        keg(a,1.82,0,1.16,.338,.83,P);
        wheel(a,-1.29,.83,1.32,.83,8,B);
        axial(a,I,-1.29,.83,.81,.137,1.29)
      }
      lamp(a,1.63,3.18,1.78,.38);
    }
    for(const z of [-43,-33,-23]){
      const a=group(hall,s*12.62,0,z);
      cyl(a,D,0,.24,0,.325,.48,8);
      cyl(a,C,0,1.54,0,.111,2.4,8);
      for(const h of [.57,1.02,2.69])cyl(a,B,0,h,0,.174,.095,8);
      cyl(a,I,0,2.91,0,.171,.387,8,1.78);
      cyl(a,'hot',0,3.496,0,.224,.79,8);
      for(const u of [-1,1])for(const v of [-1,1])box(a,I,u*.182,3.48,v*.182,.039,.783,.039);
      cyl(a,I,0,3.88,0,.369,.146,8);
      cyl(a,P,0,4.114,0,.339,.38,8,.08);
    }
    standard(hall,s*15.77,10.72,44.137,5.91);
    for(const y of [1.2,4.25,10.94])box(hall,L,s*15.79,y,43.36,3.21,.24,1.89);
    for(const x of [s*4.5,s*13.5]){
      for(const h of [1.56,4.68,7.19,10.73])box(hall,h===4.68?L:S,x,h,43.36,1.82,.126,1.89);
      box(hall,I,x,8.88,43.36,.54,2.08,1.74);
      wheel(hall,x,8.94,44.295,.61,7,C);
      wheel(hall,x,8.94,42.425,.61,7,C)
    }
  }
  for(const sign of [-1,1]){
    const store=group(hall,sign*3.69,0,-1.11);
    box(store,D,0,.009,0,.089,.019,19.64);
    box(store,B,-sign*.2,.009,0,.038,.018,19.64);
    for(let j=-5;j<=5;j++)box(store,B,-sign*.19,.021,j*1.64,.37,.011,.115);
  }
  // Above-grade test deck carries a retaining sill below each lane,
  // leaving the final span free for the common start apron.
  for(const x of [-9,0,9])box(hall,S,x,11.125,43.36,1.13,.48,2.026);
  return hall
}
