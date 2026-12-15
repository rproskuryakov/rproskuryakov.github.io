# Untitled Tape demo video

25-second walkthroughs of https://untitledtape.com at 60 fps, with zooms, captions, sound and an end card:
a desktop one (2560x1600) and a phone one (1170x2532).

## Make it

Needs Node 22 or later, a few hundred MB of free disk and the live site. Run everything from this folder.

```sh
npm run setup            # once: packages and Chromium
npm run record           # untitled-tape-demo.mp4, plus a small -web.mp4 and a -poster.jpg
npm run record:mobile    # untitled-tape-demo-mobile.mp4
```

Each take runs for several minutes. The videos are not committed.

## What happens

The page clock is frozen and advances exactly 1/60 s per screenshot, so motion stays smooth however slow
the machine or the backend is. `ffmpeg` then joins the frames with a soundtrack that the script synthesizes,
so there is nothing to license.

1. Types "late-night synthwave drive" while the camera pushes in on the cassette.
2. Clicks "Make my playlist" and holds on the loading screen.
3. Switches on the Night drive theme, scrolls to the playlist and zooms in on one whole track row, links included.
4. Clicks "Copy Spotify links", then fades to the logo, URL and a one-line call to action.

It never presses "Save to Spotify" (needs a login) or "Share tape" (stores a record on the server).

## Change it

`rec.mjs` is the storyboard: prompt, captions, zooms, timing and end card. The engine (frozen clock, camera, overlays,
sound, ffmpeg steps) is the shared `../lib`, which other demos can reuse. The `--mobile` flag switches the
viewport, cursor, zooms and caption sizes.

`api-response.json` is the saved playlist, so every take shows the same tracks. Delete it to fetch a new one,
which the next run saves. Do that after changing the prompt, and also change the track the camera zooms on
(`Roller Mobster` in `rec.mjs`).

## Watch out for

- The script finds elements by their English labels, so a UI change can break a step.
- At 390 px wide the site's loading title wraps onto the step labels. The phone recording shrinks it to 18 px.
  Remove that CSS override once the app is fixed.
