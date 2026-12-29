/* Real Three.js ray regression. Not a pointer/browser acceptance test. */
const assert=require('node:assert/strict'),fs=require('node:fs'),T=require('../src/three.min.js');
const main=fs.readFileSync(require.resolve('../src/main.js'),'utf8');
assert.match(main,/const floorRay=new T\.Raycaster\(\)/,'floor ray must be independent of the live contact/occlusion ray');
assert.match(main,/floorRay\.near=0;floorRay\.far=Infinity;floorRay\.setFromCamera\(v,camera\)/);
assert.match(main,/hit=floorRay\.intersectObjects\(floorObjects,true\)\[0\]/);
const ground=new T.Mesh(new T.PlaneGeometry(16,9),new T.MeshBasicMaterial({side:T.DoubleSide}));
ground.rotation.x=-Math.PI/2;ground.updateMatrixWorld(true);
const camera=new T.PerspectiveCamera(50,800/450,.045,100);
camera.position.set(3.8,.65,1.70);camera.lookAt(3.8,0,1.35);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
const contactRay=new T.Raycaster(),floorRay=new T.Raycaster(),v=new T.Vector2(0,0);
// Mimic actualVisible's centimetre range after mechanism contact.
contactRay.near=.0005;contactRay.far=.035;
contactRay.setFromCamera(v,camera);
assert.equal(contactRay.far,.035);assert.equal(contactRay.intersectObject(ground).length,0);
floorRay.near=0;floorRay.far=Infinity;floorRay.setFromCamera(v,camera);
const hit=floorRay.intersectObject(ground)[0];
assert(hit);assert(hit.point.distanceTo(new T.Vector3(3.8,0,1.35))<.001);
assert.equal(contactRay.far,.035,'floor click must not change the device occlusion ray');
console.log('PASS native Three ray isolation: short contact ray cannot truncate a floor click; actual pointer regression separate.');
