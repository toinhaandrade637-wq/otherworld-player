"""Browser-level portal regression. Uses intercepted small fixture pages; doesn't
claim that the original scene GPU renders or archives have completed."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SOURCE = (ROOT / "portal.js").read_text(encoding="utf-8")
CATALOG = """window.SCENE_CATALOG=[
{id:'ep02',title:'重力倒置城市',status:'ready',src:'episodes/ep02/index.html'},
{id:'ep07',title:'镜像群岛',status:'ready',src:'episodes/ep07/index.html'},
{id:'props',title:'公共道具',status:'ready',src:'assets/props/index.html'},
{id:'d8',title:'八面骰',status:'ready',src:'assets/d8/index.html'},
{id:'ep03',title:'森林',status:'planned',src:'episodes/ep03/index.html'},
{id:'external',title:'非法路径',status:'ready',src:'https://external.test/forbidden.html'}]"""
HTML = """<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>
<title>测试制作台</title><style>
body{margin:0;display:flex;flex-direction:column;height:100dvh;font:14px sans-serif}
nav{display:flex;flex-wrap:wrap;gap:5px}#portal-stage{display:flex;flex-direction:column;flex:1;min-height:0}
#portal-view{flex:1;min-height:0;position:relative}#portal-empty{padding:1rem}
</style></head><body><nav>
<a data-scene='home' href='#home'>总览</a><a data-scene='ep02' href='#ep02'>EP02</a>
<a data-scene='ep07' href='#ep07'>EP07</a><a data-scene='props' href='#props'>PROPS</a>
<a data-scene='d8' href='#d8'>D8</a><a data-scene='ep03' href='#ep03'>未制作</a>
</nav><section id='portal-stage'><h1 id='portal-title'></h1><div>
<button data-portal-action='reload'>重载</button><button data-portal-action='fullscreen'>全屏</button>
<a data-portal-action='open'>独立打开</a><button data-portal-action='close'>关闭</button></div>
<p id='portal-status'></p><div id='portal-view'><div id='portal-empty'><h2 id='portal-empty-title'></h2><p id='portal-empty-text'></p></div></div></section>
<script>""" + CATALOG + "</script><script>" + SOURCE + "</script></body></html>"

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN") or None, headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        loaded = []
        def route(r):
            u = r.request.url
            if u == "https://portal.test/project/index.html":
                r.fulfill(status=200, content_type="text/html", body=HTML)
            elif u.startswith("https://portal.test/project/"):
                loaded.append(u)
                r.fulfill(status=200, content_type="text/html", body="<html><title>Fixture</title><button id='scene-button'>Original scene control</button><script>window.count=0;document.querySelector('button').onclick=()=>window.count++</script></html>")
            else:
                r.abort()
        page.context.route("**/*", route)
        page.goto("https://portal.test/project/index.html")
        portal = lambda: page.evaluate("OtherworldPortal.getState()")
        def wait_id(i):
            page.wait_for_function("(i)=>OtherworldPortal.getState().id===i", arg=i)
        assert portal()["frameCount"] == 0 and not loaded
        assert page.locator("[data-scene=home]").get_attribute("aria-current") == "page"
        print("PASS home does not load any scenes")
        page.locator("[data-scene=ep02]").click()
        wait_id("ep02")
        page.wait_for_function("OtherworldPortal.getState().phase==='page-open'")
        assert portal()["frameCount"] == 1 and loaded[-1].endswith("ep02/index.html")
        page.frame_locator("iframe[data-portal-frame]").locator("#scene-button").click()
        assert page.frame_locator("iframe[data-portal-frame]").locator("#scene-button").count() == 1
        page.locator("[data-scene=ep07]").click(); wait_id("ep07")
        page.wait_for_function("OtherworldPortal.getState().phase==='page-open'")
        assert portal()["frameCount"] == 1 and loaded[-1].endswith("ep07/index.html")
        print("PASS selected frame interactive; another scene destroys old iframe")
        page.go_back(); wait_id("ep02")
        page.go_forward(); wait_id("ep07")
        assert portal()["frameCount"] == 1
        print("PASS browser history restores selection without retaining frames")
        before = len(loaded)
        page.locator("[data-scene=ep03]").click(); wait_id("ep03")
        assert portal()["frameCount"] == 0 and portal()["phase"] == "unavailable"
        assert len(loaded) == before and page.locator("[data-portal-action=reload]").is_disabled()
        assert "尚未制作" in page.locator("#portal-empty-title").text_content(), repr(page.locator("#portal-empty-title").text_content())
        page.evaluate("OtherworldPortal.navigate('external')")
        wait_id("external"); assert portal()["frameCount"] == 0 and portal()["phase"] == "unavailable"
        print("PASS planned and unsafe external paths never load")
        page.evaluate("location.hash='#does-not-exist'"); wait_id("does-not-exist"); assert portal()["phase"] == "not-found"
        page.locator("[data-scene=d8]").click(); wait_id("d8")
        page.wait_for_function("OtherworldPortal.getState().phase==='page-open'")
        before = len(loaded)
        page.locator("[data-portal-action=reload]").click()
        page.wait_for_function("OtherworldPortal.getState().phase==='page-open'")
        assert len(loaded) == before + 1 and portal()["frameCount"]==1
        assert page.locator("[data-portal-action=open]").get_attribute("href").endswith("assets/d8/index.html")
        with page.expect_popup() as pp:
            page.locator("[data-portal-action=open]").click()
        popup = pp.value; popup.wait_for_load_state(); assert popup.url.endswith("assets/d8/index.html"); popup.close()
        print("PASS reload recreates exactly one iframe; independent page opens correctly")
        page.evaluate("document.getElementById('portal-stage').requestFullscreen=()=>Promise.reject(new Error('fixture fallback'));document.getElementById('portal-stage').webkitRequestFullscreen=null")
        page.locator("[data-portal-action=fullscreen]").click()
        page.wait_for_function("OtherworldPortal.getState().fullscreen")
        assert page.locator("#portal-immersive-exit").is_visible()
        page.keyboard.press("Escape"); assert not portal()["fullscreen"]
        print("PASS fullscreen fallback and Escape restore layout")
        page.set_viewport_size({"width":375,"height":667})
        page.locator("[data-scene=props]").click(); wait_id("props")
        assert portal()["frameCount"]==1
        box = page.locator("iframe[data-portal-frame]").bounding_box(); assert box and box["width"] > 300 and box["height"] > 250
        page.locator("[data-portal-action=close]").click(); wait_id(None)
        assert portal()["frameCount"]==0
        print("PASS mobile viewer remains usable and close destroys scene")
        browser.close()

if __name__ == "__main__":
    run()
