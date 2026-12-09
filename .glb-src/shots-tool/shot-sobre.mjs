import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"] });
for (const [n,w,h] of [["sobre-desktop",1440,900],["sobre-mobile",390,844]]) {
  const c = await b.newContext({ viewport:{width:w,height:h}, deviceScaleFactor: w>800?1:2 });
  const p = await c.newPage(); const logs=[];
  p.on("pageerror", e=>logs.push(String(e)));
  await p.goto("http://localhost:3412/sobre",{waitUntil:"networkidle"});
  await p.waitForTimeout(5000);
  await p.screenshot({path:`docs/shots/${n}.png`, fullPage: w<800});
  console.log(n, await p.evaluate(()=>document.querySelector(".sobre__panel")&&getComputedStyle(document.querySelector(".sobre__panel")).backdropFilter), logs.join("|"));
  await c.close();
}
await b.close();
