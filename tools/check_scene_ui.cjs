// Run with Node from any directory. No browser or npm dependencies.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const ctx={window:{}};
vm.runInNewContext(read('scene-catalog.js'),ctx,{timeout:1000});
const rows=ctx.window.SCENE_CATALOG,studio=read('index.html');
const expected=Array.from({length:9},(_,i)=>'ep0'+i).concat('props');
assert.equal(new Set(rows.map(s=>s.id)).size,rows.length,'重复场景编号');
for(const p of ['index.html','AGENTS.md','README.md','docs/scene-display.md']){
 const source=read(p);assert(source.includes('人间乐园'),p+' 缺少项目名');
}
assert.match(studio,/id="light-control".*?id="quality-control".*?data-portal-action="capture"/s);
assert.equal(studio.split('id="studio-quality"').length,2,'画质入口重复');
for(const id of expected){
 const r=rows.find(s=>s.id===id);
 assert(r&&['ready','preview'].includes(r.status)&&r.src,id+' 已有入口丢失，请与最新主线比对');
 const file=r.src.split('?')[0],dir=path.dirname(file);
 assert(file.startsWith(id==='props'?'assets/props/':'episodes/'+id+'/'),id+' 指向其它场景');
 const page=read(file);
 assert(page.includes('人间乐园')&&!page.includes('异界'+'玩家'),file+' 品牌不符');
 assert.equal((studio.match(/<img[^>]*the-human-game\.svg/g)||[]).length,1,'制作台品牌图缺失或重复');
 assert((page.match(/the-human-game\.svg/g)||[]).length<=1,file+' 品牌图重复');
 if(id!=='ep04')assert.match(page,/<title>[^<]*人间乐园[^<]*<\/title>/,file);
 if(id==='ep02'){
  assert.match(studio,/studio-legacy\.js/,'缺少城市适配器');
  assert.match(read('tools/studio-legacy.js'),/settings\.quality/,'缺少城市画质选择');
 }else if(['ep00','ep03','ep04','ep05','ep06','ep08','props'].includes(id)){
  const bridge=read('tools/studio-bridge.js');
  assert(bridge.includes(id)&&bridge.includes('settings:quality')&&bridge.includes('displayAdapter(where,scene,adapter)'),file+' 缺少制作台画质适配');
 }else assert.match(page,/画质|quality/i,file+' 缺少画质控件');
 assert(read('README.md').includes('#'+id+')'),id+' 缺少直达说明');
 if(id!=='props')assert(read('tools/studio-bridge.js').includes("'"+id+"'"),id+' 没有场景适配');
 for(const m of page.matchAll(/<script\b[^>]*\bsrc="([^"?]+)(?:\?[^"]*)?"/g)){
  const rel=m[1];if(!/^\w+:/.test(rel))assert(fs.existsSync(path.join(root,dir,rel)),id+' 缺少 '+rel);
 }
 console.log('OK',id,r.previewOnly?'preview':r.status,file);
}
console.log('入口清单通过。另运行 tools/test_studio_quality.html#场景编号 进行浏览器测试。');
