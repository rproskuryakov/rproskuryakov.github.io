// Frame-by-frame recorder. The page clock is frozen and advances exactly 1/fps s per screenshot, so
// motion stays smooth however slow the machine or the backend is. Frames are piped into ffmpeg.
//
//   const rec = await createRecorder({ url, context, css, endCard, cursor, theme, beforeLoad });
//   await rec.caption('...'); await rec.click(locator); await rec.hold(2); ...
//   const seconds = await rec.close();
import { chromium, devices } from 'playwright';
import ffmpeg from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import { defaultTheme, overlayCss } from './overlays.mjs';

export { devices, ffmpeg };
export const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
export const lerp = (a, b, t) => a + (b - a) * t;

/**
 * @param {object}   o
 * @param {string}   o.url          page to record
 * @param {object}   o.context      Playwright newContext options (viewport, deviceScaleFactor, device preset…)
 * @param {number}   [o.fps=60]
 * @param {string}   [o.video='video.mp4']  silent video written while recording
 * @param {object}   [o.theme]      colours/fonts of the caption, end card and click ripple (see overlays.mjs)
 * @param {string}   [o.css]        extra page CSS: viewport tweaks, end card layout
 * @param {string}   [o.endCard]    inner HTML of the end card
 * @param {'arrow'|'finger'} [o.cursor='arrow']  finger only shows around a tap
 * @param {{x,y}}    [o.mouse]      where the pointer starts
 * @param {Function} [o.beforeLoad] async (page) => void, e.g. route interception; runs before the clock and navigation
 */
export async function createRecorder({
  url, context, fps = 60, video = 'video.mp4', theme = {}, css = '', endCard = '',
  cursor = 'arrow', mouse = { x: 0, y: 0 }, beforeLoad,
}) {
  const th = { ...defaultTheme, ...theme };
  const finger = cursor === 'finger';
  const b = await chromium.launch();
  const ctx = await b.newContext(context);
  const p = await ctx.newPage();
  await p.addInitScript(({ css, endCard, finger }) => {
    Element.prototype.scrollIntoView = function () {}; // native smooth scroll ignores the fake clock
    addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = css;
      document.head.appendChild(style);
      const add = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.documentElement.appendChild(e); return e; };
      add('d-cap', '');
      add('d-end', endCard);
      const c = add('d-cursor', '<svg width="22" height="30" viewBox="0 0 22 30"><path d="M2 2v23l6-6 4 9 4-2-4-8h8z" fill="#111" stroke="#fff" stroke-width="2"/></svg>');
      c.style.cssText = 'position:fixed;left:-50px;top:-50px;z-index:2147483647;pointer-events:none';
      if (finger) { // a fingertip instead of an arrow
        c.innerHTML = '';
        c.style.cssText += ';width:36px;height:36px;border-radius:50%;background:rgba(27,30,58,.28);border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35);opacity:0;transition:none';
      }
      const off = finger ? 20 : 2;
      addEventListener('mousemove', e => { c.style.left = e.clientX - off + 'px'; c.style.top = e.clientY - off + 'px'; }, true);
    });
  }, { css: overlayCss(th) + css, endCard, finger });
  if (beforeLoad) await beforeLoad(p);

  await p.clock.install();
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.clock.pauseAt(Date.now() + 2000);

  const enc = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-an', video],
    { stdio: ['pipe', 'inherit', 'inherit'] });

  let n = 0;
  const now = () => n / fps;
  // What happened when, for the soundtrack and for compositions: every click, every key, named marks.
  const events = { fps, clicks: [], keys: [], marks: {} };
  const mark = name => { events.marks[name] = now(); };

  // Tweens run alongside whatever else is happening.
  let tweens = [];
  const tween = (s, fn) => tweens.push({ from: n, len: Math.max(1, Math.round(s * fps)), fn });

  async function frame() {
    for (const w of tweens) await w.fn(Math.min(1, (n - w.from + 1) / w.len));
    tweens = tweens.filter(w => n - w.from + 1 < w.len);
    await p.clock.runFor(Math.round((n + 1) * 1000 / fps) - Math.round(n * 1000 / fps));
    await p.evaluate(t => {
      const starts = (window.__starts ??= new WeakMap());
      for (const a of document.getAnimations()) {
        if (!starts.has(a)) starts.set(a, t);
        a.pause(); a.currentTime = t - starts.get(a);
      }
    }, n * 1000 / fps);
    const img = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!enc.stdin.write(img)) await new Promise(r => enc.stdin.once('drain', r));
    n++;
  }
  const hold = async s => { for (let i = 0; i < Math.round(s * fps); i++) await frame(); };
  const holdUntil = async s => { while (now() < s) await frame(); };

  // Camera: scale the body toward a document point. Overlays sit outside <body>, so they stay put.
  let cam = { s: 1, x: 0, y: 0 };
  const zoom = (s, x, y, dur) => { // x, y = document point to push toward
    const from = { ...cam }, to = { s, x: s === 1 ? from.x : x, y: s === 1 ? from.y : y };
    tween(dur, async t => {
      const e = ease(t);
      if (from.s === 1) { from.x = to.x; from.y = to.y; }
      cam = { s: lerp(from.s, to.s, e), x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) };
      await p.evaluate(c => {
        document.body.style.transformOrigin = `${c.x}px ${c.y}px`;
        document.body.style.transform = c.s === 1 ? '' : `scale(${c.s})`;
      }, cam);
    });
  };
  const caption = async text => {
    await p.evaluate(t => { document.getElementById('d-cap').textContent = t; }, text);
    tween(0.3, t => p.evaluate(o => (document.getElementById('d-cap').style.opacity = o), t));
  };
  // Cross-fade from the page to the end card (caption and pointer fade out).
  const showEndCard = (s = 0.5) => tween(s, t => p.evaluate(o => {
    document.getElementById('d-end').style.opacity = o;
    document.getElementById('d-cap').style.opacity = 1 - o;
    document.getElementById('d-cursor').style.opacity = 1 - o;
  }, t));

  // Pointer
  async function move(x, y, s) {
    const x0 = mouse.x, y0 = mouse.y, k = Math.round(s * fps);
    for (let i = 1; i <= k; i++) { mouse.x = lerp(x0, x, ease(i / k)); mouse.y = lerp(y0, y, ease(i / k)); await p.mouse.move(mouse.x, mouse.y); await frame(); }
  }
  const ripple = () => p.evaluate(([x, y, [border, fill]]) => {
    const r = document.createElement('div');
    r.style.cssText = `position:fixed;left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;border:5px solid ${border};background:${fill};z-index:2147483646;pointer-events:none`;
    document.documentElement.appendChild(r);
    r.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'forwards' });
  }, [mouse.x, mouse.y, th.ripple]);
  const dot = o => finger && p.evaluate(v => (document.getElementById('d-cursor').style.opacity = v), o);
  async function click(loc, dur = 0.6) {
    const r = await loc.boundingBox();
    await dot(1); // on a phone the fingertip shows only around a tap
    await move(r.x + r.width / 2, r.y + r.height / 2, dur);
    events.clicks.push(now()); await ripple();
    await p.mouse.down(); await frame(); await p.mouse.up();
    if (finger) { await hold(0.25); await dot(0); await p.mouse.move(1, 1); } // no lingering hover
  }
  async function type(text, perKey = 0.07) {
    for (const ch of text) { events.keys.push(now()); await p.keyboard.type(ch); await hold(perKey); }
  }
  async function scrollTo(y, s) {
    const y0 = await p.evaluate(() => scrollY), k = Math.round(s * fps);
    for (let i = 1; i <= k; i++) { await p.evaluate(v => scrollTo(0, v), lerp(y0, y, ease(i / k))); await frame(); }
  }
  // document coordinates of an element's centre, measured before any zoom
  const centre = loc => loc.evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY }; });

  async function close() {
    enc.stdin.end();
    await new Promise(r => enc.on('close', r));
    await b.close();
    return now();
  }

  return { page: p, mouse, events, fps, now, mark, frame, hold, holdUntil, tween, zoom, caption, showEndCard,
           move, click, type, scrollTo, centre, close };
}
