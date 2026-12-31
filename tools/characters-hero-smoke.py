"""Browser smoke/evidence harness for the shared hero performer.

The page owns the browser-only texture atlas, so this test deliberately uses
the same HTML entrypoint as a viewer instead of importing the rig in Node.
When HERO_EVIDENCE_DIR is set (or left at its default), it also writes a
reproducible 8-actor x 4-view screenshot set and diagnostics JSON.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = Path(os.environ.get("HERO_EVIDENCE_DIR", str(ROOT / "artifacts" / "characters-hero-evidence")))

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

def main():
    executable = os.environ.get("CHROMIUM_BIN")
    if not executable:
        raise SystemExit("set CHROMIUM_BIN to a real Chromium binary")
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    errors, console_errors = [], []
    url = f"http://127.0.0.1:{server.server_address[1]}/characters/index.html?mode=3d&cast=0&ep=1"
    report = {"status": "running", "head": os.environ.get("GITHUB_SHA"), "views": [], "errors": []}
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                executable_path=executable,
                headless=True,
                args=["--no-sandbox", "--enable-webgl", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
            )
            page = browser.new_page(viewport={"width": 1280, "height": 900}, device_scale_factor=1)
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda message: console_errors.append(message.text) if message.type == "error" else None)
            page.goto(url, wait_until="domcontentloaded", timeout=120000)
            page.wait_for_function("() => window.__WORLD__?.ready === true", timeout=120000)
            views = {"front": (0, 0), "45deg": (0, 45), "side": (0, 90), "half": (1, 0)}
            for actor in range(8):
                page.evaluate("(id) => window.syncRig(id, 1, false)", actor)
                page.wait_for_timeout(220)
                for label, (mode, yaw) in views.items():
                    page.evaluate("({mode, yaw}) => window.reviewCamera(mode, yaw)", {"mode": mode, "yaw": yaw})
                    page.wait_for_timeout(220)
                    diagnostic = page.evaluate("() => window.__WORLD__.diagnostics()")
                    hero = diagnostic.get("hero") or {}
                    if not hero.get("pass"):
                        raise AssertionError(json.dumps({"actor": actor, "view": label, "diagnostic": diagnostic}, ensure_ascii=False))
                    filename = f"actor-{actor:02d}_{label}.png"
                    page.screenshot(path=str(EVIDENCE / filename), full_page=False)
                    report["views"].append({"actor": actor, "view": label, "file": filename, "diagnostic": diagnostic})
            gl_error = page.evaluate(
                "() => { const c=document.querySelector('#view'); const gl=c?.getContext('webgl2') || c?.getContext('webgl'); return gl ? gl.getError() : 0; }"
            )
            if gl_error:
                raise AssertionError(f"WebGL error {gl_error}")
            browser.close()
    finally:
        server.shutdown()
    report["errors"] = {"page": errors, "console": console_errors}
    report["status"] = "pass" if not errors and not console_errors else "fail"
    (EVIDENCE / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    if errors or console_errors:
        raise AssertionError(json.dumps(report, ensure_ascii=False))
    print(json.dumps({"status": report["status"], "views": len(report["views"]), "evidence": str(EVIDENCE)}, ensure_ascii=False))

if __name__ == "__main__":
    main()
