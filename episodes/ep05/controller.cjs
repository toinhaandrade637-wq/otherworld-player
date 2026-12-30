const assert=require('node:assert/strict'),fs=require('fs'),canvas=require('@napi-rs/canvas'),vm=require('vm');
// Pass a freshly built offline bundle. Renderer stubs exercise the controller
// and the real scene/rig, and do not certify GPU performance or visual quality.
const tier=process.argv[3]||'normal';
global.sessionStorage={getItem:k=>null,setItem(k,v){this[k]=v}};
let page=fs.readFileSync(process.argv[2],'utf8'),scripts=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
let frame,ms=100;
class El{
 constructor(){this.children=[];this.dataset={};this.classList={contains:()=>false,toggle:()=>{},add:()=>{}};this.style={setProperty(){}};this.events={};this.clientHeight=768;this.clientWidth=1365;this.ownerDocument=this}
 querySelector(){return null} setPointerCapture(){}setAttribute(){} focus(){} addEventListener(k,v){this.events[k]=v}removeEventListener(){}getRootNode(){return this}append(...els){this.children.push(...els)}replaceChildren(){this.children=[]}
}
let els=new Map(),doc={createElement:s=>s==='canvas'?canvas.createCanvas(2,2):new El(),getElementById:k=>{if(!els.has(k))els.set(k,new El());return els.get(k)},body:new El(),documentElement:new El(),addEventListener(){}};
Object.assign(global,{tier,window:global,document:doc,top:global,self:global,innerWidth:1340,innerHeight:810,devicePixelRatio:1,requestAnimationFrame:cb=>{if(cb.name==='tick')frame=cb;else cb(ms)},addEventListener(){},Image:El});
let tick=(dt=200)=>{ms+=dt;frame(ms)}
let btn=()=>doc.getElementById('commands').children.filter(v=>!v.disabled)[0]
const stub=`THREE.WebGLRenderer=class{constructor(){if(tier==='boards')throw Error('test: no GL');this.shadowMap={};this.info={render:{frame:0}}} getContext(){return tier==='low'?{getExtension:()=>({}),getParameter:()=>'SwiftShader'}:null} setPixelRatio(){} setSize(){} render(scene,cam){scene.updateMatrixWorld();if(globalThis.pure)scene.traverseVisible(o=>{if(o.isSkinnedMesh)globalThis.leaked=true});this.info.render.frame++} dispose(){} forceContextLoss(){}};
THREE.TextureLoader=class{load(){return new THREE.Texture()}};
THREE.PMREMGenerator=class{fromScene(){return {texture:new THREE.Texture(),dispose(){}}} dispose(){}};`
scripts.splice(-1,0,stub)
const el=k=>doc.getElementById(k)
async function check(){
 for(const s of scripts)await vm.runInThisContext(s)
 const api=window.EP05;if(!api.ready||api.inspect().live===(tier==='boards'))throw Error('boot');tick();
 for(let c of api.getStudioState().cameras){api.setCamera(c.id);tick();if(api.inspect().active!==c.id)throw Error('shot')}
 assert.equal(api.getStudioState().cameras.length,35)
 el('film').onclick()
 for(let n=0;n<3;n++){
    el('film'+n).onclick()
    assert(el('filmImage').src.startsWith('data:image/webp;base64,'))
    assert(el('liveImage').src.startsWith('data:image/webp;base64,'))
    assert(el('controls').inert)
    el('mix').value=46;el('mix').oninput()
 }
 el('filmExit').onclick();assert(!el('controls').inert&&el('proof').hidden)
 console.log('35 shots + 3 comparisons OK');
 api.setCamera('team');tick();
 assert.equal(api.inspect().people,true);assert.equal(api.inspect().sound,false);
 if(tier!=='boards'){assert(api.inspect().drawnCast>0);api.invoke('focus');assert(!api.inspect().cinematic);api.invoke('focus')}
 el('cast').onclick();globalThis.pure=true;
 assert.equal(sessionStorage['ep05.cast5'],'off')
 for(const c of api.getStudioState().cameras){
  api.setCamera(c.id);tick()
  assert.equal(api.inspect().people,false);assert.equal(api.inspect().drawnCast,0)
  assert(c.thumb.includes('/empty/'));assert(el('film').hidden)
  if(tier==='boards')assert.equal(el('fallback').src,window.EMPTY05[c.id])
 }
 if(tier!=='boards'){
  api.invoke('tour:walk');tick();doc.getElementById('fw').onpointerdown({preventDefault(){}});for(let j=0;j<200;j++)tick()
  assert.equal(api.inspect().mode,'walk')
 }
 api.invoke('tour:start');tick();for(let j=0;j<615;j++)tick();console.log('rehearsal',api.inspect().phase);
 api.invoke('tour:23');for(let j=0;j<26;j++)tick()
 assert.equal(btn().textContent,'重新排演');btn().onclick();assert.equal(api.inspect().phase,0)
 api.invoke('tour:trial');
 tick(200);api.invoke('tour:plan');assert.equal(api.inspect().mode,'trial')
 assert.equal(api.inspect().active,'plan')
 const follow=el('commands').children.find(b=>b.textContent==='跟拍');assert(follow);follow.onclick()
 assert.equal(api.getStudioState().readout.clock,el('clock').textContent)
 let count=0;
 for(let i=0;i<1200;i++){
  tick();const s=api.inspect().trial;if(s.result){console.log('challenge',s.result,s.completed,s.elapsed);break}
  if(!s.running){const b=btn();console.log(s.k,b.textContent);b.onclick();count++}
 }
 if(api.inspect().trial.completed!==22)throw Error('trial did not finish');
 assert.equal(api.inspect().people,false);assert(!globalThis.leaked)
 api.invoke('tour:exit');globalThis.pure=false;api.invoke('space:people');api.setCamera('team');tick()
 assert.equal(api.inspect().people,true);assert.equal(sessionStorage['ep05.cast5'],'on')
 if(tier!=='boards')assert(api.inspect().drawnCast>0)
 assert.equal(api.inspect().renderer,tier==='boards'?'boards':'webgl')
 api.invoke('light:dusk');api.invoke('quality');api.dispose();console.log('controller OK')
}
check().catch(e=>{console.log('FAILED',String(e),e.stack.slice(-740));process.exit(1)})
