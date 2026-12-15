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
 * @param {Function} [o.beforeShot] async (page) => void, runs before every screenshot (e.g. wait for images)
 * @param {Date}     [o.clockStart] the time the page believes it is (default: now)
 * @param {number}   [o.pauseAfter=2000] ms of page time after clockStart at which the clock freezes
 * @param {object}   [o.navigation] page.goto options (default: waitUntil networkidle)
 * @param {number}   [o.settle=0]   real ms to wait after loading, for pages that keep fetching
 * @param {number}   [o.quality=95] JPEG quality of each frame
 * @param {{crf,preset}} [o.encode] x264 settings (default crf 20, preset slow)
 * @param {'css'|'crop'} [o.camera='css'] css: zoom() scales the page (overlays stay put).
 *        crop: focus()/wide() crop a larger screenshot, sharper; needs context.viewport and deviceScaleFactor
 * @param {{w,h}}    [o.output]     crop camera only: output size (default: the screenshot size)
 */
export async function createRecorder({
  url, context, fps = 60, video = 'video.mp4', theme = {}, css = '', endCard = '',
  cursor = 'arrow', mouse = { x: 0, y: 0 }, beforeLoad, beforeShot, clockStart, pauseAfter = 2000,
  navigation = { waitUntil: 'networkidle' }, settle = 0, quality = 95, encode = {}, camera = 'css', output,
}) {
  const crop = camera === 'crop';
  const view = context?.viewport, dsf = context?.deviceScaleFactor ?? 1;
  if (crop && !view) throw new Error('camera "crop" needs context.viewport');
  const sharp = crop ? (await import('sharp')).default : null;
  const th = { ...defaultTheme, ...theme };
  const finger = cursor === 'finger';
  const b = await chromium.launch();
  const ctx = await b.newContext(context);
  const p = await ctx.newPage();
  await p.addInitScript(({ css, endCard, finger, crop }) => {
    Element.prototype.scrollIntoView = function () {}; // native smooth scroll ignores the fake clock
    addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = css;
      document.head.appendChild(style);
      const add = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.documentElement.appendChild(e); return e; };
      add('d-cap', '');
      add('d-end', endCard);
      if (crop) { // the camera crops the screenshot, so the caption and end card ride a counter-transformed layer
        const ui = add('d-ui', '');
        ui.style.cssText = 'position:fixed;inset:0;z-index:2147483645;pointer-events:none;transform-origin:0 0';
        ui.append(document.getElementById('d-cap'), document.getElementById('d-end'));
      }
      const c = add('d-cursor', '<svg width="22" height="30" viewBox="0 0 22 30"><path d="M2 2v23l6-6 4 9 4-2-4-8h8z" fill="#111" stroke="#fff" stroke-width="2"/></svg>');
      c.style.cssText = 'position:fixed;left:-50px;top:-50px;z-index:2147483647;pointer-events:none';
      if (finger) { // a fingertip instead of an arrow
        c.innerHTML = '';
        c.style.cssText += ';width:36px;height:36px;border-radius:50%;background:rgba(27,30,58,.28);border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35);opacity:0;transition:none';
      }
      const off = finger ? 20 : 2;
      addEventListener('mousemove', e => { c.style.left = e.clientX - off + 'px'; c.style.top = e.clientY - off + 'px'; }, true);
    });
  }, { css: overlayCss(th) + css, endCard, finger, crop });
  if (beforeLoad) await beforeLoad(p);

  await p.clock.install(clockStart ? { time: clockStart } : undefined);
  await p.goto(url, navigation);
  if (settle) await p.waitForTimeout(settle);
  await p.evaluate(() => document.fonts.ready);
  await p.clock.pauseAt((clockStart ? clockStart.getTime() : Date.now()) + pauseAfter);

  const enc = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', String(encode.crf ?? 20), '-preset', encode.preset ?? 'slow', '-an', video],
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
    if (beforeShot) await beforeShot(p);
    let img = await p.screenshot({ type: 'jpeg', quality });
    if (crop) {
      const r = cropRect();
      img = await sharp(img).extract(r).resize(output?.w ?? view.width * dsf, output?.h ?? view.height * dsf).jpeg({ quality }).toBuffer();
    }
    if (!enc.stdin.write(img)) await new Promise(r => enc.stdin.once('drain', r));
    n++;
  }
  const hold = async s => { for (let i = 0; i < Math.round(s * fps); i++) await frame(); };
  const holdUntil = async s => { while (now() < s) await frame(); };

  // Camera: scale the body toward a document point. Overlays sit outside <body>, so they stay put.
  let cam = { s: 1, x: 0, y: 0 };
  const zoom = (s, x, y, dur) => { // x, y = document point to push toward
    if (crop) throw new Error('zoom() is for the css camera; use focus()/wide()');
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
  // Crop camera: centre the view on a viewport point (x, y) at magnification z; wide() goes back to the whole page.
  let look = { x: view ? view.width / 2 : 0, y: view ? view.height / 2 : 0, z: 1 };
  function cropRect() { // in screenshot pixels, kept inside the page
    const W = view.width * dsf, H = view.height * dsf, w = Math.round(W / look.z), h = Math.round(H / look.z);
    return { left: Math.round(Math.min(Math.max(look.x * dsf - w / 2, 0), W - w)), top: Math.round(Math.min(Math.max(look.y * dsf - h / 2, 0), H - h)), width: w, height: h };
  }
  const focus = (x, y, z, dur = 0.8) => {
    if (!crop) throw new Error('focus() is for the crop camera; use zoom()');
    const from = { ...look }, to = { x, y, z };
    tween(dur, async t => {
      const e = ease(t);
      look = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), z: lerp(from.z, to.z, e) };
      const r = cropRect();
      await p.evaluate(([l, t, s]) => { document.getElementById('d-ui').style.transform = `translate(${l}px,${t}px) scale(${s})`; }, [r.left / dsf, r.top / dsf, 1 / look.z]);
    });
  };
  const wide = (dur = 0.8) => focus(view.width / 2, view.height / 2, 1, dur);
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
  // pause: seconds to rest on the target before pressing; maxHalfWidth: aim no further right than this
  // from the element's left edge (so a wide row is clicked near its start).
  async function click(loc, dur = 0.6, { pause = 0, maxHalfWidth = Infinity } = {}) {
    const r = await loc.boundingBox();
    await dot(1); // on a phone the fingertip shows only around a tap
    await move(r.x + Math.min(r.width / 2, maxHalfWidth), r.y + r.height / 2, dur);
    if (pause) await hold(pause);
    events.clicks.push(now()); await ripple();
    await p.mouse.down(); await frame(); await p.mouse.up();
    if (finger) { await hold(0.25); await dot(0); await p.mouse.move(1, 1); } // no lingering hover
    return r;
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
    await ctx.close(); // also writes a HAR snapshot when one is being recorded
    await b.close();
    return now();
  }

  return { page: p, context: ctx, mouse, events, fps, now, mark, frame, hold, holdUntil, tween, zoom, focus, wide, caption, showEndCard,
           move, click, type, scrollTo, centre, close };
}
