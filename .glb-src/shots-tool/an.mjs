import { chromium } from "playwright-core";
const b=await chromium.launch({channel:"chrome",headless:true,args:["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"]});
for(const [n,w,h,m] of [["an-desktop",1440,900,false],["an-mobile",390,844,true]]){
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:m?2:1,hasTouch:m,isMobile:m}); const p=await c.newPage(); const er=[];
 p.on("pageerror",e=>er.push(String(e)));
 await p.goto("http://localhost:3412/",{waitUntil:"load"});
 await p.waitForTimeout(600); await p.screenshot({path:`docs/shots/${n}-intro.png`});
 await p.waitForTimeout(7000); await p.screenshot({path:`docs/shots/${n}.png`});
 if(!m){ await p.mouse.move(520,380); await p.waitForTimeout(500); await p.mouse.move(980,520,{steps:12}); await p.waitForTimeout(1200); await p.screenshot({path:`docs/shots/${n}-hover.png`}); }
 console.log(n,"errors",er.length,er[0]??"", "overflow",await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth));
}
await b.close();
