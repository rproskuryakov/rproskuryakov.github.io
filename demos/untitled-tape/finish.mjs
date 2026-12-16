// After `npm run render`: a small landing-page copy of the desktop video, and optionally the poster frame.
import { webCopy, poster } from '../lib/index.mjs';
const OUT = 'untitled-tape-demo.mp4';
if (process.argv.includes('--poster')) console.log(poster(OUT, { at: 5.3 }));
else console.log(webCopy(OUT));
