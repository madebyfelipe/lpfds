import { chromium } from "playwright-core";
const b=await chromium.launch({channel:"chrome",headless:true,args:["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"]});
for(const [n,w,h] of [["A2-desktop",1440,900],["A2-mobile",390,844]]){
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1}); const p=await c.newPage();
 await p.goto("http://localhost:3412/",{waitUntil:"load"}); await p.waitForTimeout(8000);
 await p.screenshot({path:`docs/shots/${n}.png`}); console.log(n,"ok");
}
await b.close();
