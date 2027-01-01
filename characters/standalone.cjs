const fs=require('fs'),esbuild=require(require.resolve('esbuild',{paths:[__dirname+'/lab/lin-xu',__dirname]}))
const dir=__dirname+'/'
const read=f=>fs.readFileSync(dir+f,'utf8')
const plates={}
for(const f of fs.readdirSync(dir).filter(n=>n.startsWith('photos-')||n==='archive.html')){
 for(const m of read(f).matchAll(/(p[0-2][0-7](?:full|face|half|back|side))[^>]{0,35}[>"](data:image\/webp;base64,[A-Za-z0-9+/=]+)/g))plates[m[1]]=m[2]
}
if(Object.keys(plates).length!==99)throw Error('stills')
const textures={}
for(const f of fs.readdirSync(dir+'r11').filter(n=>n.endsWith('.webp')||n.endsWith('.bin')))textures[f]='data:'+(f.endsWith('.bin')?'application/octet-stream':'image/webp')+';base64,'+fs.readFileSync(dir+'r11/'+f).toString('base64')
async function pack(){
 const output=await esbuild.build({entryPoints:[dir+'r11/room.js'],format:'iife',bundle:true,minify:true,write:false,target:'es2021',legalComments:'inline',plugins:[{name:'offline',setup(build){
 build.onLoad({filter:/\/room\.js$/},()=>({contents:read('r11/room.js')
 .replace(/function source\(file\)[\s\S]*?function status/,'function source(){return Promise.resolve()}\nfunction status')
 .replace('stills=new Map()','stills=new Map(Object.entries('+JSON.stringify(plates)+'))')
 .replace("history.replaceState(null,'',u)","if(location.protocol!=='file:')history.replaceState(null,'',u)")
 .replace("'archive.html?cast='","'https://toinhaandrade637-wq.github.io/otherworld-player/characters/archive.html?cast='"),loader:'js'}))
 build.onLoad({filter:/\/r11\/head\.js$/},()=>({contents:'const textures='+JSON.stringify(textures)+';\n'+read('r11/head.js').replace('new URL(name,import.meta.url).href','textures[name]').replace('new URL(name,import.meta.url)','textures[name]'),loader:'js'}))
 }}]})
 const js=output.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')
 const license=['r8/LICENSE.txt','r11/NOTICE.md','r11/LICENSE-Apache.txt'].map(read).join('\n')
 const html=read('index.html').replace(/<link rel="icon".+>/,'').replace(/<link rel="stylesheet".+>/,()=>'<style>'+read('r11/room.css')+'</style>').replace('href="../#overview"','href="https://toinhaandrade637-wq.github.io/otherworld-player/#overview"').replace('历次造型与修图','在线造型档案').replace(/<script type="module".+<\/script>/,()=>'<script type="text/plain" id="attribution">'+license+'</script><script>'+js+'</script>')
 // Leave the binary payload in its original document. Sending 35 MB of
 // base64 through an iframe's srcdoc duplicates it across renderer processes.
 const page=read('lab/lin-xu/LinXu.html')
 const start=page.indexOf('globalThis.localBundle=')+'globalThis.localBundle='.length
 const end=page.indexOf(';\nglobalThis.notices=',start)
 if(start<24||end<=start)throw Error('Missing WebGPU payload')
 const payload=page.slice(start,end)
 JSON.parse(payload)
 const subject=(page.slice(0,start)+'JSON.parse(parent.document.getElementById("linXuData").textContent)'+page.slice(end)).replaceAll('</script>','<!--LINEND-->')
 const app=html.replace('<body class="light">',()=>'<body class="light"><script id="linXuData" type="application/json">'+payload+'</script><script id="linXuSource" type="text/plain">'+subject+'</script>')
 if(!app.includes('id="linXuSource"'))throw Error('Missing native application')
 fs.writeFileSync(process.argv[2]||'Cast.html',app)
}
pack()
