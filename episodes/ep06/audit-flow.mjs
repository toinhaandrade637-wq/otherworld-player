// Headless controller regression harness. No timing or state is injected into game logic.
// Uses the actual HUD controller, rules, 2-D swept navigation and Three.js vector math.
// Renderer, mesh intersection, canvas, audio output and DOM targets are test doubles.
// Run: node audit-flow.mjs --verify-speed
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root=new URL('./',import.meta.url),src=fs.readFileSync(new URL('main.js',root),'utf8').replace(/^import .*;$/gm,'');
const T=await import(new URL('../../assets/props/vendor/three-r170/three.module.min.js',root));
const rules=await import(new URL('rules.js',root)), route=await import(new URL('route.js',root)), {shots}=await import(new URL('shots.js',root));
const noop=()=>{},element=()=>({textContent:'',hidden:true,open:false,add:noop,focus:noop,addEventListener:noop,querySelectorAll:()=>[],classList:{toggle:noop},setAttribute:noop});
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor;
async function run(branch,dt=0.2,speed=1,pure=true){
 const els={},listeners={}; let loop,visiblePrev,ambPrev;
 const $=id=>els[id]??=element();
 const view={renderer:{info:{render:{}}},aim:noop,follow:noop,show:noop,pure:x=>visiblePrev=x,dirty:noop,render:noop,drive:noop,sweep:{body:()=>true},camera:{position:new T.Vector3()},shot:shots[0],debug:()=>({})};
 Object.assign(globalThis,{window:globalThis,top:globalThis,self:globalThis,Option:class{},location:{search:pure?'?pureScene=1':'?pureScene=0'},innerWidth:1920,innerHeight:1080,document:{hidden:false,body:element(),documentElement:element(),addEventListener:noop,getElementById:$,querySelectorAll:()=>[]},focus:noop,requestAnimationFrame:f=>{loop=f;return 1},cancelAnimationFrame:noop,addEventListener:(k,f)=>listeners[k]=f});
 const deps={...rules,...route,shots,T,stage:()=>view,acoustics:()=>({pure:x=>ambPrev=x,enabled:false}),diagram:noop,preview:noop,readPlan:noop};
 const v=await new AsyncFunction(...Object.keys(deps),src+'\nreturn {get s(){return s},get walking(){return walking},get auto(){return auto},get beat(){return playingBeat(s)},get active(){return next(s)},get decline(){return declinePending},get mode(){return mode}}')( ...Object.values(deps));
 const key=code=>listeners.keydown({target:{tagName:'CANVAS'},code});
 let t=1,clicks=[],interrupt=false,previous=-1,sequence=[],toggled=0,guarded=false,stoppedAtWin=false,paused=false;
 const step=d=>loop(t+=d*1000),hud=()=>['headline','go','alt','cancel','line'].map(k=>$(k).hidden?'':$(k).textContent).filter(Boolean).join(' '),click=id=>{assert(!$(id).hidden,'hidden '+id+' at '+hud());clicks.push([v.s.index,id,$(id).textContent]); $(id).onclick()};
 const toggle=()=>{
   const a=JSON.stringify([v.s.people,v.s.stride,v.s.index,v.s.elapsed,v.s.watch,v.s.names,v.s.gate]);
   key('KeyH');assert.equal(v.s.hidePeople,!pure);assert.equal(visiblePrev,!pure);assert.equal(ambPrev,!pure);
   $('actors').onclick();assert.equal(v.s.hidePeople,pure);
   __WORLD__.setPureScene(!pure);__WORLD__.setPureScene(pure);assert.equal(__WORLD__.pureScene,pure);assert.equal(visiblePrev,pure);assert.equal(ambPrev,pure);
   assert.equal(JSON.stringify([v.s.people,v.s.stride,v.s.index,v.s.elapsed,v.s.watch,v.s.names,v.s.gate]),a);toggled++;
 };
 assert.equal(__WORLD__.pureScene,pure);
 EP06.invoke('space:play');assert.equal(v.s.hidePeople,pure);
 step(0);for(let i=0;i<100&&v.s.prep;i++)step(.25);
 for(let n=1;n<speed;n*=2)click('speed');
 for(let i=0;i<15000;i++){
  const s=v.s;
  const closeByTide=()=>{for(let i=0;i<5000&&!s.closed;i++)step(.25);assert(s.closed)};
  if(!s.won||s.watching||v.auto||v.walking||s.redeemed||s.closed||s.closing||v.beat)assert($('decline').hidden);
  if(s.won){assert.equal(s.names.length,6);assert.equal(new Set(s.names).size,6);assert.equal(s.loan,3);assert.equal(s.promise,3)}
  if(s.index!==previous){previous=s.index;sequence.push([s.index,Math.round(s.elapsed)]);toggle()}
  if(s.end||!s.boarded&&s.closed&&s.gate>=3)break;
  if(branch==='guard'&&s.index===29&&!v.beat&&!v.walking&&!v.auto&&!guarded){
   assert(!s.redeemed&&s.won);
   click('alt');assert(v.auto);assert($('decline').hidden);assert.equal($('alt').textContent,'停止连演');$('decline').onclick();assert(!v.decline);
   click('alt');assert(!v.auto&&!v.decline&&!s.closing);assert.equal($('alt').textContent,'连续排演');
   click('decline');assert(v.decline);assert($('alt').hidden&&$('go').hidden&&$('exit').hidden);
   key('KeyE');$('alt').onclick();assert(v.decline&&!v.auto&&!s.closing);toggle();key('Escape');assert(!v.decline&&!s.closing);
   click('decline');click('cancel');assert(!v.decline&&!s.closing);click('exit');assert($('decline').hidden);$('decline').onclick();assert(!v.decline);click('cancel');
   click('alt');guarded=true;
  }else if(branch==='guard'&&s.index===30&&v.walking&&v.auto&&!stoppedAtWin){
   click('alt');assert(!v.auto&&v.walking&&!v.decline&&!s.closing);assert($('decline').hidden);step(.22);click('alt');assert(v.auto);stoppedAtWin=true;
  }else if(branch==='guard'&&s.index===40&&v.walking&&!paused){
   const pos=JSON.stringify(s.people);click('go');assert(!v.auto&&!v.walking);toggle();step(.5);assert.equal(JSON.stringify(s.people),pos);click('alt');assert(v.auto);paused=true;
  }else if(s.watching&&s.watch>=66&&!interrupt&&branch==='interrupt'){
   const sold=s.sold;assert(sold>0);toggle();click('alt');assert(s.inspectTimer);key('KeyA');assert.equal(s.watch,0);assert(!s.watching);assert.equal(s.sold,sold);interrupt=true;
  }else if(s.prep||s.watching||s.closing||v.walking||v.auto||v.beat||s.closed&&s.gate<3){
   if(s.watching&&branch==='closeScale'){closeByTide();assert(s.closed&&s.won&&!s.watching&&s.lost&&s.index===32&&s.watch===0)}
  }else if(s.won&&!s.redeemed&&branch==='decline'){
   const button='decline';
   click(button);assert(v.decline);step(1);click('cancel');assert(!v.decline);assert(!s.closing);click(button);assert.equal($('decline').textContent,'确认不赎');click('decline');assert(s.closing);
  }else if((branch==='natural'&&v.active?.[2]==='atGate'&&route.dist(s.people[0],route.way.west)<.001)){closeByTide();assert(s.closed&&s.boarded)}
  else if(branch==='lateDecline'&&s.index===38&&!v.walking){
   click('decline');assert(v.decline);closeByTide();assert(!v.decline&&s.lost&&s.won);
  }
  else if(branch==='miss'){closeByTide();assert(!s.won&&s.closed)}
  else if(branch==='manualKeys'){assert(!$('go').hidden);clicks.push([s.index,'go',$('go').textContent]);key('KeyE')}
  else if(branch==='closeScale'&&s.index===32&&s.elapsed<635){for(let m=0;m<3000&&s.elapsed<635;m++)step(.25);assert(!s.watching&&!s.closed);assert(!$('go').hidden);key('KeyE')}
  else if(!$('alt').hidden&&$('alt').textContent==='连续排演')click('alt');
  else click('go');
  step(dt);
 }
 const s=v.s;
 const result={branch,dt,speed,pure,toggled,events:s.index,won:s.won,redeemed:s.redeemed,closed:s.closed,lost:s.lost,end:s.end,gate:s.gate,watch:s.watch,sold:s.sold,manual:clicks.filter(a=>a[1]==='go').map(a=>a[0]),stopText:hud(),milestones:sequence.filter(([n])=>[8,29,32,33,38,39,40,41].includes(n))};
 console.log(JSON.stringify(result));
 if(['decline','closeScale','lateDecline'].includes(branch))assert(s.lost&&s.won&&!s.redeemed&&!s.end&&s.gate===3);
 if(['normal','interrupt','natural','guard','manualKeys'].includes(branch))assert(s.end&&s.won&&s.index===45&&s.redeemed&&!s.lost&&s.gate===3);
 if(branch==='guard')assert(guarded&&stoppedAtWin&&paused);
 if(branch==='normal')assert.deepEqual(result.manual,[8,32,38,40,41,43]);
 if(branch==='interrupt')assert(interrupt);
 if(branch==='stress'&&process.argv.includes('--verify-speed'))assert(s.end&&s.won&&s.index===45&&s.redeemed&&!s.lost&&s.gate===3);
 if(branch==='miss')assert(!s.won&&!s.end);
 click('go');assert.equal(v.mode,'orbit');assert(!v.s.won&&!v.s.closed&&!v.s.watching);assert.equal(v.s.index,0);assert.equal(__WORLD__.pureScene,pure);
}
// Sample points where a walking observer may occupy the default mark of a hidden visitor.
import {marks,legal,clear,placeVisitors,dist} from './route.js';

let samples=0,smallest=Infinity,failures=0;
for(let i=0;i<marks.length;i++) {
  const mark=marks[i];
  for(let dx=-.6;dx<=.6;dx+=.03)for(let dz=-.6;dz<=.6;dz+=.03){
    const observer=[mark[0]+dx,mark[1]+dz];
    if(!legal(...observer)||dist(observer,mark)>=.6)continue;
    const people=placeVisitors(observer);
    samples++;
    const min=Math.min(...people.map(q=>dist(q,observer)));smallest=Math.min(smallest,min);
    if(min<.6||!legal(...observer,{people})||people.some((q,j)=>!legal(...q,{people},j))||!clear(mark,people[i],{people},i)){
      if(failures++<5)console.log({i,mark,observer,people,min});
    }
  }
}
console.log({samples,smallest,failures});
assert.equal(failures,0);

const cases=[['guard',.2,2,false],['normal',.2,8,false],['decline',.15,1,false]];
if(!process.argv.includes('--quick'))cases.push(['manualKeys',.2,4,false],['normal'],['interrupt',.1,4],['closeScale'],['lateDecline'],['miss'],['natural']);
if(process.argv.includes('--stress')||process.argv.includes('--verify-speed'))cases.push(['stress',.5,8],['stress',1,8],['stress',2,8],['stress',3,8],['stress',4,1]);
const selected=process.argv.find(x=>x.startsWith('--only='))?.slice(7).split(',');
for(const ch of cases){
 if(selected&&!selected.includes(ch[0]))continue;
 try{await run(...ch)}catch(e){console.error(ch,e);process.exitCode=1}
}
