from pathlib import Path
import ast,re,json,shutil,hashlib
h=Path(__file__).resolve().parent;w=h.parent;src=w/'v17_final_art_candidate';out=h/'candidate';out.mkdir(exist_ok=True)
raw='EP07_镜像群岛_V15_candidate.html';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert H(src/raw)=='55972cf128e5c9beb459afb3359a53ffd28e31517a9d2fe9f4e3ab9e6a8b9a74'
names=ast.literal_eval(re.search(r'^names=(\[.*\])',(src/'pack.py').read_text(),re.M).group(1));
for n in names+['shell.html','pack.py','ep07-lighting-v10.js']:shutil.copy2(src/n,out/n)
p=out/'scan_rocks.js';s=p.read_text();m=re.search(r'const A=(\{.*\});\nconst dec',s,re.S);A=json.loads(m.group(1));orig_data={k:v.pop('tex') for k,v in A.items()};enc=lambda a:json.dumps(a,separators=(',',':'),ensure_ascii=False)
s=s[:m.start(1)]+enc(A)+s[m.end(1):]
# Geometry decode, exact metadata, topology and material identity stay unchanged.
old=s[s.index('let mat=cache.get(key);'):s.index('let out={geo,mat};')]
new='''let mat=cache.get(key);if(!mat){
 const tex=textureCache.get(key);
 // Linear .17 is exactly the scan shader's normalization reference, so
 // the real draped shell already matches its bedrock, with no white slab.
 const color=tex?new T.Color(0xffffff):new T.Color().setRGB(.17,.17,.17);
 mat=new T.MeshStandardMaterial({color,map:tex?.map??null,normalMap:tex?.normalMap??null,roughnessMap:tex?.arm??null,aoMap:tex?.arm??null,metalness:0,roughness:1,side:T.DoubleSide});
 mat.normalScale.set(.72,.72);mat.userData={ep07Scan:true,source:a.source,license:a.license};cache.set(key,mat);}
'''
s=s.replace(old,new)
s=s.replace('let cache=new Map();', '''let cache=new Map(),textureCache=new Map(),textureData=null,texturePromise=null;
const types=['map','normalMap','arm'],pendingKeys=()=>Object.keys(A).filter(k=>cache.has(k)&&!textureCache.has(k));
function registerTextures(data){
 if(textureData)return;
 if(!data||Object.keys(data).length!==Object.keys(A).length)throw Error('EP07 scan texture keys mismatch');
 for(let k of Object.keys(A))for(let name of types){if(typeof data[k]?.[name]!=='string'||!data[k][name].startsWith('data:image/'))throw Error('EP07 scan texture missing '+k+':'+name);}
 textureData=data;
}
function bind(mat,tex){
 // Reuse the exact same shared MeshStandardMaterial and its drape shader.
 // No replacement of meshes, custom depth materials, or geometry.
 mat.color.setHex(0xffffff);mat.map=tex.map;mat.normalMap=tex.normalMap;mat.roughnessMap=tex.arm;mat.aoMap=tex.arm;mat.needsUpdate=true;
}
async function loadTextures(T){
 if(texturePromise)return texturePromise;
 if(!pendingKeys().length)return {ok:true,materials:textureCache.size};
 texturePromise=(async()=>{
  await window.EP07DeferredScan?.load?.();
  if(!textureData)throw Error('EP07 scan texture payload unavailable');
  const loader=new T.TextureLoader();
  while(pendingKeys().length){const needed=pendingKeys(),ready=new Map(),all=[];
  try{
   // Decode concurrently after real first frame. Commit as one transaction
   // after all original texture bytes decode; no partial material falsely ready.
   const jobs=needed.flatMap(k=>types.map(async name=>{
    const tex=await loader.loadAsync(textureData[k][name]);all.push(tex);
    tex.colorSpace=name==='map'?T.SRGBColorSpace:T.NoColorSpace;tex.flipY=false;tex.anisotropy=4;
    let record=ready.get(k);if(!record){record={};ready.set(k,record);}record[name]=tex;
   }));const outcome=await Promise.allSettled(jobs);const failed=outcome.find(q=>q.status==='rejected');if(failed)throw failed.reason;
   for(let [k,tex] of ready){textureCache.set(k,tex);const mat=cache.get(k);if(mat)bind(mat,tex);}
  }catch(err){for(let tex of all)tex.dispose();throw err;}
  }
  return {ok:true,materials:textureCache.size};
 })();
 try{return await texturePromise;}finally{texturePromise=null;}
}
''')
s=s.replace('window.EP07GeoScan={metadata:', 'window.EP07GeoScan={registerTextures,loadTextures,textureStatus:()=>({payload:!!textureData,loadedKeys:textureCache.size,loading:!!texturePromise&&!textureCache.size}),metadata:')
p.write_text(s)
(out/'scan_rocks_textures.js').write_text('/* Exact original CC0 Poly Haven scan albedo/normal/ARM bytes, delayed payload only. */\nwindow.EP07GeoScan.registerTextures('+enc(orig_data)+');\n')
# Pack raw remains self-contained; actual web split wrapper defers payloads.
names.insert(names.index('scan_rocks.js')+1,'scan_rocks_textures.js')
p=out/'pack.py';s=p.read_text();s=re.sub(r'^names=\[.*\]','names='+repr(names),s,flags=re.M);p.write_text(s)
p=out/'main.js';s=p.read_text()
old="await window.EP07DeferredPhoto?.load?.();if(window.EP07PhotoPBR)"
new="await Promise.all([window.EP07DeferredPhoto?.load?.(),window.EP07GeoScan?.loadTextures?.(T)]);if(window.EP07PhotoPBR)"
assert s.count(old)==1;s=s.replace(old,new)
# For future on-demand faces with additional scan keys, await their real textures
# as part of the existing photographic face queue, without decoding unused keys.
oldDrain='try{await window.EP07PhotoRock?.apply(g);'
assert s.count(oldDrain)==1;s=s.replace(oldDrain,'try{await window.EP07GeoScan?.loadTextures?.(T);await window.EP07PhotoRock?.apply(g);')
start=s.index('let hdrHandle=null;');end=s.index("\n$('variant').onchange",start)
s=s[:start]+'''let hdrHandle=null,hdrPending=false;$('hdr').onclick=async()=>{
 if(sessionKind==='formal'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active){toast('退出实走后切换光照对照');return}
 if(hdrPending){toast('真实HDR资源正在准备');return}
 try{if(hdrHandle){hdrHandle.restore();hdrHandle=null;$('hdr').classList.remove('active');toast('恢复原本的阴天导演光组')}
 else{hdrPending=true;if(!window.EP07HDR){toast('正在加载真实摄影HDR环境');await window.EP07DeferredHDR?.load?.();}
 // Async completion must not change the lighting of a newly entered formal
 // or walking mode. The original selected light stays untouched on cancel.
 if(sessionKind==='formal'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;
 if(!window.EP07HDR)throw Error('HDR资源不可用');
 hdrHandle=window.EP07HDR.apply({T,renderer,scene,sky,lightingGain:.50,skyGain:.72,directionalScale:.60,hemisphereScale:.35});$('hdr').classList.add('active');toast('已启用真实摄影HDR环境光 · 与原导演光组独立对照')}
 lastInput=performance.now();renderer.shadowMap.needsUpdate=true;water.setReflection?.(true)
 }catch(e){toast('实拍HDR不可用，保留原光组：'+e.message)}finally{hdrPending=false}
};'''+s[end:]
p.write_text(s)
# Production split wrapper candidate. Deferred scripts are local same-origin.
photo=['photo_pbr.js','photo_rock.js','photo_planks.js'];deferred=set(photo+['scan_rocks_textures.js','sky_hdr.js']);
loader='''<script>/* V18: geometry first, actual photographic textures after first presented frame, optional HDR on user click. */
(function(){const cache=new Map();function script(name){if(cache.has(name))return cache.get(name);const p=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='src/'+name;s.async=true;s.onload=()=>resolve();s.onerror=()=>{s.remove();reject(Error('摄影资源加载失败：'+name));};document.head.append(s)});cache.set(name,p);p.catch(()=>{if(cache.get(name)===p)cache.delete(name)});return p;}
window.EP07DeferredPhoto={load:()=>Promise.all(['photo_pbr.js','photo_rock.js','photo_planks.js'].map(script))};
window.EP07DeferredScan={load:()=>script('scan_rocks_textures.js')};
window.EP07DeferredHDR={load:()=>script('sky_hdr.js')};})();</script>'''
blocks=[]
for n in names:
 if n in deferred:blocks.append('');continue
 if n=='main.js':blocks.append(loader)
 blocks.append(f'<script src="src/{n}"></script>')
shell=(out/'shell.html').read_text();wrapper=shell.replace('<!--SCRIPTS-->','\n'.join(blocks));(h/'split-wrapper.html').write_text(wrapper)
(h/'loader.js').write_text(loader[loader.index('>')+1:loader.rindex('</script>')]);
rawbytes=shell.replace('<!--SCRIPTS-->','<script>\n'+'\n'.join((out/n).read_text()for n in names)+'\n</script>').encode();(out/raw).write_bytes(rawbytes)
# Source payload identity and bytes.
oldnames=ast.literal_eval(re.search(r'^names=(\[.*\])',(src/'pack.py').read_text(),re.M).group(1))
basefirst=sum((src/n).stat().st_size for n in oldnames if n not in photo);newfirst=sum((out/n).stat().st_size for n in names if n not in deferred)
meta={'baseline':H(src/raw),'candidate':H(out/raw),'oldFirstScriptBytes':basefirst,'newFirstScriptBytes':newfirst,'reductionBytes':basefirst-newfirst,'oldScanBytes':(src/'scan_rocks.js').stat().st_size,'newGeometryScanBytes':(out/'scan_rocks.js').stat().st_size,'newScanTextureBytes':(out/'scan_rocks_textures.js').stat().st_size,'deferredHDRBytes':(out/'sky_hdr.js').stat().st_size,'newWrapperSHA256':H(h/'split-wrapper.html'),'notes':'actual uncompressed script payload totals; no real performance claim; monolithic includes payload bytes and has no network-size reduction.'}
(h/'build-report.json').write_text(json.dumps(meta,indent=2));print(json.dumps(meta))
