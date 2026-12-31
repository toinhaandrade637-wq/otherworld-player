/* EP01 巨人住宅 · V2 观感版（look-dev）
 * 用法：const w = buildEP01World(THREE, EP01Layout, textures)
 * 说明：V2 仍是"结构/规则/动线基线 + 观感升级"，不是最终影视资产。
 *  - 墙面/地板/画作/藤编/木格栅/门/庭院/绿垫 使用从用户概念图裁切的 look-dev 贴图（assets/tex，临时材质）
 *  - 家具位置与 layout.js 的 OBSTACLES 同源，几何不外扩到路线净空里
 *  - 机关 / 人物 / 猫 / 回转带的 hooks 与 V1 完全一致（main.js 直接引用）
 * 所有尺寸为米。 */
(function () {
  'use strict';

  window.buildEP01World = function (T, L, TX) {
    const root = new T.Group(); root.name = 'EP01_World';
    const ceiling = new T.Group(); ceiling.name = 'ceiling';
    const hooks = {};
    const SSpace = window.EP01Space;
    const ob = id => L.OBSTACLES.find(o => o.id === id);
    const PI = Math.PI;

    /* ================= 贴图 / 材质工具 ================= */
    function tclone(name, rx, ry) {
      const base = TX && TX[name];
      if (!base) return null;
      const t = base.clone();
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(rx == null ? 1 : rx, ry == null ? 1 : ry);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return t;
    }
    function S(p) {
      p = p || {};
      if (p.envMapIntensity == null) p.envMapIntensity = 0.45;
      if (p.roughness == null) p.roughness = 0.85;
      if (p.metalness == null) p.metalness = 0;
      return new T.MeshStandardMaterial(p);
    }
    const M = (color, rough, metal, extra) => S(Object.assign({ color, roughness: rough == null ? 0.85 : rough, metalness: metal || 0 }, extra || {}));
    function TM(name, rx, ry, extra) { return S(Object.assign({ map: tclone(name, rx, ry) }, extra || {})); }
    function TMb(name, rx, ry, extra, bumpScale) { return S(Object.assign({ map: tclone(name, rx, ry), bumpMap: tclone(name, rx, ry), bumpScale: bumpScale == null ? 0.015 : bumpScale }, extra || {})); }

    /* ---------- AI 三维模型（减面 + 打包，assets/models/*.js） ---------- */
    function buildModelMesh(M, tex, rough) {
      const b2 = (s, Type) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Type(u.buffer); };
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(b2(M.pos, Float32Array), 3));
      geo.setAttribute('uv', new T.BufferAttribute(b2(M.uv, Float32Array), 2));
      geo.setIndex(new T.BufferAttribute(b2(M.idx, M.idxType === 'u2' ? Uint16Array : Uint32Array), 1));
      geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, S({ map: tex, roughness: rough == null ? 0.74 : rough, metalness: 0.0, envMapIntensity: 0.45 }));
      mesh.castShadow = true; mesh.receiveShadow = true;
      return mesh;
    }

    // Utility meshes use actual volumes and millimetre/millimetre-scaled maps.
    // Shape extrusion produces a rounded horizontal slab: no painted bevel or floating plane.
    function roundSlab(w,d,h,r,m,x,y,z,ry=0,parent) {
      const q=new T.Shape(),a=w*.5,b=d*.5;r=Math.min(r,a*.8,b*.8);
      q.moveTo(-a+r,-b);q.lineTo(a-r,-b);q.quadraticCurveTo(a,-b,a,-b+r);q.lineTo(a,b-r);q.quadraticCurveTo(a,b,a-r,b);q.lineTo(-a+r,b);q.quadraticCurveTo(-a,b,-a,b-r);q.lineTo(-a,-b+r);q.quadraticCurveTo(-a,-b,-a+r,-b);q.closePath();
      const g=new T.ExtrudeGeometry(q,{depth:h-.002,bevelEnabled:true,bevelThickness:.001,bevelSize:.001,bevelSegments:2,curveSegments:9});g.rotateX(-PI/2);g.translate(0,-h/2,0);
      const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.rotation.y=ry;mesh.castShadow=true;mesh.receiveShadow=true;return add(mesh,parent);
    }
    function rod(a,b,r,m,parent,seg=12){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),me=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),seg),m);
      me.position.copy(new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5));me.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());me.castShadow=true;me.receiveShadow=true;return add(me,parent);}
    function canvasTex(w, h, draw, repeat) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); draw(g, w, h);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
      if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
      return t;
    }
    function add(mesh, parent) { (parent || root).add(mesh); return mesh; }
    function box(w, h, d, m, x, y, z, ry, parent) {
      const me = new T.Mesh(new T.BoxGeometry(w, h, d), m);
      me.position.set(x, y, z); if (ry) me.rotation.y = ry;
      me.castShadow = true; me.receiveShadow = true; return add(me, parent);
    }
    function cyl(rt, rb, h, m, x, y, z, seg, parent) {
      const me = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 20), m);
      me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; return add(me, parent);
    }
    function sph(r, m, x, y, z, sx, sy, sz, parent) {
      const me = new T.Mesh(new T.SphereGeometry(r, 22, 16), m);
      me.position.set(x, y, z); me.scale.set(sx || 1, sy || 1, sz || 1);
      me.castShadow = true; me.receiveShadow = true; return add(me, parent);
    }
    function plane(w, h, m, x, y, z, rx, ry, rz, parent) {
      const me = new T.Mesh(new T.PlaneGeometry(w, h), m);
      me.position.set(x, y, z); if (rx) me.rotation.x = rx; if (ry) me.rotation.y = ry; if (rz) me.rotation.z = rz;
      me.receiveShadow = true; return add(me, parent);
    }
    function capz(r, len, m, x, y, z, parent) {  // 沿 Z 的胶囊
      const me = new T.Mesh(new T.CapsuleGeometry(r, len, 8, 16), m);
      me.rotation.x = PI / 2; me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; return add(me, parent);
    }
    function capx(r, len, m, x, y, z, parent) {  // 沿 X 的胶囊
      const me = new T.Mesh(new T.CapsuleGeometry(r, len, 8, 16), m);
      me.rotation.z = PI / 2; me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; return add(me, parent);
    }
    function puff(x, y, z, sx, sy, sz, m, ry, parent) {  // 蓬松椭球
      const me = new T.Mesh(new T.SphereGeometry(1, 30, 20), m);
      me.position.set(x, y, z); me.scale.set(sx, sy, sz); if (ry) me.rotation.y = ry;
      me.castShadow = true; me.receiveShadow = true; return add(me, parent);
    }
    function puffR(r,m,x,y,z,sx=1,sy=1,sz=1,ry=0,parent){return puff(x,y,z,r*sx,r*sy,r*sz,m,ry,parent);}
    function lathe(pts, m, x, y, z, seg, parent) {
      const me = new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg || 24), m);
      me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; return add(me, parent);
    }
    function torus(R, tube, m, x, y, z, rx, ry, rz, parent) {
      const me = new T.Mesh(new T.TorusGeometry(R, tube, 8, 36), m);
      me.position.set(x, y, z); me.rotation.set(rx || 0, ry || 0, rz || 0);
      me.castShadow = true; me.receiveShadow = true; return add(me, parent);
    }

    /* ================= 程序化贴图（划痕/织物等无照片来源的部分） ================= */
    // 橡木地板：20 条板/1 贴图；贴图代表约 3.2 m × 3.2 m
    const floorTex = canvasTex(1024, 1024, (g, w, h) => {
      let s = 987654321; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
      const N = 16, pw = w / N;
      g.fillStyle = '#ad9473'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < N; i++) {
        const r = 170 + rnd() * 15, gg = 146 + rnd() * 13, b = 115 + rnd() * 12;
        g.fillStyle = 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ')';
        g.fillRect(i * pw, 0, pw + 1, h);
        for (let k = 0; k < 22; k++) {   // 木纹：细、低对比
          g.strokeStyle = rnd() > 0.5 ? 'rgba(92,60,30,' + (0.04 + rnd() * 0.07) + ')' : 'rgba(250,222,180,' + (0.03 + rnd() * 0.05) + ')';
          g.lineWidth = 0.8 + rnd() * 1.8; g.beginPath();
          let xx = i * pw + 2 + rnd() * (pw - 4), yy = 0;
          g.moveTo(xx, yy);
          while (yy < h) { yy += 26 + rnd() * 60; xx += (rnd() - 0.5) * 4; g.lineTo(Math.max(i * pw + 1, Math.min((i + 1) * pw - 1, xx)), yy); }
          g.stroke();
        }
        // 端头接缝：每块板只在固定两处（错缝）
        const off = (i % 3) * (h / 3);
        for (const base of [h * 0.5, 0]) {
          const y = (base + off + h) % h;
          g.fillStyle = 'rgba(70,42,18,0.5)'; g.fillRect(i * pw, y, pw, 1.6);
        }
        // 板缝
        g.fillStyle = 'rgba(58,36,16,0.55)'; g.fillRect(i * pw, 0, 1.5, h);
        g.fillStyle = 'rgba(255,236,205,0.10)'; g.fillRect(i * pw + 2, 0, 1.2, h);
      }
    }, [5, 2.82]);
    floorTex.anisotropy = 8;

    const plasterTex = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#e7dfcf'; g.fillRect(0, 0, w, h);
      let s = 4242; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(255,252,240,' + (0.05 + rnd() * 0.07) + ')' : 'rgba(150,130,105,' + (0.03 + rnd() * 0.06) + ')';
        g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 46, 4 + rnd() * 20, rnd() * 3, 0, 7); g.fill();
      }
    }, [7, 1.3]);

    // Natural mottled porous stone, continuous warped mineral bands at several
    // physical frequencies. Periodic deterministic noise avoids obvious seams.
    const marbleTex=canvasTex(512,512,(g,w,h)=>{
      function rnd(x,y){return ((Math.imul(x,747796405)^Math.imul(y,2891336453))>>>0)%2048/2047;}
      function noise(x,y,n){let ix=Math.floor(x*n),iy=Math.floor(y*n),u=x*n-ix,v=y*n-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);const at=(xx,yy)=>rnd((xx+n)%n,(yy+n)%n);return (at(ix,iy)*(1-u)+at(ix+1,iy)*u)*(1-v)+(at(ix,iy+1)*(1-u)+at(ix+1,iy+1)*u)*v;}
      const img=g.createImageData(w,h),d=img.data;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){let x=i/w,y=j/h,n=noise(x,y,5),n2=noise(x+.17,y+.11,11),fine=noise(x,y,140),cross=noise(x+.21,y,29);
        let band=.50+.5*Math.sin((x*3+y*2+n*.55+n2*.16)*PI*2),vein=Math.pow(band,17),cloud=.48*n+.23*n2+.18*cross+.11*fine;
        let lum=169+cloud*48+vein*15;let p=(j*w+i)*4;d[p]=lum+16;d[p+1]=lum+8;d[p+2]=lum-4;d[p+3]=255;
      }g.putImageData(img,0,0);
    });

    const plaidTex = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#43566e'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(214,212,200,0.42)'; for (let i = 0; i < w; i += 32) g.fillRect(i, 0, 7, h);
      g.fillStyle = 'rgba(24,32,52,0.5)'; for (let i = 16; i < w; i += 32) g.fillRect(i, 0, 5, h);
      g.fillStyle = 'rgba(214,212,200,0.32)'; for (let i = 0; i < h; i += 32) g.fillRect(0, i, w, 6);
      g.fillStyle = 'rgba(40,50,80,0.3)'; for (let i = 18; i < h; i += 32) g.fillRect(0, i, w, 4);
    }, [2, 2]);

    const loopTex = canvasTex(1024, 640, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 9; g.setLineDash([26, 18]);
      g.beginPath(); g.roundRect ? g.roundRect(14, 14, w - 28, h - 28, 72) : g.rect(14, 14, w - 28, h - 28);
      g.stroke();
    });

    const clockTex = canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
      g.strokeStyle = '#191715'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.stroke();
      g.strokeStyle = '#24211e'; g.fillStyle = '#24211e'; g.font = 'bold 26px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) { const a = i * PI / 6; g.save(); g.translate(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.rotate(a + PI / 2); g.fillText(String([12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11][i]), 0, 0); g.restore(); }
      g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 38, 128 - 34); g.stroke();
      g.lineWidth = 4; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 30, 128 - 66); g.stroke();
      g.beginPath(); g.arc(128, 128, 7, 0, 7); g.fill();
    });

    /* ================= 房间外壳 ================= */
    const floor=plane(16,9,M(0x77634f,.96),0,-.0021,0,-PI/2,0,0);floor.name='floorSupport';
    const fv=[],fn=[],fu=[],fc=[],fi=[];let ix=0,seed=888;
    const rr=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
    for(let x=-8;x<8-.001;x+=.12){
      let z=-4.5-(rr()*.9);
      while(z<4.5){const len=.78+rr()*.82,a=Math.max(-4.5,z),b=Math.min(4.5,z+len);if(b-a>.004){
        const xa=x+.001,xb=Math.min(8,x+.119),za=a+.001,zb=b-.001,u=rr()*3,v=rr()*3,t=.84+rr()*.16;
        fv.push(xa,0,za,xa,0,zb,xb,0,zb,xb,0,za);fn.push(0,1,0,0,1,0,0,1,0,0,1,0);
        fu.push(0,v,0,v+(zb-za)/1.4,1,v+(zb-za)/1.4,1,v);for(let i=0;i<4;i++)fc.push(t,t,t);
        fi.push(ix,ix+1,ix+2,ix,ix+2,ix+3);ix+=4;
      }z+=len}
    }
    const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fv,3));fg.setAttribute('normal',new T.Float32BufferAttribute(fn,3));fg.setAttribute('uv',new T.Float32BufferAttribute(fu,2));fg.setAttribute('color',new T.Float32BufferAttribute(fc,3));fg.setIndex(fi);
    const fm=S({map:TX.v6floorColor,normalMap:TX.v6floorNormal,roughnessMap:TX.v6floorRough,roughness:.88,vertexColors:true,envMapIntensity:.65});fm.normalScale.set(.70,.70);
    const parquet=new T.Mesh(fg,fm);parquet.name='floor12cmBoards';parquet.receiveShadow=true;add(parquet);

    // 装饰柜墙（-Z，混凝土）
    box(16.3,2.75,.15,M(0x8a8175,.97),0,1.375,-4.575).name='rearConcreteBacking';
    const conc=S({map:TX.v6concreteColor,normalMap:TX.v6concreteNormal,roughnessMap:TX.v6concreteRough,roughness:.92,envMapIntensity:.34,color:0xacaba7});conc.normalScale.set(.22,.22);
    for(let i=0;i<8;i++)for(let j=0;j<2;j++){const x=-7+i*2,y=.6875+j*1.375;let m=conc.clone();let v=.86+(i*17+j*11)%13*.011;m.color.setRGB(v,v,v);box(1.995,1.369,.013,m,x,y,-4.497).name='rearConcretePanel';
      for(let sx of [-1,1])for(let sy of [-1,1]){let hole=cyl(.009,.009,.002,M(0x4a4841,.95),x+sx*.68,y+sy*.43,-4.487,16);hole.rotation.x=PI/2;}
    }
    // Reference room wall system: real joinery, inset woven panels, glazing reveals.
    const archWood=S({map:TX.v6oakColor,normalMap:TX.v6oakNormal,roughnessMap:TX.v6oakRough,color:0xa67a56,roughness:.75,envMapIntensity:.33});archWood.normalScale.set(.25,.25);
    const bronze=M(0x887156,.42,.67), seam=M(0x33261c,.86), plaster=S({map:plasterTex,roughness:.96});
    box(16.3,2.75,.15,plaster,0,1.375,4.575).name='entryPlasterWall';
    // Actual timber battens from the entry reference. Keep the original panel span so furniture anchors do not move.
    const slatBack=box(3.4,2.75,.026,seam,-.6,1.375,4.478);slatBack.name='entrySlatBacking';
    for(let i=0;i<48;i++){const m=archWood.clone();m.color.multiplyScalar(.88+(i*13%11)*.018);box(.058,2.724,.027,m,-2.265+i*.071,1.375,4.455).name='entryWoodSlat';}
    // A physically cut door aperture, not a painted wood panel screwed
    // onto an unbroken concrete wall. Frame outer edges meet real masonry.
    const entry=L.ENTRY,entryClear0=entry.centerZ-entry.clearWidth*.5,entryClear1=entry.centerZ+entry.clearWidth*.5,
      entryRough0=entryClear0-entry.frameWidth,entryRough1=entryClear1+entry.frameWidth,entryHead=entry.clearHeight+entry.frameWidth;
    box(.15,2.75,entryRough0+4.65,conc,8.075,1.375,(entryRough0-4.65)/2).name='deskConcreteBackingNorth';
    box(.15,2.75,4.65-entryRough1,conc,8.075,1.375,(entryRough1+4.65)/2).name='deskConcreteBackingSouth';
    box(.15,2.75-entryHead,entryRough1-entryRough0,conc,8.075,(2.75+entryHead)/2,entry.centerZ).name='eastDoorConcreteLintel';
    // Real continuation of the residence: a short L-shaped entry hall.
    // It is outside the 16×9 gameplay boundary, so no chip/route is scaled.
    const hall=new T.Group();hall.name='eastEntryHall';add(hall);
    const hallFloor=S({map:TX.v6floorColor,normalMap:TX.v6floorNormal,roughnessMap:TX.v6floorRough,color:0xe0d2bc,roughness:.9,envMapIntensity:.23});
    const hallWall=S({map:plasterTex,color:0xddd0bd,roughness:.97,envMapIntensity:.14}),hallTrim=archWood.clone();
    const hallSouth=entryRough1+.065,hallNorth=entryRough0-.065,hallEnd=entry.hallEndX;
    // Hall side walls and roof meet the east masonry's OUTSIDE face.
    // Starting them at x=8.0 placed their west faces coplanar with the
    // visible room lintel/backing and produced white depth-fighting stripes.
    // The opening and continuous floor retain the original x=8.0 threshold.
    const hallWallStart=8.15, hallNorthReturnEnd=8.56;
    box(hallEnd-8.0,.038,hallSouth-hallNorth,hallFloor,(hallEnd+8)/2,-.019,(hallSouth+hallNorth)/2,0,hall).name='eastEntryHallFloor';
    box(hallEnd-hallWallStart,2.44,.12,hallWall,(hallEnd+hallWallStart)/2,1.22,hallSouth+.060,0,hall).name='eastEntryHallSouthWall';
    box(hallNorthReturnEnd-hallWallStart,2.44,.12,hallWall,(hallNorthReturnEnd+hallWallStart)/2,1.22,hallNorth-.060,0,hall).name='eastEntryHallNorthReturn';
    box(.12,2.44,hallSouth-1.42,hallWall,hallEnd+.060,1.22,(hallSouth+1.42)/2,0,hall).name='eastEntryHallEndWall';
    // Northward continuation turns past the return, preserving a .99m
    // physical path into the rest of the hall rather than a blind panel.
    box(.90,.038,hallNorth-1.42,hallFloor,hallEnd-.45,-.019,(hallNorth+1.42)/2,0,hall).name='eastEntryHallTurnFloor';
    box(.12,2.44,hallNorth-1.42,hallWall,hallEnd-.96,1.22,(hallNorth+1.42)/2,0,hall).name='eastEntryHallTurnWall';
    box(.90,2.44,.12,hallWall,hallEnd-.45,1.22,1.36,0,hall).name='eastEntryHallFarWall';
    box(hallEnd-hallWallStart,.080,hallSouth-hallNorth+.12,hallWall,(hallEnd+hallWallStart)/2,2.48,(hallSouth+hallNorth)/2,0,hall).name='eastEntryHallRoof';
    box(1.02,.080,hallNorth-1.42+.12,hallWall,hallEnd-.45,2.48,(hallNorth+1.42)/2,0,hall).name='eastEntryHallTurnRoof';
    box(hallEnd-hallWallStart,.060,.028,hallTrim,(hallEnd+hallWallStart)/2,.030,hallSouth-.013,0,hall).name='eastEntryHallSkirting';
    // Actual slim ceiling fixture above the hall, not an isolated bloom.
    const hallLight=box(.34,.022,.105,S({color:0xe8dece,emissive:0xe8dbbd,emissiveIntensity:.48,roughness:.55}),8.82,2.427,entry.centerZ,0,hall);hallLight.name='eastEntryHallCeilingFixture';
    const woven=S({map:tclone('rattan_clean',.62,1.12),normalMap:TX.v6hessianNormal,roughnessMap:TX.v6hessianRough,roughness:.89,color:0xd5ba96,envMapIntensity:.27});
    woven.normalScale.set(.48,.48);
    // The reference door occupies concrete jamb zone, not part of an endless wicker wallpaper.
    const panelZ0=-4.45,panelZ1=entryRough0-.085,nP=6,pWidth=(panelZ1-panelZ0)/nP;
    for(let i=0;i<nP;i++){
      const z=panelZ0+(i+.5)*pWidth, m=woven.clone();m.color.multiplyScalar(.91+(i*3%7)*.026);
      plane(pWidth-.045,2.64,m,7.982,1.37,z,0,-PI/2,0).name='eastWovenInset';
      box(.039,2.70,.029,archWood,7.951,1.37,panelZ0+i*pWidth).name='eastPanelStile';
    }
    box(.039,2.70,.029,archWood,7.951,1.37,panelZ1).name='eastPanelStile';
    for(let y of [.027,2.715])box(.043,.04,panelZ1-panelZ0,archWood,7.952,y,(panelZ0+panelZ1)/2);
    // Small plinths and skirting at level, against room bounds not navigable area.
    const rearSkirting=box(16,.055,.04,archWood,0,.027,-4.47);box(16,.055,.04,archWood,0,.027,4.47);
    box(.04,.055,entryRough0+4.45,archWood,7.97,.027,(entryRough0-4.45)/2).name='eastSkirtingNorth';
    // Floor-to-near-ceiling window, with actual masonry wall thickness, reveals and recessed glass.
    const wz0=-3.94,wz1=2.30,wy0=.025,wy1=2.57,wzc=(wz0+wz1)/2,wzh=wy1-wy0;
    const shellMat=conc.clone();shellMat.color.setHex(0xb9b0a0);
    box(.15,2.75,wz0+4.5,shellMat,-8.075,1.375,(-4.5+wz0)/2).name='windowPillarNorth';
    box(.15,2.75,4.5-wz1,shellMat,-8.075,1.375,(4.5+wz1)/2).name='windowPillarSouth';
    box(.15,2.75-wy1,wz1-wz0,shellMat,-8.075,(2.75+wy1)/2,wzc).name='windowLintel';
    box(.15,wy0,wz1-wz0,shellMat,-8.075,wy0/2,wzc).name='windowThresholdStone';
    const frameMat = M(0x2a2927,0.48,0.52);
    for(let yy of [wy0+.016,wy1-.028])box(.105,.035,wz1-wz0,frameMat,-8.024,yy,wzc);
    for(let zz of [wz0+.018,wz1-.018])box(.105,wzh,.036,frameMat,-8.024,(wy0+wy1)/2,zz);
    // Two large sliding leaves share one slim central mullion, instead of four small panes.
    box(.06,wzh-.045,.039,frameMat,-8.024,(wy0+wy1)/2,wzc);
    for(let xx of [-8.072,-8.006])box(.017,.007,wz1-wz0-.04,bronze,xx,wy0+.037,wzc);
    const glassMat=new T.MeshPhysicalMaterial({color:0xe0eef0,roughness:.045,metalness:.03,transparent:true,opacity:.085,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.25});
    for(let sign of [-1,1]){
      const pane=box(.008,wzh-.08,(wz1-wz0)/2-.053,glassMat,-8.033+sign*.009,(wy0+wy1)/2,wzc+sign*(wz1-wz0)/4);pane.name='residentialWindowGlass';pane.castShadow=false;
    }
    // Softly varying full-height linen drapes: measured floor drape, rail and weighted hem.
    (function curtains() {
      const drapeMat=S({map:TX.v6linenColor,normalMap:TX.v6linenNormal,roughnessMap:TX.v6linenRough,color:0xf0e0c9,roughness:.96,side:T.DoubleSide,envMapIntensity:.20});
      drapeMat.normalScale.set(.28,.28);
      const railValues=new URLSearchParams(window.location?.search||'').getAll('curtainRail');
      const mountedRail=railValues.length===1&&railValues[0]==='mounted';
      // The master plan's window remains fixed. Gather the north panel
      // inside the room, keep the south panel, mount a single continuous
      // rail within the wall plane and below the actual ceiling.
      const railMat=M(0xd4c3ad,.81),railMin=mountedRail?-4.48:wz0-.58,railMax=mountedRail?3.20:wz1+.58;
      const track=box(.038,.027,mountedRail?railMax-railMin:wz1-wz0+1.16,railMat,-7.76,2.646,mountedRail?(railMin+railMax)/2:wzc);track.name='curtainTrack';
      if(mountedRail){
        // Wall-backed brackets reach the real lintel/pillars, not mid-air.
        // Eight supports, 1.15m maximum spacing, metal join overlaps rail.
        for(const z of [-4.39,-3.30,-2.15,-1.00,.15,1.30,2.45,3.11]){
          const plate=box(.013,.050,.045,railMat,-7.998,2.650,z);plate.name='curtainRailWallPlate';
          const arm=box(.248,.012,.026,railMat,-7.882,2.650,z);arm.name='curtainRailSupportArm';
          for(const y of [2.636,2.664]){
            const screw=cyl(.003,.003,.004,bronze,-7.990,y,z,12);screw.rotation.z=PI/2;screw.name='curtainRailMountScrew';
          }
        }
      }
      function fold(x,u,v,phase){
        const raw=Math.sin(u*PI*2*8+phase)*(.044+.025*(1-v))+.013*Math.sin(u*PI*2*19+v*2.1+phase);
        if(!mountedRail)return raw;
        // Pleats gather into the real header/track at the top, then open
        // over 90mm of cloth. Preserve body and hem geometry below it.
        const a=Math.min(1,Math.max(0,(1-v)*2.59/.090)),header=a*a*(3-2*a);
        return raw*header;
      }
      function mk(zc,width,phase){
        const g=new T.PlaneGeometry(width,2.59,112,39),p=g.attributes.position;
        for(let i=0;i<p.count;i++){let u=p.getX(i)/width+.5,v=(p.getY(i)/2.59+.5);p.setXYZ(i,p.getX(i)*(0.97+.085*(1-v))+.016*Math.sin(v*PI+u*6),p.getY(i)+.013*(1-v)*Math.cos(u*PI*15+phase),fold(0,u,v,phase));}
        g.computeVertexNormals();const mesh=new T.Mesh(g,drapeMat);mesh.rotation.y=PI/2;mesh.position.set(-7.76,1.335,zc);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name='linenCurtainVolume';add(mesh);
        if(mountedRail){
          mesh.updateWorldMatrix(true,false);
          // Slider/hook attaches to the actual authored header vertex, not
          // an idealized independently spaced row. Both parts overlap.
          for(let i=0;i<11;i++){
            const j=Math.round(i*112/10),edge=mesh.localToWorld(new T.Vector3().fromBufferAttribute(p,j));
            const hanger=cyl(.005,.005,.023,bronze,edge.x,edge.y+.011,edge.z,12);hanger.name='curtainRailGlider';
          }
        }else for(let i=0;i<11;i++)cyl(.005,.005,.019,bronze,-7.76,2.642,zc+(i/10-.5)*width*.96,9);
      }
      mk(mountedRail?wz0+.01:wz0-.34,1.03,.4);mk(wz1+.34,1.04,1.8);
    })();
    /* ================= 天花板光格 ================= */
    {
      const ceilingWood=archWood.clone();ceilingWood.color.setHex(0xb6a18a);ceilingWood.roughness=.93;
      // A solid perimeter soffit surrounds inset translucent ceiling panels, per the hero reference.
      const xL=-6.68,xR=6.68,zN=-4.28,zS=4.28,cY=2.745;
      // The luminous grid hangs below a continuous opaque residential roof.
      // Prevent impossible daylight streaks through the decorative panel gaps.
      // This structural backplate follows the ceiling group in plan/review.
      const roof=box(16.15,.04,9.15,M(0x82796d,.98),0,2.79,0,0,ceiling);roof.name='roofSolidBackPanel';roof.castShadow=true;

      box(1.32,.045,9,ceilingWood,-7.34,cY+.007,0,0,ceiling).name='ceilingSoffitWest';
      box(1.32,.045,9,ceilingWood,7.34,cY+.007,0,0,ceiling).name='ceilingSoffitEast';
      box(13.36,.045,.22,ceilingWood,0,cY+.007,-4.39,0,ceiling).name='ceilingSoffitNorth';
      box(13.36,.045,.22,ceilingWood,0,cY+.007,4.39,0,ceiling).name='ceilingSoffitSouth';
      const panelTex=canvasTex(128,128,(g,w,h)=>{
        const grad=g.createRadialGradient(w/2,h/2,8,w/2,h/2,w*.80);grad.addColorStop(0,'#fff5e4');grad.addColorStop(.82,'#f3e5cf');grad.addColorStop(1,'#d7c4a9');g.fillStyle=grad;g.fillRect(0,0,w,h);
        for(let i=1;i<w;i+=3){g.fillStyle='rgba(141,114,82,.06)';g.fillRect(i,0,1,h);}
      });
      const panelMat=new T.MeshBasicMaterial({map:panelTex,color:0xffffff,toneMapped:false});
      const beam=M(0x251e18,.55,.35),nx=8,nz=4,dx=(xR-xL)/nx,dz=(zS-zN)/nz;
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const cg=plane(dx-.043,dz-.043,panelMat,xL+(i+.5)*dx,cY,zN+(j+.5)*dz,PI/2,0,0,ceiling);cg.receiveShadow=false;cg.name='glazedCeilingPanel';}
      for(let i=0;i<=nx;i++)box(.046,.052,zS-zN,beam,xL+i*dx,2.72,0,0,ceiling).castShadow=false;
      for(let j=0;j<=nz;j++)box(xR-xL,.052,.046,beam,0,2.72,zN+j*dz,0,ceiling).castShadow=false;
      // Thin concealed wall-wash recess under the soffit, not a free-floating light rod.
      const trim=M(0x7d6b56,.84);
      box(12.8,.025,.055,trim,0,2.695,-4.465,0,ceiling);
      const led=box(12.75,.006,.017,new T.MeshBasicMaterial({color:0xffe0ad,toneMapped:false}),0,2.697,-4.426,0,ceiling);led.castShadow=false;
    }
    ceiling.children.forEach(o=>o.userData.southReturn=true);
    // 枝形吊灯（挂在天花板组里，俯视校核时一起隐藏）
    {
      const brass = M(0x9a7440, 0.35, 0.75);
      cyl(0.012, 0.012, 0.72, brass, -0.3, 2.39, 0.35, 10, ceiling);
      sph(0.05, brass, -0.3, 2.76, 0.35, 1, 0.5, 1, ceiling);
      for (let i = 0; i < 6; i++) {
        const a = i * PI * 2 / 6 + 0.25, r = 0.52 + (i % 2) * 0.13;
        const bx = -0.3 + Math.cos(a) * r, bz = 0.35 + Math.sin(a) * r;
        const arm = new T.Mesh(new T.CylinderGeometry(0.010, 0.010, r, 8), brass);
        arm.position.set(-0.3 + Math.cos(a) * r / 2, 2.04 + (i % 2 ? 0.07 : 0), 0.35 + Math.sin(a) * r / 2);
        arm.rotation.z = PI / 2; arm.rotation.y = -a; arm.castShadow = false; ceiling.add(arm);
        const bulb = new T.Mesh(new T.SphereGeometry(0.05, 14, 10), new T.MeshBasicMaterial({ color: 0xffe6b6 }));
        bulb.position.set(bx, 2.03 + (i % 2 ? 0.07 : 0), bz); ceiling.add(bulb);
      }
    }
    add(ceiling);

    /* Reference courtyard: genuine foreground geometry. No flattened full-scene
       photograph inside the navigable area; distant model still look-dev. */
    {
      const garden=new T.Group();garden.name='courtyardRebuilt';add(garden);
      const referenceLandscape=new URLSearchParams(globalThis.location?.search||'').get('courtyardLayout')==='reference';
      // A soft exterior daylight background beyond actual masonry and
      // foliage. Distinct distant architectural volumes match the reference
      // courtyard's urban context rather than the previous black void.
      const skyTex=canvasTex(64,256,(g,w,h)=>{let k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,'#dce6ea');k.addColorStop(.55,'#edf0e7');k.addColorStop(1,'#c9d4d3');g.fillStyle=k;g.fillRect(0,0,w,h);});
      const sky=plane(28,12,new T.MeshBasicMaterial({map:skyTex,toneMapped:false,side:T.DoubleSide}),-23,6,0,0,PI/2,0,garden);sky.name='courtyardDaylightBackground';sky.castShadow=false;sky.receiveShadow=false;
      const distantWall=M(0xc4cfce,.96),distantWindow=M(0x9baeb3,.83),distantSide=M(0xb9c6c6,.93),distantWindows=[];
      for(let i=0;i<5;i++){let z=-5+i*2.5,x=-18.5-(i%2)*1.7,w=1.8+.28*(i%3),h=3.7+.53*(i%3);
        const building=box(1.14,h,w,distantWall,x,h/2,z,0,garden);building.castShadow=false;
        box(.028,h,w*.93,distantSide,x+.592,h/2,z,0,garden).castShadow=false;
        for(let f=1;f<=Math.floor(h/.34)-1;f++)for(let k=0;k<4;k++){let a=z+(k-1.5)*w*.21;distantWindows.push([x+.611,f*.34,a,w*.129]);}
      }
      // Identical distant windows in one GPU instance batch, avoiding ~200
      // added draw calls on the user's Windows renderer.
      const facade=new T.InstancedMesh(new T.BoxGeometry(1,1,1),distantWindow,distantWindows.length),wObj=new T.Object3D();
      distantWindows.forEach(([x,y,z,w],i)=>{wObj.position.set(x,y,z);wObj.scale.set(.018,.202,w);wObj.updateMatrix();facade.setMatrixAt(i,wObj.matrix);});
      facade.instanceMatrix.needsUpdate=true;facade.name='courtyardDistantFacadeWindows';facade.castShadow=false;garden.add(facade);
      const paving=S({map:TX.oldPlank,normalMap:TX.oldNormal,roughnessMap:TX.oldRough,roughness:.94,color:0xc1bdb3});paving.normalScale.set(.12,.12);
      const concrete=TM('concrete_panel',1,1,{roughness:.94,color:0xe8e7e1});
      const soil=M(0x555341,.97),rock=M(0xb1a99b,.91);
      // Real liner recess: preserve the original courtyard soil footprint,
      // but do not lay solid soil through the existing reflecting basin.
      // Original soil extents x[-14,-8], z[-4.8,4.2]; liner x[-10.315,-8.065], z[-3.70,2.10].
      box(3.685,.15,9,soil,-12.1575,-.095,-.3,0,garden).name='courtyardSoilWest';
      box(.065,.15,9,soil,-8.0325,-.095,-.3,0,garden).name='courtyardSoilEast';
      box(2.25,.15,1.10,soil,-9.19,-.095,-4.25,0,garden).name='courtyardSoilNorth';
      box(2.25,.15,2.10,soil,-9.19,-.095,3.15,0,garden).name='courtyardSoilSouth';
      box(.15,2.70,9,concrete,-13.96,1.35,-.3,0,garden);
      box(5.9,2.5,.15,concrete,-11,1.25,-4.77,0,garden);
      plane(3.1,2.1,TMb('slats',5,1,{roughness:.85},.001),-13.872,1.15,-2.6,0,PI/2,0,garden);
      // Shallow reflecting pond directly outside glass; actual stepping stones.
      const pondBed=M(0x77776d,.76);
      // Liner floor reaches the unchanged soil foundation plane. Its top
      // remains -30mm; the unchanged water is -12mm (18mm deep). Continuous
      // sides run beneath the discrete stone coping, closing all open joints.
      box(2.25,.14,5.8,pondBed,-9.19,-.10,-.8,0,garden).name='courtyardPondLinerBed';
      for(const side of [-1,1]){
        box(.062,.048,5.8,pondBed,-9.19+side*1.094,-.010,-.8,0,garden).name='courtyardPondLinerWallSide';
        box(2.128,.048,.077,pondBed,-9.19,-.010,-.8+side*2.8615,0,garden).name='courtyardPondLinerWallEnd';
      }
      let pondWater=new T.MeshPhysicalMaterial({color:0x737f6f,roughness:.16,metalness:.1,transparent:true,opacity:.82,envMapIntensity:1.4});
      if(new URLSearchParams(globalThis.location?.search||'').get('pondWater')==='dielectric'){
        // Optional real dielectric screen-space refraction candidate (Three
        // transmission pass, not tinted alpha). A shallow water sheet keeps
        // its actual geometry and height. Original smooth periodic slopes
        // represent sub-mm ripples in 0.42m physical tiles (no fake caustics).
        const tile=.42,nWave=256,waves=[[2,1,.00065,.30],[1,-3,.00035,1.70],[4,2,.00014,.80],[-3,5,.00009,2.10]];
        const normals=canvasTex(nWave,nWave,(g,w,h)=>{const data=g.createImageData(w,h),a=data.data;
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){let dx=0,dv=0;for(const [kx,kv,A,p] of waves){const c=A*2*PI/tile*Math.cos(2*PI*(kx*x/w+kv*y/h)+p);dx+=c*kx;dv+=c*kv;}
            const d=1/Math.hypot(dx,dv,1),i=4*(y*w+x);a[i]=128-127*dx*d;a[i+1]=128+127*dv*d;a[i+2]=128+127*d;a[i+3]=255;}
          g.putImageData(data,0,0);},[2.13/tile,5.65/tile]);normals.colorSpace=T.NoColorSpace;normals.needsUpdate=true;
        pondWater=new T.MeshPhysicalMaterial({name:'courtyardWaterDielectric',color:0xffffff,roughness:.075,metalness:0,ior:1.333,transmission:1,thickness:.018,attenuationColor:0xb5d8cc,attenuationDistance:2,opacity:1,transparent:false,depthWrite:true,normalMap:normals,envMapIntensity:1.0});pondWater.normalScale.set(1,1);
      }
      plane(2.13,5.65,pondWater,-9.19,-.012,-.8,-PI/2,0,0,garden);
      for(let i=0;i<7;i++){const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let k=0;k<p.count;k++){let a=p.getX(k),b=p.getY(k),c=p.getZ(k),j=1+.055*Math.sin(a*19+b*23+c*11+i);p.setXYZ(k,a*j,b*j,c*j)}g.computeVertexNormals();const m=new T.Mesh(g,rock);
        if(referenceLandscape){
          // Mother-plan direction: four broad stepping surfaces cross the
          // pool toward the rear terrace, not a row along the glass. The
          // existing three extra original rocks become planted bank stones.
          if(i<4){for(let k=0;k<p.count;k++){const y=p.getY(k);if(y>.62)p.setY(k,.62+.13*(y-.62));}g.computeVertexNormals();m.position.set(-8.45-i*.50,.055,-.46+.025*Math.sin(i*2.4));m.scale.set(.225,.105,.30);m.name='courtyardTransverseSteppingStone';}
          else{m.position.set(-12.12+.19*Math.sin(i*2.1),.045,2.32+(i-4)*.46);m.scale.set(.24,.105,.25);m.name='courtyardPlantedBankStone';}
        }else{m.position.set(-9.25+Math.sin(i*1.8)*.23,.055,-3.3+i*.78);m.scale.set(.36,.105,.30);}
        m.castShadow=true;m.receiveShadow=true;garden.add(m);}
      // Five original pavers: keep footprint/rotation, bed their bottom
      // 0.5mm into the actual soil top (-20mm) instead of floating 9.5mm.
      if(referenceLandscape){
        // 1.02m human-scale rear paving retains its original centers and
        // avoids the established pine root. The last terrace connects to
        // the actual outer coping edge; 5mm joints and no exterior player route.
        const terrace=S({map:TX.v6concreteColor,normalMap:TX.v6concreteNormal,roughnessMap:TX.v6concreteRough,roughness:.94,color:0xd4d0c5});terrace.normalScale.set(.28,.28);
        for(let i=0;i<5;i++)box(1.02,.035,.755,terrace,-11.34,-.003,-3.5+i*.76,0,garden).name='courtyardRearPaving';
        box(.4425,.035,.55,terrace,-10.60875,-.003,-.46,0,garden).name='courtyardRearLanding';
      }else for(let i=0;i<5;i++)box(.86,.035,.61,paving,-11.34,-.003,-3.5+i*.76,i*.03,garden);
      // Pine trunk/branches with coherent tapered growth and actual foliage volumes.
      let rng=165;const rnd=()=>((rng=(rng*1664525+1013904223)>>>0)/4294967296);
      const bark=S({map:TX.woodColor,normalMap:TX.oakNormal,color:0x827261,roughness:.94});
      function branch(a,b,r1,r2){const d=new T.Vector3(...b).sub(new T.Vector3(...a));const m=new T.Mesh(new T.CylinderGeometry(r2,r1,d.length(),10),bark);m.position.copy(new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());m.castShadow=true;m.receiveShadow=true;garden.add(m);}
      // Extend only the original first trunk axis into the soil. Original
      // upper trunk and branches are unchanged; root cap is fully buried.
      const treeDX=referenceLandscape?-1.93:0;
      const trunk=[[-10.63661016949+treeDX,-.035,-2.55],[-10.57+treeDX,.62,-2.55],[-10.78+treeDX,1.17,-2.66],[-10.66+treeDX,1.73,-2.73],[-10.92+treeDX,2.3,-2.70]];
      for(let i=1;i<trunk.length;i++)branch(trunk[i-1],trunk[i],.12-i*.015,.10-i*.014);
      // Pine foliage consists of irregular layered, lanceolate needle tufts
      // on coherent branches. Each tuft is a true crossed leaf cluster and
      // the entire tree still uses one instanced draw rather than cubes.
      const FP=[],FI=[],FC=[];
      for(let i=0;i<13;i++){let a=i*PI*2/13+Math.sin(i*7)*.22,c=Math.cos(a),d=Math.sin(a),L=.72+.21*Math.sin(i*11),wide=.07+.025*Math.sin(i*5),h=.08+Math.sin(i*2.4)*.23,
        b=FP.length/3;FP.push(0,0,0,c*L*.48-d*wide,h*.68,d*L*.48+c*wide,c*L*.94,h,d*L*.94,c*L*.48+d*wide,h*.72,d*L*.48-c*wide,c*L*.50,h*.77+.10,d*L*.5);
        FI.push(b,b+1,b+4,b+1,b+2,b+4,b+2,b+3,b+4,b+3,b,b+4);
        for(let k=0;k<5;k++){let tone=k===0?.56:k===2?.95:.79;FC.push(tone,tone,tone);}
      }
      const foliageGeo=new T.BufferGeometry();foliageGeo.setAttribute('position',new T.Float32BufferAttribute(FP,3));foliageGeo.setAttribute('color',new T.Float32BufferAttribute(FC,3));foliageGeo.setIndex(FI);foliageGeo.computeVertexNormals();
      const foliageMat=M(0x829261,1,0,{side:T.DoubleSide,vertexColors:true,envMapIntensity:.23}),fol=new T.InstancedMesh(foliageGeo,foliageMat,1850),dummy=new T.Object3D();let n=0;
      // Keep the tree and all original needle clusters. Only the lower
      // east-facing clusters that would intrude into the human-width path
      // are pruned inward toward the branches (physical bounding extent).
      if(referenceLandscape)foliageGeo.computeBoundingBox();const fitNeedle=()=>{if(!referenceLandscape)return;const b=foliageGeo.boundingBox.clone().applyMatrix4(dummy.matrix);if(b.max.x>-11.66&&b.min.x<-10.83&&b.max.y>.0155&&b.min.y<1.815&&b.min.z<-.0825&&b.max.z>-3.8775){dummy.position.x-=b.max.x+11.66;dummy.updateMatrix();}};
      for(let i=1;i<5;i++)for(let side of [-1,1]){
        const a=trunk[i],b=[a[0]+(i%2?.45:-.32),a[1]+.10,a[2]+side*(.79-.09*i)];branch(a,b,.035,.011);
        for(let k=0;k<4;k++){let q=k/3,t=[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q];branch(t,[t[0]+.11*Math.sin(k*2.4+i),t[1]+.08,t[2]+side*.18],.009,.003);}
        for(let k=0;k<190;k++){let th=rnd()*PI*2,rr=Math.sqrt(rnd()),s=.079+rnd()*.11;dummy.position.set(b[0]+Math.cos(th)*rr*.48,b[1]+(rnd()-.5)*(.16+.065*(1-rr)),b[2]+Math.sin(th)*rr*.59);
          dummy.scale.set(s,.065+rnd()*.055,s*.81);dummy.rotation.set((rnd()-.5)*.64,rnd()*PI*2,(rnd()-.5)*.53);dummy.updateMatrix();fitNeedle();fol.setMatrixAt(n,dummy.matrix);fol.setColorAt(n,new T.Color().setHSL(.20+rnd()*.062,.27+rnd()*.14,.39+rnd()*.14));n++;}
      }
      for(let i=0;i<280;i++){let a=rnd()*PI*2,r=.53*Math.sqrt(rnd());dummy.position.set((referenceLandscape?-12.48:-11.2)+r*Math.cos(a),.12+rnd()*.26,-1.2+r*Math.sin(a));dummy.scale.set(.065+rnd()*.10,.052+rnd()*.056,.06+rnd()*.079);dummy.rotation.set(rnd(),rnd()*PI,0);dummy.updateMatrix();fitNeedle();fol.setMatrixAt(n,dummy.matrix);fol.setColorAt(n,new T.Color().setHSL(.22+rnd()*.05,.27+rnd()*.16,.38+rnd()*.16));n++;}
      fol.count=n;fol.castShadow=true;fol.receiveShadow=true;fol.name='courtyardPineNeedleTufts';garden.add(fol);
      // Layered pale garden stones and moss close to the pond; irregular
      // eroded surfaces with local mineral variation, not repeated toy rocks.
      const stoneShade=M(0x918e7d,.97),stoneTop=M(0xc3bbaa,.95);
      function naturalRock(x,y,z,sx,sy,sz,seed){
        const g=new T.IcosahedronGeometry(1,3),pp=g.attributes.position;
        for(let k=0;k<pp.count;k++){let a=pp.getX(k),b=pp.getY(k),c=pp.getZ(k),q=1+.08*Math.sin(a*8+b*7+c*4+seed)+.045*Math.sin(a*19-c*17+b*22+seed)+.021*Math.sin(c*44+b*31+a*39);pp.setXYZ(k,a*q,b*q,c*q);}
        g.computeVertexNormals();const m=new T.Mesh(g,seed%2?stoneShade:stoneTop);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(.18*Math.sin(seed),seed*1.11,.12*Math.sin(seed+.5));m.castShadow=true;m.receiveShadow=true;garden.add(m);return m;
      }
      for(let i=0;i<19;i++){const x=-12.9+rnd()*2.25,z=-.9+rnd()*4.85;const m=naturalRock(x,.10,z,.15+rnd()*.17,.11+rnd()*.10,.18+rnd()*.15,i);
        if(referenceLandscape){m.updateWorldMatrix(true,false);const b=new T.Box3().setFromObject(m); // clear only rocks whose true footprint crosses the human rear terrace
          if((b.min.z<-.0825&&b.max.z>-3.8775&&b.max.x>-11.85&&b.min.x<-10.83)||(b.min.z<-.185&&b.max.z>-.735&&b.max.x>-10.83&&b.min.x<-10.3875))m.position.x-=b.max.x-(-11.93);
          m.name='courtyardGroundRock';
        }
      }
      if(!referenceLandscape){for(let i=0;i<7;i++){const x=-11.3+.22*Math.sin(i*1.7),z=-3.20+.28*Math.cos(i*.91);naturalRock(x,.14+i*.12,z,.25-i*.012,.21-i*.008,.20+i*.009,i+31);}}
      else {
        // Original reference shows one rooted porous limestone sculpture to
        // the right of the paved garden, not disconnected floating spheres.
        // Real closed implicit geometry: overlapping mineral lobes form a
        // single body; two through-openings remove actual material. No
        // image card or painted hole. Coordinates are metres.
        const lobes=[[0,.125,0,.25,.165,.235],[-.04,.29,.035,.225,.185,.21],[.025,.475,-.055,.20,.205,.23],[-.015,.66,.035,.18,.205,.19],[.035,.845,.015,.23,.17,.195]],holes=[[.45,.015,.060,.065],[.72,-.035,.055,.055]];
        const field=(x,y,z)=>{let d=10;for(const [cx,cy,cz,rx,ry,rz] of lobes)d=Math.min(d,(Math.hypot((x-cx)/rx,(y-cy)/ry,(z-cz)/rz)-1)*Math.min(rx,ry,rz));
          d+=.010*Math.sin(x*43+y*37+z*24)*Math.sin(z*49-y*31)+.004*Math.sin(x*107+y*83-z*73);
          for(const [cy,cz,ry,rz] of holes){let h=(Math.hypot((y-cy)/ry,(z-cz)/rz)-1)*Math.min(ry,rz)+.004*Math.sin(x*62+y*29+z*43);d=Math.max(d,-h);}return d;};
        const nx=18,ny=32,nz=18,min=[-.33,-.08,-.32],max=[.33,1.08,.32],sx=(max[0]-min[0])/nx,sy=(max[1]-min[1])/ny,sz=(max[2]-min[2])/nz,ids=(x,y,z)=>(x*(ny+1)+y)*(nz+1)+z,values=new Float32Array((nx+1)*(ny+1)*(nz+1));
        for(let x=0;x<=nx;x++)for(let y=0;y<=ny;y++)for(let z=0;z<=nz;z++)values[ids(x,y,z)]=field(min[0]+x*sx,min[1]+y*sy,min[2]+z*sz);
        const offsets=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],tet=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]],edges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],P=[],C=[],I=[],points=[],edgeVertices=new Map();
        // Canonical shared grid-edge vertices avoid cracks between tetrahedra.
        const vertex=(ia,ib,a,b,d,e)=>{if(ia>ib){let q=ia;ia=ib;ib=q;q=a;a=b;b=q;q=d;d=e;e=q;}const key=d===0?'v'+ia:e===0?'v'+ib:ia+':'+ib;if(edgeVertices.has(key))return edgeVertices.get(key);const v=a.clone().lerp(b,d/(d-e)),tone=.79+.12*Math.sin(v.y*14+v.z*17)+.075*Math.sin(v.x*91+v.y*63+v.z*37),col=new T.Color(0xbeb7a9).multiplyScalar(Math.max(.60,Math.min(1.03,tone))),idx=points.length;edgeVertices.set(key,idx);points.push(v);P.push(v.x,v.y,v.z);C.push(col.r,col.g,col.b);return idx;};
        const emit=(a,b,c)=>{if(a!==b&&b!==c&&c!==a)I.push(a,b,c);};
        for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){const keys=offsets.map(([a,b,c])=>ids(x+a,y+b,z+c)),ds=keys.map(k=>values[k]);if(ds.every(d=>d<0)||ds.every(d=>d>=0))continue;const ps=offsets.map(([a,b,c])=>new T.Vector3(min[0]+(x+a)*sx,min[1]+(y+b)*sy,min[2]+(z+c)*sz));for(const tt of tet){const hit=[];for(const [a,b] of edges){const ia=tt[a],ib=tt[b],d=ds[ia],e=ds[ib];if((d<0)===(e<0))continue;const hi=vertex(keys[ia],keys[ib],ps[ia],ps[ib],d,e);if(!hit.includes(hi))hit.push(hi);}if(hit.length<3)continue;if(hit.length===3){emit(hit[0],hit[1],hit[2]);continue;}const A=points[hit[0]],B=points[hit[1]],D=points[hit[2]],ctr=hit.reduce((p,q)=>p.add(points[q]),new T.Vector3()).multiplyScalar(1/hit.length),normal=B.clone().sub(A).cross(D.clone().sub(A)).normalize(),u=A.clone().sub(ctr).normalize(),v=new T.Vector3().crossVectors(normal,u).normalize();hit.sort((a,b)=>Math.atan2(points[a].clone().sub(ctr).dot(v),points[a].clone().sub(ctr).dot(u))-Math.atan2(points[b].clone().sub(ctr).dot(v),points[b].clone().sub(ctr).dot(u)));emit(hit[0],hit[1],hit[2]);emit(hit[0],hit[2],hit[3]);}}
        // Orient the entire closed surface consistently over its shared
        // edge graph, then choose outward sign by the enclosed signed volume.
        const adj=Array.from({length:I.length/3},()=>[]),edgeFaces=new Map();for(let f=0;f<adj.length;f++){const a=I[3*f],b=I[3*f+1],c=I[3*f+2];for(const [u,v] of [[a,b],[b,c],[c,a]]){const key=Math.min(u,v)+':'+Math.max(u,v),dir=u<v?1:-1;if(!edgeFaces.has(key))edgeFaces.set(key,[f,dir]);else{const [k,d]=edgeFaces.get(key),same=d===dir;adj[f].push([k,same]);adj[k].push([f,same]);}}}
        const mark=new Int8Array(adj.length);mark.fill(-1);for(let f=0;f<adj.length;f++)if(mark[f]===-1){mark[f]=0;const queue=[f];for(let qi=0;qi<queue.length;qi++){const u=queue[qi];for(const [v,same] of adj[u]){const vMark=mark[u]^(same?1:0);if(mark[v]===-1){mark[v]=vMark;queue.push(v);}}}}
        let vol=0;for(let f=0;f<adj.length;f++){const j=3*f;if(mark[f]){const b=I[j+1];I[j+1]=I[j+2];I[j+2]=b;}const A=points[I[j]],B=points[I[j+1]],D=points[I[j+2]];vol+=A.dot(B.clone().cross(D))/6;}if(vol<0)for(let j=0;j<I.length;j+=3){const b=I[j+1];I[j+1]=I[j+2];I[j+2]=b;}
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.setIndex(I);geo.computeVertexNormals();
        const sculpt=new T.Mesh(geo,M(0xffffff,.94,0,{vertexColors:true,envMapIntensity:.25}));sculpt.name='courtyardRootedPorousLimestone';sculpt.position.set(-12.22,-.004,-3.75);sculpt.castShadow=sculpt.receiveShadow=true;garden.add(sculpt);
      }
      const moss=M(0x757d4e,1,0,{side:T.DoubleSide});for(let i=0;i<24;i++){const a=rnd()*PI*2,r=.60*Math.sqrt(rnd()),w=.09+rnd()*.10,h=.075+rnd()*.09;
        if(referenceLandscape){const patch=new T.Mesh(new T.IcosahedronGeometry(1,1),moss);patch.position.set(-12.22+Math.cos(a)*r,-.018,-3.75+Math.sin(a)*r);patch.scale.set(w*.5,.004,h*.5);patch.rotation.y=a;patch.name='courtyardGroundMoss';patch.receiveShadow=true;garden.add(patch);}
        else{const p=plane(w,h,moss,-11.3+Math.cos(a)*r,.018,-3.18+Math.sin(a)*r,-PI/2,0,a,garden);p.castShadow=false;}}
      // Thick pond coping stones define a plausible water edge/wall junction.
      const coping=M(0xbbb4a2,.94);for(let s of [-1,1])for(let i=0;i<10;i++)box(.135,.075,.54,coping,-9.19+s*1.13,.020,-3.46+i*.55,0,garden);
      for(let s of [-1,1])box(2.40,.075,.135,coping,-9.19,.020,-.8+s*2.89,0,garden);
    }

    /* ================= 地毯 ================= */
    // Wide mother-image colours use a vertex field; true carpet fibers have a separate repeated diffuse/normal/roughness field.
    const pileC=TX.v6carpetColor.clone(),pileN=TX.v6carpetNormal.clone(),pileR=TX.v6carpetRough.clone();
    for(const tx of [pileC,pileN,pileR]){tx.repeat.set(56,34);tx.needsUpdate=true;}
    const ruggeo=new T.PlaneGeometry(8.45,4.95,208,124),ruguv=ruggeo.attributes.uv,refc=document.createElement('canvas');refc.width=512;refc.height=320;
    const refctx=refc.getContext('2d');refctx.drawImage(TX.rug2.image,0,0,512,320);const pixels=refctx.getImageData(0,0,512,320).data,cols=[],tone=new T.Color();
    for(let i=0;i<ruguv.count;i++){const u=ruguv.getX(i),v=ruguv.getY(i),j=(Math.min(319,Math.round((1-v)*319))*512+Math.min(511,Math.round(u*511)))*4;tone.setRGB(pixels[j]/255,pixels[j+1]/255,pixels[j+2]/255,T.SRGBColorSpace);cols.push(tone.r,tone.g,tone.b);}
    ruggeo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
    const carpetMat=S({map:pileC,normalMap:pileN,roughnessMap:pileR,vertexColors:true,roughness:.98,envMapIntensity:.12});carpetMat.normalScale.set(.68,.68);
    const realRug=new T.Mesh(ruggeo,carpetMat);realRug.rotation.x=-PI/2;realRug.position.set(-.6,.006,.40);realRug.receiveShadow=true;realRug.name='rug';add(realRug);
    
    // 6mm true woven rug backing and binding. The measured support height
    // remains exactly .006m; no extra invisible step or floor obstruction.
    const rugEdge=S({map:TX.v6hessianColor,normalMap:TX.v6hessianNormal,color:0x6c4c3e,roughness:.99,envMapIntensity:.10});rugEdge.normalScale.set(.52,.52);
    for(let sign of [-1,1]){
      const e1=box(.009,.0058,4.95,rugEdge,-.6+sign*(8.45/2-.0045),.0029,.40);e1.name='rugBoundWovenEdge';
      const e2=box(8.432,.0058,.009,rugEdge,-.6,.0029,.40+sign*(4.95/2-.0045));e2.name='rugBoundWovenEdge';
    }


    /* ================= Upholstered furniture, physical cloth =================
       Shape the actual stuffed volume and its sewing seams.  All layouts
       retain the original metric furniture centres and walking clearances. */
    const spow=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);
    const metricSofaUV=new URLSearchParams(globalThis.location?.search||'').get('sofaUV')!=='legacy';
    // UV charts may split vertices only where cloth panels actually meet.
    // Copy every original mesh attribute exactly and keep its indexed face
    // sequence; this is a textile sampling candidate, not a shape change.
    function sofaChartUV(g,chart){
      const attrs=Object.entries(g.attributes),original=g.index.array,arrays=Object.fromEntries(attrs.map(([k])=>[k,[]])),indices=[],lookup=new Map();
      for(let i=0;i<original.length;i+=3){
        const face=[original[i],original[i+1],original[i+2]];
        for(const j of face){const [tag,u,v]=chart(i/3,face,j),key=tag+':'+j;let index=lookup.get(key);
          if(index===undefined){index=lookup.size;lookup.set(key,index);
            for(const [name,at] of attrs){if(name==='uv'){arrays.uv.push(u,v);continue;}for(let k=0;k<at.itemSize;k++)arrays[name].push(at.array[j*at.itemSize+k]);}
          }indices.push(index);
        }
      }
      for(const [name,at] of attrs)g.setAttribute(name,new T.BufferAttribute(new at.array.constructor(arrays[name]),at.itemSize,at.normalized));
      g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();
    }
    // Swept sofa upholstery: measured long and cross-section arclengths,
    // seamless integer cross-section repeat and separate real end panels.
    function sofaSweepMetricUV(g,rows,radial){
      const p=g.attributes.position,uv=g.attributes.uv,stride=radial+1,regular=(rows+1)*stride,long=[],crossArc=[],total=[],A=new T.Vector3(),B=new T.Vector3(),
        distance=(i,j)=>A.fromBufferAttribute(p,i).distanceTo(B.fromBufferAttribute(p,j));
      for(let j=0;j<=rows;j++){const a=[],b=[];for(let k=0;k<=radial;k++){const i=j*stride+k;a.push(j?long[j-1][k]+distance(i,i-stride):0);b.push(k?b[k-1]+distance(i,i-1):0);}long.push(a);crossArc.push(b);total.push(b[radial]);}
      const turns=Math.max(1,Math.round(total.slice().sort((a,b)=>a-b)[Math.floor(total.length/2)]/.18)),offset=uv.getX(0),meanLong=long.map(row=>row.slice(0,radial).reduce((a,v)=>a+v,0)/radial),
        centers=[regular,regular+1],bases=[0,rows*stride],normals=bases.map(i=>new T.Vector2(p.getX(i)-p.getX(i+radial/2),p.getZ(i)-p.getZ(i+radial/2)).normalize());
      sofaChartUV(g,(f,face,j)=>{
        if(f<rows*radial*2){const r=Math.floor(j/stride),k=j%stride;return[0,offset+meanLong[r]/.18,crossArc[r][k]/total[r]*turns];}
        const cap=f<rows*radial*2+radial?0:1,c=centers[cap],n=normals[cap];
        return[cap+1,.5+((p.getX(j)-p.getX(c))*n.x+(p.getZ(j)-p.getZ(c))*n.y)/.18,.5+(p.getY(j)-p.getY(c))/.18];
      });
    }
    // One real thread-piped seam joins the upper and lower padded panels.
    // Flatten each separate panel radially by measured meridian distance;
    // neither pole is a longitude singularity in the cloth texture.
    function sofaSeatMetricUV(g){
      const p=g.attributes.position,stride=57,equator=19,last=38,axis=[],upper=[],lower=[],A=new T.Vector3(),B=new T.Vector3(),
        distance=(i,j)=>A.fromBufferAttribute(p,i).distanceTo(B.fromBufferAttribute(p,j));
      for(let k=0;k<stride;k++){
        const m=equator*stride+k,n=new T.Vector2(p.getX(m),p.getZ(m)).normalize();axis.push(n);let a=[],b=[];
        for(let r=0;r<=equator;r++){const i=r*stride+k;a[r]=r?a[r-1]+distance(i,i-stride):0;}
        for(let r=last;r>=equator;r--){const i=r*stride+k;b[r]=r<last?b[r+1]+distance(i,i+stride):0;}
        upper.push(a);lower.push(b);
      }
      sofaChartUV(g,(f,face,j)=>{
        const above=face.every(i=>Math.floor(i/stride)<=equator),r=Math.floor(j/stride),k=j%stride,d=(above?upper:lower)[k][r]/.18,n=axis[k];
        return[above?0:1,.5+n.x*d,.5+n.y*d];
      });
    }
    // The egg seat fabric is a separate pair of sewn cloth panels:
    // map their actual meridians after the joined-seat deformation.
    // Copy every existing face position, normal and color exactly; the
    // equator UV seam is the only duplicated indexed vertex chart.
    function eggSeatClothMetricUV(g){
      const p=g.attributes.position,stride=57,equator=19,last=38,axis=[],upper=[],lower=[],A=new T.Vector3(),B=new T.Vector3(),tile=.12;
      if(!g.index||p.count!==stride*(last+1))return false;
      const distance=(i,j)=>A.fromBufferAttribute(p,i).distanceTo(B.fromBufferAttribute(p,j));
      for(let k=0;k<stride;k++){
        const i=equator*stride+k,n=new T.Vector2(p.getX(i),p.getZ(i)).normalize();axis.push(n);let a=[],b=[];
        for(let r=0;r<=equator;r++){const j=r*stride+k;a[r]=r?a[r-1]+distance(j,j-stride):0;}
        for(let r=last;r>=equator;r--){const j=r*stride+k;b[r]=r<last?b[r+1]+distance(j,j+stride):0;}
        upper.push(a);lower.push(b);
      }
      sofaChartUV(g,(f,face,j)=>{
        const above=face.every(i=>Math.floor(i/stride)<=equator),r=Math.floor(j/stride),k=j%stride,d=(above?upper:lower)[k][r]/tile,n=axis[k];
        return[above?0:1,.5+n.x*d,.5+n.y*d];
      });
      g.userData.ep01EggSeatClothMetric={tileMetres:tile,physicalGeometryChanged:false,vertexChartSplit:true,chart:'two measured cloth panels'};return true;
    }
    function paddedCushion(w,h,d,mat,x,y,z,yaw=0,lean=0,parent=root,opts={}){
      const g=new T.SphereGeometry(1,56,38),a=g.attributes.position,uv=g.attributes.uv,cols=[];
      const ex=opts.ex??.43,ey=opts.ey??.47,ez=opts.ez??.43,phase=opts.phase??0;
      for(let i=0;i<a.count;i++){
        const px=a.getX(i),py=a.getY(i),pz=a.getZ(i);let sx=spow(px,ex),sy=spow(py,ey),sz=spow(pz,ez);
        // Small fabric pressure creases near the rounded seams; broad cloth
        // crown and sag at the centre are geometry, rather than painted folds.
        const edge=Math.max(Math.abs(sx),Math.abs(sz)),side=Math.pow(Math.max(0,1-Math.abs(py)),2);
        const ripple=.0038*Math.sin(px*19+pz*13+phase)*side+.0014*Math.sin(px*41-pz*31+phase)*side;
        let crown=py>.12?-.012*Math.exp(-((sx*sx+sz*sz)*3.8)):0;
        if(opts.loose){crown=0;sz*=1-.29*Math.pow(Math.abs(px*py),1.2);}
        const pinch=opts.loose?.012*Math.sin(px*15+pz*8+phase)*Math.pow(Math.abs(px),3):0;
        // Sofa seat upholstery is a separate compressed pad above the
        // structural plinth, not another full-depth sphere interpenetrating
        // the base. The upper profile, size in X/Z, and all other furniture
        // remain identical; only the seat lower half is pulled up.
        const lower=opts.seatOnPlinth&&sy<0?.20:1;
        a.setXYZ(i,sx*w*.5+(opts.loose?pinch:0),sy*h*.5*lower+crown+ripple,sz*d*.5);
        // Repeat in metre-derived units so a 3 millimetre seam does not
        // become the width of a giant person's hand.
        uv.setXY(i,uv.getX(i)*(opts.uTiles??Math.max(2,(w+d)*2/.31)),uv.getY(i)*(opts.vTiles??Math.max(1,(h+d)/.35)));
        const v=.965+.026*Math.sin(px*7+pz*13+phase)*Math.cos(py*9-pz*5);cols.push(v,v,v);
      }
      if(opts.metricSofaNap){
        // Flatten the actual cushion's upper cloth panel radially. Every
        // meridian follows its original 3D arc length: no azimuth singular
        // stripe at the crown, no artificial stretch from sphere UVs. The
        // original equator piping and positions/indices are unchanged.
        const columns=57,lower=38,equator=19,prev=new T.Vector3(),cur=new T.Vector3();
        for(let j=0;j<columns;j++){
          const k=equator*columns+j,axis=new T.Vector2(a.getX(k),a.getZ(k)).normalize();let travel=0;
          for(let row=0;row<=lower;row++){const i=row*columns+j;cur.fromBufferAttribute(a,i);if(row)travel+=cur.distanceTo(prev);uv.setXY(i,.5+axis.x*travel/.18,.5+axis.y*travel/.18);prev.copy(cur);}
        }
      }
      if(opts.planarPillowPrint){
        // The broad front/back of a sewn printed cushion is one fabric
        // panel. Preserve every physical vertex and the existing seam.
        for(let i=0;i<a.count;i++)uv.setXY(i,.5+a.getX(i)/w,.5+a.getY(i)/h);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
      const m=new T.Mesh(g,mat);m.position.set(x,y,z);m.rotation.y=yaw;m.rotation.z=lean;m.castShadow=true;m.receiveShadow=true;m.name=opts.name||'paddedCloth';parent.add(m);return m;
    }
    // Piping is a genuine circular fabric cord sewn to the cushion profile.
    function upholsterySeam(w,d,y,m,x,z,yaw,parent,ex=.43,r=.0021){
      const pts=[];for(let k=0;k<64;k++){let a=k*PI*2/64;pts.push(new T.Vector3(spow(Math.cos(a),ex)*w*.5009,y+.0012*Math.sin(k*.81),spow(Math.sin(a),ex)*d*.5009));}
      const me=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),96,r,7,true),m);
      me.position.set(x,0,z);me.rotation.y=yaw;me.castShadow=true;parent.add(me);return me;
    }
    {
      const supports=L.OBSTACLES.filter(o=>o.id.startsWith('sofa_')),sofa=new T.Group();sofa.name='referencePart_sofa';add(sofa);
      // Independent original bouclé pile: height from irregular clusters
      // of yarn, not the diffuse photograph. One texture tile is .18m.
      const W=384,H=384;let yarn=new Float32Array(W*H),yarnTone=new Float32Array(W*H);
      const physicalPile=new URLSearchParams(globalThis.location?.search||'').get('sofaPile')==='1';
      let seed=617, r=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
      function deposit(cx,cy,rad,h,t){
        for(let y=Math.floor(cy-rad);y<=cy+rad;y++)for(let x=Math.floor(cx-rad);x<=cx+rad;x++){
          const q=((x-cx)*(x-cx)+(y-cy)*(y-cy))/(rad*rad);if(q>=1)continue;
          const i=((y%H+H)%H)*W+(x%W+W)%W,v=h*(1-q)*(1-q);
          if(v>yarn[i]){yarn[i]=v;yarnTone[i]=t;}
        }
      }
      if(!physicalPile)for(let i=0;i<3650;i++){
        const cx=r()*W,cy=r()*H,rad=1.2+r()*3.8,tilt=r()*PI*2,t=(r()-.5)*18,h=.38+r()*.60;
        for(let a=0;a<PI*2;a+=.58){
          const x=rad*Math.cos(a),y=rad*.64*Math.sin(a);
          deposit(cx+x*Math.cos(tilt)-y*Math.sin(tilt),cy+x*Math.sin(tilt)+y*Math.cos(tilt),.8+r()*.95,h,t);
        }
      }
      let dyeHeightOffset=0;
      if(physicalPile){
        // Continuous original raised-loop yarn, not a printed diffuse
        // patch or disconnected dots. Nominal .18m tile, ~1mm yarn and
        // 2.2mm high pile. Approximate as height field (not strand silhouette).
        const mean=a=>a.reduce((n,v)=>n+v,0)/a.length;
        // Exact R25 baseline field mean (seed617, 3650 original loops).
        // No need to generate and discard the old texture on the candidate.
        const oldMean=.2114085209560016;seed=617;
        function strand(x0,y0,x1,y1,r,h,t){
          const dx=x1-x0,dy=y1-y0,d=dx*dx+dy*dy;
          for(let y=Math.floor(Math.min(y0,y1)-r);y<=Math.ceil(Math.max(y0,y1)+r);y++)for(let x=Math.floor(Math.min(x0,x1)-r);x<=Math.ceil(Math.max(x0,x1)+r);x++){
            const u=Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/d)),cx=x0+u*dx,cy=y0+u*dy,q=((x-cx)**2+(y-cy)**2)/(r*r);if(q>=1)continue;
            const i=((y%H+H)%H)*W+(x%W+W)%W,v=h*Math.sqrt(1-q);if(v>yarn[i]){yarn[i]=v;yarnTone[i]=t;}
          }
        }
        for(let i=0;i<3650;i++){
          const cx=r()*W,cy=r()*H,rad=1.2+r()*3.8,tilt=r()*PI*2,t=(r()-.5)*18,h=.38+r()*.60,rr=.96+r()*.28,phase=r()*PI*2;
          const point=a=>{const f=1+.12*Math.sin(3*a+phase),x=rad*f*Math.cos(a),y=rad*.64*f*Math.sin(a);return[cx+x*Math.cos(tilt)-y*Math.sin(tilt),cy+x*Math.sin(tilt)+y*Math.cos(tilt)];};
          let prior=point(0);for(let k=1;k<=16;k++){const a=k*PI/8,p=point(a),z=h*(.83+.17*Math.sin(a+phase));strand(...prior,...p,rr,z,t);prior=p;}
        }
        // Keep the original mean dye rather than globally brightening a
        // material to fake relief. Variation follows the real yarn field.
        dyeHeightOffset=mean(yarn)-oldMean;
      }
      function pileMap(kind){const tex=canvasTex(W,H,(g,w,h)=>{
        const im=g.createImageData(w,h),a=im.data;
        const Y=(x,y)=>yarn[((y%H+H)%H)*W+(x%W+W)%W];
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=y*w+x,j=i*4,v=yarn[i],t=yarnTone[i],grain=2.5*Math.sin(x*1.71+y*1.97);
          if(kind==='color'){
            const dye=physicalPile?Math.max(0,Math.min(1,v-dyeHeightOffset)):v;
            a[j]=100+dye*39+t+grain;a[j+1]=30+dye*20+t*.58+grain*.6;a[j+2]=46+dye*25+t*.65+grain*.7;
          }else if(kind==='normal'){
            const slope=physicalPile?.0022/(2*.18/W):.85;
            const dx=(Y(x+1,y)-Y(x-1,y))*slope,dy=(Y(x,y+1)-Y(x,y-1))*slope,n=Math.hypot(dx,dy,1);
            a[j]=128-127*dx/n;a[j+1]=128-127*dy/n;a[j+2]=128+127/n;
          }else a[j]=a[j+1]=a[j+2]=236+v*18;
          a[j+3]=255;
        }g.putImageData(im,0,0);
      });tex.wrapS=tex.wrapT=T.RepeatWrapping; if(kind!=='color')tex.colorSpace=T.NoColorSpace;tex.needsUpdate=true;return tex;}
      const pileTex=pileMap('color'),pileNormal=pileMap('normal'),pileRough=pileMap('rough');
      const redFabric=new T.MeshPhysicalMaterial({name:'sofaFabricRound2',color:0xffffff,map:pileTex,normalMap:pileNormal,roughnessMap:pileRough,roughness:1,metalness:0,specularIntensity:.08,sheen:.32,sheenColor:0xaa6476,sheenRoughness:1,envMapIntensity:.10,vertexColors:true});
      redFabric.normalScale.set(physicalPile?1:.64,physicalPile?1:.64);
      if(physicalPile)redFabric.userData.boucle={nominalTileM:.18,peakHeightM:.0022,nominalYarnDiameterM:2*1.10*.18/W,method:'continuous circular yarn-loop height field; no silhouette displacement'};
      const baseFabric=redFabric.clone();baseFabric.name='sofaFabricRound2_base';baseFabric.color.setHex(0xd7c2c8);baseFabric.vertexColors=false;
      const backFabric=redFabric.clone();backFabric.name='sofaFabricRound2_back';backFabric.color.setHex(0xe9dde0);
      const piping=M(0x491c2a,.995);piping.name='sofaSewingCord';
      const centers=supports.map(o=>new T.Vector3(o.x,0,o.z)),curve=new T.CatmullRomCurve3(centers,false,'centripetal');
      const direction=i=>centers[Math.min(i+1,centers.length-1)].clone().sub(centers[Math.max(i-1,0)]).normalize();
      // Continuous foundation is thick upholstered timber/foam, not an
      // unsupported ribbon. Its .058m minimum still clears the 8mm throat.
      // Preserve the exact previously verified inward apron above the cavity.
      const N=132,R=48,pos=[],idx=[],uv=[];
      for(let j=0;j<=N;j++){
        let t=j/N,p=curve.getPoint(t),dir=curve.getTangent(t).normalize(),n=new T.Vector3(dir.z,0,-dir.x);
        const ar=t*(supports.length-1),i=Math.min(supports.length-2,Math.floor(ar)),r=supports[i].r+(supports[i+1].r-supports[i].r)*(ar-i);
        let f=Math.min(1,j/8,(N-j)/8),cap=Math.sqrt(.25+.75*f);
        if(j<8)p.addScaledVector(dir,-.31*(1-j/8));if(j>N-8)p.addScaledVector(dir,.235*(1-(N-j)/8));
        for(let k=0;k<=R;k++){
          let a=k*2*PI/R,co=spow(Math.cos(a),.49),si=spow(Math.sin(a),.43),ww=r*.898*cap,hy=.142*cap;
          const cavityApron=co<0?.156*Math.exp(-Math.pow((p.z-.35)/.24,2)-Math.pow((p.x+4.45)/.35,2)):0;
          // Lower physical apron remains exactly at the surveyed shape;
          // flatten only the upper crown into a real upholstery deck.
          // Duplicate UV seam vertices must occupy the same physical point.
          let y=.200+(si>0?hy*.76:hy)*si+.0018*Math.sin(j*.39+(k===R?0:k)*1.11),off=(ww+cavityApron)*co,p0=p.clone().addScaledVector(n,off);
          pos.push(p0.x,y,p0.z);uv.push(t*25,k/R*7);
          if(j<N&&k<R){let v=j*(R+1)+k;idx.push(v,v+R+1,v+1,v+1,v+R+1,v+R+2);}
        }
      }
      for(const j of [0,N]){let a=j*(R+1),center=pos.length/3,xx=0,yy=0,zz=0;for(let k=0;k<R;k++){xx+=pos[(a+k)*3];yy+=pos[(a+k)*3+1];zz+=pos[(a+k)*3+2];}
        pos.push(xx/R,yy/R,zz/R);uv.push(j?25:0,.5);
        for(let k=0;k<R;k++){if(j)idx.push(center,a+k,a+k+1);else idx.push(center,a+k+1,a+k);}}
      const foundationGeo=new T.BufferGeometry();foundationGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));foundationGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));foundationGeo.setIndex(idx);foundationGeo.computeVertexNormals();if(metricSofaUV)sofaSweepMetricUV(foundationGeo,N,R);
      baseFabric.side=T.DoubleSide;const foundation=new T.Mesh(foundationGeo,baseFabric);foundation.name='sofaUpholsteryBase';foundation.castShadow=true;foundation.receiveShadow=true;sofa.add(foundation);
      // A real sewn seat pad sits on the separate continuous upholstered
      // foundation. Follow the actual deformed equator, NOT an idealized
      // ellipse that repeatedly disappears through the warped cloth.
      function seatPiping(cushion){
        const a=cushion.geometry.attributes.position,n=cushion.geometry.attributes.normal,seg=56,row=19,pts=[];
        // CatmullRom bulges between the actual equator knots. The old 1.12mm
        // offset left most sections floating above the cloth with a 1.24mm
        // cord radius. Keep radius/path construction unchanged; embed the
        // cord by a modest real sewing allowance instead of a hovering wire.
        const seamSetting=new URLSearchParams(globalThis.location?.search||'').get('sofaSeam');
        const seamOffset=seamSetting==='0'||seamSetting==='legacy'?.00112:.00038;
        for(let j=0;j<seg;j++){const ix=row*(seg+1)+j,p=new T.Vector3().fromBufferAttribute(a,ix),normal=new T.Vector3().fromBufferAttribute(n,ix).normalize();pts.push(p.addScaledVector(normal,seamOffset));}
        const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),112,.00124,7,true),piping);
        m.name='sofaSeatStitchedPerimeter';m.position.copy(cushion.position);m.quaternion.copy(cushion.quaternion);m.castShadow=m.receiveShadow=true;sofa.add(m);
      }
      // End caps of the curved load-bearing plinth are deliberately narrow.
      // The real padded ends project past them, so a concealed, upholstered
      // timber seat wing must carry each overhang. Derive the wing's plan
      // directly from the actual seat equator, inset 10%; it cannot enlarge
      // the sofa's surveyed X/Z silhouette or intersect the floor mechanism.
      function endSeatLoadWing(cushion){
        const p=cushion.geometry.attributes.position,seg=56,row=19,shape=new T.Shape(),scale=.90;
        for(let j=0;j<seg;j++){const ix=row*(seg+1)+j,x=p.getX(ix)*scale,z=-p.getZ(ix)*scale;if(j===0)shape.moveTo(x,z);else shape.lineTo(x,z);}shape.closePath();
        const h=.056,g=new T.ExtrudeGeometry(shape,{depth:h-.002,bevelEnabled:true,bevelThickness:.001,bevelSize:.001,bevelSegments:2,steps:1,curveSegments:1});
        g.rotateX(-PI/2);g.translate(0,-h/2,0);
        const v=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
        for(let i=0;i<u.count;i++)u.setXY(i,v.getX(i)/.18,(Math.abs(n.getY(i))>.7?v.getZ(i):v.getY(i))/.18);u.needsUpdate=true;
        const m=new T.Mesh(g,baseFabric);m.name='sofaSeatLoadEndBridge';m.position.copy(cushion.position);m.position.y=.248;m.quaternion.copy(cushion.quaternion);m.castShadow=m.receiveShadow=true;sofa.add(m);
      }
      for(let i=0;i<supports.length;i++){
        const o=supports[i],dir=direction(i),yaw=Math.atan2(dir.x,dir.z),dp=i?centers[i].distanceTo(centers[i-1]):.62,dn=i<supports.length-1?centers[i].distanceTo(centers[i+1]):.61;
        const len=Math.min(1.02,(dp+dn)*.517+.055+(i===0?.09:0)),w=o.r*(i===0?1.91:1.89),h=i===0?.446:.411,y=.295+(i%3)*.003;
        const cushion=paddedCushion(w,h,len,redFabric,o.x,y,o.z,yaw,0,sofa,{name:'sofaUpholsterySeat',phase:i*1.8,ex:.36,ey:.49,ez:.39,seatOnPlinth:true,metricSofaNap:physicalPile,uTiles:(w+len)*2/.18,vTiles:(h+len)/.18});
        seatPiping(cushion);if(i===0||i===supports.length-1)endSeatLoadWing(cushion);
        if(metricSofaUV)sofaSeatMetricUV(cushion.geometry);
      }
      // The reference shows an upholstered continuous, curved backrest,
      // stitched into three long panels, rather than seven hard rolls.
      // Each section's outer wall is a tailored swept profile with a pressure
      // crown, and its width/height stay independent of the underframe cavity.
      function backPanel(t0,t1,id){
        const longitudinal=60,radial=48,positions=[],tex=[],indices=[],cols=[];
        for(let i=0;i<=longitudinal;i++){
          const u=i/longitudinal,t=t0+(t1-t0)*u,p=curve.getPoint(t),d=curve.getTangent(t).normalize(),n=new T.Vector3(d.z,0,-d.x);
          const ar=t*(supports.length-1),j=Math.min(supports.length-2,Math.floor(ar)),r=supports[j].r+(supports[j+1].r-supports[j].r)*(ar-j);
          const end=Math.pow(Math.min(1,u*9,(1-u)*9),.5),cap=.72+.28*end;
          for(let k=0;k<=radial;k++){
            const a=k*PI*2/radial,c=spow(Math.cos(a),.54),v=spow(Math.sin(a),.61);
            const y=.556+.211*v*cap+.009*Math.sin(t*16),off=r*.54+c*.156*cap+.047*v,
              q=p.clone().addScaledVector(n,off),tone=.96+.025*Math.cos(u*16+a*3);
            positions.push(q.x,y,q.z);tex.push(t*25,k/radial*5);cols.push(tone,tone,tone);
            if(i<longitudinal&&k<radial){const ix=i*(radial+1)+k;indices.push(ix,ix+radial+1,ix+1,ix+1,ix+radial+1,ix+radial+2);}
          }
        }
        for(const i of [0,longitudinal]){
          const ix=i*(radial+1),c=positions.length/3;let x=0,y=0,z=0;for(let k=0;k<radial;k++){x+=positions[(ix+k)*3];y+=positions[(ix+k)*3+1];z+=positions[(ix+k)*3+2];}
          positions.push(x/radial,y/radial,z/radial);tex.push(0,0);cols.push(1,1,1);
          for(let k=0;k<radial;k++){if(i)indices.push(c,ix+k,ix+k+1);else indices.push(c,ix+k+1,ix+k);}
        }
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(indices);geo.computeVertexNormals();if(metricSofaUV)sofaSweepMetricUV(geo,longitudinal,radial);
        backFabric.side=T.DoubleSide;const m=new T.Mesh(geo,backFabric);m.name='sofaTailoredBackPanel'+id;m.castShadow=m.receiveShadow=true;sofa.add(m);
      }
      backPanel(0,.333,1);backPanel(.333,.666,2);backPanel(.666,1,3);
      // Original botanical-print cotton cushions are soft, compressed and
      // resting on the seats. Deliberately no deformed scanned throw/model.
      const floralPrint=new URLSearchParams(globalThis.location?.search||'').get('sofaPillows')==='1';
      const pillowMap=canvasTex(512,512,(g,w,h)=>{
        if(floralPrint){
          // Original warm block-print botanical design. It is not a crop
          // or sampled pixels from the user's reference artwork. Large
          // flowers and leaves are authored in the actual pillow panel UV.
          let seed=3187,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
          g.fillStyle='#ead6b6';g.fillRect(0,0,w,h);
          for(let k=0;k<16000;k++){g.fillStyle=k%2?'rgba(87,57,37,.025)':'rgba(255,244,213,.12)';g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2);}
          function leaf(x,y,L,a,col){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=col;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-.31*L,-.29*L,-.21*L,-.69*L,0,-L);g.bezierCurveTo(.28*L,-.57*L,.30*L,-.23*L,0,0);g.fill();g.strokeStyle='rgba(107,91,63,.60)';g.lineWidth=1.4;g.beginPath();g.moveTo(0,-3);g.quadraticCurveTo(4,-.5*L,0,-.93*L);g.stroke();g.restore();}
          function flower(x,y,R,a,col,inside){g.save();g.translate(x,y);g.rotate(a);for(let j=0;j<6;j++){g.rotate(PI/3);g.fillStyle=col[j%col.length];g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-R*.65,-R*.23,-R*.64,-R*.78,-R*.16,-R*.89);g.bezierCurveTo(R*.15,-R*1.12,R*.57,-R*.80,R*.42,-R*.42);g.quadraticCurveTo(R*.18,-R*.16,0,0);g.fill();g.strokeStyle='rgba(115,55,37,.25)';g.lineWidth=1.3;g.beginPath();g.moveTo(0,-R*.08);g.quadraticCurveTo(-R*.10,-R*.50,-R*.13,-R*.78);g.stroke();}g.fillStyle=inside;g.beginPath();g.arc(0,0,R*.24,0,2*PI);g.fill();for(let k=0;k<11;k++){let a=k*PI*2/11;g.fillStyle='#9d6a36';g.beginPath();g.arc(Math.cos(a)*R*.15,Math.sin(a)*R*.15,R*.035,0,2*PI);g.fill();}g.restore();}
          const stems=[[47,475,105,195],[191,532,252,272],[339,438,401,130],[502,268,458,42],[24,160,67,-8],[270,172,286,25]];
          for(let [x,y,tx,ty] of stems){g.strokeStyle='#9c7b55';g.lineWidth=3.2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-45,(y+ty)/2,tx,ty);g.stroke();for(let k=1;k<=5;k++){let t=k/6,X=x+(tx-x)*t-42*Math.sin(PI*t),Y=y+(ty-y)*t;leaf(X,Y,42+14*rnd(),(k%2?1:-1)*(.78+.25*rnd()),['#a59969','#827d53','#c1a973'][k%3]);}}
          const flowers=[[84,381,49,-.2,0],[175,198,63,.4,1],[298,340,54,-.6,2],[409,169,65,.3,0],[479,451,47,-.4,1],[44,56,57,.8,2],[292,57,44,-.5,0]];
          for(let [x,y,r,a,k] of flowers)flower(x,y,r,a,[['#bb6741','#cc8550','#a84d33'],['#b9865c','#d2a67e','#ad7655'],['#c87652','#b95e42','#d7a06a']][k],['#d1a56a','#ae7445','#d6b47b'][k]);
          return;
        }

        let seed=1403,rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
        g.fillStyle='#d7c4a5';g.fillRect(0,0,w,h);
        for(let k=0;k<28;k++){const x=rnd()*w,y=rnd()*h,L=38+rnd()*67,a=rnd()*PI*2;g.save();g.translate(x,y);g.rotate(a);g.strokeStyle='#796d4c';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-13,L*.3,5,L);g.stroke();
          for(let j=0;j<5;j++){g.fillStyle=['#958c67','#a4885f','#777e5e'][j%3];g.beginPath();g.ellipse((j%2?1:-1)*9,L*(j+1)/7,6,16,(j%2?-.70:.70),0,2*PI);g.fill()}
          if(k%4===0){g.translate(5,L);for(let j=0;j<5;j++){g.rotate(PI*2/5);g.fillStyle=['#9a654e','#b17d55','#c5a37a'][k%3];g.beginPath();g.ellipse(0,-10,8,14,0,0,2*PI);g.fill();}g.fillStyle='#7d684d';g.beginPath();g.arc(0,0,5,0,2*PI);g.fill();}
          g.restore();}
      });
      const pillowMat=new T.MeshPhysicalMaterial({name:'sofaLoosePillowFabricRound2',color:0xffffff,map:pillowMap,normalMap:TX.v6linenNormal,roughnessMap:TX.v6linenRough,roughness:1,specularIntensity:.18,sheen:.24,sheenColor:0xc3a990,envMapIntensity:.17,vertexColors:true});
      const accent=pillowMat.clone();accent.color.setHex(0xe6d4b5);pillowMat.normalScale.set(.49,.49);accent.normalScale.set(.49,.49);
      // Native-surveyed loose cushions (default): actual closed pillow mesh
      // was embedded 78–81mm through the seat and 43–73mm into the back.
      // Keep both original printed fabric meshes, with a rearward lean and
      // distinct support against the real seat and upholstered back.
      const pillowFit=new URLSearchParams(globalThis.location?.search||'').getAll('sofaPillowFit');
      const fittedPillows=pillowFit.length===0||pillowFit.length===1&&pillowFit[0]==='seated';
      for(const [i,m,off] of [[3,pillowMat,-.02],[4,accent,.03]]){
        let o=supports[i],dir=direction(i),n=new T.Vector3(dir.z,0,-dir.x),yaw=Math.atan2(dir.x,dir.z)+PI/2;
        const pillow=paddedCushion(.37,.345,.16,m,o.x+n.x*.112+dir.x*off,.592,o.z+n.z*.112+dir.z*off,yaw,i===3?.115:-.13,sofa,{name:'sofaUpholsteryLoosePillow',phase:i,ex:.60,ey:.62,ez:.72,loose:true,planarPillowPrint:floralPrint,uTiles:1,vTiles:1});pillow.rotation.x=-.10;
        if(fittedPillows){
          const fit=i===3?[.04457205,.08748340]:[.01956814,.07472608];
          pillow.position.addScaledVector(n,-fit[0]);pillow.position.y+=fit[1];pillow.rotation.x=-.30;
        }
      }
      // Original gray-blue coarsely woven throw. It is a single true
      // connected surface. Its arc crosses the near-end seat far from
      // the first-chip throat; actual rays attach to the world3 furniture.
      // No AI scan fragment or hanging object unsupported in space.
      {
        const wovenC=canvasTex(384,384,(g,w,h)=>{const im=g.createImageData(w,h),a=im.data;
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=(y*w+x)*4,u=x/w*84,v=y/h*84,i=Math.floor(u),k=Math.floor(v),
            warp=Math.pow(.5+.5*Math.sin(u*PI*2),.58),weft=Math.pow(.5+.5*Math.sin(v*PI*2),.58),twill=(i+k)%4<2?warp:weft,
            marle=15*Math.sin(i*4.29+k*9.81)+7*Math.sin(i*1.39-k*2.41),thread=22*(twill-.5),cloud=9*Math.sin(x*.036+y*.023)*Math.sin(y*.031);
            a[j]=109+marle+thread+cloud;a[j+1]=133+marle*.9+thread+cloud;a[j+2]=152+marle*.78+thread*.87+cloud;a[j+3]=255;}
          g.putImageData(im,0,0);
        });
        const wovenN=canvasTex(384,384,(g,w,h)=>{const im=g.createImageData(w,h),a=im.data,
          height=(x,y)=>{let u=x/w*84,v=y/h*84,i=Math.floor(u),k=Math.floor(v),warp=Math.pow(.5+.5*Math.sin(u*PI*2),.58),weft=Math.pow(.5+.5*Math.sin(v*PI*2),.58);return ((i+k)%4<2?warp:weft)*.8+.10*Math.sin(x*.91+y*1.32);};
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=(y*w+x)*4,dx=(height(x+1,y)-height(x-1,y))*.8,dy=(height(x,y+1)-height(x,y-1))*.8,n=Math.hypot(dx,dy,1);
            a[j]=128-127*dx/n;a[j+1]=128-127*dy/n;a[j+2]=128+127/n;a[j+3]=255;}
          g.putImageData(im,0,0);
        });wovenN.colorSpace=T.NoColorSpace;
        for(const t of [wovenC,wovenN]){t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;}
        const wool=new T.MeshPhysicalMaterial({name:'blueGrayWovenThrowCloth',color:0xffffff,map:wovenC,normalMap:wovenN,roughnessMap:TX.v6linenRough,roughness:1,specularIntensity:.10,sheen:.35,sheenColor:0x9eabb3,sheenRoughness:1,envMapIntensity:.12,side:T.DoubleSide});
        wool.normalScale.set(.48,.48);
        const clothEdge=M(0x677985,.98),U=32,topRows=52,tailRows=28,V=topRows+tailRows,P=[],UV=[],tri=[],edge=[[],[]],hem=[];
        sofa.updateMatrixWorld(true);
        // Pay out the existing drape from its rear edge, rather than
        // stretching the 0.36–0.39m old hanging tail. Fitted to native
        // column arclengths and actual rug support; original source can
        // be inspected with throwContact=legacy (or throwContact=0).
        const throwSetting=new URLSearchParams(globalThis.location?.search||'').get('throwContact');
        const throwContact=throwSetting!=='0'&&throwSetting!=='legacy';
        const clothPayOut=[0.05953, 0.06206, 0.06335, 0.0558, 0.05145, 0.05434, 0.05519, 0.05361, 0.05968, 0.05992, 0.06223, 0.06464, 0.06364, 0.05544, 0.056, 0.05702, 0.05963, 0.05599, 0.05765, 0.0629, 0.06347, 0.06389, 0.06023, 0.06389, 0.05559, 0.0587, 0.05706, 0.05681, 0.06008, 0.06248, 0.06157, 0.06091, 0.05767];
        const hemFloors=['floorSupport','floor12cmBoards','rug','greenMat'].map(n=>root.getObjectByName(n)).filter(Boolean);hemFloors.forEach(o=>o.updateWorldMatrix(true,false));
        const hemRay=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,3);
        const furniture=sofa.children.filter(o=>/^sofa(Upholstery(?:Seat|Base)|TailoredBackPanel|SeatLoadEndBridge)/.test(o.name));
        const down=new T.Vector3(0,-1,0),ray=new T.Raycaster(),audit={topRays:0,topHits:0,sideRays:0,sideHits:0,minY:1,minDistToChip:99};
        function topHit(x,z){ray.set(new T.Vector3(x,1.5,z),down);ray.far=1.5;audit.topRays++;const hit=ray.intersectObjects(furniture,false)[0];if(hit)audit.topHits++;return hit;}
        function outerHit(p,n,y){ray.set(new T.Vector3(p.x-n.x*1.1,y,p.z-n.z*1.1),n);ray.far=1.65;audit.sideRays++;const hit=ray.intersectObjects(furniture,false)[0];if(hit)audit.sideHits++;return hit?hit.point.clone().sub(p).dot(n):null;}
        for(let i=0;i<=U;i++){
          // Across fabric width ~.50m (measured along the couch arc).
          const u=i/U,t=.075+(u-.5)*.102,p=curve.getPoint(t),d=curve.getTangent(t).normalize(),n=new T.Vector3(d.z,0,-d.x);
          const fold=(.006*Math.sin(u*PI*13+.2)+.004*Math.sin(u*PI*21+1.1)),front=outerHit(p,n,.423)??-.49;
          let start=.39;
          for(let j=0;j<12;j++){const q=p.clone().addScaledVector(n,start);if(topHit(q.x,q.z))break;start-=.012;}
          const hemProbe=p.clone().addScaledVector(n,front-.035);hemRay.ray.origin.set(hemProbe.x,1.5,hemProbe.z);
          const hemSupport=throwContact?hemRay.intersectObjects(hemFloors,false)[0]:null;
          if(hemSupport)start-=clothPayOut[i];
          let lastOff=front-.010-Math.abs(fold),lastY=.423;
          for(let j=0;j<=V;j++){
            let off,y;
            if(j<=topRows){
              const v=j/topRows;off=start+(lastOff-start)*v;
              const q=p.clone().addScaledVector(n,off),hit=topHit(q.x,q.z);
              const extra=.006+Math.abs(fold)*(.32+.68*Math.sin(PI*v));
              y=hit?hit.point.y+extra:lastY;
              if(j===topRows){y=Math.max(.423+extra,y);lastY=y;lastOff=off;}
              else lastY=y;
            }else{
              const v=(j-topRows)/tailRows;
              y=lastY+((hemSupport?hemSupport.point.y+.002:.067)-lastY)*v+.003*Math.sin(u*PI*7)*v*(hemSupport?1-v:1);
              // A hanging textile cannot follow the underside inward.
              // Keep each leg at or outward of the actual seat profile.
              const side=outerHit(p,n,y);
              if(side!==null)lastOff=Math.min(lastOff,side-.010-Math.abs(fold)*.55);
              off=lastOff-.015*Math.sin(PI*v)*(.50+.50*Math.cos(u*PI*8))-.007*v;
            }
            const q=p.clone().addScaledVector(n,off);
            P.push(q.x,y,q.z);UV.push(u*.50/.18,j<=topRows?j/topRows*1.05/.18:(1.05+(j-topRows)/tailRows*.40)/.18);
            if(i===0)edge[0].push(new T.Vector3(q.x,y,q.z));if(i===U)edge[1].push(new T.Vector3(q.x,y,q.z));if(j===V)hem.push(new T.Vector3(q.x,y,q.z));
            audit.minY=Math.min(audit.minY,y);audit.minDistToChip=Math.min(audit.minDistToChip,Math.hypot(q.x-L.CHIPS[0].x,q.z-L.CHIPS[0].z));
            if(i<U&&j<V){const k=i*(V+1)+j;tri.push(k,k+1,k+V+1,k+1,k+V+2,k+V+1);}
          }
        }
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(UV,2));geo.setIndex(tri);geo.computeVertexNormals();
        const blanket=new T.Mesh(geo,wool);blanket.name='sofaBlueGrayDrapedWovenThrow';blanket.castShadow=blanket.receiveShadow=true;blanket.userData.physicalDrape=throwContact?{...audit,rugContact:true}:audit;sofa.add(blanket);
        for(const pts of [...edge,hem]){const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,false),Math.max(32,pts.length*2),.0019,6,false),clothEdge);m.name='sofaWovenThrowBoundHem';m.castShadow=true;sofa.add(m);}
      }
      // Original surveyed supports and exact underframe/cavity clearances.
      // The curved end deck rises above the ordinary lower frame. Fit the
      // five unsupported bearing tops to the true underside, not a flat
      // overlong pillar. The original footprint, rug contact and chip gap
      // remain unchanged. Timber enters the concealed upholstery backing
      // by 1.5mm only to avoid a raster seam at the real bearing joint.
      foundation.updateWorldMatrix(true,false);
      const bearingRay=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),0,.4),bearingFit=new Set(['sofa_1','sofa_3','sofa_4','sofa_6','sofa_7']);
      for(const o of supports){
        const foot=cyl(.031,.034,.052,M(0x453327,.88),o.x,.032,o.z,24);foot.name='sofaLoadFoot';
        if(bearingFit.has(o.id)){
          const p=foot.geometry.attributes.position;
          for(let k=0;k<p.count;k++)if(p.getY(k)>0){
            bearingRay.ray.origin.set(o.x+p.getX(k),.020,o.z+p.getZ(k));
            const h=bearingRay.intersectObject(foundation,false)[0];
            if(!h)throw new Error('Missing surveyed sofa bearing surface: '+o.id);
            p.setY(k,h.point.y-foot.position.y+.0015);
          }
          p.needsUpdate=true;foot.geometry.computeVertexNormals();foot.geometry.computeBoundingBox();foot.geometry.computeBoundingSphere();
        }
        cyl(.033,.033,.006,M(0x383431,.91),o.x,.009,o.z,24).name='sofaLoadFootPad';
      }
      for(const o of supports.filter(o=>!['sofa_3','sofa_4'].includes(o.id)))box(o.r*.84,.019,o.r*.56,M(0x2e2722,.94),o.x,.055,o.z).name='sofaLowerBacking';
    }

    /* ================= 茶几区 ================= */
    {
      const ot = ob('orange_table');
      const tablesCandidate=new URLSearchParams(globalThis.location?.search||'').get('tables')!=='0';
      function tableFinishMaps(kind){
        const N=384,field=new Float32Array(N*N),color=new Float32Array(N*N),rough=new Float32Array(N*N),red=kind==='red',metal=kind==='rim';
        const decorrelated=new URLSearchParams(globalThis.location?.search||'').get('tableNoise')!=='legacy';
        const hash=(x,y,s)=>{let h=Math.imul(x|0,0x45d9f3b)^Math.imul(y|0,0x27d4eb2d)^Math.imul(s|0,0x165667b1);
          if(decorrelated){h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);}
          return((h^(h>>>16))>>>0)/4294967295;};
        const noise=(u,v,nx,ny,seed)=>{let x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const at=(i,j)=>hash((i%nx+nx)%nx,(j%ny+ny)%ny,seed);return(at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;};
        for(let y=0;y<N;y++)for(let x=0;x<N;x++){let u=x/N,v=y/N,k=y*N+x,cloud=noise(u,v,7,9,9),fine=noise(u,v,104,96,19),pin=noise(u,v,161,142,31),polish=noise(u,v,28,12,37),wipe=noise(u,v,11,58,61);
          color[k]=5*(cloud-.5)+2.7*(fine-.5)+1.8*(pin-.5);
          field[k]=metal?.000025*(noise(u,v,154,5,89)-.5)+.000013*(pin-.5):.000052*(fine-.5)+.000021*(pin-.5)+.000011*(wipe-.5);
          rough[k]=(red?116:metal?112:132)+28*(cloud-.5)+19*(polish-.5)+11*(fine-.5);}
        if(decorrelated){
          // The original XOR-only lattice had near-neighbour horizontal
          // correlation .89–.99, creating visible bands in the actual
          // lacquer colour/roughness. Match its measured unquantized mean and
          // RMS amplitudes, rather than brighten or matte the finish.
          // Rebalance actual central-difference slope RMS, preserving the
          // original micro-normal energy as we remove the accidental bands.
          const moment=a=>{let m=0,s=0;for(const x of a)m+=x;m/=a.length;for(const x of a)s+=(x-m)*(x-m);return[m,Math.sqrt(s/a.length)];};
          const match=(a,mean,rms)=>{const [m,s]=moment(a);for(let i=0;i<a.length;i++)a[i]=mean+(a[i]-m)*rms/s;};
          match(color,.4692525628452249,1.6820656600217778);
          match(rough,(red?116:metal?112:132)+1.8028690782893,10.111765640211592);
          const at=(x,y)=>field[((y+N)%N)*N+(x+N)%N];let energy=0;
          for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=(at(x+1,y)-at(x-1,y))/(.12/N*2),dy=(at(x,y+1)-at(x,y-1))/(.12/N*2);energy+=dx*dx+dy*dy;}
          const [mean]=moment(field),targetMean=metal?5.338463354613394e-7:8.738032851210804e-9,
            targetSlope=metal?.006408935295427708:.018139049348091046,factor=targetSlope/Math.sqrt(energy/field.length);
          for(let i=0;i<field.length;i++)field[i]=targetMean+(field[i]-mean)*factor;
        }
        function mk(mode){const t=canvasTex(N,N,(g,w,h)=>{let im=g.createImageData(w,h),a=im.data,at=(x,y)=>field[((y+N)%N)*N+(x+N)%N];for(let y=0;y<N;y++)for(let x=0;x<N;x++){let k=y*N+x,i=k*4,d=color[k];
          if(mode==='color'){let c=red?[170,62,30]:metal?[61,57,53]:[41,38,36];a[i]=c[0]+d;a[i+1]=c[1]+d*(red?.69:.96);a[i+2]=c[2]+d*(red?.42:.91);}
          else if(mode==='normal'){let dx=(at(x+1,y)-at(x-1,y))/(.12/N*2),dy=(at(x,y+1)-at(x,y-1))/(.12/N*2),q=1/Math.hypot(dx,dy,1);a[i]=128-127*dx*q;a[i+1]=128-127*dy*q;a[i+2]=128+127*q;}
          else a[i]=a[i+1]=a[i+2]=rough[k];a[i+3]=255;}g.putImageData(im,0,0);},[mode==='normal'?2:1,mode==='normal'?2:1]);if(mode!=='color')t.colorSpace=T.NoColorSpace;t.needsUpdate=true;return t;}
        return{map:mk('color'),normalMap:mk('normal'),roughnessMap:mk('rough')};
      }
      // Metric UV charts for turned parts. A continuous vertex shared
      // between the top and a bevel cannot carry both planar and cylindrical
      // coordinates: interpolation across those incompatible charts used
      // to stretch/collapse the lacquer normal map around the rim.
      function tableFinishUV(o,flat=false){
        const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,maxR=Array.from({length:P.count},(_,i)=>Math.hypot(P.getX(i),P.getZ(i))).reduce((a,b)=>Math.max(a,b),0);
        const turns=Math.max(1,Math.round(2*PI*maxR/.24));
        if(g.type==='LatheGeometry'&&g.index&&new URLSearchParams(globalThis.location?.search||'').get('tableUV')!=='legacy'){
          const profile=g.parameters.points,len=profile.length,arc=[0];
          for(let j=1;j<len;j++)arc.push(arc[j-1]+Math.hypot(profile[j].x-profile[j-1].x,profile[j].y-profile[j-1].y));
          // Duplicate only chart boundary vertices; the original triangle
          // positions, smooth normals, winding and draw count stay intact.
          const original=g.index.array,positions=[],normals=[],uvs=[],indices=[],lookup=new Map(),
            a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),cross=new T.Vector3();
          for(let i=0;i<original.length;i+=3){
            a.fromBufferAttribute(P,original[i]);b.fromBufferAttribute(P,original[i+1]);c.fromBufferAttribute(P,original[i+2]);
            cross.subVectors(b,a).cross(c.sub(a));
            const planar=cross.lengthSq()<1e-20||Math.abs(cross.y)/Math.sqrt(cross.lengthSq())>.70710678;
            for(let k=0;k<3;k++){const j=original[i+k],key=2*j+Number(planar);let index=lookup.get(key);
              if(index===undefined){
                index=positions.length/3;lookup.set(key,index);
                positions.push(P.getX(j),P.getY(j),P.getZ(j));normals.push(N.getX(j),N.getY(j),N.getZ(j));
                if(planar)uvs.push(P.getX(j)/.24+.43,P.getZ(j)/.24+.31);
                else uvs.push(U.getX(j)*turns+.13,arc[j%len]/.24+.23);
              }
              indices.push(index);
            }
          }
          g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
          g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();
          return o;
        }
        // CylinderGeometry already separates cap and wall vertices.
        for(let i=0;i<U.count;i++){if(flat||Math.abs(N.getY(i))>.86)U.setXY(i,P.getX(i)/.24+.43,P.getZ(i)/.24+.31);else U.setXY(i,U.getX(i)*turns+.13,P.getY(i)/.24+.23);}U.needsUpdate=true;return o;
      }
      if(tablesCandidate){
      // Reference low orange lacquer table: uninterrupted round top and
      // load-bearing cylindrical pedestal. No jagged AI-generated top.
      const orangeTable=new T.Group();orangeTable.name='orangeTableStructure';add(orangeTable);
      // Real satin lacquer/enamel: low-frequency spray/hand polishing
      // variation, 20–55um orange-peel microrelief and independent
      // roughness, not smooth plastic or a bright printed highlight.
      const orangeLacquer=new T.MeshPhysicalMaterial({name:'ochreTableLacquer',color:0xffffff,...tableFinishMaps('red'),roughness:1,metalness:0,specularIntensity:.70,clearcoat:.24,clearcoatRoughness:.36,envMapIntensity:.48});orangeLacquer.normalScale.set(.53,.53);
      // Painted wood pedestal and separately fitted circular top: the load
      // runs through the actual flared foot and tabletop mounting flange.
      cyl(.214,.22,.009,M(0x3c3129,.92),ot.x,.0105,ot.z,64,orangeTable).name='orangeTableFeltFoot';
      tableFinishUV(lathe([[0,0],[.208,0],[.229,.014],[.227,.036],[.209,.15],[.197,.30],[.205,.407],[.22,.422],[0,.422]],orangeLacquer,ot.x,.0149,ot.z,80,orangeTable)).name='orangeTablePaintedPedestal';
      cyl(.182,.192,.012,M(0x98523b,.76),ot.x,.429,ot.z,64,orangeTable).name='orangeTableMountingPlate';
      for(let i=0;i<6;i++){let a=i*PI/3;cyl(.006,.006,.003,M(0x6f6050,.51,.64),ot.x+.129*Math.cos(a),.422,ot.z+.129*Math.sin(a),12,orangeTable);}
      tableFinishUV(lathe([[0,0],[.443,0],[.481,.006],[.494,.016],[.496,.028],[.49,.042],[.476,.049],[0,.049]],orangeLacquer,ot.x,.432,ot.z,96,orangeTable),true).name='orangeTablePaintedSolidTop';
      // Table-top paper coaster and a single resting drinking glass; keep
      // the original small skill target in stage-view entirely separate.
      const clearDrink=new T.MeshPhysicalMaterial({color:0xd5e7e2,roughness:.06,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide});
      cyl(.054,.054,.003,M(0x795e49,.94),ot.x-.16,.4825,ot.z+.11,40,orangeTable).name='orangeTablePaperCoaster';
      lathe([[0,0],[.027,0],[.032,.012],[.036,.098],[.034,.099],[.030,.011],[0,.011]],clearDrink,ot.x-.16,.484,ot.z+.11,48,orangeTable).name='orangeTableDrinkGlass';

      }else{
      // Reference low orange lacquer table: uninterrupted round top and
      // load-bearing cylindrical pedestal. No jagged AI-generated top.
      const orangeTable=new T.Group();orangeTable.name='orangeTableStructure';add(orangeTable);
      const lacquerMap=canvasTex(256,256,(g,w,h)=>{let im=g.createImageData(w,h),a=im.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(y*w+x)*4,v=Math.sin(x*.131+y*.043)*Math.sin(y*.079+x*.026)*3.2+Math.sin(x*.77+y*1.2)*.65;a[i]=171+v;a[i+1]=68+v*.65;a[i+2]=33+v*.38;a[i+3]=255;}g.putImageData(im,0,0);});
      const orangeLacquer=new T.MeshPhysicalMaterial({name:'ochreTableLacquer',color:0xffffff,map:lacquerMap,roughness:.69,metalness:.015,specularIntensity:.26,clearcoat:.09,clearcoatRoughness:.57,envMapIntensity:.24});
      // Painted wood pedestal and separately fitted circular top: the load
      // runs through the actual flared foot and tabletop mounting flange.
      cyl(.214,.22,.009,M(0x3c3129,.92),ot.x,.0105,ot.z,64,orangeTable).name='orangeTableFeltFoot';
      lathe([[0,0],[.208,0],[.229,.014],[.227,.036],[.209,.15],[.197,.30],[.205,.407],[.22,.422],[0,.422]],orangeLacquer,ot.x,.0149,ot.z,80,orangeTable).name='orangeTablePaintedPedestal';
      cyl(.182,.192,.012,M(0x98523b,.76),ot.x,.429,ot.z,64,orangeTable).name='orangeTableMountingPlate';
      for(let i=0;i<6;i++){let a=i*PI/3;cyl(.006,.006,.003,M(0x6f6050,.51,.64),ot.x+.129*Math.cos(a),.422,ot.z+.129*Math.sin(a),12,orangeTable);}
      lathe([[0,0],[.443,0],[.481,.006],[.494,.016],[.496,.028],[.49,.042],[.476,.049],[0,.049]],orangeLacquer,ot.x,.432,ot.z,96,orangeTable).name='orangeTablePaintedSolidTop';
      // Table-top paper coaster and a single resting drinking glass; keep
      // the original small skill target in stage-view entirely separate.
      const clearDrink=new T.MeshPhysicalMaterial({color:0xd5e7e2,roughness:.06,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide});
      // Same actual support stack as the verified optional table finish.
      // Top is .481m; 3mm coaster and glass must actually bear on it.
      cyl(.054,.054,.003,M(0x795e49,.94),ot.x-.16,.4825,ot.z+.11,40,orangeTable).name='orangeTablePaperCoaster';
      lathe([[0,0],[.027,0],[.032,.012],[.036,.098],[.034,.099],[.030,.011],[0,.011]],clearDrink,ot.x-.16,.484,ot.z+.11,48,orangeTable).name='orangeTableDrinkGlass';

      }

      // 玻璃圆茶几
      const gt = ob('glass_table');
      const glassTop=new T.MeshPhysicalMaterial({name:'thickTemperedGlassTop',color:0xe0eae3,roughness:.065,metalness:0,transparent:true,opacity:.115,side:T.DoubleSide,depthWrite:false,clearcoat:.35,clearcoatRoughness:.08,envMapIntensity:1.13});
      // Brushed metal anisotropic surface from actual sub-millimetre
      // parallel scratches; separate join seam and rubber bearing gasket.
      const bronzeBrush=canvasTex(512,128,(g,w,h)=>{let seed=10234,rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);g.fillStyle='#b2a38a';g.fillRect(0,0,w,h);
        for(let x=0;x<w;x++){let c=140+rnd()*52;g.strokeStyle='rgb('+Math.round(c+16)+','+Math.round(c+7)+','+Math.round(c-13)+')';g.globalAlpha=.34;g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}g.globalAlpha=1;});
      const brushHeight=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let x=0;x<w;x++){let n=.6*Math.sin(x*3.7)+.3*Math.sin(x*11.2);let c=Math.round(128+n*18);g.fillStyle='rgb('+c+','+c+','+c+')';g.fillRect(x,0,1,h);}});brushHeight.colorSpace=T.NoColorSpace;
      const gtBase=new T.MeshPhysicalMaterial({name:'glassPedestalBronze',map:bronzeBrush,bumpMap:brushHeight,bumpScale:.0006,color:0xc7bdaa,roughness:.42,metalness:.87,specularIntensity:1,envMapIntensity:.73});
      const gtDark=M(0x4b4438,.57,.63);
      cyl(.229,.229,.426,gtBase,gt.x,.219,gt.z,72).name='glassTableBrushedPedestal';
      cyl(.235,.235,.012,gtDark,gt.x,.012,gt.z,72);
      torus(.228,.0027,gtDark,gt.x,.424,gt.z,PI/2,0,0);
      cyl(.238,.225,.017,gtBase,gt.x,.4425,gt.z,72).name='glassPedestalUpperCollar';
      cyl(.225,.225,.003,M(0x3b3831,.94),gt.x,.452,gt.z,72).name='glassTableRubberBearing';
      // A thick 12 mm perimeter you can see from the players' floor view.
      cyl(gt.r-.008,gt.r-.008,.012,glassTop,gt.x,.46,gt.z,96).name='glassTableRoundGlass';
      const bevelGlass=new T.MeshPhysicalMaterial({color:0xb9d1c4,roughness:.075,transparent:true,opacity:.37,depthWrite:false,envMapIntensity:1.1});
      torus(gt.r-.008,.0044,bevelGlass,gt.x,.46,gt.z,PI/2,0,0);
      // 桌上的干花 + 白碗
      // Existing tabletop remains the actual .466m surface. A dry-flower
      // vase is a real open vessel, 2mm wall and 4mm base, not a solid
      // transparent cylinder suspended 4mm above its support.
      const vaseX=gt.x-.02,vaseZ=gt.z-.02,vaseBase=.466,stemR=.0018;
      lathe([[0,0],[.045,0],[.055,.15],[.053,.15],[.043,.004],[0,.004]],S({color:0xd8d0bc,roughness:.4,transparent:true,opacity:.55,depthWrite:false}),vaseX,vaseBase,vaseZ,48).name='tabletopDryFlowerHollowVase';
      const stalk=M(0x687050,.93),petal=M(0xf1e9d8,.94),petalCenter=M(0xc7ab79,.95);
      for(let i=0;i<23;i++){const a=i*2.399,rr=.034+(i%7)*.017,x=vaseX+Math.cos(a)*rr,z=vaseZ+Math.sin(a)*rr,y=.635+(i%8)*.018;
        // Keep the original flower heads. Stems bear on the actual inner
        // floor, remain inside the bore, then spread only above the rim.
        const rb=.017+(i%2)*.010,rt=.025+(i%2)*.007,lowerY=vaseBase+.004,upperY=vaseBase+.153,
          dx=(rt-rb)*Math.cos(a),dz=(rt-rb)*Math.sin(a),drop=stemR*Math.hypot(dx,dz)/Math.hypot(upperY-lowerY,dx,dz),
          foot=[vaseX+rb*Math.cos(a),lowerY+drop,vaseZ+rb*Math.sin(a)],mouth=[vaseX+rt*Math.cos(a),upperY,vaseZ+rt*Math.sin(a)];
        rod(foot,mouth,stemR,stalk).name='tabletopDryFlowerStemLower';
        rod(mouth,[x,y,z],stemR,stalk).name='tabletopDryFlowerStemUpper';
        for(let j=0;j<4;j++){let b=j*PI/2+a;puffR(.016,petal,x+Math.cos(b)*.012,y+.008,z+Math.sin(b)*.012,.82,.5,1.1,b);}
        sph(.007,petalCenter,x,y+.015,z);
      }
      // Preserve the white bowl's surveyed exterior radius/height and
      // colors, but leave a genuine 5mm rim, 7mm bottom and open cavity.
      // Fruit rests on the interior floor, not intersecting a solid lid.
      // 20mm tabletop-only separation clears the vase and bowl rims.
      const bowlX=gt.x+.02,bowlZ=gt.z+.16;
      lathe([[0,0],[.09,0],[.125,.045],[.13,.05],[.125,.05],[.12,.044],[.085,.007],[0,.007]],M(0xf0e7d4,.75),bowlX,.466,bowlZ,48).name='tabletopWhiteHollowFruitBowl';
      for(let i=0;i<3;i++){const a=PI/2+i*PI*2/3;sph(.03,M(0xe8832a,.6),bowlX+.035*Math.cos(a),.503,bowlZ+.035*Math.sin(a)).name='tabletopBowlFruit';}

      const st=ob('side_table'),fb=ob('fruit_bowl'),pk=ob('pink_chair');
      if(tablesCandidate){

      const sideTable=new T.Group();sideTable.name='sideTableStructure';add(sideTable);
      // Dark coated steel drum and separate formed dark tray. The black
      // coating is dielectric; only rolled rim exposes dark metal.
      const blackMaps=tableFinishMaps('black'),rimMaps=tableFinishMaps('rim');
      const sideM=new T.MeshPhysicalMaterial({name:'blackTableSatinEnamel',color:0xffffff,...blackMaps,roughness:.94,metalness:0,specularIntensity:.78,clearcoat:.21,clearcoatRoughness:.35,envMapIntensity:.49});sideM.normalScale.set(.46,.46);
      const rimM=new T.MeshPhysicalMaterial({name:'blackTableOxidisedRolledSteel',color:0xffffff,...rimMaps,roughness:.95,metalness:.78,specularIntensity:1,anisotropy:.34,anisotropyRotation:PI/2,envMapIntensity:.62});rimM.normalScale.set(.38,.38);
      tableFinishUV(lathe([[0,0],[.216,0],[.229,.008],[.224,.020],[.217,.398],[.231,.409],[.235,.423],[.233,.431],[.001,.431]],sideM,st.x,.006,st.z,72,sideTable)).name='blackSideTableFormedDrum';
      {const rim=torus(.229,.0038,rimM,st.x,.437,st.z,PI/2,0,0,sideTable);rim.name='blackSideTableRolledRim';const uv=rim.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*6,uv.getY(i));uv.needsUpdate=true;}
      const fruitBase=sideM.clone();fruitBase.name='fruitPedestalBlackSatinEnamel';fruitBase.roughness=1;fruitBase.clearcoat=.12;
      const fruitTray=sideM.clone();fruitTray.name='fruitTrayDarkHonedEnamel';fruitTray.color.setHex(0xd8d5d0);fruitTray.roughness=1;fruitTray.clearcoat=.16;
      tableFinishUV(cyl(.102,.105,.164,fruitBase,fb.x,.09,fb.z,44)).name='fruitTrayPedestal';
      // Four-millimetre felt foot fills the actual 2mm rug-side air gap.
      cyl(.101,.103,.004,M(0x34302b,.98),fb.x,.008,fb.z,44).name='fruitTrayPedestalFeltPad';
      tableFinishUV(cyl(.116,.116,.012,fruitBase,fb.x,.012,fb.z,48)).name='fruitTrayPedestalLowerFlange';
      tableFinishUV(lathe([[.001,0],[.117,0],[.197,.019],[.203,.028],[.197,.036],[.178,.037],[.001,.018]],fruitTray,fb.x,.17,fb.z,64),true).name='fruitTrayFormedBasin';
      // The peel has fine dimpled porosity, mottled rind, and a genuine
      // recessed stem on each individually distorted orange.
      // Real citrus pores: jittered physical submillimetre depressions
      // with correlated rind colour, roughness and bump; independent fruit
      // tint retained. No shiny plastic candy or stamped dot texture.
      const peelW=512,peelH=256,peelField=new Float32Array(peelW*peelH),peelTone=new Float32Array(peelW*peelH);
      const peelHash=(x,y,k)=>{let h=Math.imul(x+127,0x45d9f3b)^Math.imul(y+251,0x27d4eb2d)^Math.imul(k,0x165667b1);return((h^(h>>>15))>>>0)/4294967295;};
      for(let y=0;y<peelH;y++)for(let x=0;x<peelW;x++){let u=x/peelW*112,v=y/peelH*56,i=Math.floor(u),j=Math.floor(v),dist=Infinity,str=.5;
       for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let a=i+dx,b=j+dy,ax=(a%112+112)%112,bx=(b%56+56)%56,px=a+.22+.56*peelHash(ax,bx,3),py=b+.22+.56*peelHash(ax,bx,7),d=Math.hypot(u-px,v-py);if(d<dist){dist=d;str=.65+.35*peelHash(ax,bx,13);}}
       let k=y*peelW+x,pore=str*Math.exp(-Math.pow(dist/.22,2));peelField[k]=pore;peelTone[k]=4.2*Math.sin(x*.041+y*.067)*Math.sin(y*.052)-8*pore+3*(peelHash(x,y,17)-.5);}
      function peelMapOf(mode){const t=canvasTex(peelW,peelH,(g,w,h)=>{let im=g.createImageData(w,h),a=im.data;for(let k=0;k<peelField.length;k++){let i=k*4,p=peelField[k],d=peelTone[k];if(mode==='color'){a[i]=205+d;a[i+1]=119+d*.78;a[i+2]=33+d*.43;}else if(mode==='bump')a[i]=a[i+1]=a[i+2]=192-105*p;else a[i]=a[i+1]=a[i+2]=179+49*p+d*.6;a[i+3]=255;}g.putImageData(im,0,0);},[2,2]);if(mode!=='color')t.colorSpace=T.NoColorSpace;t.needsUpdate=true;return t;}
      const orangeMat=new T.MeshPhysicalMaterial({name:'orangeRind',color:0xffffff,map:peelMapOf('color'),bumpMap:peelMapOf('bump'),roughnessMap:peelMapOf('rough'),bumpScale:.00042,roughness:1,specularIntensity:.36,envMapIntensity:.30});
      // Actual native tray triangle fit: outer fruit formerly penetrated
      // the sloping inside by ~9mm. Compact the six-fruit ring 6mm and
      // seat every fruit on actual tray/underlying fruit surfaces.
      const fruitCenters=[],seatedY=[.23173516,.23231643,.23241916,.23177277,.23185707,.23211591,.22370064,.28957454,.28954720,.28984547];
      for(let i=0;i<7;i++){let a=i*PI/3,r=i===6?0:.077;fruitCenters.push([fb.x+Math.cos(a)*r,seatedY[i],fb.z+Math.sin(a)*r]);}
      for(let i=0;i<3;i++){let a=(i*2+.5)*PI/3;fruitCenters.push([fb.x+Math.cos(a)*.0443,seatedY[i+7],fb.z+Math.sin(a)*.0443]);}
      const calyx=M(0x777246,.97);
      fruitCenters.forEach(([x,y,z],i)=>{
        const g=new T.SphereGeometry(1,36,28),a=g.attributes.position;
        for(let j=0;j<a.count;j++){let ax=a.getX(j),ay=a.getY(j),az=a.getZ(j),k=1+.025*Math.sin(ax*11+az*7+i)*Math.cos(ay*8-i);
          a.setXYZ(j,.038*ax*k,.0353*ay*k-.0032*Math.exp(-22*(ax*ax+az*az))*Math.max(0,ay),.038*az*k);}
        g.computeVertexNormals();let m=orangeMat.clone();m.color.setHex([0xffffff,0xf5e1c7,0xf7c9a3][i%3]);let o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=i*2.399;o.castShadow=true;o.receiveShadow=true;o.name='actualOrangeFruit';add(o);
        for(let k=0;k<5;k++){let t=k*PI*2/5+i*.4;puffR(.0025,calyx,x+Math.cos(t)*.002,y+.0325,z+Math.sin(t)*.002,1.2,.45,.6,t);}
      });

      }else{

      const sideTable=new T.Group();sideTable.name='sideTableStructure';add(sideTable);
      const sideM=M(0x2d2d2a,.47,.36);
      lathe([[0,0],[.216,0],[.229,.008],[.224,.020],[.217,.398],[.231,.409],[.235,.423],[.233,.431],[.001,.431]],sideM,st.x,.006,st.z,72,sideTable);
      torus(.229,.0038,M(0x666259,.49,.41),st.x,.437,st.z,PI/2,0,0,sideTable);
      const fruitBase=M(0x252424,.55,.26),fruitTray=M(0x34302e,.44,.29);
      cyl(.102,.105,.164,fruitBase,fb.x,.09,fb.z,44).name='fruitTrayPedestal';
      // Four-millimetre felt foot fills the actual 2mm rug-side air gap.
      cyl(.101,.103,.004,M(0x34302b,.98),fb.x,.008,fb.z,44).name='fruitTrayPedestalFeltPad';
      cyl(.116,.116,.012,fruitBase,fb.x,.012,fb.z,48);
      lathe([[.001,0],[.117,0],[.197,.019],[.203,.028],[.197,.036],[.178,.037],[.001,.018]],fruitTray,fb.x,.17,fb.z,64);
      // The peel has fine dimpled porosity, mottled rind, and a genuine
      // recessed stem on each individually distorted orange.
      const peelMap=canvasTex(256,256,(g,w,h)=>{const im=g.createImageData(w,h),a=im.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(y*w+x)*4,v=5*Math.sin(x*.11+y*.13)*Math.sin(y*.22)+3*Math.sin(x*1.1+y*1.8);a[i]=201+v;a[i+1]=121+v*.75;a[i+2]=36+v*.4;a[i+3]=255;}g.putImageData(im,0,0);});
      const peelBump=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#969696';g.fillRect(0,0,w,h);let seed=72,rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);for(let i=0;i<2600;i++){let x=rnd()*w,y=rnd()*h,r=.18+rnd()*.82;g.fillStyle='rgba(47,47,47,.35)';g.beginPath();g.arc(x,y,r,0,PI*2);g.fill();}});
      peelBump.colorSpace=T.NoColorSpace;
      const orangeMat=new T.MeshPhysicalMaterial({name:'orangeRind',color:0xffffff,map:peelMap,bumpMap:peelBump,bumpScale:.00075,roughness:.77,specularIntensity:.27,envMapIntensity:.23});
      const fruitCenters=[];for(let i=0;i<7;i++){let a=i*PI/3,r=i===6?0:.083;fruitCenters.push([fb.x+Math.cos(a)*r,.224,fb.z+Math.sin(a)*r]);}
      for(let i=0;i<3;i++){let a=(i*2+.5)*PI/3;fruitCenters.push([fb.x+Math.cos(a)*.044,.285,fb.z+Math.sin(a)*.044]);}
      const calyx=M(0x777246,.97);
      fruitCenters.forEach(([x,y,z],i)=>{
        const g=new T.SphereGeometry(1,36,28),a=g.attributes.position;
        for(let j=0;j<a.count;j++){let ax=a.getX(j),ay=a.getY(j),az=a.getZ(j),k=1+.025*Math.sin(ax*11+az*7+i)*Math.cos(ay*8-i);
          a.setXYZ(j,.038*ax*k,.0353*ay*k-.0032*Math.exp(-22*(ax*ax+az*az))*Math.max(0,ay),.038*az*k);}
        g.computeVertexNormals();let m=orangeMat.clone();m.color.setHex([0xffffff,0xf5e1c7,0xf7c9a3][i%3]);let o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=i*2.399;o.castShadow=true;o.receiveShadow=true;o.name='actualOrangeFruit';add(o);
        for(let k=0;k<5;k++){let t=k*PI*2/5+i*.4;puffR(.0025,calyx,x+Math.cos(t)*.002,y+.0325,z+Math.sin(t)*.002,1.2,.45,.6,t);}
      });

      }

      // Pair of curved lounge chairs: an upholstered composite shell,
      // visible rim thickness and four real metal legs/ferrules.
      const chairBlackFabric=new T.MeshPhysicalMaterial({name:'blackLoungeUpholsteryRound2',color:0x746664,map:TX.v6hessianColor,normalMap:TX.v6hessianNormal,roughnessMap:TX.v6hessianRough,roughness:1,metalness:0,specularIntensity:.11,sheen:.25,sheenColor:0x89817d,envMapIntensity:.17});
      chairBlackFabric.normalScale.set(.73,.73);const loungeEdge=M(0x292627,.94),brassLeg=M(0x8e8068,.44,.59);
      const burntOrange=new T.MeshPhysicalMaterial({name:'pleatedOrangePillowFabric',color:0xe7873f,map:TX.v6linenColor,normalMap:TX.v6linenNormal,roughness:.99,specularIntensity:.13,sheen:.29,sheenColor:0xc08e65,envMapIntensity:.24});
      burntOrange.normalScale.set(.63,.63);
      function lounge(o,id,ry){
        const gr=new T.Group();gr.position.set(o.x,.006,o.z);gr.rotation.y=ry;gr.name='referencePart_'+id;add(gr);
        const RN=22,AN=84,P=[],UV=[],IX=[],rimPts=[];
        // Actual high-backed oval bowl: .79m width, .78m depth,
        // seat .36m and rear crest .96m. Deep curved rear/side surfaces
        // support body and orange cushion rather than a horizontal plate.
        const sx=.395,sz=.390;
        const surfaceY=(x,z)=>{const r=Math.hypot(x/sx,z/sz);
          return .352+.025*r*r+.226*Math.pow(Math.abs(x)/sx,2.5)+.568*Math.pow(Math.max(0,-z/sz),1.47)+.022*Math.pow(Math.max(0,z/sz),2.2);};
        const surf=(r,a)=>{let x=r*sx*Math.cos(a),z=r*sz*Math.sin(a);return [x,surfaceY(x,z),z];};
        // Build two surfaces joined around their perimeter; a genuine
        // 31-42mm structural and padded shell rather than a zero-thickness plane.
        for(let side of [0,1])for(let j=0;j<=RN;j++){let r=j/RN;for(let k=0;k<=AN;k++){
          let a=k*2*PI/AN,[x,y,z]=surf(r,a),yy=y-side*(.030+.012*(1-r));P.push(x,yy,z);UV.push((x/.79+.5)*5,(z/.78+.5)*5);
          if(side===0&&j===RN&&k<AN)rimPts.push(new T.Vector3(x,yy-.004,z));
          if(j<RN&&k<AN){let b=side*(RN+1)*(AN+1)+j*(AN+1)+k;
            if(side===0)IX.push(b,b+AN+1,b+1,b+1,b+AN+1,b+AN+2);else IX.push(b,b+1,b+AN+1,b+1,b+AN+2,b+AN+1);}
        }}
        const layer=(RN+1)*(AN+1);for(let k=0;k<AN;k++){let a=RN*(AN+1)+k,b=a+layer;IX.push(a,a+1,b,a+1,b+1,b);}
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setIndex(IX);g.computeVertexNormals();
        const shell=new T.Mesh(g,chairBlackFabric);shell.material.side=T.DoubleSide;shell.castShadow=true;shell.receiveShadow=true;shell.name='loungeShellRound2';gr.add(shell);
        const rim=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rimPts,true),100,.0035,7,true),loungeEdge);rim.castShadow=true;gr.add(rim);
        for(const x of [-.205,.205])for(const z of [-.18,.18]){
          const r=Math.hypot(x/sx,z/sz),shellY=surfaceY(x,z)-(.030+.012*(1-r));
          const end=[Math.sign(x)*.276,.012,Math.sign(z)*.277],top=[x,shellY-.003,z],leg=rod(end,top,.0088,brassLeg,gr,16);leg.name='loungeChairSplayedLeg';
          const mount=box(.042,.018,.039,loungeEdge,x,shellY-.008,z,0,gr);
          // The first lounge straddles the real 6mm rug. Preserve its original
          // shell, leg axis, ferrule top and circular footprint. Sample the
          // actual supporting triangles over that footprint; parquet seams
          // must not be mistaken for the solid bearing plane.
          gr.updateWorldMatrix(true,false);
          for(const bearing of [realRug,parquet,floor]) bearing.updateWorldMatrix(true,false);
          const bearingRay=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.20);
          let soleWorldY=-Infinity;
          for(let i=0;i<17;i++){
            const a=(i-1)*PI/8,rad=i===0?0:.0108;
            bearingRay.ray.origin.copy(gr.localToWorld(new T.Vector3(end[0]+rad*Math.cos(a),.15,end[2]+rad*Math.sin(a))));
            const h=bearingRay.intersectObjects([realRug,parquet,floor],false)[0];
            if(h)soleWorldY=Math.max(soleWorldY,h.point.y);
          }
          if(!Number.isFinite(soleWorldY))throw new Error('Lounge ferrule has no real floor bearing');
          const soleLocalY=gr.worldToLocal(new T.Vector3(gr.position.x,soleWorldY,gr.position.z)).y,ferruleTop=.012;
          cyl(.012,.011,ferruleTop-soleLocalY,loungeEdge,end[0],(ferruleTop+soleLocalY)/2,end[2],16,gr).name='loungeChairLoadFerrule';
        }
        // Pleats physically sculpted into the cushion around the central
        // button, visible textile folds instead of a flat orange sphere.
        const pg=new T.SphereGeometry(1,64,40),pp=pg.attributes.position,puv=pg.attributes.uv;
        for(let i=0;i<pp.count;i++){let x=pp.getX(i),y=pp.getY(i),z=pp.getZ(i),r=Math.hypot(x,y),a=Math.atan2(y,x),fold=Math.pow(.5+.5*Math.cos(a*14),6),depth=.063*z*(1-.23*fold*Math.sin(Math.min(1,r)*PI)*2)-.032*z*Math.exp(-r*r*32);
         pp.setXYZ(i,x*.179*(1+.014*Math.cos(a*14)),y*.179*(1+.014*Math.cos(a*14)),depth);puv.setXY(i,puv.getX(i)*3,puv.getY(i)*2);}
        // Seat cushion centre is placed against the *computed* true
        // shell surface normal. Its solid backside centre is .031m
        // from its origin; a .030m offset gives a slight 1mm compression.
        const pz=-.232,py=surfaceY(0,pz),dy=(surfaceY(0,pz+.0001)-surfaceY(0,pz-.0001))/.0002,
          normal=new T.Vector3(0,1,-dy).normalize(),angle=-Math.atan2(normal.y,normal.z);
        pg.computeVertexNormals();const pouf=new T.Mesh(pg,burntOrange);pouf.position.set(0,py+normal.y*.030,pz+normal.z*.030);pouf.rotation.x=angle;pouf.castShadow=true;pouf.receiveShadow=true;pouf.name='pleatedRoundLoungePillow';pouf.userData.shellContact={backThickness:.031,shellPoint:[0,py,pz],normal:normal.toArray()};gr.add(pouf);
        const bp=pouf.position.clone().addScaledVector(normal,.032);
        const button=puffR(.012,burntOrange,bp.x,bp.y,bp.z,1,1,.30,0,gr);button.rotation.x=angle;
      }
      lounge(ob('chair_black_1'),'black1',-.53);lounge(ob('chair_black_2'),'black2',-1.02);

      // Real rose corduroy lounge, independent cushion structure and
      // metre-calibrated pile wales. Retire distorted fused chair/toy scan.
      const cordColor=canvasTex(512,512,(g,w,h)=>{let im=g.createImageData(w,h),a=im.data,N=25;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(y*w+x)*4,u=x/w*N,t=.5+.5*Math.cos(u*PI*2),d=Math.pow(t,1.4),fiber=Math.sin(y*1.55+x*.36)*Math.sin(x*1.04-y*.42),macro=2.5*Math.sin(y*.039+x*.058);
          a[i]=168+40*d+fiber*3.4+macro;a[i+1]=129+39*d+fiber*2.8+macro;a[i+2]=121+37*d+fiber*2.3+macro;a[i+3]=255;}
        g.putImageData(im,0,0);
      });
      const cordHeight=canvasTex(512,512,(g,w,h)=>{let im=g.createImageData(w,h),a=im.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(y*w+x)*4,t=.5+.5*Math.cos(x/w*25*PI*2),v=94+67*Math.pow(t,1.5)+3*Math.sin(x*1.9+y*1.1);a[i]=a[i+1]=a[i+2]=v;a[i+3]=255;}g.putImageData(im,0,0);});cordHeight.colorSpace=T.NoColorSpace;
      // Physical ribs use tiled data maps in metre-calibrated cushion UVs,
      // not a clamped final column of colour/bump pixels.
      const cordNormal=canvasTex(512,512,(g,w,h)=>{let im=g.createImageData(w,h),a=im.data;
        const height=(x,y)=>Math.pow(.5+.5*Math.cos(x/w*25*PI*2),1.5)+.017*Math.sin(x*.87+y*1.38)*Math.sin(y*.95);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(y*w+x)*4,dx=(height(x+1,y)-height(x-1,y))*1.35,dy=(height(x,y+1)-height(x,y-1))*.8,L=Math.hypot(dx,dy,1);a[i]=128-127*dx/L;a[i+1]=128-127*dy/L;a[i+2]=128+127/L;a[i+3]=255;}g.putImageData(im,0,0);});cordNormal.colorSpace=T.NoColorSpace;
      for(const tex of [cordColor,cordHeight,cordNormal]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;}
      const corduroy=new T.MeshPhysicalMaterial({name:'corduroyFabricRound2',color:0xffffff,map:cordColor,normalMap:cordNormal,roughness:1,metalness:0,specularIntensity:.10,sheen:.32,sheenColor:0xb8947c,sheenRoughness:.98,envMapIntensity:.16,vertexColors:true});corduroy.normalScale.set(.75,.60);
      const rosePiping=M(0x9c7161,.99);
      const pink=new T.Group();pink.position.set(pk.x,.006,pk.z);pink.rotation.y=-2.10;pink.name='referencePart_pink';add(pink);
      // Photograph: an armless low lounge with a single deep seat and
      // one tall rake-back. Build each sewn panel from a side-section,
      // which defines the exact seat/back transition and support geometry.
      // It is not a stack of interpenetrating spheres.
      function tailoredChairPanel(name,width,bevel,move,segments,mat=corduroy){
        const sh=new T.Shape();sh.moveTo(-move[0],move[1]);
        for(const a of segments){
          if(a.length===2)sh.lineTo(-a[0],a[1]);
          else sh.bezierCurveTo(-a[0],a[1],-a[2],a[3],-a[4],a[5]);
        }
        sh.closePath();
        const g=new T.ExtrudeGeometry(sh,{depth:width-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:10,curveSegments:28,steps:24});
        g.translate(0,0,-(width-2*bevel)/2);g.rotateY(PI/2);
        // Correct nap orientation. On vertical front/back surfaces ribs
        // run up the panel; on outer sides they run vertically along the
        // side profile; on seat top they run back-to-front. 25 wales/0.125m.
        const a=g.attributes.position,uv=g.attributes.uv,cols=[];
        // True 3D foam compression at the seat centre and front darts.
        // Extrusion is subdivided across the chair width so these are
        // dimensional indentations, not a painted shadow or floating wire.
        for(let i=0;i<a.count;i++){
          const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
          if(name==='corduroySeat'){
            const pressure=Math.exp(-(x*x/.072+(z-.04)*(z-.04)/.10));
            const top=Math.max(0,Math.min(1,(y-.27)/.13));
            a.setY(i,y-.017*pressure*top);
          }
          if((name==='corduroySeat'||name==='corduroyBase')&&z>.28){
            const darts=Math.exp(-Math.pow((x-.22)/.045,2))+Math.exp(-Math.pow((x+.22)/.045,2));
            a.setZ(i,z-.013*darts*Math.min(1,(z-.28)/.095)*Math.sin(Math.min(1,Math.max(0,y/.41))*PI));
          }
        }
        a.needsUpdate=true;g.computeVertexNormals();const n=g.attributes.normal;
        // Weld only normal directions by positional key. Retain genuinely
        // sharp sewing edges (>54 degrees) while soft foam bevels are smooth.
        const buckets=new Map(),ids=[];
        for(let i=0;i<a.count;i++){
          const key=[Math.round(a.getX(i)*1e5),Math.round(a.getY(i)*1e5),Math.round(a.getZ(i)*1e5)].join(',');
          if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i);ids.push(key);
        }
        const old=n.array.slice();
        for(let i=0;i<a.count;i++){
          let x=old[i*3],y=old[i*3+1],z=old[i*3+2],sx=0,sy=0,sz=0;
          for(const j of buckets.get(ids[i])){
            let px=old[j*3],py=old[j*3+1],pz=old[j*3+2];if(x*px+y*py+z*pz>.59){sx+=px;sy+=py;sz+=pz;}
          }
          const q=Math.hypot(sx,sy,sz);if(q>1e-8)n.setXYZ(i,sx/q,sy/q,sz/q);
        }n.needsUpdate=true;
        for(let i=0;i<a.count;i++){
          let x=a.getX(i),y=a.getY(i),z=a.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
          let u=Math.abs(nx)>.70?z:x,v=Math.abs(ny)>.7?z:y;
          uv.setXY(i,u/.125,v/.125);const q=.97+.022*Math.sin(x*29+z*21+y*12);cols.push(q,q,q);
        }
        g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
        const m=new T.Mesh(g,mat);m.name=name;m.castShadow=m.receiveShadow=true;pink.add(m);return m;
      }
      // Base is real upholstery over a low wooden internal frame, with
      // flat load surface and actual stitched skirts. Width .99m, seat
      // depth .90m, total height .82m. The wood foot can intersect it.
      const darkCord=corduroy.clone();darkCord.name='corduroyFabricRound2_base';darkCord.color.setHex(0xd8bbb2);
      tailoredChairPanel('corduroyBase',.99,.055,[.424,.106],[[.421,.18,.28,.213,.08,.219],[-.20,.212],[-.36,.226,-.405,.18,-.405,.105],[-.39,.081,-.30,.074,-.18,.074],[.25,.074],[.40,.075,.42,.088,.424,.106]],darkCord);
      // Broad seat and dipped seating surface. Front is soft curved foam,
      // not an armrest or a duplicate seat. Distinct lower piping contour.
      tailoredChairPanel('corduroySeat',1.035,.067,[.370,.233],[[.405,.278,.392,.365,.32,.393],[.15,.403,-.035,.369,-.16,.351],[-.265,.35,-.315,.317,-.337,.267],[-.313,.228,-.20,.231,-.10,.227],[.15,.217],[.32,.218,.35,.223,.370,.233]]);
      // Back is independent sewn high cushion mounted into a structural
      // sloped upholstered base and slanted to follow the person's back.
      tailoredChairPanel('corduroyBackSupport',.96,.045,[-.284,.260],[[-.422,.275],[-.445,.40,-.44,.49,-.408,.548],[-.32,.53,-.25,.40,-.245,.33],[-.284,.260]],darkCord);
      tailoredChairPanel('corduroyBack',.99,.071,[-.170,.355],[[-.190,.50,-.262,.685,-.318,.744],[-.346,.775,-.403,.785,-.430,.756],[-.470,.710,-.452,.62,-.420,.519],[-.368,.405,-.31,.354,-.255,.337],[-.209,.328,-.185,.336,-.170,.355]]);
      // Project seam curves onto the actual upholstery surfaces. A seam
      // cannot float in space or cut through a foam cushion. Each dart
      // belongs to one sewn panel, never bridges two independent pieces.
      pink.updateMatrixWorld(true);
      function stitch(points,name,panel,axis='front',side=1,r=.0014){
        const target=pink.getObjectByName(panel),localDir=axis==='front'?new T.Vector3(0,0,-1):new T.Vector3(-side,0,0),
          dir=localDir.clone().transformDirection(pink.matrixWorld),pts=[];
        for(const p of points){
          const origin=axis==='front'?new T.Vector3(p[0],p[1],.75):new T.Vector3(side*.75,p[1],p[2]);
          const ray=new T.Raycaster(pink.localToWorld(origin),dir,0,1.4);
          const hit=ray.intersectObject(target,false)[0];
          if(hit)pts.push(pink.worldToLocal(hit.point.clone()).addScaledVector(localDir,-.00075));
        }
        if(pts.length<2)return;
        const path=new T.CatmullRomCurve3(pts,false),geom=new T.TubeGeometry(path,Math.max(12,pts.length*6),r,6,false),m=new T.Mesh(geom,rosePiping);m.name=name;m.castShadow=true;pink.add(m);
      }
      for(const x of [-.22,.22]){
        stitch([[x,.070,0],[x,.102,0],[x,.138,0],[x,.175,0],[x,.212,0]],'corduroyFrontSewnDart','corduroyBase');
        stitch([[x,.218,0],[x,.247,0],[x,.288,0],[x,.328,0],[x,.373,0]],'corduroyFrontSewnDart','corduroySeat');
      }
      for(const side of [-1,1]){
        stitch([[0,.206,-.24],[0,.217,-.06],[0,.225,.14],[0,.236,.27]],'corduroySeatSideJoin','corduroySeat','side',side);
        stitch([[0,.375,-.28],[0,.446,-.32],[0,.52,-.36],[0,.61,-.39],[0,.70,-.40]],'corduroyBackSideJoin','corduroyBack','side',side);
      }
      for(let x of [-.31,.31])for(let z of [-.28,.28]){
        // Structural concealed foot runs to the underside of the deck;
        // lower leg is genuinely in contact with the .006m rug support.
        cyl(.045,.039,.064,M(0x69513c,.91),x,.032,z,24,pink).name='corduroyChairWoodGlide';cyl(.039,.039,.004,M(0x47413a,.94),x,.002,z,24,pink);
      }
      // The playable cloth loop's wooden barb is now physically part of the
      // nearest real lounge foot's timber cleat. Exact shared world anchor.
      const pin=[L.CHAIR_HOOK.x,L.CHAIR_HOOK.z],soleY=window.EP01Story?.floorHeight(pin)??.006,chairFootMat=S({map:TX.v6oakColor,normalMap:TX.v6oakNormal,roughnessMap:TX.v6oakRough,color:0x9d805d,roughness:.94,envMapIntensity:.28});chairFootMat.normalScale.set(.40,.40);
      chairFootMat.name='thirdChairAgedTimber';const brace=new T.Group();brace.name='ThirdChairFootSupport';add(brace);
      // Hidden real foot, top connects into the underside of the upholstery.
      roundSlab(.085,.080,.150,.008,chairFootMat,1.680,soleY+.076,1.711,.10,brace).name='ThirdChairBearingFoot';
      function cleat(a,b,w,h,midY,name){let dx=b[0]-a[0],dz=b[1]-a[1],obj=box(w,h,Math.hypot(dx,dz),chairFootMat,(a[0]+b[0])/2,midY,(a[1]+b[1])/2,Math.atan2(dx,dz),brace);obj.name=name;return obj;}
      cleat([1.545,1.657],[1.677,1.704],.040,.028,soleY+.014,'ThirdChairMainCleat');
      // A thin grain split / protruding tenon only 4mm thick under the loop.
      // It deliberately leaves the approach west of x=1.48 free.
      cleat([1.495,1.638],[1.565,1.664],.023,.004,soleY+.002,'ThirdChairExposedTenon');
      const barb=cyl(.00135,.00250,.0185,chairFootMat,pin[0],soleY+.00925,pin[1],18,brace);barb.name='ThirdChairBarb';barb.userData.loopAnchor={p:pin,centerHeight:soleY+.010,top:soleY+.0185,maxRadius:.00250};
      // Dowel joins through the thin tongue into the original cleat.
      cyl(.0038,.0042,.003,chairFootMat,pin[0],soleY+.0015,pin[1],24,brace).name='ThirdChairDowelCollar';
    }

    /* ================= 东墙书桌区 ================= */
    {
      const d = ob('desk');
      const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2, dw = d.x1 - d.x0, dd = d.z1 - d.z0;
      // Reference is a honey-brown wooden top on two pale honed stone
      // pedestal legs. Do not assign the same stone material to both.
      // Original load-bearing profiles, footprints and under-table clearances
      // stay byte-for-byte identical; only finish, UV and existing edge band.
      const NN=384,field=new Float32Array(NN*NN),layer=new Float32Array(NN*NN),pores=new Float32Array(NN*NN);
      const hsh=(x,y)=>{let v=Math.imul(x|0,0x45d9f3b)^Math.imul(y|0,0x27d4eb2d);v=Math.imul(v^(v>>>16),0x7feb352d);return ((v^(v>>>15))>>>0)/4294967295;};
      const ns=(u,v,nx,ny,salt)=>{let x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const q=(i,j)=>hsh(((i%nx+nx)%nx)+salt,((j%ny+ny)%ny)+salt*2);return(q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b;};
      for(let y=0;y<NN;y++)for(let x=0;x<NN;x++){const u=x/NN,v=y/NN,k=y*NN+x,
        broad=ns(u,v,5,9,7),sed=ns(u,v,3,23,19),fine=ns(u,v,48,60,31),warp=ns(u,v,5,7,43),
        phase=v*17+.37*Math.sin(u*Math.PI*2)+.48*(warp-.5),vein=Math.exp(-Math.pow((phase-Math.round(phase))/.10,2)),
        pits=Math.max(0,ns(u,v,116,168,59)-.937)*12;
        layer[k]=8.2*(broad-.5)+6.0*(sed-.5)+3.5*(fine-.5)-3.8*vein;
        pores[k]=Math.min(1,pits);field[k]=.10*sed+.07*fine-.07*Math.min(1,pits)-.028*vein;
      }
      function stoneMap(kind){const t=canvasTex(NN,NN,(g,w,h)=>{const im=g.createImageData(w,h),a=im.data,Y=(x,y)=>field[((y+h)%h)*w+((x+w)%w)];
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=y*w+x,i=k*4,z=layer[k]-12*pores[k];
          if(kind==='color'){a[i]=186+z;a[i+1]=174+z*.96;a[i+2]=157+z*.91;}
          else if(kind==='normal'){const dx=(Y(x+1,y)-Y(x-1,y))*.75,dy=(Y(x,y+1)-Y(x,y-1))*.75,l=1/Math.hypot(dx,dy,1);a[i]=128-127*dx*l;a[i+1]=128-127*dy*l;a[i+2]=128+127*l;}
          else a[i]=a[i+1]=a[i+2]=212+9*layer[k]/7+18*pores[k];a[i+3]=255;}g.putImageData(im,0,0);});t.wrapS=t.wrapT=T.RepeatWrapping;if(kind!=='color')t.colorSpace=T.NoColorSpace;t.needsUpdate=true;return t;}
      const stoneMat=S({name:'deskHonedTravertine',map:stoneMap('color'),normalMap:stoneMap('normal'),roughnessMap:stoneMap('rough'),color:0xf7f5ef,roughness:.91,metalness:0,vertexColors:true,envMapIntensity:.34});stoneMat.normalScale.set(.28,.28);
      const slabMat=S({name:'deskWarmOakSlab',map:TX.v6oakColor,normalMap:TX.v6oakNormal,roughnessMap:TX.v6oakRough,color:0xe1c9ab,roughness:.87,envMapIntensity:.35});slabMat.normalScale.set(.25,.25);
      // Explicit comparison only: measured source green-channel roughness
      // at median ~.375 is gloss-like despite scalar .87. Recenter the
      // existing field toward matte oak; preserve its grain and dielectric F0.
      // Grade3's existing shader callbacks chain this hook unchanged.
      if(new URLSearchParams(globalThis.location?.search||'').get('deskMatte')==='1'){
        const previous=slabMat.onBeforeCompile.bind(slabMat),previousKey=slabMat.customProgramCacheKey();
        slabMat.onBeforeCompile=(shader,renderer)=>{
          previous(shader,renderer);
          shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor = 0.55 + 0.45 * roughnessFactor;');
        };
        slabMat.customProgramCacheKey=()=>previousKey+'|desk-matte-standard-v13';slabMat.needsUpdate=true;
      }
      const writingDeskStructure=new T.Group();writingDeskStructure.name='writingDeskStructure';add(writingDeskStructure);
      const slab=roundSlab(dw,dd,.058,.143,slabMat,cx,.751,cz,0,writingDeskStructure);slab.name='deskStoneSlab';
      {const g=slab.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,long=dd>=dw;
       const grainValues=new URLSearchParams(globalThis.location?.search||'').getAll('deskWood');
       const wideGrain=!(grainValues.length===1&&grainValues[0]==='legacy');
       for(let i=0;i<u.count;i++){const a=long?p.getZ(i):p.getX(i),b=long?p.getX(i):p.getZ(i);
         if(wideGrain){
           // The original wood source is a 12-board oak map. 0.55m across
           // each tile turns it into ~46mm flooring slivers repeated nearly
           // three times across a 1.48m desktop. Use broad joined timber:
           // 1.62m across the tile (~135mm boards), 1.575m along the grain.
           // Roll UVs smoothly over the true bevel/edge thickness instead
           // of jumping to an unrelated vertical band at |normal.y|=.7.
           const depth=Math.max(0,.028-p.getY(i)),na=Math.abs(long?n.getZ(i):n.getX(i)),nb=Math.abs(long?n.getX(i):n.getZ(i));
           u.setXY(i,(a+Math.sign(a)*depth*na)/1.575+.43,(b+Math.sign(b)*depth*nb)/1.62+.37);
         }else u.setXY(i,a/.95+.43,(Math.abs(n.getY(i))>.7?b:p.getY(i))/.55+.37);
       }u.needsUpdate=true;}
      for(let b of [-1,1]){
        const foot=lathe([[0,0],[.244,0],[.265,.009],[.266,.025],[.243,.12],[.201,.35],[.174,.67],[.177,.728],[0,.728]],stoneMat,cx,0,cz+b*.78,72,writingDeskStructure);foot.name='deskStonePedestal';
        const g=foot.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,col=[];
        for(let i=0;i<u.count;i++){const y=p.getY(i),nearCap=Math.abs(n.getY(i))>.93;
          if(nearCap)u.setXY(i,p.getX(i)/.38+.23+b*.11,p.getZ(i)/.31+.17);
          else u.setXY(i,u.getX(i)*4.0+.23+b*.11,y/.31+.17);
          // Real, subtle material staining at the existing flared base
          // edge, not a floating bright or black ring. Geometry unchanged.
          const tone=.93+.07*Math.min(1,Math.max(0,y/.012));col.push(tone,tone,tone);}
        g.setAttribute('color',new T.Float32BufferAttribute(col,3));u.needsUpdate=true;
        if(new URLSearchParams(globalThis.location?.search||'').get('deskStoneUV')!=='legacy'){
          // Grade5 honed-stone maps are calibrated to .42 x .31m.
          // Keep a continuous cylindrical column chart and planar cap
          // charts separate, instead of mixing incompatible UVs at a
          // shared bevel vertex. Use three complete circumferential tiles
          // across the profile's .174–.266m column radii, and true axial
          // meridian length over the flare. The original mesh remains.
          const tileU=.42,tileV=.31,turns=3,profile=g.parameters.points,len=profile.length,arc=[0];
          for(let j=1;j<len;j++)arc.push(arc[j-1]+Math.hypot(profile[j].x-profile[j-1].x,profile[j].y-profile[j-1].y));
          const original=g.index.array,positions=[],normals=[],uvs=[],colors=[],indices=[],lookup=new Map(),
            A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),cross=new T.Vector3();
          for(let i=0;i<original.length;i+=3){
            A.fromBufferAttribute(p,original[i]);B.fromBufferAttribute(p,original[i+1]);C.fromBufferAttribute(p,original[i+2]);
            cross.subVectors(B,A).cross(C.sub(A));
            const planar=cross.lengthSq()<1e-20||Math.abs(cross.y)/Math.sqrt(cross.lengthSq())>.70710678;
            for(let k=0;k<3;k++){const j=original[i+k],key=2*j+Number(planar);let index=lookup.get(key);
              if(index===undefined){
                index=positions.length/3;lookup.set(key,index);
                positions.push(p.getX(j),p.getY(j),p.getZ(j));normals.push(n.getX(j),n.getY(j),n.getZ(j));colors.push(col[j*3],col[j*3+1],col[j*3+2]);
                if(planar)uvs.push(p.getX(j)/tileU+.23+b*.11,p.getZ(j)/tileV+.17);
                else uvs.push(Math.floor(j/len)/g.parameters.segments*turns+.23+b*.11,arc[j%len]/tileV+.17);
              }
              indices.push(index);
            }
          }
          g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
          g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();
        }
      }
      // Retire the damaged monolithic AI reconstruction: use separately
      // grounded, coherent books, papers, lamp and glued wooden model house.
      const Y=.779,coverColors=[0x824033,0xc3b47f,0x59604f,0x9f856c,0x7b6549],paper=S({color:0xe9dfc7,roughness:.96}),edge=M(0xcfc3a6,.94);
      const printed=canvasTex(256,256,(g,w,h)=>{
        g.fillStyle='#ece2cb';g.fillRect(0,0,w,h);g.fillStyle='#847665';
        for(let col=0;col<2;col++)for(let row=0;row<19;row++){let a=22+col*120,b=22+row*10;g.fillRect(a,b,56+((row*17+col*11)%33),1.6);}
        g.fillStyle='#a48d6e';g.fillRect(132,124,100,74);
        g.fillStyle='#e4dcc8';g.fillRect(135,127,94,68);
        g.strokeStyle='#82705b';g.lineWidth=2;
        for(let i=0;i<4;i++){g.strokeRect(146+i*6,151-i*5,40-i*4,34+i*4);}g.beginPath();g.moveTo(138,155);g.lineTo(187,130);g.lineTo(219,155);g.stroke();
      });
      const paperPrint=S({map:printed,roughness:.98,color:0xfff9ec,side:T.DoubleSide});
      function book(x,z,y,w,d,h,col,ry){
        const gr=new T.Group();gr.position.set(x,y+.001,z);gr.rotation.y=ry;gr.name='desktopBoundBook';add(gr);
        roundSlab(w,d,.003,.009,M(col,.83),0,.0015,0,0,gr);
        box(w-.009,h-.006,d-.008,edge,0,h/2,0,0,gr);
        roundSlab(w,d,.003,.009,M(col,.83),0,h-.0015,0,0,gr);
        box(.008,h-.003,d-.006,M(col,.77),-w/2+.004,h/2,0,0,gr);
        for(let i=1;i<Math.min(8,Math.floor(h/.002));i++)box(w-.012,.0008,.0012,M(0xc6b69d,.97),0,i*h/8,d/2-.004,0,gr);
      }
      function openBook(x,z,ry){
        const gr=new T.Group();gr.position.set(x,Y+.001,z);gr.rotation.y=ry;gr.name='desktopOpenBook';add(gr);
        roundSlab(.32,.234,.004,.012,M(0x876b51,.88),0,.002,0,0,gr);
        for(let side of [-1,1]){
          box(.148,.009,.217,edge,side*.081,.007,0,0,gr);
          const g=new T.PlaneGeometry(.151,.224,24,6);g.rotateX(-PI/2);const a=g.attributes.position;
          for(let i=0;i<a.count;i++){let u=(a.getX(i)+.0755)/.151; if(side<0)u=1-u;
             a.setY(i,.012+.012*Math.sin((1-u)*PI*.87)+.002*Math.sin(u*PI*2));}
          g.computeVertexNormals();const me=new T.Mesh(g,paperPrint);me.position.x=side*.078;me.castShadow=true;me.receiveShadow=true;gr.add(me);
          for(let k=1;k<4;k++)box(.144,.0012,.0008,M(0xc6b59c,.96),side*.078,.005+k*.002,.110,0,gr);
        }
        rod([0,.013,-.113],[0,.013,.113],.0016,M(0xb5a287,.91),gr,10);
      }
      openBook(cx-.34,cz-1.04,.13);openBook(cx-.19,cz+.97,-.16);
      for(let k=0;k<5;k++)book(cx+.17+k*.006,cz-.58,Y+k*.022,.19+(k%2)*.026,.27,.022,coverColors[k],(k-2)*.033);
      book(cx+.27,cz-1.13,Y,.18,.26,.016,0xb69f72,-.2);
      for(let i=0;i<4;i++){
        const g=new T.PlaneGeometry(.23,.29,10,8);g.rotateX(-PI/2);const a=g.attributes.position;for(let j=0;j<a.count;j++)a.setY(j,.002*Math.pow((a.getX(j)+.115)/.23,4));g.computeVertexNormals();
        const me=new T.Mesh(g,paperPrint);me.position.set(cx-.35+i*.12,Y+.001+i*.0007,cz-.36+i*.065);me.rotation.y=(i-1)*.15;me.receiveShadow=true;me.castShadow=true;add(me);
      }
      // Real pencils with graphite cones and removable crayons.
      for(let i=0;i<3;i++){const x=cx-.34+i*.033,z=cz-.75+i*.04,ry=.17+i*.13,A=[x,Y+.005,z-.06],B=[x+.12*Math.sin(ry),Y+.005,z+.06];
       const shaft=rod(A,B,.004,M([0xa34129,0xcb8c3c,0x4d534b][i],.83)),tip=rod(B,[B[0]+.012*Math.sin(ry),B[1],B[2]+.012],.0022,M(0x6a4f35,.95));
       // Actual vertex-precise rotated cylinder support (not its loose AABB).
       // Move shaft and its original attached tip together, never the desk.
       const settle=Y-new T.Box3().setFromObject(shaft,true).min.y;shaft.position.y+=settle;tip.position.y+=settle;
      }
      // Two small jade porcelain tea bowls, glazed inside and placed on the slab.
      const ceramic=new T.MeshPhysicalMaterial({color:0x8dafa3,roughness:.20,clearcoat:.72,clearcoatRoughness:.18,envMapIntensity:.83});
      // Both real cup bottoms close at the rotation axis; retain 7mm solid
      // ceramic base and every original rim/side dimension.
      for(let k=0;k<2;k++)lathe([[0,0],[.031,0],[.042,.013],[.054,.038],[.052,.039],[.043,.021],[.027,.007],[0,.007]],ceramic,cx+.35, Y,cz+.08+k*.15,48).name='deskJadeTeaBowl';
      if(new URLSearchParams(globalThis.location?.search||'').get('lamp')!=='0'){
      // Native table lantern: real load-bearing socket and bulb, thin
      // stretched woven shade with an open brass crown, actual inner wire
      // ribs and finished cloth hems. Source lies INSIDE the actual bulb.
      {const lx=cx+.11,lz=cz-.16,lampH=.188,sy=Y+.218,source=new T.Vector3(lx,Y+.300,lz);
      const lamp=new T.Group();lamp.name='deskNativeLantern';add(lamp);
      const redCeramic=M(0x704138,.82,.02,{name:'desk_lantern_satin_fired_ceramic',envMapIntensity:.19});
      cyl(.068,.079,.023,redCeramic,lx,Y+.0115,lz,56,lamp).name='deskLanternFootCeramic';
      cyl(.062,.062,lampH,redCeramic,lx,Y+.106,lz,56,lamp).name='deskLanternCeramicColumn';
      for(let i=0;i<20;i++){let a=i*PI/10;rod([lx+.061*Math.cos(a),Y+.025,lz+.061*Math.sin(a)],[lx+.061*Math.cos(a),Y+.198,lz+.061*Math.sin(a)],.0031,redCeramic,lamp).name='deskLanternGlazedFlute';}
      cyl(.034,.035,.028,bronze,lx,Y+.211,lz,32,lamp).name='deskLanternBrassShoulder';
      const socket=M(0x696059,.88,.16,{name:'desk_lantern_oxidised_socket'});
      cyl(.021,.022,.036,socket,lx,Y+.239,lz,32,lamp).name='deskLanternSocket';
      cyl(.011,.012,.022,bronze,lx,Y+.265,lz,24,lamp).name='deskLanternBulbNeck';
      const bulb=sph(.025,M(0xffe6bf,.64,0,{name:'desk_lantern_opal_bulb_glass',emissive:0xffd5a0,emissiveIntensity:.18,envMapIntensity:.12}),source.x,source.y,source.z,1,1.06,1,lamp);
      bulb.name='deskLanternActualOpalBulb';bulb.castShadow=false;bulb.receiveShadow=false;
      // 80mm repeat, mean ivory, low-contrast fine linen fibres. Real
      // shallow fibre normal rather than embossed plastic stripes.
      const N=384,field=new Float32Array(N*N),tint=new Float32Array(N*N);
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){let u=x/N,v=y/N,k=y*N+x,warp=Math.sin(2*PI*(u*106+.12*Math.sin(v*2*PI*7))),weft=Math.sin(2*PI*(v*100+.10*Math.sin(u*2*PI*9))),n=hsh(x+177,y+263)-.5;field[k]=.000032*warp+.000026*weft+.000018*n;tint[k]=2.5*warp+1.8*weft+4.0*n+3.2*(ns(u,v,7,9,83)-.5);}
      function lampMap(kind){const t=canvasTex(N,N,(g,w,h)=>{const im=g.createImageData(w,h),a=im.data,at=(x,y)=>field[((y+N)%N)*N+(x+N)%N];
       for(let y=0;y<N;y++)for(let x=0;x<N;x++){let k=y*N+x,i=k*4,d=tint[k];if(kind==='color'){a[i]=239+d;a[i+1]=229+d;a[i+2]=207+d*.84;}else if(kind==='normal'){let dx=(at(x+1,y)-at(x-1,y))/(.08/N*2),dy=(at(x,y+1)-at(x,y-1))/(.08/N*2),q=1/Math.hypot(dx,dy,1);a[i]=128-127*dx*q;a[i+1]=128-127*dy*q;a[i+2]=128+127*q;}else a[i]=a[i+1]=a[i+2]=237+d*.7;a[i+3]=255;}g.putImageData(im,0,0);},[1,1]);if(kind!=='color')t.colorSpace=T.NoColorSpace;t.needsUpdate=true;return t;}
      const shadeMat=S({name:'desk_lantern_thin_linen',map:lampMap('color'),normalMap:lampMap('normal'),roughnessMap:lampMap('rough'),color:0xf8f1e5,roughness:.98,side:T.FrontSide,envMapIntensity:.12});shadeMat.normalScale.set(.33,.33);
      const inside=shadeMat.clone();inside.name='desk_lantern_inner_linen';
      // Thin textile diffuse transmission uses the actual existing point
      // source and its physical distance/decay. No fictitious secondary
      // source or opaque bright dot. Effective transmittance 1.8%, with
      // Lambertian redistribution. Outside receives only transmitted light.
      const lampU={epLampPosition:{value:source.clone()},epLampColor:{value:new T.Color(0xffd39a)},epLampPower:{value:2.4},epLampDecay:{value:1.8},epLampRange:{value:4}};
      shadeMat.onBeforeCompile=shader=>{Object.assign(shader.uniforms,lampU);
       shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDeskLanternWorld;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvDeskLanternWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
       shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDeskLanternWorld;uniform vec3 epLampPosition,epLampColor;uniform float epLampPower,epLampDecay,epLampRange;').replace('#include <opaque_fragment>',`vec3 epL=epLampPosition-vDeskLanternWorld;float epD=max(.027,length(epL));vec3 epN=inverseTransformDirection(normal,viewMatrix);float epFacing=max(0.,dot(epN,-normalize(epL)));float epCut=pow(clamp(1.-pow(epD/max(.1,epLampRange),4.),0.,1.),2.);float epTrans=.018*epLampPower*epFacing*epCut/max(.001,pow(epD,epLampDecay))/3.14159265;outgoingLight+=diffuseColor.rgb*epLampColor*epTrans;\n#include <opaque_fragment>`);};
      shadeMat.customProgramCacheKey=()=> 'desk_actual_lantern_thin_transmission_v1';
      // Monotone continuous dome profile. Sixteen cloth panels dip 2.2mm
      // between actual ribs; the circular top/bottom hems stay tensioned.
      const profile=[[.13,0],[.148,.007],[.158,.042],[.151,.089],[.133,.125],[.09,.154],[.036,.165]],slope=i=>(profile[i+1][0]-profile[i][0])/(profile[i+1][1]-profile[i][1]);
      const tangent=i=>i===0?slope(0):i===profile.length-1?slope(i-1):slope(i-1)*slope(i)<=0?0:2*slope(i-1)*slope(i)/(slope(i-1)+slope(i));
      function dome(y){let i=Math.max(0,Math.min(profile.length-2,profile.findIndex(p=>p[1]>=y)-1));if(y>=.165)i=profile.length-2;let a=profile[i],b=profile[i+1],d=b[1]-a[1],u=Math.max(0,Math.min(1,(y-a[1])/d)),u2=u*u,u3=u2*u;
       return Math.min(.158,(2*u3-3*u2+1)*a[0]+(u3-2*u2+u)*d*tangent(i)+(-2*u3+3*u2)*b[0]+(u3-u2)*d*tangent(i+1));}
      const radius=(y,a)=>dome(y)-.0022*(.5-.5*Math.cos(a*16))*Math.pow(Math.max(0,Math.sin(PI*y/.165)),.8),R=96,H=44,th=.00065,P=[],uv=[],idx=[],g=new T.BufferGeometry();
      function ringVertex(y,a,inner){let r=radius(y,a)-(inner?th:0);P.push(r*Math.cos(a),y,r*Math.sin(a));uv.push(a*(.132/.08),y/.08);}
      for(let inside=0;inside<2;inside++){const start=P.length/3,first=idx.length;for(let i=0;i<=H;i++)for(let j=0;j<=R;j++)ringVertex(.165*i/H,2*PI*j/R,inside);
       for(let i=0;i<H;i++)for(let j=0;j<R;j++){let a=start+i*(R+1)+j,b=a+1,c=b+R+1,d=a+R+1;if(!inside)idx.push(a,d,b,b,d,c);else idx.push(a,b,d,b,c,d);}g.addGroup(first,idx.length-first,inside);}
      for(let top of [false,true]){const first=idx.length,start=P.length/3,y=top?.165:0;for(let j=0;j<=R;j++){const a=2*PI*j/R;ringVertex(y,a,0);ringVertex(y,a,1);}
       for(let j=0;j<R;j++){let a=start+j*2,b=a+1,c=a+2,d=a+3;if(top)idx.push(a,b,c,c,b,d);else idx.push(a,c,b,c,d,b);}g.addGroup(first,idx.length-first,1);}
      g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
      const n=g.attributes.normal,layer=(H+1)*(R+1);for(let k=0;k<2;k++)for(let i=0;i<=H;i++){let a=k*layer+i*(R+1),b=a+R,v=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}n.needsUpdate=true;
      const shade=new T.Mesh(g,[shadeMat,inside]);shade.position.set(lx,sy,lz);shade.name='deskLanternShade';shade.castShadow=shade.receiveShadow=true;add(shade,lamp);
      const thread=M(0xbfa787,.96,0,{envMapIntensity:.10}),wire=M(0x897050,.76,.45,{envMapIntensity:.22});
      for(let i=0;i<16;i++){let a=i*PI/8;
       for(const inner of [true,false]){const pts=[];for(let j=0;j<=20;j++){let y=j*.165/20,r=radius(y,a)+(inner?-.0010:.00018);pts.push(new T.Vector3(lx+r*Math.cos(a),sy+y,lz+r*Math.sin(a)));}
        const tube=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),26,inner?.00055:.00032,6,false),inner?wire:thread);tube.name=inner?'deskLanternInteriorWireRib':'deskLanternOuterFineSeam';tube.castShadow=true;add(tube,lamp);}}
      torus(.130-.0003,.00155,thread,lx,sy,lz,PI/2,0,0,lamp).name='deskLanternLowerBoundHem';
      torus(.036-.0003,.0018,bronze,lx,sy+.165,lz,PI/2,0,0,lamp).name='deskLanternTopBrassAperture';
      hooks.deskLamp={group:lamp,shade,bulb,source,bindLight(light){lampU.epLampPosition.value=light.position;lampU.epLampColor.value=light.color;lampU.epLampPower.value=light.intensity;lampU.epLampDecay.value=light.decay;lampU.epLampRange.value=light.distance;}};}
      }else{
      // Ribbed ceramic lamp base, shade frame and warm translucent lantern shade.
      const lx=cx+.11,lz=cz-.16,lampH=.188,redCeramic=M(0x754037,.54,.08);
      cyl(.068,.079,.023,redCeramic,lx,Y+.012,lz,56);cyl(.062,.062,lampH,redCeramic,lx,Y+.106,lz,56);
      for(let i=0;i<20;i++){let a=i*PI/10;rod([lx+.061*Math.cos(a),Y+.025,lz+.061*Math.sin(a)],[lx+.061*Math.cos(a),Y+.198,lz+.061*Math.sin(a)],.0031,redCeramic);}
      cyl(.034,.035,.028,bronze,lx,Y+.211,lz,32);
      const shadeMat=S({map:TX.v6linenColor,color:0xffebce,normalMap:TX.v6linenNormal,roughness:.96,side:T.DoubleSide,emissive:0xe7b47b,emissiveIntensity:.21,envMapIntensity:.26});shadeMat.normalScale.set(.14,.14);
      const profile=[[.036,.165],[.09,.154],[.133,.125],[.151,.089],[.158,.042],[.148,.007],[.13,0]];
      lathe(profile,shadeMat,lx,Y+.218,lz,72).name='deskLanternShade';
      const thread=M(0xc1a78b,.94);
      for(let i=0;i<12;i++){const a=i*PI/6,pts=profile.map(([r,y])=>new T.Vector3(lx+(r+.001)*Math.cos(a),Y+.218+y,lz+(r+.001)*Math.sin(a))),tube=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.0015,6,false),thread);tube.castShadow=true;add(tube);}
      torus(.13,.0025,thread,lx,Y+.219,lz,PI/2,0,0);
      }
      // Coherent timber architectural model (base, columns, beams, joists and rafters).
      const hx=cx+.30,hz=cz+.60,house=new T.Group();house.position.set(hx,Y,hz);house.rotation.y=-.11;house.name='deskArchitecturalTimberModel';add(house);
      const miniWood=M(0xc29764,.87),miniShadow=M(0xa17648,.9),miniLath=M(0xcbb18a,.90);
      box(.43,.017,.48,miniWood,0,.0085,0,0,house);
      for(let x of [-.17,.17])for(let z of [-.19,0,.19])box(.018,.205,.018,miniWood,x,.118,z,0,house);
      for(let x of [-.17,.17]){box(.023,.019,.416,miniShadow,x,.216,0,0,house);box(.016,.014,.395,miniWood,x,.100,0,0,house);}
      for(let z of [-.19,0,.19]){box(.364,.022,.021,miniWood,0,.218,z,0,house);
       rod([-.218,.225,z],[0,.339,z],.008,miniWood,house);rod([0,.339,z],[.218,.225,z],.008,miniWood,house);
       rod([-.166,.218,z],[0,.338,z],.006,miniShadow,house);rod([.166,.218,z],[0,.338,z],.006,miniShadow,house); }
      rod([0,.339,-.22],[0,.339,.22],.009,miniWood,house);
      for(let j=0;j<=11;j++){let z=-.22+j*.04;rod([-.224,.224,z],[0,.343,z],.0042,miniLath,house,8);rod([0,.343,z],[.224,.224,z],.0042,miniLath,house,8);}
      for(let i=0;i<9;i++){let z=-.176+i*.043;box(.006,.101,.006,miniWood,.17,.163,z,0,house);}
      // Leaning book propped against the model frame.
      // Real leaned book: the lower outside edge bears on the tabletop,
      // the upper inside edge bears on the actual west model post (x=-.179).
      // Position in the model's coordinates so the slight house yaw is not
      // ignored; no base penetration or unsupported tilted cuboid.
      const bookTilt=.25,bookHalfH=.0975,bookHalfT=.0135;
      const lean=box(.027,.195,.127,M(0x413d37,.82),0,0,0);lean.name='deskLeanBook';
      house.updateWorldMatrix(true,false);
      lean.position.copy(house.localToWorld(new T.Vector3(-.1787-bookHalfT*Math.cos(bookTilt)-bookHalfH*Math.sin(bookTilt),bookHalfH*Math.cos(bookTilt)+bookHalfT*Math.sin(bookTilt),-.14)));
      lean.quaternion.copy(house.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-bookTilt));
      // Cane chairs with real splayed timber joints, perimeter seat and arm frames.
      const chairWood=S({map:TX.v6oakColor,normalMap:TX.v6oakNormal,roughnessMap:TX.v6oakRough,color:0xa27045,roughness:.76});chairWood.normalScale.set(.31,.31);
      const cane=S({map:TX.v6hessianColor,normalMap:TX.v6hessianNormal,roughnessMap:TX.v6hessianRough,color:0xc49c66,roughness:.91,side:T.DoubleSide});cane.normalScale.set(.52,.52);
      // Optional original open octagonal cane lattice, matching the user's
      // real rattan chair rather than an opaque hessian plane. Actual thin
      // strips alternate over/under; corner bindings create true openings.
      // All load rails, legs, frames and chair placement remain unchanged.
      const actualCane=new URLSearchParams(globalThis.location?.search||'').get('chairCane')==='weave',caneGeoCache=new Map();
      const wovenCane=actualCane?S({name:'chairActualNaturalCane',color:0xd8ba8a,roughness:.88,metalness:0,vertexColors:true,envMapIntensity:.22}):null;
      function makeWovenCane(w,h,parent){
        const key=w.toFixed(6)+':'+h.toFixed(6);let geo=caneGeoCache.get(key);
        if(!geo){
          const nu=Math.round(w/.0148),nv=Math.round(h/.0148),du=w/nu,dv=h/nv,stripW=.0046,thick=.00066,zLift=thick*.5-.000012,d=.00445,ringW=.00200,ringThick=.00055,P=[],C=[],I=[],ends=[];
          const tone=(i,j)=>.91+.075*Math.sin(i*3.17+j*.71)+.035*Math.sin(i*7.19+j*2.47);
          function vertex(x,y,z,c){const i=P.length/3;P.push(x,y,z);C.push(c,c*.985,c*.965);return i;}
          function quad(a,b,c,d){I.push(a,b,c,a,c,d);}
          // Long continuous strips with actual over-under compression at
          // each crossing. Closed rectangular cross-section, two caps.
          function strand(horizontal,j){const n=horizontal?nu:nv,along=horizontal?w:h,across=horizontal?h:w,step=across/(horizontal?nv:nu),offset=-across/2+j*step,sections=[];
            for(let i=0;i<=n;i++){const a=-along/2+i*along/n,z=((i+j)&1?1:-1)*(horizontal?zLift:-zLift),c=tone(j+(horizontal?17:53),i),p=[];
              // Broad paired natural reeds have an actual shallow central
              // pressed seam, not a painted stripe; their bottom stays flat.
              for(const [t,dz,shade] of [[-stripW/2,-thick/2,1],[stripW/2,-thick/2,1],[stripW/2,thick/2,1],[0,thick/2-.00014,.93],[-stripW/2,thick/2,1]])p.push(horizontal?vertex(a,offset+t,z+dz,c*shade):vertex(offset+t,a,z+dz,c*shade));sections.push(p);
              if(i===0||i===n)ends.push(horizontal?[a,offset,z]:[offset,a,z]);
            }
            for(let i=1;i<sections.length;i++){const a=sections[i-1],b=sections[i];for(let j=0;j<a.length;j++){const k=(j+1)%a.length;if(horizontal)quad(a[j],a[k],b[k],b[j]);else quad(a[j],b[j],b[k],a[k]);}}
            const a=sections[0],b=sections.at(-1);for(let k=1;k<a.length-1;k++){if(horizontal)I.push(a[0],a[k+1],a[k],b[0],b[k],b[k+1]);else I.push(a[0],a[k],a[k+1],b[0],b[k+1],b[k]);}
          }
          // Omit redundant strands on the exact outer boundary: the real
          // existing timber frame receives the ends of every interior one.
          for(let j=1;j<nv;j++)strand(true,j);for(let j=1;j<nu;j++)strand(false,j);
          // Actual four bound perimeter reeds overlap the long strand ends;
          // they sit just inside the original timber pocket, not a decal.
          function border(horizontal,side){const along=horizontal?w:h,across=horizontal?h:w,cross=side*(across/2-.0018),bW=.0034,bT=.00072,c=.98,R=[];
            for(const a of [-along/2+.0005,along/2-.0005]){const r=[];for(const [t,z] of [[-bW/2,-bT/2],[bW/2,-bT/2],[bW/2,bT/2],[-bW/2,bT/2]])r.push(horizontal?vertex(a,cross+t,z,c):vertex(cross+t,a,z,c));R.push(r);}
            const [a,b]=R;for(let j=0;j<4;j++){const k=(j+1)%4;if(horizontal)quad(a[j],a[k],b[k],b[j]);else quad(a[j],b[j],b[k],a[k]);}if(horizontal){quad(a[0],a[3],a[2],a[1]);quad(b[0],b[1],b[2],b[3]);}else{quad(a[0],a[1],a[2],a[3]);quad(b[0],b[3],b[2],b[1]);}}
          for(const side of [-1,1]){border(true,side);border(false,side);}

          // Each crossing has a continuous small diamond binding, physically
          // overlapping the long strips at its four cardinal junctions.
          // Combined with the orthogonal strips this forms octagonal holes.
          for(let iy=1;iy<nv;iy++)for(let ix=1;ix<nu;ix++){const x=-w/2+ix*du,y=-h/2+iy*dv,c=tone(ix+109,iy),outer=d+ringW/Math.SQRT2,inner=d-ringW/Math.SQRT2,R=[];
            // Closed rounded-ridge triangular reed profile: its XY footprint
            // and true open holes are exactly the rectangular binding's, but
            // three physical surfaces rather than four reduce triangle cost.
            // A tapered edge is natural flattened reed, not a painted hole.
            for(const [r,z] of [[outer,-ringThick/2],[inner,-ringThick/2],[d,ringThick/2]]){const q=[];for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])q.push(vertex(x+a*r,y+b*r,z,c));R.push(q);}
            const [bo,bi,top]=R;for(let j=0;j<4;j++){const k=(j+1)%4;quad(bo[j],bi[j],bi[k],bo[k]);quad(bo[j],bo[k],top[k],top[j]);quad(bi[j],top[j],top[k],bi[k]);}
          }
          geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.setIndex(I);geo.computeVertexNormals();geo.userData.canePhysical={pitch:[du,dv],stripWidth:stripW,stripThickness:thick,pairedProfile:true,bindingWidth:ringW,bindingThickness:ringThick,bindingProfile:"closed ridge",anchors:ends};caneGeoCache.set(key,geo);
        }
        const mesh=new T.Mesh(geo,wovenCane);mesh.castShadow=mesh.receiveShadow=true;return add(mesh,parent);
      }

      for(const id of ['desk_chair_1','desk_chair_2']){
        const c=ob(id),g=new T.Group();g.position.set(c.x,0,c.z);g.name='realCane_'+id;add(g);
        // Seat height .445m, footprint within original circle at floor.
        for(let x of [-.135,.135])for(let z of [-.145,.145]){
          rod([x,.014,z],[x*.80,.445,z*.84],.022,chairWood,g,10);
          // Solid timber/glide under the tapered leg: real wood-floor
          // contact, not the former 12mm air gap under each chair leg.
          cyl(.021,.023,.018,M(0x493c32,.93),x,.009,z,24,g).name='caneChairGroundGlide';
        }
        for(let z of [-.174,.174])box(.392,.042,.032,chairWood,0,.444,z,0,g);
        for(let x of [-.184,.184])box(.031,.042,.36,chairWood,x,.444,0,0,g);
        if(actualCane){const seatCane=makeWovenCane(.343,.324,g);seatCane.position.set(0,.461,0);seatCane.rotation.x=-PI/2;seatCane.name='caneChairWovenSeat';} // actual 3mm west/east rail engagement, 4mm front/rear
        else plane(.332,.324,cane,0,.461,0,-PI/2,0,0,g);
        // Slightly reclined open back attached to rear legs.
        for(let z of [-.174,.174])rod([.164,.444,z],[.248,.86,z],.022,chairWood,g);
        for(let y of [.57,.85])rod([.164+(y-.444)*.20,y,-.174],[.164+(y-.444)*.20,y,.174],.019,chairWood,g);
        // Panel follows the actual splayed back posts, not a twist about
        // the panel normal (which left the old corner out in space).
        // Engage the inside rail/leg surfaces by 2–4mm, as a bound cane
        // insert, without changing a chair's load frame or envelope.
        const backSlope=new T.Vector3(.084,.416,0).normalize(),backAcross=new T.Vector3(0,0,1);
        const backY=(.5855+.8345)/2,backX=.164+(backY-.444)*.084/.416;
        const backCane=actualCane?makeWovenCane(.309,(.8345-.5855)/backSlope.y,g):plane(.309,(.8345-.5855)/backSlope.y,cane,backX,backY,0,0,0,0,g);
        if(actualCane)backCane.position.set(backX,backY,0);
        backCane.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(backAcross,backSlope,new T.Vector3().crossVectors(backAcross,backSlope)));
        backCane.name='caneChairFittedBackInsert';
        for(let z of [-.177,.177]){rod([-.143,.448,z],[-.13,.63,z],.012,chairWood,g);
          box(.31,.026,.046,chairWood,.023,.648,z,0,g);}
        for(let z of [-.14,.14])rod([-.12,.19,z],[.12,.19,z],.013,chairWood,g);
      }
      // East-wall pendulum clock: wood casing, rim, real pendulum and clear dial.
      const clockG=new T.Group();clockG.position.set(7.949,1.96,-1.55);clockG.rotation.y=-PI/2;clockG.name='deskWallPendulumClock';add(clockG);
      box(.17,.35,.034,M(0x35261b,.68),0,-.218,.018,0,clockG);
      const caseBot=cyl(.085,.085,.035,M(0x35261b,.67),0,-.38,.017,36,clockG);caseBot.rotation.x=PI/2;
      const rimClock=cyl(.225,.225,.067,M(0x31251d,.52),0,0,.017,64,clockG);rimClock.rotation.x=PI/2;
      plane(.425,.425,S({map:clockTex,transparent:true,roughness:.72}),0,0,.054,0,0,0,clockG);
      rod([0,-.165,.041],[0,-.32,.041],.0028,bronze,clockG);
      const pend=cyl(.037,.037,.007,M(0xb58d58,.4,.68),0,-.319,.045,36,clockG);pend.rotation.x=PI/2;
      // Full-size true double door: clear aperture 1500 × 2260mm,
      // 55mm timber frame, 47mm leaves with 3 real hinges each, pull
      // handles, sill clearance, correct inward sweep. No backing panel.
      const dG=new T.Group();dG.position.set(entry.centerX,0,entry.centerZ);dG.rotation.y=-PI/2;dG.name='eastDoubleLeafDoor';add(dG);
      const doorWood=archWood.clone();doorWood.color.setHex(0x9f714b);doorWood.name='deskDoorWood';
      const frameWood=archWood.clone();frameWood.color.setHex(0x735338);frameWood.name='deskDoorFrameWood';
      const metal=M(0x9b8977,.38,.74),plateMat=M(0x635444,.45,.57),stopMat=M(0x4f3c2c,.84);
      const W=entry.clearWidth,H=entry.clearHeight,F=entry.frameWidth,thick=entry.leafThickness,clearSill=.009,
        w=W/2-.029,h=H-.016,hingeZ=entry.centerX-entry.hingeX,leafNodes=[];
      for(const sign of [-1,1]){
        box(F,H+F,.260,frameWood,sign*(W+F)/2,(H+F)/2,-.09,0,dG).name='eastDoorJambTimber';
        // Stop and weather strip belong to frame, not the open throat.
        box(.024,H,.013,stopMat,sign*(W/2-.012),H/2,-.035,0,dG).name='eastDoorJambStop';
        const pivot=new T.Group();pivot.name='eastDoorPivot'+(sign<0?'North':'South');
        pivot.position.set(sign*(W/2-.027),0,hingeZ);dG.add(pivot);leafNodes.push({sign,pivot});
        const cx=-sign*w/2,free=-sign*(w-.010),face=thick/2;
        const leaf=box(w,h,thick,doorWood,cx,clearSill+h/2,0,0,pivot);leaf.name='eastDoorLeafWood';
        // Separate perimeter grain/join lines, physically thin timber panels.
        for(const sgn of [-1,1]){
          box(.019,h-.020,.0028,frameWood,cx+sgn*(w/2-.018),clearSill+h/2,face+.0013,0,pivot).name='eastDoorLeafStile';
          box(w-.022,.020,.0028,frameWood,cx,clearSill+(sgn>0?h-.016:.016),face+.0013,0,pivot).name='eastDoorLeafRail';
        }
        // Each hinge barrel is exactly on the vertical pivot axis; the
        // mounting plates meet the leaf and the frame on the jamb.
        for(const y of [.245,H*.50,H-.243]){
          cyl(.012,.012,.098,metal,0,y,0,24,pivot).name='eastDoorHingeBarrel';
          box(.054,.078,.004,metal,-sign*.026,y,.012,0,pivot).name='eastDoorLeafHingePlate';
          box(.090,.077,.004,metal,sign*(W/2+.005),y,hingeZ,0,dG).name='eastDoorJambHingePlate';
          cyl(.008,.008,.006,plateMat,0,y+.051,0,20,pivot);
        }
        // Paired functional pull handles with actual return posts into
        // both leaf faces. Handles at conventional 1.05m height.
        // Keep the two functional pulls outside the original 226mm motif lobe.
        const hx=-sign*(w-.270);
        for(const side of [-1,1]){
          box(.043,.219,.004,plateMat,hx,1.05,side*(face+.002),0,pivot).name='eastDoorHandleBackplate';
          for(const yy of [.972,1.128])rod([hx,yy,side*(face+.002)],[hx,yy,side*(face+.052)],.009,metal,pivot,18);
          rod([hx,.972,side*(face+.052)],[hx,1.128,side*(face+.052)],.012,metal,pivot,22).name='eastDoorPullHandle';
        }
        box(.003,.042,.029,metal,free,1.02,0,0,pivot).name='eastDoorLatchPlate';
        // Original four-point motif is intentionally split onto the two
        // actual leaves, never hangs across a temporarily open gap.
        // Exact original four-point motif in its original position:
        // height .52m, width .452m, central y=1.05m; two true halves
        // meet on the closed 4mm leaf seam, never a decal across open air.
        const motif=new T.Shape();motif.moveTo(0,.26);motif.quadraticCurveTo(sign*.038,.055,sign*.226,0);motif.quadraticCurveTo(sign*.038,-.055,0,-.26);motif.lineTo(0,.26);
        const motifMesh=new T.Mesh(new T.ExtrudeGeometry(motif,{depth:.0015,bevelEnabled:false}),M(0xe5ddd0,.53,.28));motifMesh.position.set(-sign*w,1.05,face+.002);motifMesh.name='eastDoorSplitMotif';pivot.add(motifMesh);
      }
      box(W+2*F,F,.260,frameWood,0,H+F/2,-.09,0,dG).name='eastDoorFrameHeader';
      // Flush joint, no rail or hidden threshold collider in the opening.
      box(W,.003,.260,M(0x8d8274,.57,.43),0,.0015,-.09,0,dG).name='eastDoorFlushThreshold';
      let actualDoorDegrees=0;
      const setDegrees=deg=>{actualDoorDegrees=Math.max(0,Math.min(entry.maxOpenDegrees??92,Number(deg)||0));const a=actualDoorDegrees*PI/180;for(const {sign,pivot} of leafNodes)pivot.rotation.y=sign*a;dG.userData.openDegrees=actualDoorDegrees;dG.updateMatrixWorld(true);return actualDoorDegrees;};
      dG.userData.entryMetrics={center:[entry.centerX,entry.centerZ],clearWidth:W,clearHeight:H,leafWidth:w,leafThickness:thick,hingeX:entry.hingeX,nominalMaxSwingRadius:Math.hypot(w,.088),defaultDegrees:entry.openDegrees,maxDegrees:entry.maxOpenDegrees??92,clearSill,motifCenter:[entry.centerZ,1.05],motifSize:[.452,.52]};
      setDegrees(entry.openDegrees);hooks.entryDoor={group:dG,leaves:leafNodes.map(o=>o.pivot),setDegrees,getDegrees:()=>actualDoorDegrees,isOpen:()=>actualDoorDegrees>80};
      // Segmented bamboo height-marker pole and nodes at the reference corner.
      const bam=M(0xbf945b,.81),nodeMat=M(0x967049,.87),bx=7.55,bz=-3.86;
      for(let i=0;i<8;i++){cyl(.039-i*.0008,.041-i*.0008,.307,bam,bx,.155+i*.312,bz,28);torus(.041-i*.0008,.0023,nodeMat,bx,.312*(i+1),bz,PI/2,0,0);}
    }


    /* ================= 装饰柜墙（-Z） ================= */
    {
      const con = ob('console');
      const ccx = (con.x0 + con.x1) / 2, cw = con.x1 - con.x0;
      const physicalConsole=new URLSearchParams(globalThis.location?.search||'').get('consoleProps')!=='legacy';
      const cabinetry=archWood.clone();cabinetry.color.setHex(0xa27b59);
      const darkWood=M(0x3a281c,.83);
      // Open shelves at sides, centre flush sliding doors, continuous framed top.
      const z=-4.275,dep=.435,yFloor=.09,carcH=.47,cTop=.575,topSurface=cTop+.035/2,lowerSurface=yFloor+.035/2;
      // Diagnostic: a real inset continuous 5mm levelling board bears
      // the cabinet on the crowns of the wooden floor. The original
      // plinth/props stay exact. Its rear edge clears the existing rear
      // skirting rather than enlarging that old joint's intersection.
      const plinthValues=new URLSearchParams(globalThis.location?.search||'').getAll('consolePlinth');
      const seatedPlinth=physicalConsole&&plinthValues.length===1&&plinthValues[0]==='seated';
      const plinth=box(cw-.09,.07,.345,darkWood,ccx,.04,z-.029);plinth.name='consoleInsetPlinth';
      const leveler=seatedPlinth?box(cw-.13,.005,.28,darkWood,ccx,.0025,z-.015):null;
      if(leveler)leveler.name='consoleInsetPlinthLeveler';
      // Optional fitted rear joinery. Only notch with the existing true
      // leveler: an unsupported 5mm floating plinth must never be created.
      const skirtValues=new URLSearchParams(globalThis.location?.search||'').getAll('consoleSkirting');
      if(leveler&&skirtValues.length===1&&skirtValues[0]==='notched'){
        const boundsInPlinth=o=>{
          o.updateWorldMatrix(true,false);plinth.updateWorldMatrix(true,false);
          const b=new T.Box3(),a=o.geometry.attributes.position,points=[];
          for(let i=0;i<a.count;i++){const q=plinth.worldToLocal(o.localToWorld(new T.Vector3().fromBufferAttribute(a,i)));points.push(q);b.expandByPoint(q);}
          // An exact rectangular source is required; do not infer a
          // cut from a rotated or non-rectangular mesh's loose AABB.
          const rectangular=points.every(q=>[0,1,2].every(i=>Math.min(Math.abs(q.getComponent(i)-b.min.getComponent(i)),Math.abs(q.getComponent(i)-b.max.getComponent(i)))<1e-6));
          return rectangular?b:null;
        };
        plinth.geometry.computeBoundingBox();
        const B=plinth.geometry.boundingBox,S=boundsInPlinth(rearSkirting),L0=boundsInPlinth(leveler),fit=.0005;
        if(S&&L0&&S.min.x<=B.min.x&&S.max.x>=B.max.x&&S.min.z<B.min.z&&S.max.z>B.min.z&&S.max.z+fit<B.max.z&&S.min.y<B.min.y&&S.max.y>B.min.y&&S.max.y+fit<B.max.y&&
          L0.min.z>S.max.z+fit&&L0.max.z<B.max.z&&L0.min.x>B.min.x&&L0.max.x<B.max.x&&Math.abs(L0.max.y-B.min.y)<1e-6){
          const rear=B.min.z,front=B.max.z,bottom=B.min.y,top=B.max.y,zCut=S.max.z+fit,yCut=S.max.y+fit;
          const yz=[[zCut,bottom],[front,bottom],[front,top],[rear,top],[rear,yCut],[zCut,yCut]];
          const section=new T.Shape();yz.forEach(([z,y],i)=>{if(i===0)section.moveTo(-z,y);else section.lineTo(-z,y);});section.closePath();
          const geo=new T.ExtrudeGeometry(section,{depth:B.max.x-B.min.x,bevelEnabled:false,curveSegments:1,steps:1});
          geo.rotateY(PI/2);geo.translate(B.min.x,0,0);geo.computeBoundingBox();
          if(geo.boundingBox.min.distanceTo(B.min)<1e-6&&geo.boundingBox.max.distanceTo(B.max)<1e-6){
            const prior=plinth.geometry;plinth.geometry=geo;prior.dispose();
            plinth.userData.skirtingNotch={clearance:fit,depth:zCut-rear,height:yCut-bottom,sourceSkirtingLocal:[S.min.toArray(),S.max.toArray()],levelerName:leveler.name,visibleEnvelopeUnchanged:true};
          }else geo.dispose();
        }
      }
      box(cw,.035,dep,archWood,ccx,yFloor,z).name='consoleLowerPanel';
      box(cw,.035,dep,archWood,ccx,cTop,z).name='consoleTop';
      box(cw,.47,.022,darkWood,ccx,.33,-4.475).name='consoleBacking';
      const bays=10,bw=cw/bays;
      for(let i=0;i<=bays;i++)box(.031,carcH,dep,archWood,con.x0+i*bw,.328,z).name='consoleDivider';
      for(let i=0;i<bays;i++){let x=con.x0+(i+.5)*bw;
        if(i>=3&&i<=6){
          const m=cabinetry.clone();m.color.multiplyScalar(.92+(i%3)*.04);
          box(bw-.041,.435,.024,m,x,.328,-4.063).name='consoleWoodDoor';
          // A real door pull bears on the leaf face; 0.3mm seat allowance.
          cyl(.011,.011,.007,darkWood,x+bw*.40,.35,physicalConsole?-4.063+.024/2+.007/2-.0003:-4.045,14).rotation.x=PI/2;
        }else{
          box(bw-.032,.022,dep-.035,archWood,x,.311,z-.004);
          for(let k=0;k<5;k++){let h=.14+(k*7%5)*.012;box(.027,h,.13,M([0xbcafa0,0x745f4c,0x555046][k%3],.86),x-.32+k*.034,(physicalConsole ? .311+.022/2 : .323)+h/2,z+.035,(k%3-1)*.025);}
          for(let k=0;k<3;k++)box(.27,.018,.16,M([0xa69e8e,0x606453,0xb8a27d][k],.9),x+.22,(physicalConsole ? lowerSurface+.018/2 : .124)+k*.018,z+.052,.025*k);
        }
      }
      // Diagnostic: original cases and front faces on real independent
      // floor stands, outside the cabinet. Entire stand footprint remains
      // behind the cabinet-front plane; shared layout supplies collision.
      if(physicalConsole&&L.CONSOLE_SPEAKERS?.enabled){
        const st=L.CONSOLE_SPEAKERS;
        for(const x of st.centers){
          const g=new T.Group();g.name='consoleInsetSpeakerStructure';g.position.set(x,window.EP01Story?.floorHeight([x,st.z])??0,st.z);add(g);
          const stand=archWood.clone();stand.color.setHex(0x805d42);
          box(st.baseW,.04,st.baseD,stand,0,.02,0,0,g).name='consoleSpeakerStandBase';
          box(.20,.171,.18,stand,0,.1255,0,0,g).name='consoleSpeakerStandPost';
          box(.35,.026,.28,stand,0,st.topY-.013,0,0,g).name='consoleSpeakerStandTop';
          const cy=st.topY+.53/2;
          box(.32,.53,.24,archWood,0,cy,0,0,g).name='consoleSpeakerCase';
          box(.27,.46,.014,M(0x292827,.96),0,cy,.127,0,g).name='consoleSpeakerGrille';
          for(let dy of [-.082,.098])cyl(.066,.066,.006,M(0x282525,.88),0,cy+dy,.127+.014/2+.006/2-.0002,30,g).rotation.x=PI/2;
        }
      }else{
        // Original console-supported cases, unchanged for normal and
        // legacy diagnostic routes.
        const speakerSeat=physicalConsole?topSurface-(.852-.53/2):0;
        for(let x of [con.x0+.34,con.x1-.32]){box(.32,.53,.24,archWood,x,.852+speakerSeat,-4.32);box(.27,.46,.014,M(0x292827,.96),x,.852+speakerSeat,-4.193);
          for(let yy of [.77,.95]){cyl(.066,.066,.006,M(0x282525,.88),x,yy+speakerSeat,physicalConsole?-4.193+.014/2+.006/2-.0002:-4.182,30).rotation.x=PI/2;}
        }
      }


      // 三幅主画 + 小画（概念图裁切）
      const artFrame = M(0x3d2a19, 0.55, 0.05);
      const art = (tex, w, h, x, y) => {
        // Actual backing and four frame rails. Do not overlay the image on
        // a full coextensive front slab: tiny near planes at metre distance
        // would create false grid/fighting in a review camera.
        box(w+.07,h+.07,.014,artFrame,x,y,-4.481).name='pictureBacking';
        for(let dx of [-1,1])box(.052,h+.104,.040,artFrame,x+dx*(w/2+.025),y,-4.466).name='pictureFrameSide';
        for(let dy of [-1,1])box(w+.004,.052,.040,artFrame,x,y+dy*(h/2+.025),-4.466).name='pictureFrameRail';
        const p=new T.Mesh(new T.PlaneGeometry(w,h),TM(tex,1,1,{roughness:.93,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
        p.position.set(x,y,-4.460);p.name='mountedArtwork_'+tex;add(p);
      };
      art('painting_tiger', 1.42, 1.84, -0.42, 1.68);
      art('painting_chair', 1.24, 1.61, 1.98, 1.66);
      art('painting_kite', 1.15, 1.80, -3.55, 1.60);
      art('painting_rabbit', 0.42, 0.64, -2.51, 1.33);
      art('painting_kids', 0.52, 0.55, -1.92, 1.31);
      art('painting_red', 0.40, 0.47, 0.55, 1.38);
      art('painting_redround', 0.30, 0.30, 0.95, 1.62);
      art('painting_photo', 0.34, 0.58, 0.95, 1.17);
      // 壁灯（画灯）
      for (const x of [-1.35, 0.72]) {
        box(0.34, 0.035, 0.05, M(0x1d1b1a, 0.4, 0.5), x, 1.62, -4.46);
        const strip = new T.Mesh(new T.BoxGeometry(0.30, 0.012, 0.03), new T.MeshBasicMaterial({ color: 0xffdfa4 }));
        strip.position.set(x, 1.60, -4.455); add(strip);
      }
      // 柜上摆件（花瓶/陶罐/书）
      const deco = [
        [-4.85, 0.14, 0.24, 0xc9b28a], [-4.35, 0.20, 0.34, 0xd8b7b0], [-3.82, 0.12, 0.16, 0x8a4a3a],
        [-3.18, 0.15, 0.28, 0xe2d2b0], [-2.85, 0.10, 0.14, 0xb04a3a], [-1.15, 0.18, 0.30, 0x9a5a42],
        [-0.72, 0.12, 0.16, 0xe3d9c2], [0.62, 0.16, 0.26, 0xd9c39c], [1.28, 0.12, 0.18, 0xb54a36],
        [2.58, 0.16, 0.30, 0xcab48c], [3.05, 0.12, 0.20, 0xe0d4ba], [3.60, 0.18, 0.34, 0x8f5a3c]
      ];
      if(physicalConsole){
        // Preserve the original decorated order and resolve only the two
        // end vessels which would otherwise intersect the actual right case.
        // Their full widest radii keep a 10mm dry clearance from each other
        // and from the 320mm-wide speaker, without moving the speaker.
        const last=deco[deco.length-1],prev=deco[deco.length-2],speakerLeft=con.x1-.32-.32/2;
        last[0]=Math.min(last[0],speakerLeft-last[1]-.010);
        prev[0]=Math.min(prev[0],last[0]-last[1]-prev[1]-.010);
      }
      for (const [x, r, h, col] of deco) {
        const exterior=[[0.001,0],[r*.6,0],[r,h*.28],[r*.9,h*.72],[r*.55,h*.94],[r*.6,h]];
        let profile=exterior,seat=.585,segments=20;
        if(physicalConsole){
          // Real ceramic wall and closed floor. The entire exterior
          // diameter/height profile remains; turn the same profile back from
          // its open rim to the inner floor instead of an invisible backside.
          // 40 segments include every original angular landmark.
          const wall=Math.min(.0045,h*.027),floor=Math.min(.006,h*.045);
          profile=[[0,0],...exterior.slice(1),[r*.6-wall,h],[r*.55-wall,h*.94],[r*.9-wall,h*.72],[r-wall,h*.28],[r*.6-wall,floor],[0,floor]];
          seat=topSurface;segments=40;
        }
        lathe(profile, M(col, 0.6, 0, { envMapIntensity: 0.4 }), x, seat, -4.24, segments);
      }
      // 一摞书
      const bookStackY=physicalConsole?topSurface+.035/2:.60,bookStackStep=physicalConsole ? .035 : .036;
      for (let i = 0; i < 4; i++) box(0.26, 0.035, 0.19, M([0x7a3b2c, 0xd9c9a8, 0x3f5a6a, 0xb08a4a][i], 0.85), -2.02 + (i % 2) * 0.02, bookStackY + i * bookStackStep, -4.25, (i - 1.5) * 0.12);
      for (let i = 0; i < 3; i++) box(0.24, 0.035, 0.18, M([0xd9c9a8, 0x7a3b2c, 0x3f5a6a][i], 0.85), 2.18, bookStackY + i * bookStackStep, -4.25, (i - 1) * 0.1);

      // Floor lamp from the east-wall reference: weighted base, aged brass
      // stem, and actual lampshade with rolled linen hem.
      const fl=ob('floor_lamp'),flBrass=M(0x877252,.50,.62),flBase=M(0x8c8467,.63,.12);
      lathe([[.001,0],[.15,0],[.166,.018],[.165,.12],[.119,.23],[.055,.273],[.043,.306],[.045,.35],[.001,.35]],flBase,fl.x,0,fl.z,48).name='floorLampWeightedBase';
      cyl(.012,.015,1.168,flBrass,fl.x,.928,fl.z,24);cyl(.026,.025,.03,flBrass,fl.x,1.51,fl.z,24);
      const flcloth=S({map:TX.v6linenColor,normalMap:TX.v6linenNormal,color:0xf3dfbe,roughness:.96,side:T.DoubleSide,emissive:0xf6c98c,emissiveIntensity:.13});flcloth.normalScale.set(.13,.13);
      const fls=new T.Mesh(new T.CylinderGeometry(.145,.208,.31,64,14,true),flcloth);fls.position.set(fl.x,1.625,fl.z);fls.castShadow=true;fls.receiveShadow=true;fls.name='floorLampLinenShade';add(fls);
      for(let a of [[.145,1.78],[.208,1.47]])torus(a[0],.0039,M(0xc5aa87,.94),fl.x,a[1],fl.z,PI/2,0,0);
      const bulb=cyl(.037,.044,.095,S({color:0xfff3da,roughness:.3,emissive:0xffe8bc,emissiveIntensity:.8}),fl.x,1.605,fl.z,32);
    }


    /* ================= 入口墙（+Z） ================= */
    {
      // 长凳
      const bench = ob('bench');
      const bcx = (bench.x0 + bench.x1) / 2;
      box(1.58, 0.10, 0.42, M(0x6b4526, 0.8), bcx, 0.40, 4.22);
      box(0.10, 0.36, 0.36, M(0x6b4526, 0.8), bcx - 0.66, 0.18, 4.22);
      box(0.10, 0.36, 0.36, M(0x6b4526, 0.8), bcx + 0.66, 0.18, 4.22);
      box(1.50, 0.075, 0.40, M(0xd8c9ae, 0.92), bcx, 0.485, 4.22);
      box(0.26, 0.17, 0.26, M(0x8a6a44, 0.8), bcx - 0.45, 0.60, 4.22, 0.2); box(0.24, 0.16, 0.24, M(0xe2d4b5, 0.85), bcx + 0.46, 0.595, 4.22, -0.15);
      // Entry storage furniture remains strictly at the measured footprints.
      const bs=ob('blue_shelf'),bbx=(bs.x0+bs.x1)/2,bbw=bs.x1-bs.x0,blue=M(0x6589a1,.68),blueInside=M(0x44647a,.82),Sx=bs.x0,Sy=.64;
      box(bbw-.07,.065,.32,blueInside,bbx,.034,4.30).name='entryBlueCabinetPlinth';
      for(let y of [.084,.65])box(bbw,.035,.363,blue,bbx,y,4.29);
      for(let x of [bs.x0+.018,bs.x1-.018])box(.036,.56,.36,blue,x,.365,4.29);
      box(bbw-.035,.56,.02,blueInside,bbx,.365,4.467);
      for(let i=1;i<4;i++)box(.028,.545,.34,blue,Sx+i*bbw/4,.365,4.286);
      box(bbw/2-.035,.023,.337,blue,Sx+bbw*.50,.372,4.287);
      box(.34,.023,.337,blue,Sx+bbw*.875,.402,4.287);
      const bookCols=[0xc8bfa5,0x8a4637,0x5d7580,0xc0a268,0x5d7355,0x786048],paperEdge=M(0xd4c4a6,.93),thinPage=M(0xa99c87,.96);
      function books(x,y,z,n,step=.037){for(let i=0;i<n;i++){let w=.029+(i%3)*.004,h=.203+(i*7%5)*.019,m=M(bookCols[(i+2)%6],.86);
        box(w,h,.174,m,x+i*step,y+h*.5,z);box(w-.006,h-.011,.003,paperEdge,x+i*step,y+h*.5,z-.087);
        for(let k=0;k<4;k++)box(w-.010,.0009,.0005,thinPage,x+i*step,y+.024+k*(h-.046)/4,z-.089);
      }}
      books(Sx+.083,.102,4.31,6,.035);books(Sx+.62,.39,4.30,3,.037);
      sph(.068,M(0xcb762b,.55),Sx+.465,.45,4.30,1,.95,1);
      lathe([[.001,0],[.035,0],[.052,.050],[.045,.111],[.024,.142],[.026,.160],[.018,.16],[.017,.142]],M(0xf0e1c9,.5),Sx+.494,.102,4.29,32);
      for(let i=0;i<4;i++)box(.21,.020,.17,M(bookCols[i],.86),Sx+.91,.112+i*.019,4.30,(i%2)*.07);
      // Small scale model car: chassis, cab, separate wheels and windows.
      const carX=Sx+.99,carZ=4.31,carY=.388;
      box(.17,.052,.081,M(0xe4dfcc,.59),carX,carY+.034,carZ);
      box(.08,.052,.076,M(0xe7e0d1,.60),carX-.025,carY+.078,carZ);
      box(.058,.032,.002,M(0x4a5051,.4,.1),carX-.025,carY+.079,carZ-.039);
      for(let sx of [-.051,.051])for(let sz of [-.043,.043])cyl(.022,.022,.017,M(0x292b28,.81),carX+sx,carY+.021,carZ+sz,18).rotation.x=PI/2;
      // Potted plants, no spherical cartoon leaves. Curved two-sided leaf veins
      // grow from stems whose bases meet real soil in a ceramic pot.
      function plant(x,y,z,s=1,trailing=false){
       const pot=M(0xb8a38b,.66),soil=M(0x453c32,.98),leafM=[M(0x557847,.82,0,{side:T.DoubleSide}),M(0x3c573b,.86,0,{side:T.DoubleSide}),M(0x6c884d,.83,0,{side:T.DoubleSide})];
       lathe([[.001,0],[.047*s,0],[.060*s,.091*s],[.056*s,.099*s],[.049*s,.095*s],[.045*s,.012*s]],pot,x,y,z,30);
       cyl(.048*s,.048*s,.007*s,soil,x,y+.088*s,z,18);
       for(let i=0;i<13;i++){
         let ang=i*2.39996,l=(.067+(i%4)*.023)*s,h=(.105+(i%5)*.035)*s,A=new T.Vector3(x,y+.09*s,z),B=new T.Vector3(x+Math.cos(ang)*l*.64,y+h,z+Math.sin(ang)*l*.64);
         rod(A.toArray(),B.toArray(),.0014*s,leafM[i%3]);
         let pts=[],indices=[],u=new T.Vector3(Math.cos(ang),.19,Math.sin(ang)),v=new T.Vector3(-Math.sin(ang),0,Math.cos(ang));
         for(let j=0;j<=8;j++){let t=j/8,r=.027*s*Math.sin(t*PI),ctr=B.clone().addScaledVector(u,t*l*.84);ctr.y+=.014*s*Math.sin(PI*t)-.018*s*t*t;
          for(const side of [-1,0,1]){let q=ctr.clone().addScaledVector(v,side*r);q.y-=Math.abs(side)*.005*s*Math.sin(PI*t);pts.push(q.x,q.y,q.z);}
          if(j<8){let p=j*3;for(let k=0;k<2;k++)indices.push(p+k,p+k+3,p+k+1,p+k+1,p+k+3,p+k+4);}
         }
         const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(indices);geo.computeVertexNormals();const me=new T.Mesh(geo,leafM[i%3]);me.castShadow=true;me.receiveShadow=true;me.name='botanicalLeaf';add(me);
       }
       if(trailing){let a=[x,y+.14*s,z-.016*s];for(let j=1;j<=6;j++){let b=[x+Math.sin(j*.9)*.019*s,y+.14*s-j*.054*s,z-.02*s-j*.012*s];rod(a,b,.0017*s,leafM[1]);puffR(.031*s,leafM[j%3],...b,.9,.24,1.3,j);a=b;}}
      }
      plant(Sx+.12,.667,4.29,.85);plant(Sx+1.09,.667,4.29,.90,true);plant(Sx+1.25,.425,4.29,.65);
      // Open tubular metal rack; distinct real objects instead of repetitive vases.
      const gs=ob('green_shelf'),gcx=(gs.x0+gs.x1)/2,gw=gs.x1-gs.x0,rz=4.29;
      const chromeRack=M(0xb6b1a6,.26,.78),shelfCols=[0xa14839,0xc39835,0x57779b,0x3f674c,0x3f674c];
      for(let x of [gs.x0+.035,gs.x1-.035])for(let z of [4.13,4.45])cyl(.012,.012,1.94,chromeRack,x,.97,z,16);
      for(let i=0;i<5;i++){let y=.17+i*.414;box(gw,.029,.348,M(shelfCols[i],.65,.18),gcx,y,rz).name='coloredRackShelf';
       for(let x of [gs.x0+.035,gs.x1-.035])box(.017,.020,.322,chromeRack,x,y-.018,rz);}
      const shelfY=i=>.185+i*.414;
      // Stacking red tins + paper lantern, lower rack.
      const red=M(0xa03127,.48,.12),warmPaper=S({color:0xf4dfb4,roughness:.96,emissive:0xcda369,emissiveIntensity:.15});
      for(let i=0;i<3;i++){cyl(.071,.071,.057,red,gcx-.38,shelfY(0)+.0285+i*.057,rz,36);torus(.072,.0024,red,gcx-.38,shelfY(0)+i*.057,rz,PI/2,0,0);}
      const lanternX=gcx+.33,lanternY=shelfY(0)+.103;
      puffR(.105,warmPaper,lanternX,lanternY,rz,.85,1.0,.85);
      for(let i=1;i<12;i++){let v=(i/12-.5)*2,r=.09*Math.sqrt(1-v*v);torus(r,.0013,M(0xc4a782,.91),lanternX,lanternY+v*.103,rz,PI/2,0,0);}
      // Two small red Wellington boots have actual soles and upright shafts.
      for(let i=0;i<2;i++){let x=gcx-.10+i*.10;roundSlab(.081,.138,.02,.022,red,x,shelfY(0)+.01,rz-.010);
        puffR(.05,red,x,shelfY(0)+.04,rz-.019,.75,.6,1.32);lathe([[.03,0],[.039,.024],[.032,.089],[.041,.16],[.036,.165],[.030,.155]],red,x,shelfY(0)+.02,rz+.014,32);}
      // Amber carafe, melon and mushroom lamp on yellow shelf.
      const amber=S({color:0xa76323,roughness:.29,metalness:.09,transparent:true,opacity:.86,depthWrite:false});
      lathe([[.001,0],[.04,0],[.068,.06],[.060,.102],[.030,.122],[.024,.16],[.024,.188],[.019,.19]],amber,gcx-.34,shelfY(1),rz,48);
      const yellow=M(0xc6a240,.50,.08),ys=shelfY(1);
      sph(.065,M(0xd8ae55,.72),gcx-.015,ys+.062,rz,1,.91,1);
      for(let i=0;i<10;i++)sph(.004,M(0x926927,.82),gcx-.015+Math.cos(i*2.4)*.054,ys+.07+Math.sin(i*.8)*.035,rz+Math.sin(i*2.4)*.046);
      cyl(.049,.054,.012,yellow,gcx+.36,ys+.006,rz,32);cyl(.014,.017,.105,yellow,gcx+.36,ys+.064,rz,24);lathe([[.001,.065],[.057,.046],[.09,.008],[.091,0]],yellow,gcx+.36,ys+.117,rz,48);
      // Recognisable tabletop clock, white mug, film camera and book stack.
      const cy=shelfY(2);roundSlab(.125,.080,.112,.013,M(0x4a5047,.73),gcx-.39,cy+.056,rz);
      plane(.106,.101,S({map:clockTex,roughness:.76,transparent:true}),gcx-.39,cy+.056,rz-.042,0,PI,0);
      const mug=M(0xe6d9bf,.53);lathe([[.001,0],[.035,0],[.040,.075],[.036,.078],[.032,.073],[.030,.008]],mug,gcx-.14,cy,rz,40);
      torus(.023,.006,mug,gcx-.093,cy+.045,rz,0,0,0);
      box(.15,.085,.066,M(0x2b2b29,.63),gcx+.08,cy+.043,rz);
      box(.15,.017,.066,chromeRack,gcx+.08,cy+.086,rz);
      for(let v of [[.034,.018],[.027,.026],[.014,.029]]){const l=cyl(v[0],v[0],.017,M(0x302d2b,.38,.55),gcx+.08,cy+.045,rz-.047-v[1],36);l.rotation.x=PI/2;}
      for(let i=0;i<4;i++)box(.205,.021,.147,M(bookCols[(i+3)%6],.9),gcx+.36,cy+.011+i*.021,rz,(i%2)*.04);
      // Small sculptural bust and a brass mushroom light on the green shelf.
      const gy=shelfY(3),statue=M(0xcfc6b1,.94),sx=gcx-.05;
      roundSlab(.112,.092,.019,.008,statue,sx,gy+.0095,rz);
      puffR(.082,statue,sx,gy+.072,rz,1,.72,.51);cyl(.026,.032,.073,statue,sx,gy+.143,rz,24);
      puffR(.052,statue,sx,gy+.216,rz,.75,1.12,.76);
      for(let i=0;i<8;i++){let a=i*2.4;sph(.014,statue,sx+Math.cos(a)*.034,gy+.25+Math.sin(i*.7)*.012,rz+Math.sin(a)*.032);}
      cyl(.053,.053,.012,chromeRack,gcx+.35,gy+.006,rz,28);cyl(.012,.014,.12,chromeRack,gcx+.35,gy+.066,rz,24);
      lathe([[.001,.075],[.048,.054],[.09,.012],[.092,0]],chromeRack,gcx+.35,gy+.126,rz,44);
      // Left portable arched lamp with its physical carrying handle.
      cyl(.042,.05,.02,chromeRack,gcx-.38,gy+.010,rz,28);puffR(.059,warmPaper,gcx-.38,gy+.088,rz,.88,1, .88);
      const hp=[];for(let j=0;j<=16;j++){let a=PI*j/16;hp.push(new T.Vector3(gcx-.38+.057*Math.cos(a),gy+.12+.069*Math.sin(a),rz));}
      const handle=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hp),28,.0037,8,false),chromeRack);handle.castShadow=true;add(handle);

      // Leather cantilever chair, rounded cushions and continuous steel rails.
      const chairStart=root.children.length;
      const lc=ob('leather_chair'),lea=M(0x292523,.64,.03,{envMapIntensity:.62}),chrome=M(0xb7b6b0,.22,.82,{envMapIntensity:1.1});
      roundSlab(.51,.50,.105,.055,lea,lc.x,.423,lc.z).name='leatherChairSeat';
      const backPanel=roundSlab(.52,.415,.075,.057,lea,lc.x,.69,lc.z+.245);backPanel.rotation.x=PI/2+.15;backPanel.name='leatherChairBack';
      for(let sx of [-.265,.265]){
        const x=lc.x+sx,z=lc.z,pts=[[x,.585,z+.238],[x,.585,z-.220],[x,.565,z-.25],[x,.39,z-.25],[x,.09,z-.25],[x,.033,z-.210],[x,.033,z+.206],[x,.089,z+.248],[x,.56,z+.248]];
        const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),48,.014,14,false),me=new T.Mesh(g,chrome);me.castShadow=true;me.receiveShadow=true;add(me);
        roundSlab(.042,.43,.026,.016,lea,x,.602,z-.015);
        for(let zz of [-.16,.19])roundSlab(.031,.06,.022,.006,M(0x282724,.93),x,.011,z+zz).name='leatherChairGroundGlide';
      }
      root.children.slice(chairStart).forEach(o=>o.userData.southReturn=true);

      // Vintage fibreglass egg chair: a rigid thick outer shell and
      // separate upholstered cushions resting inside. No floating sphere
      // seat or cartoon plastic-ball silhouette.
      {
        const ec=ob('egg_chair'),grp=new T.Group();
        // Its pedestal originally assumed 6mm rug support, but the
        // relocated chair sits on bare boards. Use actual floor height.
        const floorY=window.EP01Story?.floorHeight([ec.x,ec.z])??0;
        grp.position.set(ec.x,floorY-.006,ec.z);grp.rotation.y=-2.74;grp.name='eggChairStructure';add(grp);
        const shellM=new T.MeshPhysicalMaterial({name:'eggChairFibreglassLacquer',color:0xa83f22,roughness:.42,metalness:.02,specularIntensity:.38,clearcoat:.29,clearcoatRoughness:.36,envMapIntensity:.43,side:T.DoubleSide});
        const innerM=new T.MeshPhysicalMaterial({name:'eggChairUpholstery',color:0xb6784f,map:TX.v6hessianColor,normalMap:TX.v6hessianNormal,roughness:.99,specularIntensity:.12,sheen:.16,sheenColor:0xac815f,envMapIntensity:.18,vertexColors:true});
        innerM.normalScale.set(.52,.52);
        // The historical Aarnio-style lounge is a ONE-sided sphere
        // cut, not a tube with both front and back open. Opening axis
        // leans 12 degrees upward; the lower lip is well below the seat.
        const theta=PI*.35,r=.487,ir=r-.021,yg=.612,tilt=12*PI/180;
        const openAxis=new T.Vector3(0,Math.sin(tilt),Math.cos(tilt)),shellRot=PI/2-tilt;
        const outer=new T.Mesh(new T.SphereGeometry(r,84,60,0,PI*2,theta,PI-theta),shellM);
        outer.position.y=yg;outer.rotation.x=shellRot;outer.castShadow=outer.receiveShadow=true;outer.name='eggChairOuterShell';grp.add(outer);
        const shellLining=innerM.clone();shellLining.vertexColors=false;shellLining.side=T.DoubleSide;shellLining.name='eggChairTailoredInnerLining';shellLining.color.setHex(0xa96b43);
        const inner=new T.Mesh(new T.SphereGeometry(ir,84,60,0,PI*2,theta,PI-theta),shellLining);
        inner.position.y=yg;inner.rotation.x=shellRot;inner.castShadow=inner.receiveShadow=true;inner.name='eggChairInnerShell';grp.add(inner);
        // Actual rolled edge joins the two thicknesses around one opening,
        // oriented perpendicular to the reclined opening axis.
        const rimRadius=(r+ir)*.5*Math.sin(theta),rimDepth=(r+ir)*.5*Math.cos(theta),rimCenter=new T.Vector3(0,yg,0).addScaledVector(openAxis,rimDepth);
        const edge=torus(rimRadius,.0135,M(0xbd633c,.61),rimCenter.x,rimCenter.y,rimCenter.z,-tilt,0,0,grp);edge.name='eggCutEdgeRim';
        // Internal rigid seat pan carries load through four shaped braces
        // into the lower sphere. A plush cushion alone cannot float here.
        const panMat=M(0x6a5949,.86),braceMat=M(0x594b40,.64,.23),seatDeckY=.333,seatDeckZ=.040,seatTilt=-.075;
        const joinValues=new URLSearchParams(globalThis.location?.search||'').getAll('eggSeat'),seatJoined=joinValues.length===0||joinValues.length===1&&joinValues[0]==='joined';
        // Manufacturer-style upholstery-wrapped seat pan trim. The real
        // rigid pan and all support geometry are unchanged; its visible
        // narrow fascia is covered by the same woven cabin fabric.
        const panCover=innerM.clone();panCover.name='eggChairUpholsterySeatPanTrim';panCover.vertexColors=false;panCover.color.setHex(0xa96b43);panCover.roughness=.99;
        // Contour the actual seat pan to the inside sphere, rather than
        // shoving a rectangular timber plank through the circular rim.
        // The center height, total soft seat and all 4 load braces stay
        // unchanged. Each tapered corner fits the actual inner shell even
        // at both slab faces, with a small manufacturing clearance.
        const deckShape=new T.Shape(),deckH=.032,safetyRadius=ir-.010,Npan=48;
        const deckMinZ=seatJoined?-.355:-.2575,deckMaxZ=.2575;
        function panHalfWidth(z){
          const ys=[-deckH/2-.001,deckH/2+.001];
          let sq=0;for(const y of ys){
            const Y=seatDeckY+y*Math.cos(seatTilt)-z*Math.sin(seatTilt),
              Z=seatDeckZ+y*Math.sin(seatTilt)+z*Math.cos(seatTilt);
            sq=Math.max(sq,(Y-yg)*(Y-yg)+Z*Z);
          }
          const h=Math.sqrt(Math.max(.002,safetyRadius*safetyRadius-sq));
          // Continuous rounded longitudinal ends, manufactured in one
          // plywood/composite pan with the same .61m max width.
          const end=Math.min(1,(seatJoined?Math.min(z-deckMinZ,deckMaxZ-z):.2575-Math.abs(z))/.045);
          const round=Math.sqrt(Math.max(.002,1-Math.pow(1-Math.max(0,end),2)));
          return Math.min(.305,h)*round;
        }
        const deckStations=[];
        if(seatJoined){ // retain every original front station, extend rear only
          const steps=Math.ceil((-.2575-deckMinZ)/(.515/Npan));
          for(let i=0;i<steps;i++)deckStations.push(deckMinZ+(-.2575-deckMinZ)*i/steps);
        }
        for(let i=0;i<=Npan;i++)deckStations.push(-.2575+.515*i/Npan);
        for(let i=0;i<deckStations.length;i++){
          const z=deckStations[i],x=panHalfWidth(z);
          if(i===0)deckShape.moveTo(x,-z);else deckShape.lineTo(x,-z);
        }
        for(let i=deckStations.length-1;i>=0;i--){const z=deckStations[i];deckShape.lineTo(-panHalfWidth(z),-z);}
        deckShape.closePath();
        const deckGeo=new T.ExtrudeGeometry(deckShape,{depth:deckH-.004,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:3,curveSegments:12});
        deckGeo.rotateX(-PI/2);deckGeo.translate(0,-(deckH-.004)/2,0);
        const deck=new T.Mesh(deckGeo,panCover);deck.position.set(0,seatDeckY,seatDeckZ);deck.rotation.x=seatTilt;deck.castShadow=deck.receiveShadow=true;deck.name='eggChairLoadBearingSeatPan';grp.add(deck);
        const lowerSphere=(x,z)=>yg-Math.sqrt(Math.max(.001,ir*ir-x*x-z*z));
        // Molded, upholstery-faced shell mounting plates. A flat
        // rectangular bracket on a curved sphere had 3 vertices per
        // plate outside the exterior hull, producing triangular black
        // breaks. This closed spherical lens follows the actual lining
        // and is entirely seated behind the interior liner, within the
        // genuine 21mm fibreglass shell. The existing brace ends remain
        // embedded in the mounting lens; no visible loose patch on lining.
        const mountSkin=shellLining.clone();mountSkin.name='eggChairUpholsteryShellMount';mountSkin.vertexColors=false;
        function shellMount(x,z){
          const n=new T.Vector3(x,lowerSphere(x,z)-yg,z).normalize(),u=new T.Vector3(0,0,1).cross(n).normalize(),v=n.clone().cross(u).normalize(),
            c=new T.Vector3(0,yg,0),N=40,P=[],UV=[],IX=[];
          for(const side of [0,1]){
            const radius=side?ir+.010:ir+.00065,off=P.length/3,mid=c.clone().addScaledVector(n,radius);P.push(...mid.toArray());UV.push(.5,.5);
            for(let i=0;i<N;i++){
              const a=i/N*PI*2,vec=n.clone().addScaledVector(u,.080*Math.cos(a)).addScaledVector(v,.058*Math.sin(a)).normalize(),q=c.clone().addScaledVector(vec,radius);
              P.push(...q.toArray());UV.push(.5+.5*Math.cos(a),.5+.5*Math.sin(a));
            }
            for(let i=0;i<N;i++){const a=off+1+i,b=off+1+(i+1)%N;if(side)IX.push(off,a,b);else IX.push(off,b,a);}
          }
          const off=N+1;for(let i=0;i<N;i++){const a=1+i,b=1+(i+1)%N;IX.push(a,b,a+off,b,b+off,a+off);}
          const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setIndex(IX);g.computeVertexNormals();
          const plate=new T.Mesh(g,mountSkin);plate.name='eggChairSeatShellMount';plate.castShadow=plate.receiveShadow=true;grp.add(plate);
        }
        for(const x of [-.234,.234])for(const z of [-.145,.145]){
          // Front lower mounts sit farther beneath the pan, leaving the
          // actual load-bearing top points unchanged; diagonal steel braces
          // connect the shell rather than emerge into the visible lining.
          const lowerZ=z>0?.070:z,y0=lowerSphere(x,lowerZ)-.002,y1=seatDeckY-.011+(z-seatDeckZ)*Math.sin(-seatTilt);
          rod([x,y0,lowerZ],[x*.95,y1,z],.019,braceMat,grp,24).name='eggChairSeatLoadBrace';
          shellMount(x,lowerZ);
          box(.078,.014,.055,panCover,x*.95,y1,z,0,grp).name='eggChairSeatPanMount';
        }
        const seat=paddedCushion(.624,.125,.525,innerM,0,.405,.042,0,0,grp,{name:'eggChairSeatCushion',phase:3,ex:.43,ey:.55,ez:.46,uTiles:6,vTiles:3});seat.rotation.x=seatTilt;
        if(seatJoined){
          // Candidate deep lounge rear seat section: original leading lip,
          // sitting crown and front half remain exact; rear foam follows the
          // newly extended, still shell-contoured rigid pan. Retain chair-
          // space height while paying out the seat rear toward the back pad.
          const p=seat.geometry.attributes.position,ct=Math.cos(seatTilt),st=Math.sin(seatTilt),limit=ir-.004;
          grp.updateWorldMatrix(true,true);
          const padRay=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1.1);
          for(let i=0;i<p.count;i++){
            const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=Math.max(0,Math.min(1,(-z-.04)/(.2625-.04)));
            if(u<=0)continue;
            const weight=u*u*(3-2*u);let nz=z-.108*weight,ny=y+(nz-z)*Math.tan(seatTilt);
            let Y=.405+ny*ct-nz*st,Z=.042+ny*st+nz*ct;
            const maxX=Math.sqrt(Math.max(0,limit*limit-(Y-yg)*(Y-yg)-Z*Z)),X=Math.sign(x)*Math.min(Math.abs(x),maxX);
            // The actual extended pan receives the underside of the new
            // rear foam; do not leave the lengthened cushion hovering over
            // it. Fit lower vertices only, retain the visible upper crown,
            // and taper at the natural rounded seam. Respect true shell.
            if(y<-.002){
              padRay.ray.origin.copy(grp.localToWorld(new T.Vector3(X,1,Z)));
              const hit=padRay.intersectObject(deck,false)[0];
              if(hit){
                const panY=grp.worldToLocal(hit.point.clone()).y,lower=Math.max(0,Math.min(1,(-y-.002)/.018));
                const blend=Math.min(1,weight*1.7)*lower*lower*(3-2*lower),floor=yg-Math.sqrt(Math.max(0,limit*limit-X*X-Z*Z));
                Y=Math.max(floor,Y-Math.min(.035,Math.max(0,Y-panY+.0015))*blend);
                ny=(Y-.405)*ct+(Z-.042)*st;nz=-(Y-.405)*st+(Z-.042)*ct;
              }
            }
            p.setXYZ(i,X,ny,nz);
          }
          p.needsUpdate=true;seat.geometry.computeVertexNormals();seat.geometry.computeBoundingBox();seat.geometry.computeBoundingSphere();
          grp.userData.joinedSeatCandidate={rearPayOut:.108,deckMinZ,originalFrontPositionAndUVUnchanged:true};
        }
        const clothQuery=new URLSearchParams(globalThis.location?.search||''),clothUVValues=clothQuery.getAll('eggSeatClothUV');
        if(clothUVValues.length===1&&clothUVValues[0]==='metric'&&clothQuery.get('details')!=='0')eggSeatClothMetricUV(seat.geometry);
        // Real shell-contoured quilted back: posterior surface lies against
        // the interior sphere; variable foam thickness gives lumbar support
        // and a reclined back, rather than a detached vertical cushion.
        const radial=24,angular=88,P=[],UV=[],COL=[],IX=[];
        for(let side of [0,1])for(let j=0;j<=radial;j++)for(let k=0;k<=angular;k++){
          const q=j/radial,a=k*PI*2/angular,
            x=.285*q*Math.cos(a),y=.641+.229*q*Math.sin(a),
            z0=-Math.sqrt(Math.max(.001,ir*ir-x*x-(y-yg)*(y-yg)))+.0018,
            cushion=.023+.102*Math.sqrt(Math.max(0,1-q*q))+.090*Math.exp(-Math.pow((y-.455)/.15,2))*(1-.55*q*q),
            z=z0+(side===0?cushion:0),tone=.97+.025*Math.sin(x*37+y*19);
          P.push(x,y,z);UV.push((x/.57+.5)*5,(y-.41)/.458*4);COL.push(tone,tone,tone);
          if(j<radial&&k<angular){const ix=side*(radial+1)*(angular+1)+j*(angular+1)+k;
            if(side===0)IX.push(ix,ix+angular+1,ix+1,ix+1,ix+angular+1,ix+angular+2);else IX.push(ix,ix+1,ix+angular+1,ix+1,ix+angular+2,ix+angular+1);}
        }
        const layer=(radial+1)*(angular+1);for(let k=0;k<angular;k++){const a=radial*(angular+1)+k,b=a+layer;IX.push(a,a+1,b,a+1,b+1,b);}
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('color',new T.Float32BufferAttribute(COL,3));g.setIndex(IX);g.computeVertexNormals();
        const backMat=innerM.clone();backMat.side=T.DoubleSide;backMat.name='eggChairUpholsteryBack';
        const back=new T.Mesh(g,backMat);back.castShadow=back.receiveShadow=true;back.name='eggChairBackCushion';grp.add(back);
        // Tiny upholstery fastening tabs actually bridge the rear lining.
        for(const x of [-.18,.18])for(const y of [.50,.77]){
          const posterior=(xx,yy)=>-Math.sqrt(Math.max(.001,ir*ir-xx*xx-(yy-yg)*(yy-yg)));
          const z=posterior(x,y),geo=new T.BoxGeometry(.036,.044,.007,4,4,1),p=geo.attributes.position;
          // The original flat 36x44mm tab partly floated across the
          // doubly curved shell/foam. Thermoform the same 7mm tab to
          // the existing liner at each vertex; its center, footprint,
          // upholstery, seat geometry and exterior envelope are unchanged.
          for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+posterior(x+p.getX(i),y+p.getY(i))-z);
          p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
          const tab=new T.Mesh(geo,panMat);tab.position.set(x,y,z+.001);tab.castShadow=tab.receiveShadow=true;tab.name='eggChairBackMount';grp.add(tab);
        }
        grp.userData.ergonomics={outerRadius:r,innerRadius:ir,shellCenterY:yg,openTiltDegrees:12,nominalSeatWidth:.624,nominalSeatDepth:seatJoined?.633:.525,seatPanY:seatDeckY,seatCentroidY:.405,seatPitchDegrees:seatTilt*180/PI,oneOpening:true};
        // The shell is actually held in a metal swivel collar and base.
        lathe([[0,0],[.267,0],[.279,.008],[.268,.023],[.22,.036],[.139,.075],[.12,.10],[0,.10]],shellM,0,.006,0,72,grp).name='eggChairSwivelPedestal';
        cyl(.055,.068,.036,M(0x6a5b4c,.45,.55),0,.113,0,36,grp).name='eggChairBearing';
        // Integrated, smoothly flared pedestal neck. Old flat cylinder
        // crossed the near-pole hull at its bottom corners. This load cup
        // grips the shell slightly above the pole and is hidden by it
        // before reaching its widest section, avoiding a broken flange.
        // The top of the previous load cup sat 3mm through the interior
        // lining and showed an orange circular wound below the seat.
        // Stop 6mm lower, while preserving the bearing and shell contact.
        lathe([[0,0],[.074,0],[.076,.014],[.070,.025],[.073,.036],[.086,.047],[.090,.050],[0,.050]],shellM,0,.093,0,72,grp).name='eggChairIntegratedLoadCup';
      }
      // Real patrol object anchored to the validated swept lane.
      const robot=new T.Group(); robot.name='robotVacuum';
      const vacuumIvory=M(0xe4e0d6,.61,.05),rubber=M(0x303030,.91),sensorMat=M(0x222b2b,.4,.15);
      cyl(.166,.164,.043,vacuumIvory,0,.0355,0,72,robot).name='robotBodyHousing';
      cyl(.164,.166,.012,vacuumIvory,0,.063,0,72,robot);
      torus(.164,.004,rubber,0,.022,0,PI/2,0,0,robot);
      const flowerTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#e0dcd1';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.fillStyle='#a33d31';for(let i=0;i<6;i++){g.save();g.rotate(i*PI/3);g.beginPath();g.ellipse(0,-21,9,22,0,0,2*PI);g.fill();g.restore();}g.beginPath();g.arc(0,0,7,0,2*PI);g.fill();});
      const topDec=new T.Mesh(new T.CircleGeometry(.104,48),S({map:flowerTex,roughness:.66}));topDec.rotation.x=-PI/2;topDec.position.y=.0695;robot.add(topDec);
      for(let x of [-.109,.109]){const w=cyl(.023,.023,.030,rubber,x,.023,0,30,robot);w.rotation.z=PI/2;}
      cyl(.012,.012,.017,rubber,0,.013,-.096,16,robot).rotation.z=PI/2;
      box(.10,.018,.016,sensorMat,0,.037,.161,0,robot);
      for(let x of [-.09,.09])box(.026,.016,.008,sensorMat,x,.041,.136,0,robot).rotation.y=x<0?-.43:.43;
      const brushRoot=new T.Group();brushRoot.name='robotSideBrush';brushRoot.position.set(.092,.005,.091);robot.add(brushRoot);
      cyl(.014,.014,.008,rubber,0,.005,0,22,brushRoot);
      for(let j=0;j<3;j++){let a=j*2*PI/3;for(let k=0;k<4;k++){let b=a+(k-1.5)*.035;rod([.009*Math.cos(a),.002,.009*Math.sin(a)],[.049*Math.cos(b),0,.049*Math.sin(b)],.0014,rubber,brushRoot,6);}}
      hooks.robotBrush=brushRoot;
      const intake=box(.089,.008,.041,rubber,0,.008,-.012,0,robot);intake.name='robotIntake';
      for(let j=0;j<7;j++)box(.080,.002,.002,M(0x63615b,.92),0,.004,-.031+j*.006,0,robot);
      robot.position.set(SSpace.patrol[0][0],0,SSpace.patrol[0][1]); add(robot); hooks.robot=robot;
      // 入口墙挂饰：tapestry / 儿童画 / 棋盘格 / 猫旗
      const hang = (tex, w, h, x, y, rz) => {
        const g = new T.Group(); g.position.set(x, y, 4.455); g.rotation.y = PI;
        const fr = new T.Mesh(new T.BoxGeometry(w + 0.05, h + 0.05, 0.03), M(0x3d2a19, 0.6)); fr.position.z = -0.012; g.add(fr);
        const cv = new T.Mesh(new T.PlaneGeometry(w, h), TM(tex, 1, 1, { roughness: 0.93 })); cv.position.z = 0.012; g.add(cv);
        if (rz) cv.rotation.z = rz; if (rz) fr.rotation.z = rz;
        add(g);
      };
      hang('tapestry', 0.95, 1.02, -4.55, 1.72, 0.10);
      hang('painting_kid', 0.50, 0.77, 2.42, 1.66, 0);
      hang('art_checker', 0.42, 0.42, 1.58, 1.42, 0);
      hang('art_cat', 0.62, 0.66, 3.18, 1.30, -0.05);
    }

    /* ================= 绿垫 / 掌印盒 / 机关（坐标全部读 layout.js） ================= */
    {
      const gm = L.GREEN_MAT;
      let matMesh;
      const M5 = (window.EP01_MODELS || {}).m5;
      if (false && M5 && TX.m5) {   // V3.3 试验：m5 减面后边缘起刺/UV 乱，先退回贴图盒，等重做
        matMesh = buildModelMesh(M5, TX.m5, 0.82);
        matMesh.scale.set(gm.w / (M5.max[0] - M5.min[0]), 1.0, gm.d / (M5.max[1] - M5.min[1]));
        matMesh.rotation.x = -PI / 2;
        matMesh.position.set(gm.x, -M5.min[2], gm.z);
        matMesh.name = 'greenMat'; add(matMesh);
      } else {
        const weave=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#888';g.fillRect(0,0,w,h);for(let i=0;i<w;i+=4){g.fillStyle=i%8?'#a0a0a0':'#747474';g.fillRect(i,0,1,h);g.fillRect(0,i,w,1);}},[gm.w/.035,gm.d/.035]);weave.colorSpace=T.NoColorSpace;
        matMesh=box(gm.w,gm.h,gm.d,S({map:tclone('greenmat',1,1),bumpMap:weave,bumpScale:.0008,roughness:.94,envMapIntensity:.24}),gm.x,gm.h/2,gm.z);
        matMesh.name = 'greenMat';
      }
      hooks.greenMat = matMesh;
      // Reference household red lacquer tin: body open and lid leaning beside it.
      // The actual three slots/six palm sensors remain stage-view's separate
      // millimetre-sized green pad, not these life-size decorative tins.
      const px=L.PALM_BOX.x,pz=L.PALM_BOX.z,lacquer=M(0x742719,.43,.12),inside=M(0x583326,.75),rim=M(0xb68757,.55,.35);
      cyl(.207,.207,.012,lacquer,px-.22,.007,pz,56);
      lathe([[.182,.008],[.209,.008],[.21,.092],[.207,.099],[.199,.101],[.194,.092],[.196,.018]],lacquer,px-.22,0,pz,72).name='openRedTinWall';
      torus(.201,.0038,rim,px-.22,.096,pz,PI/2,0,0);cyl(.194,.194,.01,inside,px-.22,.015,pz,56);
      const contents=M(0xe4d2a6,.97);
      for(let i=0;i<7;i++){let a=i*2.4,r=.042+(i%3)*.047;roundSlab(.079,.046,.019,.007,contents,px-.22+Math.cos(a)*r,.032+(i%2)*.017,pz+Math.sin(a)*r,a).name='foldedTinContents';}
      // Lid is engraved using an original radial ornament, not flattened full reference pixels.
      const lidTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#7e3126';g.fillRect(0,0,w,h);g.translate(w/2,h/2);
        g.strokeStyle='#c49570';g.lineWidth=3;
        for(let r of [85,103,160,183,211,220]){g.beginPath();g.arc(0,0,r,0,2*PI);g.stroke();}
        for(let i=0;i<18;i++){g.save();g.rotate(i*2*PI/18);g.beginPath();g.moveTo(0,-111);g.bezierCurveTo(19,-137,13,-156,0,-178);g.bezierCurveTo(-13,-156,-19,-137,0,-111);g.stroke();g.restore();}
        for(let i=0;i<8;i++){g.save();g.rotate(i*PI/4);g.beginPath();g.ellipse(0,-45,21,42,0,0,2*PI);g.stroke();g.restore();}
      });
      // The original radial artwork is relief in lacquer, not a flat
      // orange sticker. Derive the very same authored motif's 0.22mm
      // rounded embossing and wear from its raster coverage; actual lid
      // volume, rim, support, place and walking envelope are unchanged.
      const lidN=512,art=lidTex.image.getContext('2d').getImageData(0,0,lidN,lidN).data,H=new Float32Array(lidN*lidN),mark=new Float32Array(lidN*lidN),pitch=.388/lidN;
      const lhash=(x,y)=>{let a=Math.imul(x|0,0x45d9f3b)^Math.imul(y|0,0x27d4eb2d);a=Math.imul(a^(a>>>16),0x7feb352d);return((a^(a>>>15))>>>0)/4294967295;};
      const lc=v=>Math.max(0,Math.min(1,v));
      for(let j=0;j<lidN;j++)for(let i=0;i<lidN;i++){let k=j*lidN+i;mark[k]=lc((art[k*4]-126)/70);}
      const get=(a,x,y)=>a[Math.max(0,Math.min(lidN-1,y))*lidN+Math.max(0,Math.min(lidN-1,x))];
      for(let j=0;j<lidN;j++)for(let i=0;i<lidN;i++){const k=j*lidN+i;let v=(4*get(mark,i,j)+get(mark,i-1,j)+get(mark,i+1,j)+get(mark,i,j-1)+get(mark,i,j+1))/8;
        H[k]=.00022*v+.000018*(lhash(i+61,j+19)-.5);}
      function lidFinish(kind){const t=canvasTex(lidN,lidN,(g,w,h)=>{const im=g.createImageData(w,h),p=im.data;
        for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,ix=k*4,relief=mark[k];
          if(kind==='normal'){const dx=(get(H,i+1,j)-get(H,i-1,j))/(2*pitch),dy=(get(H,i,j+1)-get(H,i,j-1))/(2*pitch),l=1/Math.hypot(dx,dy,1);p[ix]=128-127*dx*l;p[ix+1]=128+127*dy*l;p[ix+2]=128+127*l;}
          else{let r=204-36*relief+9*(lhash(i,j)-.5);p[ix]=p[ix+1]=p[ix+2]=r;}p[ix+3]=255;}g.putImageData(im,0,0);});t.colorSpace=T.NoColorSpace;return t;}
      const lidMat=new T.MeshPhysicalMaterial({name:'engravedLacquerTinLid',map:lidTex,normalMap:lidFinish('normal'),roughnessMap:lidFinish('rough'),roughness:.69,metalness:.06,clearcoat:.24,clearcoatRoughness:.39,envMapIntensity:.38});lidMat.normalScale.set(1,1);
      const lid=new T.Group();lid.name='redTinEngravedLid';lid.position.set(px+.182,.063,pz);lid.rotation.z=-.232;add(lid);
      cyl(.202,.202,.020,lacquer,0,0,0,72,lid);
      const top=new T.Mesh(new T.CircleGeometry(.194,72),lidMat);top.name='redTinLacquerEmbossedFace';top.rotation.x=-PI/2;top.position.y=.011;lid.add(top);
      torus(.201,.004,rim,0,.009,0,PI/2,0,0,lid);
    }


    /* A29 adult-cat articulated assembly with matched metre dimensions. */
    {const source=window.EP01RiggedCat;if(!source?.build)throw Error('fixed shortcoat cat loader missing');const C=source.build(T);C.group.position.set(L.POINTS.w_cat.x,0,L.POINTS.w_cat.z);add(C.group);hooks.cat=C.group;hooks.catRig=C;}

    /* Single metric danger decal derived from actual patrol paths. */
    {
      const tex=canvasTex(2048,1152,(c,w,h)=>{
        const to=p=>[(p[0]+8)*w/16,(p[1]+4.5)*h/9];
        const paths=[SSpace.westLoop||SSpace.patrol,SSpace.transfer||[],SSpace.eastLoop||[]];
        function trace(){c.beginPath();for(let path of paths){if(!path.length)continue;let a=to(path[0]);c.moveTo(...a);for(let p of path.slice(1))c.lineTo(...to(p));}}
        const r=SSpace.beltRadius,px=w/16;c.lineCap='round';c.lineJoin='round';
        // Fill once in translucent brown and delineate the swept band's outer edges.
        trace();c.lineWidth=2*r*px;c.strokeStyle='rgba(105,72,45,.13)';c.stroke();
        trace();c.lineWidth=2*r*px;c.strokeStyle='rgba(97,57,35,.82)';c.setLineDash([.09*px,.07*px]);c.stroke();
        c.globalCompositeOperation='destination-out';c.setLineDash([]);trace();c.lineWidth=(2*r-.020)*px;c.strokeStyle='rgba(0,0,0,1)';c.stroke();
        c.globalCompositeOperation='destination-over';trace();c.lineWidth=(2*r-.021)*px;c.strokeStyle='rgba(105,72,45,.11)';c.stroke();c.globalCompositeOperation='source-over';
      });
      const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
      // Use floor and carpet surface decals, rather than a single 10.2mm
      // hovering rectangle that blocks a 30mm person's low hand ray.
      // The same world UV mapping preserves the exact metric patrol border.
      function mark(x,z,w,d,y){
        const decal=plane(w,d,m,x,y,z,-PI/2,0,0),uv=decal.geometry.attributes.uv;
        for(let i=0;i<uv.count;i++){let u=uv.getX(i),v=uv.getY(i);uv.setXY(i,(x+(u-.5)*w+8)/16,1-(z+(.5-v)*d+4.5)/9)}
        uv.needsUpdate=true;decal.name='brownSweptBand';decal.userData.nonSolidDecal=true;decal.receiveShadow=false;return decal;
      }
      mark(0,0,16,9,.00025);mark(-.60,.40,8.45,4.95,.00625);
    }

    /* ================= 接触阴影（AO 贴片）与墙脚暗边 ================= */
    {
      const aoTex = canvasTex(128, 128, (g, w, h) => {
        const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
        grd.addColorStop(0, 'rgba(0,0,0,0.62)'); grd.addColorStop(0.5, 'rgba(0,0,0,0.34)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
      });
      // Keep soft contact marks flush with each actual support. Previously all
      // occupied a 12.5mm high invisible sheet (nearly half a tiny person).
      const ao=(x,z,rx,rz,op)=>{
        const m=new T.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,opacity:op==null?.8:op,polygonOffset:true,polygonOffsetFactor:-1});
        function patch(x0,x1,z0,z1,y){if(x1<=x0||z1<=z0)return;const g=new T.PlaneGeometry(x1-x0,z1-z0),uv=g.attributes.uv;
         for(let i=0;i<uv.count;i++){let xx=x0+uv.getX(i)*(x1-x0),zz=z0+(1-uv.getY(i))*(z1-z0);uv.setXY(i,(xx-(x-rx))/(2*rx),1-(zz-(z-rz))/(2*rz));}
         const me=new T.Mesh(g,m);me.rotation.x=-PI/2;me.position.set((x0+x1)/2,y,(z0+z1)/2);me.name='contactShadowDecal';me.userData.nonSolidDecal=true;add(me);
        }
        const x0=Math.max(-8,x-rx),x1=Math.min(8,x+rx),z0=Math.max(-4.5,z-rz),z1=Math.min(4.5,z+rz),R={x0:-4.825,x1:3.625,z0:-2.075,z1:2.875};
        patch(x0,x1,z0,z1,.00035);patch(Math.max(x0,R.x0),Math.min(x1,R.x1),Math.max(z0,R.z0),Math.min(z1,R.z1),.00635);
      };
      for (const o of L.OBSTACLES) if (o.id.startsWith('sofa_')) ao(o.x, o.z, o.r * 1.10, o.r * 1.10, 0.7);
      ao(-1.62, 0.72, 0.72, 0.72, 0.45);    // glass table
      ao(-0.44, 0.29, 0.68, 0.68, 0.65);    // orange table
      ao(0.94, -1.87, 0.6, 0.6, 0.7); ao(2.12, -0.98, 0.6, 0.6, 0.7);
      ao(2.11, 1.87, 0.78, 0.76, 0.68);     // pink chair
      ao(5.38, 0.52, 1.05, 1.95, 0.6);      // desk
      ao(-0.85, -4.25, 5.2, 0.5, 0.55);     // console
      ao(2.4, 4.3, 0.85, 0.38, 0.55); ao(-1.3, 4.3, 0.75, 0.38, 0.55); ao(-3.4, 4.25, 0.9, 0.38, 0.5); ao(0.5, 3.6, 0.5, 0.5, 0.55); {const ec=ob('egg_chair');ao(ec.x,ec.z,.6,.6,.55);}
      // 墙脚暗边（线性渐变条）
      const baseTex = canvasTex(8, 64, (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = grd; g.fillRect(0, 0, w, h); });
      const wmS = () => new T.MeshBasicMaterial({ map: baseTex, transparent: true, depthWrite: false, opacity: 0.8 });
      for(const pl of [plane(16.2,.45,wmS(),0,.225,-4.492,0,0,0),plane(16.2,.45,wmS(),0,.225,4.492,0,PI,0),plane(entryRough0+4.45,.45,wmS(),7.99,.225,(entryRough0-4.45)/2,0,-PI/2,0),plane(4.49-entryRough1,.45,wmS(),7.99,.225,(4.49+entryRough1)/2,0,-PI/2,0)]){pl.userData.nonSolidDecal=true;pl.name='wallShadowDecal';}
    }

    /* ================= 六个 3cm 小人标记 ================= */
    const people=new T.Group();people.name='EP01NativeCast';add(people);hooks.people=people;
    const cast=window.EP07Characters.create(T);hooks.cast=cast;
    for(const id of ['aye','zhou','cheng','ji','chen','lin']){
      const a=cast.make(id,people);a.name='person_'+id;a.scale.setScalar(.030/cast.profile(id).height);
      a.userData.characterId=id;
    }
    return { root, ceiling, hooks };
  };
})();