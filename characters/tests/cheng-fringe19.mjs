// Cheng Xi 03 only. Estimate coverage of a tip region, not visible pixels.
// Run after build.sh, on raw BOB controls, never the compressed runtime packets.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'

const root = process.argv[2]
if (!root) throw Error('Usage: node cheng-fringe19.mjs CHENG_SOURCE')
const baseline = JSON.parse(readFileSync(new URL('../modeling/baseline.json', import.meta.url)))
for (const [path, hash] of Object.entries(baseline.cheng_probe_sha256)) {
  const actual = createHash('sha256').update(readFileSync(join(root, path))).digest('hex')
  assert.equal(actual, hash, path + ' 不属于程希 03，请按新版本重审发束采样规则')
}
const report = {}
for (const [device, file, magic, n, m, ratio] of [
  ['desktop', 'groom.bin', 'BOB6', 19, 41, .76],
  ['mobile', 'groom-mobile.bin', 'BOB7', 13, 29, .385],
]) {
  const bytes = readFileSync(join(root, 'lin17/studio', file))
  const count = bytes.readUInt32LE(4), wisps = bytes.readUInt32LE(8)
  assert.equal(bytes.toString('ascii', 0, 4), magic)
  assert.deepEqual([count, wisps, bytes.readUInt32LE(12)], [75800, 3200, 0])
  assert.equal(bytes.length, 16 + (count*n + wisps*m)*8)
  // Same quantization as scripts17/zhair.py::encode. Prefix sums count
  // the candidates in any selected range, independent of later draw order.
  function prefix(offset, size, points) {
    const sums = new Uint32Array(size+1)
    for (let i=0; i<size; i++) {
      const p = 16 + 8*(offset + (i+1)*points - 1)
      const x = bytes.readInt16LE(p)/128, y = bytes.readInt16LE(p+2)/64
      const z = bytes.readInt16LE(p+4)/128
      sums[i+1] = sums[i] + Number(Math.abs(x)<45 && y>0 && y<30 && z>-8)
    }
    return sums
  }
  const main = prefix(0, count, n), fly = prefix(count*n, wisps, m)
  const pool = Math.ceil(count*ratio)
  // Model syncStrands() and the two stripsFor() ranges from groom.js.
  const selected = {}
  for (const percent of [100,75,50,30]) {
    const f = percent/100
    const core = Math.round(pool*f)
    const fine = Math.round((count+wisps)*f)-core-Math.round(wisps*f)
    selected[percent] = main[core] + main[pool+fine]-main[pool]
  }
  report[device] = {
    mainByPercent: selected, flyFull: fly[wisps],
    shadowProxyAtFull: {main:main[Math.ceil(count/8)], fly:fly[Math.ceil(wisps/5)]}
  }
  console.log(device, '100/75/50/30%', ...[100,75,50,30].map(p=>selected[p]),
              '飞发', fly[wisps], '全量档阴影', report[device].shadowProxyAtFull)
}
assert.equal(report.desktop.mainByPercent[100], report.mobile.mainByPercent[100])
assert.equal(report.desktop.flyFull, report.mobile.flyFull)
if (Object.values(report).some(r => !r.shadowProxyAtFull.main || Object.values(r.mainByPercent).includes(0))) {
  console.warn('警告：有抽样范围遗漏额前端点。请核对取样顺序和实渲，不能用这个数推断露头皮面积。')
  if (process.argv.includes('--strict')) process.exitCode = 1
}
