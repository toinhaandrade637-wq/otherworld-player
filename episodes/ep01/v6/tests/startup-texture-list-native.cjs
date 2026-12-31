'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const ep=process.env.EP01_ROOT||path.resolve(__dirname,'..'),main=fs.readFileSync(path.join(ep,'src/main.js'),'utf8'),html=fs.readFileSync(path.join(ep,'index.html'),'utf8');
const from=main.indexOf('  const TEX_FILES ='),to=main.indexOf('  function texUrl(',from);assert(from>=0&&to>from);
const actual=vm.runInNewContext(main.slice(from,to)+'\n({names:TEX_FILES,extra:MORE_TEX})');
const names=Array.from(actual.names);assert.equal(names.length,43);assert.equal(new Set(names).size,names.length);
const preloads=[...html.matchAll(/<img\s+data-tex="([^"]+)"\s+src="([^"]+)"/g)].map(m=>[m[1],m[2]]),map=new Map(preloads);
const retired=['concrete_wide','door','courtyard'];
for(const k of retired){assert(!names.includes(k));assert(!map.has(k));assert(fs.statSync(path.join(ep,'assets/tex',k+'.jpg')).isFile(),'retained original asset');}
for(const [k,v] of preloads){assert(names.includes(k),'unrequested preload '+k);assert(fs.statSync(path.join(ep,v)).isFile());}
for(const k of names){const v=actual.extra[k]||map.get(k)||('assets/tex/'+k+'.jpg');assert(fs.statSync(path.join(ep,v)).isFile(),'missing retained startup image '+k);}
const bytes=retired.reduce((n,k)=>n+fs.statSync(path.join(ep,'assets/tex',k+'.jpg')).size,0);assert.equal(bytes,458130);
console.log(JSON.stringify({scope:'exact startup source list evaluated and HTML preload declarations, retained source files exist; no GPU/network timing or whole-scene render claim',sourceSHA:crypto.createHash('sha256').update(main).digest('hex'),startupNames:names.length,retainedPreloads:preloads.length,retiredStartupRequests:retired,retainedCompressedAssetBytes:bytes},null,2));
