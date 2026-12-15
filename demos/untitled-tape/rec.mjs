// Demo recorder v2: ~28 s, zooms, captions, click ripple, synthesized sound, end card.
// Page time advances exactly 1/60 s per screenshot, so every take looks the same.
// Run: npm run setup (once), then npm run record. Needs https://untitledtape.com to be up.
// `npm run record:mobile` (the --mobile flag) records the phone layout instead.
import { chromium, devices } from 'playwright';
import ffmpeg from 'ffmpeg-static';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';

const MOBILE = process.argv.includes('--mobile');
const FPS = 60, PROMPT = 'late-night synthwave drive', OUT = MOBILE ? 'untitled-tape-demo-mobile.mp4' : 'untitled-tape-demo.mp4';
const CACHE = 'api-response.json'; // delete it to fetch a fresh playlist

const b = await chromium.launch();
const ctx = await b.newContext({
  ...(MOBILE ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: false }
             : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }),
  permissions: ['clipboard-read', 'clipboard-write'],
});
const p = await ctx.newPage();
await p.addInitScript(mobile => {
  Element.prototype.scrollIntoView = function () {}; // native smooth scroll ignores the fake clock
  addEventListener('DOMContentLoaded', () => {
    const css = document.createElement('style');
    css.textContent = `html{scroll-behavior:auto!important;overflow-x:hidden}
      #d-cap{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:2147483640;pointer-events:none;
        background:#1b1e3a;color:#fdf6e6;font:700 21px/1.2 'Space Mono',monospace;padding:10px 20px;border-radius:6px;
        border-bottom:4px solid #ffc857;white-space:nowrap;opacity:0}
      #d-end{position:fixed;inset:0;z-index:2147483645;pointer-events:none;background:#f3ebda;opacity:0;
        display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;color:#1b1e3a}
      #d-end .logo{font:900 76px/1 'Archivo Black',sans-serif}
      #d-end .logo span{background:#ffc857;padding:4px 18px;margin-left:14px}
      #d-end .url{font:700 38px 'Space Mono',monospace}
      #d-end .stat{font:400 22px 'Space Mono',monospace;letter-spacing:2px}
      #d-end .cta{font:700 26px 'Space Mono',monospace;background:#ffc857;padding:8px 20px;border-radius:6px}`;
    if (!mobile) css.textContent += `
      /* bottom right keeps the caption off the Try: chips and the left of the list */
      #d-cap{left:auto;right:28px;bottom:14px;transform:none}`;
    if (mobile) css.textContent += `
      #d-cap{bottom:24px;font-size:17px;white-space:normal;width:max-content;max-width:330px;text-align:center}
      #d-end{gap:24px}#d-end .logo{font-size:38px}#d-end .logo span{padding:3px 9px;margin-left:8px}
      #d-end .url{font-size:23px}#d-end .stat{font-size:14px;letter-spacing:1px}#d-end .cta{font-size:16px;padding:6px 12px;text-align:center}
      /* at 390px the site's loading title wraps onto the step labels; remove once that is fixed in the app */
      .rec-overlay .st{font-size:18px!important}`;
    document.head.appendChild(css);
    // Overlays live on <html>, outside <body>, so zooming the body leaves them in place.
    const add = (id, html) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.documentElement.appendChild(e); return e; };
    add('d-cap', '');
    add('d-end', '<div class="logo">UNTITLED<span>TAPE</span></div><div class="url">untitledtape.com</div><div class="stat">18K ARTISTS · 2M TRACKS</div><div class="cta">Free. Describe a mood, get a tape.</div>');
    const c = add('d-cursor', '<svg width="22" height="30" viewBox="0 0 22 30"><path d="M2 2v23l6-6 4 9 4-2-4-8h8z" fill="#111" stroke="#fff" stroke-width="2"/></svg>');
    c.style.cssText = 'position:fixed;left:-50px;top:-50px;z-index:2147483647;pointer-events:none';
    if (mobile) { // a fingertip instead of an arrow
      c.innerHTML = '';
      c.style.cssText += ';width:36px;height:36px;border-radius:50%;background:rgba(27,30,58,.28);border:2px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35);opacity:0;transition:none';
    }
    const off = mobile ? 20 : 2;
    addEventListener('mousemove', e => { c.style.left = e.clientX - off + 'px'; c.style.top = e.clientY - off + 'px'; }, true);
  });
}, MOBILE);

let release, asked;
const gate = new Promise(r => (release = r));
const answered = new Promise(r => (asked = r));
await p.route('**/api/playlists', async route => {
  let reply;
  if (fs.existsSync(CACHE)) reply = { status: 200, contentType: 'application/json', body: fs.readFileSync(CACHE, 'utf8') };
  else {
    const res = await route.fetch();
    reply = { response: res };
    if (res.status() === 200) fs.writeFileSync(CACHE, await res.text());
  }
  asked(reply.status ?? reply.response.status());
  await gate;
  await route.fulfill(reply);
});

await p.clock.install();
await p.goto('https://untitledtape.com', { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.clock.pauseAt(Date.now() + 2000);

const enc = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-an', 'video.mp4'],
  { stdio: ['pipe', 'inherit', 'inherit'] });

let n = 0;
const clicks = [], keys = [];
const now = () => n / FPS;
const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
const lerp = (a, b, t) => a + (b - a) * t;

// Tweens that run alongside whatever else is happening.
let tweens = [];
const tween = (s, fn) => tweens.push({ from: n, len: Math.max(1, Math.round(s * FPS)), fn });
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
  await p.evaluate(t => { const e = document.getElementById('d-cap'); e.textContent = t; }, text);
  tween(0.3, t => p.evaluate(o => (document.getElementById('d-cap').style.opacity = o), t));
};

async function frame() {
  for (const w of tweens) await w.fn(Math.min(1, (n - w.from + 1) / w.len));
  tweens = tweens.filter(w => n - w.from + 1 < w.len);
  await p.clock.runFor(Math.round((n + 1) * 1000 / FPS) - Math.round(n * 1000 / FPS));
  await p.evaluate(t => {
    const starts = (window.__starts ??= new WeakMap());
    for (const a of document.getAnimations()) {
      if (!starts.has(a)) starts.set(a, t);
      a.pause(); a.currentTime = t - starts.get(a);
    }
  }, n * 1000 / FPS);
  const img = await p.screenshot({ type: 'jpeg', quality: 95 });
  if (!enc.stdin.write(img)) await new Promise(r => enc.stdin.once('drain', r));
  n++;
}
const hold = async s => { for (let i = 0; i < Math.round(s * FPS); i++) await frame(); };
const until = async s => { while (now() < s) await frame(); };

let mx = MOBILE ? 330 : 900, my = MOBILE ? 700 : 640;
async function move(x, y, s) {
  const x0 = mx, y0 = my, k = Math.round(s * FPS);
  for (let i = 1; i <= k; i++) { mx = lerp(x0, x, ease(i / k)); my = lerp(y0, y, ease(i / k)); await p.mouse.move(mx, my); await frame(); }
}
function ripple() {
  return p.evaluate(([x, y]) => {
    const r = document.createElement('div');
    r.style.cssText = `position:fixed;left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;border:5px solid #e8590c;background:rgba(255,200,87,.45);z-index:2147483646;pointer-events:none`;
    document.documentElement.appendChild(r);
    r.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'forwards' });
  }, [mx, my]);
}
const dot = o => MOBILE && p.evaluate(v => (document.getElementById('d-cursor').style.opacity = v), o);
async function click(loc, dur = 0.6) {
  const r = await loc.boundingBox();
  await dot(1); // on a phone the fingertip shows only around a tap
  await move(r.x + r.width / 2, r.y + r.height / 2, dur);
  clicks.push(now()); await ripple();
  await p.mouse.down(); await frame(); await p.mouse.up();
  if (MOBILE) { await hold(0.25); await dot(0); await p.mouse.move(1, 1); } // no lingering hover
}
async function scrollTo(y, s) {
  const y0 = await p.evaluate(() => scrollY), k = Math.round(s * FPS);
  for (let i = 1; i <= k; i++) { await p.evaluate(v => scrollTo(0, v), lerp(y0, y, ease(i / k))); await frame(); }
}
// document coordinates of an element's centre, measured before any zoom
const centre = loc => loc.evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY }; });

// 0–3 s: landing screen, start typing at once
const box = p.locator('textarea');
const tape = await centre(box);
await p.mouse.move(mx, my);
await caption('Describe a mood. Get a tape.');
await click(box, 0.5);
await until(1.2);
// 3–10 s: slow push-in while the prompt types
if (MOBILE) zoom(1.08, tape.x, tape.y + 60, 3);
else zoom(1.18, tape.x - 40, tape.y + 150, 3);
await move(MOBILE ? 340 : 930, MOBILE ? 620 : 560, 0.4);
for (const ch of PROMPT) { keys.push(now()); await p.keyboard.type(ch); await hold(0.07); }
await hold(0.5);
zoom(1, 0, 0, 0.8);
await hold(0.9);
// 10–14 s: generate, reels spin
await caption('2. Make my playlist');
await click(p.getByRole('button', { name: /make my playlist/i }), 0.7);
await frame();
if ((await answered) !== 200) throw new Error('playlist API failed');
await hold(3);
release();
// keep frames (and the page clock) running until the list is on screen
for (let i = 0; !(await p.getByRole('button', { name: /save to spotify/i }).count()); i++) {
  if (i > 10 * FPS) throw new Error('playlist never rendered');
  await frame();
}
await hold(0.4);
// 14–22 s: the playlist, then a punch-in on one track
await caption('3. 30 tracks that match');
if (!MOBILE) { // the theme switch: a little personality, and it suits a night-drive playlist
  await scrollTo(0, 0.5);
  await click(p.getByRole('button', { name: 'Night drive', exact: true }), 0.7);
  await hold(1.4);
}
const save = p.getByRole('button', { name: /save to spotify/i });
const listTop = (await centre(save)).y - (MOBILE ? 270 : 90);
await scrollTo(listTop, 1.3);
await hold(1.6);
const row = p.getByText('Roller Mobster', { exact: false }).first();
const track = await centre(row);
// the whole row (title through the Spotify / Apple Music links), so the zoom never crops them
const rowBox = await row.evaluate(e => { let r = e; while (r.parentElement && ![...r.querySelectorAll('a,button')].some(a => /apple music/i.test(a.textContent))) r = r.parentElement; const q = r.getBoundingClientRect(); return { x: q.left + q.width / 2 + scrollX, y: q.top + q.height / 2 + scrollY }; });
if (MOBILE) { // one column: scroll to the track, then zoom only slightly so nothing is cut off
  await scrollTo(track.y - 400, 1);
  zoom(1.12, 195, track.y, 0.8);
  await move(300, (await row.boundingBox()).y + 30, 0.8);
  await hold(2);
  zoom(1, 0, 0, 0.6);
  await scrollTo(listTop, 1);
} else {
  zoom(1.35, rowBox.x, rowBox.y, 1);
  await move(1060, (await row.boundingBox()).y + 20, 1);
  await hold(2.4);
  zoom(1, 0, 0, 0.9);
  await hold(1);
}
// 22–28 s: export, then logo and URL
await caption('4. Export it. No login to copy or download');
await click(p.getByRole('button', { name: /copy spotify links/i }), 0.9);
await hold(2.6);
tween(0.5, t => p.evaluate(o => {
  document.getElementById('d-end').style.opacity = o;
  document.getElementById('d-cap').style.opacity = 1 - o;
  document.getElementById('d-cursor').style.opacity = 1 - o;
}, t));
await hold(3);
enc.stdin.end();
await new Promise(r => enc.on('close', r));
await b.close();

// Sound, all synthesized here so nothing needs a licence: a soft pad, key ticks, button clunks.
const SR = 44100, total = now(), L = Math.ceil(total * SR), a = new Float32Array(L);
const chords = [[146.83, 174.61, 220, 261.63], [196, 246.94, 293.66, 349.23], [130.81, 164.81, 196, 246.94], [110, 138.59, 164.81, 196]]; // Dm7 G7 Cmaj7 A7
const BAR = 3.2;
for (let i = 0; i < L; i++) {
  const t = i / SR, bar = Math.floor(t / BAR), u = t - bar * BAR;
  const env = Math.min(1, u / 0.4) * Math.min(1, (BAR - u) / 0.4);
  let v = 0;
  for (const f of chords[bar % 4]) v += Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t);
  a[i] = v * 0.011 * env * Math.min(1, t / 0.8) * Math.min(1, (total - t) / 1.5);
}
let seed = 1;
const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741823 - 1;
const hit = (at, len, gain, f) => {
  for (let i = 0; i < len * SR; i++) {
    const j = Math.round(at * SR) + i; if (j >= L) return;
    a[j] += gain * Math.exp(-6 * i / (len * SR)) * (0.6 * noise() + Math.sin(2 * Math.PI * f * i / SR));
  }
};
keys.forEach(t => hit(t, 0.025, 0.05, 1800));
clicks.forEach(t => hit(t, 0.09, 0.22, 180));
const wav = Buffer.alloc(44 + L * 2);
wav.write('RIFF'); wav.writeUInt32LE(36 + L * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 2, 28);
wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(L * 2, 40);
for (let i = 0; i < L; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, a[i])) * 32767), 44 + i * 2);
fs.writeFileSync('audio.wav', wav);
execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', 'video.mp4', '-i', 'audio.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', OUT]);
if (!MOBILE) { // landing-page copy: 1080p wide, 30 fps, CRF 24, plus a poster frame
  const WEB = OUT.replace('.mp4', '-web.mp4');
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', OUT, '-vf', 'scale=1920:-2,fps=30', '-c:v', 'libx264', '-crf', '24', '-preset', 'slow', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', WEB]);
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', '9', '-i', OUT, '-frames:v', '1', '-vf', 'scale=1920:-2', '-q:v', '3', OUT.replace('.mp4', '-poster.jpg')]);
  console.log(WEB, (fs.statSync(WEB).size / 1e6).toFixed(1), 'MB');
}
for (const f of ['video.mp4', 'audio.wav']) fs.rmSync(f);
console.log(total.toFixed(1), 's', (fs.statSync(OUT).size / 1e6).toFixed(1), 'MB');
