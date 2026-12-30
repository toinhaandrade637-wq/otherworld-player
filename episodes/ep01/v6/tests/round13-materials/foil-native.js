const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..'));
const T=require(path.join(ep,'src/three.min.js')),D=require(path.join(ep,'src/story.js'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),arrayHash=a=>hash(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const srgb=x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);
const stats=a=>{a.sort((a,b)=>a-b);return {min:a[0],median:a[Math.floor(a.length/2)],max:a.at(-1),mean:a.reduce((n,v)=>n+v,0)/a.length}};
function build(file,query){global.location={search:query};const p=path.resolve(file);delete require.cache[p];require(p);const api=global.EP01Wrapper,stage=new T.Group(),W=api.create(T,stage),m=W.top.material[0],a=m.map.image.data,r=m.roughnessMap.image.data,channels=[[],[],[]],F0=[[],[],[]],rough=[];
 for(let i=0;i<a.length;i+=4){for(let c=0;c<3;c++){channels[c].push(a[i+c]);const lin=srgb(a[i+c]/255);F0[c].push(.04*(1-m.metalness)+lin*m.metalness);}rough.push(m.roughness*r[i+1]/255);}
 let state=[];
 for(let t of [0,2.82,2.90,3.10,3.40,478.5,479,480.2,481.4,1000]){const s=D.directorWrapperAt(t);W.render({directorWrapper:s});
  const geos=[W.top,W.bottom,W.edge].map(o=>({name:o.name,groups:o.geometry.groups.map(g=>({...g})),attributes:Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,v])=>[k,arrayHash(v.array)])),index:arrayHash(o.geometry.index.array)}));
  let rays=[];for(let x of [-.012,-.004,.001,.0022,.003,.0049,.0052,.012])for(let z of [-.010,.002,.0036,.006,.0089,.0092,.011]){let X=s.p[0]+x,Z=s.p[2]+z;const y=api.supportY(s,X,Z),h=W.rayNormal(X,Z);if(h){assert(Number.isFinite(y));assert(Math.abs(y-h.point[1])<2e-7,'actual sheet support and ray mismatch');}rays.push({x,z,y,h});}
  assert.equal(W.rayNormal(s.p[0]+.0035,s.p[2]+.006).material,m.name);state.push({t,geos,rays});}
 return {sourceSHA256:hash(fs.readFileSync(p)),query,roughScalar:m.roughness,metalness:m.metalness,specularIntensity:m.specularIntensity,envIntensity:m.envMapIntensity,bumpScale:m.bumpScale,anisotropy:m.anisotropy,side:m.side,colorChannels:channels.map(stats),dielectricConductorF0:F0.map(stats),effectiveTextureRoughness:stats(rough),mapHash:arrayHash(a),roughMapHash:arrayHash(r),bumpMapHash:arrayHash(m.bumpMap.image.data),paperMapHash:arrayHash(W.top.material[1].map.image.data),paperProps:[W.top.material[1].roughness,W.top.material[1].metalness,W.top.material[1].envMapIntensity],geometryAndRayHash:hash(JSON.stringify(state)),rays:state.reduce((n,t)=>n+t.rays.length,0)};
}
const baseline=process.argv[2],candidate=process.argv[3]||path.join(ep,'src/director-wrapper.js');assert(baseline,'Pass baseline wrapper source file path');const x=build(baseline,''),y=build(candidate,''),z=build(candidate,'?foilFinish=1');
assert.deepEqual({...x,sourceSHA256:null},{...y,sourceSHA256:null});for(const k of ['roughMapHash','bumpMapHash','paperMapHash','paperProps','geometryAndRayHash','metalness','envIntensity','anisotropy','bumpScale','side'])assert.deepEqual(y[k],z[k]);
console.log(JSON.stringify({ok:true,x,y,z,scope:'real Three r160 wrapper native material bytes, actual director time samples, geometry and support/ray equality; physically plausible conductor candidate, no GPU A/B or material sample measurement'},null,2));
