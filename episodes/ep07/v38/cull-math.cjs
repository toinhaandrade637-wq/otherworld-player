const fs=require('fs'), T=require(__dirname+'/src/three.min.js'), assert=require('assert');
const src=fs.readFileSync(__dirname+'/src/main.js','utf8');
const start=src.indexOf('const waterOcclusion38='), end=src.indexOf('function draw38(', start);
const renderer={shadowMap:{enabled:false}};
const window={ep07:{water:{sea:new T.Mesh(new T.PlaneGeometry(9000,9000),new T.MeshBasicMaterial())}}};
const {entirelyBehindSea38,opaqueSeaSide38,waterOcclusion38}=new Function('window','renderer',src.slice(start,end)+'return {entirelyBehindSea38,opaqueSeaSide38,waterOcclusion38};')(window,renderer);
let count=0,rand=(()=>{let n=1729;return()=>{n=(n*16807)%2147483647;return n/2147483647}})();
for(let i=0;i<500;i++){
 const g=new T.BoxGeometry(1+10*rand(),1+10*rand(),1+10*rand());g.translate(rand(),rand(),rand());const o=new T.Mesh(g,new T.MeshBasicMaterial());o.position.set(5*rand(),-10+20*rand(),2*rand());o.rotation.set(7*rand(),7*rand(),7*rand());o.scale.set((i%2?-1:1)*rand()*2+0.01,.1+rand()*3,.1+rand()*3);o.updateMatrixWorld();
 for(let side of [-1,1]){
 let high=-Infinity;for(let j=0;j<g.attributes.position.count;j++){const p=new T.Vector3().fromBufferAttribute(g.attributes.position,j).applyMatrix4(o.matrixWorld);high=Math.max(high,p.y*side);}
 assert(!(entirelyBehindSea38(o,side)&&high>=-.1));assert.equal(entirelyBehindSea38(o,side),high<-.1);count++;
 }
}
const i=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),2),m=new T.Matrix4();
i.setMatrixAt(0,m.makeTranslation(0,-3,0));i.setMatrixAt(1,m.makeTranslation(0,-4,0));i.instanceMatrix.needsUpdate=true;i.updateMatrixWorld();assert(entirelyBehindSea38(i,1));
i.setMatrixAt(0,m.makeTranslation(0,3,0));i.instanceMatrix.needsUpdate=true;assert(!entirelyBehindSea38(i,1));
const camera=new T.PerspectiveCamera(52,1.55,.08,2600);camera.position.set(0,3,410);assert.equal(opaqueSeaSide38(camera),1);camera.position.y=-3;assert.equal(opaqueSeaSide38(camera),-1);camera.position.y=.01;assert.equal(opaqueSeaSide38(camera),0);camera.position.y=3;window.ep07.water.sea.material.transparent=true;assert.equal(opaqueSeaSide38(camera),0);window.ep07.water.sea.material.transparent=false;renderer.shadowMap.enabled=true;assert.equal(opaqueSeaSide38(camera),0);renderer.shadowMap.enabled=false;camera.position.x=5000;assert.equal(opaqueSeaSide38(camera),0);
camera.position.x=0;camera.layers.set(17);assert.equal(opaqueSeaSide38(camera),0);camera.layers.set(0);window.ep07.water.sea.userData.ep07OpticalDryOpening=true;assert.equal(opaqueSeaSide38(camera),0);delete window.ep07.water.sea.userData.ep07OpticalDryOpening;assert.equal(opaqueSeaSide38(camera),1);
console.log('PASS',count,'transformed bounds; instance updates + surface guard');
