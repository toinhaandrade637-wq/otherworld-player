const fs=require('fs');
const root=require('path').join(__dirname,'..');
const main=fs.readFileSync(root+'/main.js','utf8');
const ui=fs.readFileSync(root+'/island_walk_ui.js','utf8');
function assert(ok,msg){if(!ok)throw Error(msg)}
assert(main.includes('bindButtons:false'),'main must own walk button binding');
assert(main.includes("bindWalkButton('shipWalk',()=>window.ep07.openShipWalk()"),'shipWalk must call openShipWalk');
assert(main.includes("bindWalkButton('islandWalk',()=>window.ep07.openIslandWalk()"),'islandWalk must call openIslandWalk');
assert(ui.includes("void enter('island')"),'standalone island button must request island footprint');
assert(ui.includes("void enter('ship')"),'standalone ship button must request ship footprint');
assert(!ui.includes("shipButton.hidden=true"),'ship button must remain visible');
assert(main.includes("query48.get('lite')==='1'"),'lite query switch must be available');
assert(main.includes("lite:liteMode"),'lifecycle status must report lite mode');
assert(main.includes('const actorCount=liteMode?6:12'),'lite must retain six original rigs');
assert(main.includes("if(!liteMode)throw e"),'lite inspection helper failures must not abort startup');
assert(main.includes('peopleOn=!liteMode'),'lite must hide retained rigs by default');
console.log(JSON.stringify({ok:true,ship:'openShipWalk',island:'openIslandWalk',hostBinding:true}));
