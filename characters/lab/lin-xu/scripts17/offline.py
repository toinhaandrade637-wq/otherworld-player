from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu-watchdog','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--disable-vulkan-surface'])
 page=b.new_page(viewport=dict(width=900,height=740),device_scale_factor=.35,offline=True)
 page.set_default_timeout(130000)
 fail=[]
 page.on('console',lambda m:print(m.type,m.text[:180]))
 page.on('pageerror',lambda e:(fail.append(str(e)),print(e)))
 page.on('request',lambda r:fail.append(r.url[:150]) if r.url.startswith('http') else None)
 page.goto(Path('LinXu.html').resolve().as_uri())
 page.wait_for_function('document.querySelector("img").naturalWidth')
 assert page.evaluate('!window.lin && document.querySelector("#still").getAttribute("aria-pressed")==="true"')
 for vp in [[390,844],[1440,900],[900,740]]:
  page.set_viewport_size(dict(width=vp[0],height=vp[1]))
  for ph in ['side','back','full','half','face']:
   page.locator('[data-ph='+ph+']').click()
   page.evaluate('document.querySelector("#photo").decode()')
  assert page.evaluate('[...document.querySelectorAll("nav:not(.meshOnly),header,footer")].every(el=>el.getBoundingClientRect().left>=0&&el.getBoundingClientRect().right<=innerWidth)')
  print('plate',vp,'ok',flush=True)
 page.mouse.move(390,290);page.mouse.wheel(0,164)
 page.wait_for_function('document.querySelector("[data-ph=half]").getAttribute("aria-pressed")==="true"')
 page.locator('#mesh').click()
 page.wait_for_function('window.lin||!document.querySelector("[role=alert]").hidden')
 assert page.evaluate('!!window.lin'),page.locator('p[role=alert]').text_content()
 print('WebGPU ready',page.evaluate('Array.from(lin.input.slice(0,5))'),flush=True)
 page.locator('[data-yaw="3.03"]').click()
 page.wait_for_function('Math.abs(lin.input[2])>3')
 print('back',page.evaluate('Array.from(lin.input.slice(0,5))'),flush=True)
 page.locator('#detail').click()
 page.wait_for_function('lin.input[4]>2')
 print('eyes',page.evaluate('Array.from(lin.input.slice(0,5))'),flush=True)
 page.locator('#home').click()
 page.wait_for_function('lin.input[4]<1.2')
 page.locator('#life').click()
 page.wait_for_function('lin.input[9]===0 && !lin.movement.sample')
 page.locator('#life').click()
 page.wait_for_function('lin.input[9]===1 && !lin.movement.sample')
 page.locator('#still').click()
 assert page.locator('#photo').is_visible()
 assert not fail,fail
 print('Offline transitions OK. No external requests or script errors.',flush=True)
 b.close()
