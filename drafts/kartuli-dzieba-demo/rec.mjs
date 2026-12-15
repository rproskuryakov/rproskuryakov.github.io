// Frame-by-frame recorder: page time advances exactly 1/60 s per screenshot.
import { chromium } from 'playwright';
import ffmpeg from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const FPS = 60;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
await ctx.route(/\/api\/events|posthog|cloudflareinsights/, r => r.abort());   // keep test visits out of analytics
const p = await ctx.newPage();
await p.addInitScript(() => {
  Element.prototype.scrollIntoView = function () {};   // native smooth scroll ignores the fake clock
  addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style'); s.textContent = 'html{scroll-behavior:auto!important}'; document.head.appendChild(s);
    const c = document.createElement('div'); c.id = 'demo-cursor';
    c.innerHTML = '<svg width="22" height="30" viewBox="0 0 22 30"><path d="M2 2v23l6-6 4 9 4-2-4-8h8z" fill="#111" stroke="#fff" stroke-width="2"/></svg>';
    c.style.cssText = 'position:fixed;left:-50px;top:-50px;z-index:2147483647;pointer-events:none';
    document.body.appendChild(c);
    addEventListener('mousemove', e => { c.style.left = e.clientX - 2 + 'px'; c.style.top = e.clientY - 2 + 'px'; }, true);
  });
});
await p.clock.install();
await p.goto('https://www.kartulidzeba.app', { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.clock.pauseAt(Date.now() + 2000);
const enc = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', '-an', 'kartuli.mp4'],
  { stdio: ['pipe', 'inherit', 'inherit'] });
let n = 0;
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
  const img = await p.screenshot({ type: 'jpeg', quality: 95 });
  if (!enc.stdin.write(img)) await new Promise(r => enc.stdin.once('drain', r));
  n++;
}
const hold = async s => { for (let i = 0; i < s * FPS; i++) await frame(); };
const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
let mx = 1100, my = 500;
async function move(x, y, s) {
  const x0 = mx, y0 = my, k = Math.round(s * FPS);
  for (let i = 1; i <= k; i++) { mx = x0 + (x - x0) * ease(i / k); my = y0 + (y - y0) * ease(i / k); await p.mouse.move(mx, my); await frame(); }
}
async function click(loc) {
  const r = await loc.boundingBox();
  await move(r.x + r.width / 2, r.y + r.height / 2, 0.7);
  await hold(0.2); await p.mouse.down(); await frame(); await p.mouse.up();
}
async function scrollTo(y, s) {
  const y0 = await p.evaluate(() => scrollY), k = Math.round(s * FPS);
  for (let i = 1; i <= k; i++) { await p.evaluate(v => scrollTo(0, v), y0 + (y - y0) * ease(i / k)); await frame(); }
}


async function search(text) {
  await click(p.locator('#q'));
  await p.keyboard.press('Meta+A');
  for (const ch of text) { await p.keyboard.type(ch); await hold(0.09); }
  await hold(0.6);
  const reply = p.waitForResponse(r => r.url().includes('/api/search'), { timeout: 15000 }).catch(() => null);
  await p.keyboard.press('Enter');
  const r = await reply;
  console.log('search', text, r?.status());
  await hold(0.2);
  await p.locator('#q').blur();
}
await p.mouse.move(mx, my);
await hold(2);
await search('jazz this weekend');
await hold(3);
await p.screenshot({ path: 'k-a.png' });
await click(p.locator('[id^=event-]:visible').first());
await hold(3.5);
await p.screenshot({ path: 'k-b.png' });
await search('free this weekend');
await hold(3.5);
await p.screenshot({ path: 'k-c.png' });
enc.stdin.end();
await new Promise(r => enc.on('close', r));
console.log(n, 'frames', (n / FPS).toFixed(1), 's', (fs.statSync('kartuli.mp4').size / 1e6).toFixed(1), 'MB');
await b.close();
