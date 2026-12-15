// Thumbnail for the phone video, in the same look as the desktop poster: a clean frame of the recording
// (prompt typed, before the tap) with the in-page caption pill on it. Run: node poster-mobile.mjs
import { chromium } from '../lib/node_modules/playwright/index.mjs';
import { ffmpeg } from '../lib/index.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
process.chdir(import.meta.dirname);

const AT = 4.6;   // s into public/untitled-tape-mobile.mp4: the prompt is typed, the tap on "Make my playlist" is next
const frame = 'public/.poster-frame.png';
execFileSync(ffmpeg, ['-loglevel', 'error', '-y', '-ss', String(AT), '-i', 'public/untitled-tape-mobile.mp4', '-frames:v', '1', frame]);
const bg = 'data:image/png;base64,' + fs.readFileSync(frame).toString('base64');
fs.rmSync(frame);

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1170, height: 2532 }, deviceScaleFactor: 1 });
await p.setContent(`<style>
@import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@700&display=block');
*{margin:0} body{width:1170px;height:2532px;background:url(${bg});position:relative}
.pill{position:absolute;left:50%;bottom:110px;transform:translateX(-50%);white-space:nowrap;background:#1b1e3a;color:#fdf6e6;
  font:700 58px 'Space Mono',monospace;padding:30px 54px;border-radius:14px;box-shadow:0 12px 0 #ffc857}
</style><div class="pill">2. Make my playlist</div>`, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: 'untitled-tape-demo-mobile-poster.jpg', type: 'jpeg', quality: 90 });
await b.close();
console.log('untitled-tape-demo-mobile-poster.jpg');
