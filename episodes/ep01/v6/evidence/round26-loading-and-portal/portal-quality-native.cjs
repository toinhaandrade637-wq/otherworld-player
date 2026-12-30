/* Actual candidate portal functions and real EP01 quality controller, DOM fixtures. */
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const source=fs.readFileSync(process.env.PORTAL,'utf8'),quality=require(path.join(process.env.FROZEN,'episodes/ep01/v6/src/graphics-quality.js'));
const slice=(a,b)=>{let i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i);return source.slice(i,j)};
const code=slice(" function command(id,value)"," let lightSig=")+"\n"+slice(" let qualitySig="," function groupKind(g){");
const bind=slice("$('studio-quality').onclick=","\n $('two-doors').onclick=");
const esc=slice(" document.addEventListener('keydown',e=>{if(e.key==='Escape')","\n window.addEventListener('message',e=>{");
const reset=slice("closeQuality();qualitySig='';qualitySceneEpoch++;","document.body.classList.toggle('no-scene'");
const renderer={ratio:1,domElement:{width:800,height:450},setPixelRatio(v){this.ratio=v;this.domElement.width=Math.floor(800*v);this.domElement.height=Math.floor(450*v)},getPixelRatio(){return this.ratio}};
const ctrl=quality.create({renderer,viewport:()=>({width:800,height:450}),devicePixelRatio:()=>1,deterministic:true});
class DOM{constructor(tag='div',id=''){this.tagName=tag.toUpperCase();this.id=id;this.hidden=true;this.disabled=false;this.children=[];this.attrs={};this.textContent='';}setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]}append(...nodes){this.children.push(...nodes);for(let n of nodes)n.parent=this}replaceChildren(){this.children=[]}contains(t){for(let o=t;o;o=o.parent)if(o===this)return true;return false}}
const els=new Map(),$=id=>{if(!els.has(id))els.set(id,new DOM('div',id));return els.get(id)};
$('quality-control').append($('studio-quality'),$('quality-menu'));$('studio-quality').append($('quality-current'));$('light-control').append($('light-menu'));
const el=(tag,c,t)=>Object.assign(new DOM(tag),{className:c,textContent:t??''}),listeners={},document={addEventListener:(k,f)=>(listeners[k]??=[]).push(f),body:{classList:{contains:()=>false}}};
const rows=[],calls=[],ui={pathPlaying:true,walk:true,camera:'door_clearance',pathT:27,gameT:112,scene:'ep01',endPathCalls:0,refresh:0,closedLight:0,panels:0,navChanges:0,toasts:[]};let handle;
let adapter={async invoke(id,value){calls.push({id,value,scene:ui.scene});if(id.startsWith('ep01:quality:')){let ok=ctrl.set(id.split(':').at(-1));handle.setStudio(ep01());return ok;}if(id==='settings:quality')return true;return false;},refresh(){ui.refresh++;handle.render();}};
const getAPI=()=>adapter;function ep01(){return {scene:'ep01',ready:true,activeCamera:ui.camera,readout:{freeWalking:ui.walk,walking:ui.walk},groups:[ctrl.group()]}}
const body=["let studio=ep01(),row={id:'ep01'},navOpen=false,openPanel=null,activePath=true;",
"const endPath=()=>{ui.endPathCalls++;ui.pathPlaying=false},showPanel=()=>{ui.panels++},toggleNav=()=>{ui.navChanges++},closeLight=()=>{$('light-menu').hidden=true;ui.closedLight++},toast=t=>ui.toasts.push(t),clean=()=>{closeQuality()};",code,bind,esc,
"return {setStudio:n=>{studio=n;renderQuality(n)},render:()=>renderQuality(studio),command,closeQuality,choices:qualityChoices,sceneChange:id=>{row={id};studio={scene:id,ready:false,groups:[]};"+reset+"},getStudio:()=>studio};"].join("\n");
const testFactory=new Function('$','el','api','document','ui','source','ep01','getAPI',body);
handle=testFactory($,el,getAPI,document,ui,source,ep01,getAPI);
function state(label){rows.push({label,visible:!$('quality-control').hidden,disabled:$('studio-quality').disabled,expanded:$('studio-quality').getAttribute('aria-expanded'),display:$('quality-current').textContent,items:$('quality-menu').children.map(b=>({label:b.children[0]?.textContent,role:b.attrs.role,checked:b.attrs['aria-checked'],disabled:b.disabled})),controlRatio:ctrl.state().pixelRatio,drawingBuffer:ctrl.state().drawingBuffer,path:ui.pathPlaying,walk:ui.walk,camera:ui.camera,pathT:ui.pathT,gameT:ui.gameT,endPathCalls:ui.endPathCalls});}
(async()=>{
 handle.setStudio(ep01());assert(!$('quality-control').hidden&&!$('studio-quality').disabled);assert.equal($('quality-menu').children.length,4);state('ep01-ready-four-real-adapter-modes');
 $('studio-quality').onclick();assert(!$('quality-menu').hidden);state('actual-top-menu-opens');
 const stale=$('quality-menu').children[2];await $('quality-menu').children[3].onclick();assert.equal(ctrl.state().mode,'high');assert.equal(ctrl.state().pixelRatio,1.5);assert($('quality-menu').hidden);state('actual-ep01-high-in-place');
 await handle.command('ep01:quality:low');assert.equal(ctrl.state().mode,'low');assert.equal(ui.endPathCalls,0);state('existing-settings-low-in-place');
 $('studio-quality').onclick();assert(!$('quality-menu').hidden);for(const f of listeners.keydown)f({key:'Escape',target:new DOM()});assert($('quality-menu').hidden);state('escape-close');
 $('studio-quality').onclick();for(const f of listeners.pointerdown)f({target:new DOM()});assert($('quality-menu').hidden);state('outside-pointer-close');
 const beforeCalls=calls.length;ui.scene='ep02';handle.sceneChange('ep02');assert($('quality-control').hidden&&$('studio-quality').disabled);handle.setStudio({scene:'ep02',ready:true,groups:[{id:'light',items:[{type:'button',id:'light:day',label:'Landscape'}]}]});await stale.onclick();assert.equal(calls.length,beforeCalls);state('switch-unsupported-stale-choice-refused');
 // Future adapter contract fixture, NOT claim additional current scene support.
 ui.scene='fixture-select';handle.sceneChange('fixture-select');handle.setStudio({scene:'fixture-select',ready:true,groups:[{id:'settings',items:[{id:'settings:quality',label:'画质',type:'select',value:'b',options:[{value:'a',label:'甲'},{value:'b',label:'乙'},{value:'c',label:'丙',disabled:true}]},{type:'button',id:'settings:other',label:'not quality'}]}]});assert.equal($('quality-menu').children.length,3);assert($('quality-menu').children[2].disabled);await $('quality-menu').children[0].onclick();assert.deepEqual(calls.at(-1),{id:'settings:quality',value:'a',scene:'fixture-select'});state('generic-existing-select-fixture-actual-options-only');
 ui.scene='props';handle.sceneChange('props');handle.setStudio({scene:'props',ready:true,groups:[]});assert($('quality-control').hidden);state('props-no-support-hidden');
 ui.scene='ep01';handle.sceneChange('ep01');handle.setStudio(ep01());assert.equal(ctrl.state().mode,'low');assert(!$('quality-control').hidden);state('return-ep01-current-real-mode');
 let finish;adapter={invoke:()=>new Promise(r=>finish=r),refresh(){ui.refresh++}};let pending=$('quality-menu').children[0].onclick();const n=ui.refresh;ui.scene='ep02';handle.sceneChange('ep02');handle.setStudio({scene:'ep02',ready:true,groups:[]});finish(true);await pending;assert.equal(ui.refresh,n);assert($('quality-control').hidden);state('async-scene-switch-no-stale-refresh');
 assert(ui.pathPlaying&&ui.walk&&ui.camera==='door_clearance'&&ui.pathT===27&&ui.gameT===112&&ui.endPathCalls===0);
 const out={scope:'Extracted actual shared portal candidate quality/render/command/header bindings and real EP01 graphics quality controller, DOM and scene path state fixtures only; not browser or live game proof. Generic select fixture demonstrates adapter filtering, not an additional scene claim.',portalSHA256:crypto.createHash('sha256').update(source).digest('hex'),rows,calls,ui};console.log(JSON.stringify(out,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
