/* Compare two independently loaded V37 cats on the same director samples.
 * This test checks the physical rig. It does not certify the rendered coat. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../src/vendor/three.module.min.js';
import {loadCat} from '../src/vendor/rigged-cat-short-hair-v37-paper-candidate.js';
const require = createRequire(import.meta.url);
const story = require('../src/story.js');
globalThis.EP01PawContact = require('../src/paw-contact.js');
globalThis.window = globalThis.self = globalThis;
globalThis.location = {search: ''};
globalThis.createImageBitmap = async () => ({width:1, height:1, close(){}});
const fallback = globalThis.fetch;
globalThis.fetch = async path => String(path).startsWith('assets/models/')
  ? new Response(fs.readFileSync(new URL('../'+path, import.meta.url))) : fallback(path);
await import('../src/residence.js');
await import('../src/director-wrapper.js');
await import('../src/tabby-life.js');
await import('../src/tabby-whiskers.js');
await import('../src/tabby-domestic.js');
const life = EP01TabbyLife;
async function cat(active) {
  const rig = (await loadCat()).build(T);
  let skin;
  rig.group.traverse(o => {if(o.isSkinnedMesh)skin=o;});
  globalThis.location = {search:active ? '?catFace=sculpt&catPose=director' : '?catFace=natural'};
  globalThis.EP01TabbyLife = active ? life : {apply(){}};
  EP01TabbyDomestic.apply(T, {hooks:{catRig:rig}});
  if (active) {
    life.apply(T, rig, skin);
    const installed = rig.update;
    life.apply(T, rig, skin);
    assert.equal(installed, rig.update);
  }
  return {rig, skin};
}
const reference = await cat(false), actual = await cat(true);
const wrapper = EP01Wrapper.create(T, new T.Group());
// Fixture at the chip's surveyed footprint and nominal top.
const disc = new T.Mesh(new T.CylinderGeometry(.0049, .0049, .00255, 56));
disc.position.set(1.2, .007275, 1.68);
disc.updateMatrixWorld(true);
const cloth = new T.Mesh(new T.BoxGeometry(.08, .001, .05));
cloth.position.set(-3.825, .0114, .35);
cloth.updateMatrixWorld(true);
const attrs = actual.skin.geometry.attributes;
const soles = [];
const rest = reference.skin.geometry.attributes.position;
let widest = -1;
for (let i = 0; i < attrs.position.count; i++) {
  if (attrs.position.getY(i) < .075) soles.push(i);
  const y = rest.getY(i), z = rest.getZ(i);
  // The R22 sculpt includes the eyes, mouth and forehead. Preserve the
  // exact old positions for every pigment sample and for all body vertices.
  for (const f of ['getX','getY','getZ']) {
    assert.equal(attrs.furSource[f](i),rest[f](i),'original coat coordinates');
    if (y <= .300 || z <= .230)
      assert.equal(attrs.position[f](i),rest[f](i),'outside the head and neck');
  }
  if (y > .405 && y < .425 && z > .365)
    widest = Math.max(widest,attrs.position.getX(i));
}
assert.ok(widest > .07 && widest < .10,'right cheek bulge');
const point = b => b.getWorldPosition(new T.Vector3());
const matrices = animal => Array.from(animal.skin.skeleton.boneMatrices);
const maxDifference = (a,b) => a.reduce((m,x,i) => Math.max(m, Math.abs(x-b[i])), 0);
let maxSoleError = 0;
function sample(q) {
  wrapper.render(q);
  for (const {rig,skin} of [reference,actual]) {
    rig.group.position.set(q.cat.p[0],story.floorHeight(q.cat.p),q.cat.p[1]);
    rig.group.rotation.y=q.cat.yaw;
    rig.update(q,disc,story.floorHeight,cloth,wrapper.top);
    rig.group.updateMatrixWorld(true);
    skin.skeleton.update();
  }
  const a = actual.rig, r = reference.rig;
  for (const fn of ['firstPressProof','paperPressProof','pressProof'])
    assert.deepEqual(a[fn](),r[fn](),fn+' at '+q.t);
  if (q.live || q.cat.moving || q.cat.pressRise)
    assert.equal(maxDifference(matrices(reference), matrices(actual)),0,'native at '+q.t);
  const x = new T.Vector3(), y = x.clone();
  for (const i of soles) {
    reference.skin.getVertexPosition(i,x);
    actual.skin.getVertexPosition(i,y);
    maxSoleError = Math.max(maxSoleError, x.distanceTo(y));
  }
  assert.ok(maxSoleError < 1e-7,'sole drift at '+q.t+' = '+maxSoleError);
  const delta = key => point(a.bones[key]).distanceTo(point(r.bones[key]));
  return {neck:delta('neck2'),ear:delta('earL'),head:delta('head'),chest:delta('chest'),
    right:delta('earR'), matrices:matrices(actual)};
}
const cold = s => sample(EP01Residence.opening(story,s));
const idle = sample(story.sample(0));
assert.ok(idle.chest>.005 && idle.head>.006);
const start = cold(0);
assert.ok(start.chest>.008);
const loading = cold(8.12);
assert.ok(loading.chest > start.chest + .002);
const reach = cold(9.26);
cold(9.93);
const rewind = cold(9.26);
assert.ok(maxDifference(reach.matrices,rewind.matrices)<1e-6);
sample(story.sample(36));
sample(story.sample(118));
assert.equal(actual.rig.firstPressProof().contact,true);
sample({...story.sample(118),live:{pawPressAmount:1}});
sample({...story.sample(118),live:{pawPressAmount:1}});
const ring = sample(story.sample(480.12));
assert.ok(ring.ear>.002 && ring.head<1e-7);
assert.equal(actual.rig.paperPressProof().contact,true);
const follow = sample(story.sample(480.92));
assert.ok(follow.neck>.022 && follow.chest<1e-7);
assert.equal(actual.rig.paperPressProof().contact,false);
const resting = sample(story.sample(1300));
assert.ok(resting.head > .002 && resting.chest < 1e-7);
const early = sample(story.sample(1404.9));
assert.equal(actual.rig.pressProof().contact,true);
const late = sample(story.sample(1610.9));
assert.ok(early.right>.005 && late.right>early.right && late.chest<1e-7);
sample(story.sample(1613));
sample({...story.sample(1400),live:{}});
sample(story.sample(7));
sample(story.sample(48));
console.log(JSON.stringify({soleVertices:soles.length,maxSoleError,
  coldLoad:loading.chest,ringEar:ring.ear,paperNeck:follow.neck,
  firstGlint:early.right,secondGlint:late.right}));
