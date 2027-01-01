// Use the same standalone Lin Xu program in the eight-person wardrobe.
// One live subject at a time. The scene rig remains available for animation.
export function portrait($, step, fail){
 const host=$('stage'), node=document.createElement('iframe')
 node.title='林序 · WebGPU 三维试装'
 node.className='portraitFrame'
 let crop=2,bearing=0,active=false,win,loadToken=0,cancel
 const zooms=[.194,.398,1.04],angles=[0,-1.53,1.57,3.03]
 function indicate(){
   for(const [i,b] of [...$('cameras').children].entries()) b.setAttribute('aria-pressed',i<3?i===crop:i-3===bearing)
   host.dispatchEvent(new CustomEvent('framingchange',{detail:{index:bearing===3?4:bearing?3:crop,view:crop,bearing}}))
 }
 function frame(i){
  if(!active||!win?.lin)return
  if(i<3)crop=i;else bearing=i-3
  const y=i<3?win.lin.goal.yaw:angles[bearing]
  win.lin.select(y,bearing===1||bearing===2?-.16:bearing===3?-.09:-.11,zooms[crop])
  indicate()
 }
 function stop(){
  active=false;loadToken++
  cancel?.();cancel=null;win=null;node.onload=null;node.remove()
  document.body.classList.remove('portrait')
  $('blink').setAttribute('aria-pressed','false')
 }
 function setPure(hide){if(win){win.stageHidden=hide;node.style.visibility=hide?'hidden':'visible';if(!hide)win.lin?.wake()}}
 async function load(index,c,b,hide){
  if(active)stop()
  const token=++loadToken
  active=true;document.body.classList.add('portrait')
  crop=index<3?index:c
  bearing=b??(index===3?1:index===4?3:0)
  const data=$('linXuSource')
  let markup
  if(data)markup=data.textContent.replaceAll('<!--LINEND-->','</scr'+'ipt>')
  else{
   const r=await fetch('lab/lin-xu/LinXu.html')
   if(!r.ok)throw Error('LinXu.html missing')
   markup=await r.text()
  }
  if(token!==loadToken)return
  const embed='<style>header,aside,nav,footer,#aids{display:none!important}body.model #stage,canvas{inset:0!important;width:100%!important;height:100%!important;max-height:none!important;transform:none!important}</style>'
  markup=markup.replace('</head>',embed+'</head>').replace('mode(!!window.manualReview','mode(true||!!window.manualReview')
  await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('WebGPU 启动超时')),100000)
   cancel=()=>{clearTimeout(timeout);resolve()}
   node.onload=()=>{
    if(token!==loadToken){clearTimeout(timeout);resolve();return}
    const child=node.contentWindow
    if(!child.document.getElementById('mesh'))return
    function ready(){
     clearTimeout(timeout)
     if(token!==loadToken)return resolve()
     if(!child.lin)return reject(Error('WebGPU 不可用'))
     win=child
     win.addEventListener('lin-error',()=>{if(active)fail()},{once:true})
     const canvas=child.document.querySelector('canvas')
     let last=-1000
     canvas.addEventListener('wheel',e=>{
       if(e.shiftKey||e.ctrlKey||e.metaKey||!e.deltaY)return
       e.preventDefault();e.stopImmediatePropagation()
       const now=performance.now()
       if(now-last>240){step(-Math.sign(e.deltaY));last=now}
     },{passive:false,capture:true})
     child.addEventListener('keydown',e=>{
      if(/^(Escape|Arrow(Left|Right|Up|Down)|[1-5hfFcCH])$/.test(e.key)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
       e.preventDefault();e.stopImmediatePropagation();document.body.dispatchEvent(new KeyboardEvent('keydown',{key:e.key,bubbles:true}))
      }
     },true)
     canvas.addEventListener('dblclick',e=>{e.stopImmediatePropagation();bearing=0;win.lin.select(0,-.11,1.04);frame(2)},true)
     child.addEventListener('lin-frame',()=>{
      if(!active||win!==child)return
      const {zoom,yaw}=win.lin.view
      const next=zoom<.28?0:zoom<.7?1:2
      const direction=angles.map(y=>Math.cos(yaw-y))
      const side=direction.indexOf(Math.max(...direction))
      if(next!==crop||side!==bearing){crop=next;bearing=side;indicate()}
     })
     win.lin.select(angles[bearing],-.11,zooms[crop]);frame(3+bearing);setPure(hide);resolve()
    }
    if(child.lin||!child.document.querySelector('[role=alert]').hidden)ready()
    else{
     child.addEventListener('lin-ready',ready,{once:true})
     child.addEventListener('lin-error',()=>{clearTimeout(timeout);reject(Error('WebGPU 不可用'))},{once:true})
    }
   }
   node.srcdoc=markup;host.appendChild(node)
  })
 }
 $('blink').onclick=()=>{if(!win?.lin)return;const on=$('blink').getAttribute('aria-pressed')!=='true';win.lin.play(on);$('blink').setAttribute('aria-pressed',on)}
 $('macro').onclick=()=>{if(!win?.lin)return;win.lin.select(.56,-.16,2.24);win.lin.goal.panY=.065}
 for(const [i,b] of [...$('cameras').children].entries()) b.addEventListener('click',e=>{if(active){e.stopImmediatePropagation();frame(i)}},true)
 return {load,frame,setPure,stop,side:()=>frame(4),get view(){return crop},get actor(){return win?.lin}}
}
