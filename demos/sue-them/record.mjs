// Sue Them desktop recorder: drives the live app and writes a clean video plus public/suethem.events.json
// (marks, clicks). Captions and zooms are added by the Remotion composition (src/index.jsx), timed from the marks.
// The engine (frozen clock, frame loop, pointer, ffmpeg) is the shared ../lib.
import { createRecorder } from '../lib/index.mjs';
import fs from 'node:fs';
fs.mkdirSync('out', { recursive: true });

const rec = await createRecorder({
  url: 'https://suethem.app',
  video: 'public/suethem.mp4',
  events: 'public/suethem.events.json',
  context: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
  instantScroll: true,   // the app scrolls new messages into view; do it instantly so the fake clock is not bypassed
  ripple: false,
  mouse: { x: 1100, y: 500 },
  beforeLoad: async p => {
    await p.context().route(/posthog|cloudflareinsights/, r => r.abort());   // keep test visits out of analytics
    p.on('request', r => { if (r.method() === 'POST' && /dispatch/i.test(r.url())) throw new Error('refusing to send: ' + r.url()); });
  },
  beforeShot: p => p.evaluate(() => Promise.all([...document.images].filter(i => { const r = i.getBoundingClientRect(); return !i.complete && r.width && r.bottom > 0 && r.top < innerHeight; }).map(i => new Promise(d => { i.onload = i.onerror = d; })))),
});
const { page: p, hold, mark, scrollTo, waitFor } = rec;
const click = (loc, name) => rec.click(loc, 0.7, { pause: 0.2, name });
const vis = loc => () => loc.first().isVisible();
const top = async (loc, pad) => loc.first().evaluate((e, pad) => e.getBoundingClientRect().top + scrollY - pad, pad);

await p.mouse.move(rec.mouse.x, rec.mouse.y);
await hold(2);
await click(p.getByRole('link', { name: 'Tell us what happened' }).first(), 'intake');
const sample = p.getByRole('button', { name: /use sample answer/i });
const box = p.locator('textarea');
await waitFor(vis(sample), 'intake');
await hold(1.2);
let last = '';
for (let i = 1; i <= 5; i++) {
  // the button can flash up and vanish while the reply streams in, so wait until it stays
  const settled = async () => {
    if (!(await sample.isVisible())) return false;
    const t = await sample.innerText({ timeout: 500 });
    if (t === last) return false;
    await p.clock.runFor(1000); await new Promise(r => setTimeout(r, 400));
    return (await sample.isVisible()) && (await sample.innerText({ timeout: 500 })) === t;
  };
  await waitFor(settled, 'question ' + i);
  await hold(0.6);
  await waitFor(settled, 'ready ' + i);
  last = await sample.innerText();
  await click(sample, 'turn' + i);
  await hold(0.5);
  if (await box.inputValue().catch(() => '')) await click(p.getByRole('button', { name: 'Send', exact: true }));
  await hold(0.6);
}
const cab = p.getByRole('link', { name: /open my cabinet/i }).or(p.getByRole('button', { name: /open my cabinet/i }));
await waitFor(vis(cab), 'chat done');
await hold(1.2);
await click(p.getByRole('link', { name: /2 ?cabinet/i }).first(), 'cabinet');
await waitFor(vis(p.getByRole('button', { name: /add the sample files/i })), 'cabinet');
await waitFor(async () => (await p.locator('input').evaluateAll(a => a.map(i => i.value))).includes('Southern Cross Logistics Pty Ltd'), 'facts');
await hold(1.5);
mark('details');
for (const [label, text] of [['Your name', 'Amelia Tran'], ['Email', 'amelia.tran@example.com']]) {
  await click(p.getByLabel(label, { exact: true }));
  await rec.type(text, 0.05);
  await p.keyboard.press('Tab');
  await hold(0.4);
}
await hold(0.8);
const add = p.getByRole('button', { name: /add the sample files/i });
mark('evidence');
await scrollTo(await top(p.getByRole('heading', { name: 'Timeline' }), 110), 1.6);
await hold(0.8);
await click(add, 'add');
await hold(1);
await waitFor(async () => (await p.getByText(/Contract ·/).count()) > 0 && (await p.getByText(/WhatsApp message ·/).count()) > 0 && (await p.getByText('Filed in your timeline').count()) > 0 && (await p.getByText(/Written warning ·/).count()) > 0, 'files read', 120);
for (let i = 0; i < 20; i++) { await p.clock.runFor(500); await new Promise(r => setTimeout(r, 400)); }
await hold(2.5);
await scrollTo(await p.evaluate(() => scrollY) + 520, 2);
await hold(1);
const check = p.getByRole('link', { name: /check my claims/i }).or(p.getByRole('button', { name: /check my claims/i }));
await scrollTo(await p.evaluate(() => document.documentElement.scrollHeight - innerHeight), 1.6);
await hold(0.4);
await click(check.first(), 'claims');
await waitFor(vis(p.getByText('Overall claim strength')), 'review', 120);
await p.evaluate(() => scrollTo(0, 0));
mark('review');
await hold(3);
await p.screenshot({ path: 'out/review.png' });
mark('lawRequires');
await scrollTo(await top(p.getByText('What the law requires'), 130), 2);
await hold(2.2);
mark('lawText');
await scrollTo(await top(p.getByText('What the law says'), 90), 1.6);
await hold(2);
await click(p.getByRole('link', { name: /4 ?send/i }).first(), 'send');
await waitFor(vis(p.getByText('What lawyers see')), 'send page');
await waitFor(async () => (await p.getByText('<PERSON_', { exact: false }).count()) > 0, 'preview');
await p.evaluate(() => scrollTo(0, 0));
await hold(0.8);
await scrollTo(await top(p.getByText(/won't see who you are/i), 150), 1.4);
await click(p.getByText('What you wrote', { exact: true }), 'compare');
await hold(2);
await click(p.getByText('What lawyers see', { exact: true }));
await hold(3.5);
await p.screenshot({ path: 'out/send.png' });
mark('end');
const total = await rec.close();
console.log(rec.events.frames, 'frames', total.toFixed(1), 's', (fs.statSync('public/suethem.mp4').size / 1e6).toFixed(1), 'MB');
