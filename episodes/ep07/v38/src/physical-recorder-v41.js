/* Native private recorder candidate. Captures the SAME incoming private
 * AudioNode bus heard in an actual booth. No microphone permission, no
 * predetermined clue waveform, no game-route or answer input.
 * Actual room acoustic/path certification remains required from an external
 * physical implementation. Without it no sample is returned.
 */
(function(G){'use strict';
 async function create({audioContext,bus,physicalScope,maxSeconds=3,minSeconds=.12}={}){
  const reject=reason=>({ok:false,reason,start:()=>false,current:()=>null,consume:()=>null,close:()=>{}});
  if(!audioContext?.audioWorklet||!bus||typeof physicalScope!=='function')return reject('actual private audio bus/worklet not connected');
  const code=`class P extends AudioWorkletProcessor{process(i,o){const input=i[0]?.[0];if(input?.length)this.port.postMessage(new Float32Array(input));const out=o[0]?.[0];if(out)out.fill(0);return true}}registerProcessor('ep07-private-recorder-v41',P);`;
  let url,node,mute;try{url=URL.createObjectURL(new Blob([code],{type:'application/javascript'}));await audioContext.audioWorklet.addModule(url);node=new AudioWorkletNode(audioContext,'ep07-private-recorder-v41',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});mute=audioContext.createGain();mute.gain.value=0;bus.connect(node);node.connect(mute);mute.connect(audioContext.destination);}catch(e){if(url)URL.revokeObjectURL(url);return reject('private recorder worklet unavailable: '+e.message);}finally{if(url)URL.revokeObjectURL(url);}
  const sr=audioContext.sampleRate,limit=Math.floor(maxSeconds*sr),min=Math.ceil(minSeconds*sr);let serial=0,active=null,ready=null;
  function same(a,b){return a&&b&&a.actorId===b.actorId&&a.side===b.side&&a.station===b.station&&a.visit===b.visit&&a.physicalFace===b.physicalFace;}
  function liveScope(s){return s?.docked===true&&s.privateConnected===true&&s.audioPathCertified===true&&s.voiceAllowed===true&&typeof s.actorId==='string'&&['original','mirror'].includes(s.side)&&Number.isInteger(s.station)&&Number.isInteger(s.visit)&&Number.isFinite(s.elapsed)&&Number.isFinite(s.dockEnd)&&s.elapsed<s.dockEnd;}
  function allowed(s){return liveScope(s)&&s.actualButtonContact===true&&s.actualStroke===true;}
  function start(){const s=physicalScope();if(active&&!same(active.scope,s))active=null;if(ready&&!same(ready.scope,s))ready=null;if(!allowed(s)||active||ready)return false;active={scope:{...s},data:new Float32Array(limit),length:0,startedAt:s.elapsed};return true;}
  node.port.onmessage=e=>{if(!active)return;const s=physicalScope();if(!same(active.scope,s)||!liveScope(s)){active=null;return;}if(!allowed(s)){finish();return;}const pcm=e.data;if(!(pcm instanceof Float32Array))return;const n=Math.min(pcm.length,limit-active.length);active.data.set(pcm.subarray(0,n),active.length);active.length+=n;
   if(active.length>=limit)finish();};
  function finish(){const s=physicalScope();if(!active||!same(active.scope,s)||!liveScope(s)||active.length<min){active=null;return false;}
   // Downsample only for waveform display/transport state; keep actual captured
   // PCM in this private rig for audio playback. Each point is a real peak of
   // source samples; no random, scripted or synthesized clue values.
   const pcm=active.data.slice(0,active.length),N=Math.min(512,pcm.length),waveform=[];for(let i=0;i<N;i++){let lo=Math.floor(i*pcm.length/N),hi=Math.floor((i+1)*pcm.length/N),peak=0;for(let j=lo;j<hi;j++)if(Math.abs(pcm[j])>Math.abs(peak))peak=pcm[j];waveform.push(peak);}const scope=active.scope;
   ready={serial:'native-pcm-'+(++serial)+'-'+scope.station+'-'+scope.visit+'-'+scope.actorId,scope,tag:'实际私窗录音',waveform,durationSeconds:pcm.length/sr,description:'实际连接私窗声道的现场采样',captureScope:{actorId:scope.actorId,side:scope.side,station:scope.station,visit:scope.visit,physicalFace:scope.physicalFace},physicalCapture:true,pcm,sampleRate:sr};
   active=null;return true;}
  function current(){const s=physicalScope();if(!ready||!same(ready.scope,s)||!liveScope(s))return null;const {pcm,sampleRate,scope,...sample}=ready;return sample;}
  function consume(id){if(!ready||ready.serial!==id||!current())return null;const p=ready;ready=null;return p;}
  function close(){active=null;ready=null;try{bus.disconnect(node);node.disconnect();mute.disconnect();node.port.close();}catch(_){}}
  return{ok:true,start,finish,current,consume,close,physicallyCertified:false};
 }
 G.EP07PhysicalRecorderV41={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07PhysicalRecorderV41;
})(typeof window!=='undefined'?window:globalThis);
