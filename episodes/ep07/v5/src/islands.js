/* EP07 — six harbours / twelve exterior faces. Local Y up, metres; landing 0,0,20. */
(function(){'use strict';
window.buildIsland=function(ctx,stationId,face){
const T=ctx.THREE||window.THREE,s=Number(stationId),B=face==='B',f=B?'B':'A',g=new T.Group();g.name='island'+s+f;if(!T||s<1||s>6)throw Error('Invalid island');
let seed=(s*13371+(B?72183:24859))>>>0;const R=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},rr=(a,b)=>a+(b-a)*R(),cl=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
const cache=ctx.__islandMats||(ctx.__islandMats={});
function tex(kind){if(!globalThis.document)return null;const c=document.createElement('canvas'),N=kind==='rock'?256:128;c.width=c.height=N;const x=c.getContext('2d');if(!x)return null;let im=x.createImageData(N,N),a=im.data,n=2194;const r=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};for(let j=0;j<N;j++)for(let i=0;i<N;i++){let k=(i+j*N)*4,v=205+r()*27+17*Math.sin(i*.12+j*.21)*Math.sin(j*.063);if(kind==='rock'){let p=noise2(i*.057,j*.057),q=noise2(i*.155,j*.195),s=noise2(i*.45,j*.49);v=178+p*55+(q-.5)*48+(s-.5)*33+r()*13;let fault=Math.abs(noise2(i*.078+j*.023,j*.135)-.48);if(fault<.038)v-=20*(1-fault/.038);}if(kind==='wood'){v+=11*Math.sin(i*2.1)+8*Math.sin(i*.71);if(i%21<2)v-=38;}if(kind==='stone'){let row=Math.floor(j/22);if(j%22<2||((i+(row%2)*15)%31)<2)v-=32;else v+=Math.sin(row*11.9+Math.floor(i/31)*4.7)*10;}if(kind==='metal'){if((Math.floor(i/7)*31+Math.floor(j/9)*17)%29===1)v-=24;v+=5*Math.sin(i*.8);}if(kind==='roof'&&j%17<2)v-=35;a[k]=a[k+1]=a[k+2]=cl(v,0,255);a[k+3]=255;}x.putImageData(im,0,0);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function noise2(x,z){let i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const hash=(a,b)=>{let n=(Math.imul(a,374761393)+Math.imul(b,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);}
function M(n,col,type,rough=.9,metal=0){if(cache[n])return cache[n];let map=type?(cache['tex:'+type]||(cache['tex:'+type]=tex(type))):null;let p={color:col,roughness:rough,metalness:metal};if(map)p.map=map;return cache[n]=new T.MeshStandardMaterial(p);}
const m={stone:M('stone',0x778785,'stone'),rock:M('rock',0x4b5351),basalt:M('basalt',0x384544),lighter:M('lighter',0x747d73),wet:M('wet',0x687b7c,'stone',.55,.04),concrete:M('concrete',0x8e9691,'stone'),wood:M('wood',0x9a8d76,'wood'),darkwood:M('darkwood',0x6b6a59,'wood'),lightwood:M('lightwood',0xb3a286,'wood'),plaster:M('plaster',0xc6cec2,'stone'),roof:M('roof',0x536366,'roof'),rustRoof:M('rustRoof',0x875f50,'roof'),iron:M('iron',0x819a9b,'metal',.67,.20),steel:M('steel',0xa7b4b6,'metal',.62,.25),rust:M('rust',0x825e4b,'metal',.87,.12),black:M('black',0x1d2c2b),glass:M('glass',0x6d8284,null,.22,.15),frame:M('frame',0x87948b,'wood'),lit:M('lit',0xbca473,null,.57),red:M('red',0xa24f42,'metal',.66,.24),rope:M('rope',0xaba184,'wood'),warm:M('warm',0xe2d2a4),rubber:M('rubber',0x263131)};
let suppressInstances=false;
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
function rock(x,y,z,a,b,c,mat=m.rock){inst(rocks[Math.floor(R()*rocks.length)],mat,x,y,z,a,b,c,new T.Quaternion().setFromEuler(new T.Euler(rr(-.4,.4),rr(0,6.28),rr(-.35,.35))));}
// V2 terrain: independent broad terrain masses and working waterfronts; not a row of miniature conical mountains.
const cfg=[
 {w:71,d:58,z:80,h:B?39:44,k:'fishing'},
 {w:76,d:52,z:73,h:B?24:18,k:'chalk'},
 {w:81,d:58,z:79,h:B?32:30,k:'net'},
 {w:94,d:62,z:85,h:B?41:36,k:'factory'},
 {w:79,d:64,z:85,h:B?43:44,k:'terrace'},
 {w:89,d:59,z:81,h:B?27:30,k:'rail'}
][s-1],{w,d,z:cy,h,k:kind}=cfg;
function wave(x,z){return .54*Math.sin(x*.119+Math.sin(z*.086)*1.4)+.28*Math.cos(z*.213-x*.079)+.18*Math.sin(x*.61+z*.63);}
function peak(x,z,cx,cz,rx,rz){return Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));}
function ridge(x,z,ax,az,bx,bz,wa,wb,ha,hb){let dx=bx-ax,dz=bz-az,t=cl(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1),r=Math.hypot(x-ax-dx*t,z-az-dz*t),ww=mix(wa,wb,t);return mix(ha,hb,t)*Math.pow(Math.max(0,1-r/ww),1.12);}
const smooth=(a,b,x)=>{let q=cl((x-a)/(b-a),0,1);return q*q*(3-2*q);};
// vary shore independently, but all sites share a genuine safe entrance basin.
function shore(a){let inside=0.06*Math.sin(a*3+s*1.3)+.038*Math.sin(a*6.0+(B?1.7:0))+ .020*Math.sin(a*13.0+s*1.7)+.018*(noise2(Math.cos(a)*9+32,Math.sin(a)*9+s)-.5);let cove=Math.exp(-Math.pow(Math.atan2(Math.sin(a+Math.PI*.5),Math.cos(a+Math.PI*.5))/.30,2));return 1+inside-.055*cove;}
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
   if(terrainReliefEnabled&&z>72&&y>16){terrainReliefTouched=true;
     const mask=smooth(16,24,y)*smooth(72,86,z),cx=ridgeX,zc=B?98:101;
     const rockJoint=noise2(X*.18+Z*.073+8,Z*.052+13);
     const jointFine=noise2(X*.39+Z*.11+7,Z*.12+2);
     const incision=2.0*smooth(.56,.86,rockJoint)*(.64+.36*jointFine);
     const ribA=ridge(X,Z,cx-19,zc-3,cx-3,zc+18,5.3,3.1,1.2,2.7);
     const ribB=ridge(X,Z,cx-7,zc-12,cx+10,zc+18,4.3,5.4,2.2,2.4);
     const ribC=ridge(X,Z,cx+5,zc-9,cx+23,zc+11,3.8,4.3,1.7,1.5);
     const ribD=ridge(X,Z,cx-31,zc-10,cx-20,zc+12,4.8,3.5,1.1,2.1);
     // Subdued crest teeth of distinct widths/spacing, anchored into the same continuous base.
     const crest=2.6*peak(X,Z,cx-4.8,zc+1.5,3.7,5.2)+2.1*peak(X,Z,cx+5.5,zc+4.0,3.1,4.8)+1.8*peak(X,Z,cx-13,zc+5.5,4.2,5.2);
     const micro=(jointFine-.5)*.73+(noise2(X*.9+4,Z*.46+17)-.5)*.31;
     // Undo the mechanically periodic horizontal layer amplitude only in high exposed rock.
     const oldBand=.62*faces*Math.sin(Math.PI*phase)**2*acc*taper;
     const d=cl(ribA+ribB+ribC+ribD+crest-incision+micro+oldBand-.52,-2.4,4.3);
     y=Math.max(16,y+mask*d);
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
   const start=s===4?83:s===6?80:75,blend=smooth(start,start+14,z)*(1-smooth(.81,.956,r))*smooth(1.2,3.5,y);
   if(blend>.000001){
    terrainReliefTouched=true;
    const zc=cy+17,xx=X,zz=Z;
    const cone=(cx,cz,rx,rz,power=.68)=>Math.pow(Math.max(0,1-Math.hypot((xx-cx)/rx,(zz-cz)/rz)),power);
    const rectRock=(cx,cz,rx,rz,pow=4)=>Math.pow(Math.pow(Math.abs((xx-cx)/rx),pow)+Math.pow(Math.abs((zz-cz)/rz),pow),1/pow);
    const mesa=(cx,cz,rx,rz,a=.68,b=1.04)=>1-smooth(a,b,rectRock(cx,cz,rx,rz,4.1));
    const field=(cx,cz,rx,rz)=>peak(xx,zz,cx,cz,rx,rz);
    const cleave=.5*noise2(xx*.17+zz*.07,zz*.052+15)+.5*noise2(xx*.38+zz*.10,zz*.14+3);
    const ledge=(yy,t=.48)=>{let p=(yy+.07*xx-.05*zz)/3.1;p-=Math.floor(p);return t*Math.sin(Math.PI*p)**2;};
    let target=y;
    if(s===2&&!B){
      // A: low, broad grassy dome, shallow cap with a continuous crest behind five houses.
      target=11.1*field(-5,zc-1,54,40)+.9*field(26,zc+4,25,24)+.55*(noise2(xx*.065,zz*.064)-.5);
    }else if(s===2&&B){
      // B: a concentrated cluster of several angular narrow peaks, saddle seams, lower surrounding skirt.
      const skirt=4.3*field(-2,zc,46,32);
      const peaks=Math.max(24.4*cone(-10,zc+2,15,24,.63),22.1*cone(4,zc+10,11,17,.61),18.8*cone(20,zc,12.3,16,.65),15.9*cone(-27,zc-6,13,18,.70));
      const neck=ridge(xx,zz,-19,zc-4,7,zc+7,8,7,5.2,7.1);
      target=skirt+Math.max(peaks,neck)+.85*smooth(8,19,peaks)*(cleave-.5);
    }else if(s===3&&!B){
      // A: two deliberately unequal sharp rock peaks separated by a saddle; no third smooth mound.
      const skirt=5.1*field(0,zc-2,57,38),p1=28.0*cone(-21,zc+2,19,26,.64),p2=19.0*cone(21,zc+5,18,22,.71);
      let join=ridge(xx,zz,-24,zc,20,zc+5,13,10,6.3,6.2);
      target=skirt+Math.max(p1,p2,join)+1.1*smooth(9,22,Math.max(p1,p2))*(cleave-.5);
    }else if(s===3&&B){
      // B: materially different table island: broad level rock cap, real steep outer cliff,
      // low asymmetric ledge below; not another rounded hill.
      const cap=mesa(1,zc+2,50,37,.60,1.03),terrace=mesa(-6,zc-2,58,40,.66,1.04);
      target=6.2*terrace+15.2*cap+.58*cap*(noise2(xx*.092,zz*.068)-.5);
      target-=ledge(target,.38)*smooth(.05,.7,1-cap);
    }else if(s===4&&!B){
      // Industrial A: central crag and narrow fractured adjacent ridges behind—not on—factory buildings.
      const apron=7.0*field(0,zc-1,65,41);
      const p1=29.0*cone(-11,zc+5,23,30,.66),p2=23.0*cone(24,zc+9,22,23,.69),p3=17.5*cone(-40,zc-1,21,23,.76);
      target=apron+Math.max(p1,p2,p3)+2.3*smooth(14,25,Math.max(p1,p2))*(cleave-.5);
    }else if(s===4&&B){
      // Industrial B: broader, staggered, gentler ridge shoulders with long erosion valleys.
      const rid=Math.max(ridge(xx,zz,-57,zc-3,-21,zc+12,26,24,15,31),ridge(xx,zz,-21,zc+12,16,zc+13,24,28,31,27),ridge(xx,zz,16,zc+13,57,zc-1,28,23,27,12));
      target=5.8*field(1,zc,69,42)+rid-2.1*smooth(18,31,rid)*smooth(.60,.85,cleave);
    }else if(s===5&&!B){
      // A: conspicuous steep central tower with discontinuous flank steps behind the two stair terraces.
      const shelf=6.0*mesa(1,zc-2,58,38,.46,1.08);
      const needle=35.0*cone(-4,zc+7,20,28,.61),spurL=22.6*cone(-31,zc-1,19,22,.67),spurR=23.5*cone(26,zc+7,20,24,.69);
      target=shelf+Math.max(needle,spurL,spurR)+1.35*smooth(18,30,needle)*(cleave-.5);
    }else if(s===5&&B){
      // B: wider segmented escarpment, one high sharp spur and two broad steps—not A's tower repeated.
      const spine=Math.max(ridge(xx,zz,-50,zc-4,-22,zc+6,23,20,12,28),ridge(xx,zz,-22,zc+6,13,zc+12,22,24,28,32),ridge(xx,zz,13,zc+12,50,zc-3,24,21,32,12));
      const tip=30.6*cone(18,zc+6,14,22,.66),terrace=5.7*mesa(-9,zc-3,56,39,.57,1.06);
      target=terrace+Math.max(spine,tip)-ledge(spine,.7)*smooth(9,20,spine);
    }else if(s===6&&!B){
      // A: low marine-cut platform, long broad top and short weathered sidewall.
      const lower=mesa(-3,zc-3,64,39,.62,1.05),upperCap=mesa(4,zc+1,53,32,.67,1.035);
      target=5.3*lower+12.2*upperCap+.6*upperCap*(noise2(xx*.078,zz*.063)-.5);
      target-=ledge(target,.46)*smooth(.12,.9,1-upperCap);
    }else if(s===6&&B){
      // B: lower staggered two-level rock table, displaced cap and asymmetric cliff edges.
      const lower=mesa(6,zc-4,65,40,.63,1.05),upperCap=mesa(-12,zc+4,48,30,.61,1.03),stepCap=mesa(36,zc-2,27,27,.56,1.04);
      target=5.0*lower+Math.max(10.6*upperCap,6.8*stepCap)+.4*lower*(noise2(xx*.095,zz*.071)-.5);
      target-=ledge(target,.47)*smooth(.09,.9,1-upperCap);
    }
    y=Math.max(1.2,mix(y,Math.max(1.2,target),blend));
   }
 }
 if(r>.955)y=mix(y,-.14,smooth(.955,1.02,r));if(s===1&&Math.abs(x)<34.7&&z>19.6&&z<29.5)y=Math.min(y,-.05);if(s===1&&Math.abs(x)<6.2&&z>19.3&&z<35.2)y=Math.min(y,-.035);if(s===1&&z>=32&&z<=36&&Math.abs(x)<32)y=Math.min(y,.70);if(s===1&&(Math.abs(x+22.05)<1.5||Math.abs(x-26.05)<1.5)&&z>=38&&z<=54)y=Math.min(y,.8+(z-38)*.14);
 return Math.max(-.20,y);
}
// Cartesian UVs plus terrain-dependent colors, fixed deterministic triangulation and exact height support queries.
const seg=s===1?216:180,rings=s===1?76:48,pos=[],basePos=[],colors=[],uv=[],idx=[],Cveg=new T.Color(0x7e8d67),Crock=new T.Color(0x747670),Cshore=new T.Color(0x9b998a),Ccliff=new T.Color(0x52564e),co=new T.Color();
for(let j=0;j<=rings;j++)for(let i=0;i<=seg;i++){let a=i/seg*Math.PI*2,r=j/rings,rad=shore(a),x=Math.cos(a)*w*r*rad,z=cy+Math.sin(a)*d*r*rad,y=height(x,z);pos.push(x,y,z);if(terrainReliefTouched){terrainReliefEnabled=false;basePos.push(x,height(x,z),z);terrainReliefEnabled=true;}else basePos.push(x,y,z);uv.push(x*.19,z*.19);let sx=(height(x+.70,z)-height(x-.70,z))/1.40,sz=(height(x,z+.70)-height(x,z-.70))/1.40,slope=Math.hypot(sx,sz),n=noise2(x*.14+8,z*.15),nn=noise2(x*.46,z*.59);let exposed=cl(.07+slope*.33+y/h*.12+(n-.5)*.47,0,1);if(kind==='terrace'||kind==='factory')exposed=cl(exposed+.12,0,1);if(s>1&&z>75){let pointed=(s===2&&B)||(s===3&&!B)||(s===4&&!B)||(s===5&&!B);if(pointed)exposed=cl(exposed+smooth(8,21,y)*.31*smooth(75,89,z),0,1);else exposed=cl(exposed+smooth(.42,1.12,slope)*.16*smooth(75,89,z),0,1);}if(s===1)exposed=cl(.18+smooth(.35,1.1,slope)*.54+smooth(8,23,y)*.35+(n-.5)*.35,0,1);if(r>.87)exposed=mix(exposed,1,smooth(.87,1,r));co.copy(Cveg).lerp(Crock,exposed).lerp(Ccliff,cl(slope*.11,0,.18)).lerp(Cshore,cl((1-smooth(.83,.97,r))*.07+nn*.10,0,.17));let plane=(y+.095*x-.048*z)/4.8,band=plane-Math.floor(plane);let weathering=(1-smooth(.045,.20,Math.abs(band-.18)))*smooth(.38,.82,exposed)*smooth(3,9,y);if(s===1&&y>16)weathering*=1-smooth(16,24,y)*(.40+.28*noise2(x*.18+9,z*.051+12));let fissure=smooth(.34,.60,exposed)*smooth(4,12,y),plate=noise2(x*.041+17,z*.059+9);co.lerp(Crock,fissure*smooth(.36,.67,plate)*.49);co.lerp(Ccliff,weathering*.47);co.multiplyScalar(.90+.20*nn+.08*(n-.5));colors.push(co.r,co.g,co.b);if(j<rings&&i<seg){let k=j*(seg+1)+i,k2=k+seg+1;idx.push(k,k+1,k2,k+1,k2+1,k2);}}
const low=pos.length/3;for(let i=0;i<=seg;i++){let a=i/seg*Math.PI*2,r=shore(a),x=Math.cos(a)*w*r*.985,z=cy+Math.sin(a)*d*r*.985;pos.push(x,B?-3.2:-2.8,z);basePos.push(x,B?-3.2:-2.8,z);uv.push(x*.19,z*.19);colors.push(.21,.23,.23);if(i<seg){let j=rings*(seg+1)+i;idx.push(j,j+1,low+i,low+i,j+1,low+i+1);}}
let bot=pos.length/3;pos.push(0,B?-3.2:-2.8,cy);basePos.push(0,B?-3.2:-2.8,cy);uv.push(0,cy*.19);colors.push(.18,.20,.20);for(let i=0;i<seg;i++)idx.push(bot,low+i,low+i+1);
let tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(pos,3));tg.setAttribute('color',new T.Float32BufferAttribute(colors,3));tg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));tg.setIndex(idx);tg.computeVertexNormals();let gt=cache.__groundTex||(cache.__groundTex=tex('rock'));let gKey=s===1?'__heroGroundV3':'__ground';if(!cache[gKey]){let p={vertexColors:true,roughness:.93,side:T.DoubleSide};if(gt){p.map=gt;p.bumpMap=gt;p.bumpScale=.035;}cache[gKey]=new T.MeshStandardMaterial(p);
 if(gt)cache[gKey].onBeforeCompile=(sh)=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vIslandP;varying vec3 vIslandN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvIslandP=position;vIslandN=normal;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vIslandP;varying vec3 vIslandN;').replace('#include <map_fragment>','\n#ifdef USE_MAP\nvec3 W=pow(abs(normalize(vIslandN)),vec3(4.0));W/=max(.0001,W.x+W.y+W.z);vec4 a=texture2D(map,vIslandP.zy*.23);vec4 b=texture2D(map,vIslandP.xz*.23);vec4 c=texture2D(map,vIslandP.xy*.23);diffuseColor*=a*W.x+b*W.y+c*W.z;'+(s===1?'\n diffuseColor.rgb*=vec3(.68,.92,1.11);':'')+'\n#endif\n');};
}let terrain=mesh(tg,cache[gKey],'V2 continuous coastal bedrock');terrain.updateMatrixWorld(true);
function surface(x,z,needColor=false,useFinal=needColor){const samplePos=useFinal?pos:basePos;let a=Math.atan2((z-cy)/d,x/w);if(a<0)a+=2*Math.PI;let i=Math.min(seg-1,Math.floor(a/(2*Math.PI)*seg)),r=Math.hypot(x/w,(z-cy)/d),j0=cl(Math.floor(r/shore(a)*rings),0,rings-1),P=k=>[samplePos[k*3],samplePos[k*3+1],samplePos[k*3+2],k];
 function test(A,B,C){let D=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]);if(Math.abs(D)<1e-12)return null;let u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/D,v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/D,t=1-u-v;if(Math.min(u,v,t)<-1e-7)return null;let n=new T.Vector3(B[0]-A[0],B[1]-A[1],B[2]-A[2]).cross(new T.Vector3(C[0]-A[0],C[1]-A[1],C[2]-A[2])).normalize();if(n.y<0)n.negate();let result={y:u*A[1]+v*B[1]+t*C[1],n};if(needColor)result.color=[0,1,2].map(k=>u*colors[A[3]*3+k]+v*colors[B[3]*3+k]+t*colors[C[3]*3+k]);return result;}
 for(let j=Math.max(0,j0-2);j<=Math.min(rings-1,j0+2);j++){let A=j*(seg+1)+i,B=A+seg+1,q=test(P(A),P(A+1),P(B))||test(P(A+1),P(B+1),P(B));if(q)return q;}return null;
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
function leaf(typ,col,x,y,z,sx,sy,sz,rot){inst(canopy[typ],foliageMats[col%6],x,y,z,sx,sy,sz,new T.Quaternion().setFromEuler(new T.Euler(.065,rot,.11)));}
function shrub(x,z,sz=1){let q=surface(x,z);if(!q)return;let final=surface(x,z,false,true)||q,prior=suppressInstances;if(z>75&&(!final||final.n.y<.49||final.y>h*.88))suppressInstances=true;let yy=(final||q).y;for(let i=0;i<6;i++){let t=i*2.399,r=rr(.1,.54)*sz;leaf(0,i%6,x+Math.cos(t)*r,yy+sz*.24,z+Math.sin(t)*r,sz*rr(.42,.70),sz*rr(.35,.69),sz*rr(.41,.65),t);}suppressInstances=prior;}
function tree(x,z,H){let q=surface(x,z);if(!q||q.n.y<.57)return;let final=surface(x,z,false,true)||q,prior=suppressInstances;if(z>75&&(!final||final.n.y<.58||final.y>h*.83))suppressInstances=true;let y=(final||q).y,dx=rr(-.20,.20)*H,dz=rr(-.10,.10)*H,pine=R()< (s===4||s===6?.65:.38),base=[x,y-.09,z],fork=[x+dx*.4,y+H*.42,z+dz*.4],top=[x+dx,y+H*.92,z+dz];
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
function clast(x,z,a,b,c,mat=m.rock,tilt=false){if(Math.abs(x)<5.0&&z>=18&&z<=40)return;let q=surface(x,z);if(!q||(s===1&&window.EP07GeoScan&&q.y>8))return;q=surface(x,z,false,true)||q;let p=new T.Vector3(x,q.y,z).addScaledVector(q.n,-b*.48),rot;if(tilt){let xdir=new T.Vector3(1,0,0),v=xdir.addScaledVector(q.n,-xdir.dot(q.n)).normalize(),u=new T.Vector3().crossVectors(v,q.n).normalize();rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v,q.n,u));}else rot=new T.Quaternion().setFromEuler(new T.Euler(rr(-.25,.25),rr(0,6.28),rr(-.25,.25)));inst(rocks[Math.floor(R()*rocks.length)],mat,p.x,p.y,p.z,a,b,c,rot);}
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
function rail(x1,z1,x2,z2,y=0,mat=m.iron){let dx=x2-x1,dz=z2-z1,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/2.2));for(let i=0;i<=n;i++){let x=x1+dx*i/n,z=z1+dz*i/n;pipe([x,y,z],[x,y+1.03,z],.055,mat);}pipe([x1,y+1.03,z1],[x2,y+1.03,z2],.045,mat);pipe([x1,y+.52,z1],[x2,y+.52,z2],.035,mat);}
function bollard(x,z){cyl(x,.11,z,.17,.22,m.iron);cyl(x,.28,z,.115,.28,m.iron);cyl(x,.44,z,.19,.05,m.rust);}
function roof(x,y,z,w,d,rise,mat){let u=w/2+.38,v=d/2+.33,p=[-u,0,-v,u,0,-v,-u,0,v,u,0,v,-u,rise,0,u,rise,0],id=[0,5,1,0,4,5,4,3,5,4,2,3,0,2,4,1,5,3,0,1,3,0,3,2],uv=[0,0,1,0,0,1,1,1,0,.5,1,.5];let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(id);ge=ge.toNonIndexed();ge.computeVertexNormals();let o=mesh(ge,mat,'pitched roof');o.position.set(x,y,z);for(let a of [-1,1])beam([x-u,y,z+a*v],[x+u,y,z+a*v],.08,m.darkwood);beam([x-u,y+rise,z],[x+u,y+rise,z],.09,m.steel);for(let x0=x-u+.25;x0<x+u;x0+=.85)for(let sign of [-1,1])beam([x0,y+rise+.02,z],[x0,y+.025,z+sign*v],.027,m.darkwood);}
function gable(x,y,z,w,d,rise,mat,wall){let u=w/2+.3,v=d/2+.28,p=[-u,0,-v,u,0,-v,-u,0,v,u,0,v,0,rise,-v,0,rise,v],ids=[0,5,4,0,2,5,1,5,3,1,4,5],uv=[0,0,1,0,0,1,1,1,.5,0,.5,1];let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(ids);ge=ge.toNonIndexed();ge.computeVertexNormals();let a=mesh(ge,mat,'gable roof');a.position.set(x,y,z);
for(let zz of [-d/2,d/2]){let p2=[-w/2,0,zz,w/2,0,zz,0,rise,zz],gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(p2,3));gg.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));gg.setIndex(zz<0?[0,2,1]:[0,1,2]);gg.computeVertexNormals();let o=mesh(gg,wall,'gable end');o.position.set(x,y,z);}for(let zz=z-v+.3;zz<z+v;zz+=.7){beam([x,y+rise+.025,zz],[x-u,y+.01,zz],.032,m.darkwood);beam([x,y+rise+.025,zz],[x+u,y+.01,zz],.032,m.darkwood);}beam([x,y+rise+.035,z-v],[x,y+rise+.035,z+v],.10,m.steel);}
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
 if(window.EP07GeoScan){
   // Deform a complete scanned surface into the existing cliff envelope rather than stack raw rectangular
   // scan crops in midair. The source mesh keeps its UV/triangle topology, and original depth becomes relief.
   function drape(key,idx,xc,zc,wx,wz,ry,amp,ground=false){
     let o=window.EP07GeoScan.make(T,key,idx);o.geometry=o.geometry.clone();let geo=o.geometry,b=geo.boundingBox,c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()),p=geo.attributes.position,cx=Math.cos(ry),sz=Math.sin(ry),fade=new Float32Array(p.count),bedColor=new Float32Array(p.count*3);
     for(let i=0;i<p.count;i++){
       let x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=(x-b.min.x)/size.x,v=ground?(z-b.min.z)/size.z:(y-b.min.y)/size.y;
       let lx=(u-.5)*wx,lz=(v-.5)*wz;let X=xc+lx*cx-lz*sz,Z=zc+lx*sz+lz*cx;
       let q=surface(X,Z,true);if(!q){p.setXYZ(i,X,-2.5,Z);continue;}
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
vec3 bed=max(vScanBed,vec3(.018))*vec3(.68,.92,1.11)*.67;
vec3 hue=clamp(diffuseColor.rgb/scanL,vec3(.72),vec3(1.32));
float grain=clamp(pow(scanL/.17,.52),.54,1.55);
vec3 scanTone=bed*grain*mix(vec3(1.),hue,.32);
diffuseColor.rgb=mix(bed,scanTone,smoothstep(.10,.85,vScanFade));
diffuseColor.a*=vScanFade;`);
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
   for(const [i,x,z,wx,wz,ry] of [[0,shift-18,86,31,29,.17],[1,shift+1,102,30,28,-.08],[2,shift+20,91,28,27,-.20]]){
     drape('coastal_cliff_01',i,x,z,wx,wz,ry,1.30);
   }
   // Different geological source and scale across shoulder; avoid aligned repeated model silhouettes.
   for(const [x,z,wx,wz,ry] of [[shift-8,100,10,12,-.22],[shift+7,101,9,12,.68],[shift-17,88,12,14,.42],[shift+18,89,13,12,-.30]]){
     drape('rock_face_01',0,x,z,wx,wz,ry,1.6);
   }
   // Actual shoreline rock beds follow shoreline grade, embedded behind physical tide-line rubble.
   for(const [i,x,z,ry,wx,wz] of [[0,-54,50,-.41,13,20],[1,54,59,.57,13,18]]){
     drape('coast_rocks_03',i,x,z,wx,wz,ry,1.25,true);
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
function deckAt(x,z,wx,wz,y=0,wood=false){let top=wood?m.wood:m.wet;box(x,y-.23,z,wx,.46,wz,wood?(s===1?coastalFinish("pile"):m.darkwood):m.stone);box(x,y-.045,z,wx,.09,wz,top);
 for(let j=1;j<wz;j+=wood?.72:2.4)box(x,y+.004,z-wz/2+j,wx,.008,.014,wood?m.darkwood:m.stone);
 for(let i=-wx/2+.55;i<wx/2;i+=3.3)for(let zz of [z-wz/2+.43,z+wz/2-.43]){let q=surface(x+i,zz),gy=q?Math.min(q.y,y-.55):B?-3.2:-2.8,ht=Math.max(.34,y-.25-gy+.12);box(x+i,y-.25-ht*.5,zz,.31,ht,.31,wood?(s===1?coastalFinish("pile"):m.darkwood):m.stone);if(s===1&&wood&&gy<-.18){let wetTop=Math.min(y-.25,.24);if(wetTop>gy)box(x+i,(wetTop+gy)*.5,zz,.318,wetTop-gy,.318,coastalFinish("wet"));}}
 if(wood)for(let i=-wx/2+.6;i<wx/2-2.2;i+=3.3){let zz=z-wz/2+.48,q=surface(x+i,zz),low=q?Math.min(q.y-.10,y-.7):B?-3.2:-2.8;beam([x+i,low,zz],[x+i+2.0,y-.35,zz],.125,m.darkwood);}}
function walk(a,b,width=2.8,wood=false,rails=false){let aa=new T.Vector3(...a),bb=new T.Vector3(...b),v=bb.clone().sub(aa),len=v.length();if(len<.05)return;let center=aa.clone().add(bb).multiplyScalar(.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),v.normalize()),offset=new T.Vector3(0,-.12,0).applyQuaternion(q);center.add(offset);inst(bx,wood?m.darkwood:m.stone,center.x,center.y,center.z,width,.24,len+.014,q);
 let upv=new T.Vector3(0,.12,0).applyQuaternion(q);let c=center.clone().add(upv);inst(bx,wood?m.wood:m.wet,c.x,c.y-.035,c.z,width,.07,len+.014,q);
 let dx=b[0]-a[0],dz=b[2]-a[2],ll=Math.hypot(dx,dz),nx=-dz/ll,nz=dx/ll;for(let i=0;i<=Math.ceil(len/2.4);i++){let f=i/Math.ceil(len/2.4),xx=mix(a[0],b[0],f),yy=mix(a[1],b[1],f),zz=mix(a[2],b[2],f);for(let sign of [-1,1]){let sx=xx+nx*(width*.5-.13)*sign,sz=zz+nz*(width*.5-.13)*sign,q0=surface(sx,sz),low=q0?Math.min(q0.y-.12,yy-.43):B?-3.2:-2.8;let ht=yy-.13-low;box(sx,low+ht*.5,sz,.24,ht,.24,wood?m.darkwood:m.concrete);if(rails)pipe([sx,yy,sz],[sx,yy+1.02,sz],.045,m.iron);}}
 if(rails)for(let sign of [-1,1])for(let hh of [.50,1.02])pipe([a[0]+nx*(width*.5-.13)*sign,a[1]+hh,a[2]+nz*(width*.5-.13)*sign],[b[0]+nx*(width*.5-.13)*sign,b[1]+hh,b[2]+nz*(width*.5-.13)*sign],.035,m.iron);
}
function retaining(x,z,wid,dep,top){let q=surface(x,z),low=q?Math.min(q.y-.18,top-.4):-1.6;let ht=top-low;box(x,low+ht*.5,z,wid,ht,dep,m.stone);box(x,top-.085,z,wid+.05,.17,dep+.05,m.concrete);}
function foundation(x,z,ww,dd,y){let q=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([a,b])=>surface(x+a*ww*.46,z+b*dd*.46)?.y??-.25);let low=Math.min(...q,y-.25),ht=y-low;box(x,low+ht*.5-.10,z,ww+.15,ht+.20,dd+.15,m.stone);}
function openWall(x0,x1,y0,y1,z,d,mat,holes){let cur=x0;for(let o of holes.sort((a,b)=>a[0]-b[0])){let [a,b,lo,hi]=o;if(a-cur>.001)box((a+cur)/2,(y0+y1)/2,z,a-cur,y1-y0,d,mat);if(lo>y0+.001)box((a+b)/2,(y0+lo)/2,z,b-a,lo-y0,d,mat);if(y1-hi>.001)box((a+b)/2,(hi+y1)/2,z,b-a,y1-hi,d,mat);cur=b;}if(x1-cur>.001)box((cur+x1)/2,(y0+y1)/2,z,x1-cur,y1-y0,d,mat);}
function trimWindow(x,y,z,wid,ht,lit=false){box(x,y,z-.015,wid,ht,.025,lit?m.lit:m.glass);for(let a of [-1,1]){box(x+a*wid*.5,y,z-.065,.075,ht+.13,.105,m.frame);box(x,y+a*ht*.5,z-.065,wid+.15,.075,.105,m.frame);}box(x,y,z-.068,.045,ht,.10,m.frame);box(x,y-ht*.5-.06,z-.09,wid+.20,.07,.21,m.lightwood);}
function stairUp(x,z,width,from,to,nOverride){let rise=to-from,n=nOverride||Math.max(1,Math.ceil(rise/.17)),r=rise/n,t=.30;
 for(let i=0;i<n;i++){let y=from+(i+1)*r;box(x,(from+y)/2,z+(i+.5)*t,width,y-from,t+.006,m.stone);box(x,y-.028,z+(i+.5)*t,width+.035,.056,t+.025,m.concrete);}
 for(let s of [-1,1]){for(let i=0;i<=n;i+=Math.max(1,Math.floor(n/4))){let y=from+Math.min(i+1,n)*r;pipe([x+s*(width/2-.08),y,z+i*t],[x+s*(width/2-.08),y+.99,z+i*t],.04,m.iron);}pipe([x+s*(width/2-.08),from+.99,z],[x+s*(width/2-.08),to+.99,z+n*t],.045,m.iron);}
 return z+n*t;}
// Station 1 only: salt-aged coastal clapboard/batten/roof/deck materials at physical scale.
// Art-directed paint and grain are local procedural material assets, not photographic plates.
function coastalFinish(kind,variant=0){
 let key='coastalV5:'+kind+':'+variant;if(cache[key])return cache[key];
 const palette={vertical:[0x6b6d66,0x716b60,0x5d655f,0x77736b],horizontal:[0x746d5c,0x656c68,0x66645c,0x80776a],red:[0x925d4d],slate:[0x515751,0x626662,0x4f595a],roofwood:[0x655e52,0x565854],deck:[0x8b8070],pile:[0x544e43],trim:[0x54544d,0x6d746a,0x8b8575],wet:[0x484e45]};
 const base=palette[kind][variant%palette[kind].length],m0=new T.MeshStandardMaterial({name:'EP07.CostalWorkshop.'+kind,color:base,roughness:kind==='wet'?.67:.90,metalness:0});
 m0.userData={ep07PBR:'coastalFinish',ep07Texture:'coastalFinish',physicalTile:true};
 if(!globalThis.document){return cache[key]=m0;}
 let texKey='coastalMap:'+kind;
 let texture=cache[texKey];
 const roof=kind==='slate'||kind==='roofwood',horizontal=kind==='horizontal',flat=kind==='deck'||roof,vertical=kind==='vertical'||kind==='red';
 const dim=roof?[1.8,1.65]:flat?[3.2,1.65]:horizontal?[3.2,1.6]:vertical?[1.45,3.2]:[1.0,2.4];
 if(!texture){let c=document.createElement('canvas');c.width=c.height=512;let a=c.getContext('2d'),im=a.createImageData(512,512),data=im.data;
  for(let j=0;j<512;j++)for(let i=0;i<512;i++){
   let u=i/512,v=j/512,U=horizontal||flat?v:u,V=horizontal||flat?u:v,n=noise2(u*12+11,v*8+27),small=noise2(u*80,v*241);
   let boardN=roof?5:flat?8:horizontal?9:8,b=U*boardN,bn=Math.floor(b),q=b-bn,boardColor=noise2(bn*3.1+7,21),grain=noise2(q*13+.15*noise2(q*4,V*3),V*3.3+bn*7);
   let edge=Math.min(q,1-q),seam=1-smooth(.008,.036,edge),lip=(1-smooth(.025,.07,edge))*(1-seam);
   let endJoint=0;if(flat||horizontal){let L=V*(roof?4:1.35)+((bn%2)*.5);endJoint=(1-smooth(.003,.014,Math.abs(L-Math.round(L))))*(.75+.25*n);}
   let weather=smooth(.52,.85,noise2(u*7+40,v*6+19)),rust=smooth(.67,.91,noise2(u*18+8,v*15+2));
   let a0=.84+.13*boardColor+.08*grain+.07*(n-.5)+.035*(small-.5)-.29*seam-.24*endJoint+.055*lip;
   if(roof)a0=.78+.18*boardColor+.09*noise2(u*21,v*31)-.25*seam-.26*endJoint+.08*lip;
   if(!flat&&!horizontal&&!vertical)a0=.87+.10*grain+.035*small-.13*seam;
   a0=mix(a0,.88,weather*.16);let k=(j*512+i)*4;
   data[k]=cl(255*(a0+.022*rust),0,255);data[k+1]=cl(255*a0,0,255);data[k+2]=cl(255*(a0-.018*rust),0,255);data[k+3]=255;
  }a.putImageData(im,0,0);texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;cache[texKey]=texture;
 }
 m0.map=texture;
 m0.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n varying vec3 vCoastalP; varying vec3 vCoastalNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\n vec4 epC=vec4(position,1.); vec3 epN=normal;\n#ifdef USE_INSTANCING\n epC=instanceMatrix*epC; epN=mat3(instanceMatrix)*epN;\n#endif\n vCoastalP=epC.xyz; vCoastalNormal=normalize(epN);');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n varying vec3 vCoastalP; varying vec3 vCoastalNormal;').replace('#include <map_fragment>',`#ifdef USE_MAP
   vec3 cN=abs(normalize(vCoastalNormal)); vec2 cUv=${flat?'vCoastalP.xz':'cN.z>cN.x?vCoastalP.xy:vCoastalP.zy'};
   vec4 timber=texture2D(map,cUv/vec2(${dim[0].toFixed(2)},${dim[1].toFixed(2)}));
   diffuseColor*=timber;
   #endif`);
 };m0.customProgramCacheKey=()=> 'coastalFinishUV:'+Number(flat)+':'+dim.join('x');return cache[key]=m0;
}
function coastalHouse(x,z,ww,dd,H,style,ground,stilt,gableFront,accent){
 const y=ground+stilt,front=z-dd/2,back=z+dd/2,D=.18,dx=x-ww*.25,wwin=Math.min(1.24,ww*.23),wx=x+ww*.23;
 const hash=Math.abs(Math.round(x*17+z*11)),v=hash%4,tall=H>4.9,boardKind=v===1?'horizontal':'vertical',wall=coastalFinish(style==='red'?'red':boardKind,v),trim=coastalFinish('trim',v%3),pile=coastalFinish('pile'),wet=coastalFinish('wet'),roofMat=coastalFinish(v===3?'roofwood':'slate',v%3);
 let glazing=cache.__coastalGlass;if(!glazing){glazing=cache.__coastalGlass=new T.MeshPhysicalMaterial({name:'coastal sealed glazing',color:0x98a7a2,roughness:.17,metalness:.05,transparent:true,opacity:.50,depthWrite:false,side:T.DoubleSide,ior:1.5,envMapIntensity:.55});glazing.userData={ep07Glass:true};}
 // Local footing precise to actual terrain; wet timber socks are part of the same vertical pile, not decals.
 if(stilt>.1){for(let xo of [-ww*.39,ww*.39])for(let zo of [-dd*.35,dd*.35]){let sx=x+xo,sz=z+zo,q=surface(sx,sz,false,true),gy=q?Math.min(q.y-.10,ground-.22):-2.8,height=y-gy,wetH=Math.min(.55,height*.42);box(sx,gy+height*.5,sz,.27,height,.27,pile);box(sx,gy+wetH*.5,sz,.282,wetH,.282,wet);beam([sx,gy+.2,sz],[x+xo*.4,y-.13,z-zo],.13,pile);}}
 else foundation(x,z,ww,dd,y+.05);
 box(x,y-.05,z,ww+.18,.20,dd+.17,pile);
 // All openings are cut in real wall shells: horizontal dimension is h-axis, depth is normal-axis.
 function wallFace(axis,pos,lo,hi,Y0,Y1,holes){let cur=lo;const part=(a,b,c,d)=>{if(b-a<.001||d-c<.001)return;if(axis==='z')box((a+b)/2,(c+d)/2,pos,b-a,d-c,D,wall);else box(pos,(c+d)/2,(a+b)/2,D,d-c,b-a,wall);};for(let [a,b,l,u] of holes.slice().sort((a,b)=>a[0]-b[0])){part(cur,a,Y0,Y1);part(a,b,Y0,l);part(a,b,u,Y1);cur=b;}part(cur,hi,Y0,Y1);}
 function paneAt(axis,pos,sign,c,cy,w,h,gl=true,center=true){const Q=(u,Y,deep,a,b,d,mat)=>axis==='z'?box(u,Y,pos+sign*deep,a,b,d,mat):box(pos+sign*deep,Y,u,d,b,a,mat);
  // Real recessed glass and jamb: wall exterior +/-D/2; pane at center; frame front at exterior edge.
  Q(c,cy,0,w,h,.018,gl?glazing:trim);for(let side of [-1,1]){Q(c+side*(w/2+.035),cy,.10,.085,h+.17,.13,trim);Q(c,cy+side*(h/2+.035),.10,w+.14,.085,.13,trim);}if(center)Q(c,cy,.105,.042,h,.105,trim);
  Q(c,cy-h/2-.075,.14,w+.20,.072,.24,trim);
 }
 const lowHoles=[[dx-.46,dx+.46,y+.05,y+1.97],[wx-wwin/2,wx+wwin/2,y+1.02,y+2.13]];
 wallFace('z',front,x-ww/2,x+ww/2,y+.05,tall?y+2.8:y+H,lowHoles);paneAt('z',front,-1,wx,y+1.575,wwin,1.11,true,v!==2);
 // Door leaf remains open to interior as in original; no changes to floor/threshold/approach.
 for(let a of [-1,1])box(dx+a*.49,y+1.0,front-.04,.10,2.02,.18,trim);
 box(dx,y+2.01,front-.04,1.06,.09,.18,trim);box(dx-.42,y+1.03,front+.43,.065,1.86,.83,pile);box(dx-.42,y+1.07,front+.73,.10,.08,.06,m.steel);
 if(tall){const left=x-ww*.25,right=x+ww*.27;
  // Balcony has a real upper door vs V4 window opening above an inaccessible platform.
  wallFace('z',front,x-ww/2,x+ww/2,y+2.8,y+H,[[left-.48,left+.48,y+2.8,y+4.53],[right-.57,right+.57,y+3.22,y+4.38]]);
  paneAt('z',front,-1,left,y+3.665,.96,1.73,true,false);paneAt('z',front,-1,right,y+3.80,1.14,1.16);
  box(x,y+2.72,z,ww-.20,.15,dd-.20,pile);
  let bx0=x-ww*.11;deckAt(bx0,front-.79,ww*.65,1.41,y+2.72,true);rail(bx0-ww*.31,front-1.40,bx0+ww*.31,front-1.40,y+2.72,m.iron);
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
 box(x,y+.28,z,ww+.055,.12,dd+.055,pile);
 // Roof pitch, ridge and gable envelope retain V4 shape and RNG. Real rim/soffit thickness; tilt texture stops broad stretched UV.
 let rise=(gableFront?ww:dd)*(.23+rr(0,.08)),U=ww/2+.30,V=dd/2+.28;
 if(gableFront){
  gable(x,y+H,z,ww,dd,rise,roofMat,wall);
  for(let sz of [-1,1]){let Z=z+sz*V;beam([x-U,y+H-.034,Z],[x,y+H+rise-.034,Z],.14,trim);beam([x,y+H+rise-.034,Z],[x+U,y+H-.034,Z],.14,trim);}
  for(let sg of [-1,1]){beam([x+sg*U,y+H-.06,z-V],[x+sg*U,y+H-.06,z+V],.13,pile);if(v!==1)pipe([x+sg*U,y+H-.035,z-V],[x+sg*U,y+H-.035,z+V],.055,m.iron);}
 }else{
  roof(x,y+H,z,ww,dd,rise,roofMat);for(let sg of [-1,1]){beam([x-U,y+H-.055,z+sg*V],[x+U,y+H-.055,z+sg*V],.12,pile);if(v!==1)pipe([x-U,y+H-.025,z+sg*V],[x+U,y+H-.025,z+sg*V],.055,m.iron);}
 }
 // Roof supports physically drained to side wall, no pipe suspended off eave.
 if(v!==1){let Z=gableFront?front+.3:front-.26,X=gableFront?x+U:x+ww*.44;pipe([X,y+H-.03,Z],[X,y+.22,Z],.036,m.iron);for(let Y of [y+.80,y+H*.58]){let wallX=gableFront?x+ww*.5:X,wallZ=gableFront?Z:front;pipe([wallX,Y,wallZ],[X,Y,Z],.026,m.iron);}}
 if(v%3===0||tall){let ch=x+ww*.21,cz=z+dd*.20;box(ch,y+H+rise*.62+.58,cz,.5,1.35,.46,m.stone);box(ch,y+H+rise*.62+1.29,cz,.64,.16,.60,trim);}
 // Interior minimal furnishing visible through openings, varied with existing use.
 box(x+ww*.18,y+.72,z-.11,1.10,.07,.60,pile);for(let a of [-1,1])for(let b of [-1,1])box(x+ww*.18+a*.46,y+.35,z-.11+b*.24,.05,.69,.05,pile);box(x-ww*.22,y+.47,z+dd*.25,.92,.94,.49,trim);
 deckAt(x,front-.60,ww+.34,1.23,y,true);if(stilt>.1)stairUp(dx,front-1.22-Math.ceil(stilt/.17)*.30,1.22,ground,y);
 return {door:[dx,y,front-1.12],x,z,y,ww,dd};
}

function houseV2(x,z,ww,dd,H,style,ground=0,stilt=0,gableFront=true,accent=false){if(s===1)return coastalHouse(x,z,ww,dd,H,style,ground,stilt,gableFront,accent);let floor=ground+stilt,y=floor,wall=style==='white'?m.plaster:style==='stone'?m.concrete:style==='red'?m.red:m.wood,wood=style==='wood'||style==='red',D=.15,front=z-dd/2,back=z+dd/2;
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
 box(x,y+.28,z,ww+.055,.12,dd+.055,wood?m.darkwood:m.stone);let rr0=(gableFront?ww:dd)*(.23+rr(0,.08));if(gableFront)gable(x,y+H,z,ww,dd,rr0,accent?m.rustRoof:m.roof,wall);else roof(x,y+H,z,ww,dd,rr0,m.roof);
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
function serviceShed(x,z,ww,dd,H,y=0,wood=false){let wall=wood?m.wood:m.concrete,front=z-dd*.5,pw=ww*.43;
 foundation(x,z,ww,dd,y+.02);box(x,y-.03,z,ww+.2,.14,dd+.2,m.stone);
 openWall(x-ww*.5,x+ww*.5,y,y+H,front,.18,wall,[[x-pw/2,x+pw/2,y+.001,y+H*.68]]);
 box(x,y+H*.5,z+dd*.5,ww,H,.17,wall);for(let s of [-1,1]){box(x+s*ww*.5,y+H*.5,z,.18,H,dd,wall);box(x+s*ww*.5,y+H*.74,z,.06,.81,dd*.57,m.glass);box(x+s*ww*.5,y+H*.83,z,.09,.07,dd*.60,m.iron);}
 for(let a of [-1,1])box(x+a*pw/2,y+H*.34,front-.04,.16,H*.68,.24,m.iron);box(x,y+H*.68,front-.035,pw+.2,.16,.20,m.iron);
 roof(x,y+H,z,ww,dd,dd*.13,m.roof);for(let j=0;j<7;j++){let xx=x-ww*.37+j*ww*.12;box(xx,y+H*.84,front-.025,ww*.065,.64,.035,m.glass);box(xx,y+H*.84,front-.05,.055,.64,.05,m.iron);}
 // Shell has genuine cargo clearance; visible support columns inside.
 for(let a of [-1,1])for(let b of [-1,1])box(x+a*ww*.34,y+H*.5,z+b*dd*.30,.16,H,.16,m.iron);
 for(let s of [-1,1])box(x+s*ww*.5,y+.23,z,.12,.45,dd+.12,m.stone);crateStack(x-ww*.38,z+dd*.24,y,2);
}
function tank(x,z,r,y=0,H=3){cyl(x,y+H*.5,z,r,H,m.steel);cyl(x,y+H+.08,z,r+.035,.16,m.iron);for(let j=1;j<5;j++)cyl(x,y+H*j/5,z,r+.04,.055,m.darkwood);for(let dx of [-r*.6,r*.6])for(let dz of [-r*.6,r*.6])box(x+dx,y+.12,z+dz,.36,.24,.36,m.stone);}
function crane(x,z,H=15,arm=12,y=0,turn=1){for(let dx of [-1.4,1.4])for(let dz of [-1.5,1.5])box(x+dx,y+H*.5,z+dz,.22,H,.22,m.iron);for(let j=0;j<H-1;j+=2.5){let yy=y+j;for(let dz of [-1.5,1.5]){beam([x-1.4,yy,z+dz],[x+1.4,Math.min(y+H,yy+2.5),z+dz],.14,m.rust);beam([x+1.4,yy,z+dz],[x-1.4,Math.min(y+H,yy+2.5),z+dz],.12,m.iron);}for(let dx of [-1.4,1.4])beam([x+dx,yy,z-1.5],[x+dx,Math.min(y+H,yy+2.5),z+1.5],.12,m.iron);}
 box(x,y+H,z,3.4,.36,3.4,m.steel);beam([x,y+H+.2,z],[x+turn*arm,y+H+1.2,z],.49,m.iron,.32);beam([x,y+H+3.1,z],[x+turn*arm,y+H+1.2,z],.14,m.rust);beam([x,y+H, z],[x,y+H+3.1,z],.22,m.iron);pipe([x+turn*arm*.8,y+H+1.0,z],[x+turn*arm*.8,y+H*.43,z],.028,m.black);torHook(x+turn*arm*.8,y+H*.43,z,.18);}
function torHook(x,y,z,r){let q=mesh(new T.TorusGeometry(r,.038,8,24,Math.PI*1.6),m.iron,'crane hook');q.position.set(x,y,z);q.rotation.z=Math.PI*.55;}
function dinghy(x,z,y=-.56,heading=0){let sh=new T.Shape();sh.moveTo(-2.7,-.68);sh.quadraticCurveTo(-3.1,0,-2.7,.68);sh.lineTo(1.6,.73);sh.quadraticCurveTo(2.8,.50,3.15,0);sh.quadraticCurveTo(2.8,-.50,1.6,-.73);sh.closePath();let ge=new T.ExtrudeGeometry(sh,{depth:.43,bevelEnabled:true,bevelSegments:2,bevelSize:.08,bevelThickness:.08,curveSegments:12}),p=mesh(ge,m.darkwood,'moored fishing skiff');p.position.set(x,y,z);p.rotation.set(-Math.PI/2,0,heading);for(let j of [-1,0,1])box(x+j*1.1,y+.47,z, .32,.055,1.22,m.wood);}
// Real primary interface and distinct lateral harbour facilities.
// Preserve the original V3 harbor phase seed independently of naturally placed rear vegetation.
const V3_PORT_SEED={2:[4233486798,2062052144],3:[1743880954,1940922539],4:[1369610327,328783598],5:[162755168,1763537226],6:[1486262645,2856846097]};
if(s>1)seed=V3_PORT_SEED[s][B?1:0];
const qw=[68,82,94,132,104,116][s-1];deckAt(0,24.5,qw,9,0,s<=3);
box(0,-.033,20.54,5.4,.066,1.08,m.steel);
for(let i=-qw/2+2;i<qw/2-1;i+=6)if(Math.abs(i)>3.5){bollard(i,20.62);box(i,-.39,19.94,.18,.65,.18,m.rubber);}
for(let x of [-qw/2+.3,qw/2-.3]){if(s===1&&Math.sign(x)===(B?1:-1)){rail(x,20.45,x,22.95,0,m.darkwood);rail(x,27.05,x,28.8,0,m.darkwood);}else rail(x,20.45,x,28.8,0,s<=3?m.darkwood:m.iron);}
for(let i=-2.4;i<=2.4;i+=.6)box(i,.007,20.27,.018,.012,.3,m.darkwood);
let anchors={dock:{x:0,y:0,z:20},landing:[0,0,20],paths:[[0,0,20],[0,0,24.5],[0,0,29],[0,0,33.5]],lookSea:[36,10,-48],lookLand:[0,13,46],face:f,station:s,interfaceBounds:{x:[-2.7,2.7],z:[20,21.1],y:0},servicePaths:[],buildingDoors:[]};
const addHome=(...args)=>{let o=houseV2(...args);anchors.buildingDoors.push(o.door);return o};
function branch(x,z,y=0,wid=3,wood=false){let a=[0,0,29],b=[x,y,z];walk(a,b,wid,wood);anchors.servicePaths.push([a,b]);}
if(s===1){
 // Three harbor bench elevations integrate cabins with the slope rather than one miniature square plane.
 const L1=.85,R1=1.16,L2=2.75,R2=3.05;
 deckAt(-24,34,30,9,L1,true);deckAt(24,35,31,10,R1,true);deckAt(0,33,12,10,.10,true);
 walk([0,0,28.8],[0,.10,38],5.0,true);
 walk([-31,L1,34],[-6,.10,34],3.6,true,true);walk([6,.10,34],[31,R1,35],3.6,true,true);
 let leftTop=stairUp(-22.05,38,2.2,L1,L2,12),rightTop=stairUp(26.05,39,2.5,R1,R2,12);walk([-22.05,L2,leftTop],[-22.05,L2,45.6],2.2,true,true);walk([26.05,R2,rightTop],[26.05,R2,49.3],2.5,true,true);
 deckAt(-26,49.2,31,7.5,L2,true);deckAt(28,53.0,30,7.7,R2,true);
 const left=[[-37,39,7.1,7.6,5.7],[-27.6,41,7.5,6.8,4.0],[-17.0,40.5,6.5,7.4,5.1],[-7.9,43.2,6.2,6.0,3.7]],right=[[10.8,44.4,7.1,7.6,5.5],[20.4,44,7.4,6.8,3.95],[31.9,42.2,7.5,7.8,5.15],[42.5,46.2,6.5,7.4,3.6]];
 for(let i=0;i<left.length;i++){let [x,z,a,b,c]=left[i];addHome(x,z,a,b,c,(B&&i===1)?'red':'wood',L1,.65+(i%3)*.17,i%3!==1,B&&i===1);}
 for(let i=0;i<right.length;i++){let [x,z,a,b,c]=right[i];addHome(x,z,a,b,c,(!B&&i===2)?'red':'wood',R1,.58+(i%3)*.12,i%2===0,!B&&i===2);}
 for(let [i,x,z,a,b,c,yy] of [[0,-40,57,7.4,7.0,5.4,L2],[1,-29.5,59,6.4,7.2,4.6,L2],[2,-18.8,56.4,7.0,6.2,5.2,L2],[3,17.2,61.7,6.8,7.4,5.0,R2],[4,28,63,8.2,7.4,4.3,R2],[5,40,62.5,6.7,6.7,5.6,R2]])addHome(x,z,a,b,c,'wood',yy,.15+(i%2)*.18,i%2===0,i===4);
 // Rock retaining benches with stone wall faces, timber supports and discrete stairs on the genuine terrain.
 for(let side of [-1,1]){let yy=side<0?L2:R2,xx=side<0?-25:27;let clear=side<0?-22.05:26.05,gap=1.7,left=xx-14.5,right=xx+14.5;retaining((left+clear-gap)*.5,52.3,clear-gap-left,.65,yy-.18);retaining((right+clear+gap)*.5,52.3,right-clear-gap,.65,yy-.18);for(let k=0;k<5;k++){let x=xx-12+6*k;if(Math.abs(x-clear)>gap+.5)box(x,yy-.65,52.05,.60,1.2,.78,m.stone);}walk([xx-13,yy,49.7],[xx+13,yy,49.7],2.3,true,false);}
 // Sea service pier and small ancillary fishing-work structures deliberately off the main handoff axis.
 let px=B?52:-52,sg=B?1:-1;deckAt(px,26.3,8,16,.03,true);walk([sg*32,0,25],[px,.03,25],3.5,true,true);walk([px,.03,33.9],[sg*48,.12,34.7],3.2,true,true);rail(B?55.6:-55.6,18.5,B?55.6:-55.6,33.8,0,m.darkwood);
 serviceShed(B?48:-48,38,8,6.8,4.,.12,true);for(let j=0;j<4;j++){crateStack(-38+j*6,27,.0,2);crateStack(19+j*5,27,.0,2);}
 for(let x of [-29,-10,14,34])lamp(x,29.1,0,3.8);for(let x of [-35,35])lamp(x,48,x<0?L2:R2,3.5);
 for(let j=0;j<3;j++){dinghy((B?1:-1)*(47+j*7),16.2,-1.2,0);}
 anchors.landmark='高脚木屋渔村';anchors.boatSide=B?'west':'east';anchors.servicePaths.push([[0,.10,38],[-6,.10,34],[-22.05,L1,34],[-22.05,L1,38],[-22.05,L2,leftTop],[-22.05,L2,51]],[[0,.10,38],[6,.10,34],[26.05,R1,35],[26.05,R1,39],[26.05,R2,rightTop],[26.05,R2,54]]);
}
else if(s===2){
 // Five recognizable white houses only, each with different footprint, front setback and roof.
 deckAt(0,34,79,9,.12,false);walk([0,0,29],[0,.12,39],4.2);walk([-37,.12,35],[37,.12,35],3.2);
 let P=B?[[-32,48,9.3,10,4.25],[-16,45.3,9.8,8.6,4.6],[0,49,10.5,9.0,4.55],[17.1,44.5,8.8,8.7,4.2],[34,49.7,10,9.2,4.7]]:[[-35,46,9.2,8.6,4.5],[-17.1,49,9.8,9.3,4.2],[0,45.8,10.2,9.2,4.6],[17,48.7,9.0,8.6,4.4],[34.2,46.5,9.7,9.1,4.22]];
 P.forEach(([x,z,ww,dd,h],i)=>{let yy=.20+(i%3)*.11;let o=addHome(x,z,ww,dd,h,'white',yy,0,i%3!==2,i===2);walk([x,.12,36.8],[o.door[0],yy,o.door[2]],2.0);});
 for(let x of [-26,-8,8,27]){lamp(x,29.6,0,3.7);deckAt(x,39.5,2.4,4.8,.16,false);box(x,.81,41,.24,1.31,.24,m.stone);}
 // Retaining wall, orchard-like garden strip and low service outbuilding rather than extra white house rows.
 for(let x of [-37,-18,1,20,37]){deckAt(x,58,13,4,.33,false);for(let j=0;j<3;j++)shrub(x-4+j*4,63,rr(.65,1.3));}
 serviceShed(B?51:-51,49,7.5,7.0,3.9,.21,true);
 anchors.landmark='五栋白屋';anchors.boatSide=B?'west':'east';anchors.servicePaths.push([[-37,.12,35],[37,.12,35]]);
}
else if(s===3){
 // Long fishing-state trestle extends seaward on a separate berth; main apron remains unobstructed.
 deckAt(0,34,91,8.8,.10,true);walk([0,0,29],[0,.10,38],4.6,true);walk([-43,.10,34],[43,.10,34],3.6,true);
 let sx=B?1:-1;deckAt(sx*39,11.8,5.4,33.0,0,true);for(let x of [sx*39-2.5,sx*39+2.5])rail(x,-4,x,28,0,m.darkwood);for(let z=-2;z<25;z+=4.1)bollard(sx*39-2.1,z);
 deckAt(-13,46,30,13,.16,true);deckAt(22,46.5,39,13,.16,true);walk([0,.10,37],[0,.16,52],4.1,true);
 // Two rows of net-drying racks, aligned with entry and generous work aisles.
 for(let a of [-1,1])for(let j=0;j<4;j++)netrack(a>0?9+j*9.3:-9-j*8.5,44.1+(j%2)*2.9,6.4,4.6+(j%2)*.5);
 for(let j=0;j<4;j++)addHome(-39+j*10,59.5+(j%2)*1.8,7.2,6.8,3.75,j===1?'red':'wood',.26,.25,j%2===0,j===1);
 serviceShed(28,60,15.0,9.4,5.2,.27,false);serviceShed(49,58,11,8.5,4.8,.19,true);
 for(let x of [-27,-17,16,28,42]){crateStack(x,37.4,.10,2);lamp(x,29.5,0,4.3);}
 for(let j=0;j<3;j++){let xx=sx*(45+j*6.5);dinghy(xx,9+j*4,-1.2,0);}
 anchors.landmark='晒网场长栈桥';anchors.boatSide=B?'west':'east';anchors.servicePaths.push([[0,.10,34],[sx*39,.10,34],[sx*39,0,11.8]],[[0,.10,37],[0,.16,52]]);
}
else if(s===4){
 // Large gear works: harbour apron, independent shell buildings, true heavy plant support and service streets.
 deckAt(0,35.5,128,13,.12,false);walk([0,0,29],[0,.12,42.0],5.8);walk([-61,.12,35.5],[61,.12,35.5],5.3);
 deckAt(-43,50,38,18,.25,false);deckAt(40,52,42,18,.32,false);walk([-40,.12,41],[-40,.25,58],5);walk([40,.12,41],[40,.32,59],5);
 serviceShed(-44,56,23.8,16.1,8.1,.25,false);serviceShed(45,58,26.0,17.5,8.8,.32,false);
 serviceShed(B?-27:25,72,21,13.8,7.4,.32,false);serviceShed(B?30:-26,77,19,13.2,7.8,.30,false);
 // Giant stationary industrial flywheel farther behind the gameplay part. Distinct support portal.
 let wx=B?7:-3,wz=49,cy0=10.4,rr0=7.25;
 for(let side of [-1,1]){retaining(wx+side*9.5,wz,2.1,4.2,.32);box(wx+side*9.5,.32+cy0*.5,wz,1.6,cy0,3.5,m.concrete);box(wx+side*9.5,cy0+1.0,wz,2.05,2.0,3.9,m.steel);}
 beam([wx-10.5,cy0+7.4,wz],[wx+10.5,cy0+7.4,wz],.48,m.iron,1.02);pipe([wx,cy0,wz-1.45],[wx,cy0,wz+2.4],1.04,m.iron);for(let sx of [-1,1]){beam([wx,cy0,wz+1.75],[wx+sx*9.5,cy0,wz+1.75],.68,m.iron,.85);beam([wx+sx*4,cy0,wz+1.75],[wx+sx*9.5,cy0-5,wz+1.75],.36,m.iron,.32);}box(wx,cy0,wz+1.7,1.8,1.65,1.2,m.steel);
 let wheel=mesh(new T.TorusGeometry(rr0,.45,12,80),m.rust,'factory flywheel, landscape only');wheel.position.set(wx,cy0,wz-.78);let ring=mesh(new T.TorusGeometry(rr0-.50,.17,10,80),m.steel,'flywheel inset rim');ring.position.set(wx,cy0,wz-.80);
 for(let j=0;j<40;j++){let a=j*2*Math.PI/40;box(wx+(rr0+.35)*Math.cos(a),cy0+(rr0+.35)*Math.sin(a),wz-.80,.68,.53,.72,m.iron,0,0,a);}
 for(let j=0;j<10;j++){let a=j*Math.PI/5;beam([wx+1.05*Math.cos(a),cy0+1.05*Math.sin(a),wz-.80],[wx+(rr0-.25)*Math.cos(a),cy0+(rr0-.25)*Math.sin(a),wz-.8],.31,m.steel,.23);}
 // Separate overhead freight truss: continuous supported rail, access stairs and service catwalk.
 for(let x of [-59,-38,-17,17,38,59])trestle(x,64.5,4.8,13.2,4.6);
 truss([-61,13.2,64.5],[-14,13.2,64.5],3.4,2.35);truss([14,13.2,64.5],[62,13.2,64.5],3.4,2.35);
 deckAt(-37.5,64.5,49,3.2,13.2,false);deckAt(38.1,64.5,48,3.2,13.2,false);
 for(let x of [-60,60]){crane(x,43.5,17,14,.12,x<0?1:-1);for(let i=0;i<2;i++)tank(x+i*(x<0?7:-7),68,2.4,.25,5.1);}
 // Real maintenance ladder route off the interface, platform clear and visually readable.
 let lx=B?-16:18;for(let sgn of [-1,1])pipe([lx+sgn*.41,.14,45],[lx+sgn*.41,8.0,45],.055,m.iron);for(let j=0;j<24;j++)pipe([lx-.41,.31+j*.31,45],[lx+.41,.31+j*.31,45],.031,m.steel);
 deckAt(lx,45.2,2.4,2.1,8.0,false);rail(lx-1.1,45.9,lx+1.1,45.9,8.0,m.iron);
 for(let x of [-57,-31,-17,16,33,56]){lamp(x,29.6,0,5.5);crateStack(x,36.4,.12,2);}
 anchors.landmark='巨轮齿轮机械港';anchors.boatSide=B?'west':'east';anchors.clearMechanism=[-8,0,20,8,0,32];anchors.servicePaths.push([[-61,.12,35.5],[61,.12,35.5]],[[0,.12,42],[lx,.14,45]]);
}
else if(s===5){
 // Two real switchback stone stairs and upper terraces, not duplicated cliff blocks.
 deckAt(0,34,101,9.8,.10,false);walk([0,0,29],[0,.10,38],5.1);walk([-48,.10,34],[48,.10,34],4.0);
 for(let side of [-1,1]){let x=side*(B?21:24),from=.10;retaining(x,58.15,23.5,16.1,5.20);deckAt(x,58.15,23.8,16.2,5.20,false);walk([x,.10,38.7],[x,.10,39.2],3.8,false);
  let p1=stairUp(x,39.2,3.8,from,2.63,15);deckAt(x,p1+.85,5.2,1.7,2.63,false);let p2=stairUp(x,p1+1.7,3.8,2.63,5.20,15);walk([x,5.2,p2],[x,5.2,52.2],3.8);
  addHome(x-6,61.0,8.5,7.5,4.25,'stone',5.20,0,true,side===1);addHome(x+6,60.7,8.6,7.4,4.35,'stone',5.20,0,false,side===-1);
  rail(x-11.6,50.25,x-2.2,50.25,5.20,m.iron);rail(x+2.2,50.25,x+11.6,50.25,5.20,m.iron);
 }
 // Central low street between twin terraces remains open to sign module and sightline.
 deckAt(0,45,11,18,.16,false);walk([0,.10,38],[0,.16,54],4.0);
 for(let x of [-40,-11,11,40]){lamp(x,29.6,0,4.4);crateStack(x,36.2,.10,2);}
 anchors.landmark='双楼梯红牌石壁港';anchors.boatSide=B?'centre':'centre-left';anchors.clearMechanism=[-6,0,20,6,0,33];anchors.servicePaths.push([[0,.10,38],[0,.16,54]]);
}
else if(s===6){
 // Side high-track port: long quay, working cargo yard and true gantry carriage route.
 deckAt(0,35.1,111,12,.10,false);walk([0,0,29],[0,.10,41.1],5.0);walk([-51,.10,35],[51,.10,35],4.4);
 let sx=B?-1:1;deckAt(sx*50,16,10.3,34,.03,false);rail(sx*50-4.9,-.9,sx*50-4.9,30.8,.03);rail(sx*50+4.9,-.9,sx*50+4.9,30.8,.03);
 for(let z=1;z<30;z+=5.1)bollard(sx*50-4.15,z);
 // One continuous high route from side pier across main port, with actual ground supports.
 for(let z of [15,25,36,47,58,69])trestle(sx*50,z,4.8,13.6,4.6);truss([sx*50,13.6,11],[sx*50,13.6,70],3.1,2.20);deckAt(sx*50,40.5,3.05,59,13.6,false);
 for(let x of [-47,-28,-8,12,32,47])trestle(x,69,4.8,13.6,4.6);
 truss([-50,13.6,69],[50,13.6,69],3.1,2.2);deckAt(0,69,100,3.05,13.6,false);
 // Twin rail profiles as actual 3D pieces fixed to continuous track deck.
 for(let d0 of [-.69,.69]){beam([sx*50+d0,13.78,12],[sx*50+d0,13.78,69],.075,m.steel,.12);beam([-49,13.78,69+d0],[49,13.78,69+d0],.075,m.steel,.12);}
 serviceShed(-34,52,18,11,6.6,.20,false);serviceShed(-7,56,18,13,6.9,.20,false);serviceShed(22,53.5,17,11,6.8,.20,false);
 crane(-sx*45,46,14.5,11,.10,sx);tank(-sx*43,64,2.1,.23,5.6);
 for(let x of [-45,-23,-8,14,32,48]){lamp(x,29.6,0,5);crateStack(x,36.8,.10,2);}
 // Cable-support tower keyed to gantry network, not a floating rail-end decoration.
 let xt=-sx*49,zt=70,yy=.25;for(let i of [-1,1])for(let j of [-1,1])beam([xt+i*2.0,yy,zt+j*1.7],[xt+i*.6,yy+18,zt+j*.60],.20,m.iron);
 for(let j=0;j<6;j++){let y=yy+j*3;beam([xt-1.8,y,zt-1.6],[xt+1.55,y+3,zt-1.6],.14,m.rust);beam([xt+1.8,y,zt-1.6],[xt-1.55,y+3,zt-1.6],.14,m.iron);}
 box(xt,yy+18.0,zt,2.3,.27,2.3,m.steel);cyl(xt,yy+18.65,zt,.57,1.21,m.steel);cyl(xt,yy+19.31,zt,.77,.15,m.roof);
 anchors.landmark='吊斗轨道高架港';anchors.boatSide=B?'right':'left';anchors.clearMechanism=[-7,0,20,7,0,33];anchors.servicePaths.push([[0,.10,35],[sx*50,.10,35],[sx*50,.03,16]]);
}
for(let i=0;i<14;i++){let x=rr(-qw/2+2,qw/2-2),z=rr(25.8,27.6);if(Math.abs(x)<4.2)continue;if(i%4===0){cyl(x,.41,z,.25,.79,m.rust);cyl(x,.82,z,.28,.04,m.steel);}else crate(x,z,rr(.59,.75),0);}
// Landmarks and paths separate; do not use static dressing as collision evidence or invent game proof.
anchors.groundBounds={x:[-w,w],z:[cy-d,cy+d],height:h};anchors.primaryClearWidth=5.4;
for(const b of batches.values()){let im=new T.InstancedMesh(b.geo,b.mat,b.matrices.length);im.name='Island '+s+f+' V2 static '+b.mat.uuid.slice(0,8);for(let i=0;i<b.matrices.length;i++){im.setMatrixAt(i,b.matrices[i]);if(b.colors[i])im.setColorAt(i,b.colors[i]);}im.instanceMatrix.needsUpdate=true;im.castShadow=true;im.receiveShadow=true;im.computeBoundingBox();im.computeBoundingSphere();g.add(im);}
g.userData={station:s,face:f,localGravity:[0,-1,0],anchors,faceBounds:{x:[-w,w],z:[19,cy+d],y:[B?-3.20:-2.8,h]}};return {group:g,anchors,surfaceHeight:height};
};})();
