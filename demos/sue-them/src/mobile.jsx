import React from 'react';
import { AbsoluteFill, Composition, OffthreadVideo, registerRoot, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';

import events from '../public/suethem-mobile.events.json';   // written by record-mobile.mjs

const FPS = 60, FRAMES = events.frames;
const at = (name, d = 0) => events.marks[name] + d;   // seconds into the recording
const CW = 720, CH = 1280;                                  // 9:16, rendered at 2x
const H = 1124, W = H * 390 / 844, L = (CW - W) / 2, T = 18; // phone screen
const K = W / 390;                                          // page px -> canvas px

// Times come from the marks record-mobile.mjs logged, so they follow the recording.
const END = at('end');
const captions = [
  [0.2, at('intake', 0.2), null, 'Sacked? Turn what happened into a case file'],
  [at('intake', 0.2), at('cabinet', 0.9), '1', 'Tell your story in your own words. AI picks out the facts'],
  [at('cabinet', 0.9), at('evidence', 0.3), '2', 'Check the details and correct anything'],
  [at('evidence', 0.3), at('claims', 0.8), '3', 'Add your evidence. Each file is read and matched to your timeline'],
  [at('claims', 0.8), at('lawText', 0.5), '4', 'See how your facts compare with the Fair Work Act'],
  [at('lawText', 0.5), at('send', 0.1), '4', 'Read the sections of the law behind it'],
  [at('send', 0.1), END, '5', 'Preview what lawyers see, with names removed'],
];
const wa = events.targets.whatsapp;   // where the recorder found the filed WhatsApp card
// parts of the page lifted out and enlarged; y0/y1 are in the recording's 390x844 page coordinates
const zooms = [
  { from: at('turn1', 0.7), to: at('turn2', 0.1), y0: 478, y1: 668 },       // the reply noting the facts
  { from: at('details', 0.7), to: at('evidence', -0.2), y0: 420, y1: 656 }, // name and email being typed
  { from: at('add', 5.5), to: at('add', 7.1), y0: wa.y0, y1: wa.y1 },       // a WhatsApp message read and filed under the dismissal
  { from: at('review', 0.7), to: at('lawRequires', 0.7), y0: 322, y1: 484 }, // claim strength
  { from: at('compare', 1.2), to: at('compare', 5.4), y0: 132, y1: 478 },   // what you wrote vs what lawyers see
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
          opacity: interpolate(t, [from, from + 0.3, to - 0.2, to], [0, 1, 1, to >= END ? 1 : 0], { extrapolateRight: 'clamp' }) }}>
          {step && <span style={{ flex: 'none', width: 42, height: 42, borderRadius: 21, background: '#2f4ac8', display: 'grid', placeItems: 'center', fontSize: 23, fontWeight: 700 }}>{step}</span>}
          <span style={{ textWrap: 'balance' }}>{text}</span>
        </div>
      ))}
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="mobile" component={Demo} durationInFrames={FRAMES} fps={FPS} width={CW} height={CH} />);
