// Reversible transport of the derived, licensed domestic short-haired GLB only.
// Integer modulo-2^32 delta and interleaved byte shuffle; no geometric quantization.
const sha256=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
export async function loadCatRetargetTransport(base,fetcher=fetch){
 const response=await fetcher(base+'cat-short-hair-v37-manifest.json');if(!response.ok)throw Error('cat retarget manifest '+response.status);
 const m=await response.json();
 if(m.format!=='ep01-glb-lane-shuffle-gzip-v1'||!Array.isArray(m.parts)||!m.parts.length||!Array.isArray(m.transforms)||!Number.isSafeInteger(m.bytes)||m.bytes<=0||m.bytes>60000000||!Number.isSafeInteger(m.packedBytes)||m.packedBytes<=0||m.packedBytes>m.bytes)throw Error('invalid cat retarget manifest');
 let position=0;
 const parts=m.parts.map(p=>{if(!/^cat-short-hair-v37\.glb\.gz\.part[0-9]{2}$/.test(p.file)||!Number.isSafeInteger(p.bytes)||p.bytes<=0||p.bytes>740000||!/^[0-9a-f]{64}$/.test(p.sha256))throw Error('invalid cat retarget part');const out={...p,offset:position};position+=p.bytes;return out;});
 if(position!==m.packedBytes)throw Error('cat retarget packed length mismatch');
 const packed=new Uint8Array(m.packedBytes);let next=0;
 await Promise.all(Array.from({length:Math.min(4,parts.length)},async()=>{while(next<parts.length){const p=parts[next++],r=await fetcher(base+p.file);if(!r.ok)throw Error('cat retarget part '+p.file+' '+r.status);const b=await r.arrayBuffer();if(b.byteLength!==p.bytes||await sha256(b)!==p.sha256)throw Error('cat retarget part corrupt '+p.file);packed.set(new Uint8Array(b),p.offset);}}));
 if(await sha256(packed)!==m.packedSha256)throw Error('cat retarget packed signature mismatch');
 if(typeof DecompressionStream!=='function')throw Error('cat retarget requires gzip decompression');
 const raw=new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());if(raw.byteLength!==m.bytes)throw Error('cat retarget decoded length mismatch');
 const ordered=[...m.transforms].sort((a,b)=>a.offset-b.offset);let prior=0;
 for(const {offset,bytes,stride,kind} of ordered){
  if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(bytes)||!Number.isSafeInteger(stride)||offset<prior||bytes<=0||stride<=0||stride>128||bytes%stride!==0||offset+bytes>raw.length||!['shuffle','delta32-shuffle'].includes(kind)||(kind==='delta32-shuffle'&&stride!==4))throw Error('invalid cat retarget byte transform');
  prior=offset+bytes;const lanes=raw.slice(offset,offset+bytes),n=bytes/stride;
  for(let j=0;j<stride;j++)for(let i=0;i<n;i++)raw[offset+i*stride+j]=lanes[j*n+i];
  if(kind==='delta32-shuffle'){const view=new DataView(raw.buffer,offset,bytes);let x=view.getUint32(0,true);for(let i=1;i<n;i++){x=(x+view.getUint32(i*4,true))>>>0;view.setUint32(i*4,x,true);}}
 }
 if(await sha256(raw)!==m.sha256)throw Error('cat retarget decoded signature mismatch');return raw.buffer;
}
