// Zhou Zhizhi. Package the R7 controls, live WebGPU scene, fixed plates,
// unmodified costume references, credits and corresponding source in one file.
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
process.chdir(path.resolve(__dirname,'..'))
const [frames,source,output]=process.argv.slice(2)
if(!output)throw Error('Usage: node room/offline.cjs <plates> <source.zip> <file.html>')
const read=f=>fs.readFileSync(f,'utf8'),b64=f=>fs.readFileSync(f).toString('base64')
const bundle=entry=>esbuild.buildSync({entryPoints:[entry],format:'esm',platform:'browser',target:'es2022',bundle:true,write:false,legalComments:'inline'}).outputFiles[0].text
const safe=s=>s.replace(/<\/script/gi,'<\\/script')
const rt={},assets={}
for(const dir of ['','textures/','shaders/'])for(const f of fs.readdirSync('runtime/'+dir)){
 if(/\.(wgsl|avif|bin|wasm)$/.test(f))rt[dir+f]=b64('runtime/'+dir+f)
}
for(const f of fs.readdirSync('room/photos'))assets['photos/'+f]=b64('room/photos/'+f)
const required=['front','oblique','side','reverse','back','frontal_eyes','eye','half','full',...['side','reverse','back','oblique'].flatMap(k=>['half_'+k,'full_'+k])]
for(const f of required)assets['renders/'+f+'.png']=b64(path.join(frames,f+'.png'))
assets['source.zip']=b64(source)
const sub=bundle('runtime/avatar.js').replaceAll('URLSearchParams(location.search)','URLSearchParams(globalThis.firstShot||location.search)')
const start=read('runtime/index.html').replaceAll(/<link rel="modulepreload".*/g,'').split('// Starting after load')[0]
const child=start+'globalThis.localBundle=parent.avatarFiles; globalThis.firstShot="__SHOT__";<\/script><script type="module">'+safe(sub)+'<\/script></body></html>'
const inline=s=>JSON.stringify(s).replaceAll('<','\\u003c')
const setup=[
 'globalThis.avatarFiles='+inline(rt),
 'globalThis.studioFrame=query=>'+inline(child)+'.replace("__SHOT__",query)',
 'const library='+inline(assets),
 `const urls=new Map()
 globalThis.asset=(key)=>{
  if(!library[key])throw Error("Missing "+key)
  if(!urls.has(key)){
   const bits=Uint8Array.fromBase64?Uint8Array.fromBase64(library[key]):Uint8Array.from(atob(library[key]),l=>l.charCodeAt(0))
   const type=key.endsWith('webp')?'image/webp':key.endsWith('png')?'image/png':'application/zip'
   urls.set(key,URL.createObjectURL(new Blob([bits],{type})))
  }
  return urls.get(key)
 }
 document.getElementById('source').href=asset('source.zip')`].join(';\n')
const html=read('room/index.html')
.replace(/<link rel="stylesheet".*?>/,'<style>'+read('room/studio.css')+'</style>')
.replace('@@LIN@@','data:image/webp;base64,'+assets['photos/p00face.webp'])
.replace('@@ZHOU@@','data:image/webp;base64,'+assets['photos/p01face.webp'])
.replace(/<script type="module" src="[^"]+"><\/script>/,()=>'<script>'+setup+'</script><script type="module">'+safe(bundle('room/studio.js'))+'</script>')
if(html.includes('@@'))throw Error('Unresolved reference')
fs.writeFileSync(output,html)
console.log(output,fs.statSync(output).size,'bytes',Object.keys(rt).length,'model resources')
