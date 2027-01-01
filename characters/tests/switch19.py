"""Offline smoke test for the single-file wardrobe. Never records visual media."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

DESKTOP = dict(width=950, height=706)
MOBILE = dict(width=390, height=844)
ENTRY = Path(__file__).resolve().parents[2] / 'Cast.html'
FLAGS = ['--js-flags=--expose-gc','--disable-gpu-watchdog','--enable-unsafe-webgpu','--enable-unsafe-swiftshader',
         '--use-angle=swiftshader','--enable-features=Vulkan','--disable-vulkan-surface']

def check(p):
    errors = []
    def report(e):
        errors.append(str(e)[:160])
        if len(errors) < 4:
            print('Error', errors[-1])
    p.on('pageerror', report)
    p.on('console', lambda m: report(m.text) if m.type == 'error' else None)
    p.on('request', lambda r: report(r.url) if r.url.startswith(('http:', 'https:')) else None)
    p.set_default_timeout(120000)
    p.goto(ENTRY.as_uri())
    p.wait_for_function('platePhoto.dataset.tag==="p00face" && platePhoto.naturalWidth>0')
    assert p.locator('#platePhoto').is_visible()
    assert not p.locator('canvas,iframe').count()
    print('Default photo OK')
    p.evaluate("globalThis.gc?.()")
    p.locator('#model').click()
    p.wait_for_function('window.__WORLD__.ready',polling=60)
    assert p.evaluate("!!document.querySelector('iframe')?.contentWindow.lin"), 'No WebGPU Lin Xu'
    print('WebGPU OK')
    # The SwiftShader queue can block the animation frames used by locator.click.
    # Use the native handlers and read the actual camera input in the subframe.
    p.evaluate("document.querySelectorAll('#cameras button')[4].click()")
    p.wait_for_function("""()=>{
      const lin=document.querySelector('iframe').contentWindow.lin
      return Math.abs(lin.goal.yaw+1.53)<.01 && Math.abs(lin.input[2]+1.53)<.01
    }""",polling=80)
    print('Profile yaw OK')
    p.evaluate("document.querySelector('#changeRig').click()")
    p.evaluate("globalThis.gc?.()")
    p.wait_for_function('window.__WORLD__.ready && window.__WORLD__.actor.id===0')
    assert not p.locator('iframe').count()
    print('Motion OK')
    for i in range(8):
        p.evaluate("globalThis.gc?.()")
        p.locator('#f-index button').nth(i).click()
        p.wait_for_function('id=>window.__WORLD__.ready && window.__WORLD__.actor.id===id',arg=i)
        print('Actor',i,p.locator('#f-name').inner_text())
    p.locator('#compare').click()
    p.wait_for_function("reference.dataset.tag?.startsWith('p07') && !reference.hidden && reference.naturalWidth>0")
    for size in (DESKTOP,MOBILE):
        p.set_viewport_size(size)
        p.wait_for_function('innerWidth==='+str(size['width']))
        bounds=p.evaluate("""()=>['stage','reference','cameras'].map(id=>{
          const r=document.getElementById(id).getBoundingClientRect()
          return [r.left,r.top,r.right,r.bottom]
        })""")
        a,b,c=bounds
        print('Comparison',size['width'],[[round(x) for x in r] for r in bounds])
        assert all(l>=-1 and t>=-1 and r<=size['width']+1 and d<=size['height']+1
                   and r-l>90 and d-t>32 for l,t,r,d in bounds)
        assert (b[3]<=a[1]+1 if size==MOBILE else b[2]<=a[0]+1)
        assert c[1]>=a[3]-1
    p.locator('#compare').click()
    assert p.locator('#match').is_hidden()
    assert not errors,errors[:3]
    print('PASS offline, no errors')

if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=FLAGS)
        try:
            check(browser.new_page(viewport=DESKTOP, device_scale_factor=.35,
                                   offline=True, reduced_motion='reduce'))
        finally:
            browser.close()
