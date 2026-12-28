/* V18: geometry first, actual photographic textures after first presented frame, optional HDR on user click. */
(function(){const cache=new Map();function script(name){if(cache.has(name))return cache.get(name);const p=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='src/'+name;s.async=true;s.onload=()=>resolve();s.onerror=()=>{s.remove();reject(Error('摄影资源加载失败：'+name));};document.head.append(s)});cache.set(name,p);p.catch(()=>{if(cache.get(name)===p)cache.delete(name)});return p;}
window.EP07DeferredPhoto={load:()=>Promise.all(['photo_pbr.js','photo_rock.js','photo_planks.js'].map(script))};
window.EP07DeferredScan={load:()=>script('scan_rocks_textures.js')};
window.EP07DeferredHDR={load:()=>script('sky_hdr.js')};})();