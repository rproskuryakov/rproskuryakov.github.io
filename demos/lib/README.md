# Demo lib

Shared engine for the demo recorders. A demo script creates a recorder and tells a story with it.

```js
import { createRecorder, synthSoundtrack, mux, webCopy, poster } from '../lib/index.mjs';
const rec = await createRecorder({ url, context, css, endCard, cursor, theme, beforeLoad });
await rec.caption('…'); await rec.click(locator); await rec.type('text'); rec.zoom(1.3, x, y, 1); await rec.hold(2);
const seconds = await rec.close();   // rec.events has every click, key and mark, for sound or compositions
```

See `untitled-tape/rec.mjs` for a full example. Install once with `npm install` here, then
`npm exec playwright install chromium`. The page clock advances 1/60 s per screenshot, so takes are smooth on any
machine (pixels still vary a little between takes: CSS animation phase).
