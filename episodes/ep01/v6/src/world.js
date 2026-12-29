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

    function photoPart(key,cx,cz,dim,y=0){
      const m=window.EP01_ROOM_PARTS?.[key];
      if(!m||!TX.roomColor)throw Error('missing selected furniture part '+key);
      const mesh=buildModelMesh(m,TX.roomColor,.88);
      mesh.material.normalMap=TX.roomNormal;mesh.material.normalScale.set(.67,.67);
      mesh.material.roughnessMap=TX.roomRough;mesh.material.roughness=.95;
      mesh.material.envMapIntensity=.38;mesh.material.side=T.DoubleSide;
      mesh.scale.set(dim[0]/(m.max[0]-m.min[0]),dim[1]/(m.max[1]-m.min[1]),dim[2]/(m.max[2]-m.min[2]));
      mesh.position.set(cx,y,cz);mesh.name='referencePart_'+key;add(mesh);return mesh;
    }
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

    const marbleTex = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#d8ccb6'; g.fillRect(0, 0, w, h);
      let s = 777; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = 'rgba(150,132,108,' + (0.1 + rnd() * 0.18) + ')'; g.lineWidth = 1 + rnd() * 3;
        g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y);
        for (let k = 0; k < 7; k++) { x += (rnd() - 0.5) * 150; y += 30 + rnd() * 60; g.lineTo(x, y); }
        g.stroke();
      }
      for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(240,232,216,' + (0.05 + rnd() * 0.1) + ')'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 10, 0, 7); g.fill(); }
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
    box(16.3,2.75,.15,M(0x62615d,.97),0,1.375,-4.575);
    const conc=S({map:TX.v6concreteColor,normalMap:TX.v6concreteNormal,roughnessMap:TX.v6concreteRough,roughness:.92,envMapIntensity:.34,color:0xacaba7});conc.normalScale.set(.22,.22);
    for(let i=0;i<8;i++)for(let j=0;j<2;j++){const x=-7+i*2,y=.6875+j*1.375;let m=conc.clone();let v=.86+(i*17+j*11)%13*.011;m.color.setRGB(v,v,v);box(1.995,1.369,.013,m,x,y,-4.497);
      for(let sx of [-1,1])for(let sy of [-1,1]){let hole=cyl(.009,.009,.002,M(0x4a4841,.95),x+sx*.68,y+sy*.43,-4.487,16);hole.rotation.x=PI/2;}
    }
    // 入口墙（+Z，白灰泥）
    box(16.3, 2.75, 0.15, S({ map: plasterTex, roughness: 0.96 }), 0, 1.375, 4.575);
    // 入口墙木格栅段（-2.3..1.1）
    plane(3.4, 2.75, TMb('slats', 4.4, 1.0, { roughness: 0.8 }, 0.012), -0.6, 1.375, 4.492, 0, PI, 0);
    // 书桌墙（+X，混凝土 + 竹藤面）
    box(0.15, 2.75, 9.3, TMb('concrete_wide', 3.9, 1.22, { roughness: 0.93 }, 0.02), 8.075, 1.375, 0);
    plane(9.0, 2.70, TMb('rattan_clean', 6.2, 2.2, { roughness: 0.92, color:0xbab0a2 }, 0.002), 7.992, 1.37, 0, 0, -PI / 2, 0);
    // 窗墙（-X）：带洞 ShapeGeometry，混凝土 UV 以米计（repeat 0.45 ≈ 2.2m 一块）
    {
      const shape = new T.Shape();
      shape.moveTo(-4.65, 0); shape.lineTo(4.65, 0); shape.lineTo(4.65, 2.75); shape.lineTo(-4.65, 2.75); shape.closePath();
      const hole = new T.Path();
      hole.moveTo(-3.42, 0.12); hole.lineTo(1.42, 0.12); hole.lineTo(1.42, 2.40); hole.lineTo(-3.42, 2.40); hole.closePath();
      shape.holes.push(hole);
      const wallMesh = new T.Mesh(new T.ShapeGeometry(shape), S({ map: tclone('concrete_wide', 0.46, 0.46), bumpMap: tclone('concrete_wide', 0.46, 0.46), bumpScale: 0.02, roughness: 0.93, side: T.DoubleSide }));
      wallMesh.rotation.y = -PI / 2; wallMesh.position.set(-8.0, 0, 0);
      wallMesh.castShadow = true; wallMesh.receiveShadow = true; add(wallMesh);
    }
    // 窗框 + 玻璃
    const frameMat = M(0x2b2c2e, 0.45, 0.55);
    box(0.09, 0.07, 4.90, frameMat, -8.005, 2.40, -1.0);
    box(0.09, 0.07, 4.90, frameMat, -8.005, 0.135, -1.0);
    box(0.09, 2.33, 0.07, frameMat, -8.005, 1.265, -3.42);
    box(0.09, 2.33, 0.07, frameMat, -8.005, 1.265, 1.42);
    for (const zz of [-2.22, -1.0, 0.22]) box(0.055, 2.30, 0.055, frameMat, -8.005, 1.265, zz);
    const glassMat = S({ color: 0xd7eaea, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.2 });
    box(0.008, 2.28, 4.80, glassMat, -8.03, 1.26, -1.0);
    // 窗帘（波浪形亚麻）
    (function curtains() {
      const cm = S({ color: 0xdfd2ba, roughness: 0.96, side: T.DoubleSide });
      const mk = (zc, width, height) => {
        const geo = new T.PlaneGeometry(width, height, 56, 1);
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i);
          p.setZ(i, Math.sin(x / width * PI * 2 * 7.5) * 0.05 + Math.sin(x / width * PI * 2 * 3.1 + 1.2) * 0.03);
        }
        geo.computeVertexNormals();
        const me = new T.Mesh(geo, cm);
        me.position.set(-7.62, height / 2 + 0.03, zc); me.rotation.y = PI / 2;
        me.castShadow = true; me.receiveShadow = true; add(me);
      };
      mk(-4.03, 1.05, 2.62); mk(2.02, 1.05, 2.62);
      cyl(0.014, 0.014, 6.9, M(0x2a2724, 0.5, 0.5), -7.62, 2.68, -1.0).rotation.x = PI / 2;
    })();

    /* ================= 天花板光格 ================= */
    {
      const ceilTex=canvasTex(128,128,(g,w,h)=>{
        const grad=g.createRadialGradient(w/2,h/2,8,w/2,h/2,w*.72);grad.addColorStop(0,'#fff7e6');grad.addColorStop(.78,'#f0e4ce');grad.addColorStop(1,'#c7b9a5');g.fillStyle=grad;g.fillRect(0,0,w,h);
      },[8,4]);const ceilGlow=new T.MeshBasicMaterial({map:ceilTex,color:0xffffff,toneMapped:false});
      const cg = plane(16, 9, ceilGlow, 0, 2.745, 0, PI / 2, 0, 0, ceiling); cg.receiveShadow = false;
      const beam = M(0x231d18, 0.55, 0.35);
      for (let i = 1; i < 8; i++) box(0.05, 0.05, 9, beam, -8 + i * 2, 2.72, 0, 0, ceiling);
      for (let j = 1; j < 4; j++) box(16, 0.05, 0.05, beam, 0, 2.72, -4.5 + j * 2.25, 0, ceiling);
      box(16, 0.06, 0.055, beam, 0, 2.72, -4.47, 0, ceiling);
      box(16, 0.06, 0.055, beam, 0, 2.72, 4.47, 0, ceiling);
      box(0.055, 0.06, 9, beam, -7.98, 2.72, 0, 0, ceiling);
      box(0.055, 0.06, 9, beam, 7.98, 2.72, 0, 0, ceiling);
    }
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
      const paving=S({map:TX.oldPlank,normalMap:TX.oldNormal,roughnessMap:TX.oldRough,roughness:.94,color:0xc1bdb3});paving.normalScale.set(.12,.12);
      const concrete=TM('concrete_panel',1,1,{roughness:.94,color:0xe8e7e1});
      const soil=M(0x555341,.97),rock=M(0xb1a99b,.91);
      box(6,.15,9,soil,-11,-.095,-.3,0,garden);
      box(.15,2.70,9,concrete,-13.96,1.35,-.3,0,garden);
      box(5.9,2.5,.15,concrete,-11,1.25,-4.77,0,garden);
      plane(3.1,2.1,TMb('slats',5,1,{roughness:.85},.001),-13.872,1.15,-2.6,0,PI/2,0,garden);
      // Shallow reflecting pond directly outside glass; actual stepping stones.
      box(2.25,.12,5.8,M(0x77776d,.76),-9.19,-.09,-.8,0,garden);
      plane(2.13,5.65,new T.MeshPhysicalMaterial({color:0x737f6f,roughness:.16,metalness:.1,transparent:true,opacity:.82,envMapIntensity:1.4}),-9.19,-.012,-.8,-PI/2,0,0,garden);
      for(let i=0;i<7;i++){const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;for(let k=0;k<p.count;k++){let a=p.getX(k),b=p.getY(k),c=p.getZ(k),j=1+.055*Math.sin(a*19+b*23+c*11+i);p.setXYZ(k,a*j,b*j,c*j)}g.computeVertexNormals();const m=new T.Mesh(g,rock);m.position.set(-9.25+Math.sin(i*1.8)*.23,.055,-3.3+i*.78);m.scale.set(.36,.105,.30);m.castShadow=true;m.receiveShadow=true;garden.add(m);}
      for(let i=0;i<5;i++)box(.86,.035,.61,paving,-11.34,.007,-3.5+i*.76,i*.03,garden);
      // Pine trunk/branches with coherent tapered growth and actual foliage volumes.
      let rng=165;const rnd=()=>((rng=(rng*1664525+1013904223)>>>0)/4294967296);
      const bark=S({map:TX.woodColor,normalMap:TX.oakNormal,color:0x827261,roughness:.94});
      function branch(a,b,r1,r2){const d=new T.Vector3(...b).sub(new T.Vector3(...a));const m=new T.Mesh(new T.CylinderGeometry(r2,r1,d.length(),10),bark);m.position.copy(new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());m.castShadow=true;m.receiveShadow=true;garden.add(m);}
      const trunk=[[-10.63,.03,-2.55],[-10.57,.62,-2.55],[-10.78,1.17,-2.66],[-10.66,1.73,-2.73],[-10.92,2.3,-2.70]];
      for(let i=1;i<trunk.length;i++)branch(trunk[i-1],trunk[i],.12-i*.015,.10-i*.014);
      const foliageGeo=new T.IcosahedronGeometry(1,1),foliageMat=M(0x677b54,.97),fol=new T.InstancedMesh(foliageGeo,foliageMat,1050);const dummy=new T.Object3D();let n=0;
      for(let i=1;i<5;i++)for(let side of [-1,1]){const a=trunk[i],b=[a[0]+(i%2?.45:-.32),a[1]+.12,a[2]+side*(.77-.09*i)];branch(a,b,.035,.012);for(let k=0;k<105;k++){let th=rnd()*PI*2,rr=Math.sqrt(rnd());dummy.position.set(b[0]+Math.cos(th)*rr*.50,b[1]+(rnd()-.5)*.19,b[2]+Math.sin(th)*rr*.61);dummy.scale.set(.05+rnd()*.075,.027+rnd()*.035,.04+rnd()*.065);dummy.rotation.set(rnd(),rnd()*PI,0);dummy.updateMatrix();fol.setMatrixAt(n,dummy.matrix);fol.setColorAt(n,new T.Color().setHSL(.24+rnd()*.045,.20+rnd()*.15,.30+rnd()*.17));n++;}}
      for(let i=0;i<210;i++){let a=rnd()*PI*2,r=.48*Math.sqrt(rnd());dummy.position.set(-11.1+r*Math.cos(a),.13+rnd()*.22,-1.2+r*Math.sin(a));dummy.scale.set(.04+rnd()*.055,.025+rnd()*.035,.04+rnd()*.055);dummy.rotation.set(rnd(),rnd()*PI,0);dummy.updateMatrix();fol.setMatrixAt(n,dummy.matrix);fol.setColorAt(n,new T.Color().setHSL(.23+rnd()*.05,.25+rnd()*.16,.32+rnd()*.14));n++;}fol.count=n;fol.castShadow=true;fol.receiveShadow=true;garden.add(fol);
      for(let i=0;i<14;i++){const x=-12.8+rnd()*2.1,z=-.9+rnd()*5.0;const m=new T.Mesh(new T.IcosahedronGeometry(.15+rnd()*.18,1),rock);m.position.set(x,.055,z);m.scale.set(1,.55,1.2);m.rotation.set(rnd(),rnd(),rnd());m.castShadow=true;garden.add(m);}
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
    

    /* ================= 红沙发（弧形豆形模块，按母图 7 个圆近似） ================= */
    {
      const sofaMesh=photoPart('sofa',-3.50,-.03,[3.04,.75,3.72],-.014);
      const g=sofaMesh.geometry,pp=g.attributes.position,ii=g.index.array,keep=[];for(let k=0;k<ii.length;k+=3){const xyz=[0,0,0];for(let j=0;j<3;j++){let i=ii[k+j];xyz[0]+=pp.getX(i)*sofaMesh.scale.x+sofaMesh.position.x;xyz[1]+=pp.getY(i)*sofaMesh.scale.y+sofaMesh.position.y;xyz[2]+=pp.getZ(i)*sofaMesh.scale.z+sofaMesh.position.z;}const x=xyz[0]/3,y=xyz[1]/3,z=xyz[2]/3;if(x> -4.08&&x< -3.59&&z>.22&&z<.49&&y<.083)continue;keep.push(ii[k],ii[k+1],ii[k+2]);}g.setIndex(keep);
      const supports=L.OBSTACLES.filter(x=>x.id.startsWith('sofa_'));
      for(const o of supports.filter(x=>!['sofa_1','sofa_2'].includes(x.id)))cyl(.033,.037,.04,M(0x3c2c22,.88),o.x,.021,o.z,14);

    }

    /* ================= 茶几区 ================= */
    {
      const ot = ob('orange_table');
      photoPart('orange',ot.x,ot.z,[.99,.57,1.02],.006);

      // 玻璃圆茶几
      const gt = ob('glass_table');
      const glassTop = S({ color: 0xcfe4e4, roughness: 0.03, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
      cyl(gt.r, gt.r, 0.012, glassTop, gt.x, 0.46, gt.z, 44);
      torus(gt.r, 0.007, M(0x9fb2b2, 0.25, 0.6), gt.x, 0.46, gt.z, PI / 2, 0, 0);
      for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + 0.3; cyl(0.011, 0.011, 0.45, M(0x8b8b86, 0.35, 0.55), gt.x + Math.cos(a) * gt.r * 0.66, 0.225, gt.z + Math.sin(a) * gt.r * 0.66, 8); cyl(0.02, 0.02, 0.012, M(0x8b8b86, 0.35, 0.55), gt.x + Math.cos(a) * gt.r * 0.66, 0.008, gt.z + Math.sin(a) * gt.r * 0.66, 10); }
      // 桌上的干花 + 白碗
      cyl(0.055, 0.045, 0.15, S({ color: 0xd8d0bc, roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false }), gt.x - 0.02, 0.545, gt.z - 0.02, 16);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, rr = 0.05 + (i % 4) * 0.03; sph(0.032, M(i % 3 ? 0xf2ead8 : 0xd9c19a, 0.95), gt.x - 0.02 + Math.cos(a) * rr, 0.66 + (i % 5) * 0.022, gt.z - 0.02 + Math.sin(a) * rr, 1, 0.85, 1); }
      lathe([[0.001, 0], [0.09, 0], [0.125, 0.045], [0.13, 0.05], [0.001, 0.05]], M(0xf0e7d4, 0.75), gt.x + 0.02, 0.47, gt.z + 0.14, 26);
      for (let i = 0; i < 3; i++) sph(0.03, M(0xe8832a, 0.6), gt.x + 0.02 + (i - 1) * 0.04, 0.535, gt.z + 0.14 + (i % 2) * 0.03);

      const st=ob('side_table'),fb=ob('fruit_bowl'),pk=ob('pink_chair');
      photoPart('side',st.x,st.z,[.47,.44,.47],.006);
      lathe([[.001,0],[.10,0],[.20,.055],[.203,.065],[.187,.07],[.001,.025]],M(0x29252a,.51,.12),fb.x,.006,fb.z,48);
      for(let i=0;i<9;i++){let a=i*2.399,r=.035+.09*(i%3)/2;sph(.039,M([0xe78a28,0xf29a39,0xe6a448][i%3],.62),fb.x+Math.cos(a)*r,.082+(i%2)*.02,fb.z+Math.sin(a)*r,1,.93,1);}

      const b1=ob('chair_black_1'),b2=ob('chair_black_2');
      photoPart('black1',b1.x,b1.z,[.86,.81,.87],.006);
      photoPart('black2',b2.x,b2.z,[.86,.81,.90],.006);
      photoPart('pink',pk.x,pk.z,[1.06,.78,1.04],.006);
    }

    /* ================= 东墙书桌区 ================= */
    {
      const d = ob('desk');
      const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2, dw = d.x1 - d.x0, dd = d.z1 - d.z0;
      const marbleR = marbleTex.clone(); marbleR.wrapS = marbleR.wrapT = T.RepeatWrapping; marbleR.repeat.set(2, 3); marbleR.needsUpdate = true;
      const stoneMat = S({ map: marbleR, color: 0xcbbda4, roughness: 0.58, envMapIntensity: 0.4 });
      const woodTop=S({map:TX.floorColor,normalMap:TX.oakNormal,roughnessMap:TX.oakRough,roughness:.64,color:0xd5bb99});woodTop.normalScale.set(.26,.26);
      // Real continuous rounded slab, no AI reconstructed underside/holes.
      const shape=new T.Shape(),w=dw/2,h=dd/2,r=.145;
      shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h);shape.lineTo(-w+r,h);shape.quadraticCurveTo(-w,h,-w,h-r);shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h);
      const slab=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.044,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:3,curveSegments:18}),woodTop);
      slab.rotation.x=-PI/2;slab.position.set(cx,.729,cz);slab.castShadow=true;slab.receiveShadow=true;add(slab);
      for(let s of [-1,1])lathe([[0,0],[.247,0],[.27,.014],[.254,.05],[.218,.32],[.173,.70],[.175,.735],[0,.735]],stoneMat,cx,0,cz+s*.79,64);
      const M4=(window.EP01_MODELS||{}).deskDetails;
      if(M4&&TX.m4){const m=buildModelMesh(M4,TX.m4,.72),sc=.78/(.325-.002);m.scale.setScalar(sc);m.rotation.y=PI/2;m.position.set(cx-(M4.min[2]+M4.max[2])*sc/2,-.002*sc,cz+(M4.min[0]+M4.max[0])*sc/2);m.name='referenceDesktopDetails';add(m);}
      // support the small objects with real lamp shade and book leaf volumes
      const lampMat=S({color:0xe3c59b,roughness:.92,emissive:0xe3b67f,emissiveIntensity:.14});
      cyl(.095,.10,.025,M(0x4b3827,.65),cx+.12,.793,cz-.38,32);
      cyl(.027,.035,.16,M(0x4d3522,.6),cx+.12,.88,cz-.38,24);
      const shade=lathe([[.03,.145],[.15,.075],[.17,.01],[.167,0]],lampMat,cx+.12,.91,cz-.38,48);
      // 两把藤编木椅（东侧）
      for (const id of ['desk_chair_1', 'desk_chair_2']) {
        const c = ob(id);
        const wood = M(0x8a5a30, 0.72);
        box(0.44, 0.045, 0.43, wood, c.x, 0.45, c.z);
        const back = box(0.045, 0.44, 0.42, wood, c.x + 0.21, 0.70, c.z); back.rotation.z = -0.12;
        box(0.01, 0.32, 0.32, TM('rattan_clean', 0.5, 0.5, { roughness: 0.9 }), c.x + 0.20, 0.70, c.z).rotation.z = -0.12;
        for (let i = 0; i < 4; i++) cyl(0.016, 0.016, 0.44, M(0x6a4526, 0.75), c.x + (i < 2 ? 0.18 : -0.18), 0.22, c.z + (i % 2 ? 0.18 : -0.18), 6);
        box(0.03, 0.03, 0.36, wood, c.x + (c.x > 6.4 ? 0.2 : -0.2), 0.62, c.z);
      }
      // 东墙挂钟
      const cl = new T.Mesh(new T.PlaneGeometry(0.46, 0.46), S({ map: clockTex, transparent: true, roughness: 0.6 }));
      cl.position.set(7.965, 1.98, -1.55); cl.rotation.y = -PI / 2; add(cl);
      // 东墙南端木门（门扇贴概念图裁切）
      const doorM = TM('door', 1, 1, { roughness: 0.6 });
      const dm = new T.Mesh(new T.PlaneGeometry(1.02, 2.05), doorM); dm.position.set(7.972, 1.025, 3.6); dm.rotation.y = -PI / 2; add(dm);
      box(0.06, 2.12, 0.07, M(0x3a2414, 0.6), 7.95, 1.06, 3.06); box(0.06, 2.12, 0.07, M(0x3a2414, 0.6), 7.95, 1.06, 4.14);
      box(0.06, 0.07, 1.15, M(0x3a2414, 0.6), 7.95, 2.10, 3.6);
      // 竹竿
      cyl(0.036, 0.048, 2.6, M(0xb98f52, 0.75), 7.55, 1.3, -3.86, 12);
    }

    /* ================= 装饰柜墙（-Z） ================= */
    {
      const con = ob('console');
      const ccx = (con.x0 + con.x1) / 2, cw = con.x1 - con.x0;
      box(cw, 0.10, 0.40, M(0x2a2018, 0.75), ccx, 0.05, -4.27);
      box(cw, 0.42, 0.42, M(0x54341e, 0.72), ccx, 0.33, -4.27);
      plane(cw - 0.02, 0.41, TMb('wood_cabinet', 4.4, 1, { roughness: 0.62 }, 0.008), ccx, 0.33, -4.056);
      box(cw + 0.04, 0.045, 0.46, M(0x3a2314, 0.55), ccx, 0.5625, -4.27);
      // 柜门分缝
      for (let i = 1; i < 8; i++) { const x = con.x0 + i * (cw / 8); box(0.012, 0.40, 0.012, M(0x24160d, 0.7), x, 0.33, -4.045); }

      // 三幅主画 + 小画（概念图裁切）
      const artFrame = M(0x3d2a19, 0.55, 0.05);
      const art = (tex, w, h, x, y) => {
        box(w + 0.10, h + 0.10, 0.045, artFrame, x, y, -4.468);
        const p = new T.Mesh(new T.PlaneGeometry(w, h), TM(tex, 1, 1, { roughness: 0.93 }));
        p.position.set(x, y, -4.441); add(p);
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
      for (const [x, r, h, col] of deco) {
        lathe([[0.001, 0], [r * 0.6, 0], [r, h * 0.28], [r * 0.9, h * 0.72], [r * 0.55, h * 0.94], [r * 0.6, h]], M(col, 0.6, 0, { envMapIntensity: 0.4 }), x, 0.585, -4.24, 20);
      }
      // 一摞书
      for (let i = 0; i < 4; i++) box(0.26, 0.035, 0.19, M([0x7a3b2c, 0xd9c9a8, 0x3f5a6a, 0xb08a4a][i], 0.85), -2.02 + (i % 2) * 0.02, 0.60 + i * 0.036, -4.25, (i - 1.5) * 0.12);
      for (let i = 0; i < 3; i++) box(0.24, 0.035, 0.18, M([0xd9c9a8, 0x7a3b2c, 0x3f5a6a][i], 0.85), 2.18, 0.60 + i * 0.036, -4.25, (i - 1) * 0.1);

      // 落地灯（东北角）
      const fl = ob('floor_lamp');
      cyl(0.02, 0.02, 1.45, M(0x8a6a3c, 0.4, 0.6), fl.x, 0.75, fl.z, 10);
      cyl(0.20, 0.22, 0.03, M(0x8a6a3c, 0.4, 0.6), fl.x, 0.015, fl.z, 20);
      const fls = new T.Mesh(new T.CylinderGeometry(0.15, 0.27, 0.34, 22, 1, true), new T.MeshBasicMaterial({ color: 0xffe2aa, side: T.DoubleSide }));
      fls.position.set(fl.x, 1.58, fl.z); add(fls);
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
      // 蓝矮柜
      const bs = ob('blue_shelf'); const bbx = (bs.x0 + bs.x1) / 2; const bbw = bs.x1 - bs.x0;
      const blue = M(0x5f82a0, 0.72);
      box(bbw, 0.045, 0.36, blue, bbx, 0.84, 4.30); box(bbw, 0.045, 0.36, blue, bbx, 0.022, 4.30);
      box(0.04, 0.84, 0.36, blue, bs.x0 + 0.02, 0.42, 4.30); box(0.04, 0.84, 0.36, blue, bs.x1 - 0.02, 0.42, 4.30);
      box(0.03, 0.82, 0.34, blue, bbx - 0.23, 0.42, 4.30); box(0.03, 0.82, 0.34, blue, bbx + 0.23, 0.42, 4.30);
      box(bbw - 0.04, 0.03, 0.34, blue, bbx, 0.44, 4.30);
      box(bbw, 0.84, 0.02, M(0x50708c, 0.75), bbx, 0.42, 4.47);
      // 蓝柜里的书和小物
      const bookCols = [0xd9c9a8, 0x7a3b2c, 0x3f5a6a, 0xb08a4a, 0x4a6a4a, 0x8a5a6a];
      for (let i = 0; i < 10; i++) box(0.035, 0.22 + (i % 3) * 0.03, 0.20, M(bookCols[i % 6], 0.85), bs.x0 + 0.14 + (i % 5) * 0.045, 0.15, 4.27);
      for (let i = 0; i < 4; i++) box(0.035, 0.24, 0.20, M(bookCols[(i + 2) % 6], 0.85), bbx + 0.12 + i * 0.045, 0.58, 4.27);
      sph(0.07, M(0xe07a2a, 0.7), bbx + 0.05, 0.57, 4.27, 1, 1, 1);
      cyl(0.06, 0.05, 0.14, M(0xe7dfcb, 0.7), bbx - 0.30, 0.53, 4.27, 16);
      // 绿植（蓝柜顶）
      cyl(0.06, 0.05, 0.09, M(0x9a5a3c, 0.8), bs.x0 + 0.20, 0.89, 4.30, 14);
      for (let i = 0; i < 7; i++) sph(0.05, M(0x4f7a45, 0.9), bs.x0 + 0.20 + Math.sin(i * 1.9) * 0.07, 1.0 + (i % 3) * 0.06, 4.30 + Math.cos(i * 2.3) * 0.06, 1, 1.3, 1);
      // 绿色金属架（4 柱 5 层）
      const gs = ob('green_shelf'); const gcx = (gs.x0 + gs.x1) / 2; const gw = gs.x1 - gs.x0;
      const metalG = M(0x3c6446, 0.45, 0.45);
      for (const x of [gs.x0 + 0.03, gs.x1 - 0.03]) for (const z of [4.13, 4.45]) cyl(0.014, 0.014, 1.92, metalG, x, 0.96, z, 8);
      const shelfCols = [0xa8342a, 0xd9a02a, 0x3e6a9a, 0x2f5a3a, 0x2f5a3a];
      for (let i = 0; i < 5; i++) box(gw, 0.03, 0.34, M(shelfCols[i], 0.55, 0.2), gcx, 0.19 + i * 0.40, 4.29);
      // 架上物件
      const items = [
        [0, -0.35, 0.026, 0.10, 0xb03a2a], [0, -0.18, 0.026, 0.14, 0xe3dac2], [0, 0.10, 0.030, 0.16, 0xd9b24a], [0, 0.32, 0.026, 0.10, 0x2b2b2b],
        [1, -0.36, 0.032, 0.13, 0x2b2b2b], [1, -0.16, 0.03, 0.16, 0xe8e2d2], [1, 0.12, 0.036, 0.20, 0xd9772a], [1, 0.34, 0.028, 0.10, 0xb03a2a],
        [2, -0.32, 0.05, 0.22, 0x8a5a3c], [2, -0.05, 0.045, 0.16, 0xd8a83a], [2, 0.22, 0.045, 0.26, 0xe8dcb0], [2, 0.40, 0.03, 0.12, 0x3f5a6a],
        [3, -0.30, 0.055, 0.26, 0x9a8a70], [3, -0.05, 0.05, 0.20, 0x2b2b2b], [3, 0.22, 0.05, 0.18, 0xb03a2a], [3, 0.40, 0.04, 0.12, 0xd9c39c]
      ];
      for (const [lvl, dx, r, h, col] of items) {
        lathe([[0.001, 0], [r * 0.6, 0], [r, h * 0.3], [r * 0.85, h * 0.75], [r * 0.5, h]], M(col, 0.55, 0.05), gcx + dx, 0.205 + lvl * 0.40, 4.29, 18);
      }
      // 黑皮椅（金属细框）
      const lc = ob('leather_chair');
      const lea = M(0x1d1b1a, 0.42, 0.05, { envMapIntensity: 0.9 });
      const chrome = M(0xc4c4c4, 0.2, 0.92, { envMapIntensity: 1.2 });
      box(0.52, 0.11, 0.50, lea, lc.x, 0.42, lc.z);
      const bk = box(0.54, 0.42, 0.07, lea, lc.x, 0.68, lc.z + 0.245); bk.rotation.x = -0.16;
      for (const sx of [-0.27, 0.27]) {
        box(0.025, 0.03, 0.50, chrome, lc.x + sx, 0.58, lc.z);
        box(0.025, 0.30, 0.03, chrome, lc.x + sx, 0.44, lc.z + 0.24);
        box(0.025, 0.30, 0.03, chrome, lc.x + sx, 0.44, lc.z - 0.24);
        box(0.025, 0.03, 0.50, chrome, lc.x + sx, 0.03, lc.z);
        box(0.025, 0.26, 0.03, chrome, lc.x + sx, 0.16, lc.z + 0.24);
        box(0.025, 0.26, 0.03, chrome, lc.x + sx, 0.16, lc.z - 0.24);
      }
      // 蛋壳椅（东南角）：球椅——球壳开窗朝房内（-x,-z 方向），内衬橙色，球形坐垫 + 底座
      {
        const ec = ob('egg_chair');
        const grp = new T.Group(); grp.position.set(ec.x, 0, ec.z);
        const shellGeo = new T.SphereGeometry(0.50, 40, 24, 0, PI * 2, PI * 0.30, PI * 0.70);
        const shell = new T.Mesh(shellGeo, M(0xd04f18, 0.42, 0.05, { side: T.DoubleSide }));
        const inner = new T.Mesh(new T.SphereGeometry(0.48, 40, 24, 0, PI * 2, PI * 0.30, PI * 0.70), M(0xe27a3a, 0.75, 0.0, { side: T.BackSide }));
        const cab = new T.Group(); cab.add(shell); cab.add(inner);
        cab.rotation.z = -PI / 2;          // 开窗 +y → +x
        cab.rotation.y = 2.35;             // 再水平转向房内
        cab.position.y = 0.56;
        grp.add(cab);
        const seat = new T.Mesh(new T.SphereGeometry(0.30, 24, 16), M(0xf0a070, 0.92)); seat.scale.set(1, 0.55, 1); seat.position.y = 0.44; grp.add(seat);
        const back = new T.Mesh(new T.SphereGeometry(0.26, 20, 14), M(0xd04f18, 0.85)); back.scale.set(0.9, 1, 0.55); back.position.set(-0.10, 0.66, -0.10); grp.add(back);
        const ped = new T.Mesh(new T.CylinderGeometry(0.17, 0.21, 0.10, 26), M(0xc9491a, 0.5)); ped.position.y = 0.055; grp.add(ped);
        const base = new T.Mesh(new T.CylinderGeometry(0.26, 0.28, 0.025, 28), M(0xc9491a, 0.5)); base.position.y = 0.012; grp.add(base);
        grp.traverse(o => { o.castShadow = true; o.receiveShadow = true; });
        add(grp);
      }
      // Real patrol object anchored to the validated swept lane.
      const robot=new T.Group(); robot.name='robotVacuum';
      cyl(.17,.17,.052,M(0xedeae1,.4,.05),0,.032,0,48,robot);
      cyl(.168,.168,.012,M(0xd8d4c8,.45),0,.062,0,48,robot);
      torus(.158,.008,M(0x292726,.43),0,.026,0,PI/2,0,0,robot);
      torus(.085,.012,M(0xb0463a,.4),0,.069,0,PI/2,0,0,robot);
      cyl(.035,.035,.02,M(0x8a8a86,.35),0,.075,0,24,robot);
      box(.125,.027,.014,M(0x232324,.3),0,.025,.161,0,robot);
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
      // 掌印盒（两只红铁盒，母图量得直径≈0.42）
      for (const dx of [-0.22, 0.22]) {
        cyl(0.21, 0.21, 0.09, M(0x9e2a20, 0.5, 0.1), L.PALM_BOX.x + dx, 0.045, L.PALM_BOX.z, 32);
        cyl(0.19, 0.19, 0.012, M(0xe8dcc0, 0.8), L.PALM_BOX.x + dx, 0.096, L.PALM_BOX.z, 26);
        torus(0.21, 0.008, M(0xd9c9a8, 0.6), L.PALM_BOX.x + dx, 0.09, L.PALM_BOX.z, PI / 2, 0, 0);
        for (let k = 0; k < 6; k++) { const a = k * 1.05, rr = 0.06 + (k % 3) * 0.04; box(0.035, 0.018, 0.035, M(0xf2ead8, 0.9), L.PALM_BOX.x + dx + Math.cos(a) * rr, 0.105, L.PALM_BOX.z + Math.sin(a) * rr, a); }
      }
    }

    /* A29 adult-cat articulated assembly with matched metre dimensions. */
    {const C=(window.EP01RiggedCat||window.EP01Cat).build(T);C.group.position.set(L.POINTS.w_cat.x,0,L.POINTS.w_cat.z);add(C.group);hooks.cat=C.group;hooks.catRig=C;}

    /* Single metric danger decal derived from actual patrol paths. */
    {
      const tex=canvasTex(4096,2304,(c,w,h)=>{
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
      const ao = (x, z, rx, rz, op) => { const m = new T.Mesh(new T.PlaneGeometry(rx * 2, rz * 2), new T.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, opacity: op == null ? 0.8 : op })); m.rotation.x = -PI / 2; m.position.set(x, 0.0125, z); add(m); };
      for (const o of L.OBSTACLES) if (o.id.startsWith('sofa_')) ao(o.x, o.z, o.r * 1.10, o.r * 1.10, 0.7);
      ao(-1.62, 0.72, 0.72, 0.72, 0.45);    // glass table
      ao(-0.44, 0.29, 0.68, 0.68, 0.65);    // orange table
      ao(0.94, -1.87, 0.6, 0.6, 0.7); ao(2.12, -0.98, 0.6, 0.6, 0.7);
      ao(2.11, 1.87, 0.78, 0.76, 0.68);     // pink chair
      ao(5.38, 0.52, 1.05, 1.95, 0.6);      // desk
      ao(-0.85, -4.25, 5.2, 0.5, 0.55);     // console
      ao(2.4, 4.3, 0.85, 0.38, 0.55); ao(-1.3, 4.3, 0.75, 0.38, 0.55); ao(-3.4, 4.25, 0.9, 0.38, 0.5); ao(0.5, 3.6, 0.5, 0.5, 0.55); ao(6.55, 3.55, 0.6, 0.6, 0.55);
      // 墙脚暗边（线性渐变条）
      const baseTex = canvasTex(8, 64, (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = grd; g.fillRect(0, 0, w, h); });
      const wmS = () => new T.MeshBasicMaterial({ map: baseTex, transparent: true, depthWrite: false, opacity: 0.8 });
      plane(16.2, 0.45, wmS(), 0, 0.225, -4.492, 0, 0, 0);
      plane(16.2, 0.45, wmS(), 0, 0.225, 4.492, 0, PI, 0);
      plane(8.98, 0.45, wmS(), 7.99, 0.225, 0, 0, -PI / 2, 0);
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