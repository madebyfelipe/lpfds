import sys
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3400/radio?lang=en"
with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(viewport={"width": 1440, "height": 900})
    p.on("console", lambda m: print("console", m.type, m.text[:400]))
    p.on("pageerror", lambda e: print("pageerror", str(e)[:600]))
    p.goto(url, wait_until="domcontentloaded")
    p.wait_for_timeout(4000)
    print("intro", p.locator(".name-intro").count(), "root", p.locator("#root").inner_html()[:300])
    p.screenshot(path="shots/radio2/debug.png")
    b.close()
