/* Isolated negative state tests using synthetic rendered-probe results. Not a
 * geometry proof, no business source edits. Supply mechanics candidate src. */
const assert=require('node:assert/strict'),src=process.argv[2]||require('node:path').resolve(__dirname,'..','src');
const D=require(src+'/story.js'),Third=require(src+'/third-mechanism.js'),{FirstLive}=require(src+'/first-live.js');
const report=[];
function fresh(mode='third'){
 let c=new FirstLive({visible:()=>true,contact:()=>0,pawContact:()=>true,reflection:()=>({cosine:1}),cupReflection:(_id,eye)=>({hit:[eye[0]-.1,eye[1],eye[2]],edge:[eye[0]+.1,eye[1],eye[2]],cosine:1}),shoeEye:(id,side)=>{const p=c.actors[id].p;return[p[0],.005,p[1]]},hand:(id)=>{return c.hands[id]?.target||[c.actors[id].p[0],.012,c.actors[id].p[1]]},loopSeated:()=>true,thirdPaw:()=>({clear:true}),shoeLight:()=>({hit:[1.5,.01,1.64],normal:[0,1,0],cosine:1}),laceCatch:()=>true,hookLace:()=>true});
 c.reset(mode);
 return c
}
function act(c,id,op,opts={}){let r=c.request(id,op,opts);return r.ok?(c.afterRender()||r):r}
function check(name,f){try{report.push({name,...f()})}catch(e){report.push({name,error:String(e)})}}
check('legitimate court sequence: first sight before axle pickup',()=>{
 let c=fresh('full');c.game.tick(11);c.game.deliverChip(1,'aye');c.game.deliverChip(2,'aye');c.first.state='slotted';c.second.state='slotted';c.third.catReady=true;c.actors.cheng.p=Third.ZONE.cheng.slice();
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
 let c=fresh(),s=c.third;s.seen=true;c.actors.ji.p=[1.46,1.603];let r=act(c,'ji','loopAbility');
 c.enterHazard('ji',[3.50,1.279]);let skillBeforeTick=!!c.skill;
 return{r,skillBeforeTick,out:c.game.out.ji,bug:r.ok&&skillBeforeTick}
});
console.log(JSON.stringify(report,null,2));
