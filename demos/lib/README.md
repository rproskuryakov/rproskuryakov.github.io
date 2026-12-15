# Demo lib

Shared engine for the demo recorders. A demo script creates a recorder and tells a story with it.

```js
import { createRecorder, synthSoundtrack, mux, webCopy, poster } from '../lib/index.mjs';
const rec = await createRecorder({ url, context, css, endCard, cursor, theme, beforeLoad });
await rec.caption('…'); await rec.click(locator); await rec.type('text'); rec.zoom(1.3, x, y, 1); await rec.hold(2);
const seconds = await rec.close();   // rec.events has every click, key and mark, for sound or compositions
```

Two cameras: `camera: 'css'` (default) scales the page with `zoom()`; `camera: 'crop'` crops a larger screenshot with
`focus()` / `wide()`, which is sharper and what `kartuli-dzieba/rec.mjs` uses. Replaying a saved snapshot, a fixed
fake clock and image waits are options too (`beforeLoad`, `clockStart`, `beforeShot`).

See `untitled-tape/rec.mjs` and `kartuli-dzieba/rec.mjs` for full examples. Install once with `npm install` here, then
`npm exec playwright install chromium` (each demo's `npm run setup` does both). The page clock advances 1/60 s per screenshot, so takes are smooth on any
machine (pixels still vary a little between takes: CSS animation phase).
