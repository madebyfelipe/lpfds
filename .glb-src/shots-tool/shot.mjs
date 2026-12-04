// Capturas da home em 1440x900 e 390x844 (Chrome com GPU, headless).
// Uso: node shot.mjs <pasta-saida> [hover|dark|noscene]
import { chromium } from "playwright-core";

const URL = `http://localhost:${process.env.PORT_SHOT ?? 3411}/`;
const OUT = process.argv[2] ?? "docs/shots";
const MODE = process.argv[3] ?? "";

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: MODE === "nogl" ? ["--disable-webgl", "--disable-3d-apis"] : ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]
});
for (const [name, w, h] of [["home-desktop", 1440, 900], ["home-mobile", 390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w > 800 ? 1 : 2 });
  const page = await ctx.newPage();
  const logs = [];
  page.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => logs.push(`pageerror: ${e}`));
  if (MODE.includes("dark")) await page.addInitScript(() => localStorage.setItem("mbf-theme", "dark"));
  await page.goto(URL, { waitUntil: "networkidle" });
  if (MODE !== "nogl") await page.waitForSelector("canvas", { timeout: 15000 });
  await page.waitForTimeout(6000);
  if (MODE === "hover") {
    await page.hover(".hub-item >> nth=0");
    await page.waitForTimeout(800);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const scene = await page.evaluate(() => {
    const s = document.querySelector(".hub__scene");
    return `${s.dataset.mode}/${s.dataset.ready}`;
  });
  const suffix = MODE ? `-${MODE}` : "";
  if (MODE.startsWith("noscene")) {
    // Só a cena, sem o HTML por cima: vira a imagem estática do fallback.
    await page.addStyleTag({ content: ".hub__top,.hub__main,.hub__caption{visibility:hidden!important}" });
    await page.locator(".hub__scene").screenshot({ path: `${OUT}/${name}${suffix}.png` });
  } else {
    await page.screenshot({ path: `${OUT}/${name}${suffix}.png` });
  }
  console.log(name, "overflow-x:", overflow, "scene:", scene);
  for (const l of logs) if (/error|warn/i.test(l)) console.log("   ", l.slice(0, 300));
  await ctx.close();
}
await browser.close();
