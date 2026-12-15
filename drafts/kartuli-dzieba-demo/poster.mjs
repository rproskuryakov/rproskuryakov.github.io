import { chromium } from 'playwright';
import fs from 'node:fs';
const shot = 'data:image/png;base64,' + fs.readFileSync('k-a.png').toString('base64');
const star = '<svg width="54" height="54" viewBox="-12 -12 24 24" fill="none" stroke="#e8b54a" stroke-width="1.8"><path d="M0-11 2.6-6.3 7.8-7.8 6.3-2.6 11 0 6.3 2.6 7.8 7.8 2.6 6.3 0 11-2.6 6.3-7.8 7.8-6.3 2.6-11 0-6.3-2.6-7.8-7.8-2.6-6.3Z"/><circle r="2.2" fill="#e8b54a"/></svg>';
const html = `<style>
*{box-sizing:border-box;margin:0}
body{width:1280px;height:720px;overflow:hidden;background:#4a0f1f;color:#fff;font-family:-apple-system,'Helvetica Neue',sans-serif;position:relative}
.brand{position:absolute;left:72px;top:60px;display:flex;gap:18px;align-items:center;font-size:36px;font-weight:600}
h1{position:absolute;left:72px;top:176px;font-size:82px;line-height:1.04;letter-spacing:-2px;font-weight:800;width:600px}
h1 em{font-style:normal;color:#e8b54a}
.q{position:absolute;left:72px;top:500px;width:520px;height:88px;background:#fff;color:#1c1a19;border:4px solid #e8b54a;border-radius:22px;display:flex;align-items:center;gap:20px;padding:0 28px;font-size:34px}
.url{position:absolute;left:72px;bottom:44px;font-size:28px;color:#f0d9b0}
.card{position:absolute;left:668px;width:560px;height:136px;background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 24px 50px rgba(0,0,0,.4)}
.card div{width:820px;height:200px;transform-origin:0 0;transform:scale(.683);background:url(${shot}) no-repeat}
</style>
<div class="brand">${star}<span>ქართული ძიება</span></div>
<h1>Find something to do in <em>Tbilisi</em></h1>
<div class="q"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#c93a22" stroke-width="2.6"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>jazz this weekend</div>
<div class="url">kartulidzeba.app</div>
<div class="card" style="top:214px;transform:rotate(-2.5deg)"><div style="background-position:-496px -775px"></div></div>
<div class="card" style="top:390px;transform:rotate(1.5deg)"><div style="background-position:-496px -1176px"></div></div>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: 'poster-k.jpg', type: 'jpeg', quality: 90 });
await b.close();
