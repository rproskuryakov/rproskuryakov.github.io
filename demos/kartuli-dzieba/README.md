# Kartuli Dzieba demo video

    npm run setup         # once: packages and Chromium (shared engine in ../lib)
    node rec.mjs desk     # out/desktop.mp4, 1920x1200, with sound
    node rec.mjs phone    # out/vertical.mp4, 1080x1920, with sound

These replay the saved snapshot, so no live site is needed. The videos are not committed.

`rec.mjs` is the storyboard: timing, captions, camera moves and end card. Query, day, category and clock are constants at the top. The engine (frozen clock, crop camera, overlays, synthesized sound, ffmpeg steps) is the shared `../lib`; the pad is a slow Fmaj7 Em7 Dm7 Cmaj7, with key ticks and soft clunks at the logged keys and clicks.

## Snapshot

`--fresh` saves everything the page loaded (HTML with the event feed, scripts, fonts, images, the search reply) to `data/desk.zip` and `data/phone.zip`. Without `--fresh`, the script replays those files and needs no live site.

A snapshot holds only what was requested during its take. Retiming and zoom changes should replay fine; a new query, day, category or clicked event needs `--fresh`. Replay was tested on 2026-12-15 and matched the live take (SSIM above 0.998).

## Notes

- The two open exhibitions in Featured are relabelled "Until 15 Jan", matching a fix in `kartuli-dzeba` that was not deployed at the time.
- Theatre was chosen because a picked day also lists late events from the night before.
- The snapshots contain third-party event images and text. Cookie headers were removed from them.
- The snapshot was taken before the night-before fix was live: the vertical take briefly shows a previous-night show under "Tomorrow". Record with `--fresh` once the fix is deployed.
