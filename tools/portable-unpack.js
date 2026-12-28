/* Offline archive loader; original bytes verified by size + SHA-256 when Web Crypto is available. */
window.OWUnpack={
 async load(i){window.OW_PACKS=window.OW_PACKS||{};for(let n=0;n<i.parts.length;n++){if(window.OW_PACKS[i.key]?.[n])continue;await new Promise((resolve,reject)=>{let s=document.createElement('script');s.src=i.parts[n];s.onload=resolve;s.onerror=()=>reject(Error('无法读取 '+i.parts[n]));document.head.append(s)});}
 let parts=window.OW_PACKS[i.key].map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)));
 const compressed=new Blob(parts), raw=await new Response(compressed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(raw.byteLength!==i.size)throw Error('字节数不匹配');if(window.crypto?.subtle){let h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==i.sha256)throw Error('SHA-256 不匹配')}
 return raw;
 },
 download(bytes,name,type){let u=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);}
};
