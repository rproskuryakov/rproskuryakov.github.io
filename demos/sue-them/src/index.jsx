import events from '../public/suethem.events.json';   // written by record.mjs
import { registerRoot, demoRoot, marker } from '../../lib/remotion/index.jsx';

const at = marker(events);   // seconds into the recording

// Times come from the marks record.mjs logged, so they follow the recording. Positions are in the
// recording's 1280x800 page coordinates.
const END = at('end');
const captions = [
  [0.2, at('intake', 1.0), null, 'Sacked? Turn what happened into a case file'],
  [at('intake', 1.0), at('cabinet', 0.6), '1', 'Tell your story in your own words. AI picks out the facts'],
  [at('cabinet', 0.6), at('evidence', 0.65), '2', 'Check the details and correct anything'],
  [at('evidence', 0.65), at('claims', 1.03), '3', 'Add your evidence. Each file is read and placed on your timeline'],
  [at('claims', 1.03), at('lawText', 0.72), '4', 'See how your facts compare with the Fair Work Act'],
  [at('lawText', 0.72), at('send', 0.32), '4', 'Read the sections of the law behind it'],
  [at('send', 0.32), END, '5', 'Preview what lawyers see, with names removed'],
];
const zooms = [
  { from: at('turn1', 0.4), to: at('turn3', 0.05), s: 1.6, x: 930, y: 330 },     // facts picked up from the chat
  { from: at('details'), to: at('evidence', 0.45), s: 2.0, x: 330, y: 430 },    // name and email being edited
  { from: at('add', 1.45), to: at('add', 4.65), s: 1.6, x: 900, y: 540 },       // files filed on the timeline
  { from: at('review', 0.72), to: at('lawText', -0.68), s: 1.25, x: 640, y: 300 }, // claim strength
  { from: at('lawText', 0.92), to: at('send', -0.08), s: 1.3, x: 640, y: 340 },  // the law text
  { from: at('compare'), to: END, s: 1.3, x: 860, y: 360 },                      // what you wrote vs what lawyers see
];

registerRoot(demoRoot({ id: 'demo', layout: 'desktop', page: { w: 1280, h: 800 }, video: 'suethem.mp4', events, captions, zooms }));
