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
       base=1.0+.18*(hash(row,127)-.5)+.08*(hash(i,j)-.5)+.09*Math.sin((top==='v'?a:b)*73+row*8.2)+.055*(hash(x,y)-.5);
      }
      const q=(y*N+x)*4,hue=hash(i,j)-.5,edge=top==='gap'?.05:.3+.59*h;
      im.data[q]=top==='gap'?42+6*hash(i,j):105*base+18*edge+hue*8;
      im.data[q+1]=top==='gap'?29+6*hash(i,j):68*base+15*edge+hue*6;
      im.data[q+2]=top==='gap'?19+5*hash(i,j):43*base+10*edge;
      im.data[q+3]=255;
      const r=top==='gap'?232:182+31*hash(i,j)+17*(1-h);
      ri.data[q]=ri.data[q+1]=ri.data[q+2]=r;ri.data[q+3]=255;
      hf[y*N+x]=h;
    }
    g.putImageData(im,0,0);rg.putImageData(ri,0,0);col.needsUpdate=rough.needsUpdate=true;
    return {color:col,normal:normalFromHeight(T,hf,N,N,1.75),rough};
  }
  // Full original carpet artwork in metre-aware coordinates: faded yellow/tan
  // pile, coral edge, broad apricot bands, irregular floral tuft motifs.
  // Existing independent fine pile normal and roughness maps remain in use.
  function carpetArtwork(T) {
    const W=1280,H=752,[c,tex]=canvasTexture(T,W,H,true),g=c.getContext('2d',{willReadFrequently:true}),im=g.createImageData(W,H);
    const rgb=(u,v)=>{
      const edge=Math.min(u,v*1.28,1-u,(1-v)*1.28),f=(noise(u*8+3,v*8+50)-.5)*34+(noise(u*30,v*30)-.5)*17;
      const grain=(hash(Math.floor(u*W),Math.floor(v*H))-.5)*19;
      const interior=[205+f,179+f*.74,109+f*.65],iv=clamp(.62-noise(u*3,v*3)*.9);
      const base=interior.map((x,i)=>lerp(x,[227,207,158][i],iv));
      // broad naturally abraded blocks, deliberately not hard digital strips
      const stripe=Math.exp(-(((u-.67+(noise(u*3,v*7)-.5)*.03)/.065)**2))*.80+Math.exp(-(((u-.36)/.045)**2))*.22;
      const tint=base.map((x,i)=>lerp(x,[203+f,137+f,83+f][i],clamp(stripe)));
      const eb=clamp((.075-edge+(.006*(noise(u*29,v*29)-.5)))/.018);
      return tint.map((x,i)=>lerp(x,[174+f,105+f,83+f][i],eb)+grain);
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
      g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=.42+.25*rnd();g.filter='blur(.55px)';
      g.fillStyle=j%4===0?'#dba797':j%5===0?'#d5b781':'#f2dfbd';
      const count=4+(j%3);for(let k=0;k<count;k++){const a=k*2*Math.PI/count+(rnd()-.5)*.21;g.save();g.rotate(a);g.beginPath();g.ellipse((rnd()-.5)*r*.13,-r*.56,r*(.23+rnd()*.12),r*(.38+rnd()*.22),0,0,Math.PI*2);g.fill();g.restore();}
      g.fillStyle='#b58b5c';g.beginPath();g.arc(0,0,r*.17,0,7);g.fill();g.restore();
    }
    // restore pile noise across the design, no smooth ink decal
    let px=g.getImageData(0,0,W,H);
    for(let i=0;i<px.data.length;i+=4){let q=i/4,d=(hash(q%W,Math.floor(q/W))-.5)*10;px.data[i]+=d;px.data[i+1]+=d;px.data[i+2]+=d;}
    g.putImageData(px,0,0);tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.needsUpdate=true;return tex;
  }
  // Calcite/travertine: softly mottled stone with fine veins and shallow
  // pores. Roughness and normal are generated from the same surface field.
  function stone(T) {
    const N=512,[c,col]=canvasTexture(T,N,N,true),[r,rough]=canvasTexture(T,N,N,false),ctx=c.getContext('2d'),rg=r.getContext('2d'),im=ctx.createImageData(N,N),ri=rg.createImageData(N,N),hf=new Float32Array(N*N);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=x/N,b=y/N,q=(y*N+x)*4,n=noise(a*6,b*9),nn=noise(a*30,b*16),line=Math.abs(Math.sin((b*14+a*2+2.8*n+.44*nn)*Math.PI)),vein=Math.pow(1-line,8),pit=hash(x,y)>.986?1:0,f=(n-.5)*33+(nn-.5)*15-vein*23-pit*19;
      im.data[q]=183+f;im.data[q+1]=169+f;im.data[q+2]=151+f;im.data[q+3]=255;hf[y*N+x]=.22*n+.12*nn-.10*vein-.19*pit;ri.data[q]=ri.data[q+1]=ri.data[q+2]=201+22*vein+15*pit;ri.data[q+3]=255;}
    ctx.putImageData(im,0,0);rg.putImageData(ri,0,0);return {color:col,normal:normalFromHeight(T,hf,N,N,1.9),rough};
  }
  function apply(T,world,scene,renderer,options={}){
    if(!T||!world?.root||!scene||!renderer)throw new Error('EP01VisualGrade: world, scene and renderer required');
    if(world.root.userData.ep01Grade)return world.root.userData.ep01Grade;
    const info={version:'residential-grade-v1',materials:0,concrete:0,floor:0,carpet:0,weave:0,stone:0,shadowDecals:0,lightSources:0,materialClasses:{},rayGeometryChanged:false};
    const cache=new Map(),seen=new WeakSet();let wv=null,st=null,ca=null;
    const tx=options.textures||{},matTint=(m,hex)=>m.color?.setHex(hex);
    const dims=o=>{o.geometry?.computeBoundingBox();let b=o.geometry?.boundingBox;if(!b)return new T.Vector3();return b.getSize(new T.Vector3()).multiply(o.getWorldScale(new T.Vector3()));};
    world.root.updateMatrixWorld(true);
    // Neutral warm day exterior + room ceiling diffusion. The old main sun
    // arrived at the exterior wall above the lintel (no daylight reached the
    // room). This direction intersects the actual x=-8 aperture at y~1.65.
    const existing=scene.children.filter(o=>o.isLight),hemi=existing.find(o=>o.isHemisphereLight),sun=existing.find(o=>o.isDirectionalLight&&o.castShadow&&o.shadow.mapSize.width>=1024),local=existing.find(o=>o.isDirectionalLight&&o.castShadow&&o!==sun),fill=existing.find(o=>o.isDirectionalLight&&!o.castShadow);
    if(hemi){hemi.color.setHex(0xe8f1f5);hemi.groundColor.setHex(0x9b8270);hemi.intensity=.51;}
    if(sun){sun.color.setHex(0xfff3df);sun.intensity=2.18;sun.position.set(-13,2.7,-1.85);sun.target.position.set(1.8,.30,-.6);sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00016;sun.shadow.normalBias=.0026;sun.shadow.radius=3;sun.target.updateMatrixWorld();sun.updateMatrixWorld();}
    if(local){local.color.setHex(0xfff5e9);local.intensity=.51;local.shadow.normalBias=.00015;local.shadow.bias=-.00008;}
    if(fill){fill.color.setHex(0xe0e9f0);fill.intensity=.43;fill.position.set(-7.9,2.3,-.7);}
    for(const light of existing.filter(o=>o.isPointLight)){light.color.setHex(0xffdda5);light.decay=2;const p=light.position;if(p.y===2&&p.x<0)light.intensity=6;else if(p.x>6)light.intensity=6.5;else light.intensity=3.2;}
    const lamp=(name,col,int,pos,target)=>{let l=new T.DirectionalLight(col,int);l.name='EP01Grade_'+name;l.position.set(...pos);l.target.position.set(...target);scene.add(l,l.target);info.lightSources++;return l;};
    // Approximate broad linear panel and bounced light, not additional hard
    // artificial spots. Their shading is intentionally low-contrast; real
    // contact/direct shadows remain on the existing main and local lights.
    const gradeLights=[];
    gradeLights.push(lamp('ceilingDiffuse',0xfff0dc,.67,[-1,2.68,1.8],[0,0,-1]));
    gradeLights.push(lamp('ceilingRearBounce',0xfff7eb,.53,[0,2.53,4],[0,1.1,-4]));
    // Outdoor source approximates broad bright sky above courtyard; short
    // range confines it to exterior and the adjacent glazed opening.
    let courtyardFill=new T.PointLight(0xe0edf5,74,7.5,2);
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
      if(n.includes('glazedCeilingPanel')||(m?.isMeshBasicMaterial&&o.geometry?.type==='PlaneGeometry'&&d?.width>2&&d.height>2)){
        o.castShadow=true;m.shadowSide=T.DoubleSide;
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
    renderer.toneMappingExposure=.93;
    // Preserve each object’s mesh and UV/solid status. The AO floor planes
    // inherited from look-dev are paint-like shadow decals, not solids.
    world.root.traverse(o=>{
      if(!o.isMesh)return;
      // Cat can be switched to the user's requested neutral inspection mesh;
      // never recolour or modify any cat descendant in this room grade.
      for(let a=o;a;a=a.parent)if(a===world.hooks?.cat||a===options.stage)return;
      const p=o.getWorldPosition(new T.Vector3()),name=o.name||'';
      let mats=Array.isArray(o.material)?o.material:[o.material];if(!mats[0])return;
      if(o.geometry.type==='PlaneGeometry'&&mats[0].isMeshBasicMaterial&&mats[0].transparent&&mats[0].map&&p.y>.010&&p.y<.016&&!name.includes('brownSweptBand')){
        o.userData.nonSolidDecal=true;o.castShadow=false;o.receiveShadow=false;
        // sink old 12.5 mm floating layer toward actual rug/wood support.
        // Wide footprints deliberately retain a thin above-rug offset.
        const overRug=p.x>=-4.825&&p.x<=3.625&&p.z>=-2.075&&p.z<=2.875;
        o.position.y+=((overRug?.0066:.0007)-p.y);mats[0].opacity*=.72;info.shadowDecals++;
      }
      for(const m of mats){
       if(!m?.isMeshStandardMaterial&&!m?.isMeshPhysicalMaterial||seen.has(m))continue;
       seen.add(m);info.materials++;
       const source=src(m.map),rsource=src(m.roughnessMap),beforeMap=m.map,beforeNorm=m.normalMap,beforeRough=m.roughnessMap,beforeVtx=m.vertexColors,beforeBump=m.bumpMap;
       if(name==='floor12cmBoards'||/board_diff.jpg/.test(source)&&p.y<.1&&dims(o).x>5){
         m.map=remap(T,m.map,'oak-floor',(r,g,b)=>[r*.87+43,g*.87+47,b*.88+52],cache);m.roughness=.95;m.normalScale.set(.34,.34);m.envMapIntensity=.40;
         m.roughnessMap=remap(T,m.roughnessMap,'oak-satin',(r,g,b)=>[r*.45+105,g*.45+105,b*.45+105],cache,false);info.floor++;
       }else if(name==='rug'){
         ca=ca||carpetArtwork(T);m.map=ca;m.vertexColors=false;m.color.setHex(0xffffff);m.roughness=.99;m.envMapIntensity=.10;m.normalScale.set(.45,.45);info.carpet++;
       }else if(/brushed_concrete_diff|concrete_wide|concrete_panel/.test(source)){
         const isBrushed=/brushed_concrete_diff/.test(source);
         m.map=remap(T,m.map,'warm-concrete',(r,g,b)=>isBrushed?[r*.86+60,g*.86+64,b*.86+66]:[r*.88+22,g*.90+23,b*.94+26],cache);
         m.roughness=.95;m.envMapIntensity=.34;m.normalScale?.set(.22,.22);m.bumpScale=Math.min(m.bumpScale||0,.003);if(!isBrushed)m.color.lerp(new T.Color(0xffffff),.50);info.concrete++;
       }else if(/rattan_clean/.test(source)){
         wv=wv||weave(T);let d=dims(o),long=Math.max(d.x,d.z),high=d.y||.32;
         if(o.geometry.type==='PlaneGeometry'){long=o.geometry.parameters.width;high=o.geometry.parameters.height;}
         let u=Math.max(1,long/.24),v=Math.max(1,high/.24);
         m.map=assignRepeat(wv.color,u,v);m.normalMap=assignRepeat(wv.normal,u,v);m.roughnessMap=assignRepeat(wv.rough,u,v);m.bumpMap=null;m.normalScale.set(.68,.68);m.color.setHex(p.x>7.6?0xc4b7ae:0xf7eee2);m.roughness=1;m.envMapIntensity=.22;info.weave++;
       }else if(o.geometry.type==='ExtrudeGeometry'&&/floor-color.jpg/.test(source)&&p.x>4.6&&p.x<6.3&&p.y>.68&&p.y<.8){
         if(tx.v6oakColor){m.map=assignRepeat(tx.v6oakColor,.65,.65);m.normalMap=assignRepeat(tx.v6oakNormal,.65,.65);m.roughnessMap=assignRepeat(tx.v6oakRough,.65,.65);}
         m.map=remap(T,m.map,'desk-oak',(r,g,b)=>[r*.86+23,g*.86+28,b*.9+30],cache);
         m.roughness=.91;m.normalScale.set(.24,.24);m.envMapIntensity=.43;m.color.setHex(0xf1e5d3);
         m.roughnessMap=remap(T,m.roughnessMap,'desk-satin',(r,g,b)=>[r*.45+105,g*.45+105,b*.45+105],cache,false);
       }else if(o.geometry.type==='LatheGeometry'&&!m.normalMap&&p.x>4.5&&p.x<6.4&&p.y<.05&&dims(o).y>.60){
         st=st||stone(T);m.map=assignRepeat(st.color,2,2);m.normalMap=assignRepeat(st.normal,2,2);m.roughnessMap=assignRepeat(st.rough,2,2);m.color.setHex(0xf5eee3);m.normalScale.set(.38,.38);m.roughness=.96;m.envMapIntensity=.22;info.stone++;
       }else if(name.startsWith('referencePart_')){
         // Reduced models include colour with some baked tonal shading; do
         // not overcook the normal atlas or make cloth lacquered.
         if(/sofa|pink|black/.test(name)){
           m.roughness=.99;m.envMapIntensity=.16;m.normalScale.set(.42,.42);
           if(m.roughnessMap)m.roughnessMap=remap(T,m.roughnessMap,'upholstery',(r,g,b)=>[192+r*.20,192+g*.20,192+b*.20],cache,false);
         }else {m.roughness=.68;m.envMapIntensity=.52;m.normalScale.set(.22,.22);}
       }else if(name==='greenMat'){
         // retain identifiable pattern; add fine woven material if available
         if(tx.v6hessianNormal){m.normalMap=assignRepeat(tx.v6hessianNormal,8,6);m.roughnessMap=assignRepeat(tx.v6hessianRough,8,6);m.normalScale.set(.35,.35);}
         m.roughness=1;m.envMapIntensity=.16;
       }else if(o.geometry.type==='PlaneGeometry'&&Math.abs(p.x+7.62)<.10&&p.y>1&&p.y<1.7){
         if(tx.v6linenNormal){m.normalMap=assignRepeat(tx.v6linenNormal,6,14);m.roughnessMap=assignRepeat(tx.v6linenRough,6,14);m.normalScale.set(.35,.35);}
         m.roughness=.98;m.envMapIntensity=.18;
       }
       // Material energy conservation: real rough metal, not painted plastic.
       // Explicit roughness maps remain; stage controls retain their defined
       // hues; clear/translucent materials remain transparent.
       if(!m.transparent&&m.metalness>.5){m.roughness=clamp(m.roughness,.30,.77);m.envMapIntensity=clamp(m.envMapIntensity||.7,.55,1.05);}
       if(m.transparent&&m.opacity<.4&&m.roughness<.18){m.metalness=0;m.roughness=.065;m.envMapIntensity=.95;o.castShadow=false;}
       if(m.map!==beforeMap||m.normalMap!==beforeNorm||m.roughnessMap!==beforeRough||m.vertexColors!==beforeVtx||m.bumpMap!==beforeBump)m.needsUpdate=true;
      }
    });
    info.materialClasses={window:'low-angle actual aperture + diffuse west wall',ceiling:'wide emissive-panel approximation',wicker:'5–6mm original micro-weave',rug:'original full pattern + independent pile map',stone:'original mottled calcite PBR',floor:'calibrated boards with reduced normal strength'};
    world.root.userData.ep01Grade=info;
    return info;
  }
  root.EP01VisualGrade={apply};
})(window);
