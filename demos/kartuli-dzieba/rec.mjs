// Kartuli Dzieba demo: search, filters, one event, with captions, synthesized sound and an end card.
// The engine (frozen clock, crop camera, overlays, sound, ffmpeg steps) lives in ../lib; this file is the storyboard.
// node rec.mjs desk|phone            replay the saved snapshot (data/*.zip)
// node rec.mjs desk|phone --fresh    record against the live site and overwrite the snapshot
import { createRecorder, devices, synthSoundtrack, mux } from '../lib/index.mjs';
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
const view = phone ? { width: 390, height: 693 } : { width: 1280, height: 800 };
const out = phone ? { w: 1080, h: 1920, file: 'out/vertical.mp4' } : { w: 1920, h: 1200, file: 'out/desktop.mp4' };

const css = `html{scroll-behavior:auto!important}
  #d-end{gap:22px}`
  + (phone ? `
  #d-cap{top:10px;bottom:auto;font-size:17px;white-space:normal;width:max-content;max-width:330px;text-align:center}`
  : `
  #d-cap{left:auto;right:28px;bottom:14px;transform:none}`);
const star = '<svg width="96" height="96" viewBox="-12 -12 24 24" fill="none" stroke="#e8b54a" stroke-width="1.6"><path d="M0-11 2.6-6.3 7.8-7.8 6.3-2.6 11 0 6.3 2.6 7.8 7.8 2.6 6.3 0 11-2.6 6.3-7.8 7.8-6.3 2.6-11 0-6.3-2.6-7.8-7.8-2.6-6.3Z"/><circle r="2.2" fill="#e8b54a"/></svg>';

const rec = await createRecorder({
  url: 'https://www.kartulidzeba.app',
  context: { ...(phone ? devices['iPhone 13'] : {}), viewport: view, deviceScaleFactor: 3 },
  camera: 'crop', output: out, quality: 93, encode: { preset: 'medium' },
  clockStart: new Date(NOW), pauseAfter: 60_000,
  navigation: { waitUntil: 'load', timeout: 90000 }, settle: 4000,
  theme: { ink: '#4a0f1f', paper: '#4a0f1f', endText: '#fff', accent: '#e8b54a', captionText: '#fff6e6',
           captionFont: "600 21px/1.2 system-ui,sans-serif", ripple: ['#e8b54a', 'rgba(232,181,74,.55)'] },
  css,
  endCard: `${star}<div style="font-size:34px;font-weight:600">ქართული ძიება</div><div style="font-size:24px;color:#f0d9b0">kartulidzeba.app</div>`,
  cursor: phone ? 'finger' : 'arrow',
  mouse: { x: view.width * 0.85, y: view.height * 0.7 },
  video: 'out/video.mp4',
  beforeLoad: async p => {
    const ctx = p.context();
    await ctx.routeFromHAR(har, fresh ? { update: true, updateContent: 'attach' } : { notFound: 'abort' });
    await ctx.route(/\/api\/events|posthog|cloudflareinsights/, r => r.abort());   // keep test visits out of analytics
    await p.addInitScript(() => addEventListener('DOMContentLoaded', () => {
      // Open exhibitions read "Until 15 Jan", as in the fix that was not deployed yet.
      for (const small of document.querySelectorAll('.fcard small')) {
        const day = small.querySelector('[data-fmt="day"]');
        if (day && day.textContent.includes('15 Oct')) { day.nextSibling.textContent = day.nextSibling.textContent.replace('All day', 'Until 15 Jan'); day.remove(); }
      }
    }));
  },
  // wait for images in view, so a slow snapshot never shows a half-loaded card
  beforeShot: p => p.evaluate(() => Promise.all([...document.images].filter(i => { const r = i.getBoundingClientRect(); return !i.complete && r.width && r.bottom > 0 && r.top < innerHeight; }).map(i => new Promise(d => { i.onload = i.onerror = d; })))),
});
const { page: p, hold, focus, wide, caption, click } = rec;
const shot = name => p.screenshot({ path: `out/${phone ? 'phone' : 'desk'}-${name}.png`, scale: 'css' });
const vis = sel => p.locator(sel).filter({ visible: true }).first();
const state = async name => console.log(name, await p.evaluate(() => `${document.querySelector('#when-title').textContent} | ${document.querySelector('#when-title').parentElement.textContent.match(/\d+ events?/)?.[0]}`));
const tap = (loc, s) => click(loc, s, { pause: 0.15, maxHalfWidth: 300 });

await p.mouse.move(rec.mouse.x, rec.mouse.y);
await hold(2.2);
// Search
await caption('Search in plain words');
const q = await p.locator('#q').boundingBox();
focus(q.x + q.width / 2, q.y + q.height / 2 + (phone ? 120 : 140), phone ? 1 : 1.6, 1);
await tap(p.locator('#q'), 0.8);
await rec.type(QUERY, 0.08);
await hold(0.5);
const reply = p.waitForResponse(r => r.url().includes('/api/search'), { timeout: 15000 }).catch(() => null);
await p.keyboard.press('Enter');
console.log('search', (await reply)?.status());
await p.locator('#q').blur();
wide(1);
await hold(3); await shot('1-search'); await state('search');
// Clear, then narrow by day and category
await caption('Pick a day, then a category');
await tap(p.locator('#q'), 0.5);
await p.keyboard.press('Meta+A'); await p.keyboard.press('Backspace');
await p.keyboard.press('Escape'); await p.locator('#q').blur();
await hold(0.8);
const day = phone ? vis('.days button[data-v="tomorrow"]') : p.locator(`.sd[data-day="${DAY}"]`);
let r = await day.boundingBox();
focus(r.x + r.width / 2, r.y + 60, phone ? 1 : 1.5);
await tap(day); await hold(1.4);
const category = vis(`.cats button[data-v="${CATEGORY}"]`);
r = await category.boundingBox();
focus(r.x + (phone ? 100 : 200), r.y + 40, phone ? 1 : 1.5);
await tap(category); await hold(1.4); await shot('2-filtered'); await state('filtered');
wide();
if (!phone) {
  // The district with the most events under the current filters.
  await caption('Or by district');
  const busiest = await p.evaluate(() => [...document.querySelectorAll('.opt[data-k="district"]')].sort((a, b) => b.querySelector('i').textContent - a.querySelector('i').textContent)[0].dataset.v);
  const district = p.locator(`.opt[data-k="district"][data-v="${busiest}"]`);
  console.log('district', await district.textContent());
  r = await district.boundingBox();
  focus(r.x + 250, r.y, 1.6);
  await tap(district); await hold(1.6); await shot('3-district'); await state('district');
  wide();
}
await hold(0.6);
console.log('sections', await p.evaluate(() => [...document.querySelectorAll('.bh')].map(h => h.textContent).join(' / ')));
// One event
await caption('Open any event for the details');
const row = vis('article.row');
await tap(row, 0.8);
await hold(0.5);
const pv = vis('.preview, #preview, [class*="preview"]');
r = await pv.boundingBox().catch(() => null);
if (r && !phone) focus(r.x + r.width / 2, 300, 1.55, 0.9);
await hold(2.6); await shot('4-event');
wide(0.7); await hold(0.8);
// End card
rec.showEndCard(0.5);
await hold(2.5); await shot('5-end');
const total = await rec.close();

// Sound: a slow Fmaj7 Em7 Dm7 Cmaj7 pad (a descending, jazzy line), key ticks and soft clunks at the logged times.
synthSoundtrack({
  duration: total, bar: 4, file: 'out/audio.wav',
  chords: [[174.61, 220, 261.63, 329.63], [164.81, 196, 246.94, 293.66], [146.83, 174.61, 220, 261.63], [130.81, 164.81, 196, 246.94]],
  hits: [{ at: rec.events.keys, len: 0.025, gain: 0.05, freq: 1800 }, { at: rec.events.clicks, len: 0.09, gain: 0.2, freq: 190 }],
});
mux({ video: 'out/video.mp4', audio: 'out/audio.wav', out: out.file });
for (const f of ['out/video.mp4', 'out/audio.wav']) fs.rmSync(f);
console.log(out.file, rec.events.clicks.length, 'clicks', total.toFixed(1), 's', (fs.statSync(out.file).size / 1e6).toFixed(1), 'MB');
