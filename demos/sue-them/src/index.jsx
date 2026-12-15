import { AbsoluteFill, Composition, OffthreadVideo, registerRoot, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';

import events from '../public/suethem.events.json';   // written by record.mjs

const FPS = 60;
const at = (name, d = 0) => events.marks[name] + d;   // seconds into the recording
const W = 1152, H = 720, K = W / 1280;   // video window; the strip below holds captions

// Times come from the marks record.mjs logged, so they follow the recording. Positions are in the
// recording's 1280x800 page coordinates.
const END = at('end');
const captions = [
  [0.2, at('intake', 1.0), null, 'Sacked? Turn what happened into a case file'],
  [at('intake', 1.0), at('cabinet', 0.6), '1', 'Tell your story in your own words. AI picks out the facts'],
  [at('cabinet', 0.6), at('evidence', 0.65), '2', 'Check the details and correct anything'],
  [at('evidence', 0.65), at('claims', 1.03), '3', 'Add your evidence. Each file is read and placed on your timeline'],
  [at('claims', 1.03), at('lawText', 0.72), '4', 'See how your facts compare with the Fair Work Act'],
  [at('lawText', 0.72), at('send', 0.32), '4', 'Read the sections of the law behind it'],
  [at('send', 0.32), END, '5', 'Preview what lawyers see, with names removed'],
];
const zooms = [
  { from: at('turn1', 0.4), to: at('turn3', 0.05), s: 1.6, x: 930, y: 330 },     // facts picked up from the chat
  { from: at('details'), to: at('evidence', 0.45), s: 2.0, x: 330, y: 430 },    // name and email being edited
  { from: at('add', 1.45), to: at('add', 4.65), s: 1.6, x: 900, y: 540 },       // files filed on the timeline
  { from: at('review', 0.72), to: at('lawText', -0.68), s: 1.25, x: 640, y: 300 }, // claim strength
  { from: at('lawText', 0.92), to: at('send', -0.08), s: 1.3, x: 640, y: 340 },  // the law text
  { from: at('compare'), to: END, s: 1.3, x: 860, y: 360 },                      // what you wrote vs what lawyers see
];

const RAMP = 0.7;
const ease = Easing.inOut(Easing.cubic);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function camera(t) {
  for (const z of zooms) {
    if (t < z.from || t > z.to) continue;
    const a = Math.min(1, (t - z.from) / RAMP);
    const b = z.to >= END ? 1 : Math.min(1, (z.to - t) / RAMP);
    const p = ease(Math.max(0, Math.min(a, b)));
    const s = 1 + (z.s - 1) * p;
    const tx = clamp(W / 2 - z.x * K * z.s, W * (1 - z.s), 0) * p;
    const ty = clamp(H / 2 - z.y * K * z.s, H * (1 - z.s), 0) * p;
    return `translate(${tx}px, ${ty}px) scale(${s})`;
  }
  return 'none';
}

function Demo() {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ background: '#141a2e', fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif' }}>
      <div style={{ position: 'absolute', left: (1280 - W) / 2, top: 8, width: W, height: H, overflow: 'hidden', borderRadius: 10 }}>
        <div style={{ width: W, height: H, transformOrigin: '0 0', transform: camera(t) }}>
          <OffthreadVideo src={staticFile('suethem.mp4')} muted style={{ width: W, height: H }} />
        </div>
      </div>
      {captions.map(([from, to, step, text]) => t >= from && t < to && (
        <div key={from} style={{ position: 'absolute', left: 0, right: 0, top: 8 + H, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14,
          color: '#fbfaf7', fontSize: 27, fontWeight: 500,
          opacity: interpolate(t, [from, from + 0.3, to - 0.2, to], [0, 1, 1, to >= END ? 1 : 0], { extrapolateRight: 'clamp' }) }}>
          {step && <span style={{ width: 34, height: 34, borderRadius: 17, background: '#2f4ac8', display: 'grid', placeItems: 'center', fontSize: 19, fontWeight: 700 }}>{step}</span>}
          {text}
        </div>
      ))}
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="demo" component={Demo} durationInFrames={events.frames} fps={FPS} width={1280} height={800} />);
