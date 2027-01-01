// A private contact sheet of native WebGPU review frames. No retouching,
// alignment warp, recompression, or colour conversion. Check cameras first.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
const [original,previous,current,destination]=process.argv.slice(2)
const keys=['front','profile','rear']
const cameras=[]
const read=(path,idx)=>{
 const report=JSON.parse(fs.readFileSync(path+'/'+(idx?'shots.json':'reference.json'),'utf8'))
 const frames=idx?report:report.views
 return keys.map((key,j)=>{
  const data=fs.readFileSync(path+'/'+key+'.png')
  const meta=frames[j]
  assert.equal(data.readUInt32BE(16),600)
  assert.equal(data.readUInt32BE(20),800)
  assert.equal(meta.sha256,createHash('sha256').update(data).digest('hex'))
  const projection=['yaw','pitch','zoom','width','height'].map(k=>meta[k])
  if(!idx)cameras.push(projection)
  else assert.deepEqual(projection,cameras[j])
  return 'data:image/png;base64,'+data.toString('base64')
 })
}
const images=[original,previous,current].map(read)
const notices=['NOTICE','LICENSE'].map(file=>fs.readFileSync(fileURLToPath(new URL('../'+file,import.meta.url)),'utf8')).join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;')
const doc=`<!doctype html>
<html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>林序　/　同机位三面审看</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#efeee9;color:#242623;font-family:"PingFang SC","Microsoft YaHei",sans-serif;font-size:14px;line-height:1.6}
main{width:min(94vw,1380px);margin:0 auto;padding:24px 0}header,nav,.bar,.lead{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
header{padding-bottom:17px;border-bottom:1px solid #34342b3d}small,.meta{font:11px/1.55 monospace;letter-spacing:.11em;color:#595b55}
h1{font:500 clamp(25px,2.5vw,44px)/1.25 Georgia,"Songti SC","SimSun",serif;margin:7px 0}h1 span{color:#937f58;font:italic .7em Georgia;margin-left:12px}
button,a{color:inherit;font:inherit;text-underline-offset:4px}button{background:none;cursor:pointer;border:none;padding:7px 15px;border-radius:40px;white-space:nowrap}
button:focus-visible,a:focus-visible{outline:2px solid #9e6739;outline-offset:2px}
nav{padding:4px;border-radius:50px;border:1px solid #24251f22;gap:0;background:#f8f8f6}
button[aria-pressed=true]{background:#252723;color:#fff}#extra{border:1px solid #4e514e33;font-size:13px}
.bar{padding:16px 0 12px}.bar div{display:flex;gap:12px;align-items:center}
#grid{display:grid;gap:12px;grid-template-columns:repeat(var(--n),minmax(0,1fr))}
figure{margin:0}figure button{display:block;cursor:zoom-in;position:relative;padding:0;width:100%;overflow:hidden;border-radius:3px}img{display:block;width:100%;aspect-ratio:3/4;object-fit:contain}
figcaption{padding:6px 1px 10px;display:flex;justify-content:space-between;gap:3px;align-items:baseline;color:#484940}
figcaption b{font:normal 16px/1.45 Georgia,"Songti SC","SimSun",serif;color:#23241e}
#grid.overview{max-width:min(100%,86vh);margin:auto;gap:3px 10px}
#grid.detail{max-width:calc(var(--n) * min(53vh,600px) + 20px);margin:auto}
#notes{font-size:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:4vw;margin-top:18px;padding:18px 0;border-block:1px solid #25262226}
#notes p{margin:0;color:#53544e}#notes b{display:block;margin-bottom:4px;font-weight:600;color:#242623}
footer{margin-top:17px;color:#676961;font-size:12px}footer p{margin:6px 0}dialog{padding:0;border:none;background:transparent;max-width:98vw;max-height:98dvh}
dialog::backdrop{background:#111b}dialog button{padding:0;display:block;cursor:zoom-out}dialog img{max-height:97dvh;max-width:96vw;width:auto}
@media(max-width:700px){main{padding:14px 0}header{padding-bottom:10px}nav{width:100%;justify-content:space-around}nav button{padding:6px 10px}.bar{padding:8px 0;font-size:11px}.meta{font-size:9px}.bar div{gap:6px}#grid.overview,#grid.detail{gap:4px}figcaption{font-size:10px;display:block}figcaption b{display:block;font-size:12px}#notes{display:block;margin:8px 0;padding:10px 0}#notes p{font-size:13px;margin:6px 0}#notes b{display:inline;margin-right:10px}}
</style>
<main>
<header><div><small>人间乐园　 /　CAST　01　·　R18</small><h1>林序　同机位审看<span>WebGPU</span></h1></div>
<nav aria-label="查看角度"><button>三面总览</button><button>正面</button><button>侧面</button><button>背面</button></nav></header>
<div class="bar"><div><span id="spec" class="meta"></span></div><button id="extra">加入旧版 R17</button></div>
<section id="grid" aria-label="实渲静帧"></section>
<section id="notes">
<p><b>正面</b>看上睑遮住多少虹膜，再看瞳孔附近的反光和颊部毛孔。林序眼白与下睑的过渡还偏硬，面颊到脖子的纹理变化偏少。</p>
<p><b>侧面</b>沿鼻尖、上唇、下巴看轮廓。林序的嘴唇已往前调整，颏下到颈前仍收得太急，耳垂末端也偏尖。</p>
<p><b>背面</b>对着后颈看发梢贴合，也可以放大发旋。林序后脑的发束层次仍弱，发际过渡有短绒感。</p>
</section>
<footer><p>点击任一画面放大，左右方向键切换角度。全部采用各自三维程序直接输出的静帧。三组取景共用转角、俯仰、缩放与画幅，各自保留原有布光、背景和造型。</p>
<p>林序改编版　·　Based on <a href="https://github.com/ddalcu/super-real">super-real</a> by David Dalcu　·　<a href="https://github.com/hidoba/claudia.actor/tree/8996021b7f17e76a9d71eca8c226ab709e116cdc">Claudia 原版 8996021</a>　·　R17 采用上轮留存的第三轮审看帧。</p><details><summary>程序许可与原作者署名</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${notices}</pre></details></footer>
</main>
<dialog aria-label="原图尺寸"><button title="点击关闭"><img alt=""></button></dialog>
<script>
const data=${JSON.stringify(images)},camera=${JSON.stringify(cameras)}
const $=q=>document.querySelector(q), buttons=[...document.querySelectorAll('nav button')],grid=$('#grid'),d=$('dialog'),extra=$('#extra')
let mode=0,old=false
const actors=['Claudia','林序 R17','林序 R18']
const pose=['正面','侧面','背面']
function redraw(){
 const who=old?[0,1,2]:[0,2]
 const list=mode?who.map(i=>[i,mode-1]):who.flatMap(i=>[0,1,2].map(j=>[i,j]))
 grid.className=mode?'detail':'overview'
 grid.style.setProperty('--n',mode?who.length:3)
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
 extra.setAttribute('aria-pressed',old)
 extra.textContent=old?'收起旧版 R17':'加入旧版 R17'
 const cam=camera[mode-1]
 $('#spec').textContent='600 × 800　/　1.04×'+(mode?'　/　Yaw '+cam[0].toFixed(2)+'　Pitch '+cam[1].toFixed(2):'　/　实渲静帧')
 grid.replaceChildren()
 for(const [i,j] of list){
  const f=document.createElement('figure')
  f.innerHTML='<button><img></button><figcaption><b>'+actors[i]+'</b>'+pose[j]+'</figcaption>'
  const image=f.querySelector('img')
  image.src=data[i][j];image.alt=actors[i]+' · '+pose[j]
  f.firstChild.onclick=()=>{const p=d.querySelector('img');p.src=image.src;p.alt=image.alt;d.showModal()}
  grid.append(f)
 }
}
buttons.forEach((b,k)=>b.onclick=()=>{mode=k;redraw()})
extra.onclick=()=>{old=!old;redraw()}
d.onclick=()=>d.close()
addEventListener('keydown',e=>{if(d.open||!['ArrowRight','ArrowLeft'].includes(e.key))return;mode=(mode+(e.key==='ArrowRight'?1:3))%4;redraw()})
redraw()
</script></html>`
fs.writeFileSync(destination,doc)
console.log('Matched 9 SHA256 records, all projections identical across subjects.',cameras)
