# Sue Them demo video

Silent 60 fps walkthroughs of https://suethem.app, with captions and zooms: a 60-second desktop one
(2560x1600) and a 67-second phone one (1440x2560, 9:16).

## Make it

Needs Node 22 or later and about 1 GB of free disk for the packages and browsers. Run everything from this folder.

```sh
npm ci
npm ci --prefix ../lib   # the shared recorder and composition
npx playwright install chromium
npm run record   # about 10 minutes: public/suethem.mp4, the clean recording
npm run render   # about 10 minutes: out/sue-them-demo-captioned.mp4
npm run poster   # out/poster.jpg, the YouTube thumbnail

npm run record:mobile   # public/suethem-mobile.mp4
npm run render:mobile   # out/sue-them-mobile-captioned.mp4
```

## Change it

- `record.mjs` drives the live app and captures it one frame at a time, so the video stays smooth however slow the backend is.
  The recorder engine is the shared `../lib` (see its README); this file is the storyboard plus the app-specific waiting.
  It also writes `public/suethem.events.json`: the frame count, every click (time, position, label) and named moments
  (`intake`, `cabinet`, `add`, `claims`, `send`, `end` and so on) in seconds into the video.
- `src/index.jsx` holds the `captions` and `zooms` lists. Their times are marks plus an offset, for example `at('claims', 1.03)`,
  and the length of the composition is the frame count in the events file, so a new recording needs no retiming.
  `npm run studio` previews edits. The window, caption strip and camera come from the shared `../lib/remotion`, the same
  composition the Untitled Tape and Kartuli videos use (`src/mobile.jsx` still has its own).
- `poster.mjs` is the thumbnail, written as HTML.
- `record-mobile.mjs` and `src/mobile.jsx` do the same for the phone video (`public/suethem-mobile.events.json`).
  Its zooms are enlarged cards, given as a time range and a top and bottom on the recorded page.

To add a moment, call `mark('name')` in the recorder, or pass a name as the second argument to `click(...)`, then use
`at('name', seconds)` in the composition. Render needs the video and its events file, so record first.

After a new recording, watch the result. Times follow the marks, but a zoom's position on the page does not: the app's AI
wording and the order it files the sample files in vary between runs, so check that each zoom still frames the right thing.

## Before recording

- Each run creates an anonymous sample case in the live database. The script uses the app's sample
  answers and files, stops before sending, and refuses any dispatch request.
- Analytics requests are blocked.
- It depends on the app's current English labels, so a UI change can break a step. `out/fail.png`
  shows where it stopped, if the step saved one.
- The sample case has fixed dates. Once its application deadline is past, the review screen says so.
