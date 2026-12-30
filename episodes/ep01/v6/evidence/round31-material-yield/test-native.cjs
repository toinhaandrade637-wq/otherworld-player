const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto'),{performance}=require('perf_hooks');
const project=process.argv[2]||path.join(__dirname,'../../otherworld-player');
const T=require(path.join(path.resolve(project),'episodes/ep01/v6/src/three.min.js'));
const rnd=(v)=>Math.round(v*1000)/1000;
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function load(side,name,query){const src=fs.readFileSync(path.join(__dirname,side,name),'utf8');const window={location:{search:query}};new Function("window",src)(window);return window;}
function build(){
 const root=new T.Group();
 const sourceMaterial=new T.MeshPhysicalMaterial({color:0x345678,roughness:.55,metalness:.1,side:T.DoubleSide,vertexColors:false}),paintMaterial=new T.MeshPhysicalMaterial({color:0x44647a}),sourceCloth=sourceMaterial.clone();sourceCloth.name='blueGrayWovenThrowCloth';
 const tex=new T.DataTexture(new Uint8Array([255,240,200,255]),1,1);tex.name='source tex';const curtain=sourceMaterial.clone();curtain.map=tex;curtain.normalMap=tex;curtain.roughnessMap=tex;
 function add(name,mat,geo=new T.BoxGeometry(.5,.7,.3),pos=[0,0,0]){const m=new T.Mesh(geo,mat);m.name=name;m.position.set(...pos);root.add(m);return m;}
 for(let i=0;i<2;i++)add('glazedCeilingPanel',new T.MeshBasicMaterial({color:0xeeeeee}),new T.PlaneGeometry(1.63,2.10));
 for(const name of ['corduroyBase','corduroySeat','corduroyBackSupport','corduroyBack','corduroyFrontSewnDart','deskStonePedestal','deskStonePedestal','coloredRackShelf'])add(name,sourceMaterial);
 add('sofaBlueGrayDrapedWovenThrow',sourceCloth); add('sofaWovenThrowBoundHem',sourceCloth);
 add('linenCurtainVolume',curtain,new T.PlaneGeometry(.75,2.1,8,7));
 add('optionalCabinet',paintMaterial,new T.BoxGeometry(.5,.4,.04),[2.0,.25,4.3]);
 add('optionalCabinet',paintMaterial,new T.BoxGeometry(.04,.4,.3),[2.0,.2,4.3]);
 root.updateMatrixWorld(true);return {root};
}
function capture(world){let out=[],textures=new Map();world.root.traverse(o=>{if(!o.material)return;let mats=[];for(const m of [].concat(o.material)){const tx={};for(const k of ['map','normalMap','roughnessMap','bumpMap']){const q=m[k];if(!q){tx[k]=null;continue;}const im=q.image;let n=textures.get(q.source);if(n==null){n=textures.size;textures.set(q.source,n)}tx[k]={name:q.name,shape:[im.width,im.height],data:digest(im.data),source:n,colorSpace:q.colorSpace,repeat:q.repeat.toArray(),offset:q.offset.toArray(),wrap:[q.wrapS,q.wrapT],filter:[q.magFilter,q.minFilter],anisotropy:q.anisotropy,generateMipmaps:q.generateMipmaps};}
 mats.push({name:m.name,normalScale:m.normalScale?.toArray(),sheenColor:m.sheenColor?.getHex(),color:m.color.getHex(),roughness:m.roughness,metalness:m.metalness,side:m.side,specularIntensity:m.specularIntensity,sheen:m.sheen,sheenRoughness:m.sheenRoughness,bumpScale:m.bumpScale,envMapIntensity:m.envMapIntensity,shader:m.customProgramCacheKey(),tx});}
 out.push({name:o.name,geometry:Object.entries(o.geometry.attributes).map(([k,v])=>[k,digest(Buffer.from(v.array.buffer))]),matrix:o.matrixWorld.elements,mats});});return {out,sourceCount:textures.size};}
const renderer={capabilities:{getMaxAnisotropy:()=>8}};
async function run(side,optional){if(global.gc)global.gc();const world=build();const query=optional?'?throwKnit=1':'';const modules=[load(side,'visual-grade5-reference.js',query).EP01ReferenceFinish5,load(side,'visual-grade6-textiles.js',query).EP01ReferenceTextiles6];const reports=[],observations=[];for(let module of modules){let start=performance.now(),prev=start,yields=[],cpu0=process.cpuUsage(),before=process.memoryUsage(),peak=before.rss,peakArray=before.arrayBuffers,rep;
 if(side==='base'){rep=module.apply(T,world,null,renderer,{cabinet:optional});yields.push(performance.now()-prev);}
 else{rep=await module.applyAsync(T,world,null,renderer,{cabinet:optional},async()=>{let now=performance.now();yields.push(now-prev);peak=Math.max(peak,process.memoryUsage().rss);peakArray=Math.max(peakArray,process.memoryUsage().arrayBuffers);await new Promise(resolve=>setImmediate(resolve));prev=performance.now();});yields.push(performance.now()-prev);}
 const end=performance.now(),cpu=process.cpuUsage(cpu0),after=process.memoryUsage();peak=Math.max(peak,after.rss);peakArray=Math.max(peakArray,after.arrayBuffers);observations.push({wallMs:rnd(end-start),cpuMs:rnd((cpu.user+cpu.system)/1000),longestSegmentMs:rnd(Math.max(...yields)),segments:yields.length,peakRSS:peak,peakArrayBuffers:peakArray,beforeRSS:before.rss,beforeArrayBuffers:before.arrayBuffers,afterArrayBuffers:after.arrayBuffers});reports.push(rep);}
 return {reports:JSON.parse(JSON.stringify(reports)),capture:capture(world),observations};}
(async()=>{const all=[];for(const optional of [false,true]){let a=await run('base',optional),b=await run('candidate',optional);assert.deepEqual(b.reports,a.reports);assert.deepEqual(b.capture,a.capture);all.push({optional,baseline:a.observations,candidate:b.observations,sourceCount:a.capture.sourceCount,contentSHA:digest(JSON.stringify(a.capture)),reportSHA:digest(JSON.stringify(a.reports))});}console.log(JSON.stringify({scope:'Actual Three DataTexture/MeshStandard/Physical material source methods on faithful named-surface fixture, not full room and not GPU. Source digest equality includes every final RGBA byte, sampler state, independent UV transforms, source aliasing, geometry arrays and reports. Low-load Node timing uses setImmediate for async segment scheduling.',passed:true,all},null,2))})().catch(e=>{console.error(e);process.exit(1)});
