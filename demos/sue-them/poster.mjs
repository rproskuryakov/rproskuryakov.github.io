import { chromium } from 'playwright';
const html = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;600;700&display=block">
<style>
*{box-sizing:border-box;margin:0}
body{width:1280px;height:720px;overflow:hidden;position:relative;background:#141a2e;color:#fbfaf7;font-family:Inter,sans-serif}
.glow{position:absolute;right:-160px;top:-120px;width:900px;height:900px;background:radial-gradient(circle,rgba(47,74,200,.55),transparent 62%)}
.brand{position:absolute;left:72px;top:56px;display:flex;align-items:center;gap:16px;font-family:'Instrument Serif';font-size:46px}
.mark{width:52px;height:52px;border-radius:13px;background:#fbfaf7;color:#141a2e;display:grid;place-items:center;font-size:32px}
h1{position:absolute;left:72px;top:178px;font:400 112px/0.98 'Instrument Serif';letter-spacing:-1px}
h1 em{color:#8ea2ff}
p{position:absolute;left:72px;top:538px;font-size:29px;line-height:1.45;color:#c3c8da}
.url{position:absolute;left:72px;bottom:42px;font-size:26px;color:#8ea2ff;font-weight:600}
.folder{position:absolute;left:720px;top:96px;width:480px;height:560px;transform:rotate(4deg)}
.back{position:absolute;inset:0;background:#d9b46a;border-radius:22px;box-shadow:0 36px 80px rgba(0,0,0,.5)}
.tab{position:absolute;left:28px;top:-38px;width:200px;height:52px;background:#d9b46a;border-radius:16px 16px 0 0;color:#4a3815;font:700 19px Inter;letter-spacing:3px;padding:14px 24px}
.sheet{position:absolute;left:26px;top:28px;width:428px;height:506px;background:#fbfaf7;border-radius:12px;color:#141a2e;padding:30px 34px;transform:rotate(-2deg);box-shadow:0 8px 24px rgba(0,0,0,.18)}
.who{display:flex;align-items:center;gap:12px;font-size:20px;color:#6b7080}
.bar{display:inline-block;height:30px;width:170px;background:#141a2e;border-radius:5px}
h2{font:400 40px 'Instrument Serif';margin:22px 0 18px}
ul{list-style:none;position:relative}
ul:before{content:'';position:absolute;left:8px;top:14px;bottom:30px;width:3px;background:#dcd9d0}
li{position:relative;padding-left:40px;margin-bottom:17px;font-size:23px;font-weight:600}
li small{display:block;font-weight:400;font-size:17px;color:#6b7080;margin-top:4px}
li:before{content:'';position:absolute;left:0;top:5px;width:19px;height:19px;border-radius:50%;background:#2f4ac8;border:4px solid #fbfaf7}
li:last-child:before{background:#c0392b}
.stamp{position:absolute;right:-34px;bottom:-4px;border:5px solid #c0392b;color:#c0392b;background:rgba(251,250,247,.92);border-radius:12px;padding:12px 22px;font:700 34px Inter;letter-spacing:4px;transform:rotate(-13deg)}
</style>
<div class="glow"></div>
<div class="brand"><span class="mark">§</span>Sue Them</div>
<h1>Sacked?<br>Build the <em>case.</em></h1>
<p>Your story, a timeline and the evidence.<br>Anonymous until you say otherwise.</p>
<div class="url">suethem.app</div>
<div class="folder"><div class="tab">CASE FILE</div><div class="back"></div>
 <div class="sheet"><div class="who">Worker <span class="bar"></span></div><h2>What happened</h2>
  <ul><li>Emailed HR about overtime<small>Email attached</small></li><li>Shifts cut<small>Pay slips attached</small></li><li>Given a written warning<small>Letter attached</small></li><li>Dismissed<small>Contract attached</small></li></ul></div>
 <div class="stamp">ANONYMISED</div></div>`;
// Vertical layout for the phone video: the same pieces stacked in a 720x1280 frame.
const mobileCss = `<style>
body{width:720px;height:1280px}
.glow{right:-330px;top:330px}
.brand{left:56px;top:64px;font-size:44px}
h1{left:56px;top:190px;font-size:118px}
.folder{left:120px;top:490px}
p{left:56px;top:1090px;font-size:28px}
.url{left:56px;bottom:52px;font-size:30px}
</style>`;
import fs from 'node:fs';
fs.mkdirSync('out', { recursive: true });
const b = await chromium.launch();
for (const [markup, size, file] of [[html, { width: 1280, height: 720 }, 'out/poster.jpg'], [html + mobileCss, { width: 720, height: 1280 }, 'out/poster-mobile.jpg']]) {
  const p = await b.newPage({ viewport: size, deviceScaleFactor: 2 });
  await p.setContent(markup, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: file, type: 'jpeg', quality: 90 });
  console.log(file);
}
await b.close();
