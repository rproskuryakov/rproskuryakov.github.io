// Thumbnails for the Kartuli Dzieba videos: out/poster.jpg (desktop, 2560x1440) and out/poster-mobile.jpg (vertical, 1440x2560).
// The two event cards are screenshots of the real top results for the demo query, taken from the saved snapshot
// (data/*.zip), so no live site is needed. Run: node poster.mjs
import { chromium, devices } from '../lib/node_modules/playwright/index.mjs';
import fs from 'node:fs';
process.chdir(import.meta.dirname);

const NOW = '2026-12-15T12:00:00+04:00';   // same fake "now" as rec.mjs
const QUERY = 'jazz this weekend';
fs.mkdirSync('out', { recursive: true });
const b = await chromium.launch();

// The first and third results from the snapshot, as images (the second has text-only artwork that crops badly).
async function cards(phone) {
  const ctx = await b.newContext({ ...(phone ? devices['iPhone 13'] : {}), viewport: phone ? { width: 390, height: 693 } : { width: 1280, height: 800 }, deviceScaleFactor: 3 });
  await ctx.routeFromHAR(`data/${phone ? 'phone' : 'desk'}.zip`, { notFound: 'abort' });
  await ctx.route(/\/api\/events|posthog|cloudflareinsights/, r => r.abort());
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date(NOW) });
  await p.goto('https://www.kartulidzeba.app', { waitUntil: 'load', timeout: 90000 });
  await p.waitForTimeout(4000);
  const reply = p.waitForResponse(r => r.url().includes('/api/search'), { timeout: 15000 });
  await p.locator('#q').click();
  await p.keyboard.type(QUERY, { delay: 20 });
  await p.keyboard.press('Enter');
  await reply;
  await p.waitForTimeout(1500);
  const rows = p.locator('article.row').filter({ visible: true });
  const out = [];
  for (const i of [0, 2]) { await rows.nth(i).evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));   // clear of the fixed header and tab bar
    await p.waitForTimeout(300); out.push('data:image/png;base64,' + (await rows.nth(i).screenshot()).toString('base64')); }
  await ctx.close();
  return out;
}

const star = s => `<svg width="${s}" height="${s}" viewBox="-12 -12 24 24" fill="none" stroke="#e8b54a" stroke-width="1.8"><path d="M0-11 2.6-6.3 7.8-7.8 6.3-2.6 11 0 6.3 2.6 7.8 7.8 2.6 6.3 0 11-2.6 6.3-7.8 7.8-6.3 2.6-11 0-6.3-2.6-7.8-7.8-2.6-6.3Z"/><circle r="2.2" fill="#e8b54a"/></svg>`;
const lens = s => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#c93a22" stroke-width="2.6"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>`;
const base = `*{box-sizing:border-box;margin:0}
body{overflow:hidden;background:#4a0f1f;color:#fff;font-family:-apple-system,'Helvetica Neue',sans-serif;position:relative}
h1 em{font-style:normal;color:#e8b54a}
.brand{position:absolute;display:flex;gap:18px;align-items:center;font-weight:600}
.q{position:absolute;background:#fff;color:#1c1a19;border:4px solid #e8b54a;display:flex;align-items:center}
.url{position:absolute;color:#f0d9b0}
.card{position:absolute;background:#fff;overflow:hidden;box-shadow:0 24px 50px rgba(0,0,0,.4)}
.card img{display:block;width:100%;height:100%;object-fit:cover;object-position:left center}`;

const desktop = ([a, c]) => `<style>${base}
body{width:1280px;height:720px}
.brand{left:72px;top:60px;font-size:36px}
h1{position:absolute;left:72px;top:176px;font-size:82px;line-height:1.04;letter-spacing:-2px;font-weight:800;width:600px}
.q{left:72px;top:500px;width:520px;height:88px;border-radius:22px;gap:20px;padding:0 28px;font-size:34px}
.url{left:72px;bottom:44px;font-size:28px}
.card{left:668px;width:560px;height:136px;border-radius:22px}
</style>
<div class="brand">${star(54)}<span>ქართული ძიება</span></div>
<h1>Find something to do in <em>Tbilisi</em></h1>
<div class="q">${lens(36)}${QUERY}</div>
<div class="url">kartulidzeba.app</div>
<div class="card" style="top:214px;transform:rotate(-2.5deg)"><img src="${a}"></div>
<div class="card" style="top:390px;transform:rotate(1.5deg)"><img src="${c}"></div>`;

const mobile = ([a, c]) => `<style>${base}
body{width:720px;height:1280px}
.brand{left:56px;top:64px;font-size:34px}
h1{position:absolute;left:56px;top:190px;font-size:96px;line-height:1.04;letter-spacing:-2px;font-weight:800;width:610px}
.q{left:56px;top:560px;width:608px;height:100px;border-radius:26px;gap:22px;padding:0 30px;font-size:36px}
.url{left:56px;bottom:56px;font-size:30px}
.card{left:56px;width:608px;border-radius:24px}
.card img{height:auto}
</style>
<div class="brand">${star(54)}<span>ქართული ძიება</span></div>
<h1>Find something to do in <em>Tbilisi</em></h1>
<div class="q">${lens(40)}${QUERY}</div>
<div class="card" style="top:720px;transform:rotate(-2deg)"><img src="${a}"></div>
<div class="card" style="top:940px;transform:rotate(1.5deg)"><img src="${c}"></div>
<div class="url">kartulidzeba.app</div>`;

for (const [phone, html, size, file] of [[false, desktop, { width: 1280, height: 720 }, 'out/poster.jpg'], [true, mobile, { width: 720, height: 1280 }, 'out/poster-mobile.jpg']]) {
  const p = await b.newPage({ viewport: size, deviceScaleFactor: 2 });
  await p.setContent(html(await cards(phone))); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: file, type: 'jpeg', quality: 90 });
  console.log(file);
}
await b.close();
