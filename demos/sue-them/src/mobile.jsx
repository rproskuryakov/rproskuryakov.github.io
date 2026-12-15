import React from 'react';
import { AbsoluteFill, Composition, OffthreadVideo, registerRoot, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';

const FPS = 60, FRAMES = 4014;
const CW = 720, CH = 1280;                                  // 9:16, rendered at 2x
const H = 1124, W = H * 390 / 844, L = (CW - W) / 2, T = 18; // phone screen
const K = W / 390;                                          // page px -> canvas px

// seconds
const captions = [
  [0.2, 2.2, null, 'Sacked? Turn what happened into a case file'],
  [2.2, 18.0, '1', 'Tell your story in your own words. AI picks out the facts'],
  [18.0, 24.3, '2', 'Check the details and correct anything'],
  [24.3, 43.0, '3', 'Add your evidence. Each file is read and matched to your timeline'],
  [43.0, 50.6, '4', 'See how your facts compare with the Fair Work Act'],
  [50.6, 53.8, '4', 'Read the sections of the law behind it'],
  [53.8, 66.9, '5', 'Preview what lawyers see, with names removed'],
];
// parts of the page lifted out and enlarged; y0/y1 are in the recording's 390x844 page coordinates
const zooms = [
  { from: 5.2, to: 7.0, y0: 478, y1: 668 },    // the reply noting the facts
  { from: 20.0, to: 23.8, y0: 420, y1: 656 },  // name and email being typed
  { from: 34.2, to: 35.8, y0: 470, y1: 614 },  // a WhatsApp message read and filed under the dismissal
  { from: 43.6, to: 46.6, y0: 322, y1: 484 },  // claim strength
  { from: 59.2, to: 63.4, y0: 132, y1: 478 },  // what you wrote vs what lawyers see
];

const RAMP = 0.5, BIG = 704;
const ease = Easing.inOut(Easing.cubic);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, p) => a + (b - a) * p;
const video = <OffthreadVideo src={staticFile('suethem-mobile.mp4')} muted style={{ width: '100%', height: '100%' }} />;

function Zoom({ z, t }) {
  const p = ease(clamp(Math.min(t - z.from, z.to - t) / RAMP, 0, 1));
  const w = mix(W, BIG, p), s = w / 390, h = (z.y1 - z.y0) * s;
  const centre = T + (z.y0 + z.y1) / 2 * K;
  const top = clamp(centre - h / 2, T + 8, T + H - h - 8);
  return (
    <>
      <div style={{ position: 'absolute', left: L, top: T, width: W, height: H, borderRadius: 18, background: '#141a2e', opacity: 0.45 * p }} />
      <div style={{ position: 'absolute', left: (CW - w) / 2, top: mix(T + z.y0 * K, top, p), width: w, height: h, overflow: 'hidden', borderRadius: 16,
        opacity: Math.min(1, p * 4), boxShadow: '0 18px 50px rgba(0,0,0,.55)', outline: '2px solid rgba(251,250,247,.85)' }}>
        <div style={{ position: 'absolute', left: 0, top: -z.y0 * s, width: w, height: 844 * s }}>{video}</div>
      </div>
    </>
  );
}

function Demo() {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ background: '#141a2e', fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif' }}>
      <div style={{ position: 'absolute', left: L, top: T, width: W, height: H, overflow: 'hidden', borderRadius: 18 }}>{video}</div>
      {zooms.filter(z => t > z.from && t < z.to).map(z => <Zoom key={z.from} z={z} t={t} />)}
      {captions.map(([from, to, step, text]) => t >= from && t < to && (
        <div key={from} style={{ position: 'absolute', left: 36, right: 36, top: T + H, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16,
          color: '#fbfaf7', fontSize: 30, lineHeight: 1.25, fontWeight: 500,
          opacity: interpolate(t, [from, from + 0.3, to - 0.2, to], [0, 1, 1, to >= 66 ? 1 : 0], { extrapolateRight: 'clamp' }) }}>
          {step && <span style={{ flex: 'none', width: 42, height: 42, borderRadius: 21, background: '#2f4ac8', display: 'grid', placeItems: 'center', fontSize: 23, fontWeight: 700 }}>{step}</span>}
          <span style={{ textWrap: 'balance' }}>{text}</span>
        </div>
      ))}
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="mobile" component={Demo} durationInFrames={FRAMES} fps={FPS} width={CW} height={CH} />);
