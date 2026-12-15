// Sound, all synthesized so nothing needs a licence: a soft chord pad plus short percussive hits
// (key ticks, button clunks) placed at the times the recorder logged.
import fs from 'node:fs';

/**
 * @param {object} o
 * @param {number} o.duration   seconds
 * @param {number[][]} o.chords one array of frequencies per bar, cycled
 * @param {number} [o.bar=3.2]  seconds per chord
 * @param {{at:number[], len:number, gain:number, freq:number}[]} [o.hits]
 * @param {string} [o.file='audio.wav']
 */
export function synthSoundtrack({ duration, chords, bar = 3.2, hits = [], file = 'audio.wav', padGain = 0.011 }) {
  const SR = 44100, L = Math.ceil(duration * SR), a = new Float32Array(L);
  for (let i = 0; i < L; i++) {
    const t = i / SR, k = Math.floor(t / bar), u = t - k * bar;
    const env = Math.min(1, u / 0.4) * Math.min(1, (bar - u) / 0.4);
    let v = 0;
    for (const f of chords[k % chords.length]) v += Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t);
    a[i] = v * padGain * env * Math.min(1, t / 0.8) * Math.min(1, (duration - t) / 1.5);
  }
  let seed = 1;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741823 - 1;
  const hit = (at, len, gain, f) => {
    for (let i = 0; i < len * SR; i++) {
      const j = Math.round(at * SR) + i; if (j >= L) return;
      a[j] += gain * Math.exp(-6 * i / (len * SR)) * (0.6 * noise() + Math.sin(2 * Math.PI * f * i / SR));
    }
  };
  for (const h of hits) h.at.forEach(t => hit(t, h.len, h.gain, h.freq));
  const wav = Buffer.alloc(44 + L * 2);
  wav.write('RIFF'); wav.writeUInt32LE(36 + L * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(L * 2, 40);
  for (let i = 0; i < L; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, a[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(file, wav);
  return file;
}
