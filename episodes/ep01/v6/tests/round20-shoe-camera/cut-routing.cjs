'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const p=path.join(process.env.FROZEN,'episodes/ep01/v6/src'),b=path.join(process.env.BASELINE,'episodes/ep01/v6/src');
const L=require(p+'/layout.js'),Story=require(p+'/story.js'),Game=require(p+'/state.js'),text=fs.readFileSync(p+'/main.js','utf8'),base=fs.readFileSync(b+'/main.js','utf8');
const take=(s,a,z)=>{let i=s.indexOf(a),j=s.indexOf(z,i+1);assert(i>=0&&j>i);return s.slice(i,j)};
const lens=take(text,'  function storyLens(q){','  function applyStoryCamera(q){'),oldLens=take(base,'  function storyLens(q){','  function applyStoryCamera(q){');
const seek=take(text,'  function seekStory(t,keepCamera=true){','  function drawActorPaths(){'),review=take(text,'  function reviewStation(id){','  function startWholePlayback(){');
const framePrefix=take(text,'  function frame(now) {','    if(!liveMode&&!storyMode&&preview)')+'\n  }';
const original=new Function(oldLens+'\nreturn storyLens')();
const unit=new Function('L','Story','Game',`
let liveMode=false,storyMode=true,clockOn=false,storyT=0,coldOpen=false,storyActor='',storyEnd=1800,storyPlaying=false,activeReviewId=null,playWhole=false,dirty=false,lastNow=0,qaManual=true,activeCamId='cat',liveClock=42,stepCount=0,renderCount=0;
const state={},calls=[],document={hidden:false},$=id=>state[id]||(state[id]={value:id==='storySpeed'?'1':'',checked:false,textContent:''}),stageView={q:Story.sample(0),render(q){this.q=q;renderCount++},last(){return this.q}};
function sampleStory(t){return Story.sample(t)}
function applyCameraPreset(id){activeCamId=id;calls.push(id)}
function clearScout(){}function syncVacuum(){}function applyStoryCamera(){}function fmtTime(t){return String(t)}
function leaveLive(){liveMode=false;}function requestAnimationFrame(){}function liveStep(){stepCount++}
${lens}
${seek}
${review}
${framePrefix}
function configure(t,camera,opts={}){liveMode=!!opts.live;storyMode=true;storyPlaying=opts.play!==false;storyT=t;activeCamId=camera;lastNow=0;calls.length=0;renderCount=0;stepCount=0;qaManual=true;$('storyPaths').checked=!!opts.paths;stageView.q=Story.sample(t);}
function inspect(){return {t:storyT,camera:activeCamId,calls:calls.slice(),renderCount,liveClock,stepCount,storyPlaying,liveMode,q:stageView.q.t};}
return {storyLens,reviewStation,seekStory,frame,configure,inspect};`)(L,Story,Game);
const rows=[];
for(let t of [-10.9,-10,-.1,0,9.1,15.2,74,478.65,480.25,484,699,720,765,1112,1287.999,1288,1288.001,1289.999,1290,1290.001,1367.999,1368,1368.001,1371.999,1372,1372.001,1410,1608,1611,1631,1763,1774,1800]){
 let q=Story.sample(t),before=original(q),after=unit.storyLens(q),expected=((t>=1288&&t<=1290)||(t>=1368&&t<=1372))?'shoe_handoff':before;
 assert.equal(after,expected);assert(L.CAMERAS.some(c=>c.id===after));rows.push({t,before,after});
}
const transitions=[];
for(let [t,from,to] of [[1287.999,'cat','shoe_handoff'],[1289.999,'shoe_handoff','cat'],[1367.999,'cat','shoe_handoff'],[1371.999,'shoe_handoff','cat']]){
 unit.configure(t,from);unit.frame(2);let result=unit.inspect();assert.equal(result.camera,to);assert.equal(result.calls.length,1);assert.equal(result.renderCount,1);assert(Math.abs(result.t-t-.002)<1e-8);transitions.push(result);
}
unit.configure(1367.999,'cat',{live:true});unit.frame(2);let liveFrame=unit.inspect();assert.equal(liveFrame.camera,'cat');assert.equal(liveFrame.calls.length,0);assert.equal(liveFrame.renderCount,0);assert.equal(liveFrame.t,1367.999);
unit.configure(1369.94,'cat',{live:true});assert(unit.reviewStation('shoe_handoff'));let liveReview=unit.inspect();assert.equal(liveReview.camera,'shoe_handoff');assert.equal(liveReview.t,1369.94);assert.equal(liveReview.renderCount,0);assert.equal(liveReview.liveClock,42);
unit.configure(1369.94,'cat',{play:false});assert(unit.reviewStation('shoe_handoff'));let pausedReview=unit.inspect();assert.equal(pausedReview.camera,'shoe_handoff');assert.equal(pausedReview.t,1370.35);assert.equal(pausedReview.storyPlaying,false);unit.frame(2000);assert.deepEqual(unit.inspect(),pausedReview);
unit.configure(1367.999,'top',{paths:true});unit.frame(2);let pathView=unit.inspect();assert.equal(pathView.camera,'top');assert.equal(pathView.calls.length,0);
unit.configure(1287.999,'cat',{play:false});unit.seekStory(1288.001,false);let deliberateSeek=unit.inspect();assert.equal(deliberateSeek.camera,'shoe_handoff');
console.log(JSON.stringify({scope:'Production storyLens, seekStory, reviewStation and frame prefix extracted verbatim from isolated candidate; actual Story.sample, Layout and Game imported; camera/DOM/live state sinks are test doubles, not real browser/live proof. Native geometry boundary ray evidence separate.',baseMain:crypto.createHash('sha256').update(base).digest('hex'),candidateMain:crypto.createHash('sha256').update(text).digest('hex'),rows,transitions,liveFrame,liveReview,pausedReview,pathView,deliberateSeek},null,2));
