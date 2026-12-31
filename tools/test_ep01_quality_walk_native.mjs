import assert from 'node:assert/strict';
import {assertQualityTransition} from './test_ep01_quality_walk.mjs';
const clone=structuredClone;
function fixture(mode='human',live=false){
  const rule={phase:'running',elapsed:10,remaining:1790,clock:'00:10',limit:1800,events:2,chips:[false,false,false],rescue:{active:false},out:{},palms:{}};
  const before={instance:1,frameTimestamp:1000,frameNumber:10,activeCamera:'hero',running:live,live,
    camera:{position:[1,mode==='micro'?.033:1.556,2],quaternion:[0,.22,0,.975],lens:[62,.025,100,1.5]},
    walk:{active:true,mode,p:[1,2],yaw:.4,pitch:.11,height:mode==='micro'?.027:1.55,radius:mode==='micro'?.012:.19,speed:mode==='micro'?.095:1.35,moving:false,locked:false,observerRelocation:null},
    quality:{mode:'low',drawingBuffer:{width:576,height:324}},rule,liveWitness:live?{players:{zhou:{p:[1,2]}},resource:{ok:true},events:[]}:null};
  const after=clone(before);after.frameTimestamp+=500;after.frameNumber++;after.quality={mode:'standard',drawingBuffer:{width:800,height:450}};
  if(live){after.rule.elapsed+=.5;after.rule.remaining-=.5;}
  return {before,after,opt:{mode:'standard',walk:mode,live}};
}
let positives=0,negatives=0;
for(const [m,l] of [['human',false],['micro',false],['human',true]]){
  const {before,after,opt}=fixture(m,l);assertQualityTransition(before,after,opt);positives++;
}
const cases=[
 ['scene replacement',x=>x.instance=2],['unchanged quality',x=>x.quality.mode='low'],['not rendered',x=>x.frameNumber=10],
 ['invalid buffer',x=>x.quality.drawingBuffer.width=0],['no buffer change',x=>x.quality.drawingBuffer={width:576,height:324}],
 ['camera ID',x=>x.activeCamera='desk'],['live mode',x=>x.live=true],['play state',x=>x.running=true],
 ['camera position',x=>x.camera.position[0]+=.1],['camera direction',x=>x.camera.quaternion[1]+=.1],['lens',x=>x.camera.lens[0]+=1],
 ['walk off',x=>x.walk.active=false],['walk mode',x=>x.walk.mode='micro'],['moving',x=>x.walk.moving=true],['locked',x=>x.walk.locked=true],
 ['feet',x=>x.walk.p[0]+=.1],['yaw',x=>x.walk.yaw+=.1],['pitch',x=>x.walk.pitch+=.1],['eye height',x=>x.walk.height+=.1],
 ['radius',x=>x.walk.radius+=.1],['speed',x=>x.walk.speed+=.1],['relocation',x=>x.walk.observerRelocation={reason:'bad'}],
 ['phase',x=>x.rule.phase='failed'],['paused clock',x=>x.rule.elapsed+=.5],['paused rule',x=>x.rule.events++]
];
for(const [name,mutate] of cases){const {before,after,opt}=fixture();mutate(after);assert.throws(()=>assertQualityTransition(before,after,opt),name);negatives++;}
for(const [name,mutate] of [
 ['stalled clock',x=>x.rule.elapsed=10],['accelerated clock',x=>x.rule.elapsed=12],['remaining clock',x=>x.rule.remaining=100],
 ['score',x=>x.rule.chips[0]=true],['live player change',x=>x.liveWitness.players.zhou.p[0]+=1],['live resource change',x=>x.liveWitness.resource.ok=false],
 ['live event change',x=>x.liveWitness.events.push('reset')]
]){const {before,after,opt}=fixture('human',true);mutate(after);assert.throws(()=>assertQualityTransition(before,after,opt),name);negatives++;}
console.log(JSON.stringify({status:'PASS_NATIVE_ASSERTION_FIXTURES_ONLY',positives,negatives,note:'Not a browser run; synthetic snapshots only.'},null,2));
