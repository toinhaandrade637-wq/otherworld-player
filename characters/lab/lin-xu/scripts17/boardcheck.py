"""Validate the private sheet without any network requests or new rendering."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, os
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p=b.new_page(offline=True)
    errors=[]
    p.on('pageerror',lambda m:errors.append(str(m)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.goto(Path(sys.argv[1]).resolve().as_uri())
    for w,h in [(390,844),(1440,900)]:
        p.set_viewport_size(dict(width=w,height=h))
        for i in range(4):
            p.locator('nav button').nth(i).click()
            for state in range(2):
                if state:p.locator('#extra').click()
                assert p.locator('figure').count()==(2+state)*(1 if i else 3)
                p.evaluate('Promise.all([...document.querySelectorAll("figure img")].map(el=>el.decode()))')
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll("figure img")].every(e=>e.naturalWidth==600&&e.naturalHeight==800)')
                p.locator('figure button').last.click()
                assert p.locator('dialog').is_visible()
                p.keyboard.press('Escape')
            p.locator('#extra').click()
        print(w,h,'all lenses OK')
    assert not errors,errors
    b.close()
