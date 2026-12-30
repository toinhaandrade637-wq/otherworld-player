const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(process.env.ROOT||'.'),base=path.resolve(process.env.BASE),candidate=path.resolve(process.env.CANDIDATE);
const src=(p,n)=>fs.readFileSync(path.join(p,n),'utf8'),bPortal=src(base,'portal.js'),cPortal=src(candidate,'portal.js'),bIndex=src(base,'index.html'),cIndex=src(candidate,'index.html'),H=s=>crypto.createHash('sha256').update(s).digest('hex');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i);return s.slice(i,j)};
const catalog=vm.runInNewContext(src(root,'scene-catalog.js')+'\nwindow.SCENE_CATALOG',{window:{}}),rows=Array.isArray(catalog)?catalog:catalog.scenes;
assert(rows.some(r=>r.id==='ep01'));const ep=rows.find(r=>r.id==='ep01');
function entry(s,query){const f=new Function('window',cut(s,'  function localURL(row) {','  function getID()')+'\nreturn entryURL;');return f({location:new URL('https://example.test/otherworld-player/'+query+'#ep01')});}
const urlRows=[];
for(const q of ['', '?renderProbe=0','?renderProbe=true','?renderProbe=1%26grade=2','?photoPass=direct&grade=2','?renderProbe=1&photoPass=direct&grade=2&catShape=legacy&guardHairs=0']){
 const b=entry(bPortal,q),c=entry(cPortal,q);for(const row of rows){const u=b(row),v=c(row),opts=new URLSearchParams(q),forward=row.id==='ep01'&&opts.get('renderProbe')==='1'&&u;
 if(forward){assert.equal(v.searchParams.get('renderProbe'),'1');let expected=new URL(u);expected.searchParams.set('renderProbe','1');assert.equal(v.href,expected.href);for(const k of ['photoPass','grade','catShape','guardHairs'])assert.equal(v.searchParams.get(k),u.searchParams.get(k));}
 else assert.equal(v?.href??null,u?.href??null,'unexpected change '+row.id+' '+q);
 urlRows.push({id:row.id,query:q,original:u?.href??null,candidate:v?.href??null,forwarded:!!forward});
 }}
const dbg=entry(cPortal,'?renderProbe=1');for(const s of ['https://evil.test/a.html','../a.html','/a.html','javascript:alert(1)','foo.js','foo\\bar.html'])assert.equal(dbg({...ep,src:s}),null,'bad URL admitted '+s);
assert.equal(dbg({...ep,status:'planned'}),null);assert(dbg(ep).searchParams.get('v'));
const callCode=cut(cIndex,' function isEP01RenderProbeAction(id){',' let lightSig='),qCode=cut(cIndex,' function qualityChoices(next){',' function closeQuality(){');
const oldCommand=cut(bIndex,' function command(id,value){',' let lightSig=');
const group={id:'renderProbe',items:['baseline','direct','noEnvironment','noRectArea'].map(x=>({id:'ep01:renderProbe:'+x,type:'button',label:x}))},qGroup={id:'quality',items:[{id:'ep01:quality:low',type:'button',label:'流畅'}]};
const outs=[];
function run(s,{row='ep01',scene='ep01',ready=true,query='?renderProbe=1',groups=[group,qGroup],id,result=true,expect}){let endPath=0,invocations=[],toasts=[],camera='hero',pathPlaying=true,walking=true;
 const body=[qCode,s,'return command;'].join('\n');const f=new Function('row','studio','location','endPath','api','showPanel','toggleNav','closeLight','toast',body)({id:row},{scene,ready,groups},{search:query},()=>{endPath++;pathPlaying=false},()=>({invoke:(c,v)=>{invocations.push({id:c,value:v});return result},getState:()=>({})}),()=>{},()=>{},()=>{},x=>toasts.push(x));
 return f(id).then(ok=>{assert.equal(endPath,expect);assert.equal(ok,result);assert.equal(invocations.length,1);assert.equal(invocations[0].id,id);assert.equal(camera,'hero');assert.equal(walking,true);outs.push({row,scene,ready,query,id,expect,endPath,result,invocations,pathPlaying,walking,camera,toasts});});}
(async()=>{
 for(const i of group.items)await run(callCode,{id:i.id,expect:0});
 await run(callCode,{id:'ep01:renderProbe:direct',result:false,expect:0});
 await run(callCode,{id:'ep01:renderProbe:direct',query:'',expect:1});
 await run(callCode,{id:'ep01:renderProbe:direct',query:'?renderProbe=0',expect:1});
 await run(callCode,{id:'ep01:renderProbe:direct',row:'ep02',scene:'ep02',expect:1});
 await run(callCode,{id:'ep01:renderProbe:direct',scene:'ep02',expect:1});
 await run(callCode,{id:'ep01:renderProbe:direct',ready:false,expect:1});
 await run(callCode,{id:'ep01:renderProbe:direct',groups:[qGroup],expect:1});
 await run(callCode,{id:'ep01:renderProbe:direct',groups:[{id:'renderProbe',items:[{id:'ep01:renderProbe:direct',type:'button',disabled:true}]}],expect:1});
 await run(callCode,{id:'ep01:renderProbe:direct',groups:[{id:'renderProbe',items:[{id:'ep01:renderProbe:direct',type:'info'}]}],expect:1});
 await run(callCode,{id:'ep01:renderProbe:unlisted',expect:1});
 await run(callCode,{id:'ep01:walk:start',expect:1});
 await run(callCode,{id:'ep01:quality:low',query:'',expect:0});
 await run(callCode,{id:'light:day',row:'ep02',scene:'ep02',query:'',expect:0});
 await run(oldCommand,{id:'ep01:renderProbe:direct',expect:1}); // baseline reproduces unnecessary path cancellation
 assert(cIndex.includes('function groupKind(g)')&&cIndex.includes("id==='rule'?'space':'settings'"));
 console.log(JSON.stringify({scope:'Exact candidate portal.js actual URL constructors and root index.html command/quality functions, real published catalog plus simulated ready EP01 diagnostic controls. DOM/adapter/route fixtures, no browser and no child implementation claims. Default paths and all non-EP01 scene URLs unchanged. Explicit flag forwards one parameter only; only current exposed enabled diagnostic controls preserve existing route/camera.',portalBefore:H(bPortal),portalAfter:H(cPortal),indexBefore:H(bIndex),indexAfter:H(cIndex),urlCases:urlRows.length,actualCatalogCount:rows.length,invalidURLsRejected:6,commandCases:outs.length,urls:urlRows,commands:outs},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
