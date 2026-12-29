/* Tests the actual keyboard event listener and monotonic movement integrator,
   using a planar fixture; full-room mesh and visible portal checks separate. */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
let clock=0,events={};const canvas={focus(){},addEventListener(n,f){events['canvas:'+n]=f}};
const w={addEventListener(n,f){events[n]=f}},d={addEventListener(n,f){events[n]=f}};
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'../src/walkthrough.js'),'utf8'),{window:w,document:d,performance:{now:()=>clock}});
const Walk=w.EP01Walkthrough.Walkthrough,walk=new Walk({},null,canvas,{obstacleClearance:()=>2},{},()=>{},()=>true);
walk.active=true;walk.mode='human';walk.p=[0,0];walk.yaw=0;walk.sync=()=>{};walk.lastInputAt=0;
const key=(type,code,time)=>{clock=time;events[type]({type,code,timeStamp:time,repeat:false,preventDefault(){}})};
key('keydown','KeyW',0);assert(walk.p[1]<-.059);
clock=1900;walk.update();assert(walk.p[1]>-.41,'slow frame made meter-scale jump');
key('keyup','KeyW',1910);const at=walk.p.slice();clock=2400;walk.update();assert.deepEqual(walk.p,at);
key('keydown','KeyA',2401);assert(walk.p[0]<-.059);key('keyup','KeyA',2402);
key('keydown','KeyD',2403);assert(walk.p[0]>-.005);key('keyup','KeyD',2404);
console.log('PASS actual listener immediate taps, bounded slow-render catch-up, key-up stops; geometry fixture only.');
