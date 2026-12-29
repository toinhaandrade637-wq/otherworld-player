const assert=require('node:assert/strict'),D=require('../src/story.js'),{FirstLive}=require('../src/first-live.js');
const make=visible=>new FirstLive({visible:()=>visible,contact:()=>0,pawContact:()=>true,reflection:()=>({probe:true})});
for(const [dist,ok] of [[.49,true],[.50,true],[.51,false]]){
 const m=make(true),p=m.actors.cheng.p,dy=D.floorHeight(p)+.027-.015;
 p[0]=-3.861+Math.sqrt(dist*dist-dy*dy);p[1]=.35;
 const r=m.request('cheng','sight');assert.equal(r.ok,ok,`at ${dist} m`);assert.equal(m.charges.cheng,ok?1:2);
}
{const m=make(false);assert.equal(m.request('cheng','sight').reason,'not-visible');assert.equal(m.charges.cheng,2)}
{const m=make(true);assert.equal(m.request('aye','sight').reason,'wrong-role');assert.equal(m.request('cheng','sight',{target:'cat'}).reason,'forbidden-target');assert.equal(m.charges.cheng,2);
 assert(m.request('cheng','sight').ok);assert(m.request('cheng','skillStop').ok);assert.equal(m.charges.cheng,1);
 assert(m.request('cheng','sight').ok);for(let i=0;i<40;i++)m.tick(.25);assert.equal(m.skill,null);assert.equal(m.charges.cheng,0);assert.equal(m.request('cheng','sight').reason,'ability-empty');
}
{const m=make(true);m.reset('full');assert.equal(m.request('cheng','sight').reason,'not-running');assert.equal(m.game.getState().chipsIn,0);assert.equal(m.charges.cheng,2)}
console.log('PASS: 0.49/0.50/0.51m 3D radius, occlusion flag, forbidden target, owner, 2 uses, 10s, early release/prep. Pure contract checks, browser geometry separate.');
