"""Check the running portfolio with Python Playwright. Pass --shots to save PNGs."""
from argparse import ArgumentParser
import json
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:3400"
SIZES = [(1440, 900), (1024, 768), (390, 844)]
ROUTES = ["", "experience", "coding", "design", "albums", "games",
          "energy-drinks", "favorites", "about", "contact"]
PROJECTS = json.loads((ROOT / "src/design.json").read_text(encoding="utf-8"))
COPY = {lang: json.loads((ROOT / file).read_text(encoding="utf-8"))
        for lang, file in [("en", "copy-longa.json"), ("pt", "copy-longa.pt.json")]}
PROJECTS_PT = json.loads((ROOT / "src/design.pt.json").read_text(encoding="utf-8"))
# The brief keeps Rehab hidden until its flavor is confirmed.
for records in COPY.values():
    del records["energy_drinks"]["Rehab"]
assert all(COPY["en"][section].keys() == records.keys() for section, records in COPY["pt"].items())

# Compare actual text line boxes, not just the containing elements.
GEOMETRY = """({regions, pairs}) => {
  const problems = [];
  const within = (a, b) => a.left >= b.left - 1.5 && a.top >= b.top - 1.5 &&
    a.right <= b.right + 1.5 && a.bottom <= b.bottom + 1.5;
  const viewport = {left: 0, top: 0, right: innerWidth, bottom: innerHeight};
  const boxes = (selector) => [...document.querySelectorAll(selector)].filter(node =>
     node.checkVisibility({opacityProperty: true, visibilityProperty: true}) &&
     node.getBoundingClientRect().width > 0 && !node.closest('[inert]'));
  for (const selector of regions) {
    for (const el of boxes(selector)) {
      const r = el.getBoundingClientRect();
      if (!within(r, viewport)) problems.push(selector + ': outside viewport');
      if (el.scrollWidth > el.clientWidth + 2) problems.push(selector + ': horizontal overflow');
      const scrolls = ['auto','scroll'].includes(getComputedStyle(el).overflowY);
      const limit = {left:r.left, right:r.right, top:r.top - (scrolls ? el.scrollTop : 0),
        bottom:r.bottom + (scrolls ? Math.max(0, el.scrollHeight - el.clientHeight - el.scrollTop) : 0)};
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode());) {
        const parent = n.parentElement;
        if (!n.textContent.trim() || parent.closest('[inert], [aria-hidden=true]') ||
          !parent.checkVisibility({opacityProperty:true, visibilityProperty:true})) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        if ([...range.getClientRects()].some(line => !within(line, limit)))
          problems.push(selector + ': clipped text ' + n.textContent.trim().slice(0, 65));
      }
      if (scrolls && el.scrollHeight - el.clientHeight > 2) {
        const saved = el.scrollTop;
        el.scrollTop = el.scrollHeight;
        if (el.scrollHeight - el.clientHeight - el.scrollTop > 2) problems.push(selector + ': unreachable end');
        el.scrollTop = saved;
      }
    }
  }
  for (const [first, second] of pairs) {
    for (const a of boxes(first)) for (const b of boxes(second)) {
      if (a === b || a.contains(b) || b.contains(a)) continue;
      const x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
      if (Math.min(x.right,y.right)-Math.max(x.left,y.left) > 1.5 &&
          Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top) > 1.5) problems.push(first + ' x ' + second);
    }
  }
  return [...new Set(problems)];
}"""


def visit(page, route):
    page.evaluate("""route => {
      history.pushState(null, '', '/' + route + location.search);
      dispatchEvent(new PopStateEvent('popstate'));
    }""", route)
    page.wait_for_timeout(100)


def opened(browser, width, height, path="", motion="reduce", ignore_https_errors=False):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=width < 500,
                            is_mobile=width < 500, reduced_motion=motion, ignore_https_errors=ignore_https_errors)
    page.on("pageerror", lambda error: ERRORS.append(f"{width} {page.url}: {error}"))
    page.goto(f"{BASE}/{path}", wait_until="domcontentloaded")
    page.locator(".name-intro").press("Enter")
    page.locator(".name-intro").wait_for(state="detached")
    page.evaluate("document.fonts.ready")
    return page


def capture(page, filename, shots):
    if shots:
        page.screenshot(path=shots / f"{filename}.png", timeout=15000)


def geometry(page, label, regions, pairs=()):
    problems = page.evaluate(GEOMETRY, {"regions": regions, "pairs": pairs})
    ERRORS.extend(f"{label}: {problem}" for problem in problems)


def click_thumbnail(page, item):
    item.evaluate("""el => {
      el.closest('.strip').scrollLeft = el.offsetLeft - innerWidth / 2 + el.clientWidth / 2;
    }""")
    item.click()


def swipe(cdp, x1, x2, y):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x1, "y": y}]})
    for step in range(1, 9):
        x = x1 + (x2 - x1) * step / 8
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


def check(page, width, height, lang, shots):
    pt = lang == "pt"
    viewport = f"{width}x{height}-{lang}"
    header = ".mnav__contain"
    footer = ".footer-bar"
    menu = ".mobile-menu-button--shown"
    strip = ".strip:not(.strip--hidden)"
    details = ".media-panel--open .item-details"
    artwork = ".media-panel--open .item-view"
    logs = ".log-page--open"
    white = [".about-page__text", ".about-page__actions", ".contact-page", ".project-page__scroll", ".project-page__nav"]
    assert page.locator("html").get_attribute("lang") == ("pt-BR" if pt else "en")
    assert page.evaluate("document.fonts.check('400 16px Neue Haas Grotesk Display Pro')")
    assert page.locator(".board button").evaluate_all("buttons => buttons.every(b => b.clientWidth >= 24 && b.clientHeight >= 24)")
    for route in ROUTES + [f"design/{p['slug']}" for p in PROJECTS]:
        visit(page, route)
        name = route.replace("/", "--") or "home"
        label = f"{viewport}/{name}"
        if route in ("games", "favorites"):
            page.wait_for_function("text => Array.from(document.querySelectorAll('.coming-soon--open')).some(el => el.textContent.trim() === text)", arg="Em breve" if pt else "Coming soon")
        if "/" in route:
            project = next(p for p in PROJECTS if p["slug"] == route.split("/")[1])
            assert page.locator(".project-page__title").inner_text() == project["client"], label
            assert page.locator(".project-page__gallery img").count() == len(project["gallery"]), label
            copy = PROJECTS_PT[project["slug"]] if pt else project
            assert page.locator(".project-page__text p").first.inner_text() == copy["tagline"], label
        if width > 1100 and route:
            assert page.locator(f".mnav__link[aria-current='page'][href^='/{route.split('/')[0]}']").count() == 1, label
        content = [header, footer, menu, ".mobile-menu--shown", logs, details, *white]
        geometry(page, label, content, [
            (header, target) for target in [logs, details, artwork, *white]
        ] + [
            (target, obstruction) for target in [logs, details, artwork, *white]
            for obstruction in [strip, footer, menu]
        ] + [(details, artwork), (details, ".media-panel--open .section-icon"),
             (artwork, ".media-panel--open .section-icon"), (".log-skills__group", ".log-skills__group"),
             (".log-entries", ".log-skills"), (".log-entry", ".log-entry"),
             (".project-page__scroll", ".project-page__nav"), (".about-page__text", ".about-page__actions"), (menu, footer)])
        capture(page, f"{viewport}-{name}", shots)

        if route == "design/v4-oliveira":
            gallery = page.locator(".project-page__gallery img").first
            gallery.evaluate("el => el.scrollIntoView({block: 'start'})")
            page.wait_for_function("document.querySelector('.project-page__gallery img').naturalWidth > 0")
            capture(page, f"{viewport}-{name}--gallery", shots)

        if route in ("albums", "energy-drinks", "design"):
            records = COPY[lang].get(route.replace("-", "_"))
            buttons = page.locator(f".strip__item[data-section='{route}']")
            if records:
                assert buttons.count() == len(records), label
            else:
                assert buttons.count() == len(PROJECTS), label
            for index in range(buttons.count()):
                target = buttons.nth(index)
                text = target.get_attribute("aria-label")
                if target.get_attribute("aria-current") != "true":
                    click_thumbnail(page, target)
                title = page.locator(f"{details} h2")
                assert title.inner_text().endswith(text), label + " " + text
                if records:
                    assert page.locator(f"{details} .item-details__summary").inner_text() == records[text], text
                geometry(page, f"{label}/{text}", [details], [(details, strip), (artwork, details)])
                if page.locator(f"{artwork} img").count():
                    page.wait_for_function(f"""() => {{
                        const img = document.querySelector('{artwork} img');
                        return img.complete && img.naturalWidth > 0;
                    }}""")
                if route == "albums":
                    assert target.locator("img").get_attribute("src").startswith("/assets/mockups/"), text
                    assert page.locator(f"{artwork} img").evaluate("img => img.naturalWidth") == 1600, text
            if route == "design":
                page.get_by_role("link", name="Abrir projeto" if pt else "Open project", exact=True).click()
                assert "/design/" in page.url, page.url
                page.get_by_role("navigation", name="Projetos" if pt else "Projects").locator("a").last.click()
                assert urlsplit(page.url).path == "/design/v4-oliveira", page.url
                page.get_by_role("button", name="Voltar" if pt else "Go back", exact=True).click()
                assert urlsplit(page.url).path == "/design", page.url
            if route == "energy-drinks":
                last = page.locator(".leaderboard__row").last
                last.click()
                assert page.evaluate("document.activeElement.classList.contains('item-details')"), label
                assert page.locator(f"{details} h2").inner_text() == last.locator(".leaderboard__name").inner_text()

        if route in ("experience", "coding"):
            buttons = page.locator(f"{logs} button.log-entry__head")
            for index in range(buttons.count()):
                row = buttons.nth(index)
                row.focus()
                assert row.evaluate("el => el.matches(':focus-visible')"), label
                row.press("Enter")
                assert row.get_attribute("aria-expanded") == "true", label
                geometry(page, f"{label}/opened-{index + 1}", [logs],
                         [(logs, strip), (".log-skills__group", ".log-skills__group")])
            capture(page, f"{viewport}-{name}--open", shots)

        if route == "about":
            resume = page.get_by_role("button", name="Baixar currículo" if pt else "Download résumé")
            resume.click()
            dialog = page.get_by_role("dialog")
            assert dialog.is_visible(), label
            for _ in range(5):
                page.keyboard.press("Tab")
                assert dialog.evaluate("el => el.contains(document.activeElement)"), label
            page.wait_for_timeout(320)
            capture(page, f"{viewport}-about--resume", shots)
            page.keyboard.press("Escape")
            assert not dialog.is_visible() and urlsplit(page.url).path == "/about", label
            for fmt in ["PDF", "DOCX"]:
                resume.click()
                with page.expect_download() as event:
                    dialog.get_by_role("link", name=fmt, exact=True).click()
                cv = "Felipe_Silva_Curriculo_PT" if pt else "Felipe_Silva_Resume_EN"
                assert event.value.suggested_filename == f"{cv}.{fmt.lower()}", label

        if route == "contact":
            page.get_by_role("button", name="Voltar" if pt else "Go back").click()
            assert urlsplit(page.url).path == "/", label

    if width == 390:
        cdp = page.context.new_cdp_session(page)
        cdp.send("Emulation.setSafeAreaInsetsOverride", {"insets": {"top": 47, "bottom": 34, "left": 0, "right": 0}})
        visit(page, "design")
        assert page.locator(header).bounding_box()["y"] >= 47
        assert page.locator(footer).bounding_box()["y"] + page.locator(footer).bounding_box()["height"] <= height - 34
        geometry(page, f"{viewport}/safe-area", [header, details], [(header, details), (header, artwork), (header, ".media-panel--open .section-icon"), (details, artwork), (details, strip), (strip, menu), (menu, footer)])
        capture(page, f"{viewport}-design--safe-area", shots)
    print(f"{viewport}: {len(ROUTES) + len(PROJECTS)} routes, all album/drink/design thumbnails, logs and résumé", flush=True)


def clone(browser, width, height, shots):
    page = opened(browser, width, height, "design?header=clone")
    viewport = f"{width}x{height}-clone"
    strip = ".strip:not(.strip--hidden)"
    assert page.locator(".tag-bar").count() == 1 and page.locator(".mnav").count() == 0
    geometry(page, viewport, [".tag-bar", ".item-details", ".footer-bar"],
             [(".tag-bar", ".media-panel--open"), (".footer-bar", strip)])
    capture(page, f"{viewport}-design", shots)
    if width == 390:
        page.get_by_role("button", name="Menu", exact=True).tap()
        dialog = page.get_by_role("dialog", name="Main menu")
        cdp = page.context.new_cdp_session(page)
        assert dialog.get_by_role("button", name="Design", exact=True).is_visible()
        page.wait_for_timeout(250)
        capture(page, f"{viewport}-design--menu", shots)
        dialog.get_by_role("button", name="Next section").tap()
        dialog.get_by_role("button", name="Albums", exact=True).tap()
        assert page.url.endswith("/albums?header=clone"), page.url
        page.get_by_role("button", name="Menu", exact=True).tap()
        disk = page.locator(".menu-carousel__disk").bounding_box()
        swipe(cdp, 220, 155, round(disk["y"] + disk["height"] / 2))
        dialog.get_by_role("button", name="Games & Culture", exact=True).wait_for()
        page.keyboard.press("Escape")
        assert page.url.endswith("/albums?header=clone") and not dialog.is_visible()
        page.wait_for_function("document.activeElement.classList.contains('mobile-menu-button')")
        # Native touch scroll must move the shared thumbnail row.
        strip_el = page.locator(strip)
        before = strip_el.evaluate("el => el.scrollLeft")
        y = round(strip_el.bounding_box()["y"] + 20)
        swipe(cdp, 320, 60, y)
        page.wait_for_function("before => Math.abs(document.querySelector('.strip').scrollLeft - before) > 25", arg=before)
    page.close()


def language(browser, width, height, motion, shots):
    page = opened(browser, width, height, "about", motion)
    label = f"{width}x{height}-{motion}"
    if motion == "no-preference":
        page.wait_for_timeout(1400)
    menu = page.get_by_role("button", name="Menu", exact=True)
    mobile = width <= 1100
    if mobile:
        menu.press("Enter")
        page.locator(".mnav__menu-link").last.wait_for()
        page.wait_for_timeout(825 if motion == "no-preference" else 0)
        assert page.locator('.mnav__menu-btn').evaluate("el => el.firstElementChild.getBoundingClientRect().bottom <= el.getBoundingClientRect().top")
        geometry(page, label, [".mnav__menu"], [(".mnav__contain", ".mnav__menu")])
        capture(page, f"{label}-en-menu", shots)
    pt = page.get_by_role("button", name="Português do Brasil")
    en = page.get_by_role("button", name="English")
    assert en.get_attribute("aria-pressed") == "true"
    pt.focus()
    assert pt.evaluate("el => el.matches(':focus-visible')")
    page.evaluate("""() => {
      window.decoded = false;
      new MutationObserver((entries) => {
        if (entries.some(entry => [...entry.addedNodes].some(node => node.className === 'language-decode'))) {
          window.decoded = true;
        }
      }).observe(document.querySelector('.home'), {childList: true, subtree: true});
    }""")
    pt.press("Space")
    assert pt.get_attribute("aria-pressed") == "true"
    assert page.locator("html").get_attribute("lang") == "pt-BR"
    if motion == "no-preference":
        page.wait_for_function("window.decoded", timeout=2000)
        page.locator(".language-decode").wait_for(state="detached")
    else:
        assert not page.evaluate("window.decoded")
    if mobile:
        geometry(page, label, [".mnav__menu"])
        capture(page, f"{label}-pt-menu", shots)
        page.keyboard.press("Escape")
        assert page.url.endswith("/about") and menu.get_attribute("aria-expanded") == "false"
        assert menu.evaluate("el => el === document.activeElement")
    assert page.get_by_role("button", name="Baixar currículo").is_visible()
    page.goto(f"{BASE}/contact?lang=en")
    assert page.locator("html").get_attribute("lang") == "en"
    page.goto(f"{BASE}/contact")
    assert page.locator("html").get_attribute("lang") == "pt-BR"
    page.goto(f"{BASE}/contact?lang=pt")
    assert page.locator("html").get_attribute("lang") == "pt-BR"
    page.close()


def radio(browser, width, height, shots, ignore_https_errors=False):
    pt = width < 500
    page = opened(browser, width, height, "about?lang=pt" if pt else "about", ignore_https_errors=ignore_https_errors)
    audio = page.locator("audio")
    assert audio.get_attribute("src") is None and audio.get_attribute("preload") == "none"
    play = page.get_by_role("button", name="Tocar rádio" if pt else "Play radio")
    play.tap() if pt else play.click()
    page.wait_for_function("document.querySelector('.board').dataset.radio === 'live'", timeout=20000)
    start = audio.evaluate("a => a.currentTime")
    page.wait_for_function("start => document.querySelector('audio').currentTime > start + 1", arg=start)
    end = audio.evaluate("a => a.currentTime")
    assert audio.evaluate("a => !a.paused && a.currentSrc.startsWith('https://radio.madebyfelipe.agency/stream?')")
    assert page.evaluate("navigator.mediaSession.metadata.title")
    page.get_by_role("button", name="Aumentar volume" if pt else "Volume up").click()
    assert audio.evaluate("a => a.volume") == 0.9
    assert page.get_by_role("status").inner_text().startswith("Rádio Made by Felipe · Ao vivo" if pt else "Rádio Made by Felipe · Live")
    page.wait_for_timeout(1700)
    capture(page, f"{width}x{height}-radio-live", shots)
    page.get_by_role("button", name="Pausar rádio" if pt else "Pause radio").click()
    assert audio.evaluate("a => a.paused && !a.hasAttribute('src')")
    page.route("https://radio.madebyfelipe.agency/stream?*", lambda route: route.abort())
    play.click()
    page.wait_for_function("document.querySelector('.board').dataset.radio === 'error'")
    assert page.get_by_role("status").inner_text().endswith("Rádio fora do ar" if pt else "Radio off air")
    assert audio.get_attribute("src") is None
    print(f"{width}x{height}: live audio currentTime {start:.2f}s → {end:.2f}s, pause releases stream, error fallback passed", flush=True)
    page.close()


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--shots", type=Path)
    parser.add_argument("--radio", action="store_true", help="Check the live stream in both viewports")
    parser.add_argument("--radio-ignore-https-errors", action="store_true", help="Allow a clock mismatch in the radio test context")
    options = parser.parse_args()
    if options.shots:
        options.shots.mkdir(parents=True, exist_ok=True)

    for project in PROJECTS:
        for asset in [project["image"], *(image["src"] for image in project["gallery"])]:
            assert (ROOT / "public" / asset.lstrip("/")).is_file(), asset

    ERRORS = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--enable-unsafe-swiftshader"])
        if options.radio:
            for width, height in (SIZES[0], SIZES[-1]):
                radio(browser, width, height, options.shots, ignore_https_errors=options.radio_ignore_https_errors)
        for width, height in SIZES:
            for lang in ("en", "pt"):
                page = opened(browser, width, height, "?lang=pt" if lang == "pt" else "")
                check(page, width, height, lang, options.shots)
                page.close()
            clone(browser, width, height, options.shots)
            for motion in ("reduce", "no-preference"):
                language(browser, width, height, motion, options.shots)
        browser.close()

    if ERRORS:
        raise SystemExit("\n".join(dict.fromkeys(ERRORS)))
    print("No clipping, collisions or application errors in the checked regions.")
