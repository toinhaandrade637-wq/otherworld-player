const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict'),crypto=require('crypto');
const root=process.argv[2]||path.join(__dirname,'../../otherworld-player');
const read=p=>fs.readFileSync(p,'utf8'), b=read(process.env.BASE_PORTAL),c=read(path.join(root,'portal.js')), hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const catalog=vm.runInNewContext(read(path.join(root,'scene-catalog.js'))+'\nwindow.SCENE_CATALOG',{window:{}}),rows=Array.isArray(catalog)?catalog:catalog.scenes;
const ep=rows.find(r=>r.id==='ep01');assert(ep);
function entry(source,query){
 const i=source.indexOf('  function localURL(row) {'),j=source.indexOf('  function getID()',i);assert(i>=0&&j>i);
 return new Function('window',source.slice(i,j)+'\nreturn entryURL;')({location:new URL('https://example.test/otherworld-player/'+query+'#ep01')});
}
const queries=[
 ['?eggSeat=joined',{eggSeat:'joined'}],
 ['?eggSeat=joined&catGait=continuous&doorDepth=layered&eggFinish=legacy&deskWood=legacy',{catGait:'continuous',eggSeat:'joined'}],
 ['?eggSeat=joined&catGait=route&catTerrain=rearClear',{eggSeat:'joined'}],
 ['?eggSeat=joined&catGait=settle',{eggSeat:'joined'}],
 ['?eggSeat=joined&eggSeat=joined',{}],
 ['?eggSeat=joined&eggSeat=legacy',{}],
 ['?eggSeat=Joined',{}],
 ['?eggSeat=joined%20',{}],
 ['?eggSeat=joined%26evil=1',{}],
 ['?eggSeat=joined&eggSeat=joined&catGait=continuous',{catGait:'continuous'}],
 ['?eggSeat=joined&catGait=continuous&catTerrain=rearClear',{eggSeat:'joined'}],

 ['?catGait=continuous&doorDepth=layered&eggFinish=legacy&deskWood=legacy',{catGait:'continuous'}],['?catGait=continuous&doorDepth=layered&doorDepth=layered&eggFinish=legacy',{catGait:'continuous'}],['?catGait=continuous&eggFinish=legacy&eggFinish=satin&deskWood=legacy',{catGait:'continuous'}],['?catGait=continuous&deskWood=legacy&deskWood=widegrain&doorDepth=layered',{catGait:'continuous'}],['?catGait=continuous&catTerrain=rearClear&doorDepth=layered&eggFinish=legacy&deskWood=legacy',{}],['?catGait=route&catTerrain=rearClear&doorDepth=layered&eggFinish=legacy&deskWood=legacy',{}],
 ['?catGait=continuous',{catGait:'continuous'}],['?catGait=Continuous',{}],['?catGait=continuous&catTerrain=',{}],['?catGait=continuous&catTerrain=rearClear',{}],['?catGait=continuous&catGait=continuous',{}],['?catGait=continuous&catGait=route',{}],['?catGait=continuous&doorSamples=metric&deskWood=widegrain&chairCane=weave&eggFinish=satin&renderProbe=1',{catGait:'continuous'}],
 ['?catGait=settle&doorSamples=metric&deskWood=widegrain',{catGait:'settle'}],['?catGait=settle&doorSamples=metric&deskWood=Widegrain',{catGait:'settle'}],['?catGait=settle&doorSamples=metric&doorSamples=metric',{catGait:'settle'}],['?catGait=settle&deskWood=widegrain&deskWood=widegrain',{catGait:'settle'}],['?catGait=settle&catTerrain=rearClear&doorSamples=metric&deskWood=widegrain',{}],['?catGait=route&catTerrain=rearClear&doorSamples=metric&deskWood=widegrain',{}],
 ['?catGait=settle',{catGait:'settle'}],['?catGait=Settle',{}],['?catGait=settle&catTerrain=',{}],['?catGait=settle&catTerrain=rearClear',{}],['?catGait=settle&catGait=settle',{}],['?catGait=settle&catGait=route',{}],['?catGait=settle&chairCane=weave&eggFinish=satin&renderProbe=1&evil=1',{catGait:'settle'}],
 ['',{}],['?renderProbe=1',{}],['?renderProbe=0',{}],['?renderProbe=1&renderProbe=0',{}],
 ['?chairCane=weave',{chairCane:'weave'}],['?eggFinish=satin',{eggFinish:'satin'}],
 ['?catGait=route&catTerrain=rearClear',{catGait:'route',catTerrain:'rearClear'}],
 ['?catTerrain=rearClear&catGait=route',{catGait:'route',catTerrain:'rearClear'}],
 ['?chairCane=weave&eggFinish=satin&catGait=route&catTerrain=rearClear&renderProbe=1&grade=2&photoPass=direct&guard=instanced&v=evil&evil=1',{chairCane:'weave',eggFinish:'satin',catGait:'route',catTerrain:'rearClear'}],
 ['?chairCane=weave&chairCane=weave',{}],['?chairCane=weave&chairCane=other',{}],
 ['?eggFinish=satin&eggFinish=other',{}],['?chairCane=Weave&eggFinish=Satin',{}],
 ['?chairCane=weave%26other=1&eggFinish=satin%20',{}],
 ['?catGait=route',{}],['?catTerrain=rearClear',{}],['?catGait=route&catTerrain=other',{}],['?catGait=other&catTerrain=rearClear',{}],['?catGait=route&catGait=route&catTerrain=rearClear',{}],['?catGait=route&catTerrain=rearClear&catTerrain=other',{}],
 ['?catGait=route%20&catTerrain=rearClear',{}],
 ['?catGait=route&catTerrain=rearClear&chairCane=bad&foo=https://example.com/path',{catGait:'route',catTerrain:'rearClear'}],
 ['?grade=2&photoPass=direct&catShape=legacy&guardHairs=0&renderProbe=false',{}],
 ['?chairCane=weave&eggFinish=&catGait=route&catTerrain=rearclear',{chairCane:'weave'}]
];
let count=0,rowsChanged=0,forwarded=0;
const examples=[];
for(const [query,flags] of queries){
 const baseline=entry(b,query),candidate=entry(c,query);
 for(const row of rows){
   const old=baseline(row),now=candidate(row);
   let expected=old?new URL(old):null;
   if(expected&&row.id==='ep01')for(const [key,value] of Object.entries(flags))expected.searchParams.set(key,value);
   assert.equal(now?.href??null,expected?.href??null,query+' '+row.id);
   if((now?.href??null)!==(old?.href??null)){assert.equal(row.id,'ep01');rowsChanged++;forwarded+=Object.keys(flags).length}
   if(row.id==='ep01')examples.push({query,expected:expected?.search??null,actual:now?.search??null});
   count++;
 }
}
const test=entry(c,'?chairCane=weave&eggFinish=satin&catGait=route&catTerrain=rearClear');
for(const src of ['https://evil.test/a.html','../a.html','/a.html','javascript:alert(1)','foo.js','foo\\bar.html'])assert.equal(test({...ep,src}),null);
assert.equal(test({...ep,status:'planned'}),null);
assert(test(ep).searchParams.get('v'));
console.log(JSON.stringify({scope:'Actual source localURL/entryURL constructors, real current catalog; 61 query cases x all catalog rows each; exact singleton continuous and eggSeat=joined are the only newly forwarded values; existing doorSamples, deskWood, doorDepth and legacy finishes exact options preserved; existing renderProbe behavior preserved exactly and all unrelated flag forwarding refused. No browser or child renderer claim.',passed:true,baseline:hash(b),candidate:hash(c),catalogRows:rows.length,urlCases:count,ep01CasesChanged:rowsChanged,forwardedNewValues:forwarded,invalidSourceRejected:6,plannedRejected:true,examples},null,2));
