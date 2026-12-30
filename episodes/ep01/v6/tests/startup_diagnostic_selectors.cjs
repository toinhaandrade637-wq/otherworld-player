'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),p=require('node:path');
const read=n=>fs.readFileSync(p.join(__dirname,'../src',n),'utf8');
const photo=read('photography.js').match(/const options=new URLSearchParams\(location.search\);[\s\S]*?const useDepth=[\s\S]*?;/)[0];
const guard=read('tabby-domestic.js').match(/const fibres=new URLSearchParams[\s\S]*?;/)[0];
const combinations=[];
for(const search of ['', '?photoPass=direct','?guardHairs=0','?photoPass=direct&guardHairs=0','?quality=lite','?other=1']){
 for(const webgl2 of [true,false])for(const ext of [true,false]){
  let groomCalls=0;
  const renderer={capabilities:{isWebGL2:webgl2},extensions:{has:name=>{assert.equal(name,'EXT_color_buffer_float');return ext;}}};
  const root={location:{search},EP01TabbyGuard:{groom(){groomCalls++;return 49000;}}};
  const actual=vm.runInNewContext(photo+guard+';({depth:useDepth,hairs:fibres})',{location:root.location,root,renderer,URLSearchParams,T:{},skin:{},dark:true});
  const q=new URLSearchParams(search),skip=q.get('guardHairs')==='0';
  assert.equal(actual.hairs,skip?0:49000);assert.equal(groomCalls,skip?0:1);
  assert.equal(actual.depth,webgl2&&ext&&q.get('photoPass')!=='direct'&&q.get('quality')!=='lite');
  combinations.push({search,webgl2,ext,actual,groomCalls});
 }
}
console.log(JSON.stringify({status:'PASS_NODE_SELECTOR_SCOPE',cases:combinations,scope:'Actual production selector expressions with renderer and groom call fixtures; not a WebGL rendering or memory proof.'},null,2));
