"""Browser smoke/evidence harness for the shared hero performer.

The page owns the browser-only texture atlas, so this test deliberately uses
the same HTML entrypoint as a viewer instead of importing the rig in Node.
When HERO_EVIDENCE_DIR is set (or left at its default), it writes a reproducible
8-actor x 4-view screenshot set and diagnostics JSON. A failed hero gate is
recorded for every view before the process exits, so the artifact explains the
first failing actor/view instead of losing the evidence at the first assertion.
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
    page_errors, console_errors, http_errors = [], [], []
    url = f"http://127.0.0.1:{server.server_address[1]}/characters/index.html?mode=3d&cast=0&ep=1"
    report = {
        "status": "running",
        "head": os.environ.get("GITHUB_SHA"),
        "runtime": {"executable": executable, "url": url, "page_url": None, "world_ready": False},
        "views": [],
        "failed_views": [],
        "first_failure": None,
        "errors": {},
    }
    gl_error = 0
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                executable_path=executable,
                headless=True,
                args=["--no-sandbox", "--enable-webgl", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
            )
            page = browser.new_page(viewport={"width": 1280, "height": 900}, device_scale_factor=1)
            page.on("pageerror", lambda error: page_errors.append(str(error)))
            page.on("console", lambda message: console_errors.append({
                "text": message.text,
                "url": message.location.get("url"),
                "line": message.location.get("lineNumber"),
                "column": message.location.get("columnNumber"),
            }) if message.type == "error" else None)
            page.on("response", lambda response: http_errors.append({"status": response.status, "url": response.url}) if response.status >= 400 else None)
            page.goto(url, wait_until="domcontentloaded", timeout=120000)
            report["runtime"]["page_url"] = page.url
            page.wait_for_function("() => window.__WORLD__?.ready === true", timeout=120000)
            report["runtime"]["world_ready"] = bool(page.evaluate("() => window.__WORLD__?.ready === true"))
            views = {"front": (0, 0), "45deg": (0, 45), "side": (0, 90), "half": (1, 0)}
            for actor in range(8):
                page.evaluate("(id) => window.syncRig(id, 1, false)", actor)
                page.wait_for_timeout(220)
                for label, (mode, yaw) in views.items():
                    page.evaluate("({mode, yaw}) => window.reviewCamera(mode, yaw)", {"mode": mode, "yaw": yaw})
                    page.wait_for_timeout(220)
                    diagnostic = page.evaluate("() => window.__WORLD__.diagnostics()")
                    hero = diagnostic.get("hero") or {}
                    filename = f"actor-{actor:02d}_{label}.png"
                    page.screenshot(path=str(EVIDENCE / filename), full_page=False)
                    view = {
                        "actor": actor,
                        "view": label,
                        "file": filename,
                        "heroPass": bool(hero.get("pass")),
                        "diagnostic": diagnostic,
                    }
                    report["views"].append(view)
                    if not hero.get("pass"):
                        report["failed_views"].append(view)
                        if report["first_failure"] is None:
                            report["first_failure"] = view
            gl_error = page.evaluate(
                "() => { const c=document.querySelector('#view'); const gl=c?.getContext('webgl2') || c?.getContext('webgl'); return gl ? gl.getError() : 0; }"
            )
            if gl_error:
                report["errors"]["webgl"] = gl_error
    except Exception as error:
        report["errors"]["harness"] = str(error)
    finally:
        # sync_playwright owns browser shutdown when its context exits.
        server.shutdown()

    report["errors"]["page"] = page_errors
    report["errors"]["console"] = console_errors
    report["errors"]["http"] = http_errors
    has_errors = bool(
        report["errors"].get("harness")
        or report["errors"].get("webgl")
        or page_errors
        or console_errors
        or http_errors
    )
    report["status"] = "pass" if not report["failed_views"] and not has_errors else "fail"
    (EVIDENCE / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    if report["status"] != "pass":
        raise AssertionError(json.dumps({
            "status": report["status"],
            "first_failure": report["first_failure"],
            "failed_views": len(report["failed_views"]),
            "runtime": report["runtime"],
            "errors": report["errors"],
        }, ensure_ascii=False))
    print(json.dumps({"status": report["status"], "views": len(report["views"]), "evidence": str(EVIDENCE)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
