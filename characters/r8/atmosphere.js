import * as T from './three.js';
import {clamp,mix,smooth,sample,nearest,length,height} from './layout.js';
import {actor,mainLines} from './score.js';

// Local atmospheric effects for the four forest sets. All are visual only.
// The clock used by the frost front is independent of the wind / water clock.
const TAU=Math.PI*2, {sin,cos,min,max,sqrt}=Math;
const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const V=(...v)=>new T.Vector3(...v);
const mod=(a,n)=>((a%n)+n)%n;
function dynamic(g,n,name,itemSize=3){
  const attr=new T.BufferAttribute(new Float32Array(n*itemSize),itemSize);
  attr.setUsage(T.DynamicDrawUsage);
  g.setAttribute(name,attr);
  return attr;
}
function add(root,m,label){
  m.name=label;
  m.frustumCulled=false;
  root.add(m);
  return m;
}

// Several depth-tested cross sections around a canopy opening, each aligned
// to the key light. Their irregular optical density fades to zero on all four
// edges. This approximates scattered light, not a volumetric shadow solver.
function shafts(root,s){
  const R=random(112),light=V(32,62,-31).normalize();
  const cuts=[];
  for(const [x,y,z,w,h] of [
    [-90.6,4,101,4.9,14],[-85.3,4,94,2.8,12],[-91,4,88,3.4,17],
    [-91.5,4,25.8,3.5,14],[-95,4,20.3,4.2,18],[-86,4,24,1.8,12],
    [-53,8,-31,3.4,16],[-15,0,-6,6,20],[41,1,55,4.4,17],
    [49,1.5,49,4,15],[50,-2,11,5,22],[53,5,-28,4,14],[44,7,-56,4,17]
  ]){
    for(let i=-1;i<=1;i++){
      const origin=V(x+i*w*.18,y-.68,z+i*w*.21);
      const end=origin.clone().addScaledVector(light,h*(.91+R()*.23));
      cuts.push({origin,end,w:w*(.66+R()*.55),gain:i===0?1:.55,phase:TAU*R()});
    }
  }
  const g=new T.BufferGeometry(),pos=dynamic(g,cuts.length*4,'position'),a=dynamic(g,cuts.length*4,'density',2);
  const uv=[],index=[];
  for(let k=0;k<cuts.length;k++){
    const q=4*k;
    uv.push(-1,0,1,0,1,1,-1,1);
    index.push(q,q+1,q+2,q,q+2,q+3);
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    blending:T.AdditiveBlending,
    uniforms:{tint:{value:new T.Color(s===2?0xffce80:0xfff4cb)},factor:{value:s===2?.087:.102}},
    vertexShader:`
      attribute vec2 density;
      varying vec4 band;
      void main(){
        band=vec4(uv,density);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float factor;
      varying vec4 band;
      void main(){
        float x=band.x, v=band.y, phase=band.w;
        float envelope=smoothstep(.0,.18,v)*(1.-smoothstep(.5,1.,v));
        float lobe=exp(-x*x*4.8)*(1.-smoothstep(.6,1.,abs(x)));
        float thin=sin(24.*x+phase)*.11+sin(46.*x+phase*1.7)*.065+sin(8.*x-phase)*.18;
        float a=band.z*factor*envelope*lobe*(.73+thin);
        gl_FragColor=vec4(tint,a);
        #include <colorspace_fragment>
      }`
  });
  const mesh=add(root,new T.Mesh(g,mat),'林隙 · 斜射光');
  const tangent=V(),look=V(),p=V();
  return (t,cam)=>{
    let any=false;
    for(let i=0;i<cuts.length;i++){
      const {origin,end,w,gain,phase}=cuts[i],j=i*4;
      const d=cam.position.distanceTo(origin);
      if(d>51||cam.position.y>34){
        for(let n=0;n<4;n++)pos.setXYZ(j+n,0,0,0);
        continue;
      }
      look.copy(cam.position).sub(origin).normalize();
      tangent.crossVectors(light,look);
      const strength=gain*smooth(51,26,d)*smooth(1.6,4,d)*smooth(.08,.43,tangent.length())*smooth(34,19,cam.position.y);
      tangent.normalize();
      for(let n=0;n<4;n++){
        const side=n===0||n===3?-1:1;
        p.copy(n<2?origin:end).addScaledVector(tangent,side*w*(n<2?.69:.49));
        pos.setXYZ(j+n,p.x,p.y,p.z);
        a.setXY(j+n,strength,phase+.26*sin(t*.26+phase));
      }
      any=true;
    }
    mesh.visible=any;pos.needsUpdate=a.needsUpdate=true;
  };
}

// A narrow residual plume sits over the actual stone hearth. There is no flame.
function smoke(root){
  const n=19,g=new T.BufferGeometry();
  const pos=dynamic(g,4*n,'position'),data=dynamic(g,4*n,'puff',3);
  const ix=[],uv=[];
  for(let i=0;i<n;i++){
    const q=i*4;
    ix.push(q,q+1,q+2,q,q+2,q+3);
    uv.push(-1,-1,1,-1,1,1,-1,1);
  }
  g.setIndex(ix);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const shader=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 puff;
      varying vec4 flow;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xy+=uv*puff.x;
        flow=vec4(uv,puff.yz);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec4 flow;
      void main(){
        vec2 p=flow.xy;
        float a=flow.w+3.*p.y;
        p+=vec2(.13*sin(a),.11*cos(a+p.x*4.));
        float d=smoothstep(.0,.9,1.-length(p));
        gl_FragColor=vec4(.72,.76,.74,d*d*flow.z);
        #include <colorspace_fragment>
      }`
  });
  const mesh=add(root,new T.Mesh(g,shader),'火塘 · 余烟');
  const camp=root.parent.getObjectByName('F02 • camp');
  const p=camp.localToWorld(camp.userData.hearth.clone());
  return (t,cam)=>{
    const d=cam.position.distanceTo(p);
    mesh.visible=d<40;
    if(!mesh.visible)return;
    for(let i=0;i<n;i++){
      const q=mod(t*.21+i/n,1),a=t*.85+i*.08-q*6;
      const x=p.x+q*(.66+.25*sin(a)),y=p.y+q*2.17,z=p.z+q*.27*cos(a*.83);
      const opacity=.059*smooth(0,.16,q)*smooth(1,.31,q)*smooth(40,18,d)*smooth(.25,2,d);
      for(let j=4*i;j<4*i+4;j++){
        pos.setXYZ(j,x,y,z);data.setXYZ(j,.126+.62*q,opacity,a);
      }
    }
    pos.needsUpdate=data.needsUpdate=true;
  };
}

// Rows of drips follow the shelter rotation, with accelerated fall and
// one brief expanding impact ring per drop. No impacts under the shelter.
function drips(root){
  const R=random(103),g=new T.BufferGeometry(),drops=[];
  const shelter=root.parent.getObjectByName('F02 • cedar shelter');
  for(const eave of shelter.userData.eaves){
    // Follow the outward pitch, not world X, which blows water back
    // under the rotated front eave. Clear the timber's lower drip edge.
    const lip=eave.clone();lip.z=max(lip.z,2.375);
    const point=shelter.localToWorld(lip),{x,z}=point;
    const y=height(x,z)+.018,dy=max(.12,point.y-y),duration=sqrt(dy/4.905);
    // Adjacent boards drain at different rates. Several drops can be
    // falling simultaneously without adding draw calls or roof anchors.
    const count=3+Math.floor(7*R());
    for(let j=0;j<count;j++)drops.push({x,y,z,dy,duration,period:duration+.13+R()*.28,offset:3*R(),drift:.155+.029*R()});
  }
  const count=drops.length*18,pos=dynamic(g,count,'position');
  const mat=new T.LineBasicMaterial({color:0xd1f2ff,transparent:true,opacity:.44,depthWrite:false});
  const mesh=add(root,new T.LineSegments(g,mat),'棚檐 · 滴雨');
  const centre=shelter.localToWorld(V(0,1.5,1.8)),out=V(0,0,1).transformDirection(shelter.matrixWorld);
  return (t,cam)=>{
    const dist=centre.distanceTo(cam.position);
    mesh.visible=dist<32;
    if(!mesh.visible)return;
    mat.opacity=.19*smooth(32,12,dist);
    let k=0;
    for(const {x,y,z,dy,duration,period,offset,drift} of drops){
      const time=mod(t+offset,period),q=min(time,duration);
      const py=y+dy-4.905*q*q,px=x+drift*q*out.x,pz=z+drift*q*out.z;
      if(time<duration){
        pos.setXYZ(k++,px,py,pz);
        pos.setXYZ(k++,px,py+min((.034+q*.19)*(.67+.29*sin(offset*36.)),4.905*q*q),pz);
      }else if(time<duration+.25){
        const radius=.015+(time-duration)*.287;
        for(let i=0;i<8;i++)for(let b=0;b<2;b++){
          const a=(i+b)*TAU/8;
          pos.setXYZ(k++,px+cos(a)*radius,y,pz+sin(a)*radius);
        }
      }
    }
    g.setDrawRange(0,k);pos.needsUpdate=true;
  };
}

// Impact spray: shallow droplets at the return pool and a lower-density
// band of larger splashes above the west-bank runoff. Both origins use
// the actual rendered triangles. Each arc returns to the same height.
function spindrift(root){
  const R=random(8041),g=new T.BufferGeometry(),points=[],phase=[];
  const floor=root.parent.getObjectByName('Valley · 0.8 m grid')?.geometry.attributes.position;
  function bed(x,z){
    if(!floor)return height(x,z);
    const u=(x+160)/.8,v=(z+160)/.8,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*401+i;
    return a+b<1?floor.getY(k)*(1-a-b)+floor.getY(k+1)*a+floor.getY(k+401)*b:
      floor.getY(k+402)*(a+b-1)+floor.getY(k+1)*(1-b)+floor.getY(k+401)*(1-a);
  }
  for(let k=0;k<3050;k++){
    const bank=k<1050,a=R()*TAU,r=sqrt(R())*4.42;
    const x=bank?-98.6+8.25*R():-88+r*cos(a);
    const z=bank?88.95-.28*sin((x+88)*1.74)-.21*(x+93)+(R()-.5)*1.28:101+r*sin(a);
    points.push(x,bed(x,z)+.007,z);
    const rise=bank?.032+.28*R()**2:.008+.057*R()**2;
    phase.push(R(),sqrt(8*rise/9.81),bank?1:0);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('seed',new T.Float32BufferAttribute(phase,3));
  const clock={value:0},opacity={value:0};
  const mat=new T.ShaderMaterial({
    uniforms:{clock,opacity},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,opacity;
      attribute vec3 seed;
      varying float weight;
      void main(){
        float q=fract(seed.x+clock/(seed.y+.127))*(seed.y+.127);
        float lift=max(0.,4.905*q*(seed.y-q));
        vec3 spot=position+vec3(.46*lift*seed.z,lift,0.);
        vec4 p=modelViewMatrix*vec4(spot,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp((11.+26.*seed.z)/max(.1,-p.z),1.,3.6);
        weight=opacity*smoothstep(.0,.012,lift)*(.3+.48*seed.x);
      }`,
    fragmentShader:`
      varying float weight;
      void main(){
        gl_FragColor=vec4(.62,.83,.99,weight*(1.-smoothstep(.15,.5,length(gl_PointCoord-.5))));
        #include <colorspace_fragment>
      }`
  });
  const jet=add(root,new T.Points(g,mat),'夏 · 落雨与坡面飞沫');
  const centre=V(-89,4,96);
  return (t,cam)=>{
    const d=cam.position.distanceTo(centre);
    jet.visible=d<38;
    clock.value=t;
    opacity.value=smooth(38,14,d);
  };
}

// Individually curled, two-sided autumn blades with a dark central vein.
// Camera-relative wrapping is confined to the faded outer part of the field.
function gust(root){
  const R=random(1063),g=new T.BufferGeometry(),p=[],c=[],ix=[];
  const ribs=[[0,.0,.08],[.12,.15,.02],[.44,.29,.06],[.74,.22,-.01],[1,0,.13]];
  ribs.forEach(([x,w,h],i)=>{
    const q=3*i;
    p.push(x-.5,h+.026,-w,x-.5,h*.63,0,x-.5,h-.027,w);
    c.push(.82,.72,.52,.47,.43,.23,1,.96,.83);
    if(i>0)ix.push(q-3,q-2,q,q-2,q+1,q,q-2,q-1,q+1,q-1,q+2,q+1);
  });
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
  const n=570,m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x291505});
  const mesh=add(root,new T.InstancedMesh(g,m,n),'秋风 · 翻卷落叶');
  const seeds=Array.from({length:n},(_,i)=>{
    mesh.setColorAt(i,new T.Color([0xe99112,0xffb436,0xc64d0d,0xc08920,0xffd465][i%5]).multiplyScalar(.8+.56*R()));
    return [R()*44,R()*19,R()*44,.74+R()*.61,R()*TAU,.075+R()*.123];
  });
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const o=new T.Object3D();
  return (t,cam,st)=>{
    const {x,y,z}=cam.position;
    mesh.visible=y<32;
    if(!mesh.visible)return;
    // The gust is strongest just before the bridge tree comes down.
    const beat=Math.max(smooth(871,875,st.time)*smooth(890,879,st.time),4*st.fallT*(1-st.fallT));
    const gust=1.06*sin(t*.87)+.51*sin(t*2.1);
    const wind=t*2.53+gust+5.4*beat;
    seeds.forEach(([a,b,c,v,phase,size],i)=>{
      const f=t*(2.74+v)+phase;
      const dx=mod(a+wind*v-x+22,44)-22;
      const dz=mod(c+.64*t+sin(f*.69)*.64-z+22,44)-22;
      const dy=mod(b-t*v+.25*sin(f)-y+7,19)-7;
      const flutter=smooth(22,17,Math.abs(dx))*smooth(22,17,Math.abs(dz))*smooth(-7,-5,dy)*smooth(12,10,dy);
      o.position.set(x+dx,y+dy,z+dz);
      o.scale.setScalar(max(.00001,size*flutter*smooth(.27,1.5,Math.hypot(dx,dy,dz))));
      o.rotation.set(.71*sin(f)+phase,f*.61+.47*sin(t),1.13*cos(f*.68));
      o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
  };
}

// Winter only: an advancing low fringe of accreted ice. Its width follows
// the walking surface, especially at the one-log crossing. Sampling the
// director's track keeps scrubbing reversible. During a live rehearsal the
// rearmost performer limits the visible front. This never adjudicates a loss.
function rime(root){
  const line=mainLines[3],limit=length(line),g=new T.BufferGeometry(),R=random(10567);
  const rows=83,columns=28,n=rows*columns;
  const pos=dynamic(g,n,'position'),colour=dynamic(g,n,'color',4);
  const idx=[],frost=[];
  for(let r=0;r<rows;r++)for(let j=0;j<columns;j++){
    const k=r*columns+j;
    frost.push({offset:R()-.5,peak:pow4(R()),f:.54+R()*.46});
    if(j&&r)idx.push(k-columns-1,k-columns,k,k-columns-1,k,k-1);
  }
  g.setIndex(idx);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,opacity:.8,roughness:.32,depthWrite:false,forceSinglePass:true});
  // Flecks of trapped air and thin mineral veins follow the advancing sheet.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 frostP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n frostP=position;');
    shader.fragmentShader=`varying vec3 frostP;
      float brine(vec2 p){
        vec2 c=floor(p), f=fract(p);
        vec4 a=dot(c,vec2(43.75,67.23))+vec4(0.,43.75,67.23,110.98);
        vec4 h=fract(sin(a)*15731.2);
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 q=frostP.xz;
      float flow=brine(q*5.5)+.18*brine(q*34.)+.09*brine(q*69.);
      float vein=1.-smoothstep(.005,.023+min(.12,fwidth(flow)),abs(flow-.54));
      float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight=mix(outgoingLight,vec3(.78,.89,.93),.17*vein+.23*rim);
      diffuseColor.a*=.66+.31*flow+.12*vein;
      #include <opaque_fragment>`);
  };
  const mesh=add(root,new T.Mesh(g,mat),'冬季 · 冰封前沿');
  const wisps=new T.BufferGeometry(),count=174,dust=dynamic(wisps,count,'position');
  const glitter=add(root,new T.Points(wisps,new T.PointsMaterial({
    color:0xd8f8ff,transparent:true,opacity:.72,size:.055,depthWrite:false,
    blending:T.AdditiveBlending
  })),'冬季 · 冰屑');
  glitter.material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <logdepthbuf_vertex>','gl_PointSize=min(4.,gl_PointSize);\n#include <logdepthbuf_vertex>');
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=1.-smoothstep(.03,.5,length(gl_PointCoord-.5));\n#include <opaque_fragment>');
  };
  const fall=Array.from({length:count},()=>[R(),R()*TAU,.29+.72*R()]);
  function pow4(t){return t*t*t*t}
  let last=-100,lastTime=-1;
  const track=[];
  return (t,cam,st,poses)=>{
    const time=clamp(st.time??1080,1080,1431);
    let rear=limit;
    const feet=poses?.length?poses:Array.from({length:6},(_,i)=>actor(time,i));
    for(const a of feet)rear=min(rear,poses?.length?nearest(line,a.x,a.z)[2]:a.d);
    const gapToIce=1.16+4.85*(1-smooth(1080,1114,time))+1.4*(1-smooth(1325,1390,time));
    const advance=rear-gapToIce*(1-(st.iceProgress||0));
    // Position depends only on the rehearsal state, never on display frame rate.
    if(advance!==last||time!==lastTime){
      last=advance;lastTime=time;
      for(let r=0;r<rows;r++){
        const lag=r*.227,d=advance-lag;
        const [x,z,y,theta]=d<0?[-88,101-d,4,Math.PI]:sample(line,d);
        const bridge=smooth(25,22,z)*smooth(-5,-2,z)*smooth(6,3,Math.abs(x-50));
        const w=mix(5.7,mix(1.93,.95,bridge),smooth(-4,4,d));
        const u=cos(theta),v=-sin(theta);
        track[r]=[x,y,z,w,u,v];
        for(let j=0;j<columns;j++){
          const k=r*columns+j,{offset,peak,f}=frost[k];
          const edge=2*j/(columns-1)-1;
          const a=edge*w+w*offset*.112;
          const rise=(.031+.113*peak)*(1-.74*smooth(0,6,lag));
          const py=y+rise-.17*smooth(13,18,lag)-.19*smooth(.84,1,Math.abs(edge));
          const jag=offset*(.21+.68*smooth(2.3,0,lag));
          const px=x+u*a-v*jag,pz=z+v*a+u*jag;
          // At a sharp turn the swept outer edge can overtake the inside
          // line. Recess and fade that edge clear of the performers' feet.
          let gap=2.25;
          if(lag<8)for(const foot of feet)if(foot.pose!=='frozen')gap=min(gap,(foot.x-px)**2+(foot.z-pz)**2);
          const clearance=smooth(.39,1.22,gap);
          pos.setXYZ(k,px,py-.54*(1-clearance),pz);
          const crystal=(.34+.66*f)*(.84+.16*peak);
          const opacity=clearance*smooth(1,.72,Math.abs(edge))*smooth(17,2,lag)*(.56+.44*f);
          colour.setXYZW(k,(.39+.45*peak)*crystal,(.63+.32*peak)*crystal,(.76+.23*peak)*crystal,opacity);
        }
      }
      g.computeVertexNormals();pos.needsUpdate=colour.needsUpdate=true;
    }
    const [x,y,z]=track[0];
    const distance=Math.hypot(cam.position.x-x,cam.position.y-y,cam.position.z-z);
    mesh.visible=distance<105;glitter.visible=distance<49;
    if(!glitter.visible)return;
    for(let i=0;i<count;i++){
      const [start,phase,speed]=fall[i],q=mod(t*speed+start,1);
      const [x,y,z,w,u,v]=track[i%21];
      const spread=w*(.85*sin(phase)+.13*q*cos(phase*2));
      const along=.57*q;
      dust.setXYZ(i,x+u*spread-v*along,y+.03+q*(1-q)*speed*2.05,z+v*spread+u*along);
    }
    dust.needsUpdate=true;
  };
}

export function atmosphere(scene,s){
  const root=new T.Group();
  root.name='林下空气 · 季相';scene.add(root);
  const update=[];
  if(s===0||s===2)update.push(shafts(root,s),smoke(root));
  if(s===1)update.push(drips(root),spindrift(root));
  if(s===2)update.push(gust(root));
  if(s===3)update.push(rime(root));
  return (t,cam,st={time:360*s},poses)=>{
    root.visible=!scene.userData.gray;
    if(root.visible)for(const step of update)step(t,cam,st,poses);
  };
}
