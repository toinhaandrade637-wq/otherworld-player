import * as THREE from '../../assets/props/vendor/three-r170/three.module.min.js';

const canvas = document.querySelector('#view');
const loading = document.querySelector('#loading');
const hud = document.querySelector('#hud');
const nodeText = document.querySelector('#nodeText');
const locationEl = document.querySelector('#location');
const interactionEl = document.querySelector('#interaction');
const bellState = document.querySelector('#bellState');
const clockEl = document.querySelector('#clock');
const routeEl = document.querySelector('#route');
const meterFill = document.querySelector('#meterFill');
const hint = document.querySelector('#hint');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .86;
renderer.physicallyCorrectLights = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#bfc9c3');
scene.fog = new THREE.FogExp2('#b9c4bf', .0072);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .05, 220);
// EP04 starts at the broadcast room, matching the V2 route plan. The player sees
// the lost-property desk and the first long corridor instead of spawning at the
// final playground bell frame.
camera.position.set(-17, 1.72, 4.15);
let yaw = Math.PI, pitch = -0.04;
const clock = new THREE.Clock();
const world = new THREE.Group();
scene.add(world);

const palette = {
  plaster: new THREE.MeshStandardMaterial({ color: '#d9d5c3', roughness: .88 }),
  plasterShade: new THREE.MeshStandardMaterial({ color: '#b9b6a9', roughness: .95 }),
  tile: new THREE.MeshStandardMaterial({ color: '#dce3dc', roughness: .65 }),
  tileDark: new THREE.MeshStandardMaterial({ color: '#9ca9a0', roughness: .78 }),
  terrazzo: new THREE.MeshStandardMaterial({ color: '#77786f', roughness: .9 }),
  wood: new THREE.MeshStandardMaterial({ color: '#694d36', roughness: .74 }),
  woodLight: new THREE.MeshStandardMaterial({ color: '#a77b4c', roughness: .72 }),
  green: new THREE.MeshStandardMaterial({ color: '#315d50', roughness: .76 }),
  chalk: new THREE.MeshStandardMaterial({ color: '#254a42', roughness: .8 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#a9c4bd', roughness: .38, metalness: .05, transmission: .08, transparent: true, opacity: .9, envMapIntensity: .55 }),
  frame: new THREE.MeshStandardMaterial({ color: '#6d796e', roughness: .58, metalness: .15 }),
  metal: new THREE.MeshStandardMaterial({ color: '#74736b', roughness: .42, metalness: .72 }),
  locker: new THREE.MeshStandardMaterial({ color: '#6e8178', roughness: .72, metalness: .18 }),
  red: new THREE.MeshStandardMaterial({ color: '#a83c2e', roughness: .65 }),
  blue: new THREE.MeshStandardMaterial({ color: '#3e6e91', roughness: .7 }),
  dark: new THREE.MeshStandardMaterial({ color: '#172629', roughness: .92 }),
  black: new THREE.MeshStandardMaterial({ color: '#0d1518', roughness: .8 }),
  foliage: new THREE.MeshStandardMaterial({ color: '#365f43', roughness: .96 }),
  curtain: new THREE.MeshStandardMaterial({ color: '#83aaa1', roughness: .82 }),
  warm: new THREE.MeshStandardMaterial({ color: '#d19057', emissive: '#6a331a', emissiveIntensity: .35, roughness: .42 }),
};

// Self-contained PBR surfaces. Color, roughness and relief maps are generated once and applied
// to real meshes, so the campus reads as worn plaster, glazed tile, terrazzo, wood and oxidized metal.
function canvasMap(canvas, colorSpace = false) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.colorSpace = colorSpace ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return texture;
}
function surfaceTexture(base, fleck, repeatX = 3, repeatY = 3, grid = false, seedStart = 17) {
  const size = 256;
  const colorCanvas = document.createElement('canvas'); colorCanvas.width = colorCanvas.height = size;
  const roughCanvas = document.createElement('canvas'); roughCanvas.width = roughCanvas.height = size;
  const bumpCanvas = document.createElement('canvas'); bumpCanvas.width = bumpCanvas.height = size;
  const color = colorCanvas.getContext('2d'); const rough = roughCanvas.getContext('2d'); const bump = bumpCanvas.getContext('2d');
  color.fillStyle = base; color.fillRect(0, 0, size, size);
  rough.fillStyle = '#d2d2d2'; rough.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080'; bump.fillRect(0, 0, size, size);
  let seed = seedStart >>> 0;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 34; i++) {
    const x = rand() * size; const y = rand() * size; const rx = 8 + rand() * 36; const ry = 4 + rand() * 24;
    color.globalAlpha = .035 + rand() * .10; color.fillStyle = fleck; color.beginPath(); color.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2); color.fill();
    rough.globalAlpha = .06 + rand() * .12; rough.fillStyle = '#555'; rough.beginPath(); rough.ellipse(x, y, rx * 1.2, ry * 1.1, 0, 0, Math.PI * 2); rough.fill();
    bump.globalAlpha = .06 + rand() * .10; bump.fillStyle = rand() > .5 ? '#b8b8b8' : '#555'; bump.beginPath(); bump.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); bump.fill();
  }
  for (let i = 0; i < 2600; i++) {
    const x = rand() * size; const y = rand() * size; const r = .25 + rand() * 1.6;
    color.globalAlpha = .025 + rand() * .12; color.fillStyle = fleck; color.fillRect(x, y, r, r);
    rough.globalAlpha = .04 + rand() * .12; rough.fillStyle = rand() > .5 ? '#555' : '#ececec'; rough.fillRect(x, y, r * 1.6, r * 1.6);
    bump.globalAlpha = .06 + rand() * .15; bump.fillStyle = rand() > .5 ? '#b7b7b7' : '#515151'; bump.fillRect(x, y, r, r);
  }
  for (let i = 0; i < 15; i++) {
    const x = rand() * size; const y = rand() * size;
    color.globalAlpha = .09; color.strokeStyle = '#514b42'; color.lineWidth = .45; color.beginPath(); color.moveTo(x, y); color.lineTo(x + (rand() - .5) * 24, y + 4 + rand() * 22); color.stroke();
    bump.globalAlpha = .16; bump.strokeStyle = '#5b5b5b'; bump.lineWidth = .7; bump.beginPath(); bump.moveTo(x, y); bump.lineTo(x + (rand() - .5) * 24, y + 4 + rand() * 22); bump.stroke();
  }
  if (grid) {
    color.globalAlpha = .28; color.strokeStyle = '#7b8179'; color.lineWidth = 2;
    rough.globalAlpha = .32; rough.strokeStyle = '#595959'; rough.lineWidth = 2;
    bump.globalAlpha = .38; bump.strokeStyle = '#575757'; bump.lineWidth = 2;
    for (let i = 0; i <= size; i += 64) {
      for (const ctx of [color, rough, bump]) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke(); }
    }
  }
  const colorMap = canvasMap(colorCanvas, true); colorMap.repeat.set(repeatX, repeatY);
  const roughnessMap = canvasMap(roughCanvas); roughnessMap.repeat.set(repeatX, repeatY);
  const bumpMap = canvasMap(bumpCanvas); bumpMap.repeat.set(repeatX, repeatY);
  return { colorMap, roughnessMap, bumpMap };
}
function applySurface(material, maps, bumpScale = .04) {
  material.map = maps.colorMap; material.roughnessMap = maps.roughnessMap; material.bumpMap = maps.bumpMap; material.bumpScale = bumpScale; material.needsUpdate = true;
}
applySurface(palette.plaster, surfaceTexture('#d0cbbb', '#70695c', 1.8, 1.8, false, 17), .075); palette.plaster.roughness = .93;
applySurface(palette.plasterShade, surfaceTexture('#aaa69a', '#635e52', 2.1, 2.1, false, 29), .06); palette.plasterShade.roughness = .97;
applySurface(palette.tile, surfaceTexture('#c8d4cc', '#71786e', 4.5, 4.5, true, 41), .038); palette.tile.roughness = .68; palette.tile.clearcoat = .08;
applySurface(palette.tileDark, surfaceTexture('#8b958b', '#4c554e', 4.2, 4.2, true, 53), .045); palette.tileDark.roughness = .82;
applySurface(palette.terrazzo, surfaceTexture('#77766d', '#d4c8aa', 6.5, 6.5, false, 67), .025); palette.terrazzo.roughness = .86;
applySurface(palette.wood, surfaceTexture('#5f4634', '#c39769', 3.2, 1.3, false, 79), .035); palette.wood.roughness = .78;
applySurface(palette.woodLight, surfaceTexture('#967052', '#ddba8a', 3.1, 1.5, false, 83), .03); palette.woodLight.roughness = .72;
applySurface(palette.metal, surfaceTexture('#62645f', '#d0c6ac', 3.5, 3.5, false, 97), .025); palette.metal.roughness = .52; palette.metal.metalness = .72;
applySurface(palette.locker, surfaceTexture('#66786f', '#bcc8bd', 4.8, 2.8, true, 109), .035); palette.locker.roughness = .78; palette.locker.metalness = .12;
applySurface(palette.curtain, surfaceTexture('#83aaa1', '#c7ddd3', 2.2, 4.5, false, 127), .03); palette.curtain.roughness = .9;
applySurface(palette.foliage, surfaceTexture('#2d4f3b', '#122d20', 3.6, 2.8, false, 173), .045); palette.foliage.roughness = .98;
// The facade in the reference is tiled, with warm white glaze and grey grout. Keep a separate material so the interior plaster remains chalky.
const facadeTile = palette.tile.clone();
const facadeMaps = surfaceTexture('#d8d3c4', '#777168', 6.5, 6.5, false, 151);
applySurface(facadeTile, facadeMaps, .026);
facadeTile.color.set('#e0dbcc'); facadeTile.roughness = .64; facadeTile.clearcoat = .08; facadeTile.clearcoatRoughness = .34;
const glassMaps = surfaceTexture('#a9bdb5', '#65726b', 2.6, 1.9, false, 167);
palette.glass.map = glassMaps.colorMap; palette.glass.roughnessMap = glassMaps.roughnessMap; palette.glass.bumpMap = glassMaps.bumpMap; palette.glass.bumpScale = .018;
palette.glass.roughness = .4; palette.glass.clearcoat = .22; palette.glass.clearcoatRoughness = .2; palette.glass.transmission = .16; palette.glass.thickness = .035; palette.glass.ior = 1.48; palette.glass.opacity = .72;
for (const mat of Object.values(palette)) if (mat.isMaterial) mat.needsUpdate = true;

const obstacles = [];
const props = [];
const nodes = [
  { id: 'N01', label: '广播室·失物台', x: -17, z: 4, text: '铜话筒、三件失物、三只喇叭。桌上留一卷蓝带，三格全白。', radius: 4.2 },
  { id: 'N02', label: '直廊·首铃', x: -9, z: 11, text: '门框和地砖接缝形成第一条遮挡线。鞋底声会沿长廊传开。', radius: 3.2 },
  { id: 'N03', label: '首弯·门形浅痕', x: -1, z: 11, text: '点名栏、门把与粉笔窗台。这里是教学楼与两条支路的分叉。', radius: 3.4 },
  { id: 'N04', label: '食堂·旧汤窗', x: 15, z: 17, text: '长桌、旧窗、空台阶。女孩要求从食堂后面走，避开会响的门。', radius: 4.6 },
  { id: 'N05', label: '体育馆·双门', x: 16, z: -8, text: '两扇同样的铁门，门铃只剩两个孔。实墙可以挡住主任的视线。', radius: 4.3 },
  { id: 'N06', label: '北直廊·旧柜区', x: 2, z: 19, text: '柜门只能到楼层。书脊缺口对着柜内，最后一格保持空着。', radius: 3.5 },
  { id: 'N07', label: '西柜·回执纸槽', x: -12, z: 19, text: '两个空圈，留一整行让她自己填。柜面长台可放回执与书。', radius: 3.5 },
  { id: 'N08', label: '窄巷·植物窗', x: -19, z: 23, text: '公告栏、盆栽和饮水机挤成窄巷，转身会碰到墙。', radius: 3.2 },
  { id: 'N09', label: '末端·门框确认位', x: -17, z: 11, text: '女孩要自己扶住广播室门框，说“我到了”。玩家不能替她签收。', radius: 2.8 },
  { id: 'N10', label: '操场·铃架', x: 0, z: -31, text: '第三铃从操场横过来。铃架、跑道和教学楼正立面形成收束镜头。', radius: 6.2 },
];
const routeState = new Map(nodes.map(n => [n.id, 'todo']));
let activeNode = nodes[0], visited = new Set();
let storyElapsed = 0, bellIndex = 0, broadcastUsed = false, broadcastRemaining = 0, girlChoosing = false, finalConfirmed = false;
let rescueHeld = false, rescueProgress = 0, captured = false, girlActor = null, girlTarget = null, statusMessage = '';
let gameStatus = 'playing', heardNoise = false, lastNoiseAt = -Infinity, directorActor = null;
let audioContext = null, ambienceGain = null;
function initAudio() {
  if (audioContext || !window.AudioContext) return;
  audioContext = new AudioContext();
  ambienceGain = audioContext.createGain(); ambienceGain.gain.value = .018; ambienceGain.connect(audioContext.destination);
  const hum = audioContext.createOscillator(); hum.type = 'sine'; hum.frequency.value = 58;
  const filter = audioContext.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 180;
  hum.connect(filter).connect(ambienceGain); hum.start();
}
function playBellSound() {
  if (!audioContext) return;
  const now = audioContext.currentTime;
  for (const [freq, gain] of [[392, .12], [523.25, .08], [784, .045]]) {
    const osc = audioContext.createOscillator(); const amp = audioContext.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now); osc.detune.setValueAtTime(-6, now);
    amp.gain.setValueAtTime(.0001, now); amp.gain.exponentialRampToValueAtTime(gain, now + .025); amp.gain.exponentialRampToValueAtTime(.0001, now + 2.4);
    osc.connect(amp).connect(audioContext.destination); osc.start(now); osc.stop(now + 2.5);
  }
}
function setStatus(message) { statusMessage = message; interactionEl.textContent = message; }
const input = { forward: false, back: false, left: false, right: false };

function box(name, x, y, z, sx, sy, sz, mat, { obstacle = false, cast = true, receive = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  mesh.name = name; mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = receive; world.add(mesh);
  if (obstacle) obstacles.push({ x, z, sx, sz });
  return mesh;
}
function cyl(name, x, y, z, r, h, mat, radial = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, radial), mat);
  mesh.name = name; mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; world.add(mesh); return mesh;
}
function plane(name, x, y, z, sx, sz, mat) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat); mesh.name = name; mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); mesh.receiveShadow = true; world.add(mesh); return mesh;
}
function windowUnit(x, y, z, w = 2.4, h = 1.6, rot = 0, variant = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; world.add(g);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, .055), palette.glass); glass.castShadow = true; g.add(glass);
  for (const xx of [-w / 2, 0, w / 2]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.055, h + .18, .12), palette.frame); f.position.x = xx; g.add(f); }
  for (const yy of [-h / 2, 0, h / 2]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w + .18, .055, .12), palette.frame); f.position.y = yy; g.add(f); }
  // A few windows retain curtains or a partly open sash, breaking the perfect repeated-grid read.
  if (variant % 4 === 0) {
    const curtainMat = palette.curtain.clone(); curtainMat.color.offsetHSL(0, 0, variant % 8 === 0 ? -.035 : .02);
    for (const side of [-1, 1]) {
      const curtain = new THREE.Mesh(new THREE.BoxGeometry(.16, h * .92, .07), curtainMat);
      curtain.position.set(side * (w * .37), 0, -.045); curtain.scale.y = .82 + (variant % 3) * .06; g.add(curtain);
    }
  }
  if (variant % 5 === 0) {
    const sash = new THREE.Mesh(new THREE.BoxGeometry(w * .42, .035, .09), palette.frame);
    sash.position.set((variant % 2 ? -.12 : .12) * w, h * .2, -.07); sash.rotation.z = variant % 2 ? -.07 : .05; g.add(sash);
  }
  return g;
}
function door(x, y, z, w = .9, h = 2.35, rot = 0, color = palette.plasterShade) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; world.add(g);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, .13), color); slab.position.y = h / 2; slab.castShadow = true; g.add(slab);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), palette.metal); knob.position.set(w * .33, h * .47, -.1); g.add(knob);
  return g;
}
function table(x, z, w = 2.1, d = 1.05) {
  box('old-desk', x, .78, z, w, .12, d, palette.woodLight, { cast: true });
  for (const sx of [-w * .38, w * .38]) for (const sz of [-d * .32, d * .32]) box('desk-leg', x + sx, .38, z + sz, .08, .75, .08, palette.metal);
}
function tree(x, z, s = 1) {
  const seed = Math.abs(Math.round(x * 37 + z * 19));
  const drift = (seed % 17) / 17;
  const trunkMat = palette.wood.clone(); trunkMat.color.offsetHSL((drift - .5) * .025, 0, (drift - .5) * .08);
  cyl('tree-trunk', x, 2.1 * s, z, (.22 + drift * .08) * s, 4.2 * s, trunkMat, 12);
  const crowns = [[0, 0, 2.8], [1.45, .35, 2.05], [-1.25, -.25, 2.2], [.55, -1.15, 1.5], [-.7, .95, 1.45], [1.05, -.75, 1.3], [-1.65, .6, 1.25]];
  for (let i = 0; i < crowns.length; i++) {
    const [dx, dz, r] = crowns[i];
    const tones = ['#2d4f3b', '#3a6444', '#426c48', '#284736'];
    const mat = palette.foliage.clone(); mat.color.set(tones[(seed + i * 3) % tones.length]); mat.color.offsetHSL((drift - .5) * .02, 0, (drift - .5) * .05);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(r * s, 20, 14), mat);
    const lean = 1 + (((seed + i * 5) % 9) - 4) * .018;
    leaf.scale.set((1.05 + drift * .18) * lean, .64 + ((seed + i) % 5) * .05, .82 + ((seed + i * 2) % 4) * .05);
    leaf.rotation.set(0, ((seed + i * 7) % 13) * .08, ((seed + i * 11) % 7 - 3) * .035);
    leaf.position.set(x + dx * s + ((seed + i) % 5 - 2) * .08, (4.8 + r * .45) * s + ((seed + i) % 4) * .08, z + dz * s);
    leaf.castShadow = true; leaf.receiveShadow = true; world.add(leaf);
  }
  // Sparse branch arms create an actual canopy support instead of four floating green balls.
  for (const [dx, dy, dz, rot] of [[-.55, 2.9, .05, -.42], [.58, 3.15, -.1, .45]]) {
    const branch = cyl('tree-branch', x + dx * s, dy * s, z + dz * s, .075 * s, 1.5 * s, trunkMat, 8);
    branch.rotation.z = rot; branch.rotation.x = .12; branch.castShadow = true;
  }
}

function facadeTileGrid(x, y, z, w, h, cols = 7, rows = 6) {
  const points = [];
  const grout = new THREE.LineBasicMaterial({ color: '#6f6a61', transparent: true, opacity: .12, depthWrite: false });
  for (let i = 1; i < cols; i++) {
    const xx = -w / 2 + (w / cols) * i;
    points.push(xx, -h / 2, 0, xx, h / 2, 0);
  }
  for (let i = 1; i < rows; i++) {
    const yy = -h / 2 + (h / rows) * i;
    points.push(-w / 2, yy, 0, w / 2, yy, 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const lines = new THREE.LineSegments(geometry, grout);
  lines.position.set(x, y, z); lines.name = 'facade-tile-grout'; world.add(lines);
  return lines;
}

function buildGround() {
  const campusMaps = surfaceTexture('#9a9a8d', '#5f5c54', 3.5, 3.5, false, 181);
  const campusConcrete = new THREE.MeshStandardMaterial({ color: '#9a9a8d', roughness: .93, metalness: 0, map: campusMaps.colorMap, roughnessMap: campusMaps.roughnessMap, bumpMap: campusMaps.bumpMap, bumpScale: .018 });
  plane('campus-ground', 0, 0, 0, 120, 120, campusConcrete);
  const courtMaps = surfaceTexture('#5d8c7e', '#334d47', 5, 3, false, 187);
  const trackMaps = surfaceTexture('#8d5648', '#4b302c', 6, 2, false, 193);
  plane('playground', 0, .012, -31, 45, 20, new THREE.MeshStandardMaterial({ color: '#5d8c7e', roughness: .92, map: courtMaps.colorMap, roughnessMap: courtMaps.roughnessMap, bumpMap: courtMaps.bumpMap, bumpScale: .012 }));
  plane('running-track', 0, .02, -31, 52, 4.5, new THREE.MeshStandardMaterial({ color: '#8d5648', roughness: .9, map: trackMaps.colorMap, roughnessMap: trackMaps.roughnessMap, bumpMap: trackMaps.bumpMap, bumpScale: .012 }));
  for (let x = -20; x <= 20; x += 10) box('court-line', x, .035, -31, .08, .012, 20, palette.cream || palette.plaster, { cast: false });
  const jointMat = new THREE.MeshBasicMaterial({ color: '#68685f', transparent: true, opacity: .24, depthWrite: false });
  for (const x of [-28, -14, 0, 14, 28]) box('campus-expansion-joint', x, .012, 8, .026, .008, 56, jointMat, { cast: false });
  for (const z of [-20, -4, 12, 28]) box('campus-expansion-joint-cross', 0, .013, z, 56, .008, .026, jointMat, { cast: false });
  const wornMat = new THREE.MeshBasicMaterial({ color: '#5f5d54', transparent: true, opacity: .10, depthWrite: false, side: THREE.DoubleSide });
  for (const [wx, wz, sx, sz, rot] of [[-11, -12, 2.8, .42, .12], [9, -3, 1.6, .3, -.2], [18, 14, 2.2, .38, .08], [-23, 21, 1.4, .24, -.12]]) {
    const wear = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), wornMat); wear.rotation.x = -Math.PI / 2; wear.rotation.z = rot; wear.position.set(wx, .016, wz); wear.name = 'campus-worn-patch'; world.add(wear);
  }
  box('front-steps', 0, .25, -8.2, 12, .5, 2.2, palette.plasterShade, { obstacle: true });
  // The front façade is split around the covered central entrance so the player never walks through a solid wall.
  box('building-front-west-outer', -22, 4, 10, 2, 8, .45, facadeTile, { obstacle: true });
  box('building-front-west-inner', -8, 4, 10, 10, 8, .45, facadeTile, { obstacle: true });
  box('building-front-east', 15, 4, 10, 16, 8, .45, facadeTile, { obstacle: true });
  box('building-back', 0, 4, 27, 46, 8, .45, facadeTile, { obstacle: true });
  // Continuous rear wall gives the deep classroom bays a believable lit surface instead of a black void.
  box('building-back-lit', 0, 10, 26.78, 44.5, 19.4, .22, palette.plaster, { cast: false });
  box('building-left', -23, 4, 18.5, .45, 8, 34, facadeTile, { obstacle: true });
  box('building-right', 23, 4, 18.5, .45, 8, 34, facadeTile, { obstacle: true });
  for (let floor = 0; floor < 4; floor++) {
    const y = 2 + floor * 3.6;
    // Each level has a pale concrete balcony slab. The former dark full-width strip read as a floating game band.
    box('floor-band', 0, y, 18.45, 45, .18, 16.8, palette.plasterShade, { cast: false });
    box('balcony-edge', 0, y + .48, 10.25, 44.4, .72, .12, palette.plaster, { cast: false });
    for (let x = -20; x <= 20; x += 5) box('balcony-post', x, y + .66, 10.14, .08, 1.05, .12, palette.frame, { cast: false });
    box('floor-slab', 0, y - 1.88, 18.45, 44.5, .16, 16.25, palette.plasterShade, { cast: false });
    box('floor-back-light', 0, y + 1.9, 26.65, 44.5, 3.65, .16, palette.plaster, { cast: false });
    for (let windowIndex = 0, x = -18; x <= 18; x += 4.5, windowIndex++) {
      // A shallow plaster bay sits behind every window. Without this interior return the open floors read as a black cut-out.
      const bayWall = new THREE.MeshStandardMaterial({ color: '#c9c3ad', roughness: .94, map: palette.plaster.map, roughnessMap: palette.plaster.roughnessMap, bumpMap: palette.plaster.bumpMap, bumpScale: .08 });
      // Tile skin sits behind the window returns, giving each bay the small-square facade visible in the reference.
      box('front-facade-tile-bay', x, y + 1.9, 9.76, 4.28, 3.74, .035, facadeTile, { cast: false });
      facadeTileGrid(x, y + 1.9, 9.735, 4.18, 3.64, 10, 9);
      box('front-bay-wall', x, y + 1.9, 9.88, 4.18, 3.64, .16, bayWall, { cast: false });
      box('front-window-sill', x, y + 1.18, 9.64, 2.92, .12, .26, palette.plasterShade, { cast: false });
      box('front-window-lintel', x, y + 3.18, 9.64, 2.92, .12, .26, palette.plasterShade, { cast: false });
      box('facade-column', x, y + 1.9, 9.65, .22, 3.85, .35, palette.plasterShade);
      windowUnit(x, y + 2.2, 9.60, 2.7, 1.55, 0, floor * 11 + windowIndex);
      const warmGlass = new THREE.MeshBasicMaterial({ color: '#e6bb7c', transparent: true, opacity: .10, depthWrite: false });
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.2), warmGlass); glow.position.set(x, y + 2.2, 9.54); world.add(glow);
    }
    // Interior corridor returns keep the open balcony bays readable without
    // turning the building into a stack of black cut-outs.
    box('front-corridor-return', 0, y + 1.92, 14.9, 43.5, 3.62, .16, palette.plasterShade, { cast: false });
    box('front-corridor-shadow-band', 0, y + .44, 14.72, 43.5, .18, .22, palette.dark, { cast: false });
  }
  box('front-roof', 0, 16.4, 10, 47, .4, 18, palette.plasterShade, { obstacle: false });
  for (const x of [-20, -10, 0, 10, 20]) box('front-pillar', x, 2.1, -7.5, .36, 4.2, .45, palette.plasterShade);
  for (const [index, x] of [-20, -10, 0, 10, 20].entries()) windowUnit(x, 2.65, -7.18, 3.6, 1.8, 0, index + 2);
  for (let x = -18; x <= 18; x += 6) {
    const rearGlow = new THREE.MeshStandardMaterial({ color: '#c8b58d', emissive: '#6a3e1d', emissiveIntensity: .08, roughness: .9, map: palette.plaster.map });
    box('rear-room-return', x, 6.5, 26.54, 3.7, 1.9, .12, rearGlow, { cast: false });
    windowUnit(x, 6.5, 27.28, 3.8, 2.0, Math.PI, Math.round(x + 20));
  }
  for (const [x, z] of [[-27, -27], [28, -28], [-30, 2], [30, 31], [-28, 34]]) tree(x, z, 1.1);
}

function buildAtmosphere() {
  const shaftMat = new THREE.MeshBasicMaterial({ color: '#f5d8a4', transparent: true, opacity: .055, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  // A shallow translucent plane is deliberately used for each shaft. ConeGeometry's
  // open-ended bounding sphere can produce NaN in older WebGL builds while the
  // corridor is loading, which breaks frustum culling and makes the whole frame flicker.
  for (const [x, z, rot] of [[-17, 7, -.08], [-8, 10, .1], [2, 10, -.06], [14, 10, .08]]) {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 9), shaftMat);
    shaft.position.set(x, 3.9, z); shaft.rotation.set(Math.PI / 2, 0, rot); shaft.name = 'sun-shaft'; world.add(shaft);
  }
  const dust = new THREE.BufferGeometry(); const positions = new Float32Array(360 * 3); let seed = 29;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 360; i++) { positions[i * 3] = -21 + rand() * 42; positions[i * 3 + 1] = .5 + rand() * 4.8; positions[i * 3 + 2] = 6 + rand() * 19; }
  dust.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dustMat = new THREE.PointsMaterial({ color: '#f2dfb7', size: .028, transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending });
  const dustPoints = new THREE.Points(dust, dustMat); dustPoints.name = 'corridor-dust'; world.add(dustPoints); props.push(dustPoints);
}

function buildInterior() {
  // Ground-floor corridor with open sight lines and tiled lower walls.
  box('corridor-left', -22.5, 1.6, 10, .4, 3.2, 33, palette.plaster, { obstacle: true });
  box('corridor-right', 22.5, 1.6, 10, .4, 3.2, 33, palette.plaster, { obstacle: true });
  plane('main-corridor', 0, .04, 11, 40, 4.5, palette.terrazzo);
  box('corridor-tile-left', -22.24, 1, 11, .08, 1.8, 32, palette.tile, { cast: false });
  box('corridor-tile-right', 22.24, 1, 11, .08, 1.8, 32, palette.tile, { cast: false });
  // Dark terrazzo skirting collects mop water and grounds the wall-to-floor junction.
  box('corridor-skirting-left', -22.29, .16, 11, .1, .24, 32, palette.plasterShade, { cast: false });
  box('corridor-skirting-right', 22.29, .16, 11, .1, .24, 32, palette.plasterShade, { cast: false });
  for (let x = -18; x <= 18; x += 2.4) box('terrazzo-seam', x, .052, 11, .018, .012, 4.4, palette.tileDark, { cast: false });
  for (let x = -18; x <= 18; x += 4.8) { box('class-door-sign', x, 2.95, 9.45, 1.2, .32, .05, palette.wood, { cast: false }); box('class-door-frame', x, 1.35, 9.38, 1.35, 2.7, .08, palette.frame, { cast: false }); }
  plane('broadcast-connector-floor', -17, .045, 7.7, 7, 6.7, palette.terrazzo);
  box('broadcast-connector-left', -20.6, 1.6, 7.7, .28, 3.2, 6.7, palette.plaster, { obstacle: true });
  box('broadcast-connector-right', -13.4, 1.6, 7.7, .28, 3.2, 6.7, palette.plaster, { obstacle: true });
  for (let z = -3; z <= 25; z += 4) { box('ceiling-beam', 0, 3.75, z, 43, .22, .28, palette.plasterShade); box('tube-light', 0, 3.55, z, 4.2, .05, palette.warm, { cast: false }); }
  box('rescue-bar-mount', -1.25, .95, 10.3, .18, 1.55, .18, palette.metal);
  box('rescue-bar', -1.25, 1.35, 10.3, .7, .08, .08, palette.red);
  // Broadcast room at west end.
  box('broadcast-back', -17, 1.6, 0.4, 7.5, 3.2, .28, palette.plaster, { obstacle: true });
  box('broadcast-side', -20.6, 1.6, 2.4, .28, 3.2, 4, palette.plaster, { obstacle: true });
  box('broadcast-side', -13.4, 1.6, 2.4, .28, 3.2, 4, palette.plaster, { obstacle: true });
  plane('broadcast-floor', -17, .06, 2.5, 7, 4, palette.terrazzo);
  box('broadcast-desk', -17, .83, 2.5, 4.6, .14, 1.65, palette.wood, { cast: true });
  for (const x of [-18.5, -15.5]) { cyl('mic-neck', x, 1.15, 2.3, .035, .6, palette.black, 8); cyl('mic-head', x, 1.46, 2.3, .11, .16, palette.black, 12); }
  box('mixing-console', -17, 1.05, 2.5, 1.6, .35, .72, palette.metal);
  box('rack', -14.2, 1.8, 1.1, .8, 2.7, .65, palette.black); for (let i = 0; i < 5; i++) box('rack-unit', -14.2, .72 + i * .42, .74, .58, .18, .05, palette.metal, { cast: false });
  for (const x of [-19.7, -17, -14.3]) cyl('broadcast-horn', x, 2.8, .7, .34, .18, palette.metal, 18).rotation.x = Math.PI / 2;
  box('lost-blue-band', -18.1, 1.03, 2.9, .65, .08, .16, palette.blue); box('lost-umbrella', -15, .5, 3.3, .06, 1.0, .06, palette.dark);
  windowUnit(-18.6, 2.55, .23, 2.4, 1.55, 0); windowUnit(-15.5, 2.55, .23, 2.4, 1.55, 0);
  // Classrooms and chalkboards.
  for (const x of [-8, -1, 6, 13]) {
    box('classroom-divider', x, 1.6, 14, .18, 3.2, 6, palette.plaster, { obstacle: true });
    box('chalkboard', x + .1, 2.35, 16.86, 4.3, 1.25, .08, palette.chalk, { cast: false });
    for (let i = 0; i < 3; i++) table(x - 1.1 + i * .9, 12.6, .72, .58);
    for (let i = 0; i < 3; i++) table(x - 1.1 + i * .9, 14.4, .72, .58);
    windowUnit(x, 2.35, 18.2, 4.6, 1.75, Math.PI);
    box('classroom-curtain-left', x - 2.12, 2.35, 18.08, .22, 1.9, .07, palette.curtain);
    box('classroom-curtain-right', x + 2.12, 2.35, 18.08, .22, 1.9, .07, palette.curtain);
    for (let line = 0; line < 3; line++) box('chalk-dust-line', x - 1.35 + line * .9, 2.55 - line * .1, 16.79, .62, .018, .018, palette.plasterShade, { cast: false });
  }
  // Cafeteria with old serving window and long tables.
  box('cafeteria-north', 14, 1.55, 21.7, 15, 3.1, .25, palette.plaster, { obstacle: true });
  box('cafeteria-east', 21.3, 1.55, 18, .25, 3.1, 7.5, palette.plaster, { obstacle: true });
  plane('cafeteria-floor', 14, .055, 18, 14, 7, palette.terrazzo);
  box('old-serving-window', 14, 2, 21.53, 5.8, 1.4, .08, palette.tileDark); box('serving-step', 14, .35, 21.2, 6.4, .45, .7, palette.plasterShade, { obstacle: true });
  for (const z of [16, 18.4, 20.8]) { table(12.5, z, 4.2, .8); table(18, z, 4.2, .8); box('cafeteria-paper', 14.1, .86, z, .48, .02, .32, palette.plasterShade, { cast: false }); }
  windowUnit(17, 2.4, 21.5, 2.4, 1.25, 0);
  // Gym and double doors.
  box('gym-left', 10.4, 1.6, -8, .25, 3.2, 9, palette.plaster, { obstacle: true });
  box('gym-back', 16, 1.6, -12.4, 11.5, 3.2, .25, palette.plaster, { obstacle: true });
  box('gym-right', 21.7, 1.6, -8, .25, 3.2, 9, palette.plaster, { obstacle: true });
  plane('gym-floor', 16, .05, -8, 11, 8, new THREE.MeshStandardMaterial({ color: '#b58d62', roughness: .72 }));
  door(13.9, 0, -12.22, .9, 2.5, 0, palette.dark); door(16.1, 0, -12.22, .9, 2.5, 0, palette.dark); box('gym-threshold', 15, .08, -12, 4.6, .06, .6, palette.metal);
  for (const x of [12, 15, 18, 21]) windowUnit(x, 2.5, -12.1, 1.6, 1.2, 0);
  // Locker bank / narrow plant alley.
  for (let i = 0; i < 8; i++) { const lx = -10.6 + i * 1.35; box('locker-bank', lx, 1.25, 20.8, 1.15, 2.5, .38, palette.locker, { obstacle: true }); box('locker-slot', lx, 1.55, 20.57, .5, .05, .03, palette.metal, { cast: false }); box('locker-handle', lx, 1.15, 20.56, .06, .24, .05, palette.metal, { cast: false }); }
  box('locker-counter', -10.5, .78, 20.15, 11, .14, 1.15, palette.plasterShade);
  box('narrow-left', -19.8, 1.4, 23, .25, 2.8, 8, palette.tile, { obstacle: true });
  box('narrow-right', -14.8, 1.4, 23, .25, 2.8, 8, palette.tile, { obstacle: true });
  plane('narrow-floor', -17.3, .06, 23, 4.7, 8, palette.terrazzo);
  for (const z of [20.3, 22.5, 24.7]) cyl('plant-pot', -18.8, .3, z, .28, .45, palette.wood, 12); for (const z of [20.3, 22.5, 24.7]) cyl('plant', -18.8, 1.05, z, .45, 1.2, palette.foliage, 10);
  box('notice-board', -19.58, 1.8, 24.2, .05, 1.5, 2.1, palette.wood, { cast: false });
  box('water-dispenser', -15.3, .9, 25.4, .58, 1.6, .58, palette.plasterShade); cyl('blue-bottle', -15.3, 1.9, 25.4, .26, .58, palette.blue, 16);
  box('rescue-bar-post', -1.6, .82, 10.3, .08, 1.5, .08, palette.red); box('rescue-bar-grip', -1.25, 1.5, 10.3, .72, .1, .1, palette.red);
}

function buildLifeTraces() {
  const paper = new THREE.MeshStandardMaterial({ color: '#d8cdb0', roughness: .95, side: THREE.DoubleSide });
  const stain = new THREE.MeshBasicMaterial({ color: '#514b42', transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, z, rot] of [[-20.2, 8.5, .08], [-15.5, 9.3, -.06], [-5.5, 9.3, .04], [5.2, 9.3, -.05], [16.5, 9.2, .07]]) {
    const notice = new THREE.Mesh(new THREE.PlaneGeometry(1.05, .72), paper); notice.position.set(x, 1.98, z); notice.rotation.set(0, rot, 0); notice.name = 'worn-notice'; world.add(notice);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), palette.red); pin.position.set(x - .34, 2.26, z - .01); world.add(pin);
  }
  for (const [x, z, rx, rz] of [[-13.4, 13.5, 1.2, .45], [-7.1, 16.8, .9, .34], [2.6, 13.8, 1.4, .38], [12.2, 17.2, .8, .28]]) {
    const mark = new THREE.Mesh(new THREE.CircleGeometry(1, 24), stain); mark.rotation.x = -Math.PI / 2; mark.scale.set(rx, rz, 1); mark.position.set(x, .061, z); mark.name = 'floor-wear'; world.add(mark);
  }
  // Small evidence of use: a tipped bin, scattered pages and a door left ajar.
  cyl('corridor-bin', -11.2, .42, 13.4, .28, .72, palette.metal, 12);
  box('fallen-paper', -11.05, .065, 13.9, .55, .015, .38, paper, { cast: false });
  box('fallen-paper-2', -10.68, .067, 13.75, .36, .018, .24, paper, { cast: false });
  const ajar = door(-4.15, 0, 9.38, .9, 2.35, -.22, palette.wood); ajar.name = 'ajar-classroom-door';
  for (const [x, z] of [[-18.6, 19.7], [-17.8, 21.6], [-16.5, 23.8]]) {
    cyl('plant-pot-detail', x, .27, z, .24, .42, palette.wood, 12);
    for (let i = 0; i < 4; i++) { const leaf = new THREE.Mesh(new THREE.PlaneGeometry(.12, .62), palette.curtain); leaf.position.set(x + (i - 1.5) * .11, .75 + i * .06, z); leaf.rotation.y = (i - 1.5) * .28; leaf.rotation.z = (i - 1.5) * .14; world.add(leaf); }
  }
}

function buildPlayground() {
  box('bell-frame-top', 0, 8.2, -31, 7.5, .32, .35, palette.metal);
  for (const x of [-3.5, 3.5]) box('bell-frame-leg', x, 4.1, -31, .32, 8, palette.metal);
  const bell = cyl('school-bell', 0, 7.35, -31, .7, 1.0, palette.red, 24); bell.rotation.z = Math.PI / 2;
  for (const x of [-10, 10]) { box('basket-post', x, 2, -31, .12, 4, .12, palette.metal); box('basket-backboard', x, 3.65, -31, 2.2, 1.4, .1, palette.plaster); }
  for (const x of [-17, -12, -7, -2, 3, 8, 13, 18]) box('track-mark', x, .06, -31, .08, .02, 19, palette.plaster, { cast: false });
}

function buildCharacters() {
  // Hand-built human proportions keep the performers grounded in the same metric space as the school.
  // Each body part has real thickness, joints and cast shadows. There are no billboard or 2D stand-ins.
  const skin = new THREE.MeshStandardMaterial({ color: '#b97961', roughness: .82, metalness: 0 });
  const skinLight = new THREE.MeshStandardMaterial({ color: '#c88b70', roughness: .8, metalness: 0 });
  const schoolMaps = surfaceTexture('#355978', '#90a8b0', 3.5, 3.5, false, 211);
  const schoolBlue = new THREE.MeshStandardMaterial({ color: '#355978', roughness: .9, metalness: 0, map: schoolMaps.colorMap, roughnessMap: schoolMaps.roughnessMap, bumpMap: schoolMaps.bumpMap, bumpScale: .025 });
  const coatMaps = surfaceTexture('#25333c', '#6c7679', 2.8, 2.8, false, 223);
  const coat = new THREE.MeshStandardMaterial({ color: '#25333c', roughness: .92, metalness: 0, map: coatMaps.colorMap, roughnessMap: coatMaps.roughnessMap, bumpMap: coatMaps.bumpMap, bumpScale: .018 });
  const shirt = new THREE.MeshStandardMaterial({ color: '#d8d6cb', roughness: .88 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1b2428', roughness: .94, metalness: 0 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#181d20', roughness: .82, metalness: .05 });
  const tieMat = new THREE.MeshStandardMaterial({ color: '#6a3130', roughness: .75 });
  const add = (group, geometry, material, name, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.name = name; mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.rotation.z = rz; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); return mesh;
  };
  const capsule = (group, material, name, x, y, z, radius, length, sx = 1, sy = 1, sz = 1, rz = 0) => add(group, new THREE.CylinderGeometry(radius * .98, radius * 1.04, length, 14, 2), material, name, x, y, z, sx, sy, sz, rz);
  const sphere = (group, material, name, x, y, z, radius, sx = 1, sy = 1, sz = 1) => add(group, new THREE.SphereGeometry(radius, 20, 14), material, name, x, y, z, sx, sy, sz);

  const girl = new THREE.Group(); girl.name = 'girl';
  // feet and legs
  add(girl, new THREE.BoxGeometry(.18, .09, .34), soleMat, 'girl-shoe-left', -.11, .055, -.035, 1, 1, 1.05);
  add(girl, new THREE.BoxGeometry(.18, .09, .34), soleMat, 'girl-shoe-right', .11, .055, .015, 1, 1, 1.05);
  capsule(girl, schoolBlue, 'girl-leg-left', -.11, .34, 0, .085, .46, 1, 1, 1, -.035);
  capsule(girl, schoolBlue, 'girl-leg-right', .11, .34, .015, .085, .46, 1, 1, 1, .025);
  // skirt and fitted upper body with a separate collar and shirt front
  add(girl, new THREE.CylinderGeometry(.31, .41, .38, 14), schoolBlue, 'girl-skirt', 0, .68, 0, 1, 1, .86);
  capsule(girl, shirt, 'girl-shirt', 0, 1.08, 0, .24, .42, 1.08, 1, .72);
  add(girl, new THREE.CylinderGeometry(.09, .16, .08, 8), schoolBlue, 'girl-collar', 0, 1.32, -.01, 1, 1, .8);
  add(girl, new THREE.BoxGeometry(.035, .22, .025), tieMat, 'girl-ribbon', 0, 1.2, -.18, 1, 1, 1, 0);
  // shoulders, arms and hands, with a small natural asymmetry
  capsule(girl, schoolBlue, 'girl-arm-left', -.31, 1.06, 0, .065, .38, 1, 1, 1, -.13);
  capsule(girl, schoolBlue, 'girl-arm-right', .31, 1.04, .02, .065, .38, 1, 1, 1, .16);
  sphere(girl, skinLight, 'girl-hand-left', -.35, .82, -.01, .07, .85, 1.05, .8);
  sphere(girl, skin, 'girl-hand-right', .35, .80, .03, .07, .85, 1.05, .8);
  // neck, face and layered hair
  add(girl, new THREE.CylinderGeometry(.085, .1, .15, 12), skinLight, 'girl-neck', 0, 1.43, 0);
  sphere(girl, skinLight, 'girl-head', 0, 1.62, -.01, .205, .91, 1.08, .95);
  sphere(girl, hairMat, 'girl-hair-crown', 0, 1.72, .035, .225, .96, .7, 1.0);
  sphere(girl, hairMat, 'girl-hair-back', 0, 1.56, .12, .22, .98, 1.02, .72);
  for (const [x, y, z, rz] of [[-.17, 1.64, -.12, -.18], [-.08, 1.70, -.16, -.05], [.08, 1.70, -.16, .05], [.17, 1.64, -.12, .18]]) {
    add(girl, new THREE.BoxGeometry(.045, .16, .04), hairMat, 'girl-hair-fringe', x, y, z, 1, 1, 1, rz);
  }
  girl.position.set(15, 0, 17); girl.castShadow = true; world.add(girl); props.push(girl); girlActor = girl;

  const director = new THREE.Group(); director.name = 'long-neck-director';
  add(director, new THREE.BoxGeometry(.23, .1, .42), soleMat, 'director-shoe-left', -.18, .06, -.02, 1, 1, 1.04);
  add(director, new THREE.BoxGeometry(.23, .1, .42), soleMat, 'director-shoe-right', .18, .06, .02, 1, 1, 1.04);
  capsule(director, coat, 'director-leg-left', -.18, .42, 0, .11, .62, 1, 1, 1, -.025);
  capsule(director, coat, 'director-leg-right', .18, .42, .02, .11, .62, 1, 1, 1, .02);
  capsule(director, coat, 'director-torso', 0, 1.16, 0, .34, .62, 1.12, 1, .72);
  add(director, new THREE.BoxGeometry(.3, .12, .12), shirt, 'director-collar', 0, 1.52, -.05, 1, 1, .8);
  add(director, new THREE.BoxGeometry(.055, .37, .03), tieMat, 'director-tie', 0, 1.35, -.25, 1, 1, 1);
  capsule(director, coat, 'director-arm-left', -.43, 1.22, .01, .095, .56, 1, 1, 1, -.12);
  capsule(director, coat, 'director-arm-right', .43, 1.19, .02, .095, .56, 1, 1, 1, .15);
  sphere(director, skin, 'director-hand-left', -.49, .92, .01, .09, .9, 1.05, .85);
  sphere(director, skinLight, 'director-hand-right', .49, .90, .03, .09, .9, 1.05, .85);
  add(director, new THREE.CylinderGeometry(.11, .13, .18, 12), skin, 'director-neck', 0, 1.66, 0);
  sphere(director, skin, 'director-head', 0, 1.91, -.01, .27, .94, 1.08, .94);
  sphere(director, hairMat, 'director-hair', 0, 2.05, .03, .285, .98, .58, .98);
  for (const [x, y, z, rz] of [[-.21, 1.99, -.16, -.12], [-.08, 2.04, -.19, -.04], [.08, 2.04, -.19, .04], [.21, 1.99, -.16, .12]]) {
    add(director, new THREE.BoxGeometry(.055, .18, .05), hairMat, 'director-hair-fringe', x, y, z, 1, 1, 1, rz);
  }
  director.position.set(5, 0, 7); director.castShadow = true; world.add(director); props.push(director); directorActor = director;
}

function buildLights() {
  scene.add(new THREE.HemisphereLight('#fff1d2', '#31474a', .72));
  scene.add(new THREE.AmbientLight('#87938d', .10));
  const sun = new THREE.DirectionalLight('#ffdca6', 4.2); sun.position.set(-34, 46, -38); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -55; sun.shadow.camera.right = 55; sun.shadow.camera.top = 65; sun.shadow.camera.bottom = -55; sun.shadow.bias = -.0007; scene.add(sun);
  const fill = new THREE.DirectionalLight('#a8c7cb', .48); fill.position.set(42, 18, 30); scene.add(fill);
  for (const n of nodes.slice(0, 9)) { const light = new THREE.PointLight('#d89b68', .14, 9, 2); light.position.set(n.x, 2.8, n.z); world.add(light); }
  // Low-level room bounce keeps the window returns warm without flattening the daylight.
  for (const x of [-18, -13.5, -9, -4.5, 0, 4.5, 9, 13.5, 18]) {
    const roomLight = new THREE.PointLight('#d99a63', .06, 5.5, 2.1); roomLight.position.set(x, 2.35, 9.72); world.add(roomLight);
  }
}

function buildNodeMarkers() {
  for (const n of nodes) {
    const g = new THREE.Group(); g.position.set(n.x, .11, n.z); g.name = n.id;
    const ring = new THREE.Mesh(new THREE.RingGeometry(.65, .72, 32), new THREE.MeshBasicMaterial({ color: '#d26b48', transparent: true, opacity: .6, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; g.add(ring);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(.1, .3, 8), palette.red); pin.position.y = .25; g.add(pin); world.add(g); n.marker = g;
  }
}

// Keep one malformed procedural primitive from taking down the whole WebGL frame.
// This runs once after construction, reports the offending object, and removes
// only the invalid draw call. Valid meshes retain their PBR maps and shadows.
function sanitizeSceneGeometry() {
  const invalid = [];
  world.traverse(object => {
    const geometry = object.geometry;
    const position = geometry?.attributes?.position;
    if (!position) return;
    const values = position.array;
    for (let i = 0; i < values.length; i++) {
      if (!Number.isFinite(values[i])) {
        object.visible = false;
        invalid.push(object.name || object.type);
        return;
      }
    }
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (!geometry.attributes.uv) {
      for (const material of materials) {
        if (!material) continue;
        material.map = null;
        material.roughnessMap = null;
        material.normalMap = null;
        material.bumpMap = null;
        material.needsUpdate = true;
      }
    }
  });
  if (invalid.length) console.warn('EP04 hidden invalid geometry', invalid);
}

function nearestNode() {
  let best = nodes[0], dist = Infinity;
  for (const n of nodes) { const d = Math.hypot(camera.position.x - n.x, camera.position.z - n.z); if (d < dist) { dist = d; best = n; } }
  return { node: best, dist };
}
function updateRoute() {
  routeEl.innerHTML = nodes.map(n => `<li class="${n.id === activeNode.id ? 'current' : ''} ${visited.has(n.id) ? 'done' : ''}" aria-label="${n.id} ${n.label}">${n.id.replace('N','')}</li>`).join('');
}
function updateHud() {
  const { node, dist } = nearestNode();
  activeNode = node;
  locationEl.textContent = node.label;
  nodeText.textContent = node.text;
  if (!statusMessage) interactionEl.textContent = dist < node.radius ? `按 E 记录 ${node.id} · ${node.label}` : 'WASD 行走，靠近红色节点后按 E 互动';
  updateRoute();
  const total = Math.floor(storyElapsed); const m = Math.floor(total / 60).toString().padStart(2, '0'); const s = (total % 60).toString().padStart(2, '0'); clockEl.textContent = `${m}:${s}`;
  bellState.textContent = bellIndex === 0 ? '第一铃未响' : bellIndex === 1 ? '第一铃已响 · 60秒设施状态可用' : bellIndex === 2 ? '第二铃已响 · 女孩已选方向' : '第三铃 · 归铃确认';
  meterFill.style.width = `${Math.min(100, rescueProgress / 45 * 100)}%`;
  hint.textContent = gameStatus === 'failed' ? '第三铃已过，女孩没有在最后确认处完成自选交付，本局失败。' : gameStatus === 'won' ? '挑战成功。她自己扶住门框并说出了确认语。' : captured ? '腕环已转红。连续压杆45秒可救回，松手或离开会归零。' : finalConfirmed ? '挑战成功。她自己扶住门框并说出了确认语。' : broadcastRemaining > 0 ? `东支廊广播状态剩余 ${Math.ceil(broadcastRemaining)} 秒。` : '广播一次只能改变设施60秒，女孩必须自己确认最后门框。';
}
function startGirlRoute() {
  if (gameStatus !== 'playing') return;
  if (bellIndex < 2) { setStatus('女孩还没有做出最终选择，等第二铃后再让她自己带路。'); return; }
  girlChoosing = true;
  girlTarget = new THREE.Vector3(-17, 0, 11);
  setStatus('女孩自己选了食堂后面的长廊，正在走向广播室门框。');
}
function updateGirl(dt) {
  if (!girlActor || !girlTarget) return;
  const dx = girlTarget.x - girlActor.position.x;
  const dz = girlTarget.z - girlActor.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist < .14) {
    girlActor.position.set(girlTarget.x, 0, girlTarget.z);
    girlTarget = null;
    if (bellIndex >= 2 && broadcastUsed && gameStatus === 'playing') {
      finalConfirmed = true;
      gameStatus = 'won';
      setStatus('女孩扶住广播室门框：我到了。挑战成功。');
    } else {
      setStatus('女孩抵达门框，等待广播室设施操作完成后再确认。');
    }
    return;
  }
  const step = Math.min(dist, dt * 1.2);
  girlActor.position.x += dx / dist * step;
  girlActor.position.z += dz / dist * step;
  girlActor.rotation.y = Math.atan2(dx, dz);
}

function interact() {
  const { node, dist } = nearestNode();
  if (dist > node.radius + .8) return;
  visited.add(node.id);
  if (node.id === 'N01') { setStatus('失物台已记录：蓝带、旧伞、三只喇叭。'); }
  else if (node.id === 'N04') { startGirlRoute(); routeState.set('N04', 'done'); }
  else if (node.id === 'N05') { setStatus('双门一高一低，门铃只剩两个孔。实墙遮挡可用。'); }
  else if (node.id === 'N09') {
    const girlAtFrame = girlActor && !girlTarget && Math.hypot(girlActor.position.x - nodes[8].x, girlActor.position.z - nodes[8].z) < .55;
    if (girlAtFrame && bellIndex >= 2 && broadcastUsed && gameStatus === 'playing') { finalConfirmed = true; gameStatus = 'won'; setStatus('女孩扶住门框：我到了。挑战成功。'); }
    else setStatus('必须由女孩自己走到门框并完成确认，玩家不能替她签收。');
  }
  else setStatus(`${node.id} 已记录。${node.text}`);
  updateHud();
}
function advanceBell() {
  if (bellIndex >= 3) return;
  bellIndex += 1;
  storyElapsed = bellIndex === 1 ? 36 : bellIndex === 2 ? 840 : 1260;
  setStatus(`第 ${bellIndex} 声铃响起，整个校园进入下一段状态。`);
  if (bellIndex === 3 && !finalConfirmed) { gameStatus = 'failed'; setStatus('第三铃响完，女孩还没有完成自主确认。本局失败。'); }
  updateHud();
}
function ringBell() { initAudio(); if (gameStatus === 'playing') { advanceBell(); playBellSound(); } }
function broadcast() {
  const nearBroadcastRoom = Math.hypot(camera.position.x - nodes[0].x, camera.position.z - nodes[0].z) < nodes[0].radius + .8;
  if (!nearBroadcastRoom) { setStatus('需要回到广播室分机旁，才能改变东楼走廊灯。'); return; }
  if (broadcastUsed) { setStatus('同一设施的广播状态不能连续刷新。'); return; }
  broadcastUsed = true; broadcastRemaining = 60; document.querySelector('#broadcastBtn').disabled = true;
  const lights = world.children.filter(o => o.name === 'tube-light');
  lights.forEach(o => { o.material = palette.dark; });
  setStatus('东楼走廊灯已关，60秒倒数开始。');
  const girlAtFrame = girlActor && !girlTarget && Math.hypot(girlActor.position.x - nodes[8].x, girlActor.position.z - nodes[8].z) < .55;
  if (girlAtFrame && bellIndex >= 2 && gameStatus === 'playing') { finalConfirmed = true; gameStatus = 'won'; setStatus('女孩扶住门框：我到了。挑战成功。'); }
  updateHud();
}
function toggleRescue(on) {
  const nearBar = Math.hypot(camera.position.x + 1.25, camera.position.z - 10.3) < 1.9;
  if (on && !nearBar) { setStatus('先走到走廊的救援杆旁，再按住救援杆。'); return; }
  if (on && !captured) { setStatus('当前没有被捕获的队员，救援杆保持待命。'); return; }
  if (on) { rescueHeld = true; setStatus('救援杆已压下，连续保持 45 秒。'); }
  else { rescueHeld = false; if (rescueProgress < 45) { rescueProgress = 0; setStatus('救援杆松手，进度归零。'); } }
}

function canMove(nx, nz) {
  const r = .42;
  if (nx < -35 || nx > 35 || nz < -45 || nz > 37) return false;
  for (const o of obstacles) if (Math.abs(nx - o.x) < o.sx / 2 + r && Math.abs(nz - o.z) < o.sz / 2 + r) return false;
  return true;
}
function move(dt) {
  const speed = (input.forward || input.back || input.left || input.right) ? 3.7 : 0;
  if (!speed) return;
  const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const v = new THREE.Vector3(); if (input.forward) v.addScaledVector(f, -speed * dt); if (input.back) v.addScaledVector(f, speed * dt); if (input.left) v.addScaledVector(r, -speed * dt); if (input.right) v.addScaledVector(r, speed * dt);
  const nx = camera.position.x + v.x, nz = camera.position.z + v.z;
  if (v.lengthSq() > 0.0001) { heardNoise = true; lastNoiseAt = storyElapsed; }
  if (canMove(nx, camera.position.z)) camera.position.x = nx;
  if (canMove(camera.position.x, nz)) camera.position.z = nz;
}
function checkDirectorCapture() {
  if (!directorActor || captured || gameStatus !== 'playing') return;
  const distance = Math.hypot(camera.position.x - directorActor.position.x, camera.position.z - directorActor.position.z);
  const heardRecently = heardNoise && storyElapsed - lastNoiseAt < 3;
  const recognizedWristband = distance < 5.5;
  const physicalTouch = distance < 1.2;
  if (heardRecently && recognizedWristband && physicalTouch) { captured = true; rescueProgress = 0; setStatus('主任闻声、认腕并碰到腕环。请由同伴连续压杆45秒救回。'); }
}
function animate() {
  const dt = Math.min(clock.getDelta(), .05); storyElapsed += dt; move(dt); updateGirl(dt);
  if (gameStatus === 'playing') {
    if (bellIndex === 0 && storyElapsed >= 36) advanceBell();
    else if (bellIndex === 1 && storyElapsed >= 840) advanceBell();
    else if (bellIndex === 2 && storyElapsed >= 1260) advanceBell();
  }
  checkDirectorCapture();
  if (broadcastRemaining > 0) { broadcastRemaining = Math.max(0, broadcastRemaining - dt); if (broadcastRemaining === 0) { world.children.filter(o => o.name === 'tube-light').forEach(o => { o.material = palette.warm; }); setStatus('广播状态已复原。'); } }
  if (rescueHeld && captured) rescueProgress = Math.min(45, rescueProgress + dt);
  if (rescueHeld && Math.hypot(camera.position.x + 1.25, camera.position.z - 10.3) >= 1.9) { rescueHeld = false; rescueProgress = 0; setStatus('离开救援杆操作区，救援进度归零。'); }
  if (rescueProgress >= 45) { captured = false; rescueProgress = 0; setStatus('救援成功，腕环恢复绿色。'); }
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  for (const p of props) if (p.name === 'girl') p.rotation.y = Math.sin(storyElapsed * .7) * .08;
  updateHud(); renderer.render(scene, camera); requestAnimationFrame(animate);
}

for (const [key, prop] of [['w','forward'],['arrowup','forward'],['s','back'],['arrowdown','back'],['a','left'],['arrowleft','left'],['d','right'],['arrowright','right']]) {
  addEventListener('keydown', e => { initAudio(); if (e.key.toLowerCase() === key) input[prop] = true; if (e.key.toLowerCase() === 'e') interact(); if (e.key.toLowerCase() === 'r') toggleRescue(true); });
  addEventListener('keyup', e => { if (e.key.toLowerCase() === key) input[prop] = false; if (e.key.toLowerCase() === 'r') toggleRescue(false); });
}
canvas.addEventListener('click', () => { if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });
addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { yaw -= e.movementX * .0021; pitch -= e.movementY * .0017; pitch = Math.max(-1.35, Math.min(1.35, pitch)); } });
document.querySelector('#bellBtn').addEventListener('click', ringBell);
document.querySelector('#broadcastBtn').addEventListener('click', broadcast);
document.querySelector('#girlBtn').addEventListener('click', startGirlRoute);
const rescueBtn = document.querySelector('#rescueBtn'); rescueBtn.addEventListener('pointerdown', () => toggleRescue(true)); rescueBtn.addEventListener('pointerup', () => toggleRescue(false)); rescueBtn.addEventListener('pointerleave', () => toggleRescue(false));
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

buildGround(); buildInterior(); buildLifeTraces(); buildPlayground(); buildCharacters(); buildLights(); buildAtmosphere(); buildNodeMarkers();
sanitizeSceneGeometry();
updateRoute(); updateHud();
window.__ZERO_BELL__ = { scene, camera, nodes, ringBell, broadcast, startGirlRoute, interact, getState: () => ({ gameStatus, bellIndex, broadcastUsed, broadcastRemaining, girlChoosing, finalConfirmed, captured, rescueProgress }) };
loading.remove(); hud.hidden = false; canvas.focus(); animate();
