const fs=require('fs'),vm=require('vm'),T=require(process.argv[2]),assert=require('assert');
global.window=global;global.THREE=T;
vm.runInThisContext(fs.readFileSync(process.argv[3],'utf8'));
const cast=EP07Characters.create(T),a=cast.make('original:zhou'),materials=new Map();
a.traverse(o=>{
 if(!o.isMesh||!o.material.isMeshStandardMaterial||materials.has(o.material))return;
 const m=o.material,k=m.userData.ep07CharacterFinishV45;if(!k)return;
 const v=new T.MeshLambertMaterial({vertexColors:m.vertexColors,side:m.side});
 assert(EP07CharacterSurfaceV45.configureFast(v,m));
 assert(v.userData!==m.userData);
 if(m.bumpMap){assert(v.bumpMap===m.bumpMap);assert(v.bumpScale===m.bumpScale);}
 const sh={vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader,uniforms:{}};
 v.onBeforeCompile(sh,{});
 assert(sh.vertexShader.includes('vEpUV=uv;'));
 assert(sh.fragmentShader.includes('vEpSkin'));
 if(k==='cloth') {assert(sh.fragmentShader.includes('vEpUV*.032'));assert(!sh.fragmentShader.includes('vBumpMapUv*.008'));assert(sh.fragmentShader.includes('epBeforeNormal'));}
 assert(o.geometry.attributes.epSkin&&o.geometry.attributes.uv);
 materials.set(m,{kind:k,fastProgramCacheKey:v.customProgramCacheKey().slice(0,80),bumpReused:!!v.bumpMap});
});
assert.equal(materials.size,4);
console.log(JSON.stringify([...materials.values()],null,2));
