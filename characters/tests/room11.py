"""Browser checks of the actual character entry. No frame dumps."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import threading
from playwright.sync_api import sync_playwright

class Silent(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

root = Path(__file__).resolve().parents[2]
server = ThreadingHTTPServer(('127.0.0.1', 0),partial(Silent, directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
host = os.getenv('STUDIO_URL', f'http://127.0.0.1:{server.server_port}')
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    errors=[]
    def page(w,h):
        p=br.new_page(viewport={'width':w,'height':h})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda msg:errors.append(msg.text[:200]) if msg.type=='error' else None)
        p.goto(host+'/characters/')
        p.wait_for_function("platePhoto.dataset.tag==='p00face'&&costume.dataset.tag==='p00full'")
        assert p.locator('canvas').count()==0
        return p
    for w,h in [(1440,900),(1024,760),(390,844),(360,740),(740,360)]:
        p=page(w,h)
        assert p.evaluate('document.body.scrollWidth<=innerWidth && document.documentElement.scrollWidth<=innerWidth')
        assert p.evaluate("""()=>['platePhoto','costume','angles','model','switchLook'].every(k=>{
           const el=document.getElementById(k),b=el.getBoundingClientRect()
           return b.width>0&&b.height>0&&b.x>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1
        })""")
        p.locator('.face').click()
        p.locator('#zoom').click()
        assert p.locator('dialog.large').count()
        p.keyboard.press('Escape')
        if w==1440:
            count=p.evaluate("""async()=>{
              const wait=tag=>new Promise((ok,fail)=>{
                const test=()=>[costume,platePhoto].some(o=>o.dataset.tag===tag)
                let tries=0
                const tick=()=>{if(test())ok();else if(tries++>150)fail(Error(tag));else setTimeout(tick,50)}
                tick()
              })
              let count=0
              const actors=document.querySelectorAll('#f-index button')
              for(let i=0;i<8;i++){
                actors[i].click()
                for(let j=0;j<(i<6?3:1);j++){
                  switchLook.value=j;switchLook.dispatchEvent(new Event('change'))
                  const key='p'+j+i
                  await wait(key+'face');count++
                  for(const [n,a] of ['full','half','side','back'].entries()){
                    if(i===1&&j===0&&n===3)continue
                    angles.children[n].click()
                    await wait(key+a)
                    if(!costume.naturalWidth||!platePhoto.naturalWidth)throw Error(key)
                    count++
                  }
                }
              }
              return count
            }""")
            assert count==99
            print('99 plates',flush=True)
        p.close()
    p=page(1056,750)
    p.locator('#f-index button').nth(6).click()
    p.locator('#model').click()
    p.wait_for_function('window.__WORLD__.ready')
    assert p.evaluate('window.__WORLD__.actor.id')==6
    p.keyboard.press('h')
    assert not p.evaluate('window.__WORLD__.actor.root.visible')
    p.locator('#pure').click()
    assert p.evaluate('window.__WORLD__.actor.root.visible')
    for i in [0,1,2,3,4,5,6,7]:
        p.locator('#f-index button').nth(i).click()
        p.wait_for_function('id=>window.__WORLD__.ready && window.__WORLD__.actor.id===id',arg=i)
        assert p.evaluate("""()=>{const gl=document.querySelector('canvas').getContext('webgl2')
           return !gl.isContextLost() && gl.getError()===0}""")
    for i in [1,2,3,4,0]:
        p.locator('#cameras button').nth(i).click()
    for i in [1,2,0]:
        p.select_option('#surface',index=i)
        p.select_option('#light',str(i))
        p.select_option('#quality',str(i))
    p.select_option('#action','walk')
    p.locator('#play').click()
    p.locator('#spin').click()
    p.locator('#spin').click()
    p.locator('#photos').click()
    p.wait_for_function("platePhoto.dataset.tag==='p07face'")
    assert p.evaluate('!window.__WORLD__.actor')
    p.set_viewport_size({'width':390,'height':844})
    p.locator('#model').click()
    p.wait_for_function("window.__WORLD__.ready")
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth && document.getElementById('save').getBoundingClientRect().right<=innerWidth")
    assert not errors,errors
    print('WebGL and navigation passed')
    br.close()
server.shutdown()
