// Start modes use the same EP07 document. A loss suppresses automatic
// context retries for one day without overriding an explicit choice.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('src/stream48.js','utf8');
const store=new Map();
function start(search='',memory=8){
 const page={document:{},location:{origin:'https://example.test',search:'?v=48.5'},
  parent:{location:{origin:'https://example.test',search}},navigator:{deviceMemory:memory,hardwareConcurrency:8},
  URLSearchParams,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
 page.window=page;vm.runInNewContext(source,page);return page.EP07Stream48;
}
assert.equal(start().option,null);
assert.equal(start('?quality=cpu').option,'cpu');
assert.equal(start('',2).option,'cpu');
start().graphicsLoss();
assert.equal(start().option,'cpu');
assert.equal(start('?quality=auto').option,'auto');
assert.equal(store.size,1);
store.set([...store.keys()][0],String(Date.now()-1));
assert.equal(start().option,null);
console.log('PASS first start, low memory, failure, retry, expiry');
