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
        if "/r19/hands/" in path or OLD.search(path) or OTHER.search(path) or re.search(r"(?:^|&)(?:actor|person)=[1-7](?:&|$)", parts.query):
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
        plate("p00face.webp")
        expect(page.locator("#modes button").first).to_have_attribute("aria-pressed", "true")
        assert not page.locator("#interactive iframe").count()
        assert not page.locator("[data-tab=act]").is_visible()
        assert page.locator("#editGroup button").all_text_contents() == ["脸型", "眉眼", "口鼻"]
        assert page.locator("#views button").all_text_contents() == ["面部", "半身", "全身", "侧向", "背面"]
        if width == 1600:
            # Match the R7 recording's original 1600 × 900 viewport.
            for selector, x, y in [("#modes", 704, 45), ("#editGroup", 1336, 117),
                                   (".lenses", 704, 771), ("#lin", 353, 847),
                                   ('button[data-tab="face"]', 118, 408)]:
                box = page.locator(selector).bounding_box()
                assert abs(box["x"] + box["width"]/2 - x) < 6, selector
                assert abs(box["y"] + box["height"]/2 - y) < 6, selector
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
        face = page.locator('[data-k="faceWidth"]')
        face.fill("49")
        face.dispatch_event("change")
        edited = page.locator("#retouched")
        expect(edited).to_be_visible()
        assert edited.evaluate("""c => {
            const ctx=c.getContext('2d'), plate=document.getElementById('plate')
            const ref=document.createElement('canvas')
            ref.width=c.width; ref.height=c.height
            ref.getContext('2d').drawImage(plate,0,0)
            const a=ctx.getImageData(0,0,c.width,c.height).data
            const b=ref.getContext('2d').getImageData(0,0,c.width,c.height).data
            return a.filter((v,i)=>Math.abs(v-b[i])>4).length>500
        }""")
        page.locator("#original").focus()
        page.keyboard.down("Space")
        expect(edited).to_be_hidden()
        page.keyboard.up("Space")
        expect(edited).to_be_visible()
        with page.expect_download() as event:
            page.locator("#savePhoto").click()
        assert event.value.suggested_filename.endswith(".png")
        page.locator("#undo").click()
        expect(face).to_have_value("0")
        page.locator("#redo").click()
        expect(face).to_have_value("49")
        page.locator("#revert").click()
        expect(face).to_have_value("0")
        page.locator("#editGroup button").nth(1).click()
        expect(page.locator("#sliders input")).to_have_count(5)
        page.locator("#editGroup button").nth(2).click()
        expect(page.locator("#sliders input")).to_have_count(6)
        page.locator("#editGroup button").first.click()
        pick("view", "half")
        plate("p00half.webp")
        page.locator('[data-tab="body"]').click()
        plate("p00full.webp")
        expect(page.locator("#sliders input")).to_have_count(7)
        page.locator('[data-tab="looks"]').click()
        for i in (1, 2):
            page.locator("#f-titles button").nth(i).click()
            plate(f"p{i}0full.webp")
        page.locator("#showPair").click()
        expect(page.locator("#comparison")).to_be_visible()
        for lens in ("face", "half", "full", "side", "back"):
            page.locator(f'[data-lens="{lens}"]').click()
            page.wait_for_function("""lens => {
                const list=[...document.querySelectorAll('.rack img')]
                return list.length===3 && list.every((e,i)=>e.complete&&e.naturalWidth&&
                    e.currentSrc.endsWith('p'+i+'0'+lens+'.webp'))
            }""", arg=lens)
        page.locator(".rack button").first.click()
        expect(page.locator("#comparison")).to_be_hidden()
        plate("p00back.webp")
        page.locator("#pin").click()
        expect(page.locator("#restore")).to_be_visible()
        page.wait_for_function("document.getElementById('scale').textContent==='340%'")
        page.locator("#restore").click()
        page.locator('[data-tab="face"]').click()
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
        pick("angle", "oblique")
        plate("r19/renders/eye.png")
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
        for image_button in triple.locator("button").all():
            bounds = image_button.bounding_box()
            assert bounds["x"] >= -1 and bounds["x"]+bounds["width"] <= width+1, "triptych clipped"
        triple.locator("button").last.click()
        plate("r19/renders/full_back.png")
        for a in ("front", "oblique", "side", "reverse"):
            pick("angle", a)
            plate("full" + ("" if a == "front" else "_" + a) + ".png")
        page.locator("#reset").click()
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
        assert not page.locator('[data-mode=hands], [data-tool=hands]').count()
        frame = page.locator("#frame")
        assert abs(frame.bounding_box()["width"] - width) < 1.1, "narrow stage"
        page.locator("#larger").click()
        expect(page.locator("#scale")).to_have_text("125%")
        page.locator("#larger").click()
        expect(page.locator("#scale")).to_have_text("156%")
        assert page.locator("#plate").bounding_box()["width"] > width
        page.locator("#move").click()
        box = frame.bounding_box()
        start_y = box["y"] + box["height"]*.47
        left = page.locator("#plate").bounding_box()["x"]
        page.mouse.move(width/2, start_y)
        page.mouse.down()
        page.mouse.move(width/2+54, start_y+15, steps=5)
        page.mouse.up()
        assert page.locator("#plate").bounding_box()["x"] > left+40
        page.locator("#scale").click()
        expect(page.locator("#scale")).to_have_text("100%")
        page.locator("#compare").focus()
        page.keyboard.down("Space")
        expect(page.locator("#reference")).to_be_visible()
        page.keyboard.up("Space")
        expect(page.locator("#reference")).to_be_hidden()
        pick("view", "half")
        plate("r19/renders/half.png")
        # At the normal half-length lens the fingertips reach the lower
        # edge, including the centre in profile. Keep tools out of that area.
        stage = frame.bounding_box()
        tools = page.locator("#angles").bounding_box()
        assert (tools["y"] >= stage["y"] + stage["height"] - 1
                or tools["x"] > stage["width"]/2 + .25*stage["height"]), "hands obscured"
        page.locator("#larger").click()
        page.locator("#compare").focus()
        page.keyboard.down("Space")
        ref = page.locator("#reference")
        expect(ref).to_be_visible()
        assert ref.get_attribute("src").endswith("p00full.webp")
        assert abs(ref.bounding_box()["height"]/stage["height"] - 1.708*1.25) < .002
        page.keyboard.up("Space")
        page.locator("#scale").click()
        for a in ("oblique", "side", "reverse", "back"):
            pick("angle",a)
            plate("half_"+a+".png")
        page.locator("#reset").click()
        plate("r19/renders/half.png")
        # Both public 3D links must open the matching full-width preset
        # without passing through the photo tab or a separate hands tool.
        for shot in ("half", "full"):
            query = f"mode=3d&cast=0&view={shot}&v=19.3.r7"
            page.goto(urlsplit(url)._replace(query=query).geturl(), wait_until="domcontentloaded")
            plate(f"r19/renders/{shot}.png")
            expect(page.locator('#modes button[data-mode="model"]')).to_have_attribute("aria-pressed", "true")
            expect(page.locator(f'#views [data-view="{shot}"]')).to_have_attribute("aria-pressed", "true")
            assert page.evaluate("""() => {
                const img = document.querySelector('#plate')
                return new URL(img.currentSrc).searchParams.get('v') === '19.3'
                    && img.naturalWidth === 891 && img.naturalHeight === 1188
                    && !document.querySelector('#interactive iframe, [data-view="hands"]')
            }"""), "wrong R19 body preset"
        if mobile:
            page.locator('#views [data-view="half"]').tap()
            plate("r19/renders/half.png")
            page.locator("#pure").tap()
            expect(page.locator("#restore")).to_be_visible()
            # R19.3 half front and back have their outermost cuff tips
            # 122..770 pixels from the left on the 891 by 1188 plate.
            crop = page.locator('#plate').bounding_box()
            assert crop['x'] + crop['width']*122/891 > 1
            assert crop['x'] + crop['width']*771/891 < width-1
            assert abs(crop['y'] + crop['height']-height) < 1
            page.locator("#restore").tap()
            expect(page.locator("#scale")).to_have_text("100%")
        page.goto(urlsplit(url)._replace(query="mode=hands&cast=0&v=19.2").geturl(),wait_until="domcontentloaded")
        plate("r19/renders/half.png")
        assert "mode=3d" in page.url
        page.goto(urlsplit(url)._replace(query="cast=6&v=19.2").geturl(),wait_until="domcontentloaded")
        expect(page.locator("#empty")).to_be_visible()
        page.locator("#returnLin").click()
        plate("p00face.webp")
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
            for size in ((1600, 900), (390, 844)):
                check(browser, args.url, *size)
        finally:
            browser.close()
