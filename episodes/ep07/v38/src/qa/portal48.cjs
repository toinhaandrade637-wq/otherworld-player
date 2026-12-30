// From episodes/ep07/v38. Check frame lifecycle with a DOM and renderer stand-in.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const frames=[],nodes={},noop=()=>{},events=new Map();
const element=()=>({style:{},dataset:{},setAttribute:noop,removeAttribute:noop,addEventListener:noop,
 remove(){this.isConnected=false},classList:{toggle:noop},querySelectorAll:()=>frames.filter(f=>f.isConnected&&f.dataset.portalFrame),
 appendChild(f){f.isConnected=true;frames.push(f)}});
const w={URL,Map,Set,Promise,console,setTimeout,clearTimeout,history:{},navigator:{deviceMemory:8},
 CustomEvent:class{constructor(type,x){this.type=type;this.detail=x?.detail}},
 addEventListener(k,fn){events.set(k,fn)},removeEventListener:noop,dispatchEvent(e){events.get(e.type)?.(e)},
 location:new URL('https://example.test/project/#ep07'),document:{title:'',addEventListener:noop,removeEventListener:noop,
 documentElement:element(),getElementById:id=>nodes[id]??=element(),createElement:element,querySelectorAll:()=>[]}};
w.window=w;
for(const file of ['scene-catalog.js','portal.js'])vm.runInNewContext(fs.readFileSync('../../../'+file,'utf8'),w);
const P=w.OtherworldPortal,nav=id=>{w.location.hash=id;events.get('hashchange')();assert.ok(P.getState().frameCount<=1)};
let sleep=0,wake=0,resumable=true,detail;
events.set('otherworld:scenechange',e=>detail=e.detail);
const f=frames[0];assert.match(f.src,/ep07/);
f.contentWindow={ep07:{studio48:{sleep(){sleep++;return true},wake(){wake++;return resumable}}}};
nav('props');assert.ok(f.inert&&f.isConnected&&!f.dataset.portalFrame);assert.equal(sleep,1);
nav('ep07');assert.equal(wake,1);assert.ok(detail.warmResume&&f.isConnected&&!f.inert);assert.equal(frames.length,2);
nav('overview');assert.equal(P.getState().frameCount,0);resumable=false;
nav('ep07');assert.ok(!detail.warmResume&&!f.isConnected);assert.equal(frames.length,3);
const fresh=frames.at(-1);fresh.contentWindow=f.contentWindow;w.navigator.deviceMemory=2;
nav('props');assert.ok(!fresh.isConnected);nav('ep07');
assert.ok(!detail.warmResume);P.reload();assert.equal(P.getState().frameCount,1);
P.destroy();assert.equal(frames.filter(f=>f.isConnected).length,0);console.log('PASS portal');
