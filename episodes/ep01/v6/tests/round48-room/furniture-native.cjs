// Current authored base-room geometry and native Three ray tests.
// Canvas image pixels, cat/actor models and stage hosts are deliberately
// stubbed; no GPU, live collision or public-input acceptance claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
global.EP01Layout=require(path.join(ep,'src/layout.js'));global.EP01Space=require(path.join(ep,'src/space.js'));global.EP01Story=require(path.join(ep,'src/story.js'));
require(path.join(ep,'assets/models/desk-details.js'));
global.EP01RiggedCat={build:()=>({group:new T.Group()})};
global.EP07Characters={create:()=>({make:(_id,parent)=>{const m=new T.Group();parent.add(m);return m;},profile:()=>({height:1.7})})};
let tex=Object.create(null);const TX=new Proxy(tex,{get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))});
require(candidate);
const actualWorld=global.buildEP01World(T,EP01Layout,TX),root=actualWorld.root;root.updateMatrixWorld(true);
// R15's actual new separately mounted optics and residential joinery.
// Stage-only cavity/foil host groups use the original real positions; their
// render artwork is mocked, but new furniture prop geometry is actual.
require(path.join(ep,'src/sofa-glass.js'));require(path.join(ep,'src/residence.js'));
const cavity=new T.Group();cavity.position.set(-3.93,EP01Story.floorHeight(EP01Story.anchors.sofa),.35);root.add(cavity);
const foil=new T.Group();foil.position.set(-3.56,.019,.35);root.add(foil);root.updateMatrixWorld(true);
const glassMont=EP01SofaGlass.mount(T,actualWorld,foil);const residential=EP01Residence.fitOut(T,actualWorld,{cavity},TX);root.updateMatrixWorld(true);
assert(glassMont.cup&&residential.shell&&root.getObjectByName('clothTiger')&&root.getObjectByName('deskArchitecturalTimberModel'));



const get=n=>root.getObjectByName(n),all=[];root.traverse(o=>{if(o.isMesh)all.push(o)});
const arr=n=>all.filter(o=>o.name===n),center=o=>o.getWorldPosition(new T.Vector3()),bbox=o=>{let b=new T.Box3().setFromObject(o);return{min:b.min.toArray(),max:b.max.toArray(),span:b.getSize(new T.Vector3()).toArray()}};
const floors=['floorSupport','floor12cmBoards','rug','greenMat'].map(get).filter(Boolean);
function ray(x,z,objects,up=false){let r=new T.Raycaster(new T.Vector3(x,up?-1:2,z),new T.Vector3(0,up?1:-1,0),0,3);return r.intersectObjects(objects,false)[0]||null;}
function samples(c,r){let out=[[c.x,c.z]];for(let f of [.45,.9])for(let i=0;i<12;i++){let a=i*Math.PI/6;out.push([c.x+r*f*Math.cos(a),c.z+r*f*Math.sin(a)])}return out;}
function joint(upper,lower,points){let rows=[];for(const [x,z] of points){let a=ray(x,z,[upper],true),b=ray(x,z,Array.isArray(lower)?lower:[lower]);rows.push({x,z,upper:a?.point.y??null,lower:b?.point.y??null,gap:a&&b?(a.point.y-b.point.y)*1000:null,lowerName:b?.object.name??null});}
 const gaps=rows.filter(a=>a.gap!==null).map(a=>a.gap);return{upper:upper.name||upper.geometry.type,lower:Array.isArray(lower)?lower.map(o=>o.name):lower.name||lower.geometry.type,valid:gaps.length,samples:rows.length,minGapMm:gaps.length?Math.min(...gaps):null,maxGapMm:gaps.length?Math.max(...gaps):null,positiveGapSamples:gaps.filter(v=>v>.1).length,overlapSamples:gaps.filter(v=>v<-.1).length,rows};}
const desk=get('writingDeskStructure'),slab=get('deskStoneSlab'),legs=arr('deskStonePedestal'),deskResults={slab:bbox(slab),legs:legs.map(o=>({box:bbox(o),floor:joint(o,floors,samples(center(o),.244)),slab:joint(slab,o,samples(center(o),.177))}))};
const ot=EP01Layout.OBSTACLES.find(x=>x.id==='orange_table'),tab=get('orangeTableStructure'),felt=get('orangeTableFeltFoot'),base=get('orangeTablePaintedPedestal'),plate=get('orangeTableMountingPlate'),top=get('orangeTablePaintedSolidTop');
const coaster=get('orangeTablePaperCoaster')||all.find(o=>o.geometry?.parameters?.radiusTop===.054&&Math.abs(o.position.x-(ot.x-.16))<1e-5&&Math.abs(o.position.z-(ot.z+.11))<1e-5);
const glass=get('orangeTableDrinkGlass')||tab.children.find(o=>o.geometry?.type==='LatheGeometry'&&o.material?.transparent);
assert(coaster&&glass);
const tableResults={top:bbox(top),base:bbox(base),floor:joint(felt,floors,samples(center(felt),.22)),felt:joint(base,felt,samples(center(base),.208)),plate:joint(plate,base,samples(center(plate),.182)),topJoint:joint(top,plate,samples(center(plate),.182)),coaster:joint(coaster,top,samples(center(coaster),.05)),glass:joint(glass,coaster,samples(center(glass),.025)),coasterParent:coaster.parent.name};
const sofa=get('referencePart_sofa'),foundation=get('sofaUpholsteryBase'),foots=arr('sofaLoadFoot'),pads=arr('sofaLoadFootPad');
const sofaResults={foot:foots.map((o,i)=>({pos:center(o).toArray(),floor:joint(pads[i],floors,samples(center(pads[i]),.033)),pad:joint(o,pads[i],samples(center(o),.031)),foundation:joint(foundation,o,samples(center(o),.031))}))};
const egg=get('eggChairStructure'),e=n=>get(n),seat=e('eggChairSeatCushion'),deck=e('eggChairLoadBearingSeatPan'),shellOut=e('eggChairOuterShell'),shellInner=e('eggChairInnerShell'),rim=e('eggCutEdgeRim'),back=e('eggChairBackCushion'),ped=e('eggChairSwivelPedestal'),bearing=e('eggChairBearing'),cup=e('eggChairIntegratedLoadCup');
const hit=(p,d,objects,far=3)=>{const a=egg.localToWorld(new T.Vector3(...p)),v=new T.Vector3(...d).transformDirection(egg.matrixWorld),r=new T.Raycaster(a,v,0,far),q=r.intersectObjects(objects,false)[0];return q?{name:q.object.name,local:egg.worldToLocal(q.point.clone()).toArray()}:null};
const seatCenter=hit([0,.85,.04],[0,-1,0],[seat],.75),hip=[],feet=[];
for(const x of [-.225,-.15,0,.15,.225])for(const y of [.48,.54,.61,.68,.75]){const q=hit([x,y,.78],[0,0,-1],[shellOut,shellInner,rim,back,seat],1.4);hip.push({x,y,clear:!q||q.local[2]<.12})}
for(const x of [-.14,.14])for(const z of [.44,.50,.57,.65,.74])for(const y of [.06,.15,.25,.35]){const q=hit([x,y,.83],[0,0,-1],[shellOut,shellInner,rim,deck,seat],.83-z);feet.push({x,y,z,clear:!q})}
const deckPoints=[];for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){let x=i*.04,z=.04+j*.035,p=egg.localToWorld(new T.Vector3(x,0,z));deckPoints.push([p.x,p.z]);}
const geom=seat.geometry.attributes.position,er=egg.userData.ergonomics;let outsideInner=[],outsideOuter=[];
const axis=new T.Vector3(0,Math.sin(Math.PI/15),Math.cos(Math.PI/15));
for(let i=0;i<geom.count;i++){const p=egg.worldToLocal(seat.localToWorld(new T.Vector3().fromBufferAttribute(geom,i))),v=p.clone().sub(new T.Vector3(0,er.shellCenterY,0)),r=v.length(),angle=Math.acos(v.clone().normalize().dot(axis));if(angle>=Math.PI*.35){if(r>er.innerRadius+.0001)outsideInner.push({i,r:r-er.innerRadius,p:p.toArray()});if(r>er.outerRadius+.0001)outsideOuter.push({i,r:r-er.outerRadius,p:p.toArray()});}}
require(path.join(ep,'src/physical-space.js'));const occ=new EP01PhysicalSpace.SceneOccupancy(T,{root});let doorPath=[];for(let x=5.30;x<=7.65;x+=.025)doorPath.push({x,z:EP01Layout.ENTRY.centerZ,clear:occ.test([x,EP01Layout.ENTRY.centerZ],.20,'human')});
const eggResults={seat:bbox(seat),shell:bbox(shellOut),deck:bbox(deck),doorDistanceMm:(EP01Layout.ENTRY.centerX-bbox(shellOut).max[0])*1000,centerSeatLocalY:seatCenter?.local[1],hipSamples:hip.length,hipBlocked:hip.filter(v=>!v.clear),footSamples:feet.length,footBlocked:feet.filter(v=>!v.clear),doorPathSamples:doorPath.length,doorPathBlocked:doorPath.filter(v=>!v.clear),floor:joint(ped,floors,samples(center(ped),.267)),bearing:joint(bearing,ped,samples(center(bearing),.055)),cup:joint(cup,bearing,samples(center(bearing),.055)),shell:joint(shellOut,cup,samples(center(cup),.07)),seatDeck:joint(seat,deck,deckPoints),seatVerticesOutsideInner:outsideInner.length,seatVerticesOutsideOuter:outsideOuter.length,maxOutsideInnerMm:1000*Math.max(0,...outsideInner.map(v=>v.r)),maxOutsideOuterMm:1000*Math.max(0,...outsideOuter.map(v=>v.r)),seatOutsideOuter:outsideOuter};
const gt=EP01Layout.OBSTACLES.find(x=>x.id==='glass_table'),gTop=get('glassTableRoundGlass');
const vase=get('tabletopDryFlowerHollowVase')||all.find(o=>o.geometry?.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop===.055&&Math.abs(o.position.x-(gt.x-.02))<1e-5);
const bowl=get('tabletopWhiteHollowFruitBowl')||all.find(o=>o.geometry?.type==='LatheGeometry'&&Math.abs(o.position.x-(gt.x+.02))<1e-5&&Math.abs(o.position.z-(gt.z+.14))<1e-5);
const fruits=arr('tabletopBowlFruit').length?arr('tabletopBowlFruit'):all.filter(o=>o.geometry?.type==='SphereGeometry'&&o.geometry.parameters.radius===.03&&Math.abs(o.position.z-(gt.z+.14))<.041&&Math.abs(o.position.x-(gt.x+.02))<.06);

const vc=center(vase),bc=center(bowl),dir=bc.clone().sub(vc);dir.y=0;dir.normalize();let crossSections=[];
function outerAt(obj,c,y,d){const p=c.clone().setY(y).addScaledVector(d,.5),r=new T.Raycaster(p,d.clone().negate(),0,1),h=r.intersectObject(obj,false)[0];return h?.point||null;}
for(let y=.4661;y<=.5201;y+=.0005){const v=outerAt(vase,vc,y,dir),b=outerAt(bowl,bc,y,dir.clone().negate());if(v&&b)crossSections.push({y,gapMm:b.clone().sub(v).dot(dir)*1000});}
const fruitPairs=[];for(let i=0;i<fruits.length;i++)for(let j=i+1;j<fruits.length;j++)fruitPairs.push((center(fruits[i]).distanceTo(center(fruits[j]))-fruits[i].geometry.parameters.radius-fruits[j].geometry.parameters.radius)*1000);
const fruitPoles=fruits.map(o=>{const c=center(o),b=bbox(o),r=ray(c.x,c.z,[bowl]);return{center:c.toArray(),bottom:b.min[1],innerFloor:r?.point.y??null,gapMm:r?(b.min[1]-r.point.y)*1000:null}});
const stemLower=arr('tabletopDryFlowerStemLower'),stemUpper=arr('tabletopDryFlowerStemUpper'),stemRows=[];
for(let i=0;i<stemLower.length;i++){const o=stemLower[i],a=o.geometry.attributes.position,pts=[];for(let j=0;j<a.count;j++)pts.push(o.localToWorld(new T.Vector3().fromBufferAttribute(a,j)));const low=pts.reduce((a,b)=>a.y<b.y?a:b),floor=ray(low.x,low.z,[vase]);let bore=[];
 for(const p of pts){if(p.y<=.47015||p.y>=.616)continue;const d=p.clone().sub(vc);d.y=0;let r=d.length();d.normalize();let h=new T.Raycaster(vc.clone().setY(p.y),d,0,.2).intersectObject(vase,false)[0];bore.push(h?(h.distance-r)*1000:null);}
 stemRows.push({i,bottomGapMm:floor?(low.y-floor.point.y)*1000:null,boreSamples:bore.length,boreMisses:bore.filter(v=>v===null).length,minBoreClearanceMm:Math.min(...bore.filter(v=>v!==null)),upperLowestMm:(bbox(stemUpper[i]).min[1]-.616)*1000});
}
const glassResults={top:bbox(gTop),vase:vase&&joint(vase,gTop,samples(center(vase),.04)),bowl:bowl&&joint(bowl,gTop,samples(center(bowl),.08)),fruit:fruits.map(o=>joint(o,bowl,samples(center(o),.02))),fruitPoles,fruitPairs,minVesselGapMm:Math.min(...crossSections.map(v=>v.gapMm)),vesselCrossSections:crossSections,stemRows,vaseInteriorTop:ray(vc.x+.002,vc.z,[vase])?.point.y,bowlInteriorTop:ray(bc.x+.002,bc.z,[bowl])?.point.y};
const occupancy=[];
for(let mode of ['human','micro']){let r=mode==='human'?.20:.014,points=[];for(let x=-7.6;x<=7.61;x+=.19)for(let z=-4.1;z<=4.11;z+=.19)points.push([x,z]);for(let x=-5.3;x<=-.2;x+=.047)for(let z=-2.2;z<=2.3;z+=.047)points.push([x,z]);for(let x=3.9;x<=7.8;x+=.047)for(let z=2.25;z<=4.40;z+=.047)points.push([x,z]);const bits=points.map(p=>occ.test(p,r,mode)?1:0);occupancy.push({mode,samples:bits.length,blocked:bits.filter(v=>!v).length,bits:Buffer.from(bits).toString('base64'),points});}

console.log(JSON.stringify({query:location.search,sourceSHA256:crypto.createHash('sha256').update(fs.readFileSync(candidate)).digest('hex'),desk:deskResults,orange:tableResults,sofa:sofaResults,egg:eggResults,glass:glassResults,occupancy,scope:'current actual authored base world, sofaGlass and Residence furniture fitOut, actual Three native mesh surface rays and occupancy; cat/actor and stage hosts and canvas image pixels stubbed; excludes modern overlays, live collision, GPU raster and public input'},null,2));
