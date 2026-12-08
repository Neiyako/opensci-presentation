import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const out = {};
for (const [name,url] of [['gallery','http://127.0.0.1:4173/gallery.html'],['robotics','http://127.0.0.1:4173/examples/robotics/#planning']]) {
  const page = await browser.newPage({ viewport:{width:1440,height:900} });
  const errors=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon')) errors.push(m.text())});
  await page.goto(url,{waitUntil:'networkidle'}); await page.waitForTimeout(2000);
  out[name]=await page.evaluate(()=>({cards:document.querySelectorAll('.mg-card').length, ready:document.querySelector('.deck')?.getAttribute('data-ready'), canvases:document.querySelectorAll('canvas').length}));
  out[name].errors=errors.slice(0,4);
  await page.close();
}
console.log(JSON.stringify(out,null,1));
await browser.close();
