"""Time real route clicks locally. Run npm run build before each measurement."""
from argparse import ArgumentParser
import json
from pathlib import Path
import socket
import subprocess
import time
from urllib.request import urlopen

from playwright.sync_api import sync_playwright


PROBE = """({ trigger, destination, surface, title, image, control }) => {
  const probe = window.routeProbe = {};
  document.addEventListener('click', (event) => {
    if (!event.target.closest(trigger)) return;
    const start = performance.now();
    probe.start = start;
    let shifts = 0;
    const observer = new PerformanceObserver(list => {
      for (const entry of list.getEntries()) shifts += entry.value;
    });
    observer.observe({type: 'layout-shift'});
    const visible = (el) => {
      if (!el || !el.checkVisibility({checkVisibilityCSS: true, contentVisibilityAuto: true})) return false;
      const rect = el.getBoundingClientRect();
      const clip = el.closest('.project-page__scroll')?.getBoundingClientRect();
      if (rect.right <= 0 || rect.left >= innerWidth ||
          Math.min(rect.bottom, clip?.bottom ?? innerHeight) - Math.max(rect.top, clip?.top ?? 0) < 4) return false;
      let alpha = 1;
      for (let node = el; node; node = node.parentElement) alpha *= Number(getComputedStyle(node).opacity);
      return alpha >= 0.5;
    };
    const frame = () => {
      const ms = Math.round(performance.now() - start);
      if (location.pathname === destination && document.querySelector(surface)) {
        probe.transition ??= ms;
        if (visible(document.querySelector(title))) probe.title ??= ms;
        const img = image && document.querySelector(image);
        if (img?.complete && img.naturalWidth && visible(img)) probe.image ??= ms;
        const button = document.querySelector(control);
        if (visible(button) && !button.closest('[inert]')) {
          const r = button.getBoundingClientRect();
          if (button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) probe.interactive ??= ms;
        }
      }
      if (ms < 1700) requestAnimationFrame(frame);
      else {
        observer.disconnect();
        probe.cls = Number(shifts.toFixed(4));
        const resources = performance.getEntriesByType('resource').filter(r =>
          destination.startsWith('/design/') ? new URL(r.name).pathname.startsWith('/assets' + destination + '/') :
          r.startTime >= start - 25);
        const images = resources.filter(r => /assets\\/design\\//.test(r.name) && /\\/\\d{2}(?:-\\d+)?\\./.test(r.name));
        probe.galleryRequests = images.length;
        probe.galleryBytes = images.reduce((sum, resource) => sum + resource.encodedBodySize, 0);
        probe.originalRequests = images.filter(r => r.name.endsWith('.jpg')).length;
        probe.done = true;
      }
    };
    requestAnimationFrame(frame);
  }, {capture: true});
}"""

DESIGN_TRIGGER = '.media-panel--open .item-view'
DESTINATIONS = {
    "design": (".media-panel--design.media-panel--open", ".media-panel--design .item-details h2",
               ".media-panel--design .item-view img", ".media-panel--design .project-link"),
    "coding": (".log-page--coding.log-page--open", ".log-page--coding .log-entry__head",
               None, ".log-page--coding button.log-entry__head"),
    "experience": (".log-page--experience.log-page--open", ".log-page--experience .log-entry__head",
                   None, ".log-page--experience button.log-entry__head"),
}
ROUTES = ("design/v4-oliveira", "design/alves-nabuco", *DESTINATIONS)


def measure(page, base, route, mobile, shot):
    project = route.startswith("design/")
    page.goto(f"{base}/{'design' if project else ''}", wait_until="domcontentloaded")
    page.locator(".name-intro").press("Enter")
    page.locator(".name-intro").wait_for(state="detached")
    page.evaluate("document.fonts.ready")
    if project:
        slug = route.split("/")[1]
        if slug == "alves-nabuco":
            page.get_by_role("button", name="Alves & Nabuco", exact=True).click()
        trigger = DESIGN_TRIGGER
        surface, title, image, control = (
            ".white-page--open", ".project-page__title",
            ".project-page__thumbnail img", ".project-page__back")
    else:
        if mobile:
            page.locator(".mobile-menu-button").tap()
        trigger = f'{"#section-menu" if mobile else ".menu-line__text"} a[href="/{route}"]'
        surface, title, image, control = DESTINATIONS[route]
    target = page.locator(trigger)
    if project:
        page.wait_for_function("document.querySelector('.media-panel--open .item-view img')?.naturalWidth > 0")
    target.wait_for()
    page.evaluate(PROBE, dict(trigger=trigger, destination=f"/{route}", surface=surface,
                              title=title, image=image, control=control))
    if mobile:
        target.tap()
    else:
        target.click()
    page.wait_for_function("window.routeProbe.done")
    result = page.evaluate("window.routeProbe")
    assert all(key in result for key in ("transition", "title", "interactive")), result
    if shot:
        page.screenshot(path=shot.with_suffix(".png"))
    if project:
        thumbnail = page.locator(".project-page__thumbnail").first
        thumbnail.scroll_into_view_if_needed()
        page.wait_for_function("document.querySelector('.project-page__thumbnail img')?.naturalWidth > 0")
        if shot and "image" not in result:
            page.screenshot(path=shot.with_name(shot.name + "-galeria").with_suffix(".png"))
    return result


def main():
    args = ArgumentParser()
    args.add_argument("phase", choices=["antes", "depois"])
    args.add_argument("--runs", type=int, default=2)
    args.add_argument("--shots", type=Path, default=Path("shots/r6"))
    args.add_argument("--routes", nargs="+", choices=ROUTES, default=ROUTES)
    options = args.parse_args()
    options.shots.mkdir(parents=True, exist_ok=True)
    for port in range(3401, 3501):
        with socket.socket() as probe:
            try:
                probe.bind(("127.0.0.1", port))
            except OSError:
                continue
            break
    else:
        raise RuntimeError("No free preview port")
    preview = f"http://127.0.0.1:{port}"
    with subprocess.Popen(["node", "node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port",
                           str(port), "--strictPort"], stdout=subprocess.DEVNULL) as server:
        print(f"Preview {preview} PID {server.pid}", flush=True)
        try:
            for _ in range(50):
                try:
                    with urlopen(preview, timeout=1):
                        break
                except OSError:
                    if server.poll() is not None:
                        raise RuntimeError("Preview stopped")
                    time.sleep(0.1)
            results = []
            with sync_playwright() as p:
                browser = p.chromium.launch(args=["--enable-unsafe-swiftshader"])
                for env, base in [("dev", "http://localhost:3400"), ("prod", preview)]:
                    for mobile in (False, True):
                        width, height = (390, 844) if mobile else (1440, 900)
                        device = "mobile" if mobile else "desktop"
                        for route in options.routes:
                            for run in range(options.runs):
                                page = browser.new_page(viewport={"width": width, "height": height}, is_mobile=mobile,
                                                        has_touch=mobile, device_scale_factor=3 if mobile else 1,
                                                        color_scheme="dark")
                                page.route_web_socket("ws://localhost:3400/**", lambda _ws: None)
                                if mobile:
                                    page.context.new_cdp_session(page).send("Emulation.setCPUThrottlingRate", {"rate": 4})
                                name = f"{options.phase}-{env}-{device}-{route.replace('/', '-')}"
                                shot = options.shots / name if run == 0 else None
                                result = dict(env=env, device=device, route=route, run=run + 1,
                                              **measure(page, base, route, mobile, shot))
                                results.append(result)
                                page.close()
                                print(json.dumps(result), flush=True)
                                (options.shots / f"{options.phase}.json").write_text(json.dumps(results, indent=2))
                browser.close()
        finally:
            server.terminate()
            server.wait(timeout=10)


if __name__ == "__main__":
    main()
