// Untitled Tape demo: ~28 s, zooms, captions, click ripple, synthesized sound, end card.
// The engine (frozen clock, camera, overlays, sound, ffmpeg) lives in ../lib; this file is the storyboard.
// Run: npm run setup (once), then npm run record. Needs https://untitledtape.com to be up.
// `npm run record:mobile` (the --mobile flag) records the phone layout instead.
import { createRecorder, devices, synthSoundtrack, mux, webCopy, poster } from '../lib/index.mjs';
import fs from 'node:fs';

const MOBILE = process.argv.includes('--mobile');
const PROMPT = 'late-night synthwave drive', OUT = MOBILE ? 'untitled-tape-demo-mobile.mp4' : 'untitled-tape-demo.mp4';
const CACHE = 'api-response.json'; // delete it to fetch a fresh playlist

const css = `html{scroll-behavior:auto!important;overflow-x:hidden}
  #d-end .logo{font:900 76px/1 'Archivo Black',sans-serif}
  #d-end .logo span{background:#ffc857;padding:4px 18px;margin-left:14px}
  #d-end .url{font:700 38px 'Space Mono',monospace}
  #d-end .stat{font:400 22px 'Space Mono',monospace;letter-spacing:2px}
  #d-end .cta{font:700 26px 'Space Mono',monospace;background:#ffc857;padding:8px 20px;border-radius:6px}`
  + (MOBILE ? `
  #d-cap{bottom:24px;font-size:17px;white-space:normal;width:max-content;max-width:330px;text-align:center}
  #d-end{gap:24px}#d-end .logo{font-size:38px}#d-end .logo span{padding:3px 9px;margin-left:8px}
  #d-end .url{font-size:23px}#d-end .stat{font-size:14px;letter-spacing:1px}#d-end .cta{font-size:16px;padding:6px 12px;text-align:center}
  /* at 390px the site's loading title wraps onto the step labels; remove once that is fixed in the app */
  .rec-overlay .st{font-size:18px!important}` : `
  /* bottom right keeps the caption off the Try: chips and the left of the list */
  #d-cap{left:auto;right:28px;bottom:14px;transform:none}`);

let release, asked;
const gate = new Promise(r => (release = r));
const answered = new Promise(r => (asked = r));

const rec = await createRecorder({
  url: 'https://untitledtape.com',
  context: {
    ...(MOBILE ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: false }
               : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }),
    permissions: ['clipboard-read', 'clipboard-write'],
  },
  css,
  endCard: '<div class="logo">UNTITLED<span>TAPE</span></div><div class="url">untitledtape.com</div><div class="stat">18K ARTISTS · 2M TRACKS</div><div class="cta">Free. Describe a mood, get a tape.</div>',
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
const { page: p, hold, holdUntil, frame, zoom, caption, move, click, scrollTo, centre, tween } = rec;

// 0–3 s: landing screen, start typing at once
const box = p.locator('textarea');
const tape = await centre(box);
await p.mouse.move(rec.mouse.x, rec.mouse.y);
await caption('Describe a mood. Get a tape.');
await click(box, 0.5);
await holdUntil(1.2);
// 3–10 s: slow push-in while the prompt types
if (MOBILE) zoom(1.08, tape.x, tape.y + 60, 3);
else zoom(1.18, tape.x - 40, tape.y + 150, 3);
await move(MOBILE ? 340 : 930, MOBILE ? 620 : 560, 0.4);
await rec.type(PROMPT, 0.07);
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
  if (i > 10 * rec.fps) throw new Error('playlist never rendered');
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
rec.showEndCard(0.5);
await hold(3);
const total = await rec.close();

// Sound: a Dm7 G7 Cmaj7 A7 pad, key ticks and button clunks at the logged times.
synthSoundtrack({
  duration: total,
  chords: [[146.83, 174.61, 220, 261.63], [196, 246.94, 293.66, 349.23], [130.81, 164.81, 196, 246.94], [110, 138.59, 164.81, 196]],
  hits: [{ at: rec.events.keys, len: 0.025, gain: 0.05, freq: 1800 }, { at: rec.events.clicks, len: 0.09, gain: 0.22, freq: 180 }],
});
mux({ video: 'video.mp4', audio: 'audio.wav', out: OUT });
if (!MOBILE) { // landing-page copy plus a poster frame
  const web = webCopy(OUT);
  poster(OUT, { at: 9 });
  console.log(web, (fs.statSync(web).size / 1e6).toFixed(1), 'MB');
}
for (const f of ['video.mp4', 'audio.wav']) fs.rmSync(f);
console.log(total.toFixed(1), 's', (fs.statSync(OUT).size / 1e6).toFixed(1), 'MB');
