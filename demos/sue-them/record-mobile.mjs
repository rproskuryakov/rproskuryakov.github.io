// Frame-by-frame recorder: page time advances exactly 1/60 s per screenshot.
import { chromium, devices } from 'playwright';
import ffmpeg from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const FPS = 60;
fs.mkdirSync('public', { recursive: true });
fs.mkdirSync('out', { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices['iPhone 14'].userAgent });
await ctx.route(/posthog|cloudflareinsights/, r => r.abort());   // keep test visits out of analytics
const p = await ctx.newPage();
p.on('request', r => { if (r.method() === 'POST' && /dispatch/i.test(r.url())) throw new Error('refusing to send: ' + r.url()); });
await p.addInitScript(() => {
  const siv = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (a) { siv.call(this, { block: a?.block ?? 'nearest', behavior: 'instant' }); };
  addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style'); s.textContent = 'html{scroll-behavior:auto!important}'; document.head.appendChild(s);
    const c = document.createElement('div'); c.id = 'demo-cursor';
    c.style.cssText = 'position:fixed;left:-99px;top:-99px;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(20,26,46,.28);border:2px solid rgba(255,255,255,.9);box-shadow:0 0 0 1px rgba(20,26,46,.35);z-index:2147483647;pointer-events:none;opacity:0';
    document.body.appendChild(c);
  });
});
await p.clock.install();
await p.goto('https://suethem.app', { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.clock.pauseAt(Date.now() + 2000);
const enc = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', '-an', 'public/suethem-mobile.mp4'],
  { stdio: ['pipe', 'inherit', 'inherit'] });
let n = 0;
// What happened when, for the composition: named moments (seconds into the video) and every click.
const events = { fps: FPS, marks: {}, clicks: [], targets: {} };
const mark = name => { events.marks[name] = +(n / FPS).toFixed(3); };
async function frame() {
  await p.clock.runFor(Math.round((n + 1) * 1000 / FPS) - Math.round(n * 1000 / FPS));
  await p.evaluate(t => {
    const c = window.__cursor ??= document.getElementById('demo-cursor'); if (c && !c.isConnected) document.body.appendChild(c);
    const starts = (window.__starts ??= new WeakMap());
    for (const a of document.getAnimations()) {
      if (!starts.has(a)) starts.set(a, t);
      a.pause(); a.currentTime = t - starts.get(a);
    }
  }, n * 1000 / FPS);
  await p.evaluate(() => Promise.all([...document.images].filter(i => { const r = i.getBoundingClientRect(); return !i.complete && r.width && r.bottom > 0 && r.top < innerHeight; }).map(i => new Promise(d => { i.onload = i.onerror = d; }))));
  const img = await p.screenshot({ type: 'jpeg', quality: 95 });
  if (!enc.stdin.write(img)) await new Promise(r => enc.stdin.once('drain', r));
  n++;
}
const hold = async s => { for (let i = 0; i < s * FPS; i++) await frame(); };
const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
async function scrollTo(y, s) {
  const y0 = await p.evaluate(() => scrollY), k = Math.round(s * FPS);
  for (let i = 1; i <= k; i++) { await p.evaluate(v => scrollTo(0, v), y0 + (y - y0) * ease(i / k)); await frame(); }
}
const dot = (x, y, o, k) => p.evaluate(([x, y, o, k]) => { const c = document.getElementById('demo-cursor'); document.body.appendChild(c); Object.assign(c.style, { left: x + 'px', top: y + 'px', opacity: o, transform: `scale(${k})` }); }, [x, y, o, k]);
async function click(loc, name) {
  let r = await loc.boundingBox();
  if (r.y < 90 && r.y > 56 || r.y + r.height > 790 || r.y + r.height < 0 || r.y < 0) {
    await scrollTo(await loc.evaluate(e => e.getBoundingClientRect().top + scrollY - innerHeight * 0.55), 0.9);
    r = await loc.boundingBox();
  }
  const x = r.x + r.width / 2, y = r.y + r.height / 2;
  if (name) mark(name);
  for (let i = 1; i <= 14; i++) { await dot(x, y, i / 14, 1.5 - 0.5 * i / 14); await frame(); }
  await hold(0.1);
  await dot(x, y, 1, 0.75); await hold(0.1);
  events.clicks.push({ t: +(n / FPS).toFixed(3), x: Math.round(x), y: Math.round(y), name });
  await p.touchscreen.tap(x, y);
  for (let i = 1; i <= 16; i++) { await dot(x, y, 1 - i / 16, 0.75 + 0.5 * i / 16); await frame(); }
}


// let the app and its backend catch up without recording the wait
async function until(cond, label, seconds = 90) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    await p.clock.runFor(100);
    if (await cond().catch(() => false)) { console.log('ok', label); return; }
    await new Promise(r => setTimeout(r, 150));
  }
  await p.screenshot({ path: 'out/fail-mobile.png' });
  throw new Error('timed out: ' + label);
}
// The filed card for the WhatsApp message: the smallest block around its label that has a remove button.
// The app files the sample files in a different order each run, so find it rather than assume where it is.
const waCard = () => p.getByText(/WhatsApp message ·/).first().evaluate(e => {
  let c = e;
  while (c.parentElement && !c.querySelector('button')) c = c.parentElement;
  let r = c.getBoundingClientRect();
  if (r.height < 60 || r.height > 300) {   // not card-sized: fall back to a box around the label
    const l = e.getBoundingClientRect();
    console.warn('card not found, using a box around its label');
    r = { top: l.top - 24, height: 144 };
  }
  return { top: r.top, height: r.height, page: r.top + scrollY };
});
const vis = loc => () => loc.first().isVisible();
const top = async (loc, pad) => loc.first().evaluate((e, pad) => e.getBoundingClientRect().top + scrollY - pad, pad);

await hold(2);
await click(p.getByRole('link', { name: 'Tell us what happened' }).first(), 'intake');
const sample = p.getByRole('button', { name: /use sample answer/i });
const box = p.locator('textarea');
await until(vis(sample), 'intake');
await hold(1.2);
let last = '';
for (let i = 1; i <= 5; i++) {
  // the button can flash up and vanish while the reply streams in, so wait until it stays
  const settled = async () => {
    if (!(await sample.isVisible())) return false;
    const t = await sample.innerText({ timeout: 500 });
    if (t === last) return false;
    await p.clock.runFor(1000); await new Promise(r => setTimeout(r, 400));
    return (await sample.isVisible()) && (await sample.innerText({ timeout: 500 })) === t;
  };
  await until(settled, 'question ' + i);
  await hold(0.6);
  await until(settled, 'ready ' + i);
  last = await sample.innerText();
  await click(sample, 'turn' + i);
  await hold(0.5);
  if (await box.inputValue().catch(() => '')) await click(p.getByRole('button', { name: 'Send', exact: true }));
  await hold(0.6);
}
const cab = p.getByRole('link', { name: /open my cabinet/i }).or(p.getByRole('button', { name: /open my cabinet/i }));
await until(vis(cab), 'chat done');
await hold(1.2);
await click(p.getByRole('link', { name: /^2/ }).first(), 'cabinet');
await until(vis(p.getByRole('button', { name: /add the sample files/i })), 'cabinet');
await until(async () => (await p.locator('input').evaluateAll(a => a.map(i => i.value))).includes('Southern Cross Logistics Pty Ltd'), 'facts');
await hold(1.5);
mark('details');
for (const [label, text] of [['Your name', 'Amelia Tran'], ['Email', 'amelia.tran@example.com']]) {
  await click(p.getByLabel(label, { exact: true }));
  for (const ch of text) { await p.keyboard.type(ch); await hold(0.05); }
  await p.evaluate(() => document.activeElement.blur());
  await hold(0.4);
}
await hold(0.8);
const add = p.getByRole('button', { name: /add the sample files/i });
mark('evidence');
await scrollTo(await top(p.getByRole('heading', { name: 'Timeline' }), 80), 1.4);
await hold(1);
await scrollTo(await top(add, 420), 1.8);
await hold(0.5);
await click(add, 'add');
await hold(1);
await until(async () => (await p.getByText(/Contract ·/).count()) > 0 && (await p.getByText(/WhatsApp message ·/).count()) > 0 && (await p.getByText('Filed in your timeline').count()) > 0 && (await p.getByText(/Written warning ·/).count()) > 0, 'files read', 120);
for (let i = 0; i < 20; i++) { await p.clock.runFor(500); await new Promise(r => setTimeout(r, 400)); }
await hold(2.5);
const card = await waCard();
await scrollTo(card.page - 470, 1.6);   // card top at 470, where the composition lifts it out
const shown = await waCard();
events.targets.whatsapp = { y0: Math.round(shown.top - 8), y1: Math.round(shown.top + shown.height + 8) };
console.log('whatsapp card', events.targets.whatsapp, 'height', Math.round(shown.height));
await hold(1);
await scrollTo(await top(p.getByRole('heading', { name: 'Timeline' }), 80), 1.6);
await hold(0.6);
await scrollTo(await p.evaluate(() => scrollY) + 900, 3);
await hold(0.6);
await click(p.getByRole('link', { name: /check my claims/i }).first(), 'claims');
await until(vis(p.getByText('Overall claim strength')), 'review', 120);
await p.evaluate(() => scrollTo(0, 0));
mark('review');
await hold(3);
await p.screenshot({ path: 'out/review-mobile.png' });
mark('lawRequires');
await scrollTo(await top(p.getByText('What the law requires'), 130), 2);
await hold(2.2);
mark('lawText');
await scrollTo(await top(p.getByText('What the law says'), 90), 1.6);
await hold(2);
await click(p.getByRole('link', { name: /^4/ }).first(), 'send');
await until(vis(p.getByText('What lawyers see')), 'send page');
await until(async () => (await p.getByText('<PERSON_', { exact: false }).count()) > 0, 'preview');
await p.evaluate(() => scrollTo(0, 0));
await hold(0.8);
await scrollTo(await top(p.getByText('What lawyers see', { exact: true }), 140), 1.8);
await hold(1);
await click(p.getByText('What you wrote', { exact: true }), 'compare');
await hold(2);
await click(p.getByText('What lawyers see', { exact: true }));
await hold(1.5);
await scrollTo(await p.evaluate(() => scrollY) + 320, 2);
await hold(2);
await p.screenshot({ path: 'out/send-mobile.png' });
mark('end');
events.frames = n;
fs.writeFileSync('public/suethem-mobile.events.json', JSON.stringify(events, null, 1));
enc.stdin.end();
await new Promise(r => enc.on('close', r));
console.log(n, 'frames', (n / FPS).toFixed(1), 's', (fs.statSync('public/suethem-mobile.mp4').size / 1e6).toFixed(1), 'MB');
await b.close();
