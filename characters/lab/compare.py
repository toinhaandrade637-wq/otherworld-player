"""Create a private side-by-side viewer from two authenticated still pairs."""
from argparse import ArgumentParser
from pathlib import Path
import base64
import hashlib
import json
import struct

from reference import REV

TEMPLATE = """<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>人间乐园 · THE HUMAN GAME · 林序与 Claudia 原版实渲对照</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#141517;color:#f6f4ef;font:14px/1.6 system-ui,"Microsoft YaHei",sans-serif}
header,main,footer{max-width:1640px;margin:auto;padding:0 4vw}
header,nav,.cap,footer{display:flex;align-items:center;justify-content:space-between;gap:10px}
header{padding-top:20px;padding-bottom:18px}
.brand{letter-spacing:.24em;font:18px "Songti SC",serif}
small,.sub{color:#acaeb1;font:11px/1.6 system-ui;letter-spacing:.09em}
.brand small{margin-left:16px;letter-spacing:.16em}
nav{gap:3px;background:#252629;border-radius:24px;padding:4px}
button{background:none;border:0;border-radius:22px;color:#d9d8d6;padding:8px 17px;font:inherit;cursor:pointer}
button[aria-pressed=true]{background:#ede9de;color:#222}
button:hover{box-shadow:inset 0 0 0 1px #777}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
figure{margin:0;min-width:0}
.cap{padding:9px 0;letter-spacing:.035em;border-top:1px solid #424449}
img{display:block;width:100%;height:100%;object-fit:contain;object-position:center}
.grid{max-width:min(100%,calc((100dvh - 261px)*1.5 + 12px));min-width:min(700px,100%);margin:auto}
.plate{aspect-ratio:3/4;width:100%;overflow:hidden;background:#24262a}
.view{margin:14px 0;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap}
.view button{font-size:12px;padding:5px 13px;border:1px solid #54545a}
.detail img{width:210%;height:210%;transform:translate(-26%, -20.4%)}
p{margin:6px 0}
footer{border-top:1px solid #36373a;padding-top:14px;padding-bottom:22px;font-size:12px;color:#aaa}
footer div:last-child{text-align:right}
a{color:#d7c7b3;text-underline-offset:3px}
@media(max-width:750px){header,main,footer{padding-left:13px;padding-right:13px}.brand small{display:none}
.grid{gap:5px}header{padding-top:14px;padding-bottom:16px}.cap{display:block;font-size:13px}.cap small{display:block;font-size:10px}
footer{display:block}footer div:last-child{text-align:left;margin-top:13px}.view{font-size:12px}.view small{display:none}}
</style></head>
<body><header><div class="brand">人间乐园<small>THE HUMAN GAME　 /　 R16</small></div>
<nav aria-label="切换机位"><button aria-pressed="true">正面</button><button aria-pressed="false">斜侧面</button></nav></header>
<main>
<div class="grid">
<figure><div class="cap">Claudia 原版<small>WebGPU　/　8996021</small></div><div class="plate"><img alt="Claudia 原版三维画面"></div></figure>
<figure><div class="cap">林序 · 试作<small>WebGL 2　/　R16</small></div><div class="plate"><img alt="林序三维画面"></div></figure>
</div>
<div class="view"><button id="zoom" aria-pressed="false">查看眼部</button><span id="view"></span><small>810 × 1080　 /　 浏览器实渲静帧</small></div>
</main>
<footer><div>固定机位，独立灯光。林序仍在试作，未通过实拍级盲审。<br>重点观察下睑边缘、发束高光与颈肩起伏。方向键可切换视角。</div>
<div><a href="https://github.com/hidoba/claudia.actor/tree/@REV@">Claudia 源码</a> · 3D @grankovsky · Character @anabology<br>
Based on <a href="https://github.com/ddalcu/super-real">super-real</a> by David Dalcu</div></footer>
<script>
const stills=@FRAMES@;
const buttons=document.querySelectorAll('nav button'),images=document.querySelectorAll('img')
function show(n){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)))
 images.forEach((im,i)=>im.src=stills[i][n])
 document.querySelector('#view').textContent=n?'向左约 35.5°':'正面 0°'
}
buttons.forEach((b,i)=>b.onclick=()=>show(i))
const zoom=document.querySelector('#zoom')
zoom.onclick=()=>{const on=document.body.classList.toggle('detail');zoom.setAttribute('aria-pressed',String(on));zoom.textContent=on?'恢复完整画面':'查看眼部'}
onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key))show(Number(e.key==='ArrowRight'))}
show(0)
</script></body></html>"""

def pair(folder,metadata):
    meta=json.loads((folder/(metadata+'.json')).read_text())
    if metadata=='reference':
        assert meta['upstream']==REV
    else:
        assert meta['actor']==0
    frames=[]
    assert len(meta['views'])==2
    for entry,filename,yaw in zip(meta['views'],['front.png','three-quarter.png'],[0,-.62]):
        assert abs(entry['orbit']-yaw)<.0001
        data=(folder/filename).read_bytes()
        assert data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==(810,1080)
        assert hashlib.sha256(data).hexdigest()==entry['sha256']
        frames.append('data:image/png;base64,'+base64.b64encode(data).decode('ascii'))
    assert frames[0]!=frames[1], 'The two camera angles are identical'
    return frames

if __name__=='__main__':
    cli=ArgumentParser(description=__doc__)
    for name in ('reference','actor','output'):
        cli.add_argument(name,type=Path)
    a=cli.parse_args()
    if a.output.resolve().is_relative_to(Path(__file__).resolve().parents[2]):
        cli.error('Keep the comparison outside the project')
    captures=[pair(a.reference,'reference'),pair(a.actor,'portrait')]
    assert len({f for pair in captures for f in pair})==4
    a.output.write_text(TEMPLATE.replace('@REV@',REV).replace('@FRAMES@',json.dumps(captures)),encoding='utf-8')
