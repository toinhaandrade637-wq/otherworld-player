#!/usr/bin/env python3
"""EP00 桌面取景和三域同框的本地回归测试，无需启动站点。

安装依赖：python -m pip install playwright && python -m playwright install chromium
仓库根目录运行：python episodes/ep00/lens/smoke.py
也可用 CHROMIUM_BIN 指定现有 Chromium，用 --root 指定其他检出目录。
"""
import argparse
import hashlib
import math
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


PROP = dict(bytes=19613764, nodes=173, materials=8,
            sha="638318a17e89fc4508650bc0ce579d848cf9812b651a6c8aa8065c05363b7f2c")
SHOTS = [18, 14, 24, 28, 50, 50, 100, 75, 85, 135] + [85] * 7 + [35, 35, 65]
ASPECTS = [16 / 9, 2.39, 1.5, 1, 9 / 16]


class Static(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def log_message(self, *args):
        pass


def check(ok, message):
    if not ok:
        raise AssertionError(message)


def inspect(page):
    return page.evaluate("window.__WORLD__.inspect()")


def ready(page):
    page.wait_for_function("window.__WORLD__?.inspect?.().ready")
    data = inspect(page)
    check(all(data["prop"].get(k) == v for k, v in PROP.items()), data["prop"])
    check(page.locator("#save").is_enabled(), "截帧不可用")
    return data


def image_sample(page):
    # 读回实际 GPU 画面，防止界面切换成功但画布黑屏或一直停留在同一帧。
    buf = page.evaluate("""() => {
        const c = document.createElement('canvas');
        c.width = 48; c.height = 27;
        const ctx = c.getContext('2d');
        ctx.drawImage(document.querySelector('#view'), 0, 0, 48, 27);
        return Array.from(ctx.getImageData(0, 0, 48, 27).data.filter((_, i) => i % 4 === 1));
    }""")
    check(max(buf) - min(buf) > 10, "画布无有效内容")
    return bytes(buf)


def next_frame(page, frame):
    page.wait_for_function("n => __WORLD__.inspect().frame > n", arg=frame)
    return inspect(page)


def optics(data, mm, aspect):
    fov = math.degrees(2 * math.atan(18 / (aspect * mm)))
    check(data["state"]["mm"] == mm and math.isclose(data["fov"], fov), data)
    check(data["state"]["aspect"] == aspect, data)
    check(abs(data["width"] - aspect * data["height"]) <= max(1, aspect), data)


def lens(page):
    data = ready(page)
    check(data["state"]["mode"] == 7, data)
    check(page.locator("#shotSelect option").count() >= len(SHOTS), "预设数量不符")
    check(not data["state"]["white"] and not data["finish"]["plaster"],"首次取景应为原材质")
    initial = image_sample(page)
    original = data
    for white in (True,False):
        page.click("#white")
        data = next_frame(page, data["frame"])
        check(data["position"]==original["position"] and data["q"]==original["q"],"切换材质改变机位")
        finish=data["finish"]
        check(finish["white"]==white and finish["die"]==(173 if white else 0),finish)
        check(finish["plaster"]==(finish["meshes"] if white else 0),finish)
        check((image_sample(page)==initial) != white,"材质切换或复原失败")
    print("PASS  默认彩色、白模覆盖 A24 全部网格、同机位复原",flush=True)
    frames = set()
    for i, mm in enumerate(SHOTS):
        if i:
            page.locator("#shotSelect").select_option(str(i))
            data = next_frame(page, data["frame"])
        check(data["state"]["shot"] == i, data)
        optics(data, mm, 16 / 9)
        if i == 18:
            x, y, z, w = data["q"]
            check(abs(x + math.sqrt(.5)) < 1e-6 and abs(w - math.sqrt(.5)) < 1e-6
                  and abs(y) + abs(z) < 1e-6, "正俯视未垂直向下")
        frames.add(image_sample(page))
    check(len(frames) == len(SHOTS), "存在相同画面")
    print("PASS  A24 八卦骰、二十机位实绘与视角", flush=True)

    page.locator("#settings").click()
    for aspect in ASPECTS[1:] + ASPECTS[:1]:
        page.locator("#aspect").select_option(str(aspect))
        data = next_frame(page, data["frame"])
        optics(data, SHOTS[-1], aspect)
    page.locator("#close").click()
    for mm in (12, 14, 18, 24, 28, 35, 50, 65, 85, 100, 135):
        page.evaluate("mm => __WORLD__.setFocalLength(mm)", mm)
        optics(inspect(page), mm, 16 / 9)
    page.locator("#shotSelect").select_option("0")
    for mode in (6, 0, 6, 0):
        frame = inspect(page)["frame"]
        if mode == 6 and inspect(page)["state"]["mode"] == 7:
            page.locator("#actor").select_option("6")
        else:
            page.keyboard.press("h")
        data = next_frame(page, frame)
        check(data["state"]["mode"] == mode, data)
        check(page.evaluate("__WORLD__.getPureScene()") == (mode == 0), data)
    print("PASS  五画幅、12–135 mm、六席与纯场景", flush=True)


def showcase(page):
    page.click("#white")
    page.locator("#back").click()
    page.wait_for_url("**/showcase.html?*")
    page.wait_for_function("window.__WORLD__?.getRenderedFrame?.()?.prop")
    check(page.evaluate("__WORLD__.getRenderedFrame().pure"), "未继承纯场景")
    check(page.evaluate("__WORLD__.getRenderedFrame().white"), "三域白模未继承")
    image_sample(page)
    page.click("#clay")
    page.wait_for_function("!__WORLD__.getRenderedFrame().white")
    page.locator("#cast").click()
    page.wait_for_function("!__WORLD__.getRenderedFrame().pure")
    for area, x in (("garden", -24.5), ("court", 0), ("museum", 24.5)):
        page.locator(f'[data-focus="{area}"]').click()
        page.wait_for_function("""x => {
            const f = __WORLD__.getRenderedFrame();
            return f.mode === 'aerial' && Math.abs(f.position[0] - x) < 0.8;
        }""", arg=x)
    page.locator("#focal").select_option("50")
    page.wait_for_function("__WORLD__.getRenderedFrame().mm === 50")
    page.locator("#walk").click()
    page.locator("#focal").select_option("14")
    page.wait_for_function("""() => {
        const f = __WORLD__.getRenderedFrame();
        return f.mode === 'walk' && f.mm === 14;
    }""")
    page.locator("#cast").click()
    page.wait_for_function("__WORLD__.getRenderedFrame().pure")
    here = page.url
    page.locator("#tableCam").click()
    page.wait_for_function("__WORLD__.getView() === 'lens'")
    desk = page.frame(name="ep00-lens")
    check(page.url == here and desk, "桌面取景离开原页面")
    incoming = ready(desk)
    image_sample(desk)
    check(incoming["state"]["mode"] == 0, "桌面未继承纯场景")
    check(not incoming["state"]["white"], "桌面未恢复原材质")
    parked = page.evaluate("__WORLD__.getRenderedFrame()")
    desk.locator("#quality").select_option("low")
    desk.locator("#shotSelect").select_option("8")
    desk.locator("#actor").select_option("6")
    desk.locator("#white").click()
    desk.evaluate("__WORLD__.setFocalLength(108)")
    saved = inspect(desk)
    check(page.evaluate("__WORLD__.getRenderedFrame()") == parked, "桌面打开期间三域仍在绘制")
    desk.locator("#back").click()
    page.wait_for_function("""() => {
        const f = __WORLD__.getRenderedFrame();
        return __WORLD__.getView() === 'showcase' && !f.pure && f.white;
    }""")
    resumed = page.evaluate("__WORLD__.getRenderedFrame()")
    check(resumed["mode"] == "walk" and resumed["mm"] == 14
          and resumed["position"] == parked["position"], "返回三域后步行机位改变")
    page.locator("#clay").click()
    page.locator("#tableCam").click()
    page.wait_for_function("__WORLD__.getView() === 'lens'")
    check(page.frame(name="ep00-lens") == desk and page.locator("#lensFrame").count() == 1,
          "桌面复入未复用原窗口")
    data = ready(desk)
    image_sample(desk)
    check(data["state"]["mm"] == 108 and data["state"]["shot"] == 8
          and data["state"]["mode"] == 6 and not data["state"]["white"]
          and data["position"] == saved["position"] and data["q"] == saved["q"],
          "桌面复入丢失机位、焦段或人物状态")
    page.keyboard.press("Escape")
    page.wait_for_function("__WORLD__.getView() === 'showcase'")
    page.locator("#walk").click()
    page.wait_for_function("__WORLD__.getRenderedFrame().mm === 50")
    check(page.url == here, "返回三域时发生页面跳转")
    print("PASS  三域切换、同页复入、步行与俯视焦距保留、纯场景和白模双向同步", flush=True)


def run(base):
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"),
                                    args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        page = browser.new_page(viewport={"width": 640, "height": 360}, reduced_motion="reduce")
        page.set_default_timeout(90000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        try:
            page.goto(base + "/episodes/ep00/lens.html?quality=low")
            lens(page)
            showcase(page)
        finally:
            browser.close()
            if errors:
                print(*errors, sep="\n")
        check(not errors, "检测到浏览器错误")
    print("PASS  无控制台、页面或 HTTP 错误")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, help="仓库根目录")
    root = (parser.parse_args().root or Path(__file__).resolve().parents[3]).resolve()
    prop = root / "assets/props/bagua-red"
    digest = hashlib.sha256()
    for i in range(4):
        digest.update((prop / f"part-{i:03d}.bin").read_bytes())
    check(digest.hexdigest() == PROP["sha"], "八卦骰分卷校验失败")
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Static, directory=str(root))) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            run(f"http://127.0.0.1:{server.server_port}")
        finally:
            server.shutdown()
            thread.join()


if __name__ == "__main__":
    main()
