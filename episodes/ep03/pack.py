"""Build the offline view with Python 3.9+, no downloads, Node or npm required."""
import json
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent
modules = {}
source = re.compile(r"""(?m)^import\s+.*?\sfrom\s*["']([^'"]+)["']""")

def module(file):
    if file.name in modules:
        return file.name
    text = file.read_text('utf-8')
    def sub(m):
        child = module((file.parent / m[1].split('?',1)[0]).resolve())
        return m[0].replace(m[1], '@@'+child+'@@')
    modules[file.name] = source.sub(sub, text)
    return file.name

def inline(content):
    return json.dumps(content,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')

def build(out):
    module(root / 'main.js')
    if 'three.module.min.js' not in modules:
        raise ValueError("Missing local Three.js")
    license = (root / '../../assets/props/vendor/three-r170/LICENSE.txt').read_text('utf-8')
    css = (root / 'studio.css').read_text('utf-8')
    body = (root / 'index.html').read_text('utf-8')
    body = body.replace('<link rel="stylesheet" href="studio.css?v=20">','<style>'+css+'</style>')
    code = r'''<script>
(async function(){
 const urls={}
 for(const [id,source] of Object.entries(__SOURCES__)){
   const code=source.replace(/@@([\w.-]+)@@/g,(_,name)=>{
     if(!urls[name])throw new Error('Missing module '+name)
     return urls[name]
   })
   urls[id]=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
 }
 await import(urls['main.js'])
 Object.values(urls).forEach(u=>URL.revokeObjectURL(u))
})().catch(err=>{
 console.error(err)
 const msg=document.getElementById('toast')
 msg.textContent='无法载入勘景程序。请下载文件后用新版 Chrome 或 Edge 打开。'
 msg.hidden=false
})
</script>'''.replace('__SOURCES__',inline(modules))
    body = body.replace('<script type="module" src="main.js?v=20"></script>','<!--\n'+license+'\n-->\n'+code)
    out.write_bytes(body.encode('utf-8'))
    print(out.name, out.stat().st_size, 'bytes',len(modules),'modules · no external assets')

if __name__ == '__main__':
    build(Path(sys.argv[1] if len(sys.argv)>1 else 'EP03_时间循环森林_R2_四季勘景.html'))
