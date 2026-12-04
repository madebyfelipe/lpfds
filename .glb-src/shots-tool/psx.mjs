import { chromium } from "playwright-core";
const U=`http://localhost:${process.env.PORT_SHOT}/`;
const b=await chromium.launch({channel:"chrome",headless:true,args:["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"]});
for(const [n,w,h] of [["psx-desktop",1440,900],["psx-mobile",390,844]]){
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:w>800?1:2}); const p=await c.newPage(); const logs=[];
 p.on("pageerror",e=>logs.push(String(e)));
 await p.goto(U,{waitUntil:"load"}); await p.waitForTimeout(4000);
 await p.screenshot({path:`docs/shots/${n}.png`});
 const ov=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 console.log(n,"overflow",ov,"errors",logs.length, logs[0]??"");
 if(n==="psx-desktop"){ const it=p.locator("a[href='#sobre']").first(); await it.hover(); await p.waitForTimeout(900); await p.screenshot({path:"docs/shots/psx-hover.png"}); }
}
await b.close();
