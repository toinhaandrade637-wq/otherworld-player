/* Native Three actual ray intersection on exact stage cup profile and disc.
 * This is isolated geometry, NOT proof the furnished-room/cat line is clear. */
const assert=require('node:assert/strict'),T=require('../src/three.min.js'),D=require('../src/story.js');global.EP01Story=D;require('../src/third-view.js');
const root=new T.Group(),stage=new T.Group();root.add(stage);
const glass=new T.MeshPhysicalMaterial({transparent:true,opacity:.1,side:T.DoubleSide}),opaque=new T.MeshStandardMaterial({color:0xffab22});
const cup=new T.Group();cup.name='A15.06_Cup';cup.position.set(D.anchors.cups[0],D.floorHeight(D.anchors.cups),D.anchors.cups[1]);stage.add(cup);
const profile=[[0,0],[.0275,0],[.0323,.001],[.034,.0035],[.0345,.010],[.0377,.086],[.039,.1082],[.0388,.1098],[.0373,.110],[.0368,.1085],[.036,.086],[.0325,.014],[.0318,.0084],[.0284,.0076],[0,.0076]].map(x=>new T.Vector2(...x));
const wall=new T.Mesh(new T.LatheGeometry(profile,72),glass);wall.position.y=.005;wall.name='cup_single_thick_inner_outer_wall';cup.add(wall);
const chip=new T.Group(),p=D.anchors.chip3;chip.position.set(p[0],D.floorHeight(p),p[1]);stage.add(chip);
for(let [r,h,y] of [[.0049,.0019,.001],[.0042,.0009,.0021]]){let m=new T.Mesh(new T.CylinderGeometry(r,r,h,32),opaque);m.position.y=y;chip.add(m)}
const actor=new T.Group(),view=global.EP01ThirdView.create(T,stage,D);view.bind({chipGroups:[null,null,chip],actors:{cheng:actor}},{root,hooks:{}});root.updateMatrixWorld(true);
let E=[.808,D.floorHeight([.808,1.394])+.027,1.394],proof=view.cupReflection('cheng',E,p,{});
console.log('cup proof',proof);assert(proof,'actual cup mesh must reflect actual disc edge');assert(proof.directDistance<=.5);assert(proof.cosine>.9999);
let blocker=new T.Mesh(new T.BoxGeometry(.020,.050,.30),opaque);blocker.position.set(1.,.025,1.50);stage.add(blocker);root.updateMatrixWorld(true);let rejected=view.cupReflection('cheng',E,p,{});assert.equal(rejected,null,'opaque blocker must reject actual reflection');
console.log('PASS real Three curved glass reflection and opacity/range geometry, isolated (no cat/room).');
