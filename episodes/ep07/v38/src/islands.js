/* EP07 — six harbours / twelve exterior faces. Local Y up, metres; landing 0,0,20. */
(function(){'use strict';
// Pure deterministic terrain evaluation. No DOM, scene, actor or shared game state.
window.EP07Terrain48=function(T,s,B){
 const cl=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
function noise2(x,z){let i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const hash=(a,b)=>{let n=(Math.imul(a,374761393)+Math.imul(b,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);}
const cfg=[
 {w:71,d:58,z:80,h:B?39:44,k:'fishing'},
 {w:76,d:52,z:73,h:B?24:18,k:'chalk'},
 {w:81,d:58,z:79,h:B?32:30,k:'net'},
 {w:94,d:62,z:85,h:B?41:36,k:'factory'},
 {w:79,d:64,z:85,h:B?43:44,k:'terrace'},
 {w:89,d:59,z:81,h:B?27:30,k:'rail'}
][s-1],{w,d,z:cy,h,k:kind}=cfg;
// V8 first-two villages: concentrated inhabited clusters; preserve core bridge/dock coordinates.
const village1={
 quay:46, benchLeft:[-15.4,37.15,14.8,12.3,.85],benchRight:[15.4,37.5,14.8,12.5,1.03],
 upper:[0,51.9,33,9.0,2.55],
 front:B?[[-19.4,43.5,6.5,7.1,4.8,.85,.46],[-10.5,44.1,7.1,6.8,4.1,.85,.36],[10.9,43.9,6.8,7.5,4.95,1.03,.47],[19.7,44.8,6.4,7.2,4.0,1.03,.35]]:
 [[-19.5,43.7,6.7,7.3,4.95,.85,.46],[-10.7,44.4,7.0,6.7,4.0,.85,.36],[10.8,43.8,7.0,7.3,4.9,1.03,.47],[19.5,44.5,6.6,6.9,4.15,1.03,.35]],
 rear:B?[[-12.1,57.7,7.1,7,4.8,2.55,.17],[.15,58.5,7.7,7.5,4.4,2.55,.16],[12.7,58.1,7.2,7.0,4.7,2.55,.17]]:
 [[-12.4,57.6,7.2,7.0,4.6,2.55,.17],[0,58.4,7.7,7.4,4.95,2.55,.16],[12.4,57.9,7.1,7.0,4.25,2.55,.17]]
};
const village2=B?[[-25.1,46.9,7.8,7.5,3.85],[-12.65,45.9,8.25,7.1,4.0],[.55,47.75,8.8,8.0,4.25],[13.0,45.75,7.8,7.0,3.75],[25.0,47.2,7.6,7.5,3.9]]:
 [[-25.8,45.8,7.8,7.1,3.8],[-12.9,46.6,8.2,7.8,4.0],[0,45.3,8.8,7.7,4.3],[12.8,46.2,8.0,6.9,3.75],[25.7,45.9,7.7,7.6,3.95]];
const whiteFloor=i=>.17+(i%3)*.075;
const s2RearLaneZ=54.45,s2RearLaneY=.34,s2RearLaneW=2.0;
const s2Gaps=village2.slice(0,4).map(([x,z,w],i)=>{let [xx,zz,ww]=village2[i+1];return(x+w*.5+xx-ww*.5)*.5;});


function wave(x,z){return .54*Math.sin(x*.119+Math.sin(z*.086)*1.4)+.28*Math.cos(z*.213-x*.079)+.18*Math.sin(x*.61+z*.63);}
function peak(x,z,cx,cz,rx,rz){return Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));}
function ridge(x,z,ax,az,bx,bz,wa,wb,ha,hb){let dx=bx-ax,dz=bz-az,t=cl(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1),r=Math.hypot(x-ax-dx*t,z-az-dz*t),ww=mix(wa,wb,t);return mix(ha,hb,t)*Math.pow(Math.max(0,1-r/ww),1.12);}
const smooth=(a,b,x)=>{let q=cl((x-a)/(b-a),0,1);return q*q*(3-2*q);};
// Metre-scale intersecting tilted fracture planes. Distinct offsets on
// adjacent rock blocks plus recessed joints; this changes the actual continuous
// height mesh and scan projection, not a decal or a loose-stone scatter.
function macroBed(x,z,h,seed,strength,tilt){
 const warp=(noise2(x*.062+seed,z*.075+11)-.5)*2.9;
 const U=(x+tilt*z+warp)/5.4,V=(z-.22*x+(noise2(x*.041+seed,z*.052+71)-.5)*2.6)/8.7;
 const i=Math.floor(U),j=Math.floor(V),u=U-i,v=V-j;
 const jointU=1-smooth(.045,.235,Math.min(u,1-u));
 const jointV=1-smooth(.025,.135,Math.min(v,1-v));
 const block=noise2(i*1.73+seed*2,j*1.41+17)-.5;
 const slabTilt=(u-.5)*(.65+.45*noise2(i+seed,j))+(v-.5)*(.38+.35*noise2(i+9,j+seed));
 const dip=(h+.28*x-.135*z+1.8*(noise2(x*.055+seed,z*.06)-.5))/5.7,fr=dip-Math.floor(dip);
 const terr=(smooth(.10,.25,fr)-fr)*3.65;
 const relief=strength*(1.35*block+1.05*slabTilt+terr-jointU*2.05-jointV*.68);
 return {relief,face:cl(.5+block*.72+slabTilt*.42,0,1),joint:Math.max(jointU,jointV*.55)};
}
// V15 coherent erosion domains: irregularly inclined broad bedrock ribs/benches.
// Metres, one terrain surface; geological domains are not cloned pillar meshes.
function foldedMassField(x,z,cx,cz,angle,rx,rz,H,seed){
 let dx=x-cx,dz=z-cz,U=dx*Math.cos(angle)+dz*Math.sin(angle),V=-dx*Math.sin(angle)+dz*Math.cos(angle);
 let u=U/rx,v=V/rz;
 // Asymmetric planar flanks: blend a broad angular joint envelope with
 // the weathered curved perimeter. Irregular but not a noise-covered cone.
 u+=.09*Math.sin(v*3.4+seed);v+=.07*Math.sin(u*4.1+seed*.73);
 let round=Math.pow(Math.pow(Math.abs(u),2.6)+Math.pow(Math.abs(v),2.1),1/2.4);
 let angular=Math.max(Math.abs(u+.16*v),Math.abs(v-.13*u),.69*(Math.abs(u)+Math.abs(v)));
 let q=mix(round,angular,.52);
 let shoulder=1-smooth(.68,1.30,q),core=1-smooth(.19,1.05,q);
 let cap=core*(.75+.18*Math.sin(U*.077+seed)+.12*Math.cos(V*.105+seed));
 return H*(.24*shoulder+.76*cap);
}
function foldedDomain(x,z,Y,seed,angle){
 // Inclined, discordant domains: the rock's horizontal strike and dip dominate
 // elevation, removing the old contour rings that followed each summit.
 const U=x*Math.cos(angle)+z*Math.sin(angle),V=-x*Math.sin(angle)+z*Math.cos(angle),
  mixDomain=smooth(-14,10,U-(seed%13)-8*Math.sin(V*.043+seed));
 const angle2=angle+.56,U2=x*Math.cos(angle2)+z*Math.sin(angle2),V2=-x*Math.sin(angle2)+z*Math.cos(angle2);
 const phaseA=(.53*Y+1.08*V+1.90*Math.sin(U*.056+seed)+.9*Math.sin(V*.055+seed))/6.95;
 const phaseB=(.60*Y+.82*V2+2.10*Math.sin(U2*.060+seed*.5)-1.35)/7.85;
 const field=mix(phaseA,phaseB,mixDomain),f=field-Math.floor(field),
  ledge=(smooth(.09,.24,f)-smooth(.59,.81,f))*.82,
  seam=(1-smooth(.025,.115,Math.abs(f-.83)))*.49;
 const jointA=1-smooth(.95,4.7,Math.abs(U-(seed%13)-8*Math.sin(V*.055+seed))),
  jointB=(1-smooth(.7,3.5,Math.abs(U2+18-5*Math.sin(V2*.048+seed))))*smooth(79,91,z)*(1-smooth(107,120,z));
 const continuity=.46+.54*smooth(.26,.81,noise2(U*.065+seed,V*.058+21));
 return {f,ledge,seam,jointA,jointB,continuity};
}
function foldedErosion(x,z,Y,seed,angle){
 const d=foldedDomain(x,z,Y,seed,angle),mask=smooth(5,16,Y);
 // Just two broad, discontinuous fracture corridors, not a repeating vertical
 // trench array. Real relief follows inclined competent and weak rock beds.
 return Math.max(0,Y+mask*((d.ledge-d.seam-.14)*d.continuity-2.1*d.jointA-1.35*d.jointB));
}
// V15 chalk/terrace highland: connected structural crest sections with
// unequal cliff-facing and landward slopes. Deliberate metre-scale profiles
// do not generate separate narrow fins or radial cones.
function faultRidge(x,z,pts,seed){
 if(x<pts[0][0]||x>pts[pts.length-1][0])return 0;
 let i=0;while(i<pts.length-2&&x>pts[i+1][0])i++;
 const a=pts[i],b=pts[i+1],t=(x-a[0])/(b[0]-a[0]),u=smooth(0,1,t),C=mix(a[1],b[1],t),
 H=mix(a[2],b[2],u),F=mix(a[3],b[3],t),R=mix(a[4],b[4],t),
 d=z-C+1.6*Math.sin(x*.081+seed),q=Math.abs(d)/(d<0?F:R);
 // Three non-repeating slope zones: irregular summit, steeper fault face,
 // broad colluvial foot. Continuous at the two breakpoints. The crest
 // is longitudinal and the four side profiles differ in width/dip.
 const k=.14+.06*Math.sin(x*.065+seed),j=.60+.07*Math.sin(x*.043-seed);
 let h=q<k?mix(1,.94,q/k):q<j?mix(.94,.31,(q-k)/(j-k)):mix(.31,0,cl((q-j)/(1.16-j),0,1));
 return Math.max(0,H*h);
}
// vary shore independently, but all sites share a genuine safe entrance basin.
function shore(a){let inside=0.06*Math.sin(a*3+s*1.3)+.038*Math.sin(a*6.0+(B?1.7:0))+ .020*Math.sin(a*13.0+s*1.7)+.018*(noise2(Math.cos(a)*9+32,Math.sin(a)*9+s)-.5);let cove=Math.exp(-Math.pow(Math.atan2(Math.sin(a+Math.PI*.5),Math.cos(a+Math.PI*.5))/.30,2));let trim=0;
 if(s===6){const dockSide=B?-1:1,portShoulder=dockSide*Math.cos(a);
  trim=.14*smooth(.08,.66,Math.sin(a))*smooth(.06,.84,portShoulder);
 }
 return 1+inside-.055*cove-trim;}
let terrainReliefEnabled=true,terrainReliefTouched=false;
function height(x,z){terrainReliefTouched=false;let a=Math.atan2((z-cy)/d,x/w),r=Math.hypot(x/w,(z-cy)/d)/shore(a);if(r>1.025)return -.19;let X=x+(noise2(x*.073+s,z*.065)-.5)*6,Z=z+(noise2(x*.071+21,z*.081)-.5)*5;
 let p=(cx,zz,rx,rz,amp)=>peak(X,Z,cx,cy+zz,rx,rz)*amp;
 let Rg=(ax,az,bx,bz,wa,wb,ha,hb)=>ridge(X,Z,ax,cy+az,bx,cy+bz,wa,wb,ha,hb);
 let v=0;
 if(kind==='fishing'){v=Math.max(p(-28,12,30,24,.92),p(18,9,33,24,1),p(46,3,21,22,.51),p(-48,-4,20,24,.41));v+=p(-4,26,52,29,.18);}
 else if(kind==='chalk'){v=Math.max(p(-39,12,24,26,.58),p(1,10,42,24,.83),p(38,7,25,24,.73));v+=p(16,25,38,28,.13);}
 else if(kind==='net'){v=Math.max(Rg(-55,4,-27,20,24,22,.32,1.0),Rg(-27,20,14,25,24,23,1,.75),Rg(14,25,51,10,21,20,.75,.38),p(-5,8,58,27,.52));}
 else if(kind==='factory'){v=Math.max(p(-52,17,30,22,.72),p(-10,29,32,26,.86),p(31,18,31,24,.71),p(58,13,23,22,.57));v+=p(-3,7,65,30,.16);}
 else if(kind==='terrace'){v=Math.max(Rg(-49,-4,-26,12,24,18,.30,.82),Rg(-26,12,9,20,19,18,.82,.98),Rg(9,20,45,6,19,23,.98,.48),p(-7,12,54,34,.68));}
 else {v=Math.max(p(-51,11,26,24,.80),p(5,25,48,25,.78),p(47,8,29,23,.73));v+=p(-8,13,61,32,.15);}
 // Most shoreline area is a rock shelf, not a perfectly pointed hill. A developed strip is level behind the quay.
 const riseStart=[65,65,68,82,67,75][s-1]-(B?2:0),ramp=smooth(riseStart,riseStart+37,z);
 const taper=Math.pow(cl((1.02-r)*2.9,0,1),.75),n0=noise2(X*.076+13,Z*.071),n1=noise2(X*.21,Z*.175+9),n2=noise2(X*.71+2,Z*.66);
 // valleys and strata run in nonuniform downslope directions; keep rock masses coherent at a distance.
 let cut=noise2(X*.044+Z*.009,Z*.038+19);let gull=.87+.13*smooth(.18,.83,cut);
 // Low-frequency tributary valleys carved smoothly into the same bedrock, not separate clipped peaks.
 let flow=noise2(X*.032+Z*.017+5,Z*.043+7),gull2=1-.18*Math.pow(1-smooth(.15,.67,flow),2);
 let land=v*h*taper*ramp*(.94+.10*n0)*gull*gull2+1.5*(n1-.5)*ramp+.38*(n2-.5)*ramp;
 // Sediment layers emerge on denuded slopes, shallow and correlated with a tilted geological plane.
 let buttress=(.7*Math.sin(X*.116+Z*.036)+.3*Math.sin(X*.173-Z*.081));land+=1.25*buttress*ramp*smooth(4,15,land);let bedding=(land+.095*X-.048*Z)/4.8,bed=bedding-Math.floor(bedding),exposeRock=smooth(.40,.77,n0);
 land-=.52*exposeRock*ramp*Math.sin(Math.PI*bed)*Math.sin(Math.PI*bed);
 if(kind==='terrace'||kind==='net'){let layer=3.5,k=Math.floor(land/layer),t=land/layer-k;land=mix(land,layer*(k+.75*t+.25*t*t*t),kind==='terrace'?.30:.12);}
 // Flat quay floor y=0 and the first accessible band above it, terrain stays below walkways.
 let shelf=(.13+.19*(noise2(x*.10+5,z*.11)-.5))*smooth(.98,.83,r);
 if(!Number.isFinite(shelf))shelf=0;
 let y=land+shelf-.07;
 if(s===1){
   // Reconstruct a single exposed ridge, sea-eroded shoulders and two real village bench elevations.
   // A and B differ in peak and shoulder proportions but share bridge primary approach.
   let ridgeX=(B?12:-10)+4.0*Math.sin((Z-75)*.048);
   let peakBase=Math.max(0,1-Math.hypot((X-ridgeX)/37,(Z-(B?98:101))/39));
   let peakShoulder=Math.max(0,1-Math.hypot((X+31)/25,(Z-91)/29))*.61;
   let farShoulder=Math.max(0,1-Math.hypot((X-28)/31,(Z-104)/38))*.64;
   let rockRelief=h*Math.pow(Math.max(peakBase,peakShoulder,farShoulder),.78);
   let cleavage=(.69*Math.sin(X*.27+Z*.09)+.31*Math.sin(X*.38-Z*.165));
   let faces=smooth(8,23,rockRelief);rockRelief+=2.3*faces*cleavage;
   let slanted=rockRelief+.16*X-.07*Z,step=3.5,phase=slanted/step-Math.floor(slanted/step);
   rockRelief-=.62*faces*Math.sin(Math.PI*phase)**2;
   let foreground=.16+.90*smooth(34,42,Z)+1.48*smooth(46,58,Z)+.38*smooth(59,69,Z);
   if(Math.abs(X)<6.2)foreground*=smooth(33.5,45,Z);
   let acc=smooth(63,89,Z);
   y=(foreground-.13)*(1-smooth(.85,1.02,r)) + rockRelief*acc*taper + .10*(n1-.5);
   // V4 independent candidate, only for naturally bare high bedrock. Below 16 m and
   // before z=72 every height sample remains bit-for-bit V3, preserving all village supports.
   // A sequence of intersecting eroded ribs and narrow joints produces actual rough cliff
   // silhouettes, not a uniform tessellated cone with periodic horizontal stripe.
   if(terrainReliefEnabled&&z>45){
     // Same closed island mesh and village datum, but physically fractured
     // upland ribs and downhill shoulders connect the houses to the headland.
     // 01A: one coherent broad massif; 01B: unequal twin rock towers.
     const rib=(ax,az,bx,bz,wa,wb,ha,hb,asym=1)=>{
      const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz,L=Math.sqrt(L2),u=cl(((X-ax)*dx+(Z-az)*dz)/L2,0,1);
      const px=ax+dx*u,pz=az+dz*u,sign=((X-px)*dz-(Z-pz)*dx)/L,dist=Math.hypot(X-px,Z-pz),width=mix(wa,wb,u)*(sign>0?asym:2-asym);
      return mix(ha,hb,u)*Math.pow(Math.max(0,1-dist/width),.88);
     };
     const apron=5.1*peak(X,Z,B?4:-5,92,48,31);
     let summit;
     if(B){
      const major=Math.max(rib(12,82,15,104,18,11,10,40,.77),rib(15,104,20,116,11,8,40,24,1.25),rib(4,89,14,105,7,8,13,37,.83));
      const side=Math.max(rib(-31,88,-23,101,16,9,8,30,1.22),rib(-23,101,-15,112,9,7,30,18,.78),rib(-36,89,-24,103,6,7,7,27,.74));
      const neck=rib(-25,100,14,104,17,14,13,19,.94);
      summit=Math.max(major,side,neck);
     }else{
      const backbone=Math.max(rib(-37,86,-22,99,24,18,10,30,.79),rib(-22,99,-10,107,18,12,30,42,1.23),rib(-10,107,9,111,12,15,42,35,.75),rib(9,111,30,98,15,22,35,18,1.21));
      const wing=Math.max(rib(-38,86,-11,105,8,12,11,39,.77),rib(19,88,4,108,8,11,8,36,1.25),rib(37,91,24,107,12,9,6,26,.82));
      summit=Math.max(backbone,wing);
     }
     const joint=smooth(.48,.82,noise2(X*.174+Z*.045+44,Z*.041+20)),fault=smooth(.54,.83,noise2(X*.085-Z*.073+37,Z*.075+12));
     const mass=apron+summit;
     const strain=mass+.23*X-.12*Z+1.7*(noise2(X*.067+19,Z*.056)-.5),unit=strain/7.4,fr=unit-Math.floor(unit);
     const beds=(smooth(.09,.23,fr)-smooth(.38,.51,fr))*.58+(smooth(.62,.75,fr)-smooth(.88,.96,fr))*.52;
     const macro=macroBed(X,Z,mass,B?37:17,1.70,B?-.31:.24);
     // V16 field geology: one connected, fault-rotated headland. A sharp crown
     // is structured by an explicit longitudinal divide, not a rounded
     // Gaussian dome. Back slope, talus foot and short cliff face are distinct.
     // A and B have independent crest/fault patterns, retaining the exact
     // shoreline, all homes and the entire existing rear trail.
     const crest=B?[[-48,95,4,16,17],[-37,101,17,19,17],[-28,105,32,22,15],[-19,104,31,22,17],[-10,105,23,20,17],[0,108,29,21,15],[11,113,41,23,14],[20,112,38,24,16],[30,105,28,22,15],[41,96,9,14,15],[52,90,0,10,12]]:
                  [[-51,89,0,14,13],[-39,98,12,18,14],[-27,103,25,21,15],[-18,112,42,24,16],[-9,113,47,24,14],[-1,111,44,23,14],[8,108,35,19,15],[16,111,32,22,15],[24,104,23,20,17],[36,100,11,18,16],[49,91,0,12,13]];
     function ridgeFace(x,z){
      if(x<crest[0][0]||x>crest[crest.length-1][0])return 0;
      let j=0;while(j<crest.length-2&&x>crest[j+1][0])j++;
      const a=crest[j],b=crest[j+1],f=(x-a[0])/(b[0]-a[0]);
      // Nearly linear interpolation retains a structural angular skyline.
      // Lower talus slope broadens into the actual strandflat.
      const C=mix(a[1],b[1],f)+.55*(noise2(x*.13+71,z*.1)-.5);
      const H=mix(a[2],b[2],mix(f,smooth(0,1,f),.20));
      const F=mix(a[3],b[3],f),R=mix(a[4],b[4],f);
      const dist=z-C,q=Math.abs(dist)/(dist<0?F:R);
      if(q>1.60)return 0;
      const k=(B?.30:.19)+.06*noise2(x*.16+3,C*.1);
      let rel=q<k?mix(1,.87,q/k):q<.68?mix(.87,.30,(q-k)/(.68-k)):q<1.10?mix(.30,.11,(q-.68)/.42):mix(.11,0,smooth(1.10,1.60,q));
      // Directly carved short, downslope fracture corridor, not a row of pillars.
      const g=x-(B?-5:10)-.39*(z-97)-1.6*Math.sin(z*.09);
      const chute=(1-smooth(1.1,5.8,Math.abs(g)))*smooth(80,91,z)*(1-smooth(115,124,z));
      return Math.max(0,H*rel-4.1*chute*smooth(9,23,H*rel));
     }
     const angularMass=apron*.56+ridgeFace(X,Z)*(B?.98:.88);
     const geology=foldedErosion(X,Z,angularMass,B?19:11,B?-.49:.42);
     let fractured=Math.max(0,mass-(2.5*joint+1.4*fault)*smooth(8,23,mass)+beds*smooth(7,19,mass)+macro.relief*smooth(5.5,15,mass)*smooth(72,86,z));
     // Preserve all original shoulder/road datum. The old pillar-like macro
     // relief fades out behind the rear village path.
     fractured=mix(fractured,geology,smooth(74,83,z));
     // V24 S1 only: continuous sea-cut massif, broad downslope shoulders,
     // asymmetric A/B crown and sparse oblique bedding. Rework high ground
     // behind z=78 without changing surveyed houses, doors, stairs or piers.
     // Geological surfaces are single heightfield; no upright stone pillars.
     const profile=B?[[-58,96,0,18,16],[-43,101,14,23,17],[-31,106,28,26,17],[-23,109,35,28,17],[-12,108,29,25,16],[-3,109,22,25,18],[8,113,29,27,16],[17,116,40,29,15],[26,114,34,27,16],[39,103,17,23,18],[54,95,0,12,15]]:
                   [[-56,91,0,19,15],[-41,97,13,24,18],[-30,106,30,26,18],[-20,111,39,30,17],[-11,114,43,31,16],[-1,114,41,30,17],[11,111,35,29,18],[22,105,24,25,18],[37,99,12,19,17],[53,93,0,12,16]];
     function broadCoastalProfile(x,z){
      if(x<profile[0][0]||x>profile[profile.length-1][0])return 0;
      let j=0;while(j<profile.length-2&&x>profile[j+1][0])j++;
      const a=profile[j],b=profile[j+1],u=cl((x-a[0])/(b[0]-a[0]),0,1),e=smooth(0,1,u);
      const c=mix(a[1],b[1],u),H=mix(a[2],b[2],mix(u,e,.38)),F=mix(a[3],b[3],u),R=mix(a[4],b[4],u);
      const p=(z-c)/(z<c?F:R),q=Math.abs(p),slope=p<0;
      // Crown, fractured escarpment, and broad talus form different zones.
      // A low connected saddle between two B crowns remains real rock.
      let k=slope?.17:.26,j0=slope?.62:.72;
      let f=q<k?mix(1,.93,smooth(0,k,q)):q<j0?mix(.93,.43,(q-k)/(j0-k)):q<1.16?mix(.43,.07,smooth(j0,1.16,q)):mix(.07,0,smooth(1.16,1.58,q));
      return H*f;
     }
     let block=broadCoastalProfile(X,Z)+3.6*peak(X,Z,B?0:-6,96,47,32);
     // Only two actual erosional stream cuts, following different dips; no
     // repeated grid of vertical trenches. The bedding planes cross the
     // hillside independent of the peak, tapered by height and flank.
     const U=.86*X+.50*Z,V=-.50*X+.86*Z,weak=(block+.28*U-.19*V+1.5*Math.sin(U*.061))/8.3;
     const phase=weak-Math.floor(weak);
     const bed=(smooth(.08,.31,phase)-smooth(.71,.94,phase))*.54;
     const cleft=1-smooth(.8,5.3,Math.abs(X-(B?-5:7)-.31*(Z-98)-2.1*Math.sin(Z*.064)));
     const scar=1-smooth(.75,4.7,Math.abs(X-(B?34:-34)+.22*(Z-100)-1.25*Math.sin(Z*.081)));
     const talusMask=smooth(7,19,block),fade=smooth(81,94,z)*(1-smooth(.79,.945,r));
     block=Math.max(0,block+talusMask*(bed*1.85-2.8*cleft*smooth(84,101,Z)-1.55*scar*smooth(90,104,Z)));
     // V40 coastal headland: bedrock cleavage, weak interbeds and discrete
     // runoff chutes are continuous displacements of the existing solid terrain.
     // Preserve all village/path supports below the surveyed rear limit.
     const frontFade=smooth(78,91,z), flankFade=1-smooth(.80,.945,r);
     const strike=B?-.38:.51,ux=X*Math.cos(strike)+Z*Math.sin(strike),
       vz=-X*Math.sin(strike)+Z*Math.cos(strike);
     // The first visual pass was too regular (cake-like horizontal terraces).
     // Offset and vary bedding spacing locally, limiting competent ledges to
     // intermittent exposed domains rather than serrating the entire massif.
     const regional=noise2(ux*.045+21,vz*.058+37);
     const localBeds=noise2(ux*.11+9,vz*.098+45);
     const folded=block*.48+vz*.78+2.7*(regional-.5)+1.1*Math.sin(ux*.075)+.65*Math.sin(vz*.11);
     const layer1=folded/(7.0+3.1*regional),frac1=layer1-Math.floor(layer1);
     const layer2=(folded+1.0)/(12.4+2.0*localBeds),frac2=layer2-Math.floor(layer2);
     const competent=smooth(.12,.32,frac1)*(1-smooth(.52,.81,frac1));
     const weakInterbed=1-smooth(.08,.28,Math.abs(frac2-.69));
     const domain=smooth(.43,.76,regional*.58+localBeds*.42);
     const jointRun=(q,offset,width)=>1-smooth(width*.22,width,Math.abs(X-q-offset-.19*(Z-99)-1.8*Math.sin(Z*.11+q*.07)));
     const ravine=(1.95*jointRun(B?-28:-19,0,4.4)+2.30*jointRun(B?8:14,0,5.6)+1.25*jointRun(B?29:36,0,3.5))*smooth(84,96,Z)*(1-smooth(112,126,Z));
     const weathered=(noise2(ux*.30+31,vz*.24+11)-.5)*1.2+(noise2(ux*.75+9,vz*.68+43)-.5)*.35;
     block+=frontFade*flankFade*smooth(5,17,block)*((competent-.38)*.98*domain-weakInterbed*.34*domain-ravine*.68+weathered*.58);
     // V41: fracture relief extracted from real coastal cliff scan triangles.
     // Integrate it into the same continuous bedrock mesh, never float a
     // rectangular drape over the slope. Three independent cliff domains
     // retain their own geological morphology and angular depth structure.
     const capture=window.EP07V41CoastalMaterial;
     if(capture){
      const cliffField=(cx,cz,ww,dd,k,ang,amplitude)=>{
       const dx=X-cx,dz=Z-cz,u=.5+(dx*Math.cos(ang)-dz*Math.sin(ang))/ww,v=.5+(dx*Math.sin(ang)+dz*Math.cos(ang))/dd;
       if(u<=0||u>=1||v<=0||v>=1)return 0;
       const edge=smooth(.06,.24,Math.min(u,1-u))*smooth(.08,.27,Math.min(v,1-v));
       return capture.sample(k,u,v)*edge*amplitude;
      };
      const scarA=cliffField(B?-26:-27,102,32,31,0,B?.30:-.20,2.45),
            scarB=cliffField(B?11:-3,105,31,43,1,B?-.18:.28,2.85),
            scarC=cliffField(B?30:23,100,28,32,2,B?.37:-.35,2.35);
      // Coastal weathering follows a branched ravine, with accumulation at
      // its lower mouth rather than uniformly eroded horizontal rings.
      const ch=X-(B?4:-10)-.22*(Z-97)-4.3*Math.sin(Z*.067+Number(B)),
        run=(1-smooth(1.0,7.4,Math.abs(ch)))*smooth(86,96,Z)*(1-smooth(110,125,Z)),
        branch=(1-smooth(.65,4.9,Math.abs(X-(B?-23:25)+.47*(Z-100)+2.2*Math.sin(Z*.1))))*smooth(88,96,Z)*(1-smooth(108,120,Z));
      const fan=(1-smooth(2,12,Math.abs(ch)))*smooth(77,85,Z)*(1-smooth(91,97,Z));
      block+=frontFade*flankFade*smooth(5,16,block)*(scarA+scarB+scarC-2.70*run-1.6*branch+.85*fan);
     }
     fractured=mix(fractured,Math.max(0,block),fade);

     const high=smooth(69,89,z)*(1-smooth(.83,.955,r));
     if(high>.0001){terrainReliefTouched=true;y=mix(y,Math.max(1.2,fractured*taper)+.85,high);}
     // The two non-walkable side ribs descend beside, not across, the compact
     // timber benches. Rear rock foot comes up behind the houses while retaining
     // the real x6 rear trail and every door/landing elevation.
     const sideMask=smooth(26.8,32,Math.abs(x))*smooth(45,54,z)*(1-smooth(79,88,z))*(1-smooth(.84,.96,r));
     const rearMask=smooth(63.1,69.3,z)*(1-smooth(76,87,z))*smooth(3.6,6.6,Math.abs(x-6))*(1-smooth(.84,.96,r));
     if(sideMask>.0001||rearMask>.0001){
      const sx=x<0?-1:1;
      const sideShoulder=rib(sx*35,52,sx*27,82,9.4,15.5,2.5,10.4,sx<0?.81:1.16);
      const rearShoulder=Math.max(rib(-12,65,-23,84,13,17,3.8,10,.88),rib(21,65,24,85,11,16,3.6,9.7,1.18));
      y=Math.max(y,mix(y,sideShoulder+1.15,sideMask),mix(y,rearShoulder+1.45,rearMask));
      terrainReliefTouched=true;
     }
   }

   if(Z<33.5&&Math.abs(X)<6.2)y=Math.min(y,.02);
   // Keep the waterline beds low and expose a genuine rocky littoral shelf.
   if(r>.84&&Z<83)y=mix(y,.30+1.15*(1-smooth(.84,1.0,r)),smooth(.84,.99,r));
 }

 // Distinct A/B geographic families, not a shared mound multiplied by another height.
 // AGY images specify silhouette/category, not survey dimensions. Retain the existing
 // XZ island envelope, safe shore and all constructed port geometry. Rear changes blend
 // from beyond z=75, before the sea boundary, and do not change the low piers or buildings.
 if(s>=2&&terrainReliefEnabled&&z>75){
   const start=s===4?83:s===6?80:75,blend=smooth(start,start+14,z)*(1-smooth(s===6?.88:.81,s===6?.982:.956,r))*smooth(1.2,3.5,y);
   if(blend>.000001){
    terrainReliefTouched=true;
    const zc=cy+17,xx=X,zz=Z;
    const cone=(cx,cz,rx,rz,power=.68)=>Math.pow(Math.max(0,1-Math.hypot((xx-cx)/rx,(zz-cz)/rz)),power);
    const rectRock=(cx,cz,rx,rz,pow=4)=>Math.pow(Math.pow(Math.abs((xx-cx)/rx),pow)+Math.pow(Math.abs((zz-cz)/rz),pow),1/pow);
    const mesa=(cx,cz,rx,rz,a=.68,b=1.04)=>1-smooth(a,b,rectRock(cx,cz,rx,rz,4.1));
    const field=(cx,cz,rx,rz)=>peak(xx,zz,cx,cz,rx,rz);
    const cleave=.5*noise2(xx*.17+zz*.07,zz*.052+15)+.5*noise2(xx*.38+zz*.10,zz*.14+3);
    const ledge=(yy,t=.48)=>{let p=(yy+.07*xx-.05*zz)/3.1;p-=Math.floor(p);return t*Math.sin(Math.PI*p)**2;};
    // V7 connected, asymmetric rock mass. Crest segments are real elongated bedrock ribs,
    // not radially closed cones. Two side widths and jointed transition preserve distinct
    // shore-view landmarks. Valleys carve the same continuous terrain mesh.
    const spine=(ax,az,bx,bz,wa,wb,ha,hb,asym=1.0)=>{let dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz,l=Math.sqrt(l2),t=cl(((xx-ax)*dx+(zz-az)*dz)/l2,0,1),px=ax+dx*t,pz=az+dz*t,signed=((xx-px)*dz-(zz-pz)*dx)/l,ds=Math.hypot(xx-px,zz-pz),width=mix(wa,wb,t)*(signed>0?asym:2-asym),r=ds/width;return mix(ha,hb,t)*Math.pow(Math.max(0,1-r),.91);};
    const jointed=(Y,kind)=>{let phase=noise2(xx*.19+zz*.055+29,zz*.052+7),fine=noise2(xx*.42+zz*.10,zz*.121+8),joint=smooth(.52,.84,phase),mask=smooth(6,15,Y);
      let strata=(Y+.14*xx-.08*zz+1.3*(noise2(xx*.073+9,zz*.06)-.5))/ (kind===5?3.15:3.8),fr=strata-Math.floor(strata);
      let bedding=(smooth(.18,.75,fr)-fr)*(kind===5?1.9:1.45),seam=(kind===5?3.4:2.8)*joint*(.53+.47*fine);
      let ribs=(fine-.5)*1.15*mask;
      return Y+mask*(bedding-seam+ribs+.48);
    };

    let target=y;
    if(s===2&&!B){
      // V17: asymmetrical low open moor, with drainage swale between grass-covered shoulders.
      const low=7.6*field(-22,zc-3,48,39)+4.0*field(27,zc+8,29,31);
      const wash=(1-smooth(2.0,9.5,Math.abs(xx-8-.30*(zz-zc))))*smooth(74,86,zz);
      const bed=(low+.08*xx-.044*zz)/2.0,fr=bed-Math.floor(bed);
      target=low-1.25*wash+.48*(smooth(.12,.78,fr)-fr)*smooth(3,7,low)+.38*(noise2(xx*.079,zz*.068)-.5);
    }else if(s===2&&B){
      // V17 connected oblique chalk scarp: three unequal summits, two real saddles
      // and one low foreground buttress. Linear crest interpolation avoids the
      // smoothed bell/identical fins seen in V16. No disconnected rock props.
      const skirt=4.2*field(-12,zc-5,52,36)+1.2*field(24,zc+7,35,30);
      const pts=[[-59,zc-8,0,19,20],[-48,zc-4,12,17,22],[-38,zc+3,31,19,20],[-30,zc+9,40,20,17],[-23,zc+11,35,20,18],[-14,zc+5,23,16,22],[-3,zc+8,33,18,20],[6,zc+8,44,18,19],[14,zc+13,37,18,17],[21,zc+7,21,19,20],[31,zc+1,29,20,22],[38,zc+1,25,21,21],[53,zc-6,0,20,22]];
      let H=0,profile=0;
      if(xx>=pts[0][0]&&xx<=pts[pts.length-1][0]){
        let k=0;while(k<pts.length-2&&xx>pts[k+1][0])k++;
        const a=pts[k],b=pts[k+1],t=(xx-a[0])/(b[0]-a[0]),u=mix(t,smooth(0,1,t),.11);
        H=mix(a[2],b[2],u);
        const C=mix(a[1],b[1],t)+.65*(noise2(xx*.11+8,zz*.085)-.5);
        const D=zz-C,q=Math.abs(D)/mix(D<0?a[3]:a[4],D<0?b[3]:b[4],t);
        const lip=.085+.04*noise2(xx*.14+17,C*.12);
        profile=H*(q<lip?mix(1,.96,q/lip):q<.57?mix(.96,.50,(q-lip)/(.57-lip)):q<.94?mix(.50,.17,(q-.57)/.37):.17*(1-smooth(.94,1.48,q)));
        const gull=(1-smooth(1.15,4.9,Math.abs(xx+14-.30*(zz-zc))))*smooth(77,86,zz)*(1-smooth(107,121,zz));
        profile=Math.max(0,profile-3.5*gull*smooth(8,18,profile));
      }
      const bed=(profile+.18*xx-.095*zz)/4.8,fr=bed-Math.floor(bed);
      const slab=(smooth(.17,.27,fr)-smooth(.48,.55,fr))*.90;
      target=foldedErosion(xx,zz,skirt+profile,53,-.54)+slab*smooth(6,16,profile);
    }else if(s===3){
      // V27 S3: connected sea-cut strata, actual asymmetric spine and
      // distinct erosion shoulders. NPS coastal headlands: resistant
      // beds hold sharp scarps, weak seams and joints drain to talus.
      // A one inclined long ridge; B lower, genuinely stratified broad
      // headland. No discrete cones, no repeated stone pillars.
      const chain=B?[[-64,zc-15,0,25,23],[-51,zc-9,8,29,23],[-40,zc-4,15,28,24],[-28,zc+2,21,32,24],[-18,zc+5,23,35,24],[-7,zc+8,20.5,35,26],[5,zc+10,24.8,34,26],[16,zc+9,24.0,32,25],[25,zc+4,20.5,31,24],[37,zc+1,17.0,29,24],[49,zc-7,9.3,26,23],[62,zc-15,0,24,22]]:
        [[-65,zc-16,0,26,24],[-51,zc-6,10,28,24],[-40,zc+1,22,31,22],[-31,zc+8,34,33,19],[-23,zc+13,43,34,17],[-16,zc+11,39,33,19],[-6,zc+8,34,32,22],[6,zc+3,29,31,24],[15,zc+7,32,30,23],[25,zc+8,28,31,22],[37,zc+2,21.0,30,22],[49,zc-5,10,28,22],[62,zc-13,0,24,24]];
      let mass=0,flank=0,front=0;
      if(xx>=chain[0][0]&&xx<=chain.at(-1)[0]){
       let j=0;while(j<chain.length-2&&xx>chain[j+1][0])j++;
       const a=chain[j],b=chain[j+1],u=cl((xx-a[0])/(b[0]-a[0]),0,1),f=mix(u,smooth(0,1,u),.28),C=mix(a[1],b[1],u)+1.65*(noise2(xx*.076+11,zz*.048)-.5);
       const H=mix(a[2],b[2],f),D=zz-C,q=Math.abs(D)/mix(D<0?a[3]:a[4],D<0?b[3]:b[4],u);
       const crest=B?.26+.06*Math.sin(xx*.06):.09+.035*Math.sin(xx*.083+.4);
       const shoulder=B?.62+.05*Math.sin(xx*.08+1.6):.46+.04*Math.sin(xx*.09);
       const toe=B?.91+.05*Math.sin(xx*.055):.86+.05*Math.sin(xx*.062-.6);
       let rel=q<crest?mix(1,.95,smooth(0,crest,q)):q<shoulder?mix(.95,B?.60:.52,(q-crest)/(shoulder-crest)):q<toe?mix(B?.60:.52,.15,smooth(shoulder,toe,q)):q<1.2?mix(.15,.035,smooth(toe,1.2,q)):.035*(1-smooth(1.2,1.55,q));
       mass=H*rel;front=D<0?smooth(.15,.38,q)*(1-smooth(.91,1.21,q)):0;
       flank=smooth(7,21,mass);
      }
      // Broad toe skirts connect to the coast; no independent peak-shaped props.
      const skirt=(B?6.0:5.1)*field(B?-9:-10,zc-9,63,43);
      let base=mass+skirt*(1-.32*smooth(18,34,mass));
      // Two independent, tilted geologic bed planes, varied thickness;
      // weak layers are actual erosion ledges on the same mesh.
      const U=.88*xx+.475*(zz-zc),V=-.475*xx+.88*(zz-zc),thick=B?5.75:6.9;
      const layer=(base+(B?.32:.23)*U-(B?.11:.20)*V+1.65*Math.sin(U*.044)+.8*(noise2(U*.071+9,V*.065)-.5))/thick,fr=layer-Math.floor(layer);
      const bed=(smooth(.08,.26,fr)-smooth(.58,.92,fr))*(B?1.22:1.08);
      const jointA=(1-smooth(1.1,5.7,Math.abs(xx-(B?-24:-34)-.34*(zz-zc)+2.4*Math.sin(zz*.062))))*smooth(79,90,zz)*(1-smooth(111,132,zz));
      const jointB=(1-smooth(1.25,7.5,Math.abs(xx-(B?8:6)+.51*(zz-zc)-1.7*Math.sin(zz*.073))))*smooth(81,92,zz)*(1-smooth(113,132,zz));
      const shoulder=2.5*foldedMassField(xx,zz,B?-16:-30,zc-15,-.33,28,20,1,17)*(1-smooth(16,31,mass));
      const fault=smooth(.55,.88,noise2(xx*.079+zz*.025+21,zz*.039+10));
      target=Math.max(0,base+shoulder+flank*(bed*front-(B?2.6:4.2)*jointA-(B?3.4:4.8)*jointB-.95*fault));
      target=foldedErosion(xx,zz,target,B?39:17,B?-.28:.53);
    }else if(s===4&&!B){
      // Long rough quarry crag behind works, tall asymmetric connected rock ridge.
      const apron=6.7*field(0,zc-1,67,40);
      const crag=Math.max(spine(-51,zc-9,-31,zc+6,25,21,10.0,19.2,.79),spine(-31,zc+6,-12,zc+8,21,11.5,18.7,32.0,1.16),spine(-12,zc+8,-1,zc+19,11.5,12,32.0,19.8,.82),spine(-1,zc+19,30,zc+11,12,23,19.8,19.5,1.23),spine(30,zc+11,53,zc-2,23,18,21.1,9.3,.84));
      const buttress=Math.max(spine(-32,zc-10,-12,zc+8,10.3,8.1,5.2,29.5,.78),spine(4,zc-14,16,zc+12,12.2,10.1,9.2,20.5,1.18));
      const crusherRidge=spine(-25,zc-12,-12,zc+10,7.8,9.5,7.0,34.1,.77),cliffBack=spine(7,zc-10,23,zc+11,9.8,10.9,7.4,24.8,1.24);target=jointed(apron+Math.max(crag*1.21,buttress,crusherRidge,cliffBack)+5.0*field(-6,zc-17,38,21),4);
    }else if(s===4&&B){
      // Broad weathered shoulder and glacial ravines, lower longer backdrop than A.
      const rid=Math.max(spine(-57,zc-6,-25,zc+10,27,25,14.7,29.5,.86),spine(-25,zc+10,18,zc+14,25,29,29.5,27.0,1.17),spine(18,zc+14,58,zc-1,29,23,27.0,12.0,.86));
      const ravine=3.0*smooth(.52,.86,noise2(xx*.099+zz*.038+22,zz*.055+3))*smooth(9,23,rid);
      const ledges=2.1*mesa(-18,zc,62,35,.45,1.08)*smooth(.10,.75,1-rid/31);
      target=jointed(7.1*field(1,zc,70,42)+rid*1.16+ledges-ravine,4);
    }else if(s===5){
      // Terrace harbour: genuinely long fractured backland follows the
      // retaining court, not forest of stylized stone teeth. Uneven connected
      // crest sections and a broad lower shoulder, distinct on A/B.
      const bias=B?9:-4,skirt=5.4*field(bias,zc-3,65,38);
      const P=B?[[-58,zc-10,0,24,29],[-39,zc-4,17,23,29],[-17,zc+8,28,21,30],[6,zc+11,36,25,32],[23,zc+6,28,21,28],[42,zc-6,19,25,29],[58,zc-11,0,23,29]]:[[-58,zc-13,0,23,27],[-39,zc-6,18,24,30],[-22,zc+1,29,21,31],[-4,zc+8,37,20,29],[18,zc+7,30,25,28],[39,zc-1,17,26,31],[58,zc-13,0,24,29]];
      const main=faultRidge(xx,zz,P,B?91:73),outer=faultRidge(xx,zz,[[-46,zc-17,0,19,24],[-25,zc-11,B?12:16,20,25],[-2,zc-5,19,23,25],[21,zc-12,B?18:14,18,26],[44,zc-16,0,19,24]],B?29:43);
      target=foldedErosion(xx,zz,skirt+Math.max(main,outer),B?91:73,B?.42:-.44);
    }else if(s===6){
      // Low marine-cut platform, with displaced fractured benches rather than round green hills.
      const tab=(cx,cz,rx,rz,lo,hi,ph)=>1-smooth(lo,hi,rectRock(cx,cz,rx,rz,2.55)+
        .20*(noise2(xx*.068+ph,zz*.061+ph)-.5)+.11*(noise2(xx*.18+zz*.031+ph,zz*.047+ph)-.5));
      // Broad plateau opposite the narrow quay, mirrored as an actual
      // different physical face; foreground work area remains exactly graded.
      const away=B?1:-1,off=away*16;
      const low=5.1*tab(off*.40,zc-4,71,44,.60,1.045,3);
      const mid=6.6*tab(off,zc-1,62,38,.68,.86,11);
      const high=5.9*tab(off*1.24,zc+3,49,32,.65,.84,23);
      const shoulder=2.8*tab(-off*1.45,zc-2,28,25,.56,.87,31);
      const cap=tab(off*1.24,zc+3,47,31,.46,.74,23);
      const mass=low+mid+Math.max(high,shoulder)+cap*(.85+.55*Math.sin(xx*.063+zz*.031));
      const cut=2.1*smooth(.54,.86,noise2(xx*.16+zz*.048+6,zz*.042+19))*smooth(5,12,mass)*(1-.70*cap);
      const hBed=(mass+.082*xx-.061*zz+.8*(noise2(xx*.058+22,zz*.071)-.5))/5.6,fr=hBed-Math.floor(hBed);
      const step=(smooth(.12,.27,fr)-smooth(.42,.55,fr))*.58+(smooth(.62,.73,fr)-smooth(.89,.97,fr))*.46;
      const fracture=macroBed(xx,zz,mass,B?117:103,.90,B?-.18:.21);
      target=mass-cut+step*smooth(4,10,mass)+fracture.relief*smooth(4,11,mass)*(1-.76*cap);
    }
    y=Math.max(1.2,mix(y,Math.max(1.2,target),blend));
   }
 }
 if(s===2&&terrainReliefEnabled&&z>56&&z<78){
   const back=smooth(56,62,z)*(1-smooth(72,78,z))*(1-smooth(.76,.95,r));
   const bank=(B?2.15:1.12)*back*(.65+.35*noise2(X*.09+14,Z*.065));
   const hollow=(1-smooth(2,8,Math.abs(X-(B?17:-14)-.13*(Z-64))))*back;
   if(back>0){terrainReliefTouched=true;y+=bank-.35*hollow;}
 }
 if(r>.955)y=mix(y,-.14,smooth(.955,1.02,r));
 const gradeRect=(x0,x1,z0,z1,top,feather=1.5)=>{let dx=Math.max(x0-x,0,x-x1),dz=Math.max(z0-z,0,z-z1),inside=1-smooth(.15,feather,Math.hypot(dx,dz)),target=top-.15;if(inside>0&&y>target)y=mix(y,target,inside);};
 const gradeLine=(ax,az,bx,bz,lo,hi,width)=>{let dx=bx-ax,dz=bz-az,t=cl(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1),d0=Math.hypot(x-(ax+t*dx),z-(az+t*dz)),w0=1-smooth(width*.5+.35,width*.5+1.65,d0),target=mix(lo,hi,t)-.15;if(w0>0&&y>target)y=mix(y,target,w0);};
 if(s===1){
  if(!terrainReliefEnabled){ // retain old V7 procedural selection datum, not the exposed new ground.
   if(Math.abs(x)<34.7&&z>19.6&&z<29.5)y=Math.min(y,-.05);if(Math.abs(x)<6.2&&z>19.3&&z<35.2)y=Math.min(y,-.035);if(z>=32&&z<=36&&Math.abs(x)<32)y=Math.min(y,.70);if((Math.abs(x+22.05)<1.5||Math.abs(x-26.05)<1.5)&&z>=38&&z<=54)y=Math.min(y,.8+(z-38)*.14);
   gradeLine(-5.92,34,-9.10,34,.10,.85,4.0);gradeLine(5.92,34,8.60,35,.10,1.16,4.0);
  }else if(z<65){
   terrainReliefTouched=true;
   gradeRect(-23,23,20,29,0);gradeRect(-4.5,4.5,28.6,38,.10);
   for(let [cx,cz,wx,dz,Y] of [village1.benchLeft,village1.benchRight,village1.upper])gradeRect(cx-wx/2,cx+wx/2,cz-dz/2,cz+dz/2,Y);
   gradeLine(-4.43,34,-8.02,34,.10,.85,3.4);gradeLine(4.43,34,8.02,34.6,.10,1.03,3.4);
   gradeLine(0,37.8,0,42.3,.10,2.55,3.2);gradeLine(0,42.3,0,47.55,2.55,2.55,3.2);
   let sx=B?1:-1;gradeRect(sx*28-3.4,sx*28+3.4,20.05,30.95,.03);gradeLine(sx*21.9,0+25,sx*28,25,0,.03,3.2);gradeLine(sx*28,30.0,sx*28,33.0,.03,.12,2.5);gradeRect(sx*28-2.9,sx*28+2.9,32.85,37.35,.12,.65);
  }
 }
 if(s===2&&terrainReliefEnabled&&z<58){terrainReliefTouched=true;
  gradeRect(-31,31,20,29,0);gradeRect(-30,30,31.2,35.8,.12);
  gradeLine(0,28.7,0,33.5,0,.12,4.4);
  gradeRect(-29.7,29.7,s2RearLaneZ-s2RearLaneW*.5,s2RearLaneZ+s2RearLaneW*.5,s2RearLaneY,.45);
  for(const gx of s2Gaps)gradeLine(gx,33.5,gx,s2RearLaneZ,.12,s2RearLaneY,1.8);
  for(let i=0;i<5;i++){let [cx,cz,ww,dd]=village2[i],F=cz-dd/2,door=cx-ww*.25,Y=whiteFloor(i);
   gradeLine(cx,33.5,door,F-1.12,.12,Y,2.0);gradeRect(cx-(ww+.34)/2,cx+(ww+.34)/2,F-1.215,F+.015,Y,.80);
   const cy=.16+(i%3)*.035;gradeRect(cx+1.60,cx+ww*.5-.22,38.0,F-.85,cy,.32);gradeLine(cx+2.13,33.5,cx+2.13,F-2.5,.12,cy,1.25);
  }
 }
 // V7 fifth island: coherent natural rock shelves join the rear of the
 // civil podiums. Do not encroach on either 5.20m court or a working corridor.
 // Both banks differ in shoulder width/crest but retain their historic footprint.
 if(s===5){
  const ax=Math.abs(x),cx=B?21:24,edge=cx+11.9;
  const rear=smooth(66.24,68.15,z)*(1-smooth(83,95,z));
  let ridgeFoot=(4.45+3.2*smooth(69,77,z)+2.1*noise2(x*.11+51,z*.08))*
   (1-smooth(12.0,18.8,Math.abs(ax-cx)))*rear;
  const side=smooth(edge-.04,edge+1.7,ax)*(1-smooth(edge+13,edge+21,ax))*
   smooth(50.0,52.9,z)*(1-smooth(76,85,z));
  const rib=.72*noise2(x*.35+z*.07,z*.14+71)+.28*noise2(x*.81+11,z*.4);
  let flank=(3.95+2.8*smooth(54,64,z)+1.55*rib+.38*Math.sin(z*.41+ax*.16))*side;
  // V17: join the *outside* flanks of both civil terraces to a thicker
  // continuous rock shoulder. The courtyard footprint, low street, stairs,
  // sea edge and original ground datum remain untouched.
  if(terrainReliefEnabled&&z>42.3&&z<86&&ax>edge+.20){
   const foot=smooth(edge+.20,edge+3.0,ax)*(1-smooth(edge+15,edge+25,ax));
   const gate=smooth(42.3,49.3,z)*(1-smooth(75,85.8,z));
   const ridge=4.7+3.8*smooth(46,62,z)+2.1*smooth(60,72,z)+
     1.15*(noise2(ax*.125+z*.031+19,z*.11+(x<0?13:41)+(B?7:0))-.5);
   const rockJoin=foot*gate;
   if(rockJoin>.001){flank=Math.max(flank,ridge*rockJoin);terrainReliefTouched=true;}
  }
  // Rock bedding has an oblique seam structure, not an isolated smooth hill.
  let blendRock=Math.max(rear*(1-smooth(12,18.8,Math.abs(ax-cx))),side);
  let centralShoulder=7.7*peak(x,z,B?3:-2,73.2,18,10.6)*smooth(65.8,69.6,z);let shelf=Math.max(ridgeFoot,flank,centralShoulder);blendRock=Math.max(blendRock,smooth(.12,1.5,centralShoulder));
  if(blendRock>.001){
   let rockPlane=(shelf+.20*x-.13*z+.86*noise2(x*.15+z*.11,z*.18))/2.48;let seam=1-smooth(.035,.15,Math.abs(rockPlane-Math.round(rockPlane)));
   shelf=Math.max(0,shelf-.23*seam*blendRock);
   y=Math.max(y,shelf);
  }
 }
 // Station 5 built quay+apron occupy x±52, z20..38.9. Keep the
 // exposed soil below the existing tops (0.00 / +0.10m) with a graded buffer
 // for terrain triangles. No deck, mechanism or path elevation changes.
 if(s===5){const civil=(1-smooth(54,57,Math.abs(x)))*smooth(16.8,18.5,z)*(1-smooth(40.5,43.0,z));if(civil>0&&y>-.125)y=mix(y,-.125,civil);}
 // Station 6 engineering grade: stone quay and its real service aisle
 // sit above soil, no green/loose rock penetrating the paved work route.
 // Only the factory's actual rear loading courts: keep bedrock below
 // constructed warehouse floors, side service road and cross-dock treads.
 if(s===4){const rect=(x0,x1,z0,z1,margin=2.5)=>smooth(x0-margin,x0,x)*(1-smooth(x1,x1+margin,x))*smooth(z0-margin,z0,z)*(1-smooth(z1,z1+margin,z));
  const X1=B?-27:25,X2=B?30:-26;
  const yard=Math.max(rect(X1-10.8,X1+10.8,67.3,81.7),rect(X2-9.8,X2+9.8,70.1,83.9),rect(-65,65,71.2,74.8),rect(-65,-62,34,73.5),rect(62,65,67.2,73.5));
  if(yard>0&&y>.04)y=mix(y,.04,yard);
  const liftPit=rect(61.9,63.18,63.5,65.5,1.6);if(liftPit>0&&y>-.16)y=mix(y,-.16,liftPit);
 }
 if(s===6){let sx=B?-1:1;
  const apron=(1-smooth(58.3,61,Math.abs(x)))*smooth(17.5,19,z)*(1-smooth(42,44,z));
  const pier=(1-smooth(5.6,7.0,Math.abs(x-sx*50)))*smooth(4.8,6.0,z)*(1-smooth(33.6,35.7,z));
  const ramp=(1-smooth(2.2,3.5,Math.abs(x-sx*13)))*smooth(39.5,40.8,z)*(1-smooth(50.5,52,z));
  const pad=(1-smooth(6.5,8.0,Math.abs(x-sx*13)))*smooth(48.5,49.7,z)*(1-smooth(60,62,z));
  const X=x*sx,rect=(a,b,c,d)=>smooth(a-.85,a,X)*(1-smooth(b,b+.85,X))*smooth(c-.6,c,z)*(1-smooth(d,d+.6,z));
  const workCourt=Math.max(rect(46,54,41.1,44.5),rect(40,54,44.5,49),rect(19,54,49,57),
   rect(28.834,32.634,41.1,49),rect(-18.4,-13.6,41.1,50.5),rect(4.5,42.3,57,59.3),rect(22.725,26.175,59.3,71.25),rect(6,40,71.25,74.4));
  let k=Math.max(apron,pier,ramp,pad,workCourt);if(k>0&&y>-.12)y=mix(y,-.12,k);
 }
 return Math.max(-.20,y);
}
// Cartesian UVs plus terrain-dependent colors, fixed deterministic triangulation and exact height support queries.
function compute(){
const seg=s===1?216:180,rings=s===1?76:48,pos=[],basePos=[],colors=[],uv=[],idx=[],Cveg=new T.Color(s===3?0x68745c:s===4?0x73796a:0x7e8d67),Crock=new T.Color(s===3?0x747971:s===4?0x696d6b:0x747670),Cshore=new T.Color(s===3?0x868779:s===4?0x7f8177:0x9b998a),Ccliff=new T.Color(s===3?0x4c5653:s===4?0x4e5251:0x52564e),Chigh1=new T.Color(0x69726d),Chalk2=new T.Color(0x8e8e7e),Moor2=new T.Color(0x79816b),Chigh3=new T.Color(0x585e5c),Chigh4=new T.Color(0x5a6060),Chigh5=new T.Color(0x77766b),Chigh6=new T.Color(0x777a70),Cvein=new T.Color(0x4e514b),co=new T.Color();
for(let j=0;j<=rings;j++)for(let i=0;i<=seg;i++){let a=i/seg*Math.PI*2,r=j/rings,rad=shore(a),x=Math.cos(a)*w*r*rad,z=cy+Math.sin(a)*d*r*rad,y=height(x,z);pos.push(x,y,z);if(terrainReliefTouched){terrainReliefEnabled=false;basePos.push(x,height(x,z),z);terrainReliefEnabled=true;}else basePos.push(x,y,z);uv.push(x*.19,z*.19);let sx=(height(x+.70,z)-height(x-.70,z))/1.40,sz=(height(x,z+.70)-height(x,z-.70))/1.40,slope=Math.hypot(sx,sz),n=noise2(x*.14+8,z*.15),nn=noise2(x*.46,z*.59);let exposed=cl(.07+slope*.33+y/h*.12+(n-.5)*.47,0,1);if(kind==='terrace'||kind==='factory')exposed=cl(exposed+.12,0,1);if(s>1&&z>75){let pointed=(s===2&&B)||(s===3&&!B)||(s===4&&!B)||(s===5&&!B);if(pointed)exposed=cl(exposed+smooth(8,21,y)*.31*smooth(75,89,z),0,1);else exposed=cl(exposed+smooth(.42,1.12,slope)*.16*smooth(75,89,z),0,1);}if(s===1)exposed=cl(.18+smooth(.35,1.1,slope)*.54+smooth(8,23,y)*.35+(n-.5)*.35,0,1);if(r>.87)exposed=mix(exposed,1,smooth(.87,1,r));co.copy(Cveg).lerp(Crock,exposed).lerp(Ccliff,cl(slope*.11,0,.18)).lerp(Cshore,cl((1-smooth(.83,.97,r))*.07+nn*.10,0,.17));let plane=(y+.095*x-.048*z)/4.8,band=plane-Math.floor(plane);let weathering=(1-smooth(.045,.20,Math.abs(band-.18)))*smooth(.38,.82,exposed)*smooth(3,9,y);if(s===1&&y>16)weathering*=1-smooth(16,24,y)*(.40+.28*noise2(x*.18+9,z*.051+12));let fissure=smooth(.34,.60,exposed)*smooth(4,12,y),plate=noise2(x*.041+17,z*.059+9);co.lerp(Crock,fissure*smooth(.36,.67,plate)*.49);co.lerp(Ccliff,weathering*.47);if((s===3||s===5)&&z>75&&y>6){const high=smooth(6,17,y)*smooth(75,91,z),mineral=cl(.34+smooth(.45,1.25,slope)*.44+high*.26,0,.91),vein=smooth(.57,.86,noise2(x*.17+z*.055+29,z*.052+7));co.lerp(s===3?Chigh3:Chigh5,high*mineral);co.lerp(Cvein,high*vein*.29);co.lerp(Crock,high*weathering*.16);}
if(s===5&&z>38.4&&z<67){const yard=smooth(38.4,41.5,z)*(1-smooth(64,67,z))*(1-smooth(43,49,Math.abs(x)));const gravel=noise2(x*.32+19,z*.29+11),damp=noise2(x*.11+8,z*.13+24);co.lerp(new T.Color(0x717f78),yard*(.58+.30*gravel));co.lerp(new T.Color(0x536560),yard*.37*smooth(.42,.76,damp));}
if(s===5&&z>50&&z<84){const ax=Math.abs(x),edge=(B?21:24)+11.9,rockSide=smooth(edge-.1,edge+2.0,ax)*(1-smooth(edge+14,edge+22,ax))*smooth(50,53,z),rockRear=smooth(66.2,69.8,z)*(1-smooth(78,84,z))*smooth(2.0,6,y),mask=Math.max(rockSide,rockRear)*smooth(.30,2.7,y);co.lerp(new T.Color(0x677371),mask*.78);co.lerp(new T.Color(0x596565),mask*smooth(.60,.93,noise2(x*.17+z*.03,z*.13))*.36);}
if(s===1&&z>75&&y>12){const high=smooth(12,27,y)*smooth(75,91,z),mineral=cl(.24+.40*smooth(.55,1.45,slope)+.18*high,0,.68);co.lerp(Chigh1,high*mineral);co.lerp(Cvein,high*smooth(.63,.86,noise2(x*.135+z*.09+44,z*.038+20))*.13);}
if(s===2&&z>75&&y>2.5){const high=smooth(2.5,B?17:9,y)*smooth(75,91,z),mineral=B?cl(.38+.45*smooth(.45,1.30,slope)+high*.16,0,.91):cl(.13+.42*smooth(.28,.89,slope)+weathering*.12,0,.55);co.lerp(B?Chalk2:Moor2,high*(B?.80:.64));co.lerp(Chalk2,high*mineral*(B?.91:.44));}
if(s===4&&z>83&&y>6){const high=smooth(6,18,y)*smooth(83,98,z),mineral=cl(.29+smooth(.42,1.28,slope)*.42+high*.24,0,.88);co.lerp(Chigh4,high*mineral);co.lerp(Cvein,high*smooth(.61,.84,noise2(x*.13+z*.036+19,z*.065+7))*.22);}
if(s===6&&z>80&&y>3.5){const high=smooth(3.5,12,y)*smooth(80,94,z),mineral=cl(.20+smooth(.32,1.08,slope)*.47+weathering*.10,0,.77);co.lerp(Chigh6,high*mineral);co.lerp(Crock,high*smooth(.48,.81,noise2(x*.13+z*.035,z*.05+2))*.32);}
if(s===1||s===2){
  // Exposed shale/limestone, patchy dry heather, soil and actual waterline.
  // These are linear-space diffuse albedos, never a single green carpet.
  const moor=s===2&&!B,rockBase=new T.Color(s===1?0x666b65:0x797c72);
  const soil=new T.Color(s===1?0x696455:0x746c59),lichen=new T.Color(s===1?0x696d57:0x787c62),grass=new T.Color(moor?0x66734c:0x616c4f);
  const cover=noise2(x*.09+44,z*.10+18)*.62+noise2(x*.33+19,z*.26)*.27+nn*.11;
  const wetEdge=(1-smooth(.01,.88,y))*smooth(.79,1.0,r);
  const grade=smooth(.23,.78,slope),highRock=smooth(5,s===2&&B?17:25,y)*smooth(72,86,z);
  let green=(moor?smooth(.24,.56,cover):smooth(.33,.70,cover))*(1-grade)*(1-wetEdge)*(1-highRock*(moor?.24:.91));
  let rawSoil=smooth(.22,.63,cover)*(1-grade*.73)*(1-highRock*.85)*(1-wetEdge*.8);
  co.copy(rockBase).lerp(soil,rawSoil*(moor?.47:.64)).lerp(lichen,(1-green)*smooth(.39,.73,cover)*.43).lerp(grass,green*(moor?.97:.88));
  const seam=smooth(.56,.84,noise2(x*.24+z*.065+23,z*.071+27));
  co.lerp(new T.Color(s===2&&B?0x565954:0x575952),grade*.15+highRock*seam*.20);
  co.lerp(new T.Color(0x444c49),wetEdge*.35);
}
if(s===3||s===4){
 // Actual ground material changes with cliff slope and work-zone location.
 // Foreground near quays: compact wet aggregate rather than uniform green.
 let lowWork=(1-smooth(s===3?52:69,s===3?72:86,z))*smooth(17,29,z)*(1-smooth(.73,.98,r)),rubble=smooth(.33,.80,noise2(x*.12+61,z*.12+17));
 co.lerp(new T.Color(s===3?0x7a786b:0x71736e),lowWork*(.42+.38*rubble));
 if(s===3&&B&&z>75&&y>6){
  // Slate-dark bedrock on steep faces; muted dry grass on the broad cap,
  // ochre moss in shelf pockets. Material bands use the same tilted bed
  // coordinates as geometry rather than a world-horizontal stripe texture.
  const massMask=smooth(6,13,y)*smooth(75,91,z),cliff=smooth(.35,1.10,slope);
  const bed=(y+.085*x-.062*z+1.05*(noise2(x*.062+31,z*.046)-.5))/7.35,fr=bed-Math.floor(bed);
  const seam=1-smooth(.024,.10,Math.min(Math.abs(fr-.31),Math.abs(fr-.78)));
  const oxid=smooth(.55,.82,noise2(x*.10+37,z*.08+39));
  const cover=smooth(.40,.72,noise2(x*.083+58,z*.092+72))*(1-cliff);
  co.lerp(new T.Color(0x4c5550),massMask*(.67+.28*cliff));
  co.lerp(new T.Color(0x313e3b),massMask*cliff*(.22+.44*seam));
  co.lerp(new T.Color(0x716c58),massMask*.26*oxid*(1-cliff));
  co.lerp(new T.Color(0x6b7556),massMask*cover*.84);
 }
}
if(s===3&&B&&r>.82&&(z>36||Math.abs(x)>35)){
 const stone=smooth(.82,.96,r),block=noise2(x*.12+11,z*.11+46),jointLine=1-smooth(.033,.13,Math.abs(block-.52));
 co.lerp(new T.Color(0x535c52),stone*(.52+.27*jointLine));
 co.lerp(new T.Color(0x33423e),stone*smooth(.91,.995,r)*.47);
}
if(s===5||s===6){
 const shoreRock=smooth(.82,.965,r),rear=smooth(s===5?72:78,s===5?88:96,z)*smooth(4,14,y);
 const cliff=smooth(.36,1.15,slope),drain=smooth(.54,.83,noise2(x*.15+z*.036+43,z*.043+19));
 const stoneMask=Math.max(shoreRock*.84,rear*(.73+.25*cliff));
 const bed=s===5?(y+.22*x-.13*z+1.6*(noise2(x*.062+17,z*.071+21)-.5))/8.2:(y+.082*x-.061*z+.8*(noise2(x*.058+22,z*.071)-.5))/5.6;
 const fr=bed-Math.floor(bed),seam=1-smooth(.024,.10,Math.min(Math.abs(fr-.31),Math.abs(fr-.79)));
 co.lerp(new T.Color(s===5?0x424d48:0x505b53),stoneMask);
 co.lerp(new T.Color(0x283b38),rear*cliff*(.23+.32*seam+.18*drain));
 const moss=smooth(.45,.77,noise2(x*.083+51,z*.09+19))*(1-cliff);
 co.lerp(new T.Color(0x687354),rear*moss*(s===5?.58:.82));
 const work=(1-smooth(69,82,z))*smooth(30,41,z)*(1-smooth(.76,.97,r));
 const exposed=smooth(.34,.68,noise2(x*.065+11,z*.081+45));
 co.lerp(new T.Color(s===5?0x77786c:0x69756f),work*(s===5?.38:.69)*(.7+.3*exposed));
 co.lerp(new T.Color(0x475a53),work*smooth(.60,.85,noise2(x*.10+7,z*.054+51))*.25);
 co.lerp(new T.Color(0x34433f),shoreRock*smooth(.92,.995,r)*.48);
}
if(s===1||(s===2&&B)){
  const rock=(s===1?smooth(7,20,y)*smooth(58,81,z):smooth(6,16,y)*smooth(72,91,z));
  const cliff=smooth(.33,1.08,slope),joint=smooth(.49,.85,noise2(x*.17+z*.043+44,z*.041+20));
  const frac=(y+.23*x-.12*z+1.7*(noise2(x*.067+19,z*.056)-.5))/7.4;
  const ph=frac-Math.floor(frac),bed=1-smooth(.03,.11,Math.min(Math.abs(ph-.4),Math.abs(ph-.83)));
  const moss=smooth(.40,.72,noise2(x*.071+42,z*.077+51))*(1-cliff);
  co.lerp(new T.Color(s===1?0x46534a:0x4d5952),rock*(.67+.28*cliff));
  co.lerp(new T.Color(0x293a34),rock*cliff*(.16+.31*joint+.13*bed));
  co.lerp(new T.Color(0x687653),rock*moss*.75);
  const shore=smooth(.81,.97,r);
  co.lerp(new T.Color(0x525c50),shore*.64).lerp(new T.Color(0x32453f),shore*smooth(.91,.995,r)*.46);
}
if((s===1||s===2&&B||s===5)&&z>72&&y>6){
 const seed=s===1?(B?37:17):s===2?53:B?91:73,tilt=s===1?(B?-.31:.24):s===2?-.19:B?.34:-.29;
 const wx=x+(noise2(x*.073+s,z*.065)-.5)*6,wz=z+(noise2(x*.071+21,z*.081)-.5)*5;
 const macro=macroBed(wx,wz,y,seed,1,tilt),mask=smooth(6,16,y)*smooth(72,87,z),stone=smooth(.27,1.05,slope);
 // Slate faces are gray mineral, never an almost-black mountain silhouette.
 const light=new T.Color(s===2?0x80867c:0x747f72),mid=new T.Color(0x606c63),dark=new T.Color(0x45554d);
 co.lerp(mid,mask*(.47+.28*stone));
 co.lerp(light,mask*stone*(.28+.36*macro.face));
 co.lerp(dark,mask*macro.joint*(.39+.19*stone));
}
if((s===1||s===3)&&z>75&&y>7){
 const angle=s===1?(B?-.49:.42):(B?-.25:.53),seed=s===1?(B?19:11):(B?29:17);
 const d=foldedDomain(x,z,y,seed,angle),steep=smooth(.30,1.05,slope),mask=smooth(75,86,z)*smooth(7,15,y);
 const mineral=new T.Color(0x78776f),weak=new T.Color(0x5e615a),lichen=new T.Color(0x777c60);
 if(s===3){
  const bedding=(y+(B?.24:.17)*x-(B?.06:.11)*z+1.4*Math.sin((x+z*.45)*.047))/(B?5.75:6.9),fr=bedding-Math.floor(bedding);
  const iron=new T.Color(0x8c8270),slate=new T.Color(0x6c7772),talus=new T.Color(0x747563),dark=new T.Color(0x4a5751);
  const broad=smooth(.22,.75,noise2(x*.043+11,z*.052+17)),layer=(smooth(.10,.29,fr)-smooth(.64,.90,fr));
  co.lerp(slate,mask*(.40+.42*steep));co.lerp(iron,mask*steep*(.28+.42*layer)*broad);
  co.lerp(talus,mask*(1-steep)*.53);co.lerp(dark,mask*(d.seam*.66+.16*d.jointA+.13*d.jointB)*d.continuity);
  const plant=(1-smooth(.40,.84,slope))*smooth(.48,.79,noise2(x*.056+31,z*.067+4));
  co.lerp(new T.Color(0x687654),mask*plant*(B?.48:.34));
 }else{
  co.lerp(mineral,mask*(.86+.10*steep));co.lerp(weak,mask*(d.seam*.81+.11*d.jointA+.07*d.jointB)*d.continuity);
  co.lerp(lichen,mask*(1-steep)*smooth(.56,.81,noise2(x*.10+31,z*.11+11))*.31);
 }
}
if((s===2&&B||s===5)&&z>75&&y>7){
 const angle=s===2?-.54:B?.42:-.44,seed=s===2?53:B?91:73;
 const d=foldedDomain(x,z,y,seed,angle),steep=smooth(.31,1.04,slope),mask=smooth(75,87,z)*smooth(7,16,y);
 const mineral=new T.Color(s===2?0x858478:0x74736c),weak=new T.Color(s===2?0x676b62:0x555b54),lichen=new T.Color(0x747a60);
 co.lerp(mineral,mask*(.86+.09*steep));co.lerp(weak,mask*(d.seam*.76+.14*d.jointA+.07*d.jointB)*d.continuity);
 co.lerp(lichen,mask*(1-steep)*smooth(.58,.84,noise2(x*.10+31,z*.11+11))*.30);
}
if(s===6&&z>30&&z<72){
 const u=(B?-1:1)*x,edge=(noise2(x*.12+5,z*.14+11)-.5)*3.25;
 // Civil yard is already flattened by the true apron/warehouse support.
 // Only the remaining low native ground between these paved strips becomes
 // compacted gravel; no geometry or artificial square planting boundaries.
 const margin=smooth(7,11,u+edge)*(1-smooth(54,59,u+edge))*smooth(34,42,z)*(1-smooth(59,68,z));
 const fill=margin*(1-smooth(.0,.58,y))*(1-smooth(.21,.61,slope));
 const q=noise2(x*.48+11,z*.55+19),dust=noise2(x*.16+71,z*.17);
 co.lerp(new T.Color(0x827e70),fill*(.68+.24*q));
 co.lerp(new T.Color(0x66665b),fill*.42*smooth(.35,.79,dust));
}
if(s===6&&z>81&&y>4){
  const wx=x+(noise2(x*.073+s,z*.065)-.5)*6,wz=z+(noise2(x*.071+21,z*.081)-.5)*5;
  const fx=macroBed(wx,wz,y,B?117:103,1,B?-.18:.21),cliff=smooth(.35,.95,slope),mask=smooth(4,10,y)*smooth(81,94,z);
  co.lerp(new T.Color(0x67756b),mask*cliff*(.45+.22*fx.face));
  co.lerp(new T.Color(0x3e5148),mask*cliff*fx.joint*.46);
 }
if(s===1){
 const inside=(cx,cz,W,D)=> (1-smooth(W*.5-.35,W*.5+.85,Math.abs(x-cx)))*(1-smooth(D*.5-.35,D*.5+.85,Math.abs(z-cz)));
 const sheltered=Math.max(inside(-15.4,37.15,14.8,12.3),inside(15.4,37.5,14.8,12.5),inside(0,51.9,33,9));
 const granular=.6+.4*noise2(x*.39+11,z*.35+17);
 co.lerp(new T.Color(0x59604e),sheltered*.39*granular);
 // This is the actual x=6 natural rear path after the original walkable wedge.
 // Its surface is compacted soil, not a newly implied unverified travel route.
 const trail=(1-smooth(.78,1.48,Math.abs(x-6)))*smooth(57.9,58.6,z)*(1-smooth(60.0,60.65,z));
 co.lerp(new T.Color(0x817968),trail*.72);
 const ledges=smooth(73,85,z)*smooth(5,15,y)*(1-smooth(.36,.87,slope));
 const damp=smooth(.38,.72,noise2(x*.10+61,z*.075+13));
 co.lerp(new T.Color(0x59664c),ledges*damp*.46);
}
 // V40 natural geological facies, sourced from topographic slope and the same
 // oblique bedding coordinate as relief. Not uniform darkening of the massif.
 // Vegetation and soil accumulate on sheltered shoulders and cleavage benches;
 // steep faces preserve exposed pale grey-brown mineral and darker damp joints.
 if(s<=3&&z>75&&y>4){
  const hi=smooth(75,87,z)*smooth(4,11,y), steep=smooth(.36,1.12,slope);
  const ang=s===1?(B?-.38:.51):s===2?(B?-.54:.21):(B?-.25:.53);
  const U=x*Math.cos(ang)+z*Math.sin(ang),V=-x*Math.sin(ang)+z*Math.cos(ang);
  const regional=noise2(U*.045+21,V*.058+37),localBeds=noise2(U*.11+9,V*.098+45);
  const plane=(.48*y+.78*V+2.7*(regional-.5)+1.1*Math.sin(U*.075)+.65*Math.sin(V*.11))/(7.0+3.1*regional);
  const frac=plane-Math.floor(plane), band=smooth(.10,.26,frac)*(1-smooth(.48,.76,frac));
  const seam=1-smooth(.047,.20,Math.abs(frac-.78));
  const mineralVar=smooth(.18,.78,noise2(U*.068+21,V*.082+37));
  const patches=noise2(x*.10+32,z*.085+17)*.65+noise2(x*.25+19,z*.22+71)*.35;
  const earthPocket=(1-smooth(.44,.91,slope))*smooth(.25,.66,patches);
  const growth=earthPocket*(s===2&&!B?.90:s===3?.80:.74)*(1-smooth(h*.74,h*.92,y));
  const base=new T.Color(s===2&&B?0x8d8b7e:s===3?0x69726a:0x77786d);
  const light=new T.Color(s===2&&B?0xb1ae9b:s===3?0x9b9080:0xa39a81);
  const dark=new T.Color(s===2&&B?0x64685d:s===3?0x45534c:0x505952);
  const soil=new T.Color(s===2&&!B?0x727653:0x776a4f), grass=new T.Color(s===2&&!B?0x87945c:s===3?0x718253:0x77834e);
  const exposed=smooth(.38,.75,regional*.58+localBeds*.42);
  base.lerp(light,(.15+.28*mineralVar+.23*band*exposed)*(.70+.30*steep)).lerp(dark,seam*exposed*(.13+.19*steep));
  base.lerp(soil,earthPocket*.62).lerp(grass,growth*.91);
  co.lerp(base,hi*(s===1?.88:s===2?.78:.77));
 }
 // Coastal colluvium at S1 slope foot and S2 natural old heath.
 // No more olive uniform strip between terrain and work platforms.
 if(s<=2&&z>64&&y<16){
  const ge=smooth(64,77,z)*(1-smooth(.35,.9,slope))*(1-smooth(9,16,y));
  const cover=noise2(x*.095+72,z*.12+18)*.66+noise2(x*.32+51,z*.27+9)*.34,
   grit=1-smooth(.27,.65,cover),damp=smooth(.47,.84,noise2(x*.18+41,z*.09+72));
  const soil=new T.Color(0x8a8573).lerp(new T.Color(0x687674),damp*.40),
   turf=new T.Color(0x82985c).lerp(new T.Color(0x5e754d),damp*.48);
  soil.lerp(new T.Color(0x9b9b90),grit*.55);
  co.lerp(soil,ge*(.55+.32*grit)).lerp(turf,ge*smooth(.40,.73,cover)*.58);
 }
 // V41 landscape albedo: natural turf on sheltered lower terraces and
 // actual exposed coherent grey-brown mineral on steep fractures. The
 // lower developed ground is preserved, except for natural non-built hill.
 if(s===1&&z>71&&y>3){
  const H=smooth(70,86,z)*smooth(3,11,y),grade=smooth(.34,1.16,slope);
  const greenField=noise2(x*.062+38,z*.076+13)*.75+noise2(x*.22+19,z*.18+7)*.25;
  const soil=(1-grade)*smooth(.25,.65,greenField)*(1-smooth(h*.75,h*.93,y));
  const flow=1-smooth(.8,4.2,Math.abs(x-(B?4:-10)-.22*(z-97)-4.3*Math.sin(z*.067+Number(B))));
  const mineral=new T.Color(0x8d8b7b),weather=new T.Color(0x6f7769),crest=new T.Color(0x9c9988),grass=new T.Color(0x7e925d),peat=new T.Color(0x82745b);
  mineral.lerp(weather,smooth(.38,.78,noise2(x*.12+7,z*.083+32))*.55).lerp(crest,smooth(.44,.81,noise2(x*.042+72,z*.047+9))*.48);
  mineral.lerp(peat,soil*.50).lerp(grass,soil*.92).lerp(new T.Color(0x595c51),flow*grade*.28);
  co.lerp(mineral,H*.92);
  const source=window.EP07V41CoastalMaterial;
  if(source?.sampleRGB){
   const X=x+(noise2(x*.073+s,z*.065)-.5)*6,Z=z+(noise2(x*.071+21,z*.081)-.5)*5;
   const domains=[[B?-26:-27,102,32,31,0,B?.30:-.20],[B?11:-3,105,31,43,1,B?-.18:.28],[B?30:23,100,28,32,2,B?.37:-.35]];
   let sum=0,cc=new T.Color(0,0,0);
   for(const [cx,cz,ww,dd,k,ang] of domains){
    const dx=X-cx,dz=Z-cz,u=.5+(dx*Math.cos(ang)-dz*Math.sin(ang))/ww,v=.5+(dx*Math.sin(ang)+dz*Math.cos(ang))/dd;
    if(u<=0||u>=1||v<=0||v>=1)continue;
    const edge=smooth(.06,.24,Math.min(u,1-u))*smooth(.08,.27,Math.min(v,1-v));
    const c=source.sampleRGB(k,u,v),l=.2126*c[0]+.7152*c[1]+.0722*c[2];
    // Match the captured cliff's actual local mineral variations to the
    // project's lighting while removing extreme baked shadow at crop edges.
    const tone=cl(Math.pow(Math.max(.018,l)/.085,.87),.48,1.72);
    cc.r+=edge*tone*.245;cc.g+=edge*tone*.253;cc.b+=edge*tone*.217;sum+=edge;
   }
   if(sum>.0001){cc.multiplyScalar(1/sum);const rockReveal=grade*(.70+.30*noise2(X*.12+18,Z*.10+21));co.lerp(cc,H*rockReveal*smooth(.12,.58,sum)*.75);}
  }
 }
 co.multiplyScalar(.90+.20*nn+.08*(n-.5));colors.push(co.r,co.g,co.b);if(j<rings&&i<seg){let k=j*(seg+1)+i,k2=k+seg+1;idx.push(k,k+1,k2,k+1,k2+1,k2);}}
// Weathered coastal bedrock skirt: 3/4 receive an actual continuous
// stepped eroded shore, aligned to original top vertices and seabed.
// No newly extruded promontory beyond the old silhouette / navigation.
let low;
if(s>=1&&s<=6){
 let previous=rings*(seg+1),dry=new T.Color(s===3?0x656b63:0x676a65),wet=new T.Color(0x343e3d),littoral=new T.Color(0x4b5148),sea=B?-2.45:-1.25,baseDepth=B?-3.2:-2.8;
 for(let j=1;j<=6;j++){
  let start=pos.length/3,t=j/6;
  for(let i=0;i<=seg;i++){let a=i/seg*Math.PI*2,R0=shore(a),topIndex=(rings*(seg+1)+i)*3,topY=pos[topIndex+1],x0=Math.cos(a)*w*R0,z0=cy+Math.sin(a)*d*R0;
   let fissure=noise2(x0*.24+13,z0*.23+31),joint=noise2(x0*.71,z0*.69);
   // Narrow inward clefts and ledges produce real non-coplanar faces.
   let f=1-.014*t-(j===2?.004:j===3?.009:j===4?.004:.002)*(.30+.70*fissure);
   let y=mix(topY,baseDepth,t)+Math.sin(Math.PI*t)*(.19*(joint-.5)+.14*Math.sin(a*47+j*1.65));
   if(s===3&&B&&j<6){
    const az=a/(2*Math.PI)*37+.24*Math.sin(a*3.0)+.13*Math.sin(a*12.0);
    const frac=az-Math.floor(az),fiss=1-smooth(.065,.22,Math.min(frac,1-frac));
    const strata=[.004,.024,.009,.037,.018][j-1];
    f=1-strata*(.76+.45*fissure)-fiss*(.006+.004*Math.sin(j*.82));
    y+=Math.sin(Math.PI*t)*(.14*Math.sin(a*7+j*.72)+.10*Math.sin(a*19-j*.24));
   }
   if((s===5||s===6)&&j<6){
    const az=a/(2*Math.PI)*(s===5?43:39)+.23*Math.sin(a*4)+.10*Math.sin(a*17);
    const ph=az-Math.floor(az),split=1-smooth(.06,.19,Math.min(ph,1-ph));
    const layer=[.006,.018,.009,.035,.016][j-1];
    f=1-layer*(.65+.62*fissure)-split*(.005+.006*Math.sin(j*.81));
    y+=Math.sin(Math.PI*t)*(.15*Math.sin(a*9+j*.62)+.10*Math.sin(a*21-j*.36));
   }
   if(s<=2&&j<6){
    const az=a/(2*Math.PI)*(s===1?47:41)+.22*Math.sin(a*4)+.12*Math.sin(a*14);
    const ph=az-Math.floor(az),jointCut=1-smooth(.06,.20,Math.min(ph,1-ph)),layer=[.004,.020,.008,.030,.017][j-1];
    f=1-layer*(.72+.50*fissure)-jointCut*(.005+.004*Math.sin(j*.82));
    y+=Math.sin(Math.PI*t)*(.15*Math.sin(a*11+j*.58)+.11*Math.sin(a*21-j*.25));
   }
   if(j===6){f=.985;y=baseDepth;}
   let x=x0*f,z=cy+(z0-cy)*f;pos.push(x,y,z);basePos.push(x,y,z);uv.push(x*.19,z*.19);
   let tide=1-smooth(sea-.22,sea+.25,y),algae=(1-smooth(.05,.34,Math.abs(y-sea)))*smooth(.36,.86,fissure),strata=(j===3||j===5?.82:.99);
   co.copy(dry).lerp(wet,tide*.69).lerp(littoral,algae*.47).multiplyScalar((.83+.27*joint)*strata);
   if(s===3&&B){
    const az=a/(2*Math.PI)*37+.24*Math.sin(a*3.0)+.13*Math.sin(a*12.0);
    const fr=az-Math.floor(az),fiss=1-smooth(.065,.22,Math.min(fr,1-fr));
    co.lerp(new T.Color(0x404b46),.65).lerp(new T.Color(0x283533),.35*tide+.22*fiss);
    co.lerp(new T.Color(0x68705c),algae*.32);
   }
   if(s===5||s===6){
    const az=a/(2*Math.PI)*(s===5?43:39)+.23*Math.sin(a*4)+.10*Math.sin(a*17);
    const ph=az-Math.floor(az),split=1-smooth(.06,.19,Math.min(ph,1-ph));
    co.lerp(new T.Color(s===5?0x46544e:0x4e5b53),.66).lerp(new T.Color(0x263733),.40*tide+.23*split);
    co.lerp(new T.Color(0x697361),algae*.32);
   }
   if(s<=2){
    const az=a/(2*Math.PI)*(s===1?47:41)+.22*Math.sin(a*4)+.12*Math.sin(a*14),ph=az-Math.floor(az),jointCut=1-smooth(.06,.20,Math.min(ph,1-ph));
    co.lerp(new T.Color(s===1?0x415048:0x566157),.68);
    co.lerp(new T.Color(0x273b36),.42*tide+.22*jointCut).lerp(new T.Color(0x66735b),algae*.36);
   }
   colors.push(co.r,co.g,co.b);
   if(i<seg){let k=previous+i,p=start+i;idx.push(k,k+1,p,p,k+1,p+1);}
  }previous=start;low=start;
 }
}else{
 low=pos.length/3;for(let i=0;i<=seg;i++){let a=i/seg*Math.PI*2,r=shore(a),x=Math.cos(a)*w*r*.985,z=cy+Math.sin(a)*d*r*.985;pos.push(x,B?-3.2:-2.8,z);basePos.push(x,B?-3.2:-2.8,z);uv.push(x*.19,z*.19);colors.push(.21,.23,.23);if(i<seg){let j=rings*(seg+1)+i;idx.push(j,j+1,low+i,low+i,j+1,low+i+1);}}
}
let bot=pos.length/3;pos.push(0,B?-3.2:-2.8,cy);basePos.push(0,B?-3.2:-2.8,cy);uv.push(0,cy*.19);colors.push(.18,.20,.20);for(let i=0;i<seg;i++)idx.push(bot,low+i,low+i+1);
// V41 adaptive actual cliff triangulation: densify only upland exposed
// bedrock, retaining bit-identical surveyed low terrain and coastline. Shared
// split edges have one true midpoint so no T-junction or floating patch.
// The original polar strip remains the broad locator for all exact support
// lookups; refined child triangles are used for final vegetation placement.
const v41Refined=new Map();let v41RefinementReport=null;
if(s===1&&window.EP07V41CoastalMaterial){
 const topTriangles=seg*rings*2,oldIndices=idx.slice(),edges=new Map(),newIdx=[],rockEdges=new Set();
 // Only exposed steep faces get extra geometry. Broad soil benches/rounded
 // backslope remain light, even when their altitude happens to exceed 6m.
 const edgeKey=(a,b)=>a<b?a+','+b:b+','+a;
 for(let t=0;t<topTriangles;t++){
  const a=oldIndices[t*3],b=oldIndices[t*3+1],c=oldIndices[t*3+2],i=a*3,j=b*3,k=c*3;
  const X=(pos[i]+pos[j]+pos[k])/3,Y=(pos[i+1]+pos[j+1]+pos[k+1])/3,Z=(pos[i+2]+pos[j+2]+pos[k+2])/3;
  if(Z<82||Y<8.4||Math.abs(X)>43)continue;
  const ax=pos[j]-pos[i],ay=pos[j+1]-pos[i+1],az=pos[j+2]-pos[i+2],bx=pos[k]-pos[i],by=pos[k+1]-pos[i+1],bz=pos[k+2]-pos[i+2],
    nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,N=Math.hypot(nx,ny,nz);
  if(N<1e-8||Math.abs(ny)/N>.86)continue;
  rockEdges.add(edgeKey(a,b));rockEdges.add(edgeKey(b,c));rockEdges.add(edgeKey(c,a));
 }
 const qualifies=(a,b)=>rockEdges.has(edgeKey(a,b));
 const addVertex=(ids,accurate)=>{
  const x=ids.reduce((a,k)=>a+pos[k*3],0)/ids.length,z=ids.reduce((a,k)=>a+pos[k*3+2],0)/ids.length,
    interpolated=ids.reduce((a,k)=>a+pos[k*3+1],0)/ids.length;
  // Use the actual same source field, not an unrelated noise displacement.
  const y=mix(interpolated,height(x,z),accurate),i=pos.length/3;
  pos.push(x,y,z);basePos.push(x,interpolated,z);uv.push(x*.19,z*.19);
  for(let q=0;q<3;q++)colors.push(ids.reduce((sum,k)=>sum+colors[k*3+q],0)/ids.length);
  return i;
 };
 const midpoint=(a,b)=>{if(!qualifies(a,b))return -1;const key=a<b?a+','+b:b+','+a;if(edges.has(key))return edges.get(key);const mid=addVertex([a,b],.93);edges.set(key,mid);return mid;};
 for(let t=0;t<topTriangles;t++){
  const j=t*3,a=oldIndices[j],b=oldIndices[j+1],c=oldIndices[j+2],ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
  if(ab<0&&bc<0&&ca<0){newIdx.push(a,b,c);continue;}
  const poly=[a,...(ab>=0?[ab]:[]),b,...(bc>=0?[bc]:[]),c,...(ca>=0?[ca]:[])];
  const center=addVertex([a,b,c],.96),children=[];
  for(let i=0;i<poly.length;i++){const tri=[poly[i],poly[(i+1)%poly.length],center];children.push(tri);newIdx.push(...tri);}
  v41Refined.set(t,children);
 }
 for(let j=topTriangles*3;j<oldIndices.length;j++)newIdx.push(oldIndices[j]);
 idx.length=0;for(let k=0;k<newIdx.length;k+=8192)idx.push(...newIdx.slice(k,k+8192));
 v41RefinementReport={baseTriangles:oldIndices.length/3,refinedTriangles:newIdx.length/3,refinedParents:v41Refined.size,sharedEdgeVertices:edges.size,minimumLocalZ:80};
}

 return {seg,rings,pos,basePos,colors,uv,idx,v41Refined,v41RefinementReport};
}
// Several wood finishes share a grain field. Pigment and physical UV scale remain separate.
function paint(role,data){
  const roof=role==='roof',flat=role==='flat'||roof,horizontal=role==='horizontal',vertical=role==='vertical';
  for(let j=0;j<512;j++)for(let i=0;i<512;i++){
   let u=i/512,v=j/512,U=horizontal||flat?v:u,V=horizontal||flat?u:v,n=noise2(u*12+11,v*8+27),small=noise2(u*80,v*241);
   let boardN=roof?5:flat?8:horizontal?9:8,b=U*boardN,bn=Math.floor(b),q=b-bn,boardColor=noise2(bn*3.1+7,21),grain=noise2(q*13+.15*noise2(q*4,V*3),V*3.3+bn*7);
   let edge=Math.min(q,1-q),seam=1-smooth(.008,.036,edge),lip=(1-smooth(.025,.07,edge))*(1-seam);
   let endJoint=0;if(flat||horizontal){let L=V*(roof?4:1.35)+((bn%2)*.5);endJoint=(1-smooth(.003,.014,Math.abs(L-Math.round(L))))*(.75+.25*n);}
   let weather=smooth(.52,.85,noise2(u*7+40,v*6+19)),rust=smooth(.67,.91,noise2(u*18+8,v*15+2));
   let a0=.84+.13*boardColor+.08*grain+.07*(n-.5)+.035*(small-.5)-.29*seam-.24*endJoint+.055*lip;
   if(roof)a0=.78+.18*boardColor+.09*noise2(u*21,v*31)-.25*seam-.26*endJoint+.08*lip;
   if(!flat&&!horizontal&&!vertical)a0=.87+.10*grain+.035*small-.13*seam;
   // Salt-eroded latewood and dark grain are elongated along the board.
   const fibres=noise2(q*55+noise2(V*3,bn)*.7,V*5.5+bn*9),split=smooth(.72,.93,noise2(q*21+bn*3,V*1.8)),stain=smooth(.50,.84,noise2(q*3+bn*6,V*3.2));
   a0=cl(a0+.12*(fibres-.5)-.13*split-.10*stain+.035*weather,.37,1.04);
   let k=(j*512+i)*4;
   data[k]=cl(255*(a0+.022*rust),0,255);data[k+1]=cl(255*a0,0,255);data[k+2]=cl(255*(a0-.018*rust),0,255);data[k+3]=255;
  }
  return data;
}
return {paint,cfg,w,d,cy,h,kind,village1,village2,whiteFloor,s2RearLaneZ,s2RearLaneY,s2RearLaneW,s2Gaps,wave,peak,ridge,smooth,macroBed,foldedMassField,foldedDomain,foldedErosion,faultRidge,shore,height,noise2,compute};
};
window.buildIsland=function(ctx,stationId,face){
 const it=window.EP07IslandSteps48(ctx,stationId,face);let n;do{n=it.next()}while(!n.done);return n.value;
};
window.EP07IslandSteps48=function*(ctx,stationId,face){
const T=ctx.THREE||window.THREE,s=Number(stationId),B=face==='B',f=B?'B':'A',g=new T.Group();g.name='island'+s+f;if(!T||s<1||s>6)throw Error('Invalid island');
let seed=(s*13371+(B?72183:24859))>>>0;const R=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},rr=(a,b)=>a+(b-a)*R(),cl=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
const field48=window.EP07Terrain48(T,s,B);
const {cfg,w,d,cy,h,kind,village1,village2,whiteFloor,s2RearLaneZ,s2RearLaneY,s2RearLaneW,s2Gaps,wave,peak,ridge,smooth,macroBed,foldedMassField,foldedDomain,foldedErosion,faultRidge,shore,height,noise2}=field48;
const cache=ctx.__islandMats||(ctx.__islandMats={});
// Structural shoreline entities are recorded at placement time so black
// rubber fenders and their iron bollards retain a source/role contract after
// batching. Rendering may merge the instance geometry, but the measured
// semantic row remains available to nav and QA.
const shoreEntities=[];
// V45: local captured diffuse and linear displacement/roughness. Only two
// CC0 surfaces requested when station 2 is built; no global prefetch or
// runtime external service. Texture identities remain stable after loading,
// so a cached low-power material cannot continue drawing the empty map.
function capturedV45(kind){if(ctx.renderer?.isSoftware38)return null;
 if(!globalThis.document||typeof Image==='undefined')return null;
 const key='v45Captured:'+kind;if(cache[key])return cache[key];
 let state={kind,ready:{value:0},reliefReady:{value:0},loaded:[],errors:[]};
 const source=kind==='lime'?'white_plaster_rough_01':'cobblestone_pavement';
 for(const [channel,pixel,colorSpace,ready] of [
 ['color',[255,255,255,255],T.SRGBColorSpace,state.ready],
 ['relief',[128,230,128,255],T.NoColorSpace,state.reliefReady]]){
  // Immutable WebGL2 storage must be allocated at the final photo size.
  // The 512px canvas remains the source both before and after decoding.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const cx=canvas.getContext('2d');cx.fillStyle='rgb('+pixel.slice(0,3).join(',')+')';cx.fillRect(0,0,512,512);
  const t=new T.CanvasTexture(canvas);t.name='EP07 V45 captured '+kind+' '+channel;t.colorSpace=colorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;state[channel]=t;
  const img=new Image();img.onload=()=>{if(img.naturalWidth!==512||img.naturalHeight!==512){state.errors.push(channel);console.warn('EP07 captured texture unexpected size '+kind+' '+channel);return;}cx.drawImage(img,0,0,512,512);t.needsUpdate=true;ready.value=1;state.loaded.push(channel);};
  img.onerror=()=>{state.errors.push(channel);console.warn('EP07 local captured '+kind+' '+channel+' fallback');};
  img.src='textures/v45/'+source+'_'+channel+'.webp';
 }
 cache[key]=state;const stats=window.EP07V45CoastPhotos||(window.EP07V45CoastPhotos={});stats[kind]=state;return state;
}
// V46 captured S1 coastal material: fixed-size source textures, no external
// fetch or redistribution of Megascans source assets. The two CC0 captures
// are physically sampled at 20 m and 2 m; their own AO/roughness/displacement
// channels control crevice response rather than decoratively painted shadows.
function capturedV46(){if(ctx.renderer?.isSoftware38)return null;
 if(!globalThis.document||typeof Image==='undefined')return null;
 const key='v46S1Captured';if(cache[key])return cache[key];
 const state={loaded:[],errors:[],ready:{value:0},reliefReady:{value:0}};const reliefJobs=[];
 state.loadRelief=()=>{while(reliefJobs.length)reliefJobs.shift()()};
 for(const kind of ['aerial_shore','wave_cut_slate'])for(const channel of ['color','relief']){
  const id=kind+'_'+channel,linear=channel==='relief';
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const cx=canvas.getContext('2d');cx.fillStyle=linear?'rgb(128,230,255)':'rgb(144,135,117)';cx.fillRect(0,0,512,512);
  const t=new T.CanvasTexture(canvas);t.name='EP07 S1 photo '+id;t.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;state[id]=t;
  const img=new Image();
  img.onload=()=>{if(img.naturalWidth!==512||img.naturalHeight!==512){state.errors.push(id);return;}cx.globalCompositeOperation='copy';cx.drawImage(img,0,0);t.needsUpdate=true;state.loaded.push(id);
   state.ready.value=Number(state.loaded.includes('aerial_shore_color')&&state.loaded.includes('wave_cut_slate_color'));
   state.reliefReady.value=Number(state.loaded.includes('aerial_shore_relief')&&state.loaded.includes('wave_cut_slate_relief'));
  };
  img.onerror=()=>{state.errors.push(id);console.warn('EP07 S1 photo fallback: '+id);};
  const decode=()=>{img.src='textures/v46/'+id+'.webp';};if(linear)reliefJobs.push(decode);else decode();
 }
 // Same photo cache used by both physical faces. Shape alone supplies their
 // difference; the material does not switch identity when the camera flips.
 state.apply=(sh,p,n,native)=>{
  // In Lambert, map_fragment precedes color_fragment. Inserting the
  // captured albedo before color_fragment would multiply the lithology
  // vertex colour a SECOND time, making the lightweight cliff mud-dark.
  // Native already runs after color_fragment, and remains byte-identical.
  const src=native?'roughnessFactor=mix(roughnessFactor,clamp(.69+.26*mix(v41Far.a,v41Near.a,v41Detail),.70,.96),v41Rock*.82);':'#include <color_fragment>';
  if(!sh.fragmentShader.includes(src))throw Error('EP07 V46 S1 shader hook changed');
  sh.uniforms.s1Aerial46={value:state.aerial_shore_color};sh.uniforms.s1Slate46={value:state.wave_cut_slate_color};sh.uniforms.s1Ready46=state.ready;
  if(native){state.loadRelief();sh.uniforms.s1AerialDetail46={value:state.aerial_shore_relief};sh.uniforms.s1SlateDetail46={value:state.wave_cut_slate_relief};sh.uniforms.s1ReliefReady46=state.reliefReady;}
  const hdr=`
  uniform sampler2D s1Aerial46,s1Slate46;uniform float s1Ready46;
  ${native?'uniform sampler2D s1AerialDetail46,s1SlateDetail46;uniform float s1ReliefReady46;':''}
  vec4 s1Tri46(sampler2D samp,vec3 p,vec3 w,float scale){
    return texture2D(samp,p.zy*scale+vec2(.137,.291))*w.x+texture2D(samp,p.xz*scale+vec2(.331,.177))*w.y+texture2D(samp,p.xy*scale+vec2(.719,.092))*w.z;
  }
  `;
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+hdr).replace(src,src+`
  vec3 s1P46=${p},s1N46=normalize(${n});
  vec3 s1W46=pow(abs(s1N46),vec3(4.));s1W46/=max(dot(s1W46,vec3(1.)),.0001);
  float s1Steep46=1.-smoothstep(.47,.83,abs(s1N46.y));
  float s1Domain46=max(smoothstep(36.,78.,s1P46.z),smoothstep(27.,42.,abs(s1P46.x))*smoothstep(22.,40.,s1P46.z));
  float s1Low46=smoothstep(-.55,.35,s1P46.y);
  float s1Weight46=max(.41*s1Low46,s1Domain46)*s1Ready46;
  vec4 s1A46=s1Tri46(s1Aerial46,s1P46,s1W46,.05),s1S46=s1Tri46(s1Slate46,s1P46,s1W46,.5);
  float s1L46=dot(s1A46.rgb,vec3(.2126,.7152,.0722));
  float s1SL46=dot(s1S46.rgb,vec3(.2126,.7152,.0722));
  // Captures are dark wet rocks under their original source conditions.
  // Author local lithologies and transfer captured reflectance variation;
  // do not make the entire headland brown-black because its source differs.
  float s1Coarse46=clamp(pow(max(.012,s1L46)/.0554,${native?'.75':'.60'}),${native?'.53,1.75':'.67,1.55'});
  float s1Fine46=clamp(pow(max(.012,s1SL46)/.052,.65),.68,1.47);
  float s1Oxide46=smoothstep(1.20,1.86,s1A46.r/max(.014,s1A46.g));
  vec3 s1Stone46=mix(${native?'vec3(.20,.226,.218),vec3(.29,.253,.204),s1Oxide46':'vec3(.245,.270,.260),vec3(.310,.275,.225),s1Oxide46*.61'});
  s1Stone46*=s1Coarse46*mix(1.,s1Fine46,.76);
  float s1Base46=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
  float s1Soil46=smoothstep(.53,.92,abs(s1N46.y))*smoothstep(.52,1.27,s1Coarse46);
  float s1Green46=clamp((diffuseColor.g-diffuseColor.r)*8.+.38,0.,1.);
  float s1Cover46=${native?'clamp(s1Soil46*(.42+.52*s1Green46),0.,.84)*(1.-s1Steep46*.65)':'clamp(s1Soil46*(.37+.49*s1Green46),0.,.77)*(1.-s1Steep46*.70)*mix(1.,.72,smoothstep(89.,99.,s1P46.z)*smoothstep(12.,19.,s1P46.y))'};
  vec3 s1Grass46=mix(${native?'vec3(.205,.199,.15),vec3(.119,.173,.089)':'vec3(.238,.231,.178),vec3(.149,.199,.103)'},s1Green46)*s1Coarse46*mix(1.,s1Fine46,.48);
  vec3 s1Photo46=mix(s1Stone46,s1Grass46,s1Cover46);
  s1Photo46*=mix(.79,1.,mix(s1A46.a,s1S46.a,s1Steep46));
  s1Photo46*=clamp(${native?'.81+.52*s1Base46/.2,.83,1.28':'.94+.31*s1Base46/.2,.94,1.22'});
  s1Photo46*=mix(.82,1.,smoothstep(.0,2.0,s1P46.y));
  vec3 s1LowPhoto46=diffuseColor.rgb*mix(.68,1.37,clamp(${native?'(s1Coarse46-.53)/1.22':'(s1Coarse46-.67)/.88'},0.,1.))*mix(1.,s1Fine46,.69);
  s1Photo46=mix(s1LowPhoto46,s1Photo46,s1Domain46);
  diffuseColor.rgb=mix(diffuseColor.rgb,s1Photo46,.92*s1Weight46);
  ${native?`vec3 s1AD46=s1Tri46(s1AerialDetail46,s1P46,s1W46,.05).rgb,s1SD46=s1Tri46(s1SlateDetail46,s1P46,s1W46,.5).rgb;
  vec3 s1D46=mix(s1AD46,s1SD46,s1Steep46);
  float s1H46=s1Weight46*s1ReliefReady46*mix(.11,.035,s1Steep46)*(s1D46.r-.5);
  roughnessFactor=mix(roughnessFactor,clamp(s1D46.g,.63,.96),s1Weight46*s1ReliefReady46*.88);`:''}
  `);
  if(native)sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 s1Q046=dFdx(-vViewPosition),s1Q146=dFdy(-vViewPosition),s1R146=cross(s1Q146,normal),s1R246=cross(normal,s1Q046);
    float s1Den46=dot(s1Q046,s1R146);
    normal=normalize(max(abs(s1Den46),1.e-8)*normal-sign(s1Den46)*(dFdx(s1H46)*s1R146+dFdy(s1H46)*s1R246));`);
 };
 cache[key]=state;window.EP07S1SurfaceV46=state;return state;
}
// Shader field from the actual surveyed cottage outlines. A modest static
// near-contact occlusion term only attenuates the area immediately next to
// fixed walls. It is not a fake cast shadow nor attached to a moving object.
function cottageContactGL45(){
 return 'float nearWall=999.;'+village2.map(([x,z,w,d])=>'nearWall=min(nearWall,length(max(abs(gp-vec2('+x.toFixed(4)+','+z.toFixed(4)+'))-vec2('+(w*.5).toFixed(4)+','+(d*.5).toFixed(4)+'),vec2(0.))));').join('')+'float contact45=(1.-smoothstep(.07,1.10,nearWall));';
}

function tex(kind){if(ctx.renderer?.isSoftware38)return null;if(!globalThis.document)return null;const c=document.createElement('canvas'),N=kind==='rock'?256:128;c.width=c.height=N;const x=c.getContext('2d');if(!x)return null;let im=x.createImageData(N,N),a=im.data,n=2194;const r=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};for(let j=0;j<N;j++)for(let i=0;i<N;i++){let k=(i+j*N)*4,v=205+r()*27+17*Math.sin(i*.12+j*.21)*Math.sin(j*.063);if(kind==='rock'){let p=noise2(i*.057,j*.057),q=noise2(i*.155,j*.195),s=noise2(i*.45,j*.49);v=178+p*55+(q-.5)*48+(s-.5)*33+r()*13;let fault=Math.abs(noise2(i*.078+j*.023,j*.135)-.48);if(fault<.038)v-=20*(1-fault/.038);}if(kind==='wood'){v+=11*Math.sin(i*2.1)+8*Math.sin(i*.71);if(i%21<2)v-=38;}if(kind==='stone'){let row=Math.floor(j/22);if(j%22<2||((i+(row%2)*15)%31)<2)v-=32;else v+=Math.sin(row*11.9+Math.floor(i/31)*4.7)*10;}if(kind==='metal'){if((Math.floor(i/7)*31+Math.floor(j/9)*17)%29===1)v-=24;v+=5*Math.sin(i*.8);}if(kind==='roof'&&j%17<2)v-=35;a[k]=a[k+1]=a[k+2]=cl(v,0,255);a[k+3]=255;}x.putImageData(im,0,0);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function M(n,col,type,rough=.9,metal=0){if(cache[n])return cache[n];let map=type?(cache['tex:'+type]||(cache['tex:'+type]=tex(type))):null;let p={color:col,roughness:rough,metalness:metal};if(map)p.map=map;return cache[n]=new T.MeshStandardMaterial(p);}
const m={stone:M('stone',0x778785,'stone'),rock:M('rock',0x4b5351),basalt:M('basalt',0x384544),lighter:M('lighter',0x747d73),wet:M('wet',0x687b7c,'stone',.55,.04),concrete:M('concrete',0x8e9691,'stone'),wood:M('wood',0x9a8d76,'wood'),darkwood:M('darkwood',0x6b6a59,'wood'),lightwood:M('lightwood',0xb3a286,'wood'),plaster:M('plaster',0xc6cec2,'stone'),roof:M('roof',0x536366,'roof'),rustRoof:M('rustRoof',0x875f50,'roof'),iron:M('iron',0x819a9b,'metal',.67,.20),steel:M('steel',0xa7b4b6,'metal',.62,.25),rust:M('rust',0x825e4b,'metal',.87,.12),black:M('black',0x1d2c2b),glass:M('glass',0x6d8284,null,.22,.15),frame:M('frame',0x87948b,'wood'),lit:M('lit',0xbca473,null,.57),red:M('red',0xa24f42,'metal',.66,.24),rope:M('rope',0xaba184,'wood'),warm:M('warm',0xe2d2a4),rubber:M('rubber',0x263131)};
let suppressInstances=false,factoryFlow=null,cargoDemo=null,netWashDemo=null,netWashParams=null;
// V11 marine surface pass, restricted to the existing station 4/6 civil
// and steel assets. Per island one small generated *world-metre* wet/salt/
// rust mask, derived from ACTUAL installed column points and shore edges.
// No new geometric decorations, textures of scenery, collider or path.
const portFinishes=new Map(),portFootings=[],portRunoff=[],portMaskUniform={value:null};
function portFinish(kind,hex,name=''){
 const key=kind+':'+hex+':'+name;if(portFinishes.has(key))return portFinishes.get(key);
 const metal=['head','cast'].includes(kind),isWarehouse=kind==='warehouse',isSlab=kind==='slab'||isWarehouse,isStone=kind==='masonry'||kind==='footing'||kind==='saltBlock',isConcrete=isSlab||isStone||kind==='joint',isCoat=kind==='coat'||kind==='wall';
 const mat=new T.MeshStandardMaterial({name:name||'EP07.V11 port '+kind,color:hex,roughness:isConcrete?.82:kind==='head'?.34:isCoat?.64:.78,metalness:metal?.70:isCoat?.035:.015});
 mat.userData={ep07PBR:'portWeatherFinish',ep07Texture:'portWeatherFinish',physicalTile:true,portFinishKind:kind};
 if(s===4&&kind==='slab')window.EP07FastDetailV42?.register(mat,'s4Slab',{mask:portMaskUniform});
 mat.onBeforeCompile=sh=>{
  sh.uniforms.epPFMask=portMaskUniform;
  const v42Aggregate=s===4&&kind==='slab'&&window.EP07V41CoastalMaterial?.map(T);if(v42Aggregate)sh.uniforms.v42Aggregate={value:v42Aggregate};
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
   varying vec3 vPFL;varying vec3 vPFN;varying vec3 vPFPiece;varying vec3 vPFScale;varying float vPFInst;`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 pfP=vec4(position,1.);vec3 pfN=normal;vPFScale=vec3(1.);vPFInst=0.;
   #ifdef USE_INSTANCING
     pfP=instanceMatrix*pfP;pfN=mat3(instanceMatrix)*pfN;
     vPFScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vPFInst=1.;
   #endif
   vPFL=pfP.xyz;vPFN=normalize(pfN);vPFPiece=position;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vPFL;varying vec3 vPFN;varying vec3 vPFPiece;varying vec3 vPFScale;varying float vPFInst;uniform sampler2D epPFMask;
   ${s===4&&kind==='slab'&&window.EP07V41CoastalMaterial?'uniform sampler2D v42Aggregate;':''}
   float pfHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float pfNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pfHash(i),pfHash(i+vec2(1.,0.)),f.x),mix(pfHash(i+vec2(0.,1.)),pfHash(i+vec2(1.,1.)),f.x),f.y);}
  `);
  const colorCode=`
   vec3 pfN=abs(normalize(vPFN));
   vec2 pfUV=pfN.y>pfN.x&&pfN.y>pfN.z?vPFL.xz:pfN.z>pfN.x?vPFL.xy:vPFL.zy;
   vec2 pfMaskUV=clamp(vec2((vPFL.x+72.)/144.,(vPFL.z+2.)/94.),vec2(0.),vec2(1.));
   vec4 pfSample=texture2D(epPFMask,pfMaskUV);
   vec3 pfMask=pfSample.rgb*vPFInst;
   float pfPixel=max(length(dFdx(pfUV)),length(dFdy(pfUV)));
   float pfMicroVis=1.-smoothstep(.015,.075,pfPixel),pfMesoVis=1.-smoothstep(.12,.65,pfPixel);
   float pfBroad=pfNoise(pfUV*.095+vec2(14.2,7.1)),pfMid=pfNoise(pfUV*1.73+11.),pfGrain=mix(.5,pfNoise(pfUV*22.7+2.),pfMicroVis),pfPore=mix(.5,pfNoise(pfUV*54.1+27.),pfMicroVis);
   float pfFlow=mix(.5,pfNoise(vec2(pfUV.x*10.5,pfUV.y*.30)+6.7),pfMesoVis);
   float pfWet=0.,pfOx=0.,pfBare=0.,pfSalt=0.,pfHeight=0.,pfShade=1.,pfR=roughness,pfM=metalness;
   ${isConcrete?`
     ${isWarehouse?`
     // Interior power-floated concrete: no shore splash/rock photo, no
     // artificial thickness or collider. Millimetre saw-cuts with derivative
     // antialiasing, fine aggregate and trowel modulation in physical metres.
     float pfCutX=abs(fract((vPFL.x+.37)/4.65+.5)-.5)*4.65;
     float pfCutZ=abs(fract((vPFL.z-59.14)/3.89+.5)-.5)*3.89;
     float pfCutD=min(pfCutX,pfCutZ),pfAA=max(.002,pfPixel*.65);
     float pfCut=(1.-smoothstep(.002-pfAA,.006+pfAA,pfCutD))*pfMesoVis;
     float pfTrowel=pfNoise(vec2(pfUV.x*1.15,pfUV.y*.28)+9.2);
     float pfPoreMark=smoothstep(.77,.96,pfPore)*pfMicroVis;
     float pfEdgeDust=pow(smoothstep(.53,.93,pfBroad),2.)*.12;
     pfShade=.96+.10*(pfBroad-.5)+.065*(pfMid-.5)+.045*(pfTrowel-.5)+.045*(pfGrain-.5)-.05*pfPoreMark-pfEdgeDust-.18*pfCut;
     pfHeight=.00032*(pfGrain-.5)+.00045*(pfMid-.5)-.00065*pfPoreMark-.0008*pfCut;
     pfR=clamp(.72+.09*(pfMid-.5)+.08*pfEdgeDust+.055*pfPoreMark+.08*pfCut,.64,.85);pfM=0.;
     diffuseColor.rgb*=pfShade;
     `:`
     // Pour variation and aggregate distribution are continuous, not a
     // repeated square paving texture. Actual geometric joint lines remain.
     float pfClose=1.-smoothstep(.10,.75,abs(vPFL.y));
     pfWet=clamp(.16+.71*pfMask.r+.16*pfBroad+.08*pfMid,0.,.90);
     ${isStone?`float line=${(B?-2.45:-1.25).toFixed(2)}+.09*(pfFlow-.5);float toe=1.-smoothstep(line-.12,line+.42,vPFL.y);pfWet=clamp(.14+.62*toe+.22*pfMask.r+.09*pfMid,0.,.92);pfSalt=(1.-smoothstep(.06,.42,abs(vPFL.y-line-.16)))*smoothstep(.27,.72,pfFlow);pfSalt=max(pfSalt,.42*pfMask.b);`:`pfSalt=pfMask.b*(1.-pfWet*.66)*(.37+.63*pfMid);`}
     pfOx=pfMask.g*(.34+.66*pfFlow)*pfClose;
     float pore=smoothstep(.69,.91,pfPore);
     pfShade=(.89+.17*(pfBroad-.5)+.15*(pfMid-.5)+.11*(pfGrain-.5)-.09*pore)*(1.-.38*pfWet);
     pfHeight=.0014*(pfGrain-.5)+.0025*(pfMid-.5)-.0020*pore;
     pfR=clamp(.86-.37*pfWet+.10*pore+.08*pfSalt,.41,.97);pfM=.0;
     vec3 pfb=diffuseColor.rgb*pfShade;
     ${kind==='slab'?`
     // Dry aggregate has a slightly warmer intrinsic mineral tint than
     // adjacent blue-gray structural paint. Wetness suppresses that lift.
     pfb*=mix(vec3(1.),vec3(1.055,1.015,.94),(1.-pfWet)*.65);
     `:''}
     pfb=mix(pfb,vec3(.28,.29,.255),min(.43,pfSalt*.55));pfb=mix(pfb,vec3(.105,.063,.039),pfOx*.52);
     ${s===4&&kind==='slab'&&window.EP07V41CoastalMaterial?`
       // Captured rock aggregate, subordinate to the actual port wet/oxide mask.
       vec4 pf42Rock=texture2D(v42Aggregate,pfUV*2.3+vec2(.23,.63));
       float pf42L=dot(pf42Rock.rgb,vec3(.2126,.7152,.0722));
       float pf42Grain=clamp(.63+.53*pow(max(.015,pf42L)/.085,.70),.55,1.55);
       float pf42Patch=smoothstep(.24,.78,pfBroad),pf42Dry=1.-pfWet;
       vec3 pf42C=mix(vec3(.245,.27,.27),vec3(.34,.30,.23),pf42Patch*.55);
       pf42C*=pf42Grain*(.67+.33*pf42Dry);
       pfb=mix(pfb,pf42C,.40+.23*pfMesoVis);
       pfHeight+=.008*(pf42L-.10)*pfMesoVis;
       pfR=mix(pfR,clamp(.69+.26*pf42Rock.a-.25*pfWet,.46,.96),.40);
     `:''}
     diffuseColor.rgb=pfb;
     `}
   `:`
     // True member edge distance in *physical metres*. Only a box's
     // second closest face-distance can mark an exposed corner edge.
     vec3 pfDist=(vec3(.5)-abs(vPFPiece))*vPFScale;
     float pfEdgeD=max(min(pfDist.x,pfDist.y),min(max(pfDist.x,pfDist.y),pfDist.z));
     float pfIsBox=step(max(max(abs(vPFPiece.x),abs(vPFPiece.y)),abs(vPFPiece.z)),.503);
     float pfEdge=(1.-smoothstep(.002,.015,pfEdgeD))*pfIsBox*pfMicroVis;
     float pfBase=ePFFake;
     `}
  `.replace('float pfBase=ePFFake;',`
     float pfBase=(1.-smoothstep(.28,1.50,vPFL.y))*vPFInst;
     float pfRun=smoothstep(.42,.84,pfFlow)*smoothstep(.24,.77,pfMid);
     float pfChip=smoothstep(.59,.86,pfGrain)*pfMicroVis;
     ${kind==='head'?`
       // Running rail top is bare bright steel, sides carry adherent oxide.
       float top=step(.635,vPFN.y);
       pfOx=clamp((1.-top)*(.48*pfRun+.19*pfBroad)+.12*pfBase,0.,.82);
       pfBare=top*.85+(1.-top)*pfEdge*.28;pfWet=.15+.14*pfBase;
       pfShade=.89+.11*(pfBroad-.5)+.056*(pfGrain-.5);
       pfR=clamp(mix(.67,.30,top)+.14*pfOx-.10*pfWet,.26,.87);pfM=mix(.60,.87,top)*(1.-pfOx*.93);
     `:isCoat?`
       pfOx=clamp(.36*pfBase*(.45+.55*pfFlow)+.39*pfRun+.30*pfEdge*(.32+.68*pfBroad)+.18*pfMask.g,0.,.91);
       pfBare=clamp(pfEdge*(.22+.62*pfChip)*(1.-pfOx)+.11*pfChip*smoothstep(.55,.80,pfMid),0.,.75);
       pfWet=clamp(.24*pfRun+.31*pfBase+.14*pfMask.r,0.,.73);
       pfShade=(.91+.12*(pfBroad-.5)+.10*(pfMid-.5)+.08*(pfGrain-.5))*(1.-.18*pfWet);
       pfR=clamp(.68+.15*pfOx-.27*pfBare-.13*pfWet,.30,.94);pfM=mix(.025,.76,pfBare)*(1.-pfOx*.85);
     `:`
       pfOx=clamp(${kind==='oxide'?'.55':'.22'}+.28*pfBase+.37*pfRun,0.,.92);
       pfBare=pfEdge*.24*(1.-pfOx);pfWet=.18+.23*pfBase;
       pfShade=.92+.17*(pfBroad-.5)+.09*(pfGrain-.5)-.13*pfWet;
       pfR=clamp(.68+.22*pfOx-.21*pfBare-.09*pfWet,.37,.98);pfM=mix(metalness,.68,pfBare)*(1.-pfOx*.88);
     `}
     pfSalt=pfBase*(1.-pfWet*.45)*pfRun*.30;
     pfHeight=.0011*(pfGrain-.5)+.0022*pfOx*(pfMid-.5)-.0010*pfEdge;
     vec3 pfb=diffuseColor.rgb*pfShade;
     ${kind==='coat'?`
     // Gray-blue intact paint has its own intrinsic color. Do not tint
     // rust/salt/chips, which are applied separately below.
     pfb*=mix(vec3(1.),vec3(.92,1.025,1.12),(1.-pfOx)*.67);
     `:''}
     pfb=mix(pfb,vec3(.175,.088,.044)*(.78+.36*pfMid),pfOx*.68);
     // Exposed conductor at existing actual edges reflects more than
     // oxide/paint. pfBare and the corresponding metalness remain bounded.
     pfb=mix(pfb,vec3(.38,.41,.42),pfBare*.72);
     pfb=mix(pfb,vec3(.28,.29,.265),pfSalt*.49);
     diffuseColor.rgb=pfb;
  `);
  const s6Civil=s===6&&isSlab?`
   // Exact inherited surfaces, not new painted paths. The alpha mask is
   // accumulated from actual mobile cart hub contacts and is deliberately
   // suppressed on vertical faces. Slight load-polish, not black skid marks.
   float s6Top=smoothstep(.78,.98,vPFN.y);
   float s6Tyre=pfSample.a*s6Top;
   float s6Bay=pfNoise(pfUV*vec2(.30,.19)+vec2(7.2,12.6));
   // Fine exposed aggregate / windblown stone dust partly erased by traffic.
   // Low-frequency concrete tone and existing fine grain are differentiated.
   float s6Mineral=(.94+.20*(s6Bay-.5)+.06*(pfMid-.5));
   float s6Grain=smoothstep(.55,.86,pfGrain)*pfMicroVis;
   float s6Dry=1.-pfWet;
   diffuseColor.rgb*=mix(vec3(1.),vec3(1.10,1.055,.94),s6Top*s6Dry*.62);
   diffuseColor.rgb*=1.+s6Top*(s6Mineral-1.+.12*s6Grain-.10*s6Tyre);
   pfR=clamp(pfR+s6Top*(.07*s6Grain-.10*s6Tyre+.025*(s6Bay-.5)),.44,.98);
   pfHeight+=s6Top*(.00045*s6Grain-.0003*s6Tyre);
  `:''; 
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',colorCode+s6Civil)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=pfR;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=pfM;')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec3 pfPos=-vViewPosition,pfA=cross(dFdy(pfPos),normal),pfB=cross(normal,dFdx(pfPos));float pfDet=dot(dFdx(pfPos),pfA);
     vec3 pfGrad=sign(pfDet)*(dFdx(pfHeight)*pfA+dFdy(pfHeight)*pfB);
     normal=normalize(max(abs(pfDet),.000001)*normal-pfGrad);`);
 };
 mat.customProgramCacheKey=()=> isStone?('EP07_portWeatherV17_'+kind+':'+String(B?-2.45:-1.25)):('EP07_portWeatherV16_'+kind+(s===6&&isSlab?'_S6RealCivilV17':s===4&&isSlab&&window.EP07V41CoastalMaterial?'_S4CaptureV42':''));
 portFinishes.set(key,mat);return mat;
}
function portPaving(){return portFinish('slab',s===6?0x82837a:s===4?0x94928b:0x7c7e78,'EP07 V11 wet worn working concrete');}
function portMasonry(){return portFinish('masonry',0x65736d,'EP07 V11 marine masonry and slab edge');}
function finishPortMask(){
 if(!portFinishes.size)return;
 const dedup=new Set(),foot=[],tmpP=new T.Vector3(),tmpQ=new T.Quaternion(),tmpS=new T.Vector3(),tmpUp=new T.Vector3();
 const accept=(x,z,r)=>{let k=Math.round(x*4)+':'+Math.round(z*4);if(dedup.has(k))return;dedup.add(k);foot.push([x,z,r]);};
 for(let [x,z,r] of portFootings)accept(x,z,r);
 // Existing instanced steel columns: infer actual low bearing points from
 // their transforms, not by drawing imaginary footprints across the floor.
 for(const b of batches.values())if(['coat','cast'].includes(b.mat.userData?.portFinishKind))for(const m4 of b.matrices){
   m4.decompose(tmpP,tmpQ,tmpS);tmpUp.set(0,1,0).applyQuaternion(tmpQ);
   if(Math.abs(tmpUp.y)<.985||tmpS.y<1.8||Math.max(tmpS.x,tmpS.z)>1.55||tmpP.y-tmpS.y*.5>.95||tmpP.z<18)continue;
   accept(tmpP.x,tmpP.z,Math.max(.42,.35+.55*Math.max(tmpS.x,tmpS.z)));
 }
 const NX=512,NZ=320,data=new Uint8Array(NX*NZ*4),wet=new Float32Array(NX*NZ),ox=new Float32Array(NX*NZ),salt=new Float32Array(NX*NZ),traffic=new Float32Array(NX*NZ);
 const sx=B?-1:1;
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
   const X=-72+144*(i+.5)/NX,Z=-2+94*(j+.5)/NZ,idx=j*NX+i;
   const n=noise2(X*.099+15,Z*.12+7),n1=noise2(X*.37+31,Z*.26+6),front=(1-smooth(20.15,24.4,Z))*smooth(18.8,20.0,Z)*(1-smooth(53,60,Math.abs(X)));
   let pier=0;if(s===6){const xx=Math.abs(X-sx*50),run=smooth(6,7,Z)*(1-smooth(32,34,Z));pier=(1-smooth(.15,1.70,Math.abs(xx-5.15)))*run;const nose=(1-smooth(6.5,9.2,Z))*(1-smooth(4.6,5.25,xx))*smooth(5.9,6.4,Z);pier=Math.max(pier,nose);}
   const edge=Math.max(front,pier),puddle=smooth(.49,.78,n)*smooth(.23,.79,n1);
   wet[idx]=cl(.065+.53*edge*(.52+.48*n1)+.36*puddle,0,.90);
   salt[idx]=cl(edge*(1-wet[idx]*.75)*(.38+.62*n1),0,.88);
 }
 for(const [X,Z,R] of foot){
   let rad=Math.max(1.1,R*2.8),i0=cl(Math.floor((X-rad+72)/144*NX),0,NX-1),i1=cl(Math.ceil((X+rad+72)/144*NX),0,NX-1),j0=cl(Math.floor((Z-rad-1+2)/94*NZ),0,NZ-1),j1=cl(Math.ceil((Z+rad+2)/94*NZ),0,NZ-1);
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
     let x=-72+144*(i+.5)/NX,z=-2+94*(j+.5)/NZ,k=j*NX+i,noise=noise2(x*1.5+2,z*1.5+5);
     let d=Math.hypot(x-X,(z-Z+.18)*.78),rim=(1-smooth(R*.40,rad,d))*(.56+.44*noise);
     wet[k]=cl(Math.max(wet[k],.065+.86*rim),0,.94);ox[k]=Math.max(ox[k],rim*.82);salt[k]=Math.max(salt[k],.18*rim*(1-wet[k]));
   }
 }
 // Receiving canopy downpipes already discharge onto real small splash pads.
 // Short diffuse wet fans follow their actual outfall along local -Z; no
 // new grooves/raised puddles or mystery pipe outlet. The roof covers hall apron.
 if(s===6){
  for(let [X,Z] of portRunoff)for(let j=Math.max(0,Math.floor((Z-1.7+2)/94*NZ));j<Math.min(NZ,Math.ceil((Z+.5+2)/94*NZ));j++)for(let i=Math.max(0,Math.floor((X-.9+72)/144*NX));i<Math.min(NX,Math.ceil((X+.9+72)/144*NX));i++){
   let x=-72+144*(i+.5)/NX,z=-2+94*(j+.5)/NZ,k=j*NX+i,spread=.24+.24*cl(Z-z,0,1.5);
   let q=(1-smooth(.04,spread,Math.abs(x-X)))*smooth(Z-1.60,Z-.65,z)*(1-smooth(Z+.10,Z+.35,z));
   wet[k]=Math.max(wet[k],.08+.67*q*(.70+.30*noise2(x*1.2,z*1.7)));
  }
  // Derive actual tracks from the cart mechanical pose, including turn arcs.
  // The 95mm physical wheel is narrower than a world-mask texel: integrate
  // a soft footprint at .29m texel resolution (not a fictitious bold line).
  const cart=cargoDemo?.mechanical,phase=cargoDemo?.timeline.find(q=>q.name==='cart_to_warehouse');
  if(cart&&phase){const N=Math.ceil(phase.len/.08);for(let j=0;j<=N;j++){
   let {pos,yaw}=cart.poseCart(phase.len*j/N);
   for(let dx of [-.68,.68])for(let dz of [-.58,.58]){
    let X=pos[0]+Math.cos(yaw)*dx+Math.sin(yaw)*dz,Z=pos[1]-Math.sin(yaw)*dx+Math.cos(yaw)*dz;
    for(let iz=Math.max(0,Math.floor((Z-.35+2)/94*NZ));iz<Math.min(NZ,Math.ceil((Z+.35+2)/94*NZ));iz++)for(let ix=Math.max(0,Math.floor((X-.35+72)/144*NX));ix<Math.min(NX,Math.ceil((X+.35+72)/144*NX));ix++){
     const x=-72+144*(ix+.5)/NX,z=-2+94*(iz+.5)/NZ,k=iz*NX+ix,d=Math.hypot(x-X,z-Z);
     let v=(1-smooth(.045,.29,d))*(.60+.25*noise2(x*1.6+4,z*2.4));
     traffic[k]=Math.max(traffic[k],v);
    }
   }
  }}
 }
 for(let k=0;k<NX*NZ;k++){data[4*k]=Math.round(255*wet[k]);data[4*k+1]=Math.round(255*ox[k]);data[4*k+2]=Math.round(255*salt[k]);data[4*k+3]=s===6?Math.round(255*traffic[k]):255;}
 const tex=new T.DataTexture(data,NX,NZ,T.RGBAFormat);tex.colorSpace=T.NoColorSpace;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.needsUpdate=true;portMaskUniform.value=tex;
 g.userData.portWeather={actualFootings:foot.length,maskSize:[NX,NZ],bytes:data.byteLength,station:s,face:f};
}

const batches=new Map(),bx=cache.__box||(cache.__box=new T.BoxGeometry(1,1,1)),cyGeo=cache.__cylinder||(cache.__cylinder=new T.CylinderGeometry(1,1,1,10)),rocks=cache.__rocks||(cache.__rocks=[new T.IcosahedronGeometry(1,0),new T.IcosahedronGeometry(1,1),new T.DodecahedronGeometry(1,0)]);
const v0=new T.Vector3(),v1=new T.Vector3(),quat=new T.Quaternion(),mat4=new T.Matrix4(),scale=new T.Vector3(),up=new T.Vector3(0,1,0);
function inst(geo,mat,x,y,z,a,b,c,rotation,color){
 if(suppressInstances)return;
 // Every terrain prop is positioned once against the final surface by its own placement helper.
 v0.set(x,y,z);scale.set(a,b,c);quat.copy(rotation||new T.Quaternion());mat4.compose(v0,quat,scale);let k=geo.uuid+mat.uuid,t=batches.get(k);if(!t){t={geo,mat,matrices:[],colors:[]};batches.set(k,t);}t.matrices.push(mat4.clone());t.colors.push(color||null);}
function box(x,y,z,a,b,c,mat,ry=0,rx=0,rz=0){inst(bx,mat,x,y,z,a,b,c,new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)));}
function cyl(x,y,z,r,h,mat){inst(cyGeo,mat,x,y,z,r,h,r);}
function rod(a,b,w,mat,d=w,isPipe=false){let va=new T.Vector3(...a),vb=new T.Vector3(...b),dv=vb.clone().sub(va);if(dv.length()<.00001)return;let p=va.add(vb).multiplyScalar(.5),q=new T.Quaternion().setFromUnitVectors(up,dv.clone().normalize());inst(isPipe?cyGeo:bx,mat,p.x,p.y,p.z,w,dv.length(),d,q);}
function beam(a,b,w,mat,d=w){rod(a,b,w,mat,d,false);}function pipe(a,b,r,mat){rod(a,b,r,mat,r,true);}
function mesh(geo,mat,name){const o=new T.Mesh(geo,mat);o.name=name;o.receiveShadow=true;o.castShadow=true;g.add(o);return o;}
// The quay fender is a real mounted assembly.  Keep it out of the passenger
// collision lane while preserving the visual evidence that the black pad is
// attached to the steel quay edge rather than floating beside it.
function dockFenderAssembly(x,z,entity){
 const id=entity?.id||`s${s}${f}.fender.${shoreEntities.length}`;
 const root=new T.Group();root.name='shore.dock.fender_assembly';root.userData={shoreFender:true,navExclude:true,collisionRole:'quay-contact',collisionShape:'box',station:s,face:f,datum:'quay-edge',entityId:id};g.add(root);
 const make=(geo,mat,name,pos,sc)=>{const o=new T.Mesh(geo,mat);o.name=name;o.position.set(...pos);o.scale.set(...sc);o.castShadow=true;o.receiveShadow=true;o.userData={shoreFender:true,navExclude:true,collisionRole:'quay-contact',entityId:id};root.add(o);return o;};
 // Rubber pad spans below the quay cap and remains on the seaward edge.
 const pad=make(bx,m.rubber,'shore.fender.rubber_pad',[x,-.405,z-.035],[.30,.72,.18]);
 // A steel backplate and two clamp shoes make the mounting direction legible.
 make(bx,m.iron,'shore.fender.backplate',[x,-.405,z+.12],[.36,.78,.045]);
 for(const y of [-.705,-.105])make(bx,m.iron,'shore.fender.clamp',[x,y,z+.105],[.39,.055,.16]);
 root.userData.dimensions={pad:[.30,.72,.18],bottomY:-.765,topY:-.045,quayTopY:0,edgeZ:z-.035};
 root.userData.collision={type:'mesh-box',mesh:pad.name,dimensions:[.30,.72,.18],center:[x,-.405,z-.035],active:true};
 if(entity?.fender){entity.fender.center=[x,-.405,z-.035];entity.fender.assemblyId=id;entity.fender.meshName=pad.name;entity.fender.collision={type:'mesh-box',mesh:pad.name,dimensions:[.30,.72,.18],center:[x,-.405,z-.035],active:true};}
 return root;
}
function rock(x,y,z,a,b,c,mat=m.rock){inst(rocks[Math.floor(R()*rocks.length)],mat,x,y,z,a,b,c,new T.Quaternion().setFromEuler(new T.Euler(rr(-.4,.4),rr(0,6.28),rr(-.35,.35))));}
// V2 terrain: independent broad terrain masses and working waterfronts; not a row of miniature conical mountains.
const {seg,rings,pos,basePos,colors,uv,idx,v41Refined,v41RefinementReport}=ctx.takeTerrain48?.(s,face)||field48.compute();
yield;
let tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(pos,3));tg.setAttribute('color',new T.Float32BufferAttribute(colors,3));tg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));tg.setIndex(ArrayBuffer.isView(idx)?new T.BufferAttribute(idx,1):idx);tg.computeVertexNormals();let gt=cache.__groundTex||(cache.__groundTex=tex('rock'));let gKey=s===1?'__heroGroundV3':s===3?'__netCoastV9':s===4?'__factoryCoastV9':'__ground';if(!cache[gKey]){let p={vertexColors:true,roughness:.93,side:T.DoubleSide};if(gt){p.map=gt;p.bumpMap=gt;p.bumpScale=.035;}cache[gKey]=new T.MeshStandardMaterial(p);
 if(gt)cache[gKey].onBeforeCompile=(sh)=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vIslandP;varying vec3 vIslandN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvIslandP=position;vIslandN=normal;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vIslandP;varying vec3 vIslandN;').replace('#include <map_fragment>','\n#ifdef USE_MAP\nvec3 W=pow(abs(normalize(vIslandN)),vec3(4.0));W/=max(.0001,W.x+W.y+W.z);vec4 a=texture2D(map,vIslandP.zy*.23);vec4 b=texture2D(map,vIslandP.xz*.23);vec4 c=texture2D(map,vIslandP.xy*.23);diffuseColor*=a*W.x+b*W.y+c*W.z;'+(s===1?'\n diffuseColor.rgb*=vec3(.68,.92,1.11);':'')+'\n#endif\n');};
}
if(s<=2){
 gKey='__v9NaturalCoast'+s;
 if(!cache[gKey]){
   // Tileable independent albedo / grit / erosion channels; no canvas dependency.
   // Macro variation is world-local and aperiodic at the scale of the village.
   const N=256,dat=new Uint8Array(N*N*4),period=(u,v,a,b,seed)=>{
     let x=u*a,z=v*b,i=Math.floor(x),j=Math.floor(z),U=x-i,V=z-j;U=U*U*(3-2*U);V=V*V*(3-2*V);
     let f=(k,l)=>noise2((k%a+a)%a+seed,(l%b+b)%b+seed*3);
     return mix(mix(f(i,j),f(i+1,j),U),mix(f(i,j+1),f(i+1,j+1),U),V);
   };
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){
     const u=i/N,v=j/N,k=(j*N+i)*4,a=period(u,v,6,7,13),b=period(u,v,23,21,31),c=period(u,v,81,83,59);
     const seam=1-smooth(.025,.085,Math.abs(period(u,v,9,13,87)-.50));
     const rough=cl(.48+.27*(a-.5)+.21*(b-.5)+.16*(c-.5)-.14*seam,.12,.88);
     dat[k]=Math.round(255*rough);dat[k+1]=Math.round(255*cl(.5+.52*(a-.5)+.29*(b-.5),0,1));
     dat[k+2]=Math.round(255*cl(.5+.30*(c-.5)+.27*(b-.5)-.23*seam,0,1));dat[k+3]=255;
   }
   const tx=new T.DataTexture(dat,N,N,T.RGBAFormat);tx.name='EP07 V9 natural coast mineral grain';tx.colorSpace=T.NoColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.generateMipmaps=true;tx.minFilter=T.LinearMipmapLinearFilter;tx.magFilter=T.LinearFilter;tx.anisotropy=4;tx.needsUpdate=true;
   const mat=new T.MeshStandardMaterial({name:'EP07 V9 actual bedrock and weathered earth',map:tx,vertexColors:true,roughness:.96,side:T.DoubleSide});
   mat.userData={ep07NaturalCoast:true,ep07Texture:'naturalCoast',physicalTile:true};
   mat.onBeforeCompile=sh=>{
     sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGroundP;varying vec3 vGroundN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGroundP=position;vGroundN=normal;');
     sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGroundP;varying vec3 vGroundN;').replace('#include <map_fragment>',`#ifdef USE_MAP
       vec3 w=pow(abs(normalize(vGroundN)),vec3(5.));w/=max(dot(w,vec3(1.)),.001);
       vec3 grain=texture2D(map,vGroundP.zy*.72).rgb*w.x+texture2D(map,vGroundP.xz*.72).rgb*w.y+texture2D(map,vGroundP.xy*.72).rgb*w.z;
       float broad=texture2D(map,vGroundP.xz*.065+vec2(.17,.37)).g;
       float detail=clamp(.69+grain.r*.51+(broad-.5)*.53,.52,1.16);
       diffuseColor.rgb*=detail;
       float coastRelief=.035*(grain.b-.5)+.027*(broad-.5);
       float macroRockMask=smoothstep(74.0,87.0,vGroundP.z)*smoothstep(10.0,19.0,vGroundP.y);
       #endif`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       #ifdef USE_MAP
 /* Keep true continuous mesh normals on polar terrain. Geologic folded forms remain in actual geometry; do not mix rasterized triangle face normals into every high bedrock pixel. */
       vec3 cQ0=dFdx(-vViewPosition),cQ1=dFdy(-vViewPosition);
       vec3 cR1=cross(cQ1,normal),cR2=cross(normal,cQ0);
       float cD=dot(cQ0,cR1);normal=normalize(max(abs(cD),1.e-8)*normal-sign(cD)*(dFdx(coastRelief)*cR1+dFdy(coastRelief)*cR2));
       #endif`);
   };mat.customProgramCacheKey=()=> 'ep07v17-continuous-coast-normal';cache[gKey]=mat;
 }
}
// V16: geological *material* pass on the closed bedrock only.
// No displacement, topology, terrain/support height, shoreline or object changes.
// Existing vertex albedo remains the base. Distinct mineral facies, discontinuous
// joints and sheltered growth use local metres and the geometric normal, rather
// than an all-over uniform noise texture. All masks smoothly vanish at yards.
if(!cache[gKey].userData.ep07V16Facies){
 const mat=cache[gKey],prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey.bind(mat);
 mat.userData.ep07V16Facies=true;
 mat.onBeforeCompile=function(sh,r){
  prev.call(this,sh,r);
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
 varying vec3 vV16BedP,vV16BedN;`).replace('#include <begin_vertex>',`#include <begin_vertex>
 vV16BedP=position;vV16BedN=normal;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vV16BedP,vV16BedN;
 float v16Hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float v16Noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(v16Hash(i),v16Hash(i+vec2(1.,0.)),f.x),mix(v16Hash(i+vec2(0.,1.)),v16Hash(i+vec2(1.,1.)),f.x),f.y);}
 `).replace('#include <roughnessmap_fragment>',`
 // Maintain separate rock, earth and vegetation in natural local space. A
 // crosscut face must not look like a blanket pasted over the hill.
 vec3 v16P=vV16BedP;vec3 v16N=normalize(vV16BedN);
 float v16Foot=max(length(dFdx(v16P)),length(dFdy(v16P)));
 float v16Vis=1.-smoothstep(.045,.40,v16Foot);
 float v16MidVis=1.-smoothstep(.30,2.0,v16Foot);
 float v16High=smoothstep(6.,15.,v16P.y)*smoothstep(69.,90.,v16P.z);
 float v16Steep=1.-smoothstep(.35,.82,abs(v16N.y));
 float v16Broad=v16Noise(v16P.xz*.073+vec2(17.3,9.1));
 float v16Domain=v16Noise(v16P.xz*.29+vec2(2.25,81.5));
 float v16Facies=smoothstep(.25,.72,v16Broad*.66+v16Domain*.34);
 float v16Bend=(v16Broad-.5)*2.9+(v16Domain-.5)*.82;
 // Nonperiodic geological joints: no repeating full-length horizontal
 // bands. Oblique bedding appears only in exposed isolated facies; its
 // width is filtered in screen space so it does not shimmer on approach.
 float v16Plane=(v16P.y+.31*v16P.x-.19*v16P.z+v16Bend)/5.6;
 float v16D=abs(fract(v16Plane+.5)-.5);
 float v16AA=clamp(fwidth(v16Plane)*.62,.003,.08);
 float v16Joint=(1.-smoothstep(.018-v16AA,.052+v16AA,v16D))*v16Steep*v16MidVis*smoothstep(.40,.69,v16Domain)*smoothstep(.22,.58,v16Broad);
 float v16Joint2=(1.-smoothstep(.037,.112,abs(v16Noise(vec2(v16P.x*.41+v16P.z*.19,v16P.y*.13)+5.7)-.51)))*v16Steep*v16MidVis*smoothstep(.38,.81,v16Broad);
 float v16Lichen=smoothstep(.54,.80,v16Noise(v16P.xz*.56+vec2(31.9,57.1)))*smoothstep(.34,.76,v16Broad)*(1.-v16Steep);
 float v16Grain=mix(.5,v16Noise(vec2(v16P.x*.72+v16P.z*.31,v16P.y*.75)+29.1),v16Vis);
 float v16Shade=clamp(.90+.25*v16Facies+.13*(v16Grain-.5)-.21*v16Joint-.15*v16Joint2,.63,1.24);
 vec3 v16Mineral=mix(vec3(.88,1.005,1.05),vec3(1.13,1.04,.90),v16Facies);
 vec3 v16Layer=diffuseColor.rgb*v16Shade*v16Mineral;
 // muted yellow-green crust, not bright artificial moss; blend with
 // actual base albedo rather than produce an unlit green overlay.
 v16Layer=mix(v16Layer,v16Layer*vec3(1.13,1.16,.79),v16Lichen*.50);
 diffuseColor.rgb=mix(diffuseColor.rgb,v16Layer,v16High);
 float v16Relief=v16High*v16Steep*(.013*(v16Grain-.5)-.012*v16Joint-.007*v16Joint2);
 #include <roughnessmap_fragment>
 float v16R=clamp(.92-.12*v16Joint-.075*v16Joint2+.04*v16Lichen,.76,.97);
 roughnessFactor=mix(roughnessFactor,v16R,v16High);
 `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 // Metre-scale surface-gradient bump, never vertex displacement or fake
 // silhouettes. Only the exposed high slope contributes.
 vec3 v16Q0=dFdx(-vViewPosition),v16Q1=dFdy(-vViewPosition);
 vec3 v16R1=cross(v16Q1,normal),v16R2=cross(normal,v16Q0);
 float v16Den=dot(v16Q0,v16R1);
 normal=normalize(max(abs(v16Den),1.e-8)*normal-sign(v16Den)*(dFdx(v16Relief)*v16R1+dFdy(v16Relief)*v16R2));`);
 };
 mat.customProgramCacheKey=()=>prevKey()+'.V16-local-facies';
}
// V41 captured rock texture at real metre scale. Actual RGB + roughness
// provide material response even in fast mode, prior to deferred photos.
// Independent S1/S2 material instances leave other islands exactly unchanged.
if(s<=2&&window.EP07V41CoastalMaterial&&!cache[gKey].userData.ep07V41CapturedRock){
 const mat=cache[gKey],previous=mat.onBeforeCompile,previousKey=mat.customProgramCacheKey.bind(mat),captured=window.EP07V41CoastalMaterial.map(T);
 mat.userData.ep07V41CapturedRock=true;
 mat.onBeforeCompile=function(sh,r){
  previous.call(this,sh,r);sh.uniforms.v41Photo={value:captured};
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   uniform sampler2D v41Photo;
   vec4 v41Tri(vec3 P,vec3 N,float scale,vec2 offset){
    vec3 w=pow(abs(normalize(N)),vec3(4.));w/=max(dot(w,vec3(1.)),.001);
    return texture2D(v41Photo,P.zy*scale+offset)*w.x+texture2D(v41Photo,P.xz*scale+offset*.72)*w.y+texture2D(v41Photo,P.xy*scale-offset*.83)*w.z;
   }`).replace('#include <roughnessmap_fragment>',`
    vec3 v41P=vV16BedP,v41N=normalize(vV16BedN);
    float v41Hi=smoothstep(69.,90.,v41P.z)*smoothstep(3.,12.,v41P.y);
    float v41Grade=1.-smoothstep(.40,.91,abs(v41N.y));
    float v41Rock=v41Hi*(.22+.78*v41Grade)*(.80+.20*v16Noise(v41P.xz*.09+vec2(12.,33.)));
    float v41Coast=(1.-smoothstep(.0,1.10,v41P.y))*smoothstep(.48,.88,v41Grade);
    float v41NotWork=max(smoothstep(34.,51.,abs(v41P.x)),smoothstep(63.,73.,v41P.z));
    v41Rock=max(v41Rock,v41Coast*v41NotWork*.72);
    vec4 v41Near=v41Tri(v41P,v41N,.50,vec2(.12,.27));
    vec4 v41Far=v41Tri(v41P,v41N,.143,vec2(.61,.39));
    float v41Foot=max(length(dFdx(v41P)),length(dFdy(v41P)));
    float v41Detail=1.-smoothstep(.18,1.8,v41Foot);
    float v41L=dot(v41Near.rgb,vec3(.2126,.7152,.0722));
    float v41L2=dot(v41Far.rgb,vec3(.2126,.7152,.0722));
    // Captured stone's real luminance range; preserve project-specific neutral
    // mineral hue and natural soil where slopes are sheltered from weathering.
    float v41Grain=clamp(.22+.82*pow(max(v41L2,.012)/.086,1.24)+.58*(pow(max(v41L,.012)/.086,.92)-1.)*v41Detail,.31,1.96);
    float oxide=smoothstep(.28,.76,v16Noise(vec2(v41P.x*.085+v41P.z*.047,v41P.y*.12-v41P.z*.055)+vec2(21.1,9.4)));
    float vein=smoothstep(.40,.78,v16Noise(v41P.xz*.16+v41P.y*.19+13.));
    // Neutral blue-grey fresh fracture versus brown iron-rich oxidized
    // stone and pale mineral matrix. Contrast survives distant mipmapping.
    vec3 v41Stone=mix(vec3(.17,.205,.23),vec3(.30,.206,.135),oxide);
    v41Stone=mix(v41Stone,vec3(.275,.28,.255),vein*.29);
    vec3 v41Tone=v41Stone*v41Grain;
    vec3 v41Hue=clamp(v41Near.rgb/max(v41L,.015),vec3(.65),vec3(1.36));
    v41Tone*=mix(vec3(1.),v41Hue,.18);
    v41Tone=mix(diffuseColor.rgb*v41Grain,v41Tone,.68);
    diffuseColor.rgb=mix(diffuseColor.rgb,v41Tone,v41Rock*.93);
    float v41Relief=v41Rock*(.13*(v41L-.10)*v41Detail+.36*(v41L2-.10));
    #include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,clamp(.69+.26*mix(v41Far.a,v41Near.a,v41Detail),.70,.96),v41Rock*.82);
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 v41Q0=dFdx(-vViewPosition),v41Q1=dFdy(-vViewPosition),v41R1=cross(v41Q1,normal),v41R2=cross(normal,v41Q0);
    float v41Den=dot(v41Q0,v41R1);
    normal=normalize(max(abs(v41Den),1.e-8)*normal-sign(v41Den)*(dFdx(v41Relief)*v41R1+dFdy(v41Relief)*v41R2));
    // Blend actual finer-triangle face normals only in exposed rock fields.
    // The turf / path / fine shoreline retains smooth normal continuity.
    vec3 v41Face=normalize(cross(v41Q0,v41Q1));if(dot(v41Face,normal)<0.)v41Face=-v41Face;
    float v41Fracture=smoothstep(.37,.76,v16Noise(v41P.xz*.17+vec2(29.,71.)));
    normal=normalize(mix(normal,v41Face,v41Rock*v41Fracture*.54));`);
 };
 mat.customProgramCacheKey=()=>previousKey()+'.v41-captured-rock-2m';
}
yield;
if(!window.EP07BedrockCut)throw Error('EP07BedrockCut unavailable');tg=window.EP07BedrockCut.trim(T,tg,B?-2.45:-1.25);let terrain=mesh(tg,cache[gKey],'V2 continuous coastal bedrock');terrain.updateMatrixWorld(true);
if(s<=2){
 // Real metre-scale mineral grain on the existing shore boulders. Their exact
 // geometry and embedment remain unchanged; wet and pale veins cannot receive
 // a misleading shiny painted colour or stretched box UV from another island.
 for(const [key,col,rough] of [['rock',s===1?0x6d726c:0x858478,.91],['basalt',0x4a5351,.77],['lighter',0x9a9c89,.95]]){
  const cacheKey='v9CoastClast:'+s+':'+key;
  if(!cache[cacheKey]){
   const mm=new T.MeshStandardMaterial({name:'EP07 V9 littoral '+key,color:col,map:cache[gKey].map,roughness:rough});
   mm.userData={ep07Texture:'v9CoastalClast',ep07PBR:'v9CoastalClast',physicalTile:true};
   mm.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vClastP;varying vec3 vClastN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 cp=vec4(position,1.);vec3 cn=normal;\n#ifdef USE_INSTANCING\n cp=instanceMatrix*cp;\n cn=mat3(instanceMatrix)*(cn/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));\n#endif\nvClastP=cp.xyz;vClastN=normalize(cn);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vClastP;varying vec3 vClastN;').replace('#include <map_fragment>',`#ifdef USE_MAP
     vec3 w=pow(abs(normalize(vClastN)),vec3(4.));w/=max(dot(w,vec3(1.)),.001);
     float grain=texture2D(map,vClastP.zy*.85).r*w.x+texture2D(map,vClastP.xz*.85).r*w.y+texture2D(map,vClastP.xy*.85).r*w.z;
     diffuseColor.rgb*=.68+.57*grain;float grit=.025*(grain-.5);
     #endif`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     #ifdef USE_MAP
     vec3 Cq0=dFdx(-vViewPosition),Cq1=dFdy(-vViewPosition),Cr1=cross(Cq1,normal),Cr2=cross(normal,Cq0);
     float Cd=dot(Cq0,Cr1);normal=normalize(max(abs(Cd),1.e-8)*normal-sign(Cd)*(dFdx(grit)*Cr1+dFdy(grit)*Cr2));
     #endif`);
   };mm.customProgramCacheKey=()=> 'ep07v9-clast-1.18m';cache[cacheKey]=mm;
  }
  m[key]=cache[cacheKey];
 }
}

// Exact polar terrain sampling without temporary point arrays per tested
// triangle. Colour and height retain the original interpolation arithmetic.
function surface(x,z,needColor=false,useFinal=needColor,needNormal=true){
 const samplePos=useFinal?pos:basePos;let a=Math.atan2((z-cy)/d,x/w);if(a<0)a+=2*Math.PI;
 let i=Math.min(seg-1,Math.floor(a/(2*Math.PI)*seg)),r=Math.hypot(x/w,(z-cy)/d),j0=cl(Math.floor(r/shore(a)*rings),0,rings-1);
 function test(A,B,C){
  let ia=A*3,ib=B*3,ic=C*3,ax=samplePos[ia],ay=samplePos[ia+1],az=samplePos[ia+2],bx=samplePos[ib],by=samplePos[ib+1],bz=samplePos[ib+2],cx=samplePos[ic],cy=samplePos[ic+1],cz=samplePos[ic+2];
  let D=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(D)<1e-12)return null;
  let u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/D,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/D,t=1-u-v;
  if(Math.min(u,v,t)<-1e-7)return null;
  let result={y:u*ay+v*by+t*cy};
  if(needNormal){let n=new T.Vector3(bx-ax,by-ay,bz-az).cross(new T.Vector3(cx-ax,cy-ay,cz-az)).normalize();if(n.y<0)n.negate();result.n=n;}
  if(needColor)result.color=[u*colors[ia]+v*colors[ib]+t*colors[ic],u*colors[ia+1]+v*colors[ib+1]+t*colors[ic+1],u*colors[ia+2]+v*colors[ib+2]+t*colors[ic+2]];
  return result;
 }
 for(let j=Math.max(0,j0-2);j<=Math.min(rings-1,j0+2);j++){
  let A=j*(seg+1)+i,B=A+seg+1;
  if(v41Refined.size&&useFinal&&z>79){
   for(let branch=0;branch<2;branch++){
    const children=v41Refined.get((j*seg+i)*2+branch);
    if(children){for(const tri of children){let q=test(tri[0],tri[1],tri[2]);if(q)return q;}}
    else {const q=branch===0?test(A,A+1,B):test(A+1,B+1,B);if(q)return q;}
   }
  }else{let q=test(A,A+1,B)||test(A+1,B+1,B);if(q)return q;}
 }return null;
}
const greens=[M('leaf0',0x4e694f,null,.93),M('leaf1',0x78825e,null,.95),M('leaf2',0x526d5d,null,.94),M('leaf3',0x6b7d54,null,.92)],bark=M('bark',0x585048,'wood',.96);
// Geometry has branching crown silhouettes, foliage planes and tapered wood, never a few perfect balls.
function foliageGeometry(type){let pp=[],cc=[],ii=[],ss=type===1?9:9,rrr=type===1?5:5;
 for(let j=0;j<=rrr;j++){let u=j/rrr,yy=-.72+1.44*u;for(let i=0;i<=ss;i++){let a=i/ss*Math.PI*2,rad;
 if(type===1)rad=(.76*Math.pow(1-u,.72)+.09)*Math.pow(Math.sin(Math.PI*u),.28);
 else rad=Math.pow(Math.sin(Math.PI*u),.61)*(1+.17*Math.sin(a*3+u*6)+.13*Math.cos(a*5-u*4));
 let gl=.84+.18*noise2(i*.88+6,j*.61+type*17);rad*=gl*(.91+.10*Math.cos(a*7+u*12));let x=Math.cos(a)*rad,z=Math.sin(a)*rad;pp.push(x,yy+.08*Math.cos(a*4+u*7)*Math.sin(Math.PI*u),z);
 let tone=.71+.28*noise2(i*.63+type*9,j*.71+7)+.08*u;cc.push(tone,tone,tone);
 if(j<rrr&&i<ss){let k=j*(ss+1)+i;ii.push(k,k+ss+1,k+1,k+1,k+ss+1,k+ss+2);}}}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));geo.setAttribute('color',new T.Float32BufferAttribute(cc,3));geo.setIndex(ii);geo.computeVertexNormals();return geo;
}
const canopy=[cache.__broadleaf||(cache.__broadleaf=foliageGeometry(0)),cache.__pine||(cache.__pine=foliageGeometry(1))],smallLeaves=cache.__shrubQA3||(cache.__shrubQA3=foliageGeometry(0)),branchGeo=cache.__branchQA3||(cache.__branchQA3=new T.CylinderGeometry(.44,1,1,6));
const foliageMats=[0x596849,0x687854,0x435e4b,0x6c8055,0x89906a,0x475b3d].map((col,i)=>cache['leafQA3'+i]||(cache['leafQA3'+i]=new T.MeshStandardMaterial({color:col,vertexColors:true,roughness:1,side:T.DoubleSide})));
function limb(a,b,r){let va=new T.Vector3(...a),vb=new T.Vector3(...b),dv=vb.clone().sub(va);if(dv.length()<.02)return;let p=va.add(vb).multiplyScalar(.5),q=new T.Quaternion().setFromUnitVectors(up,dv.clone().normalize());inst(branchGeo,bark,p.x,p.y,p.z,r,dv.length(),r,q);}
function v41CoastalFoliage(typ){
 const key='v41CoastalFoliage'+typ;if(cache[key])return cache[key];
 const old=canopy[typ],P=[],C=[],I=[],pos=old.attributes.position,color=old.attributes.color;
 for(let i=0;i<pos.count;i++){P.push(pos.getX(i)*.66,pos.getY(i)*.73,pos.getZ(i)*.66);C.push(...[color.getX(i)*.90,color.getY(i)*.90,color.getZ(i)*.90]);}
 I.push(...old.index.array);
 // 68 individually formed curled leaf/needle plates in an uneven compact
 // crown, retaining the existing tree and shrub footprint and all RNG.
 const N=68;
 for(let i=0;i<N;i++){
  const y=1-2*(i+.5)/N,a=i*2.399963+typ*.61,r=Math.sqrt(1-y*y),rad=.76+.13*noise2(i*.51+31,typ*11+25);
  const cx=Math.cos(a)*r*rad,cz=Math.sin(a)*r*rad,cy=y*.61;
  const normal=new T.Vector3(cx,cy,cz).normalize(),u=new T.Vector3(0,1,0).cross(normal).normalize(),v=new T.Vector3().crossVectors(normal,u);
  const long=.14+.08*noise2(i*.91+11,typ*18+5),wide=long*(typ?.36:.57),f=1+.08*Math.sin(i*1.3);
  const c=new T.Vector3(cx,cy,cz),start=P.length/3,verts=[c.clone().addScaledVector(v,-long*.65),c.clone().addScaledVector(u,wide),c.clone().addScaledVector(v,long*.65),c.clone().addScaledVector(u,-wide),c.clone().addScaledVector(normal,.030)];
  const shade=.73+.27*noise2(i*.8+8,typ*7+13);
  for(let j=0;j<verts.length;j++){const q=verts[j];P.push(q.x,q.y,q.z);C.push(shade*f,shade,shade*(.86+.1*Number(j===4)));}
  for(let j=0;j<4;j++)I.push(start+j,start+(j+1)%4,start+4);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.setIndex(I);geo.computeVertexNormals();return cache[key]=geo;
}
function leaf(typ,col,x,y,z,sx,sy,sz,rot){inst(s<=2?v41CoastalFoliage(typ):canopy[typ],foliageMats[col%6],x,y,z,sx,sy,sz,new T.Quaternion().setFromEuler(new T.Euler(.065,rot,.11)));}
function shrub(x,z,sz=1){let q=surface(x,z);if(!q)return;let final=surface(x,z,false,true)||q,prior=suppressInstances;if(z>75&&(!final||final.n.y<.49||final.y>h*.88))suppressInstances=true;if((s===5||s===6)&&z>75&&(final.n.y<.78||noise2(x*.10+71,z*.083+31)<.64))suppressInstances=true;if((s===1||s===2&&B)&&z>75&&(final.n.y<.76||noise2(x*.10+71,z*.083+31)<.52))suppressInstances=true;const upland=z>80&&final.y>[8,B?6:3.5,7,7,7,4.5][s-1];if(upland){let limit=s===2&&!B?.67:s===6?.72:.64;if(final.n.y<limit||final.y>h*(s===2&&!B?.88:.76))suppressInstances=true;sz*=s===2&&!B?.56:s===6?.62:s===1?.75:.70;}let yy=(final||q).y;for(let i=0;i<6;i++){let t=i*2.399,r=rr(.1,.54)*sz;let lx=x+Math.cos(t)*r,lz=z+Math.sin(t)*r,ground=upland?surface(lx,lz,false,true)?.y:yy;leaf(0,i%6,lx,(ground??yy)+sz*.24,lz,sz*rr(.42,.70),sz*rr(.35,.69),sz*rr(.41,.65),t);}suppressInstances=prior;}
function tree(x,z,H){let q=surface(x,z);if(!q||q.n.y<.57)return;let final=surface(x,z,false,true)||q,prior=suppressInstances;if(z>75&&(!final||final.n.y<.58||final.y>h*.83))suppressInstances=true;if((s===5||s===6)&&z>75&&(final.n.y<.84||final.y>(s===5?11:7)||noise2(x*.081+51,z*.079+47)<.70))suppressInstances=true;if((s===1||s===2&&B)&&z>75&&(final.n.y<.82||final.y>16||noise2(x*.081+51,z*.079+47)<.62))suppressInstances=true;if(z>80&&final.y>[8,B?6:3.5,7,7,7,4.5][s-1]){
 if(s===2&&!B||s===6&&final.y>6.2||final.n.y<(s===4?.82:.78)||final.y>h*(s===1?.62:s===2?.52:s===6?.43:.58))suppressInstances=true;
}let y=(final||q).y,dx=rr(-.20,.20)*H,dz=rr(-.10,.10)*H,pine=R()< (s===4||s===6?.65:.38),base=[x,y-.09,z],fork=[x+dx*.4,y+H*.42,z+dz*.4],top=[x+dx,y+H*.92,z+dz];
 limb(base,fork,H*.025);limb(fork,top,H*.015);
 // Three exposed root flares follow the actual ground rather than terminating visibly above it.
 for(let j=0;j<3;j++){let a=(j/3)*6.28+rr(-.2,.2),xx=x+H*.13*Math.cos(a),zz=z+H*.13*Math.sin(a),p=surface(xx,zz,false,true);if(p)limb([x,y+H*.045,z],[xx,p.y-.04,zz],H*.015);}
 if(pine){let orientation=rr(0,6.28);
  for(let j=0;j<5;j++){let u=.39+j*.125,radius=H*(.31-.052*j),yy=y+H*u,xx=x+dx*u,zz=z+dz*u;
    for(let k=0;k<2;k++){let a=orientation+k*Math.PI+j*.82,px=xx+Math.cos(a)*radius*.51,pz=zz+Math.sin(a)*radius*.51,py=yy+H*rr(.008,.045);limb([xx,yy-H*.035,zz],[px,py,pz],H*.011);leaf(1,(j+k)%6,px,py+H*.075,pz,radius*.91,H*rr(.12,.17),radius*.88,a);}
  }leaf(1,2,top[0],y+H*.95,top[2],H*.095,H*.15,H*.09,orientation);
 }else{let orientation=rr(0,6.28);
   for(let j=0;j<5;j++){let a=orientation+j*2.399,r=H*rr(.16,.30),u=rr(.51,.78),xx=x+dx*u+Math.cos(a)*r,zz=z+dz*u+Math.sin(a)*r,yy=y+H*u;let f2=[x+dx*.65+Math.cos(a)*r*.46,y+H*(u-.09),z+dz*.65+Math.sin(a)*r*.46];limb(fork,f2,H*.012);limb(f2,[xx,yy,zz],H*.008);for(let k=0;k<2;k++){let a2=a+(k-.5)*.8,rx=xx+Math.cos(a2)*H*.10,rz=zz+Math.sin(a2)*H*.1,ry=yy+H*rr(.05,.12);leaf(0,(j+k)%6,rx,ry,rz,H*rr(.16,.23),H*rr(.12,.21),H*rr(.16,.24),a2);}}
    leaf(0,1,top[0],y+H*.87,top[2],H*.19,H*.19,H*.20,orientation);
 }
 suppressInstances=prior;
}
// Constructed routes are civil-engineered, not places for loose rocks to
// protrude through a plank. Each candidate actual transformed triangle is
// clipped against the real deck footprints. Only bury intersecting clasts;
// no random generator changes, no removed rock silhouettes elsewhere.
let quayClastRects;
function buildQuayClastRects(){
 let rects=[];
 if(s===2){rects=[[-31,31,20,29,-.055],[-30,30,31.2,35.8,.055],[-2.2,2.2,28.7,33.5,-.055]];
  for(let i=0;i<5;i++){let [cx,cz,ww,dd]=village2[i],F=cz-dd/2,door=cx-ww*.25,Y=whiteFloor(i);rects.push([Math.min(cx,door)-.95,Math.max(cx,door)+.95,33.5,F-1.12,.055],[cx-(ww+.34)/2,cx+(ww+.34)/2,F-1.215,F+.015,Y-.065]);}}
 if(s===1){rects=[[-23,23,20,29,-.055],[-4.5,4.5,28.6,38,.045],[-8.02,-4.43,32.25,35.75,.045],[4.43,8.02,32.25,36.3,.045],[-1.6,1.6,37.8,42.3,.045],[-1.6,1.6,42.3,47.55,2.47]];
  for(let [cx,cz,ww,dd,Y] of [village1.benchLeft,village1.benchRight,village1.upper])rects.push([cx-ww/2,cx+ww/2,cz-dd/2,cz+dd/2,Y-.065]);
  let sx=B?1:-1;rects.push([sx*28-3.4,sx*28+3.4,20.05,30.95,-.026],[Math.min(sx*21.9,sx*28),Math.max(sx*21.9,sx*28),23.4,26.6,-.055],[sx*28-2.9,sx*28+2.9,30.1,37.35,.015]);}
 if(s===3){let sg=B?1:-1;rects=[[-47,47,19.98,29.0,-.055],[-45.5,45.5,29.6,38.4,.045],[-43.5,-.5,38.37,52.5,.075],[2,42,38.37,52.99,.075],[-2.35,2.35,37,52,.045]];
   let side=-sg,cx=side*50;rects.push([Math.min(side*42,cx)-1.4,Math.max(side*42,cx)+1.4,32.6,35.4,.065],[cx-1.4,cx+1.4,34,52.9,.085]);
   // New actual V18 land boardwalk footprints: grade only random clasts
   // intersecting these real timber slabs, preserving all seaward faces,
   // original x/z positions, clast UUID semantics and the unchanged quay.
   for(let [a,b,z0,z1,top] of [[45.5,48.0,32.65,35.40,.105],[45.2,48.0,35.40,52.90,.115],[45.2,48.0,52.90,54.15,.115],[43.99,48.01,54.15,56.95,.175]])rects.push([Math.min(sg*a,sg*b),Math.max(sg*a,sg*b),z0,z1,top]);
   const dx=sg*(25.5-62),dz=11.6-55,L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L;
   for(let i=0;i<14;i++){let t=i/14,u=(i+1)/14,corners=[t,u].flatMap(a=>[-1,1].map(b=>[sg*62+dx*a+2.70*nx*b,55+dz*a+2.70*nz*b]));rects.push([Math.min(...corners.map(v=>v[0])),Math.max(...corners.map(v=>v[0])),Math.min(...corners.map(v=>v[1])),Math.max(...corners.map(v=>v[1])),.22*(1-u)-.035]);}
 }
 if(s===4){let wx=B?7:-3,X1=B?-27:25,X2=B?30:-26;rects=[[-64,64,29,42,.055],[wx-9.0,wx+9.0,41.7,45.8,.055],[-47,-41,39,48,.055],[42,48,40,50,.055],[62,67.6,34,67,.035],[-65,-62,34,73.5,.035],[62,65,67,73.5,.035],[-65,65,71.1,74.9,.14],[X1-10.8,X1+10.8,67.3,81.7,.12],[X2-9.8,X2+9.8,70.1,83.9,.12]];}
 // S5: actual built stone wharf/apron and low street footprints. Do
 // not let pre-existing random clasts penetrate their finished treads.
 if(s===5){rects=[[-52,52,20,29,-.035],[-50.5,50.5,29.1,38.9,.065],[-5.5,5.5,36,54,.125]];
  for(let X of [-(B?21:24),B?21:24]){rects.push([X-1.9,X+1.9,38.7,39.2,.065],[X-2.6,X+2.6,43.7,45.4,2.595],[X-11.9,X+11.9,50.1,66.3,5.165]);for(let n=0;n<15;n++){rects.push([X-1.9,X+1.9,39.2+.30*n,39.2+.30*(n+1),.10+(n+1)*(2.63-.10)/15-.035],[X-1.9,X+1.9,45.4+.30*n,45.4+.30*(n+1),2.63+(n+1)*(5.20-2.63)/15-.035]);}}
 }
 if(s===6){let sx=B?-1:1,px=sx*50,wx=sx*13;rects=[[-58,58,20,29,-.055],[-55.5,55.5,29.1,41.1,.045],[px-5.15,px+5.15,6.5,33.0,-.022],[wx-1.75,wx+1.75,40.95,50.0,.045],[wx-6,wx+6,50,60,.055],[-2.5,2.5,41.1,44.35,.045]];
 for(let [a,b,c,d] of [[46,54,41.1,44.5],[40,54,44.5,49],[19,54,49,57],[28.834,32.634,41.1,49],[-18.4,-13.6,41.1,50.5]])rects.push([Math.min(sx*a,sx*b),Math.max(sx*a,sx*b),c,d,.055]);
 for(let [a,b,c,d,y] of [[4.5,42.3,57,59.3,.095],[22.725,26.175,59.3,71.25,.11],[6,40,71.25,74.4,.15]])rects.push([Math.min(sx*a,sx*b),Math.max(sx*a,sx*b),c,d,y]);}
 return rects;
}
function buryQuayClast(geo,p,a,b,c,rot){
 const ext=a+b+c;const rects=(quayClastRects??=buildQuayClastRects()).filter(([x0,x1,z0,z1])=>p.x>=x0-ext&&p.x<=x1+ext&&p.z>=z0-ext&&p.z<=z1+ext);
 if(!rects.length)return;
 const att=geo.attributes.position,vs=[];for(let i=0;i<att.count;i++)vs.push(new T.Vector3(att.getX(i)*a,att.getY(i)*b,att.getZ(i)*c).applyQuaternion(rot).add(p).toArray());
 const clip=(poly,axis,bound,greater)=>{let out=[];for(let i=0;i<poly.length;i++){let A=poly[i],B=poly[(i+1)%poly.length],inA=greater?A[axis]>=bound:A[axis]<=bound,inB=greater?B[axis]>=bound:B[axis]<=bound;if(inA)out.push(A);if(inA!==inB){let t=(bound-A[axis])/(B[axis]-A[axis]);out.push(A.map((v,j)=>v+t*(B[j]-v)));}}return out;};
 let sink=0,I=geo.index?.array,N=I?I.length:att.count;
 for(const [x0,x1,z0,z1,target] of rects)for(let i=0;i<N;i+=3){const A=vs[I?I[i]:i],B=vs[I?I[i+1]:i+1],C=vs[I?I[i+2]:i+2];
  // If all vertices are strictly outside a clipping plane, its convex
  // triangle cannot intersect the rectangle. This is the exact same
  // empty result as the polygon clip, without transient allocations.
  if(Math.max(A[0],B[0],C[0])<x0||Math.min(A[0],B[0],C[0])>x1||Math.max(A[2],B[2],C[2])<z0||Math.min(A[2],B[2],C[2])>z1)continue;
  let P=[A,B,C];for(let [ax,B,G] of [[0,x0,true],[0,x1,false],[2,z0,true],[2,z1,false]]){P=clip(P,ax,B,G);if(!P.length)break;}for(let q of P)sink=Math.max(sink,q[1]-target);}
 p.y-=sink;
}
function clast(x,z,a,b,c,mat=m.rock,tilt=false){if(Math.abs(x)<5.0&&z>=18&&z<=40)return;let q=surface(x,z);if(!q||(s===1&&window.EP07GeoScan&&q.y>8))return;q=surface(x,z,false,true)||q;let p=new T.Vector3(x,q.y,z).addScaledVector(q.n,-b*.48),rot;if(tilt){let xdir=new T.Vector3(1,0,0),v=xdir.addScaledVector(q.n,-xdir.dot(q.n)).normalize(),u=new T.Vector3().crossVectors(v,q.n).normalize();rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v,q.n,u));}else rot=new T.Quaternion().setFromEuler(new T.Euler(rr(-.25,.25),rr(0,6.28),rr(-.25,.25)));let geo=rocks[Math.floor(R()*rocks.length)];buryQuayClast(geo,p,a,b,c,rot);if(z>80&&q.y>[8,B?6:5,8,8,8,4.5][s-1]){
 if(s===2&&!B&&noise2(x*.18+5,z*.13+7)<.7||s===6&&noise2(x*.15,z*.18+7)<.62||q.n.y<.79||q.y>h*(s===2?.55:s===6?.54:.62))return;
}inst(geo,mat,p.x,p.y,p.z,a,b,c,rot);}
for(let i=0;i<240;i++){let a=rr(0,6.28),r=shore(a)*rr(.82,.992),x=Math.cos(a)*w*r,z=cy+Math.sin(a)*d*r;if(z<30&&Math.abs(x)<w*.75)continue;let sz=rr(.28,1.45);clast(x,z,sz*rr(1,1.7),sz*rr(.46,.80),sz*rr(.72,1.42),i%6===0?m.lighter:m.rock,true);}
for(let j=0;j<21;j++){let a=rr(0,6.28);for(let k=0;k<6;k++){let t=a+rr(-.11,.11),r=shore(t)*rr(.965,1.0),x=Math.cos(t)*w*r,z=cy+Math.sin(t)*d*r;if(z<31&&Math.abs(x)<w*.75)continue;let sz=rr(.55,1.70);clast(x,z,sz,sz*.58,sz*rr(.8,1.45),k%3?m.rock:m.basalt,true);}}
for(let i=0;i<(s<4?145:90);i++){let x=rr(-w*.88,w*.88),z=rr([58,55,61,77,65,73][s-1],cy+d*.94),q=surface(x,z);if(!q||q.y<1.0||(s===1&&q.y>12)||noise2(x*.065+7,z*.067)<.34)continue;if(q.n.y>.72&&q.y<h*.78&&i%3!==0)tree(x,z,rr(2.2,4.4));else if(q.y<h*.91)shrub(x,z,rr(.55,1.25));}
// Coastal woodland occurs in colonies along gentle foothills rather than isolated summit trees.
for(let c=0;c<(s<=3?25:17);c++){let cx=rr(-w*.79,w*.79),cz=rr([64,63,67,83,70,75][s-1],cy+d*.69),base=surface(cx,cz);if(!base||base.n.y<.69||base.y>h*.81||base.y<.6||(s===1&&base.y>12))continue;for(let k=0;k<8;k++){let a=k*2.399+rr(-.18,.18),r=Math.sqrt(k+.2)*rr(.9,1.8),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,q=surface(x,z);if(!q||q.n.y<.64||q.y>h*.85)continue;if(k%4===0)shrub(x,z,rr(.7,1.4));else tree(x,z,rr(1.8,4.9));}}
// Sparse creeping upland scrub and small coastal pine clumps break the grass-to-stone contact.
for(let i=0;i<22;i++){let x=rr(-w*.72,w*.72),z=rr([66,66,69,84,71,77][s-1],cy+d*.70),q=surface(x,z);if(!q||q.y<1||q.y>h*.78||q.n.y<.55)continue;for(let k=0;k<3;k++){let a=k*2.399;shrub(x+Math.cos(a)*1.8,z+Math.sin(a)*1.8,rr(.55,.98));}}
// Coherent exposed bedrock ribs on the *same* terrain, not loose decorative hovering boulders.
for(let j=0;j<22;j++){let a=rr(0,6.28),rad=shore(a)*rr(.87,.96),cx=Math.cos(a)*w*rad,cz=cy+Math.sin(a)*d*rad;if(cz<39&&Math.abs(cx)<w*.82)continue;
 let t=a+Math.PI*.5;for(let k=0;k<4;k++){let x=cx+Math.cos(t)*(k-1.5)*1.2,z=cz+Math.sin(t)*(k-1.5)*1.2,q=surface(x,z);if(!q)continue;let sz=rr(.75,1.55),th=sz*.36;clast(x,z,sz*1.16,th,sz*.72,k%3===0?m.lighter:m.basalt,true);}}
for(let i=0;i<85;i++){let x=rr(-w*.84,w*.84),z=rr(47,cy+d*.92),q=surface(x,z);if(!q||q.y<.75||q.n.y>.91)continue;let a=rr(.45,1.4);clast(x,z,a,rr(.32,.59)*a,rr(.7,1.3)*a,m.rock,true);}

function deck(x,z,wx,wz,wood=false){box(x,-.27,z,wx,.54,wz,wood?m.darkwood:m.stone);box(x,-.055,z,wx,.11,wz,wood?m.wood:m.wet);for(let j=1;j<wz;j+=wood?.8:2.4)box(x,.003,z-wz/2+j,wx,.009,.015,wood?m.darkwood:m.stone);for(let i=-wx/2+1;i<wx/2;i+=4)for(let zz of [z-wz/2+.55,z+wz/2-.55])box(x+i,-1.1,zz,.31,1.75,.31,wood?m.darkwood:m.stone);if(wood)for(let i=-wx/2+1;i<wx/2-2;i+=4)beam([x+i,-1.95,z-wz/2+.6],[x+i+2,-.35,z-wz/2+.6],.13,m.darkwood);}
function rail(x1,z1,x2,z2,y=0,mat=m.iron){let dx=x2-x1,dz=z2-z1,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/2.2)),wood=s===1;if(wood)mat=coastalFinish('trim');else if((s===4||s===6)&&mat===m.iron)mat=portFinish('coat',0x526367,'EP07 V11 marine safety rail');for(let i=0;i<=n;i++){let x=x1+dx*i/n,z=z1+dz*i/n;if(wood)beam([x,y,z],[x,y+1.03,z],.10,mat);else pipe([x,y,z],[x,y+1.03,z],.055,mat);}if(wood){beam([x1,y+1.03,z1],[x2,y+1.03,z2],.10,mat);beam([x1,y+.52,z1],[x2,y+.52,z2],.078,mat);}else{pipe([x1,y+1.03,z1],[x2,y+1.03,z2],.045,mat);pipe([x1,y+.52,z1],[x2,y+.52,z2],.035,mat);}}
function bollard(x,z,withFender=true){cyl(x,.11,z,.17,.22,m.iron);cyl(x,.28,z,.115,.28,m.iron);cyl(x,.44,z,.19,.05,m.rust);if(!withFender)return null;const id=`s${s}${f}.fender.${shoreEntities.length}`;const row={id,kind:'quay-mooring-bollard',station:s,face:f,center:[x,.44,z],fender:{material:'rubber',dimensions:[.30,.72,.18],center:[x,-.405,z-.035],role:'black-contact-bumper',collision:'mesh',collisionShape:'box',structuralRole:'quay-contact'} };shoreEntities.push(row);return row;}
function roof(x,y,z,w,d,rise,mat){let u=w/2+.38,v=d/2+.33,p=[-u,0,-v,u,0,-v,-u,0,v,u,0,v,-u,rise,0,u,rise,0],id=[0,5,1,0,4,5,4,3,5,4,2,3,0,2,4,1,5,3,0,1,3,0,3,2],uv=[0,0,1,0,0,1,1,1,0,.5,1,.5];let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(id);ge=ge.toNonIndexed();ge.computeVertexNormals();let o=mesh(ge,mat,'pitched roof');o.position.set(x,y,z);for(let a of [-1,1])beam([x-u,y,z+a*v],[x+u,y,z+a*v],.08,m.darkwood);beam([x-u,y+rise,z],[x+u,y+rise,z],.09,m.steel);for(let x0=x-u+.25;x0<x+u;x0+=.85)for(let sign of [-1,1])beam([x0,y+rise+.02,z],[x0,y+.025,z+sign*v],.027,m.darkwood);}
function gable(x,y,z,w,d,rise,mat,wall,realSkin=false){let u=w/2+.3,v=d/2+.28,p=[-u,0,-v,u,0,-v,-u,0,v,u,0,v,0,rise,-v,0,rise,v],ids=[0,5,4,0,2,5,1,5,3,1,4,5],uv=[0,0,1,0,0,1,1,1,.5,0,.5,1];let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(ids);ge=ge.toNonIndexed();ge.computeVertexNormals();let a=mesh(ge,mat,'gable roof');a.position.set(x,y,z);
for(let zz of [-d/2,d/2]){let p2=[-w/2,0,zz,w/2,0,zz,0,rise,zz],gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(p2,3));gg.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));gg.setIndex(zz<0?[0,2,1]:[0,1,2]);gg.computeVertexNormals();let o=mesh(gg,wall,'gable end');o.position.set(x,y,z);}for(let zz=z-v+.3;zz<z+v;zz+=.7){const ky=realSkin?-.092:.025,ey=realSkin?-.092:.01;beam([x,y+rise+ky,zz],[x-u,y+ey,zz],.032,m.darkwood);beam([x,y+rise+ky,zz],[x+u,y+ey,zz],.032,m.darkwood);}beam([x,y+rise+.035,z-v],[x,y+rise+.035,z+v],.10,m.steel);}
function pane(x,y,z,w,h,lit=false){box(x,y,z,w+.16,h+.16,.12,m.darkwood);box(x,y,z-.075,w,h,.04,lit?m.lit:m.glass);box(x,y,z-.11,.055,h,.05,m.frame);box(x,y,z-.11,w,.055,.05,m.frame);box(x,y-h/2-.08,z-.13,w+.22,.09,.18,m.lightwood);}
function house(x,z,w,d,h,style,ground=0,stilt=0,frontGable=false){let y=ground+stilt,pl=style==='white'||style==='stone',wall=pl?(style==='white'?m.plaster:m.concrete):style==='red'?m.red:m.wood;if(s!==5&&ground>.16){let low=Math.min(...[-1,1].flatMap(dx=>[-1,1].map(dz=>height(x+dx*w*.48,z+dz*d*.48))));if(ground-low>.13)box(x,(ground+low-.18)/2,z,w+.25,ground-low+.18,d+.25,m.stone);}if(stilt>0)for(let dx of [-w*.39,w*.39])for(let dz of [-d*.35,d*.35]){box(x+dx,ground+stilt*.5,z+dz,.26,stilt,.26,m.darkwood);beam([x+dx,ground+.12,z+dz],[x+dx*.55,y-.10,z-dz],.13,m.darkwood);}box(x,y+.1,z,w+.3,.2,d+.32,pl?m.stone:m.darkwood);box(x,y+h/2+.18,z,w,h,d,wall);box(x,y+.35,z,w+.08,.22,d+.08,m.stone);let rise=(frontGable?w:d)*rr(.24,.41),rm=style==='red'||R()<.25?m.rustRoof:m.roof;if(frontGable)gable(x,y+h+.20,z,w,d,rise,rm,wall);else roof(x,y+h+.20,z,w,d,rise,rm);
let zf=z-d/2-.015,dX=pl?-w*.15:-w*.23;box(x+dX,y+1.10,zf,.88,1.98,.09,m.darkwood);box(x+dX+.30,y+1.08,zf-.07,.06,.08,.07,m.steel);pane(x+w*.24,y+1.95,zf,Math.min(w*.27,1.38),1.11,B&&s===1);if(w>6.4)pane(x-w*.25,y+2.75,zf,.95,.72);if(frontGable&&rise>1.25)pane(x,y+h+.52,zf,Math.min(.86,w*.14),.52,false);for(let k of [-1,1]){box(x+k*w*.5,y+h*.55+.14,z-d*.23,.08,h*.86,.09,m.frame);box(x+k*(w/2+.025),y+1.93,z+.4,.06,.92,1.0,m.glass);box(x+k*(w/2+.064),y+1.93,z+.40,.09,.07,1.09,m.frame);box(x+k*(w/2+.064),y+1.93,z+.40,.09,.99,.065,m.frame);if(!pl)for(let j=1;j<h;j+=.5)box(x,y+j,zf+.005,w+.06,.018,.03,m.darkwood);}if(pl)box(x+w*.24,y+h+rise*.47,z+d*.08,.59,1.5,.52,m.stone);else cyl(x+w*.2,y+h+.6,z+d*.28,.12,1.1,m.iron);
// Timber stairs join the raised veranda with the harbour apron.
if(stilt>.2){box(x,y+.045,z-d/2-.59,w+.24,.09,1.18,m.wood);for(let dx of [-w*.40,w*.40])box(x+dx,ground+stilt*.5,z-d/2-.85,.23,stilt,.23,m.darkwood);rail(x-w/2,z-d/2-.95,x+dX-.68,z-d/2-.95,y,m.darkwood);rail(x+dX+.68,z-d/2-.95,x+w/2,z-d/2-.95,y,m.darkwood);let n=Math.ceil(stilt/.18);for(let j=0;j<n;j++){let H=(j+1)*stilt/n;box(x+dX,ground+H/2,z-d/2-1.15-(n-j+.1)*.29,1.13,H,.30,m.darkwood);}}}
function steps(x,z,w,n,rise,tread,y0=0){for(let i=0;i<n;i++){let h=(i+1)*rise;box(x,y0+h/2,z+i*tread,w,h,tread+.012,m.stone);box(x,y0+h-.027,z+i*tread,w+.035,.054,tread+.02,m.concrete);}for(let sign of [-1,1]){for(let i=0;i<n;i+=Math.max(1,Math.floor(n/3)))pipe([x+sign*(w/2-.13),y0+(i+1)*rise,z+i*tread],[x+sign*(w/2-.13),y0+(i+1)*rise+.95,z+i*tread],.04,m.iron);pipe([x+sign*(w/2-.13),y0+rise+.95,z],[x+sign*(w/2-.13),y0+n*rise+.95,z+(n-1)*tread],.045,m.iron);}}
function crate(x,z,w=.85,y=0){box(x,y+w*.45,z,w,w*.9,w,m.lightwood);for(let sy of [.13,.72])box(x,y+w*sy,z-w*.505,w,.10,.065,m.darkwood);}
function shed(x,z,w=8,d=5,h=4){box(x,h/2,z,w,h,d,m.concrete);roof(x,h,z,w,d,d*.15,m.roof);box(x,h*.38,z-d*.505,w*.54,h*.74,.14,m.darkwood);for(let i=-w*.36;i<w*.36;i+=1.5)box(x+i,h*.82,z-d*.508,.9,.55,.12,m.glass);}
function lamp(x,z,y=0,h=4.4){cyl(x,y+h/2,z,.065,h,m.iron);pipe([x,y+h,z],[x+.52,y+h,z],.06,m.iron);box(x+.55,y+h-.07,z,.44,.15,.31,m.warm);}
function trestle(x,z,w,h,d=2.2){for(let dx of [-w/2,w/2])for(let dz of [-d/2,d/2])box(x+dx,h/2,z+dz,.24,h,.24,m.iron);for(let j=0;j<h;j+=3.4){beam([x-w/2,j,z-d/2],[x+w/2,j+Math.min(3.4,h-j),z-d/2],.13,m.rust);beam([x+w/2,j,z-d/2],[x-w/2,j+Math.min(3.4,h-j),z-d/2],.13,m.iron);beam([x-w/2,j,z+d/2],[x+w/2,j+Math.min(3.4,h-j),z+d/2],.13,m.iron);beam([x-w/2,j,z-d/2],[x+w/2,j,z-d/2],.18,m.steel);}box(x,h-.13,z,w+.55,.28,d+.65,m.steel);}
function truss(a,b,w=2.5,h=2){let dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l,n=Math.ceil(l/3);for(let sign of [-1,1]){let at=(i,Y)=>[mix(a[0],b[0],i/n)+nx*w/2*sign,mix(a[1],b[1],i/n)+Y,mix(a[2],b[2],i/n)+nz*w/2*sign];beam(at(0,0),at(n,0),.16,m.steel);beam(at(0,h),at(n,h),.16,m.steel);for(let i=0;i<n;i++){beam(at(i,0),at(i,h),.12,m.iron);beam(at(i,0),at(i+1,h),.095,m.rust);beam(at(i,h),at(i+1,0),.095,m.iron);}}}
function netrack(x,z,w=4.5,h=4.2){let d=2.9;for(let dx of [-w/2,w/2]){beam([x+dx,0,z-d/2],[x+dx,h,z],.12,m.lightwood);beam([x+dx,0,z+d/2],[x+dx,h,z],.12,m.darkwood);}beam([x-w/2,h,z],[x+w/2,h,z],.13,m.wood);for(let j=0;j<9;j++){let xx=x-w/2+j*w/8;beam([xx,.2,z-d/2+.1],[xx,h-.1,z],.018,m.rope);beam([xx,.2,z+d/2-.1],[xx,h-.1,z],.018,m.rope);}for(let i=1;i<7;i++){let t=i/7;beam([x-w/2,h*t,z-d/2*(1-t)],[x+w/2,h*t,z-d/2*(1-t)],.018,m.rope);beam([x-w/2,h*t,z+d/2*(1-t)],[x+w/2,h*t,z+d/2*(1-t)],.018,m.rope);}}

// Island 1 hero outcrops: fractured bedrock masses. Each shape has tilted irregular joints,
// nonparallel faces, stair-fracture profiles and sharp normal breaks. All pieces sit partly inside actual surface.
if(s===1){
 const rockMats=[M('heroRockSlate',0x66777b,'rock',.87),M('heroRockDry',0x78827d,'rock',.94),M('heroRockWet',0x465d60,'rock',.72)];
 for(let kk=0;kk<rockMats.length;kk++){rockMats[kk].userData.ep07Texture='rock';rockMats[kk].userData.ep07PBR=kk===2?'wetRock':'stone';if(!rockMats[kk].userData.heroRockShader){rockMats[kk].userData.heroRockShader=true;rockMats[kk].onBeforeCompile=(sh)=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n varying vec3 vHeroRock;varying vec3 vHeroN;').replace('#include <begin_vertex>','#include <begin_vertex>\n vec4 v4=vec4(position,1.);vec3 vN=normal;\n#ifdef USE_INSTANCING\n v4=instanceMatrix*v4;vN=mat3(instanceMatrix)*vN;\n#endif\n vHeroRock=v4.xyz;vHeroN=normalize(vN);');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n varying vec3 vHeroRock;varying vec3 vHeroN;').replace('#include <map_fragment>','#ifdef USE_MAP\n vec3 rw=pow(abs(vHeroN),vec3(4.));rw/=max(.0001,rw.x+rw.y+rw.z);vec4 c=texture2D(map,vHeroRock.zy*.52)*rw.x+texture2D(map,vHeroRock.xz*.52)*rw.y+texture2D(map,vHeroRock.xy*.52)*rw.z;diffuseColor*=c;diffuseColor.rgb*=vec3(.76,.98,1.14);\n#endif');};rockMats[kk].customProgramCacheKey=()=> 'heroRockTriPlanarCoolV3';}}
 const geo=cache.__heroCliffs||(cache.__heroCliffs=Array.from({length:7},(_,q)=>{
   const pp=[],uv=[],idx=[],nr=7,nz=4;
   for(let j=0;j<=nz;j++){let h=[-.68,-.16,.33,.72,.92][j];for(let i=0;i<nr;i++){let a=Math.PI*2*i/nr,seed=(q+1)*21+i*7,jitter=.74+.36*noise2(seed*.31,4+j*.38),r=(j===4?.52:j===3?.76:j===0?.83:1)*jitter;let dx=.12*Math.sin(q*2.8+j*.61)+h*.19,dz=.11*Math.cos(q*3.02+j*.82);let xx=Math.cos(a)*r+dx,zz=Math.sin(a)*r+dz,yy=h+.18*Math.cos(a*2+q*.77)+.09*Math.sin(a*3+j*.72);pp.push(xx,yy,zz);uv.push((xx+1)*.6,(yy+zz+1)*.6);}}
   for(let j=0;j<nz;j++)for(let i=0;i<nr;i++){let a=j*nr+i,b=j*nr+(i+1)%nr,c=a+nr,d=b+nr;idx.push(a,c,b,b,c,d);}
   for(let i=1;i<nr-1;i++)idx.push(nz*nr,nz*nr+i+1,nz*nr+i,0,i,i+1);
   let out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(pp,3));out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));out.setIndex(idx);out=out.toNonIndexed();out.computeVertexNormals();return out;
 }));
 const frac=(x,z,sx,sy,sz,variant=0,rot=0,offset=0)=>{
   let q=surface(x,z,false,true);if(!q)return;let yy=q.y+offset-sy*.56;let mat=rockMats[variant%3],v=geo[variant%geo.length],qt=new T.Quaternion().setFromEuler(new T.Euler(rr(-.14,.14),rot,rr(-.20,.20)));inst(v,mat,x,yy,z,sx,sy,sz,qt);
 };
 // Prefer verified real-world assembled geometry. The procedural exposures remain as a reversible fallback.
yield;
 if(window.EP07GeoScan){
   // Deform a complete scanned surface into the existing cliff envelope rather than stack raw rectangular
   // scan crops in midair. The source mesh keeps its UV/triangle topology, and original depth becomes relief.
   function* drape(key,idx,xc,zc,wx,wz,ry,amp,ground=false){
     let o=window.EP07GeoScan.make(T,key,idx);o.geometry=o.geometry.clone();let geo=o.geometry,b=geo.boundingBox,c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()),p=geo.attributes.position,cx=Math.cos(ry),sz=Math.sin(ry),fade=new Float32Array(p.count),bedColor=new Float32Array(p.count*3);
     for(let i=0;i<p.count;i++){if((i&2047)===0)yield;
       let x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=(x-b.min.x)/size.x,v=ground?(z-b.min.z)/size.z:(y-b.min.y)/size.y;
       let lx=(u-.5)*wx,lz=(v-.5)*wz;let X=xc+lx*cx-lz*sz,Z=zc+lx*sz+lz*cx;
       let q=surface(X,Z,true,true,false);if(!q){p.setXYZ(i,X,-2.5,Z);continue;}
       // The scan's actual depth remains relief; organically irregular exposure edges taper
       // into the exact already-built bedrock triangle rather than forming floating rectangles.
       let relief=ground?(y-b.min.y)/size.y:(z-b.min.z)/size.z;
       let ed=Math.pow(Math.max(0,Math.sin(Math.PI*u)*Math.sin(Math.PI*v)),.72);
       let fine=noise2(X*.19+idx*3.1,Z*.22+(B?1:0)),coarse=noise2(X*.085+7,Z*.072+idx*2);
       let edgeField=cl(ed+(fine-.5)*.16*Math.sin(Math.PI*ed)+(coarse-.5)*.08,0,1);
       let envelope=smooth(.045,.78,edgeField),amplitude=ground?amp:amp*.79;
       let dy=ground?-.18+envelope*(.23+amplitude*relief):-.17+envelope*(.25+amplitude*relief);
       p.setXYZ(i,X,q.y+dy,Z);
       fade[i]=smooth(.045,.76,edgeField);
       const bc=q.color||[.18,.19,.16];bedColor.set(bc,i*3);
     }
     // The vertical source face (+Z) is draped onto +Y; make winding match that transformation.
     if(!ground){let q=geo.index.array;for(let k=0;k<q.length;k+=3){let t=q[k+1];q[k+1]=q[k+2];q[k+2]=t;}geo.index.needsUpdate=true;}
     p.needsUpdate=true;geo.setAttribute('scanFade',new T.BufferAttribute(fade,1));geo.setAttribute('scanBedColor',new T.BufferAttribute(bedColor,3));geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
// V5 exact alpha-discard pruning; both shaders discard fully faded triangles.
const originalIndex=geo.index.array, kept=[];
for(let j=0;j<originalIndex.length;j+=3){const a=originalIndex[j],b=originalIndex[j+1],c=originalIndex[j+2];if(Math.max(fade[a],fade[b],fade[c])>=.0249)kept.push(a,b,c);}
if(kept.length<originalIndex.length){geo.setIndex(new T.BufferAttribute(new originalIndex.constructor(kept),1));geo.userData={...geo.userData,ep07AlphaPruned:(originalIndex.length-kept.length)/3,ep07AlphaThreshold:.0249};}

     let mat=o.material;if(!mat.userData.ep07ScanBlend){
        mat.userData.ep07ScanBlend=true;mat.transparent=true;mat.depthWrite=false;mat.alphaTest=.025;
        mat.onBeforeCompile=sh=>{
          sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute float scanFade;attribute vec3 scanBedColor;varying float vScanFade;varying vec3 vScanBed;`).replace('#include <begin_vertex>',`#include <begin_vertex>
vScanFade=scanFade;vScanBed=scanBedColor;`);
          sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying float vScanFade;varying vec3 vScanBed;`).replace('#include <map_fragment>',`#include <map_fragment>
float scanL=max(.012,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
// Keep the original scan's rock grain and real normal/roughness maps. Normalize exposure contrast 
// to the continuous terrain material's interpolated base palette and meter-scale gray bedrock.
vec3 bed=max(vScanBed,vec3(.04))*vec3(.69,.76,.78);
vec3 hue=clamp(diffuseColor.rgb/scanL,vec3(.72),vec3(1.32));
float grain=clamp(pow(scanL/.17,.72),.60,1.62);
vec3 scanTone=bed*grain*mix(vec3(1.),hue,.32);
diffuseColor.rgb=mix(bed,scanTone,smoothstep(.10,.85,vScanFade));
diffuseColor.a*=vScanFade*.68;`);
        };
        mat.customProgramCacheKey=()=> 'ep07ScanIntrinsicBedrockExposure4';
     }
     // The original transparent fading scan shell must not cast the shadow of its
     // invisible rectangular margin. Keep true relief shadows only on visible rock.
     if(!cache.__scanDepthV4){let dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,alphaTest:.42,side:T.DoubleSide});dm.name='EP07 intrinsic scan fade depth';
       dm.onBeforeCompile=sh=>{
         sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute float scanFade;varying float vScanDepthFade;`).replace('#include <begin_vertex>',`#include <begin_vertex>
vScanDepthFade=scanFade;`);
         sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying float vScanDepthFade;`).replace('#include <alphatest_fragment>',`diffuseColor.a*=vScanDepthFade;
#include <alphatest_fragment>`);
       };dm.customProgramCacheKey=()=> 'ep07ScanFadeDepth4';cache.__scanDepthV4=dm;}
     o.customDepthMaterial=cache.__scanDepthV4;
     g.add(o);
   }
   let shift=B?12:-10;
   // Large overlapping source crops cover the connected middle and upper strata, no hard rectangular rim.
   for(const [i,x,z,wx,wz,ry] of [[B?1:2,shift+(B?-12:17),90,20,17,B?.40:-.28]]){
     yield* drape('coastal_cliff_01',i,x,z,wx,wz,ry,.26);
   }
   // Different geological source and scale across shoulder; avoid aligned repeated model silhouettes.
   for(const [x,z,wx,wz,ry] of [[shift-8,100,10,12,-.22],[shift+7,101,9,12,.68],[shift-17,88,12,14,.42],[shift+18,89,13,12,-.30]]){
     // V15: no repeated steep rock-face drapes on the same continuous hill.
     // The coherent bedrock mesh carries the full geological form.
   }
   // Actual shoreline rock beds follow shoreline grade, embedded behind physical tide-line rubble.
   for(const [i,x,z,ry,wx,wz] of [[0,-54,50,-.41,13,20],[1,54,59,.57,13,18]]){
     yield* drape('coast_rocks_03',i,x,z,wx,wz,ry,1.25,true);
   }
 }else{
 // Three continuous fracture exposures cut into the slope at different elevations, anchored
 // by shared ground samples. Asymmetric boundaries track a coherent inclined stratum.
 for(let sheet=0;sheet<3;sheet++){
   let pp=[],uv=[],idx=[],nx=20,nz=15,xc=(B?12:-10)+(sheet-1)*16,zc=89+sheet*4;
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
     let u=i/nx,v=j/nz,x=xc+(u-.5)*(sheet===1?25:22)*(0.74+.26*Math.sin(v*Math.PI))+2.8*Math.sin(v*4+sheet),z=zc+(v-.5)*30+2.4*Math.sin(u*5+sheet);
     let q=surface(x,z,false,true),edge=Math.sin(Math.PI*u)*Math.sin(Math.PI*v),amp=Math.pow(Math.max(0,edge),.64);
     let joints=noise2(x*.23+sheet,z*.24+16),vein=.63*Math.sin((z+.38*x)*1.65);
     let y=(q?.y??0)-.10+amp*(.25+1.2*joints+.48*vein);pp.push(x,y,z);uv.push(x*.5,z*.5);
     if(j<nz&&i<nx){let k=j*(nx+1)+i,kk=k+nx+1;if((i+j)%2)idx.push(k,kk,k+1,k+1,kk,kk+1);else idx.push(k,kk,kk+1,k,kk+1,k+1);}
   }
   let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo=geo.toNonIndexed();geo.computeVertexNormals();mesh(geo,rockMats[sheet%2],'V3 connected exposed fracture face');
 }
 // Bedrock buttresses arranged along contact ridges and cleavage planes, not isolated object scatters.
 for(let j=0;j<10;j++){let x0=(B?9:-9)+(j-4.5)*4.1,z0=86+6*Math.cos(j*.41);for(let k=0;k<4;k++){let x=x0+k*.8,z=z0+k*5.1,q=surface(x,z);if(!q||q.y<5)continue;let h=rr(2.5,4.8)*(k/4+.65),r=rr(2.4,4.2);frac(x,z,r,h,r*rr(.85,1.25),j*7+k,j*.21);}}
 }
 // Sidewall outcrops and scree follow a continuous eroded land-to-water flank. Keep settlements untouched.
 for(let sy of [-1,1])for(let k=0;k<12;k++){let t=k/11,x=sy*(48+11*Math.sin(t*Math.PI))+rr(-1,1),z=46+49*t;let q=surface(x,z);if(!q||q.y<.14)continue;let m=rr(1.1,2.8);frac(x,z,m,rr(.8,2.8),m*1.2,k+sy+9,-sy*.52);}
 // Real tide line: larger sea-smoothed rock ribs behind mid-sized beach rubble, smaller chips further outward,
 // low enough to break surface at waterline. Central wharf bridge remains clear.
 for(let j=0;j<88;j++){let a=j*Math.PI*2/88,rad=shore(a)*rr(.89,.99),x=Math.cos(a)*w*rad,z=cy+Math.sin(a)*d*rad;if(z<36&&Math.abs(x)<35)continue;let q=surface(x,z);if(!q)continue;let scale=rr(.65,1.75);frac(x,z,scale,scale*.79,scale*1.1,j,a*.51);for(let k=0;k<2;k++){let xx=x+rr(-2,2),zz=z+rr(-2,2);frac(xx,zz,scale*.4,scale*.25,scale*.5,j+k+2,a+k*.63);}}
}
// All primary walking surfaces are explicitly constructed. No whole island rescale.
// deckAt top is exactly y (local A/B datum), with piles extending to actual terrain or the bedrock base.
// Physical board and pile finish for the four S1 actual working timber
// platforms. Separate from terrain face-normal experiments and water shader.
// The squared boards are closely laid (freight deck), with actual 1-mm
// real 3.4mm V-groove chamfered joints with 5–6mm arrises, continuous full-width support below, with sub-millimetre compressed edge contact accounting for instance precision, not a painted flat slab.
function v17TimberBoardGeo(shortEnd=false){
 const key=shortEnd?'__v17WharfBoardShortEnd':'__v17WharfBoard';if(cache[key])return cache[key];
 // A 90 mm actual wharf board has the same 3.42 mm deep eased top.
 // Short closing members need a wider eased END (>=5.6 mm at 1.25m),
 // otherwise scaling the same mesh creates an accidental 52° wood edge.
 // This is geometry, not a walk-support exception or hidden membrane.
 const p=[],idx=[],uv=[],vc=[],rings=[[-.5,.5,.5],[.462,.50002,.50008],[.5,shortEnd?.4955:.498,.472]];
 for(const [Y,X,Z] of rings)for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(u*X,Y,v*Z);uv.push(u*.5+.5,v*.5+.5);const t=Y>.48?1:Y>.40?.59:.68;vc.push(t,t,t*.97);}
 idx.push(0,1,2,0,2,3,8,10,9,8,11,10);
 for(let k=0;k<2;k++)for(let j=0;j<4;j++){let n=(j+1)%4,a=k*4+j,b=k*4+n,c=(k+1)*4+n,d=(k+1)*4+j;idx.push(a,d,c,a,c,b);}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(vc,3));geo.setIndex(idx);geo=geo.toNonIndexed();geo.computeVertexNormals();geo.computeBoundingBox();
 return cache[key]=geo;
}
const v17WharfMaterials=new Map();
function v17WharfTimber(name,board,frame={}){
 if(v17WharfMaterials.has(name))return v17WharfMaterials.get(name);
 const sea=B?-2.45:-1.25;
 const mat=new T.MeshStandardMaterial({name,color:board?0x635344:0x686356,roughness:board?.80:.84,metalness:0,vertexColors:board});
 mat.userData={ep07PBR:'v17WharfTimberMeters',ep07Texture:'v17WharfTimberMeters',physicalTile:true,board,sea,frame};
 // Shared source photo is loaded by the existing photoPlanks.apply pipeline.
 // Keep consistent uniforms even if first render precedes asynchronous decode.
 const ph={ready:{value:0},albedo:{value:null},normal:{value:null},roughness:{value:null}};
 const initialWood=board&&window.EP07V41CoastalMaterial?.woodMap(T);
 if(board)mat.userData.epWTPhotoUniforms=ph;
 // Coordinates are instance-relative for grain and physical member size;
 // local face positions are used only for actual tidal / joist placement.
 mat.onBeforeCompile=sh=>{
  sh.uniforms.epWTFrame={value:new T.Vector4(frame.joistStart??0,frame.joistSpacing??1,frame.front??0,frame.marine?1:0)};
  sh.uniforms.epWTSea={value:sea};
  if(board){sh.uniforms.epWTInitialPhoto={value:initialWood||null};sh.uniforms.epWTInitialReady={value:initialWood?1:0};sh.uniforms.epWTPhotoReady=ph.ready;sh.uniforms.epWTAlbedo=ph.albedo;sh.uniforms.epWTNormal=ph.normal;sh.uniforms.epWTRough=ph.roughness;}
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
   varying vec3 vWTPos,vWTPiece,vWTDims,vWTLocalNormal,vWTCenter;`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 wp=vec4(position,1.);vWTDims=vec3(1.);vWTCenter=vec3(0.);
   #ifdef USE_INSTANCING
   wp=instanceMatrix*wp;vWTDims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vWTCenter=instanceMatrix[3].xyz;
   #endif
   vWTPos=wp.xyz;vWTPiece=position;vWTLocalNormal=normal;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vWTPos,vWTPiece,vWTDims,vWTLocalNormal,vWTCenter;uniform vec4 epWTFrame;uniform float epWTSea;
   ${board?'uniform float epWTPhotoReady,epWTInitialReady;uniform sampler2D epWTAlbedo,epWTNormal,epWTRough,epWTInitialPhoto;':''}
   float wtHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float wtNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wtHash(i),wtHash(i+vec2(1.,0.)),f.x),mix(wtHash(i+vec2(0.,1.)),wtHash(i+vec2(1.,1.)),f.x),f.y);}
  `).replace('#include <map_fragment>',`
   vec3 wtP=vWTPiece*vWTDims,wtN=abs(normalize(vWTLocalNormal));
   float wtSeed=wtHash(floor(vWTCenter.xz*79.1)+vec2(floor(vWTCenter.y*31.0),7.8))*97.0;
   // Grain length is real member-local metres, cross grain in mm/cm.
   vec2 wtUV=${board?'vec2(wtP.x,wtN.y>wtN.z?wtP.z:wtP.y)':'vec2(wtP.y,wtN.x>wtN.z?wtP.z:wtP.x)'};
   float wtEnd=${board?'smoothstep(.64,.92,wtN.x)':'smoothstep(.64,.92,wtN.y)'};
   vec2 wtCross=${board?'wtP.zy':'wtP.xz'};
   float wtPix=max(length(dFdx(wtUV)),length(dFdy(wtUV)));
   float wtPixCross=max(abs(dFdx(wtUV.y)),abs(dFdy(wtUV.y)));
   float wtPixAlong=max(abs(dFdx(wtUV.x)),abs(dFdy(wtUV.x)));
   // Only extinguish fibre when its CROSS-grain footprint exceeds feature
   // width. A foreshortened along-grain metre is not a cross-grain metre.
   float wtFine=(1.-smoothstep(.0015,.013,wtPixCross))*(1.-smoothstep(.08,.35,wtPixAlong));
   float wtGrainVis=(1.-smoothstep(.012,.065,wtPixCross))*(1.-smoothstep(.18,.65,wtPixAlong));
   float wtBroad=wtNoise(vec2(wtUV.x*.63,wtUV.y*7.2)+wtSeed);
   float wtFibre=mix(.5,wtNoise(vec2(wtUV.x*5.5,wtUV.y*178.0+wtNoise(vec2(wtUV.x*.71,wtUV.y*8.5)+wtSeed)*1.8)+wtSeed),wtFine);
   float wtEarly=mix(.5,wtNoise(vec2(wtUV.x*1.35,wtUV.y*53.0+2.6*wtNoise(vec2(wtUV.x*.64,wtUV.y*9.0)+wtSeed))+wtSeed),wtGrainVis);
   float wtRing=mix(.5,wtNoise(vec2(length(wtCross+vec2(.038,-.034))*69.,wtSeed)),wtGrainVis);
   float wtWood=mix(wtEarly,wtRing,wtEnd);
   float wtFiss=smoothstep(.78,.95,wtNoise(vec2(wtUV.x*1.1,wtUV.y*115.)+wtSeed))*wtGrainVis;
   // Covered lower side and sun-exposed top have different weathering.
   float wtTop=${board?'smoothstep(.55,.87,vWTLocalNormal.y)':'0.0'};
   float wtTide=0.0,wtSalt=0.0;
   ${board?`
   // Quay top lies 1.25/2.45m above the actual Y0 sea: no fictitious
   // continuous submerged band on it. Weak wind splash only at its front.
   float edgeD=abs(vWTPos.z-epWTFrame.z);
   float airGap=max(0.,vWTPos.y-epWTSea);
   wtTide=.22*epWTFrame.w*exp(-edgeD*1.8-airGap*.65)*(.45+.55*wtBroad)*wtTop;
   wtSalt=(.25+.23*wtBroad)*(.40+.60*wtTop);
   `:`
   float tideY=epWTSea+.045*(wtNoise(vec2(vWTPos.x*3.9,vWTPos.z*3.9))-.5);
   wtTide=1.-smoothstep(tideY-.08,tideY+.29,vWTPos.y);
   // Sea spray just above wet line, not the whole lower structure.
   wtSalt=(1.-smoothstep(.08,.38,abs(vWTPos.y-tideY-.24)))*(1.-wtTide*.6)*(.5+.5*wtBroad);
   `}
   float wtShade=(.92+.14*(wtHash(vec2(wtSeed,2.2))-.5)+.23*(wtWood-.5)+.13*(wtFibre-.5)+.18*(wtBroad-.5)-.15*wtFiss)*(1.-.42*wtTide);
   vec3 wtColor=diffuseColor.rgb*wtShade;
   // UV/wind-exposed cellulosic surface lighter/less chromatic, wet pores
   // darker. Still dielectric wood, not artificially metallic.
   wtColor=mix(wtColor,vec3(.32,.32,.285)*(.83+.20*wtBroad),wtSalt*.12);
   float wtHeight=.0011*(wtWood-.5)+.00035*(wtFibre-.5)-.0013*wtFiss;
   float wtR=clamp(.86+.07*wtFiss+.11*wtSalt-.34*wtTide-.075*wtTop*(.5+.5*wtBroad),.43,.97);
   ${board?`
   // Original CC0 2m photo has seven adjacent real boards; use six safe interiors. Sample only
   // a verified interior strip of ONE photographed board per actual
   // 0.215m member, so no photographed seam duplicates physical joints.
   float wtBoardId=floor(wtHash(vec2(wtSeed,13.9))*6.);
   float wtPhotoU=wtBoardId<.5?.09453125:wtBoardId<1.5?.2390625:wtBoardId<2.5?.38515625:wtBoardId<3.5?.528125:wtBoardId<4.5?.66796875:.80859375;
   // Source grain runs image V; actual board grain runs local X. 2m/m
   // capture scale, independent continuous along-board offset. Whole
   // photo's u seams cannot enter the selected interior strip.
   vec2 wtPhotoUV=vec2(wtPhotoU+wtUV.y*.5,wtUV.x*.5+wtHash(vec2(wtSeed,21.7))*4.0);
   float wtPhotoWeight=epWTPhotoReady*(1.-wtEnd);
   float initWeight=epWTInitialReady*(1.-wtEnd)*(1.-epWTPhotoReady);
   if(initWeight>.001){vec4 firstWood=texture2D(epWTInitialPhoto,wtPhotoUV);float initialTone=.81+.38*wtHash(vec2(wtSeed,2.2));wtColor=mix(wtColor,firstWood.rgb*vec3(1.12,1.08,1.05)*initialTone*(1.-.39*wtTide),initWeight);wtR=mix(wtR,clamp(firstWood.a+.08-.24*wtTide,.46,.96),initWeight);}
   if(wtPhotoWeight>.001){
    vec3 photo=texture2D(epWTAlbedo,wtPhotoUV).rgb;
    float boardTone=.88+.23*wtHash(vec2(wtSeed,2.2));
    vec3 photoCol=photo*vec3(1.11,1.075,1.035)*boardTone*(1.-.39*wtTide);
    photoCol=mix(photoCol,vec3(dot(photoCol,vec3(.2126,.7152,.0722)))*vec3(1.01,1.025,1.04),wtSalt*.10);
    wtColor=mix(wtColor,photoCol,wtPhotoWeight);
    wtR=mix(wtR,clamp(texture2D(epWTRough,wtPhotoUV).g+.06+.09*wtSalt-.24*wtTide,.46,.96),wtPhotoWeight);
   }
   // Moisture/dirt catches in the actual narrow chamfer. No extra
   // broad black seam or fake physical gap.
   float wtEdge=min(vWTDims.z*.5-abs(wtP.z),vWTDims.x*.5-abs(wtP.x));
   float wtEdgeAA=max(.0008,min(.009,wtPixCross));
   float wtEdgeSoil=(1.-smoothstep(.0012,.0062+wtEdgeAA,wtEdge))*min(1.,.003/max(.003,wtEdgeAA))*wtTop;
   // Per-real-board weathering, visible even with the original deferred
   // photo active. Salt-grey worn patches and joints reveal actual member size.
   float memberTone=.72+.49*wtHash(vec2(wtSeed,2.2));
   float memberSalt=smoothstep(.48,.82,wtBroad)*wtTop;
   wtColor*=memberTone;
   wtColor=mix(wtColor,vec3(.28,.27,.23)*(.85+.28*wtBroad),.25*wtTop+.17*memberSalt);
   wtColor*=1.-.47*wtEdgeSoil;
   // Flush old countersunk fixing marks only at true existing joist
   // centres. Pair across plank width at actual ±0.30 board fraction.
   float wc=fract((vWTPos.x-epWTFrame.x)/max(.001,epWTFrame.y)+.5)-.5;
   float wx=wc*epWTFrame.y-sign(wtP.z)*.012;
   float wz=abs(wtP.z)-vWTDims.z*.30;
   float wd=length(vec2(wx,wz));
   float wa=max(.001,wtPix*.75);
   float pin=(1.-smoothstep(.004-wa,.006+wa,wd))*wtGrainVis*wtTop;
   float stain=(1.-smoothstep(.006,.022,wd))*wtGrainVis*wtTop;
   wtColor*=1.-.13*stain;
   wtColor=mix(wtColor,vec3(.10,.12,.115),pin*.72);
   wtHeight-=.00065*pin;wtR=mix(wtR,.73,pin*.65);
   `:''}
   diffuseColor.rgb=wtColor;
  `).replace('#include <roughnessmap_fragment>','float roughnessFactor=wtR;')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     ${board?`
     // Derivative cotangent frame follows source V along actual long axis
     // and source U across the real board. Independent of world flip.
     {vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition),q1p=cross(q1,normal),q0p=cross(normal,q0);
     vec2 d0=dFdx(wtPhotoUV),d1=dFdy(wtPhotoUV);
     vec3 t=q1p*d0.x+q0p*d1.x,b=q1p*d0.y+q0p*d1.y;
     float scale=inversesqrt(max(1.e-10,max(dot(t,t),dot(b,b))));
     if(wtPhotoWeight>.001){
      vec3 nm=texture2D(epWTNormal,wtPhotoUV).xyz*2.-1.;
      nm.xy*=.46*wtPhotoWeight;normal=normalize(t*scale*nm.x+b*scale*nm.y+normal*nm.z);
     }}`:''}
     vec3 wtV=-vViewPosition,wtA=cross(dFdy(wtV),normal),wtB=cross(normal,dFdx(wtV));
     float wtDet=dot(dFdx(wtV),wtA);
     normal=normalize(max(abs(wtDet),1.e-8)*normal-sign(wtDet)*(dFdx(wtHeight)*wtA+dFdy(wtHeight)*wtB));`);
 };
 // Two shader programs, with true per-material tide/joist uniforms.
 mat.customProgramCacheKey=()=> 'EP07V17WharfTimberPhotoStripV2:'+(board?'board':'pile');
 v17WharfMaterials.set(name,mat);return mat;
}
function deckAt(x,z,wx,wz,y=0,wood=false,finish=null){let top=finish||(wood?m.wood:(s===2?chalkFinish('paving'):(s===4||s===6)?portPaving():m.wet));
 // V16 island1 working waterfront, only main quay and the three village
 // benches. Their old 0.37m solid timber block was a display podium with
 // unsupported 9–12m spans. Keep the identical walkable top but form an
 // actual drained pile/beam/joist structure underneath. No walkway growth.
 const framed=s===1&&wood&&((z===24.5&&wx===46)||[37.15,37.5,51.9].includes(z)&&wx>=14.8);
 if(framed){
  const raw=coastalFinish('pile'),wet=coastalFinish('wet'),sea=B?-2.45:-1.25;
  const nx=Math.ceil((wx-.88)/3.25),nz=Math.ceil((wz-.88)/2.65);
  const rowX=Array.from({length:nx+1},(_,i)=>x-wx/2+.44+(wx-.88)*i/nx);
  const rowZ=Array.from({length:nz+1},(_,i)=>z-wz/2+.44+(wz-.88)*i/nz);
  // Horizontal timber decking transfers into transverse joists every 0.64m,
  // then longitudinal girders at most 2.65m apart, 3.25m pier spans.
  let NJ=Math.ceil((wx-.12)/.64),j0=x-wx/2+.06,jStep=(wx-.12)/NJ;
  const boardMat=v17WharfTimber('S1 V17 true fitted wharf boards '+z,true,{front:z-wz/2,marine:z===24.5,joistStart:j0,joistSpacing:jStep});
  const pileMat=v17WharfTimber('S1 V17 continuous wet timber posts '+(B?'B':'A'),false);
  const boardGeo=v17TimberBoardGeo(),rows=Math.ceil(wz/.215),bw=wz/rows,loX=x-wx/2,hiX=x+wx/2;
  // End seams lie directly over real existing joists; rows stagger butt
  // ends, with each segment spanning at least two joist intervals.
  // Close-fitted squared timber is intentional for this small freight
  // quay: there is no false invisible support membrane beneath holes.
  for(let j=0;j<rows;j++){
   let X=loX,idx=0,lastJ=0;
   while(X<hiX-.00001){
    const span=4+(j*3+idx*5)%3;
    let next=lastJ+span;
    if(NJ-next<2)next=NJ;
    const end=next===NJ?hiX:j0+next*jStep;
    const age=noise2(j*.87+idx*2.1,z*.41+X*.26),weather=noise2(j*.23+z*.19,idx*.36+X*.12);
    // One actual member, one real aged-board tone. Per-instance color
    // remains visible in every renderer quality even before photo decode.
    const tint=new T.Color().setRGB(.68+.67*age,.69+.61*age+.06*weather,.64+.58*age+.09*weather);
    inst(end-X<2.19?v17TimberBoardGeo(true):boardGeo,boardMat,(X+end)/2,y-.045,z-wz/2+(j+.5)*bw,end-X,.09,bw,new T.Quaternion(),tint);
    X=end;idx++;lastJ=next;
   }
  }
  for(let i=0;i<=NJ;i++)box(j0+jStep*i,y-.20,z,.104,.22,wz-.11,raw);
  for(let Z of rowZ)box(x,y-.38,Z,wx-.10,.17,.225,raw);
  // Header closes only the board ends, not the full depth of the subfloor.
  for(let Z of [z-wz/2+.075,z+wz/2-.075])box(x,y-.18,Z,wx,.18,.135,raw);
  for(let X of [x-wx/2+.075,x+wx/2-.075])box(X,y-.18,z,.135,.18,wz,raw);
  for(let Z of rowZ)for(let X of rowX){
   const q=surface(X,Z,false,true),ground=q?.y??(B?-3.2:-2.8);
   const low=Math.min(ground-.10,y-.56),high=y-.465;
   box(X,(low+high)/2,Z,.28,high-low,.28,pileMat);
   if(ground>sea+.36&&high-ground>.12){
    // Isolated dry stone/concrete pier socket, real post bearing; not a
    // solid retaining wall trapping water beneath a marine platform.
    const bot=ground-.09,end=Math.min(high-.04,ground+.12);
    if(end>bot+.03)box(X,(bot+end)/2,Z,.43,end-bot,.43,m.stone);
   }
   // A continuous real 280mm post crosses the tidal elevation; the wet
   // material on the same surface replaces the old overlapping 286mm
   // coloured sleeve. No abrupt geometry change at the tide mark.
  }
  // Longitudinal lateral braces only at the seaward row, high enough to
  // contact the upper girder. Every brace terminates on a real post.
  for(let i=0;i<nx;i+=2){
   let A=rowX[i],B0=rowX[i+1],Z=rowZ[0],low=Math.min(surface(A,Z,false,true)?.y??-2.8,y-.78);
   if(y-.48-low>.23)beam([A,low+.12,Z],[B0,y-.48,Z],.105,raw);
  }
  // Actual board joints above replace old raised 0.72m false seams.
  return;
 }
 // S4 selector pocket in the bearing wall. Preserve the 90 mm continuous
 // wear course. The lower face reverses x as well as gravity.
 if(s===4&&wx===132&&z===24.5){
  let x0=B?-2.94:.88,x1=B?-.88:2.94;
  for(const [a,b,z0,z1] of [[-66,x0,20,29],[x1,66,20,29],[x0,x1,20.88,29]])
   box((a+b)/2,y-.275,(z0+z1)/2,b-a,.37,z1-z0,portMasonry());
  for(const t of [x0+.045,x1-.045])box(t,y-.165,20.44,.09,.15,.88,m.iron);
 }else box(x,y-.275,z,wx,.37,wz,wood?(s===1?coastalFinish("pile"):m.darkwood):(s===4||s===6)?portMasonry():m.stone);box(x,y-.045,z,wx,.09,wz,top);
 for(let j=1;j<wz;j+=wood?.72:2.4)box(x,y+.004,z-wz/2+j,wx,.008,.014,wood?m.darkwood:m.stone);
 for(let i=-wx/2+.55;i<wx/2;i+=3.3)for(let zz of [z-wz/2+.43,z+wz/2-.43]){let q=surface(x+i,zz),gy=q?Math.min(q.y,y-.55):B?-3.2:-2.8,ht=Math.max(.34,y-.25-gy+.12);box(x+i,y-.25-ht*.5,zz,.31,ht,.31,wood?(s===1?coastalFinish("pile"):m.darkwood):m.stone);if(s===1&&wood&&gy<(B?-2.45:-1.25)+.35){let wetTop=Math.min(y-.25,(B?-2.45:-1.25)+.35);if(wetTop>gy)box(x+i,(wetTop+gy)*.5,zz,.318,wetTop-gy,.318,coastalFinish("wet"));}}
 if(wood)for(let i=-wx/2+.6;i<wx/2-2.2;i+=3.3){let zz=z-wz/2+.48,q=surface(x+i,zz),low=q?Math.min(q.y-.10,y-.7):B?-3.2:-2.8;beam([x+i,low,zz],[x+i+2.0,y-.35,zz],.125,m.darkwood);}}
function walk(a,b,width=2.8,wood=false,rails=false,finish=null){let aa=new T.Vector3(...a),bb=new T.Vector3(...b),v=bb.clone().sub(aa),len=v.length();if(len<.05)return;let center=aa.clone().add(bb).multiplyScalar(.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),v.normalize()),offset=new T.Vector3(0,-.155,0).applyQuaternion(q);center.add(offset);inst(bx,wood?m.darkwood:(s===4||s===6)?portMasonry():m.stone,center.x,center.y,center.z,width,.17,len+.014,q);
 let upv=new T.Vector3(0,.120,0).applyQuaternion(q);let c=center.clone().add(upv);inst(bx,finish||(wood?m.wood:(s===2?chalkFinish('paving'):(s===4||s===6)?portPaving():m.wet)),c.x,c.y,c.z,width,.07,len+.014,q);
 let dx=b[0]-a[0],dz=b[2]-a[2],ll=Math.hypot(dx,dz),nx=-dz/ll,nz=dx/ll;for(let i=0;i<=Math.ceil(len/2.4);i++){let f=i/Math.ceil(len/2.4),xx=mix(a[0],b[0],f),yy=mix(a[1],b[1],f),zz=mix(a[2],b[2],f);for(let sign of [-1,1]){let sx=xx+nx*(width*.5-.13)*sign,sz=zz+nz*(width*.5-.13)*sign,q0=surface(sx,sz),low=q0?Math.min(q0.y-.12,yy-.43):B?-3.2:-2.8;let ht=yy-.13-low;box(sx,low+ht*.5,sz,.24,ht,.24,wood?m.darkwood:m.concrete);if(rails)pipe([sx,yy,sz],[sx,yy+1.02,sz],.045,m.iron);}}
 if(rails)for(let sign of [-1,1])for(let hh of [.50,1.02])pipe([a[0]+nx*(width*.5-.13)*sign,a[1]+hh,a[2]+nz*(width*.5-.13)*sign],[b[0]+nx*(width*.5-.13)*sign,b[1]+hh,b[2]+nz*(width*.5-.13)*sign],.035,m.iron);
}
function retaining(x,z,wid,dep,top){let q=surface(x,z),low=q?Math.min(q.y-.18,top-.4):-1.6;let ht=top-low;box(x,low+ht*.5,z,wid,ht,dep,m.stone);box(x,top-.085,z,wid+.05,.17,dep+.05,m.concrete);}
function foundation(x,z,ww,dd,y){let q=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([a,b])=>surface(x+a*ww*.46,z+b*dd*.46)?.y??-.25);let low=Math.min(...q,y-.25),ht=y-low;box(x,low+ht*.5-.10,z,ww+.15,ht+.20,dd+.15,m.stone);}
function openWall(x0,x1,y0,y1,z,d,mat,holes){let cur=x0;for(let o of holes.sort((a,b)=>a[0]-b[0])){let [a,b,lo,hi]=o;if(a-cur>.001)box((a+cur)/2,(y0+y1)/2,z,a-cur,y1-y0,d,mat);if(lo>y0+.001)box((a+b)/2,(y0+lo)/2,z,b-a,lo-y0,d,mat);if(y1-hi>.001)box((a+b)/2,(hi+y1)/2,z,b-a,y1-hi,d,mat);cur=b;}if(x1-cur>.001)box((cur+x1)/2,(y0+y1)/2,z,x1-cur,y1-y0,d,mat);}
function trimWindow(x,y,z,wid,ht,lit=false){box(x,y,z-.015,wid,ht,.025,lit?m.lit:m.glass);for(let a of [-1,1]){box(x+a*wid*.5,y,z-.065,.075,ht+.13,.105,m.frame);box(x,y+a*ht*.5,z-.065,wid+.15,.075,.105,m.frame);}box(x,y,z-.068,.045,ht,.10,m.frame);box(x,y-ht*.5-.06,z-.09,wid+.20,.07,.21,m.lightwood);}
function stairUp(x,z,width,from,to,nOverride){let rise=to-from,n=nOverride||Math.max(1,Math.ceil(rise/.17)),r=rise/n,t=.30;
 for(let i=0;i<n;i++){let y=from+(i+1)*r;box(x,(from+y)/2,z+(i+.5)*t,width,y-from,t+.006,s===1?coastalFinish('pile'):m.stone);box(x,y-.028,z+(i+.5)*t,width+.035,.056,t+.025,s===1?coastalFinish('deck'):m.concrete);}
 for(let side of [-1,1]){let X=x+side*(width/2-.08);for(let i=0;i<=n;i+=Math.max(1,Math.floor(n/4))){let y=from+Math.min(i+1,n)*r;if(s===1)beam([X,y,z+i*t],[X,y+.99,z+i*t],.085,coastalFinish('trim'));else pipe([X,y,z+i*t],[X,y+.99,z+i*t],.04,m.iron);}if(s===1)beam([X,from+.99,z],[X,to+.99,z+n*t],.09,coastalFinish('trim'));else pipe([X,from+.99,z],[X,to+.99,z+n*t],.045,m.iron);}
 return z+n*t;}
// Station 1 only: salt-aged coastal clapboard/batten/roof/deck materials at physical scale.
// Art-directed paint and grain are local procedural material assets, not photographic plates.
yield;
function coastalFinish(kind,variant=0){
 let key=(s===3?'netVillageV9:':s===1?'coastalS1V41:':'coastalV5:')+kind+':'+variant;if(cache[key])return cache[key];
 const palette={vertical:[0x918f83,0x968978,0x849187,0x96938a],horizontal:[0xa49a84,0x889892,0x8e8a7d,0xa39886],red:[0x99584a],slate:[0x545d59,0x626963,0x535d62],roofwood:[0x606961,0x525b57],deck:[0x9b8b74],pile:[0x62584a],trim:[0x626155,0x7b8579,0xa39b88],wet:[0x52594e]};
 const netPalette={vertical:[0x666a64,0x777266,0x5d6259,0x6a6e67],horizontal:[0x6a6256,0x686d67,0x727267,0x7a7468],red:[0x8c584b],slate:[0x454b48,0x525b59,0x4b5150],roofwood:[0x5c5851,0x515650]},chosen=s===3&&netPalette[kind]?netPalette[kind]:s===1?palette[kind]:({vertical:[0x6b6d66,0x716b60,0x5d655f,0x77736b],horizontal:[0x746d5c,0x656c68,0x66645c,0x80776a],red:[0x735047],slate:[0x464d4a,0x555b57,0x455051],roofwood:[0x515650,0x454d4a],deck:[0x8b8070],pile:[0x544e43],trim:[0x54544d,0x6d746a,0x8b8575],wet:[0x484e45]})[kind];const base=chosen[variant%chosen.length],m0=new T.MeshStandardMaterial({name:'EP07.CostalWorkshop.'+kind,color:base,roughness:kind==='wet'?.67:.90,metalness:0});
 m0.userData={ep07PBR:'coastalFinish',ep07Texture:'coastalFinish',physicalTile:true};
 if(!globalThis.document||ctx.renderer?.isSoftware38){return cache[key]=m0;}
 let texKey='coastalMap:'+kind;
 let texture=cache[texKey];
 const roof=kind==='slate'||kind==='roofwood',horizontal=kind==='horizontal',flat=kind==='deck'||roof,vertical=kind==='vertical'||kind==='red';
 const dim=roof?[1.8,1.65]:flat?[3.2,1.65]:horizontal?[3.2,1.6]:vertical?[1.45,3.2]:[1.0,2.4];
 if(!texture){let c=document.createElement('canvas');c.width=c.height=512;let a=c.getContext('2d'),im=a.createImageData(512,512),data=im.data;
  const role=roof?'roof':flat?'flat':horizontal?'horizontal':vertical?'vertical':'post';
  const pixels=ctx.coast48?.[role];
  if(pixels)im.data.set(pixels);else field48.paint(role,data);
a.putImageData(im,0,0);texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;cache[texKey]=texture;
 }
 m0.map=texture;
 m0.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n varying vec3 vCoastalP; varying vec3 vCoastalNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\n vec4 epC=vec4(position,1.); vec3 epN=normal;\n#ifdef USE_INSTANCING\n epC=instanceMatrix*epC; epN=mat3(instanceMatrix)*epN;\n#endif\n vCoastalP=epC.xyz; vCoastalNormal=normalize(epN);');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n varying vec3 vCoastalP; varying vec3 vCoastalNormal;').replace('#include <map_fragment>',`#ifdef USE_MAP
   vec3 cN=abs(normalize(vCoastalNormal)); vec2 cUv=${flat?'vCoastalP.xz':'cN.z>cN.x?vCoastalP.xy:vCoastalP.zy'};
   vec4 timber=texture2D(map,cUv/vec2(${dim[0].toFixed(2)},${dim[1].toFixed(2)}));
   diffuseColor*=timber;
   float boardRelief=.016*(timber.r-.5);
   #endif`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   #ifdef USE_MAP
   vec3 Bq0=dFdx(-vViewPosition),Bq1=dFdy(-vViewPosition),Br1=cross(Bq1,normal),Br2=cross(normal,Bq0);
   float Bd=dot(Bq0,Br1);normal=normalize(max(abs(Bd),1.e-8)*normal-sign(Bd)*(dFdx(boardRelief)*Br1+dFdy(boardRelief)*Br2));
   #endif`);
 };m0.customProgramCacheKey=()=> 'coastalFinishUV:'+Number(flat)+':'+dim.join('x');return cache[key]=m0;
}
// Near-camera sample houses only: physically overlapping slate courses, a
// continuous roof deck and real water-bearing surface. Each tile is an
// instanced shallow solid with metre dimensions, not a painted tile grid.
function sampleRoofCover(x,Y,z,U,V,rise,gableFront,under,deckMat){
 const half=gableFront?U:V,span=2*(gableFront?V:U),ang=Math.atan2(rise,half),L=Math.hypot(half,rise);
 const slate=cache.__sampleSlate||(cache.__sampleSlate=new T.MeshStandardMaterial({name:'EP07 worn natural slate roof',color:0x535b55,roughness:.89,metalness:0}));
 slate.userData={ep07PBR:'sampleRoofSlate',ep07Texture:'sampleRoofSlate',physicalTile:true};
 const tileGeo=cache.__sampleSlateTile||(cache.__sampleSlateTile=(()=>{let sh=new T.Shape();[[-.50,-.47],[.46,-.50],[.50,-.42],[.50,.45],[.43,.50],[-.47,.50],[-.50,.43]].forEach((p,i)=>i?sh.lineTo(...p):sh.moveTo(...p));sh.closePath();let g=new T.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false,curveSegments:1,steps:1});g.rotateX(-Math.PI/2);g.translate(0,-.5,0);g.computeVertexNormals();return g})());
 for(const side of [-1,1]){
  const rot=new T.Quaternion().setFromEuler(new T.Euler(gableFront?0:side*ang,0,gableFront?-side*ang:0));
  const norm=new T.Vector3(0,1,0).applyQuaternion(rot);
  const P=(u,v,offset)=>new T.Vector3(gableFront?x+side*half*(1-u):x+v,Y+rise*u,gableFront?z+v:z+side*half*(1-u)).addScaledVector(norm,offset);
  if(under){const c=P(.5,0,-.055);inst(bx,deckMat,c.x,c.y,c.z,gableFront?L:span,.104,gableFront?span:L,rot);}
  const rows=Math.ceil(L/.28),step=L/rows;const beta=Math.atan(.016/step),tileRot=new T.Quaternion().setFromEuler(new T.Euler(gableFront?0:side*(ang-beta),0,gableFront?-side*(ang-beta):0));
  for(let i=0;i<rows;i++){
   const start=i*step,end=Math.min(L,(i+1)*step+.065),len=end-start,u=(start+end)*.5/L;
   let j=0;for(let along=-span*.5+.012;along<span*.5-.024;j++){
    const wid=Math.min((j===0&&i%2?.23:.39)+.13*noise2(i*.81+j*.37+17,x*.19+z*.07),span*.5-.012-along);
    if(wid>.035){
     const wear=noise2(x*.17+i*.31,z*.13+j*.43),salts=smooth(.58,.84,noise2(i*.18+j*.07+x*.03,z*.1+j*.21));
     const c=P(u,along+wid*.5,(under?.00:.0675)+.011+.003*wear),th=.014+.004*wear;
     const tint=new T.Color().setRGB(.78+.22*wear+.06*salts,.80+.20*wear+.035*salts,.82+.18*wear);
     inst(tileGeo,slate,c.x,c.y,c.z,gableFront?len:wid-.004,th,gableFront?wid-.004:len,tileRot,tint);
    }
    along+=wid;
   }
  }
 }
}
function sampleWallWeather(base,x,z,Y,H,wood){
 const key='nearWallV10:'+x+':'+z+':'+Y+':'+wood;if(cache[key])return cache[key];
 const mat=base.clone(),orig=base.onBeforeCompile,baseKey=base.customProgramCacheKey();
 mat.name=base.name+' physical base and eave moisture';mat.userData={...base.userData,ep07NearWetFinish:true};
 mat.onBeforeCompile=(sh,r)=>{
  orig.call(base,sh,r);
  const token=wood?'diffuseColor*=timber;':'diffuseColor*=finish;';
  const pos=wood?'vCoastalP':'vChalkP',uv=wood?'cUv':'clUv';
  const paint=token+'\n float wallHeight='+pos+'.y-'+Y.toFixed(4)+';float runoff=texture2D(map,'+uv+'/vec2(4.8,3.6)+vec2(.12,.43)).r;\n float dampBase=(1.0-smoothstep(.15,.95,wallHeight))*(.62+.38*(1.0-runoff));float eaves=smoothstep('+Math.max(1.8,H-.7).toFixed(4)+','+Math.max(2.2,H-.21).toFixed(4)+',wallHeight)*(1.0-smoothstep(.56,.83,runoff));float actualWet=max(dampBase*.73,eaves*.40);\n diffuseColor.rgb*=mix(vec3(1.0),vec3('+(wood?'.62,.70,.66':'.67,.73,.67')+'),actualWet);';
  sh.fragmentShader=sh.fragmentShader.replace(token,paint).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n#ifdef USE_MAP\n roughnessFactor*=mix(1.0,.79,actualWet);\n#endif');
 };
 mat.customProgramCacheKey=()=>baseKey+'-sampleMoisture:'+Y.toFixed(3)+':'+H.toFixed(3)+':'+wood;
 return cache[key]=mat;
}
function coastalHouse(x,z,ww,dd,H,style,ground,stilt,gableFront,accent){
 const oldH=H,slot=s===1?(z<50?(x<-15?0:x<0?1:x<15?2:3):(x<-5?4:x<5?5:6)):-1;
 // Inherited two-storey homes keep exact ceiling and stair geometry.
 // Other original cottages are distinct compact single-storey forms rather
 // than almost equal-height tall display blocks. Ground/footprint unchanged.
 if(s===1&&H<=4.9)H=[3.68,3.12,3.68,3.28,3.75,3.64,3.40][slot];
 const y=ground+stilt,front=z-dd/2,back=z+dd/2,D=.18,dx=x-ww*.25,wwin=Math.min(1.24,ww*.23),wx=x+ww*.23;
 const heroWood=s===1&&x<-17&&x>-22&&z<48;const hash=Math.abs(Math.round(x*17+z*11)),v=hash%4,tall=H>4.9,boardKind=v===1?'horizontal':'vertical',wallBase=coastalFinish(style==='red'?'red':boardKind,v),wall=heroWood?sampleWallWeather(wallBase,x,z,y,H,true):wallBase,trim=coastalFinish('trim',v%3),pile=coastalFinish('pile'),wet=coastalFinish('wet'),roofMat=coastalFinish(v===3?'roofwood':'slate',v%3);
 let upstairs=null;let glazing=cache.__coastalGlass;if(!glazing){glazing=cache.__coastalGlass=new T.MeshPhysicalMaterial({name:'coastal sealed glazing',color:0x98a7a2,roughness:.17,metalness:.05,transparent:true,opacity:.50,depthWrite:false,side:T.DoubleSide,ior:1.5,envMapIntensity:.55});glazing.userData={ep07Glass:true};}
 // Local footing precise to actual terrain; wet timber socks are part of the same vertical pile, not decals.
 if(stilt>.1){for(let xo of [-ww*.39,ww*.39])for(let zo of [-dd*.35,dd*.35]){let sx=x+xo,sz=z+zo,q=surface(sx,sz,false,true),gy=q?Math.min(q.y-.10,ground-.22):-2.8,height=y-gy,wetH=Math.min(.55,height*.42);box(sx,gy+height*.5,sz,.27,height,.27,pile);box(sx,gy+wetH*.5,sz,.282,wetH,.282,wet);beam([sx,gy+.2,sz],[x+xo*.4,y-.13,z-zo],.13,pile);}}
 else foundation(x,z,ww,dd,y+.05);
 if(heroWood&&stilt>.1){
  // Real transverse bearing beams across the existing four posts; stone
  // sockets sit at surveyed terrain contact, clear of the door and stairs.
  for(const zo of [-dd*.35,dd*.35]){
   box(x,y-.195,z+zo,ww*.85,.19,.24,pile);
   for(const xo of [-ww*.39,ww*.39]){
    const sx=x+xo,sz=z+zo,q=surface(sx,sz,false,true)?.y??ground-.22,top=Math.min(y-.31,q+.115),bot=Math.min(q-.09,top-.11);
    box(sx,(bot+top)*.5,sz,.45,top-bot,.45,m.stone);
    box(sx,top-.026,sz,.37,.052,.37,m.stone);
   }
  }
 }
 box(x,y-.05,z,ww+.18,.20,dd+.17,pile);
 // All openings are cut in real wall shells: horizontal dimension is h-axis, depth is normal-axis.
 function wallFace(axis,pos,lo,hi,Y0,Y1,holes){let cur=lo;const part=(a,b,c,d)=>{if(b-a<.001||d-c<.001)return;if(axis==='z')box((a+b)/2,(c+d)/2,pos,b-a,d-c,D,wall);else box(pos,(c+d)/2,(a+b)/2,D,d-c,b-a,wall);};for(let [a,b,l,u] of holes.slice().sort((a,b)=>a[0]-b[0])){part(cur,a,Y0,Y1);part(a,b,Y0,l);part(a,b,u,Y1);cur=b;}part(cur,hi,Y0,Y1);}
 function paneAt(axis,pos,sign,c,cy,w,h,gl=true,center=true){const Q=(u,Y,deep,a,b,d,mat)=>axis==='z'?box(u,Y,pos+sign*deep,a,b,d,mat):box(pos+sign*deep,Y,u,d,b,a,mat);
  // Real recessed glass and jamb: wall exterior +/-D/2; pane at center; frame front at exterior edge.
  Q(c,cy,0,w,h,.018,gl?glazing:trim);for(let side of [-1,1]){Q(c+side*(w/2+.035),cy,.10,.085,h+.17,.13,trim);Q(c,cy+side*(h/2+.035),.10,w+.14,.085,.13,trim);}if(center)Q(c,cy,.105,.042,h,.105,trim);
  Q(c,cy-h/2-.075,.14,w+.20,.072,.24,trim);
  if(heroWood){for(let d of [-1,1]){Q(c+d*(w*.5-.01),cy,0,.020,h,.17,trim);Q(c,cy+d*(h*.5-.01),0,w,.020,.17,trim);}}
 }
 const lowHoles=[[dx-.46,dx+.46,y+.05,y+1.97],[wx-wwin/2,wx+wwin/2,y+1.02,y+2.13]];
 wallFace('z',front,x-ww/2,x+ww/2,y+.05,tall?y+2.8:y+H,lowHoles);paneAt('z',front,-1,wx,y+1.575,wwin,1.11,true,v!==2);
 // Door leaf remains open to interior as in original; no changes to floor/threshold/approach.
 for(let a of [-1,1])box(dx+a*.49,y+1.0,front-.04,.10,2.02,.18,trim);
 box(dx,y+2.01,front-.04,1.06,.09,.18,trim);box(dx-.42,y+1.03,front+.43,.065,1.86,.83,pile);box(dx-.42,y+1.07,front+.73,.10,.08,.06,m.steel);
 if(s===1&&!tall&&[0,1,3,4,6].includes(slot)){
   // Open sided entrance shelter: roof projects only 0.54–0.85m from
   // the existing home face, supported by a wall ledger and kneebraces.
   const depth=slot===1?.83:slot===4?.72:.54,wide=slot===1?1.76:1.52,drop=.22*depth,YY=y+2.43,ang=Math.atan2(drop,depth);
   box(dx,YY-drop*.5,front-depth*.5,wide,.105,Math.hypot(drop,depth),roofMat,0,-ang,0);
   box(dx,YY-.11,front-.12,wide,.14,.18,pile);box(dx,YY-drop-.055,front-depth,wide,.115,.08,trim);
   for(let side of [-1,1]){
    const XX=dx+side*(wide*.5-.10);beam([XX,YY-.36,front-.12],[XX,YY-drop-.075,front-depth+.06],.075,pile);
   }
 }
 if(s===1&&!tall&&(slot===0||slot===3||slot===6)){
   // Existing window gains a genuine open storm shutter, hinged out against the
   // load-bearing wall; never overlaps the real clear glazing.
   for(let side of [-1,1]){
    const XX=wx+side*(wwin*.5+.20);box(XX,y+1.575,front-.145,.32,1.10,.075,trim);
    for(let hy of [-.36,.36])box(XX,y+1.575+hy,front-.19,.30,.055,.024,pile);
   }
 }
 if(tall){const left=x-ww*.25,right=x+ww*.27;
  // Balcony has a real upper door vs V4 window opening above an inaccessible platform.
  if(s===1){
  // The original visible balcony had no real circulation: fixed glass in
  // the door opening and a completely solid 2.72m slab. For the two-storey
  // cottages, form a true upper opening, stairwell and accessible landing.
  const topFloor=y+2.795,localStairX=x+ww*.33,stairWidth=1.22,stairN=17,stairZ=front+.72,stairEnd=stairZ+stairN*.30;
  wallFace('z',front,x-ww/2,x+ww/2,y+2.8,y+H,[[left-.48,left+.48,y+2.8,y+4.74],[right-.57,right+.57,y+3.22,y+4.38]]);
  paneAt('z',front,-1,right,y+3.80,1.14,1.16);
  for(let side of [-1,1])box(left+side*.51,(y+2.8+y+4.74)*.5,front-.018,.06,1.94,.20,trim);
  box(left,y+4.78,front-.018,1.08,.07,.20,trim);
  // Continuous physical door sill bridges the 0.185m floor-to-balcony slot.
  box(left,topFloor-.045,front+.018,.98,.09,.28,pile);
  box(left-.43,(y+2.8+y+4.70)*.5,front+.42,.065,1.90,.85,pile);
  box(left-.43,y+3.75,front+.72,.095,.075,.06,m.steel);
  const holeL=localStairX-stairWidth*.5-.045,holeR=localStairX+stairWidth*.5+.045,holeF=stairZ-.08,holeK=stairEnd+.015;
  const floorL=x-ww*.5+.10,floorR=x+ww*.5-.10,floorF=front+.10,floorK=back-.10;
  const slab=(L,R,F,K)=>{if(R-L>.007&&K-F>.007)box((L+R)*.5,topFloor-.075,(F+K)*.5,R-L,.15,K-F,pile);};
  slab(floorL,holeL,floorF,floorK);slab(holeR,floorR,floorF,floorK);slab(holeL,holeR,floorF,holeF);slab(holeL,holeR,holeK,floorK);
  stairUp(localStairX,stairZ,stairWidth,y+.05,topFloor,stairN);
  // Upper landing guard caps the actual left stair opening but not the top tread.
  rail(holeL+.02,holeF+.04,holeL+.02,holeK-.16,topFloor,trim);
  rail(holeL+.02,holeF+.04,holeR-.02,holeF+.04,topFloor,trim);
  // Exact local physical route for the new stairs and existing balcony.
  const upperRoute=[[x,y+.05,front+2.0],[x,y+.05,front+.35],[localStairX,y+.05,front+.35]];
  for(let n=1;n<=stairN;n++)upperRoute.push([localStairX,y+.05+(topFloor-y-.05)*n/stairN,stairZ+(n-.5)*.30]);
  upperRoute.push([localStairX,topFloor,stairEnd+.35],[x,topFloor,stairEnd+.35],[x,topFloor,front+1.35],[left,topFloor,front+1.35],[left,topFloor,front+.25],[left,y+2.72,front-.81]);
  upstairs=upperRoute;
  }else{
  wallFace('z',front,x-ww/2,x+ww/2,y+2.8,y+H,[[left-.48,left+.48,y+2.8,y+4.53],[right-.57,right+.57,y+3.22,y+4.38]]);
  paneAt('z',front,-1,left,y+3.665,.96,1.73,true,false);paneAt('z',front,-1,right,y+3.80,1.14,1.16);
  box(x,y+2.72,z,ww-.20,.15,dd-.20,pile);
  }
  let bx0=x-ww*.11,bw=ww*.65,balY=y+2.72;
  // Cantilever balcony. Old deckAt bracing crossed entrance; use side brackets,
  // ledger and joists anchored to facade, excluding the ground-level doorway.
  box(bx0,balY-.07,front-.79,bw,.14,1.41,coastalFinish('deck'));
  box(bx0,balY-.18,front-.10,bw,.15,.17,pile);box(bx0,balY-.18,front-1.47,bw,.15,.15,pile);
  for(let X=bx0-bw*.43;X<=bx0+bw*.44;X+=Math.min(.62,bw*.20))beam([X,balY-.15,front-.10],[X,balY-.15,front-1.47],.145,pile,.12);
  for(let sg of [-1,1]){
   const X=bx0+sg*bw*.43;
   box(X,balY-.53,front-.10,.15,.68,.16,pile);
   beam([X,balY-.87,front-.10],[X,balY-.15,front-1.43],.145,pile,.145);
   rail(bx0+sg*(bw*.5-.07),front-.12,bx0+sg*(bw*.5-.07),front-1.40,balY,trim);
  }
  rail(bx0-bw*.5+.07,front-1.40,bx0+bw*.5-.07,front-1.40,balY,trim);
 }
 // Actual independent side and inland windows, not decals stuck to solid walls.
 let sideZ=z+(v%2?.65:-.43),sideW=v===3?.78:1.05,sideH=.96;
 for(let sgn of [-1,1]){let xx=x+sgn*(ww*.5-D*.5),holes=[[sideZ-sideW/2,sideZ+sideW/2,y+1.09,y+2.05]];
  if(tall)holes.push([z+dd*.22-.46,z+dd*.22+.46,y+3.25,y+4.19]);
  // two vertically stacked holes may have overlapping horizontal intervals, choose one low + independent upper partition.
  wallFace('x',xx,front+D/2,back-D/2,y+.05,tall?y+2.8:y+H,holes.slice(0,1));paneAt('x',xx,sgn,sideZ,y+1.57,sideW,sideH);
  if(tall){wallFace('x',xx,front+D/2,back-D/2,y+2.8,y+H,holes.slice(1));paneAt('x',xx,sgn,z+dd*.22,y+3.72,.92,.94);}
 }
 let rw=x+(v%2?.8:-.9);wallFace('z',back,x-ww/2,x+ww/2,y+.05,y+H,[[rw-.6,rw+.6,y+1.18,y+2.14]]);paneAt('z',back,1,rw,y+1.66,1.2,.96);
 // Distinct corner caps, lower water-worn skirt and sheltered lintel, not regular painted grid.
 for(let sg of [-1,1])for(let sf of [-1,1])box(x+sg*(ww/2-.035),y+H*.5,z+sf*(dd/2-.01),.12,H,.13,trim);
 // The lower wet timber skirt is perimeter cladding, not a solid box across
 // the living floor or door. Leave a real doorway opening and continuous floor.
 box(x,y+.28,back,ww+.055,.12,.07,pile);
 for(let sg of [-1,1])box(x+sg*ww/2,y+.28,z,.07,.12,dd+.055,pile);
 for(let [a,b] of [[x-ww/2,dx-.46],[dx+.46,x+ww/2]])if(b>a+.001)box((a+b)/2,y+.28,front,b-a,.12,.07,pile);
 // Roof pitch, ridge and gable envelope retain V4 shape and RNG. Real rim/soffit thickness; tilt texture stops broad stretched UV.
 const roofRand=rr(0,.08),originalRise=(gableFront?ww:dd)*(.30+roofRand);
 let rise=s===1&&!heroWood?(gableFront?ww:dd)*([.29,.21,.31,.24,.27,.33,.23][slot]+roofRand*.40):originalRise,U=ww/2+.30,V=dd/2+.28;
 const v17Solid=s===1&&!heroWood;
 if(v17Solid){
   // Proper continuous 140mm timber/slate roof build-up instead of an
   // infinitely thin single-sided roof wedge. Ridge, gable wall and fascia
   // meet the same slope; no added inhabitable storey.
   const run=gableFront?U:V,ang=Math.atan2(rise,run),len=Math.hypot(rise,run),r0=gableFront?ww*.5:dd*.5;
   for(let sg of [-1,1]){
    if(gableFront)box(x+sg*U*.5,y+H+rise*.5-.065,z,len,.14,V*2,roofMat,0,0,-sg*ang);
    else box(x,y+H+rise*.5-.065,z+sg*V*.5,U*2,.14,len,roofMat,0,sg*ang,0);
   }
   const shoulder=Math.max(0,rise*(1-r0/run)-.09),top=rise-.08,gap=top-shoulder;
   for(let sg of [-1,1]){
    const sh=new T.Shape();sh.moveTo(-r0,0);sh.lineTo(r0,0);sh.lineTo(0,gap);sh.closePath();
    const vent=!tall&&slot%2===1&&gap>.95,ventW=.58,ventH=.33,ventY=.49;
    if(vent){let h=new T.Path();h.moveTo(-ventW/2,ventY-ventH/2);h.lineTo(-ventW/2,ventY+ventH/2);h.lineTo(ventW/2,ventY+ventH/2);h.lineTo(ventW/2,ventY-ventH/2);h.closePath();sh.holes.push(h);}
    let ge=new T.ExtrudeGeometry(sh,{depth:D,steps:1,bevelEnabled:false});ge.translate(0,0,-D/2);
    let wm=mesh(ge,wall,'S1 real timber gable and eave');if(gableFront)wm.position.set(x,y+H+shoulder,z+sg*dd/2);else{wm.position.set(x+sg*ww/2,y+H+shoulder,z);wm.rotation.y=Math.PI/2;}
    if(shoulder>.002){
     if(gableFront)box(x,y+H+shoulder*.5,z+sg*dd/2,ww,shoulder,D,wall);else box(x+sg*ww/2,y+H+shoulder*.5,z,D,shoulder,dd,wall);
    }
    if(vent){const YY=y+H+shoulder+ventY;
     if(gableFront){for(let j=0;j<4;j++)box(x,YY-ventH*.35+j*ventH*.24,z+sg*dd/2,.58,.022,.10,trim);}
     else for(let j=0;j<4;j++)box(x+sg*ww/2,YY-ventH*.35+j*ventH*.24,z,.10,.022,.58,trim);
    }
   }
   if(gableFront)beam([x,y+H+rise+.02,z-V],[x,y+H+rise+.02,z+V],.14,trim);else beam([x-U,y+H+rise+.02,z],[x+U,y+H+rise+.02,z],.14,trim);
 }
 if(gableFront){
  if(!v17Solid)gable(x,y+H,z,ww,dd,rise,roofMat,wall,heroWood);
  for(let sz of [-1,1]){let Z=z+sz*V;beam([x-U,y+H-.034,Z],[x,y+H+rise-.034,Z],.14,trim);beam([x,y+H+rise-.034,Z],[x+U,y+H-.034,Z],.14,trim);}
  for(let sg of [-1,1]){beam([x+sg*U,y+H-.06,z-V],[x+sg*U,y+H-.06,z+V],.13,pile);if(v!==1)pipe([x+sg*U,y+H-.035,z-V],[x+sg*U,y+H-.035,z+V],.055,m.iron);}
 }else{
  if(!v17Solid)roof(x,y+H,z,ww,dd,rise,roofMat);for(let sg of [-1,1]){beam([x-U,y+H-.055,z+sg*V],[x+U,y+H-.055,z+sg*V],.12,pile);if(v!==1)pipe([x-U,y+H-.025,z+sg*V],[x+U,y+H-.025,z+sg*V],.055,m.iron);}
 }
 if(heroWood)sampleRoofCover(x,y+H,z,U,V,rise,gableFront,true,pile);
 // Roof supports physically drained to side wall, no pipe suspended off eave.
 if(v!==1){let Z=gableFront?front+.3:front-.26,X=gableFront?x+U:x+ww*.44;pipe([X,y+H-.03,Z],[X,y+.22,Z],.036,m.iron);for(let Y of [y+.80,y+H*.58]){let wallX=gableFront?x+ww*.5:X,wallZ=gableFront?Z:front;pipe([wallX,Y,wallZ],[X,Y,Z],.026,m.iron);}}
 if(v%3===0||tall){let ch=x+ww*.21,cz=z+dd*.20;
  if(s===1){const fraction=gableFront?Math.abs(ch-x)/U:Math.abs(cz-z)/V,seat=y+H+rise*(1-fraction)-.19,top=seat+(tall?1.45:1.19);
   box(ch,(seat+top)*.5,cz,.5,top-seat,.46,m.stone);box(ch,top+.07,cz,.64,.14,.60,trim);
  }else{box(ch,y+H+rise*.62+.58,cz,.5,1.35,.46,m.stone);box(ch,y+H+rise*.62+1.29,cz,.64,.16,.60,trim);}
 }
 // Interior minimal furnishing visible through openings, varied with existing use.
 const tableX=x+ww*(tall&&s===1?.07:.18);box(tableX,y+.72,z-.11,1.10,.07,.60,pile);for(let a of [-1,1])for(let b of [-1,1])box(tableX+a*.46,y+.35,z-.11+b*.24,.05,.69,.05,pile);box(x-ww*.22,y+.47,z+dd*.25,.92,.94,.49,trim);
 deckAt(x,front-.60,ww+.34,1.23,y,true);if(stilt>.1)stairUp(dx,front-1.22-Math.ceil(stilt/.17)*.30,1.22,ground,y);
 return {door:[dx,y,front-1.12],x,z,y,ww,dd,upstairs};
}

// Island 2: limewashed masonry coastal cottages. Texture projection is metre-based,
// separated from island 1 timber; no outside image plate, no material-pass override.
function chalkFinish(kind,variant=0){
 if(kind==='paving'){
  const key='v45S2SettPaving:'+f;if(cache[key])return cache[key];const photo=capturedV45('setts');
  const mat=new T.MeshStandardMaterial({name:'S2 real-scale worn granite sett surface',color:0x89877b,roughness:.88,metalness:0});
  mat.userData={ep07PBR:'v17SettPaving',ep07Texture:'v17SettPaving',physicalTile:true};
  mat.onBeforeCompile=sh=>{
   if(photo)Object.assign(sh.uniforms,{ep45SettColor:{value:photo.color},ep45SettRelief:{value:photo.relief},ep45SettReady:photo.ready,ep45SettReliefReady:photo.reliefReady});
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
    varying vec3 vSettPiece,vSettDims,vSettCenter,vSettWorld;`).replace('#include <begin_vertex>',`#include <begin_vertex>
    vSettPiece=position;vSettDims=vec3(1.);vSettCenter=vec3(0.);vSettWorld=position;
    #ifdef USE_INSTANCING
    vSettDims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vSettCenter=instanceMatrix[3].xyz;vSettWorld=(instanceMatrix*vec4(position,1.)).xyz;
    #endif`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vSettPiece,vSettDims,vSettCenter,vSettWorld;
    ${photo?'uniform sampler2D ep45SettColor,ep45SettRelief;uniform float ep45SettReady,ep45SettReliefReady;':''}
    float spHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float spNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(spHash(i),spHash(i+vec2(1.,0.)),f.x),mix(spHash(i+vec2(0.,1.)),spHash(i+vec2(1.,1.)),f.x),f.y);}
   `).replace('#include <map_fragment>',`
    vec3 spLocal=vSettPiece*vSettDims;
    vec2 spUV=vSettDims.x>vSettDims.z?spLocal.xz:spLocal.zx;
    float spSeed=spHash(floor(vSettCenter.xz*31.))*63.;
    float spRow=floor(spUV.y/.165),spU=spUV.x/.265+.5*mod(spRow,2.)+.035*(spHash(vec2(spRow,spSeed))-.5);
    float spCol=floor(spU),spFx=fract(spU),spFy=fract(spUV.y/.165);
    float spEdge=min(min(spFx,1.-spFx)*.265,min(spFy,1.-spFy)*.165);
    float spPix=max(length(dFdx(spUV)),length(dFdy(spUV))),spAA=max(.0015,spPix*.7),spJoint=(1.-smoothstep(.003-spAA,.009+spAA,spEdge))*(1.-smoothstep(.055,.16,spPix));
    float spFine=1.-smoothstep(.005,.04,spPix);
    float spGrain=mix(.5,spNoise(spUV*36.+spSeed),spFine);
    float spPore=mix(.5,spNoise(spUV*68.+spSeed*1.2),spFine);
    float spBroad=spNoise(spUV*.65+spSeed);
    float spStone=spHash(vec2(spCol+spSeed,spRow));
    // Weathered small granite setts with dirt at joints and low-relief
    // aggregate - not polished, repetitive white bathroom tiles.
    float spWet=smoothstep(.56,.86,spBroad)*.35;
    vec3 spColor=diffuseColor.rgb*(.72+.43*spStone+.15*(spGrain-.5)+.08*(spPore-.5))*(1.-.21*spWet);
    spColor=mix(spColor,vec3(.085,.085,.075),spJoint*.72);
    float spHeight=.00075*(spGrain-.5)+.0004*(spPore-.5)-.0046*spJoint;
    diffuseColor.rgb=spColor;
    float spR=clamp(.88+.08*spJoint-.24*spWet+.06*(spPore-.5),.55,.97);
    vec2 gp=vSettWorld.xz;${cottageContactGL45()}
    ${photo?`// A 2.5m photographed sett surface covers wide continuous slabs
    // and is spatially continuous across civil course edges. Real small
    // individual pavers use an interior stone sample: no doubled joints.
    vec2 puv=gp/2.5;bool single=vSettDims.x<.45&&vSettDims.z<.45;
    if(single)puv=vec2(.125,.078)+vec2(vSettPiece.x,vSettPiece.z)*.022;
    vec3 photoColor=texture2D(ep45SettColor,puv).rgb;
    vec2 photoRelief=texture2D(ep45SettRelief,puv).rg;
    vec3 mineral=photoColor*(1.08+.28*spBroad)*(1.-.19*spWet);
    if(single)mineral*=.88+.27*spStone;
    diffuseColor.rgb=mix(diffuseColor.rgb,mineral,ep45SettReady*.93);
    spHeight=mix(spHeight,.010*(photoRelief.r-.5),ep45SettReliefReady*.95);
    spR=mix(spR,clamp(.94*photoRelief.g+.06-.17*spWet,.54,.98),ep45SettReliefReady*.90);`:''}
    diffuseColor.rgb*=1.-.34*contact45;
   `).replace('#include <roughnessmap_fragment>','float roughnessFactor=spR;').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 spV=-vViewPosition,spA=cross(dFdy(spV),normal),spB=cross(normal,dFdx(spV));float spD=dot(dFdx(spV),spA);
    normal=normalize(max(abs(spD),1.e-8)*normal-sign(spD)*(dFdx(spHeight)*spA+dFdy(spHeight)*spB));`);
  };
  mat.customProgramCacheKey=()=> 'EP07V45S2SettPaving:'+f+':'+Boolean(photo);
  return cache[key]=mat;
 }

 const palettes={paving:[0x989c95],lime:[0xc6c8bd,0xd1d1c4,0xbcc3ba,0xd1cec0,0xc5c7c0],stone:[0x7b8078,0x8b8b80,0x6e7874],slate:[0x414b4d,0x525b5b,0x4d5353,0x59605b],sash:[0x52605d,0x767c72,0x9a9888],door:[0x4a5653,0x626b60,0x52636a,0x695b4f],lead:[0x535951]};
 const key='chalkV6:'+kind+':'+variant;if(cache[key])return cache[key];
 let mat=new T.MeshStandardMaterial({name:'EP07.ChalkHouse.'+kind,color:palettes[kind][variant%palettes[kind].length],roughness:kind==='slate'?.82:kind==='lead'?.59:.93,metalness:kind==='lead'?.25:0,side:kind==='lime'?T.DoubleSide:T.FrontSide});
 mat.userData={ep07PBR:'chalkFinish',ep07Texture:'chalkFinish',physicalTile:true};
 if(!globalThis.document||ctx.renderer?.isSoftware38)return cache[key]=mat;
 let tKey='chalkMap:'+kind,tex=cache[tKey],dim=kind==='slate'?[1.28,1.44]:kind==='stone'||kind==='paving'?[2.4,1.4]:kind==='lime'?[3,3]:[1.2,1.8];
 if(!tex){let c=document.createElement('canvas');c.width=c.height=384;let ctx2=c.getContext('2d'),im=ctx2.createImageData(384,384),d=im.data;
  for(let j=0;j<384;j++)for(let i=0;i<384;i++){let u=i/384,v=j/384,n=noise2(u*12+13,v*8+3),f=noise2(u*69,v*77),r=.5+.5*Math.sin((u*71+v*13)*6.283),a=.92+.045*(n-.5)+.036*(f-.5);
   if(kind==='lime'){let patches=smooth(.46,.84,noise2(u*5.1+4,v*4.3+12)),streak=smooth(.58,.80,noise2(u*26+10,v*2.8+13)),wear=smooth(.58,.86,noise2(u*13+32,v*15+11));a=.97-.075*patches-.048*streak-.033*wear+.045*(f-.5);a=mix(a,.97,r*.02);}
   if(kind==='stone'||kind==='slate'||kind==='paving'){let rowN=kind==='slate'?6:5,colN=kind==='paving'?4:5,yy=v*rowN,row=Math.floor(yy),fy=yy-row,xx=u*colN+(row%2)*.5,col=Math.floor(xx),fx=xx-col;let joint=(1-smooth(.013,.045,Math.min(fy,1-fy)))+(1-smooth(.015,.055,Math.min(fx,1-fx)))*.78,tone=noise2(col*1.3+row*7,row*2.7+13);
    a=(kind==='slate'?.82:.88)+.15*tone+.065*(n-.5)+.045*(f-.5)-cl(joint,0,1)*(kind==='slate'?.23:kind==='paving'?.17:.27);if(kind==='slate')a+=.04*(1-smooth(.045,.10,fy));}
   if(kind==='door'||kind==='sash')a=.82+.16*noise2(u*18,v*2)+.05*(f-.5);
   let k=(j*384+i)*4;d[k]=cl(a*255,0,255);d[k+1]=cl(a*255,0,255);d[k+2]=cl((a-.004*(1-n))*255,0,255);d[k+3]=255;
  }ctx2.putImageData(im,0,0);tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;cache[tKey]=tex;
 }mat.map=tex;
 mat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n varying vec3 vChalkP; varying vec3 vChalkN;').replace('#include <begin_vertex>','#include <begin_vertex>\n vec4 epCh=vec4(position,1.); vec3 epCN=normal;\n#ifdef USE_INSTANCING\n epCh=instanceMatrix*epCh;epCN=mat3(instanceMatrix)*epCN;\n#endif\n vChalkP=epCh.xyz;vChalkN=normalize(epCN);');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n varying vec3 vChalkP; varying vec3 vChalkN;').replace('#include <map_fragment>',`#ifdef USE_MAP
  vec3 clN=abs(normalize(vChalkN));vec2 clUv=${kind==='slate'||kind==='paving'?'vChalkP.xz':'clN.z>clN.x?vChalkP.xy:vChalkP.zy'};
  vec4 finish=texture2D(map,clUv/vec2(${dim[0].toFixed(2)},${dim[1].toFixed(2)}));
  float run=texture2D(map,clUv/vec2(6.5,4.8)+vec2(.34,.16)).r;
  ${kind==='lime'?`// Capillary marks concentrate immediately above the stone plinth and sparse roof runoff.
  float dampFoot=1.-smoothstep(.59,1.20,vChalkP.y);
  float eaveBand=smoothstep(3.22,4.02,vChalkP.y)*(1.-smoothstep(4.7,5.45,vChalkP.y));
  float sillBand=smoothstep(.72,.93,vChalkP.y)*(1.-smoothstep(1.20,1.41,vChalkP.y))*(1.-smoothstep(.58,.83,run));
  float weather=max(dampFoot*.77,max(eaveBand*.56,sillBand*.30));
  finish.rgb=mix(vec3(.88),finish.rgb,.57+.43*weather);
  finish.rgb*=1.-weather*(.055+.045*(1.-run));`:''}
  diffuseColor*=finish;
  float limeRelief=${kind==='lime'?'.007':'.021'}*(finish.r-.5);
 #endif`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 #ifdef USE_MAP
 vec3 Lq0=dFdx(-vViewPosition),Lq1=dFdy(-vViewPosition),Lr1=cross(Lq1,normal),Lr2=cross(normal,Lq0);
 float Ld=dot(Lq0,Lr1);normal=normalize(max(abs(Ld),1.e-8)*normal-sign(Ld)*(dFdx(limeRelief)*Lr1+dFdy(limeRelief)*Lr2));
 #endif`);};mat.customProgramCacheKey=()=> 'chalkUV:'+kind+':'+dim.join('x');return cache[key]=mat;
}
// S2 inhabited limewashed cottages: one measured local exposure field per
// house, driven by its existing sill, roof and downpipe geometry. No weather
// decals or displacement and no random geometry or RNG sequence changes.
function s2CottageFinish(x,z,Y,H,w,d,i,gableFront){
 const fields={house:new T.Vector4(x,z,Y,H),size:new T.Vector4(w,d,0,i),roof:new T.Vector4(gableFront?1:0,0,0,0),
   wind:new T.Vector4(B?-.38:.48,-Math.sqrt(1-(B?.38:.48)**2),[.74,.58,.48,.84,.65][i],[.22,.34,.16,.40,.24][i]),
   apertures:Array.from({length:8},()=>new T.Vector4(-1,0,0,0)),pipe:new T.Vector4(-1,0,0,0),count:0,inv:new T.Matrix4()};
 const data={type:'S2 lime render / old oxidized frame',houseIndex:i,face:f,house:[x,z,Y,H,w,d],apertures:[],pipe:null};
 const palette=[0xc5bba4,0xb7ab92,0xd2cfc1,0xc1c4b7,0xd0be9e];
 function window(axis,sg,c,y,wid,ht){if(fields.count>=8)throw Error('S2 measured opening capacity');
  const id=axis==='z'?(sg<0?0:1):(sg<0?2:3),sill=y-ht*.5-.070-Y,half=wid*.5+.125;
  fields.apertures[fields.count++].set(id,c,sill,half);data.apertures.push({id,c,sill,half});
 }
 function roof(rise,hip){fields.size.z=rise;fields.roof.y=hip?1:0;data.rise=rise;data.hip=hip;}
 function pipe(xp,zp){const id=gableFront?3:0,coord=gableFront?zp:xp;fields.pipe.set(id,coord,.27,fields.wind.w);data.pipe={id,coord,end:.27};}
 function make(kind,base){
  const stone=kind==='stone',wall=kind==='lime',metal=kind==='sash'||kind==='lead',photo=wall?capturedV45('lime'):null;
  const mat=new T.MeshStandardMaterial({name:'EP07 S2 '+kind+' surveyed weather '+f+i,color:wall?palette[i]:kind==='sash'?[0x495c55,0x536666,0x3f5c62,0x667260,0x405161][i]:base.color.getHex(),roughness:wall?.90:stone?.87:kind==='lead'?.62:.70,metalness:metal?(kind==='lead'?.48:.17):0,side:base.side});
  if(stone&&base.map)mat.map=base.map;
  mat.userData={ep07PBR:'s2SurveyedCottageWeather',ep07Texture:'s2SurveyedCottageWeather',physicalTile:true,s2Cottage:data,kind};
  // Correct transformed coordinates on actual noninstanced gables and
  // instanced wall panels, including the true inverted B parent.
  const un={epCWInv:{value:fields.inv},epCWHome:{value:fields.house},epCWSize:{value:fields.size},epCWRoof:{value:fields.roof},epCWWind:{value:fields.wind},epCWOpen:{value:fields.apertures},epCWPipe:{value:fields.pipe}};
  mat.onBeforeRender=()=>{fields.inv.copy(g.matrixWorld).invert();};
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,un);if(photo)Object.assign(sh.uniforms,{ep45LimeColor:{value:photo.color},ep45LimeRelief:{value:photo.relief},ep45LimeReady:photo.ready,ep45LimeReliefReady:photo.reliefReady});
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
    varying vec3 vCWP,vCWN,vCWPiece;uniform mat4 epCWInv;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 wp=vec4(position,1.);vec3 wn=normal;vCWPiece=position;
    #ifdef USE_INSTANCING
    wp=instanceMatrix*wp;vec3 sc=vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
    wn=mat3(instanceMatrix)*(wn/max(sc,vec3(.000001)));
    #endif
    mat4 toIsland=epCWInv*modelMatrix;vCWP=(toIsland*wp).xyz;vCWN=normalize(mat3(toIsland)*wn);`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vCWP,vCWN,vCWPiece;uniform vec4 epCWHome,epCWSize,epCWRoof,epCWWind,epCWPipe,epCWOpen[8];
    ${photo?'uniform sampler2D ep45LimeColor,ep45LimeRelief;uniform float ep45LimeReady,ep45LimeReliefReady;':''}
    float cwHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float cwNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cwHash(i),cwHash(i+vec2(1.,0.)),f.x),mix(cwHash(i+vec2(0.,1.)),cwHash(i+vec2(1.,1.)),f.x),f.y);}
   `).replace('#include <map_fragment>',`
    vec3 cp=vCWP,cn=normalize(vCWN),an=abs(cn);float ch=cp.y-epCWHome.z;
    vec2 delta=cp.xz-epCWHome.xy;
    bool zface=an.z>=an.x;float cf=zface?(cn.z<0.?0.:1.):(cn.x<0.?2.:3.);
    float cu=zface?cp.x:cp.z,cc=zface?epCWHome.x:epCWHome.y,halfW=zface?epCWSize.x*.5:epCWSize.y*.5;
    float faceD=zface?abs(abs(delta.y)-epCWSize.y*.5):abs(abs(delta.x)-epCWSize.x*.5);
    float outward=zface?step(0.,cn.z*delta.y):step(0.,cn.x*delta.x);
    float ext=(1.-smoothstep(.16,.32,faceD))*outward*step(an.y,max(an.x,an.z));
    float exposure=.40+.60*max(0.,dot(normalize(vec2(cn.x,cn.z)+vec2(1.e-6)),epCWWind.xy));
    float seed=epCWSize.w*71.7+epCWHome.x*.83+epCWHome.y*.39;
    vec2 uv=vec2(cu,ch),nu=uv+vec2(seed,seed*.31);
    // Actual sand/roughcast features at ~2–14mm, plaster tooling 8–24cm.
    float px=max(length(dFdx(uv)),length(dFdy(uv))),fine=1.-smoothstep(.002,.018,px),mid=1.-smoothstep(.012,.068,px);
    // Captured surface carries fine spatial grain in the lightweight shader;
    // skip redundant high-frequency procedural noise in that path.
    #ifdef EP45_FAST_ALBEDO
    float grain=.5,sand=.5,pore=0.;
    #else
    float grain=mix(.5,cwNoise(nu*92.),fine),sand=mix(.5,cwNoise(nu*47.),mid);
    float pore=smoothstep(.76,.94,cwNoise(nu*145.))*fine;
    #endif
    float trowel=cwNoise(vec2(nu.x*6.,nu.y*12.)),broad=cwNoise(nu*1.22);
    float floorRise=.62+.32*cwNoise(vec2(cu*1.42+seed,.11));
    float foot=(1.-smoothstep(.26,floorRise,ch))*smoothstep(-.12,.10,ch)*epCWWind.z*(.68+.32*exposure);
    // Eave runoff follows the actual roof elevation, not a repeated
    // texture height copied from another house or gable.
    float isGable=(epCWRoof.y<.5&&((zface&&epCWRoof.x>.5)||(!zface&&epCWRoof.x<.5)))?1.:0.;
    float eave=epCWHome.w+isGable*epCWSize.z*max(0.,1.-abs(cu-cc)/max(.1,halfW));
    float under=max(0.,eave-ch);
    float gutterFlow=smoothstep(.65,.91,cwNoise(vec2(cu*2.8+seed,cu*.047+3.)));
    float eaveWet=gutterFlow*(1.-smoothstep(.035,.82,under))*.38*exposure*step(ch,eave+.02);
    float windowWet=0.,apertureAO=0.;
    for(int n=0;n<8;n++){vec4 o=epCWOpen[n];if(abs(cf-o.x)>.2)continue;
      float drop=o.z-ch;float dm=smoothstep(-.005,.055,drop)*(1.-smoothstep(.34,1.12,drop));
      // Drips originate from the measured ends of this sill. No arbitrary spots.
      float wobble=.023*sin(drop*8.1+seed+o.y);
      float drip=min(abs(cu-(o.y-o.w+wobble)),abs(cu-(o.y+o.w+wobble)));
      float dr=(1.-smoothstep(.023,.11+.04*max(0.,drop),drip))*dm;
      windowWet=max(windowWet,dr*(.22+.24*cwHash(vec2(o.y,seed)))*exposure);
      float xGap=max(0.,abs(cu-o.y)-o.w);
      apertureAO=max(apertureAO,(1.-smoothstep(.012,.17,xGap))*smoothstep(-.018,.015,drop)*(1.-smoothstep(.020,.22,drop)));
    }
    float pipeWet=0.;
    if(abs(cf-epCWPipe.x)<.2){float dist=abs(cu-epCWPipe.y);pipeWet=(1.-smoothstep(.065,.27,dist))*(.42+.58*(1.-smoothstep(.32,1.1,ch)))*epCWPipe.w;}
    float wet=ext*clamp(max(max(foot,eaveWet),max(windowWet,pipeWet)),0.,.86);
    float eaveAO=(1.-smoothstep(.02,.38,under))*step(ch,eave+.03);
    float shellAO=ext*max(.45*apertureAO,.38*eaveAO);
    float repaired=0.;
    // Actual low corner repaired masonry of cottage 1/3; only the nearby
    // lime wash varies subtly, leave the stone and openings geometry alone.
    if(cf<.2&&(epCWSize.w==1.||epCWSize.w==3.)){float corner=epCWSize.w==1.?cu-(cc-halfW):(cc+halfW)-cu;
      repaired=(1.-smoothstep(.30,1.42,corner))*(1.-smoothstep(.70,1.35,ch))*ext;}
    float cwH=.0015*(sand-.5)+.0006*(grain-.5)-.0008*pore+.0013*(trowel-.5);
    float cwR=.90;
    float cwM=0.;
    ${wall?`
    // Matte weathered lime, muted earth-lime differences and local rain
    // deposits. Not a continuous brown wash or specular plastic coat.
    vec3 color=diffuseColor.rgb*(.94+.28*(broad-.5)+.16*(trowel-.5)+.13*(sand-.5)+.07*(grain-.5)-.075*pore);
    color*=mix(vec3(1.),vec3(.65,.71,.66),wet);
    color=mix(color,color*vec3(1.10,1.06,.99),.38*repaired);
    ${photo?`// Photo has real weather structure; normalize its mean so the
    // wall remains limewashed rather than the source's exposed brown plaster.
    // Offset per actual cottage/face, metre-scale projected without panel seams.
    vec2 puv=uv+vec2(seed*.071,seed*.043+cf*.19);
    vec3 pc=texture2D(ep45LimeColor,puv).rgb;
    vec2 pr=texture2D(ep45LimeRelief,puv).rg;
    vec3 localMineral=clamp(pc/vec3(.205,.166,.104),vec3(.35),vec3(1.65));
    color*=mix(vec3(1.),mix(vec3(dot(localMineral,vec3(.30,.52,.18))),localMineral,.30),ep45LimeReady*(.64+.17*wet));
    cwH+=.0032*(pr.r-.5)*ep45LimeReliefReady;
    cwR=mix(.90,clamp(.65+.29*pr.g,.72,.97),ep45LimeReliefReady*.75);`:''}
    color*=1.-shellAO;
    diffuseColor.rgb=color;
    cwR=clamp(cwR+.055*(sand-.5)+.04*pore-.15*wet,.72,.98);`:stone?`
    vec2 suv=an.y>max(an.x,an.z)?cp.xz:uv;vec3 stoneTone=vec3(1.);
    #ifdef USE_MAP
    stoneTone=texture2D(map,suv/vec2(2.4,1.4)).rgb;
    #endif
    diffuseColor.rgb*=stoneTone*(.90+.10*broad+.07*(sand-.5))*mix(vec3(1.),vec3(.54,.61,.60),wet);
    cwR=clamp(.89+.06*(sand-.5)-.23*wet,.57,.97);
    cwH*=1.45;`:`
    // Grey old painted zinc/lead and oxidized frame surfaces. Wear is
    // localized to actual narrow member edges and lower rain-facing sides.
    vec3 member=abs(vCWPiece);float second=member.x+member.y+member.z-max(member.x,max(member.y,member.z))-min(member.x,min(member.y,member.z));float edge=1.-smoothstep(.435,.495,second);
    float oxid=smoothstep(.58,.88,cwNoise(nu*14.))*(.42+.58*wet);
    float exposed=clamp((1.-edge)*smoothstep(.71,.91,cwNoise(nu*31.))*.56,0.,.48);
    vec3 color=diffuseColor.rgb*(.88+.10*broad+.085*(grain-.5));
    color=mix(color,vec3(.23,.25,.245),exposed);
    color=mix(color,vec3(.26,.29,.275),oxid*.35);
    diffuseColor.rgb=color*(1.-.18*wet);
    cwR=clamp(.66+.14*oxid-.19*exposed-.12*wet,.43,.86);
    cwM=mix(${kind==='lead'?'.48':'.12'},.78,exposed)*(1.-.35*oxid);
    cwH*=.18;`}
   `).replace('#include <roughnessmap_fragment>','float roughnessFactor=cwR;')
    .replace('#include <metalnessmap_fragment>',metal?'float metalnessFactor=cwM;':'#include <metalnessmap_fragment>')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 cwV=-vViewPosition,cwA=cross(dFdy(cwV),normal),cwB=cross(normal,dFdx(cwV));float cwDet=dot(dFdx(cwV),cwA);
    normal=normalize(max(abs(cwDet),1.e-8)*normal-sign(cwDet)*(dFdx(cwH)*cwA+dFdy(cwH)*cwB));`);
  };
  mat.customProgramCacheKey=()=> 'S2SurveyedCottageWeatherV45:'+kind+':'+Boolean(photo);return mat;
 }
 return {make,window,roof,pipe,data};
}
function whiteCottage(x,z,w,d,H,ground,stilt,gableFront,accent){
 const y=ground+stilt,F=z-d/2,K=z+d/2,D=.30,doorX=x-w*.25,i=x<-25?0:x<-9?1:x<8?2:x<25?3:4;
 // Existing older low service cottage vs taller repaired workshop roofline.
 // V17 distinct occupied house types: modest single-storey, low service
 // cottage, tall central residence, broad lower home, hipped corner house.
 // The original wall envelope, entrance coordinates and all floor datums stay.
 H=[3.35,2.88,H,3.22,3.05][i];
 const weather=s2CottageFinish(x,z,y,H,w,d,i,gableFront),heroStone=i===2,wall=weather.make('lime',chalkFinish('lime',i)),stone=weather.make('stone',chalkFinish('stone',i%3)),slate=chalkFinish('slate',i%4),sash=weather.make('sash',chalkFinish('sash',i%3)),door=chalkFinish('door',i%4),lead=weather.make('lead',chalkFinish('lead')),timber=coastalFinish('pile');
 let glass=cache.__chalkGlass;if(!glass){glass=cache.__chalkGlass=new T.MeshPhysicalMaterial({name:'EP07 chalk cottage glazing',color:0xbac6bf,roughness:.12,metalness:0,transparent:true,opacity:.31,depthWrite:false,side:T.DoubleSide,ior:1.5,envMapIntensity:.72});glass.userData={ep07Glass:true};}
 const curtainColors=[0xc3b9a2,0xaaa494,0xd5d0bf,0x9eaaa0,0xc5b6a3];
 const cotton=cache['s2curtain'+i]||(cache['s2curtain'+i]=new T.MeshStandardMaterial({name:'S2 matte naturally aged domestic cotton '+i,color:curtainColors[i],roughness:.96,metalness:0,side:T.DoubleSide}));
 function windowCloth(axis,p,sg,c,Y,wid,ht,sidePart){
  // Interior folded cloth, leaves one real clear bay; no opaque overlay on glass.
  const full=wid*(i===1?.24:i===3?.35:.30),C=sidePart?c+wid*.5-full*.5:c-wid*.5+full*.5;
  let P=[],U=[],I=[],N=12;for(let j=0;j<=N;j++){const u=j/N,xx=C+(u-.5)*full,fold=.019*Math.sin(u*6*Math.PI),dep=p-sg*(.24+fold);for(const yy of [Y-ht*.49+.026*Math.sin(u*5*Math.PI),Y+ht*.48]){if(axis==='z')P.push(xx,yy,dep);else P.push(dep,yy,xx);U.push(u,(yy-Y)/ht+.5);}}
  for(let j=0;j<N;j++){const k=j*2;I.push(k,k+2,k+1,k+1,k+2,k+3);}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.setIndex(I);geo.computeVertexNormals();mesh(geo,cotton,'S2 actual folded inset domestic curtain');
 }

 foundation(x,z,w,d,y+.05);box(x,y-.05,z,w+.18,.20,d+.17,stone);
 // The solid load-bearing shell is cut into disjoint intervals at every window and door.
 function skin(axis,p,lo,hi,Y0,Y1,holes,material=wall){let cur=lo;const part=(a,b,l,h)=>{if(b-a<=.001||h-l<=.001)return;if(axis==='z')box((a+b)*.5,(l+h)*.5,p,b-a,h-l,D,material);else box(p,(l+h)*.5,(a+b)*.5,D,h-l,b-a,material);};for(let [a,b,l,h] of holes.slice().sort((a,b)=>a[0]-b[0])){part(cur,a,Y0,Y1);part(a,b,Y0,l);part(a,b,h,Y1);cur=b;}part(cur,hi,Y0,Y1);}
 function aperture(axis,p,sg,c,Y,wid,ht,div=2,shutter=false){weather.window(axis,sg,c,Y,wid,ht);const q=(u,v,dep,a,b,t,mat)=>axis==='z'?box(u,v,p+sg*dep,a,b,t,mat):box(p+sg*dep,v,u,t,b,a,mat);
  // Actual narrow stone reveal, glass recessed 0.14m; no opaque decorative window slab.
  q(c,Y,-.014,wid,ht,.016,glass);for(let s of [-1,1]){q(c+s*(wid/2+.035),Y,.13,.076,ht+.14,.14,sash);q(c,Y+s*(ht/2+.035),.13,wid+.14,.077,.14,sash);}
  if(div>1)for(let k=1;k<div;k++)q(c-wid/2+wid*k/div,Y,.125,.037,ht,.098,sash);
  if(Y<y+2.3&&(i!==1||axis==='z'))windowCloth(axis,p,sg,c,Y,wid,ht,(i%2===0));
  q(c,Y-.06,.13,wid,.042,.098,sash);
  q(c,Y-ht/2-.070,.18,wid+.25,.105,.29,stone);q(c,Y+ht/2+.080,.13,wid+.22,.13,.15,stone);
  if(heroStone)for(let d of [-1,1]){q(c+d*(wid*.5-.012),Y,0,.024,ht,.285,stone);q(c,Y+d*(ht*.5-.012),0,wid,.024,.285,stone);}
  if(shutter&&axis==='z'){for(let s of [-1,1]){let X=c+s*(wid*.5+.20);box(X,Y,p+sg*.192,.32,ht+.06,.073,sash);for(let k=0;k<3;k++)box(X,Y-ht*.29+k*ht*.29,p+sg*.24,.30,.043,.026,door);}}
 }
 // Five readable families: separate right sash pairs, single larger casement, left utility
 // window on two homes. Apertures remain within inherited house envelope and main door is fixed.
 const fronts=i===1||i===4?[[x+w*.12,.90,1.15],[x+w*.34,.88,1.12]]:[[x+w*.22,i===2?1.75:1.28,i===2?1.32:1.16]];
 if(i===0||i===3)fronts.push([x-w*.40,.74,.96]);
 if(i===3)fronts[0]=[x+w*.22,1.82,1.30]; if(i===4)fronts.splice(0,2,[x+w*.17,1.62,1.28],[x+w*.39,.54,.76]);
 const fH=[[doorX-.46,doorX+.46,y+.05,y+1.97]];for(let [X,W,Q] of fronts){let Y=y+1.61;fH.push([X-W/2,X+W/2,Y-Q/2,Y+Q/2]);}
 // Stone plinth no sill across door gap. Walls above use true independent upper openings.
 skin('z',F,x-w/2,x+w/2,y+.05,y+.42,[[doorX-.46,doorX+.46,y+.05,y+.42]],stone);
 if(heroStone||i===1||i===3){
  // Actual shallow ashlar relief fixed to the existing structural plinth.
  // Door clearance is unchanged; facing never projects past the jamb.
  for(let row=0;row<2;row++)for(let [a,b] of [[x-w/2,doorX-.49],[doorX+.49,x+w/2]]){
   let j=0;for(let u=a;u<b-.04;j++){
    const ww=Math.min((j===0&&row?.22:.37)+.20*noise2(j*.41+row*7,x*.16+z*.08),b-u);
    if(ww>.045)box(u+ww*.5,y+.05+(row+.5)*.185,F-.164,ww-.008,.175,.028,stone);
    u+=ww;
   }
  }
 }
 skin('z',F,x-w/2,x+w/2,y+.42,y+H,fH.map(a=>a[0]===doorX-.46?[a[0],a[1],y+.42,a[3]]:a));
 // Repair facing is limited to damp exposed corners, not random decals.
 // Rough granite blocks physically bed into the old plinth; small stepped
 // patches above are localized plaster-loss or rebuilt jamb courses.
 if(i===1||i===3){let edge=i===1?x-w*.50:x+w*.50,sg=i===1?1:-1;
  for(let row=0;row<3;row++){let L=(i===1?.90:1.42)-row*.26,Y=y+.42+(row+.5)*.153;
   for(let t=0,j=0;t<L-.05;j++){let W=Math.min(.20+.18*noise2(j*.51+row*3,x*.09+z*.13),L-t);if(W>.045)box(edge+sg*(t+W*.5),Y,F-.166,W-.009,.146,.032,stone);t+=W;}
  }
 }

 for(let [X,W,Q] of fronts)aperture('z',F,-1,X,y+1.61,W,Q,i===2||i===3?3:2,i===1);
 // Deep front jamb and lintel; leaf stays open inward, equivalent to V5 route.
 for(let s of [-1,1])box(doorX+s*.49,y+1.01,F-.12,.10,2.03,.20,stone);
 box(doorX,y+2.04,F-.12,1.13,.16,.22,stone);
 // Actual period-specific door overhang, fixed ledger and diagonal bracing.
 if(i===1||i===3||i===4){const [WW,depth]=i===1?[1.94,.78]:i===3?[2.66,1.12]:[1.56,.44],drop=depth*.19,ang=Math.atan2(drop,depth),Y=y+2.38;
  box(doorX,Y-drop*.5,F-depth*.5,WW,.12,Math.hypot(drop,depth),slate,0,-ang,0);
  box(doorX,Y-.12,F-.14,WW,.13,.17,timber);
  for(let a of [-1,1])beam([doorX+a*(WW*.5-.12),Y-.48,F-.18],[doorX+a*(WW*.5-.12),Y-drop-.08,F-depth+.08],.07,timber);
  box(doorX,Y-drop-.055,F-depth,WW,.12,.09,lead);
  if(i===3){
   // A real open porch shelter for coastal rain: two square stone piers
   // bear under the eave, not a new detached house or obstructing threshold.
   const px=WW*.5-.20,Z=F-depth+.14,capY=Y-drop+.035,baseY=y;
   for(let sg of [-1,1]){
    box(doorX+sg*px,(capY+baseY)*.5,Z,.24,capY-baseY,.24,stone);
    box(doorX+sg*px,baseY+.085,Z,.36,.17,.36,stone);
    box(doorX+sg*px,capY-.055,Z,.35,.11,.35,stone);
   }
  }
 }box(doorX-.42,y+1.025,F+.43,.065,1.86,.83,door);box(doorX-.42,y+1.075,F+.73,.10,.08,.06,m.steel);
 // Side and rear glazing, with genuine thickness and independent reveals.
 for(let s0 of [-1,1]){let X=x+s0*(w/2-D/2),Z=z+(i%2?.9:-.6),W=i===2?1.0:1.21,ht=1.05;
  skin('x',X,F+D/2,K-D/2,y+.05,y+.42,[],stone);skin('x',X,F+D/2,K-D/2,y+.42,y+H,[[Z-W/2,Z+W/2,y+1.61-ht/2,y+1.61+ht/2]],i===3&&s0===-1?chalkFinish('slate',3):wall);
  aperture('x',X,s0,Z,y+1.61,W,ht,2);
 }
 let bw=i===4?1.45:1.14,bx=x+(i%2?1.4:-1.1);
 skin('z',K,x-w/2,x+w/2,y+.05,y+.42,[],stone);skin('z',K,x-w/2,x+w/2,y+.42,y+H,[[bx-bw/2,bx+bw/2,y+1.03,y+2.19]]);aperture('z',K,1,bx,y+1.61,bw,1.16,2);
 // Thick, slate-shingled roof volumes, ridge and eaves. (No thin decorative strips on tile faces.)
 const rand=rr(0,.07),rise=(gableFront?w:d)*([.29,.23,.37,.26,.24][i]+rand*.32),U=w/2+.25,V=d/2+.27,run=gableFront?U:V,ang=Math.atan2(rise,run),L=Math.hypot(rise,run);
 const hip=i===4,hipHalf=Math.max(.6,V-U*.82);weather.roof(rise,hip);
 // i4: closed four-sided hipped slate roof, no attic gable pretending to
 // open into empty air. Each actual roof panel is a shallow solid prism.
 if(hip){
   const Y=y+H,pt=(a,b,c)=>[x+a,Y+b,z+c],A=pt(-U,0,-V),B0=pt(U,0,-V),C=pt(U,0,V),D0=pt(-U,0,V),E=pt(0,rise,-hipHalf),F0=pt(0,rise,hipHalf);
   const quad=(points)=>{
    const n=points.length,v=[],uv=[],index=[],add=(p,h)=>{v.push(p[0],p[1]+h,p[2]);uv.push(p[0]*.30,p[2]*.30);};
    for(const q of points)add(q,0);for(const q of points)add(q,-.13);
    for(let q=1;q<n-1;q++){index.push(0,q,q+1,n,n+q+1,n+q);}
    for(let q=0;q<n;q++){let next=(q+1)%n;index.push(q,next,n+next,q,n+next,n+q);}
    const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(v,3));gg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));gg.setIndex(index);gg.computeVertexNormals();mesh(gg,slate,'Island 2 hipped solid slate panel');
   };
   // Vertex order gives upward roof face normals.
   quad([A,E,B0]);quad([B0,E,F0,C]);quad([C,F0,D0]);quad([D0,F0,E,A]);
   for(let S of [[A,B0],[B0,C],[C,D0],[D0,A]])beam(S[0],S[1],.10,lead);
   for(let S of [[A,E],[B0,E],[C,F0],[D0,F0],[E,F0]])beam(S[0],S[1],.10,slate);
 }else{
 for(let sg of [-1,1]){
  if(gableFront)box(x+sg*U*.5,y+H+rise*.5,z,L,.135,V*2,slate,0,0,-sg*ang);
  else box(x,y+H+rise*.5,z+sg*V*.5,U*2,.135,L,slate,0,sg*ang,0);
  if(gableFront){beam([x+sg*U,y+H-.055,z-V],[x+sg*U,y+H-.055,z+V],.10,lead);pipe([x+sg*U,y+H-.12,z-V],[x+sg*U,y+H-.12,z+V],.056,lead);}
  else{beam([x-U,y+H-.055,z+sg*V],[x+U,y+H-.055,z+sg*V],.10,lead);pipe([x-U,y+H-.12,z+sg*V],[x+U,y+H-.12,z+sg*V],.056,lead);}
 }
 if(gableFront)beam([x,y+H+rise+.018,z-V],[x,y+H+rise+.018,z+V],.16,slate);
 else beam([x-U,y+H+rise+.018,z],[x+U,y+H+rise+.018,z],.16,slate);
 if(heroStone)sampleRoofCover(x,y+H,z,U,V,rise,gableFront,false,timber);
 // Gable ends are actual extruded masonry triangles; selected houses have real attic openings.
 for(let sg of [-1,1]){
  const half=gableFront?w/2:d/2,attic=(i===0||i===2||i===4)&&rise>1.65,gw=i===2?.78:.68,gh=.68,gy=.78;
  let sh=new T.Shape();sh.moveTo(-half,0);sh.lineTo(half,0);sh.lineTo(0,rise);sh.closePath();
  if(attic){let cut=new T.Path();cut.moveTo(-gw/2,gy-gh/2);cut.lineTo(-gw/2,gy+gh/2);cut.lineTo(gw/2,gy+gh/2);cut.lineTo(gw/2,gy-gh/2);cut.closePath();sh.holes.push(cut);}
  let ge=new T.ExtrudeGeometry(sh,{depth:D,steps:1,bevelEnabled:false});ge.translate(0,0,-D/2);
  let wm=mesh(ge,wall,'Island 2 solid chalk gable');if(gableFront)wm.position.set(x,y+H,z+sg*d/2);else{wm.position.set(x+sg*w/2,y+H,z);wm.rotation.y=Math.PI/2;}
  if(attic){if(gableFront)aperture('z',z+sg*d/2,sg,x,y+H+gy,gw,gh,2);else aperture('x',x+sg*w/2,sg,z,y+H+gy,gw,gh,2);}
 }
 } // original gables are retained on four houses
 // Actual double chimney variants, seated below the slope, independent from house roof orientation.
 const chCount=i===1||i===2?2:1;
 for(let c=0;c<chCount;c++){let cx=x+(c?-.23:.22)*w,cz=z+(i%2?.18:-.14)*d,rel=hip?Math.max(Math.abs(cx-x)/U,Math.max(0,(Math.abs(cz-z)-hipHalf)/(V-hipHalf))):gableFront?Math.abs(cx-x)/U:Math.abs(cz-z)/V,seat=y+H+rise*(1-rel)-.16,top=seat+(i===2?1.55:1.24),CW=c?.50:.66;box(cx,(seat+top)*.5,cz,CW,top-seat,.59,stone);box(cx,top+.057,cz,CW+.19,.115,.78,lead);for(let sg of [-1,1])cyl(cx+sg*.16,top+.22,cz,.094,.34,lead);}
 // Drain each roof end to the foundation. Pairs of clips physically tie downpipe back to wall.
 let gutterX=gableFront?x+U:x+w*.42,gutterZ=gableFront?z-d*.42:F-.27;weather.pipe(gutterX,gutterZ);
 const drainFloor=surface(gutterX,gutterZ,false,true)?.y??height(gutterX,gutterZ);
 const tank=i===1||i===4;
 const tx=gableFront?gutterX+.34:gutterX,tz=gableFront?gutterZ+.23:gutterZ-.38;
 const drainGround=surface(tx,tz,false,true)?.y??height(tx,tz),inlet=tank?drainGround+1.02:y+.27;
 pipe([gutterX,y+H-.12,gutterZ],[gutterX,inlet,gutterZ],.042,lead);
 for(let Y of [y+.92,y+H*.57])if(Y>inlet+.04)pipe([gableFront?x+w*.50:gutterX,Y,gableFront?gutterZ:F],[gutterX,Y,gutterZ],.025,lead);
 // Actual roof downpipe terminates by gravity into a real tank/catchpit.
 // No wet witness or connection to the K2 puzzle rail.
 if(tank){
  const r=.29,h=.79,baseY=drainGround+.10;
  box(tx,drainGround+.05,tz,.75,.10,.75,stone);cyl(tx,baseY+h*.5,tz,r,h,lead,32);cyl(tx,baseY+h+.025,tz,r+.018,.05,sash,32);
  for(const k of [.18,.62])cyl(tx,baseY+k,tz,r+.010,.028,lead,32);
  pipe([gutterX,inlet,gutterZ],[tx,baseY+h+.055,tz],.042,lead);
  pipe([tx+.23,baseY+.14,tz],[tx+.39,baseY+.14,tz],.024,lead);
  const overflow=surface(tx+.40,tz,false,true)?.y??drainGround;
  pipe([tx+r,baseY+h-.08,tz],[tx+.44,baseY+h-.08,tz],.027,lead);pipe([tx+.44,baseY+h-.08,tz],[tx+.44,overflow+.03,tz],.027,lead);
 }else{
  const top=drainFloor+.015;pipe([gutterX,inlet,gutterZ],[gutterX,top,gutterZ],.042,lead);
  box(gutterX,top-.045,gutterZ,.42,.09,.39,stone);for(let j=-2;j<=2;j++)box(gutterX+j*.062,top+.012,gutterZ,.020,.026,.32,lead);
 }

 // Room visible through glass; ordinary beam, table and cabinet behind the clear entrance.
 box(x,y+.03,z,w-.28,.08,d-.30,timber);
 function table(X,Z,W=1.2,D=.66,Y=.74){box(X,y+Y,Z,W,.075,D,timber);for(const sg of [-1,1])for(const sz of [-1,1])box(X+sg*(W*.5-.10),y+Y*.46,Z+sz*(D*.5-.08),.065,Y*.91,.065,timber);}
 let loftRoute=null;const drainRoute={index:i,type:tank?'roof cistern':'roof soakaway',pipe:[[gutterX,y+H-.12,gutterZ],[gutterX,inlet,gutterZ]],outlet:tank?[tx,drainGround+.945,tz]:[gutterX,drainFloor+.015,gutterZ]};
 if(i===0){
  table(x+w*.19,z+.42,1.22,.78);
  // Compact domestic kitchen along original rear wall; stone basin has true
  // open center, not decorative rectangle floating on a countertop.
  const cx=x-w*.2,cz=K-.56;
  box(cx,y+.43,cz,1.58,.79,.66,door);
  box(cx-.43,y+.86,cz,.69,.09,.66,stone);box(cx+.43,y+.86,cz,.69,.09,.66,stone);
  for(const sg of [-1,1])box(cx,y+.86,cz+sg*.28,.17,.09,.105,stone);
  box(cx,y+.71,cz,.39,.045,.44,lead);for(const sg of [-1,1]){box(cx+sg*.19,y+.79,cz,.028,.16,.43,lead);box(cx,y+.79,cz+sg*.205,.36,.16,.028,lead);}
  pipe([cx,y+.89,cz+.24],[cx,y+1.05,cz+.24],.015,lead);pipe([cx,y+1.05,cz+.24],[cx,y+1.05,cz+.09],.015,lead);
 }else if(i===1){
  table(x+w*.16,z+.64,1.85,.72,.89);box(x-w*.22,y+.47,K-.52,.92,.94,.49,door);
 }else if(i===2){
  // Actual half-storey storage gallery with climbable straight stair in
  // the right rear of this tallest cottage. The old front path is clear.
  table(x-w*.18,z+.38,1.28,.65);
  const stairX=x+2.25,lo=y+.07,hi=y+2.28,N=13,rise=(hi-lo)/N,tread=.27,start=z-1.35,end=start+N*tread,W=1.24;
  for(let k=0;k<N;k++){let Y=lo+(k+1)*rise,Z=start+(k+.5)*tread;box(stairX,Y-.038,Z,W,.076,tread+.002,timber);box(stairX,Y-rise*.5-.037,start+k*tread+.03,W-.10,rise,.055,timber);}
  for(const sg of [-1,1]){let sx=stairX+sg*(W*.5-.09);beam([sx,lo-.10,start],[sx,hi-.10,end],.13,timber);for(let k=0;k<=N;k+=3){let Y=lo+Math.min(k+1,N)*rise,Z=start+Math.min(k,N-.5)*tread;beam([sx,Y,Z],[sx,Y+.96,Z],.055,timber);}beam([sx,lo+.99,start],[sx,hi+.99,end],.057,timber);}
  const rear=K-.32,left=x-w*.5+.32,right=stairX-W*.5+.035,front=end-.32;
  box((left+right)*.5,hi-.08,(front+rear)*.5,right-left,.16,rear-front,timber);
  box(stairX,hi-.08,(end+rear)*.5,W+.10,.16,rear-end,timber);
  for(let xx=left+.12;xx<right;xx+=1.45){beam([xx,hi-.17,front-.04],[xx,hi-.17,rear+.06],.17,timber);box(xx,lo+.90,front+.15,.13,1.80,.13,timber);}
  rail(left+.1,front+.03,right-.10,front+.03,hi,timber);
  const landZ=(end+rear)*.5;
  loftRoute=[[stairX,lo,start-.45],[stairX,lo,start-.10],[stairX,hi,end+.32],[stairX,hi,landZ],[x-.78,hi,landZ]];
 }else if(i===3){
  table(x+w*.18,z+.68,1.68,.86);box(x-w*.22,y+.47,z+d*.25,.92,.94,.49,door);
 }else{
  table(x+w*.18,z+.23,1.05,.62);box(x-w*.22,y+.47,z+d*.25,.92,.94,.49,door);
 }
 deckAt(x,F-.60,w+.34,1.23,y,false);return{door:[doorX,y,F-1.12],x,z,y,ww:w,dd:d,loftRoute,drainRoute};

}

function houseV2(x,z,ww,dd,H,style,ground=0,stilt=0,gableFront=true,accent=false){if(s===2&&style==="white")return whiteCottage(x,z,ww,dd,H,ground,stilt,gableFront,accent);if(s===1||(s===3&&(style==='wood'||style==='red')))return coastalHouse(x,z,ww,dd,H,style,ground,stilt,gableFront,accent);let floor=ground+stilt,y=floor,wall=style==='white'?m.plaster:style==='stone'?m.concrete:style==='red'?m.red:m.wood,wood=style==='wood'||style==='red',D=.15,front=z-dd/2,back=z+dd/2;
 if(stilt>.1){for(let dx of [-ww*.39,ww*.39])for(let dz of [-dd*.35,dd*.35]){let sx=x+dx,sz=z+dz,q=surface(sx,sz),gy=q?Math.min(q.y-.1,ground-.22):B?-3.1:-2.7;box(sx,(gy+y)*.5,sz,.27,y-gy,.27,m.darkwood);beam([sx,gy+.25,sz],[x+dx*.4,y-.13,z-dz],.12,m.darkwood);}
 }else foundation(x,z,ww,dd,y+.05);
 box(x,y-.05,z,ww+.18,.20,dd+.17,wood?m.darkwood:m.stone);
 let dx=x-ww*.25,door=.92,wx=x+ww*.23,wwin=Math.min(1.24,ww*.23);
 let holes=[[dx-door/2,dx+door/2,y+.051,y+1.97],[wx-wwin/2,wx+wwin/2,y+1.02,y+2.13]];
 // Upper openings are on separate partition intervals (openWall expects non-overlapping x intervals),
 // cut the front below/beyond floor junction for true two-level shells.
 const tall=s===1&&H>4.9;
 if(tall){let h2=y+2.8;openWall(x-ww/2,x+ww/2,y+.05,h2,front,D,wall,holes);let x1=x-ww*.25,x2=x+ww*.27,hw=.57;openWall(x-ww/2,x+ww/2,h2,y+H,front,D,wall,[[x1-hw,x1+hw,y+3.22,y+4.38],[x2-hw,x2+hw,y+3.22,y+4.38]]);trimWindow(x1,y+3.8,front,1.14,1.16,accent);trimWindow(x2,y+3.8,front,1.14,1.16,false);box(x,y+2.72,z,ww-.20,.15,dd-.20,m.darkwood);
 }else openWall(x-ww/2,x+ww/2,y+.05,y+H,front,D,wall,holes);
 box(x,y+H*.50,back,ww,H,D,wall);
 for(let side of [-1,1]){let X=x+side*(ww*.5-D*.5);box(X,y+H*.50,z-D*.25,D,H,dd-D,wall);box(X+side*.055,y+1.55,z+.34,.042,.96,1.02,m.glass);box(X+side*.08,y+2.08,z+.34,.07,.07,1.12,m.frame);box(X+side*.08,y+1.04,z+.34,.07,.07,1.12,m.frame);}
 // A realistic open doorway, no painted-on entrance. Door leaf swung inside; actual floor extends beneath.
 for(let s of [-1,1])box(dx+s*.49,y+1.0,front-.04,.10,2.02,.18,m.darkwood);box(dx,y+2.01,front-.04,1.06,.09,.18,m.darkwood);box(dx-.42,y+1.03,front+.43,.065,1.86,.83,m.darkwood);box(dx-.42,y+1.07,front+.73,.10,.08,.06,m.steel);trimWindow(wx,y+1.57,front,wwin,1.11,accent);
 if(wood){for(let k=.22;k<H;k+=.26){let q=k+y;box(x-ww*.37,q,front-.09,ww*.24,.024,.018,m.darkwood);box(x+ww*.38,q,front-.09,ww*.24,.024,.018,m.darkwood);if(k>=2.18||k<.96)box(x+ww*.015,q,front-.09,ww*.49,.024,.018,m.lightwood);}}
 if(s===3&&style==='stone'){
 // Retain the raised masonry skirting only at the walls; the former
 // solid slab crossed the whole doorway and created a false 34cm step.
 openWall(x-ww/2,x+ww/2,y+.05,y+.34,front,.19,m.stone,[[dx-.46,dx+.46,y+.05,y+.34]]);
 box(x,y+.195,back,ww,.29,.19,m.stone);
 for(let sg of [-1,1])box(x+sg*(ww*.5-.065),y+.195,z,.19,.29,dd-.17,m.stone);
 }else box(x,y+.28,z,ww+.055,.12,dd+.055,wood?m.darkwood:m.stone);let rr0=(gableFront?ww:dd)*(.23+rr(0,.08));if(gableFront)gable(x,y+H,z,ww,dd,rr0,accent?m.rustRoof:m.roof,wall);else roof(x,y+H,z,ww,dd,rr0,m.roof);
 // Roof drainage and weathered foundation tied to actual construction.
 for(let side of [-1,1]){let sz=side<0?front-.26:back+.26;beam([x-ww*.48,y+H+.05,sz],[x+ww*.48,y+H+.05,sz],.07,m.darkwood);pipe([x+ww*.44,y+H+.04,sz],[x+ww*.44,y+.16,sz],.032,m.iron);}
 if(!wood||s===1){let ch=x+ww*.21,cz=z+dd*.20;box(ch,y+H+rr0*.62+.58,cz,.50,1.35,.46,m.stone);box(ch,y+H+rr0*.62+1.29,cz,.64,.16,.60,m.darkwood);}
 if(s===1){for(let i=0;i<2;i++){let xx=x+(i?1:-1)*ww*.48;box(xx,y+H*.50,front-.10,.09,H,.08,m.darkwood);}if(tall){let bx0=x-ww*.11;deckAt(bx0,front-.79,ww*.65,1.41,y+2.72,true);rail(bx0-ww*.31,front-1.40,bx0+ww*.31,front-1.40,y+2.72,m.iron);}for(let d of [-1,1]){let X=x+d*(ww*.5+.06);for(let k=1;k<Math.floor(H/.29);k++)if(k%9!==0)box(X,y+k*.29,z,.025,.018,dd*.98,m.darkwood);}}
 // Tiny inside furnishing visible through open threshold; support and room are not hollow facades.
 box(x+ww*.18,y+.72,z-.11,1.10,.07,.60,m.wood);for(let a of [-1,1])for(let b of [-1,1])box(x+ww*.18+a*.46,y+.35,z-.11+b*.24,.05,.69,.05,m.darkwood);box(x-ww*.22,y+.47,z+dd*.25,.92,.94,.49,m.darkwood);
 // Veranda and appropriate stairs aligned with door.
 let vZ=front-.60;deckAt(x,vZ,ww+.34,1.23,y,wood);
 if(stilt>.1){let run=Math.ceil(stilt/.17)*.30;stairUp(dx,front-1.22-run,1.22,ground,y);}
 return {door:[dx,y,front-1.12],x,z,y,ww,dd};
}
function crateStack(x,z,y=0,n=3){for(let i=0;i<n;i++){let w=.70+rr(0,.20);crate(x+i*.92,z,w,y);if(i%3===1)crate(x+i*.92,z,.57,y+w*.90);}}
// V8 station-four only. Meter-based weathered industrial materials.
// Each actual wall/roof part gets separate paint, oxide and seam geometry;
// fine oxidation/roughness are correlated texture fields, not pasted photos.
function worksFinish(kind,variant=0){
 const key='worksV9:'+kind+':'+variant;if(cache[key])return cache[key];
 const palette={wall:[0x718083,0x64777a,0x717c7d],roof:[0x516163,0x58676a],frame:[0x53666a,0x606c6d],rust:[0x78604d,0x654d40],cement:[0x81827c,0x777e79],paving:[0x888783,0x777c79]}[kind]||[0x646766];
 const mat=new T.MeshStandardMaterial({name:'EP07.V9 industrial '+kind,color:palette[variant%palette.length],roughness:kind==='frame'?.63:kind==='roof'?.77:kind==='paving'?.86:.88,metalness:kind==='cement'||kind==='paving'?0:kind==='rust'?.19:.44});
 mat.userData={ep07PBR:'industrialFinish',ep07Texture:'industrialFinish',physicalTile:true};
 // Seam/oxidation/drip pattern is evaluated continuously in station-local
 // *metres*; no repeated 2.1m square tile or texture edge. Rust changes
 // metallic response and roughness where moisture reaches real seams.
 const wall=kind==='wall',roof=kind==='roof',pav=kind==='paving',cement=kind==='cement',metal=!pav&&!cement;
 const seed=String((variant%7)*7.13+(wall?5.2:roof?13.1:pav?23.4:7.5));
 mat.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWorksLocal; varying vec3 vWorksNorm;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 epW=vec4(position,1.); vec3 enW=normal;\n#ifdef USE_INSTANCING\n epW=instanceMatrix*epW; enW=mat3(instanceMatrix)*enW;\n#endif\n vWorksLocal=epW.xyz; vWorksNorm=normalize(enW);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorksLocal; varying vec3 vWorksNorm;\nfloat w9Hash(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z); }\nfloat w9Noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(w9Hash(i),w9Hash(i+vec2(1,0)),f.x),mix(w9Hash(i+vec2(0,1)),w9Hash(i+vec2(1,1)),f.x),f.y); }');
  const materialCode=`
   vec3 w9N=abs(normalize(vWorksNorm));
   vec2 w9UV=(w9N.y>w9N.x&&w9N.y>w9N.z?vWorksLocal.xz:w9N.z>w9N.x?vWorksLocal.xy:vWorksLocal.zy);
   vec2 w9P=w9UV+vec2(${seed},${seed});
   float w9Broad=w9Noise(w9P*.31),w9Mid=w9Noise(w9P*1.37),w9Micro=w9Noise(w9P*31.);
   float w9Flow=w9Noise(vec2(w9P.x*8.4,w9P.y*.37)),w9Panel=floor(w9UV.x/1.08),w9DeckRow=floor(w9UV.y/3.10);
   float w9SheetID=w9Hash(vec2(w9Panel+${seed},w9DeckRow+7.));
   float w9Lap=1.-smoothstep(.005,.022,abs(fract(w9UV.x/1.08)-.5)),w9End=1.-smoothstep(.003,.013,abs(fract(w9UV.y/3.10+(mod(w9Panel,2.)*.14))-.5));
   float w9Damp=(1.-smoothstep(.18,1.25,vWorksLocal.y))*smoothstep(.31,.78,w9Broad);
   float w9Rust=0.,w9Wet=0.,w9Bump=0.,w9Shade=1.;
   ${wall?`
    // Each real metre-wide sheet gets a continuous, downward
    // runoff track, with wider stain at laps and dissimilar lengths.
    // Pattern is fixed in station-local coordinates, never screen noise.
    float w9U=fract(w9UV.x/1.08),w9S=w9Hash(vec2(w9Panel+${seed},13.3));
    float w9DripX=.18+.64*w9S,w9DripW=.022+.058*w9Hash(vec2(w9Panel+4.1,${seed}+21.));
    float w9Meander=.020*(w9Noise(vec2(w9Panel+12.5,w9P.y*.72))-.5);
    float w9Track=1.-smoothstep(w9DripW,w9DripW+.052,abs(w9U-w9DripX+w9Meander));
    float w9Run=smoothstep(.22,.81,w9Noise(vec2(w9Panel*1.7+${seed},w9P.y*.23)));
    float w9LapWick=(1.-smoothstep(.028,.10,abs(w9U-.5)))*smoothstep(.28,.79,w9Flow);
    float w9Streak=smoothstep(.48,.83,w9Flow)*smoothstep(.22,.78,w9Mid);
    w9Wet=clamp(.46*w9Track*w9Run+.35*w9Damp+.17*w9LapWick,0.,.82);
    w9Rust=clamp(.31*w9Streak+.40*w9Track*w9Run+.44*w9LapWick+.32*w9Damp+.12*w9End,0.,.90);
    w9Shade=.97+.14*(w9SheetID-.5)+.11*(w9Broad-.5)+.06*(w9Micro-.5)-.09*w9Lap-.075*w9End-.075*w9Wet;
    w9Bump=.0023*w9Micro+.0038*w9Mid-.0020*w9Lap+.0015*w9LapWick;
   `:roof?`
    float w9Seam=1.-smoothstep(.004,.024,abs(fract(w9UV.y/.74)-.5));
    w9Rust=.44*smoothstep(.49,.78,w9Flow)*smoothstep(.28,.74,w9Mid)+.20*w9Seam;
    w9Shade=.94+.08*(w9Broad-.5)+.06*(w9Micro-.5)-.09*w9Seam;
    w9Bump=.0025*w9Micro+.004*w9Seam;
   `:pav||cement?`
    float w9Cx=abs(fract(w9UV.x/2.45+.10*sin(w9DeckRow*2.1))-.5),w9Cz=abs(fract(w9UV.y/3.10)-.5);
    float w9Joint=1.-smoothstep(.002,.009,min(w9Cx,w9Cz));
    w9Wet=smoothstep(.49,.83,w9Broad)*smoothstep(.24,.72,w9Mid);
    w9Shade=.92+.11*(w9Broad-.5)+.085*(w9Mid-.5)+.09*(w9Micro-.5)-.10*w9Wet-.10*w9Joint;
    w9Bump=.0032*w9Micro+.0040*w9Mid-.006*w9Joint;
   `:`
    w9Rust=.36*smoothstep(.45,.81,w9Flow)*smoothstep(.31,.75,w9Mid)+.20*w9Damp;
    w9Shade=.95+.11*(w9Broad-.5)+.065*(w9Micro-.5);
    w9Bump=.0023*w9Micro+.003*w9Mid;
   `}
   vec3 w9Base=diffuseColor.rgb*w9Shade;
   // Oxide is a mineral dielectric layer, not a metallic orange paint.
   diffuseColor.rgb=mix(w9Base,${wall?'vec3(.181,.091,.048)':'vec3(.115,.071,.043)'}*(.82+.30*w9Mid),w9Rust*${wall?'.76':'.66'});
   `;
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',materialCode)
  .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;roughnessFactor=clamp(roughnessFactor+(${metal?(wall?'.16*w9Rust-.14*w9Wet':'.12*w9Rust'):'.05*(w9Micro-.5)-.22*w9Wet'}),.43,.99);`)
  .replace('#include <metalnessmap_fragment>',`float metalnessFactor=metalness;metalnessFactor*=1.-w9Rust*.91;`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    // Analytic millimetre-scale height derivation in view-space. No
    // fake oversized normal tiling on metre-wide sheet sections.
    vec3 w9Pos=-vViewPosition;vec3 w9R1=cross(dFdy(w9Pos),normal),w9R2=cross(normal,dFdx(w9Pos));
    float w9Det=dot(dFdx(w9Pos),w9R1);
    vec3 w9Grad=sign(w9Det)*(dFdx(w9Bump)*w9R1+dFdy(w9Bump)*w9R2);
    normal=normalize(max(abs(w9Det),.000001)*normal-w9Grad);
  `);
 };
 mat.customProgramCacheKey=()=> 'industrialV9:'+kind+':'+variant;return cache[key]=mat;
}
function serviceShed(x,z,ww,dd,H,y=0,wood=false,crossLane=null){let wall=s===4?worksFinish('wall',Math.abs(Math.round(x))%3):s===3&&wood?coastalFinish('vertical',Math.abs(Math.round(x))%3):s===1&&wood?coastalFinish('vertical',2):wood?m.wood:m.concrete,front=z-dd*.5,pw=ww*.43;
 foundation(x,z,ww,dd,y+.02);box(x,y-.03,z,ww+.2,.14,dd+.2,m.stone);
 const shed=s===1||s===3||s===6,shedGlass=shed?(cache.__shedGlass||(cache.__shedGlass=new T.MeshPhysicalMaterial({name:'EP07 net shed true glazing',color:0x819391,roughness:.20,transparent:true,opacity:.40,depthWrite:false,side:T.DoubleSide,ior:1.5}))):m.glass,openings=[[x-pw/2,x+pw/2,y+.001,y+H*.68]];
 const band=y+H*.84-.32;
 openWall(x-ww*.5,x+ww*.5,y,shed?band:y+H,front,.18,wall,openings);
 if(shed){let holes=[];for(let j=0;j<7;j++){let X=x-ww*.37+j*ww*.12;holes.push([X-ww*.036,X+ww*.036,band,y+H*.84+.32]);}openWall(x-ww*.5,x+ww*.5,band,y+H,front,.18,wall,holes);}
 box(x,y+H*.5,z+dd*.5,ww,H,.17,wall);for(let sg of [-1,1]){
 const X=x+sg*ww*.5;
 if(crossLane){
  // True thick lateral door openings, not invisible collision masks.
  const a=crossLane.z-crossLane.width/2,b=crossLane.z+crossLane.width/2,back=z+dd*.5,holeH=3.45;
  box(X,y+H*.5,(front+a)*.5,.18,H,a-front,wall);
  box(X,y+H*.5,(b+back)*.5,.18,H,back-b,wall);
  box(X,y+(H+holeH)*.5,(a+b)*.5,.18,H-holeH,b-a,wall);
  for(let Z of [a-.08,b+.08]){box(X,y+holeH*.5,Z,.36,holeH,.17,m.iron);box(X,y+.14,Z,.54,.28,.38,m.concrete);}
  box(X,y+holeH+.09,crossLane.z,.40,.18,crossLane.width+.32,m.iron);
  box(X,y+holeH+.36,crossLane.z,.32,.30,crossLane.width+.55,m.steel);
 }else if(shed){let W=dd*.57,bot=H*.74-.405,top=H*.74+.405;
  box(X,y+bot*.5,z,.18,bot,dd,wall);box(X,y+(top+H)*.5,z,.18,H-top,dd,wall);
  for(let j of [-1,1]){box(X,y+H*.74,z+j*(W+dd)*.25,.18,.81,(dd-W)*.5,wall);box(X,y+H*.74,z+j*W*.5,.21,.91,.075,m.iron);}
  box(X,y+H*.74-.405,z,.23,.08,W+.08,m.iron);for(let j of [-1,0,1])box(X,y+H*.74,z+j*W*.25,.08,.81,.04,m.iron);
 }else box(X,y+H*.5,z,.18,H,dd,wall);
 box(X,y+H*.74,z,.06,.81,dd*.57,shedGlass);
 box(X,y+H*.83,z,.09,.07,dd*.60,m.iron);
 }
 for(let a of [-1,1])box(x+a*pw/2,y+H*.34,front-.04,.16,H*.68,.24,m.iron);box(x,y+H*.68,front-.035,pw+.2,.16,.20,m.iron);
 roof(x,y+H,z,ww,dd,dd*(s===3?(z>65?.195:.16):.13),s===4?worksFinish('roof',Math.abs(Math.round(x))%2):s===3?coastalFinish('slate',Math.abs(Math.round(x))%3):s===1?coastalFinish('slate',1):m.roof);for(let j=0;j<7;j++){let xx=x-ww*.37+j*ww*.12;box(xx,y+H*.84,shed?front:front-.025,shed?ww*.072:ww*.065,.64,.035,shedGlass);if(shed){for(let a of [-1,1]){box(xx+a*ww*.036,y+H*.84,front-.09,.045,.71,.12,m.iron);box(xx,y+H*.84+a*.32,front-.09,ww*.072+.04,.045,.12,m.iron);}}else box(xx,y+H*.84,front-.05,.055,.64,.05,m.iron);}
 // V41 first-island working shed: real rear eave catch gutter and outfall.
 // No new object on the public front threshold or in the wet-sorting aisle.
 // The gutter has open channel floor, lips and clips; water drops to a
 // small splash apron at the rear service wall outside existing walk routes.
 if(s===1){
  const d=x<0?-1:1,gZ=z+dd*.5+.34,h0=y+H-.06,a=x-d*(ww*.5+.36),b=x+d*(ww*.5+.36),h1=h0-.060;
  const gutter=M('S1V41WeatheredGutter',0x7b8581,null,.63,.48),oldIron=M('S1V41GutterClip',0x535b57,null,.78,.40);
  beam([a,h0,gZ],[b,h1,gZ],.044,gutter,.15);
  for(const side of [-1,1])beam([a,h0+.054,gZ+side*.068],[b,h1+.054,gZ+side*.068],.066,gutter,.026);
  for(let n=0;n<6;n++){const t=(n+.5)/6,X=mix(a,b,t),Y=mix(h0,h1,t);beam([X,Y-.046,gZ-.13],[X,Y-.046,gZ+.075],.026,oldIron,.035);}
  const X=x+d*(ww*.5+.10),Z=z+dd*.5+.13,ground=surface(X,Z,false,true)?.y??y;
  pipe([b,h1,gZ],[b,h1-.16,gZ],.045,gutter);
  pipe([b,h1-.16,gZ],[X,h1-.25,Z],.045,gutter);
  pipe([X,h1-.25,Z],[X,ground+.31,Z],.045,gutter);
  pipe([X,ground+.31,Z],[X,ground+.18,Z+.23],.045,gutter);
  for(const yy of [y+.34,y+1.46,y+2.61])beam([X,yy,Z],[X,yy,z+dd*.5-.018],.025,oldIron);
  // Flush stone at the real terrain under the outfall, not a floating paver.
  box(X,ground+.015,Z+.23,.46,.075,.52,m.stone);
  anchors.v41FishingShedDrain={gutter:[a,b,gZ,h0,h1],pipe:[X,Z,ground+.18],splash:[X,ground+.0525,Z+.23],neutralWorkOnly:true};
 }
 // Shell has genuine cargo clearance; visible support columns inside.
 for(let a of [-1,1])for(let b of [-1,1]){
  let Z=z+b*dd*.30;if(crossLane&&Math.abs(Z-crossLane.z)<crossLane.width/2+.65)Z=crossLane.z+Math.sign(Z-crossLane.z||1)*(crossLane.width/2+1.20);
  box(x+a*ww*.34,y+H*.5,Z,.16,H,.16,m.iron);
 }
 for(let sg of [-1,1]){
  let X=x+sg*ww*.5;
  if(crossLane){let a=crossLane.z-crossLane.width/2,b=crossLane.z+crossLane.width/2;box(X,y+.23,(front+a)/2,.12,.45,a-front,m.stone);box(X,y+.23,(b+z+dd/2)/2,.12,.45,z+dd/2-b,m.stone);}
  else box(X,y+.23,z,.12,.45,dd+.12,m.stone);
 }
 crateStack(x-ww*.38,z+dd*.24,y,2);
 if(crossLane){
  // Pallet shelving and storage bays are set out around the open loading lane;
  // reserve both pedestrian access and the barrel/cart handling aisle.
  const ZZ=z+dd*.5-1.40,X1=x-ww*.27,X2=x+ww*.27;
  for(let X of [X1,X2]){
   for(let a of [-1,1])for(let b of [-1,1])box(X+a*1.45,y+1.35,ZZ+b*.55,.085,2.7,.095,m.iron);
   for(let H0 of [.16,1.36,2.56])box(X,y+H0,ZZ,3.1,.10,1.24,m.steel);
   for(let a of [-1,0,1])for(let H0 of [.22,1.42])crate(X+a*.96,ZZ,.58,y+H0);
  }
 }

}
function tank(x,z,r,y=0,H=3){cyl(x,y+H*.5,z,r,H,m.steel);cyl(x,y+H+.08,z,r+.035,.16,m.iron);for(let j=1;j<5;j++)cyl(x,y+H*j/5,z,r+.04,.055,m.darkwood);for(let dx of [-r*.6,r*.6])for(let dz of [-r*.6,r*.6])box(x+dx,y+.12,z+dz,.36,.24,.36,m.stone);}
function crane(x,z,H=15,arm=12,y=0,turn=1){for(let dx of [-1.4,1.4])for(let dz of [-1.5,1.5])box(x+dx,y+H*.5,z+dz,.22,H,.22,m.iron);for(let j=0;j<H-1;j+=2.5){let yy=y+j;for(let dz of [-1.5,1.5]){beam([x-1.4,yy,z+dz],[x+1.4,Math.min(y+H,yy+2.5),z+dz],.14,m.rust);beam([x+1.4,yy,z+dz],[x-1.4,Math.min(y+H,yy+2.5),z+dz],.12,m.iron);}for(let dx of [-1.4,1.4])beam([x+dx,yy,z-1.5],[x+dx,Math.min(y+H,yy+2.5),z+1.5],.12,m.iron);}
 box(x,y+H,z,3.4,.36,3.4,m.steel);beam([x,y+H+.2,z],[x+turn*arm,y+H+1.2,z],.49,m.iron,.32);beam([x,y+H+3.1,z],[x+turn*arm,y+H+1.2,z],.14,m.rust);beam([x,y+H, z],[x,y+H+3.1,z],.22,m.iron);pipe([x+turn*arm*.8,y+H+1.0,z],[x+turn*arm*.8,y+H*.43,z],.028,m.black);torHook(x+turn*arm*.8,y+H*.43,z,.18);}
function torHook(x,y,z,r){let q=mesh(new T.TorusGeometry(r,.038,8,24,Math.PI*1.6),m.iron,'crane hook');q.position.set(x,y,z);q.rotation.z=Math.PI*.55;}
// Real hollow clinker skiff. Local datum is the waterline, including B gravity.
// Bow rises, stern has a transom; sealed outer/inner shells and open gunwales.
function dinghy(x,z,waterY,heading=0){
 const mat=coastalFinish('pile'),rim=coastalFinish('trim'),floorMat=coastalFinish('deck'),L=5.50,N=20,C=7,p=[],uv=[],ids=[],ca=Math.cos(heading),sa=Math.sin(heading);
 let rows=[];
 const X=(u,v)=>x+u*ca+v*sa,Z=(u,v)=>z-u*sa+v*ca;
 const xyz=(u,v,h)=>[X(u,v),waterY+h,Z(u,v)];
 for(let i=0;i<=N;i++){
  const t=i/N,u=(t-.5)*L,half=.86*(.76+.24*Math.sin(Math.PI*t))*(1-.93*smooth(.75,1,t)),sheer=.345+.145*t*t+.055*(1-t)**3,keel=-.35+.13*(t**4+(1-t)**5);
  const section=[[-half,sheer],[-half*.91,.035],[-half*.51,keel+.11],[0,keel],[half*.51,keel+.11],[half*.91,.035],[half,sheer]];
  const inner=section.map(([v,h],j)=>[v*.925,h+(j===0||j===C-1?-.034:.055)]);
  rows.push({u,section,inner});
  for(let side=0;side<2;side++)for(const [v,h] of [section,inner][side]){const longitudinal=u+(side?(i===0?.065:i===N?-.065:0):0);p.push(...xyz(longitudinal,v,h));uv.push((u+L*.5)/1.5,h*1.5+v*.45);}
 }
 for(let i=0;i<N;i++)for(let k=0;k<C-1;k++){
  let a=i*C*2+k,b=(i+1)*C*2+k;ids.push(a,b,a+1,a+1,b,b+1);
  a+=C;b+=C;ids.push(a,a+1,b,a+1,b+1,b);
 }
 // Cap sealed rim edges and both end grain sections, not an opaque deck lid.
 for(let i=0;i<N;i++)for(let k of [0,C-1]){let a=i*C*2+k,b=(i+1)*C*2+k;ids.push(a,a+C,b,b,a+C,b+C);}
 for(let i of [0,N]){
  // The aft U-shaped cross section requires a true sealed transom with a
  // separate inner face 65mm inland. The narrow bow closes the same way.
  const row=rows[i],A=i*C*2,stern=i===0;
  for(let shell=0;shell<2;shell++){
   const section=shell?row.inner:row.section,u=row.u+(shell?(stern?.065:-.065):0);
   let mid=p.length/3,midY=(section[0][1]+section[3][1])*.5; p.push(...xyz(u,0,midY));uv.push(.5,midY);
   const offset=A+shell*C,reverse=stern?!!shell:!shell;
   for(let k=0;k<C;k++){let v=offset+k,w=offset+(k+1)%C;if(reverse)ids.push(mid,w,v);else ids.push(mid,v,w);}
  }
  // Only connect the upper transom rail between the two end faces.
  // The remaining U-shaped edges already meet the longitudinal shell;
  // adding a ring there would create triple, non-manifold edges.
  let a=A+C-1,b=A;ids.push(a,b,a+C,b,b+C,a+C);
 }
 // Orient the closed hollow shell consistently by its actual shared edges.
 // This avoids hidden inverted faces in the port/starboard mirrored geometry.
 const edgeMap=new Map(),adj=Array.from({length:ids.length/3},()=>[]);
 for(let i=0;i<ids.length;i+=3)for(const [a,b] of [[ids[i],ids[i+1]],[ids[i+1],ids[i+2]],[ids[i+2],ids[i]]]){
  let key=Math.min(a,b)+','+Math.max(a,b),es=edgeMap.get(key)||[];es.push([i/3,a<b?1:-1]);edgeMap.set(key,es);
 }
 for(const es of edgeMap.values()){
  if(es.length!==2)throw Error('skiff hull is not a closed manifold');
  const [A,B]=es,other=A[1]===B[1];adj[A[0]].push([B[0],other]);adj[B[0]].push([A[0],other]);
 }
 const flip=new Int8Array(ids.length/3).fill(-1),todo=[];
 for(let seed=0;seed<flip.length;seed++)if(flip[seed]<0){
  flip[seed]=0;todo.push(seed);while(todo.length){const a=todo.pop();for(let [b,other] of adj[a]){
   let value=flip[a]^(other?1:0);if(flip[b]<0){flip[b]=value;todo.push(b);}else if(flip[b]!==value)throw Error('inconsistent skiff shell orientation');
  }}
 }
 for(let i=0;i<flip.length;i++)if(flip[i]){let j=i*3,tmp=ids[j+1];ids[j+1]=ids[j+2];ids[j+2]=tmp;}
 let volume=0,reference=new T.Vector3(p[0],p[1],p[2]);
 for(let i=0;i<ids.length;i+=3){
  let a=new T.Vector3().fromArray(p,ids[i]*3).sub(reference),b=new T.Vector3().fromArray(p,ids[i+1]*3).sub(reference),c=new T.Vector3().fromArray(p,ids[i+2]*3).sub(reference);volume+=a.dot(b.cross(c))/6;
 }
 if(volume<0)for(let i=0;i<ids.length;i+=3){let t=ids[i+1];ids[i+1]=ids[i+2];ids[i+2]=t;}
 const hull=new T.BufferGeometry();hull.setAttribute('position',new T.Float32BufferAttribute(p,3));hull.setAttribute('uv',new T.Float32BufferAttribute(uv,2));hull.setIndex(ids);hull.computeVertexNormals();mesh(hull,mat,'hollow clinker fishing skiff shell, actual waterline');
 for(let i=0;i<N;i++)for(let side of [0,C-1]){let a=rows[i],b=rows[i+1],av=a.section[side],bv=b.section[side];beam(xyz(a.u,av[0],av[1]),xyz(b.u,bv[0],bv[1]),.072,rim);}
 // Continuous lapstrake edge on the actual outer shell; longitudinal lines
 // follow the same shape and are not suspended from a decorative rectangle.
 for(let i=0;i<N;i++)for(let side of [0,C-1]){
   const a=rows[i],b=rows[i+1],k=side===0?1:C-2;
   for(let t of [.42,.82]){
    const V=(r)=>[mix(r.section[side][0],r.section[k][0],t),mix(r.section[side][1],r.section[k][1],t)];
    let qa=V(a),qb=V(b);beam(xyz(a.u,qa[0],qa[1]),xyz(b.u,qb[0],qb[1]),.027,rim,.032);
   }
 }

 // Dry, removable slatted sole above the physical sea, under the two seats.
 // Its central open standing bay remains a genuine small deck.
 box(x,waterY+.06,z,3.35,.12,.98,floorMat,heading);
 for(let u of [-1.28,1.18]){
  box(X(u,0),waterY+.295,Z(u,0),.34,.075,1.28,floorMat,heading);
  for(let v of [-.43,.43])box(X(u,v),waterY+.198,Z(u,v),.12,.24,.13,rim,heading);
 }
 // Both skiffs lie along the same lower landing. A removable inner boarding
 // step is on the quay-facing (+Z global) side; actual clearance remains central.
 box(x,waterY+.196,z+.12,.76,.072,.54,floorMat);
 const cleats=[];
 for(let [u,v,h] of [[-2.17,.33,.38],[1.83,.40,.39]]){
  const row=rows[Math.round((u/L+.5)*N)],half=row.section[C-1][0]*.94;
  // Mooring cleat screwed into a true bow/stern cross member seated against both sides.
  box(X(u,0),waterY+h-.09,Z(u,0),.22,.12,half*2,rim,heading);
  let q=xyz(u,v,h);cyl(q[0],q[1]-.023,q[2],.035,.078,m.iron);box(q[0],q[1]+.023,q[2],.19,.035,.065,m.iron,heading);cleats.push(q);
 }
 return {side:[x,waterY+.38,z+.83],cleats};
}
// V6 station 3 ONLY: individual salt-grey boards over true beams/piles, not textured block.
// All dimensions local metres; no changes to the rule bridge or shared interface locations.
function fishingTimber(kind,variant=0){
 let key='v6Fishing:'+kind+':'+variant;if(cache[key])return cache[key];let palette=kind==='board'?[0x8b8478,0x77776d,0x968b79,0x807b70,0xa29b8b]:kind==='wet'?[0x484b43]:[0x666359,0x746f61,0x65665a];
 let mat=new T.MeshStandardMaterial({name:'EP07.station3 marine timber '+kind,color:palette[variant%palette.length],roughness:.91,metalness:0});
 const k='v6FishingTex:'+kind;
 if(!cache[k]){const W=256,H=128,N=W*H,C=new Uint8Array(N*4),Q=new Uint8Array(N*4),rough=new Uint8Array(N*4),ht=new Float32Array(N);
 // Along the UV's u-axis, irregular grain follows continuous individual board length.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let u=x/(W-1),v=y/(H-1),i=y*W+x,p=i*4,n=noise2(u*9+5,v*39+17),g0=noise2(u*5+v*.07,v*32+noise2(u*8,v*6)*1.8),gr=noise2(u*21,v*119),weather=noise2(u*4+40,v*5+19),salt=smooth(.58,.87,weather),edge=1-smooth(.012,.08,Math.min(v,1-v));
 let groove=1-smooth(.021,.08,Math.abs(g0-.44)),a=.86+(n-.5)*.12+(gr-.5)*.038-groove*.085+salt*.065-edge*.04;
 // Tiny pitting and stains only; no baked seams competing with actual board joints.
 for(let j=0;j<3;j++)C[p+j]=cl(255*a+salt*(j===0?4:j===1?5:6),0,255);C[p+3]=255;rough[p]=rough[p+1]=rough[p+2]=cl(210+salt*19+groove*12,0,255);rough[p+3]=255;ht[i]=.016*gr+.027*g0-.010*groove;}
 function a(x,y){return ht[cl(y,0,H-1)*W+cl(x,0,W-1)]};for(let y=0;y<H;y++)for(let x=0;x<W;x++){let dx=(a(x+1,y)-a(x-1,y))*2,dy=(a(x,y+1)-a(x,y-1))*2,l=Math.hypot(dx,dy,1),p=4*(x+y*W);Q[p]=127.5*(1-dx/l);Q[p+1]=127.5*(1-dy/l);Q[p+2]=127.5*(1+1/l);Q[p+3]=255;}
 function tex(data,srgb){let t=new T.DataTexture(data,W,H,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;}
 cache[k]={map:tex(C,true),normalMap:tex(Q,false),roughnessMap:tex(rough,false)};}
 Object.assign(mat,cache[k]);mat.normalScale.set(.27,.27);mat.userData={...mat.userData,ep07PBR:'station3Timber',ep07Texture:'station3Timber',physicalTile:true};return cache[key]=mat;
}
function fishingBoard(x,y,z,len,wid,rz=0,n=0,q=null){let variant=Math.abs(n)%5,m0=fishingTimber('board',variant);
 // V27 S3: actual timbers keep fixed geometry. Near receiving station
 // water darkens fibres; sun/air dries the rack-yard face to warmer,
 // neutral salt timber. Zone edges are interrupted per existing board,
 // not an artificial color rectangle or high-saturation palette.
 if(s===3){
   const recv=(B?1:-1)*35.8,wet=(1-smooth(2.2,4.2,Math.abs(x-recv)))*(1-smooth(.65,1.70,Math.abs(z-37.35))),
     dry=smooth(39.0,40.5,z)*(1-smooth(52.0,53.4,z))*smooth(3.2,5.1,Math.abs(x))*(1-smooth(40.7,43.2,Math.abs(x)));
   const zone=wet>.29?'wet':dry>.39?'dry':null;
   if(zone){let level=zone==='wet'?(wet>.64?2:1):(dry>.72?2:1),id='S3V27Board:'+zone+':'+level+':'+variant;if(!cache[id]){
     let a=m0.clone();a.name='S3 V27 '+(zone==='wet'?'wash-darkened timber':'air-dried gear-yard timber')+' '+level;
     const tone=new T.Color(zone==='wet'?0x626e61:0x9d8e76);a.color.lerp(tone,level===2?.44:.25);a.roughness=zone==='wet'?.72:.91;a.userData={...m0.userData,ep07MoistureZone:zone};cache[id]=a;
   }m0=cache[id];}
 }
 inst(bx,m0,x,y-.049,z,len,.098,wid,q||new T.Quaternion().setFromEuler(new T.Euler(0,rz,0)))}

function fishingDeck(x,z,wx,wz,y=0,alongZ=false){
 const beamMat=fishingTimber('beam',0),wetMat=fishingTimber('wet'),sub=fishingTimber('beam',1);
 // 6mm open joints, 0.098 m deck boards. Low structural skin 18 mm below
 // the board faces keeps route rays and thin plank gaps robust, not a giant floating slab.
 box(x,y-.10,z,wx-.03,.164,wz-.03,sub);
 let long=alongZ?wz:wx,wide=alongZ?wx:wz,rows=Math.ceil(wide/.235),row=wide/rows;
 for(let j=0;j<rows;j++){let cross=-wide/2+(j+.5)*row,lo=-long/2,idx=0;
  while(lo<long/2-.0001){let l=Math.min(long/2-lo,idx===0?Math.min(long,1.3+(j%4)*.73):3.65+.25*Math.sin(j*1.7+idx*1.91));let c=lo+l*.5;
   fishingBoard(x+(alongZ?cross:c),y,z+(alongZ?c:cross),Math.max(.018,l-.006),Math.max(.018,row-.006),alongZ?Math.PI*.5:0,j*3+idx*7);lo+=l;idx++;
  }}
 // Front fascia + edge girders and beam grid sized against actual bathymetric surface.
 for(let sx of [-1,1]){box(x+sx*(wx/2-.135),y-.28,z,.27,.39,wz,beamMat);box(x,y-.28,z+sx*(wz/2-.135),wx,.39,.27,beamMat);}
 let nx=Math.max(2,Math.ceil((wx-.8)/3.6)),nz=Math.max(2,Math.ceil((wz-.8)/3.7));
 for(let i=0;i<=nx;i++){let px=x-wx/2+.40+(wx-.8)*i/nx;
  box(px,y-.24,z,.225,.27,wz-.18,beamMat);
  for(let j=0;j<=nz;j++){let pz=z-wz/2+.40+(wz-.8)*j/nz,q=surface(px,pz),gy=q?Math.min(q.y-.06,y-.55):B?-3.2:-2.8,H=y-.32-gy;box(px,gy+H*.5,pz,.28,H,.28,beamMat);let sea=B?-2.45:-1.25, wetTop=Math.min(y-.4,sea+.24);if(wetTop>gy)box(px,(wetTop+gy)/2,pz,.286,wetTop-gy,.286,wetMat);
   if(i<nx&&j===0)beam([px,gy+.13,pz],[px+(wx-.8)/nx,y-.36,pz],.13,beamMat);
   if(j<nz&&i===0)beam([px,gy+.13,pz],[px,y-.36,pz+(wz-.8)/nz],.13,beamMat);
  }}
 for(let j=0;j<=nz;j++){let pz=z-wz/2+.40+(wz-.8)*j/nz;box(x,y-.37,pz,wx-.22,.24,.29,beamMat);}
}
function fishingWalk(a,b,width){walk(a,b,width,true,false);
 // Real transverse planks on an existing continuous grade, with a 3mm skin.
 let aa=new T.Vector3(...a),bb=new T.Vector3(...b),dv=bb.clone().sub(aa),L=dv.length(),N=Math.ceil(L/.22),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),dv.normalize());
 for(let i=0;i<N;i++){let t=(i+.5)/N,p=aa.clone().lerp(bb,t);p.y-=.016;inst(bx,fishingTimber('board',(i*3)%5),p.x,p.y,p.z,width,.038,L/N-.005,q)}
}
const v17DryNetBatches=new Map();
function v17RackTwine(a,b,r,mat){
 let K=v17DryNetBatches.get(mat);if(!K){K={p:[],idx:[]};v17DryNetBatches.set(mat,K);}
 const A=new T.Vector3(...a),B=new T.Vector3(...b),D=B.clone().sub(A);if(D.lengthSq()<1e-10)return;D.normalize();
 // Two perpendicular solid-width crossed ribbons. The true grid remains
 // open air, rather than an opaque cloth plane; no per-strand draw call.
 const N=new T.Vector3().crossVectors(D,Math.abs(D.y)<.91?up:new T.Vector3(1,0,0)).normalize().multiplyScalar(r);
 const O=new T.Vector3().crossVectors(D,N).normalize().multiplyScalar(r);
 for(const V of [N,O]){const i=K.p.length/3;for(let q of [A.clone().add(V),A.clone().sub(V),B.clone().add(V),B.clone().sub(V)])K.p.push(q.x,q.y,q.z);K.idx.push(i,i+1,i+2,i+2,i+1,i+3);}
}
function flushV17RackTwine(){
 for(let [mat,K] of v17DryNetBatches){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(K.p,3));geo.setIndex(K.idx);geo.computeVertexNormals();let ob=mesh(geo,mat,'S3 actual open fishing twine mesh');ob.userData.neutralWorkOnly=true;}
 v17DryNetBatches.clear();
}
function s3MarineSteel(finish='zinc'){
 const key='S3V41Steel:'+finish;if(cache[key])return cache[key];
 const mapKey='S3V41SteelMaps';if(!cache[mapKey]){
  const W=128,H=128,C=new Uint8Array(W*H*4),Q=new Uint8Array(W*H*4);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   let p=(j*W+i)*4,U=i/W,V=j/H,grain=noise2(U*75+41,V*71+8),spangle=noise2(U*29+8,V*27+13),oxide=smooth(.54,.82,noise2(U*4.0+33,V*3.1+10)),run=smooth(.57,.89,noise2(U*18+5,V*3.2+11));
   const v=cl(227+(grain-.5)*15+(spangle-.5)*29-oxide*24-run*12,0,255),r=cl(130+oxide*57+run*26+(grain-.5)*25,0,255);
   for(let c=0;c<3;c++){C[p+c]=v+(c===0?oxide*4:c===2?-oxide*3:0);Q[p+c]=r;}C[p+3]=Q[p+3]=255;
  }
  function make(a,srgb){const t=new T.DataTexture(a,W,H,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;}
  cache[mapKey]={map:make(C,true),roughnessMap:make(Q,false)};
 }
 const opt=finish==='roller'?[0xb8bbb4,.44,.72]:finish==='oxide'?[0x9a9586,.72,.35]:[0xaaaca1,.67,.60];
 const mat=new T.MeshStandardMaterial({name:'S3 actual aged '+finish+' maritime steel',color:opt[0],roughness:opt[1],metalness:opt[2],...cache[mapKey]});
 mat.userData={ep07PBR:'S3MarineZincV41',ep07Texture:'S3MarineZincV41',physicalTile:true};return cache[key]=mat;
}
function fishingRack(x,z,w,H,base,variant,workState=0){
 // Separate actual working stages instead of eight interchangeable tall
 // scenery frames: drip rack, tensioned air-drying rack, standing repair
 // rack and waist-high folded-gear storage. Keep the actual rack footprint,
 // loading approach and worktop unchanged.
 if(s===3)H=[2.87,2.71,2.31,1.74][workState]+(variant%2)*.07;
 const dep=2.85,lo=base,hi=lo+H,beamMat=fishingTimber('beam',variant%3),ropeMat=M('v6net'+variant%3,[0x777765,0x666b59,0x5e6860][variant%3],null,.94,0),lineMat=M('v6line',0x776f5a,null,.95,0),weightMat=M('v6lead',0x747b73,null,.82,.12);
 const pole=cache.__v6Rope||(cache.__v6Rope=new T.CylinderGeometry(1,1,1,4,1,true));
 function rope(a,b,r,mat=ropeMat){let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),len=v.length();if(len<.0001)return;inst(pole,mat,p.x+v.x*.5,p.y+v.y*.5,p.z+v.z*.5,r,len+.0008,r,new T.Quaternion().setFromUnitVectors(up,v.normalize()));}
 for(let e of [-1,1]){
  let xx=x+e*(w/2+.12);for(let side of [-1,1]){let zz=z+side*dep/2;beam([xx,lo,zz],[xx,hi,z],.17,beamMat,.19);box(xx,lo+.04,zz,.30,.08,.27,s===3?s3MarineSteel('oxide'):m.iron);box(xx,lo+.09,zz,.22,.07,.19,beamMat);
  // Four actual galvanized captive anchor bolts on each existing steel
  // shoe; dimensions fit the 300 x 270mm plate, no new floor obstacle.
  if(s===3)for(let u of [-.117,.117])for(let v of [-.102,.102]){cyl(xx+u,lo+.082,zz+v,.022,.009,s3MarineSteel('roller'));cyl(xx+u,lo+.099,zz+v,.017,.025,s3MarineSteel('oxide'));}
  beam([xx,lo+.48,zz-side*.15],[xx,Math.min(lo+1.8,hi-.18),z+side*.58],.095,beamMat);}
  beam([xx,lo+.55,z-dep*.46],[xx,lo+.55,z+dep*.46],.12,beamMat);
 }
 beam([x-w/2-.25,hi,z],[x+w/2+.25,hi,z],.16,beamMat,.20);
 for(let side of [-1,1]){
  const a=lo+.61,b=hi-.12,C=32+(variant%3)*3,K=15;
  // Old drying nets disappeared at modest overview distance. Use a real
  // approximately 0.18-0.23m fishing mesh and coarse 14-20mm wet rope,
  // not bigger frames or an opaque decal. Hemp tones contrast with gray decking.
  const twine=M('v17S3Grid'+workState+'_'+(variant%3),workState===0?[0x435650,0x4c5b4f,0x4a564c][variant%3]:workState===1?[0x84735a,0x736b54,0x777d5d][variant%3]:[0x646a53,0x796b54,0x68735d][variant%3],null,workState===0?.77:.93,0);
  twine.side=T.DoubleSide;const twineR=workState===0?.0065:workState===1?.0055:.005;
  // Wet gear is loaded slack; repair rack uses only one half and opposite
  // working table; stored gear remains folded on the rack's supported rail.
  if(workState===3){
   if(side===1){box(x,a+.055,z+side*dep*.39,w*.82,.09,.42,beamMat);for(let j=0;j<6;j++)for(let k=0;k<13;k++){
    const X=x-w*.38+k*w*.76/13,Y=a+.12+j*.063,Z=z+side*dep*.39;
    rope([X,Y,Z-.13],[X+w*.76/13,Y+.027,Z+.13],.026,ropeMat);
    rope([X,Y+.027,Z+.13],[X+w*.76/13,Y,Z-.13],.026,lineMat);
   }}}
  if(workState===3||workState===2&&side===1){
   beam([x-w/2-.18,a,z+side*dep*.39],[x+w/2+.18,a,z+side*dep*.39],.105,beamMat);
   if(workState===2){const pz=z+1.0;box(x,lo+.92,pz,2.2,.13,.76,beamMat);
    for(let q of [-1,1])for(let k of [-1,1])box(x+q*.92,lo+.43,pz+k*.27,.11,.86,.11,beamMat);
    // Fine woven repair sample, a few broken strands separate the
    // repaired half from the unworked one. Not a lattice of rigid sticks.
    for(let j=0;j<4;j++)for(let k=0;k<12;k++){if(j===1&&k>=6&&k<=7)continue;let X=x-.83+k*.132,Z=pz-.28+j*.14;
     rope([X,lo+1.,Z],[X+.132,lo+1.009,Z+.14],.0046,ropeMat);
     rope([X+.132,lo+1.003,Z],[X,lo+1.0,Z+.14],.0046,lineMat);
    }
   }
   continue;
  }
  beam([x-w/2-.18,a,z+side*dep*.39],[x+w/2+.18,a,z+side*dep*.39],.105,beamMat);
  function netPoint(u,v){let ss=Math.sin(Math.PI*u),f=Math.sin(Math.PI*v),yy=mix(b-(.15+.065*(variant%3)+(workState===0?.12:0))*ss,a-(.22+.07*(variant%3)+(workState===0?.13:0))*ss,v),zz=z+side*(.03+dep*.36*v+.16*ss*f*(variant%2?1:.73)),xx=x+(u-.5)*w+.037*f*Math.sin(u*5.5+variant);return[xx,yy,zz];}
  // The diamond grid is a real series of connected segments with open air cells.
  let grid=[];for(let j=0;j<=K;j++){let row=[];for(let i=0;i<=C;i++){let u=cl((i+(j%2)*.5)/C,0,1);row.push(netPoint(u,j/K));}grid.push(row);}
  for(let j=0;j<K;j++)for(let i=0;i<=C;i++){if(j%2===0){v17RackTwine(grid[j][i],grid[j+1][i],twineR,twine);if(i>0)v17RackTwine(grid[j][i],grid[j+1][i-1],twineR,twine);}else{v17RackTwine(grid[j][i],grid[j+1][i],twineR,twine);if(i<C)v17RackTwine(grid[j][i],grid[j+1][i+1],twineR,twine);}}
  // Continuous perimeter ropes; lower weighted hem hangs in an arc between tied ends.
  for(let i=0;i<C;i++){rope(netPoint(i/C,0),netPoint((i+1)/C,0),.012,lineMat);rope(netPoint(i/C,1),netPoint((i+1)/C,1),.014,lineMat);}
  for(let j=0;j<K;j++)for(let u of [0,1])rope(netPoint(u,j/K),netPoint(u,(j+1)/K),.010,lineMat);
  for(let i=0;i<=10;i++){let p=netPoint(i/10,0);rope([p[0],hi-.075,z],p,.012,lineMat);}
  for(let i=0;i<=8;i++){let q=netPoint((i+.25)/9,1);cyl(q[0],q[1]-.045,q[2],.026,.083,weightMat);}
  for(let u of [0,1]){let q=netPoint(u,1);rope(q,[q[0],a,z+side*dep*.39],.016,lineMat);}
 }
}
function fishingCoil(x,y,z,r,turns=3){
 let p=[];for(let i=0;i<=turns*32;i++){let t=i/32,a=t*Math.PI*2,q=r*(.75+.13*t);p.push(new T.Vector3(x+q*Math.cos(a),y+.023+.012*t,z+q*Math.sin(a)));}
 let obj=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),turns*32,.017,6,false),M('v6mooring',0x807b67,null,.95,0),'station3 neutral coiled working rope');return obj;
}
function fishingBasket(x,y,z,r=.42,H=.49){
 const rim=M('v6wicker',0x81745d,null,.94,0),dark=M('v6wickerD',0x554e41,null,.96,0);
 cyl(x,y+.036,z,r*.72,.072,dark);
 for(let i=0;i<24;i++){let t=i*Math.PI/12;pipe([x+r*.71*Math.cos(t),y+.06,z+r*.71*Math.sin(t)],[x+r*Math.cos(t),y+H,z+r*Math.sin(t)],.011,rim);}
 for(let i=0;i<8;i++){let f=i/7,rr=r*(.72+.28*f),ring=cache.__v6BasketRing||(cache.__v6BasketRing=new T.TorusGeometry(1,.046,5,32));inst(ring,i%3===0?dark:rim,x,y+.06+(H-.06)*f,z,rr,rr,rr,new T.Quaternion().setFromEuler(new T.Euler(Math.PI*.5,0,0)));}
}
// V16 tangible gear handling: folded net made of open crossed strands,
// weighted lower rope and floats. Local orientation follows real support.
function gearBundle(x,y,z,w,d,angle=0,phase=0){
 const N=phase<2?M('v16WetNetTwine',0x495a55,null,.71,0):M('v16NetTwine',0x647066,null,.91,0),L=M('v16NetLead',0x69614f,null,.92,0),F=M('v16NetFloat',0x99774d,null,.85,0);
 const C=Math.cos(angle),S=Math.sin(angle),P=(u,v,h)=>[x+u*C-v*S,y+h,z+u*S+v*C];
 // Three genuine folded net layers resting on the given carrying surface.
 const U=8,V=5;
 for(let k=0;k<3;k++)for(let j=0;j<V;j++)for(let i=0;i<U;i++){
  let a=-w/2+w*i/U,b=-d/2+d*j/V,du=w/U,dv=d/V;
  let H=(u,v)=>.009+k*.028+.016*Math.sin((u/w+.5)*Math.PI)*Math.sin((v/d+.5)*Math.PI)+.005*Math.sin(i*3+j*5+k+phase);
  let A=P(a,b,H(a,b)),B=P(a+du,b+dv,H(a+du,b+dv)),D=P(a,b+dv,H(a,b+dv)),E=P(a+du,b,H(a+du,b));
  pipe(A,B,.007,N);pipe(D,E,.007,N);
 }
 for(let side of [-1,1]){
  let last=null;for(let i=0;i<=U;i++){let u=-w/2+w*i/U,q=P(u,side*d*.48,.09+.018*Math.sin(i*.8+phase));if(last)pipe(last,q,.018,L);last=q;
   if(side===1&&i%2===0){const E=P(u,side*d*.48,.09+.018*Math.sin(i*.8+phase));inst(cache.__v16CorkFloat||(cache.__v16CorkFloat=new T.SphereGeometry(1,12,8)),F,E[0],E[1],E[2],.045,.032,.032,new T.Quaternion().setFromEuler(new T.Euler(0,-angle,0)));}
  }
 }
}
// Stable hand sorting/drain table, sized for one fisher; open slatted
// worktop drains into the existing waterfront decking, not a fake solid bin.
// Real open-bore terminal only: no closed solid cap in the visible
// water trajectory. The small annular metal lip joins the pipe wall.
function washOpenPipe(A,B,r,mat,name){
 const a=new T.Vector3(...A),b=new T.Vector3(...B),axis=b.clone().sub(a),len=axis.length(),q=new T.Quaternion().setFromUnitVectors(up,axis.clone().normalize()),c=a.clone().add(b).multiplyScalar(.5);
 const outer=mesh(new T.CylinderGeometry(r,r,len,20,1,true),mat,name+' open wall');outer.position.copy(c);outer.quaternion.copy(q);
 const inner=mesh(new T.CylinderGeometry(r-.004,r-.004,len,20,1,true),mat,name+' inner wall');inner.position.copy(c);inner.quaternion.copy(q);inner.material=mat.clone();inner.material.side=T.BackSide;
 const cap=mesh(new T.RingGeometry(r-.004,r,20),mat,name+' actual annular outlet');cap.position.copy(b);cap.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis.clone().normalize());
}
function netDrainBench(x,z,Y,liveSide=0){
 const wood=fishingTimber('beam',1),metal=s===3?s3MarineSteel():M('v16Galv',0x637475,null,.68,.48),roll=s===3?s3MarineSteel('roller'):metal,W=2.5,D=.96,top=Y+.82;
 for(let a of [-1,1])for(let b of [-1,1]){
  const X=x+a*1.12,Z=z+b*.37;
  box(X,Y+.38,Z,.100,.76,.100,metal);box(X,Y+.025,Z,.19,.050,.19,metal);
  if(s===3){for(let e of [-1,1])for(let f of [-1,1])cyl(X+e*.071,Y+.056,Z+f*.071,.012,.015,roll);
   // The small horizontal bracket is fixed to the existing leg/side
   // timber; wear and connection are visible at the actual joints.
   box(X,Y+.696,Z,.135,.045,.135,roll);
  }
 }
 for(let a of [-1,1])box(x,Y+.66,z+a*.37,W-.15,.13,.11,wood);
 for(let a of [-1,1])box(x+a*1.12,Y+.66,z,.12,.13,.85,wood);
 // Same measured timber/slats. Only wet working line underneath the
 // incoming net receives moisture-darkened finish (not an overlay decal).
 const wetSlat=liveSide?wood.clone():null;
 if(wetSlat){wetSlat.name='S3 actual wash-side timber slats';wetSlat.onBeforeCompile=wood.onBeforeCompile;wetSlat.customProgramCacheKey=wood.customProgramCacheKey.bind(wood);wetSlat.userData={...wood.userData};}
 for(let i=0;i<15;i++){const X=x-W/2+.083+i*W/15;box(X,top-.041,z,.13,.082,D,wetSlat&&Math.abs(X-(x-liveSide*.54))<.49?wetSlat:wood);}
 // Raised side lips keep weighted gear on the slats, leaving open front.
 for(let a of [-1,1])box(x+a*(W/2-.045),top+.065,z,.09,.13,D,wood);
 box(x,top+.065,z+D/2-.045,W,.13,.09,wood);
 // Real cylindrical feed roller at the incoming edge with two bearing blocks.
 const rollerZ=z-D/2+.06;
 for(let a of [-1,1]){
  const X=x+a*1.12;
  box(X,top+.023,rollerZ,.15,.046,.16,metal);
  const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
  inst(cyGeo,metal,X,top+.083,rollerZ,.079,.105,.079,rot);
  inst(cyGeo,roll,X+a*.060,top+.083,rollerZ,.060,.022,.060,rot);
  for(let side of [-1,1])cyl(X,top+.050,rollerZ+side*.060,.011,.012,roll);
 }
 pipe([x-1.12,top+.085,rollerZ],[x+1.12,top+.085,rollerZ],.060,roll);
 if(liveSide)gearBundle(x+liveSide*.52,top,z+.12,.76,.59,0,2);else{gearBundle(x-.54,top,z+.06,.87,.60,0,0);gearBundle(x+.52,top,z+.12,.76,.59,0,2);}
 return {top,dimensions:[W,D],position:[x,Y,z],wetSlat};
}
function netRepairTools(x,z,Y){
 const metal=M('v16Galv',0x637475,null,.68,.48),wood=fishingTimber('beam',1),line=M('v16NetTwine',0x647066,null,.91,0);
 // Twine spool rotates on its real axis in an upright holder; no fake keypad.
 for(let a of [-1,1]){box(x+a*.21,Y+.12,z,.055,.24,.20,wood);box(x+a*.21,Y+.014,z,.12,.028,.25,wood);}
 pipe([x-.21,Y+.17,z],[x+.21,Y+.17,z],.016,metal);
 pipe([x-.145,Y+.17,z],[x+.145,Y+.17,z],.085,line);
 for(let a of [-1,1])pipe([x+a*.145,Y+.17,z],[x+a*.16,Y+.17,z],.10,wood);
 // Actual tapered netting shuttle with central open slot (two sides, joined
 // ends); 200mm in real hand scale, flat on the repair table.
 const X=x+.42,Z=z+.12,h=Y+.005;
 for(let a of [-1,1])beam([X-.075,h,Z+a*.023],[X+.075,h,Z+a*.023],.012,wood,.010);
 for(let a of [-1,1])for(let b of [-1,1])beam([X+a*.075,h,Z+b*.023],[X+a*.108,h,Z],.012,wood,.010);
 pipe([X-.07,h+.016,Z],[X+.04,h+.016,Z],.009,line);
}
function fishingSkiff(x,z,heading,datum,moorX,moorZ,hasGear=false){
 // Open clinker workboat with a continuous hull shell and gunwale, not a solid dinghy-shaped block.
 const boatMat=fishingTimber('beam',2),inside=fishingTimber('board',2),L=2.75;
 function P(a,y,b){return new T.Vector3(x+a*Math.cos(heading)-b*Math.sin(heading),datum+y,z+a*Math.sin(heading)+b*Math.cos(heading));}
 const rows=[[-2.72,.04,.09],[-2.25,.44,.05],[-1.35,.75,0],[0,.81,-.05],[1.35,.67,.04],[2.25,.39,.14],[2.72,.025,.27]],verts=[],uv=[],idx=[];
 for(let i=0;i<rows.length;i++){let [xx,w0,k]=rows[i];for(let j=0;j<=8;j++){let q=j/8,a=(-1+2*q),y=-.36+.79*Math.pow(Math.abs(a),1.55)+k;let v=P(xx,y,a*w0);verts.push(v.x,v.y,v.z);uv.push(i/(rows.length-1),q);if(i<rows.length-1&&j<8){let k=i*9+j;idx.push(k,k+9,k+1,k+1,k+9,k+10);}}}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();let hull=boatMat.clone();hull.side=T.DoubleSide;mesh(geo,hull,'station3 open skiff hull');
 for(let side of [-1,1]){for(let i=0;i<rows.length-1;i++){let [a,w,k]=rows[i],[b,W,K]=rows[i+1],p=P(a,.43+k,side*w),q=P(b,.43+K,side*W);beam(p.toArray(),q.toArray(),.075,inside,.075);}}
 for(let xx of [-1.3,1.2]){let p=P(xx,.25,0);box(p.x,p.y,p.z,.24,.075,1.30,inside,-heading);}
 {let p=P(.20,.085,0);box(p.x,p.y,p.z,1.66,.11,1.02,inside,-heading);}
 if(hasGear){const p=P(-.38,.14,-.04);gearBundle(p.x,p.y,p.z,.44,.73,heading,1);}
 // Real mooring catenary from side gunwale to working bollard, no hovering line.
 let p=P(-1.7,.50,Math.sign(x-moorX)*.59),q=new T.Vector3(moorX,.29,moorZ),pts=[];for(let j=0;j<=12;j++){let u=j/12,r=p.clone().lerp(q,u);r.y-=.22*Math.sin(Math.PI*u);pts.push(r);}
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,.018,6,false),M('v6mooring',0x807b67,null,.95,0),'station3 skiff tied to pier');
}
// Real primary interface and distinct lateral harbour facilities.
// Preserve the original V3 harbor phase seed independently of naturally placed rear vegetation.
const V3_PORT_SEED={2:[4233486798,2062052144],3:[1743880954,1940922539],4:[1369610327,328783598],5:[162755168,1763537226],6:[1486262645,2856846097]};
if(s>1)seed=V3_PORT_SEED[s][B?1:0];
const qw=[46,62,94,132,104,116][s-1];if(s===3)fishingDeck(0,24.49,qw,9.02,0);else if(s!==5&&s!==6)deckAt(0,24.5,qw,9,0,s<=3);
box(0,-.033,20.54,5.4,.066,1.08,m.steel);
for(let i=-qw/2+2;i<qw/2-1;i+=6)if(Math.abs(i)>3.5){
 // Station 3 side pier is already equipped with side mooring points. Move
 // the common quay bollard/fender pair from its centerline to the outer quay
 // edge beyond the real 5.4m pier width; never remove gameplay dressing.
 let sx=B?1:-1;if(s===3&&Math.abs(i-sx*33.1)<4.1)continue;let x=i;
 if(s===5&&B&&Math.abs(i-4)<.01)x=7.35;
 // Preserve the mooring pair but clear the actual independent passenger landing.
 // Both faces use the same physical passenger landing x=+3.85. The B
 // gravity flip changes height, not the transverse berth datum. Keep the
 // black rubber bollard/fender pair outside that 1.6m bridge envelope on
 // both faces so the landing has a real foot-width connection.
 // Keep every fender assembly outside the full passenger interface width,
 // including the negative-x side where the old loop could place one at -2m.
 // Preserve its lateral side while moving it to a service berth.
 if(Math.abs(x)<4.2)x=(x<0?-1:1)*(s===4&&B?8.6:6.4);
 // Original mooring pair relocated outside actual watergate emergence lane, not removed.
 if(s===1&&Math.abs(x-(B?15:-15))<.01)x=B?10.2:-10.2;
 const shoreEntity=bollard(x,20.62,true);dockFenderAssembly(x,19.94,shoreEntity);
}
for(let x of [-qw/2+.3,qw/2-.3]){if(s===1&&Math.sign(x)===(B?1:-1)){rail(x,20.45,x,22.95,0,m.darkwood);rail(x,27.05,x,28.8,0,m.darkwood);}else rail(x,20.45,x,28.8,0,s<=3?m.darkwood:m.iron);}
for(let i=-2.4;i<=2.4;i+=.6)box(i,.007,20.27,.018,.012,.3,m.darkwood);
let anchors={dock:{x:0,y:0,z:20},landing:[0,0,20],paths:[[0,0,20],[0,0,24.5],[0,0,29],[0,0,33.5]],lookSea:[36,10,-48],lookLand:[0,13,46],face:f,station:s,interfaceBounds:{x:[-2.7,2.7],z:[20,21.1],y:0},servicePaths:[],buildingDoors:[]};if(v41RefinementReport)anchors.v41BedrockRefinement=v41RefinementReport;
const addHome=(...args)=>{let o=houseV2(...args);anchors.buildingDoors.push(o.door);return o};
function branch(x,z,y=0,wid=3,wood=false){let a=[0,0,29],b=[x,y,z];walk(a,b,wid,wood);anchors.servicePaths.push([a,b]);}
if(s===1){
 // Tight seven-house working fishing hamlet on two timber benches and one smaller upper court.
 // Keep the central 20–29m quay datum and actual upper/lower bridge interface unchanged;
 // the formerly sprawling outer platforms return to natural rocky shore.
 const L1=.85,R1=1.03,H2=2.55;
 deckAt(...village1.benchLeft,true);deckAt(...village1.benchRight,true);deckAt(...village1.upper,true);
 deckAt(0,33.3,9,9.4,.10,true);
 walk([0,0,28.72],[0,.10,33.35],4.4,true);
 function thresholdRamp(A,B,width,name){
  const dx=B[0]-A[0],dz=B[2]-A[2],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
  const top=[A,B].flatMap(P=>[1,-1].map(q=>[P[0]+q*nx*width/2,P[1],P[2]+q*nz*width/2]));
  const points=top.concat(top.map(P=>[P[0],P[1]-.19,P[2]]));
  const faces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]],data=[],uv=[];
  for(let f=0;f<faces.length;f++)for(let j of [0,1,2,0,2,3]){const P=points[faces[f][j]];data.push(...P);uv.push(((P[0]-A[0])*nx+(P[2]-A[2])*nz)/2.0,((P[0]-A[0])*dx+(P[2]-A[2])*dz)/len/2.0+(f?P[1]*.5:0));}
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();geo.addGroup(0,6,0);geo.addGroup(6,30,1);
  mesh(geo,[coastalFinish('deck'),coastalFinish('pile')],name);
  for(const side of [-1,1]){
   let xx=side*(width/2-.13),z0=A[2]+xx*nz,x0=A[0]+xx*nx,z1=B[2]+xx*nz,x1=B[0]+xx*nx;
   for(let t of [0,.5,1]){let x=mix(x0,x1,t),z=mix(z0,z1,t),y=mix(A[1],B[1],t),q=surface(x,z),low=Math.min(q?.y??-.22,y-.34)-.08;box(x,(low+y-.19)/2,z,.24,y-.19-low,.24,coastalFinish('pile'));beam([x,y,z],[x,y+1.03,z],.09,coastalFinish('trim'));}
   for(let y of [.51,1.03])beam([x0,A[1]+y,z0],[x1,B[1]+y,z1],.085,coastalFinish('trim'));
  }
 }

 // V18 candidate: the two raised village benches are a real level-to-level
 // access, not a 21–26% slanted timber slab across the shore approach.
 // Keep original central deck, bench datums, endpoints, homes and door marks.
 // Standardized orthogonal short timber flights with full horizontal landings.
 function villageSideStair(sign,target,N,endZ){
  const z=34,W=3.4,x0=4.50,x1=8.00,span=x1-x0,start=.65,tread=.32,run=N*tread,rise=(target-.10)/N,end=start+run,deck=coastalFinish('deck'),wood=coastalFinish('pile'),trim=coastalFinish('trim'),X=u=>sign*(x0+u);
  const yy=u=>u<start?.10:u>=end?target:.10+(Math.floor((u-start)/tread)+1)*rise;
  // Horizontal actual bearing decks meet both original timber platforms,
  // without overlaying a fake roof/sloped collision floor. Each small stair
  // tread is its own horizontal 70mm load-bearing timber member.
  function slab(a,b,y){box(X((a+b)/2),y-.035,z,b-a+.002,.070,W,deck);}
  slab(0,start,.10);slab(end,span,target);
  for(let k=0;k<N;k++){
   const a=start+k*tread,b=a+tread,y=.10+(k+1)*rise;
   slab(a,b,y);box(X(a+.036),y-rise*.5-.035,z,.055,rise,W-.12,wood);
  }
  // Real three stringers carry all treads. No full solid wedge underneath;
  // retain an open drained base on timber posts; landings have their own beams.
  for(let zz of [z-W*.5+.23,z,z+W*.5-.23]){
   beam([X(0),.10-.15,zz],[X(start),.10-.15,zz],.15,wood,.16);
   beam([X(start+.04),.10+rise-.16,zz],[X(end-.04),target-.16,zz],.15,wood,.18);
   beam([X(end),target-.15,zz],[X(span),target-.15,zz],.15,wood,.16);
  }
  for(let u of [.18,start+.09,end-.09,span-.18])for(let q of [-1,1]){
   const zz=z+q*(W*.5-.23),x=X(u),y=yy(u),h=y-.20,low=Math.min(surface(x,zz,false,true)?.y??-.22,h-.24)-.08;
   box(x,(low+h)/2,zz,.22,h-low,.22,wood);box(x,h+.04,zz,.30,.08,.30,wood);
  }
  // Continuous timber handrails parallel to stair pitch; horizontal ends
  // identify landings. A person does not need to walk across a diagonal edge.
  for(let q of [-1,1]){
   const zz=z+q*(W*.5-.13);
   for(let [u,y] of [[.02,.10],[start,.10+rise],[start+run*.5,yy(start+run*.5)],[end,target],[span-.02,target]])beam([X(u),y,zz],[X(u),y+1.03,zz],.085,trim);
   for(let h of [.51,1.03]){
    beam([X(.02),.10+h,zz],[X(start),.10+h,zz],.075,trim);
    beam([X(start),.10+h,zz],[X(end),target+h,zz],.075,trim);
    beam([X(end),target+h,zz],[X(span-.02),target+h,zz],.075,trim);
   }
  }
  const path=[[sign*4.43,.10,z],[X(start*.5),.10,z],[X(start-.04),.10,z]];
  for(let k=0;k<N;k++)path.push([X(start+(k+.5)*tread),.10+(k+1)*rise,z]);
  path.push([X((end+span)*.5),target,z],[sign*8.02,target,z]);if(endZ!==z)path.push([sign*8.02,target,endZ]);
  return{path,risers:N,rise,tread,clearWidth:W-.26-.085,landingY:[.10,target],axis:[X(0),X(span)],stairStart:X(start),stairEnd:X(end)};
 }
 const westAccess=villageSideStair(-1,L1,5,34),eastAccess=villageSideStair(1,R1,6,34.6);
 anchors.s1VillageAccessV18={west:westAccess,east:eastAccess,sharedCenter:[0,.10,34]};
 const upperStart=37.8,top=stairUp(0,upperStart,3.2,.10,H2,15);
 walk([0,H2,top],[0,H2,47.55],3.2,true,true);
 // Exposed timber decking uses purposeful stairs and a small circulation route, no massive display pads.
 const westRoute=[[0,.10,34],...westAccess.path],eastRoute=[[0,.10,34],...eastAccess.path],highRoute=[[0,.10,34],[0,.10,upperStart]];
 for(let i=1;i<=15;i++)highRoute.push([0,.10+(H2-.10)*i/15,upperStart+(i-.5)*.30]);
 highRoute.push([0,H2,top],[0,H2,47.55],[0,H2,50.5]);
 anchors.paths[3]=[0,.10,33.5];
 anchors.servicePaths.push(westRoute,eastRoute,highRoute);
 function homeOnRoute(P,i,upper=false){
  let [x,z,w,d,H,y,stilt]=P,style=(upper?i===1&&B:i===0&&!B||i===3&&B)?'red':'wood',o=addHome(x,z,w,d,H,style,y,stilt,(i%3!==1)||upper,false),F=z-d/2,run=Math.ceil(stilt/.17)*.30,N=Math.ceil(stilt/.17),startZ=F-1.22-run,door=o.door;
  const start=upper?[0,y,50.5]:x<0?[-8.02,y,34]:[8.02,y,34.6],line=[start,[door[0],y,start[2]],[door[0],y,startZ]];
  for(let j=1;j<=N;j++)line.push([door[0],y+stilt*j/N,startZ+(j-.5)*.30]);
  line.push([door[0],y+stilt,F-1.22],door,[door[0],y+stilt,F+.21],[door[0],y+stilt+.05,F+2.0],[x,y+stilt+.05,F+2.0]);
  anchors.servicePaths.push(line);
  if(o.upstairs){(anchors.upperWalkRoutes||(anchors.upperWalkRoutes=[])).push({home:i+(upper?4:0),points:o.upstairs});}
  return o;
 }
 village1.front.forEach((P,i)=>homeOnRoute(P,i));village1.rear.forEach((P,i)=>homeOnRoute(P,i,true));
 // Real continuation from elevated court to the natural rear ground. The
 // previous 0.25m abrupt footing drop at z56.43 exceeded the gravity walker
 // riser. A short supported wedge crosses it between the rear homes.
 const trailX=6,trailZ=58.6,trailY=(surface(trailX,trailZ,false,true)?.y??height(trailX,trailZ))+.018;
 thresholdRamp([trailX,H2,56.25],[trailX,trailY,trailZ],2.25,'rear natural foothill access');
 // Actual outer service pier is compact and beside the vessel, not a disconnected walkway on the far island end.
 let sx=B?1:-1,px=sx*28;deckAt(px,25.5,6.8,10.9,.03,true);
 thresholdRamp([sx*22.8,0,25],[px-sx*3.2,.03,25],3.2,'working pier short access');
 walk([px,.03,30.1],[px,.12,32.7],2.7,true,true);serviceShed(px,35.1,5.2,4.3,3.4,.12,true);
 {const X=px+5.2*.34,Z=35.45,y=.12,wood=coastalFinish('deck');
  box(X,y+.895,Z,.72,.09,1.34,wood);for(let a of [-1,1])for(let b of [-1,1])box(X+a*.25,y+.43,Z+b*.50,.085,.86,.085,wood);
  // Purposeful wet-sort workbench: within the old tray footprint two
  // removable drain bins, slatted false bottom for draining the catch and
  // a low protected storage shelf. The operator approach and table height
  // stay exactly where the existing real work anchors expect.
  box(X,y+.28,Z,.62,.055,1.22,wood);
  const trayMat=coastalFinish('wet'),frame=coastalFinish('trim');
  for(let side of [-1,1]){
   let zz=Z+side*.182;
   box(X,y+.956,zz,.43,.032,.34,trayMat);
   for(let a of [-1,1]){
    box(X+a*.215,y+.995,zz,.045,.07,.34,frame);
    box(X,y+.995,zz+a*.167,.43,.07,.033,frame);
   }
   for(let k=-2;k<=2;k++)box(X,y+.979,zz+k*.061,.36,.022,.034,wood);
  }
  // Two removable trays drain through open slats into their own shallow
  // pan bottoms and are emptied by the worker. No pipe that pretends to
  // lead through a solid shelf; no unsupported fixture in the aisle.
  for(let side of [-1,1]){
   let zz=Z+side*.182;
   for(let off of [-.125,.125])box(X+side*.21,y+1.034,zz+off,.028,.040,.045,m.iron);
   box(X+side*.21,y+1.065,zz,.028,.024,.25,m.iron);
  }
  
 }
 anchors.fishingWorkShed={door:[px,.16,32.95],centerAisle:[px,.16,34.4],workApproach:[px+.77,.16,35.45],worktop:[px+5.2*.34,1.06,35.45],neutralLogistics:true};
 rail(px+sx*3.0,20.5,px+sx*3.0,30.5,.03,coastalFinish('trim'));
 for(let x of [-19,-8,8,19])lamp(x,29.6,0,3.5);
 for(let x of [-12.4,12.4])lamp(x,48.4,H2,3.4);
 // Fishing skiffs need a low mooring landing and actual waterline, not two
 // nearly overlapping solid boards at a hardcoded upper-face height.
 const seaY=B?-2.45:-1.25,lowY=seaY+.25,workTop=.03,stairN=Math.ceil((workTop-lowY)/.17),workStepEnd=20.06,workStepZ=workStepEnd-stairN*.30;
 const lowerCenterZ=workStepZ-.74,lowerFront=lowerCenterZ-.77,lowerCenterX=px+sx*3.05,lowerW=12.1;
 deckAt(lowerCenterX,lowerCenterZ,lowerW,1.54,lowY,true);
 stairUp(px,workStepZ,1.36,lowY,workTop,stairN);
 // Structural piles continue beneath the low staircase to the same underwater
 // foundation datum as this island's actual bedrock underside.
 for(let Z of [workStepZ+.16,(workStepZ+workStepEnd)*.5,workStepEnd-.16])for(let a of [-1,1]){
  let bottom=B?-3.20:-2.8,top=lowY+.02;
  box(px+a*.48,(bottom+top)*.5,Z,.24,top-bottom,.24,coastalFinish('pile'));
  beam([px-a*.48,bottom+.15,Z],[px+a*.48,top,Z],.085,coastalFinish('pile'));
 }
 const lowerL=lowerCenterX-lowerW*.5,lowerR=lowerCenterX+lowerW*.5;
 for(let X of [lowerL+.08,lowerR-.08])rail(X,lowerFront+.05,X,workStepZ-.04,lowY,coastalFinish('trim'));
 for(let [X0,X1] of [[lowerL+.08,px-.72],[px+.72,lowerR-.08]])if(X1-X0>.15)rail(X0,workStepZ-.045,X1,workStepZ-.045,lowY,coastalFinish('trim'));
 const boatZ=lowerFront-.90;
 for(let j=0;j<2;j++){
  let X=px+sx*j*6.1,q=dinghy(X,boatZ,seaY,j?Math.PI:0),boardBack=lowerFront+.10,boardFront=boatZ+.24,boardTop=seaY+.40;
  // Narrow removable boarding plank seats on the landing and crosses the
  // visible gunwale onto the real inside step, not a float over open water.
  box(X,boardTop-.045,(boardBack+boardFront)*.5,.76,.09,boardBack-boardFront,coastalFinish('deck'));
  for(let a of [-1,1])box(X+a*.26,seaY+.25,(boardBack+boardFront)*.5,.075,.16,boardBack-boardFront,coastalFinish('pile'));
  for(let [k,P] of q.cleats.entries()){
   let cleatX=cl(P[0],lowerL+.24,lowerR-.24),cleatZ=lowerFront+.30;
   cyl(cleatX,lowY+.075,cleatZ,.075,.15,m.iron);cyl(cleatX,lowY+.16,cleatZ,.125,.045,m.iron);
   let A=[cleatX,lowY+.16,cleatZ],mid=[(A[0]+P[0])*.5,Math.min(A[1],P[1])-.12,(A[2]+P[2])*.5];pipe(A,mid,.022,m.rope);pipe(mid,P,.022,m.rope);
  }
 }
 // Local geometry-derived station for low water access, independent of the
 // existing primary dock and narrative bridge routes.
 anchors.fishingLanding={waterY:seaY,level:lowY,stairX:px,stairStart:workStepZ,stairEnd:workStepEnd,steps:stairN,boardZ:boatZ,landingX:[lowerL,lowerR],landingZ:[lowerFront,workStepZ+.03],boats:[px,px+sx*6.1]};

 anchors.servicePaths.push([[sx*22.8,0,25],[px-sx*3.2,.03,25],[px,.03,25],[px,.03,30.1],[px,.12,32.7],[px,.12,33.6],[px,.17,34.4]]);
 anchors.servicePaths.push([[0,H2,50.5],[trailX,H2,50.5],[trailX,H2,56.25],[trailX,trailY,trailZ],[trailX,(surface(trailX,60.0,false,true)?.y??height(trailX,60.0)),60.0]]);
 anchors.landmark='高脚木屋渔村';anchors.boatSide=B?'west':'east';
}
else if(s===2){
 // V17.1 civil fill follows the original street, paths and front door
 // platforms. No raised display slab, no new road or door coordinates.
 const shoulderMat=new T.MeshStandardMaterial({name:'S2 native compacted gravel verge and subgrade',color:0xffffff,roughness:.94,metalness:0,vertexColors:true});
 shoulderMat.userData={ep07PBR:'v17SettShoulder',ep07Texture:'v17SettShoulder',physicalTile:true};
 shoulderMat.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n varying vec3 vSettGround;').replace('#include <begin_vertex>','#include <begin_vertex>\n vSettGround=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vSettGround;
   float sgHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float sgNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sgHash(i),sgHash(i+vec2(1.,0.)),f.x),mix(sgHash(i+vec2(0.,1.)),sgHash(i+vec2(1.,1.)),f.x),f.y);}
  `).replace('#include <map_fragment>',`
   vec2 gp=vSettGround.xz;float sgPx=max(length(dFdx(gp)),length(dFdy(gp)));
   float sgFine=1.-smoothstep(.006,.045,sgPx),sgMid=1.-smoothstep(.04,.16,sgPx);
   float sgBroad=sgNoise(gp*.9+17.),sgChip=mix(.5,sgNoise(gp*18.7+3.2),sgMid),sgFineN=mix(.5,sgNoise(gp*53.+5.1),sgFine);
   float sgGrain=smoothstep(.65,.92,sgChip)*sgMid;
   diffuseColor.rgb*=.92+.24*(sgBroad-.5)+.19*(sgFineN-.5)-.12*sgGrain;
   ${cottageContactGL45()}diffuseColor.rgb*=1.-.39*contact45;
   float sgHeight=.0013*(sgFineN-.5)+.0025*(sgChip-.5);
   float sgR=clamp(.92+.06*sgGrain-.05*sgBroad,.79,.98);
  `).replace('#include <roughnessmap_fragment>','float roughnessFactor=sgR;')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 sgV=-vViewPosition,sgA=cross(dFdy(sgV),normal),sgB=cross(normal,dFdx(sgV));
   float sgD=dot(dFdx(sgV),sgA);
   normal=normalize(max(abs(sgD),1.e-8)*normal-sign(sgD)*(dFdx(sgHeight)*sgA+dFdy(sgHeight)*sgB));`);
 };
 shoulderMat.customProgramCacheKey=()=> 'EP07V45S2CompactedShoulder:'+f;
 // All actual overlapping course surfaces are declared from the same
 // existing anchors before fill. Shoulder at a junction is clipped
 // below the lower adjacent actual pavement, never over an older route.
 const civilCourses=[{A:[-30,.12,33.5],B:[30,.12,33.5],W:4.6},{A:[0,0,28.7],B:[0,.12,33.5],W:4.4},
 {A:[-29.7,s2RearLaneY,s2RearLaneZ],B:[29.7,s2RearLaneY,s2RearLaneZ],W:s2RearLaneW},
 ...s2Gaps.map(gx=>({A:[gx,.12,33.5],B:[gx,s2RearLaneY,s2RearLaneZ],W:1.8})),...village2.map(([x,z,w,d],i)=>({A:[x+2.13,.12,33.5],B:[x+2.13,.16+(i%3)*.035,z-d*.5-2.50],W:1.25}))];

 for(let i=0;i<5;i++){let [x,z,w,d]=village2[i],F=z-d/2,y=whiteFloor(i),door=x-w*.25;
  civilCourses.push({A:[x,.12,33.5],B:[door,y,F-1.12],W:2.0});
  civilCourses.push({A:[x-(w+.34)/2,y,F-.60],B:[x+(w+.34)/2,y,F-.60],W:1.23});
 }
 function courseCap(x,z){
  let Y=Infinity;
  for(let q of civilCourses){
   const dx=q.B[0]-q.A[0],dz=q.B[2]-q.A[2],L=Math.hypot(dx,dz),t=((x-q.A[0])*dx+(z-q.A[2])*dz)/(L*L);
   if(t<-.23/L||t>1+.23/L)continue;
   const lateral=Math.abs((x-q.A[0])*(-dz/L)+(z-q.A[2])*(dx/L));
   if(lateral>q.W*.5+.23)continue;
   Y=Math.min(Y,mix(q.A[1],q.B[1],cl(t,0,1))-.040);
  }
  return Y;
 }
 const fillParts=[];
 function civilFill(A0,B0,W,opt={}){
  const dx=B0[0]-A0[0],dz=B0[2]-A0[2],L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L,ux=dx/L,uz=dz/L;
  const P=[],C=[],UV=[],I=[],N=Math.ceil(L/.36),widthCap=opt.width??1.05,ts=Array.from({length:N+1},(_,i)=>i/N);
  if(opt.ends){ts.unshift(-.65/L);ts.push(1+.65/L);}
  const grit=new T.Color(0x837b6e),sub=new T.Color(0x71695b),M=7,K=14;
  const ground=(x,z)=>surface(x,z,true,true)||{y:height(x,z),color:[.18,.20,.15]};
  for(let t of ts){
   let X=A0[0]+dx*t,Z=A0[2]+dz*t,Y=mix(A0[1],B0[1],cl(t,0,1)),beyond=t<0||t>1;
   function sideWidth(sg){let q=ground(X+nx*sg*W*.5,Z+nz*sg*W*.5),dh=Math.max(0,Y-.035-q.y);
    // Real run-out of a 1:3 verge. Do not put a tall bank against
    // the inherited lamp positions, door threshold or cottage wall.
    const cap=sg<0?(opt.left??widthCap):(opt.right??widthCap);
    return Math.min(cap,cl(.38+dh*2.8+.12*(noise2(X*.57+sg*9,Z*.51)-.5),.40,1.25));
   }
   const l=sideWidth(-1),r=sideWidth(1);
   const offsets=[-W*.5-l,-W*.5-l*.46,-W*.5+.009,0,W*.5-.009,W*.5+r*.46,W*.5+r];
   let row=[];
   for(let i=0;i<M;i++){
    let off=offsets[i],x=X+nx*off,z=Z+nz*off,q=ground(x,z);
    // The existing stone course remains the only level navigation top.
    // Actual fill runs under the course, rises to 35mm below the edge,
    // and tapers into true sampled terrain outside.
    let weight=i===0||i===6?0:i===1||i===5?.54:1;
    let top=i===3?Y-.075:Y-.035;
    if(i===0||i===6)top=q.y-.012;
    if(i===1||i===5)top=mix(q.y-.012,top,weight);
    if(beyond){top=q.y-.016;weight=0;}
    top=Math.min(top,courseCap(x,z));
    // All cross-section bottoms below measured terrain or the existing
    // subbase; closed, overlapping bedding volume, not a hovering skin.
    let bottom=Math.min(q.y-.12,top-.075);
    let col=new T.Color().setRGB(...q.color).lerp(grit,weight*.85).multiplyScalar(.95+.10*noise2(x*2.1+11,z*2.0));
    row.push({x,z,top,bottom,col});
   }
   for(const end of [true,false])for(let q of row){P.push(q.x,end?q.top:q.bottom,q.z);UV.push(q.x*.33,q.z*.33);let c=end?q.col:sub;C.push(c.r,c.g,c.b);}
  }
  const tri=(a,b,c)=>I.push(a,b,c);
  for(let j=0;j<ts.length-1;j++){
   const a=j*K,b=(j+1)*K;
   for(let k=0;k<M-1;k++){
    tri(a+k,a+k+1,b+k+1);tri(a+k,b+k+1,b+k);
    tri(a+M+k,b+M+k+1,a+M+k+1);tri(a+M+k,b+M+k,b+M+k+1);
   }
   tri(a,b,b+M);tri(a,b+M,a+M);
   tri(a+M-1,b+K-1,b+M-1);tri(a+M-1,a+K-1,b+K-1);
  }
  for(let k=0;k<M-1;k++){tri(k,k+M,k+M+1);tri(k,k+M+1,k+1);
   let a=(ts.length-1)*K+k;tri(a,a+M+1,a+M);tri(a,a+1,a+M+1);}
  let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(P,3));geom.setAttribute('color',new T.Float32BufferAttribute(C,3));geom.setAttribute('uv',new T.Float32BufferAttribute(UV,2));geom.setIndex(I);geom=geom.toNonIndexed();geom.computeVertexNormals();
  let obj=mesh(geom,shoulderMat,'S2 actual closed earth and gravel road shoulder '+(opt.name||''));
  obj.userData.ep07S2CivilFill={A:A0,B:B0,W,rows:ts.length,section:7};
  fillParts.push(obj);
 }
 // Five real white cottages form a compact coastal row. A modest 4.6m-wide quay
 // street and each individual stone approach replace an overscaled rectilinear apron.
 deckAt(0,33.5,60,4.6,.12,false);walk([0,0,28.7],[0,.12,33.5],4.4,false);
 civilFill([-30,.12,33.5],[30,.12,33.5],4.6,{ends:true,name:'main lane'});
 // Original bridge/wood quay at z<29 retained; only the landward road
 // transition has soil shoulders.
 civilFill([0,.018,29.42],[0,.12,33.5],4.4,{width:.85,name:'quay approach'});
 anchors.paths[3]=[0,.12,33.5];
 anchors.servicePaths.push([[-29,.12,33.5],[29,.12,33.5]]);
 let s2Loft=null,s2Drainage=[]; village2.forEach(([x,z,w,d,H],i)=>{
  let y=whiteFloor(i),o=addHome(x,z,w,d,H,'white',y,0,[false,true,true,false,true][i],i===2);
  walk([x,.12,33.5],[o.door[0],y,o.door[2]],2.0,false);
  civilFill([x,.12,33.5],[o.door[0],y,o.door[2]],2.0,{width:.95,name:'cottage lane '+i});
  // Front doorstep's seaward face blends into the existing path and
  // ground; behind it only a 20mm edge strip, not a mound in the house.
  const F=z-d/2;
  civilFill([x-(w+.34)/2,y,F-.60],[x+(w+.34)/2,y,F-.60],1.23,{left:.78,right:.02,name:'cottage threshold '+i});
  anchors.servicePaths.push([[x,.12,33.5],o.door,[o.door[0],y,z-d/2+.22],[o.door[0],y+.07,z-d/2+2.10],[x,y+.07,z-d/2+2.10]]);if(o.loftRoute)s2Loft=o.loftRoute;if(o.drainRoute)s2Drainage.push(o.drainRoute);
 });
 // Rear service path and four linked pedestrian passages. Every branch
 // connects the existing quay street to the same genuine rear path; not
 // separate scene cards. The narrow packed-stone course is visibly distinct.
 const laneMat=chalkFinish('paving'),wallMat=chalkFinish('stone',1),wallCap=chalkFinish('stone',2),workStone=chalkFinish('stone',0),weatherWood=coastalFinish('pile');
 walk([-29.7,s2RearLaneY,s2RearLaneZ],[29.7,s2RearLaneY,s2RearLaneZ],s2RearLaneW,false,false,laneMat);
 civilFill([-29.7,s2RearLaneY,s2RearLaneZ],[29.7,s2RearLaneY,s2RearLaneZ],s2RearLaneW,{width:.55,ends:true,name:'rear maintenance lane'});
 anchors.servicePaths.push([[-29.2,s2RearLaneY,s2RearLaneZ],[29.2,s2RearLaneY,s2RearLaneZ]]);
 for(const gx of s2Gaps){walk([gx,.12,33.5],[gx,s2RearLaneY,s2RearLaneZ],1.8,false,false,laneMat);civilFill([gx,.12,33.5],[gx,s2RearLaneY,s2RearLaneZ],1.8,{width:.43,name:'residential service passage'});anchors.servicePaths.push([[gx,.12,33.5],[gx,s2RearLaneY,s2RearLaneZ]]);}
 // Real low dry-stone wind walls bound right-hand courts, without making
 // solid barriers across original footpaths. Variable heights/courses, old
 // masonry stiffness and cap geometry; only one side of each court enclosed.
 function wallLine(x0,z0,x1,z1,H,seed){
  const L=Math.hypot(x1-x0,z1-z0),N=Math.ceil(L/.43),ux=(x1-x0)/L,uz=(z1-z0)/L,rot=Math.atan2(ux,uz),width=.39;
  for(let j=0;j<N;j++){
   const u=(j+.5)/N,x=x0+(x1-x0)*u,z=z0+(z1-z0)*u,ground=surface(x,z,false,true)?.y??height(x,z),height0=H+.055*(noise2(x*2.1+seed,z*.8)-.5),W=L/N;
   box(x,ground+height0*.25,z,width,height0*.50,W+.004,wallMat,rot);
   box(x,ground+height0*.75,z,width*.91,height0*.50-.015,W-.017,wallMat,rot);
   box(x,ground+height0+.022,z,width+.03,.052,W-.009,wallCap,rot);
  }
 }
 function paverApron(x,z,W,D,Y){
  // Solid aggregate bedding then individual real granite setts, worn colour
  // variance from physical material rather than painted floor text.
  box(x,Y-.055,z,W,.10,D,workStone);const nx=Math.ceil(W/.33),nz=Math.ceil(D/.28),a=W/nx,b=D/nz;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)box(x-W/2+(i+.5)*a,Y+.008,z-D/2+(j+.5)*b,a-.012,.027,b-.010,(i+j*3)%7===0?wallCap:laneMat);
 }
 function bench(x,z,Y,L=1.20){
  for(const sg of [-1,1]){box(x+sg*(L*.5-.13),Y+.22,z,.14,.44,.42,weatherWood);box(x+sg*(L*.5-.13),Y+.44,z,.11,.10,.48,weatherWood);}
  for(let j=0;j<3;j++)box(x,Y+.49,z-.16+j*.16,L,.060,.145,weatherWood);
 }
 const s2Courts=[],s2CourtSeed=seed;
 village2.forEach(([x,z,w,d],i)=>{
  const F=z-d/2,K=z+d/2,cy=.16+(i%3)*.035,wx=x+w*.5-.34;
  // Each right court stays distinct: service apron at house 1, quiet garden
  // at residence 2, porch-use yard at 3, compact end garden at 4. Walls do not
  // cross door paths or new side maintenance passages.
  const start=x+.75,front=38.35+(i%2)*.70,H=[.48,.68,.39,.55,.43][i],gate=x+2.13;
  wallLine(start,front,gate-.67,front,H,15+i);
  wallLine(gate+.67,front,wx,front,H,15+i);
  wallLine(wx,front,wx,F-1.10,H-.045,31+i);
  const entry=[gate,.12,33.5],stance=[gate,cy,F-2.50];
  walk(entry,stance,1.25,false,false,laneMat);civilFill(entry,stance,1.25,{width:.37,name:'resident gate spur '+i});anchors.servicePaths.push([entry,stance]);
  // Genuine open gap at left rear of each yard gives access to its dwelling,
  // with a narrow paver spur from the original threshold rather than a fake
  // isolated utility prop on grass.
  const yardX=x+2.30,yardZ=F-1.88;
  if(i===1||i===3){
   paverApron(yardX,yardZ,1.86,1.86,cy);
   if(i===1){ // actual wall-side maintenance shelter: attached to house,
    // no sixth cottage. Raised ledgers + twin beams protect the service bench.
    const high=whiteFloor(i)+2.48,low=cy+2.15,run=1.95,aw=2.14,dr=high-low;
    box(yardX,(high+low)*.5,F-run*.5,aw,.105,Math.hypot(run,dr),chalkFinish('slate',1),0,-Math.atan2(dr,run));
    box(yardX,high-.10,F-.14,aw,.15,.15,weatherWood);
    box(yardX,low-.095,F-run+.08,aw,.14,.12,weatherWood);
    for(const sg of [-1,1]){const xx=yardX+sg*(aw*.5-.14),zz=F-run+.08,gy=surface(xx,zz,false,true)?.y??cy;
     box(xx,(low-.14+gy)*.5,zz,.13,low-.14-gy,.14,weatherWood);box(xx,gy+.065,zz,.25,.13,.25,wallCap);
     beam([xx,low-.55,zz],[xx+sg*-.32,low-.12,zz],.065,weatherWood);
    }
    pipe([yardX-aw*.5,low-.026,F-run],[yardX+aw*.5,low-.026,F-run],.035,wallCap);
    pipe([yardX+aw*.5,low-.026,F-run],[yardX+aw*.5,cy+.04,F-run],.031,wallCap);
    for(const sg of [-1,1])box(yardX+sg*.73,cy+.42,yardZ+.55,.12,.84,.48,weatherWood);
    box(yardX,cy+.88,yardZ+.55,1.65,.075,.50,weatherWood);
    for(let k=0;k<3;k++)box(yardX-.48+k*.45,cy+.93,yardZ+.59,.18,.06,.15,wallCap);
   }else bench(yardX,yardZ+.45,cy,1.40);
   s2Courts.push({index:i,type:i===1?'maintenance apron':'domestic porch bench',route:[entry,stance],access:entry,stance});
  }else{
   // Three small planted beds/yard patches, stone borders on two sides only.
   // Their inner gravel surface is not an impassable full-height box.
   const bedZ=front+.98,bedX=x+3.20;
   box(bedX,cy-.022,bedZ,.55,.055,1.22,workStone);
   for(const sg of [-1,1])wallLine(bedX-.22,bedZ+sg*.56,bedX+.22,bedZ+sg*.56,.095,72+i);
   for(let j=0;j<3;j++)shrub(bedX,bedZ-.40+j*.39,.16+.035*noise2(bedX*2.8,bedZ));
   bench(yardX,F-1.32,cy,1.06);
   s2Courts.push({index:i,type:'small resident front court',route:[entry,stance],access:entry,stance});
  }
  // Two actual sheltered yard wash/drying line assemblies, only in the
  // rear utility area. Pole pairs and cloth use local gravity; no symbols.
  if(i===0||i===4){
   const zz=(K+s2RearLaneZ)*.5,xx=x+.93,ground=surface(xx,zz,false,true)?.y??height(xx,zz);
   for(const sg of [-1,1]){let px=xx+sg*1.02,gy=surface(px,zz,false,true)?.y??ground;box(px,gy+.035,zz,.24,.07,.24,wallCap);pipe([px,gy,zz],[px,gy+1.72,zz],.037,weatherWood);}
   beam([xx-1.02,ground+1.71,zz],[xx+1.02,ground+1.71,zz],.012,weatherWood);
   for(let j=0;j<2;j++){const p0=xx-.68+j*.77,L=.49;let P=[],U=[],I=[];for(let k=0;k<=8;k++){let u=k/8,px=p0+u*L,fold=.025*Math.sin(k*1.7+j);P.push(px,ground+1.70,zz+fold,px,ground+1.12-.035*Math.sin(u*Math.PI),zz+fold+.045);U.push(u,1,u,0);if(k<8){let a=k*2;I.push(a,a+2,a+1,a+1,a+2,a+3);}}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.setIndex(I);geo.computeVertexNormals();const cloth=cache.s2LaundryMat||(cache.s2LaundryMat=new T.MeshStandardMaterial({color:0xc2b8a8,roughness:.95,side:T.DoubleSide}));mesh(geo,cloth,'S2 real clothesline cloth');}
  }
 });
 seed=s2CourtSeed;
 // A covered dry infiltration collector along the existing street landward
 // edge. Continuous gravel/stone trench with flush slotted grill at actual
 // crossing points, no floating pipe/drain between game bridge and rail.
 const drainZ=36.20;
 const crossings=[...s2Gaps,...village2.flatMap(a=>[a[0]-.20,a[0]+2.13])];
 for(let j=0;j<74;j++){
  const xx=-29.6+(j+.5)*.80,gnd=surface(xx,drainZ,false,true)?.y??height(xx,drainZ),Y=Math.min(.093,gnd+.016),cross=crossings.some(x=>Math.abs(x-xx)<1.42);
  box(xx,Y-.045,drainZ,.795,.09,.29,workStone);
  if(cross){for(let k=-3;k<=3;k++)box(xx+k*.106,Y+.004,drainZ,.029,.012,.27,wallMat);}
  else for(const sg of [-1,1])box(xx,Y+.005,drainZ+sg*.106,.795,.018,.058,wallCap);
 }
 if(s2Loft)anchors.servicePaths.push(s2Loft);
 anchors.s2Residential={loft:s2Loft,drainage:s2Drainage,rear:[[-29.2,s2RearLaneY,s2RearLaneZ],[29.2,s2RearLaneY,s2RearLaneZ]],branches:s2Gaps.map(gx=>[[gx,.12,33.5],[gx,s2RearLaneY,s2RearLaneZ]]),courts:s2Courts,drainZ,source:'physical rear maintenance lane, linked front courts, roof catchpits and neutral covered infiltration collector'};
 anchors.workViews={residential:{eye:[B?29:-29,2.65,36.2],target:[B?1:-1,1.25,43.8],fov:53},rearUtility:{eye:[B?-25:25,2.55,55.6],target:[0,1.3,48.8],fov:54},drain:{eye:[-9.8,1.75,38.1],target:[-12.8,.8,43.2],fov:48}};
 // Exact static concatenation: all twelve independently closed civil
 // parts share one material/draw per face. No changed triangles, UV,
 // vertex colours, normals, collision or hidden source geometry.
 const attrs=['position','normal','color','uv'],total=fillParts.reduce((n,o)=>n+o.geometry.attributes.position.count,0),
  merged=new T.BufferGeometry(),parts=[];let cursor=0;
 for(const k of attrs){let n=fillParts[0].geometry.attributes[k].itemSize,arr=new Float32Array(total*n),i=0;
  for(let ob of fillParts){let a=ob.geometry.attributes[k].array;arr.set(a,i);i+=a.length;}
  merged.setAttribute(k,new T.BufferAttribute(arr,n));}
 for(let ob of fillParts){const n=ob.geometry.attributes.position.count;parts.push({...ob.userData.ep07S2CivilFill,name:ob.name,start:cursor,count:n});cursor+=n;g.remove(ob);ob.geometry.dispose();}
 const joined=mesh(merged,shoulderMat,'S2 actual closed earth and gravel road shoulders');
 joined.userData.ep07S2CivilFillParts=parts;
 for(let x of [-22,-7.5,7.5,22])lamp(x,29.6,0,3.5);
 // The inland grass is a living moor, not raised exhibition beds. No sixth white house.
 for(let [x,z0,scale] of [[-32,56.8,.60],[-29.5,57.1,.91],[-24,59.4,.74],[-17.7,57.6,.47],[-16,58.8,.67],[-6.7,57.8,.54],[-5.4,60.4,.88],[7.3,57.2,.64],[9.2,58.5,.60],[11.4,60.0,.87],[22.4,57.1,.62],[23.6,59.8,.81],[29.7,57.3,.53],[33.1,56.1,.76],[34.6,59.2,.91]]){rr(.55,.92);shrub(x,z0,scale);}
 // No sixth detached building: this is exactly a five-cottage settlement.
 anchors.landmark='五栋白屋';anchors.boatSide=B?'west':'east';
}
else if(s===3){
 // Full fishing workplace. The gameplay bridge remains fixed at x=0,z<=29;
 // a separate long working pier is linked to the shore and moored boats.
 fishingDeck(0,34,91,8.8,.10);fishingWalk([0,0,29],[0,.10,38],4.6);fishingWalk([-43,.10,34],[43,.10,34],3.6);
 // V18 independent candidate: retain the surveyed oblique SEAWARD bridge
 // to protect the R410 vessel sweep and the real paired skiffs. Only the
 // former unexplained landward diagonal is replaced by a short orthogonal
 // work-site boardwalk along the actual apron edge to the existing village
 // street. The original PP datum still locates every old marine fixture.
 const sx=B?1:-1,A=[sx*62,.22,55],E=[sx*25.5,0,11.6],dx=E[0]-A[0],dz=E[2]-A[2],pL=Math.hypot(dx,dz),nx=-dz/pL,nz=dx/pL,px=E[0];
 const PP=(t,off=0,dh=0)=>[mix(A[0],E[0],t)+nx*off,mix(A[1],E[1],t)+dh,mix(A[2],E[2],t)+nz*off];
 const tQuay=(55-28.1)/(55-11.6),qQuay=PP(tQuay),tApron=(55-34.0)/(55-11.6),qApron=PP(tApron);
 // Trim the long grade at the actual working quay, not the marine end. The
 // underlying plank plane follows precisely the old slope. Preserve the
 // old surveyed pile stations on its surviving seaward section.
 {const aa=new T.Vector3(...qApron),bb=new T.Vector3(...E),dir=bb.clone().sub(aa),L=dir.length(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),dir.normalize()),center=aa.clone().add(bb).multiplyScalar(.5).add(new T.Vector3(0,-.155,0).applyQuaternion(q));
  inst(bx,m.darkwood,center.x,center.y,center.z,5.4,.17,L+.014,q);let c=center.clone().add(new T.Vector3(0,.120,0).applyQuaternion(q));inst(bx,m.wood,c.x,c.y,c.z,5.4,.07,L+.014,q);
  const N=Math.ceil(Math.hypot(dx,dz,E[1]-A[1])/2.4),ts=[tApron];for(let i=0;i<=N;i++)if(i/N>=tApron)ts.push(i/N);
  for(let t of ts)for(let side of [-1,1]){let Q=PP(t,side*(2.7-.13)),low0=surface(Q[0],Q[2]),low=low0?Math.min(low0.y-.12,Q[1]-.43):B?-3.2:-2.8,ht=Q[1]-.13-low;box(Q[0],low+ht*.5,Q[2],.24,ht,.24,m.darkwood);}
 }
 const qP=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(dx,E[1]-A[1],dz).normalize());
 const rows=23,row=5.4/rows,segP=Math.ceil(pL/3.65);
 for(let j=0;j<rows;j++)for(let k=0;k<segP;k++){let a=Math.max(k/segP,tApron),b=(k+1)/segP;if(b-a<.0004)continue;let t=(a+b)*.5,pc=PP(t,(j+.5)*row-2.7,.018);fishingBoard(pc[0],pc[1],pc[2],(b-a)*pL-.007,row-.006,0,(j*3+k*7)%5,qP);} 
 // Real horizontal apron extension and 90-degree turning space. Long
 // landward leg is low level timber on surveyed ground, 2.8m wide; the
 // actual village street remains the destination rather than a dead end.
 const landX=sx*46.6,landStart=35.4,landGradeStart=52.90,landGradeEnd=54.15,landEnd=55.55,turnY=.15,landY=.16,streetY=.22;
 fishingDeck(sx*(45.5+48.0)*.5,34.025,2.50,2.75,turnY,false);
 fishingDeck(landX,(landStart+landGradeStart)*.5,2.8,landGradeStart-landStart,landY,true);
 fishingWalk([landX,landY,landGradeStart],[landX,streetY,landGradeEnd],2.8);
 fishingDeck(sx*46.0,55.55,4.02,2.80,streetY,false);
 // Guards follow actual land geometry; open inner side at the existing
 // loading apron, and both orthogonal turning mouths remain free.
 const landRail=fishingTimber('beam',1),outer=sx*47.87,inner=sx*45.33;
 function gradeGuard(x,z0,z1,y0,y1){let N=Math.ceil((z1-z0)/2.1),prev=null;for(let i=0;i<=N;i++){let z=mix(z0,z1,i/N),y=mix(y0,y1,i/N),P=[x,y,z];pipe(P,[x,y+1.02,z],.042,landRail);if(prev)for(let h of [.50,1.02])pipe([prev[0],prev[1]+h,prev[2]],[x,y+h,z],.036,landRail);prev=P;}}
 gradeGuard(outer,32.74,35.30,turnY,turnY);gradeGuard(outer,35.51,landGradeStart,landY,landY);gradeGuard(outer,landGradeStart,landGradeEnd,landY,streetY);gradeGuard(inner,39.0,landGradeStart,landY,landY);gradeGuard(inner,landGradeStart,landGradeEnd,landY,streetY);
 gradeGuard(outer,landGradeEnd,56.84,streetY,streetY);rail(sx*44.07,56.84,outer,56.84,streetY,landRail);
 // Land path joins the actual old seaward and street points; no teleport,
 // no changes to the existing boat gangways, water level, clue or handoff.
 const landRoute=[qApron,[landX,turnY,34],[landX,landY,landStart+.10],[landX,landY,landGradeStart],[landX,streetY,landGradeEnd],[landX,streetY,landEnd],[sx*43,streetY,landEnd]];
 const revisedLength=qApron?Math.hypot(qApron[0]-E[0],qApron[2]-E[2])+Math.abs(landX-qApron[0])+(landEnd-34)+Math.abs(landX-sx*43):pL;
 // True large joists, side rail starts and skip the lateral quay-access
 // zone. Marine load-bearing piers follow the diagonal bed profile.
 for(let side of [-1,1]){
  beam(PP(tApron,side*2.53,-.28),PP(1,side*2.53,-.28),.32,fishingTimber('beam',0),.37);
  let last=null;
  for(let i=0;i<=Math.ceil(pL/2.1);i++){let t=i/Math.ceil(pL/2.1),p=PP(t,side*2.53);
   const z=p[2],sea=z<19.5,landward=false;
   // side access for the two working skiffs, genuine break in rail
   const outSide=side===-sx,opening=outSide&&t>.94;
   if((sea||landward)&&!opening){pipe(p,[p[0],p[1]+1.02,p[2]],.046,fishingTimber('beam',0));if(last)for(let h of [.51,1.02])pipe([last[0],last[1]+h,last[2]],[p[0],p[1]+h,p[2]],.038,fishingTimber('beam',1));last=p;}else last=null;
  }
 }
 // One end rail caps the outer walkway. Its axis is the real crossfall.
 for(let h of [.51,1.02])pipe(PP(1,-2.53,h),PP(1,2.53,h),.043,fishingTimber('beam',0));
 for(let side of [-1,1])pipe(PP(1,side*2.53),PP(1,side*2.53,1.04),.045,m.iron);
 // Raked structural braces below each exposed pier side, connected to
 // the surveyed bed or the existing marine foundation datum.
 for(let i=0;i<Math.ceil(pL/3.8);i++){let t=Math.max(tApron,i/Math.ceil(pL/3.8)),u=(i+1)/Math.ceil(pL/3.8);if(u<=t)continue;
  for(let side of [-1,1]){let p=PP(t,side*2.45),r=PP(u,side*2.45,-.31),low=surface(p[0],p[2],false,true)?.y??(B?-3.2:-2.8);low=Math.min(low,p[1]-.62);beam([p[0],low+.16,p[2]],r,.15,fishingTimber('beam',2));}
 }
 // Open lateral loading point at actual quay/diagonal intersection.
 fishingWalk([sx*41,.13,34],[qApron[0],qApron[1]+.025,34],2.25); // continuous lateral threshold across diagonal deck edge
 // A full-width timber sill bridges the diagonal seam where individual plank
 // end-grain and board faces meet. Its continuous bearing face is a real
 // 1.56 x 2.26m cap over the original joist/deck, not a hidden nav surface.
 box(sx*44.0,.119,34,1.56,.084,2.26,fishingTimber('board',3));
 const sideMooring=PP(.72,-sx*2.02),sideBollard=bollard(sideMooring[0],sideMooring[2],true);
 dockFenderAssembly(sideMooring[0],sideMooring[2]-.68,sideBollard);
 // Two moored open skiffs on the seaward side of the outer end. All
 // positions follow the true pier vector; both remain outside ferry sweep.
 // Shared real low landing and continuous marine stair. All components
 // use pier tangent and outward normal in the actual local gravity world.
 const o=-sx,seaY=B?-2.45:-1.25,low=seaY+.25,entryT=.970+.42/pL,topY=PP(.970)[1],
 heading=Math.atan2(dz,dx),stairOff=3.84,landingOff=5.15,stairT=entryT-.42/pL,
 flightN=B?14:7,tread=.30,rise=(topY-low)/flightN,endT=stairT-flightN*tread/pL;
 const pos=(t,off,Y)=>{let q=PP(t,o*off);q[1]=Y;return q;};
 const timber=coastalFinish('deck'),pile=coastalFinish('pile');
 function deck(t0,t1,a,b,Y,th=.15){let P=pos((t0+t1)*.5,(a+b)*.5,Y-th*.5);box(...P,(t1-t0)*pL,th,b-a,timber,-heading);}
 function foot(t,off,Y){let q=pos(t,off,Y),bottom=B?-3.2:-2.8;box(q[0],(bottom+Y)*.5,q[2],.24,Y-bottom,.24,pile);}
 deck(entryT-.42/pL,entryT+.60/pL,2.46,4.55,topY);
 for(let a of [2.57,3.45])foot(entryT+.48/pL,a,topY-.15);beam(pos(entryT+.48/pL,2.46,topY-.18),pos(entryT+.48/pL,4.52,topY-.18),.23,pile);
 for(let j=0;j<flightN;j++){let b=stairT-j*tread/pL,a=b-tread/pL,Y=topY-(j+1)*rise;deck(a-.018/pL,b+.018/pL,stairOff-.65,stairOff+.65,Y,.16);}
 deck(endT-.85/pL,endT+.09/pL,stairOff-.65,landingOff+.65,low);
 deck(Math.min(endT-.85/pL,.88),1.065,landingOff-.65,landingOff+.65,low);
 for(let t of [endT-.70/pL,.91,1.03])for(let a of [landingOff-.52,landingOff+.52])foot(t,a,low-.12);
 for(let a of [stairOff-.55,stairOff+.55]){beam(pos(stairT,a,topY-.17),pos(endT,a,low-.17),.17,pile);beam(pos(stairT,a,topY+.99),pos(endT,a,low+.99),.09,pile);for(let j of [0,Math.ceil(flightN/2),flightN]){let t=stairT-j*tread/pL,Y=topY-j*rise;beam(pos(t,a,Y),pos(t,a,Y+.99),.075,pile);}}
 const boatAccess=[];
 for(let t of [.910,1.025]){
  let c=pos(t,6.90,seaY+.14),boardT=t+.65/pL,moor=pos(t-.033,5.15,low);
  fishingSkiff(c[0],c[2],heading,seaY,moor[0],moor[2],t<1);
  deck(boardT-.42/pL,boardT+.42/pL,5.30,5.95,low+.13,.10);
  deck(boardT-.42/pL,boardT+.42/pL,5.92,6.86,low+.26,.12);
  deck(boardT-.42/pL,boardT+.42/pL,6.80,7.09,low+.08,.10);
  const boardFrom=pos(boardT,5.20,low),boardStep=pos(boardT,5.54,low+.13),boardEnd=pos(boardT,6.53,low+.26),step=pos(boardT,6.75,low+.08),drySole=pos(boardT,7.20,seaY+.14);
  boatAccess.push({t,boardT,center:c,boardFrom,boardStep,boardEnd,step,drySole});
 }
 const D={entry:pos(entryT,0,topY),top:pos(entryT,stairOff,topY),head:pos(stairT,stairOff,topY),bottom:pos(endT,stairOff,low),bottomExit:pos(endT-.42/pL,stairOff,low),landing:pos(endT-.42/pL,landingOff,low),boats:boatAccess,seaY,stairN:flightN,riser:rise,tread,neutralWorkOnly:true};
 anchors.fishingWorkLandingV15=D;
 // Correct the previously unsupported westernmost rack; all 32 A-frame feet now land on timber.
 fishingDeck(-22,46,43,13,.16);fishingDeck(22,46.5,40,13,.16);fishingWalk([0,.10,37],[0,.16,52],4.1);
 // Direct loading-apron to drying-yard links at each side, including right-side 45cm former gap.
 fishingDeck(-22,38.95,43,1.16,.13);fishingDeck(22,39.20,40,1.66,.13);
 // Eight independently tensioned A-frames, arranged in two work rows, leaving >4m cross aisles.
 const staging=B?[[-10,42.6,6.2,3.7],[-29,43.1,7.2,3.4],[-12,49.6,6.5,3.8],[-32,50.0,6.5,3.5],[10,43.4,6.5,3.6],[30,43.3,7.1,3.4],[13,50.0,6.4,3.6],[31,50.4,6.1,3.3]]:
 [[-10,43.0,6.6,3.5],[-30,43.2,7.1,3.65],[-13,49.6,6.4,3.4],[-33,49.8,6.0,3.7],[10,43.5,6.2,3.5],[29,43.7,7.2,3.4],[12,50.1,6.6,3.8],[31,50.2,6.2,3.6]];
 staging.forEach(([x,z,w,h],i)=>fishingRack(x,z,w,h,.16,i+(B?2:0),i%4));
 flushV17RackTwine();
 // Real clear worker approach at the north side of both repair stations,
 // from the same central quay through the inter-row passage.
 anchors.netWorkAreas=staging.map(([x,z,w,h],i)=>({position:[x,.16,z],state:['wet-unfold','air-dry','repair','stored'][i%4],neutral:true}));
 // Actual marine work chain from the existing pair of skiffs. Small batches
 // are lifted by hand via the original marine stair: no additional crane,
 // false transfer mechanism, extra boats or plot-scoring objects.
 const liveWash=!!(window.EP07NetWashV44&&ctx.castFactory),recvX=sx*35.8,recvZ=37.43,recv=netDrainBench(recvX,recvZ,.10,liveWash?sx:0);
 const workSide=B?4:0,wetArea=staging[workSide],dryArea=staging[workSide+1],mendArea=staging[workSide+2],foldArea=staging[workSide+3];
 // Functional tools only on the actual repair worktops.
 for(let i of [2,6]){const X=staging[i][0],Z=staging[i][1];netRepairTools(X+.4,Z+1.13,.16+.985);}
 // FAO small-artisanal harbor: clear level repair platform, distinct
 // hand washing/receiving, drain away from clean working surface, and
 // protected stores. Work shelters are only on actual occupied stations,
 // never over the open drying racks or original foot passages.
 // Small-scale fish landing area: separate dry repair shelter, wet wash
 // area and protected gear storage. The weather canopy is real folded
 // galvanised sheet, not an evenly lit, flat canvas block.
 const shedFrame=fishingTimber('beam',2),sail=M('S3V41RoofZinc',0x848e87,'metal',.64,.52),galv=s3MarineSteel(),
  screen=M('S3V41DarkGrate',0x4d5853,'metal',.78,.48),tankPaint=M('S3V41WaterTank',0x718479,'metal',.67,.18),tub=M('S3V41FishBox',0x667d72,null,.85,0);
 const zincSeam=M('S3V41RoofFold',0x5c685f,'metal',.65,.46);
 function rainShelter(x,zFront,zBack,W,Y,lo,hi,tag,frontPosts=false){
  const postX=W*.43,postZ=frontPosts?zFront+.11:zBack-.10,postH=frontPosts?lo:hi,freeZ=frontPosts?zBack-.06:zFront+.06,freeH=frontPosts?hi:lo;
  for(let side of [-1,1]){
   let X=x+side*postX;
   box(X,Y+.045,postZ,.30,.09,.30,galv);box(X,(Y+.09+postH-.15)*.5,postZ,.15,postH-.15-Y-.09,.17,shedFrame);
   beam([X,postH-.19,postZ],[X,freeH-.095,freeZ],.12,shedFrame,.18);
   beam([X,postH-.80,postZ],[X,freeH-.13,freeZ],.075,shedFrame,.12);
  }
  beam([x-W*.48,postH-.16,postZ],[x+W*.48,postH-.16,postZ],.12,shedFrame,.20);
  beam([x-W*.49,freeH-.105,freeZ],[x+W*.49,freeH-.105,freeZ],.10,shedFrame,.16);
  const A=new T.Vector3(x,lo,zFront),B=new T.Vector3(x,hi,zBack),D=B.clone().sub(A),Q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),D.clone().normalize()),C=A.clone().lerp(B,.5);
  inst(bx,sail,C.x,C.y,C.z,W,.052,D.length(),Q);
  // Actual 420–520mm standing folds in the downslope roof direction.
  // Mount each on the existing sheet; under-roof framing remains visible.
  const ribs=Math.ceil(W/.48);
  for(let k=1;k<ribs;k++){const X=x-W*.5+W*k/ribs;beam([X,lo+.036,zFront],[X,hi+.036,zBack],.024,zincSeam,.036);}
  for(let side of [-1,1])beam([x+side*(W*.5-.017),lo+.026,zFront],[x+side*(W*.5-.017),hi+.026,zBack],.033,galv,.056);
  // Real roof hem, rainwater drips to the seaward edge rather than onto
  // the sorting slats; no invented plumbing on a bare roof.
  for(let d of [-1,1])beam([x+d*W*.49,lo+.02,zFront],[x+d*W*.49,hi+.02,zBack],.045,shedFrame,.065);
  box(x,lo-.035,zFront,W,.07,.10,galv);
  return{posts:[x-postX,x+postX].map(X=>[X,Y,postZ]),roof:[x,zFront,zBack,lo,hi,W],neutralWorkOnly:true,kind:tag};
 }
 const washShelter=rainShelter(recvX,35.77,38.23,4.35,.10,2.68,2.96,'existing wet sorting');
 // Slatted receiving bench already built, now a genuine shallow sloped
 // collection pan beneath it, leading to a removable screened catch tub.
 const panY=.10+.53,panQ=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-sx*.038);
 inst(bx,galv,recvX,panY,recvZ,2.13,.035,.72,panQ);
 for(let side of [-1,1])inst(bx,galv,recvX,panY+.052,recvZ+side*.35,2.13,.085,.035,panQ);
 const washWater=new T.MeshPhysicalMaterial({name:'S3 actual shallow neutral washwater in tray',color:0x909e92,roughness:.22,metalness:0,transparent:true,opacity:.46,depthWrite:false,ior:1.333});
 inst(bx,washWater,recvX,panY+.024,recvZ,2.07,.004,.655,panQ);

 box(recvX-sx*1.035,panY+.080,recvZ,.035,.12,.70,galv);
 const catchX=recvX+sx*1.66,catchZ=recvZ-.23,catchY=.10,drainSteel=s3MarineSteel('oxide');
 // Tub actual open mouth: bottom and four separate sides, hand-removable
 // screen catches rope debris; no runoff into the gameplay ice drain.
 box(catchX,catchY+.019,catchZ,.54,.038,.47,drainSteel);
 if(!liveWash)box(catchX,catchY+.24,catchZ,.495,.004,.415,washWater);
 for(let a of [-1,1]){
  box(catchX+a*.259,catchY+.215,catchZ,.022,.39,.47,drainSteel);
  box(catchX,catchY+.215,catchZ+a*.224,.54,.39,.022,drainSteel);
  // Real folded thin rim, retaining the same 540×470mm outer footprint.
  box(catchX+a*.253,catchY+.407,catchZ,.034,.024,.47,galv);
  box(catchX,catchY+.407,catchZ+a*.218,.54,.024,.034,galv);
 }
 for(let k=-4;k<=4;k++)box(catchX+k*.052,catchY+.390,catchZ,.009,.015,.416,screen);
 for(let k=-3;k<=3;k++)box(catchX,catchY+.401,catchZ+k*.052,.49,.013,.009,screen);
 pipe([recvX+sx*1.06,panY-.042,recvZ],[recvX+sx*1.37,catchY+.47,catchZ],.040,galv);
 if(liveWash){const ox=catchX+sx*.026,oz=catchZ+.026;pipe([recvX+sx*1.37,catchY+.47,catchZ],[ox,catchY+.475,oz],.040,galv);washOpenPipe([ox,catchY+.475,oz],[ox,catchY+.415,oz],.028,galv,'screened tub discharge nozzle');}
 else pipe([recvX+sx*1.37,catchY+.47,catchZ],[catchX,catchY+.415,catchZ],.040,galv);
 // 70-litre real elevated gravity wash tank beside the table, with a
 // clean supply spout over the slats and a hand-operated brass valve.
 const tx=recvX-sx*1.58,tz=recvZ+.24,top=.10+1.30;
 for(let a of [-1,1])for(let b of [-1,1])box(tx+a*.16,.10+.64,tz+b*.15,.075,1.28,.075,shedFrame);
 box(tx,top-.035,tz,.48,.07,.45,shedFrame);
 box(tx,top+.214,tz,.43,.428,.39,tankPaint);box(tx,top+.444,tz,.45,.032,.41,galv);
 cyl(tx,top+.478,tz,.071,.035,galv,20);
 for(let side of [-1,1])box(tx,top+.11,tz+side*.20,.40,.042,.025,galv);
 if(liveWash){
  // Surface-mounted gravity supply at the same real tank. Move the valve
  // to the reachable front edge; continuous actual pipe terminates in the
  // real ball body and outlet, rather than a decorative unreachable dial.
  const vx=recvX-sx*1.12,vz=recvZ-.38,vy=1.31,bodyY=vy-.075,nx=recvX-sx*(.54+3*.87/16),nz=recvZ+.06-3*.60/10,ny=1.19;
  const feed=[[tx+sx*.20,top+.065,tz],[recvX-sx*1.25,top+.065,tz],[recvX-sx*1.25,top+.065,vz],[recvX-sx*1.25,bodyY,vz],[vx-sx*.075,bodyY,vz]];
  const drain=[[vx+sx*.075,bodyY,vz],[nx,bodyY,vz],[nx,bodyY,nz],[nx,ny,nz]];
  for(const line of [feed,drain])for(let i=1;i<line.length;i++){if(line===drain&&i===line.length-1)washOpenPipe(line[i-1],line[i],.025,galv,'gravity supply spout');else pipe(line[i-1],line[i],.025,galv);}
  const brass=M('S3V27ValveBrass',0x98825b,null,.55,.58);
  netWashParams={sx,x:recvX,z:recvZ,base:.10,panY,tub:[catchX,catchY,catchZ],waterMat:washWater,wetSlat:recv.wetSlat,wood:shedFrame,metal:galv,brass,screen,spout:[nx,ny,nz],handlePoint:[vx,vy,vz],netPoint:[recvX-sx*.54,recv.top,recvZ+.06]};
 }else{
  pipe([tx+sx*.20,top+.065,tz],[recvX-sx*1.02,top+.065,tz],.025,galv);
  pipe([recvX-sx*1.02,top+.065,tz],[recvX-sx*1.02,.10+1.04,tz],.025,galv);
  pipe([recvX-sx*1.02,.10+1.04,tz],[recvX-sx*.72,.10+1.04,tz],.025,galv);
  pipe([recvX-sx*.72,.10+1.04,tz],[recvX-sx*.72,.10+.96,tz],.025,galv);
  cyl(recvX-sx*1.02,.10+1.09,tz,.065,.038,M('S3V27ValveBrass',0x98825b,null,.55,.58),18);
 }
 // Small side sorting stock on a raised, reachable real bench.
 // Open slatted fish trays, not solid cubes or a duplicate clue.
 const stockX=recvX-sx*2.62,stockZ=37.42;
 for(let a of [-1,1])for(let b of [-1,1])box(stockX+a*.47,.10+.30,stockZ+b*.22,.075,.60,.075,shedFrame);
 box(stockX,.10+.60,stockZ,1.18,.06,.69,shedFrame);
 function fishTray(X,Y,Z,W=.53,D=.43){
  box(X,Y+.032,Z,W,.064,D,tub);
  for(let a of [-1,1])for(let b of [-1,1])box(X+a*(W*.5-.022),Y+.17,Z+b*(D*.5-.022),.045,.34,.045,galv);
  for(let a of [-1,1])for(let j=0;j<3;j++){
   box(X+a*(W*.5-.018),Y+.10+j*.092,Z,.036,.058,D,tub);
   box(X,Y+.10+j*.092,Z+a*(D*.5-.018),W,.058,.036,tub);
  }
 }
 fishTray(stockX-.29,.10+.63,stockZ);fishTray(stockX+.29,.10+.63,stockZ);
 // Mesh repair shelters over the existing half-net worktops only. Open
 // wet/dry bays continue to receive air and light; the exact old hand
 // repair positions and 32 net rack feet remain unchanged.
 const repairShelters=[];
 for(let i of [2,6]){
  const [x,z]=staging[i];repairShelters.push(rainShelter(x,z+.25,z+2.20,3.38,.16,2.60,2.86,'existing repair bench',true));
 }
 anchors.fishingWashV27={neutralWorkOnly:true,receiving:washShelter,repairShelters,cleanTank:[tx,top,tz],pan:[recvX,panY,recvZ],screenedTub:[catchX,catchY,catchZ],fishTrayRack:[stockX,.10+.63,stockZ],staffWash:[recvX,.10,recvZ-1.04],staffStock:[stockX,.10,stockZ-.82]};
 const workFront=[recvX,.10,35.4],wetApproach=[wetArea[0],.16,wetArea[1]-2.15],dryApproach=[dryArea[0],.16,dryArea[1]-2.15];
 anchors.netFishingWorkflow={neutralWorkOnly:true,manualBatchCarry:true,existingBoatLandings:boatAccess.map(q=>q.drySole),receiver:{top:recv.top,dimensions:recv.dimensions,position:recv.position},receiverApproach:workFront,wetRack:wetApproach,dryRack:dryApproach,repair:[mendArea[0],.16,mendArea[1]+2.05],foldRack:[foldArea[0],.16,foldArea[1]+2.05]};


 // A clustered inhabited working village, following the stone shelf
 // behind drying racks. Terraced foundations have legible edge, front
 // work alley, sheltered storage; the shared bridge remains an open axis.
 fishingDeck(-23,55.55,42,4.5,.22);fishingDeck(23,55.55,42,4.5,.22);
 fishingWalk([-23,.16,52.1],[-23,.22,55.55],2.8);
 fishingWalk([23,.16,52.3],[23,.22,55.55],2.8);
 fishingWalk([0,.16,51.6],[0,.22,58.2],3.6);
 fishingWalk([-43,.22,55.55],[43,.22,55.55],2.65);
 // Eight staggered, individual envelope families. Small smoke stacks,
 // salt timber/stone walls and deep openings from the physically built
 // coastal wall helper. Red occupies one small weathered workshop only.
 const houses=B?[[-39,60.7,7.4,6.1,3.85,'wood'],[-29,62.0,7.2,7.1,4.10,'wood'],[-19,60.1,6.1,5.8,3.55,'stone'],[-9,62.1,7.0,7.0,3.85,'wood'],[9,60.8,7.5,6.4,3.75,'wood'],[19.5,62.5,6.8,7.4,4.10,'wood'],[30,60.3,7.2,6.3,3.5,'red'],[40,62.0,6.2,6.8,3.7,'stone']]:
 [[-39,61.0,7.1,6.5,3.7,'wood'],[-29,62.0,6.8,7.4,4.2,'red'],[-19,60.6,6.6,6.1,3.55,'wood'],[-9,62.0,6.3,7.4,3.9,'stone'],[9.6,60.3,7.2,6.2,3.65,'wood'],[20,62.4,7.0,7.2,4.2,'wood'],[30.5,60.5,6.6,6.1,3.7,'stone'],[40.2,62,6.4,7.0,3.8,'wood']];
 for(let [i,[x,z,W,D,H,style]] of houses.entries()){
  let y=.22,q=addHome(x,z,W,D,H,style,y,0,i%3!==2,i===1);
  fishingWalk([q.door[0],.22,55.55],[q.door[0],q.door[1],q.door[2]],1.72);
 }
 // Workshop at the side of the village where cargo enters, not blocking
 // the public centreline or net-rack escape lanes.
 serviceShed(B?-50:50,56.5,8.4,7.2,4.2,.23,true);
 // Physically connected cargo aisle to opposite-side fishing workshop.
 // Mirrors the side according to actual island layout, not a camera-only marker.
 const cargoSide=B?-1:1,cargoX=cargoSide*50;
 // Real dry gear storage inside the existing service shed; raised shelves
 // protect folded nets from wet flooring, with centre bay/cargo door clear.
 const storeX=cargoX+2.7,storeZ=56.9,storeY=.23+.04,storeW=1.5,storeD=2.4,sm=fishingTimber('beam',0);
 // V17 full-capsule correction: the original .95m centre offset left
 // only .20m at the physical .75m shelf edge. A real adult requires
 // .25m radius. Keep all four bundles, move stock 80mm toward the
 // operator while retaining 140mm shelf margin, and leave .37m clear
 // from the new walking centre to the true shelf edge.
 const storeStockX=storeX-.08,storeStandX=storeX-1.12,storePickZ=storeZ+.55-.72*.48;
 for(let a of [-1,1])for(let b of [-1,1])box(storeX+a*.65,storeY+.85,storeZ+b*1.05,.095,1.70,.095,sm);
 for(let level of [.36,1.12]){
  box(storeX,storeY+level,storeZ,storeW,.09,storeD,sm);
  for(let k of [-1,1])gearBundle(storeStockX,storeY+level+.045,storeZ+k*.55,1.06,.72,0,2+k);
 }
 anchors.netFishingWorkflow.dryStorage={shelf:[storeX,storeY,storeZ],door:[cargoX,.27,52.98],access:[cargoX,.27,56.8],reachableFace:[storeStandX,.27,storePickZ]};

 fishingWalk([cargoSide*42,.10,34],[cargoX,.16,34],2.75);
 fishingWalk([cargoX,.16,34],[cargoX,.23,52.92],2.8);

 for(let [x,z] of [[-38,54],[-17,54.2],[16,54.1],[38,54.3]]){
  let mat=fishingTimber('beam',1);box(x,.22+.45,z,1.5,.10,.55,mat);
  for(let q of [-1,1])box(x+q*.58,.22+.22,z,.12,.44,.42,mat);
 }
 // Storehouses inland behind neighbouring roof silhouettes. No duplicate
 // game evidence: generic closed fish barrels/wooden boxes in cargo court.
 fishingWalk([0,.22,58.2],[0,.36,66.88],2.35);
 for(let X of [-34,31]){
  const z=70.5,W=10,D=6,H=4.3;
  const ground=Math.max(.30,...[-1,1].flatMap(a=>[-1,1].map(b=>surface(X+a*W*.42,z+b*D*.42,false,true)?.y??.2)));
  serviceShed(X,z,W,D,H,ground,true);walk([0,.36,66.88],[X,ground,66.88],1.40,true,false);walk([X,ground,66.88],[X,ground,67.64],1.65,true,false); // real approach remains outside the solid side-wall before turning into open bay
  (anchors.s3RearStoreRoutes||(anchors.s3RearStoreRoutes=[])).push([[0,.22,58.2],[0,.36,66.88],[X,ground,66.88],[X,ground,67.64],[X,ground,70.0]]);
 }

 for(let x of [-27,-17,16,28,42])lamp(x,29.5,0,4.3);
 // Neutral fishing gear, deliberately separate from the episode's fish/ice/knotted-copper evidence.
 for(let [x,z] of [[-39,46.5],[-21,46.2],[23,46.7],[38.8,46.9]]){fishingBasket(x,.16,z,.40,.52);fishingCoil(x+.85,.16,z+.28,.32,3);}
 for(let t of [.62,.73]){let p=PP(t,sx*1.87);fishingCoil(p[0],p[1]+.02,p[2],.32,3);}fishingCoil(sx*47.44,turnY+.02,33.15,.32,3);
 anchors.landmark='晒网场长栈桥';anchors.boatSide=B?'west':'east';anchors.servicePaths.push([[0,.10,34],[sx*42,.10,34],qApron,qQuay,PP(.985)],[[0,.10,37],[0,.16,52],[0,.22,55.55]]);anchors.pierV8={x:px,width:5.4,start:landRoute.at(-1),end:E,length:revisedLength,landing:qQuay,apron:qApron,routeEnd:PP(.985),minimumZ:Math.min(PP(1,-2.7)[2],PP(1,2.7)[2])};anchors.pierV18={landRoute,oldMarineAxis:{A,E},marineLength:Math.hypot(qApron[0]-E[0],qApron[2]-E[2]),landWidth:2.80,physicalLength:revisedLength,neutralWorkOnly:true};anchors.servicePaths.push(landRoute);
 
 anchors.netFishingWorkflow.paths={boatToReceiver:[D.entry,PP(.985),qQuay,qApron,[sx*42,.10,34],[recvX,.10,34],workFront],receiverToWet:[workFront,[recvX,.10,34],[wetArea[0],.10,34],wetApproach],wetToDry:[wetApproach,[wetArea[0],.16,40.1],[dryArea[0],.16,40.1],dryApproach],dryToRepair:[dryApproach,[dryArea[0],.16,40.1],[0,.10,37],[0,.16,52],[mendArea[0],.16,52],[mendArea[0],.16,mendArea[1]+2.05]],foldToStorage:[[foldArea[0],.16,foldArea[1]+2.05],[foldArea[0],.22,55.55],[0,.22,55.55],[0,.10,37],[0,.10,34],[cargoSide*42,.10,34],[cargoX,.16,34],[cargoX,.23,52.92],[cargoX,.27,56.8],[storeStandX,.27,storeZ],[storeStandX,.27,storePickZ]]};
 for(let i of [2,6]){const [x,z]=staging[i];anchors.servicePaths.push([[0,.10,37],[0,.16,52],[x,.16,52],[x,.16,z+2.05]]);}
 for(let Q of boatAccess){const detour=!B&&Q.t>1?[pos(endT-.42/pL,landingOff-.34,low),pos(Q.boardT,5.20-.34,low)]:[];anchors.servicePaths.push([[0,.10,34],[sx*42,.10,34],qApron,qQuay,D.entry,D.top,D.head,D.bottom,D.bottomExit,D.landing,...detour,Q.boardFrom,Q.boardStep,Q.boardEnd,Q.step,Q.drySole]);}

}
else if(s===4){
 // Large gear works: harbour apron, independent shell buildings, true heavy plant support and service streets.
 deckAt(0,35.5,128,13,.12,false);walk([0,0,29],[0,.12,42.0],5.8);walk([-61,.12,35.5],[61,.12,35.5],5.3);
 deckAt(-43,50,38,18,.25,false);deckAt(40,52,42,18,.32,false);walk([-44,.12,39.0],[-44,.25,41.30],4.5);walk([45,.12,40.9],[45,.32,43.32],4.5);
 serviceShed(-44,56,23.8,16.1,8.1,.25,false);serviceShed(45,58,26.0,17.5,8.8,.32,false);
 const rearA=[B?-27:25,74.5,21,13.8,7.4,.32],rearB=[B?30:-26,77,19,13.2,7.8,.30],crossLane={z:73,width:3.5};
 serviceShed(...rearA,false,crossLane);serviceShed(...rearB,false,crossLane);
 // Front-facing loading doors also have a real shallow threshold apron;
 // it terminates before freight equipment rather than inviting belt access.
 for(let v of [rearA,rearB]){
  let F=v[1]-v[3]/2;deckAt(v[0],F-.98,5.10,2.18,v[5]+.04,false);
 }


 // Giant industrial flywheel is an installed equipment assembly, not an unsupported
 // sculpture. Keep gameplay gears at z20..32 wholly separate. Wheel Ø14.5m.
 let wx=B?7:-3,wz=49,cy0=10.4,rr0=7.25;
 // Continuous machine-foundation apron, linked to the existing service street by a shallow accessible grade.
 deckAt(wx,51.6,28.0,12.0,.32,false);
 walk([wx,.12,41.95],[wx,.32,45.73],17.4,false);
 // Maintain visible drain at the rear edge with a real grate and support.
 for(let X=wx-12;X<=wx+12;X+=.55)box(X,.324,57.55,.045,.010,.34,m.iron);

 const cast=portFinish('cast',0x394447,'S4 V11 dark cast'),railSteel=portFinish('head',0x58676b,'S4 V11 bearing steel'),oxide=portFinish('oxide',0x725c4a,'S4 V11 mineral oxide'),concrete=portFinish('footing',0x858785,'S4 V11 load-bearing concrete'),baseSteel=portFinish('coat',0x505c5d,'S4 V11 weathered paint steel');
 // Cast concrete moment frame founded on the actual harbour shelf. Front is open,
 // rear side has a steel maintenance screen with gapped glazing.
 for(let side of [-1,1]){
  const X=wx+side*9.75;
  retaining(X,wz+1.8,3.1,8.0,.32);box(X,1.01,wz+1.8,3.0,1.36,7.8,concrete);
  box(X,8.95,wz+1.8,1.18,14.5,1.48,baseSteel);
  for(let Z of [wz-1.8,wz+5.35]){box(X,1.0,Z,2.65,1.30,2.2,concrete);box(X,8.8,Z,.48,14.4,.85,baseSteel);beam([X,2.15,Z],[X,15.6,wz+1.8],.25,railSteel,.36);}
  for(let j=0;j<6;j++)box(X,2.7+j*2.35,wz+1.8,1.35,.18,1.65,railSteel);
  box(X,15.72,wz+1.8,1.68,.40,1.99,cast);
 }
 // Rigid upper tie beams & rear bracing; no ceiling on the mechanism's readable front.
 for(let Z of [wz-1.8,wz+5.35]){beam([wx-10.25,16.15,Z],[wx+10.25,16.15,Z],.44,baseSteel,.86);for(let side of [-1,1])beam([wx+side*9.5,13.45,Z],[wx+side*6.75,16.15,Z],.25,railSteel,.36);}
 for(let X of [wx-9.75,wx+9.75])beam([X,16.15,wz-1.8],[X,16.15,wz+5.35],.36,railSteel,.56);
 // Close machine geometry uses actual smooth machined sections rather
 // than the legacy shared 10-segment architectural pipe.
 const machineCylinder=cache.__factoryMachined48||(cache.__factoryMachined48=new T.CylinderGeometry(1,1,1,48)),machineBolt=cache.__factoryHex||(cache.__factoryHex=new T.CylinderGeometry(1,1,1,6));
 // Actual hollow concentric bearing sleeves: the shaft has a physical
 // bore, not an overlapping solid cylinder. Profiles retain old envelopes.
 function bearingRing(r,bore){const key='__factoryBearing_'+r+'_'+bore;if(!cache[key]){let a=bore/r,e=Math.min(.018,(1-a)*.22),P=[[a,-.5],[1-e,-.5],[1,-.5+e],[1,.5-e],[1-e,.5],[a,.5],[a,-.5]].map(q=>new T.Vector2(...q));cache[key]=new T.LatheGeometry(P,48);}return cache[key];}
 function machineAxle(A,B,r,mat,G=machineCylinder){let a=new T.Vector3(...A),b=new T.Vector3(...B),d=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()),c=a.clone().add(b).multiplyScalar(.5);inst(G,mat,c.x,c.y,c.z,r,d.length(),r,q);}
 // Load is carried by two shaft-aligned bearing towers with bolted plinths;
 // pedestal top meets true bearing axis, no floating hub or side beam.
 for(let Z of [wz-2.75,wz+2.95]){
  retaining(wx,Z,3.8,2.1,.32);box(wx,1.02,Z,3.6,1.4,2.05,concrete);box(wx,2.05,Z,2.75,.60,1.8,baseSteel);
  box(wx,5.92,Z,1.55,7.14,1.44,baseSteel);
  for(let side of [-1,1]){beam([wx+side*1.17,2.31,Z],[wx+side*.66,9.14,Z],.23,railSteel,.41);box(wx+side*1.26,2.48,Z,.24,.20,1.40,cast);}
  machineAxle([wx,cy0,Z-.65],[wx,cy0,Z+.65],1.12,cast,bearingRing(1.12,.58));
  machineAxle([wx,cy0,Z-.70],[wx,cy0,Z+.70],.84,railSteel,bearingRing(.84,.58));
  // Real end covers with fasteners sunk into the actual cast housing end
  // face. A longitudinal split flange seats the upper/lower bearing shells.
  for(let a of [-1,1])for(let j=0;j<12;j++){let q=(j+.5)*Math.PI/6,X=wx+.977*Math.cos(q),Y=cy0+.977*Math.sin(q);
   machineAxle([X,Y,Z+a*.647],[X,Y,Z+a*.726],.071,railSteel,machineBolt);}
  for(let a of [-1,1])box(wx+a*1.065,cy0,Z,.22,.15,1.30,baseSteel);
  // Welded box pedestal with edge returns and visible foundation fasteners.
  for(let a of [-1,1])for(let d of [-1,1]){box(wx+a*.72,5.92,Z+d*.74,.145,7.14,.105,baseSteel);
   machineAxle([wx+a*1.30,2.348,Z+d*.81],[wx+a*1.30,2.432,Z+d*.81],.072,railSteel,machineBolt);}

  box(wx,9.28,Z,2.35,.43,1.72,baseSteel);
  for(let X of [-1,1])for(let dz of [-.66,.66])cyl(wx+X*.97,9.56,Z+dz,.075,.16,railSteel);
 }
 machineAxle([wx,cy0,wz-3.75],[wx,cy0,wz+4.0],.56,railSteel);
 // The installed wheel is a real rotating flywheel, on the existing
 // double-supported longitudinal shaft. Retain its exact dynamic envelope.
 // Its outer lugs are balanced rim structure, not invented meshing teeth.
 const driveWheel=new T.Group();driveWheel.name='factory.drive flywheel assembly';driveWheel.position.set(wx,cy0,wz-.78);g.add(driveWheel);
 function moving(parent,geo,mat,name,pos,quat0=null){const o=new T.Mesh(geo,mat);o.name=name;o.position.set(...pos);if(quat0)o.quaternion.copy(quat0);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 moving(driveWheel,new T.TorusGeometry(rr0,.36,12,80),oxide,'factory flywheel rim',[0,0,0]);
 for(let Z of [-.39,.39])moving(driveWheel,new T.TorusGeometry(rr0-.53,.115,10,80),railSteel,'flywheel inner rim',[0,0,Z]);
 // Batch rigid components in their real rotating assembly, not across
 // independent bodies. No visual, collision or local pose loss.
 function movingBatch(parent,geo,mat,name,poses){const o=new T.InstancedMesh(geo,mat,poses.length);o.name=name;o.castShadow=true;o.receiveShadow=true;const M=new T.Matrix4();poses.forEach((v,i)=>{M.compose(new T.Vector3(...v[0]),v[1],v[2]||new T.Vector3(1,1,1));o.setMatrixAt(i,M);});o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();parent.add(o);return o;}
 const rotZ=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),a);
 const chamferLug=(()=>{let P=new T.Shape(),poly=[[-.295,-.17],[-.24,-.225],[.24,-.225],[.295,-.17],[.295,.17],[.24,.225],[-.24,.225],[-.295,.17]];P.moveTo(...poly[0]);for(let i=1;i<poly.length;i++)P.lineTo(...poly[i]);P.closePath();let h=new T.ExtrudeGeometry(P,{depth:.62,bevelEnabled:false});h.translate(0,0,-.31);return h;})();
 movingBatch(driveWheel,chamferLug,cast,'flywheel balanced rim lugs',Array.from({length:40},(_,j)=>{const a=j*2*Math.PI/40;return[[(rr0+.27)*Math.cos(a),(rr0+.27)*Math.sin(a),0],rotZ(a)];}));
 // A machined lip runs continuously on the exposed rim edge. Balance
 // weights receive recessed fasteners; the outer silhouette is unchanged.
 for(let Z of [-.31,.31])moving(driveWheel,new T.TorusGeometry(rr0+.14,.050,8,80),railSteel,'flywheel machined rim edge',[0,0,Z]);
 const axisZ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(0,0,1));
 movingBatch(driveWheel,new T.CylinderGeometry(.038,.038,.036,6),railSteel,'balance weight end fasteners',Array.from({length:80},(_,j)=>{let a=Math.floor(j/2)*2*Math.PI/40,Z=j%2?.320:-.320;return[[(rr0+.27)*Math.cos(a),(rr0+.27)*Math.sin(a),Z],axisZ];}));
 moving(driveWheel,new T.CylinderGeometry(1.15,1.15,1.17,48),cast,'flywheel hub',[0,0,-.005],axisZ);
 const spokes=[];
 for(let j=0;j<10;j++){let a=j*Math.PI/5;for(let Z of [-.27,.27]){
   const aa=new T.Vector3(1.02*Math.cos(a),1.02*Math.sin(a),Z),bb=new T.Vector3((rr0-.25)*Math.cos(a+.035),(rr0-.25)*Math.sin(a+.035),Z),dd=bb.clone().sub(aa),mid=aa.clone().lerp(bb,.5),len=dd.length();
   spokes.push([mid.toArray(),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dd.normalize()),new T.Vector3(.26,len,.13)]);
 }}
 movingBatch(driveWheel,new T.BoxGeometry(1,1,1),baseSteel,'paired rotating spokes',spokes); 
 // Maintenance/service access belongs to plant, never to the rule bridge.
 deckAt(wx,wz+6.1,20.8,2.9,8.0,false);rail(wx-10.0,wz+7.45,wx+10.0,wz+7.45,8.0,m.iron);
 for(let side of [-1,1]){beam([wx+side*8.4,2.1,wz+5.8],[wx+side*8.4,7.72,wz+5.8],.30,baseSteel);beam([wx+side*9.6,3.0,wz+5.8],[wx+side*6.8,7.76,wz+5.8],.20,railSteel);}
 // Safety guard along the rear drive side; front wheel remains unobscured.
 for(let side of [-1,1])rail(wx+side*4.0,wz+2.4,wx+side*8.9,wz+2.4,.32,m.iron);
 // V16 public separation from the live shaft. Front has a fixed low
 // machine perimeter fence, open look-through upper wheel (no glass wall).
 // It is not a scoring barrier; maintenance remains via the rear gallery.
 const safe=portFinish('coat',0x9e8543,'S4 aged safety ochre'),guardZ=47.02,guardY=.32,guardLeft=wx-8.55,guardRight=wx+8.55;
 function liveGuard(A,B){
  const dx=B[0]-A[0],dz=B[2]-A[2],L=Math.hypot(dx,dz),n=Math.ceil(L/1.65);
  for(let j=0;j<=n;j++){const x=mix(A[0],B[0],j/n),z=mix(A[2],B[2],j/n);
   box(x,guardY+.59,z,.095,1.18,.095,baseSteel);
   box(x,guardY+.025,z,.22,.05,.22,safe);
  }
  for(let Y of [.17,.55,1.13])beam([A[0],guardY+Y,A[2]],[B[0],guardY+Y,B[2]],Y===.17?.14:.07,Y===.17?baseSteel:safe,.065);
  // Thin closely spaced vertical bars prevent stepping through the handrail.
  const nn=Math.ceil(L/.20);
  for(let j=1;j<nn;j++){const x=mix(A[0],B[0],j/nn),z=mix(A[2],B[2],j/nn);box(x,guardY+.62,z,.025,.90,.025,baseSteel);}
 }
 liveGuard([guardLeft,guardY,guardZ],[guardRight,guardY,guardZ]);
 for(const X of [guardLeft,guardRight])liveGuard([X,guardY,guardZ],[X,guardY,50.9]);
 // Operator pedestal faces the public approach, outside machine envelope;
 // its lamps are driven by the actual director machine phase, not cosmetic
 // random animation. Controls are neutral, not EP07 key/game mechanisms.
 const ctlX=wx-7.0,ctlZ=46.16,ctlY=.32;
 box(ctlX,ctlY+.04,ctlZ,.52,.08,.43,baseSteel);
 box(ctlX,ctlY+.55,ctlZ,.24,1.02,.23,colControl());
 function colControl(){return portFinish('coat',0x617876,'S4 control pedestal');}
 box(ctlX,ctlY+1.10,ctlZ,.65,.37,.27,colControl());
 const panelM=M('v16S4Panel',0x374445,null,.58,.12),runM=new T.MeshStandardMaterial({color:0x608743,emissive:0x5e8c29,emissiveIntensity:0,roughness:.38}),stopM=new T.MeshStandardMaterial({color:0x883728,emissive:0xa83222,emissiveIntensity:.22,roughness:.37});
 box(ctlX,ctlY+1.1,ctlZ-.145,.56,.29,.022,panelM);
 function lampCtl(x,y,r,mat){const o=new T.Mesh(new T.CylinderGeometry(r,r,.028,16),mat);o.rotation.x=Math.PI*.5;o.position.set(x,y,ctlZ-.169);g.add(o);return o;}
 lampCtl(ctlX-.15,ctlY+1.15,.048,runM);lampCtl(ctlX+.15,ctlY+1.15,.048,stopM);
 lampCtl(ctlX+.15,ctlY+1.04,.065,portFinish('coat',0x9a3e30,'S4 visible emergency knob'));
 // Protective cable conduit actually connects to the adjacent machine base;
 // it runs below pedestrian deck level rather than across workers' feet.
 pipe([ctlX,ctlY+.05,ctlZ+.06],[ctlX,ctlY-.17,ctlZ+.06],.022,railSteel);
 pipe([ctlX,ctlY-.17,ctlZ+.06],[wx,ctlY-.17,wz-2.75],.022,railSteel);
 pipe([wx,ctlY-.17,wz-2.75],[wx,ctlY+.08,wz-2.75],.022,railSteel);
 anchors.factoryWorkControl={position:[ctlX,ctlY,ctlZ],approach:[ctlX,.30,45.40],guard:{frontZ:guardZ,x:[guardLeft,guardRight],sideEndZ:50.9},nonScoring:true};

 // V8 integrated powerhouse: the full-size wheel belongs to a real
 // operating hall. Existing shaft/bearing/maintenance assemblies remain
 // exactly installed. The front arch is a true empty, deep opening.
 const hallFront=45.82,hallRear=62.6,HW=32.6,HALF=HW/2,HE=19.35,HY=.32;
 const wall=worksFinish('wall',B?1:0),sidewall=worksFinish('wall',2),sheet=worksFinish('roof',0),col=portFinish('coat',0x53666a,'S4 V11 structural painted frame'),rust=portFinish('oxide',0x78604d,'S4 V11 rusted frame edges'),sill=worksFinish('cement',0);
 // Real foundation and floor in the margins of the existing machine deck,
 // never lay duplicate coplanar skins over its surface. Front threshold
 // joins the old 3.4m grade and remains an unobstructed working access.
 for(let sg of [-1,1]){let X=wx+sg*15.25;deckAt(X,51.6,2.5,12,.32,false);retaining(X,54.2,2.52,13.8,.30);}
 deckAt(wx,60.11,HW,5.02,.32,false);
 // Front load-bearing wall built in cut masonry/steel panels. The wheel
 // radius is 7.25m; the opening width18m and height18.25m clears the ring.
 // The wheel and working steel frame, not a huge blank rectangular box,
 // form the silhouette. A face retains a low weathered plant envelope;
 // B is the more exposed repair works, with upper cladding removed.
 const portal=[wx-9.05,wx+9.05,HY,18.28],frontSkinTop=B?4.85:13.28,winY=10.40,winH=3.25,L=wx-12.65,R=wx+12.65,
   skinPortal=[wx-9.05,wx+9.05,HY,frontSkinTop],windowHoles=B?[skinPortal]:[[L-2.05,L+2.05,winY-winH/2,winY+winH/2],skinPortal,[R-2.05,R+2.05,winY-winH/2,winY+winH/2]];
 openWall(wx-HALF,wx+HALF,HY,frontSkinTop,hallFront,.31,wall,windowHoles);
 // Real front steel skeleton: paired flanges on columns, horizontal
 // girts and bracing on the shoulder bays ONLY, clear of the wheel portal.
 for(let sg of [-1,1]){
  const X=wx+sg*(HALF-.17),inner=wx+sg*9.28,mid=(X+inner)/2;
  box(X,(HY+HE)/2,hallFront,.66,HE-HY,.62,col);
  for(let dz of [-.30,.30])box(X,(HY+HE)/2,hallFront+dz,.83,HE-HY,.11,baseSteel);
  box(X,HY+.23,hallFront,1.38,.46,1.25,sill);
  for(let Y of [frontSkinTop+.22,15.95,18.60])beam([inner,Y,hallFront],[X,Y,hallFront],.29,col,.48);
  if(B){
   box(mid,(frontSkinTop+18.60)/2,hallFront,.34,18.60-frontSkinTop,.40,col);
   for(let [a,b] of [[inner,mid],[mid,X]]){beam([a,frontSkinTop+.35,hallFront+.10],[b,12.20,hallFront+.10],.19,baseSteel,.31);beam([a,12.20,hallFront+.10],[b,18.46,hallFront+.10],.18,railSteel,.28);}
  }else{
   beam([inner,frontSkinTop+.25,hallFront+.10],[X,18.55,hallFront+.10],.19,baseSteel,.28);
  }
 }

 // Actual sheet lap ribs, through-bolted along sound cladding; omitted
 // entirely over window/gear openings and existing portal columns.
 let rid0=wx-HALF+.40;for(let X=rid0;X<wx+HALF-.25;X+=1.08){
   if(Math.abs(X-(wx-9.28))<.42||Math.abs(X-(wx+9.28))<.42)continue;
   const cuts=windowHoles.filter(h=>X>h[0]-.08&&X<h[1]+.08).map(h=>[h[2],h[3]]).sort((a,b)=>a[0]-b[0]);
   let y0=HY+.08;for(let [yl,yh] of cuts){if(yl>y0+.12)box(X,(y0+yl)/2,hallFront-.176,.038,yl-y0,.043,col);y0=Math.max(y0,yh);}
   if(frontSkinTop-.06>y0+.1)box(X,(y0+frontSkinTop-.06)/2,hallFront-.176,.038,frontSkinTop-.06-y0,.043,col);
 }
 // Cladding rests on an actual shallow stone tide/splash plinth, never
 // across the working portal or approach.
 for(let sg of [-1,1]){let x0=sg<0?wx-HALF:wx+9.35,x1=sg<0?wx-9.35:wx+HALF;
  box((x0+x1)/2,HY+.49,hallFront-.205,x1-x0,.98,.31,sill);
 }

 // Portal lintel is carried by the two portal column assembly, not a
 // loose decorative border. Wheel, rear screen and plant remain visible.
 for(let sg of [-1,1]){let X=wx+sg*9.28;box(X,(HY+18.30)/2,hallFront-.13,.61,18.30-HY,.62,col);box(X,HY+.33,hallFront-.12,1.18,.66,1.18,sill);box(X,18.36,hallFront-.13,.90,.44,.83,col);
  // V17 installed front frame: its existing 1.18m plinth already owns
  // this blocked footprint. Real plate, washers and nut heads seat on that
  // exact top at HY+.66, below any public/maintenance walking surface.
  const Z=hallFront-.12,Y=HY+.66,plateW=1.02;
  box(X,Y+.026,Z,plateW,.052,plateW,baseSteel);
  for(const dx of [-.405,.405])for(const dz of [-.405,.405]){
   machineAxle([X+dx,Y+.052,Z+dz],[X+dx,Y+.064,Z+dz],.076,railSteel);
   machineAxle([X+dx,Y+.064,Z+dz],[X+dx,Y+.116,Z+dz],.051,cast,machineBolt);
   machineAxle([X+dx,Y+.116,Z+dz],[X+dx,Y+.131,Z+dz],.024,railSteel);
  }
 }
 beam([wx-9.60,18.58,hallFront-.09],[wx+9.60,18.58,hallFront-.09],.54,col,.84);
 if(!B)for(let X of [L,R]){
  box(X,winY,hallFront+.08,4.03,winH-.08,.026,m.glass);
  for(let j=-2;j<=2;j++)box(X+j*1.0,winY,hallFront-.20,.07,winH,.11,col);
  for(let yy of [winY-winH/2,winY,winY+winH/2])box(X,yy,hallFront-.21,4.17,.09,.16,col);
  box(X,winY-winH/2-.15,hallFront-.27,4.45,.16,.45,sill);
 }
 // True side walls with a full cutout at the existing 8m maintenance
 // catwalk on its approach side. Other sides have deep mullioned glazing.
 const ladderSide=lxSide();
 function lxSide(){return B?-1:1;}
 function sideWall(X,sg){
  const passage=sg===ladderSide?[53.61,56.62,7.82,10.23]:[53.65,56.50,10.75,13.22];
  const pipeHole=B&&sg>0?[61.19,61.81,11.30,11.98]:null;
  const holes=[[47.25,50.8,10.75,13.22],passage,[58.0,61.1,10.75,13.22],...(pipeHole?[pipeHole]:[])].sort((a,b)=>a[0]-b[0]);
  let cur=hallFront;const sideSkin=B?4.35:9.42,rearCut=57.45;
  function piece(z0,z1,y0,y1,maxY){let h=Math.min(y1,maxY);if(z1-z0>.0001&&h-y0>.0001)box(X,(y0+h)/2,(z0+z1)/2,.28,h-y0,z1-z0,sidewall);}
  function strip(z0,z1,y0,y1){
   if(z0<rearCut)piece(z0,Math.min(z1,rearCut),y0,y1,sideSkin);
   if(z1>rearCut)piece(Math.max(z0,rearCut),z1,y0,y1,HE);
  }
  for(let [a,b,l,h] of holes){strip(cur,a,HY,HE);strip(a,b,HY,l);strip(a,b,h,HE);cur=b;
   // Real glazing only in the enclosed rear plant room; no floating panes
   // where the front cladding has been removed for maintenance.
   if(a>=rearCut&&a!==pipeHole?.[0]&&!(sg===ladderSide&&a===passage[0])){box(X+sg*.022,(l+h)/2,(a+b)/2,.025,h-l,b-a,m.glass);for(let z=a;z<=b+.01;z+=(b-a)/3)box(X+sg*.18,(l+h)/2,z,.12,h-l+.12,.065,col);for(let y of [l,(l+h)/2,h])box(X+sg*.18,y,(a+b)/2,.13,.075,b-a+.16,col);}
  }strip(cur,hallRear,HY,HE);
  if(pipeHole)for(let sx of [-1,1]){let flange=mesh(new T.TorusGeometry(.247,.059,8,28),col,'actual pipe penetration collar');flange.position.set(X+sx*.165,11.64,61.5);flange.rotation.y=Math.PI/2;}
  // Real flanged side columns and uninterrupted girts support retained
  // roof and open work bays. Braces are above the 8m access catwalk.
  const ZZ=[hallFront+.35,51.95,57.45,hallRear-.35];
  for(let z of ZZ){box(X+sg*.10,HY+(HE-HY)/2,z,.34,HE-HY,.32,col);for(let dz of [-.18,.18])box(X+sg*.10,HY+(HE-HY)/2,z+dz,.47,HE-HY,.087,baseSteel);}
  for(let y of [Math.max(sideSkin+.15,10.65),14.80,18.85])beam([X+sg*.10,y,ZZ[0]],[X+sg*.10,y,ZZ.at(-1)],.22,col,.36);
  for(let i=0;i<ZZ.length-2;i++){
   beam([X+sg*.08,11.25,ZZ[i]+.18],[X+sg*.08,18.60,ZZ[i+1]-.18],.18,baseSteel,.26);
   if(B)beam([X+sg*.08,18.60,ZZ[i]+.18],[X+sg*.08,11.25,ZZ[i+1]-.18],.16,railSteel,.24);
  }
  // Low guard at the actual edge of the upper maintenance gallery is
  // retained by its existing catwalk rails; the new braces do not cross
  // the original 53.61..56.62 doorway at y8.

 }
 sideWall(wx-HALF+.12,-1);sideWall(wx+HALF-.12,1);
 // Rear transfer portal directly beneath the (continuous) conveyor
 // envelope; large opening for the drive bay rather than a blank wall.
 openWall(wx-HALF,wx+HALF,HY,HE,hallRear,.27,sidewall,[[wx-3.4,wx+3.4,HY,13.64]]);
 for(let sg of [-1,1]){let X=wx+sg*3.55;box(X,7.0,hallRear+.12,.32,13.34,.42,col);}
 // Corrugated roof is built as actual thick pitches with standing seams.
 const roofRun=HW/2+.36,rise=2.35,theta=Math.atan2(rise,roofRun),pitch=Math.hypot(roofRun,rise),roofStart=hallFront+(B?6.08:2.80),roofEnd=hallRear+.43,zc=(roofStart+roofEnd)/2,zd=roofEnd-roofStart;
 for(let sg of [-1,1]){box(wx+sg*roofRun*.5,HE+rise*.5,zc,pitch,.22,zd,sheet,0,0,-sg*theta);
  for(let n=0;n<=Math.ceil(zd/.75);n++){let Z=roofStart+zd*n/Math.ceil(zd/.75);beam([wx+sg*roofRun,HE+.11,Z],[wx,HE+rise+.11,Z],.042,col);}
  beam([wx+sg*roofRun,HE-.035,hallFront-.18],[wx+sg*roofRun,HE-.035,hallRear+.4],.27,col,.43);
 }
 // Open forward gables are actual unskinned roof trusses, with purlins
 // anchored on the continuous steel columns. Rain cover begins farther
 // back on B so the mechanical ring and shaft frame read as exterior.
 for(let Z of [hallFront+.35,51.95,57.45,hallRear-.35]){
  for(let sg of [-1,1]){
   beam([wx+sg*roofRun,HE,Z],[wx,HE+rise,Z],.29,col,.36);
   beam([wx+sg*roofRun,HE,Z],[wx,HE,Z],.24,baseSteel,.32);
   beam([wx+sg*roofRun*.55,HE,Z],[wx,HE+rise,Z],.15,railSteel,.24);
  }
  beam([wx,HE,Z],[wx,HE+rise,Z],.16,baseSteel);
 }
 for(let X of [-roofRun,-roofRun*.55,0,roofRun*.55,roofRun])beam([wx+X,HE+rise*(1-Math.abs(X)/roofRun),hallFront-.20],[wx+X,HE+rise*(1-Math.abs(X)/roofRun),roofEnd],.20,col,.30);
 // Rear gable alone closes the actual enclosed machine transfer bay.
 function gableCap(Z){const shape=new T.Shape();shape.moveTo(-HALF,0);shape.lineTo(HALF,0);shape.lineTo(0,rise);shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:false});geo.translate(0,0,-.12);let cap=mesh(geo,wall,'industrial rear rain gable');cap.position.set(wx,HE,Z);}
 gableCap(hallRear);
 // Rainwater leaders and wall-base oxidation trims follow existing columns.
 for(let sg of [-1,1]){let X=wx+sg*(HALF+.15),Z=57.45;pipe([X,HE-.15,Z],[X,.45,Z],.07,rust);for(let y of [2.0,6.0,10.2,14.4])pipe([X,y,Z],[X-sg*.24,y,Z],.035,col);}
 // Workshop's actual electric/service conduits connect rear bearing zone
 // to tank aisle; clear of the central gameplay and public pedestrian axis.
 for(let sg of [-1,1]){
  let X=wx+sg*12.8,ZZ=hallRear-1.1;
  pipe([X,2.0,ZZ],[X,11.64,ZZ],.20,rust);pipe([X,11.64,ZZ],[wx+sg*4.3,11.64,ZZ],.20,railSteel);
  for(let y of [2.5,6.2,9.5])box(X,y,ZZ-.24,.62,.16,.40,col);
 }
 // One continuous freight conveyor across the former empty middle gap.
 // It joins the original side truss rails at ±14, z64.5,y13.2 and spans
 // behind the powerhouse, separate from rule bridge and wheel.
 for(let x of [-59,-38,-17,17,38,59])trestle(x,64.5,4.8,13.2,4.6);
 truss([-61,13.2,64.5],[-14,13.2,64.5],3.4,2.35);truss([-14,13.2,64.5],[14,13.2,64.5],3.4,2.35);truss([14,13.2,64.5],[62,13.2,64.5],3.4,2.35);
 // V17: an open-sided weather canopy turns the actual freight conveyor
 // into a continuous industrial building section. It uses the six existing
 // trestle heads (same x,z load path), not new columns on public routes.
 // The original rear gallery remains outside the canopy supports;
 // the moving crate, lift, wheel, bearing and motor are not modified.
 {
  const group=new T.Group();group.name='V17 S4 supported conveyor weather hall';g.add(group);
  const records=new Map(),unit=new T.BoxGeometry(1,1,1);
  const add=(mat,p,sc,q=new T.Quaternion())=>{
   let rec=records.get(mat);if(!rec){rec=[];records.set(mat,rec);}
   rec.push(new T.Matrix4().compose(new T.Vector3(...p),q,new T.Vector3(...sc)));
  };
  const bar=(mat,A,B,w,d=w)=>{let a=new T.Vector3(...A),b=new T.Vector3(...B),u=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),u.clone().normalize());add(mat,a.add(b).multiplyScalar(.5).toArray(),[w,u.length(),d],q);};
  const xx=[-59,-38,-17,17,38,59].flatMap(x=>[x-2.4,x+2.4]),z0=62.20,z1=66.80,zMid=64.50,
    eave=B?16.72:16.98,peak=eave+(B?.92:.73),lower=eave-1.64;
  // Original trestle leg centre is exactly x±2.4,z±2.30; base plates
  // seat on its original y13.2 head. No new vertical member beneath this.
  for(const x of xx){
   for(const z of [z0,z1]){
    add(sill,[x,13.255,z],[.46,.11,.46]);
    add(col,[x,(13.31+eave)*.5,z],[.23,eave-13.31,.23]);
    add(baseSteel,[x,(13.34+eave)*.5,z-.12],[.36,eave-13.34,.065]);
   }
   bar(col,[x,lower,z0],[x,lower,z1],.21,.28);
   bar(col,[x,eave,z0],[x,peak,zMid],.22,.27);
   bar(col,[x,peak,zMid],[x,eave,z1],.22,.27);
   bar(baseSteel,[x,lower,z0],[x,peak,zMid],.14,.20);
   bar(baseSteel,[x,peak,zMid],[x,lower,z1],.14,.20);
  }
  // Longitudinal open web eave trusses resolve the 16–29m spans. The
  // cross-ties are above max real freight at 14.35, below roof.
  for(const z of [z0,z1]){
   for(let i=1;i<xx.length;i++){
    const L=xx[i-1],R=xx[i],n=Math.max(2,Math.ceil((R-L)/3.8));
    bar(col,[L,eave,z],[R,eave,z],.24,.30);
    bar(baseSteel,[L,lower,z],[R,lower,z],.20,.27);
    for(let j=0;j<n;j++){
     const a=L+(R-L)*j/n,b=L+(R-L)*(j+1)/n;
     bar(col,[a,j%2?eave:lower,z],[b,j%2?lower:eave,z],.12,.16);
    }
   }
   // A closed rain fascia and actual collecting gutter, above the open
   // viewing bay. The underside still reveals actual freight rollers.
   add(sheet,[0,eave-.28,z+(z<zMid?-.08:.08)],[123.3,.46,.10]);
   const Z=z+(z<zMid?-.25:.25);for(const sg of [-1,1])bar(rust,[0,eave-.20,Z],[sg*61.65,eave-.43,Z],.14,.20);
  }
  const zRun=2.54,roofA=Math.atan2(peak-eave,zRun),len=Math.hypot(peak-eave,zRun);
  for(const sg of [-1,1]){
   const q=new T.Quaternion().setFromEuler(new T.Euler(sg*roofA,0,0));
   add(sheet,[0,(eave+peak)*.5,zMid+sg*zRun*.5],[123.3,.13,len],q);
   for(let x=-61.1;x<61.2;x+=2.10)bar(col,[x,eave+.06,zMid+sg*zRun],[x,peak+.06,zMid],.038,.04);
   for(let t of [.25,.75])bar(col,[-61.55,eave+(peak-eave)*t,zMid+sg*zRun*(1-t)],[61.55,eave+(peak-eave)*t,zMid+sg*zRun*(1-t)],.12,.14);
  }
  bar(col,[-61.7,peak+.055,zMid],[61.7,peak+.055,zMid],.15,.16);
  // Gutters drain outward along the original outer trestle support and
  // do not cross the freight line, moving lift, stair or maintenance lane.
  for(const x of [-61.4,61.4])for(const Z of [z0,z1]){
   const z=Z+(Z<zMid?-.25:.25),ground=surface(x,z,false,true)?.y??.03,outlet=Math.max(.24,ground+.18);
   bar(rust,[x,eave-.43,z],[x,outlet,z],.095,.095);
   // Real outlet elbow drains away from the ground post and existing
   // high gallery/stair, into the original open ground inboard of its head.
   bar(rust,[x,outlet,z],[x-Math.sign(x)*.25,outlet-.09,z],.10,.10);
  }
  for(let [mat,matrices] of records){const o=new T.InstancedMesh(unit,mat,matrices.length);o.name='V17 S4 structural canopy '+mat.name;o.castShadow=o.receiveShadow=true;matrices.forEach((m,i)=>o.setMatrixAt(i,m));o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();group.add(o);}
  group.userData.structure={function:'protect original rollers and freight from coastal rain; fully open actual working sides',trestles:[-59,-38,-17,17,38,59],span:[-61.65,61.65],z:[z0,z1],eave,peak,lower,existingSupportY:13.2,nonScoring:true};
 }
 // Actual steel conveyor deck spanning the engineered trestles. Do not
 // invoke quay deckAt here: it would drop dozens of fictitious 13m piles
 // through the rear sheds. Existing truss rails and bents carry the deck.
 for(let [X,W] of [[-37.5,49],[.55,27.1],[38.1,48]])box(X,13.06,64.5,W,.28,3.2,railSteel);
 for(let Z of [63.0,66.0])beam([-62,12.88,Z],[62.1,12.88,Z],.35,baseSteel,.51);

 // Dark conveyor continuous belt + guarded catwalk rails supported by
 // genuine side trusses. Rollers visible underneath; no wire-only girder.
 box(.5,13.52,64.5,122.0,.18,1.44,cast);
 // Continuous load-bearing rubber belt above the supporting rollers;
 // small crates do not float across 1.65m roller gaps.
 box(.5,13.769,64.5,122.0,.014,1.39,m.rubber);
 for(let x=-60;x<=61;x+=1.65)pipe([x,13.69,63.87],[x,13.69,65.13],.082,railSteel);
 for(let X of [-11.5,11.5]){retaining(X,64.65,2.2,2.2,.23);box(X,6.61,64.65,.44,12.78,.42,col);beam([X-1.0,4.7,64.65],[X,12.89,64.65],.18,railSteel);}
 // Central conveyor drop chute connects its belt to a rear enclosed
 // transfer bay; bottom terminates at a receiving hopper.
 let CX=wx+2.6;
 box(CX,11.67,63.65,1.22,2.1,1.65,rust);box(CX,10.50,62.95,1.66,.40,1.95,col);
 box(CX,9.57,61.92,1.5,1.45,1.3,sidewall);
 for(let sg of [-1,1])beam([CX+sg*.75,8.82,61.95],[CX+sg*.75,7.7,61.95],.17,col);
 // Industrial (non-game) material/drive chain: the large flywheel's actual
 // rear shaft passes above the 8m worker platform, through its service bay,
 // and drives the transverse roller line via a guarded step-up transmission.
 // Do not connect this landscape plant to the separate rule gear at z19.4.
 machineAxle([wx,cy0,53.0],[wx,cy0,65.80],.24,railSteel);
 for(let sg of [-1,1]){
  // Longitudinal hanger girder is anchored to existing 16.15m drive
  // frame at z54.35 and to the rear wall above its 13.64m opening.
  const X=wx+sg*.61;beam([X,14.05,54.35],[X,14.05,63.22],.22,baseSteel,.35);
  beam([X,14.05,54.35],[X,16.15,54.35],.17,baseSteel);
  box(X,14.05,62.57,.54,.45,.38,cast);
 }
 for(let Z of [56.85,60.25,63.05]){
  machineAxle([wx,cy0,Z-.23],[wx,cy0,Z+.23],.39,cast,bearingRing(.39,.25));
  // Suspended split bearings hang from actual crossbeam/roof framing;
  // leave full 8m gallery head clearance, no added feet in pedestrian lane.
  box(wx,11.22,Z,.79,.28,.68,baseSteel);
  for(let sg of [-1,1]){
   beam([wx+sg*.61,12.37,Z],[wx+sg*.37,10.67,Z],.16,baseSteel);
   beam([wx+sg*.61,12.37,Z],[wx+sg*.61,14.05,Z],.14,baseSteel);
  }
  beam([wx-.82,12.40,Z],[wx+.82,12.40,Z],.24,baseSteel,.46);
 }
 const drivZ=65.86,driveTop=13.69,driveRadius=2*(driveTop-cy0)*16/(2*Math.PI*(52-16)),ratio=20;
 // Existing shaft ends at the lower sprocket. A coaxial drive motor
 // couples to the same axis; the rear steel cradle carries the motor from
 // the adjacent conveyor girder and the existing guarded transmission frame.
 const motorCase=moving(g,new T.CylinderGeometry(.53,.53,.74,48),baseSteel,'factory coaxial motor housing',[wx,cy0,67.07],axisZ);
 for(let j=0;j<8;j++){let a=2*Math.PI*j/8;box(wx+.50*Math.cos(a),cy0+.50*Math.sin(a),67.07,.09,.10,.69,cast,0,0,a);}
 for(let sg of [-1,1]){
   beam([wx+sg*.45,cy0-.25,67.20],[wx+sg*.78,cy0-.45,67.20],.20,railSteel,.22);
   beam([wx+sg*.78,cy0-.45,67.20],[wx+sg*.78,cy0-.58,66.27],.22,railSteel,.24);
   beam([wx+sg*.78,cy0-.58,66.27],[wx+sg*.62,12.88,66],.15,baseSteel,.19);
 }
 const sprockets=[];
 for(let y of [cy0,driveTop]){
  const q=new T.Group();q.name='factory shaft sprocket';q.position.set(wx,y,66.45);g.add(q);sprockets.push(q);
  moving(q,new T.CylinderGeometry(.45,.45,.20,40),cast,'machined sprocket drum',[0,0,0],axisZ);
  moving(q,new T.CylinderGeometry(.48,.48,.07,40),railSteel,'sprocket flange',[0,0,.09],axisZ);
  movingBatch(q,new T.BoxGeometry(.12,.11,.10),oxide,'sprocket lugs',Array.from({length:16},(_,j)=>{const a=j*Math.PI/8;return[[.455*Math.cos(a),.455*Math.sin(a),.10],rotZ(a)];}));
 }
 // Actual closed-loop chain: two straight runs and semicircular ends.
 // Pitch is normalized to a whole number of links, spatial path fixed.
 const span=driveTop-cy0,run=2*span+2*Math.PI*driveRadius,linkN=52;
 const chain=new T.InstancedMesh(new T.BoxGeometry(.102,.122,.092),cast,linkN);chain.name='factory continuous transmission links';chain.castShadow=true;chain.receiveShadow=true;g.add(chain);
 function chainPose(u){u=((u%run)+run)%run;const r=driveRadius;if(u<span)return [wx+r,cy0+u,0];u-=span;if(u<Math.PI*r){let a=u/r;return[wx+r*Math.cos(a),driveTop+r*Math.sin(a),a];}u-=Math.PI*r;if(u<span)return[wx-r,driveTop-u,Math.PI];u-=span;let a=Math.PI+u/r;return[wx+r*Math.cos(a),cy0+r*Math.sin(a),a];}
 const transmissionMatrix=new T.Matrix4(),transmissionQuat=new T.Quaternion(),transmissionScale=new T.Vector3(1,1,1);
 function drivePose(a){
  driveWheel.rotation.z=a;sprockets.forEach(q=>q.rotation.z=a);
  for(let i=0;i<linkN;i++){let q=chainPose(i*run/linkN+a*driveRadius);transmissionQuat.setFromAxisAngle(new T.Vector3(0,0,1),q[2]);transmissionMatrix.compose(new T.Vector3(q[0],q[1],66.55),transmissionQuat,transmissionScale);chain.setMatrixAt(i,transmissionMatrix);}
  chain.instanceMatrix.needsUpdate=true;chain.computeBoundingSphere();
 }
 // Fixed peripheral guards remain outside the chain envelope.
 for(let sg of [-1,1])box(wx+sg*.62,(cy0+driveTop)/2,66.25,.13,driveTop-cy0+1.10,.28,baseSteel);
 for(let Y of [cy0-.57,driveTop+.57])box(wx,Y,66.25,1.36,.13,.31,baseSteel);
 for(let Y of [cy0+.25,cy0+1.05,cy0+1.85,cy0+2.65])box(wx,Y,66.71,1.18,.075,.11,col);
 // Enclosed speed multiplier: housing between the upper sprocket and
 // the real belt roller, no unsupported claim about hidden tooth geometry.
 moving(g,new T.BoxGeometry(.63,.58,.97),baseSteel,'factory enclosed speed multiplier',[wx,driveTop,65.70]);
 moving(g,new T.CylinderGeometry(.18,.18,1.07,32),railSteel,'factory lower shaft coupling',[wx,cy0,66.27],axisZ);
 const driveRoller=new T.Group();driveRoller.name='factory live output roller';driveRoller.position.set(wx,driveTop,64.50);g.add(driveRoller);
 moving(driveRoller,new T.CylinderGeometry(.082,.082,1.27,24),railSteel,'actual powered belt roller',[0,0,0],axisZ);
 // Narrow surface bands are integral roller grooves and rotate with it.
 for(let Z of [-.44,0,.44])moving(driveRoller,new T.BoxGeometry(.035,.014,.12),cast,'roller machined groove',[0,.079,Z]);
 // Bulk-feed drop leg terminates in a real receiving bin on the rear floor.
 // This handling corner is not the public through-route.
 box(CX,5.17,61.92,1.03,7.34,.98,rust);
 box(CX,1.19,61.92,1.62,1.40,1.58,sidewall);
 box(CX,.45,61.92,1.84,.24,1.79,cast);
 for(let sg of [-1,1]){box(CX+sg*.78,1.19,61.92,.13,1.65,1.73,col);box(CX+sg*.72,.69,61.92,.24,.74,1.43,baseSteel);}
 box(CX,.92,61.07,.90,.55,.14,cast);
 // Small sealed-crate lift/roller transfer at east end; the exterior
 // footway x63.5 remains guarded and separate. Local metres, no teleport:
 // platform rises vertically, then crate traverses the actual top rollers.
 const liftX=62.66,liftZ=64.5,liftLow=.12,liftHigh=13.776;
 box(liftX,-.20,liftZ,1.10,.13,1.65,concrete);
 for(let dx of [-.42,.42])for(let dz of [-.84,.84]){
  const X=liftX+dx,Z=liftZ+dz;box(X,7.46,Z,.105,14.92,.115,baseSteel);
  box(X,.12,Z,.28,.24,.28,concrete);
 }
 for(let Z of [liftZ-.84,liftZ+.84]){
  beam([liftX-.42,14.75,Z],[liftX+.42,14.75,Z],.14,baseSteel,.22);
  for(let y=2.3;y<14.7;y+=2.6){
   beam([liftX-.42,y,Z],[liftX+.42,y+1.8,Z],.075,railSteel);
   beam([liftX-.42,y,Z],[liftX+.42,y,Z],.085,col);
  }
 }
 beam([liftX,14.81,liftZ-.84],[liftX,14.81,liftZ+.84],.18,baseSteel,.26);
 pipe([liftX,14.57,liftZ-.38],[liftX,14.57,liftZ+.38],.15,cast);
 // Transfer rollers sit just clear of the platform's vertical swept width.
 for(let X of [61.78,62.07,62.25])pipe([X,13.69,63.87],[X,13.69,65.13],.082,railSteel);
 box(61.91,13.26,64.5,.74,.30,1.28,baseSteel);
 box(61.92,13.769,64.5,.78,.014,1.24,m.rubber);
 const liftPlatform=new T.Group(),load=new T.Group(),hoist=new T.Group();
 liftPlatform.name='factory.east freight lift platform';load.name='factory.east freight moving wood crate';hoist.name='factory.freight lift hoisting cable';g.add(liftPlatform,load,hoist);
 const part=(parent,geo,mat,pos,sc)=>{let o=new T.Mesh(geo,mat);o.position.set(...pos);o.scale.set(...sc);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 part(liftPlatform,bx,railSteel,[0,-.055,0],[.60,.11,1.28]);
 for(let Z of [-.46,.46])part(liftPlatform,bx,baseSteel,[0,-.155,Z],[.62,.15,.11]);
 // Closed plank crate with real construction seams and cap nails.
 // Actual sized board geometries preserve metre-scale UVs, unlike scaled
 // unit cubes; one sealed load and the measured original envelope.
 const crateBoard=(mat,pos,dim)=>part(load,new T.BoxGeometry(...dim),mat,pos,[1,1,1]);
 const tim=hex=>window.EP07PBR?.make('wood',hex)||m.lightwood.clone();
 const plankMats=[0x847664,0x8f806a,0x786b59,0x897c66,0x82745f,0x7d6f5a].map((c,i)=>{const q=tim(c);q.name='S4 weathered sealed crate timber '+i;return q;});
 const batten=tim(0x6e6250);batten.name='S4 worn actual cargo cross-brace wood';
 crateBoard(batten,[0,.285,0],[.496,.546,.776]);
 for(let side of [-1,1]){
  for(let i=0;i<5;i++)crateBoard(plankMats[i],[side*.254,.285,-.40+.08+i*.16],[.012,.57,.157]);
  for(let i=0;i<4;i++)crateBoard(plankMats[(i+2)%6],[-.26+.065+i*.13,.285,side*.394],[.127,.57,.012]);
  for(let i=0;i<4;i++)crateBoard(plankMats[(i+1)%6],[-.26+.065+i*.13,side<0?.006:.564,0],[.127,.012,.80]);
 }
 for(let X of [-.20,.20])for(let Z of [-.402,.402])crateBoard(batten,[X,.285,Z],[.09,.57,.055]);
 for(let Y of [.085,.49])for(let Z of [-.402,.402])crateBoard(batten,[0,Y,Z],[.54,.09,.058]);
 for(let X of [-.20,.20])for(let Y of [.085,.49])for(let side of [-1,1]){
   const n=part(load,new T.CylinderGeometry(.008,.008,.002,8),railSteel,[X,Y,side*.429],[1,1,1]);n.rotation.x=Math.PI*.5;
 }
 const cables=[-.58,.58].map(d=>part(hoist,cyGeo,cast,[liftX,7.3,liftZ+d],[.014,1,.014]));
 // Real finite-duration action controlled by a director slider/run command,
 // independent of puzzle clock and state; no repeated teleport loop.
 const setProgress=v=>{const p=cl(Number(v)||0,0,1),a=cl(p/.62,0,1),b=cl((p-.68)/.32,0,1),liftY=mix(liftLow,liftHigh,a*a*(3-2*a));
   const xx=mix(liftX,50.0,b*b*(3-2*b));
   const rollerAngle=(liftX-xx)/.082,shaftAngle=rollerAngle/ratio;
   drivePose(shaftAngle);driveRoller.rotation.z=rollerAngle;
   runM.emissiveIntensity=p>0&&p<1?.85:.015;stopM.emissiveIntensity=p>0&&p<1?.015:.45;
   liftPlatform.position.set(liftX,liftY,liftZ);load.position.set(xx,liftY+.002,liftZ);
   for(let cable of cables){cable.position.y=(14.50+liftY)/2;cable.scale.y=Math.max(.06,14.50-liftY);}
   return {p,lift:[liftX,liftY,liftZ],load:[xx,liftY+.002,liftZ],phase:p<.62?'lift':p<.68?'transfer-stop':'conveyor'};
 };factoryFlow={duration:42,setProgress,platform:liftPlatform,load,driveWheel,driveRoller,chain,sprockets,ratio};setProgress(0);
 anchors.factoryFlowV10={wheelAxis:[wx,cy0,49],driveRoller:[wx,driveTop,64.5],hopper:[CX,.32,61.92],lift:{low:[liftX,liftLow,liftZ],high:[liftX,liftHigh,liftZ]},rollerExit:[50,liftHigh,liftZ],ruleGearSeparate:true};
 // V45: real inspection stop. The old pivot was below the crate's
 // top: rotating it down did not establish clearance to the belt.
 // Lift the same full stop bar vertically on two outside guides.
 const stopX=49.73,stopZ=64.5,stopBase=13.776;
 const inspectionStop=new T.Group();inspectionStop.name='factory.actual_receive_inspection_stop';g.add(inspectionStop);
 const stopPart=(name,geo,mat,pos,sc)=>{const o=part(inspectionStop,geo,mat,pos,sc);o.name=name;return o;};
 const guides=[];
 for(const z of [stopZ-.94,stopZ+.94]){
  stopPart('inspection stop bolted deck pad',bx,baseSteel,[stopX-.19,13.235,z],[.34,.070,.29]);
  stopPart('inspection gate vertical guide column',bx,col,[stopX-.19,14.035,z],[.15,1.53,.16]);
  const axle=stopPart('inspection gate vertical polished slide',machineCylinder,railSteel,[stopX-.265,14.203,z],[.030,.96,.030]);guides.push(axle);
  for(let dx of [-.11,.11])for(let dz of [-.095,.095])stopPart('inspection stop deck flange bolt',machineBolt,railSteel,[stopX-.19+dx,13.29,z+dz],[.027,.028,.027]);
 }
 stopPart('inspection gate overhead guide tie',bx,baseSteel,[stopX-.19,14.88,stopZ],[.18,.16,2.02]);
 const gateScrews=[];
 for(const Z of [stopZ-.94,stopZ+.94]){
  const motor=stopPart('inspection gate enclosed screw drive motor',machineCylinder,baseSteel,[stopX-.19,15.055,Z],[.09,.22,.09]);
  const lead=new T.Group();lead.name='inspection gate actual vertical lead screw';lead.position.set(stopX-.19,14.34,Z);inspectionStop.add(lead);gateScrews.push(lead);
  const sh=part(lead,new T.CylinderGeometry(.021,.021,.91,16),railSteel,[0,0,0],[1,1,1]);sh.name='inspection lead screw shaft';
  const points=Array.from({length:157},(_,j)=>{let a=j/156*Math.PI*2*13;return new T.Vector3(Math.cos(a)*.022,-.445+.89*j/156,Math.sin(a)*.022)});
  const helix=part(lead,new T.TubeGeometry(new T.CatmullRomCurve3(points),156,.0035,5,false),railSteel,[0,0,0],[1,1,1]);helix.name='inspection actual lead screw thread';const second=helix.clone();second.rotation.y=Math.PI;second.name='inspection second start of actual two-start lead screw';lead.add(second);
 }

 const gate=new T.Group();gate.name='factory.receive_stop_bar';gate.position.set(stopX-.19,stopBase+.15,stopZ);inspectionStop.add(gate);
 const stopBar=part(gate,bx,baseSteel,[.09,0,0],[.12,.16,1.88]);stopBar.name='inspection gate structure';
 const pads=[];
 for(let z of [-.40,.40]){
  let pad=part(gate,bx,m.rubber,[.162,0,z],[.056,.17,.14]);pad.name='inspection stop replaceable rubber contact pad';pads.push(pad);
 }
 for(let z of [-.94,.94]){
  const o=part(gate,bx,railSteel,[0,0,z],[.21,.22,.21]);o.name='inspection moving guide shoe';
 }
 const closedY=gate.position.y,liftStroke=.72;
 // The gate may not move when loaded or when a crate overlaps its plane.
 // Opening needs the crate backed off; closing after it clears the gate
 // is permitted. Do not trust a visual light as evidence of clearance.
 function setReceivePosition(value){
   const p=cl(value,0,1),x=load.position.x,clear=x-.27>=stopX+.035||x+.27<=stopX-.29;
   if(!clear&&Math.abs(gate.position.y-(closedY+p*liftStroke))>.00001)return false;
   gate.position.y=closedY+p*liftStroke;gateScrews.forEach(q=>q.rotation.y=p*liftStroke/.068*Math.PI*2);return true;
 }
 const setReceiveOpen=(open=false)=>setReceivePosition(open?1:0);
 factoryFlow.receiveStop={group:inspectionStop,gate,stopBar,pads,guides,setReceiveOpen,setReceivePosition,contactX:stopX,contactZ:[stopZ-.40,stopZ+.40],closedY,liftStroke,gateScrews,scope:'inspection stop and guarded release; no downstream unloading claim'};



 anchors.factoryV8={wheel:[wx,cy0,wz-.78],portal:{x:[wx-9.05,wx+9.05],z:hallFront,height:18.28},conveyor:{x:[-61,62],z:64.5,y:13.2},maintenanceOpening:{side:ladderSide,z:[53.61,56.62],y:[7.82,10.23]}};
 // Real rear service links integrate the warehouse sheds, central
 // powerhouse and freight line as a continuous factory rather than three
 // separate exhibition boxes. Only side wings outside the tested portal,
 // catwalk and front service street; existing wheel and bearings untouched.
 for(let sg of [-1,1]){
  const E=wx+sg*HALF,S=sg<0?-44+23.8/2:45-26/2;
  const x0=Math.min(E,S)+.18,x1=Math.max(E,S)-.18,W=x1-x0,cx=(x0+x1)/2,maintenanceSide=sg===ladderSide;
  const depth=maintenanceSide?4.8:8.4,z0=maintenanceSide?57.72:54.10,z1=z0+depth,z=(z0+z1)/2,H=maintenanceSide?5.55:9.35,base=.32;
  // Actual floor and side structure: no sheet facades standing in air.
  retaining(cx,z,W,depth,base);box(cx,base-.045,z,W,.09,depth,sill);
  let portalW=2.5,portalX=cx+(maintenanceSide?.35:-.70),holes=[[portalX-portalW/2,portalX+portalW/2,base,base+3.2]];
  if(!maintenanceSide&&W>6)holes.push([x0+.75,x0+2.0,base+5.0,base+6.2]);
  openWall(x0,x1,base,base+H,z0,.23,worksFinish('wall',maintenanceSide?2:1),holes);
  openWall(x0,x1,base,base+H,z1,.22,sidewall,[[cx-1.4,cx+1.4,base,base+3.15]]);
  for(let X of [x0+.13,x1-.13])box(X,base+H*.5,z,.26,H,depth,sidewall);
  // Lower asymmetric roof tied into actual neighbouring shed wall: slope
  // for drainage, supporting beams and sheet seams, not a giant roof slab.
  let roofRise=maintenanceSide?.62:1.38,run=depth/2+.28,ang=Math.atan2(roofRise,run),L=Math.hypot(run,roofRise);
  for(let d0 of [-1,1]){box(cx,base+H+roofRise*.5,z+d0*run*.5,W+.48,.17,L,sheet,0,d0*ang,0);for(let X=x0+.28;X<x1;X+=1.08)beam([X,base+H+.05,z+d0*run],[X,base+H+roofRise+.05,z],.027,col);}
  beam([x0-.24,base+H+roofRise+.08,z],[x1+.24,base+H+roofRise+.08,z],.15,col);
  for(let X of [x0+.28,x1-.28]){box(X,base+H*.5,z0-.08,.26,H,.32,col);box(X,base+.16,z0-.14,.56,.32,.65,sill);}
  for(let X=x0+.54;X<x1-.2;X+=1.08){if(holes.some(h=>X>h[0]-.08&&X<h[1]+.08))continue;box(X,base+H*.5,z0-.135,.032,H,.039,col);}
  for(let X of [portalX-portalW/2-.08,portalX+portalW/2+.08])box(X,base+1.60,z0-.07,.16,3.20,.20,col);
  box(portalX,base+3.25,z0-.07,portalW+.30,.19,.28,col);
  if(!maintenanceSide){
   // Exhaust duct and drain terminate through real roof/wall connections.
   let XX=sg<0?x0+1.0:x1-1.0,ZZ=z1-.82,HH=base+H+roofRise+2.6;
   pipe([XX,base+.18,ZZ],[XX,HH,ZZ],.28,rust);pipe([XX-.37*(sg<0?-1:1),HH,ZZ],[XX,HH,ZZ],.28,col);
   for(let y of [base+1.4,base+4.5,base+H-.45])beam([XX,y,ZZ],[XX,y,z1],.085,col);
   // Small grated louvers and structural duct hood are actually attached.
   box(cx,base+H-.84,z0-.13,Math.min(3.0,W*.4),.90,.17,col);
   for(let y=base+H-1.22;y<base+H-.42;y+=.18)box(cx,y,z0-.24,Math.min(2.9,W*.4),.043,.08,rust);
  }
 }
 // Only the connected cooling-return receiver belongs in this open yard.
 // The former seven disconnected drums looked like faceted props. Face A's
 // enclosed equipment is not a second invented exterior fluid process.
 for(let x of [-60,60])crane(x,43.5,17,14,.12,x<0?1:-1);
 if(B){
   const X=53,Z=68,r=2.4,base=.25;
   // Painted welded receiver: the visible coating is dielectric. Wear
   // follows the actual cylindrical panel seams, base, and gravity runoff.
   const coat=M('S4 receiver marine neutral utility coat',0x9ca99e,null,.62,.025);
   const weld=M('S4 receiver painted weld steel',0x596b69,null,.59,.10);
   const flange=M('S4 receiver flange steel',0x657476,null,.43,.52);
   const concreteTank=portFinish('footing',0x858882,'S4 receiver concrete support');
   coat.userData={...coat.userData,ep07PBR:'receiverCoatingV17',physicalTile:true};
   if(window.EP07FastDetailV42){coat.userData.ep07FastMarineMetal='counter';EP07FastDetailV42.register(coat,'receiverPaint');}
   coat.onBeforeCompile=sh=>{
    const capture=window.EP07V41CoastalMaterial?.metalMap(T);if(capture)sh.uniforms.v42TankPaint={value:capture};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n varying vec3 vTankPos;').replace('#include <begin_vertex>','#include <begin_vertex>\n vTankPos=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vTankPos;
      ${window.EP07V41CoastalMaterial?.metalMap?'uniform sampler2D v42TankPaint;':''}
      float tkHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      float tkNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        float x0=mix(tkHash(i),tkHash(i+vec3(1.,0.,0.)),f.x),x1=mix(tkHash(i+vec3(0.,1.,0.)),tkHash(i+vec3(1.,1.,0.)),f.x);
        float x2=mix(tkHash(i+vec3(0.,0.,1.)),tkHash(i+vec3(1.,0.,1.)),f.x),x3=mix(tkHash(i+vec3(0.,1.,1.)),tkHash(i+vec3(1.,1.,1.)),f.x);
        return mix(mix(x0,x1,f.y),mix(x2,x3,f.y),f.z);
      }`).replace('#include <map_fragment>',`
      #include <map_fragment>
      float tkY=vTankPos.y, tkPx=max(length(dFdx(vTankPos)),length(dFdy(vTankPos)));
      float tkFine=1.-smoothstep(.004,.025,tkPx),tkMid=1.-smoothstep(.035,.20,tkPx);
      float tkLong=tkNoise(vTankPos*vec3(3.8,.57,3.8)+vec3(7.,13.,2.));
      float tkPat=tkNoise(vTankPos*2.1+3.);
      float tkGrain=mix(.5,tkNoise(vTankPos*46.+8.),tkFine);
      float tkPeel=mix(.5,tkNoise(vTankPos*13.5+19.),tkMid);
      float tkBase=(1.-smoothstep(.35,1.05,tkY))*(.30+.70*tkLong);
      float tkSeam=min(min(abs(tkY-1.4),abs(tkY-2.63)),abs(tkY-3.87));
      float tkWeld=1.-smoothstep(.018,.095,tkSeam);
      float tkRun=max(max(step(tkY,1.4)*exp(-max(0.,1.4-tkY)*3.1),step(tkY,2.63)*exp(-max(0.,2.63-tkY)*3.1)),step(tkY,3.87)*exp(-max(0.,3.87-tkY)*3.1));
      float tkRust=tkRun*smoothstep(.47,.82,tkLong)*(.72+.28*tkMid);
      float tkWear=smoothstep(.58,.84,tkPeel)*(tkBase*.52+tkWeld*.38)*tkMid;
      // The elevated tank paint is dry faded sage, while the base and
      // runoff areas remain salt-dark; keep seams subtle, not a black cage.
      float tkSun=smoothstep(.45,3.9,tkY)*(1.-.45*tkLong);
      float tkSheet= tkY<1.4?.94:tkY<2.63?1.07:tkY<3.87?.98:1.10;
      vec3 tkCol=diffuseColor.rgb*tkSheet*(.90+.39*(tkPat-.5)+.32*(tkLong-.5)-.42*tkBase+.13*(tkGrain-.5)+.14*tkSun);
      tkCol=mix(tkCol,vec3(.18,.095,.059),min(.39,tkRust*.73));
      tkCol=mix(tkCol,vec3(.21,.23,.22),min(.30,tkWear*.85));
      float salt=(1.-smoothstep(.64,1.30,tkY))*smoothstep(.38,.72,tkPat)*(.55+.45*tkLong);
      tkCol=mix(tkCol,vec3(.38,.39,.34),salt*.35);
      ${window.EP07V41CoastalMaterial?.metalMap?`
      // Actual industrial painted plate at the source's 2.5m scale, around
      // exact tiled circumference. Preserve physical utility coating hue.
      vec2 tk42UV=vec2((atan(vTankPos.z,vTankPos.x)/6.2831853+.5)*6.,tkY/2.5);
      vec4 tk42Photo=texture2D(v42TankPaint,tk42UV);
      float tk42L=dot(tk42Photo.rgb,vec3(.2126,.7152,.0722));
      float tk42Scale=clamp(pow(max(.008,tk42L)/.072,.68),.40,1.66);
      tkCol*=mix(1.,tk42Scale,.79);
      `:''}
      diffuseColor.rgb=tkCol;
      float tkHeight=.00042*(tkGrain-.5)+.00081*(tkPeel-.5)-.0009*tkWear;
      ${window.EP07V41CoastalMaterial?.metalMap?'tkHeight+=.011*(tk42L-.072)*tkMid;':''}
      `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(.57+.27*(tkPat-.5)+.20*tkRust+.20*tkBase-.28*tkWear,.32,.91);
      ${window.EP07V41CoastalMaterial?.metalMap?'roughnessFactor=mix(roughnessFactor,clamp(.27+.55*tk42Photo.a+.17*tkBase,.32,.94),.57);':''}`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor=mix(.025,.62,tkWear);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 tkV=-vViewPosition,tkA=cross(dFdy(tkV),normal),tkB=cross(normal,dFdx(tkV));
      float tkD=dot(dFdx(tkV),tkA);
      normal=normalize(max(abs(tkD),1.e-8)*normal-sign(tkD)*(dFdx(tkHeight)*tkA+dFdy(tkHeight)*tkB));`);
   };coat.customProgramCacheKey=()=> 'receiverV42r2-smooth-captured-paint';
   const group=new T.Group();group.name='factory.cooling_return_receiver_B';group.position.set(X,0,Z);g.add(group);
   function actual(geo,mat,name,pos,axis=null){const o=new T.Mesh(geo,mat);o.name=name;o.position.set(...pos);if(axis)o.quaternion.copy(axis);o.castShadow=true;o.receiveShadow=true;group.add(o);return o;}
   function ring(rad,height,Y,mat,name){return actual(new T.CylinderGeometry(rad,rad,height,96,1,false),mat,name,[0,Y,0]);}
   // Cylindrical foundation meets ground below the old foot plane; the full
   // closed steel shell sits on a continuous annular support, not four pegs.
   ring(2.39,.34,.13,concreteTank,'receiver full concrete foundation');
   ring(2.37,.105,.3525,flange,'receiver base annular weld');
   // Monotone C1 head curve through original measured dome coordinates.
   // Same physical 4.80m diameter, base, ports, height and clearance.
   const cap=[[0,5.34],[.34,5.34],[.64,5.31],[1.63,5.20],[2.10,5.04],[2.33,4.94],[2.39,4.86],[r,4.75]],slope=cap.slice(1).map((v,i)=>(v[1]-cap[i][1])/(v[0]-cap[i][0])),tangent=cap.map((v,i)=>i===0?0:i===cap.length-1?slope.at(-1):(slope[i-1]*slope[i]<=0?0:2/(1/slope[i-1]+1/slope[i])));
   function headAt(x){let i=0;while(i<cap.length-2&&x>cap[i+1][0])i++;const [a,ya]=cap[i],[b,yb]=cap[i+1],h=b-a,t=cl((x-a)/h,0,1),q=t*t,t3=q*t;return (2*t3-3*q+1)*ya+(t3-2*q+t)*h*tangent[i]+(-2*t3+3*q)*yb+(t3-q)*h*tangent[i+1];}
   const prof=[[0,.30],[2.28,.30],[2.37,.34],[r,.42],[r,4.75]].map(([a,b])=>new T.Vector2(a,b));
   for(let i=cap.length-2;i>=0;i--){const lo=cap[i][0],hi=cap[i+1][0],N=Math.max(4,Math.ceil((hi-lo)/.045));for(let j=1;j<=N;j++){let rad=mix(hi,lo,j/N);prof.push(new T.Vector2(rad,headAt(rad)));}}
   actual(new T.LatheGeometry(prof,96),coat,'receiver rounded welded steel shell',[0,0,0]);
   // Low relief welds use the same curved axis, not a square metal cage.
   for(let yy of [1.40,2.63,3.87]){let o=actual(new T.TorusGeometry(r+.003,.022,8,96),weld,'receiver circumferential weld',[0,yy,0]);o.rotation.x=Math.PI/2;}
   // Existing return line ends at y=5.34 and overlaps this actual inlet.
   ring(.31,.09,5.295,flange,'receiver connected top inlet flange');
   ring(.37,.045,5.355,weld,'receiver connected top inlet gasket');
   // Closed inspection manway and atmospheric vent (no climb/entry claim).
   const hx=.93,hz=.14,hy=headAt(Math.hypot(hx,hz));
   actual(new T.CylinderGeometry(.255,.255,.15,64),weld,'receiver welded inspection neck',[hx,hy-.025,hz]);
   actual(new T.CylinderGeometry(.36,.36,.08,64),flange,'receiver closed inspection hatch',[hx,hy+.08,hz]);
   actual(new T.CylinderGeometry(.10,.10,.38,24),weld,'receiver atmospheric vent neck',[-.90,5.36,0]);
   actual(new T.CylinderGeometry(.16,.16,.055,24),flange,'receiver vent rain cap',[-.90,5.58,0]);
   for(let a of [0,Math.PI*2/3,Math.PI*4/3])actual(new T.CylinderGeometry(.017,.017,.021,8),weld,'receiver vent rain-cap retaining stud',[-.90+.083*Math.cos(a),5.551,.083*Math.sin(a)]);
   // Maintenance drain projects only to z70.76; rear route z~73 remains clear.
   const axis=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(0,0,1));
   actual(new T.CylinderGeometry(.14,.14,.52,32),flange,'receiver drain nozzle',[0,.69,2.48],axis);
   actual(new T.CylinderGeometry(.21,.21,.07,32),flange,'receiver sealed service drain cap',[0,.69,2.735],axis);
   // Drain is genuinely sealed, not an exposed fake tap. The removable
   // short service cap already ends at z70.77, before the rear route.
   // Two low gussets attach the nozzle flange to its original shell at
   // its base; both remain within the receiver's existing swept envelope.
   for(const dx of [-.105,.105]){
    const gus=actual(new T.BoxGeometry(.052,.18,.19),weld,'receiver nozzle shell reinforcing gusset',[dx,.61,2.41]);
    gus.rotation.x=.12;
   }

   // Each real fastening head lies on an existing closed flange, not floating
   // in the air or adding any new process equipment. Pipe remains sealed.
   for(let i=0;i<8;i++){let a=i*Math.PI/4;
    actual(new T.CylinderGeometry(.020,.020,.032,6),weld,'receiver inlet flange fastener',[.275*Math.cos(a),5.385,.275*Math.sin(a)]);
    actual(new T.CylinderGeometry(.019,.019,.028,6),weld,'receiver hatch flange fastener',[hx+.29*Math.cos(a),hy+.126,hz+.29*Math.sin(a)]);
   }
   for(let i=0;i<6;i++){let a=i*Math.PI/3;
    actual(new T.CylinderGeometry(.018,.018,.026,6),weld,'receiver drain flange fastener',[.166*Math.cos(a),.69+.166*Math.sin(a),2.778],axis);
   }
   anchors.factoryReceiverV15={center:[X,base,Z],radius:r,top:5.34,inlet:[X,5.34,Z],inspection:[X,.30,71.65],drain:[X,.69,Z+2.77],nonScoring:true};
 }
 if(B){
  // B's open machine room keeps the real lubricant/cooling return pipe
  // visibly connected to an existing east-side service tank. A has its
  // shorter conduit hidden within the enclosed shed, not a mirror flip.
  const pX=wx+12.8,pY=11.64,pZ=61.5,endX=53;
  pipe([pX,pY,pZ],[endX,pY,pZ],.20,rust);
  pipe([endX,pY,pZ],[endX,pY,68],.20,rust);
  pipe([endX,pY,68],[endX,5.49,68],.20,rust);
  for(let X of [pX,35.6,40.4,53]){let Z=pZ;pipe([X,pY,Z-.06],[X,pY,Z+.06],.28,col);}
  // Cantilever brackets physically tie the line into existing front
  // trestle columns and the overhead conveyor girder.
  for(let X of [35.6,40.4]){beam([X,pY-.30,62.2],[X,pY-.30,pZ],.16,col,.24);beam([X,pY-1.18,62.2],[X,pY-.30,pZ],.12,baseSteel);}
  for(let Z of [64.1,65.8]){beam([endX,12.88,Z],[endX,pY+.22,Z],.12,baseSteel);box(endX,pY-.25,Z,.54,.12,.38,col);}
  pipe([endX,5.49,68],[endX,5.34,68],.31,col);
 }

 // Real maintenance ladder route off the interface, platform clear and visually readable.
 let lx=B?-16:18;for(let sgn of [-1,1])pipe([lx+sgn*.41,.14,45],[lx+sgn*.41,8.0,45],.055,m.iron);for(let j=0;j<24;j++)pipe([lx-.41,.31+j*.31,45],[lx+.41,.31+j*.31,45],.031,m.steel);
 // Public maintenance stair: a physically supported open steel flight from
 // the front factory street to the existing 8m platform. Player inspection
 // uses real stair tread triangles; the vertical ladder remains a service
 // object, not a promise of unimplemented climbing. The flight at x±16/18
 // is outside the rule core x±8 and leaves headroom over the lateral street.
 const launchZ=29.35,launchY=.12,upperY=8.0,treads=48,tread=.31,stepRise=(upperY-launchY)/treads,finishZ=launchZ+treads*tread;
 // Start threshold from the existing front pavement; top meets the old
 // service platform at z44.15 with a real 8cm overlap of the final tread.
 for(let j=0;j<treads;j++){
   let z=launchZ+(j+.5)*tread,y=launchY+(j+1)*stepRise;
   box(lx,y-.055,z,2.14,.11,tread+.012,railSteel);
   // Tread nosing bar is part of the steel nosing; a distinct edge
   // reads at low grazing angle, but stays at the same top y.
   box(lx,y-.028,z-tread*.43,2.16,.054,.055,cast);
 }
 for(let sg of [-1,1]){
   let x=lx+sg*1.035;beam([x,launchY+.024,launchZ],[x,upperY-.19,finishZ],.22,baseSteel,.25);
   for(let j=0;j<=treads;j+=4){let z=launchZ+j*tread,y=launchY+Math.min(j+1,treads)*stepRise;pipe([x,y,z],[x,y+1.025,z],.043,m.iron);}
   pipe([x,launchY+stepRise+1.02,launchZ],[x,upperY+1.02,finishZ],.045,m.iron);
   pipe([x,launchY+stepRise+.52,launchZ],[x,upperY+.52,finishZ],.032,m.iron);
 }
 // Bearing bents support both stringers, outside the walking width.
 // No columns on the public transverse street at z35.5.
 for(let j of [11,28,42]){
   let z=launchZ+j*tread,top=launchY+(j+1)*stepRise-.19;
   for(let sg of [-1,1]){let x=lx+sg*1.22,ground=surface(x,z,false,true)?.y??-.18,low=Math.min(ground-.10,.06);
    box(x,(low+top)*.5,z,.19,top-low,.24,baseSteel);box(x,Math.max(.11,ground+.08),z,.48,.15,.50,concrete);}
   beam([lx-1.25,top-.13,z],[lx+1.25,top-.13,z],.22,railSteel,.34);
 }
 anchors.factoryStairV8={x:lx,start:[lx,launchY,launchZ-.24],end:[lx,upperY,finishZ+.08],treads,rise:stepRise,tread};
 // V10: walkable guarded maintenance gallery, independent of moving freight belt.
 // A real 80-tread outside flight, from the east service street, reaches the
 // existing 13.2m conveyor's rear side. This is not a climb action/teleport.
 const galleryX=66.5,galleryZ=68.7,galleryY=13.2,galleryStart=40.65,galleryN=80,galleryT=.28,landingL=1.12,galleryEnd=galleryStart+galleryN*galleryT+3*landingL,gy=.12,gr=(galleryY-gy)/galleryN;
 const stepZ=j=>galleryStart+j*galleryT+Math.min(3,Math.floor(j/20))*landingL;
 deckAt(64.6,35.5,5.2,3.5,gy,false);
 // Notch the outer service apron around the actual cargo lift pit.
 deckAt(63.5,(35.45+63.48)/2,2.3,63.48-35.45,.12,false);
 deckAt(63.77,64.50,1.18,2.06,.12,false);
 deckAt(63.5,(65.52+67.75)/2,2.3,67.75-65.52,.12,false);
 box(63.10,.08,64.5,.20,.08,1.12,railSteel);
 // Rear service circuit: go *behind* the real tanks (z68, R2.4),
 // across two lateral cross-dock openings, and around the west side.
 // No conveyor supports or freight equipment are made non-collidable.
 const yardZ=crossLane.z,yardY=.30,sideX=63.5;
 deckAt(-sideX,51.6,2.3,32.3,.12,false);
 for(let sg of [-1,1]){
   const X=sideX*sg;walk([X,.12,67.70],[X,yardY,71.40],2.30,false);
   deckAt(X,73.04,2.32,3.30,yardY,false);
 }
 // Use warehouse floor as the actual internal path. Only construct paved
 // exterior gaps, with a short overlap at each true side door threshold.
 const sheds=[rearA,rearB].sort((a,b)=>a[0]-b[0]);
 const a=sheds[0],b=sheds[1],limits=[[-sideX-.05,a[0]-a[2]/2+.05],[a[0]+a[2]/2-.05,b[0]-b[2]/2+.05],[b[0]+b[2]/2-.05,sideX+.05]];
 for(let [x0,x1] of limits){deckAt((x0+x1)*.5,yardZ,x1-x0,3.2,yardY,false);}
 anchors.factoryRearV10={laneZ:yardZ,width:3.2,west:[-sideX,yardY,yardZ],east:[sideX,yardY,yardZ],stores:[rearA,rearB].map(v=>[v[0],v[5]+.04,yardZ])};

 walk([galleryX,gy,35.5],[galleryX,gy,galleryStart+.06],2.6,false);
 for(let j=0;j<galleryN;j++){
   let z=stepZ(j)+galleryT*.5,y=gy+(j+1)*gr;box(galleryX,y-.059,z,2.24,.118,galleryT+.012,railSteel);
   box(galleryX,y-.026,z-galleryT*.43,2.26,.052,.053,cast);
 }
 // Four separate flights with three physical intermediate rest landings.
 for(let flight=0;flight<4;flight++){
   const j0=flight*20,j1=j0+20,z0=stepZ(j0),z1=z0+20*galleryT,y0=gy+j0*gr,y1=gy+j1*gr;
   if(flight<3)box(galleryX,y1-.067,z1+landingL/2,2.24,.134,landingL+.012,railSteel);
   for(let sg of [-1,1]){
    let x=galleryX+sg*1.07;beam([x,y0+.02,z0],[x,y1-.18,z1],.25,baseSteel,.29);
    for(let j=0;j<=20;j+=5){let z=z0+j*galleryT,y=y0+Math.min(j+1,20)*gr;pipe([x,y,z],[x,y+1.03,z],.046,m.iron);}
    for(let h0 of [.53,1.02]){pipe([x,y0+gr+h0,z0],[x,y1+h0,z1],.043,m.iron);
      if(flight<3)pipe([x,y1+h0,z1],[x,y1+h0,z1+landingL],.043,m.iron);}
    if(flight<3)beam([x,y1-.19,z1],[x,y1-.19,z1+landingL],.22,baseSteel,.26);
   }
 }
 for(let j of [10,25,40,55,70]){
  let z=stepZ(j),top=gy+(j+1)*gr-.19;
  for(let sg of [-1,1]){let x=galleryX+sg*1.26,ground=surface(x,z,false,true)?.y??-.2,lo=Math.min(ground-.14,.03);box(x,(lo+top)/2,z,.22,top-lo,.25,baseSteel);box(x,Math.max(.12,ground+.07),z,.65,.19,.68,concrete);}
  beam([galleryX-1.28,top-.13,z],[galleryX+1.28,top-.13,z],.24,railSteel,.36);
 }
 // End landing overlaps gallery, no rail across turn. Rear rail separates
 // worker from open drop; front rail separates worker from loaded rollers.
 deckAt(galleryX,(galleryEnd-.04+galleryZ+1.24)/2,2.42,galleryZ+1.24-galleryEnd+.04,galleryY,false);
 // Cantilever gallery floor plate supported by the real steel girders
 // below, without automatic quay piles penetrating the warehouse roof.
 box(2.7,galleryY-.10,galleryZ,126.9,.20,2.48,railSteel);
 for(let X=-60.4;X<66;X+=2.4)box(X,galleryY+.004,galleryZ,.013,.008,2.48,cast);

 rail(-60.5,galleryZ-1.13,galleryX-1.08,galleryZ-1.13,galleryY,m.iron);
 rail(-60.5,galleryZ+1.13,galleryX+1.08,galleryZ+1.13,galleryY,m.iron);
 rail(-60.5,galleryZ-1.13,-60.5,galleryZ+1.13,galleryY,m.iron);
 // Open stair landing edge only on the outside, to keep the inside turn clear.
 rail(galleryX+1.08,galleryEnd,galleryX+1.08,galleryZ+1.13,galleryY,m.iron);
 // Transfer gallery gravity loads into the existing freight trestle bents,
 // using paired steel cantilever outriggers at their actual outer posts.
 // Avoid putting fresh columns through the warehouse roofs or interior.
 for(let Z of [galleryZ-.90,galleryZ+.90])beam([-60.7,galleryY-.62,Z],[galleryX+1.0,galleryY-.62,Z],.44,baseSteel,.66);
 for(let X of [-59,-38,-17,17,38,59])for(let dx of [-2.4,2.4]){
  let xx=X+dx;beam([xx,galleryY-.54,66.8],[xx,galleryY-.54,galleryZ+1.15],.26,railSteel,.41);
  beam([xx,galleryY-2.6,66.8],[xx,galleryY-.55,galleryZ+.9],.24,baseSteel);
 }
 anchors.factoryGalleryV10={start:[galleryX,gy,galleryStart-.24],landing:[galleryX,galleryY,galleryZ],end:[-58,galleryY,galleryZ],stairTreads:galleryN,restLandings:3};
 if(window.EP07FactoryInspectionV45&&ctx.castFactory){
   factoryFlow=EP07FactoryInspectionV45.attach(T,{island:g,cast:ctx.castFactory,flow:factoryFlow,anchors,drivePose,runM,stopM,materials:{steel:railSteel,paint:col,cast:baseSteel,wood:m.lightwood,rubber:m.rubber},gallery:{x:galleryX,y:galleryY,z:galleryZ}});
 }



 deckAt(lx,45.2,2.4,2.1,8.0,false);for(let side of [-1,1])rail(lx+side*1.1,44.17,lx+side*1.1,46.25,8.0,m.iron); // longitudinal guards belong beside the route, not across it
 // Bridge the maintenance platform to the rear service walk. Actual steel posts
 // run down to the surrounding factory shelf. Keep central ground route open.
 let mx=(lx+wx+(lx>wx?9.1:-9.1))*.5,mz=wz+6.1;let mStart=46.25,mEnd=mz-1.2;deckAt(lx,(mStart+mEnd)*.5,2.4,mEnd-mStart,8.0,false);
 rail(lx-1.1,46.25,lx-1.1,mz-1.20,8.0,m.iron);rail(lx+1.1,46.25,lx+1.1,mz-1.20,8.0,m.iron);
 let near=wx+(lx>wx?9.3:-9.3),edge=wx+(lx>wx?10.4:-10.4),outerX=lx+(lx>wx?1.20:-1.20);deckAt((outerX+edge)*.5,mz,Math.abs(outerX-edge),2.4,8.0,false);
 rail(Math.min(lx,near),mz+1.1,Math.max(lx,near),mz+1.1,8.0,m.iron);
 for(let Z of [47.6,mz]){retaining(lx,Z,1.15,1.15,.2);box(lx,4.04,Z,.25,7.7,.28,baseSteel);beam([lx-.68,6.4,Z],[lx,7.65,Z],.17,railSteel);}

 for(let x of [-57,-31,-17,16,33,56]){lamp(x,29.6,0,5.5);}
 anchors.landmark='巨轮齿轮机械港';anchors.boatSide=B?'west':'east';anchors.clearMechanism=[-8,0,20,8,0,32];anchors.servicePaths.push([[-61,.12,35.5],[61,.12,35.5]],[[0,0,27.5],[lx,0,27.5],anchors.factoryStairV8.start,anchors.factoryStairV8.end,[lx,8,55.1],[near,8,55.1],[wx,8,55.1]]);
}
else if(s===5){
 // V6 station five: inhabited weathered stone terraces cut into the cliff.
 // Reference AGY p09/10: twin broad straight stone flights, carved masonry,
 // low enclosed courts and a single existing mechanism-owned red sign.
 // No duplicate painted clue or new route marker in island dressing.
 // A dedicated neutral grey masonry material is intentionally isolated
 // from PhotoRock's brown terrain image replacement. All maps are generated
 // normalised from the same local grain and are shared across the stone family.
 function stoneMaps(){
  if(cache.s5V7maps)return cache.s5V7maps;
  const N=256,col=new Uint8Array(N*N*4),bump=new Uint8Array(N*N*4),rough=new Uint8Array(N*N*4);
  const per=(u,v,n,m,seed)=>{let x=u*n,z=v*m,i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j;a=a*a*(3-2*a);b=b*b*(3-2*b);let h=(p,q)=>noise2((p%n+n)%n+seed,(q%m+m)%m+seed*3);return mix(mix(h(i,j),h(i+1,j),a),mix(h(i,j+1),h(i+1,j+1),a),b)};
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   let u=i/N,v=j/N,k=(j*N+i)*4,weather=per(u,v,5,7,61),grain=per(u,v,37,39,97),pores=per(u,v,64,65,211),layer=per(u,v,8,32,77);
   let runoff=per(u,v,12,3,167),mineral=per(u,v,9,11,71),pits=smooth(.76,.94,pores),fracture=per(u+.055*(weather-.5),v,17,23,132);
   let seam=(1-smooth(.015,.046,Math.abs(fracture-.53)))*smooth(.43,.76,mineral);
   let L=cl(.70+.19*weather+.085*grain+.04*layer-.08*smooth(.65,.88,runoff)-.065*pits-.07*seam,.57,.98);
   let relief=cl(.5+.22*(grain-.5)+.14*(layer-.5)+.14*(weather-.5)-.22*pits-.09*seam,.21,.76);
   col[k]=Math.round(255*L*(.982+.025*mineral));col[k+1]=Math.round(255*L);col[k+2]=Math.round(255*L*(.993+.020*weather));col[k+3]=255;
   bump[k]=bump[k+1]=bump[k+2]=Math.round(255*relief);bump[k+3]=255;
   rough[k]=rough[k+1]=rough[k+2]=Math.round(255*cl(.67+.18*grain+.12*mineral-.10*smooth(.64,.87,runoff),.56,.98));rough[k+3]=255;
  }
  function tex(data,srgb){let tx=new T.DataTexture(data,N,N,T.RGBAFormat);tx.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.generateMipmaps=true;tx.minFilter=T.LinearMipmapLinearFilter;tx.magFilter=T.LinearFilter;tx.needsUpdate=true;return tx}
  return cache.s5V7maps={map:tex(col,true),bumpMap:tex(bump,false),roughnessMap:tex(rough,false)};
 }
 function s5stone(name,col,rough=.91){
  let key='s5 V10 marine stone '+(B?'B ':'A ')+name;if(cache[key])return cache[key];
  let t=stoneMaps(),mat=new T.MeshStandardMaterial({name:'EP07 stone local authored '+name,color:col,map:t.map,bumpMap:t.bumpMap,roughnessMap:t.roughnessMap,bumpScale:.036,roughness:rough,metalness:0});
  mat.userData={ep07PBR:'s5Masonry',ep07Texture:'s5Masonry',physicalTile:true,ep07Tile:1.78,source:'V9 original gray limestone micrograin, mineral fractures and runoff'};
  mat.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vS5P;').replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
 vS5P=(instanceMatrix*vec4(position,1.0)).xyz;
#else
 vS5P=position;
#endif
`).replace('#include <uv_vertex>',`
#include <uv_vertex>
#ifdef USE_INSTANCING
 vec3 s5Scale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec3 s5N=abs(normal);vec2 s5UV=s5N.y>=max(s5N.x,s5N.z)?s5Scale.xz:(s5N.x>=s5N.z?s5Scale.zy:s5Scale.xy);
#ifdef USE_MAP
 vMapUv=vMapUv*s5UV/1.78+instanceMatrix[3].xz*.137+vec2(instanceMatrix[3].y*.113);
#endif
#ifdef USE_BUMPMAP
 vBumpMapUv=vBumpMapUv*s5UV/1.78+instanceMatrix[3].xz*.137+vec2(instanceMatrix[3].y*.113);
#endif
#ifdef USE_ROUGHNESSMAP
 vRoughnessMapUv=vRoughnessMapUv*s5UV/1.78+instanceMatrix[3].xz*.137+vec2(instanceMatrix[3].y*.113);
#endif
#endif
`);shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vS5P;').replace('#include <map_fragment>',`#include <map_fragment>
 float wetBand=(1.0-smoothstep(${B?'-2.40':'-1.20'},${B?'-1.92':'-.72'},vS5P.y))*(1.0-smoothstep(21.0,24.0,vS5P.z));
 float tide=wetBand*(.72+.28*sin(vS5P.x*1.47+sin(vS5P.z*.81)));
 float weather=.93+.07*sin(vS5P.x*.62+vS5P.z*.23+sin(vS5P.y*1.2));
 diffuseColor.rgb*=weather*mix(vec3(1.0),vec3(.48,.60,.57),tide*.78);
`);};
  mat.customProgramCacheKey=()=> 'ep07-marine-stone-v10-'+(B?'B':'A');
  return cache[key]=mat;
 }
 const ash=s5stone('ashlar',0x8f9791),joint=s5stone('mortar',0x69736d,.97),
  crust=s5stone('salt weathering',0xaeb9b2,.93),wetStone=s5stone('damp toe',0x697d7e,.70),
  coping=s5stone('dressed coping',0xb0b0a4,.94),recess=s5stone('interior',0x80857e,.96),paving=s5stone('worn paving',0x92948a,.94),
  quayPaving=s5stone('marine dressed quay flags',0x8b918e,.94),apronPaving=s5stone('dry worn aggregate yard flags',0xa29988,.96),
  stairTread=s5stone('continuous worn limestone tread',0x9da098,.94),
  batter=(()=>{if(cache.s5BatterNatural)return cache.s5BatterNatural;
   // Planar cut-rock face gets independent isotropic mineral grain. Do not
   // repeat dressed ashlar UV strata or periodic world-band shader on this slope.
   const t=window.EP07PBR?.maps?.('rock')||stoneMaps(),opt={name:'EP07 natural grey limestone battered wing',color:0x82908c,map:t.map,roughnessMap:t.roughnessMap,roughness:.96,metalness:0};
   if(t.normalMap){opt.normalMap=t.normalMap;opt.normalScale=new T.Vector2(.34,.34);}else{opt.bumpMap=t.bumpMap;opt.bumpScale=.027;}
   const material=new T.MeshStandardMaterial(opt);material.userData={ep07PBR:'s5BatterNatural',ep07Texture:'s5MasonryBatter',physicalTile:true,ep07Tile:1.78,source:'non-directional mineral texture on true battered wall'};
   return cache.s5BatterNatural=material;
  })();
 const blockMats=[s5stone('ashlar cool',0x899895),ash,s5stone('ashlar warm',0x9ca59c),crust]; let blockCount=0;
 // A chamfered facing stone is a shallow structural relief, not a painted box
 // outline. Its unit extents preserve the existing wall thickness envelope.
 let stoneSet=cache.s5V9ChamferSet;
 if(!stoneSet){stoneSet=[];for(let k=0;k<5;k++){let sh=new T.Shape(),q=.06+(.028*k),w=.5,pt=[[-w+q,-w], [w-q*.68,-w+.02], [w,-w+q*1.25],[w-.01,w-q*.78],[w-q*1.21,w],[-w+q*.75,w-.008],[-w,w-q*1.08],[-w+.015,-w+q*.85]];pt.forEach((p,i)=>i===0?sh.moveTo(...p):sh.lineTo(...p));sh.closePath();let geo=new T.ExtrudeGeometry(sh,{depth:.94,bevelEnabled:true,bevelThickness:.03,bevelSize:.018,bevelSegments:1,steps:1,curveSegments:1});geo.translate(0,0,-.47);geo.scale(1/1.036,1/1.036,1);stoneSet.push(geo);}cache.s5V9ChamferSet=stoneSet;}
 function facade(x0,x1,z,lo,hi,side=-1){
  // True load-bearing wall core sits behind separate relief courses; no fake air gap.
  if(x1-x0<.08||hi-lo<.08)return;
  let rows=Math.max(1,Math.ceil((hi-lo)/.42)),weights=Array.from({length:rows},(_,j)=>.82+.35*noise2(j*.39+x0*.08,z*.07)),sum=weights.reduce((a,b)=>a+b,0),py=lo;
  for(let j=0;j<rows;j++){let h=(hi-lo)*weights[j]/sum,l=x0,k=0;while(l<x1-.012){
   let w=Math.min(x1-l,k===0&&j%2?.46:rr(.56,1.48)),d=rr(.05,.115),
    mat=j===0&&lo<.4?wetStone:blockMats[Math.min(3,Math.floor(noise2((l+w*.5)*.085+17,py*.17+(B?3:0))*4))];
   if(w>.03){let shape=stoneSet[Math.min(4,Math.floor(noise2(l*.73+8,py*1.73)*5))];inst(shape,mat,l+w*.5,py+h*.5,z+side*(d*.5-.012),w-.018,h-.014,d+.024,new T.Quaternion());blockCount++}
   l+=w;k++;
  }py+=h;}
 }

 // Physical shallow irregular course facing bonded to retaining fill.
 // Continuous solid cheek remains the structural core; individual facing
 // stones are 6–15 mm proud, not a roof, hollow building or new access tier.
 function cheekCourseFacing(geo,name,frontUpper=null){
  const pos=geo.attributes.position,P=[],U=[],C=[],I=[];
  const mat=s5stone('battered bed masonry',0x9a9e90,.94);mat.vertexColors=true;
  function clip(poly,axis,bound,gt){let r=[];for(let k=0;k<poly.length;k++){let a=poly[k],b=poly[(k+1)%poly.length],av=gt?a[axis]>=bound:a[axis]<=bound,bv=gt?b[axis]>=bound:b[axis]<=bound;if(av)r.push(a);if(av!==bv){let f=(bound-a[axis])/(b[axis]-a[axis]);r.push(a.map((v,j)=>v+(b[j]-v)*f));}}return r;}
  for(let i=0;i<pos.count;i+=3){
   let p=[0,1,2].map(j=>[pos.getX(i+j),pos.getY(i+j),pos.getZ(i+j)]),v=new T.Vector3(...p[1]).sub(new T.Vector3(...p[0])).cross(new T.Vector3(...p[2]).sub(new T.Vector3(...p[0]))).normalize();
   // The true lower dressed facade extends only to y=1.88m. Continue
   // individual bonded courses over the exposed vertical front above it,
   // matching actual sloping upper edge. Do not duplicate lower ashlar.
   if(Math.abs(v.z)>.92){
    if(!frontUpper||!p.every(q=>Math.abs(q[2]-frontUpper.z)<.001))continue;
    p=clip(p,1,frontUpper.y,true);if(p.length<3)continue;
    if(v.z>0)p.reverse();v.set(0,0,-1);
   }
   if(v.y<-.45)continue;
   // Top has irregular rough slope armor, side has horizontal actual
   // masonry courses. Nonuniform height/width break machine-grid appearance.
   let top=v.y>.40,axisU=Math.abs(v.x)>Math.abs(v.z)?2:0,flat=top&&Math.max(Math.abs(v.x),Math.abs(v.z))<.12,axisV=flat?2:1;if(flat)axisU=0;
   if(top){
    // Existing sloping cheeks are retaining fill, not roofs. On their
    // nonwalkable top use irregular polygonal armor with real joints and
    // small mineral relief, instead of a repeating slate/roof grid.
    axisU=0;axisV=2;const span=1.02;
    const center=(i,j)=>[(i+.11+.68*noise2(i*.71+13,j*.61+47))*span,(j+.13+.64*noise2(i*.83+42,j*.77+9))*span];
    function cutLine(poly,nx,nz,c){let r=[];for(let q=0;q<poly.length;q++){let A=poly[q],B=poly[(q+1)%poly.length],u=nx*A[0]+nz*A[2]-c,w=nx*B[0]+nz*B[2]-c,av=u<=0,bv=w<=0;if(av)r.push(A);if(av!==bv){let t=u/(u-w);r.push(A.map((q,k)=>q+(B[k]-q)*t));}}return r;}
    const xmin=Math.min(...p.map(q=>q[0])),xmax=Math.max(...p.map(q=>q[0])),zmin=Math.min(...p.map(q=>q[2])),zmax=Math.max(...p.map(q=>q[2]));
    for(let ix=Math.floor(xmin/span)-2;ix<=Math.ceil(xmax/span)+2;ix++)for(let iz=Math.floor(zmin/span)-2;iz<=Math.ceil(zmax/span)+2;iz++){
     const A=center(ix,iz);let poly=p;
     for(let dx=-2;dx<=2&&poly.length>=3;dx++)for(let dz=-2;dz<=2&&poly.length>=3;dz++){if(dx===0&&dz===0)continue;const B=center(ix+dx,iz+dz),nx=B[0]-A[0],nz=B[1]-A[1],L=Math.hypot(nx,nz),c=(B[0]*B[0]+B[1]*B[1]-A[0]*A[0]-A[1]*A[1])*.5-.010*L;poly=cutLine(poly,nx,nz,c);}
     if(poly.length<3||poly.every(q=>{let h0=surface(q[0],q[2],false,true);return h0&&q[1]<h0.y-.055;}))continue;
     let area=0;for(let j=1;j<poly.length-1;j++)area+=new T.Vector3(...poly[j]).sub(new T.Vector3(...poly[0])).cross(new T.Vector3(...poly[j+1]).sub(new T.Vector3(...poly[0]))).length()*.5;if(area<.00002)continue;
     const depth=.008+.009*noise2(ix*.91+11,iz*.87+18),tone=.79+.22*noise2(ix*.57+39,iz*.81+2),k=P.length/3;
     for(const lift of [depth,0])for(let q of poly){let r=q.map((x,j)=>x+lift*v.getComponent(j));P.push(...r);U.push(q[0]/1.78,q[2]/1.78);C.push(tone*1.018,tone,tone*.965);}
     const n=poly.length;for(let j=1;j<n-1;j++)I.push(k,k+j,k+j+1);for(let j=0;j<n;j++){let t=(j+1)%n;I.push(k+j,k+j+n,k+t,k+t,k+j+n,k+t+n);}
    }
    continue;
   }

   let h=flat?.75:.42,w=top?1.15:1.04,mn=Math.min(...p.map(a=>a[axisV])),mx=Math.max(...p.map(a=>a[axisV]));
   const edge=(k,row)=>k*w+.23*w*(row%2)+.20*w*(noise2(k*.87+19,row*.67+31)-.5);
   const rowEdge=k=>k*h+.10*h*(noise2(k*.69+13,17)-.5);
   for(let row=Math.floor(mn/h)-1;row<=Math.ceil(mx/h)+1;row++){
    let lo=rowEdge(row),hi=rowEdge(row+1),base=clip(clip(p,axisV,lo+.012,true),axisV,hi-.012,false);if(base.length<3)continue;
    let min=Math.min(...base.map(a=>a[axisU])),max=Math.max(...base.map(a=>a[axisU]));
    for(let col=Math.floor(min/w)-2;col<=Math.ceil(max/w)+2;col++){
     let poly=clip(clip(base,axisU,edge(col,row)+.012,true),axisU,edge(col+1,row)-.012,false);if(poly.length<3)continue;
     // Skip only completely buried facing, never remove the supporting core.
     if(poly.every(p=>{let q=surface(p[0],p[2],false,true);return q&&p[1]<q.y-.055;}))continue;
     let area=0;for(let j=1;j<poly.length-1;j++)area+=new T.Vector3(...poly[j]).sub(new T.Vector3(...poly[0])).cross(new T.Vector3(...poly[j+1]).sub(new T.Vector3(...poly[0]))).length()*.5;if(area<.00002)continue;
     let depth=.006+.009*noise2(row*.83+11,col*.77+3),tone=.75+.25*noise2(row*.73+5,col*.51+21);
     let k=P.length/3;
     // Actual block skin and short edge faces, supported by the original
     // continuous core, not a painted joint or loose stone overlay.
     for(let lift of [depth,0])for(let q of poly){let r=q.map((x,j)=>x+lift*v.getComponent(j));P.push(...r);U.push(q[axisU]/1.78,q[axisV]/1.78);C.push(tone*(top?.98:1),tone,tone*(top?.91:.96));}
     let n=poly.length;for(let j=1;j<n-1;j++)I.push(k,k+j,k+j+1);
     for(let j=0;j<n;j++){let t=(j+1)%n;I.push(k+j,k+j+n,k+t,k+t,k+j+n,k+t+n);}
    }
   }
  }
  let cladding=new T.BufferGeometry();cladding.setAttribute('position',new T.Float32BufferAttribute(P,3));cladding.setAttribute('uv',new T.Float32BufferAttribute(U,2));cladding.setAttribute('color',new T.Float32BufferAttribute(C,3));cladding.setIndex(I);cladding.computeVertexNormals();let o=mesh(cladding,mat,name);o.userData.civilFunction='bonded shallow ashlar facing on existing continuous solid fill; no access level';return o;
 }

 function civilDeck(x,z,w,d,y,low){
  // Massive continuous stone wharf founded below its real top; no pile-supported
  // wooden-looking bridge deck. All top elevations and gameplay interface remain.
  box(x,(low+y-.10)*.5,z,w,y-.10-low,d,ash);box(x,y-.05,z,w,.10,d,z<29?quayPaving:z<39?apronPaving:paving);
  const seamGeo=cache.s5V10JointSeal||(cache.s5V10JointSeal=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const seal=(xx,zz,ww,dd)=>inst(seamGeo,joint,xx,y+.001,zz,ww,1,dd);
  let row=0;for(let zz=z-d/2;zz<z+d/2-.02;row++){
   const dz=Math.min(1.3+.70*noise2(row*.52+17,x*.09+z*.04),z+d/2-zz);
   if(row)seal(x,zz,w,.009);
   let n=0;for(let xx=x-w/2;xx<x+w/2-.03;n++){
    const dx=Math.min((n===0&&row%2?.74:1.25)+.90*noise2(n*.41+z*.07,row*.59+x*.03),x+w/2-xx);
    if(n)seal(xx,zz+dz*.5,.009,dz);xx+=dx;
   }zz+=dz;
  }
 }
 function civilSlope(A,B,w){let dx=B[0]-A[0],dz=B[2]-A[2],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;
  const P=[A,B].flatMap(p=>[1,-1].map(k=>[p[0]+k*nx*w/2,p[1],p[2]+k*nz*w/2]));P.push(...P.map(p=>[p[0],p[1]-.25,p[2]]));
  const data=[],uv=[],faces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];
  for(const face of faces){const a=new T.Vector3(...P[face[0]]),n=new T.Vector3(...P[face[1]]).sub(a).cross(new T.Vector3(...P[face[2]]).sub(a)),abs=[Math.abs(n.x),Math.abs(n.y),Math.abs(n.z)],axis=abs.indexOf(Math.max(...abs));for(const j of [0,1,2,0,2,3]){const p=P[face[j]],q=axis===0?[p[2],p[1]]:axis===1?[p[0],p[2]]:[p[0],p[1]];data.push(...p);uv.push(q[0]/1.78,q[1]/1.78);}}
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();mesh(geo,coping,'station5 continuous stone approach');
 }
 // Whole sea wall is a load-bearing stone edge with irregular ashlar courses
 // above the submerged core. The bridge heads retain their metal thresholds.
 civilDeck(0,24.5,104,9,0,B?-3.2:-2.65);
 facade(-51.95,51.95,20.005,B?-2.6:-1.5,-.11,-1);
 for(let x=-49;x<50;x+=5.9){box(x,-.16,19.93,1.05,.26,.38,wetStone);box(x,-.04,19.99,1.20,.10,.50,coping);}
 function stoneFlight(x,z,from,to,n=15){
  const t=.30,r=(to-from)/n,w=3.8;
  for(let i=0;i<n;i++){
   const y=from+(i+1)*r,zz=z+(i+.5)*t;
   // Solid stair carcass reaches the bedrock, including the elevated second flight.
   const q=surface(x,zz),low=Math.min(-.20,(q?.y??-.30)-.20,from-.24);
   box(x,low+(y-.062-low)*.5,zz,w,y-.062-low,t+.008,joint);
   box(x,y-.031,zz,w,.062,t+.016,stairTread);
   // Actual continuous tread retains support; thin neutral bed joints align
   // with the four real riser stones, not bright painted strips.
   const jointGeo=cache.s5TreadJoint||(cache.s5TreadJoint=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2));
   for(let j=1;j<4;j++)inst(jointGeo,joint,x-w/2+j*w/4,y+.001,zz,.008,1,t);

   for(let j=0;j<4;j++){const xx=x-w/2+(j+.5)*w/4;
    box(xx,y-r*.48-.031,zz-t/2-.006,w/4-.013,r-.026,.027,blockMats[(i+j)%3]);
   }
   for(let ss of [-1,1]){
    const sx=x+ss*2.06,base=Math.min(low,y-.4);
    box(sx,(base+y+.06)*.5,zz,.30,y+.06-base,t+.008,ash);
    box(sx,y+.042,zz,.34,.036,t+.018,coping);
   }
  }
  // Two visible drainage channels on the outside of the stringers discharge
  // downslope naturally; neither grate nor channel intrudes into the 3.8m treads.
  for(let ss of [-1,1]){
   let xg=x+ss*2.29;
   beam([xg,from+.015,z],[xg,to+.015,z+n*t],.19,wetStone,.09);
   for(let edge of [-.095,.095])beam([xg+edge,from+.095,z],[xg+edge,to+.095,z+n*t],.055,ash,.08);
   for(let i=0;i<=n;i+=3){let yy=from+i*r,zz=z+i*t,sx=x+ss*2.05;pipe([sx,yy+.06,zz],[sx,yy+1.04,zz],.032,m.iron);}
   pipe([x+ss*2.05,from+1.04,z],[x+ss*2.05,to+1.04,z+n*t],.036,m.iron);
   pipe([x+ss*2.05,from+.55,z],[x+ss*2.05,to+.55,z+n*t],.024,m.iron);
  }
  return z+n*t;
 }
 function storeCourt(x,z,w,d,y,roofed){
  const front=z-d/2,back=z+d/2,H=roofed?2.76:3.04+.15*noise2(x*.28,z*.13),th=.43,doorW=1.24,doorH=2.27;
  // Open service court and one actual recessed store room, not a painted facade.
  box(x,y-.075,z,w,.15,d,coping);
  openWall(x-w/2,x+w/2,y,y+H,front,th,joint,[[x-doorW/2,x+doorW/2,y,y+doorH]]);
  facade(x-w/2,x-doorW/2,front-th/2,y,y+H);
  facade(x+doorW/2,x+w/2,front-th/2,y,y+H);
  facade(x-doorW/2,x+doorW/2,front-th/2,y+doorH,y+H);
  for(let ss of [-1,1]){
   box(x+ss*(w/2-th/2),y+H/2,z,th,H,d,ash);
   // side buttresses pick up roof/parapet load outside doorway;
   for(let zz of [front+.9,back-.9])box(x+ss*(w/2-.03),y+H*.43,zz,.52,H*.86,.67,ash);
   box(x+ss*(doorW/2+.11),y+doorH/2,front-th*.55,.22,doorH,.52,coping);
  }
  box(x,y+doorH+.12,front-th*.53,doorW+.44,.24,.55,coping);
  box(x,y+H*.5,back-th*.5,w,H,th,recess);
  for(let sx of [-1,1]) box(x+sx*(w/2-.76),y+.26,z+1.3,.48,.52,1.85,ash);
  const wood=coastalFinish('pile'),metal=portFinish('coat',0x53605f,'S5 fixed maintenance tool steel');
  if(roofed){
   // Actual maintenance store shelves, inset against back wall. Original
   // room route stops at z+1.2 and reaches solid clear floor beyond door.
   const X=x+w*.21,Z=back-.66;
   for(const side of [-1,1])box(X+side*.71,y+1.0,Z,.082,2.0,.50,metal);
   for(let k=0;k<4;k++)box(X,y+.28+k*.48,Z,1.48,.075,.49,wood);
   for(let j=0;j<3;j++){box(X-.47+j*.45,y+.43,Z,.26,.22,.28,metal);box(X-.47+j*.45,y+.55,Z,.29,.045,.30,coping);}
   // One replacement coping stack with actual bearing ledge.
   for(let j=0;j<3;j++)box(x-w*.24,y+.16+j*.12,Z,.58,.115,.40,stairTread);
  }else{
   const X=x+w*.27,Z=back-.96;box(X,y+.42,Z,1.48,.84,.66,ash);box(X,y+.865,Z,1.62,.09,.75,coping);
   for(let j=0;j<3;j++)box(X-.48+j*.43,y+.97,Z+.02,.32,.12,.40,stairTread);
   // Small actual chisel and steel straightedge on stone repair bench.
   beam([X-.53,y+.935,Z-.24],[X-.10,y+.935,Z-.23],.028,metal,.035);
   box(X+.46,y+.932,Z-.26,.48,.028,.047,metal);
  }

  if(roofed){box(x,y+H+.12,z,w+.20,.24,d+.20,ash);
   // Raised cap and genuine sloped roof water collection.
   box(x,y+H+.29,z,w+.30,.10,d+.26,coping);
   pipe([x+w/2-.25,y+H+.26,front-.17],[x+w/2-.25,y+.10,front-.17],.045,m.iron);
  }else{
   // Roofless masonry yard: lintel opens a real doorway to a usable floor, cap protects exposed wall.
   for(let ss of [-1,1])box(x+ss*(w/2-th/2),y+H+.06,z,th+.16,.12,d+.10,coping);
   box(x,y+H+.06,back-th/2,w+.10,.12,th+.16,coping);
  }
  box(x-doorW*.82,y+.04,front-.37,.12,.08,.68,wetStone);
  anchors.buildingDoors.push([x,y,front-.29]);anchors.servicePaths.push([[x,y,front-1.02],[x,y,front+.25],[x,y,front+1.2]]);
  return front;
 }
 civilDeck(0,34,101,9.8,.10,-.48);civilSlope([0,0,28.94],[0,.10,38],5.1);civilSlope([0,0,28.85],[0,.10,29.12],4.60);
 // Front apron, unobstructed gateway and stone curb at each quay edge.
 for(let sx of [-1,1]){
  let x0=sx<0?-49:-4.05,x1=sx<0?-4.05:49;
  facade(x0,x1,29.10,-.62,.05);
  for(let x=x0+.8;x<x1-.5;x+=3.7)box(x,-.12,29.045,.27,.45,.18,wetStone);
 }
 for(let side of [-1,1]){
  let x=side*(B?21:24),from=.10;
  // The visible civil foundation is a tapered buttress keyed into the real
  // rising bedrock, not three stand-alone rectangular steps. No new walkable tier.
  for(const ss of [-1,1]){
   const edge=x+ss*11.76,sections=[];
   for(let j=0;j<=12;j++){
    const z=50.82+j*1.25,shape=smooth(50.8,55.2,z),ww=2.1+1.15*shape+.65*noise2(z*.31+side,ss*3.2),outer=edge+ss*ww,
    y0=Math.max(-.42,(surface(outer,z,false,true)?.y??-.25)-.38),
    yi=4.7+.16*noise2(z*.40+7,ss*3.8),yo=Math.min(4.5,Math.max(.55,y0+.38+(1-shape)*.12));
    sections.push([[edge,yi,z],[outer,yo,z],[outer,-.55,z],[edge,-.55,z]]);
   }
   let P=[],U=[];function tri3(a,b,c){let v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]));let N=[Math.abs(v.x),Math.abs(v.y),Math.abs(v.z)],axis=N.indexOf(Math.max(...N));for(let p of [a,b,c]){P.push(...p);let uv=axis===0?[p[2],p[1]]:axis===1?[p[0],p[2]]:[p[0],p[1]];U.push(uv[0]/1.78,uv[1]/1.78);}}
   function quad(a,b,c,d){if(ss>0){tri3(a,b,c);tri3(a,c,d);}else{tri3(a,c,b);tri3(a,d,c);}}
   for(let j=1;j<sections.length;j++)for(let e=0;e<4;e++){let k=(e+1)%4;quad(sections[j-1][e],sections[j][e],sections[j][k],sections[j-1][k]);}
   quad(...sections[0]);quad(...sections[sections.length-1].slice().reverse());
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.computeVertexNormals();mesh(geo,batter,'S5 continuous battered limestone retaining wing');cheekCourseFacing(geo,'S5 bonded battered wing stone masonry');
  }
  // V17: four real land-filled retaining cheeks make the original two stairs
  // read as passages CUT INTO the stone terraces instead of freestanding steps.
  // Keep the original 3.8m stair + side drains + handrails. The inner faces
  // remain 3.15m from the tread centre; the solid cheeks tie in only into the
  // *already occupied* podium front, without crossing the upper court rail.
  for(const ss of [-1,1]){
   const sign=ss,inner=x+ss*3.15,outer=x+ss*11.62;
   const isOuter=ss===side;
   const cuts=[
    [39.65,1.95,2.70,.34], [41.25,3.00,3.82,.16],
    [43.55,3.75,4.42,0], [45.35,4.23,5.05,0],
    [47.65,4.95,5.69,0], [50.22,5.24,5.24,0]];
   const sections=cuts.map(([z,yi,yo,setback],j)=>{
    // Inner stair face is separated from original side drainage by >= .62m.
    // Outside shoulder is slightly uneven, while the civil face stays true.
    const ox=outer-ss*(setback+(isOuter?.12:0));
    const ox0=ox-ss*(j===0?.56:.30),ix0=inner-ss*.22;
    const base=-.70;
    return [[ix0,base,z],[inner,yi,z],[ox,yo,z],[ox0,base,z]];
   });
   let P=[],U=[];
   function tri(a,b,c){let n=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]));let abs=[Math.abs(n.x),Math.abs(n.y),Math.abs(n.z)],axis=abs.indexOf(Math.max(...abs));for(let p of [a,b,c]){P.push(...p);let uv=axis===0?[p[2],p[1]]:axis===1?[p[0],p[2]]:[p[0],p[1]];U.push(uv[0]/1.78,uv[1]/1.78);}}
   function quad(a,b,c,d){if(sign<0){tri(a,c,b);tri(a,d,c);}else{tri(a,b,c);tri(a,c,d);}}
   for(let j=1;j<sections.length;j++)for(let k=0;k<4;k++){let kk=(k+1)%4;quad(sections[j-1][k],sections[j][k],sections[j][kk],sections[j-1][kk]);}
   // Front and rear are sealed load-bearing fills, not open panels.
   quad(...sections[0]);quad(...sections.at(-1).slice().reverse());
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.computeVertexNormals();
   const wall=mesh(geo,joint,'V17 S5 solid retaining stair cheek '+side+' '+ss);cheekCourseFacing(geo,'V17 S5 bonded stair cheek stone courses '+side+' '+ss,{z:39.65,y:1.88});
   wall.userData.civilFunction='existing terrace continuous filled masonry retaining shoulder; no new access tier';
   // Dressed lower front face (actual 3D relief, original stone family).
   const front=39.65,lo=Math.min(inner,outer)+.22,hi=Math.max(inner,outer)-.32;
   const savedSeed=seed;facade(lo,hi,front,-.55,1.88);seed=savedSeed;
   // Level drip cap / internal face courses follow existing rise, not a second
   // rail or arbitrary red marking. Use one narrow stone edge atop side face.
   for(let j=1;j<cuts.length;j++){
    const a=cuts[j-1],b=cuts[j];beam([inner+ss*.10,a[1]+.03,a[0]],[inner+ss*.10,b[1]+.03,b[0]],.21,coping,.14);
   }
  }
  // Continuous retaining podium: stair opening spans full 3.8m. Front and lateral
  // walls are real solid fills with dressed faces, not disconnected feature-boxes.
  {let q=surface(x,58.15),low=q?Math.min(q.y-.18,4.8):-1.6,ht=5.20-low;box(x,low+ht*.5,58.15,23.5,ht,16.1,ash);box(x,5.115,58.15,23.55,.17,16.15,coping);}
  // Use the exact podium dimensions and same walking datum, but a continuous
  // neutral dressed stone cap instead of generic brown photo-rock.
  box(x,4.97,58.15,23.8,.46,16.2,ash);box(x,5.155,58.15,23.8,.09,16.2,coping);
  facade(x-11.72,x-2.10,50.105,-.30,5.05);facade(x+2.10,x+11.72,50.105,-.30,5.05);
  for(let xx of [x-10.8,x-6.7,x+10.8]){
   // Battered pier foot, narrow ashlar shaft and cap pick up the retaining load.
   box(xx,.44,49.95,.95,.88,.85,wetStone);
   box(xx,2.57,50.02,.62,3.40,.72,ash);box(xx,4.58,50.01,.78,.34,.76,coping);
  }
  for(let ss of [-1,1]){
   // Side returns tie the fore retaining wall into the rising bedrock below the court.
   let xq=x+ss*11.63;box(xq,2.38,58.05,.68,5.10,16.0,ash);
   for(let j=1;j<11;j++){let yy=j*.45-.22+.065*(noise2(j*.61+xq,ss+3)-.5);box(xq+ss*.348,yy,58.05,.020,.012,15.8,joint);}
   box(xq,5.25,58.05,.76,.14,16.0,coping);
  }
  walk([x,.10,38.7],[x,.10,39.2],3.8,false,false,coping);
  let p1=stoneFlight(x,39.2,from,2.63,15);
  box(x,1.13,p1+.85,5.18,3.00,1.70,ash);
  deckAt(x,p1+.85,5.2,1.7,2.63,false,coping);
  for(let ss of [-1,1])rail(x+ss*2.4,p1,x+ss*2.4,p1+1.7,2.63,m.iron);
  let p2=stoneFlight(x,p1+1.7,2.63,5.20,15);walk([x,5.2,p2],[x,5.2,52.2],3.8,false,false,coping);
  for(let ss of [-1,1]){
   let dd=7.4,ww=8.2,zz=61.0,xx=x+ss*6.0;
   let front=storeCourt(xx,zz,ww,dd,5.20,(side===1)!==(ss===-1));
   // Courtyard links from stair summit into clear open doors.
   anchors.servicePaths.push([[x,5.2,52.2],[x,5.2,55.85],[xx,5.2,55.85],[xx,5.2,front-.29]]);
  }
  rail(x-11.6,50.25,x-2.2,50.25,5.20,m.iron);rail(x+2.2,50.25,x+11.6,50.25,5.20,m.iron);
  anchors.servicePaths.push([[x,.10,34],[x,.10,39.2],[x,2.63,p1],[x,2.63,p1+1.7],[x,5.20,p2],[x,5.20,52.2]]);
 }
 // Central low street and entire working interface remain open: there is exactly
 // one mechanism-owned red plaque and no decorative lookalikes.
 civilDeck(0,45,11,18,.16,-.35);civilSlope([0,.10,38],[0,.16,54],4.0);
 // Real repair bay on each face, independent from gameplay marker.
 // B's sheltered paint-prep station is placed beyond the actual inspection
 // rail columns. A stores/dresses worn coping stone. All equipment has a
 // reachable work stance and actual bearing surfaces, no display cubes.
 const shopX=B?14.75:-16.0,shopZ=B?25.50:32.55,shopY=B?0:.10,shopW=4.8,shopD=3.30;
 const shopWood=coastalFinish('pile'),shopSteel=portFinish('coat',0x576360,'S5 salt-worn workshop framing'),
  zinc=portFinish('coat',0x68706b,'S5 dull galvanized roof'),toolMetal=portFinish('head',0x737f7a,'S5 used maintenance tool steel');
 const shopFloor=shopY+.018;
 box(shopX,shopY+.005,shopZ,shopW,.026,shopD,apronPaving);
 // Shallow protective canopy with real four posts, braces, rain gutter,
 // anchorage pads and a sloping roof. Not a new disconnected island building.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const X=shopX+sx*(shopW*.5-.20),Z=shopZ+sz*(shopD*.5-.20),H=sz>0?2.72:2.42;
  box(X,shopY+.055,Z,.34,.11,.34,coping);box(X,shopY+.11+(H-.11)*.5,Z,.13,H-.11,.13,shopSteel);
  beam([X,shopY+H-.52,Z],[X-sx*.42,shopY+H-.10,Z],.07,shopSteel);
 }
 const roofRise=.30,roofY=shopY+2.57,roofLen=Math.hypot(shopD+.28,roofRise);
 box(shopX,roofY,shopZ,shopW+.36,.075,roofLen,zinc,0,-Math.atan2(roofRise,shopD+.28));
 for(const sx of [-1,1])beam([shopX+sx*(shopW*.5-.20),shopY+2.40,shopZ-shopD*.5+.12],[shopX+sx*(shopW*.5-.20),shopY+2.72,shopZ+shopD*.5-.12],.13,shopSteel);
 for(const sz of [-1,1])box(shopX,shopY+(sz>0?2.68:2.39),shopZ+sz*(shopD*.5-.20),shopW,.12,.13,shopSteel);
 pipe([shopX-shopW*.52,shopY+2.37,shopZ-shopD*.5-.12],[shopX+shopW*.52,shopY+2.37,shopZ-shopD*.5-.12],.045,zinc);
 pipe([shopX+shopW*.52,shopY+2.37,shopZ-shopD*.5-.12],[shopX+shopW*.52,shopY+.06,shopZ-shopD*.5-.12],.039,zinc);
 // Back workbench faces the clear central aisle (real free depth 1.8m).
 const bz=shopZ+shopD*.5-.62;
 for(const sx of [-1,1]){box(shopX+sx*1.47,shopY+.40,bz,.12,.80,.65,shopWood);box(shopX+sx*1.47,shopY+.18,bz,.16,.11,.67,shopSteel);}
 box(shopX,shopY+.855,bz,3.20,.11,.72,shopWood);box(shopX,shopY+.31,bz,3.10,.08,.60,shopWood);
 if(B){
  // Closed coating tins in the actual service bay, deliberately neutral
  // and no red answer cue. Tray/brush/roller, solvent and waste point are
  // functional maintenance tools, not a second game paint source.
  for(let j=0;j<2;j++){const X=shopX-.95+j*.38;cyl(X,shopY+1.035,bz,.135,.245,zinc,24);cyl(X,shopY+1.165,bz,.145,.025,toolMetal,24);pipe([X-.11,shopY+1.10,bz],[X+.11,shopY+1.10,bz],.012,toolMetal);}
  const trayX=shopX+.36;box(trayX,shopY+.932,bz,.54,.045,.38,toolMetal);
  for(const sg of [-1,1]){box(trayX+sg*.255,shopY+.972,bz,.030,.08,.38,toolMetal);box(trayX,shopY+.972,bz+sg*.175,.51,.08,.03,toolMetal);}
  pipe([trayX-.155,shopY+1.025,bz],[trayX+.155,shopY+1.025,bz],.045,shopWood); // roller has a real horizontal cylindrical sleeve
  pipe([trayX+.10,shopY+1.01,bz],[trayX+.36,shopY+1.00,bz-.14],.013,toolMetal);
  box(trayX+.40,shopY+1.00,bz-.17,.13,.045,.055,shopWood);
  box(shopX+1.10,shopY+.94,bz-.06,.31,.025,.08,shopWood);box(shopX+1.28,shopY+.94,bz-.06,.11,.030,.085,toolMetal);
  cyl(shopX+1.61,shopY+.20,shopZ+.54,.18,.39,zinc,24);
 }else{
  for(let j=0;j<3;j++)box(shopX-.91+j*.50,shopY+.98,bz,.43,.13,.44,stairTread);
  beam([shopX+.52,shopY+.932,bz-.23],[shopX+.92,shopY+.932,bz-.22],.028,toolMetal,.033);
  box(shopX+1.17,shopY+.93,bz-.24,.34,.05,.09,shopWood);
  for(let j=0;j<3;j++)box(shopX-1.14,shopY+.43+j*.105,bz,.55,.10,.39,ash);
 }
 const shopEntry=B?[shopX,0,23.40]:[shopX,.10,30.35],shopStance=[shopX,shopFloor,shopZ+.20];
 const shopRoute=B?[[6.10,0,24.1],[6.10,0,23.65],[12.5,0,23.65],shopEntry,shopStance]:[[0,.10,30.35],shopEntry,shopStance];
 anchors.servicePaths.push(shopRoute);anchors.s5RepairBay={face:f,bay:[shopX,shopY,shopZ],bench:[shopX,shopY+.91,bz],stance:shopStance,route:shopRoute,usage:B?'neutral coating preparation, tool cleaning and repair':'stone coping maintenance and replacement',NoAdditionalGameCue:true};
 // One real near-window sign, on the B gravity face only. This is the
 // structural base for the exact mechanism-owned rotating board, with a
 // walkable front/rear approach around the live bridge's fixed bank rail.
 // The old distant foundation is removed; A has no decoy or duplicate.
 if(B){
  const redBasis=[4.2,0,21.6];for(let dx of [-1.1,1.1])box(redBasis[0]+dx,-.025,redBasis[2],.52,.05,.58,wetStone);
  anchors.redSignFoundation={local:redBasis,boardCenter:[4.2,1.925,21.6],boardSize:[2.8,1.35],seaFace:[0,0,-1],frontServiceFoot:[4.2,0,20.6],rearServiceFoot:[4.2,0,22.7],owner:'mechanisms.js; no duplicate prop'};
  anchors.servicePaths.push([[0,0,24.1],[6.10,0,24.1],[6.10,0,20.6],[4.2,0,20.6]],[[4.2,0,20.6],[6.10,0,20.6],[6.10,0,22.7],[4.2,0,22.7]]);
  // A22.08 maintenance stair behind the unique B plaque: independent of the
  // two main masonry stair complexes, width 1.30m between railings.
  // Its landward work deck stops before the outer inspection rail, not in
  // the 1.90m turning arc or the x6.10 bypass. Stone gravity loads reach quay.
  const rearX=8.0,rearStart=24.3,rearT=.30,rearR=.15,rearN=8,rearY=1.20;
  for(let j=0;j<rearN;j++){
   const z=rearStart+(j+.5)*rearT,y=(j+1)*rearR;
   box(rearX,y*.5-.02,z,1.30,y+.04,rearT+.002,ash);
   box(rearX,y-.028,z,1.30,.056,rearT+.006,coping);
   for(const sx of [-1,1]){
    box(rearX+sx*.73,y*.5-.02,z,.15,y+.04,rearT+.002,joint);
    if(j%2===0)pipe([rearX+sx*.73,y,z],[rearX+sx*.73,y+1.03,z],.025,m.iron);
   }
  }
  const rearEnd=rearStart+rearN*rearT;
  civilDeck(rearX,27.55,1.60,1.70,rearY,-.035);
  for(const sx of [-1,1]){
   pipe([rearX+sx*.73,rearR+1.03,rearStart],[rearX+sx*.73,rearY+1.03,rearEnd],.032,m.iron);
   pipe([rearX+sx*.73,rearR+.52,rearStart],[rearX+sx*.73,rearY+.52,rearEnd],.022,m.iron);
   rail(rearX+sx*.73,rearEnd,rearX+sx*.73,28.34,rearY,m.iron);
  }
  // The old rear railing made a real dead end. Open only the landward
  // side of the EXISTING landing and give it a load-bearing return flight
  // down to the actual apron. No connection to the higher carrier landing.
  const returnStart=28.40,returnN=8,returnT=.30,returnLow=.10,returnR=(rearY-returnLow)/returnN,returnEnd=returnStart+returnN*returnT;
  for(let j=0;j<returnN;j++){const z=returnStart+(j+.5)*returnT,y=rearY-(j+1)*returnR;
   box(rearX,(y-.035)*.5,z,1.30,y+.035,returnT+.004,ash);box(rearX,y-.027,z,1.30,.054,returnT+.006,stairTread);
   for(const sg of [-1,1]){let xx=rearX+sg*.73;box(xx,(y+.015)*.5,z,.15,y+.045,returnT+.004,joint);if(j%2===0)pipe([xx,y,z],[xx,y+1.03,z],.025,m.iron);}
  }
  for(const sg of [-1,1]){const xx=rearX+sg*.73;pipe([xx,rearY+1.03,returnStart],[xx,returnLow+1.03,returnEnd],.032,m.iron);pipe([xx,rearY+.52,returnStart],[xx,returnLow+.52,returnEnd],.022,m.iron);}
  anchors.rearInspectionStair={clearWidth:1.30,riser:rearR,tread:rearT,bottom:[rearX,0,23.95],top:[rearX,rearY,27.45],turningBypassX:6.10,returnBottom:[rearX,returnLow,returnEnd+.38]};
  anchors.servicePaths.push([[6.10,0,24.1],[6.10,0,23.65],[8.0,0,23.65],[8.0,0,23.95],[8.0,1.20,27.45]]);
  const backLoop=[[8,0,23.95],[8,rearY,27.45],[8,rearY,28.25],[8,returnLow,returnEnd+.38],[8,.10,34],[0,.10,34],[0,0,24.1],[6.10,0,24.1],[6.10,0,23.65],[8,0,23.65],[8,0,23.95]];
  const windowApproach=[[8,0,23.95],[8,0,23.65],[6.10,0,23.65],[6.10,0,24.1],[0,0,24.1],[0,0,23.5],[0,0,20.6]];
  anchors.s5BackLoop=backLoop;anchors.s5WindowApproach=windowApproach;anchors.servicePaths.push(backLoop,windowApproach);
  // V6.1 wet-paint transfer witness on the ACTUAL quay and back stair.
  // No extra rail across the walking corridor, no fake glowing path. The
  // bank-side steel fixture and lower transfer rail are built in mechanisms.
  // Paint at each tread/riser is a shallow surface film; group is revealed
  // by the same V6.1 12:15 window beat as the native lower-window rail.
  const stain=new T.Group();stain.name='s5_back_stair_pigment_attached';stain.visible=false;g.add(stain);
  const stainMat=new T.MeshStandardMaterial({name:'S5 actual thin transferred red pigment',color:0xa22d20,roughness:.45,metalness:.03,vertexColors:true,side:T.DoubleSide});
  const P=[],C=[],I=[],trace=[],eps=.0015;
  const addRub=(A,B,N,W,kind)=>{
   let d=new T.Vector3(...B).sub(new T.Vector3(...A)),L=d.length(),u=d.clone().normalize(),n=new T.Vector3(...N),w=new T.Vector3().crossVectors(n,u).normalize(),steps=Math.max(3,Math.ceil(L/.045)),k=P.length/3;
   for(let j=0;j<=steps;j++){let f=j/steps,p=new T.Vector3(...A).lerp(new T.Vector3(...B),f),r=W*(.77+.23*Math.sin((j+k)*1.13)**2),side=.003*Math.sin((j+k)*1.73);p.addScaledVector(n,eps);for(let a of [-1,1]){let q=p.clone().addScaledVector(w,side+a*r);P.push(...q.toArray());const c=.80+.20*Math.sin(j*1.7+k)**2;C.push(c,c,c);}}
   for(let j=0;j<steps;j++){let a=k+j*2;I.push(a,a+2,a+1,a+1,a+2,a+3);}
   trace.push({start:A,end:B,normal:N,halfWidth:W,kind});
  };
  // Measured 0.0m top of massive wharf paving. Low rub on actual stone
  // follows the existing clear bypass behind the red plaque. It has no
  // scoring authority and does not extend the rail through empty space.
  const shoreTrace=[[1.285,0,23.646],[1.31,0,24.10],[6.10,0,24.10],[6.10,0,23.65],[7.72,0,23.65],[7.72,0,24.297]];
  for(let j=1;j<shoreTrace.length;j++)addRub(shoreTrace[j-1],shoreTrace[j],[0,1,0],.020,'fixed quay stone');
  // Every vertical riser and horizontal tread is individually painted on
  // its own actual masonry surface, not a diagonal quad bridging the air.
  for(let j=0;j<rearN;j++){
    const z0=rearStart+j*rearT-.003,z1=rearStart+(j+1)*rearT-.003,y0=j*rearR,y1=(j+1)*rearR;
    addRub([7.72,y0+.002,z0],[7.72,y1-.001,z0],[0,0,-1],.018,'actual stair riser '+j);
    addRub([7.72,y1,z0+.003],[7.72,y1,z1-.002],[0,1,0],.018,'actual stair tread '+j);
  }
  addRub([7.72,rearY,rearEnd-.002],[7.72,rearY,27.16],[0,1,0],.019,'actual stair landing');
  const pigmentGeo=new T.BufferGeometry();pigmentGeo.setAttribute('position',new T.Float32BufferAttribute(P,3));pigmentGeo.setAttribute('color',new T.Float32BufferAttribute(C,3));pigmentGeo.setIndex(I);pigmentGeo.computeVertexNormals();
  const witness=new T.Mesh(pigmentGeo,stainMat);witness.name='s5 physical red trace on wharf, risers and treads';witness.castShadow=false;witness.receiveShadow=true;witness.userData.navExclude=true;stain.add(witness);
  anchors.s5BackStairPigment={group:stain,mesh:witness,trace,contactThickness:eps,scope:'surface trace only; formal narrow-window optical proof not established'};


 }

 for(let x of [-40,-11,11,40])lamp(x,29.6,0,4.4);
 anchors.landmark='双楼梯红牌石壁港';anchors.boatSide=B?'centre':'centre-left';anchors.clearMechanism=[-6,0,20,6,0,33];anchors.servicePaths.push([[0,.10,38],[0,.16,54]]);
 anchors.walkSpawns={dock:[0,.0235,20.6],hero:[0,.10,34],overview:[0,.10,34],aerial:[0,.10,34],horizon:[0,.0235,20.6],human:[0,.0235,20.6],shore:[B?-14:14,0,27.4],work:[-(B?21:24),.10,38.7],detail:B?[4.2,0,20.6]:[0,.0235,20.6],courtyard:[-(B?21:24),5.20,55.85],stairTop:[-(B?21:24),5.20,52.2],centralStreet:[0,.16,52]};
 anchors.walkDoorSpawns=anchors.buildingDoors.map(([x,y,z])=>({approach:[x,y,55.85],threshold:[x,y,z],interior:[x,y,61],rearInterior:[x,y,63.8]}));
 anchors.workViews={stair:{eye:[-8,2.75,36],target:[-(B?21:24),4.85,54],fov:48},harbor:{eye:[-64,11,-4],target:[0,12,55],fov:48},repair:{eye:[B?shopX-2.0:shopX,shopY+1.95,shopZ-2.8],target:[shopX,shopY+1.02,shopZ+.50],fov:48},...(B?{redHarbor:{eye:[6.0,4.8,30.0],target:[2.8,1.7,22.2],fov:46},backStair:{eye:[5.8,2.80,30.5],target:[8,.95,26.1],fov:52}}:{})};
 anchors.station5Design={stairClearWidth:3.8,riser1:(2.63-.10)/15,riser2:(5.20-2.63)/15,tread:.30,stoneCourses:blockCount,doorClear:[1.24,2.27],clueSignOwner:'mechanisms.js'};
}
else if(s===6){
 // V6 industrial quay: actual continuous curved elevated rail + separate cargo-transfer bridge.
 // Gameplay fold/bridge/hoist evidence and all existing island anchors stay independent.
 const industrial=(kind,col,name)=>{
  const role=kind==='concrete'?(name.includes('slab')?'slab':name.includes('joint')?'joint':'footing'):kind==='wetRock'?'masonry':kind==='rock'?'saltBlock':kind==='steel'?'head':kind==='rust'?'oxide':name.includes('cladding')?'wall':'coat';
  return portFinish(role,col,name);
 };
 const grayQuay=industrial('concrete',0x8a8980,'S6 V10 worn dry marine concrete slab'); 
 const wetQuay=industrial('wetRock',0x4e625d,'S6 V10 damp marine masonry');
 const splashQuay=industrial('rock',0x69766d,'S6 V10 salt-stained seawall');
 const jointQuay=industrial('concrete',0x626e6d,'S6 V9 expansion joint');
 // Different real pavement specifications at the existing datum. Central
 // passenger berth, wetted lip, freight haul band, service court are not
 // several stacked fake platforms; the upper 150mm slab is divided here.
 const berthDry=portFinish('slab',0x9a9482,'S6 warm brushed passenger quay slab'),
 edgeSetts=portFinish('masonry',0x6c7770,'S6 dense damp edge setts'),
 freightPaving=portFinish('slab',0x737b75,'S6 compacted industrial haul pavement'),
 residentPaving=portFinish('slab',0x969188,'S6 resident coastal court slab'),
 yardPaving=portFinish('slab',0x888b7c,'S6 worn cargo staging pavement');
 function useSurface(x,z,w,d,y){
  const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;
  function tile(a,b,c,e,mat){if(b-a>.001&&e-c>.001)box((a+b)/2,y-.075,(c+e)/2,b-a,.15,e-c,mat);}
  if(Math.abs(w-116)<.001&&Math.abs(d-9)<.001){
   // Quay lip receives regular spray, central 42m public berth is a
   // distinct concrete apron; non-berthing sides remain operational.
   tile(x0,x1,z0,z0+2.35,edgeSetts);
   let a=[x0,-21,21,x1];for(let i=0;i+1<a.length;i++)tile(a[i],a[i+1],z0+2.35,z1,i===1?berthDry:yardPaving);
  }else if(Math.abs(w-111)<.001&&Math.abs(d-12)<.001){
   // 3.2m ground haul/service band matches the actual old z32.5 route.
   // Rest is resident/work court; all surfaces share the same top datum.
   tile(x0,x1,z0,30.90,residentPaving);tile(x0,x1,30.90,34.10,freightPaving);tile(x0,x1,34.10,z1,yardPaving);
  }else if(Math.abs(w-10.3)<.001){
   tile(x0,x1,z0,z1,freightPaving);
  }else box(x,y-.075,z,w,.15,d,grayQuay);
 }

 function stonePier(x,z,w,d,y,base,toe=false){
  const tide=Math.min(.70,Math.max(.16,y-.15-base)),marine=base<-2;
  // Marine gravity wall: recessed mortar behind tightly fitted cut stone.
  // Outer faces remain within the original vertical 116x9m / 10.3x26.5m
  // envelope. Nothing extends into the retained ferry/brow/boat sweep.
  if(marine){box(x,(base+y-.15)/2,z+.038,w,y-.15-base,d-.076,wetQuay);}
  else box(x,(base+y-.15)/2,z,w,y-.15-base,d,wetQuay);
  useSurface(x,z,w,d,y);
  if(marine){
   const P=[],C=[],UV=[],I=[],front=z-d/2,wallTop=y-.15;
   const sea=B?-2.45:-1.25,courses=Math.ceil((wallTop-base)/.44),H=(wallTop-base)/courses;
   // Low relief ashlar units, individually staggered/dressed, continuous
   // bearing on core. Each has bottom/top/side returns and recessed seams.
   function cutBlock(l,r,b,t,seed){
    const gap=.009,bevel=.019+noise2(seed*.61,7)*.010,depth=.042+.018*noise2(seed*1.31,18);
    l+=gap;r-=gap;b+=gap;t-=gap;
    if(r-l<.10||t-b<.05)return;
    const X=[l,r,r,l],Y=[b,b,t,t],k=P.length/3,shade=.87+.22*noise2(seed,7.4),damp=1-smooth(sea-.15,sea+.43,(t+b)*.5);
    // Back ring reaches inside structural core; front chamfer lies no
    // farther seaward than inherited wall (front). 2-mm tolerance inward.
    for(let layer=0;layer<2;layer++)for(let j=0;j<4;j++){
     const px=X[j]+(layer?(j===0||j===3?bevel:-bevel):0),py=Y[j]+(layer?(j<2?bevel:-bevel):0);
     P.push(px,py,front+(layer?.002:depth+.058));UV.push(px*.48,py*.48);
     C.push(shade*(1-.18*damp),shade*(1-.14*damp),shade*(1-.10*damp));
    }
    I.push(k+4,k+7,k+6,k+4,k+6,k+5);
    for(let j=0;j<4;j++){let n=(j+1)%4;I.push(k+j,k+n,k+4+n,k+j,k+4+n,k+4+j);}
   }
   for(let row=0;row<courses;row++){
    let left=x-w/2,xx=left,b=base+H*row,t=b+H,i=0;
    while(xx<x+w/2-.10){
     let size=.85+.72*noise2(i*.66+row*2.71,z*.18+3);
     if(i===0&&row%2===1)size*=.50;
     let next=Math.min(x+w/2,xx+size);if(x+w/2-next<.22)next=x+w/2;
     cutBlock(xx,next,b,t,i+row*127+z*.89);xx=next;i++;
    }
   }
   const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(P,3));geom.setAttribute('color',new T.Float32BufferAttribute(C,3));geom.setAttribute('uv',new T.Float32BufferAttribute(UV,2));geom.setIndex(I);geom.computeVertexNormals();
   let mat=(cache['__s6V17CoursedStone:'+f]||(cache['__s6V17CoursedStone:'+f]=(()=>{let a=splashQuay.clone();a.onBeforeCompile=splashQuay.onBeforeCompile;a.customProgramCacheKey=splashQuay.customProgramCacheKey;a.name='S6 V17 fitted marine ashlar';a.vertexColors=true;a.roughness=.91;return a;})()));
   const obj=mesh(geom,mat,'S6 V17 true fitted ashlar face');obj.userData.ep07V17S6='quay';
  }else{
   for(let xx=x-w/2+.36,i=0;xx<x+w/2-.12;){let l=Math.min(.72+.66*noise2(xx*.32+7,z*.27+i),x+w/2-xx);let hh=Math.min(.45,y-.16-base),off=.055+.017*noise2(xx*.21,z*.19);
    if(l>.11){box(xx+l*.5,y-.15-hh*.5,z-d/2-off*.45,l-.014,hh-.012,off,splashQuay);if(base<y-.65)box(xx+l*.5,y-.15-hh-(tide*.5),z-d/2-.02,l-.022,tide,.055,wetQuay);}
    xx+=l;i++;
   }
  }
  if(toe){
   // Real continuous marine pier side gravity toe and irregular block joins.
   // No widening of usable surface: highest point is below the existing slab.
   const sz0=z-d/2,sz1=z+d/2,N=Math.ceil(d/2.45),sea=B?-2.45:-1.25;
   const mat=cache.__s6StoneToeMat||(cache.__s6StoneToeMat=(()=>{let o=wetQuay.clone();o.name='S6 actual irregular stone side toe';o.vertexColors=true;o.roughness=.88;o.userData={...wetQuay.userData,ep07V10StoneToe:true};return o;})());
   for(const sg of [-1,1]){
    const P=[],UV=[],C=[],I=[];
    function add(X,Y,Z,t,j){
     P.push(X,Y,Z);UV.push(Z*.49,Y*.49);
     const salt=1-smooth(.06,.42,Math.abs(Y-sea)),damp=1-smooth(sea-.25,sea+.46,Y),tone=.88+.17*noise2(j*.67+sg*4,t*1.31);
     const c=new T.Color().setRGB(tone*(1-.20*damp),tone*(1-.14*damp),tone*(1-.10*damp)).lerp(new T.Color(0x9fa79a),salt*.17);
     C.push(c.r,c.g,c.b);
    }
    // Each cross section is a full tapered stone rib keyed into the existing
    // continuous seawall; a deep toe only below deck, not a detached rock.
    for(let j=0;j<=N;j++){
     const Z=sz0+d*j/N,fault=noise2(j*.82+sg*8,z*.11),rib=.18+.21*fault,outer=.44+.20*fault;
     const levels=[[w/2-.06,y-.18],[w/2+rib*.48,y-.45],[w/2+rib,Math.max(base+.18,sea-.27)],[w/2+outer,base],[w/2-.11,base]];
     for(let k=0;k<levels.length;k++)add(x+sg*levels[k][0],levels[k][1],Z,k,j);
    }
    const tri=(a,b,c)=>sg>0?I.push(a,b,c):I.push(a,c,b),stride=5;
    for(let j=0;j<N;j++)for(let k=0;k<stride;k++){let n=(k+1)%stride,a=j*stride+k,b=(j+1)*stride+k,c=(j+1)*stride+n,d=j*stride+n;tri(a,b,c);tri(a,c,d);}
    for(let k=1;k<stride-1;k++){tri(0,k,k+1);tri(N*stride,N*stride+k+1,N*stride+k);}
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(P,3));geom.setAttribute('uv',new T.Float32BufferAttribute(UV,2));geom.setAttribute('color',new T.Float32BufferAttribute(C,3));geom.setIndex(I);geom.computeVertexNormals();geom.computeBoundingSphere();
    const obj=mesh(geom,mat,'S6 real marine side stone toe');obj.userData.ep07V10StoneToe=true;
   }
  }
  for(let xx=x-w/2+3.2,i=0;xx<x+w/2-1;i++,xx+=3.2+1.65*noise2(i*.48+z*.09,x*.061+20))box(xx,y+.001,z,.011,.002,d,jointQuay);
  for(let zz=z-d/2+2.65,i=0;zz<z+d/2-.3;i++,zz+=2.65+1.4*noise2(i*.41+x*.05,z*.07+32))box(x,y+.001,zz,w,.002,.012,jointQuay);
 }
 stonePier(0,24.5,116,9,0,B?-3.2:-2.65);
 stonePier(0,35.1,111,12,.10,-.55);walk([0,0,29],[0,.10,41.1],5.0);stonePier(0,42.725,5,3.25,.10,-.55);
 // Shortened sea-side head: the real vessel's entire swept annulus is
 // inside R=417.0175m. At x≈44.85 the z=6.5m pier nose and masonry
 // relief lie outside by ~1.8m; do not put stone, guard or bollards into the route.
 let sx=B?-1:1,pierSeaEnd=6.5,pierLandEnd=33;
 // A contiguous paved industrial working court follows the actual curved
 // elevated path from side quay to unloading shed. Keep all verified stairs,
 // columns, rail head, independent staff path and warehouse thresholds.
 stonePier(sx*50,42.80,8.0,3.40,.12,-.48);
 stonePier(sx*47,46.75,14.0,4.50,.12,-.48);
 stonePier(sx*36.5,53.0,35.0,8.0,.12,-.48);
 // Actual warehouse circulation links. The previous 0.22m rear apron step
 // blocked both secondary warehouse and workshop entrances. All interfaces
 // now have a grounded, independently traversable service surface.
 stonePier(sx*30.734,45.05,3.8,7.9,.12,-.48);
 stonePier(-sx*16,45.8,4.8,9.4,.12,-.48);
 stonePier(sx*23.4,58.15,37.8,2.30,.16,-.48);
 stonePier(sx*24.45,65.275,3.45,11.95,.18,-.48);
 stonePier(sx*23,72.825,34,3.15,.22,-.48);
 stonePier(sx*50,(pierSeaEnd+pierLandEnd)/2,10.3,pierLandEnd-pierSeaEnd,.03,B?-3.2:-2.65,true);
 rail(sx*50-4.9,pierSeaEnd+.15,sx*50-4.9,30.8,.03);rail(sx*50+4.9,pierSeaEnd+.15,sx*50+4.9,30.8,.03);
 rail(sx*50-4.9,pierSeaEnd+.15,sx*50+4.9,pierSeaEnd+.15,.03);
 for(let z=pierSeaEnd+.70;z<30;z+=5.1){const sideBollard=bollard(sx*50-4.15,z,true);dockFenderAssembly(sx*50-4.15,z-.68,sideBollard);}
 // Separate dielectric marine paint / bare running head / oxide and concrete base.
 const coat=industrial('paint',0x4b6064,'S6 V9 weathered steel coat'),head=industrial('steel',0x899699,'S6 V9 bare steel rail head'),oxide=industrial('rust',0x6f5748,'S6 V9 marine oxide'),jamb=industrial('paint',0x536568,'S6 V9 dark painted framing'),
 wallCladding=industrial('paint',0x788480,'S6 V9 weathered sheet cladding'),wallPlinth=industrial('concrete',0x74827e,'S6 V9 cargo splash plinth');
 const yRail=13.82,railGauge=.69;
 const mix2=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
 function flat(a,b,yy,ww,hh,mat,extra=.035){const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.001)return;box((a[0]+b[0])*.5,yy,(a[1]+b[1])*.5,ww,hh,len+extra,mat,Math.atan2(dx,dz));}
 function footing(x,z){if(Math.abs(x-sx*50)<5.0&&z>=-1&&z<=33)return .03;if(z>=29.1&&z<=41.1&&Math.abs(x)<55.5)return .10;return Math.max(-.22,surface(x,z,false,true)?.y??-.22);}
 function column(x,z,base,top,sz=.48){const H=top-base;if(H<=0)return;portFootings.push([x,z,.51]);box(x,base+.13,z,.83,.26,.83,portFinish('footing',0x818882,'S6 V11 load-bearing concrete footing'));box(x,base+.30,z,.66,.09,.66,oxide);for(let dx of [-.24,.24])for(let dz of [-.24,.24])cyl(x+dx,base+.37,z+dz,.045,.065,head);box(x,(base+.345+top)*.5,z,.20,H-.345,sz,coat);for(let dx of [-.18,.18])box(x+dx,(base+.345+top)*.5,z,.10,H-.345,sz,coat);}
 // Straight industrial running beam is supported by eight paired,
 // fixed-base moment frames, not 32 repeated scaffold legs. Curve retains
 // the original four bearing legs because of the tangent transition.
 function portal(x,z,dx,dz,top=13.36,curvePoint=null){
  const len=Math.hypot(dx,dz);dx/=len;dz/=len;const nx=-dz,nz=dx,cross=2.02,deep=1.46,P=curvePoint||((side,end)=>[x+nx*cross*side+dx*deep*end,z+nz*cross*side+dz*deep*end]);
  if(!curvePoint){
   const A=P(-1,0),B=P(1,0),tieY=yRail+1.76;
   const anchorMat=portFinish('footing',0x8b8875,'S6 actual cast footing and base');
   const boxSteel=portFinish('coat',0x56625a,'S6 painted closed gantry column');
   for(let p of [A,B]){
    let base=footing(p[0],p[1]),H=top-base;
    portFootings.push([p[0],p[1],.60]);
    // Cast pier base, thick bolted sole plate, full 0.60m welded box
    // section up to the high crossbeam. Footprint is comparable to old.
    box(p[0],base+.20,p[1],.96,.40,.96,anchorMat);
    box(p[0],base+.43,p[1],.76,.06,.76,oxide);
    for(let u of [-.29,.29])for(let v of [-.29,.29])cyl(p[0]+u,base+.49,p[1]+v,.048,.07,head,12);
    box(p[0],base+.46+(H-.46)/2,p[1],.60,H-.46,.64,boxSteel);
    for(let y0 of [base+2.70,top-.80])box(p[0],y0,p[1],.63,.065,.67,head);
   }
   // Split crane runway head leaves exactly the original rope/gate
   // passage; the high complete tie connects both column heads.
   const l=mix2(A,B,.418),r=mix2(A,B,.582);
   for(let [u,v] of [[A,l],[r,B]]){flat(u,v,top-.18,.57,.44,boxSteel);flat(u,v,top+.035,.61,.10,head);}
   const p0=mix2(A,B,.213),p1=mix2(A,B,.787);
   for(let p of [p0,p1]){box(p[0],(top+.065+tieY)/2,p[1],.115,tieY-top-.065,.115,boxSteel);box(p[0],top+.095,p[1],.19,.072,.19,oxide);}
   flat(p0,p1,tieY,.20,.24,boxSteel);
   for(let side of [-1,1]){
    let p=P(side,0),q=P(side*.67,0);
    beam([p[0],top-1.24,p[1]],[q[0],top-.22,q[1]],.18,boxSteel,.26);

   }
   return;
  }
  let ps=[];for(let side of [-1,1])for(let end of [-1,1]){let p=P(side,end),b=footing(p[0],p[1]);ps.push({p,b,side,end});column(p[0],p[1],b,top);}
  // Crossheads over free cargo clearance; X-braces only in longitudinal support sides.
  for(let end of [-1,1]){
   // Split crosshead into real left/right rail seats, with a nominal 0.663m
   // longitudinal rope passage (minimum 0.628m after beam extensions).
   // The high portal tie carries the transverse connection above the trolley.
   const a=P(-1,end),b=P(1,end),l=mix2(a,b,.418),r=mix2(a,b,.582);
   for(let [u,vv] of [[a,l],[r,b]]){flat(u,vv,top-.18,.39,.36,coat);flat(u,vv,top+.035,.55,.10,head);}
   const p0=mix2(a,b,.213),p1=mix2(a,b,.787),y0=top+.065,y1=yRail+1.76;
   for(let p of [p0,p1]){box(p[0],(y0+y1)*.5,p[1],.115,y1-y0,.115,coat);box(p[0],y0+.035,p[1],.19,.072,.19,oxide);}
   flat(p0,p1,y1,.16,.18,coat);
  }
  for(let side of [-1,1]){const a=ps.find(q=>q.side===side&&q.end===-1),b=ps.find(q=>q.side===side&&q.end===1),lo=Math.max(a.b,b.b)+.4;
   flat(a.p,b.p,top-.20,.39,.36,coat);
   for(let k=0;k<3;k++){let y0=lo+(top-.5-lo)*k/3,y1=lo+(top-.5-lo)*(k+1)/3;beam([a.p[0],y0,a.p[1]],[b.p[0],y1,b.p[1]],.16,k%2?coat:oxide);beam([b.p[0],y0,b.p[1]],[a.p[0],y1,a.p[1]],.16,coat);flat(a.p,b.p,y1,.20,.18,coat);}
  }
 }
 // The 7m-radius curve has tangent-continuous rail heads; no disconnected crossing at the 90-degree joint.
 const R0=8,ccx=sx*42,ccz=44;let path=[[sx*50,11],[sx*50,44]];
 for(let i=1;i<=8;i++){let a=i*Math.PI/16;path.push([ccx+sx*R0*Math.cos(a),ccz+R0*Math.sin(a)]);}
 path.push([sx*10,52]);
 const railPath=off=>{const a=[[sx*(50+off),11],[sx*(50+off),44]];for(let i=1;i<=8;i++){let th=i*Math.PI/16;a.push([ccx+sx*(R0+off)*Math.cos(th),ccz+(R0+off)*Math.sin(th)]);}a.push([sx*10,52+off]);return a;};
 const left=railPath(-railGauge),right=railPath(railGauge);
 for(let railLine of [left,right])for(let i=1;i<railLine.length;i++){let a=railLine[i-1],b=railLine[i];flat(a,b,yRail-.45,.46,.78,coat);flat(a,b,yRail-.065,.24,.13,oxide);flat(a,b,yRail+.025,.115,.075,head);}
 // Short cross ties support the running rails; central slot remains open for the cable.
 for(let i=1;i<path.length;i++){let a=path[i-1],b=path[i],la=left[i-1],lb=left[i],ra=right[i-1],rb=right[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.5));for(let k=0;k<=n;k++){let t=k/n,l=mix2(la,lb,t),r=mix2(ra,rb,t);flat(l,mix2(l,r,.255),yRail-.38,.16,.26,coat);flat(mix2(l,r,.745),r,yRail-.38,.16,.26,coat);}}
 // One narrow maintenance catwalk beside the rail, not a massive floating road slab.
 const walkR=railPath(1.82),edgeR=railPath(2.40),innerR=railPath(1.23);
 function guard(a,b0){const len=Math.hypot(b0[0]-a[0],b0[1]-a[1]),n=Math.max(1,Math.ceil(len/3));for(let j=0;j<=n;j++){const p=mix2(a,b0,j/n);box(p[0],yRail+.26,p[1],.055,1.02,.055,coat);}for(let hh of [.30,.77])pipe([a[0],yRail+hh,a[1]],[b0[0],yRail+hh,b0[1]],.028,coat);}
 for(let i=1;i<walkR.length;i++){flat(walkR[i-1],walkR[i],yRail-.26,1.12,.13,jamb);const a=edgeR[i-1],b0=edgeR[i];if(i===1){guard(a,[a[0],34.10]);guard([b0[0],35.50],b0);}else guard(a,b0);guard(innerR[i-1],innerR[i]);}
 // Physical terminal stop: workers can reach the end segment, not walk off
 // a 13.625m drop. Rails finish in real structural buffers.
 guard([sx*10,53.23],[sx*10,54.4]);
 for(let z of [52-railGauge,52+railGauge]){box(sx*10.07,yRail+.20,z,.18,.44,.26,oxide);box(sx*10.18,yRail+.05,z,.42,.11,.22,head);}
 for(let z of [15,25,36,42])portal(sx*50,z,0,1);
 const curvCum=[0];for(let i=1;i<path.length;i++)curvCum.push(curvCum[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
 const curveMid=curvCum[5],samplePortal=(s,off)=>{let i=0;while(i<path.length-2&&s>curvCum[i+1])i++;const t=(s-curvCum[i])/(curvCum[i+1]-curvCum[i]),r=railPath(off);return mix2(r[i],r[i+1],t);};
 portal(ccx+sx*R0/Math.sqrt(2),ccz+R0/Math.sqrt(2),-sx,1,13.36,(side,end)=>samplePortal(curveMid+end*1.46,-sx*2.02*side));
 for(let u of [10,20,31,40])portal(sx*u,52,1,0);
 // Four switchback service stair flights give the narrow catwalk a reachable maintenance route.
 const stairX=[sx*53.55,sx*55.30],startZ=35.5,endZ=40.9,topY=yRail-.195,baseY=Math.max(.10,footing(stairX[0],startZ)),flightH=(topY-baseY)/4;
 // The actual switchback and curved outer rail, anchored to finished
 // tread/landing coordinates rather than a camera jump to the top.
 const s6StairRoute=[[sx*48.75,.10,32.5],[stairX[0],baseY,32.5],[stairX[0],baseY,startZ-.18],[stairX[0],baseY,startZ]];

 for(let x of [sx*52.85,sx*56.0])for(let z of [startZ-1.1,endZ+1.1])column(x,z,footing(x,z),topY,.40);
 for(let k=0;k<4;k++){const x=stairX[k%2],zA=k%2?endZ:startZ,zB=k%2?startZ:endZ,yA=baseY+flightH*k,yB=yA+flightH,n=Math.ceil(flightH/.18),dz=(zB-zA)/n;
  for(let j=0;j<n;j++)box(x,yA+(j+1)*flightH/n-.065,zA+(j+.5)*dz,1.22,.13,Math.abs(dz)+.018,jamb);
  for(let a of [-1,1]){beam([x+a*.54,yA-.12,zA],[x+a*.54,yB-.12,zB],.13,coat,.18);pipe([x+a*.60,yA+1.0,zA],[x+a*.60,yB+1.0,zB],.032,coat);for(let j=0;j<=n;j+=5)box(x+a*.60,yA+flightH*j/n+.50,zA+(zB-zA)*j/n,.045,1.0,.045,coat);}
  const next=k===3?sx*51.82:stairX[(k+1)%2],min=Math.min(x,next)-.64,max=Math.max(x,next)+.64,dir=Math.sign(zB-zA),zL=zB+dir*.70;box((min+max)/2,yB-.08,zL,max-min,.16,1.40,jamb);
  s6StairRoute.push([x,yB,zB],[x,yB,zL],[next,yB,zL]);
  if(k!==3)s6StairRoute.push([next,yB,zB]);

  // Far edge guarded, incoming/outgoing stair thresholds stay physically open.
  // The last level's real catwalk continues toward the sea as well as the
  // curved rail. Leave its 1.12m longitudinal opening clear; keep the
  // remaining outer staircase fall-protection rail and both edge guards.
  if(k===3){const edge=sx*52.40;
   if(sx>0)pipe([edge,yB+1,zL+dir*.65],[max,yB+1,zL+dir*.65],.035,coat);
   else pipe([min,yB+1,zL+dir*.65],[edge,yB+1,zL+dir*.65],.035,coat);
  }else pipe([min,yB+1,zL+dir*.65],[max,yB+1,zL+dir*.65],.035,coat);
  for(const edge of [min,max])if(k!==3||Math.abs(edge-sx*51.82)>1){pipe([edge,yB+1,zL-.65],[edge,yB+1,zL+.65],.035,coat);box(edge,yB+.50,zL+dir*.62,.045,1,.045,coat);}
  flat([sx*52.85,zL],[sx*56.0,zL],yB-.22,.18,.30,coat);
 }
 // Maintenance access roof: no invented storeys. Cantilever frame bears
 // onto extensions of the OUTER existing stair tower posts, leaves the
 // catwalk rail/last landing and actual hoist envelope open.
 const roofSteel=portFinish('coat',0x596f72,'S6 V17 maintenance tower steel');
 const roofSheet=portFinish('wall',0x718280,'S6 V17 maintenance weather shield');
 const roofLo=16.18,roofHi=16.77;
 for(const Z of [startZ-1.1,endZ+1.1]){
  box(sx*56.0,(topY+roofHi)/2,Z,.18,roofHi-topY,.23,roofSteel);
  box(sx*56.0,topY+.065,Z,.40,.13,.40,head);
  beam([sx*56.0,roofHi-.25,Z],[sx*52.42,roofLo+.06,Z],.16,roofSteel,.24);
  beam([sx*56.0,roofHi-1.50,Z],[sx*52.42,roofLo+.03,Z],.12,roofSteel);
 }
 for(const U of [52.45,54.22,56.0]){
  const yy=mix(roofLo,roofHi,(U-52.42)/(56.0-52.42));
  beam([sx*U,yy,34.07],[sx*U,yy,42.32],.10,roofSteel,.14);
 }
 const roofPts=[sx*52.4,roofLo,34.0,sx*56.6,roofHi+.10,34.0,sx*56.6,roofHi+.10,42.4,sx*52.4,roofLo,42.4];
 // Double-skin actual weather sheet with thickness, edge gutter on low side.
 const rg0=new T.BufferGeometry();let rp=[...roofPts,...roofPts.map((v,i)=>i%3===1?v+.085:v)];
 rg0.setAttribute('position',new T.Float32BufferAttribute(rp,3));rg0.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],2));rg0.setIndex(sx>0?[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]:[0,2,1,0,3,2,4,5,6,4,6,7,0,5,4,0,1,5,1,6,5,1,2,6,2,7,6,2,3,7,3,4,7,3,0,4]);
 rg0.computeVertexNormals();const canopy=mesh(rg0,roofSheet,'S6 V17 actual stair tower shelter');
 canopy.userData.ep07V17S6='canopy';
 box(sx*52.40,roofLo-.05,38.20,.14,.14,8.4,roofSteel);
 // Drains at outer rear post rather than onto the protected stairs.
 pipe([sx*52.4,roofLo-.1,42.3],[sx*56.4,roofLo-.58,42.3],.048,roofSteel);
 pipe([sx*56.4,roofLo-.58,42.3],[sx*56.4,.31,42.3],.048,roofSteel);
 // Real static cargo bucket on the elevated side path; not the game evidence trolley.
 let bx0=sx*50,bz0=B?26:30,by=yRail;
 if(window.EP07CargoDemo?.create){
  cargoDemo=EP07CargoDemo.create({THREE:T,parent:g,side:sx,path,left,right,yRail,gauge:railGauge,sourceZ:bz0,materials:{coat,head,oxide,wood:m.wood,darkwood:m.darkwood,rubber:m.rubber,skip:industrial('paint',0x78817c,'S6 V9 oxidized skip movable wall')}});
 }else{
 // Legacy fallback for old offline geometry-only tools without cargo-demo.js.
 // The production pack must include EP07CargoDemo and verify demoReady.
 const wheelX=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
 for(let dx of [-railGauge,railGauge])for(let dz of [-.61,.61]){inst(cyGeo,head,bx0+dx,by+.2975,bz0+dz,.235,.12,.235,wheelX);box(bx0+dx,by+.45,bz0+dz,.31,.20,.37,oxide);}
 box(bx0,by+.51,bz0,1.75,.22,1.53,coat);box(bx0,by+.20,bz0,.43,.36,.76,oxide);
 // Two bearing blocks carry one cable drum between real running wheels.
 const spoolQ=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
 for(let u of [-.48,.48]){box(bx0+u,by+.71,bz0,.18,.34,.56,coat);inst(cyGeo,head,bx0+u,by+.93,bz0,.29,.07,.29,spoolQ);}
 inst(cyGeo,oxide,bx0,by+.93,bz0,.21,.85,.21,spoolQ);for(let i=0;i<10;i++)inst(cyGeo,head,bx0-.36+i*.08,by+.93,bz0,.218,.016,.218,spoolQ);
 box(bx0,by+.07,bz0,.38,.17,.42,head);
 const cupY=9.12,topW=2.80,topD=2.10,baseW=1.75,baseD=1.35,dep=1.54;
 // Open tapered skip: actual floor and side plates, no solid cube.
 box(bx0,cupY-dep+.09,bz0,baseW,.16,baseD,oxide);
 let pts=[],ind=[];function sideWall(a,b,c,d){let i=pts.length/3;for(let v of [a,b,c,d])pts.push(...v);ind.push(i,i+1,i+2,i,i+2,i+3);}
 let tb=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[bx0+a*topW/2,cupY,bz0+b*topD/2]),bb=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[bx0+a*baseW/2,cupY-dep,bz0+b*baseD/2]);
 for(let i=0;i<4;i++){const k=(i+1)%4;sideWall(tb[i],tb[k],bb[k],bb[i]);beam(tb[i],tb[k],.09,head,.12);beam(bb[i],bb[k],.11,coat);beam(tb[i],bb[i],.115,coat);}
 let cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(pts,3));cg.setIndex(ind);cg=cg.toNonIndexed();cg.computeVertexNormals();let uv=[];for(let i=0;i<cg.attributes.position.count;i++){let x=cg.attributes.position.getX(i),y=cg.attributes.position.getY(i),z=cg.attributes.position.getZ(i);uv.push((Math.abs(x-bx0)>Math.abs(z-bz0)?z:x)*.5,y*.5);}cg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const cupMat=industrial('paint',0x78817c,'S6 V9 oxidized skip wall');cupMat.side=T.DoubleSide;mesh(cg,cupMat,'V6 static cargo skip actual open shell');
 for(let dx of [-1,1])for(let dz of [-1,1])pipe([bx0+dx*topW*.40,cupY,bz0+dz*topD*.40],[bx0+dx*.29,cupY+1.24,bz0+dz*.25],.023,head);
 box(bx0,cupY+1.27,bz0,.68,.14,.60,coat);
 // Quayside loaded pallet beneath the parked skip is the beginning of the work chain.
 for(let dx of [-.56,.56])box(bx0+dx,.10,bz0,.16,.14,1.05,m.darkwood);
 box(bx0,.23,bz0,1.58,.12,1.16,m.wood);box(bx0,.56,bz0,1.29,.54,.91,oxide);
 for(let dx of [-.14,.14])pipe([bx0+dx,cupY+1.30,bz0],[bx0+dx,by+.08,bz0],.016,head);
 }
 // Existing working source operator pedestal gains only a real
 // sheltered station, on the OUTSIDE of its true cargo envelope. Two
 // posts and cantilever roof provide weather protection while the load,
 // crane wheel, rail, gates and staff path remain in their original places.
 {
  const uz=sx*53.78,z0=bz0-3.30+(B?0:.50),base=.03,frontU=51.90,backU=54.42;
  const frame=portFinish('coat',0x5d6358,'S6 source operator shelter steel'),
    sheet=portFinish('wall',0x899185,'S6 source shelter weather seam sheet'),
    foot=portFinish('footing',0x959286,'S6 source shelter foundation');
  for(let z of [z0-1.48,z0+1.48]){
   box(uz,base+.16,z,.55,.32,.54,foot);
   box(uz,base+.34,z,.38,.045,.38,head);
   box(uz,(base+.36+3.25)/2,z,.17,3.25-base-.36,.22,frame);
   beam([uz,3.18,z],[sx*frontU,2.88,z],.13,frame,.18);
   beam([uz,2.56,z],[sx*frontU,2.88,z],.08,frame,.12);
  }
  // Flat folded sheet has 300mm real slope and roof thickness.
  const rz=[z0-1.69,z0+1.69],roofA=[sx*frontU,2.91],roofB=[sx*backU,3.31];
  for(let j=0;j<5;j++){
   const a=rz[0]+j*(rz[1]-rz[0])/5,b=a+(rz[1]-rz[0])/5;
   beam([roofA[0],roofA[1],(a+b)/2],[roofB[0],roofB[1],(a+b)/2],.075,sheet,b-a+.012);
  }
  // Partial side windbreak only at outer boundary, with true waist
  // height and no artificial wall across the worker's approach.
  box(uz,base+.70,z0,.075,1.34,2.96,frame);
  for(let z of [z0-1.42,z0,z0+1.42])box(uz,1.90,z,.11,1.1,.055,frame);
  // Low gutter drains at one outer footing, not onto the moving load.
  box(sx*frontU,2.85,z0,.12,.10,3.38,frame);
  pipe([sx*frontU,2.85,z0+1.61],[uz,2.72,z0+1.61],.035,head);
  pipe([uz,2.72,z0+1.61],[uz,.20,z0+1.61],.035,head);
  anchors.sourceOperatorShelter={center:[sx*52.3,base,z0],roof:[frontU,backU,2.91,3.31],entrance:[sx*52.8,base,z0-1.90],clearCargoSide:51.40,
    // Actual continuous route around the measured active load sweep.
    serviceRoute:(B?[[47.8,23.8],[48.2,23.8],[48.2,23.4],[48.6,23.4],[48.6,21.6],[52.8,21.6],[52.8,22.6]]:[[47.8,27.8],[47.2,27.8],[47.2,24.2],[52.8,24.2],[52.8,26.6]]).map(p=>[sx*p[0],base,p[1]])};
   // Subordinate painted pedestrian border follows physical verified
   // approach; no rails or raised obstacles in the cargo working court.
   const paint=portFinish('joint',0xb3a478,'S6 lightly worn source safe walkway paint');
   const route=anchors.sourceOperatorShelter.serviceRoute;for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],dx=b[0]-a[0],dz=b[2]-a[2],L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L;
    for(let j=0;j<Math.floor(L/.65);j++)for(let s of [-1,1]){
     let t=(j+.5)*.65/L;box(mix(a[0],b[0],t)+nx*s*.43,.0308,mix(a[2],b[2],t)+nz*s*.43,.042,.0016,.38,paint,Math.atan2(dx,dz));
    }
   }
 }
 // Compact terminal unloading court beneath the actual elevated rail.
 // A single hanging skip can travel the connected rail from side quay toward
 // this pad; the receiving deck and warehouse opening align, no detached
 // second decorative transfer bridge or distant isolated hoist.
 const tx=sx*(cargoDemo?14.4:14),loadZ=52,doorX=sx*8.86;
 stonePier(sx*13,55.0,12.0,10.0,.12,-.35);
 walk([sx*13,.10,40.95],[sx*13,.12,50.0],3.2,false);
 walk([sx*12.4,.12,50],[sx*12.4,.12,55.45],2.25,false);walk([sx*12.4,.12,55.45],[doorX,.12,57.65],2.45,false);
 if(!cargoDemo){for(let dx of [-.92,.92]){box(tx+dx,.18,loadZ,.20,.12,.72,coat);box(tx+dx,.25,loadZ,.34,.05,.80,head);}
 box(tx,.28,loadZ,1.9,.10,1.3,m.darkwood);for(let dx of [-.65,.65])box(tx+dx,.19,loadZ,.18,.12,1.32,m.wood);}
 // Clear marked unloading rectangle; freight load may occupy it without
 // sacrificing the separate 2.65m staff/warehouse walkway.
 anchors.cargoTerminal={railEnd:[sx*10,yRail,52],unload:[tx,.12,loadZ],warehouseDoor:[doorX,.20,59],demoReady:!!cargoDemo,demoDuration:cargoDemo?.duration??0,sourceTable:[sx*50,.03,bz0-3.05],receipt:[sx*8.86,.24,65.90],cartPark:[sx*8.86,.24,64.05],access:[ [sx*13,.10,40.95],[sx*13,.12,50],[sx*12.4,.12,50],[sx*12.4,.12,55.45],[doorX,.12,57.65] ]};
 // Industrial loading hall: honest clear cargo apertures, deepset shutters, concrete splash zone.
 const cargoGlass=M('v6CargoClearGlass',0x93a7a5,null,.24,.04);
 cargoGlass.name='V6 cargo hall translucent clerestory';cargoGlass.transparent=true;cargoGlass.opacity=.43;cargoGlass.depthWrite=false;
 const hallFloor=portFinish('warehouse',0x999a94,'S6 dry floated industrial warehouse concrete');
 // Dedicated warehouse envelope finishes: no dark random rust map in the
 // interior, no shared coastal rock or stone-wall texture. Formwork/seams
 // follow actual local metres and runoff falls vertically from the exterior.
 function cargoWallSurface(sheet){
  const mat=new T.MeshStandardMaterial({name:sheet?'S6 formed sheet cladding restrained runoff':'S6 interior cast concrete formwork',color:sheet?0x939f9d:0xa5a7a1,roughness:sheet?.74:.88,metalness:sheet?.035:0});
  mat.userData={ep07PBR:'warehouseEnvelopeV16',ep07Texture:'warehouseEnvelopeV16',physicalTile:true};
  mat.onBeforeCompile=sh=>{
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCW,vCWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 cwp=vec4(position,1.);vec3 cwn=normal;\n#ifdef USE_INSTANCING\n cwp=instanceMatrix*cwp;cwn=mat3(instanceMatrix)*cwn;\n#endif\nvCW=cwp.xyz;vCWN=normalize(cwn);');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vCW,vCWN;
 float cwH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float cwN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cwH(i),cwH(i+vec2(1,0)),f.x),mix(cwH(i+vec2(0,1)),cwH(i+vec2(1,1)),f.x),f.y);}
 `).replace('#include <map_fragment>',`
 vec2 u=abs(vCWN.z)>abs(vCWN.x)?vCW.xy:vCW.zy;
 float px=max(length(dFdx(u)),length(dFdy(u)));
 float micro=1.-smoothstep(.012,.09,px),mid=1.-smoothstep(.12,.58,px);
 float grain=mix(.5,cwN(u*34.+8.),micro);
 float wallTone=.94+.13*(cwN(u*.37+21.)-.5)+.11*(grain-.5);
 float damp=(1.-smoothstep(.22,.92,vCW.y))*.15;
 `+(sheet?`
 float panel=floor(u.x/.66),U=fract(u.x/.66),S=cwH(vec2(panel,9.3));
 float panelTone=.94+.12*(S-.5);
 float track=(1.-smoothstep(.02,.09,abs(U-(.17+.66*S))))*smoothstep(.30,.76,cwN(vec2(panel*.74,u.y*.29)))*mid;
 float seam=(1.-smoothstep(.006,.026,abs(U-.5)))*mid;
 diffuseColor.rgb*=wallTone*panelTone*(1.-.11*track-.045*seam-damp);
 `:`
 // Low-contrast 1.20m cast lift lines and tiny regular tie holes;
 // no all-over square stains or fabricated erosion.
 float seam=(1.-smoothstep(.004,.012,abs(fract((u.y-.24)/1.20+.5)-.5)*1.20))*mid;
 vec2 tie=vec2(fract(u.x/1.20)-.5,fract((u.y-.31)/1.20)-.5)*1.20;
 float bolt=(1.-smoothstep(.010,.023,length(tie)))*micro;
 float pores=smoothstep(.79,.96,grain)*micro;
 diffuseColor.rgb*=wallTone*(1.-.13*seam-.20*bolt-.065*pores-damp);
 `));
  };
  mat.customProgramCacheKey=()=>sheet?'EP07WarehouseSheetV16':'EP07WarehouseConcreteV16';
  return mat;
 }
 const hallSheet=cargoWallSurface(true),hallConcrete=cargoWallSurface(false);
 hallSheet.color.setHex(0xb0ab96);hallSheet.name='S6 main receiving hall warm weathered enamel';
 hallConcrete.color.setHex(0xb2ae9e);
 const secondarySheet=cargoWallSurface(true);secondarySheet.color.setHex(0x8d9a8e);secondarySheet.name='S6 secondary stores muted sage enamel';
 const warehouseRoof=portFinish('wall',0x5f6e62,'S6 primary roof aged folded galvanized sheet'),
  secondaryRoof=portFinish('wall',0x68766b,'S6 secondary stores aged folded galvanized sheet');


 function cargoHall(x,z,ww,dd,H,y){
  // Exact same slab and top levels (.24/.26 m), only correct the physically
  // present floor material. Legacy #778785 was picked up by PhotoRock on
  // every slab and appeared as a giant rock cliff inside the warehouse.
  foundation(x,z,ww,dd,y+.02);box(x,y-.03,z,ww+.2,.14,dd+.2,hallFloor);
  let front=z-dd*.5,doors=[x-ww*.23,x+ww*.23],doorW=Math.min(4.1,ww*.25),doorH=3.95;
  const shell=Math.abs(x-sx*13)<1?hallSheet:secondarySheet;
  const wy=y+H*.85,wh=.76,vw=ww*.067,winXs=Array.from({length:7},(_,i)=>x-ww*.37+i*ww*.12);
  // Lower wall retains every original door aperture. Separate clerestory band carries
  // seven true holes above the doorway lintels, even when their X ranges overlap.
  openWall(x-ww/2,x+ww/2,y,wy-wh/2,front,.19,shell,doors.map(c=>[c-doorW/2,c+doorW/2,y+.04,y+doorH]));
  let panels=[[x-ww/2,doors[0]-doorW/2],[doors[0]+doorW/2,doors[1]-doorW/2],[doors[1]+doorW/2,x+ww/2]];
  for(let [a,b] of panels)if(b-a>.18){box((a+b)/2,y+.28,front-.102,b-a,.56,.09,wallPlinth);for(let X=a+.25;X<b-.18;X+=.66)box(X,(y+.58+wy-wh/2)/2,front-.117,.045,wy-wh/2-y-.58,.048,jamb);}
  for(let X=x-ww/2+.25;X<x+ww/2-.20;X+=.66){box(X,(y+doorH+.08+wy-wh/2)/2,front-.116,.045,Math.max(.06,wy-wh/2-y-doorH-.08),.048,jamb);}
  openWall(x-ww/2,x+ww/2,wy-wh/2,wy+wh/2,front,.19,jamb,winXs.map(c=>[c-vw/2,c+vw/2,wy-wh/2,wy+wh/2]));
  box(x,(wy+wh/2+y+H)/2,front,ww,y+H-wy-wh/2,.19,jamb);
  const back=z+dd*.5,backDoor=x-ww*.225;openWall(x-ww*.5,x+ww*.5,y,y+H,back,.18,hallConcrete,[[backDoor-1.9,backDoor+1.9,y+.04,y+3.84]]);
  for(let a of [-1,1])box(backDoor+a*1.9,y+1.92,back+.025,.21,3.84,.24,coat);box(backDoor,y+3.84,back+.02,4.0,.24,.26,coat);box(backDoor,y-.01,back+1.03,4.1,.10,2.20,grayQuay);
  for(let sign of [-1,1]){
   const X=x+sign*ww*.5,sy=y+H*.74,sh=.82,sw=dd*.58,lo=sy-sh/2,hi=sy+sh/2;
   // Real side wall below/above and end jambs around the glazed opening.
   box(X,(y+lo)/2,z,.20,lo-y,dd,hallConcrete);box(X,(hi+y+H)/2,z,.20,y+H-hi,dd,hallConcrete);
   for(const end of [-1,1])box(X,sy,z+end*(dd+sw)/4,.20,sh,(dd-sw)/2,hallConcrete);
   // Glass occupies the centre of the 200-mm wall, with physically inset rail and mullions.
   box(X,sy,z,.022,sh-.08,sw-.08,cargoGlass);
   for(const yy of [lo+.025,hi-.025])box(X,yy,z,.065,.05,sw,coat);
   for(let i=0;i<=4;i++)box(X,sy,z+(i/4-.5)*(sw-.05),.065,sh,.05,coat);
   box(X+sign*.05,y+H*.83,z,.075,.08,dd*.62,coat);box(X,y+.25,z,.29,.50,dd,wallPlinth);
  }
  for(let c of doors){for(let a of [-1,1]){box(c+a*doorW*.5,y+doorH*.5,front-.015,.21,doorH,.24,coat);box(c+a*(doorW*.5+.1),y+.28,front-.24,.22,.56,.25,oxide);}
   box(c,y+doorH,front-.03,doorW+.4,.27,.32,coat);
   // Upper seated shutter slats, bottom remains an actual open 2.8m aperture.
   box(c,y+3.55,front+.17,doorW-.06,.79,.085,oxide);for(let j=0;j<4;j++)box(c,y+3.23+j*.20,front+.113,doorW-.10,.045,.045,coat);
   if(!(cargoDemo&&Math.abs(c-doorX)<.001))box(c,y-.01,front-1.10,doorW+.35,.10,2.35,grayQuay);}
  for(const xx of winXs){
   box(xx,wy,front,vw-.08,wh-.08,.022,cargoGlass);
   for(const yy of [wy-wh/2+.025,wy+wh/2-.025])box(xx,yy,front,vw,.05,.065,coat);
   for(const dx of [-vw/2+.025,0,vw/2-.025])box(xx+dx,wy,front,.05,wh,.065,coat);
  }
  for(let sign of [-1,1])for(let a of [-1,1]){box(x+sign*ww*.34,y+H*.5,z+a*dd*.30,.23,H,.22,coat);box(x+sign*ww*.34,y+.15,z+a*dd*.30,.38,.30,.38,m.concrete);}
  // Two actual folded industrial sheet slopes, spanning onto the
  // existing concrete walls, columns and steel roof trusses. Replace
  // generic residential roof edge/wood rafters; no new occupied storey.
  const sheetRoof=Math.abs(x-sx*13)<1?warehouseRoof:secondaryRoof,E=y+H,R=dd*.11,U=ww*.5+.38,V=dd*.5+.33;
  const truss=portFinish('coat',0x59696a,'S6 genuine galvanized warehouse truss');
  const fold=portFinish('head',0x9da6a0,'S6 industrial weather folded seams');
  for(let side of [-1,1]){
   const A=new T.Vector3(x,E,z+side*V),B=new T.Vector3(x,E+R,z),D=B.clone().sub(A),L=D.length(),Q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),D.clone().normalize()),C=A.clone().lerp(B,.5);
   inst(bx,sheetRoof,C.x,C.y+.046,C.z,2*U,.092,L,Q);
   for(let k=1;k<Math.ceil(2*U/.72);k++){let X=x-U+k*2*U/Math.ceil(2*U/.72);beam([X,E+.098,z+side*V],[X,E+R+.098,z],.021,fold,.032);}
   // Roof falls to eave; box section gutter lies beyond the wall, protects
   // real cargo access. Exterior rib below sheet stops before clerestory.
   box(x,E-.045,z+side*(V-.02),2*U,.09,.14,truss);
   beam([x-U,E-.18,z+side*dd*.5],[x+U,E-.18,z+side*dd*.5],.20,truss,.22);
   for(let v of [dd*.22,dd*.39])beam([x-U,E+R*(1-v/V)-.15,z+side*v],[x+U,E+R*(1-v/V)-.15,z+side*v],.12,truss,.15);
  }
  beam([x-U,E+R-.11,z],[x+U,E+R-.11,z],.14,truss,.18);
  beam([x-U,E+R+.11,z],[x+U,E+R+.11,z],.10,fold,.20);
  // Closed industrial gable infill below sloping sheet, on actual end
  // walls (NOT outside overhang): weather cannot enter an accidental
  // open triangular hole. Real 140mm shell thickness.
  const lip=R*(1-dd*.5/V),pts0=new T.Shape();
  pts0.moveTo(-dd*.5,0);pts0.lineTo(dd*.5,0);pts0.lineTo(dd*.5,lip);pts0.lineTo(0,R);pts0.lineTo(-dd*.5,lip);pts0.closePath();
  const gableG=new T.ExtrudeGeometry(pts0,{depth:.14,bevelEnabled:false,steps:1});gableG.translate(0,0,-.07);gableG.rotateY(Math.PI*.5);
  for(const side of [-1,1]){const ob=mesh(gableG,shell,'S6 sealed folded-sheet industrial gable');ob.position.set(x+side*ww*.5,E,z);}

  // Two full trusses aligned over the already real interior columns,
  // with knee/web members on their structural bearings. The open floor
  // still serves cargo and workers; all new members are above 5.5m.
  for(let X of [x-ww*.34,x+ww*.34]){
   const bottom=E-.65,ridge=E+R-.12,outer=dd*.5-.14,inner=dd*.30;
   beam([X,bottom,z-outer],[X,bottom,z+outer],.18,truss,.21);
   for(let side of [-1,1]){
    beam([X,E-.12,z+side*outer],[X,ridge,z],.17,truss,.22);
    beam([X,bottom,z+side*inner],[X,ridge,z],.105,truss,.14);
    beam([X,bottom,z+side*inner],[X,E-.12+(R)*(1-inner/V),z+side*inner],.11,truss,.14);
   }
   beam([X,bottom,z],[X,ridge,z],.11,truss,.15);
  }
  // Same original RNG draws for crates; no random placement changes beyond this static hall.
  crateStack(x-ww*.38,z+dd*.24,y,2);
 }
 cargoHall(sx*13,65,18,12,7.8,.20);cargoHall(sx*34,64.0,14.2,10.5,6.2,.22);
 // V17 connected covered dispatch/receiving frontage, not duplicate rail
 // or moving machinery. Four real posts on the verified unloading slab,
 // longitudinal trusses above the free cart sweep, and rear cleats fixed
 // to solid parts of the existing two warehouse walls. Central service
 // lane u24.45 stays open below and both existing clerestories remain clear.
 {
  const root=new T.Group();root.name='S6 continuous covered receiving court';g.add(root);
  const frameMat=portFinish('coat',0x59696a,'S6 receiving court weathered steel'),roofMat=portFinish('wall',0x78817c,'S6 receiving court seam roof');
  const footMat=portFinish('footing',0x85867c,'S6 receiving court real concrete pads');
  const G=new T.BoxGeometry(1,1,1),records=new Map(),base=.12,zFront=55.1,zBack=58.73,posts=[6.75,20.9,27.8,39.2],minU=5.00,maxU=41.45;
  const H=u=>mix(4.60,3.97,smooth(21.75,27.25,u));
  const B0=u=>H(u)+.82; // main 5.42m rear, secondary 4.79m rear
  const P=(u,y,z)=>[sx*u,y,z];
  function item(m,p,d,q=new T.Quaternion()){
   let a=records.get(m);if(!a){a=[];records.set(m,a);}
   a.push(new T.Matrix4().compose(new T.Vector3(...p),q,new T.Vector3(...d)));
  }
  function block(u,y,z,w,h,d,m=frameMat){item(m,P(u,y,z),[w,h,d]);}
  function rb(A,B,w,d=w,m=frameMat){
   const aa=new T.Vector3(...P(...A)),bb=new T.Vector3(...P(...B)),v=bb.clone().sub(aa),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());
   item(m,aa.add(bb).multiplyScalar(.5).toArray(),[w,v.length(),d],q);
  }
  // A single open freight court roof: four distinct bearing posts with
  // base plates + bolts. No front member interferes with real cart turn.
  for(let u of posts){
   const top=H(u)-.20;
   // First post is outside the cargo slab's western edge to retain
   // real cart-turn clearance. Deep pad samples actual local bedrock.
   const groundMin=Math.min(...[-.25,.25].flatMap(dx=>[-.25,.25].map(dz=>surface(sx*(u+dx),zFront+dz,false,true)?.y??-.20)));
   const padBottom=Math.min(base,groundMin-.12);
   block(u,(padBottom+base+.17)/2,zFront,.51,base+.17-padBottom,.51,footMat);
   block(u,base+.190,zFront,.41,.04,.41,head);
   block(u,(base+.21+top)/2,zFront,.25,top-(base+.21),.28);
   for(let x of [-.15,.15])for(let z of [-.15,.15])block(u+x,base+.22,zFront+z,.063,.045,.063,oxide);
   // Genuine diagonal knee braces above head level to the truss.
   for(let sign of [-1,1])rb([u,top-.72,zFront],[u+sign*.70,H(u+sign*.70)-.16,zFront],.095,.13);
  }
  // Continuous front longitudinal triangulated truss, no extra overhead
  // cargo track. Typical 6.9–13.55m spans, open lattice for sight and airflow.
  const breaks=[minU,...posts,maxU];
  for(let i=1;i<breaks.length;i++){
   const a=breaks[i-1],b=breaks[i],N=Math.max(1,Math.ceil((b-a)/1.8));
   for(let off of [-.13,-.61])rb([a,H(a)+off,zFront],[b,H(b)+off,zFront],.17,.21);
   for(let j=0;j<N;j++){let u=mix(a,b,j/N),v=mix(a,b,(j+1)/N);
    rb([u,H(u)-.61,zFront],[v,H(v)-.13,zFront],.085,.12,oxide);
    rb([u,H(u)-.61,zFront],[u,H(u)-.13,zFront],.09,.13);
   }
  }
  // Rear horizontal member is held by actual warehouse solid jambs.
  // Main warehouse geometry ends at z59; secondary at z58.75. The 
  // unobstructed between-warehouses passage receives only the high beam.
  for(const [u,zWall] of [[5.12,59],[13.0,59],[21.30,59],[27.65,58.75],[34.0,58.75],[40.48,58.75]]){
   const Y=B0(u)-.19;
   block(u,Y,zWall-.14,.46,.56,.10,head);
   rb([u,Y-.22,zWall-.18],[u,Y+.03,zBack-.21],.12,.17);
   block(u,Y,zBack-.08,.23,.19,.18);
  }
  for(let i=1;i<breaks.length;i++){let a=breaks[i-1],b=breaks[i];
   rb([a,B0(a)-.14,zBack],[b,B0(b)-.14,zBack],.21,.21);
  }
  const rafters=[minU];for(let u=minU+2.8;u<maxU-.75;u+=2.8)rafters.push(u);rafters.push(maxU);
  for(let u of rafters){
   const yAt=z=>mix(H(u),B0(u),cl((z-54.83)/(58.91-54.83),0,1));
   const A=zFront-.18,B=zBack+.08;
   // Seat the 220mm rafter below the real sheet underside; no beam
   // pokes through the metal roof in the oblique camera.
   rb([u,yAt(A)-.105,A],[u,yAt(B)-.105,B],.13,.22);
  }
  // True thin sloped roof; stepped in height across the physical gap,
  // keeping both original high windows unobstructed. Closed solid sheet.
  const roofN=Math.ceil((maxU-minU)/.75),P0=[],UV=[],I=[];
  for(let j=0;j<=roofN;j++){let u=mix(minU,maxU,j/roofN);
   for(let [y,z] of [[H(u),54.83],[B0(u),58.91],[H(u)+.08,54.83],[B0(u)+.08,58.91]]){P0.push(...P(u,y,z));UV.push(u*.45,z*.45);}
  }
  function tri(a,b,c){if(sx>0)I.push(a,b,c);else I.push(a,c,b);}
  for(let i=0;i<roofN;i++){let a=i*4,b=(i+1)*4;
   tri(a,b,b+1);tri(a,b+1,a+1);
   tri(a+2,b+3,b+2);tri(a+2,a+3,b+3);
   tri(a,a+2,b+2);tri(a,b+2,b);
   tri(a+1,b+1,b+3);tri(a+1,b+3,a+3);
  }
  tri(0,1,3);tri(0,3,2);let a=roofN*4;tri(a,a+3,a+1);tri(a,a+2,a+3);
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(P0,3));rg.setAttribute('uv',new T.Float32BufferAttribute(UV,2));rg.setIndex(I);rg.computeVertexNormals();const roofMesh0=new T.Mesh(rg,roofMat);roofMesh0.castShadow=roofMesh0.receiveShadow=true;roofMesh0.name='S6 actual stepped receiving roof';root.add(roofMesh0);
  // Exposed corrugated sheet seam ribs run down the actual roof slope.
  for(let u=minU+.42;u<maxU-.18;u+=.76)rb([u,H(u)+.09,54.86],[u,B0(u)+.09,58.87],.026,.022,frameMat);
  // Open gutter along the downslope with real bottom/side faces.
  // Outlet pipes attached to the same front posts, with discharge onto
  // a small physical splash slab located outside the vehicle turning bay.
  for(let i=1;i<breaks.length;i++){let a=breaks[i-1],b=breaks[i];
   rb([a,H(a)-.025,54.79],[b,H(b)-.025,54.79],.17,.043,frameMat);
   for(let z of [54.72,54.86])rb([a,H(a)+.020,z],[b,H(b)+.020,z],.032,.13,frameMat);
  }
  for(let u of posts){
   rb([u,H(u)-.025,54.79],[u,H(u)-.35,zFront],.075,.075,head);
   rb([u,H(u)-.35,zFront],[u,base+.17,zFront],.075,.075,head);
   rb([u,base+.17,zFront],[u,base+.12,zFront-.28],.075,.075,head);
   block(u,base+.0175,zFront-.35,.43,.035,.58,footMat);portRunoff.push([sx*u,zFront-.35]);
  }
  for(let [mat,arr] of records){let ob=new T.InstancedMesh(G,mat,arr.length);for(let i=0;i<arr.length;i++)ob.setMatrixAt(i,arr[i]);ob.instanceMatrix.needsUpdate=true;ob.computeBoundingBox();ob.computeBoundingSphere();ob.castShadow=ob.receiveShadow=true;ob.name='S6 receiving court actual steel '+mat.name;root.add(ob);}
  root.userData.ep07V17ReceivingCourt={posts,roofRange:[minU,maxU,54.83,58.91],roofFront:[H(minU),H(maxU)],roofRear:[B0(minU),B0(maxU)],neutralIndustrialOnly:true};
 }

 // Working warehouse: clear receiving lane at x ±8.86; pedestrian
 // passage beside it; low manual packing bench with real shelves and
 // small stock accessible by hand, not a fictitious full industrial rack.
 const wx=sx*13.20,wz=69.04,Y=.24;
 // Cargo anchors remain the real mechanical load centres. A separate human
 // station stands beside the fixed receiving rollers, not on their deck.
 const receiptX=sx*8.86,receiptFoot=[receiptX+1.30,Y,65.90],unloadFoot=[sx*13.05,.12,52];
 anchors.cargoTerminal.receiptOperator=receiptFoot;
 anchors.cargoTerminal.unloadOperator=unloadFoot;
 anchors.cargoTerminal.receiptWalk=[[doorX,.20,59],[receiptX,Y,61.75],[receiptFoot[0],Y,61.75],receiptFoot];
 anchors.cargoTerminal.unloadWalk=[[sx*12.4,.12,50],[sx*12.4,.12,52],unloadFoot];

 const safety=M('S6Safety',0xb89c4f,null,.82,.0);safety.name='S6 worn yellow floor safety paint';safety.userData={ep07PBR:'fixedLoadStripe',ep07Texture:'fixedLoadStripe'};
 // Mark only outside the cart/receiver running envelope, with no raised
 // collider. Gapped edge stripes distinguish the active material bay.
 for(let a of [-1,1])for(let z=63.05;z<67.5;z+=.75)box(sx*8.86+a*1.13,Y+.0007,z,.062,.0014,.49,safety);
 for(let x of [-.72,-.24,.24,.72])box(sx*8.86+x,Y+.0007,67.07,.24,.0014,.065,safety);
 // Painted access station outside the existing freight exclusion stripe:
 // two small corner marks on the real walking floor, no collision wall or
 // new block across the clear warehouse lane.
 for(let z of [65.62,66.18]){box(receiptFoot[0]+.23,Y+.0007,z,.16,.0014,.028,safety);box(receiptFoot[0]+.31,Y+.0007,z+(z<65.9?.07:-.07),.028,.0014,.14,safety);}

 // Real low hand-packing workstation, rear centre. Staff reach it from
 // either side, and neither original front/rear doorway is obstructed.
 for(let x of [-1.17,1.17])for(let z of [-.48,.48]){
  box(wx+x,Y+.42,wz+z,.075,.84,.075,coat);box(wx+x,Y+.0175,wz+z,.19,.035,.19,head);
 }
 const benchWood=fishingTimber('board',2),wrapBoard=M('S6V41PackingBoard',0xa99169,'wood',.94,0);
 for(let h of [.20,.84]){for(let k=0;k<5;k++)box(wx,Y+h,wz-.42+k*.21,2.48,.060,.205,benchWood);for(let z of [-.48,.48])box(wx,Y+h-.061,wz+z,2.42,.075,.07,coat);}
 for(let z of [.48])for(let side of [-1,1])beam([wx+side*1.17,Y+.07,wz+z],[wx-side*1.17,Y+.78,wz+z],.035,oxide);
 // Light packaging material, separated from the moving hero crate.
 for(let k=0;k<7;k++)box(wx-.65+(k%3-1)*.009,Y+.241+k*.018,wz+(k%2)*.010,.74,.018,.56,wrapBoard);
 // Empty nesting hand-crate on its shelf; open bottom/side construction,
 // clearly packaging stock rather than another solid mechanical block.
 const crateWood=fishingTimber('board',1);
 for(let j=0;j<2;j++){const by=Y+.235+j*.14,W=.62-j*.055,D=.56-j*.045;
  for(let k=0;k<4;k++)box(wx+.63,by+.015,wz-D*.375+k*D*.25,W,.03,D*.23,crateWood);
  for(let a of [-1,1]){box(wx+.63+a*(W-.035)*.5,by+.102,wz,.035,.145,D,crateWood);box(wx+.63,by+.102,wz+a*(D-.035)*.5,W,.145,.035,crateWood);}
 }
 // Hand packaging tools belong to the established stock/dispatch
 // workflow. Replace rectangular placeholders with the actual four
 // pieces: band coil, strap end, tensioner, and crimping pliers/seals.
 {
 const band=M('S6V42 actual dark textile strapping',0x38413b,null,.85,0),handle=M('S6V42 actual worn tool grip',0x605140,null,.88,0),topY=Y+.87;
 const coilX=wx-.81,coilZ=wz-.22,coilR=.105,coilHole=.047;
 const cs=new T.Shape();cs.absarc(0,0,coilR,0,Math.PI*2,false);const inner=new T.Path();inner.absarc(0,0,coilHole,0,Math.PI*2,true);cs.holes.push(inner);
 const cg=new T.ExtrudeGeometry(cs,{depth:.038,bevelEnabled:false,curveSegments:20,steps:1});cg.rotateX(-Math.PI*.5);const coil=mesh(cg,band,'S6 actual hollow hand strapping coil');coil.position.set(coilX,topY,coilZ);
 box(coilX+.185,topY+.010,coilZ+.094,.188,.002,.018,band);
 box(coilX+.265,topY+.010,coilZ+.163,.018,.002,.137,band);
 // Ratchet tensioner: low base jaw and raised roller, small handle
 // on its pivot. The front jaw is actual open, not a solid equipment block.
 const tx0=wx-.68,tz0=wz+.28;
 box(tx0,topY+.018,tz0,.25,.036,.096,head);
 for(let v of [-1,1])box(tx0-.045,topY+.062,tz0+v*.040,.14,.092,.014,oxide);
 const qx=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI*.5);
 inst(cyGeo,head,tx0-.065,topY+.075,tz0,.027,.066,.027,qx);
 beam([tx0-.065,topY+.085,tz0],[tx0+.14,topY+.126,tz0],.021,head,.028);
 beam([tx0+.105,topY+.119,tz0],[tx0+.21,topY+.140,tz0],.036,handle,.046);
 // Open crimping plier jaws, articulated pin and two worn handles.
 const px=wx+.04,pz=wz+.29,py=topY+.022;
 for(let side of [-1,1]){
  beam([px-.09,py,pz+side*.026],[px,py,pz+side*.012],.014,head,.028);
  pipe([px,py,pz+side*.012],[px+.15,py,pz+side*.071],.011,head);
  pipe([px+.12,py,pz+side*.062],[px+.25,py,pz+side*.10],.018,handle);
 }
 cyl(px,py+.009,pz,.022,.034,head);
 // Open low steel tray keeping real U-channel band seals accessible.
 box(wx+.55,Y+.889,wz,.65,.024,.50,oxide);
 for(let side of [-1,1]){box(wx+.55+side*.313,Y+.932,wz,.024,.086,.50,head);box(wx+.55,Y+.932,wz+side*.238,.65,.086,.024,head);}
 for(let k=0;k<5;k++){
  const X=wx+.39+(k%3)*.10,Z=wz-.09+Math.floor(k/3)*.10,YY=Y+.904;
  box(X,YY+.002,Z,.043,.004,.021,head);
  for(let side of [-1,1])box(X,YY+.008,Z+side*.011,.043,.015,.004,head);
 }
 }

 // The receiving bay is not a cavernous empty room. The real loaded
 // roller lane still ends at the fixed receiver; unloaded items can be
 // held in one manual staging spot, then taken to the existing packing
 // bench and reachable stock zone. No powered or scoring duplicate.
 const rackU=20.65,rackZ=64.45,stockW=.88,stockD=2.70,storeMat=portFinish('coat',0x76837d,'S6 stock rack worn enamel');
 const staff=[sx*19.28,Y,rackZ],packStaff=[sx*11.50,Y,68.65],stageStaff=[sx*15.75,Y,63.40];
 const rackX=sx*rackU;
 for(let a of [-1,1])for(let b of [-1,1]){
  box(rackX+a*.39,Y+1.03,rackZ+b*1.25,.075,2.06,.075,storeMat);
  box(rackX+a*.39,Y+.018,rackZ+b*1.25,.17,.036,.17,head);
 }
 for(let h of [.19,.92,1.62]){
  for(let v of [-1,1])box(rackX+v*.39,Y+h-.065,rackZ,.078,.13,stockD,storeMat);
  for(let v of [-1,1])box(rackX,Y+h-.065,rackZ+v*1.25,stockW,.13,.075,storeMat);
  for(let k=0;k<5;k++)box(rackX-.35+k*.175,Y+h,rackZ,.163,.042,stockD,benchWood);
 }
 for(let a of [-1,1])beam([rackX+sx*.39,Y+.19,rackZ+a*1.25],[rackX+sx*.39,Y+1.98,rackZ-a*1.25],.035,oxide);
 function handCrate(X,Z,by,W=.64,D=.61,H=.40){
  for(let k=0;k<4;k++)box(X,by+.025,Z-D*.375+k*D*.25,W,.05,D*.238,crateWood);
  for(let a of [-1,1])for(let b of [-1,1])box(X+a*(W-.06)*.5,by+H*.5,Z+b*(D-.06)*.5,.06,H,.06,crateWood);
  for(let a of [-1,1])for(let k=0;k<3;k++){
   box(X+a*(W-.025)*.5,by+.08+k*(H-.08)/3,Z,.025,.07,D,benchWood);
   box(X,by+.08+k*(H-.08)/3,Z+a*(D-.025)*.5,W,.07,.025,benchWood);
  }
 }
 handCrate(rackX,rackZ-.66,Y+.211);handCrate(rackX,rackZ+.61,Y+.211);
 handCrate(rackX,rackZ+.64,Y+.941,.59,.55,.33);
 handCrate(rackX,rackZ-.57,Y+1.641,.50,.44,.24);
 // One low material staging pallet, outside the occupied cargo axis and
 // the original door aisle. Open hand crates above its true timber bed.
 const palletX=sx*14.38,palletZ=63.40;
 for(let u of [-.38,0,.38])box(palletX+u,Y+.045,palletZ,.13,.09,1.14,crateWood);
 for(let k=0;k<6;k++)box(palletX,Y+.115,palletZ-.49+k*.196,.98,.05,.185,benchWood);
 handCrate(palletX,palletZ-.29,Y+.14,.78,.50,.34);handCrate(palletX,palletZ+.29,Y+.14,.78,.50,.34);
 anchors.s6WarehouseStaff={store:staff,pack:packStaff,stage:stageStaff,work:[ [sx*17.14,Y,61.8],[sx*17.14,Y,62.75],[staff[0],Y,62.75],staff ],packRoute:[[receiptX,Y,61.75],[sx*11.5,Y,61.75],[sx*11.5,Y,67.7],packStaff],stageRoute:[[sx*17.14,Y,61.8],[sx*17.14,Y,63.40],stageStaff]};
 // Subtle faded paint boundary defines the hand staging spot on the
 // existing finished floor, not fictitious walls or obstacles.
 for(let a of [-1,1]){box(palletX+a*.65,Y+.0007,palletZ,.035,.0014,1.48,safety);box(palletX,Y+.0007,palletZ+a*.74,1.30,.0014,.035,safety);}

 // Actual load-bearing shallow ramp; bottom extends into the quay/soil,
 // summit meets the warehouse structural foundation and finished floor.
 if(cargoDemo){
  const r=cargoDemo.mechanical.ramp,w=r.width/2,lo=-.20,vs=[r.x-w,lo,r.z0,r.x+w,lo,r.z0,r.x+w,r.y0,r.z0,r.x-w,r.y0,r.z0,r.x-w,lo,r.z1,r.x+w,lo,r.z1,r.x+w,r.y1,r.z1,r.x-w,r.y1,r.z1];
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(vs,3));geom.setIndex([0,2,1,0,3,2,4,6,7,4,5,6,0,7,3,0,4,7,1,6,5,1,2,6,3,6,2,3,7,6,0,5,4,0,1,5]);const uv=[];for(let i=0;i<8;i++)uv.push(vs[i*3]*.55,vs[i*3+2]*.55);geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));let geo=geom.toNonIndexed();geo.computeVertexNormals();mesh(geo,grayQuay,'S6 solid load bearing warehouse ramp');
  // Join the flat indoor sill exactly. Walking staff have a separate lateral
  // bay and free passage alongside the parked cart, no dummy floor.
  box(r.x,.12,(r.z1+59.10)*.5,r.width,.24,59.10-r.z1,grayQuay);
 }
 // Real compact shore workshop opposite the curved yard, lower volume.
 serviceShed(-sx*16,55.5,15.2,10.0,5.0,.18,false);
 // Accessible existing repair workshop: a real bench for checking a
 // spare 235mm-radius trolley wheel and axle, supported by V-blocks.
 // This is maintenance stock (not a second working cargo vehicle).
 {
  const X=-sx*12.6,Z=58.15,Y=.22,F=portFinish('coat',0x626d61,'S6 repair bench enamel'),S=portFinish('head',0x9ca8a5,'S6 wheel inspection machined steel');
  const timber=portFinish('slab',0x81735b,'S6 aged workshop bench surface');
  for(let u of [-1.08,1.08])for(let v of [-.39,.39]){box(X+u,Y+.415,Z+v,.07,.83,.075,F);box(X+u,Y+.018,Z+v,.18,.036,.18,oxide);}
  for(let y of [.22,.85])box(X,Y+y,Z,2.30,.075,.94,y>.5?timber:F);
  for(let u of [-.72,.72]){
   box(X+u,Y+.91,Z,.22,.075,.40,oxide);
   beam([X+u,Y+.945,Z-.125],[X+u,Y+1.105,Z],.075,F,.19);
   beam([X+u,Y+.945,Z+.125],[X+u,Y+1.105,Z],.075,F,.19);
  }
  // One genuine spare axle measured to the original trolley wheel radii.
  pipe([X-.96,Y+1.145,Z],[X+.96,Y+1.145,Z],.037,S);
  const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
  for(let u of [-.43,.43]){
   inst(cyGeo,S,X+u,Y+1.145,Z,.235,.12,.235,turn);
   inst(cyGeo,oxide,X+u-sx*.072,Y+1.145,Z,.257,.024,.257,turn);
   inst(cyGeo,F,X+u+sx*.08,Y+1.145,Z,.092,.032,.092,turn);
  }
  // Lower shelf has two spare rail-head inspection blocks on actual tray.
  box(X+.54,Y+.278,Z,.84,.045,.58,oxide);
  for(let u of [.33,.73])box(X+u,Y+.355,Z,.18,.11,.44,S);
  // Reachable spanner and plain metal gauge at the front of the top.
  pipe([X+.85,Y+.905,Z-.30],[X+.42,Y+.905,Z-.30],.027,S);
  for(let sg of [-1,1])pipe([X+.85,Y+.905,Z-.30],[X+.94,Y+.905,Z-.30+sg*.055],.019,S);
  box(X-.79,Y+.905,Z-.32,.32,.028,.15,S);
  for(let sg of [-1,1])box(X-.79+sg*.13,Y+.952,Z-.32,.018,.09,.12,S);
  anchors.repairBench={work:[X,Y,Z-.92],toolHeight:Y+.8875,spareWheelRadius:.235,route:[[-sx*16,.22,54.5],[-sx*16,.22,56.3],[X,.22,56.3],[X,.22,Z-.92]]};
 }

 anchors.buildingDoors.push([doorX,.20,57.9]);
 // Other unused decorative cranes/tanks removed; the connected hoist and cargo hall define this work chain.
 // Redundant disconnected decorative rail cart removed: a single connected freight chain is presented.
 for(let x of [-45,-23,-8,14,32,44.5])lamp(x,29.6,0,5);
 // Harbor signal / electrical service structure. Keep original mast
 // position and height, replace bare decorative inaccessible tower with a
 // grounded service room reached from original signalBase. The mast has
 // a sealed lamp housing, not another fictitious human activity storey.
 const xt=-sx*49,zt=70,yy=.20,tw=4.0,td=3.4,TH=3.25;
 const sigWall=hallConcrete,sigTrim=roofSteel,sigDoor=1.14;
 foundation(xt,zt,tw+.05,td+.05,yy-.02);box(xt,yy-.075,zt,tw+.12,.15,td+.12,hallFloor);
 // Door faces original signalBase to the industrial-coordinate positive u.
 const doorU=xt+sx*tw/2,front=zt-td/2;
 for(const sg of [-1,1]){
  box(doorU,yy+TH/2,zt+sg*(td+sigDoor)/4,.21,TH,(td-sigDoor)/2,sigWall);
  box(doorU,yy+1.11,zt+sg*sigDoor/2,.24,2.22,.08,sigTrim);
 }
 box(doorU,yy+(TH+2.22)/2,zt,.21,TH-2.22,sigDoor,sigWall);
 box(xt-sx*tw/2,yy+TH/2,zt,.20,TH,td,sigWall);
 // Actual harbor-facing window, 1.96m wide, counter and frame inset.
 const win=1.96,wlo=1.10,whi=2.27;
 openWall(xt-tw/2,xt+tw/2,yy,yy+TH,front,.20,sigWall,[[xt-win/2,xt+win/2,yy+wlo,yy+whi]]);
 box(xt,yy+(wlo+whi)/2,front,win-.07,whi-wlo-.07,.025,cargoGlass);
 for(const X of [-win/2,0,win/2])box(xt+X,yy+(wlo+whi)/2,front-.02,.06,whi-wlo,.09,sigTrim);
 for(const Y0 of [wlo,whi])box(xt,yy+Y0,front-.02,win,.065,.10,sigTrim);
 box(xt,yy+TH/2,zt+td/2,tw,TH,.20,sigWall);
 box(xt,yy+TH+.11,zt,tw+.30,.22,td+.30,wallPlinth);
 // Real reachable service bench: front window at eye level, terminals on
 // the far wall, no new puzzle, state or score. Controls are scenery.
 box(xt-sx*1.49,yy+.57,zt+.63,.52,1.14,1.60,roofSteel);
 box(xt-sx*1.47,yy+1.17,zt+.63,.58,.08,1.68,head);
 box(xt-sx*1.65,yy+1.68,zt+.63,.36,.78,1.46,sigTrim);
 for(const dz of [-.47,0,.47]){box(xt-sx*1.455,yy+1.79,zt+.63+dz,.025,.18,.26,m.glass);cyl(xt-sx*1.43,yy+1.47,zt+.63+dz,.045,.055,oxide);}
 // Floor/ramp joins the retained signal-base point to the real threshold.
 // At .20m top, local ground .06-.12: low enough for approved 205mm step.
 box(xt+sx*3.05,yy-.095,zt,2.25,.19,1.38,grayQuay);
 // Four embedded mast shoes over load-bearing perimeter, no fictitious
 // platforms or cabin at elevation. Mast structure remains legible.
 const mastBase=yy+TH+.22;
 for(let i of [-1,1])for(let j of [-1,1]){
  const X=xt+i*1.63,Z=zt+j*1.36;box(X,mastBase+.08,Z,.48,.16,.48,wallPlinth);box(X,mastBase+.17,Z,.36,.035,.36,oxide);
  beam([X,mastBase+.17,Z],[xt+i*.60,yy+18,zt+j*.60],.20,roofSteel);
 }
 for(let j=0;j<5;j++){
  let a=mix(mastBase+.17,yy+18,j/5),b=mix(mastBase+.17,yy+18,(j+1)/5);
  let t0=j/5,t1=(j+1)/5,u0=mix(1.63,.60,t0),u1=mix(1.63,.60,t1),v0=mix(1.36,.60,t0),v1=mix(1.36,.60,t1);
  for(let sign of [-1,1]){
   beam([xt-u0,a,zt+sign*v0],[xt+u1,b,zt+sign*v1],.12,oxide);
   beam([xt+u0,a,zt+sign*v0],[xt-u1,b,zt+sign*v1],.12,roofSteel);
   beam([xt+sign*u0,a,zt-v0],[xt+sign*u1,b,zt+v1],.11,roofSteel);
   beam([xt+sign*u0,a,zt+v0],[xt+sign*u1,b,zt-v1],.11,oxide);
   beam([xt-u1,b,zt+sign*v1],[xt+u1,b,zt+sign*v1],.13,roofSteel);
  }
 }
 box(xt,yy+18,zt,1.67,.18,1.67,head);
 cyl(xt,yy+18.33,zt,.45,.50,roofSteel,32);
 cyl(xt,yy+18.76,zt,.37,.43,m.glass,32);
 cyl(xt,yy+19.06,zt,.52,.16,roofSteel,32);
 pipe([xt,yy+3.22,zt+td*.47],[xt,yy+18.07,zt+.60],.047,roofSteel);

 // Leave the public quay clear for actual ship/bridge operations. The
 // originally registered repair shed-to-signal room staff route gains a
 // compacted, terrain-supported service path, making both work spaces
 // connected. Starts on the existing workshop apron, ends at the real
 // signal room threshold. No new cargo route or evidence gate.
 {
  const pts=[[-sx*18.34,49.2],[-sx*27,49.2],[-sx*40,56],[-sx*43,66],[-sx*45,68],[-sx*45,70]],samples=[],W=1.66;
  for(let k=1;k<pts.length;k++){
   let a=pts[k-1],b=pts[k],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),N=Math.ceil(L/.32);
   for(let j=k===1?0:1;j<=N;j++)samples.push([mix(a[0],b[0],j/N),mix(a[1],b[1],j/N)]);
  }
  const P=[],C=[],UV=[],I=[],core=new T.Color(0x817c6f),sub=new T.Color(0x6e675a),M=5,K=10;
  for(let j=0;j<samples.length;j++){
   const p=samples[j],a=samples[Math.max(0,j-1)],b=samples[Math.min(samples.length-1,j+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L;
   const row=[];
   for(let i=0;i<M;i++){
    let d=(i/(M-1)-.5)*W,x=p[0]+nx*d,z=p[1]+nz*d,q=surface(x,z,true,true)||{y:height(x,z),color:[.18,.21,.16]},edge=i===0||i===M-1;
    let end=j<2||j>samples.length-3,top=q.y+(edge||end?-.006:.018);
    // Join inherited actual apron and signal threshold without raising
    // their surfaces. Path above native terrain only in the worn core.
    if(Math.abs(x+sx*16)<=2.43&&z>=41.1&&z<=50.5)top=Math.min(top,.105);
    if(Math.abs(x+sx*45.95)<1.3&&Math.abs(z-70)<.76)top=Math.min(top,.185);
    let c=new T.Color().setRGB(...q.color).lerp(core,edge?.12:.90).multiplyScalar(.93+.12*noise2(x*2.1+2,z*2.1));
    row.push({x,z,top,bottom:Math.min(q.y-.08,top-.055),c});
   }
   for(let u of [true,false])for(let r of row){P.push(r.x,u?r.top:r.bottom,r.z);UV.push(r.x*.44,r.z*.44);let c=u?r.c:sub;C.push(c.r,c.g,c.b);}
  }
  const tr=(a,b,c)=>I.push(a,b,c);
  for(let j=0;j<samples.length-1;j++){let a=j*K,b=(j+1)*K;
   for(let k=0;k<M-1;k++){tr(a+k,a+k+1,b+k+1);tr(a+k,b+k+1,b+k);tr(a+M+k,b+M+k+1,a+M+k+1);tr(a+M+k,b+M+k,b+M+k+1);}
   tr(a,b,b+M);tr(a,b+M,a+M);tr(a+M-1,b+K-1,b+M-1);tr(a+M-1,a+K-1,b+K-1);
  }
  for(let k=0;k<M-1;k++){tr(k,k+M,k+M+1);tr(k,k+M+1,k+1);let a=(samples.length-1)*K+k;tr(a,a+M+1,a+M);tr(a,a+1,a+M+1);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(UV,2));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.setIndex(I);geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({name:'S6 compacted native service track',color:0xffffff,vertexColors:true,roughness:.95,metalness:0});mat.userData={ep07PBR:'S6CivilServiceTrack',ep07Texture:'S6CivilServiceTrack',physicalTile:true};
  const ob=mesh(geo,mat,'S6 actual ground service shed to signal room path');ob.userData.ep07V17ServiceTrack={points:pts,width:W,samples:samples.length};
 }
 // Paint subordinate to actual grade and existing service paths.
 // The short dashed cargo band terminates at the L-harbour, not across a
 // passenger gate. Do not place raised curbs in travel envelopes.
 {
  const fade=portFinish('joint',0xa39b7b,'S6 oxidised traffic paint');
  for(let u=10;u<47;u+=3.2)for(let z of [30.93,34.07])
    box(sx*u,.101,z,1.74,.002,.065,fade);
  // Amber hatched boundary at actual unloading court only, outside
  // moving receiver/cart and their real 2.65m pedestrian bypass.
  for(let u=16.5;u<19.4;u+=.72)
    box(sx*u,.1215,53.45,.055,.002,1.0,fade,(sx>0?1:-1)*.62);
 }
 anchors.landmark='吊斗轨道高架港';anchors.boatSide=B?'right':'left';anchors.clearMechanism=[-7,0,20,7,0,33];
 const sideWalk=sx*(50-1.25);
 anchors.servicePaths.push([[0,.10,32.5],[sideWalk,.10,32.5],[sideWalk,.03,16]],[[0,.10,35],[sx*13,.10,35],[sx*13,.10,40.95],[sx*13,.12,50],[sx*12.4,.12,50],[sx*12.4,.12,55.45],[doorX,.12,57.65],[doorX,.20,59.3],[doorX,.20,60.4]]);
 anchors.workViews={skip:{eye:[sx*34,3.9,bz0-8.8],target:[sx*50,8.05,bz0],fov:47},terminal:{eye:[sx*27,4.5,45],target:[sx*13,5.10,57.8],fov:51},harbor:{eye:[sx*65,10,-11],target:[sx*22,6.8,39],fov:48}};
 anchors.walkSpawns={dock:[0,.0235,20.6],hero:[0,.10,34],overview:[0,.10,34],aerial:[0,.10,34],horizon:[0,.0235,20.6],human:[0,.0235,20.6],shore:[sx*14,.002,27.4],detail:[0,.0235,20.6],work:[sx*48.75,.03,B?24:28],unload:[sx*12.4,.12,55.45],maintenance:[sx*51.82,13.625,40.4],railEnd:[sx*10.5,13.625,53.82],workshop:[-sx*16,.22,54.5],signalBase:[-sx*45,B?.066554:.116662,70]};
 const warehouseDoorPts=[];
 for(let [cx,front,back,fw,Y] of [[sx*13,59,71,18,.24],[sx*34,58.75,69.25,14.2,.26]]){
  for(let door of [cx-fw*.23,cx+fw*.23])warehouseDoorPts.push({kind:'front',approach:[door,Y-.08,front-1.6],interior:[door,Y,front+2.0]});
  const door=cx-fw*.225;warehouseDoorPts.push({kind:'rear',approach:[door,Y-.02,back+1.6],interior:[door,Y,back-2.1]});
 }
 warehouseDoorPts.push({kind:'workshop',approach:[-sx*16,.12,49.2],interior:[-sx*16,.22,54.5]});
 anchors.walkDoorSpawns=warehouseDoorPts;
 anchors.servicePaths.push([[0,.10,35],[sx*30.734,.10,35],[sx*30.734,.12,49.12],[sx*33.65,.12,49.12],[sx*33.65,.12,55.4],[sx*30.734,.12,56.9],[sx*30.734,.16,57.5]],[[0,.10,35],[-sx*16,.10,35],[-sx*16,.12,49.3],[-sx*16,.22,54.5]],[[sx*17.14,.24,57.3],[sx*24.45,.16,57.3],[sx*30.734,.16,57.3]],[[sx*24.45,.16,57.3],[sx*24.45,.18,59.3],[sx*24.45,.18,71.25],[sx*24.45,.22,73.0]]);
 anchors.servicePaths.push([[-sx*16,.12,49.2],[-sx*27,.14,49.2],[-sx*40,.14,56],[-sx*43,.10,66],[-sx*45,.10,68],[-sx*45,B?.066554:.116662,70]]);
 anchors.s6MaintenanceRoutes=[s6StairRoute,[[sx*51.82,topY,startZ-.70],...walkR.slice(1,-1).map(([X,Z])=>[X,topY,Z]),[sx*10.5,topY,walkR.at(-1)[1]]],[[sx*51.82,topY,startZ-.70],[sx*51.82,topY,11.5]]];
 anchors.pierSeaEnd=pierSeaEnd;anchors.compactRail={length:path.slice(1).reduce((sum,b,i)=>sum+Math.hypot(b[0]-path[i][0],b[1]-path[i][1]),0),height:yRail,radius:R0,run:path,catwalkWidth:1.12,stairStart:[stairX[0],baseY,startZ],stairEnd:[sx*51.82,topY,startZ-.70],stairFlights:4,landings:[35.5,40.9],liftDock:[sx*50,9.12,bz0]};
}
// V6: no indiscriminate random cargo; each harbour defines purposeful work/storage zones.

// Landmarks and paths separate; do not use static dressing as collision evidence or invent game proof.
// Physical work/door approaches are independent from editorial camera
// presets. Each is a foot route on actual slabs, not a navigation collider.
anchors.walkWorkRoutes=[];
const workRoute=(name,points)=>anchors.walkWorkRoutes.push({name,points});
if(s===1){
 const path=anchors.servicePaths.find(p=>Math.abs(Math.abs(p[0][0])-22.8)<.01&&Math.abs(p[0][2]-25)<.01);
 if(path)workRoute('fishing-shed-coastal-access',[[0,0,24.3],[0,0,25],path[0]]);
}
if(s===2&&anchors.s2Residential?.loft){
 const loft=anchors.s2Residential.loft,base=loft[0],door=anchors.servicePaths.find(p=>Math.abs(p.at(-1)[0]-base[0])<3&&Math.abs(p.at(-1)[1]-base[1])<.1&&Math.abs(p.at(-1)[2]-base[2])<1);
 if(door)workRoute('white-home-loft-floor-link',[door.at(-1),base]);
}

if(s===3){
 workRoute('central-village-link',[[0,.10,34],[0,.10,37],[0,.16,52],[0,.22,55.55]]);
 for(const [i,d] of anchors.buildingDoors.entries()){
  const [X,Y,Z]=d;workRoute('fishing-home-'+(i+1),[[0,.22,55.55],[X,.22,55.55],[X,Y,Z-.40],d,[X,Y,Z+1.45]]);
 }
 for(const [i,p] of (anchors.s3RearStoreRoutes||[]).entries())workRoute('rear-fishing-store-'+(i+1),p);
 workRoute('rear-village-link',[[0,.22,55.55],[0,.22,58.2]]);
}
if(s===4){
 const V=anchors.factoryGalleryV10,F=anchors.factoryRearV10,C=anchors.factoryWorkControl;
 workRoute('factory-control',[[0,.12,35.5],[C.approach[0],.12,35.5],C.approach]);
 workRoute('factory-eighty-step-gallery',[[0,.12,35.5],[V.start[0],.12,35.5],V.start,V.landing,V.end]);
 if(anchors.factoryInspectionV45){const P=anchors.factoryInspectionV45.foot;workRoute('factory-inspection-release-operator',[V.landing,[P[0],V.landing[1],V.landing[2]],P]);}

 for(let D of [-1,1])workRoute('rear-service-side-'+D,[[0,.12,35.5],[D*63.5,.12,35.5],[D*63.5,.12,67.70],[D*63.5,.30,71.40],[D*63.5,.30,73]]);
 workRoute('factory-rear-cross-dock',[F.west,...F.stores,F.east]);
 if(anchors.factoryReceiverV15){const p=anchors.factoryReceiverV15.inspection;workRoute('pressure-vessel-inspection',[[63.5,.3,73],[p[0],.3,73],p]);}
 workRoute('west-works-door',[[0,.12,35.5],[-44,.12,35.5],[-44,.12,39],[-44,.25,41.30],[-44,.25,47.92],[-44,.25,51.0]]);
 workRoute('east-works-door',[[0,.12,35.5],[45,.12,35.5],[45,.12,40.9],[45,.32,43.32],[45,.32,49.2],[45,.32,52.0]]);
}
if(s===5){
 for(const [i,d] of anchors.walkDoorSpawns.entries())workRoute('stone-home-'+(i+1),[d.approach,d.threshold,d.interior,d.rearInterior]);
 const stairs=anchors.servicePaths.filter(p=>p.length>4&&p[0][2]===34&&Math.abs(p[0][0])>10&&p.at(-1)[1]===5.2);
 for(let [i,p] of stairs.entries()){const X=p[0][0];workRoute('stone-front-court-to-stair-'+(i+1),!B&&X<0?[[0,.10,34],[0,.10,30.35],[X,.10,30.35],[X,.10,34]]:[[0,.10,34],[X,.10,34]]);}
 workRoute('stone-centre-court-link',[[0,.10,34],[0,.10,38]]);
}
if(s===6){
 for(const [i,d] of anchors.walkDoorSpawns.entries()){
  workRoute('cargo-door-'+(i+1),[d.approach,d.interior]);
  const X=d.approach[0],Y=d.approach[1];
  if(d.kind==='front'){
   const routeX=Math.sign(anchors.cargoTerminal.receipt[0])*(Math.abs(X)>24.45?30.734:17.14);
   workRoute('cargo-front-door-link-'+(i+1),[[routeX,Y,57.3],[X,Y,57.3],d.approach]);
  }else if(d.kind==='rear'){
   const routeX=Math.sign(anchors.cargoTerminal.receipt[0])*24.45;
   workRoute('cargo-rear-door-link-'+(i+1),[[routeX,.22,73],[X,Y,73],d.approach]);
  }
 }
 const C=anchors.cargoTerminal;
 workRoute('cargo-receipt-staff',C.receiptWalk);workRoute('cargo-unload-staff',C.unloadWalk);
 const W=anchors.s6WarehouseStaff;workRoute('cargo-warehouse-storage',W.work);workRoute('cargo-warehouse-packing',W.packRoute);workRoute('cargo-warehouse-stage',W.stageRoute);
 workRoute('cargo-source-staff',anchors.sourceOperatorShelter.serviceRoute);
 workRoute('cargo-repair-staff',anchors.repairBench.route);
 for(const [i,p] of anchors.s6MaintenanceRoutes.entries())workRoute('cargo-maintenance-'+(i+1),p);
}
anchors.groundBounds={x:[-w,w],z:[cy-d,cy+d],height:h};anchors.primaryClearWidth=5.4;
if(s===4||s===6)finishPortMask();
// V17 S4 surface-specific industrial finish. This does not modify the
// shared portFinish shader, port tide map, any S6 surface, or moving wheel/
// rail/shaft materials. Only stationary rectangular S4 structural coat and
// existing poured slab batches get secondary metre-scale detail.
if(s===4){
 const upgraded=new Map();
 function finishFor(original,role){
  if(upgraded.has(original))return upgraded.get(original);
  const m=original.clone(),compile=original.onBeforeCompile,key=original.customProgramCacheKey;
  m.name=original.name+' / S4 V17 '+role;m.userData={...original.userData,s4V17Finish:role,physicalTile:true};
  m.onBeforeCompile=function(sh,r){
   compile.call(original,sh,r);
   const token='float roughnessFactor=pfR;';
   if(!sh.fragmentShader.includes(token))throw Error('S4 V17 finish expected original port shader token');
   const code=role==='poured working surface'?`
    // Saw-cut/filled joint crosses existing 2.4m longitudinal construction
    // seams. Exact horizontal slab only, in the actual apron/work-pad zone.
    float s4Floor=smoothstep(.89,.98,vPFN.y)*
      smoothstep(28.8,30.0,vPFL.z)*(1.-smoothstep(61.0,63.2,vPFL.z))*
      (1.-smoothstep(.52,.77,abs(vPFL.y)));
    float s4Grid=3.65,s4X=abs(fract((vPFL.x+.18)/s4Grid+.5)-.5)*s4Grid;
    float s4AA=clamp(length(dFdx(vPFL.xz))+length(dFdy(vPFL.xz)),.0008,.15);
    // Filled 8mm cut plus weathered 20mm arris; subpixel coverage fades
    // instead of inflating lines into graphic stripes at wide scale.
    float s4Joint=(1.-smoothstep(max(.0001,.004-s4AA),.004+s4AA,s4X))*
      min(1.,.008/(.008+s4AA))*s4Floor;
    float s4Arris=(1.-smoothstep(.008,.029+s4AA,s4X))*s4Floor*pfMesoVis;
    float s4Batch=pfHash(vec2(floor((vPFL.x+.18)/s4Grid),14.0));
    float s4Trowel=pfNoise(vec2(vPFL.x*.72+19.0,vPFL.z*3.6+7.0));
    float s4Fine=pfNoise(vPFL.xz*44.0+27.0);
    // Fine exposed aggregate: physical millimetre relief, no geometric
    // displacement and no new seam collider. Warm/cool pouring variations
    // follow adjacent metre-scale bays; Trowel direction follows the lane.
    diffuseColor.rgb*=1.0+s4Floor*(.13*(s4Batch-.5)+.10*(s4Trowel-.5)+.06*(s4Fine-.5)*pfMicroVis);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55,clamp(s4Joint+.19*s4Arris,.0,.73));
    pfR=clamp(pfR+s4Floor*(.09*(s4Batch-.5)+.10*(s4Trowel-.5)-.07*s4Joint),.45,.93);
    pfHeight+=s4Floor*(.0012*(s4Fine-.5)*pfMicroVis+.001*(s4Trowel-.5)-.0013*s4Joint-.00045*s4Arris);
   `:`
    // Static painted structural members, never rotating bare shaft.
    // Use direction-dependent brush/roller lay via original metre-space
    // surface coordinates, a dry intact enamel BRDF, and restrained edge
    // wear at actual corners already identified by portFinish.
    float s4PaintGrade=1.-smoothstep(.12,.64,pfOx);
    float s4Roller=pfNoise(vec2(pfUV.x*6.5+31.0,pfUV.y*1.35+9.0));
    float s4Grain=pfNoise(vec2(pfUV.x*64.0+11.,pfUV.y*35.0+7.));
    float s4Edge=(1.-smoothstep(.003,.018,pfEdgeD))*pfIsBox*pfMesoVis;
    float s4EdgeChip=s4Edge*smoothstep(.48,.78,pfMid)*smoothstep(.38,.70,s4Roller);
    // Dry maintained paint is dielectric, not uniformly metallic or chalk.
    // A retained narrow sheen and actual worn arris reveal beam profile.
    pfR=mix(pfR,clamp(.51+.10*(s4Roller-.5)+.07*pfWet,.42,.68),.72*s4PaintGrade);
    pfR=mix(pfR,.40,.44*s4EdgeChip);
    pfM=clamp(mix(pfM,.53,.30*s4EdgeChip),0.,.70);
    diffuseColor.rgb*=1.+s4PaintGrade*(.05*(s4Roller-.5)+.04*(s4Grain-.5)*pfMicroVis);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.335,.34),s4EdgeChip*.19);
    pfHeight+=.00033*(s4Roller-.5)*s4PaintGrade*pfMesoVis+.00022*(s4Grain-.5)*pfMicroVis-.00055*s4EdgeChip;
   `;
   sh.fragmentShader=sh.fragmentShader.replace(token,code+'\n'+token);
  };
  m.customProgramCacheKey=()=>key.call(original)+'_S4V17_'+role.replace(/ /g,'_')+'_'+f;
  upgraded.set(original,m);return m;
 }
 for(const b of batches.values()){
  const kind=b.mat.userData?.portFinishKind,name=b.mat.name;
  if(b.geo!==bx)continue;
  if(kind==='slab')b.mat=finishFor(b.mat,'poured working surface');
  else if(kind==='coat'&&['S4 V11 weathered paint steel','S4 V11 structural painted frame'].includes(name))b.mat=finishFor(b.mat,'stationary structural enamel');
 }
}
// V42 S1 physical sedimentary escarpment. Apply only after all civil and
// lowland random assets have been authored, so their coordinates, random
// sequence and original terrain datum cannot change. The existing indexed
// cliff surface owns the deformation; no pillar, overlay or duplicate mesh.
let s1Cliff42=null;
yield;
if(s===1&&window.EP07V41CoastalMaterial){
 const a=terrain.geometry.attributes.position,c=terrain.geometry.attributes.color,n=terrain.geometry.attributes.normal;
 const oldNorm=n.array.slice(),oldY=Float32Array.from({length:a.count},(_,i)=>a.getY(i)),beds=B?[10.8,21.9,32.1]:[11.4,23.6,35.4];
 const strike=B?-.36:.29,dip=B?.27:-.34,cap=window.EP07V41CoastalMaterial;
 // V46: a dissected, obliquely tilted headland instead of one radial summit.
 // Profile width 80–90m; two broad capped rock masses separated by an actual
 // saddle, front scarps and a continuous debris slope. No new pillar meshes.
 // The final displacement only affects the true existing bedrock behind z=81.
 const shelfProfile=B?[[-49,96,5,14,18],[-42,100,18,20,19],[-35,104,26.2,25,20],[-28,107,30.1,27,22],[-20,107,30.7,27,21],[-12,109,28.2,26,21],[-4,108,24.0,24,20],[5,110,25.2,25,21],[16,112,32.6,26,23],[24,111,33.0,25,22],[32,107,29.5,23,20],[40,104,18.5,20,16],[48,97,5,12,17]]:
 [[-49,95,6,16,19],[-39,100,22,24,18],[-31,104,29.3,27,23],[-23,106,32.1,27,24],[-17,107,31.7,27,24],[-6,109,28,26,23],[6,108,25.1,24,21],[18,109,31.6,27,22],[25,107,31.0,26,22],[32,105,27.4,24,19],[39,100,16,20,19],[49,96,4,14,17]];
 function headland(x,z){
  if(Math.abs(x)>=49)return 0;
  let i=0;while(i<shelfProfile.length-2&&x>shelfProfile[i+1][0])i++;
  const a=shelfProfile[i],b=shelfProfile[i+1],t=cl((x-a[0])/(b[0]-a[0]),0,1),w=smooth(0,1,t);
  const crest=mix(a[1],b[1],t)+1.1*(noise2(x*.105+33,z*.06)-.5),H=mix(a[2],b[2],mix(t,w,.42));
  const front=z<crest,q=Math.abs(z-crest)/(front?mix(a[3],b[3],t):mix(a[4],b[4],t));
  // Continuous debris toe + fractured scarp + short upper grass-covered benches.
  const edge=front?.25:.27,foot=front?.68:.76;
  let rel=q<edge?mix(1,.94,smooth(0,edge,q)):q<foot?mix(.94,.39,(q-edge)/(foot-edge)):q<1.18?mix(.39,.055,smooth(foot,1.18,q)):mix(.055,0,smooth(1.18,1.57,q));
  const apron=2.3*peak(x,z,B?2:-6,96,43,29);
  return Math.max(0,apron+H*rel);
 }
 function slopeMask(x,y,z){return smooth(81,91,z)*smooth(4,12,y)*(1-smooth(40,49,Math.abs(x)))*(1-smooth(123,133,z));}
 function structural(x,y,z,full=false){
  if(!full&&(z<=81||z>=133||y<=4||Math.abs(x)>=49))return {mask:0};
  // Unequal tilted beds share a single strike; faults offset local bedding,
  // rather than repeating a sine texture over every face.
  const u=x*Math.cos(strike)+z*Math.sin(strike),v=-x*Math.sin(strike)+z*Math.cos(strike);
  const profileMask=smooth(85,97,z)*(1-smooth(38,48,Math.abs(x)))*(1-smooth(124,133,z))*smooth(4,11,y);
  const capTarget=headland(x,z),macro=(capTarget-y)*profileMask*.94,geologicalHeight=y+macro;
  const fracture=x-(B?9:-16)-.28*(z-100)-1.4*Math.sin(z*.083);
  const offset=1.7*smooth(-2.1,1.1,fracture)-1.15*smooth(-1.0,1.6,x-(B?-24:23)+.17*(z-100));
  const q=geologicalHeight+dip*x+.115*(z-100)+offset+1.05*(noise2(u*.065+51,v*.048+13)-.5)+.40*Math.sin(u*.11);
  const mask=slopeMask(x,y,z);
  const domain=.38+.62*noise2(u*.047+28,v*.056+41);
  let ledge=0,seam=0,band=0,near=Infinity;
  for(let i=0;i<beds.length;i++){
   const D=q-beds[i],th=2.30+.75*noise2(u*.061+i*3,v*.053+i*4);
   // Different beds weather into different-length outcrop windows.
   // Gaps abut cross-cutting joints; avoid all strata running continuously
   // from left to right like equally spaced architecture.
   const outcrop=smooth(.27,.76,noise2(u*.067+i*17+21,v*.039+i*13+9));
   const section=(1-smooth(.28,1.30,Math.abs((x-(B?5:-9))*.025+.58*Math.sin(z*.041+i*1.12))))*.68+.32;
   const strength=[1.35,1.65,1.20][i]*outcrop*section;
   const strong=(1-smooth(th*.33,th*1.65,Math.abs(D-.70)));
   const weak=(1-smooth(.45,2.2,Math.abs(D+1.15)));
   ledge+=strength*(strong*.84-weak*.29);
   seam=Math.max(seam,weak*outcrop*section);band=Math.max(band,strong*outcrop*section);near=Math.min(near,Math.abs(D));
  }
  // Short ravines connect exposed bed fractures to lower scree deposits.
  // Their irregular width increases downhill; no mirrored row of pillars.
  const g1=Math.abs(x-(B?4:-10)-.22*(z-97)-4.3*Math.sin(z*.067+Number(B))),
        g2=Math.abs(x-(B?-29:28)+.34*(z-97)-1.7*Math.sin(z*.109));
  const g=(1-smooth(2.4,8.5,g1))+.50*(1-smooth(1.8,7.2,g2));
  const gulch=g*smooth(83,94,z)*(1-smooth(115,128,z));
  // Grain on freshly split faces is short-length geological roughness,
  // not broad 2D texture noise. Three independent real relief crops help
  // retain tiny angular fractures at the crest.
  const gx=cl((x+43)/86,0,1),gz=cl((z-81)/49,0,1),k=x<-12?0:x>14?2:1,
        scan=cap.sample(k,gx,gz),
        fine=(noise2(u*.22+71,v*.19+33)-.5)*.23+(noise2(u*.50+43,v*.46+9)-.5)*.10;
  // Resistant shoulder and one larger detached-scar notch produce
  // real skyline variation without adding a separate false mountain.
  const shoulder=1.65*Math.exp(-Math.pow((x-(B?-29:-32))/13,2)-Math.pow((z-103)/10,2))*smooth(7,16,y),
        notch=1.65*Math.exp(-Math.pow((x-(B?-6:3))/6,2)-Math.pow((z-111)/10,2))*smooth(24,36,y);
  return {mask,q,ledge,seam,band,domain,gulch,near,delta:macro+mask*(ledge*2.55-2.05*gulch+fine+scan*.54+shoulder-notch),soil:noise2(x*.085+38,z*.075+13)*.72+noise2(x*.24+19,z*.19+7)*.28};
 }
 // Record exact prior highland prop support; then preserve each natural
 // object's original embedment by applying only the measured surface delta.
 const moved=[];
 for(const b of batches.values())for(let i=0;i<b.matrices.length;i++){
  const M=b.matrices[i],x=M.elements[12],y=M.elements[13],z=M.elements[14];if(z<80.5||Math.abs(x)>50||y<2.5)continue;
  const old=surface(x,z,false,true,false);if(old&&Math.abs(y-old.y)<6)moved.push({M,x,z,y,old:old.y});
 }
 // Existing native CC0 drape vertices are not instanced props. Record
 // their actual signed offset from the previous exact bedrock before the
 // underlying deformation, otherwise the older scan becomes a floating
 // colored cutout. Shoreline scans and all vertices at z<=81 stay intact.
 const drapes=[];
 g.traverse(o=>{if(!o.isMesh||!o.name.startsWith('Poly Haven CC0 coastal_cliff_01 ')||!o.geometry.attributes.scanBedColor)return;
   const P=o.geometry.attributes.position,bc=o.geometry.attributes.scanBedColor,offset=new Float32Array(P.count),valid=new Uint8Array(P.count);
   for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);if(z<=81)continue;const q=surface(x,z,false,true,false);if(!q)continue;offset[i]=y-q.y;valid[i]=1;}
   drapes.push({o,P,bc,offset,valid});
 });
 // Mutate original polar vertices (and its adaptive children), never add
 // high-poly strips. The post-clipped native geometry shares exact coordinates.
 let max=0,min=0,changed=0;
 for(let i=0;i<pos.length;i+=3){if((i&2047)===0)yield;const q=structural(pos[i],pos[i+1],pos[i+2]);if(q.mask<1e-8)continue;pos[i+1]+=q.delta;}
 for(let i=0;i<a.count;i++){if((i&2047)===0)yield;const x=a.getX(i),y=a.getY(i),z=a.getZ(i),q=structural(x,y,z);if(q.mask<1e-8)continue;
  a.setY(i,y+q.delta);max=Math.max(max,q.delta);min=Math.min(min,q.delta);changed++;
 }
 // Smooth the existing V41 dense near-vertical grain without flattening
 // actual macro shoulders. Work on the indexed native topology, not image blur.
 // Shared refined vertices have unique XZ on the high slope except seam pairs
 // at the polar boundary (which this highland mask never reaches).
 // Only highland vertices participate. Preserve all their neighbours,
 // including low support vertices, and keep the exact first-edge order.
 // A zero weight cannot change a vertex in either smoothing pass.
 const edgeAdj=new Array(a.count),activeSlope=[];
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
  if(z>81&&z<133&&y>4&&Math.abs(x)<49&&slopeMask(x,y,z)>=1e-8){
   edgeAdj[i]=[];activeSlope.push(i);
  }
 }
 const ind=terrain.geometry.index.array;
 for(let i=0;i<ind.length;i+=3){
  if((i&8191)===0)yield;
  if(!edgeAdj[ind[i]]&&!edgeAdj[ind[i+1]]&&!edgeAdj[ind[i+2]])continue;
  for(let j=0;j<3;j++){
   const x=ind[i+j],y=ind[i+(j+1)%3],xa=edgeAdj[x],ya=edgeAdj[y];
   if(xa&&!xa.includes(y))xa.push(y);
   if(ya&&!ya.includes(x))ya.push(x);
  }
 }
 const ny=new Float32Array(a.count);
 for(let pass=0;pass<2;pass++){
  let cursor=0;
  for(const i of activeSlope){
   if((cursor++&1023)===0)yield;
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i),mask=slopeMask(x,y,z),near=edgeAdj[i];
   if(mask<1e-8||near.length<3){ny[i]=y;continue;}
   let num=0,den=0;for(const j of near){const L=Math.hypot(a.getX(j)-x,a.getZ(j)-z);if(L<1e-5)continue;const w=1/Math.max(.08,L);num+=a.getY(j)*w;den+=w;}
   // Broad deform instead of knife-cut ledges. Actual high vertices remain
   // distinct; low path and entire shoreline remain bit-exact.
   ny[i]=den?mix(y,num/den,Math.min(.31,mask*.34)):y;
  }for(const i of activeSlope)a.setY(i,ny[i]);
 }
 // Reconcile exact high mesh and original in-memory support query vertices.
 // No unobserved interpolator; these are the actual clipped mesh heights.
 const nativeHeight=new Map();for(let i=0;i<a.count;i++)if(a.getZ(i)>81&&oldY[i]>4&&Math.abs(a.getX(i))<49)nativeHeight.set(a.getX(i).toFixed(5)+'|'+a.getZ(i).toFixed(5),a.getY(i));
 for(let i=0;i<pos.length;i+=3)if(pos[i+2]>81&&pos[i+1]>3.5&&Math.abs(pos[i])<49){const q=nativeHeight.get(Number(Math.fround(pos[i])).toFixed(5)+'|'+Number(Math.fround(pos[i+2])).toFixed(5));if(Number.isFinite(q))pos[i+1]=q;}
 a.needsUpdate=true;terrain.geometry.computeVertexNormals();
 // Retain surveyed lowland shading at the transition; use new physical
 // slope normals for shale, sandstone, damp joints and rooted turf.
 for(let i=0;i<a.count;i++){if((i&2047)===0)yield;const x=a.getX(i),y=a.getY(i),z=a.getZ(i),q=structural(x,y,z);if(q.mask<1e-8){n.setXYZ(i,oldNorm[i*3],oldNorm[i*3+1],oldNorm[i*3+2]);continue;}
  const ny=Math.abs(n.getY(i)),steep=1-smooth(.46,.86,ny);
  const mineral=new T.Color(0x7b796e),fresh=new T.Color(0x5b625b),sand=new T.Color(0x8b8070),shale=new T.Color(0x4b5350);
  mineral.lerp(sand,.16*q.domain+.24*q.band).lerp(fresh,steep*.37).lerp(shale,q.seam*(.28+.20*steep)).lerp(shale,q.gulch*.13);
  const turf=new T.Color(0x596b46).lerp(new T.Color(0x777951),smooth(.29,.77,q.soil));
  // Native grass-covered crown and weathered apron, but rocky scarp/clefts
  // are never painted green. The two terraces share the same slope mask.
  const crestMask=smooth(94,102,z)*smooth(19,28,y),lowMask=(1-smooth(9,17,y))*(1-smooth(94,101,z));
  const soil=(1-steep)*smooth(.28,.60,q.soil)*Math.max(crestMask*.88,lowMask)*(1-smooth(.08,.62,q.gulch));
  mineral.lerp(new T.Color(0x827a69),soil*.29).lerp(turf,soil*.65);
  // Pale broken rockfall fan at the foot of the two ravines;
  // mature dark turf survives only at its margins, not dry green paint
  // across the entire headland.
  const ch=x-(B?4:-10)-.22*(z-97)-4.3*Math.sin(z*.067+Number(B)),
        d2=x-(B?-29:28)+.34*(z-97)-1.7*Math.sin(z*.109),
        spread=5.0+(94-z)*.51,
        fan=Math.max(1-smooth(1.25,Math.max(3,spread),Math.abs(ch)),.75*(1-smooth(.9,Math.max(3,spread*.8),Math.abs(d2))))*smooth(81,85,z)*(1-smooth(91,98,z))*(1-smooth(16,23,y));
  mineral.lerp(new T.Color(0x8e897b).lerp(new T.Color(0x666d68),smooth(.30,.78,q.soil)),fan*.72);
  const orig=new T.Color(c.getX(i),c.getY(i),c.getZ(i)).lerp(mineral,Math.max(q.mask*.98,fan*.68));c.setXYZ(i,orig.r,orig.g,orig.b);
 }
 max=0;min=0;changed=0;for(let i=0;i<a.count;i++){const d=a.getY(i)-oldY[i];if(Math.abs(d)>1e-5){changed++;max=Math.max(max,d);min=Math.min(min,d);}}
 n.needsUpdate=true;c.needsUpdate=true;terrain.geometry.computeBoundingBox();terrain.geometry.computeBoundingSphere();
 // Synchronize the in-memory exact interpolator's RGB as well as its
 // height. Native mesh colors are authoritative; this also updates every
 // highland scan's bedColor interpolation without repainting its source RGB.
 const nativeColor=new Map();for(let i=0;i<a.count;i++)if(a.getZ(i)>81&&oldY[i]>4&&Math.abs(a.getX(i))<49)nativeColor.set(a.getX(i).toFixed(5)+'|'+a.getZ(i).toFixed(5),[c.getX(i),c.getY(i),c.getZ(i)]);
 for(let i=0;i<pos.length;i+=3)if(pos[i+2]>81&&Math.abs(pos[i])<49){const rgb=nativeColor.get(Number(Math.fround(pos[i])).toFixed(5)+'|'+Number(Math.fround(pos[i+2])).toFixed(5));if(rgb){colors[i]=rgb[0];colors[i+1]=rgb[1];colors[i+2]=rgb[2];}}
 let drapeVertices=0,drapeMaxMove=0,drapeOffsetError=0,drapeColorDifference=0,drapeMissing=0;
 for(const d of drapes){const {o,P,bc,offset,valid}=d;
  for(let i=0;i<P.count;i++){if((i&2047)===0)yield;if(!valid[i])continue;const x=P.getX(i),y=P.getY(i),z=P.getZ(i),q=surface(x,z,true,true,false);if(!q){drapeMissing++;continue;}
   const yn=q.y+offset[i],rgb=q.color;drapeMaxMove=Math.max(drapeMaxMove,Math.abs(yn-y));P.setY(i,yn);drapeOffsetError=Math.max(drapeOffsetError,Math.abs(P.getY(i)-q.y-offset[i]));
   drapeColorDifference=Math.max(drapeColorDifference,Math.abs(rgb[0]-bc.getX(i)),Math.abs(rgb[1]-bc.getY(i)),Math.abs(rgb[2]-bc.getZ(i)));bc.setXYZ(i,...rgb);drapeVertices++;
  }
  P.needsUpdate=true;bc.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();
 }

 let props=0,maxProp=0;for(const p of moved){const q=surface(p.x,p.z,false,true,false);if(!q)continue;const d=q.y-p.old;if(Math.abs(d)>1e-6){p.M.elements[13]=p.y+d;maxProp=Math.max(maxProp,Math.abs(d));props++;}}
 // V46: real diffuse/AO capture is projected in metre coordinates on the
 // exact native terrain, not houses/props. Keep the low geometry and each
 // route anchor unchanged; subtle ground relief is shader-only.
 const mat=terrain.material;if(!mat.userData.ep07S1Cliff42){const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey.bind(mat),photo46=capturedV46();mat.userData.ep07S1Cliff42=true;
  mat.onBeforeCompile=function(sh,r){prev.call(this,sh,r);
   sh.fragmentShader=sh.fragmentShader.replace('v41Tone=mix(diffuseColor.rgb*v41Grain,v41Tone,.68);','v41Tone=mix(diffuseColor.rgb*clamp(v41Grain,.39,1.85),v41Tone,mix(.68,.24,smoothstep(81.,91.,v41P.z)));')
    .replace('v41Rock*v41Fracture*.54','v41Rock*v41Fracture*mix(.54,.27,smoothstep(81.,91.,v41P.z))');
   photo46?.apply(sh,'v41P','v41N',true);
  };mat.customProgramCacheKey=()=>key()+'.S1Cliff46-true-captured';
  window.EP07FastDetailV42?.register(mat,'s1Cliff');
 }
 // New wind-pruned groves only on sheltered non-built slope shoulders.
 // The exact native mesh surface supplies every root; local deterministic
 // random state cannot perturb authored dock fixtures or house dressing.
 const savedSeed=seed;seed=(B?0x38b01d:0x3834ab)>>>0;let groves=0,trees=0,scrub=0;
 for(const [cx,cz,rx,rz] of (B?[[-31,86,6.4,5.2],[3,84,7.2,4.7],[28,91,6.2,4.8]]:[[-32,88,6.2,5.2],[-6,83.8,7.1,3.0],[31,88,6.2,4.9]])){
  let hit=0;for(let i=0;i<18;i++){const t=i*2.399+rr(-.14,.14),rad=Math.sqrt((i+.5)/18),x=cx+Math.cos(t)*rx*rad,z=cz+Math.sin(t)*rz*rad;
   const q=surface(x,z,false,true);if(!q||z<81||q.n.y<.76||q.y<2.1||q.y>14.5)continue;
   const k=structural(x,q.y,z,true);if(k.gulch>.20||k.soil<.40)continue;
   if(i%4===1&&q.n.y>.87&&q.y<10.6){tree(x,z,rr(2.15,3.7));trees++;}
   else{shrub(x,z,rr(.68,1.45));scrub++;}hit++;
  }if(hit>0)groves++;
 }
 seed=savedSeed;
 s1Cliff42={changedVertices:changed,minDelta:min,maxDelta:max,reprojectedNativeInstances:props,maxInstanceDelta:maxProp,drapedSourceMeshes:drapes.length,drapeVertices,drapeMaxMove,drapeOffsetError,drapeColorDifference,drapeMissing,groves,trees,scrub,unchangedThroughZ:81,triangles:terrain.geometry.index.count/3};
 anchors.v42Cliff=s1Cliff42;
}
// V41 actual small talus fragments accumulated below cliff drainage
// chutes. Fragment tops inherit irregular real scan depth, convex fractured
// sides and a partly buried closed base. No upright pillars or prop piles.
if(s===1&&window.EP07V41CoastalMaterial){
 const source=window.EP07V41CoastalMaterial;
 const mat=cache.v41TalusMat||(cache.v41TalusMat=new T.MeshStandardMaterial({name:'V41 natural fractured shale talus captured mineral',map:source.map(T),color:0xa5aaa0,roughness:.92,metalness:0}));
 const pieces=[0,1,2].map(k=>{const key='V41Talus:'+k;if(cache[key])return cache[key];const P=[],U=[],I=[],N=9,ring=[];
  for(let j=0;j<N;j++){const a=j*2*Math.PI/N,rad=.70+.22*noise2(j*.67+17,k*21+9),x=Math.cos(a)*rad,z=Math.sin(a)*rad;ring.push([x,z]);P.push(x,-.36,z);U.push(.5+x*.18,.5+z*.18);}
  for(let j=0;j<N;j++){const [x,z]=ring[j],y=.20+.25*source.sample(k,.5+x*.31,.5+z*.31);P.push(x*.82,y,z*.82);U.push(.5+x*.18,.5+z*.18);}
  P.push(.08,.43+.07*source.sample(k,.53,.47),-.04);U.push(.51,.49);
  P.push(0,-.36,0);U.push(.5,.5);
  for(let j=0;j<N;j++){const n=(j+1)%N;I.push(j,n,N+j,n,N+n,N+j,N+j,N+n,N*2,j,N*2+1,n);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);const result=g.toNonIndexed();result.computeVertexNormals();cache[key]=result;return result;
 });
 let count=0;
 for(let z=77.8;z<=91;z+=1.45)for(let bx=-35;bx<=35;bx+=2.05){
  const X=bx+1.05*(noise2(bx*.37+21,z*.28+6)-.5),Z=z+.88*(noise2(bx*.43+2,z*.37+19)-.5);
  const q=surface(X,Z,false,true);if(!q||q.y<3||q.y>18||q.n.y<.62)continue;
  const ch=X-(B?4:-10)-.22*(Z-97)-4.3*Math.sin(Z*.067+Number(B)),fan=1-smooth(3,14,Math.abs(ch));
  const k=noise2(X*.22+31,Z*.34+3);if(k<.45||fan<.15&&k<.76)continue;
  const size=.17+.47*noise2(X*.54+8,Z*.48+31),height=size*(.38+.29*k),rot=new T.Quaternion().setFromUnitVectors(up,q.n).multiply(new T.Quaternion().setFromAxisAngle(up,6.28*k));
  inst(pieces[count%3],mat,X,q.y-height*.06,Z,size,height,size*(.74+.35*k),rot);count++;
 }
 // V42 broader angle-fragment fan where a real ravine reaches a
 // sheltered foot slope. Use the same three scanned loose-clast profiles,
 // with rare larger fallen slabs among smaller gravel, never a pillar.
 let extra=0,large=0;
 for(let z=81.8;z<=95.5;z+=1.15)for(let xx=-38;xx<=38;xx+=1.4){
  const X=xx+1.15*(noise2(xx*.44+21,z*.31+61)-.5),Z=z+.87*(noise2(xx*.53+52,z*.44+19)-.5);
  const q=surface(X,Z,false,true);if(!q||q.y<3||q.y>18.5||q.n.y<.66)continue;
  const ch=X-(B?4:-10)-.22*(Z-97)-4.3*Math.sin(Z*.067+Number(B)),
   d2=X-(B?-29:28)+.34*(Z-97)-1.7*Math.sin(Z*.109),spread=4.0+(96-Z)*.46,
   fan=Math.max(1-smooth(.8,spread,Math.abs(ch)),.71*(1-smooth(.8,spread*.81,Math.abs(d2)))),
   select=noise2(X*.59+61,Z*.71+19);
  if(fan<.18||select<.64-fan*.23)continue;
  const k=noise2(X*.41+19,Z*.53+13),size=.20+.60*k+(select>.81&&fan>.59?.72:0),H=size*(.43+.30*k);
  const rot=new T.Quaternion().setFromUnitVectors(up,q.n).multiply(new T.Quaternion().setFromAxisAngle(up,6.28*k));
  inst(pieces[(count+extra)%3],mat,X,q.y-H*.18,Z,size,H,size*(.76+.31*k),rot);extra++;if(size>.95)large++;
 }
 anchors.v41TalusField={count,minZ:77.8,maxZ:95.5,maximumFragmentWidth:2.8,source:'real coastal scan depth',embedded:true,extraFanFragments:extra,largerAngularSlabs:large};
}
// V40 low coastal heather: explicit small geometry clusters rooted into
// the final triangular terrain, only on sheltered naturally accumulated soil.
// Exclude surveyed village and all approach routes. No new buildings/props.
if(s===1){
 const patchMat=cache.__v40HeatherMaterial||(cache.__v40HeatherMaterial=new T.MeshStandardMaterial({name:'V40 coastal heather grey-green low ground cover',color:0x819061,roughness:1,vertexColors:true,side:T.DoubleSide}));
 let clusters=0,blades=0;
 for(let z=82;z<=112;z+=2.8)for(let x0=-44;x0<=44;x0+=3.1){
  const x=x0+1.4*(noise2(x0*.13+8,z*.19+32)-.5),zz=z+1.4*(noise2(x0*.16+41,z*.21+3)-.5);
  const q=surface(x,zz,false,true);if(!q||q.y<2.6||q.y>h*.80||q.n.y<.78)continue;
  const soil=noise2(x*.10+32,zz*.085+17)*.65+noise2(x*.25+19,zz*.22+71)*.35;
  if(soil<.53||noise2(x*.76+72,zz*.65+15)<.35)continue;
  clusters++;
  for(let i=0;i<7;i++){
   const a=i*2.399+noise2(x*.4,zz*.3)*6.28,rad=.13+.54*noise2(x+i*19.1,zz-i*12.7);
   const X=x+Math.cos(a)*rad,Z=zz+Math.sin(a)*rad,r=surface(X,Z,false,true);
   if(!r||r.n.y<.72)continue;
   const W=.17+.22*noise2(X*.59+5,Z*.41+9),H=.08+.15*noise2(X*.71+28,Z*.56+13);
   inst(smallLeaves,patchMat,X,r.y+H*.30,Z,W,H,W*.83,new T.Quaternion().setFromAxisAngle(up,a));blades++;
  }
 }
 anchors.v40UplandHeather={clusters,blades,minZ:82,maxZ:112,walkRoutesUnmodified:true};
}
yield;
window.EP07Headlands49?.({T,g,s,B,w,d,cy,surface,noise2,terrain});
yield;
for(const b of batches.values()){let im=new T.InstancedMesh(b.geo,b.mat,b.matrices.length);im.name='Island '+s+f+' V2 static '+b.mat.uuid.slice(0,8);for(let i=0;i<b.matrices.length;i++){im.setMatrixAt(i,b.matrices[i]);if(b.colors[i])im.setColorAt(i,b.colors[i]);}im.instanceMatrix.needsUpdate=true;im.castShadow=b.mat.name!=='V6 cargo hall translucent clerestory';im.receiveShadow=true;im.computeBoundingBox();im.computeBoundingSphere();g.add(im);}
if(s===3&&netWashParams&&ctx.castFactory&&window.EP07NetWashV44){
 netWashDemo=EP07NetWashV44.attach(T,{island:g,cast:ctx.castFactory,...netWashParams});
 const W=netWashDemo.washQA,front=anchors.netFishingWorkflow.receiverApproach;
 anchors.netFishingWorkflow.washValveStand=W.foot;
 anchors.netFishingWorkflow.paths.washValve=[front,[W.foot[0],front[1],front[2]],W.foot];
 anchors.netFishingWorkflow.washOperation={duration:netWashDemo.duration,neutralWorkOnly:true,noDryingClaim:true,actualNet:W.net.uuid};
}
if(s===6&&cargoDemo&&ctx.castFactory&&window.EP07WarehouseOperationV42){
 cargoDemo=EP07WarehouseOperationV42.attach(T,{demo:cargoDemo,island:g,anchors,side:B?-1:1,cast:ctx.castFactory});
 anchors.cargoTerminal.demoDuration=cargoDemo.duration;
 const P=cargoDemo.warehouseQA;anchors.s6WarehouseStaff.carryRoutes=P.plans.map(q=>q.points);
 // Same connected public free-walk network; no separate gameplay page.
 workRoute('cargo-live-receiving-to-pack',P.plans[0].points);
 workRoute('cargo-live-pack-to-shelf',P.plans[1].points);
 workRoute('cargo-live-pack-front',[P.points.packWait,P.points.pack]);
 workRoute('cargo-live-shelf-front',[P.points.shelfWait,P.points.shelf]);
}
anchors.shoreEntities=shoreEntities;
g.userData={...g.userData,station:s,face:f,localGravity:[0,-1,0],anchors,faceBounds:{x:[-w,w],z:[19,cy+d],y:[B?-3.20:-2.8,h]}};
 const shoreConnection=window.EP07ShoreConnection?.attachIsland?.(g,s,f,anchors)||null;
 const walkProvider=window.EP07IslandWalkManifest?.attach?.(g,s,f,anchors)||null;
 return {group:g,anchors,walkProvider,walkManifest:walkProvider?.manifest,shoreConnection,surfaceHeight:s1Cliff42?((x,z)=>z>81?(surface(x,z,false,true,false)?.y??height(x,z)):height(x,z)):height,...(factoryFlow?{factoryFlow}:null),...(cargoDemo?{cargoDemo}:null),...(netWashDemo?{netWashDemo}:null)};
};})();
