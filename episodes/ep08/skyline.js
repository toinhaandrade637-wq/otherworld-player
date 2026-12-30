'use strict';
// All dimensions are metres. Exterior wall assemblies use the same axes as
// the station: +Z extends down the street and the bus occupies the east lane.
function districtDetail08(){
 const cpu=!!renderer.cpu,night=roomID==='watch',site=rng08(409621);
 const unit=new THREE.BoxGeometry(),sheet=new THREE.PlaneGeometry();
 const pier=new THREE.CylinderGeometry(1,.54,1,cpu?6:12,1,true);
 const root=group(),sets=new Map(),lots=[];
 root.name='云上街区';
 const stats=layout.district={lots,draws:0,faces:0,parts:0,panes:0};
 function batchFor(label,geometry,roughness,metalness,extra={}){
  const material=new THREE.MeshStandardMaterial({roughness,metalness,vertexColors:cpu,...extra});
  const parts=[];sets.set(label,{geometry,material,parts});return parts
 }
 const stone=batchFor('楼板与竖框',unit,.65,.07);
 const trim=cpu?stone:batchFor('阳极氧化铝',unit,.38,.72);
 const footing=batchFor('锥形支承',pier,.72,.03);
 const glass=batchFor('镀膜窗',sheet,.216,.49,{envMapIntensity:1.15});
 const band=cpu?glass:batchFor('层间背板',sheet,.53,.52);
 const clear=cpu?glass:batchFor('内街玻璃',sheet,.148,.41,{transparent:true,opacity:.39,depthWrite:false,envMapIntensity:1.27});
 const blinds=cpu?glass:batchFor('遮光帘',sheet,.86,.014);
 const glow=night?batchFor('值夜灯',sheet,.43,.11,{emissive:'#ffd8a9',emissiveIntensity:.74}):null;
 const colour=new THREE.Color();
 function put(parts,x,y,z,w,h,d,tint,yaw=0,variation=1){
  colour.set(tint).multiplyScalar(variation);
  // The fallback compositor uses a much longer atmospheric range. Fade
  // its outer two blocks towards the horizon before shading.
  if(cpu&&!night){
   const k=clamp((Math.hypot(x,z-16)-21)*.008,0,.42);
   colour.lerp(haze,k)
  }
  parts.push([x,y,z,w,h,d,yaw,colour.r,colour.g,colour.b])
 }
 const haze=new THREE.Color('#b5cbdc');
 // Storey trim, stone reveal and glass tints for three related building types.
 const styles=[
  ['#e1dacf','#bcafa0','#716451','#65808b','#c3b29d'],
  ['#d7dddd','#afc0c3','#556774','#55778c','#aac1c9'],
  ['#eee8db','#c8c0b0','#816d58','#6b8181','#ccbfac']
 ];
 function tower(x,z,w,d,count,type,close=false){
  // The city lies beyond the concourse. Leave the exposed apron free on
  // both sides, including when it is seen from inside a carriage.
  if(!night)z+=51+Math.max(0,x)*1.23;
  const random=rng08(358017+lots.length*41519);
  const [ivory,alloy,brass,blue,sand]=styles[type];
  const step=[3.36,3.58,3.22][type],base=-step*2-.52;
  const top=base+step*count,cap=count-(type===1?1:2);
  lots.push({x,z,w,d,base,top,step,count});
  put(footing,x,base-57,z,w*.382,113.6,d*.386,ivory);
  put(stone,x,base-.41,z,w-.65,.57,d-.65,alloy);
  put(trim,x,base-.189,z,w+.38,.141,d+.38,brass);
  // Recessed top floors make a terrace. The parapet projects beyond the
  // glazing and the aluminium drip edge is separated from its soffit.
  for(const roof of [false,true]){
   const lo=roof?cap:0,hi=roof?count:cap,a=w-(roof?1.48:0),b=d-(roof?1.48:0);
   const h=(hi-lo)*step,y=base+step*lo,centre=y+h*.5;
   const inside=close&&!cpu;
   put(stone,x,centre,z,a-1.72,h,b-1.72,night?'#192632':'#3c4d55');
   for(let j=lo;j<hi;j++){
    const reveal=j%3===0||type===2?.47:.22;
    const height=base+step*j;
    put(stone,x,height,z,a+reveal,.246,b+reveal,j===lo?ivory:alloy);
    if(inside)put(trim,x,height-.112,z,a+reveal+.018,.047,b+reveal+.018,brass)
   }
   put(stone,x,y+h,z,a+.72,.287,b+.72,ivory);
   put(trim,x,y+h+.172,z,a+.68,.074,b+.68,brass);
   for(const sign of [-1,1])for(const edge of [-1,1])
    put(stone,x+sign*(a*.5-.097),centre,z+edge*(b*.5-.097),.28,h,.28,ivory);
   for(let side=0;side<4;side++){
    const yaw=side*Math.PI*.5,nx=Math.sin(yaw),nz=Math.cos(yaw);
    const length=side%2?b:a,depth=side%2?a:b;
    const bays=Math.max(3,Math.round(length/[1.62,1.95,2.28][type])),pitch=length/bays;
    function part(parts,t,Y,offset,width,height,thick,tint,v){
     const r=depth*.5+offset;
     put(parts,x+nx*r+nz*t,Y,z+nz*r-nx*t,width,height,thick,tint,yaw,v)
    }
    for(let k=1;k<bays;k++){
     const broad=type===2||k%3===0,t=k*pitch-length*.5;
     part(broad?stone:trim,t,centre,-.015,broad?.174:.082,h,broad?.41:.32,broad?ivory:alloy);
     if(inside){
      part(trim,t,centre,broad?.201:.125,broad?.086:.034,h,.028,brass);
      if(k%2===0)part(stone,t,centre,-.475,.114,h,.78,'#4e5960')
     }
    }
    if(cpu&&!close){
     // A separate curtain-wall lite at each floor. Keep its physical
     // mullions, slab edges and corner piers, even at skyline distances.
     for(let j=lo;j<hi;j++){
      part(glass,0,base+(j+.5)*step,-.094,length-.196,step-.12,1,blue,.82+random()*.28);
      stats.panes++
     }
     continue
    }
    for(let j=lo;j<hi;j++){
     const level=base+j*step;
     const fascia=type===1?.34:.56;
     part(band,0,level+fascia*.5+.072,-.074,length-.214,fascia,1,brass,.74);
     const sill=fascia+.08,paneHeight=step-sill-.071;
     const litFloor=random()<.24&&night;
     for(let k=0;k<bays;k++){
      const t=(k+.5)*pitch-length*.5;
      const warm=random()>.78,lit=random()>.37&&litFloor;
      const tint=warm?sand:blue,shade=.69+random()*.42;
      part(inside?clear:lit?glow:glass,t,level+sill+.5*paneHeight,cpu?-.142:-.095,pitch-.019,paneHeight,1,tint,shade);
      stats.panes++;
      if(close){
       // A real return behind the external glazing. The roller shade
       // ends independently of both the glass and the floor spandrel.
       if(inside)part(lit?glow:blinds,t,level+sill+.5*paneHeight,-.715,pitch,paneHeight,1,
        lit?'#fcdba3':warm?'#948776':'#475f6a',shade);
       const extent=random();
       if(extent>.49){
        const drop=paneHeight*(extent-.38)*1.41;
        part(blinds,t,level+step-.113-drop*.5,cpu?-.095:-.241,pitch-.11,drop,1,
         warm?'#d2c5ad':'#9aadb6',.68+random()*.31);
        if(inside)part(trim,t,level+step-.113-drop,-.241,pitch-.093,.039,.054,alloy)
       }
      }
     }
    }
    if(close&&type!==1&&!roof){
     // Brise-soleil supported by the projecting slab every third level.
     for(let j=3;j<hi;j+=3){
      const y=base+j*step;
      part(stone,0,y,.352,length-.52,.18,.62,ivory);
      part(trim,0,y+.98,.569,length-.62,.047,.054,brass);
      for(let k=0;k<=bays;k++)
       part(trim,(k/bays-.5)*(length-.65),y+.52,.569,.043,.89,.043,brass)
     }
    }
   }
  }
  put(stone,x,top+.83,z,w*.46,1.36,d*.46,alloy);
  put(trim,x,top+1.535,z,w*.49,.11,d*.49,brass);
  if(close||type===1){
   for(let k=-2;k<=2;k++)put(trim,x+k*.612,top+1.811,z,.475,.47,d*.281,alloy);
   if(type===1)put(trim,x+.69,top+2.99,z,.083,4.04,.083,brass)
  }
 }
 // Offset parallel streets instead of filling the horizon with a single
 // wall. Keep the central sight line and the bus guideway clear.
 for(const side of [-1,1]){
  for(let band=0;band<3;band++)for(let row=0;row<4;row++){
   const type=(row+band+(side>0?1:0))%3;
   const x=side*([22.82,36.47,52.09][band]+site()*1.06);
   const z=16.76+row*15.38+site()*1.35-band*2.66;
   tower(x,z,8.65+site()*1.63,9.48+site()*1.99,
    [6,9,13][band]+Math.floor(site()*4)+row%2,type,band===0&&row<=2)
  }
  tower(side*5.41,side>0?56:61,8.4,10.41,side>0?10:8,side<0?2:0);
  tower(side*6.02,79,9.06,10.68,side>0?15:19,1);
  tower(side*23.12,79,9.23,9.63,15,0);
 }
 // software08 reads triangle attributes and matrixWorld, not instance
 // matrices. Bake an indexed vertex-colour mesh per finish for that path.
 function bake(geometry,parts){
  const g=new THREE.BufferGeometry(),n=geometry.attributes.position.count;
  const size=n*parts.length,p=new Float32Array(size*3),norm=new Float32Array(size*3),c=new Float32Array(size*3);
  const index=geometry.index.array,indices=size>65535?new Uint32Array(index.length*parts.length):new Uint16Array(index.length*parts.length);
  const m=new THREE.Matrix4(),normal=new THREE.Matrix3(),q=v3();
  for(const [i,[x,y,z,w,h,d,yaw,r,g,b]] of parts.entries()){
   m.makeRotationY(yaw).scale(q.set(w,h,d)).setPosition(x,y,z);
   normal.getNormalMatrix(m);
   for(let j=0;j<n;j++){
    const k=(n*i+j)*3;
    q.fromBufferAttribute(geometry.attributes.position,j).applyMatrix4(m).toArray(p,k);
    q.fromBufferAttribute(geometry.attributes.normal,j).applyNormalMatrix(normal).toArray(norm,k);
    c[k]=r;c[k+1]=g;c[k+2]=b
   }
   for(let j=0;j<index.length;j++)indices[index.length*i+j]=i*n+index[j]
  }
  for(const [name,arr] of [['position',p],['normal',norm],['color',c]])g.setAttribute(name,new THREE.BufferAttribute(arr,3));
  g.setIndex(new THREE.BufferAttribute(indices,1));return g
 }
 for(const [label,{parts,geometry,material}] of sets){
  if(!parts.length){material.dispose();continue}
  if(parts===footing)material.userData.below=true;
  let o;
  if(cpu)o=new THREE.Mesh(bake(geometry,parts),material);
  else{
   o=new THREE.InstancedMesh(geometry,material,parts.length);
   const m=new THREE.Matrix4(),q=v3();
   for(const [i,[x,y,z,w,h,d,yaw,r,g,b]] of parts.entries()){
    m.makeRotationY(yaw).scale(q.set(w,h,d)).setPosition(x,y,z);
    o.setMatrixAt(i,m);o.setColorAt(i,colour.setRGB(r,g,b))
   }
   o.computeBoundingSphere()
  }
  o.name=label;o.castShadow=!cpu&&geometry===unit;o.receiveShadow=!cpu;
  root.add(o);stats.draws++;stats.parts+=parts.length;stats.faces+=geometry.index.count/3*parts.length
 }
 if(cpu){unit.dispose();sheet.dispose();pier.dispose()}
 if(night){
 // Leave the bridge at the original running height and clear its wheel lane.
  const pierCoat=matOf('ivory').clone();pierCoat.userData.below=true;
 for(let z=14;z<92;z+=14){
  box(13.61,-.76,z,3.95,.79,13.96,'ivory',.22);cyl(13.61,-57,z,.67,112,pierCoat,.94);
  box(13.61,-1.21,z,4.06,.44,2.48,'steel',.18);
  for(let s of [-1,1]){
   box(13.61+s*2.16,.012,z,.116,.21,13.91,'ivory');
   box(13.61+s*1.96,-.67,z,.052,.13,13.92,'steel')
  }
 }
 box(11.12,-.185,14,.78,.352,5.25,'steel',.035);
 box(13.608,.164,7.38,4.57,.393,.657,'ivory',.17);
 for(let s of [-1,1])box(13.608+s*1.438,.349,7.38,1.009,.066,.49,'brass',.021);
 }
 // Lower reveal below the screen cabinet (bottom 3.325) and above the doors.
 for(const d of [-1,1])box(0,3.302,27.43+d*.34,22,.044,.377,'steel')
}
