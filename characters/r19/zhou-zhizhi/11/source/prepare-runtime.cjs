// Zhou Zhizhi R19. Modified 2027-01-01. Based on super-real by David Dalcu.
// GNU AGPL v3 and the additional terms in NOTICE.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const transparent = require('./room19/background.cjs')
const source = path.join(__dirname, 'native17')
const target = path.join(__dirname, 'runtime')
const read = file => fs.readFileSync(path.join(source,file))
const write = (file, data) => fs.writeFileSync(path.join(target,file),data)
const copy = (file,from=source) => write(file,fs.readFileSync(path.join(from,file)))
for (const sub of ['', 'core','shaders','textures']) fs.mkdirSync(path.join(target,sub), {recursive:true})
copy('index.html',path.join(__dirname,'room19'))
for (const file of ['NOTICE','LICENSE','compile.js','groom.js','hair-dynamics.js',
  'lens.js','motion.js','packets.js','portrait.js','avatar.wasm','groom.bin','groom-mobile.bin']) copy(file)
for (const file of ['gnm.bin.license','voice.bin.license']) copy('core/'+file,path.join(__dirname,'lin17'))
for (const sub of ['textures','shaders'])
  for (const file of fs.readdirSync(path.join(source,sub)))
    if (/\.(?:wgsl|avif)$/.test(file)) copy(sub+'/'+file)

// Keep the same compositing transform as the original single-file viewer.
// The transform needs only the four shader fields and the canvas setting.
const fields = Object.fromEntries(['background','lens','post','shutter'].map(name=>{
  const file='shaders/'+name+'.wgsl'
  return [file,read(file).toString('base64')]
}))
const start = 'globalThis.localBundle='
const end = ';\nglobalThis.notices='
const result = transparent(start+JSON.stringify(fields)+end+'"";\nalphaMode: "opaque"')
const updated = JSON.parse(result.slice(start.length,result.indexOf(end)))
for (const [key,value] of Object.entries(updated)) write(key,Buffer.from(value,'base64'))
const js = read('avatar.js').toString('utf8')
if (js.split("alphaMode: 'opaque'").length !== 2 || !result.endsWith('alphaMode: "premultiplied"'))
  throw new Error('Unexpected canvas alpha configuration')
// The fallback adapter still runs all WebGPU passes. Read the final target
// through a staging buffer only when the software adapter needs it.
let host = js.replace("alphaMode: 'opaque'","alphaMode: 'premultiplied'")
for (const {before,after} of require('./room19/presenter.patch.json')) {
  if (host.split(before).length !== 2) throw Error('Unexpected browser host near '+before.slice(0,64))
  host = host.replace(before,()=>after)
}
copy('presenter.js',path.join(__dirname,'room19'))
write('avatar.js',host)
console.log('Zhou Zhizhi R19 · runtime/')
