import fs from 'node:fs';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../src/tabby-domestic.js',import.meta.url),'utf8');
assert.match(source,/vec2 pupilAxes=vec2\(max\(\.20,attention\.z\*\.58\),\.86\)/,
  'cat eye pupil must keep a narrow vertical aperture');
assert.doesNotMatch(source,/float pupil=length\(iris\/vec2\(attention\.z,\.762\)\)/,
  'round pupil regression returned');
assert.match(source,/vec3 amber=mix\(vec3\(\.055,.090,.038\),vec3\(\.285,.305,.105\),gild\)/,
  'cat iris must retain visible green-gold color');
assert.match(source,/float key=1\.-smoothstep\(/,
  'wet cornea must retain the shaped key highlight');
assert.match(source,/float open=1\.-attention\.w/,
  'pupil pass must retain the animated blink aperture');
console.log(JSON.stringify({scope:'EP01 realistic cat eye optics',pupil:'vertical-ellipse',iris:'green-gold',highlight:'retained',blink:'retained'}));
