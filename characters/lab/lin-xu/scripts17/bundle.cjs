// Build the same WebGPU application without file:// module or fetch requests.
const fs=require('node:fs'), esbuild=require('esbuild')
const root='native17/'
const html=fs.readFileSync(root+'index.html','utf8')
const payload={}
for (const dir of ['','textures/','shaders/']) for(const name of fs.readdirSync(root+dir)){
  if(!/\.(?:wasm|bin|avif|wgsl)$/.test(name))continue
  payload[dir+name]=fs.readFileSync(root+dir+name).toString('base64')
}
const js=esbuild.buildSync({entryPoints:[root+'avatar.js'],bundle:true,format:'esm',target:'es2022',legalComments:'inline',write:false}).outputFiles[0].text
const notices=['NOTICE','LICENSE','core/gnm.bin.license','core/voice.bin.license'].map(k=>fs.readFileSync('lin17/'+k,'utf8')).join('\n\n')
const text='globalThis.localBundle='+JSON.stringify(payload)+';\nglobalThis.notices='+JSON.stringify(notices)+';\n'+js
const photos={}
for (const name of fs.readdirSync(root)) if(/^p00.*\.webp$/.test(name))photos[name]='data:image/webp;base64,'+fs.readFileSync(root+name).toString('base64')
if(Object.keys(photos).length!==5) throw Error('Need the five existing wardrobe views')
const bundled=html.replace("im.src='p00'+key+'.webp'",()=> "im.src=("+JSON.stringify(photos)+")['p00'+key+'.webp']").replace('<script type="module" src="avatar.js"></script>',()=>'<script type="module">'+text.replace(/<\/script/gi,'<\\/script')+'</script>')
if(bundled===html)throw Error('Entry point missing')
fs.writeFileSync('LinXu.html',bundled)
console.log('LinXu.html',fs.statSync('LinXu.html').size)
