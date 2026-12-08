import { chromium } from 'playwright';
const browser = await chromium.launch();
const out = {};

// gallery with reduced motion at load
{
  const errors=[]; const page = await browser.newPage({ viewport:{width:1440,height:900}, reducedMotion:'reduce' });
  page.on('pageerror',e=>errors.push('pageerror '+String(e)));
  page.on('console',m=>{ if(m.type()==='error') errors.push('console '+m.text()); });
  await page.goto('http://127.0.0.1:5173/gallery.html', { waitUntil:'networkidle' });
  await page.waitForTimeout(1200);
  await page.evaluate(()=>{ for (const b of document.querySelectorAll('.mg-card [data-act="play"]')) b.click(); });
  await page.waitForTimeout(800);
  const state = await page.evaluate(()=>({
    statuses: Array.from(document.querySelectorAll('.mg-status')).map(s=>s.textContent),
    chips: Array.from(document.querySelectorAll('.mg-chip')).map(c=>c.textContent),
  }));
  out.galleryReduced = { state, errors: errors.slice(0,10) };
  await page.close();
}

// robotics: flip prefers-reduced-motion at runtime while on cover, then navigate to mission/perception
{
  const errors=[]; const page = await browser.newPage({ viewport:{width:1440,height:900} });
  page.on('pageerror',e=>errors.push('pageerror '+String(e)));
  page.on('console',m=>{ if(m.type()==='error') errors.push('console '+m.text()); });
  await page.goto('http://127.0.0.1:5173/examples/robotics/#cover', { waitUntil:'networkidle' });
  await page.waitForTimeout(1500);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(800);
  const afterReduce = await page.evaluate(()=>({ reduced: window.__OPENSCI_DECK__.motion.reduced, stats: window.__OPENSCI_DECK__.motion.stats() }));
  await page.evaluate(async ()=>{ await window.__OPENSCI_DECK__.goTo('mission'); });
  await page.waitForTimeout(1200);
  await page.evaluate(async ()=>{ await window.__OPENSCI_DECK__.goTo('perception'); });
  await page.waitForTimeout(1200);
  const afterNav = await page.evaluate(()=>({ index: window.__OPENSCI_DECK__.index, stats: window.__OPENSCI_DECK__.motion.stats(), overlays: document.querySelectorAll('.motion-transition').length, moving: document.querySelectorAll('.deck-layer.is-current .motion-ambient').length }));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForTimeout(800);
  const afterRestore = await page.evaluate(()=>({ reduced: window.__OPENSCI_DECK__.motion.reduced, stats: window.__OPENSCI_DECK__.motion.stats() }));
  out.deckRuntimeReduced = { afterReduce, afterNav, afterRestore, errors: errors.slice(0,10) };
  await page.close();
}

console.log(JSON.stringify(out, null, 2));
await browser.close();
