// No sound output. Inspect automation targets from a moving Three camera.
'use strict';
const assert=require('node:assert/strict'),T=require('../three.min.js');
global.window=global;global.document={hidden:false,addEventListener(){}};global.addEventListener=()=>{};
const param=()=>({value:0,setTargetAtTime(x){assert.ok(Number.isFinite(x));this.value=x}});
const node=()=>({connect(){},start(){},gain:param(),delayTime:param(),pan:param(),frequency:param(),Q:param(),playbackRate:param()});
global.AudioContext=class{
 constructor(){this.sampleRate=8000;this.currentTime=1;this.destination=node()}
 createGain(){return node()}createDelay(){return node()}createStereoPanner(){return node()}
 createBufferSource(){return node()}createBiquadFilter(){return node()}resume(){}
 createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)}}
};
require('../cabin49.js');require('../harbor49.js');
(async()=>{
 const cam=new T.PerspectiveCamera(),ship=new T.Group(),hull=new T.Group();
 ship.position.set(3,0,17);ship.rotation.y=.44;hull.position.z=2.25;ship.add(hull);hull.name='ship.v6.physical_hull_center';
 const audio=EP07Harbor49({T,cam,ship});
 assert.equal(audio.stats().sources,0);assert.equal(await audio.toggle(),true);
 function listen(x,y,z,wet=0,preset='free'){
  cam.position.copy(hull.localToWorld(new T.Vector3(x,y,z)));
  audio.update({docked:true},'upper',false,preset,false,wet);return audio.stats();
 }
 const upper=listen(-8,2.8,-2),lower=listen(-8,-4,-2),sea=listen(-15,2,0,0,'cabin');
 assert.equal(upper.room,'cabin');assert.equal(upper.cutoff,lower.cutoff);
 assert.equal(upper.cutoff,listen(-8,2.8,-2,0,'cabin').cutoff);
 assert.equal(upper.inside,true);assert.equal(sea.inside,false);
 assert.ok(sea.cutoff>upper.cutoff);assert.ok(listen(-15,0,0,1).cutoff<upper.cutoff);
 assert.equal(listen(8,2.7,0).room,'helm');
 audio.park(true);assert.equal(audio.stats().parked,true);
 console.log('PASS audio rooms, mirror frame, preset independence, submersion, parked');
})().catch(e=>{console.error(e);process.exit(1)});
