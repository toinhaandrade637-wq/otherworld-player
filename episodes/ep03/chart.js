import {names,ids,stations,paths,length,rx} from './layout.js?v=20'
import {mainLines,solo,actor,teams,state,acts,seasonText,seasonName,clock} from './score.js?v=20'
const sx=x=>x*2.45+370,sz=z=>z*2.45+208
const line=p=>p.map(([x,z])=>sx(x)+','+sz(z)).join(' ')
const fix=['','营地','花谷','水闸','瀑布','河岸','树桥','高地','钟塔']
const titles=['开闸，留下藤口','卸压与搭桥同时进行','风倒巨树，跨过峡谷','沿三季留下的路冲塔']
const desc=[
 '北上到闸旁，西坡虚线是正常绕行备选。铜轮转到底，水冲开花根，东侧才有捷径。周之之按下嫩芽石。',
 '五人去河岸，林序北上关闸。青虚线沿上游石脊返回，退水后林序从浅滩走到东岸。夏祭坛由周之之触碰。',
 '沿藤口下行，从浮桥南侧涉过浅滩。南岸等风倒木，五人先过。林序加固树桥，去高地按下枯叶石。',
 '三盏灯留存，冬季钟响开门。陈默在南端补楔。林序在北端压住绳结，六人穿越高地，最后一人跨过门槛才停表。'
]
const colors=['#c8e398','#99dbe8','#ffc981','#e1ecff']
export function plan(el,info,s){
 const accent=colors[s]
 const water=Array.from({length:102},(_,i)=>[rx(i*2-82),i*2-82])
 const labels=[[0,0],[21,8],[-19,-12],[-18,-14],[21,-7],[22,16],[21,7],[19,-9],[20,5]]
 let seed=82
 const r=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const trees=Array.from({length:128},()=>{
  let x=r()*225-130,z=r()*186-75,radius=4+r()*20
  if(Math.abs(x-rx(z))<13||(x>11&&z<21&&z>-1))return ''
  return '<circle cx="'+sx(x)+'" cy="'+sz(z)+'" r="'+radius+'" stroke="'+accent+'" fill="'+accent+'" fill-opacity=".05" stroke-opacity=".105"/>'
 }).join('')
 const points=stations.map(([x,z],i)=>{
  if(!i)return ''
  const [a,b]=labels[i],lit=[3,5,7].indexOf(i)
  return '<g data-spot="'+i+'" transform="translate('+sx(x)+' '+sz(z)+')" role="button" tabindex="0" aria-label="'+names[i]+'"><circle r="13.5" fill="#172d25" stroke="'+accent+'" stroke-width="1.6"/><text text-anchor="middle" y="4.4" fill="#fff" font-size="12.5" font-family="monospace">'+ids[i]+'</text><text x="'+a+'" y="'+b+'" fill="#f3f1e0" stroke="#11201a" stroke-width="4" paint-order="stroke" text-anchor="'+(a<0?'end':'start')+'" font-size="14">'+(i===6&&s<2?'断峡':fix[i])+'</text>'+(lit>=0?'<circle class="altar" cx="10" cy="-11" r="4.5" stroke="#152921" stroke-width="1"/>':'')+'</g>'
 }).join('')
 const baseRoute='<polyline points="'+line(mainLines[s])+'" stroke="#091311" stroke-width="6"/><polyline points="'+line(mainLines[s])+'" stroke="'+accent+'" stroke-width="3.25"/>'
 const extra=s===0?'<polyline points="'+line(paths.bypass)+'" stroke="#d5bea0" stroke-width="2" stroke-dasharray="4 5"/>':s===1?'<polyline points="'+line(solo.slice(paths.camp.length-1))+'" stroke="#51d5df" stroke-width="3.5" stroke-dasharray="5 4"/>':''
 el.innerHTML='<svg viewBox="0 0 640 510" style="display:block;stroke:none;font-family:inherit" aria-label="等比例路线，北向上"><defs><pattern id="net" width="24.5" height="24.5" patternUnits="userSpaceOnUse"><path d="M0 24.5V0h24.5" stroke="#bed4bf" opacity=".11" stroke-width="1"/></pattern></defs><rect x="10" y="6" width="620" height="496" fill="url(#net)"/>'+trees+
 '<path d="M404 233L426 206 630 206V259L426 259Z" fill="#0a1512" stroke="#63736c"/><path d="M404 233L630 233" stroke="#445654" stroke-width="2"/>'+
 '<polyline points="'+line(water)+'" stroke="#42767a" stroke-width="'+[28,42,24,26][s]+'" opacity=".85" stroke-linejoin="round"/><polyline points="'+line(water)+'" stroke="#a3d7db" stroke-width="1" stroke-dasharray="5 8" opacity=".7"/>'+
 '<g stroke-linejoin="round" stroke-linecap="round">'+baseRoute+extra+'</g>'+points+
 '<g fill="#b6c9b8" font-size="12"><text x="33" y="38">N</text><path fill="#b6c9b8" d="M37 45l-6 20 6-4 6 4Z"/><path d="M36 460v6h49v-6" stroke="#b6c9b8"/><text x="36" y="456">20 m</text></g><g id="dots">'+teams.map((n,i)=>'<circle r="'+(i?4:5.5)+'" stroke="#0b1612" stroke-width="1.4" fill="'+(i?'#fffce4':'#ff8364')+'"><title>'+n+'</title></circle>').join('')+'</g></svg>'
 const l=length(mainLines[s]).toFixed(1)
 info.innerHTML='<div class="meta">0'+(s+1)+'　 /　 '+seasonText[s]+' · '+seasonName[s]+'　　 '+clock(s*360)+' — '+clock(360+s*360)+'</div><h2>'+titles[s]+'</h2><p>'+desc[s]+'</p><div class="meters">'+(s===1?'五人 ':'主线 ')+l+' m'+(s===1?'　 林序 '+length(solo).toFixed(1)+' m':s===3?'　 北锚至判定线 65.2 m':'')+'</div><b id="current"></b><p id="now"></p><p style="font-size:12px">橙点为林序，白点为队友。网格每格 10 米，距离为勘景设计值。点地图编号查看三维机位。</p><button id="goto3">看当前三维机位　↗</button>'
}
export function updatePlan(t,snap){
 const st=snap?.state||state(t),a=acts[st.cue]||acts[0]
 document.querySelectorAll('#dots circle').forEach((v,i)=>{const p=snap?.actors[i]||actor(t,i);v.setAttribute('cx',sx(p.x));v.setAttribute('cy',sz(p.z))})
 document.querySelectorAll('.altar').forEach((v,i)=>v.setAttribute('fill',i<st.lights?'#ffe487':'#425747'))
 if(snap)return
 document.getElementById('current').textContent='03-'+a[2]+'　'+a[3]
 document.getElementById('now').textContent=a[4]
}
