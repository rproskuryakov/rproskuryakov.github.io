// Frame-by-frame recorder: page time advances exactly 1/60 s per screenshot; the camera zoom is a crop of 3x frames.
// node rec.mjs desk|phone            replay the saved snapshot (data/*.zip)
// node rec.mjs desk|phone --fresh    record against the live site and overwrite the snapshot
import { chromium, devices } from 'playwright';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
process.chdir(import.meta.dirname);

// What to change for a different take. A --fresh take needs a current NOW and DAY.
const NOW = '2026-12-15T12:00:00+04:00';   // the time the page believes it is
const QUERY = 'jazz this weekend';
const DAY = '2026-12-19';                   // desktop day strip; the phone picks "Tomorrow"
const CATEGORY = 'theatre';

const phone = process.argv[2] === 'phone';
const fresh = process.argv.includes('--fresh');
const har = `data/${phone ? 'phone' : 'desk'}.zip`;
if (!fresh && !fs.existsSync(har)) throw new Error(`No snapshot at ${har}; run with --fresh`);
fs.mkdirSync('data', { recursive: true });
fs.mkdirSync('out', { recursive: true });
const FPS = 60;
const view = phone ? { width: 390, height: 693 } : { width: 1280, height: 800 };
const out = phone ? { w: 1080, h: 1920, file: 'out/vertical.mp4' } : { w: 1920, h: 1200, file: 'out/desktop.mp4' };
const b = await chromium.launch();
const ctx = await b.newContext({ ...(phone ? devices['iPhone 13'] : {}), viewport: view, deviceScaleFactor: 3 });
await ctx.routeFromHAR(har, fresh ? { update: true, updateContent: 'attach' } : { notFound: 'abort' });
await ctx.route(/\/api\/events|posthog|cloudflareinsights/, r => r.abort());   // keep test visits out of analytics
const p = await ctx.newPage();
await p.addInitScript(phone => {
  Element.prototype.scrollIntoView = function () {};   // native smooth scroll ignores the fake clock
  addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style'); s.textContent = 'html{scroll-behavior:auto!important}'; document.head.appendChild(s);
    // Open exhibitions read "Until 15 Jan", as in the fix that was not deployed yet.
    for (const small of document.querySelectorAll('.fcard small')) {
      const day = small.querySelector('[data-fmt="day"]');
      if (day && day.textContent.includes('15 Oct')) { day.nextSibling.textContent = day.nextSibling.textContent.replace('All day', 'Until 15 Jan'); day.remove(); }
    }
    const c = document.createElement('div');
    c.innerHTML = phone ? '' : '<svg width="22" height="30" viewBox="0 0 22 30"><path d="M2 2v23l6-6 4 9 4-2-4-8h8z" fill="#111" stroke="#fff" stroke-width="2"/></svg>';
    c.style.cssText = 'position:fixed;left:-50px;top:-50px;z-index:2147483647;pointer-events:none';
    document.body.appendChild(c);
    addEventListener('mousemove', e => { c.style.left = e.clientX - 2 + 'px'; c.style.top = e.clientY - 2 + 'px'; }, true);
    addEventListener('mousedown', e => {
      const r = document.createElement('div');
      r.style.cssText = `position:fixed;left:${e.clientX - 22}px;top:${e.clientY - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(232,181,74,.55);border:2px solid #e8b54a;z-index:2147483646;pointer-events:none`;
      document.body.appendChild(r);
      r.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.4)', opacity: 0 }], { duration: 500, fill: 'forwards' });
    }, true);
  });
}, phone);
await p.clock.install({ time: new Date(NOW) });
await p.goto('https://www.kartulidzeba.app', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(4000);
await p.evaluate(() => document.fonts.ready);
await p.clock.pauseAt(new Date(Date.parse(NOW) + 60_000));
const enc = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', '-an', out.file],
  { stdio: ['pipe', 'inherit', 'inherit'] });
const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
let n = 0;
const cam = { x: view.width / 2, y: view.height / 2, z: 1 };
let tween = null;
const zoom = (x, y, z, s = 0.8) => { tween = { from: { ...cam }, to: { x, y, z }, i: 0, k: Math.round(s * FPS) }; };
const wide = (s = 0.8) => zoom(view.width / 2, view.height / 2, 1, s);
async function frame() {
  await p.clock.runFor(Math.round((n + 1) * 1000 / FPS) - Math.round(n * 1000 / FPS));
  await p.evaluate(t => {
    const starts = (window.__starts ??= new WeakMap());
    for (const a of document.getAnimations()) {
      if (!starts.has(a)) starts.set(a, t);
      a.pause(); a.currentTime = t - starts.get(a);
    }
  }, n * 1000 / FPS);
  await p.evaluate(() => Promise.all([...document.images].filter(i => { const r = i.getBoundingClientRect(); return !i.complete && r.width && r.bottom > 0 && r.top < innerHeight; }).map(i => new Promise(d => { i.onload = i.onerror = d; }))));
  if (tween) {
    const e = ease(++tween.i / tween.k);
    for (const k of ['x', 'y', 'z']) cam[k] = tween.from[k] + (tween.to[k] - tween.from[k]) * e;
    if (tween.i >= tween.k) tween = null;
  }
  let img = await p.screenshot({ type: 'jpeg', quality: 93 });
  const W = view.width * 3, H = view.height * 3;
  const w = Math.round(W / cam.z), h = Math.round(H / cam.z);
  const left = Math.round(Math.min(Math.max(cam.x * 3 - w / 2, 0), W - w)), top = Math.round(Math.min(Math.max(cam.y * 3 - h / 2, 0), H - h));
  img = await sharp(img).extract({ left, top, width: w, height: h }).resize(out.w, out.h).jpeg({ quality: 93 }).toBuffer();
  if (!enc.stdin.write(img)) await new Promise(r => enc.stdin.once('drain', r));
  n++;
}
const hold = async s => { for (let i = 0; i < Math.round(s * FPS); i++) await frame(); };
let mx = view.width * 0.85, my = view.height * 0.7;
async function click(loc, s = 0.6) {
  const r = await loc.boundingBox();
  const x = r.x + Math.min(r.width / 2, 300), y = r.y + r.height / 2;
  const x0 = mx, y0 = my, k = Math.round(s * FPS);
  for (let i = 1; i <= k; i++) { mx = x0 + (x - x0) * ease(i / k); my = y0 + (y - y0) * ease(i / k); await p.mouse.move(mx, my); await frame(); }
  await hold(0.15); await p.mouse.down(); await frame(); await p.mouse.up();
  return r;
}
const shot = name => p.screenshot({ path: `out/${phone ? 'phone' : 'desk'}-${name}.png`, scale: 'css' });
const vis = sel => p.locator(sel).filter({ visible: true }).first();
const state = async name => console.log(name, await p.evaluate(() => `${document.querySelector('#when-title').textContent} | ${document.querySelector('#when-title').parentElement.textContent.match(/\d+ events?/)?.[0]}`));

await p.mouse.move(mx, my);
await hold(2.2);
// Search
const q = await p.locator('#q').boundingBox();
zoom(q.x + q.width / 2, q.y + q.height / 2 + (phone ? 120 : 140), phone ? 1 : 1.6, 1);
await click(p.locator('#q'), 0.8);
for (const ch of QUERY) { await p.keyboard.type(ch); await hold(0.08); }
await hold(0.5);
const reply = p.waitForResponse(r => r.url().includes('/api/search'), { timeout: 15000 }).catch(() => null);
await p.keyboard.press('Enter');
console.log('search', (await reply)?.status());
await p.locator('#q').blur();
wide(1);
await hold(3); await shot('1-search'); await state('search');
// Clear, then narrow by day and category
await click(p.locator('#q'), 0.5);
await p.keyboard.press('Meta+A'); await p.keyboard.press('Backspace');
await p.keyboard.press('Escape'); await p.locator('#q').blur();
await hold(0.8);
const day = phone ? vis('.days button[data-v="tomorrow"]') : p.locator(`.sd[data-day="${DAY}"]`);
let r = await day.boundingBox();
zoom(r.x + r.width / 2, r.y + 60, phone ? 1 : 1.5);
await click(day); await hold(1.4);
const category = vis(`.cats button[data-v="${CATEGORY}"]`);
r = await category.boundingBox();
zoom(r.x + (phone ? 100 : 200), r.y + 40, phone ? 1 : 1.5);
await click(category); await hold(1.4); await shot('2-filtered'); await state('filtered');
wide();
if (!phone) {
  // The district with the most events under the current filters.
  const busiest = await p.evaluate(() => [...document.querySelectorAll('.opt[data-k="district"]')].sort((a, b) => b.querySelector('i').textContent - a.querySelector('i').textContent)[0].dataset.v);
  const district = p.locator(`.opt[data-k="district"][data-v="${busiest}"]`);
  console.log('district', await district.textContent());
  r = await district.boundingBox();
  zoom(r.x + 250, r.y, 1.6);
  await click(district); await hold(1.6); await shot('3-district'); await state('district');
  wide();
}
await hold(0.6);
console.log('sections', await p.evaluate(() => [...document.querySelectorAll('.bh')].map(h => h.textContent).join(' / ')));
// One event
const row = vis('article.row');
await click(row, 0.8);
await hold(0.5);
const pv = vis('.preview, #preview, [class*="preview"]');
r = await pv.boundingBox().catch(() => null);
if (r && !phone) zoom(r.x + r.width / 2, 300, 1.55, 0.9);
await hold(2.6); await shot('4-event');
wide(0.7); await hold(0.8);
// End card
await p.evaluate(() => {
  const star = '<svg width="96" height="96" viewBox="-12 -12 24 24" fill="none" stroke="#e8b54a" stroke-width="1.6"><path d="M0-11 2.6-6.3 7.8-7.8 6.3-2.6 11 0 6.3 2.6 7.8 7.8 2.6 6.3 0 11-2.6 6.3-7.8 7.8-6.3 2.6-11 0-6.3-2.6-7.8-7.8-2.6-6.3Z"/><circle r="2.2" fill="#e8b54a"/></svg>';
  const end = document.createElement('div');
  end.innerHTML = `${star}<div style="font-size:34px;font-weight:600">ქართული ძიება</div><div style="font-size:24px;color:#f0d9b0">kartulidzeba.app</div>`;
  end.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#4a0f1f;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px';
  document.body.appendChild(end);
  end.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: 'forwards' });
});
await hold(2.5); await shot('5-end');
enc.stdin.end();
await new Promise(r => enc.on('close', r));
console.log(out.file, n, 'frames', (n / FPS).toFixed(1), 's');
await ctx.close();   // writes the snapshot after --fresh
await b.close();
