/* Isolated negative state tests using synthetic rendered-probe results. Not a
 * geometry proof, no business source edits. Supply mechanics candidate src. */
const assert=require('node:assert/strict'),src=process.argv[2]||require('node:path').resolve(__dirname,'..','src');
const D=require(src+'/story.js'),Third=require(src+'/third-mechanism.js'),{FirstLive}=require(src+'/first-live.js');
const report=[];
function fresh(mode='third'){
 let c=new FirstLive({visible:()=>true,contact:()=>0,pawContact:()=>true,reflection:()=>({cosine:1}),cupReflection:(_id,eye)=>({hit:[eye[0]-.1,eye[1],eye[2]],edge:[eye[0]+.1,eye[1],eye[2]],cosine:1}),shoeEye:(id,side)=>{const p=c.actors[id].p;return[p[0],.005,p[1]]},hand:(id)=>{return c.hands[id]?.target||[c.actors[id].p[0],.012,c.actors[id].p[1]]},loopSeated:()=>true,thirdPaw:()=>({clear:true,contact:true}),shoeLight:()=>({hit:[1.5,.01,1.64],normal:[0,1,0],cosine:1}),laceCatch:()=>true,hookLace:()=>true});
 c.reset(mode);
 return c
}
function act(c,id,op,opts={}){let r=c.request(id,op,opts);return r.ok?(c.afterRender()||r):r}
function check(name,f){try{report.push({name,...f()})}catch(e){report.push({name,error:String(e)})}}
check('legitimate court sequence: first sight before axle pickup',()=>{
 let c=fresh('full');c.game.tick(10);c.game.deliverChip(1,'aye');c.game.deliverChip(2,'aye');c.first.state='slotted';c.second.state='slotted';c.third.catReady=true;c.actors.cheng.p=Third.ZONE.cheng.slice();
 let sight=act(c,'cheng','cupSight'),grip=act(c,'aye','gripAxle');
 return{sight,grip,gripMessage:c.message,bug:sight.ok&&!grip.ok}
});
check('catch detached shoe with same right hand already gripping shaft',()=>{
 let c=fresh();c.third.loop.seated=true;c.third.shoe.detached=true;c.third.shoe.holder=null;c.third.shoe.world=[c.actors.aye.p[0],.008,c.actors.aye.p[1]];
 c.spool.holder='aye';c.spool.gripU=1;let r=act(c,'aye','catchShoe');
 return{r,shaftHolder:c.spool.holder,shoeHolder:c.third.shoe.holder,bug:r.ok&&c.spool.holder==='aye'&&c.third.shoe.holder==='aye'}
});
check('interrupted shoe return leaves receiver hand pinned',()=>{
 let c=fresh();c.third.state='onAxle';c.third.shoe.holder='aye';c.third.shoe.detached=true;
 c.actors.cheng.p=[c.actors.aye.p[0]+.032,c.actors.aye.p[1]];
 let r=act(c,'aye','returnShoe');c.release('aye');
 return{r,drive:c.third.drive,chenHand:c.hands.cheng,bug:r.ok&&!!c.hands.cheng}
});
check('third deposit without narrative shoes restored',()=>{
 let c=fresh();c.third.stage='loaded';c.third.state='held';c.third.owner='aye';c.third.shoe.holder='cheng';c.third.shoe.detached=true;c.third.shoe.jiPad=true;c.third.shoe.returned=false;
 c.actors.aye.p=[D.anchors.slot[2][0],D.anchors.slot[2][1]+.013];c.third.world=[D.anchors.slot[2][0],D.floorHeight(D.anchors.slot[2])+.0018,D.anchors.slot[2][1]];
 let r=act(c,'aye','depositThird');
 for(let i=0;i<6;i++){c.tick(.075);c.afterRender()}
 return{r,score:c.game.chips[2],shoeRestored:c.third.shoe.returned,jiPad:c.third.shoe.jiPad,bug:c.game.chips[2]&&(!c.third.shoe.returned||c.third.shoe.jiPad)}
});
check('third shelf actual paw loss resets pulse',()=>{
 let c=fresh(),s=c.third;s.loop.seated=true;s.hook.released=true;s.shoe.holder='aye';s.shoe.detached=true;s.shoe.jiPad=true;s.light={cosine:1};s.lightAt=c.actors.aye.p.slice();s.paw=.66;s.pawAudit={clear:true};s.held.chen='thirdHold';c.hands.chen={action:'thirdHold',target:Third.PULL.chen};c.actors.aye.p=[1.005,1.59];c.actors.chen.p=[1.03,1.625];s.lightAt=c.actors.aye.p.slice();c.spool.p=[.944,1.583];
 let r=act(c,'aye','thirdPull');c.tick(.075);let x=s.travel;s.pawAudit={clear:false};c.tick(.075);
 return{r,travelBefore:x,travelAfter:s.travel,drive:s.drive,bug:!r.ok||!(x>0)||s.travel!==x||!!s.drive}
});
check('shoe pad lending bypassed by direct shine',()=>{
 let c=fresh(),s=c.third;s.loop.seated=true;s.shoe.detached=true;s.shoe.holder='aye';s.shoe.world=[.95,.02,1.55];
 let r=act(c,'aye','shineShoe');return{r,jiPad:s.shoe.jiPad,bug:r.ok&&!s.shoe.jiPad}
});
check('out player skill cancellation is immediate',()=>{
 let c=fresh(),s=c.third;s.seen=true;c.actors.ji.p=Third.ZONE.ji.slice();let r=act(c,'ji','loopAbility');
 c.enterHazard('ji',[3.50,1.279]);let skillBeforeTick=!!c.skill;
 return{r,skillBeforeTick,out:c.game.out.ji,bug:r.ok&&skillBeforeTick}
});
check('cup sight direct range boundary and no spent invalid charge',()=>{
 const cases=[];
 for(let dist of [.4999,.5,.5001]){
  let c=fresh();c.probes.cupReflection=(_id,e)=>({hit:[e[0]-.1,e[1],e[2]],edge:[e[0]+dist,e[1],e[2]],cosine:1});
  let r=act(c,'cheng','cupSight');cases.push({dist,ok:r.ok,charges:c.charges.cheng})
 }
 return{cases,bug:cases.some(x=>x.ok!==(x.dist<=.5)||x.charges!==2)}
});
check('cup and notch are ordinary observations; preserve both charges',()=>{
 let c=fresh('full');c.game.tick(10);c.actors.cheng.p=Third.ZONE.cheng.slice();c.third.active=true;c.third.catReady=true;
 let a=act(c,'cheng','cupSight'),stop=act(c,'cheng','skillStop'),repeat=act(c,'cheng','cupSight');
 // Only this isolated boundary fixture relocates the actor; browser replay uses actual walking.
 c.actors.cheng.p=[-3.849,.35];let b=act(c,'cheng','sight');
 for(let i=0;i<136;i++){c.tick(.075);c.afterRender()}
 let after=c.skill,again=act(c,'cheng','sight');
 return{a,stop,repeat,b,after,again,charges:c.charges.cheng,bug:!a.ok||!stop.ok||repeat.ok||!b.ok||!!after||!again.ok||c.charges.cheng!==2}
});
check('loop interruption causes actual ring fall and no phantom seating',()=>{
 let c=fresh(),s=c.third;s.seen=true;c.actors.ji.p=Third.ZONE.ji.slice();
 let r=act(c,'ji','loopAbility');c.tick(.075);let high=s.loop.p[1],stop=act(c,'ji','skillStop');
 for(let i=0;i<15;i++){c.tick(.075);c.afterRender()}
 return{r,stop,high,low:s.loop.p[1],seated:s.loop.seated,charges:c.charges.ji,bug:!r.ok||!stop.ok||s.loop.seated||s.loop.p[1]>=high||c.charges.ji!==2}
});
check('third pull must finish exactly three independent contact pulses',()=>{
 let c=fresh(),s=c.third;s.loop.seated=true;s.hook.released=true;s.shoe.holder='aye';s.shoe.detached=true;s.shoe.jiPad=true;s.light={cosine:1};s.paw=.66;s.pawAudit={clear:true};s.held.chen='thirdHold';c.hands.chen={action:'thirdHold',target:Third.PULL.chen};c.actors.aye.p=[1.005,1.59];c.actors.chen.p=[1.03,1.625];s.lightAt=c.actors.aye.p.slice();c.spool.p=[.944,1.583];
 const x=[];for(let i=0;i<3;i++){let r=act(c,'aye','thirdPull');for(let j=0;j<150&&s.drive;j++){c.tick(.075);c.afterRender()}x.push({r,pulse:s.pulses,state:s.state,score:c.game.chips[2]})}let repeat=act(c,'aye','thirdPull');
 return{pulses:x,repeat,bug:x.some((z,i)=>!z.r.ok||z.pulse!==i+1||z.score||z.state!==(i===2?'onAxle':'hauling'))||repeat.ok}
});
// Check the restoration-only guard does not prevent recovery of an
// outstanding shoe lost after the chip has been loaded.
check('loaded third permits recovery of detached shoe but not renewed lending',()=>{
 let c=fresh(),s=c.third;
 s.state='onAxle';s.loop.seated=true;s.shoe.detached=true;s.shoe.jiPad=true;
 s.shoe.holder=null;s.shoe.world=[c.actors.aye.p[0],.008,c.actors.aye.p[1]];
 c.spool.cargo=3;
 const catchShoe=act(c,'aye','catchShoe'),loan=act(c,'cheng','loanShoe');
 return{catchShoe,loan,holder:s.shoe.holder,bug:!catchShoe.ok||loan.ok||s.shoe.holder!=='aye'};
});
console.log(JSON.stringify(report,null,2));if(report.some(r=>r.bug||r.error))process.exitCode=1;
