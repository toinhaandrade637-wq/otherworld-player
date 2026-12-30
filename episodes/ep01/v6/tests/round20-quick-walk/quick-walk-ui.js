// Tests actual integrated main.js quick-entry event handler and refresh code
// with a small DOM fixture. Does not simulate browser layout or geometry.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const base=process.argv[2]||path.resolve(__dirname,'../..');
const src=fs.readFileSync(path.join(base,'src/main.js'),'utf8'),html=fs.readFileSync(path.join(base,'index.html'),'utf8');
const refresh=src.slice(src.indexOf('  function refreshWalk(){'),src.indexOf('  function doorCommand(cmd){'));
const bindings=src.split('\n').filter(l=>l.includes("$('walkQuick')?.addEventListener")||l.includes("document.querySelectorAll('[data-walk-quick]')"));
assert.equal(bindings.length,2);
function widget(){return {hidden:true,attrs:{'aria-pressed':'false'},textContent:'',getAttribute(k){return this.attrs[k]},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,cb){this[k]=cb}}}
const els={walkReadout:widget(),walkQuick:widget(),walkQuickPad:widget()};
const arrows=['forward','left','back','right'].map(dir=>Object.assign(widget(),{dataset:{walkQuick:dir}}));
let calls=[],collapsed=false,active=false,mode='human',allow=true;
const ctx={liveMode:false,observerCatLiveOptIn:false,$:id=>els[id],walkView:{get active(){return active},state(){return {active,mode,p:[0,0],speed:1,locked:false,lastStop:''}}},document:{body:{classList:{add(v){assert.equal(v,'collapsed');collapsed=true}}},querySelectorAll(s){assert.equal(s,'[data-walk-quick]');return arrows}},walkCommand(id){calls.push(id);if(id==='start'){if(!allow)return false;active=true;mode='human'}else if(id==='stop')active=false;return true}};
vm.createContext(ctx);vm.runInContext(refresh+'\n'+bindings.join('\n'),ctx);
ctx.refreshWalk();assert.equal(els.walkQuickPad.hidden,true);
allow=false;els.walkQuick.click();assert.equal(collapsed,false);assert.equal(active,false);
allow=true;els.walkQuick.click();ctx.refreshWalk();assert.equal(collapsed,true);assert.equal(els.walkQuickPad.hidden,false);assert.equal(els.walkQuick.attrs['aria-pressed'],'true');assert.equal(els.walkQuick.textContent,'退出');
for(const a of arrows)a.click();
assert.deepEqual(calls,['start','start','forward','left','back','right']);
els.walkQuick.click();ctx.refreshWalk();assert.equal(calls.at(-1),'stop');assert.equal(els.walkQuickPad.hidden,true);assert.equal(els.walkQuick.attrs['aria-pressed'],'false');
active=true;mode='micro';ctx.refreshWalk();assert.equal(els.walkQuickPad.hidden,false);els.walkQuick.click();assert.equal(calls.at(-1),'stop');
assert.match(html,/id="walkQuick"[^>]*aria-pressed="false"/);assert.match(html,/id="walkQuickPad"[^>]*hidden/);
for(const key of ['forward','left','back','right'])assert.equal((html.match(new RegExp('<button[^>]*data-walk-quick="'+key+'"','g'))||[]).length,1);
assert.match(html,/#walkQuickPad\[hidden\],body\.evidence #walkQuickPad\s*\{\s*display:none !important/);
const embed=html.match(/body\.embedded #walkQuickPad\s*\{([^}]+)\}/)?.[1]||'';
assert(!/display\s*:\s*none/.test(embed));assert.match(embed,/left:max\(12px,env\(safe-area-inset-left\)\)/);assert.match(embed,/right:auto/);assert.match(embed,/top:43%/);assert.match(embed,/bottom:auto/);
assert.match(html,/body\.embedded #walkQuickPad button\s*\{[^}]*min-width:44px; min-height:44px; touch-action:manipulation/);
assert.match(html,/@media\(max-height:360px\)\{body\.embedded #walkQuickPad\{grid-template-columns:repeat\(4,44px\)/);
console.log('PASS actual quick-walk handler: rejected start leaves panel, successful walk, all four geometry-backed step commands, exit, micro exit and active embedded and hidden evidence/inactive markup. DOM fixture only.');
