// Public source-only explicit legacy differential gate. Run in repository
// checkout containing the R56 baseline commit and the option patch.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),cp=require('node:child_process'),Module=require('node:module');
const base=process.env.EP01_ROOT||path.resolve(__dirname,'..'),src=path.join(base,'src'),repo=process.env.EP01_REPO||path.resolve(base,'../../..');
const r56='bc906d4fd074abb7dff7904a23bc4c7b0452735d',prefix='episodes/ep01/v6/src/';
const oldSource=name=>cp.execFileSync('git',['-C',repo,'show',r56+':'+prefix+name],{encoding:'utf8'});
const nativeRequire=Module.createRequire(path.join(src,'first-live.js'));
const oldThird=new Function('require','module','exports',oldSource('third-mechanism.js')+'\nreturn module.exports;')(nativeRequire,{exports:{}},{});
const Old=new Function('require','module','exports',oldSource('first-live.js')+'\nreturn module.exports;')(name=>name==='./third-mechanism.js'?oldThird:nativeRequire(name),{exports:{}},{}).FirstLive;
const New=require(path.join(src,'first-live.js')).FirstLive;
for(const mode of ['local','desk','third','full']){
 const a=new Old(),n=new New();a.reset(mode);n.reset(mode);assert.deepEqual(n.snapshot(),a.snapshot(),mode+' reset');assert.deepEqual(n.sample(),a.sample(),mode+' sample');
 for(let i=1;i<=3;i++){a.reset(mode);n.reset(mode);for(const c of [a,n]){if(mode==='full')c.game.tick(10);c.chip(i).state='held';c.chip(i).owner='aye';c.actors.aye.lastSafe=[3.5,1.295];c.enterHazard('aye',[3.5,1.280],{side:'R',clearance:-.0001});}assert.deepEqual(n.snapshot(),a.snapshot(),mode+' legacy held '+i);assert.deepEqual(n.sample(),a.sample(),mode+' legacy sample '+i);}
}
const main=fs.readFileSync(path.join(src,'main.js'),'utf8'),a=main.indexOf('const chipSafetyValues='),z=main.indexOf('const live=',a);assert(a>=0&&z>a);const gate=main.slice(a,z);
for(const [search,expected] of [['',true],['?chipSafety=legacy',false],['?chipSafety=nearest',true],['?chipSafety=1',false],['?chipSafety=nearest&chipSafety=nearest',false],['?chipSafety=nearest&chipSafety=legacy',false]])assert.equal(new Function('location',gate+';return chipSafetyNearest')({search}),expected);
// Exact production object spread: check actual wiring, not just URL Boolean.
const start=main.indexOf('...(chipSafetyNearest?{'),end=main.indexOf('returnFitEnabled:',start);
assert(start>=0&&end>start);
const wiring=main.slice(start,end),sentinel={chipSafetyPlan:(...args)=>['plan',...args],chipSafetyContact:(...args)=>['contact',...args],chipSafetySignature:(...args)=>['signature',...args],chipGroups:[{getWorldPosition:()=>({toArray:()=>[1,2,3]})}]};
const make=new Function('chipSafetyNearest','stageView','T','return ({'+wiring+'});');
const T={Vector3:class{}};
for(const [search,enabled] of [['',true],['?chipSafety=nearest',true],['?chipSafety=legacy',false],['?chipSafety=wrong',false],['?chipSafety=nearest&chipSafety=nearest',false]]){
 const active=new Function('location',gate+';return chipSafetyNearest')({search});assert.equal(active,enabled);
 const probes=make(active,sentinel,T);if(enabled){assert.deepEqual(probes.chipSafetyPlan(1),['plan',1]);assert.deepEqual(probes.chipSafetyContact(1),['contact',1]);assert.deepEqual(probes.chipSafetySignature(1),['signature',1]);assert.deepEqual(probes.chipNativePosition(1),[1,2,3]);}else assert.deepEqual(probes,{});
}
console.log('PASS R56 vs R58 explicit legacy state/sample (four modes × three synthetic held hazards); default and explicit nearest exact production probe wiring, invalid/duplicate legacy');
