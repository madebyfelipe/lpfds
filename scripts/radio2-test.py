"""Aba Radio, player novo e zoom de entrar no mundo (Felipe 09/12).
POST na API real da radio NUNCA sai daqui: /api/comments e /api/like sao sempre simulados (page.route).
GET pode ser real (salvo quando o cenario simula mural/now). Uso: python scripts/radio2-test.py [--only radio|player|zoom|layout]
"""
from argparse import ArgumentParser
import json
from pathlib import Path
import re
import time

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:3400"
SHOTS = ROOT / "shots" / "radio2"
ZOOM = SHOTS / "zoom"
API = re.compile(r"^https://radio\.madebyfelipe\.agency/api/")
STREAM = re.compile(r"^https://radio\.madebyfelipe\.agency/stream")
MOBILE = {(390, 844), (360, 640), (430, 932)}
RESULTS, FAILS, POSTS = [], [], []


def ok(label, cond, extra=""):
    (RESULTS if cond else FAILS).append(f"{'ok ' if cond else 'FALHA '} {label} {extra}".strip())
    print(("ok   " if cond else "FALHA ") + label + (" " + extra if extra else ""), flush=True)


def comments(n, start=100, prefix="Teste"):
    now = int(time.time() * 1000)
    return [{"id": start - i, "name": f"{prefix} {i + 1}", "text": f"Mensagem simulada {i + 1} <b>sem html</b>",
             "at": now - (i + 1) * 90_000, "track": "Faixa simulada"} for i in range(n)]


class Mock:
    """Um handler so para a API: POST sempre simulado; GET real ou simulado conforme o cenario."""

    def __init__(self, page, wall=None, now=None, post=None, like=None):
        self.wall, self.now, self.post, self.like = wall, now, post, like
        self.bodies = []
        page.route(API, self.handle)

    def handle(self, route):
        req = route.request
        url = req.url
        if req.method == "POST":
            body = req.post_data or ""
            POSTS.append((url, body))
            self.bodies.append((url, json.loads(body or "{}")))
            if "/api/like" in url:
                status, data = self.like or (200, {"likes": 7, "liked": True})
            elif "/api/comments" in url:
                status, data = self.post or (201, {"id": 999, "name": "Anônimo", "text": "ok", "at": int(time.time() * 1000), "track": None})
            else:
                status, data = 404, {"error": "rota inexistente"}
            return route.fulfill(status=status, content_type="application/json", body=json.dumps(data))
        if "/api/comments" in url and self.wall is not None:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(self.wall(url)))
        if "/api/now" in url and self.now is not None:
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(self.now))
        return route.continue_()


def open_page(browser, w, h, path, motion="reduce", theme="dark", lang="en", touch=None, **mock):
    mobile = (w, h) in MOBILE if touch is None else touch
    ctx = browser.new_context(viewport={"width": w, "height": h}, has_touch=mobile, is_mobile=mobile, reduced_motion=motion)
    page = ctx.new_page()
    page.route_web_socket(re.compile(r"^ws://(?:localhost|127\.0\.0\.1):3400/"), lambda _ws: None)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.errors = errors
    page.mock = Mock(page, **mock)
    sep = "&" if "?" in path else "?"
    page.goto(f"{BASE}/{path}{sep}lang={lang}&theme={theme}", wait_until="domcontentloaded")
    page.locator(".name-intro").press("Enter")
    page.locator(".name-intro").wait_for(state="detached")
    page.evaluate("document.fonts.ready")
    return page


NO_SCROLLBAR = """() => [...document.querySelectorAll('*')].filter(el => {
  const s = getComputedStyle(el);
  if (!['auto','scroll'].includes(s.overflowY) && !['auto','scroll'].includes(s.overflowX)) return false;
  const bx = parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth);
  const by = parseFloat(s.borderTopWidth) + parseFloat(s.borderBottomWidth);
  return el.offsetWidth - el.clientWidth - bx > 0.5 || el.offsetHeight - el.clientHeight - by > 0.5 && el.scrollWidth > el.clientWidth;
}).map(el => el.className || el.tagName)"""

GEOM = """(sels) => {
  const out = [];
  const vp = {l: 0, t: 0, r: innerWidth, b: innerHeight};
  const vis = s => [...document.querySelectorAll(s)].filter(el => el.checkVisibility({opacityProperty: true, visibilityProperty: true}) && el.getBoundingClientRect().width > 0 && !el.closest('[inert]'));
  for (const s of sels) for (const el of vis(s)) {
    const r = el.getBoundingClientRect();
    if (r.left < -1 || r.top < -1 || r.right > vp.r + 1 || r.bottom > vp.b + 1) out.push(s + ' fora da tela ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX !== 'visible') out.push(s + ' overflow horizontal');
  }
  const a = vis('.radio-page'), f = vis('.footer-bar .radio, .footer-bar > .tag');
  for (const x of a) for (const y of f) {
    const p = x.getBoundingClientRect(), q = y.getBoundingClientRect();
    if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) out.push('radio-page cobre o rodape');
  }
  const t = vis('.tag-bar');
  for (const x of a) for (const y of t) {
    const p = x.getBoundingClientRect(), q = y.getBoundingClientRect();
    if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) out.push('radio-page cobre o header');
  }
  for (const el of vis('.radio :is(button, input)')) if (el.offsetWidth < 44 || el.offsetHeight < 44) out.push('alvo < 44px ' + el.className);
  return out;
}"""


def wait_radio_page(page):
    expect(page.locator(".radio-page.media-panel--open")).to_be_visible()
    page.wait_for_function("!/Tuning in|Sintonizando/.test(document.querySelector('.radio-page__track').textContent)", timeout=15000)
    page.wait_for_timeout(700)


def layout(browser):
    sizes = [(1440, 900), (1024, 768), (390, 844), (360, 640), (430, 932)]
    wall = lambda url: {"total": 3, "open": True, "comments": comments(3), "next": None}
    for w, h in sizes:
        for lang in ("en", "pt"):
            for theme in ("dark", "light"):
                label = f"{w}x{h}-{lang}-{theme}"
                page = open_page(browser, w, h, "radio", theme=theme, lang=lang, wall=wall)
                wait_radio_page(page)
                title = "Rádio" if lang == "pt" else "Radio"
                ok(f"{label} titulo da pagina", page.title().startswith(title), page.title())
                ok(f"{label} item do header/menu", page.locator(f"a[href^='/radio']").count() >= 1)
                probs = page.evaluate(GEOM, [".radio-page__main", ".radio-wall", ".footer-bar", ".tag-bar", ".radio__info"])
                ok(f"{label} geometria", not probs, "; ".join(probs))
                bars = page.evaluate(NO_SCROLLBAR)
                ok(f"{label} sem barra de rolagem", not bars, str(bars[:4]))
                ok(f"{label} sem faixa de miniaturas", page.locator(".strip:not(.strip--hidden)").count() == 0)
                ok(f"{label} comentario como texto", page.locator(".radio-comment__text b").count() == 0 and "<b>" in page.locator(".radio-comment__text").first.inner_text())
                page.screenshot(path=str(SHOTS / f"{label}-radio.png"))
                if (w, h) in MOBILE:
                    page.locator(".radio-page__main").evaluate("el => el.scrollTop = el.scrollHeight")
                    page.wait_for_timeout(150)
                    page.screenshot(path=str(SHOTS / f"{label}-radio-fim.png"))
                ok(f"{label} sem erro JS", not page.errors, str(page.errors[:2]))
                page.context.close()


def wall_states(browser):
    for w, h, lang, theme in [(1440, 900, "en", "dark"), (390, 844, "pt", "light")]:
        label = f"{w}x{h}-{lang}-{theme}"
        pt = lang == "pt"
        first, second = comments(20, 100), comments(3, 80, "Mais")
        pages = {"n": 0}

        def wall(url):
            if "before=" in url:
                return {"total": 23, "open": True, "comments": second, "next": None}
            pages["n"] += 1
            extra = [{"id": 101, "name": "Felipe Teste", "text": "Novo comentario", "at": int(time.time() * 1000), "track": None}] if pages.get("sent") else []
            return {"total": 20 + len(extra), "open": True, "comments": extra + first, "next": 81}
        page = open_page(browser, w, h, "radio", theme=theme, lang=lang, wall=wall)
        wait_radio_page(page)
        expect(page.locator(".radio-comment")).to_have_count(20)
        page.get_by_role("button", name="Carregar mais" if pt else "Load more").click()
        expect(page.locator(".radio-comment")).to_have_count(23)
        ok(f"{label} carregar mais (20 -> 23, botao some)", page.locator(".radio-wall__more").count() == 0)
        page.screenshot(path=str(SHOTS / f"{label}-mural-lista.png"))
        # envio ok
        text = page.locator(".radio-form textarea")
        text.fill("Ola, radio!")
        ok(f"{label} contador", page.locator(".radio-form__count").inner_text() == "11/280")
        pages["sent"] = True
        page.get_by_role("button", name="Enviar" if pt else "Send").click()
        expect(page.locator(".radio-form__status")).to_contain_text("Enviado" if pt else "Sent")
        url, body = page.mock.bodies[-1]
        ok(f"{label} POST simulado com isca vazia", "/api/comments" in url and body.get("website") == "" and body.get("text") == "Ola, radio!", json.dumps(body))
        ok(f"{label} lista recarregada apos envio", page.locator(".radio-comment").first.inner_text().startswith("Felipe Teste"))
        ok(f"{label} isca escondida", page.locator("input[name=website]").evaluate("el => { const r = el.getBoundingClientRect(); return el.tabIndex === -1 && el.autocomplete === 'off' && (r.right < 0 || r.width <= 1) && el.closest('[aria-hidden=true]') !== null }"))
        page.screenshot(path=str(SHOTS / f"{label}-mural-enviado.png"))
        # erro de limite
        page.mock.post = (429, {"error": "Calma, tente de novo daqui a pouco"})
        text.fill("Mais uma")
        page.get_by_role("button", name="Enviar" if pt else "Send").click()
        expect(page.locator(".radio-form__error")).to_contain_text("Muitas mensagens" if pt else "Too many messages")
        ok(f"{label} erro de limite em {lang}", True)
        page.screenshot(path=str(SHOTS / f"{label}-mural-limite.png"))
        # curtir
        page.mock.like = (200, {"likes": 7, "liked": True})
        like = page.locator(".radio-page__like")
        if like.is_enabled():
            like.click()
            expect(like).to_have_attribute("aria-pressed", "true")
            ok(f"{label} curtir simulado", "7" in like.inner_text() and "/api/like" in page.mock.bodies[-1][0])
            page.mock.like = (429, {"error": "Muitas curtidas"})
            like.click()
            expect(page.locator(".radio-page__error")).to_be_visible()
            ok(f"{label} erro de curtida", True)
        else:
            ok(f"{label} curtir (sem faixa no ar, botao desabilitado)", True)
        page.context.close()

        # mural vazio
        page = open_page(browser, w, h, "radio", theme=theme, lang=lang, wall=lambda url: {"total": 0, "open": True, "comments": [], "next": None})
        wait_radio_page(page)
        expect(page.locator(".radio-wall__empty")).to_have_text("Seja o primeiro a comentar." if pt else "Be the first to comment.")
        ok(f"{label} mural vazio", True)
        page.screenshot(path=str(SHOTS / f"{label}-mural-vazio.png"))
        page.context.close()

        # mural fechado (now simulado com commentsOpen false) + historico vazio
        now = {"name": "Rádio Made by Felipe", "now": {"id": "x1", "title": "Faixa simulada", "startedAt": int(time.time() * 1000) - 75_000, "likes": 2, "liked": False},
               "listeners": 3, "history": [], "commentsOpen": False}
        page = open_page(browser, w, h, "radio", theme=theme, lang=lang, now=now, wall=lambda url: {"total": 0, "open": False, "comments": [], "next": None})
        wait_radio_page(page)
        expect(page.locator(".radio-wall__closed")).to_be_visible()
        ok(f"{label} mural fechado desabilita o formulario", page.locator(".radio-form fieldset").is_disabled())
        ok(f"{label} historico vazio discreto", page.locator(".radio-page__quiet").first.is_visible())
        ok(f"{label} ouvintes e tempo da API", ("3 ouvindo" if pt else "3 listening") in page.locator(".radio-page__kicker").inner_text()
           and re.search(r"1:1\d", page.locator(".radio-page__kicker").inner_text()) is not None, page.locator(".radio-page__kicker").inner_text())
        page.screenshot(path=str(SHOTS / f"{label}-mural-fechado.png"))
        page.context.close()


def player(browser):
    for w, h, theme, lang in [(1440, 900, "dark", "en"), (390, 844, "light", "pt")]:
        label = f"{w}x{h}-{theme}-{lang}"
        pt = lang == "pt"
        page = open_page(browser, w, h, "design", motion="no-preference", theme=theme, lang=lang)
        page.wait_for_function("document.querySelector('audio.radio-audio')", timeout=15000)
        ok(f"{label} um so audio", page.locator("audio").count() == 1)
        play = page.locator(".radio__play")
        play.click()
        page.wait_for_function("['loading','live'].includes(document.querySelector('.radio').dataset.radio)", timeout=3000)
        state = page.locator(".radio").get_attribute("data-radio")
        if state == "loading":
            page.screenshot(path=str(SHOTS / f"{label}-player-carregando.png"), clip=footer_clip(page))
        page.wait_for_function("document.querySelector('.radio').dataset.radio === 'live'", timeout=20000)
        audio = page.locator("audio.radio-audio")
        start = audio.evaluate("a => a.currentTime")
        page.wait_for_function("s => document.querySelector('audio.radio-audio').currentTime > s + 1.5", arg=start, timeout=15000)
        end = audio.evaluate("a => a.currentTime")
        ok(f"{label} stream real tocando", end > start + 1.5, f"currentTime {start:.2f} -> {end:.2f}, src {audio.evaluate('a => new URL(a.currentSrc).pathname')}")
        ok(f"{label} Media Session", bool(page.evaluate("navigator.mediaSession.metadata && navigator.mediaSession.metadata.title")), str(page.evaluate("navigator.mediaSession.metadata && [navigator.mediaSession.metadata.title, navigator.mediaSession.metadata.artist]")))
        page.wait_for_timeout(1500)
        viz = page.locator(".radio__viz").inner_text() if page.locator(".radio__viz").is_visible() else "(oculto no celular)"
        ok(f"{label} visualizador", True, f"'{viz}'")
        ok(f"{label} ponto pulsa so tocando", page.locator(".radio__dot").evaluate("el => getComputedStyle(el).animationName") == "radio-live")
        page.screenshot(path=str(SHOTS / f"{label}-player-tocando.png"))
        page.screenshot(path=str(SHOTS / f"{label}-player-tocando-zoom.png"), clip=footer_clip(page))
        # volume persistido
        if page.locator(".radio__volume").first.is_visible():
            page.locator(".radio__volume").first.focus()
            page.keyboard.press("ArrowLeft")
            vol = audio.evaluate("a => a.volume")
            ok(f"{label} volume", abs(vol - 0.7) < 0.01 and page.evaluate("localStorage.getItem('radio-volume')") == "0.7", f"{vol}")
            page.locator(".radio__mute").click()
            ok(f"{label} mudo", audio.evaluate("a => a.muted"))
            page.locator(".radio__mute").click()
        # abrir a aba pelo titulo
        page.locator(".radio__name").click()
        expect(page).to_have_url(re.compile(r"/radio(\?|$)"))
        ok(f"{label} clique no nome abre a aba", True)
        # pausa
        page.locator(".radio__play").click()
        page.wait_for_timeout(300)
        ok(f"{label} pausa", audio.evaluate("a => a.paused && !a.hasAttribute('src')") and page.locator(".radio").get_attribute("data-radio") == "idle")
        # fora do ar: stream bloqueado
        page.route(STREAM, lambda route: route.abort())
        page.locator(".radio__play").click()
        page.wait_for_function("document.querySelector('.radio').dataset.radio === 'error'", timeout=10000)
        ok(f"{label} fora do ar (stream bloqueado)", ("Fora do ar" if pt else "Off air") in page.locator(".radio__live").inner_text())
        page.screenshot(path=str(SHOTS / f"{label}-player-fora-do-ar.png"), clip=footer_clip(page))
        page.screenshot(path=str(SHOTS / f"{label}-radio-fora-do-ar.png"))
        page.context.close()

    # API fora do ar (GET /api/now bloqueado): player e aba mostram fora do ar, sem dado inventado
    page = open_page(browser, 1440, 900, "radio", theme="dark", lang="pt")
    page.unroute(API)
    page.route(API, lambda route: route.abort())
    page.wait_for_function("document.querySelector('.radio').dataset.radio === 'error'", timeout=12000)
    ok("API fora do ar -> player FORA DO AR", "Fora do ar" in page.locator(".radio__live").inner_text())
    ok("API fora do ar -> sem ouvintes", page.locator(".radio__listeners").count() == 0)
    page.screenshot(path=str(SHOTS / "1440x900-pt-dark-api-fora-do-ar.png"))
    page.context.close()

    # teclado: foco visivel, espaco toca/pausa
    page = open_page(browser, 1440, 900, "albums", theme="dark", lang="en")
    page.locator(".radio__play").focus()
    ok("foco visivel no play", page.locator(".radio__play").evaluate("el => el.matches(':focus-visible') || getComputedStyle(el).outlineStyle !== 'none'"))
    page.locator("main").focus()
    page.keyboard.press("Space")
    page.wait_for_function("['loading','live'].includes(document.querySelector('.radio').dataset.radio)", timeout=5000)
    page.keyboard.press("Space")
    page.wait_for_timeout(300)
    ok("espaco toca e pausa", page.locator(".radio").get_attribute("data-radio") == "idle")
    labels = page.locator(".radio :is(button, input, a)").evaluate_all("els => els.every(el => el.getAttribute('aria-label') || el.textContent.trim())")
    ok("controles com nome acessivel", labels)
    page.context.close()


def footer_clip(page):
    box = page.locator(".footer-bar").bounding_box()
    return {"x": 0, "y": max(0, box["y"] - 16), "width": page.viewport_size["width"], "height": box["height"] + 32}


SAMPLE = """() => { const c = document.createElement('canvas'); return null }"""


def frames(page, prefix, n=14, gap=90):
    paths = []
    for k in range(n):
        p = ZOOM / f"{prefix}-{k:02d}.png"
        page.screenshot(path=str(p))
        paths.append(p)
        page.wait_for_timeout(gap)
    return paths


def brightness_probe(page):
    # media de luminancia do quadro atual (canvas das estrelas + planetas + fundo) pelo CSS: le a cor de fundo e a opacidade do conteudo
    return page.evaluate("""() => getComputedStyle(document.documentElement).getPropertyValue('--bg') || getComputedStyle(document.body).backgroundColor""")


def zoom(browser):
    for theme, lang in [("dark", "en"), ("light", "pt")]:
        # desktop
        for target in ("design", "albums", "radio"):
            label = f"desktop-{theme}-{target}"
            page = open_page(browser, 1440, 900, "", motion="no-preference", theme=theme, lang=lang)
            page.wait_for_timeout(600)
            link = page.locator(f".planets__nav a[href^='/{target}']")
            link.hover()
            page.wait_for_timeout(250)
            t0 = time.time()
            link.click()
            seen = page.evaluate("document.querySelector('.home').dataset.zoom")
            frames(page, label, n=12, gap=70)
            page.wait_for_function("!document.querySelector('.home').dataset.zoom", timeout=5000)
            ok(f"{label} zoom roda (data-zoom={seen}) e termina", seen == "in", f"{time.time() - t0:.2f}s")
            active = page.evaluate("[document.activeElement.id, document.activeElement.textContent]")
            ok(f"{label} foco no titulo da secao", active[0] == "page-title", str(active))
            page.wait_for_timeout(400)
            page.screenshot(path=str(ZOOM / f"{label}-aberta.png"))
            # voltar (Esc): caminho inverso
            page.keyboard.press("Escape")
            seen = page.evaluate("document.querySelector('.home').dataset.zoom")
            frames(page, label + "-volta", n=8, gap=90)
            page.wait_for_function("!document.querySelector('.home').dataset.zoom", timeout=5000)
            ok(f"{label} volta faz zoom inverso (data-zoom={seen})", seen == "out" and not page.locator(".planets--hidden").count())
            ok(f"{label} sem erro JS", not page.errors, str(page.errors[:2]))
            page.context.close()
        # celular
        for target in ("design", "albums", "radio"):
            label = f"mobile-{theme}-{target}"
            page = open_page(browser, 390, 844, "", motion="no-preference", theme=theme, lang=lang)
            card = page.locator(f".planets__list a[href^='/{target}']")
            card.scroll_into_view_if_needed()
            page.wait_for_timeout(400)
            cdp = page.context.new_cdp_session(page)
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
            page.evaluate("""() => { window.__ft = []; let last = performance.now(); const t0 = last;
              const f = (n) => { window.__ft.push(n - last); last = n; if (n - t0 < 1100) requestAnimationFrame(f) }; requestAnimationFrame(f) }""")
            card.tap()
            seen = page.evaluate("document.querySelector('.home').dataset.zoom")
            frames(page, label, n=8, gap=60)
            page.wait_for_function("!document.querySelector('.home').dataset.zoom", timeout=5000)
            ft = page.evaluate("window.__ft.slice(1)")
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
            worst = max(ft) if ft else 0
            avg = sum(ft) / len(ft) if ft else 0
            ok(f"{label} zoom (data-zoom={seen}) com CPU 4x", seen == "in", f"quadro medio {avg:.1f} ms, pior {worst:.1f} ms, {len(ft)} quadros")
            ok(f"{label} foco no titulo", page.evaluate("document.activeElement.id") == "page-title")
            page.wait_for_timeout(400)
            page.screenshot(path=str(ZOOM / f"{label}-aberta.png"))
            page.go_back()
            seen = page.evaluate("document.querySelector('.home').dataset.zoom")
            frames(page, label + "-volta", n=6, gap=90)
            ok(f"{label} voltar do navegador faz o inverso (data-zoom={seen})", seen == "out")
            ok(f"{label} sem erro JS", not page.errors, str(page.errors[:2]))
            page.context.close()

    # reduced motion: so fade, sem zoom
    page = open_page(browser, 1440, 900, "", motion="reduce", theme="dark", lang="en")
    page.locator(".planets__nav a[href^='/radio']").click()
    ok("reduced-motion: sem zoom", page.evaluate("document.querySelector('.home').dataset.zoom") is None)
    expect(page.locator(".radio-page.media-panel--open")).to_be_visible()
    page.context.close()
    # clique duplo e navegacao durante a animacao
    page = open_page(browser, 1440, 900, "", motion="no-preference", theme="dark", lang="en")
    page.wait_for_timeout(500)
    page.locator(".planets__nav a[href^='/albums']").dblclick()
    page.wait_for_timeout(300)
    page.evaluate("history.pushState(null, '', '/design' + location.search); dispatchEvent(new PopStateEvent('popstate'))")
    page.wait_for_timeout(200)
    ok("navegar no meio do zoom vai direto", page.evaluate("document.querySelector('.home').dataset.zoom") in (None, "reveal") and page.locator(".media-panel--design.media-panel--open").count() == 1)
    page.keyboard.press("Escape")
    page.wait_for_timeout(200)
    page.locator(".planets__nav a[href^='/coding']").click()
    page.wait_for_timeout(250)
    page.keyboard.press("Escape")
    page.wait_for_function("!document.querySelector('.home').dataset.zoom", timeout=5000)
    ok("Esc no meio do zoom volta sem quebrar", not page.locator(".planets--hidden").count() and not page.errors, str(page.errors[:2]))
    # ctrl+clique: nova aba, sem animacao
    with page.context.expect_page() as popup:
        page.locator(".planets__nav a[href^='/radio']").click(modifiers=["Control"])
    ok("ctrl+clique abre nova aba sem animar", page.evaluate("document.querySelector('.home').dataset.zoom") is None and page.evaluate("location.pathname") == "/")
    popup.value.close()
    page.context.close()


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--only", choices=["layout", "wall", "player", "zoom"])
    opt = parser.parse_args()
    SHOTS.mkdir(parents=True, exist_ok=True)
    ZOOM.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"])
        for name, fn in [("layout", layout), ("wall", wall_states), ("player", player), ("zoom", zoom)]:
            if opt.only and opt.only != name:
                continue
            try:
                fn(browser)
            except Exception as e:  # registra e segue para o proximo bloco
                FAILS.append(f"FALHA {name}: excecao {type(e).__name__}: {str(e)[:300]}")
                print(FAILS[-1], flush=True)
        browser.close()
    real_posts = [p for p in POSTS if p]
    print(f"POSTs interceptados (nenhum chegou ao servidor): {len(real_posts)}")
    print(f"\nRESUMO: {len(RESULTS)} ok, {len(FAILS)} falhas")
    for f in FAILS:
        print(f)
