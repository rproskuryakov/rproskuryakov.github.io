# Demo lib

Shared engine for the demo videos. Every demo works the same way:

1. **Record** (`rec.mjs` in the demo): drives the live app one frame at a time (page clock advances exactly 1/60 s per
   screenshot, so it is smooth on any machine) and writes a *clean* video, an events file and a soundtrack. No captions,
   zooms or end card are drawn into the pixels. They are logged as data.
2. **Render** (`src/*.js` in the demo): a Remotion composition puts the recording in a window, adds the caption strip,
   camera zooms, end card and sound, timed from the events file. Same look for every demo, as in Sue Them.

```js
import { createRecorder, synthSoundtrack } from '../lib/index.mjs';
const rec = await createRecorder({ url, context, video: 'public/x.mp4', events: 'public/x.events.json' });
rec.caption('Search in plain words', '1');          // a caption with a step badge, from now until the next one
await rec.click(locator, 0.6, { name: 'search' });  // also records a mark you can use as `at('search')`
await rec.type('jazz', 0.08);
const z = rec.zoom({ s: 1.6, x, y });                // desktop: magnify around a viewport point
await rec.hold(2); z.end(0.8);                       //   ...easing out over the next 0.8 s
rec.zoom({ y0, y1 });                                // phone: lift a band of the page out as an enlarged card
rec.end();                                           // the end card starts here
await rec.close();                                   // writes the events file, finishes the video
```

```js
// src/index.js: the entry Remotion renders (it must contain registerRoot)
import events from '../public/x.events.json';
import { registerRoot, demoRoot } from '../../lib/remotion/index.jsx';
registerRoot(demoRoot({ id: 'demo', layout: 'desktop', page: { w: 1280, h: 800 }, video: 'x.mp4', audio: 'x.wav', events, theme, endCard }));
```

`layout: 'desktop'` is a 1280x800 canvas with a camera zoom; `'phone'` is 720x1280 with enlarged cards. Render with
`--scale=2`. Captions and zooms default to what the recorder logged. Pass your own lists to time them from marks
instead (`at('claims', 1.03)`), as Sue Them does. `theme` sets colours and fonts, `endCard` is the end card's HTML.

Other recorder options: `beforeLoad` (routes, replaying a saved HAR snapshot), `clockStart` (a fixed fake "now"),
`beforeShot` (wait for images), `settle`, `quality`, `encode`.

Install once with `npm install` here, then `npm exec playwright install chromium` (each demo's `npm run setup` does both).
Pixels differ a little between two recordings of the same script (CSS animation phase); timing and sound do not.
