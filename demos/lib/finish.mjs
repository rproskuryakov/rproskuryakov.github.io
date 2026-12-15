// The ffmpeg steps after recording: add sound, make a small web copy, grab a poster frame.
import { execFileSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';

const run = args => execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...args]);

export const mux = ({ video, audio, out }) =>
  run(['-i', video, '-i', audio, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out]);

// Landing-page copy: 1080p wide, 30 fps, CRF 24.
export function webCopy(out, { width = 1920, fps = 30, crf = 24 } = {}) {
  const web = out.replace('.mp4', '-web.mp4');
  run(['-i', out, '-vf', `scale=${width}:-2,fps=${fps}`, '-c:v', 'libx264', '-crf', String(crf), '-preset', 'slow', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', web]);
  return web;
}

export function poster(out, { at, width = 1920 }) {
  const jpg = out.replace('.mp4', '-poster.jpg');
  run(['-ss', String(at), '-i', out, '-frames:v', '1', '-vf', `scale=${width}:-2`, '-q:v', '3', jpg]);
  return jpg;
}
