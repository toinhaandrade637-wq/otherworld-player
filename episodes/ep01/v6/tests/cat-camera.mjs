import assert from 'node:assert/strict';
globalThis.window=globalThis.self=globalThis;
await import('../src/residence.js');
const first=EP01Residence.cameraAt(0), late=EP01Residence.cameraAt(9.5);
assert.ok(first.pos[1]>=.085 && first.pos[1]<=.095,'dust camera must stay low but avoid floor distortion');
assert.ok(first.fov>=58 && first.fov<=62,'dust camera must use restrained lens');
assert.ok(late.pos[1]>.0 && late.fov<59,'late insert remains its authored close shot');
console.log(JSON.stringify({scope:'EP01 giant-cat camera distortion guard',first,late}));
