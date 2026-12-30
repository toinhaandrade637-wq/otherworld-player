// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../../otherworld-player/episodes/ep01/v6'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.addEventListener=()=>{};global.location={search:process.env.EP01_NATIVE_QUERY||''};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={addEventListener(){},createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
global.EP01Layout=require(path.join(ep,'src/layout.js'));global.EP01Space=require(path.join(ep,'src/space.js'));global.EP01Story=require(path.join(ep,'src/story.js'));
require(path.join(ep,'assets/models/desk-details.js'));
global.EP01Cat={build:()=>({group:new T.Group()})};
global.EP07Characters={create:()=>({make:(_id,parent)=>{const m=new T.Group();parent.add(m);return m;},profile:()=>({height:1.7})})};
let tex=Object.create(null);const TX=new Proxy(tex,{get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))});
require(candidate);
const actualWorld=global.buildEP01World(T,EP01Layout,TX),root=actualWorld.root;root.updateMatrixWorld(true);
// R15's actual new separately mounted optics and residential joinery.
// Stage-only cavity/foil host groups use the original real positions; their
// render artwork is mocked, but new furniture prop geometry is actual.
require(path.join(ep,'src/sofa-glass.js'));require(process.env.EP01_RESIDENCE_JS||path.join(ep,'src/residence.js'));
const cavity=new T.Group();cavity.position.set(-3.93,EP01Story.floorHeight(EP01Story.anchors.sofa),.35);root.add(cavity);
const foil=new T.Group();foil.position.set(-3.56,.019,.35);root.add(foil);root.updateMatrixWorld(true);
const glassMont=EP01SofaGlass.mount(T,actualWorld,foil);const residential=EP01Residence.fitOut(T,actualWorld,{cavity},TX);root.updateMatrixWorld(true);
assert(glassMont.cup&&residential.shell&&root.getObjectByName('clothTiger')&&root.getObjectByName('deskArchitecturalTimberModel'));






const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.012,80),world=actualWorld,main=fs.readFileSync(path.join(__dirname,'main-r27.js'),'utf8'),candidateMain=fs.readFileSync(path.join(__dirname,'main-area-lights-optin.js'),'utf8'),grade=fs.readFileSync(path.join(ep,'src/visual-grade.js'),'utf8'),grade3=fs.readFileSync(path.join(ep,'src/visual-grade3.js'),'utf8');
scene.add(root);const cut=(s,a,b)=>{const i=s.indexOf(a);assert(i>=0,a);const j=s.indexOf(b,i);assert(j>i,b);return s.slice(i,j);};const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
// Execute exact source lighting setup, first-grade light calibration, the
// actual Grade3 rectangular light + hall fixture creation, then actual
// Photography.create. No full Grade3 texture/BVH baking or real WebGL PMREM.
new Function('T','scene',cut(main,'  const hemi = new T.HemisphereLight','  /* ---------- 世界（先载入观感贴图')+'\nreturn pDesk;')(T,scene).position.copy(world.hooks.deskLamp.source);
new Function('T','scene',`const info={lightSources:0};\n`+cut(grade,'    const existing=scene.children.filter','    // A luminous panel is still opaque'))(T,scene);
const renderer={capabilities:{isWebGL2:false},extensions:{has:()=>false},shadowMap:{},toneMappingExposure:0.96};
const cfg=JSON.parse(JSON.stringify({windowRadiance:2.9,ceilingRadiance:.43,sunStrength:3.05,hemiStrength:.28,exposure:1.00,hallFixtureIntensity:11.5}));
const rectSetup=cut(grade3,' function worldBox(',' function protectedMesh(')+cut(grade3,'  const W=unionNamed(T,world,','  // Actual translucent panels');new Function('T','world','scene','renderer','cfg',`const report={};\n${rectSetup}`)(T,world,scene,renderer,cfg);
const env=new T.Texture();env.name='native identity placeholder; not rendered PMREM';scene.environment=env;
require(path.join(ep,'src/photography.js'));EP01Photography.create(T,scene,renderer,camera,world);world.hooks.deskLamp.bindLight(scene.getObjectByName('EP01DeskLanternBulbLight'));scene.updateMatrixWorld(true);
require(path.join(ep,'src/physical-space.js'));const occ=new EP01PhysicalSpace.SceneOccupancy(T,world);
const diagnostic=cut(candidateMain,"  if(finishQuery.get('areaLights')==='off')",'  /* ---------- 机位 / 轨道控制');const run=q=>new Function('scene','finishQuery',diagnostic)(scene,new URLSearchParams(q));
function capture(){let digest=crypto.createHash('sha256'),meshCount=0,attributes=0;root.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;meshCount++;digest.update(JSON.stringify([o.name,o.matrixWorld.elements,o.visible,o.castShadow,o.receiveShadow,(Array.isArray(o.material)?o.material:[o.material]).map(m=>[m.name,m.color?.getHex(),m.roughness,m.metalness,m.transparent,m.opacity,m.map?.uuid,m.normalMap?.uuid,m.roughnessMap?.uuid,m.onBeforeCompile?.toString(),m.customProgramCacheKey?.()]) ]));for(const [k,a] of Object.entries(o.geometry.attributes)){attributes++;digest.update(k);digest.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(o.geometry.index)digest.update(Buffer.from(o.geometry.index.array.buffer,o.geometry.index.array.byteOffset,o.geometry.index.array.byteLength));});
 const lights=scene.children.filter(o=>o.isLight).map(o=>({id:o.uuid,name:o.name,type:o.type,visible:o.visible,intensity:o.intensity,color:o.color.toArray(),position:o.position.toArray(),quaternion:o.quaternion.toArray(),width:o.width??null,height:o.height??null,distance:o.distance??null,decay:o.decay??null,castShadow:o.castShadow,shadowMap:o.shadow?.mapSize.toArray()??null,target:o.target?.position.toArray()??null}));const meshBounds=occ.meshes.map(x=>[x.name,x.box.min.toArray(),x.box.max.toArray(),x.o.geometry.attributes.position.count]);
 const bits=[];for(const p of Object.values(EP01Space.P))bits.push(occ.test(p,.012,'micro')?1:0);return {meshCount,attributes,meshMaterialAttributeHash:digest.digest('hex'),collisionMeshCount:meshBounds.length,collisionBoxHash:hash(JSON.stringify(meshBounds)),collisionPoints:bits.length,collisionHash:hash(Buffer.from(bits)),lights,exposure:renderer.toneMappingExposure,environmentIdentity:scene.environment===env,camera:camera.matrixWorld.elements};}
const before=capture();run('');const def=capture();assert.deepEqual(def,before);run('?areaLights=off');const off=capture(),changes=[];for(let i=0;i<before.lights.length;i++){const a=before.lights[i],b=off.lights[i];if(JSON.stringify(a)!==JSON.stringify(b))changes.push({name:a.name,changed:Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])),before:a.visible,after:b.visible});}assert.equal(changes.length,2);assert(changes.every(x=>x.changed.length===1&&x.changed[0]==='visible'&&x.before===true&&x.after===false));const rest=x=>({...x,lights:undefined});assert.deepEqual(rest(before),rest(off));
console.log(JSON.stringify({scope:'actual current world/residence/sofaGlass geometry with visual texture/cat/actor placeholders; execute exact R27 main initial lights, Grade1 lighting calibration, Grade3 real area/hall setup measured from actual pane/panel geometry, actual Photography.create; skip Grade3 material/visibility baking and WebGL PMREM; real light visibility guard only, no visual acceptance',sourceMainSHA:hash(main),candidateMainSHA:hash(candidateMain),diagnosticSHA:hash(diagnostic),sourceWorldSHA:hash(fs.readFileSync(candidate)),defaultExact:true,changes,unchangedAllOtherFields:true,before,off},null,2));
