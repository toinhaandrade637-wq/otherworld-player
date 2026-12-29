/* Director-local evidence tape, NOT a certified acoustic recording or game input.
 * It retains only the actual contact-derived foley PCM emitted in a continuous
 * named berth. No timeline seeking, mesh identity or game answer creates sound.
 * All samples preserve the original observed order; never disclose identity. */
(function(G){'use strict';
const RATE=48000,WINDOWS={1:[4.25,6.65],2:[10.30,11.50]};
function create(pcm){
 if(typeof pcm!=='function')throw Error('physical contact foley needed');
 let clips=new Map(),active=null;
 const valid=(e,u)=>e?.actualImpact===true&&['A','B'].includes(e.face)&&typeof e.support==='string'&&Array.isArray(e.point)&&e.point.length===3&&e.point.every(Number.isFinite)&&Number.isFinite(e.gap)&&e.gap>=-.00401&&e.gap<=.00601&&Number.isFinite(e.t)&&Math.abs(e.t-u)<1e-6;
 function reset(){clips.clear();active=null;}
 function abort(){active=null;}
 function observe(visit,u,continuous,events){
  const w=WINDOWS[visit];if(!w||!Number.isFinite(u)||!Array.isArray(events))return false;
  const [a,b]=w;
  if(u<a-.0001||u>b+.12){if(active?.visit===visit)active=null;return false;}
  if(!continuous){active=null;return false;}
  if(!active||active.visit!==visit){
   // Start near the beginning only; playing after a scrub into the middle
   // cannot create an apparently complete recording.
   if(u>a+.10)return false;
   active={visit,last:u,events:[],keys:new Set()};
  }else if(u<=active.last||u-active.last>.085){active=null;return false;}
  active.last=u;
  for(const e of events){
   if(!valid(e,u))continue;
   const key=e.face+':'+e.side+':'+e.t.toFixed(7);if(active.keys.has(key))continue;
   // Copy PCM generated from exactly the same event as the audible foley.
   const data=pcm(e,RATE);if(!(data instanceof Float32Array)||!data.length||!data.every(Number.isFinite))continue;
   active.keys.add(key);active.events.push({t:e.t,face:e.face,joined:!!e.joined,support:e.support,point:e.point.slice(),gap:e.gap,data:data.slice()});
  }
  if(u<b-.055)return false;
  const hits=active.events.sort((x,y)=>x.t-y.t||x.face.localeCompare(y.face));active=null;
  if(!hits.some(e=>e.face==='A')||!hits.some(e=>e.face==='B'))return false;
  clips.set(visit,hits);return true;
 }
 function status(){return{firstReady:clips.has(1),returnReady:clips.has(2),firstContacts:clips.get(1)?.length||0,returnContacts:clips.get(2)?.length||0,scope:'director-native-contact-foley',identityProof:false};}
 function read(kind){
  if(kind==='old'){const src=clips.get(1)?.[0];return src?{sampleRate:RATE,channels:[src.data.slice()],duration:src.data.length/RATE,scope:'same-stored-contact-foley'}:null;}
  if(kind!=='compare')return null;
  const src=clips.get(2);if(!src?.length)return null;
  const t0=src[0].t,n=Math.max(...src.map(e=>Math.round((e.t-t0)*RATE)+e.data.length)),out=[new Float32Array(n),new Float32Array(n)];
  for(const e of src){const o=Math.round((e.t-t0)*RATE),ch=e.face==='A'?0:1;for(let i=0;i<e.data.length;i++)out[ch][o+i]+=e.data[i];}
  // Preserve the level relationship without clipping, not separately normalized channels.
  let peak=1;for(const ch of out)for(const v of ch)peak=Math.max(peak,Math.abs(v));if(peak>1)for(const ch of out)for(let i=0;i<ch.length;i++)ch[i]/=peak;
  return{sampleRate:RATE,channels:out,duration:n/RATE,scope:'same-stored-contact-foley'};
 }
 function witness(visit){return (clips.get(visit)||[]).map(({data,...e})=>({...e,point:e.point.slice(),sourceSamples:data.length}));}
 return{observe,abort,reset,status,read,witness};
}
function play(ac,clip){if(!clip||!ac)return null;const b=ac.createBuffer(clip.channels.length,clip.channels[0].length,clip.sampleRate);clip.channels.forEach((c,i)=>b.copyToChannel(c,i));const s=ac.createBufferSource();s.buffer=b;s.connect(ac.destination);s.start();return s;}
G.EP07S1EvidenceLedgerV47={create,play};if(typeof module==='object'&&module.exports)module.exports=G.EP07S1EvidenceLedgerV47;
})(typeof window!=='undefined'?window:globalThis);
