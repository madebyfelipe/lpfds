"""Capturas da home em 1440x900 e 390x844 (Playwright, Chrome com GPU)."""
import sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:3410/"
OUT = sys.argv[1] if len(sys.argv) > 1 else "docs/shots"
HOVER = len(sys.argv) > 2 and sys.argv[2] == "hover"
ARGS = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True, args=ARGS)
    for name, w, h in (("home-desktop", 1440, 900), ("home-mobile", 390, 844)):
        page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1 if w > 800 else 2)
        logs = []
        page.on("console", lambda m: logs.append(f"{m.type}: {m.text}"))
        page.on("pageerror", lambda e: logs.append(f"pageerror: {e}"))
        page.goto(URL, wait_until="networkidle")
        page.wait_for_selector("canvas", timeout=15000)
        page.wait_for_timeout(6000)
        if HOVER:
            page.hover(".hub-item >> nth=0")
            page.wait_for_timeout(800)
        overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        mode = page.evaluate("document.querySelector('.hub__scene').dataset.mode + '/' + document.querySelector('.hub__scene').dataset.ready")
        suffix = "-hover" if HOVER else ""
        page.screenshot(path=f"{OUT}/{name}{suffix}.png")
        print(name, "overflow-x:", overflow, "scene:", mode)
        for line in logs:
            if "error" in line.lower() or "warn" in line.lower():
                print("  ", line[:300])
        page.close()
    browser.close()
