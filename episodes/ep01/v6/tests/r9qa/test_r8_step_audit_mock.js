const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require(path.resolve(process.env.ROOT||path.join(__dirname,'../../../../..'),'episodes/ep01/v6/src/three.min.js'));
global.THREE=T;global.window=global;
const ids=['aye','zhou','cheng','ji','chen','lin'];global.EP01Story={ids,anchors:{green:[-3.72,2.86]}};
const actors={},rigs={},p={};for(let i=0;i<ids.length;i++){const id=ids[i],a=new T.Group(),model=new T.Group();a.add(model);a.position.set(i*.05,0,0);p[id]={p:[i*.05,0],moving:false,queued:0};let rig={};for(const side of ['L','R']){let f=new T.Group(),calf=new T.Group();calf.name='calf.'+side;model.add(f,calf);f.position.set(side==='L'?-.003:.003,.001,0);let s=new T.Mesh(new T.BoxGeometry(.003,.002,.005));s.name=id+' shoe';f.add(s);rig['foot'+side]=f;}actors[id]=a;rigs[id]=rig;}
let t=0;
const view={actors,cast:{native:a=>rigs[ids.find(id=>actors[id]===a)],handWorld:()=>new T.Vector3(0,0,0)},last:()=>({players:Object.fromEntries(ids.map(id=>[id,{y:0,kind:'walk'}]))}),auditContact:()=>.001,liveRamp:{visible:false}};
const C={hands:{aye:{action:'hold',target:[0,0,0],hand:'R'}},secondTarget:()=>[0,0,0]};
const state=()=>({rule:{elapsed:t,phase:'running',out:{}},players:JSON.parse(JSON.stringify(p)),pod:{occupants:{}},resource:{ok:true},spool:{p:[0,0],holder:null},first:{state:'waiting'},second:{stage:'waiting',turns:0,p:[0,0]},third:{stage:'waiting',pulses:0},pawContactNow:false,pawPressAmount:0});
global.EP01={firstLive:{controller:C,state,step:dt=>{t+=dt;return state()}},story:{view}};
global.EP01ActorRealism={inspect:()=>({scope:'native-live'})};
const audit=eval('('+fs.readFileSync(__dirname+'/r8_step_audit.js','utf8')+')');let result=audit({count:3,previousGait:{}});
assert.equal(result.processed,3);assert.equal(result.gait.aye.directNativeFootFrames,3);assert.equal(result.gait.aye.observedFootSamples,6);assert.equal(result.hands['aye:hold'].count,3);assert.equal(Object.keys(result.issues).length,0);
actors.aye.position.x+=.002;rigs.zhou.footL.position.y-=.001;view.auditContact=()=>.003;
result=audit({count:1,previousGait:{}});assert.equal(result.issues.actorAnchorMismatch.count,1);assert.equal(result.issues.soleBelowSupport.count,1);assert.equal(result.issues.actualHandOver2mm.count,1);
console.log('PASS native-direct fallback observes actual shoe vertices and ordinary movement sources; injected mock defects are caught. No browser, not actual evidence.');
