// Kartuli Dzieba demo recorder: search, filters, one event. Writes a clean video, an events file (marks, captions,
// zooms, clicks, keys) and a synthesized soundtrack; the Remotion composition (src/index.js, src/phone.js) adds
// captions, zooms, the end card and the sound.
// node rec.mjs desk|phone            replay the saved snapshot (data/*.zip)
// node rec.mjs desk|phone --fresh    record against the live site and overwrite the snapshot
import { createRecorder, devices, synthSoundtrack } from '../lib/index.mjs';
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
const NAME = phone ? 'kartuli-phone' : 'kartuli-desk';
if (!fresh && !fs.existsSync(har)) throw new Error(`No snapshot at ${har}; run with --fresh`);
fs.mkdirSync('data', { recursive: true });
fs.mkdirSync('out', { recursive: true });
const view = phone ? { width: 390, height: 693 } : { width: 1280, height: 800 };

const rec = await createRecorder({
  url: 'https://www.kartulidzeba.app',
  video: `public/${NAME}.mp4`,
  events: `public/${NAME}.events.json`,
  context: { ...(phone ? devices['iPhone 13'] : {}), viewport: view, deviceScaleFactor: phone ? 3 : 2 },
  quality: 93, encode: { preset: 'medium' },
  clockStart: new Date(NOW), pauseAfter: 60_000,
  navigation: { waitUntil: 'load', timeout: 90000 }, settle: 4000,
  ripple: ['#e8b54a', 'rgba(232,181,74,.55)'],
  cursor: phone ? 'finger' : 'arrow',
  mouse: { x: view.width * 0.85, y: view.height * 0.7 },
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
const { page: p, hold, caption, zoom, rect } = rec;
const shot = name => p.screenshot({ path: `out/${phone ? 'phone' : 'desk'}-${name}.png`, scale: 'css' });
const vis = sel => p.locator(sel).filter({ visible: true }).first();
const state = async name => console.log(name, await p.evaluate(() => `${document.querySelector('#when-title').textContent} | ${document.querySelector('#when-title').parentElement.textContent.match(/\d+ events?/)?.[0]}`));
const tap = (loc, s, name) => rec.click(loc, s, { pause: 0.15, maxHalfWidth: 300, name });

await p.mouse.move(rec.mouse.x, rec.mouse.y);
await hold(2.2);
// Search
caption('Search in plain words', '1');
const q = await rect(p.locator('#q'));
const zSearch = phone ? null : zoom({ s: 1.6, x: q.x, y: q.y + 140, rampIn: 1 });
await tap(p.locator('#q'), 0.8, 'search');
await rec.type(QUERY, 0.08);
await hold(0.5);
const reply = p.waitForResponse(r => r.url().includes('/api/search'), { timeout: 15000 }).catch(() => null);
await p.keyboard.press('Enter');
console.log('search', (await reply)?.status());
await p.locator('#q').blur();
zSearch?.end(1);
await hold(3); await shot('1-search'); await state('search');
// Clear, then narrow by day and category
caption('Pick a day, then a category', '2');
await tap(p.locator('#q'), 0.5);
await p.keyboard.press('Meta+A'); await p.keyboard.press('Backspace');
await p.keyboard.press('Escape'); await p.locator('#q').blur();
await hold(0.8);
const day = phone ? vis('.days button[data-v="tomorrow"]') : p.locator(`.sd[data-day="${DAY}"]`);
const category = vis(`.cats button[data-v="${CATEGORY}"]`);
const d = await rect(day), c = await rect(category);
// one zoom frames the day strip and the category chips together
const zFilter = phone ? null : zoom({ s: 1.5, x: (d.x + c.x) / 2 + 60, y: (d.y + c.y) / 2 + 30, rampIn: 0.8 });
await tap(day); await hold(1.4);
await tap(category); await hold(1.4); await shot('2-filtered'); await state('filtered');
zFilter?.end(0.8);
if (!phone) {
  await hold(0.8);
  // The district with the most events under the current filters.
  caption('Or by district', '3');
  const busiest = await p.evaluate(() => [...document.querySelectorAll('.opt[data-k="district"]')].sort((a, b) => b.querySelector('i').textContent - a.querySelector('i').textContent)[0].dataset.v);
  const district = p.locator(`.opt[data-k="district"][data-v="${busiest}"]`);
  console.log('district', await district.textContent());
  const r = await rect(district);
  const zDistrict = zoom({ s: 1.6, x: r.x - r.w / 2 + 250, y: r.y0, rampIn: 0.8 });
  await tap(district); await hold(1.6); await shot('3-district'); await state('district');
  zDistrict.end(0.8);
  await hold(0.8);
}
await hold(0.6);
console.log('sections', await p.evaluate(() => [...document.querySelectorAll('.bh')].map(h => h.textContent).join(' / ')));
// One event
caption('Open any event for the details', phone ? '3' : '4');
const row = vis('article.row');
await tap(row, 0.8, 'event');
await hold(0.5);
const pv = vis('.preview, #preview, [class*="preview"]');
const pr = await pv.boundingBox().catch(() => null);
const zEvent = pr && !phone ? zoom({ s: 1.55, x: pr.x + pr.width / 2, y: 300, rampIn: 0.9 }) : null;
await hold(2.6); await shot('4-event');
zEvent?.end(0.7); await hold(0.8);
rec.end();
await hold(2.5); await shot('5-end');
const total = await rec.close();

// Sound: a slow Fmaj7 Em7 Dm7 Cmaj7 pad (a descending, jazzy line), key ticks and soft clunks at the logged times.
synthSoundtrack({
  duration: total, bar: 4, file: `public/${NAME}.wav`,
  chords: [[174.61, 220, 261.63, 329.63], [164.81, 196, 246.94, 293.66], [146.83, 174.61, 220, 261.63], [130.81, 164.81, 196, 246.94]],
  hits: [{ at: rec.events.keys, len: 0.025, gain: 0.05, freq: 1800 }, { at: rec.events.clicks.map(c => c.t), len: 0.09, gain: 0.2, freq: 190 }],
});
console.log(`public/${NAME}.mp4`, rec.events.clicks.length, 'clicks', total.toFixed(1), 's', (fs.statSync(`public/${NAME}.mp4`).size / 1e6).toFixed(1), 'MB');
