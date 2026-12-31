/* Exact authored console section and actual licensed board/oak source images;
 * production Grade1 timber UV/material pass. No GPU or appearance claim. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),C=require('@napi-rs/canvas');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.join(__dirname,'..')),file=path.resolve(process.env.EP01_WORLD_JS||path.join(ep,'src/world.js')),src=fs.readFileSync(file,'utf8'),grade=path.resolve(process.env.EP01_GRADE_JS||path.join(ep,'src/visual-grade.js'));
const T=require(path.join(ep,'src/three.min.js'));global.window=global;global.location={search:'?consoleSpeakerStands=separate'};global.document={createElement:()=>C.createCanvas(1,1)};
const L=require(path.resolve(process.env.EP01_LAYOUT_JS||path.join(ep,'src/layout.js')));global.EP01Story=require(path.join(ep,'src/story.js'));
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),cut=(a,b)=>{let i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);};
const helpers=cut('    function tclone(','    /* ---------- AI 三维模型')+cut('    function roundSlab(','    /* ================= 程序化贴图'),section=cut('    /* ================= 装饰柜墙（-Z） ================= */','    /* ================= 入口墙（+Z） ================= */');
(async()=>{
 const TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.CanvasTexture(C.createCanvas(1,1)))}),assets={};
 for(const [prefix,name]of Object.entries({oak:'oak_wood_planks',floor:'board'}))for(const [k,suffix]of Object.entries({Color:'diff',Normal:'nor_gl',Rough:'rough'})){
  const f=path.join(ep,'assets/pbr-v6/'+name+'_'+suffix+'.jpg'),im=await C.loadImage(f),t=new T.Texture(im);t.colorSpace=k==='Color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;TX['v6'+prefix+k]=t;assets['v6'+prefix+k]={sha:hash(fs.readFileSync(f)),dimensions:[im.width,im.height]};
 }
 const root=new T.Group(),world={root,hooks:{}};
 new Function('T','L','root','TX',`const PI=Math.PI,ob=id=>L.OBSTACLES.find(o=>o.id===id);\n${helpers}\nconst archWood=S({map:TX.v6oakColor,normalMap:TX.v6oakNormal,roughnessMap:TX.v6oakRough,color:0xa67a56,roughness:.75,envMapIntensity:.33});archWood.normalScale.set(.25,.25);\n${section}`)(T,L,root,TX);
 root.updateMatrixWorld(true);require(grade);const r=EP01VisualGrade.apply(T,world,new T.Scene(),{capabilities:{getMaxAnisotropy:()=>16}},{textures:TX});assert(r.wood>=8);
 const rows=[];root.traverse(o=>{if(!o.isMesh||!/^consoleSpeaker(Case|Stand)/.test(o.name))return;const m=o.material,g=o.geometry,uv=g.attributes.uv,normal=g.attributes.normal,p=g.attributes.position;const spans={};
 for(let face=0;face<3;face++){const ids=Array.from({length:p.count},(_,i)=>i).filter(i=>Math.abs([normal.getX(i),normal.getY(i),normal.getZ(i)][face])>.99);if(!ids.length)continue;const range=(f)=>Math.max(...ids.map(f))-Math.min(...ids.map(f));spans[face]={u:range(i=>uv.getX(i)),v:range(i=>uv.getY(i))};}
 assert(g.userData.ep01WoodWorldUV);assert(m.map&&m.normalMap&&m.roughnessMap);
 const pixels=m.map.image.getContext('2d').getImageData(0,0,m.map.image.width,m.map.image.height).data;
 rows.push({name:o.name,span:spans,size:g.parameters,roughness:m.roughness,normalScale:m.normalScale.toArray(),materialColor:m.color.toArray(),map:[m.map.image.width,m.map.image.height],mapHash:hash(Buffer.from(pixels)),sourceNormalSame:m.normalMap.source===TX.v6floorNormal.source});
 });assert.equal(rows.length,8);assert(rows.every(r=>r.sourceNormalSame));
 console.log(JSON.stringify({scope:'actual authored console speaker data, actual board PBR asset bytes and Grade1 named joinery mapping; no WebGL',sourceSHA:hash(src),gradeSHA:hash(fs.readFileSync(grade)),assets,rows},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
