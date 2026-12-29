/* Executes the real route-list body against a minimal DOM and the actual track list.
   This checks ordering and event callbacks, not browser rendering or GPU. */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const repo=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(repo,'index.html'),'utf8');
const start=html.indexOf(' function pathList(panel,api){'),end=html.indexOf(' function sceneChange(',start);
assert(start>0&&end>start);
class Elem{constructor(tag,cls,txt){this.tagName=tag;this.className=cls;this.children=[];this.dataset={};this.firstChild={nodeValue:txt||''};this.textContent=txt||'';this.value='';this.open=false;}append(...a){this.children.push(...a);}replaceChildren(...a){this.children=a;}setAttribute(){}querySelector(s){return all(this).find(n=>n.tagName===s);} }
function all(n){return [n,...n.children.flatMap(all)]}
const main=fs.readFileSync(path.join(repo,'episodes/ep07/v38/src/main.js'),'utf8'),trackStart=main.indexOf('const paths38=[]'),trackEnd=main.indexOf('// The voyage data',trackStart);assert(trackStart>0&&trackEnd>trackStart);
const before=main.slice(trackStart,trackEnd);const scenesStart=main.indexOf('const scenes61='),scenesEnd=main.indexOf('const is61=',scenesStart);assert(scenesStart>0&&scenesEnd>scenesStart);
const voyageStart=main.indexOf('for(let i=0;i<9;i++){const at=i*180+30'),voyageEnd=main.indexOf('\n',main.indexOf("voyageKind:'complete'",voyageStart));assert(voyageStart>0&&voyageEnd>voyageStart);
const stateSource=fs.readFileSync(path.join(repo,'episodes/ep07/v38/src/state.js'),'utf8');const s={window:{}};vm.runInNewContext(stateSource,s);const EP07Game=s.window.EP07Game;assert(EP07Game.PLAYERS);
const ctx={EP07Game,EP07ShipWaterSwap:{duration:()=>200},EP07OpeningSequence:{duration:()=>400},T:{},shipObj:{},namesVoyage42:['一岛','二岛','三岛','四岛','五岛','六岛','一岛','二岛','三岛','四岛']};
vm.createContext(ctx);vm.runInContext(main.slice(scenesStart,scenesEnd)+before+main.slice(voyageStart,voyageEnd)+';this.paths=paths38',ctx);const routes=ctx.paths;
let clicked=null,panel=new Elem('panel'),studioPanel=new Elem('div');const dom={...ctx,activePath:null,pathFilter:'',pathScroll:0,studio:{groups:[]},el:(...args)=>new Elem(...args),$:()=>studioPanel,beginPath:p=>{clicked=p.id},endPath:()=>{},command:()=>{},showPanel:()=>{}};
vm.createContext(dom);vm.runInContext(html.slice(start,end)+';this.pathList=pathList',dom);
dom.pathList(panel,{list:()=>routes}); const ids=()=>all(panel).filter(n=>n.dataset.pathId!==undefined).map(n=>n.dataset.pathId);assert.equal(ids().length,routes.length);assert.equal(new Set(ids()).size,routes.length);assert.deepEqual(ids().slice(0,4).map(id=>routes[id].shot),['opening','keycustody','voyage42','voyage42']);
assert.equal(routes[ids()[2]].voyageKind,'complete');assert.equal(routes[ids()[3]].voyageKind,'white');assert(all(panel).filter(n=>n.tagName==='details').every(n=>!n.open));
const inp=all(panel).find(n=>n.tagName==='input');inp.value='周之之的原钥';inp.oninput();const list=all(panel).filter(n=>n.dataset.pathId!==undefined);assert.equal(list.length,1);assert.equal(routes[list[0].dataset.pathId].shot,'keycustody');list[0].onclick();assert.equal(clicked,list[0].dataset.pathId);inp.value='没有这个路径';inp.oninput();assert.equal(ids().length,0);inp.value='';inp.oninput();assert.equal(ids().length,routes.length);console.log('PASS actual route list',routes.length,'unique IDs, 4 material flow chapters, collapse, search, callback, reset; minimal DOM only, not browser.');
