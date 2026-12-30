const fs = require('fs');
const path = require('path');
const dir = __dirname;
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'scene.css'), 'utf8');
const js = fs.readFileSync(path.join(dir, 'main.js'), 'utf8');
const catalog = fs.readFileSync(path.join(dir, '..', '..', 'scene-catalog.js'), 'utf8');
const checks = [
  ['HTML canvas entry', /id="view"/.test(html)],
  ['Three r170 import', /three-r170\/three\.module\.min\.js/.test(js)],
  ['catalog ready entry', /id:"ep04"[^\n]+status:"ready"/.test(catalog)],
  ['WASD and mouse controls', /toLowerCase\(\) === key/.test(js) && /mousemove/.test(js) && /requestPointerLock/.test(js)],
  ['E interaction', /toLowerCase\(\) === 'e'/.test(js) && /function interact/.test(js)],
  ['three bell stages', /bellIndex = 0/.test(js) && /bellIndex \+= 1/.test(js) && /storyElapsed >= 36/.test(js) && /第三铃/.test(js)],
  ['broadcast 60 seconds', /broadcastRemaining = 60/.test(js) && /broadcastRemaining > 0/.test(js) && /60000/.test(js) === false],
  ['rescue 45 seconds', /rescueProgress \/ 45/.test(js) && /rescueProgress >= 45/.test(js)],
  ['girl route choice and confirmation', /girlChoosing/.test(js) && /finalConfirmed/.test(js) && /我到了/.test(js)],
  ['girl cannot confirm early', /bellIndex < 2/.test(js) && /broadcastUsed/.test(js) && /女孩还没有做出最终选择/.test(js)],
  ['capture conditions and exposed state', /heardRecently/.test(js) && /recognizedWristband/.test(js) && /physicalTouch/.test(js) && /window\.__ZERO_BELL__/.test(js) && /gameStatus/.test(js)],
  ['N01-N10 route nodes', ['N01','N02','N03','N04','N05','N06','N07','N08','N09','N10'].every(id => js.includes(`'${id}'`))],
  ['HUD styling', /#hud/.test(css) && /\.route/.test(css)],
];
let failed = false;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failed = true;
}
if (failed) process.exit(1);
