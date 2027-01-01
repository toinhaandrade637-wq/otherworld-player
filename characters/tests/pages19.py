"""Check an existing R19 Pages entry, e.g. pages19.py 'https://host/site/characters/?v=19'."""
import argparse
import os
import re
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright


OTHER = re.compile(r"周之之|程希|陈默|阿野|纪衡|徐主任|林序哥哥|zhou[-_]?zhizhi|cheng[-_]?xi|"
                   r"chen[-_]?mo|a[-_]ye|ji[-_]?heng|director[-_]?xu|lin[-_]?elder", re.I)
OLD = re.compile(r"/(?:r11|r8)(?:/|$)|/(?:photos-[\da-f]+\.js|actors\.js|archive\.html)$|"
                 r"/(?:p\d[1-7](?!\d)|(?:profile|dermis|actor|person)[-_][1-7]\b)", re.I)


def check(browser, url, width, height):
    mobile = width < 600
    context = browser.new_context(viewport=dict(width=width, height=height),
                                  is_mobile=mobile, has_touch=mobile, service_workers="block")
    context.add_init_script("delete Navigator.prototype.gpu")
    page = context.new_page()
    page.set_default_timeout(15000)
    errors = []

    def request(req):
        parts = urlsplit(req.url)
        path = unquote(parts.path)
        if OLD.search(path) or OTHER.search(path) or re.search(r"(?:^|&)(?:actor|person)=[1-7](?:&|$)", parts.query):
            errors.append(f"Unexpected request {path}")

    context.on("request", request)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)

    def layout():
        assert page.evaluate("""() => [document.body,document.documentElement]
            .every(e => e.scrollWidth <= innerWidth + 1)"""), (width, "horizontal overflow")
        assert not errors, errors

    def plate(suffix):
        image = page.locator("#stage img#plate")
        expect(image).to_be_visible()
        page.wait_for_function("""suffix => {
            const img = document.querySelector('#stage img#plate')
            return img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0
                && new URL(img.currentSrc).pathname.endsWith('/'+suffix)
        }""", arg=suffix)
        layout()

    def pick(kind, value):
        button = page.locator(f'#{kind}s button[data-{kind}="{value}"]')
        button.tap() if mobile else button.click()

    try:
        page.goto(url, wait_until="domcontentloaded", timeout=45000)
        assert page.evaluate("navigator.gpu === undefined")
        plate("r19/renders/front.png")
        cast = page.locator("#cast button")
        expect(cast).to_have_count(8)
        expect(cast.first).to_be_enabled()
        expect(cast.first).to_have_accessible_name(re.compile("林序"))
        assert not OTHER.search(page.locator("body").inner_text())
        for i in range(1, 8):
            slot = cast.nth(i)
            expect(slot).to_be_disabled()
            assert not slot.locator("img, picture, video, canvas").count()
            assert not OTHER.search(slot.evaluate("e=>[e.textContent,e.title,e.ariaLabel].join(' ')"))
            expect(slot).to_have_text("")
        cast.first.click()
        pick("mode", "photo")
        plate("p00face.webp")
        pick("mode", "model")
        pick("view", "face")
        pick("angle", "front")
        plate("r19/renders/front.png")
        for angle in ("oblique", "side", "reverse", "back"):
            pick("angle", angle)
            plate(f"r19/renders/{angle}.png")
        pick("angle", "front")
        for view in ("full", "half", "eyes"):
            pick("view", view)
            plate("frontal_eyes.png" if view == "eyes" else f"{view}.png")
        pick("view", "three")
        triple = page.locator("#triptych")
        expect(triple).to_be_visible()
        expect(triple.locator("img")).to_have_count(3)
        page.wait_for_function("""() => {
            const images = [...document.querySelectorAll('#triptych img')]
            return images.every(i=>i.complete && i.naturalWidth && i.getClientRects().length)
                && new Set(images.map(i=>new URL(i.currentSrc).pathname)).size===3
        }""")
        layout()
        pick("view", "face")
        expect(triple).to_be_hidden()
        plate("r19/renders/front.png")
        page.locator("#pure").click()
        expect(page.locator("#restore")).to_be_visible()
        expect(page.locator("#pure")).to_be_hidden()
        layout()
        page.locator("#restore").click()
        expect(page.locator("#pure")).to_be_visible()
        expect(page.locator("#restore")).to_be_hidden()
        pick("mode", "hands")
        plate("curl_left.png")
        pick("angle", "right")
        plate("curl_right.png")
        pick("mode", "model")
        plate("r19/renders/front.png")
        print(f"{width}x{height} R19 static entry passed", flush=True)
    finally:
        context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Full HTTP(S) URL of the characters page, optional ?v=…")
    args = parser.parse_args()
    parsed = urlsplit(args.url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        parser.error("Pass an absolute HTTP(S) URL.")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
                                     args=["--disable-dev-shm-usage"])
        try:
            for size in ((1440, 900), (390, 844)):
                check(browser, args.url, *size)
        finally:
            browser.close()
