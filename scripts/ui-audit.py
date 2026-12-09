"""Check the running portfolio with Python Playwright. Pass --shots to save PNGs."""
from argparse import ArgumentParser
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:3400"
SIZES = [(1440, 900), (1024, 768), (390, 844)]
MENU_SIZES = [SIZES[-1], (360, 640), (844, 390), (640, 360)]
THEMES = ("dark", "light")
ROUTES = ["", "experience", "coding", "design", "albums", "games",
          "energy-drinks", "favorites", "about", "contact"]
MENU_ROUTES = ROUTES[1:8]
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
        // A faixa ao vivo pode usar reticências. O título completo fica no tooltip.
        const title = parent.closest('.radio__title[title]');
        if (title?.title.trim() === n.textContent.trim() && getComputedStyle(title).textOverflow === 'ellipsis') {
          if (!within(title.getBoundingClientRect(), limit)) problems.push(selector + ': track label outside region');
          continue;
        }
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

# Resolve the rendered sRGB colors and composite translucent controls over their surface.
CONTRAST = """({regions, paper}) => {
  const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
  const rgb = color => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data];
  };
  const over = (front, back) => back.map((channel, i) => front[i] * front[3] / 255 + channel * (1 - front[3] / 255));
  const luminance = rgb => rgb.slice(0, 3).map(channel => {
    const v = channel / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }).reduce((out, v, i) => out + v * [0.2126, 0.7152, 0.0722][i], 0);
  const pageBg = rgb(getComputedStyle(document.documentElement).getPropertyValue(paper ? '--paper' : '--bg'));
  const problems = [];
  for (const [selector, minimum, property] of regions) {
    for (const el of document.querySelectorAll(selector)) {
      if (el.closest('[inert]') || !el.checkVisibility({opacityProperty: true, visibilityProperty: true})) continue;
      const style = getComputedStyle(el);
      let bg = pageBg;
      const surfaces = [];
      for (let node = el; node && !node.matches('body, #root'); node = node.parentElement) {
        surfaces.unshift(rgb(getComputedStyle(node).backgroundColor));
      }
      for (const surface of surfaces) bg = over(surface, bg);
      const fg = over(rgb(style.getPropertyValue(property ?? 'color')), bg);
      const a = luminance(fg), b = luminance(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < minimum) problems.push(selector + ': contrast ' + ratio.toFixed(2) + ' < ' + minimum);
    }
  }
  return [...new Set(problems)];
}"""

TEXT = [
    [".tag-bar .tag, .language-switch button, .mobile-menu-button, .footer-bar .tag", 4.5],
    [".theme-switch, .radio__play, .radio__volume", 3],
    [".radio__name, .radio__live, .radio__title, .radio__meta", 4.5],
    [".log-entry__head, .log-entry__meta, .log-entry__details p, .log-tags, .log-links a, .log-skills__line, .log-skills__name", 4.5],
    [".coming-soon--open, .item-details, .item-details__meta, .project-link, .leaderboard__row", 4.5],
    [".about-page__text, .about-title, .page-back, .contact-page__email, .contact-page__radio", 4.5],
    [".project-page__title, .project-page__meta, .project-page__text, .project-page__scope", 4.5],
]


def visit(page, route):
    page.evaluate("""route => {
      history.pushState(null, '', '/' + route + location.search);
      dispatchEvent(new PopStateEvent('popstate'));
    }""", route)
    if route.startswith("design/"):
        expect(page.locator(".project-page__title")).to_be_visible()
    elif route in ("coding", "experience"):
        expect(page.locator(f".log-page--{route}.log-page--open")).to_be_visible()
    page.wait_for_timeout(100)


def opened(browser, width, height, path="", motion="reduce", ignore_https_errors=False, intro_shot=None):
    mobile = (width, height) in MENU_SIZES
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=mobile,
                            is_mobile=mobile, reduced_motion=motion, ignore_https_errors=ignore_https_errors)
    page.route_web_socket(re.compile(r"^ws://(?:localhost|127\.0\.0\.1):3400/"), lambda _ws: None)
    page.on("pageerror", lambda error: ERRORS.append(f"{width} {page.url}: {error}"))
    page.goto(f"{BASE}/{path}", wait_until="domcontentloaded")
    if intro_shot:
        page.wait_for_function("document.querySelector('.name-intro canvas')?.width === innerWidth")
        capture(page, intro_shot[0], intro_shot[1])
    page.locator(".name-intro").press("Enter")
    page.locator(".name-intro").wait_for(state="detached")
    page.evaluate("document.fonts.ready")
    return page


def capture(page, filename, shots):
    if shots:
        page.evaluate("""async () => {
          const visible = [...document.images].filter(img => {
            if (!img.checkVisibility({opacityProperty: true, visibilityProperty: true}) || img.closest('[inert]')) return false;
            const r = img.getBoundingClientRect();
            const clip = img.closest('.strip, .project-page__scroll')?.getBoundingClientRect() ??
              {left: 0, top: 0, right: innerWidth, bottom: innerHeight};
            return r.width > 0 && r.height > 0 && r.right > clip.left && r.left < clip.right && r.bottom > clip.top && r.top < clip.bottom;
          });
          await Promise.race([Promise.allSettled(visible.map(img => img.decode())), new Promise(resolve => setTimeout(resolve, 3000))]);
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        }""")
        page.screenshot(path=shots / f"{filename}.png", timeout=15000)


def geometry(page, label, regions, pairs=()):
    problems = page.evaluate(GEOMETRY, {"regions": regions, "pairs": pairs})
    ERRORS.extend(f"{label}: {problem}" for problem in problems)


def contrast(page, label, regions, paper=False):
    problems = page.evaluate(CONTRAST, {"regions": regions, "paper": paper})
    ERRORS.extend(f"{label}: {problem}" for problem in problems)


# The image element has a layout box even when object-fit leaves empty edges.
# Project its intrinsic pixels into the clipping frame and compare all four sides.
FILLED_IMAGES = """(images, selector) => images.every(img => {
  const frame = img.closest(selector);
  const {clientWidth: width, clientHeight: height} = img;
  const {objectFit, objectPosition, scale} = getComputedStyle(img);
  const sourceWidth = img.naturalWidth || Number(img.getAttribute('width'));
  const sourceHeight = img.naturalHeight || Number(img.getAttribute('height'));
  const [x, y] = objectPosition.split(' ').map(parseFloat);
  const ratio = (objectFit === 'cover' ? Math.max : Math.min)(width / sourceWidth, height / sourceHeight);
  const zoom = parseFloat(scale) || 1;
  const imageWidth = sourceWidth * ratio, imageHeight = sourceHeight * ratio;
  const left = (width - imageWidth) * x / 100 * zoom + width * (1 - zoom) / 2;
  const top = (height - imageHeight) * y / 100 * zoom + height * (1 - zoom) / 2;
  return objectFit === 'cover' && width > 0 && height > 0 &&
    Math.abs(frame.clientWidth - width) <= 1 && Math.abs(frame.clientHeight - height) <= 1 &&
    Math.abs(frame.clientWidth - frame.clientHeight) <= 1 &&
    left <= 1 && top <= 1 &&
    left + imageWidth * zoom >= frame.clientWidth - 1 && top + imageHeight * zoom >= frame.clientHeight - 1;
})"""


def click_thumbnail(page, item):
    item.evaluate("""el => {
      el.closest('.strip').scrollLeft = el.offsetLeft - innerWidth / 2 + el.clientWidth / 2;
    }""")
    item.click()


def swipe(cdp, x1, x2, y1, y2=None):
    y2 = y1 if y2 is None else y2
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x1, "y": y1}]})
    for step in range(1, 9):
        x = x1 + (x2 - x1) * step / 8
        y = y1 + (y2 - y1) * step / 8
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


def check_lightbox(page, project, pt):
    gallery = page.locator(".project-page__thumbnail")
    count = len(project["gallery"])
    thumbnail = gallery.first
    thumbnail.press("Enter")
    modal = page.get_by_role("dialog", name=("Galeria de imagens de " + project["client"] if pt else project["client"] + " image gallery"))
    expect(modal.get_by_role("button", name="Fechar galeria" if pt else "Close gallery")).to_be_focused()
    assert modal.get_attribute("aria-modal") == "true"
    counter = modal.locator(".lightbox__count")
    preview = modal.locator("img")
    expect(counter).to_have_text(f"1 / {count}")
    page.keyboard.press("ArrowLeft")
    expect(counter).to_have_text(f"{count} / {count}")
    expect(preview).to_have_attribute("src", project["gallery"][-1]["src"])
    assert preview.evaluate("async img => { await img.decode(); return getComputedStyle(img).objectFit === 'contain' }")
    page.keyboard.press("ArrowRight")
    expect(counter).to_have_text(f"1 / {count}")
    page.keyboard.press("Shift+Tab")
    expect(modal.get_by_role("button", name="Próxima imagem" if pt else "Next image")).to_be_focused()
    page.keyboard.press("Escape")
    expect(modal).to_be_hidden()
    expect(thumbnail).to_be_focused()
    assert page.locator(".project-page__title").inner_text() == project["client"]


def footer_journey(page, width, height, lang, theme, motion):
    pt = lang == "pt"
    mobile = width == 390
    label = f"{width}x{height}-{lang}-{theme}-{motion}/footer"
    back = page.get_by_role("button", name="Voltar" if pt else "Go back", exact=True)

    def footer_links():
        original = page.url
        for target in ("about", "contact"):
            link = page.locator(f".footer-bar a[href^='/{target}?']")
            expect(link).to_be_visible(timeout=4000)
            assert link.evaluate("""el => el.checkVisibility({opacityProperty:true, visibilityProperty:true}) &&
                !el.closest('[inert]')"""), (label, original, target)
            link.click(timeout=4000)
            expect(page).to_have_url(re.compile(rf"/{target}\?"))
            expect(link).to_have_attribute("aria-current", "page")
            body = page.locator(".about-page__text" if target == "about" else ".contact-page")
            expect(body.locator("xpath=ancestor::div[contains(@class, 'white-page__face')]")).not_to_have_attribute("inert", "")
            expect(body).to_be_visible()
            page.go_back()
            expect(page).to_have_url(original)

    for route in MENU_ROUTES:
        if mobile:
            page.locator(".mobile-menu-button").tap()
            page.locator(f".section-menu a[href^='/{route}?']").tap()
        else:
            page.locator(f".tag-bar nav a[href^='/{route}?']").click()
        expect(page).to_have_url(re.compile(rf"/{route}\?"))
        if route in ("coding", "experience"):
            entry = page.locator(".log-page--open button.log-entry__head").first
            entry.click()
            expect(entry).to_have_attribute("aria-expanded", "true")
        if route in ("albums", "energy-drinks"):
            choice = page.locator(f".strip__item[data-section='{route}']").nth(1)
            click_thumbnail(page, choice)
            expect(choice).to_have_attribute("aria-current", "true")
        if route == "design":
            page.locator(".media-panel--open a.design-frame").click()
            expect(page).to_have_url(re.compile(r"/design/[^?]+\?"))
            page.locator(".project-page__thumbnail").first.click()
            expect(page.locator(".lightbox")).to_be_visible()
            page.keyboard.press("Escape")
            expect(page.locator(".lightbox")).to_be_hidden()
            footer_links()
            back.click()
            expect(page).to_have_url(re.compile(r"/design\?"))
        footer_links()
        page.locator(".tag-bar__home").click()
        expect(page).to_have_url(re.compile(r"/\?"))
        footer_links()
    print(f"{label}: links clicked on all sections, after lightbox, after project back and on home", flush=True)


def check_media_motion(page, motion, width):
    def tilt(frame):
        frame.scroll_into_view_if_needed()
        original = frame.bounding_box()
        surface = frame.locator(".design-frame__surface")
        page.mouse.move(original["x"] + original["width"] * .82, original["y"] + original["height"] * .25)
        enabled = width != 390 and motion == "no-preference"
        if enabled:
            expect(surface).to_have_css("transform", re.compile(r"^matrix3d\("))
            expect(surface).to_have_css("will-change", "transform")
        else:
            expect(surface).to_have_css("transform", "none")
            expect(surface).to_have_css("will-change", "auto")
        assert original == frame.bounding_box(), "Tilt moved the hit target"
        page.mouse.move(2, 2)
        expect(surface).to_have_css("will-change", "auto")
        expect(surface).to_have_css("transform", "none")

    for route in ("albums", "energy-drinks"):
        visit(page, route)
        panel = page.locator(f".media-panel--open.media-panel--{route}")
        expect(panel).to_have_css("opacity", "1")
        frame = panel.locator(".media-frame--object")
        expect(frame).to_have_css("overflow", "visible")
        tilt(frame)

    visit(page, "design")
    frame = page.locator(".media-panel--open a.design-frame")
    tilt(frame)
    frame.click()
    thumbnail = page.locator(".project-page__thumbnail").first
    page.wait_for_function("""() => {
      const gallery = document.querySelector('.project-page__gallery');
      return gallery && gallery.getAnimations().every(a => a.playState === 'finished');
    }""")
    tilt(thumbnail)
    thumbnail.click()
    expect(page.locator(".lightbox img")).to_have_css("object-fit", "contain")
    page.keyboard.press("Escape")
    expect(thumbnail).to_be_focused()


# Scroll areas of the media viewer and strip: no drawn scrollbar, plus the text/image boxes to compare.
LAYOUT = """() => {
  const problems = [];
  const shown = el => el.checkVisibility({opacityProperty: true, visibilityProperty: true}) && !el.closest('[inert]');
  const scope = [...document.querySelectorAll('.media-panel--open, .media-panel--open *, .strip, .strip *')].filter(shown);
  for (const el of scope) {
    const s = getComputedStyle(el), name = el.getAttribute('class') ?? el.tagName;
    if (/scrollbar|progress/i.test(name)) problems.push('custom bar element ' + name);
    if (![s.overflowX, s.overflowY].some(o => o === 'auto' || o === 'scroll')) continue;
    const v = el.offsetWidth - el.clientWidth - parseFloat(s.borderLeftWidth) - parseFloat(s.borderRightWidth);
    const h = el.offsetHeight - el.clientHeight - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth);
    if (s.scrollbarWidth !== 'none' || v > 0.5 || h > 0.5) problems.push(`${name}: scrollbar-width ${s.scrollbarWidth}, bars ${v}x${h}`);
  }
  const panel = document.querySelector('.media-panel--open');
  const box = el => { const r = el.getBoundingClientRect(); return {left: r.left, top: r.top, width: r.width, height: r.height}; };
  const details = panel.querySelector('.item-details');
  const image = panel.querySelector('.media-frame') ?? panel.querySelector('.album-frame, a.item-view, .item-view');
  return {problems, text: box(details), image: box(image), overflow: details.scrollHeight - details.clientHeight};
}"""
LAYOUT_SIZES = [(1440, 900), (1280, 720), (1024, 768), (390, 844)]
LAYOUT_ROUTES = ("albums", "design", "energy-drinks")


def layout(browser, shots):
    """Design and Energy Drinks follow the Albums grid; no section shows a scrollbar."""
    for width, height in LAYOUT_SIZES:
        for lang in ("en", "pt"):
            for theme in THEMES:
                label = f"{width}x{height}-{lang}-{theme}"
                page = opened(browser, width, height, f"?lang={lang}&theme={theme}")
                boxes = {}
                for route in LAYOUT_ROUTES:
                    visit(page, route)
                    page.wait_for_function("document.querySelector('.media-panel--open .item-view img')?.complete")
                    result = page.evaluate(LAYOUT)
                    ERRORS.extend(f"{label}/{route}: {p}" for p in result["problems"])
                    if route == "energy-drinks" and width > 390:
                        if result["overflow"] > 1:
                            ERRORS.append(f"{label}/{route}: text panel needs {result['overflow']:.0f}px of scrolling")
                        for row in page.locator(".leaderboard__row").all():
                            row.click()
                            ov = page.evaluate("() => { const d = document.querySelector('.media-panel--open .item-details'); return d.scrollHeight - d.clientHeight; }")
                            if ov > 1:
                                name = row.locator(".leaderboard__name").inner_text()
                                ERRORS.append(f"{label}/{route}/{name}: text panel needs {ov:.0f}px of scrolling")
                        page.locator(".leaderboard__row").first.click()
                    boxes[route] = result
                    capture(page, f"{label}-{route}", shots)
                strip = page.locator(".strip:not(.strip--hidden)")
                before = strip.evaluate("el => el.scrollLeft")
                strip.hover()
                page.mouse.wheel(0, 240)
                page.wait_for_timeout(400)
                if strip.evaluate("el => el.scrollLeft") == before:
                    ERRORS.append(f"{label}: mouse wheel does not scroll the strip")
                for route in LAYOUT_ROUTES[1:]:
                    for part, keys in (("text", ("left", "width", "top")), ("image", ("left", "width", "top", "height"))):
                        for key in keys:
                            a, b = boxes["albums"][part][key], boxes[route][part][key]
                            if abs(a - b) > 2:
                                ERRORS.append(f"{label}/{route}: {part} {key} {b:.0f} vs albums {a:.0f}")
                print(f"{label}: layout " + ", ".join(
                    f"{r} text {b['text']['left']:.0f}+{b['text']['width']:.0f} image {b['image']['left']:.0f},{b['image']['top']:.0f} "
                    f"{b['image']['width']:.0f}x{b['image']['height']:.0f} overflow {b['overflow']:.0f}" for r, b in boxes.items()), flush=True)
                page.close()


def check(page, width, height, lang, theme, shots):
    pt = lang == "pt"
    viewport = f"{width}x{height}-{lang}-{theme}"
    header = ".tag-bar"
    footer = ".footer-bar"
    menu = ".mobile-menu-button"
    strip = ".strip:not(.strip--hidden)"
    details = ".media-panel--open .item-details"
    artwork = ".media-panel--open .item-view"
    logs = ".log-page--open"
    white = [".about-page__text", ".about-page__actions", ".contact-page", ".project-page__scroll", ".project-page__nav"]
    assert page.locator("html").get_attribute("lang") == ("pt-BR" if pt else "en")
    assert page.locator("html").get_attribute("data-theme") == theme
    assert page.evaluate("""[...document.fonts].some(face => face.family.includes('Neue Haas Grotesk Display Pro') && face.status === 'loaded')""")
    assert page.locator(".radio :is(button, input):visible").evaluate_all("controls => controls.every(el => el.offsetWidth >= 44 && el.offsetHeight >= 44)")
    for route in ROUTES + [f"design/{p['slug']}" for p in PROJECTS]:
        visit(page, route)
        name = route.replace("/", "--") or "home"
        label = f"{viewport}/{name}"
        if route in ("games", "favorites"):
            page.wait_for_function("text => Array.from(document.querySelectorAll('.coming-soon--open')).some(el => el.textContent.trim() === text)", arg="Em breve" if pt else "Coming soon")
        if "/" in route:
            project = next(p for p in PROJECTS if p["slug"] == route.split("/")[1])
            assert page.locator(".project-page__title").inner_text() == project["client"], label
            frames = page.locator(".project-page__thumbnail")
            gallery = page.locator(".project-page__gallery img")
            assert frames.count() == len(project["gallery"]), label
            assert gallery.first.get_attribute("fetchpriority") == "high", label
            assert gallery.first.get_attribute("loading") == "eager", label
            assert gallery.evaluate_all("""images => images.every((img, i) =>
                img.srcset.endsWith('w') && img.sizes && img.decoding === 'async' &&
                (!i || (img.loading === 'lazy' && img.fetchPriority !== 'high')) &&
                img.getAttribute('width') && img.getAttribute('height') &&
                Math.abs(img.getBoundingClientRect().width - img.getBoundingClientRect().height) < 1)"""), label
            if len(project["gallery"]) > 12:
                assert gallery.count() < frames.count(), label + " offscreen images"
            assert gallery.evaluate_all(FILLED_IMAGES, ".design-frame"), label + " gallery fill"
            copy = PROJECTS_PT[project["slug"]] if pt else project
            assert page.locator(".project-page__text p").first.inner_text() == copy["tagline"], label
        if width > height and route not in ("", "about", "contact"):
            assert page.locator(f".tag-bar .tag[aria-current='page'][href^='/{route.split('/')[0]}']").count() == 1, label
        content = [header, footer, menu, ".radio__info", logs, details, *white]
        geometry(page, label, content, [
            (header, target) for target in [logs, details, artwork, *white]
        ] + [
            (target, obstruction) for target in [logs, details, artwork, *white]
            for obstruction in [strip, footer, menu]
        ] + [(details, artwork), (details, ".media-panel--open .section-icon"),
             (artwork, ".media-panel--open .section-icon"), (".log-skills__group", ".log-skills__group"),
             (".log-entries", ".log-skills"), (".log-entry", ".log-entry"),
             (".project-page__scroll", ".project-page__nav"), (".about-page__text", ".about-page__actions"), (menu, footer),
             (footer, strip), (".tag-bar .tag", ".tag-bar .tag"), (".tag-bar .tag", ".header-controls"),
             (".theme-switch", ".language-switch"), (".footer-bar .tag", ".radio")])
        contrast(page, label, TEXT, paper="/" in route or route in ("about", "contact"))
        if route in ("design", "albums"):
            page.locator(f"{artwork} img").evaluate("img => img.decode()")
        capture(page, f"{viewport}-{name}", shots)

        if route == "design/v4-oliveira":
            gallery = page.locator(".project-page__gallery img").first
            gallery.evaluate("el => el.scrollIntoView({block: 'start'})")
            page.wait_for_function("document.querySelector('.project-page__gallery img').naturalWidth > 0")
            capture(page, f"{viewport}-{name}--gallery", shots)

        if route.startswith("design/"):
            check_lightbox(page, project, pt)

        if route == "design/alves-nabuco":
            last = page.locator(".project-page__thumbnail").last
            last.scroll_into_view_if_needed()
            expect(last.locator("img")).to_have_attribute("src", re.compile(r"\.webp$"))
            last.locator("img").evaluate("img => img.decode()")

        if route in ("albums", "energy-drinks", "design"):
            records = COPY[lang].get(route.replace("-", "_"))
            buttons = page.locator(f".strip__item[data-section='{route}']")
            if records:
                assert buttons.count() == len(records), label
            else:
                assert buttons.count() == len(PROJECTS), label
                assert buttons.locator("img").evaluate_all(FILLED_IMAGES, ".strip__item"), label + " strip fill"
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
                if target.locator("img").count():
                    page.wait_for_function(f"""() => {{
                        const img = document.querySelector('{artwork} img');
                        return img?.complete && img.naturalWidth > 0;
                    }}""")
                if route == "albums":
                    assert target.locator("img").get_attribute("src").startswith("/assets/mockups/"), text
                    mockup = page.locator(f"{artwork} img")
                    assert mockup.evaluate("img => img.naturalWidth === 1600 && img.naturalHeight === 1600"), text
                    expect(mockup).to_have_css("object-fit", "contain")
                    expect(mockup).to_have_css("scale", "none")
                if route == "design":
                    assert page.locator(f"{artwork} img").evaluate_all(FILLED_IMAGES, ".design-frame"), text
                if route == "energy-drinks" and target.locator("img").count():
                    expect(page.locator(f"{artwork} img")).to_have_css("object-fit", "contain")
            if route == "design":
                frame = page.locator(f"{artwork} .design-frame").bounding_box()
                assert abs(frame["width"] - frame["height"]) < 1, label
                page.get_by_role("link", name="Abrir projeto" if pt else "Open project", exact=True).click()
                assert "/design/" in page.url, page.url
                gallery_frame = page.locator(".project-page__gallery .design-frame").first.bounding_box()
                assert abs(gallery_frame["width"] - gallery_frame["height"]) < 1, label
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
            page.keyboard.press("Tab")
            for index in range(buttons.count()):
                row = buttons.nth(index)
                row.focus()
                assert row.evaluate("el => el.matches(':focus-visible')"), label
                row.press("Enter")
                assert row.get_attribute("aria-expanded") == "true", label
                geometry(page, f"{label}/opened-{index + 1}", [logs],
                         [(logs, strip), (".log-skills__group", ".log-skills__group")])
                contrast(page, f"{label}/opened-{index + 1}", TEXT)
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
            contrast(page, f"{label}/resume", [[".resume-modal p, .resume-modal a, .resume-modal button", 4.5]], paper=True)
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
    print(f"{viewport}: {len(ROUTES) + len(PROJECTS)} routes, all album/drink/design thumbnails, project lightboxes, logs and résumé", flush=True)


def navigation(page, width, height, lang, theme, shots):
    label = f"{width}x{height}-{lang}-{theme}"
    pt = lang == "pt"
    menu = page.locator(".mobile-menu-button")
    panel = page.get_by_role("navigation", name="Menu principal" if pt else "Main menu")
    language_buttons = page.locator(".language-switch button")
    toggle = page.get_by_role("button", name="Tema claro" if pt else "Light theme")
    assert toggle.is_visible()
    assert page.locator(".tag-bar a:is([href^='/about'], [href^='/contact'])").count() == 0

    for target in ("about", "contact"):
        visit(page, "")
        link = page.locator(f".footer-bar a[href^='/{target}']")
        link.focus()
        assert link.evaluate("el => el.matches(':focus-visible')")
        link.press("Enter")
        expect(page).to_have_url(re.compile(rf"^{re.escape(BASE)}/{target}(?:\?|$)"))
        expect(link).to_have_attribute("aria-current", "page")
        page.get_by_role("button", name="Voltar" if pt else "Go back", exact=True).press("Enter")
        expect(page).to_have_url(re.compile(rf"^{re.escape(BASE)}/(?:\?|$)"))

    if (width, height) not in MENU_SIZES:
        assert not menu.is_visible()
        assert page.locator(".tag-bar nav a").count() == 7
        return

    assert not page.locator(".tag-bar nav").is_visible()
    menu.tap()
    assert panel.is_visible()
    links = panel.get_by_role("link")
    assert [urlsplit(href).path[1:] for href in links.evaluate_all("links => links.map(el => el.href)")] == MENU_ROUTES
    assert links.evaluate_all("links => links.every(el => el.getBoundingClientRect().height >= 48)")
    assert panel.locator("li").evaluate_all("""rows => rows.slice(1).every((el, i) =>
        el.getBoundingClientRect().top >= rows[i].getBoundingClientRect().bottom - 0.5)""")
    menu.press("Tab")
    assert toggle.evaluate("el => el === document.activeElement")
    for element in [toggle, *language_buttons.all()]:
        element.press("Tab")
    assert links.first.evaluate("el => el === document.activeElement")
    page.keyboard.press("Escape")
    assert not panel.is_visible() and urlsplit(page.url).path == "/"
    assert menu.evaluate("el => el === document.activeElement")

    for target in MENU_ROUTES:
        menu.tap()
        panel.locator(f"a[href^='/{target}?']").tap()
        assert urlsplit(page.url).path == f"/{target}" and not panel.is_visible(), label

    visit(page, "design")
    cdp = page.context.new_cdp_session(page)
    insets = {"top": 47, "bottom": 34, "left": 0, "right": 0} if height > width else {
        "top": 0, "bottom": 21, "left": 47, "right": 47}
    cdp.send("Emulation.setSafeAreaInsetsOverride", {"insets": insets})
    menu.tap()
    assert panel.locator("a[aria-current='page']").text_content() == "Design"
    geometry(page, f"{label}/menu", [".tag-bar", ".section-menu"],
             [(".section-menu", ".tag-bar"), (".section-menu", ".language-switch")])
    contrast(page, f"{label}/menu", TEXT + [[".section-menu a", 4.5]])
    box = panel.bounding_box()
    assert box["x"] >= insets["left"] and box["x"] + box["width"] <= width - insets["right"]
    assert box["y"] >= insets["top"] and box["y"] + box["height"] <= height - insets["bottom"]
    scrolls = panel.evaluate("el => el.scrollHeight > el.clientHeight")
    assert scrolls == (width > height), label
    capture(page, f"{label}-menu", shots)
    toggle.tap()
    assert panel.is_visible() and toggle.get_attribute("aria-pressed") == str(theme == "dark").lower()
    toggle.tap()
    assert panel.is_visible() and toggle.get_attribute("aria-pressed") == str(theme == "light").lower()
    other_language = language_buttons.first if pt else language_buttons.last
    other_language.tap()
    expected = "Main menu" if pt else "Menu principal"
    assert page.get_by_role("navigation", name=expected).is_visible()
    other_language = language_buttons.last if pt else language_buttons.first
    other_language.tap()
    page.get_by_role("button", name="Fechar menu" if pt else "Close menu").tap()
    assert not panel.is_visible()
    menu.tap()
    page.touchscreen.tap(8, height - 5)
    assert not panel.is_visible() and urlsplit(page.url).path == "/design"

    if scrolls:
        menu.tap()
        x = round(box["x"] + 40)
        swipe(cdp, x, x, round(box["y"] + box["height"] - 25), round(box["y"] + 25))
        page.wait_for_function("""() => {
          const el = document.querySelector('.section-menu');
          return el.scrollTop > 0 && el.scrollTop >= el.scrollHeight - el.clientHeight - 1;
        }""")
        assert links.last.bounding_box()["y"] + 48 <= box["y"] + box["height"] + 1
        capture(page, f"{label}-menu--scrolled", shots)
        page.keyboard.press("Escape")
        assert not panel.is_visible()

    if width == 390:
        strip = page.locator(".strip:not(.strip--hidden)")
        before = strip.evaluate("el => el.scrollLeft")
        y = round(strip.bounding_box()["y"] + 20)
        swipe(cdp, 320, 60, y)
        page.wait_for_function("before => Math.abs(document.querySelector('.strip').scrollLeft - before) > 25", arg=before)


def theme_precedence(browser):
    for system in THEMES:
        page = browser.new_page(color_scheme=system, reduced_motion="reduce")
        page.route("**/src/main.jsx*", lambda route: route.abort())
        page.goto(BASE)
        assert page.locator("#root").evaluate("el => !el.hasChildNodes()")
        assert page.locator("html").get_attribute("data-theme") == system
        assert page.locator("html").evaluate("el => getComputedStyle(el).colorScheme") == system
        assert page.locator("html").evaluate("el => getComputedStyle(el).backgroundColor") == (
            "rgb(245, 242, 237)" if system == "light" else "rgb(0, 0, 0)")
        page.unroute("**/src/main.jsx*")
        page.reload()
        page.locator(".name-intro").press("Enter")
        page.locator(".name-intro").wait_for(state="detached")
        toggle = page.get_by_role("button", name="Light theme")
        toggle.press("Space")
        opposite = "dark" if system == "light" else "light"
        assert page.evaluate("localStorage.getItem('theme')") == opposite
        page.goto(f"{BASE}/?theme={system}")
        assert page.locator("html").get_attribute("data-theme") == system
        assert page.evaluate("localStorage.getItem('theme')") == opposite
        page.goto(f"{BASE}/?theme=invalid")
        assert page.locator("html").get_attribute("data-theme") == opposite
        page.goto(BASE)
        assert page.locator("html").get_attribute("data-theme") == opposite
        page.close()
    print("Initial paint, system preference, URL override and theme persistence passed.", flush=True)


def language(browser, width, height, motion, shots):
    page = opened(browser, width, height, "about", motion)
    label = f"{width}x{height}-{motion}"
    if motion == "no-preference":
        page.wait_for_timeout(1400)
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
    assert pt.evaluate("el => el === document.activeElement")
    geometry(page, label, [".tag-bar"], [(".tag-bar", ".about-page__text")])
    assert page.get_by_role("button", name="Baixar currículo").is_visible()
    page.goto(f"{BASE}/contact?lang=en")
    assert page.locator("html").get_attribute("lang") == "en"
    page.goto(f"{BASE}/contact")
    assert page.locator("html").get_attribute("lang") == "pt-BR"
    page.goto(f"{BASE}/contact?lang=pt")
    assert page.locator("html").get_attribute("lang") == "pt-BR"
    page.close()


def radio(browser, width, height, shots, theme, ignore_https_errors=False):
    pt = width < 500
    page = opened(browser, width, height, f"about?lang={'pt' if pt else 'en'}&theme={theme}",
                  ignore_https_errors=ignore_https_errors)
    audio = page.locator("audio")
    assert audio.get_attribute("src") is None and audio.get_attribute("preload") == "none"
    play = page.get_by_role("button", name="Tocar rádio" if pt else "Play radio")
    play.tap() if pt else play.click()
    page.wait_for_function("document.querySelector('.radio').dataset.radio === 'live'", timeout=20000)
    start = audio.evaluate("a => a.currentTime")
    page.wait_for_function("start => document.querySelector('audio').currentTime > start + 1", arg=start)
    end = audio.evaluate("a => a.currentTime")
    assert audio.evaluate("a => !a.paused && ['/stream', '/radio/stream'].includes(new URL(a.currentSrc).pathname)")
    assert page.evaluate("navigator.mediaSession.metadata.title")
    slider = page.get_by_role("slider", name="Volume")
    if slider.is_visible():
        slider.press("ArrowRight")
    else:
        page.locator("main").press("ArrowUp")
    assert audio.evaluate("a => a.volume") == 0.9
    assert page.get_by_role("status").text_content().strip().startswith("Ao vivo" if pt else "Live")
    assert page.locator(".radio__dot").evaluate("el => getComputedStyle(el).animationName === 'none'")
    page.wait_for_timeout(1700)
    geometry(page, f"{width}x{height}-{theme}/radio", [".footer-bar", ".radio__info"], [(".footer-bar .tag", ".radio")])
    contrast(page, f"{width}x{height}-{theme}/radio", TEXT, paper=True)
    capture(page, f"{width}x{height}-{theme}-radio-live", shots)
    page.get_by_role("button", name="Pausar rádio" if pt else "Pause radio").click()
    assert audio.evaluate("a => a.paused && !a.hasAttribute('src')")
    page.route(re.compile(r"/stream\?"), lambda route: route.abort())
    play.click()
    page.wait_for_function("document.querySelector('.radio').dataset.radio === 'error'")
    assert page.get_by_role("status").text_content().strip().endswith("Rádio fora do ar" if pt else "Radio off air")
    assert audio.get_attribute("src") is None
    print(f"{width}x{height}-{theme}: live audio {start:.2f}s to {end:.2f}s, pause and error fallback", flush=True)
    page.close()


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--shots", type=Path)
    parser.add_argument("--radio", action="store_true", help="Check the live stream in both viewports")
    parser.add_argument("--layout", action="store_true", help="Only check scrollbars and the Albums/Design/Energy Drinks grid")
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
        if options.layout:
            layout(browser, options.shots)
            browser.close()
            if ERRORS:
                raise SystemExit("\n".join(dict.fromkeys(ERRORS)))
            raise SystemExit(print("Layout: no scrollbars, Design and Energy Drinks match Albums."))
        if options.radio:
            for width, height in (SIZES[0], SIZES[-1]):
                for theme in THEMES:
                    radio(browser, width, height, options.shots, theme, ignore_https_errors=options.radio_ignore_https_errors)
        theme_precedence(browser)
        layout(browser, None)
        for width, height in [*SIZES, *MENU_SIZES[1:]]:
            for lang in ("en", "pt"):
                for theme in THEMES:
                    intro = (f"{width}x{height}-{lang}-{theme}-intro", options.shots) if options.shots and (width, height) in SIZES else None
                    page = opened(browser, width, height, f"?lang={lang}&theme={theme}", intro_shot=intro)
                    try:
                        navigation(page, width, height, lang, theme, options.shots)
                        if (width, height) in SIZES:
                            check(page, width, height, lang, theme, options.shots)
                        else:
                            print(f"{width}x{height}-{lang}-{theme}: menu, touch and safe area", flush=True)
                    finally:
                        page.close()
                    if (width, height) in SIZES:
                        for motion in ("reduce", "no-preference"):
                            footer_page = opened(browser, width, height, f"?lang={lang}&theme={theme}", motion)
                            try:
                                footer_journey(footer_page, width, height, lang, theme, motion)
                                if lang == "en" and theme == "dark":
                                    check_media_motion(footer_page, motion, width)
                            finally:
                                footer_page.close()
            if (width, height) in SIZES:
                for motion in ("reduce", "no-preference"):
                    language(browser, width, height, motion, options.shots)
        browser.close()

    if ERRORS:
        raise SystemExit("\n".join(dict.fromkeys(ERRORS)))
    print("No clipping, collisions, contrast failures or application errors in the checked regions.")
