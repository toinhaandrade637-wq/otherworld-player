/* EP01 residential look-development: measured surface palettes, woven pile,
   physically motivated lamp/window lighting. This module never moves a
   character, mechanism, chip, collision volume or optical-test target.
   All procedural maps in this module are original, deterministic. */
(function (root) {
  'use strict';
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const hash=(i,j)=> {let h=Math.imul(i|0,0x45d9f3b)^Math.imul(j|0,0x27d4eb2d);h=Math.imul(h^(h>>>15),0x21f0aaad);h=Math.imul(h^(h>>>15),0x735a2d97);return ((h^(h>>>15))>>>0)/4294967295;};
  const noise=(x,y)=>{let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b);};
  const periodicNoise=(u,v,nx,ny,seed=0)=>{let x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const wrap=(i,n)=>(i%n+n)%n,at=(i,j)=>hash(wrap(i,nx)+seed*13,wrap(j,ny)+seed*41);return lerp(lerp(at(i,j),at(i+1,j),a),lerp(at(i,j+1),at(i+1,j+1),a),b);};
  const src=t=>t?.image?.currentSrc||t?.image?.src||'';
  const rndSeed=s=>()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
  function canvasTexture(T,w,h,color=true){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const tex=new T.CanvasTexture(c);tex.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;return [c,tex];
  }
  function normalFromHeight(T,hf,w,h,strength){
    const [c,t]=canvasTexture(T,w,h,false),ctx=c.getContext('2d'),img=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=(y*w+x)*4,a=-(hf[y*w+(x+1)%w]-hf[y*w+(x+w-1)%w])*strength,b=(hf[((y+1)%h)*w+x]-hf[((y+h-1)%h)*w+x])*strength,l=1/Math.hypot(a,b,1);img.data[s]=128+127*a*l;img.data[s+1]=128+127*b*l;img.data[s+2]=128+127*l;img.data[s+3]=255;}
    ctx.putImageData(img,0,0);t.needsUpdate=true;return t;
  }
  function assignRepeat(tex,x,y){tex=tex.clone();tex.repeat.set(x,y);tex.needsUpdate=true;return tex}
  function remap(T,tex,key,f,cache,color=true){
    if(!tex?.image||!tex.image.width)return tex;
    const k=key+'_'+(src(tex)||tex.uuid);let base=cache.get(k);
    if(!base){const iw=tex.image.width,ih=tex.image.height,r=Math.min(1,1024/Math.max(iw,ih)),w=Math.max(1,Math.round(iw*r)),h=Math.max(1,Math.round(ih*r));const [c,t]=canvasTexture(T,w,h,color),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(tex.image,0,0,w,h);let im=g.getImageData(0,0,w,h);for(let i=0;i<im.data.length;i+=4){const v=f(im.data[i],im.data[i+1],im.data[i+2]);im.data[i]=v[0];im.data[i+1]=v[1];im.data[i+2]=v[2];}g.putImageData(im,0,0);t.needsUpdate=true;base=t;cache.set(k,base);}
    const out=base.clone();out.repeat.copy(tex.repeat);out.offset.copy(tex.offset);out.center.copy(tex.center);out.rotation=tex.rotation;out.flipY=tex.flipY;out.needsUpdate=true;return out;
  }
  // Over-under strip crossings at 5–6 mm spacing. Tile width represents .24 m,
  // no photographic whole-wall crop and no illumination baked into albedo.
  function weave(T) {
    const N=512,n=40,[c,col]=canvasTexture(T,N,N,true),[rc,rough]=canvasTexture(T,N,N,false),g=c.getContext('2d'),rg=rc.getContext('2d'),im=g.createImageData(N,N),ri=rg.createImageData(N,N),hf=new Float32Array(N*N);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      let u=x/N*n,v=y/N*n,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
      const va=Math.abs(a-.5),vb=Math.abs(b-.5),xx=va<.426,yy=vb<.426;
      let top=xx&&yy?((i+j)%2===0?'v':'h'):xx?'v':yy?'h':'gap';
      let h=0,base=0;
      if(top!=='gap'){
       let hdir=top==='v'?va:vb,along=top==='v'?b:a,row=top==='v'?i:j;
       let curl=Math.sqrt(clamp(1-(hdir/.43)**2)),turn=xx&&yy?(.72+.20*Math.sin(along*Math.PI)):.48;
       h=(.35+.65*curl)*turn;
       base=1.0+.28*(hash(row,127)-.5)+.10*(hash(i,j)-.5)+.17*Math.sin((top==='v'?a:b)*73+row*8.2)+.065*(hash(x,y)-.5)+.13*(noise(u*.28,v*.18)-.5);
      }
      const q=(y*N+x)*4,hue=hash(i,j)-.5,edge=top==='gap'?.05:.3+.59*h;
      im.data[q]=top==='gap'?42+6*hash(i,j):133*base+12*edge+hue*8;
      im.data[q+1]=top==='gap'?29+6*hash(i,j):91*base+10*edge+hue*6;
      im.data[q+2]=top==='gap'?19+5*hash(i,j):62*base+8*edge;
      im.data[q+3]=255;
      const r=top==='gap'?232:170+50*hash(i,j)+20*(1-h);
      ri.data[q]=ri.data[q+1]=ri.data[q+2]=r;ri.data[q+3]=255;
      hf[y*N+x]=h;
    }
    g.putImageData(im,0,0);rg.putImageData(ri,0,0);col.needsUpdate=rough.needsUpdate=true;
    return {color:col,normal:normalFromHeight(T,hf,N,N,2.3),rough};
  }
  // Full original carpet artwork in metre-aware coordinates: faded yellow/tan
  // pile, coral edge, broad apricot bands, irregular floral tuft motifs.
  // Existing independent fine pile normal and roughness maps remain in use.
  function carpetArtwork(T) {
    const W=1536,H=900,[c,tex]=canvasTexture(T,W,H,true),g=c.getContext('2d',{willReadFrequently:true}),im=g.createImageData(W,H);
    const rgb=(u,v)=>{
      const edge=Math.min(u,v*1.28,1-u,(1-v)*1.28),f=(noise(u*9+3,v*9+50)-.5)*28+(noise(u*37,v*37)-.5)*12;
      const grain=(hash(Math.floor(u*W),Math.floor(v*H))-.5)*11+(noise(u*100,v*68)-.5)*6;
      const interior=[190+f,173+f*.74,126+f*.64],iv=clamp(.84-noise(u*3.8,v*3.4)*.94);
      const base=interior.map((x,i)=>lerp(x,[215,202,169][i],iv));
      // broad naturally abraded blocks, deliberately not hard digital strips
      const stripe=Math.exp(-(((u-.67+(noise(u*3,v*7)-.5)*.04)/.067)**2))*.62+Math.exp(-(((u-.36)/.048)**2))*.19;
      const tint=base.map((x,i)=>lerp(x,[184+f,138+f,98+f][i],clamp(stripe)));
      const eb=clamp((.075-edge+(.006*(noise(u*29,v*29)-.5)))/.018);
      return tint.map((x,i)=>lerp(x,[164+f,111+f,96+f][i],eb)+grain);
    };
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){let q=(y*W+x)*4,col=rgb(x/W,y/H);im.data[q]=col[0];im.data[q+1]=col[1];im.data[q+2]=col[2];im.data[q+3]=255;}
    g.putImageData(im,0,0);
    let rnd=rndSeed(220101);
    // Flower groups at 16–26 cm actual span, visible as an irregular woven
    // motif rather than repetitive uniform dots. Rotate/offset paint paths.
    for(let j=0;j<49;j++){
      let u=.10+rnd()*.80,v=.09+rnd()*.82; if(j%5===0&&j>8)u=.60+rnd()*.23;
      if(j<8){u=.16+rnd()*.08;v=.2+j*.095;}
      const x=u*W,y=v*H,r=8+12*rnd(),rot=rnd()*Math.PI*2;
      g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=.33+.23*rnd();g.filter='blur(.72px)';
      g.fillStyle=j%4===0?'#c99789':j%5===0?'#d5b781':'#e8dabe';
      const count=4+(j%3);for(let k=0;k<count;k++){const a=k*2*Math.PI/count+(rnd()-.5)*.21;g.save();g.rotate(a);g.beginPath();g.ellipse((rnd()-.5)*r*.13,-r*.56,r*(.23+rnd()*.12),r*(.38+rnd()*.22),0,0,Math.PI*2);g.fill();g.restore();}
      g.fillStyle='#b58b5c';g.beginPath();g.arc(0,0,r*.17,0,7);g.fill();g.restore();
    }
    // restore pile noise across the design, no smooth ink decal
    let px=g.getImageData(0,0,W,H);
    for(let i=0;i<px.data.length;i+=4){let q=i/4,d=(hash(q%W,Math.floor(q/W))-.5)*6;px.data[i]+=d;px.data[i+1]+=d;px.data[i+2]+=d;}
    g.putImageData(px,0,0);tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.needsUpdate=true;return tex;
  }
  // Calcite/travertine: softly mottled stone with fine veins and shallow
  // pores. Roughness and normal are generated from the same surface field.
  // Travertine/lime stone: mineral clouds, discontinuous pore clusters,
  // asymmetric calcite veins rather than a printed sinusoidal fake marble.
  // Each tile covers .46 m. Fine pores are 0.9–2.7 mm in world units.
  function stone(T) {
    const N=512,[c,col]=canvasTexture(T,N,N,true),[r,rough]=canvasTexture(T,N,N,false),ctx=c.getContext('2d'),rg=r.getContext('2d'),im=ctx.createImageData(N,N),ri=rg.createImageData(N,N),hf=new Float32Array(N*N);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const a=x/N,b=y/N,q=(y*N+x)*4,n0=periodicNoise(a,b,4,5,7),warp=periodicNoise(a,b,7,8,21),n1=periodicNoise(a+warp*.15,b+n0*.105,13,17,16),fine=periodicNoise(a,b,58,67,5),g=periodicNoise(a,b,180,171,20);
      const ve=Math.pow(clamp(1-Math.abs(Math.sin((b*3+a+1.1*warp+.24*n1)*Math.PI*2))),10)*(0.26+.74*periodicNoise(a,b,9,11,63));
      const voids=(periodicNoise(a+.0063,b,126,145,14)>.78?1:0)*clamp((periodicNoise(a,b,31,31,9)-.28)*1.6);
      const f=(n0-.5)*34+(n1-.5)*19+(fine-.5)*10+(g-.5)*6-ve*22-voids*22;
      im.data[q]=180+f;im.data[q+1]=166+f;im.data[q+2]=148+f+5*(fine-.5);im.data[q+3]=255;
      hf[y*N+x]=.12*n0+.09*n1+.05*fine+.02*g-.065*ve-.19*voids;
      ri.data[q]=ri.data[q+1]=ri.data[q+2]=166+37*n1+20*ve+36*voids;ri.data[q+3]=255;
    }
    ctx.putImageData(im,0,0);rg.putImageData(ri,0,0);return {color:col,normal:normalFromHeight(T,hf,N,N,2.4),rough};
  }

  // Real brush direction in the roughness and normal itself, not a painted
  // bright highlight. Nominal .085 m tile, 100–160 micron machining lines.
  function brushedMetal(T){
    const N=256,[r,rough]=canvasTexture(T,N,N,false),rg=r.getContext('2d'),ri=rg.createImageData(N,N),hf=new Float32Array(N*N);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const a=x/N,b=y/N,q=(y*N+x)*4,grain=.5*noise(x*.91,y*.022)+.32*noise(x*.54,y*.065)+.18*hash(x,y),sc=(noise(x*.2+9,y*.008)>.87?1:0);
      hf[y*N+x]=(grain-.5)*.25-sc*.025;const rr=112+54*grain+10*sc;ri.data[q]=ri.data[q+1]=ri.data[q+2]=rr;ri.data[q+3]=255;
    }
    rg.putImageData(ri,0,0);return {normal:normalFromHeight(T,hf,N,N,1.4),rough};
  }

  // Measured object-space coordinates for named architecture timber. These
  // alter only UVs; vertex positions, world matrices and collision geometry
  // remain bit-identical. Width and length map to one actual 12cm x 1.4m plank.
  function physicalWoodUV(T,obj,vertical=false){
    const g=obj.geometry,a=g.attributes.position,n=g.attributes.normal;if(!a||!n)return false;
    g.computeBoundingBox();let d=g.boundingBox.getSize(new T.Vector3()),scale=obj.getWorldScale(new T.Vector3());
    const dims=[d.x*scale.x,d.y*scale.y,d.z*scale.z],S=[scale.x,scale.y,scale.z];
    let grain=vertical?1:dims.indexOf(Math.max(...dims));const data=new Float32Array(a.count*2);
    const p=new T.Vector3(),np=new T.Vector3();
    const off=obj.getWorldPosition(new T.Vector3()),ox=hash(Math.round(off.x*100),Math.round(off.z*100))*.7,oy=hash(Math.round(off.y*100),Math.round(off.z*100+37))*.95;
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i);np.fromBufferAttribute(n,i);const v=[p.x*S[0],p.y*S[1],p.z*S[2]],normal=[Math.abs(np.x),Math.abs(np.y),Math.abs(np.z)],face=normal.indexOf(Math.max(...normal));
      const vAxis=face===grain?([0,1,2].filter(j=>j!==face).sort((k,l)=>dims[l]-dims[k])[0]):grain,uAxis=[0,1,2].find(j=>j!==face&&j!==vAxis);
      data[i*2]=v[uAxis]/.12+ox;data[i*2+1]=v[vAxis]/1.4+oy;
    }
    g.setAttribute('uv',new T.BufferAttribute(data,2));return true;
  }

  // Original room parquet emits four vertices per measured plank.
  // Share PBR maps, but vary the grain crop direction and true albedo board
  // colour rather than reusing an identifiable identical stripe everywhere.
  function floorBoardVariation(mesh){
    const a=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,col=mesh.geometry.attributes.color;if(!a||!uv||a.count%4||!col)return 0;
    for(let i=0;i<a.count;i+=4){let ax=Math.round(a.getX(i)*1000),az=Math.round(a.getZ(i)*1000),r=hash(ax,az),g=hash(ax+79,az+401),flip=hash(ax+17,az+31)>.5,ou=(r-.5)*.45,ov=g*1.3,s=0.94+g*.14,t=(r-.5)*.035;
      for(let k=i;k<i+4;k++){const u=uv.getX(k),v=uv.getY(k);uv.setXY(k,(flip?1-u:u)+ou,v*s+ov);const c=col.getX(k),base=c*(.96+.07*r);col.setXYZ(k,clamp(base+t,.75,1.0),clamp(base,.75,1.0),clamp(base-t*.7,.75,1.0));}
    }
    uv.needsUpdate=true;col.needsUpdate=true;return a.count/4;
  }

  // Ambient ground contact (static approximation): actual near-floor mesh
  // silhouettes projected into room coordinates, not hand-placed black ellipses.
  // Colour texture only in the AO channel; direct window light is not dimmed.
  // This uses no geometry for shading that could intercept a real game ray.
  function groundOcclusion(T,world,stage) {
    const W=1024,H=576,[c,tex]=canvasTexture(T,W,H,false),ctx=c.getContext('2d'),[solid,solTex]=canvasTexture(T,W,H,false),[soft,softTex]=canvasTexture(T,W,H,false),sg=solid.getContext('2d'),bg=soft.getContext('2d');
    const B=new T.Box3(),V=new T.Vector3(),D=new T.Vector3();let objects=0,contact=0,under=0;
    const project=(x,z)=>[(x+8)/16*W,(z+4.5)/9*H];
    const hull=p=>{p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const X=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),l=[],u=[];
      for(const q of p){while(l.length>1&&X(l.at(-2),l.at(-1),q)<=0)l.pop();l.push(q);}
      for(let j=p.length-1;j>=0;j--){let q=p[j];while(u.length>1&&X(u.at(-2),u.at(-1),q)<=0)u.pop();u.push(q);}
      return l.slice(0,-1).concat(u.slice(0,-1));};
    function fill(ctx,pts,alpha){if(pts.length<3)return false;ctx.beginPath();ctx.moveTo(...pts[0]);for(let k=1;k<pts.length;k++)ctx.lineTo(...pts[k]);ctx.closePath();ctx.fillStyle='rgba(0,0,0,'+alpha.toFixed(3)+')';ctx.fill();return true;}
    world.root.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.visible||!o.geometry?.attributes?.position||o.userData.nonSolidDecal)return;
      let protectedGroup=false,inSofa=false;
      for(let a=o;a;a=a.parent){if(a===stage||a===world.hooks?.cat||a===world.hooks?.people||/courtyardRebuilt|EP01NativeCast/.test(a.name||''))protectedGroup=true;if(a.name==='referencePart_sofa')inSofa=true;}
      if(protectedGroup||/floor|rug|Wall|Backing|Threshold|windowPillar|Skirting|Ceiling|Slat|ground/i.test(o.name||''))return;
      const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.every(m=>m?.transparent&&m.opacity<.5))return;
      o.geometry.computeBoundingBox();B.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);B.getSize(D);
      const y=B.min.y,top=B.max.y,foot=D.x*D.z;
      if(y>.105||y<-.025||top<.006||B.min.x< -7.90||B.max.x>7.90||B.min.z< -4.45||B.max.z>4.45||foot>6||D.x<.007||D.z<.007)return;
      const a=o.geometry.attributes.position,ii=o.geometry.index,near=y+Math.min(.083,Math.max(.012,D.y*.29)),isContact=y<.025;
      let pts=[];for(let j=0;j<a.count;j++){V.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);if(V.y<near)pts.push(project(V.x,V.z));}
      if(pts.length<3)return;
      let cg=isContact?sg:bg,alpha=isContact?clamp(.76-14*Math.max(0,y),.35,.76):.29;
      // Long curved upholstered base: preserve actual void between arc and
      // cavity by projecting individual near-floor surface triangles. Small
      // leg/plinth geometry uses a near-floor convex support silhouette.
      if(inSofa&&D.x*D.z>1.2&&ii){
        const P=new T.Vector3(),Q=new T.Vector3(),R=new T.Vector3();cg.beginPath();let count=0;
        for(let k=0;k<ii.count;k+=3){
          P.fromBufferAttribute(a,ii.getX(k)).applyMatrix4(o.matrixWorld);Q.fromBufferAttribute(a,ii.getX(k+1)).applyMatrix4(o.matrixWorld);R.fromBufferAttribute(a,ii.getX(k+2)).applyMatrix4(o.matrixWorld);
          if(Math.max(P.y,Q.y,R.y)>near+.012)continue;
          const p=project(P.x,P.z),q=project(Q.x,Q.z),r=project(R.x,R.z);cg.moveTo(...p);cg.lineTo(...q);cg.lineTo(...r);cg.closePath();count++;
        }
        if(!count)return;cg.fillStyle='rgba(0,0,0,'+alpha.toFixed(3)+')';cg.fill('nonzero');
      }else if(!fill(cg,hull(pts),alpha))return;
      objects++;if(isContact)contact++;else under++;
    });
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
    ctx.filter='blur(5px)';ctx.globalAlpha=.68;ctx.drawImage(soft,0,0);
    ctx.filter='blur(1.8px)';ctx.globalAlpha=.90;ctx.drawImage(solid,0,0);
    ctx.filter='none';ctx.globalAlpha=1;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.colorSpace=T.NoColorSpace;tex.channel=1;tex.needsUpdate=true;
    solTex.dispose();softTex.dispose();
    return {tex,objects,contact,under};
  }
  function applyAO(T,mesh,tex){
    if(!mesh?.geometry?.attributes?.position)return false;
    const a=mesh.geometry.attributes.position,V=new T.Vector3(),uv=new Float32Array(a.count*2);
    for(let i=0;i<a.count;i++){V.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);uv[i*2]=(V.x+8)/16;uv[i*2+1]=1-(V.z+4.5)/9;}
    mesh.geometry.setAttribute('uv1',new T.BufferAttribute(uv,2));
    const m=mesh.material;if(Array.isArray(m))return false;m.aoMap=tex;m.aoMapIntensity=.82;m.needsUpdate=true;return true;
  }
  function attachRugPile(T,m,pile){
    if(!pile)return;
    // Material retains its high-res metre-correct normal and rough maps. A
    // second independent diffuse fibre sampler avoids a flat printed rug.
    const old=typeof m.onBeforeCompile==='function'?m.onBeforeCompile.bind(m):null;
    m.onBeforeCompile=(shader,renderer)=>{
      if(old)old(shader,renderer);
      shader.uniforms.ep01RugFiberMap={value:pile};
      shader.fragmentShader='uniform sampler2D ep01RugFiberMap;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP\nvec3 ep01Pile=texture2D(ep01RugFiberMap,vMapUv*vec2(56.33,33.0)).rgb;\ndiffuseColor.rgb*=mix(.63,1.16,dot(ep01Pile,vec3(.3333)));\n#endif');
    };
    m.customProgramCacheKey=()=> 'ep01-original-rug-double-scale-v2';
  }
  // Household green textile mat, separate from the millimetre-scale stage
  // terminal. A 1.84 x 1.54m 5x5 patchwork has actual metre-scale panel
  // seams, woven yarn, a bound edge and an original Greek-key-like border.
  // No photograph of a room/mat, perspective bake or alpha cutout is used.
  function greenMatArtwork(T,w,d){
    if(root.EP01PropFinishes) return root.EP01PropFinishes.weave(T,w,d);
    const W=1152,H=Math.round(W*d/w),[c,color]=canvasTexture(T,W,H,true),ctx=c.getContext('2d'),img=ctx.createImageData(W,H),height=new Float32Array(W*H);
    const B=.086,PX=(w-2*B)/5,PZ=(d-2*B)/5;
    // Five individually dyed warp/weft pieces per row, intentionally muted.
    const palette=[
      [[116,132,106],[145,151,108],[74,99,84],[160,173,149],[124,143,106]],
      [[159,172,153],[100,111,76],[126,140,103],[72,110,88],[130,144,107]],
      [[87,118,106],[135,151,105],[90,122,107],[140,145,104],[77,101,88]],
      [[132,146,119],[77,105,92],[155,160,109],[105,112,75],[163,174,151]],
      [[115,131,96],[143,156,127],[79,112,96],[139,152,115],[120,139,109]]
    ];
    const edge=[41,61,48],bind=[62,80,60],thread=[142,153,117],dark=[36,53,44];
    const keyPath=[[.10,.18],[.10,.82],[.85,.82],[.85,.29],[.43,.29],[.43,.62],[.66,.62]];
    function distLine(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy));return Math.hypot(x-a[0]-u*dx,y-a[1]-u*dy);}
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      let X=(x+.5)/W*w,Z=(y+.5)/H*d,q=(y*W+x)*4,di=Math.min(X,w-X,Z,d-Z),c0,relief=0;
      // Random but deterministic centimetre-scale loom variation; actual fine
      // sub-millimetre hessian yarn also gets its own live micro sampler.
      const yarn=(noise(X/.004,Z/.009)-.5)*9+(noise(X/.013,Z/.004)-.5)*7;
      if(di>B){
        const U=(X-B)/PX,V=(Z-B)/PZ,i=Math.min(4,Math.floor(U)),j=Math.min(4,Math.floor(V)),a=U-i,b=V-j;
        const sx=Math.min(a,1-a)*PX,sz=Math.min(b,1-b)*PZ,sm=Math.min(sx,sz),crease=clamp((.008-sm)/.008),fade=clamp((.016-sm)/.016);
        const irregular=(noise(X/.052+11*i,Z/.064+9*j)-.5)*13+(noise(X/.024,Z/.031)-.5)*7;
        const base=palette[j][i],stain=(noise(X/.24+12*i,Z/.28+15*j)-.5)*9;
        c0=base.map((v,k)=>v+yarn+irregular+stain-(k===2?15:20)*crease-5*fade);
        relief=.72*Math.sin(Math.PI*a)*Math.sin(Math.PI*b)-1.42*Math.pow(crease,2);
        // A visible but almost flush lock-stitch along each real panel edge.
        const along=sx<sz?Z:X,stitchPhase=((along/.009)%1+1)%1;
        const sew=sm>.002&&sm<.0038&&stitchPhase>.20&&stitchPhase<.65?1:0;
        if(sew){c0=c0.map((v,k)=>lerp(v,thread[k],.30));relief+=.32;}
      }else{
        c0=bind.map(v=>v+yarn*.62);relief=.36;
        if(di<.0075){c0=edge.map(v=>v+yarn*.55);relief=1.0;}
        if(Math.abs(di-.011)<.0025||Math.abs(di-.073)<.0024){c0=thread.map(v=>v+yarn*.45);relief+=.29;}
        if(di>=.019&&di<=.065){
          const side=Math.min(X,w-X)<Math.min(Z,d-Z),along=side?Z:X,pu=((along/.061)%1+1)%1,pv=(di-.019)/.046;let dist=10;
          for(let k=0;k<keyPath.length-1;k++)dist=Math.min(dist,distLine(pu,pv,keyPath[k],keyPath[k+1]));
          const f=clamp((.062-dist)/.036);c0=c0.map((v,k)=>lerp(v,thread[k]+yarn*.34,f));relief+=.26*f;
        }
        // Original restrained woven petal/knot echo at the four corners.
        const cx=Math.min(X,w-X)-.046,cz=Math.min(Z,d-Z)-.046,r=Math.hypot(cx,cz),a=Math.atan2(cz,cx);
        if(Math.min(X,w-X)<.091&&Math.min(Z,d-Z)<.091&&r<.037){
          const leaf=.013+.014*Math.pow(Math.cos(a*2),2),m=clamp((leaf-r)/.004);c0=c0.map((v,k)=>lerp(v,dark[k],.82*m));relief+=.28*m;
        }
      }
      height[y*W+x]=relief+yarn*.018;img.data[q]=c0[0];img.data[q+1]=c0[1];img.data[q+2]=c0[2];img.data[q+3]=255;
    }
    ctx.putImageData(img,0,0);
    // The full height model is expressed in millimetres; each output texel
    // samples a physical 1.6mm square at this dimension, not arbitrary bump.
    const normal=normalFromHeight(T,height,W,H,.5/(w/W*1000));
    color.wrapS=color.wrapT=normal.wrapS=normal.wrapT=T.ClampToEdgeWrapping;
    color.needsUpdate=normal.needsUpdate=true;
    return {color,normal,patches:25,size:[W,H],patchMetres:[PX,PZ]};
  }
  function attachGreenWeave(T,m,diff,norm,u,v){
    if(!diff||!norm)return;
    const old=typeof m.onBeforeCompile==='function'?m.onBeforeCompile.bind(m):null;
    m.onBeforeCompile=(shader,renderer)=>{
      if(old)old(shader,renderer);
      shader.uniforms.ep01GreenFiberMap={value:diff};shader.uniforms.ep01GreenFiberNormal={value:norm};shader.uniforms.ep01GreenFiberRepeat={value:new T.Vector2(u,v)};
      shader.fragmentShader='uniform sampler2D ep01GreenFiberMap;\n'+'uniform sampler2D ep01GreenFiberNormal;\n'+'uniform vec2 ep01GreenFiberRepeat;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP\nvec3 ep01GreenYarn=texture2D(ep01GreenFiberMap,vMapUv*ep01GreenFiberRepeat).rgb;\ndiffuseColor.rgb*=mix(.79,1.14,dot(ep01GreenYarn,vec3(.3333)));\n#endif');
      // Join the micro weave normal in the same tangent frame as the real
      // patch-seam normal, rather than changing the geometry or physical top.
      const normalChunk=T.ShaderChunk.normal_fragment_maps;
      if(normalChunk&&normalChunk.includes('mapN.xy *= normalScale;'))shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',normalChunk.replace('mapN.xy *= normalScale;','mapN.xy *= normalScale;\nvec3 ep01GreenYarnN=texture2D(ep01GreenFiberNormal,vNormalMapUv*ep01GreenFiberRepeat).xyz*2.0-1.0;\nmapN=normalize(vec3(mapN.xy+ep01GreenYarnN.xy*.54,mapN.z*max(.25,ep01GreenYarnN.z)));'));
    };
    m.customProgramCacheKey=()=> 'ep01-original-green-patchwork-macro-micro-v1';
  }
  function applyHouseholdGreenMat(T,o,m,tx,cache,renderer){
    const d=o.geometry.parameters||{},gm=root.EP01Layout?.GREEN_MAT||{w:1.84,d:1.54,h:.012};
    const w=d.width||gm.w,z=d.depth||gm.d,h=d.height||gm.h,art=greenMatArtwork(T,w,z),af=Math.min(16,renderer.capabilities.getMaxAnisotropy());
    m.map=art.color;m.normalMap=art.normal;m.bumpMap=null;m.bumpScale=0;m.metalness=0;m.color.setHex(0xffffff);m.normalScale.set(.90,.90);m.roughness=1;m.envMapIntensity=.13;m.vertexColors=false;
    const physicalTile=.142,ru=w/physicalTile,rv=z/physicalTile;
    if(tx.v6hessianRough){m.roughnessMap=remap(T,tx.v6hessianRough,'green-quilt-roughness',(r,g,b)=>[208+r*.13,208+g*.13,208+b*.13],cache,false);m.roughnessMap.repeat.set(ru,rv);m.roughnessMap.needsUpdate=true;}
    for(const t of [m.map,m.normalMap,m.roughnessMap,tx.v6hessianColor,tx.v6hessianNormal])if(t){t.anisotropy=af;t.needsUpdate=true;}
    attachGreenWeave(T,m,tx.v6hessianColor,tx.v6hessianNormal,ru,rv);
    // BoxGame dimensions remain exactly unchanged; the +Y top alone has
    // patchwork. 12mm vertical sides are woven dark binding, not a stretched
    // mat photo, and underside is plain knitted backing.
    if(o.geometry.type==='BoxGeometry'&&o.geometry.groups?.length===6){
      function boundSide(span){
        let sm=new T.MeshStandardMaterial({color:0x506d50,roughness:.98,metalness:0,envMapIntensity:.12});
        if(tx.v6hessianColor)sm.map=assignRepeat(tx.v6hessianColor,span/physicalTile,h/physicalTile);
        if(tx.v6hessianNormal){sm.normalMap=assignRepeat(tx.v6hessianNormal,span/physicalTile,h/physicalTile);sm.normalScale.set(.38,.38);}
        return sm;
      }
      const eX=boundSide(z),eZ=boundSide(w),back=new T.MeshStandardMaterial({color:0x374b38,roughness:1,metalness:0,envMapIntensity:.10});
      o.material=[eX,eX,m,back,eZ,eZ];
    }
    m.needsUpdate=true;return {geometry:[w,h,z],patches:art.patches,patchMetres:art.patchMetres,texture:art.size,originalArtwork:true,macroSeamNormal:true,microTileMetres:physicalTile,separateBindingFaces:Array.isArray(o.material)};
  }
  // Optional deterministic diagnostics: test actual sun direction against
  // shadow-casting solids, not a fictitious light path or gameplay ray.
  function probeDaylight(T,world,scene,points){
    const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow&&o.shadow?.mapSize.width>=1024);
    if(!sun)return [];
    const ray=new T.Raycaster(),dir=sun.position.clone().sub(sun.target.position).normalize();world.root.updateMatrixWorld(true);
    const samples=points||[[-6,.015,-1],[-4.5,.015,-1],[-3,.015,-1],[-1.5,.015,-1],[0,.015,-1],[2,.015,-1],[-4.5,.015,1.2],[-2,.015,1.2],[0,.015,1.2],[3,.015,1.2]];
    return samples.map(p=>{ray.set(new T.Vector3(...p),dir);ray.near=.001;ray.far=28;
      const hit=ray.intersectObject(world.root,true).find(h=>{let o=h.object;if(!o.castShadow||o.userData.nonSolidDecal)return false;for(let a=o;a;a=a.parent)if(!a.visible)return false;const m=Array.isArray(o.material)?o.material[h.face?.materialIndex||0]:o.material;return m&&(!m.transparent||m.opacity>.5);});
      return {p,lit:!hit,blocked:hit?hit.object.name||hit.object.parent?.name||hit.object.geometry.type:null,distance:hit?+hit.distance.toFixed(3):null};
    });
  }
  function apply(T,world,scene,renderer,options={}){
    if(!T||!world?.root||!scene||!renderer)throw new Error('EP01VisualGrade: world, scene and renderer required');
    if(world.root.userData.ep01Grade)return world.root.userData.ep01Grade;
    const info={version:'residential-material-light-v2',materials:0,concrete:0,floor:0,carpet:0,weave:0,stone:0,wood:0,metal:0,fabric:0,protectedMaterials:0,shadowDecals:0,lightSources:0,materialClasses:{},rayGeometryChanged:false};
    const cache=new Map(),seen=new WeakSet(),woodCache=new WeakMap();let wv=null,st=null,ca=null,bm=null;
    const tx=options.textures||{},matTint=(m,hex)=>m.color?.setHex(hex),isProtected=m=>/sofaFabricRound2|corduroyFabricRound2|glassPedestalBronze|ochreTableLacquer|blackLoungeUpholsteryRound2|pleatedOrangePillowFabric|sofaLoosePillowFabricRound2|eggChairFibreglassLacquer|eggChairUpholstery|orangeRind|thickTemperedGlassTop|thirdChairAgedTimber|deskHonedTravertine|deskWarmOakSlab/.test(m?.name||'');
    const dims=o=>{o.geometry?.computeBoundingBox();let b=o.geometry?.boundingBox;if(!b)return new T.Vector3();return b.getSize(new T.Vector3()).multiply(o.getWorldScale(new T.Vector3()));};
    world.root.updateMatrixWorld(true);
    // Warm afternoon daylight with genuine geometric aperture and shadowing.
    // At the old shallow angle the 2.7m west courtyard wall blocked almost all
    // solar rays. At the new 16-degree elevation a ray reaching floor x=-3
    // passes the wall x=-13.96 at about 3.19m and the window x=-8 at 1.46m.
    // East floor remains shaded by the actual lintel/ceiling; no fake bright plate.
    const existing=scene.children.filter(o=>o.isLight),hemi=existing.find(o=>o.isHemisphereLight),sun=existing.find(o=>o.isDirectionalLight&&o.castShadow&&o.shadow.mapSize.width>=1024),local=existing.find(o=>o.isDirectionalLight&&o.castShadow&&o!==sun),fill=existing.find(o=>o.isDirectionalLight&&!o.castShadow);
    if(hemi){hemi.color.setHex(0xe7edf1);hemi.groundColor.setHex(0x898176);hemi.intensity=.37;}
    if(sun){sun.color.setHex(0xffead1);sun.intensity=3.05;sun.position.set(-15.15,5.12,-1.92);sun.target.position.set(1.7,.24,-.48);sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00016;sun.shadow.normalBias=.0017;sun.shadow.radius=3;sun.target.updateMatrixWorld();sun.updateMatrixWorld();}
    if(local){local.color.setHex(0xf0e4d2);local.intensity=.34;local.shadow.normalBias=.00015;local.shadow.bias=-.00008;}
    if(fill){fill.color.setHex(0xe0e9f0);fill.intensity=.31;fill.position.set(-7.9,2.3,-.7);}
    for(const light of existing.filter(o=>o.isPointLight)){light.color.setHex(0xffdda5);light.decay=2;const p=light.position;if(p.y===2&&p.x<0)light.intensity=3.1;else if(p.x>6)light.intensity=3.8;else light.intensity=1.35;}
    const lamp=(name,col,int,pos,target)=>{let l=new T.DirectionalLight(col,int);l.name='EP01Grade_'+name;l.position.set(...pos);l.target.position.set(...target);scene.add(l,l.target);info.lightSources++;return l;};
    // Approximate broad linear panel and bounced light, not additional hard
    // artificial spots. Their shading is intentionally low-contrast; real
    // contact/direct shadows remain on the existing main and local lights.
    const gradeLights=[];
    gradeLights.push(lamp('ceilingDiffuse',0xf8ead5,.46,[-1,2.68,1.8],[0,0,-1]));
    gradeLights.push(lamp('ceilingRearBounce',0xf2ede2,.38,[0,2.53,4],[0,1.1,-4]));
    // Outdoor source approximates broad bright sky above courtyard; short
    // range confines it to exterior and the adjacent glazed opening.
    let courtyardFill=new T.PointLight(0xe2edf3,57,7.5,2);
    courtyardFill.name='EP01Grade_courtyardSky';courtyardFill.position.set(-11,3.5,-.85);
    scene.add(courtyardFill);info.lightSources++;
    // A luminous panel is still opaque to outside sunlight. Previously the
    // emissive ceiling plane did not cast shadow, allowing solar rays to enter
    // through the roof and drawing an impossible ceiling-grid shadow on the
    // woven east wall. Preserve underside visibility and enable depth shadow.
    world.ceiling?.traverse(o=>{
      if(!o.isMesh)return;
      const m=Array.isArray(o.material)?o.material[0]:o.material;
      const n=o.name||'', d=o.geometry?.parameters;
      if(o.geometry?.type==='BoxGeometry'&&m?.isMeshStandardMaterial&&d?.height<=.08&&(d.width>1||d.depth>1))o.castShadow=true;
      if(n.includes('glazedCeilingPanel')||(m?.isMeshBasicMaterial&&o.geometry?.type==='PlaneGeometry'&&d?.width>2&&d.height>2)){
        o.castShadow=true;m.shadowSide=T.DoubleSide;if(n.includes('glazedCeilingPanel')&&m.isMeshBasicMaterial)m.color.setHex(0xf3e5d2);
      }
    });
    // Room PMREM built from the same visible luminaires, with neutral diffuse
    // surfaces and bright west aperture. No external HDR or image download.
    if(options.rebuildEnvironment===true){
    const env=new T.Scene();env.background=new T.Color(0x8b8378);
    function envPlane(hex,power,p,rot,w,h){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(hex).multiplyScalar(power),side:T.DoubleSide,toneMapped:false}));m.position.set(...p);m.rotation.set(...rot);env.add(m);}
    envPlane(0xdce8ef,5,[-5,1.3,-.45],[0,Math.PI/2,0],5,3);
    envPlane(0xfff3e2,1.65,[0,2.75,0],[Math.PI/2,0,0],16,9);
    envPlane(0xb8a895,.75,[0,1.35,-4.5],[0,0,0],16,2.7);
    envPlane(0x9a7154,.50,[7.99,1.35,0],[0,-Math.PI/2,0],9,2.7);
    envPlane(0xbba88d,.70,[0,0,0],[-Math.PI/2,0,0],16,9);
    let pg=new T.PMREMGenerator(renderer),old=scene.environment,rt=pg.fromScene(env,.10);scene.environment=rt.texture;pg.dispose();if(old&&old!==rt.texture)old.dispose();
    env.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
    }
    renderer.toneMappingExposure=.96;
    // Preserve each object’s mesh and UV/solid status. The AO floor planes
    // inherited from look-dev are paint-like shadow decals, not solids.
    world.root.traverse(o=>{
      if(!o.isMesh)return;
      // Cat can be switched to the user's requested neutral inspection mesh;
      // never recolour or modify any cat descendant in this room grade.
      for(let a=o;a;a=a.parent)if(a===world.hooks?.cat||a===options.stage||a===world.hooks?.people||a.name==='EP01NativeCast')return;
      const p=o.getWorldPosition(new T.Vector3()),name=o.name||'';
      let mats=Array.isArray(o.material)?o.material:[o.material];if(!mats[0])return;
      if(name==='contactShadowDecal'){o.userData.nonSolidDecal=true;o.castShadow=false;o.receiveShadow=false;if(!seen.has(mats[0])){mats[0].opacity*=.44;seen.add(mats[0]);}info.shadowDecals++;return;}
      // A named real wooden object receives metre-scale wood UVs, never an
      // entire 1m bark image stretched onto a 58mm slat. Isolate material
      // so other unnamed objects sharing archWood are not unexpectedly changed.
      if(/deskStoneSlab|deskStonePedestal/.test(name)&&mats.length===1&&!isProtected(mats[0])){const independent=mats[0].clone();o.material=independent;mats=[independent];}
      const woodObj=/entryWoodSlat|eastPanelStile|consoleWoodDoor|consoleLowerPanel|consoleTop|consoleDivider|consoleSpeaker(Case|StandBase|StandPost|StandTop)|ceilingSoffit|deskDoorWood/.test(name);
      if(woodObj&&!o.isInstancedMesh&&mats.length===1&&mats[0].map&&tx.v6floorColor&&!isProtected(mats[0])){
        const original=mats[0];let wm=woodCache.get(original);
        if(!wm){wm=original.clone();wm.map=remap(T,tx.v6floorColor,'joinery-grain',(r,g,b)=>[r*.90+30,g*.94+28,b*.94+24],cache);wm.map.repeat.set(1,1);
          wm.normalMap=assignRepeat(tx.v6floorNormal,1,1);wm.roughnessMap=remap(T,tx.v6floorRough,'wood-finish',(r,g,b)=>[105+r*.45,105+g*.45,105+b*.45],cache,false);wm.roughnessMap.repeat.set(1,1);wm.normalScale.set(.36,.36);wm.bumpMap=null;wm.roughness=.98;wm.envMapIntensity=.38;wm.color.lerp(new T.Color(0xffffff),.13);woodCache.set(original,wm);}
        // Only these shallow geometry primitives carry the new UVs.
        if(o.geometry.userData.ep01WoodWorldUV)o.geometry=o.geometry.clone();o.geometry.userData.ep01WoodWorldUV=true;
        if(physicalWoodUV(T,o,/Slat|Stile|Door|Divider|SpeakerCase|SpeakerStandPost/.test(name))){o.material=wm;mats=[wm];info.wood++;seen.add(wm);}
      }
      if(o.geometry.type==='PlaneGeometry'&&mats[0].isMeshBasicMaterial&&mats[0].transparent&&mats[0].map&&p.y>.010&&p.y<.016&&!name.includes('brownSweptBand')){
        o.userData.nonSolidDecal=true;o.castShadow=false;o.receiveShadow=false;
        // sink old 12.5 mm floating layer toward actual rug/wood support.
        // Wide footprints deliberately retain a thin above-rug offset.
        const overRug=p.x>=-4.825&&p.x<=3.625&&p.z>=-2.075&&p.z<=2.875;
        o.position.y+=((overRug?.0066:.0007)-p.y);mats[0].opacity*=.72;info.shadowDecals++;
      }
      for(const m of mats){
       if(!m?.isMeshStandardMaterial&&!m?.isMeshPhysicalMaterial||seen.has(m))continue;
       seen.add(m);if(isProtected(m)){info.protectedMaterials++;continue;}info.materials++;
       const source=src(m.map),rsource=src(m.roughnessMap),beforeMap=m.map,beforeNorm=m.normalMap,beforeRough=m.roughnessMap,beforeVtx=m.vertexColors,beforeBump=m.bumpMap;
       if(name==='floor12cmBoards'||/board_diff.jpg/.test(source)&&p.y<.1&&dims(o).x>5){
         m.map=remap(T,m.map,'oak-floor',(r,g,b)=>[r*.98+23,g*.94+32,b*.91+33],cache);m.roughness=.98;m.normalScale.set(.47,.47);m.envMapIntensity=.41;
         m.roughnessMap=remap(T,m.roughnessMap,'oak-satin',(r,g,b)=>[r*.52+91,g*.52+91,b*.52+91],cache,false);info.floor++;
       }else if(name==='rug'){
         ca=ca||carpetArtwork(T);m.map=ca;m.vertexColors=false;m.color.setHex(0xffffff);m.roughness=.99;m.envMapIntensity=.085;m.normalScale.set(.78,.78);if(tx.v6carpetColor){tx.v6carpetColor.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());tx.v6carpetColor.needsUpdate=true;}attachRugPile(T,m,tx.v6carpetColor);info.carpet++;
       }else if(/brushed_concrete_diff|concrete_wide|concrete_panel/.test(source)){
         const isBrushed=/brushed_concrete_diff/.test(source);
         m.map=remap(T,m.map,'warm-concrete-v2',(r,g,b)=>isBrushed?[r*.91+51,g*.94+49,b*.96+48]:[r*.93+19,g*.92+19,b*.92+19],cache);
         // Each poured panel has a different local grain origin; physical
         // roughness preserves aggregate and pores, no identical wall poster.
         if(isBrushed&&name==='rearConcretePanel'){
           const u=1.84,v=1.26,ox=hash(Math.round(p.x*10),Math.round(p.y*10)),oy=hash(Math.round(p.x*23),Math.round(p.y*31));
           m.map.repeat.set(u,v);m.map.offset.set(ox,oy);
           if(m.normalMap){m.normalMap=assignRepeat(m.normalMap,u,v);m.normalMap.offset.set(ox,oy);}
           if(m.roughnessMap){m.roughnessMap=assignRepeat(m.roughnessMap,u,v);m.roughnessMap.offset.set(ox,oy);}
         }
         m.roughness=.98;m.envMapIntensity=.27;m.normalScale?.set(.36,.36);m.bumpScale=Math.min(m.bumpScale||0,.0018);if(!isBrushed)m.color.lerp(new T.Color(0xffffff),.42);info.concrete++;
       }else if(/rattan_clean/.test(source)){
         wv=wv||weave(T);let d=dims(o),long=Math.max(d.x,d.z),high=d.y||.32;
         if(o.geometry.type==='PlaneGeometry'){long=o.geometry.parameters.width;high=o.geometry.parameters.height;}
         let u=Math.max(1,long/.24),v=Math.max(1,high/.24);
         m.map=assignRepeat(wv.color,u,v);m.normalMap=assignRepeat(wv.normal,u,v);m.roughnessMap=assignRepeat(wv.rough,u,v);m.bumpMap=null;m.normalScale.set(.78,.78);m.color.setHex(p.x>7.6?0xe4d1b8:0xf4e7d5);m.roughness=.98;m.envMapIntensity=.23;info.weave++;
       }else if(o.geometry.type==='ExtrudeGeometry'&&/floor-color.jpg/.test(source)&&p.x>4.6&&p.x<6.3&&p.y>.68&&p.y<.8){
         if(tx.v6oakColor){m.map=assignRepeat(tx.v6oakColor,.65,.65);m.normalMap=assignRepeat(tx.v6oakNormal,.65,.65);m.roughnessMap=assignRepeat(tx.v6oakRough,.65,.65);}
         m.map=remap(T,m.map,'desk-oak',(r,g,b)=>[r*.86+23,g*.86+28,b*.9+30],cache);
         m.roughness=.91;m.normalScale.set(.24,.24);m.envMapIntensity=.43;m.color.setHex(0xf1e5d3);
         m.roughnessMap=remap(T,m.roughnessMap,'desk-satin',(r,g,b)=>[r*.45+105,g*.45+105,b*.45+105],cache,false);
       }else if(name==='deskStoneSlab'||name==='deskStonePedestal'){
         st=st||stone(T);const slab=name==='deskStoneSlab',u=slab?2.17:3.6,v=slab?2.17:1.62;
         m.map=assignRepeat(st.color,u,v);m.normalMap=assignRepeat(st.normal,u,v);m.roughnessMap=assignRepeat(st.rough,u,v);const ox=hash(Math.round(p.x*317),Math.round(p.z*317)),oy=hash(Math.round(p.x*241),Math.round(p.z*211));for(const q of [m.map,m.normalMap,m.roughnessMap])q.offset.set(ox,oy);m.bumpMap=null;m.color.setHex(0xf1e9d8);
         m.normalScale.set(.43,.43);m.roughness=.98;m.envMapIntensity=.34;info.stone++;
       }else if(o.geometry.type==='LatheGeometry'&&!m.normalMap&&p.x>4.5&&p.x<6.4&&p.y<.05&&dims(o).y>.60){
         st=st||stone(T);m.map=assignRepeat(st.color,2,2);m.normalMap=assignRepeat(st.normal,2,2);m.roughnessMap=assignRepeat(st.rough,2,2);m.color.setHex(0xf5eee3);m.normalScale.set(.38,.38);m.roughness=.96;m.envMapIntensity=.22;info.stone++;
       }else if(/^sofaUpholstery/.test(name)&&!name.includes('Pillow')){
         // Legacy upholstery fallback only. Round2 sofa material owned by the
         // structural team is explicitly protected; do not override it.
         if(m.roughnessMap)m.roughnessMap=remap(T,m.roughnessMap,'soft-upholstery',(r,g,b)=>[204+r*.17,204+g*.17,204+b*.17],cache,false);
         else if(tx.v6hessianRough)m.roughnessMap=remap(T,tx.v6hessianRough,'soft-upholstery',(r,g,b)=>[204+r*.17,204+g*.17,204+b*.17],cache,false);
         m.roughness=1;m.envMapIntensity=.14;m.normalScale.set(.71,.71);if(m.isMeshPhysicalMaterial){m.specularIntensity=.14;m.sheen=.37;m.sheenRoughness=.94;}info.fabric++;
       }else if(name.startsWith('referencePart_')){
         // Reduced models include colour with some baked tonal shading; do
         // not overcook the normal atlas or make cloth lacquered.
         if(/sofa|pink|black/.test(name)){
           m.roughness=.99;m.envMapIntensity=.14;m.normalScale.set(.52,.52);
           if(m.roughnessMap)m.roughnessMap=remap(T,m.roughnessMap,'upholstery',(r,g,b)=>[192+r*.20,192+g*.20,192+b*.20],cache,false);
         }else {m.roughness=.68;m.envMapIntensity=.52;m.normalScale.set(.22,.22);}
       }else if(name==='greenMat'){
         // Life-size household mat only; stage pad/controller untouched.
         info.householdGreenMat=applyHouseholdGreenMat(T,o,m,tx,cache,renderer);
       }else if(o.geometry.type==='PlaneGeometry'&&Math.abs(p.x+7.62)<.10&&p.y>1&&p.y<1.7){
         if(tx.v6linenNormal){m.normalMap=assignRepeat(tx.v6linenNormal,6,14);m.roughnessMap=assignRepeat(tx.v6linenRough,6,14);m.normalScale.set(.35,.35);}
         m.roughness=.98;m.envMapIntensity=.18;
       }
       // Material energy conservation: real rough metal, not painted plastic.
       // Explicit roughness maps remain; stage controls retain their defined
       // hues; clear/translucent materials remain transparent.
       if(!m.transparent&&m.metalness>.5){
         m.roughness=clamp(m.roughness,.32,.81);m.envMapIntensity=clamp(m.envMapIntensity||.7,.48,.99);
         if(!m.normalMap&&!m.roughnessMap){bm=bm||brushedMetal(T);m.normalMap=bm.normal;m.roughnessMap=bm.rough;m.normalScale.set(.19,.19);m.roughness=Math.min(1,Math.max(.57,m.roughness*1.6));info.metal++;}
       }
       if(m.transparent&&m.opacity<.4&&m.roughness<.18){m.metalness=0;m.roughness=.065;m.envMapIntensity=.95;o.castShadow=false;}
       if(m.map!==beforeMap||m.normalMap!==beforeNorm||m.roughnessMap!==beforeRough||m.vertexColors!==beforeVtx||m.bumpMap!==beforeBump)m.needsUpdate=true;
      }
    });
    // Bake only static ground ambient occlusion. This is a live-scene
    // projection from real support geometry, not a fake screenshot, and
    // never intercepts a path, hand, light or game ray.
    const ground=groundOcclusion(T,world,options.stage);
    const floor=world.root.getObjectByName('floor12cmBoards'),rug=world.root.getObjectByName('rug');
    info.floorBoardVariations=floor?floorBoardVariation(floor):0;
    const maxAF=Math.min(16,renderer.capabilities.getMaxAnisotropy());
    for(const mesh of [floor,rug])if(mesh?.material){for(const t of [mesh.material.map,mesh.material.normalMap,mesh.material.roughnessMap,ground.tex])if(t){t.anisotropy=maxAF;t.needsUpdate=true;}}
    info.floorRugAnisotropy=maxAF;
    info.groundAO={objects:ground.objects,contact:ground.contact,underbody:ground.under,floor:applyAO(T,floor,ground.tex),rug:applyAO(T,rug,ground.tex),texture:[1024,576],approximation:'near-floor static mesh projection; indirect only'};
    info.sunDirection=sun?sun.position.clone().sub(sun.target.position).normalize().toArray():null;
    info.materialClasses={window:'solar path raised above real courtyard wall; true aperture shadow',ceiling:'warm diffuse panel approximation',wicker:'5–6mm original interwoven strips',rug:'original subdued motif + independent real pile diffuse/normal/roughness',stone:'paired calcite cloud/pores and roughness',floor:'calibrated metre boards and satin roughness',wood:'object-metre grain UV on joined architectural members',metal:'directional machining microfacet roughness',contact:'actual static near-ground support geometry ambient projection',householdGreenMat:'original 25-piece patchwork with sewn seam normal, metre weave and side binding; unchanged GREEN_MAT box'};
    world.root.userData.ep01Grade=info;
    return info;
  }
  root.EP01VisualGrade={apply,probeDaylight};
})(window);
