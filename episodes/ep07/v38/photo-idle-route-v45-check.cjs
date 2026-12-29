const assert=require('node:assert/strict'),fs=require('fs');const s=fs.readFileSync(__dirname+'/src/main.js','utf8'),a=s.indexOf('function photoLoadBusy(){'),b=s.indexOf('// Yield a real input/event task',a);
const state={run38:null,playing:false,drag:null,dive:null,pinchPrev:null,gate:false,walkMoving:false,lastInput:0,now:5000,captureBufferTemporary38:false,ctx:{}};
let focused=null, panel={hidden:false},list={offsetParent:{},contains:e=>!!e};
const doc={getElementById:k=>k==='studio-panel'?panel:list,get activeElement(){return focused;}},window={parent:{document:doc},ep07:{}};
const props=Object.keys(state),fn=new Function('window','performance','openingGateMoving',...props,s.slice(a,b)+'return photoLoadBusy()');
const busy=()=>fn(window,{now:()=>state.now},()=>state.gate,...props.map(k=>state[k]));
assert.equal(busy(),false,'open route panel is not perpetual busy');state.run38={playing:false};assert.equal(busy(),false,'paused route permits material completion');
for(const k of ['transition','cutPending','playing','loading']){state.run38={[k]:true};assert(busy(),k);}
state.run38={guideHold:{phase:'gpu'}};assert(busy());state.run38={guideHold:{phase:'awaiting-frame'}};assert(busy());state.run38={guideHold:{phase:'shown'},playing:true};assert(busy());state.run38={guideHold:{phase:'shown'},playing:false};assert(!busy());
state.run38=null;focused={matches:()=>true};assert(busy(),'active search');focused={matches:()=>false};assert(!busy(),'button focus is safe');
state.lastInput=4999;assert(busy());state.lastInput=0;for(const k of ['playing','drag','dive','pinchPrev','gate','walkMoving','captureBufferTemporary38']){state[k]=true;assert(busy(),k);state[k]=false;}
for(const k of ['walk','islandWalk']){window.ep07[k]={active:true};assert(busy());delete window.ep07[k];}
window.ep07.islandWalk={pending:true};assert(busy());window.ep07.islandWalk=null;state.ctx.photoCaptureBusy=true;assert(busy());
console.log('PASS stable paused route allows PBR; active movement/input, pending frame/capture gate all protected');
