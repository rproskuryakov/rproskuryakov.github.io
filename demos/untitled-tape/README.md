# Untitled Tape demo video

33-second walkthroughs of https://untitledtape.com at 60 fps, with zooms, captions, sound and an end card:
a desktop one (2560x1600) and a phone one (1440x2560, 9:16).

## Make it

Needs Node 22 or later, a few hundred MB of free disk and the live site. Run everything from this folder.

```sh
npm run setup            # once: packages and Chromium (shared engine in ../lib)
npm run record           # public/untitled-tape.mp4: the clean recording, with its events file and sound
npm run render           # untitled-tape-demo.mp4 (captions, zooms, end card, sound) and a small -web.mp4
npm run poster           # untitled-tape-demo-poster.jpg, a frame at 9 s (overwrites the committed one)
npm run record:mobile && npm run render:mobile   # untitled-tape-demo-mobile.mp4
npm run studio           # preview and tweak the desktop composition
```

Each recording runs for several minutes. Videos and the `public/` files are not committed.

## What happens

1. Types "late-night synthwave drive" while the camera pushes in on the cassette.
2. Clicks "Start digging" and holds on the loading screen.
3. Switches on the Night drive theme (desktop), scrolls to the playlist and zooms in on the first artist's row.
4. Opens that artist on `/explore/` to show the artists around them, then keeps two songs on the tape.
5. Opens the tape, clicks "Copy Spotify links", then fades to the logo, URL and a one-line call to action.

It never presses "Save to Spotify" (needs a login) or "Share tape" (stores a record on the server).

## Change it

- `rec.mjs` is the storyboard: prompt, captions, zooms and timing. Captions and zooms are logged, not drawn. Phone zooms
  are enlarged cards given as a band of the page (`y0`, `y1`).
- `src/index.js` and `src/mobile.js` set the page size, theme and end card for the Remotion composition
  (`src/theme.js` holds the colours, fonts and end card). The engine is the shared `../lib`; see its README.
- The soundtrack is synthesized in `rec.mjs` (a Dm7 G7 Cmaj7 A7 pad, key ticks and button clunks at the logged times).

`api-response.json` is the saved playlist, so every take shows the same tracks. Delete it to fetch a new one,
which the next run saves. The camera zooms on the first artist with an Explore link, so nothing else needs changing.

## Watch out for

- The script finds elements by their English labels, so a UI change can break a step.
- At 390 px wide the site's loading title wraps onto the step labels. The phone recording shrinks it to 18 px.
  Remove that CSS override once the app is fixed.
