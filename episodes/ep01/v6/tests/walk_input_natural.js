const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
let time=0,events={};
const canvas={focus(){},addEventListener(n,f){events['canvas:'+n]=f}};
const window={addEventListener(n,f){events[n]=f}},document={addEventListener(n,f){events[n]=f}};
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'../src/walkthrough.js'),'utf8'),{window,document,performance:{now:()=>time}});
const Walk=window.EP01Walkthrough.Walkthrough,walk=new Walk({},null,canvas,{obstacleClearance:()=>2},{},()=>{},(p)=>!(p[0]>.10&&p[1]<.10));
walk.active=true;walk.mode='human';walk.p=[0,0];walk.yaw=0;walk.sync=()=>{};walk.lastInputAt=0;
function key(type,code,t){time=t;events[type]({type,code,timeStamp:t,repeat:false,preventDefault(){}})}
key('keydown','KeyW',0);time=80;walk.update();const d1=-walk.p[1];time=160;walk.update();const d2=-walk.p[1]-d1;assert(d2>.08,'acceleration should approach real step speed');
key('keyup','KeyW',160);let at=walk.p.slice();time=1000;walk.update();assert.deepEqual(walk.p,at);
assert(walk.setSpeed(.55));key('keydown','KeyS',1001);assert(walk.p[1]-at[1]>.032&&walk.p[1]-at[1]<.04);key('keyup','KeyS',1001);
walk.p=[.09,.11];walk.translate(1,1,.05);assert(walk.p[0]>.10||walk.p[1]<.11);assert(!(walk.p[0]>.10&&walk.p[1]<.10),'diagonal slides but never enters solid corner');
console.log('PASS natural acceleration, immediate key-up, slower inspection, diagonal collision; planar fixture.');
