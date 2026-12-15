// Sue Them phone recorder: like record.mjs, for the 390x844 layout with real touch taps. Writes the clean video and
// public/suethem-mobile.events.json (marks, clicks, and where the filed WhatsApp card is); src/mobile.jsx adds captions
// and zoom cards. The engine is the shared ../lib.
import { createRecorder, devices } from '../lib/index.mjs';
import fs from 'node:fs';
fs.mkdirSync('out', { recursive: true });

const rec = await createRecorder({
  url: 'https://suethem.app',
  video: 'public/suethem-mobile.mp4',
  events: 'public/suethem-mobile.events.json',
  context: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices['iPhone 14'].userAgent },
  cursor: 'touch',
  instantScroll: true,   // the app scrolls new messages into view; do it instantly so the fake clock is not bypassed
  failShot: 'out/fail-mobile.png',
  beforeLoad: async p => {
    await p.context().route(/posthog|cloudflareinsights/, r => r.abort());   // keep test visits out of analytics
    p.on('request', r => { if (r.method() === 'POST' && /dispatch/i.test(r.url())) throw new Error('refusing to send: ' + r.url()); });
  },
  beforeShot: p => p.evaluate(() => Promise.all([...document.images].filter(i => { const r = i.getBoundingClientRect(); return !i.complete && r.width && r.bottom > 0 && r.top < innerHeight; }).map(i => new Promise(d => { i.onload = i.onerror = d; })))),
});
const { page: p, hold, mark, scrollTo, waitFor } = rec;
const events = rec.events;
events.targets = {};   // where the recorder found things the composition lifts out
// Tap an element; if it is under the status bar or off screen, scroll it into view first.
async function click(loc, name) {
  const r = await loc.boundingBox();
  if (r.y < 90 && r.y > 56 || r.y + r.height > 790 || r.y + r.height < 0 || r.y < 0) {
    await scrollTo(await loc.evaluate(e => e.getBoundingClientRect().top + scrollY - innerHeight * 0.55), 0.9);
  }
  return rec.click(loc, 0, { name });
}
// The filed card for the WhatsApp message: the smallest block around its label that has a remove button.
// The app files the sample files in a different order each run, so find it rather than assume where it is.
const waCard = () => p.getByText(/WhatsApp message ·/).first().evaluate(e => {
  let c = e;
  while (c.parentElement && !c.querySelector('button')) c = c.parentElement;
  let r = c.getBoundingClientRect();
  if (r.height < 60 || r.height > 300) {   // not card-sized: fall back to a box around the label
    const l = e.getBoundingClientRect();
    console.warn('card not found, using a box around its label');
    r = { top: l.top - 24, height: 144 };
  }
  return { top: r.top, height: r.height, page: r.top + scrollY };
});
const vis = loc => () => loc.first().isVisible();
const top = async (loc, pad) => loc.first().evaluate((e, pad) => e.getBoundingClientRect().top + scrollY - pad, pad);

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
await click(p.getByRole('link', { name: /^2/ }).first(), 'cabinet');
await waitFor(vis(p.getByRole('button', { name: /add the sample files/i })), 'cabinet');
await waitFor(async () => (await p.locator('input').evaluateAll(a => a.map(i => i.value))).includes('Southern Cross Logistics Pty Ltd'), 'facts');
await hold(1.5);
mark('details');
for (const [label, text] of [['Your name', 'Amelia Tran'], ['Email', 'amelia.tran@example.com']]) {
  await click(p.getByLabel(label, { exact: true }));
  await rec.type(text, 0.05);
  await p.evaluate(() => document.activeElement.blur());
  await hold(0.4);
}
await hold(0.8);
const add = p.getByRole('button', { name: /add the sample files/i });
mark('evidence');
await scrollTo(await top(p.getByRole('heading', { name: 'Timeline' }), 80), 1.4);
await hold(1);
await scrollTo(await top(add, 420), 1.8);
await hold(0.5);
await click(add, 'add');
await hold(1);
await waitFor(async () => (await p.getByText(/Contract ·/).count()) > 0 && (await p.getByText(/WhatsApp message ·/).count()) > 0 && (await p.getByText('Filed in your timeline').count()) > 0 && (await p.getByText(/Written warning ·/).count()) > 0, 'files read', 120);
for (let i = 0; i < 20; i++) { await p.clock.runFor(500); await new Promise(r => setTimeout(r, 400)); }
await hold(2.5);
const card = await waCard();
await scrollTo(card.page - 470, 1.6);   // card top at 470, where the composition lifts it out
const shown = await waCard();
events.targets.whatsapp = { y0: Math.round(shown.top - 8), y1: Math.round(shown.top + shown.height + 8) };
console.log('whatsapp card', events.targets.whatsapp, 'height', Math.round(shown.height));
await hold(1);
await scrollTo(await top(p.getByRole('heading', { name: 'Timeline' }), 80), 1.6);
await hold(0.6);
await scrollTo(await p.evaluate(() => scrollY) + 900, 3);
await hold(0.6);
await click(p.getByRole('link', { name: /check my claims/i }).first(), 'claims');
await waitFor(vis(p.getByText('Overall claim strength')), 'review', 120);
await p.evaluate(() => scrollTo(0, 0));
mark('review');
await hold(3);
await p.screenshot({ path: 'out/review-mobile.png' });
mark('lawRequires');
await scrollTo(await top(p.getByText('What the law requires'), 130), 2);
await hold(2.2);
mark('lawText');
await scrollTo(await top(p.getByText('What the law says'), 90), 1.6);
await hold(2);
await click(p.getByRole('link', { name: /^4/ }).first(), 'send');
await waitFor(vis(p.getByText('What lawyers see')), 'send page');
await waitFor(async () => (await p.getByText('<PERSON_', { exact: false }).count()) > 0, 'preview');
await p.evaluate(() => scrollTo(0, 0));
await hold(0.8);
await scrollTo(await top(p.getByText('What lawyers see', { exact: true }), 140), 1.8);
await hold(1);
await click(p.getByText('What you wrote', { exact: true }), 'compare');
await hold(2);
await click(p.getByText('What lawyers see', { exact: true }));
await hold(1.5);
await scrollTo(await p.evaluate(() => scrollY) + 320, 2);
await hold(2);
await p.screenshot({ path: 'out/send-mobile.png' });
mark('end');
const total = await rec.close();
console.log(rec.events.frames, 'frames', total.toFixed(1), 's', (fs.statSync('public/suethem-mobile.mp4').size / 1e6).toFixed(1), 'MB');
