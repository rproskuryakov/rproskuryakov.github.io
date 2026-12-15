// Frame-by-frame recorder. The page clock is frozen and advances exactly 1/fps s per screenshot, so
// motion stays smooth however slow the machine or the backend is. Frames are piped into ffmpeg.
//
// The recording is clean: no captions, zoom or end card in the pixels. Those are written to an events file
// (marks, captions, zooms, clicks, keys) and drawn afterwards by the Remotion composition in ./remotion.
//
//   const rec = await createRecorder({ url, context, video, events });
//   rec.caption('Search', '1'); await rec.click(locator); await rec.hold(2); rec.end(); ...
//   await rec.close();
import { chromium, devices } from 'playwright';
import ffmpeg from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

export { devices, ffmpeg };
export const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
export const lerp = (a, b, t) => a + (b - a) * t;

/**
 * @param {object}   o
 * @param {string}   o.url          page to record
 * @param {object}   o.context      Playwright newContext options (viewport, deviceScaleFactor, device preset…)
 * @param {string}   o.video        the clean video to write, e.g. public/demo.mp4
 * @param {string}   o.events       the events file to write, e.g. public/demo.events.json
 * @param {number}   [o.fps=60]
 * @param {string}   [o.css]        extra page CSS for the take (viewport tweaks)
 * @param {'arrow'|'finger'|'touch'} [o.cursor='arrow']  finger: a fingertip that travels, shown around a tap.
 *        touch: the dot appears at the target and the click is a real touch tap (needs context hasTouch)
 * @param {string[]|false} [o.ripple] click ripple [border, fill], or false for none
 * @param {boolean}  [o.instantScroll] keep scrollIntoView working, but instantly (default: it does nothing)
 * @param {string}   [o.failShot='out/fail.png'] where waitFor() saves a screenshot when it times out
 * @param {{x,y}}    [o.mouse]      where the pointer starts
 * @param {Function} [o.beforeLoad] async (page) => void, e.g. route interception; runs before the clock and navigation
 * @param {Function} [o.beforeShot] async (page) => void, runs before every screenshot (e.g. wait for images)
 * @param {Date}     [o.clockStart] the time the page believes it is (default: now)
 * @param {number}   [o.pauseAfter=2000] ms of page time after clockStart at which the clock freezes
 * @param {object}   [o.navigation] page.goto options (default: waitUntil networkidle)
 * @param {number}   [o.settle=0]   real ms to wait after loading, for pages that keep fetching
 * @param {number}   [o.quality=95] JPEG quality of each frame
 * @param {{crf,preset}} [o.encode] x264 settings (default crf 20, preset slow)
 */
export async function createRecorder({
  url, context, video, events: eventsFile, fps = 60, css = '', cursor = 'arrow', ripple = ['#e8590c', 'rgba(255,200,87,.45)'], instantScroll = false, failShot = 'out/fail.png',
  mouse = { x: 0, y: 0 }, beforeLoad, beforeShot, clockStart, pauseAfter = 2000,
  navigation = { waitUntil: 'networkidle' }, settle = 0, quality = 95, encode = {},
}) {
  const finger = cursor === 'finger', touch = cursor === 'touch';
  for (const f of [video, eventsFile]) fs.mkdirSync(f.replace(/[^/]*$/, '') || '.', { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext(context);
  const p = await ctx.newPage();
  await p.addInitScript(({ css, finger, touch, instantScroll }) => {
    if (instantScroll) { // the app still scrolls, but not smoothly, which would ignore the fake clock
      const siv = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (a) { siv.call(this, { block: a?.block ?? 'nearest', behavior: 'instant' }); };
    } else Element.prototype.scrollIntoView = function () {}; // native smooth scroll ignores the fake clock
    addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'html{scroll-behavior:auto!important}' + css;
      document.head.appendChild(style);
      const c = document.createElement('div');
      c.id = 'd-cursor';
      c.innerHTML = '<svg width="22" height="30" viewBox="0 0 22 30"><path d="M2 2v23l6-6 4 9 4-2-4-8h8z" fill="#111" stroke="#fff" stroke-width="2"/></svg>';
      c.style.cssText = 'position:fixed;left:-50px;top:-50px;z-index:2147483647;pointer-events:none';
      document.documentElement.appendChild(c);
      if (finger) { // a fingertip instead of an arrow
        c.innerHTML = '';
        c.style.cssText += ';width:36px;height:36px;border-radius:50%;background:rgba(27,30,58,.28);border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35);opacity:0;transition:none';
      }
      if (touch) { // a dot placed at the tap target; no pointer to follow
        c.innerHTML = '';
        c.style.cssText = 'position:fixed;left:-99px;top:-99px;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(20,26,46,.28);border:2px solid rgba(255,255,255,.9);box-shadow:0 0 0 1px rgba(20,26,46,.35);z-index:2147483647;pointer-events:none;opacity:0';
        return;
      }
      const off = finger ? 20 : 2;
      addEventListener('mousemove', e => { c.style.left = e.clientX - off + 'px'; c.style.top = e.clientY - off + 'px'; }, true);
    });
  }, { css, finger, touch, instantScroll });
  if (beforeLoad) await beforeLoad(p);

  await p.clock.install(clockStart ? { time: clockStart } : undefined);
  await p.goto(url, navigation);
  if (settle) await p.waitForTimeout(settle);
  await p.evaluate(() => document.fonts.ready);
  await p.clock.pauseAt((clockStart ? clockStart.getTime() : Date.now()) + pauseAfter);

  const enc = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p', '-c:v', 'libx264', '-crf', String(encode.crf ?? 20), '-preset', encode.preset ?? 'slow', '-an', video],
    { stdio: ['pipe', 'inherit', 'inherit'] });

  let n = 0;
  const now = () => +(n / fps).toFixed(3);
  // What happened when, in seconds into the video. The composition and the soundtrack are driven by this.
  const events = { fps, marks: {}, clicks: [], keys: [], captions: [], zooms: [] };
  const mark = name => { events.marks[name] = now(); };

  async function frame() {
    await p.clock.runFor(Math.round((n + 1) * 1000 / fps) - Math.round(n * 1000 / fps));
    await p.evaluate(t => {
      const starts = (window.__starts ??= new WeakMap());
      for (const a of document.getAnimations()) {
        if (!starts.has(a)) starts.set(a, t);
        a.pause(); a.currentTime = t - starts.get(a);
      }
    }, n * 1000 / fps);
    if (beforeShot) await beforeShot(p);
    const img = await p.screenshot({ type: 'jpeg', quality });
    if (!enc.stdin.write(img)) await new Promise(r => enc.stdin.once('drain', r));
    n++;
  }
  const hold = async s => { for (let i = 0; i < Math.round(s * fps); i++) await frame(); };
  const holdUntil = async s => { while (now() < s) await frame(); };

  // Edit decisions, logged for the composition rather than drawn into the page.
  const caption = (text, step = null) => events.captions.push({ t: now(), text, step });
  const end = () => mark('end'); // the end card starts here; keep recording a few seconds after it
  // A zoom that starts now and lasts until .end(). Desktop: { s, x, y } magnifies s times around the
  // viewport point (x, y). Phone: { y0, y1 } lifts that band of the page out and enlarges it.
  // Optional rampIn / rampOut (seconds) set how slowly it eases in and out.
  const zoom = spec => {
    const z = { ...spec, from: now() };
    events.zooms.push(z);
    // end(ramp): start easing out now and be fully out ramp seconds later (the next zoom may start after that)
    return { end(ramp = 0) { if (ramp) z.rampOut = ramp; z.to = now() + ramp; } };
  };

  // Pointer
  async function move(x, y, s) {
    const x0 = mouse.x, y0 = mouse.y, k = Math.round(s * fps);
    for (let i = 1; i <= k; i++) { mouse.x = lerp(x0, x, ease(i / k)); mouse.y = lerp(y0, y, ease(i / k)); await p.mouse.move(mouse.x, mouse.y); await frame(); }
  }
  const showRipple = () => ripple && p.evaluate(([x, y, [border, fill]]) => {
    const r = document.createElement('div');
    r.style.cssText = `position:fixed;left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;border:5px solid ${border};background:${fill};z-index:2147483646;pointer-events:none`;
    document.documentElement.appendChild(r);
    r.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'forwards' });
  }, [mouse.x, mouse.y, ripple]);
  const dot = o => finger && p.evaluate(v => (document.getElementById('d-cursor').style.opacity = v), o);
  // name: also records a mark with that name; pause: seconds to rest on the target before pressing;
  // maxHalfWidth: aim no further right than this from the element's left edge (so a wide row is clicked near its start).
  async function click(loc, dur = 0.6, { name, pause = 0, maxHalfWidth = Infinity } = {}) {
    const r = await loc.boundingBox();
    if (name) mark(name);
    if (touch) { // the dot grows in at the target, presses, taps, then fades
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      const at = (o, k) => p.evaluate(([x, y, o, k]) => Object.assign(document.getElementById('d-cursor').style, { left: x + 'px', top: y + 'px', opacity: o, transform: `scale(${k})` }), [x, y, o, k]);
      for (let i = 1; i <= 14; i++) { await at(i / 14, 1.5 - 0.5 * i / 14); await frame(); }
      await hold(0.1);
      await at(1, 0.75); await hold(0.1);
      events.clicks.push({ t: now(), x: Math.round(x), y: Math.round(y), name });
      await p.touchscreen.tap(x, y);
      for (let i = 1; i <= 16; i++) { await at(1 - i / 16, 0.75 + 0.5 * i / 16); await frame(); }
      return r;
    }
    await dot(1); // on a phone the fingertip shows only around a tap
    const x = r.x + Math.min(r.width / 2, maxHalfWidth), y = r.y + r.height / 2;
    await move(x, y, dur);
    if (pause) await hold(pause);
    events.clicks.push({ t: now(), x: Math.round(x), y: Math.round(y), name });
    await showRipple();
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
  // Let the app and its backend catch up without recording the wait: the page clock runs, no frames are written.
  async function waitFor(cond, label, seconds = 90) {
    const end = Date.now() + seconds * 1000;
    while (Date.now() < end) {
      await p.clock.runFor(100);
      if (await cond().catch(() => false)) { console.log('ok', label); return; }
      await new Promise(r => setTimeout(r, 150));
    }
    await p.screenshot({ path: failShot });
    throw new Error('timed out: ' + label);
  }
  // an element's centre and size in viewport coordinates (what the composition's zoom expects);
  // docY is the centre's position on the whole page, for scrolling to it
  const rect = async loc => {
    const r = await loc.boundingBox();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, y0: r.y, y1: r.y + r.height, w: r.width, h: r.height, docY: r.y + r.height / 2 + await p.evaluate(() => scrollY) };
  };

  async function close() {
    events.frames = n;
    for (const z of events.zooms) z.to ??= now();
    fs.writeFileSync(eventsFile, JSON.stringify(events, null, 1));
    enc.stdin.end();
    await new Promise(r => enc.on('close', r));
    await ctx.close(); // also writes a HAR snapshot when one is being recorded
    await b.close();
    return now();
  }

  return { page: p, context: ctx, mouse, events, fps, now, mark, frame, hold, holdUntil, caption, end, zoom,
           move, click, type, scrollTo, rect, waitFor, close };
}
