// Shared Remotion composition for the demo videos: the clean recording in a window, a caption strip
// below, camera zooms and an end card, all timed from the recorder's events file.
//
//   registerRoot(demoRoot({ id, layout: 'desktop' | 'phone', page: { w, h }, video, events, audio, theme, endCard, captions, zooms }))
//
// layout desktop: 1280x800 canvas, camera zooms (zoom: { from, to, s, x, y } around a viewport point).
// layout phone:   720x1280 canvas, enlarged cards (zoom: { from, to, y0, y1 } band of the page lifted out).
// Render at --scale=2. captions and zooms default to what the recorder logged (events.captions / events.zooms);
// pass your own to time them from marks instead, e.g. [at('claims', 1), at('send'), '4', 'text'].
import React from 'react';
import { AbsoluteFill, Audio, Composition, OffthreadVideo, registerRoot, staticFile, useCurrentFrame, interpolate, Easing, delayRender, continueRender } from 'remotion';

const ease = Easing.inOut(Easing.cubic);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, p) => a + (b - a) * p;

export const marker = events => (name, d = 0) => events.marks[name] + d; // seconds into the recording

export const defaultTheme = { bg: '#141a2e', text: '#fbfaf7', badge: '#2f4ac8', badgeText: '#fbfaf7',
  font: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif', css: '', fonts: [] };

const LAYOUTS = {
  desktop: page => {
    const CW = 1280, CH = 800, H = 720, W = H * page.w / page.h;
    return { CW, CH, left: (CW - W) / 2, top: 8, W, H, radius: 10, K: W / page.w, ramp: 0.7,
      strip: { left: 0, right: 0, top: 8 + H, font: 27, lineHeight: undefined, gap: 14, badge: 34, badgeFont: 19, balance: false } };
  },
  phone: page => {
    const CW = 720, CH = 1280, T = 18, H = 1124, W = H * page.w / page.h;
    return { CW, CH, left: (CW - W) / 2, top: T, W, H, radius: 18, K: W / page.w, ramp: 0.5, big: CW - 16,
      strip: { left: 36, right: 36, top: T + H, font: 30, lineHeight: 1.25, gap: 16, badge: 42, badgeFont: 23, balance: true } };
  },
};

// Captions as [from, to, step, text]. From the recorder: each lasts until the next one, the last until the end.
function captionList(cfg, END) {
  if (cfg.captions) return cfg.captions;
  const c = cfg.events.captions ?? [];
  return c.map((x, i) => [x.t, c[i + 1]?.t ?? END, x.step, x.text]);
}

function Demo({ cfg }) {
  const t = useCurrentFrame() / cfg.fps;
  const { events, page } = cfg;
  const th = { ...defaultTheme, ...cfg.theme };
  const g = LAYOUTS[cfg.layout](page);
  const END = events.marks.end ?? events.frames / cfg.fps;
  const captions = captionList(cfg, END);
  const zooms = cfg.zooms ?? events.zooms;
  const video = <OffthreadVideo src={staticFile(cfg.video)} muted style={{ width: '100%', height: '100%' }} />;

  const [wait] = React.useState(() => th.fonts.length ? delayRender('fonts') : null);
  React.useEffect(() => {
    if (wait !== null) Promise.all(th.fonts.map(f => Array.isArray(f) ? document.fonts.load(f[0], f[1]) : document.fonts.load(f))).then(() => continueRender(wait));
  }, []);

  let screen;
  if (cfg.layout === 'desktop') {
    // camera: ease in and out of a magnified view centred on (x, y), kept inside the frame
    let transform = 'none';
    for (const z of zooms) {
      if (t < z.from || t > z.to) continue;
      const a = Math.min(1, (t - z.from) / (z.rampIn ?? g.ramp));
      const b = z.to >= END ? 1 : Math.min(1, (z.to - t) / (z.rampOut ?? g.ramp));
      const p = ease(Math.max(0, Math.min(a, b)));
      const s = 1 + (z.s - 1) * p;
      const tx = clamp(g.W / 2 - z.x * g.K * z.s, g.W * (1 - z.s), 0) * p;
      const ty = clamp(g.H / 2 - z.y * g.K * z.s, g.H * (1 - z.s), 0) * p;
      transform = `translate(${tx}px, ${ty}px) scale(${s})`;
      break;
    }
    screen = (
      <div style={{ position: 'absolute', left: g.left, top: g.top, width: g.W, height: g.H, overflow: 'hidden', borderRadius: g.radius }}>
        <div style={{ width: g.W, height: g.H, transformOrigin: '0 0', transform }}>{video}</div>
      </div>
    );
  } else {
    // phone: the page band is lifted out and enlarged over a dimmed screen
    const card = z => {
      const p = ease(clamp(Math.min(t - z.from, z.to - t) / g.ramp, 0, 1));
      const w = mix(g.W, g.big, p), s = w / page.w, h = (z.y1 - z.y0) * s;
      const centre = g.top + (z.y0 + z.y1) / 2 * g.K;
      const top = clamp(centre - h / 2, g.top + 8, g.top + g.H - h - 8);
      return (
        <React.Fragment key={z.from}>
          <div style={{ position: 'absolute', left: g.left, top: g.top, width: g.W, height: g.H, borderRadius: g.radius, background: th.bg, opacity: 0.45 * p }} />
          <div style={{ position: 'absolute', left: (g.CW - w) / 2, top: mix(g.top + z.y0 * g.K, top, p), width: w, height: h, overflow: 'hidden', borderRadius: 16,
            opacity: Math.min(1, p * 4), boxShadow: '0 18px 50px rgba(0,0,0,.55)', outline: '2px solid rgba(251,250,247,.85)' }}>
            <div style={{ position: 'absolute', left: 0, top: -z.y0 * s, width: w, height: page.h * s }}>{video}</div>
          </div>
        </React.Fragment>
      );
    };
    screen = (
      <>
        <div style={{ position: 'absolute', left: g.left, top: g.top, width: g.W, height: g.H, overflow: 'hidden', borderRadius: g.radius }}>{video}</div>
        {zooms.filter(z => t > z.from && t < z.to).map(card)}
      </>
    );
  }

  const st = g.strip;
  return (
    <AbsoluteFill style={{ background: th.bg, fontFamily: th.font }}>
      {th.css && <style>{th.css}</style>}
      {screen}
      {captions.map(([from, to, step, text]) => t >= from && t < to && (
        <div key={from} style={{ position: 'absolute', left: st.left, right: st.right, top: st.top, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: st.gap,
          color: th.text, fontSize: st.font, lineHeight: st.lineHeight, fontWeight: 500,
          opacity: interpolate(t, [from, from + 0.3, to - 0.2, to], [0, 1, 1, to >= END ? 1 : 0], { extrapolateRight: 'clamp' }) }}>
          {step && <span style={{ flex: 'none', width: st.badge, height: st.badge, borderRadius: st.badge / 2, background: th.badge, color: th.badgeText, display: 'grid', placeItems: 'center', fontSize: st.badgeFont, fontWeight: 700 }}>{step}</span>}
          <span style={st.balance ? { textWrap: 'balance' } : undefined}>{text}</span>
        </div>
      ))}
      {cfg.endCard && (
        <AbsoluteFill style={{ opacity: interpolate(t, [END, END + 0.5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          <div className="end" dangerouslySetInnerHTML={{ __html: cfg.endCard }} style={{ position: 'absolute', inset: 0 }} />
        </AbsoluteFill>
      )}
      {cfg.audio && <Audio src={staticFile(cfg.audio)} />}
    </AbsoluteFill>
  );
}

export { registerRoot }; // the Remotion CLI wants to see registerRoot in the entry file itself

export function demoRoot(cfg) {
  cfg = { fps: 60, ...cfg };
  const g = LAYOUTS[cfg.layout](cfg.page);
  const Component = () => <Demo cfg={cfg} />;
  return () => <Composition id={cfg.id} component={Component} durationInFrames={cfg.events.frames} fps={cfg.fps} width={g.CW} height={g.CH} />;
}
