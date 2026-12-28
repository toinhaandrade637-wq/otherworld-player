const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
let dir=path.join(__dirname,'integrated');global.window=global;global.THREE=require(path.join(dir,'three.min.js'));let T=THREE;
function run(file){vm.runInThisContext(fs.readFileSync(file,'utf8'),{filename:file})}
run(path.join(dir,'materials.js'));run(path.join(dir,'ship.js'));
function build(file){run(file);let ship=buildShip({THREE:T,mats:{}});if(!ship.group.getObjectByName('ship.upper.aft_key_station')){let k=new T.Group();k.name='ship.upper.aft_key_station';k.position.set(-11.05,1.25,2.23);ship.group.add(k)}let props=upgradeShipProps({THREE:T},ship);for(let name of ['hero.storage_cabinet','ship.cabinet_bird']){let o=props.group.getObjectByName(name);if(o)o.position.x-=.5}ship.group.updateMatrixWorld(true);const deck=props.fitDeckSupports();applyMaterialPass(ship.group);
 let arr=props.keys.map((q,i)=>({name:q.name,world:q.getWorldPosition(new T.Vector3()).toArray(),grip:q.getObjectByName('key.grip').getWorldPosition(new T.Vector3()).toArray(),idx:q.userData.keyIndex,holder:q.userData.holderName,local:q.userData.gripLocal,holderPos:props.holders[i].getWorldPosition(new T.Vector3()).toArray()}));
 let mesh=0,tris=0,invalid=0;const textureSet=new Set();
 props.group.traverse(o=>{if(!o.isMesh)return;mesh++;let g=o.geometry,p=g.attributes.position;tris+=(g.index?g.index.count:p.count)/3;for(let x of p.array)if(!Number.isFinite(x))invalid++;for(let m of Array.isArray(o.material)?o.material:[o.material])for(let k of ['map','roughnessMap','metalnessMap','normalMap'])if(m[k])textureSet.add(m[k]);});
 return{arr,props,deck,mesh,tris,invalid,textures:textureSet.size}
}
let a=build(path.join(dir,'hero.js')),b=build(path.join(__dirname,'hero_candidate_s1.js'));assert.deepStrictEqual(a.arr,b.arr);assert.deepStrictEqual(a.deck,b.deck);assert(!b.invalid);assert.equal(b.arr.length,6);
const recipients=['阿野','程希','周之之','陈默','纪衡','林序'];let stats=[];
for(let i=0;i<6;i++){let key=b.props.keys[i],hold=b.props.holders[i],sleeve=hold.getObjectByName('Sleeve.cast_and_rolled_wall');
 assert(sleeve);assert.equal(key.userData.recipient,recipients[i]);assert(key.getObjectByName('Key.recipient_engraving_-1'));assert(key.getObjectByName('Key.recipient_engraving_1'));assert.equal(key.userData.inscription,'交给'+recipients[i]);
 let sm=sleeve.material;assert(sm.userData.localFinish);assert(!sm.userData.ep07PBR);let st=sm.userData.finishStats;assert(st.metal>0.4&&st.metal<1);assert(st.roughness>0.3&&st.roughness<0.85);assert(st.oxide>0.02);
 assert(sm.map&&sm.roughnessMap&&sm.metalnessMap&&sm.normalMap);assert(sm.map!==sm.roughnessMap);const g=sleeve.geometry;assert([...g.attributes.uv.array].every(x=>Number.isFinite(x)&&x>=0&&x<=1));
 stats.push(st);
}
console.log(JSON.stringify({unchangedAnchors:18,deckContacts:b.deck,old:{mesh:a.mesh,triangles:a.tris,textures:a.textures},candidate:{mesh:b.mesh,triangles:b.tris,textures:b.textures,invalid:b.invalid},recipients,oxideStats:stats},null,2));
