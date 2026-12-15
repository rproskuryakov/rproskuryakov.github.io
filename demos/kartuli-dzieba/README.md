# Kartuli Dzieba demo video

    npm install && npx playwright install chromium
    node rec.mjs desk     # out/desktop.mp4, 1920x1200
    node rec.mjs phone    # out/vertical.mp4, 1080x1920

These replay the saved snapshot, so no live site is needed. The videos are not committed.

`rec.mjs` holds the whole shot list: timing, camera zooms, cursor and end card. Query, day, category and clock are constants at the top.

## Snapshot

`--fresh` saves everything the page loaded (HTML with the event feed, scripts, fonts, images, the search reply) to `data/desk.zip` and `data/phone.zip`. Without `--fresh`, the script replays those files and needs no live site.

A snapshot holds only what was requested during its take. Retiming and zoom changes should replay fine; a new query, day, category or clicked event needs `--fresh`. Replay was tested on 2026-12-15 and matched the live take (SSIM above 0.998).

## Notes

- The two open exhibitions in Featured are relabelled "Until 15 Jan", matching a fix in `kartuli-dzeba` that was not deployed at the time.
- Theatre was chosen because a picked day also lists late events from the night before.
- The snapshots contain third-party event images and text. Cookie headers were removed from them.
- The snapshot was taken before the night-before fix was live: the vertical take briefly shows a previous-night show under "Tomorrow". Record with `--fresh` once the fix is deployed.
