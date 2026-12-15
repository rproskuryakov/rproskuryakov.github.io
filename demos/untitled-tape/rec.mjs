// Untitled Tape demo recorder: drives the live site and writes a clean video plus an events file
// (marks, captions, zooms, clicks, keys) and a synthesized soundtrack. Captions, zooms, the end card and the
// sound are put together by the Remotion composition: see src/index.js and src/mobile.js.
// Run: npm run setup (once), then npm run record, then npm run render. Needs https://untitledtape.com to be up.
// `npm run record:mobile` (the --mobile flag) records the phone layout instead.
import { createRecorder, devices, synthSoundtrack } from '../lib/index.mjs';
import fs from 'node:fs';

const MOBILE = process.argv.includes('--mobile');
const PROMPT = 'late-night synthwave drive';
const NAME = MOBILE ? 'untitled-tape-mobile' : 'untitled-tape';
const CACHE = 'api-response.json'; // delete it to fetch a fresh playlist

let release, asked;
const gate = new Promise(r => (release = r));
const answered = new Promise(r => (asked = r));

const rec = await createRecorder({
  url: 'https://untitledtape.com',
  video: `public/${NAME}.mp4`,
  events: `public/${NAME}.events.json`,
  context: {
    ...(MOBILE ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: false }
               : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }),
    permissions: ['clipboard-read', 'clipboard-write'],
  },
  css: 'html{overflow-x:hidden}' + (MOBILE
    ? /* at 390px the site's loading title wraps onto the step labels; remove once that is fixed in the app */ '.rec-overlay .st{font-size:18px!important}'
    : ''),
  cursor: MOBILE ? 'finger' : 'arrow',
  mouse: MOBILE ? { x: 330, y: 700 } : { x: 900, y: 640 },
  // Serve the saved playlist so every take shows the same tracks, and hold the reply until the story needs it.
  beforeLoad: p => p.route('**/api/playlists', async route => {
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
  }),
});
const { page: p, hold, holdUntil, frame, move, click, scrollTo, rect, caption, zoom } = rec;

// 0–3 s: landing screen, start typing at once
const box = p.locator('textarea');
const tape = await rect(box);
await p.mouse.move(rec.mouse.x, rec.mouse.y);
caption('Describe a mood. Get a tape.');
await click(box, 0.5, { name: 'prompt' });
await holdUntil(1.2);
// 3–10 s: slow push-in while the prompt types
const push = MOBILE ? zoom({ y0: tape.y0 - 24, y1: tape.y1 + 24 }) : zoom({ s: 1.18, x: tape.x - 40, y: tape.y + 150, rampIn: 3, rampOut: 0.8 });
await move(MOBILE ? 340 : 930, MOBILE ? 620 : 560, 0.4);
await rec.type(PROMPT, 0.07);
await hold(1.3);
push.end();
await hold(0.1);
// 10–14 s: generate, reels spin
caption('Make my playlist', '1');
await click(p.getByRole('button', { name: /make my playlist/i }), 0.7, { name: 'make' });
await frame();
if ((await answered) !== 200) throw new Error('playlist API failed');
await hold(3);
release();
// keep frames (and the page clock) running until the list is on screen
for (let i = 0; !(await p.getByRole('button', { name: /save to spotify/i }).count()); i++) {
  if (i > 10 * rec.fps) throw new Error('playlist never rendered');
  await frame();
}
await hold(0.4);
// 14–22 s: the playlist, then a punch-in on one track
caption('30 tracks that match', '2');
if (!MOBILE) { // the theme switch: a little personality, and it suits a night-drive playlist
  await scrollTo(0, 0.5);
  await click(p.getByRole('button', { name: 'Night drive', exact: true }), 0.7);
  await hold(1.4);
}
const save = p.getByRole('button', { name: /save to spotify/i });
const listTop = (await rect(save)).docY - (MOBILE ? 270 : 90);
await scrollTo(listTop, 1.3);
await hold(1.6);
const row = p.getByText('Roller Mobster', { exact: false }).first();
// the whole row (title through the Spotify / Apple Music links), so the zoom never crops it
const wholeRow = () => row.evaluate(e => { let r = e; while (r.parentElement && ![...r.querySelectorAll('a,button')].some(a => /apple music/i.test(a.textContent))) r = r.parentElement; const q = r.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, y0: q.top, y1: q.bottom }; });
if (MOBILE) { // one column: scroll the track to the middle, then lift its row out as a card
  await scrollTo((await rect(row)).docY - 400, 1);
  const r = await wholeRow();
  const card = zoom({ y0: r.y0 - 10, y1: r.y1 + 10 });
  await move(300, (await row.boundingBox()).y + 30, 0.8);
  await hold(1.5);
  await hold(0.5);
  card.end();
  await scrollTo(listTop, 1);
} else { // bring the row into view first, so the zoom frames it
  await scrollTo((await rect(row)).docY - 360, 1);
  const r = await wholeRow();
  const punch = zoom({ s: 1.35, x: r.x, y: r.y, rampIn: 1, rampOut: 0.9 });
  await move(1060, (await row.boundingBox()).y + 20, 1);
  await hold(2.4);
  await hold(0.9);
  punch.end();
  await hold(0.1);
}
// 22–28 s: export, then logo and URL
caption('Export it. No login to copy or download', '3');
await click(p.getByRole('button', { name: /copy spotify links/i }), 0.9, { name: 'export' });
await hold(2.6);
rec.end();
await hold(3);
const total = await rec.close();

// Sound: a Dm7 G7 Cmaj7 A7 pad, key ticks and button clunks at the logged times.
synthSoundtrack({
  duration: total, file: `public/${NAME}.wav`,
  chords: [[146.83, 174.61, 220, 261.63], [196, 246.94, 293.66, 349.23], [130.81, 164.81, 196, 246.94], [110, 138.59, 164.81, 196]],
  hits: [{ at: rec.events.keys, len: 0.025, gain: 0.05, freq: 1800 }, { at: rec.events.clicks.map(c => c.t), len: 0.09, gain: 0.22, freq: 180 }],
});
console.log(total.toFixed(1), 's', (fs.statSync(`public/${NAME}.mp4`).size / 1e6).toFixed(1), 'MB');
