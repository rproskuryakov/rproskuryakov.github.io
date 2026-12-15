# Kartuli Dzieba demo video

    npm run setup         # once: packages and Chromium (shared engine in ../lib)
    node rec.mjs desk     # public/kartuli-desk.mp4: the clean recording, with events file and sound
    node rec.mjs phone    # public/kartuli-phone.mp4
    npm run render:desk   # out/desktop.mp4, 2560x1600, with captions, zooms, end card and sound
    npm run render:phone  # out/vertical.mp4, 1440x2560
    npm run studio        # preview and tweak the desktop composition

These replay the saved snapshot, so no live site is needed. The videos and `public/` files are not committed.

`rec.mjs` is the storyboard: timing, captions, zooms and the end-card moment. Query, day, category and clock are constants at the top.
`src/index.js` and `src/phone.js` set the page size, theme and end card for the Remotion composition (`src/theme.js`).
The engine (frozen clock, recorder, composition, sound, ffmpeg steps) is the shared `../lib`; the pad is a slow
Fmaj7 Em7 Dm7 Cmaj7 with key ticks and soft clunks at the logged keys and clicks.

## Snapshot

`--fresh` saves everything the page loaded (HTML with the event feed, scripts, fonts, images, the search reply) to `data/desk.zip` and `data/phone.zip`. Without `--fresh`, the script replays those files and needs no live site.

A snapshot holds only what was requested during its take. Retiming and zoom changes should replay fine; a new query, day, category or clicked event needs `--fresh`. Replay was tested on 2026-12-15 and matched the live take (SSIM above 0.998).

## Notes

- The two open exhibitions in Featured are relabelled "Until 15 Jan", matching a fix in `kartuli-dzeba` that was not deployed at the time.
- Theatre was chosen because a picked day also lists late events from the night before.
- The snapshots contain third-party event images and text. Cookie headers were removed from them.
- The snapshot was taken before the night-before fix was live: the vertical take briefly shows a previous-night show under "Tomorrow". Record with `--fresh` once the fix is deployed.
