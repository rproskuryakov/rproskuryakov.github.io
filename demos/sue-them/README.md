# Sue Them demo video

A 60-second, silent, 2560x1600 at 60 fps walkthrough of https://suethem.app, with captions and zooms.

## Make it

Needs Node 22 or later and about 1 GB of free disk for the packages and browsers. Run everything from this folder.

```sh
npm ci
npx playwright install chromium
npm run record   # about 10 minutes: public/suethem.mp4, the clean recording
npm run render   # about 10 minutes: out/sue-them-demo-captioned.mp4
npm run poster   # out/poster.jpg, the YouTube thumbnail
```

## Change it

- `record.mjs` drives the live app and captures it one frame at a time, so the video stays smooth however slow the backend is.
- `src/index.jsx` holds the `captions` and `zooms` lists (times in seconds) and the caption strip. `npm run studio` previews edits.
- `poster.mjs` is the thumbnail, written as HTML.

After a new recording, check the caption and zoom times still match, and set `durationInFrames` in
`src/index.jsx` to the frame count that `record.mjs` prints.

## Before recording

- Each run creates an anonymous sample case in the live database. The script uses the app's sample
  answers and files, stops before sending, and refuses any dispatch request.
- Analytics requests are blocked.
- It depends on the app's current English labels, so a UI change can break a step. `out/fail.png`
  shows where it stopped, if the step saved one.
- The sample case has fixed dates. Once its application deadline is past, the review screen says so.
