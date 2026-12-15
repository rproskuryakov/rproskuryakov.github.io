import events from '../public/untitled-tape.events.json';   // written by rec.mjs
import { registerRoot, demoRoot } from '../../lib/remotion/index.jsx';
import { theme, endCard } from './theme.js';

registerRoot(demoRoot({
  id: 'demo', layout: 'desktop', page: { w: 1280, h: 800 },
  video: 'untitled-tape.mp4', audio: 'untitled-tape.wav', events, theme,
  endCard: endCard([76, [4, 18], 38, 22, 26, 34]),
}));
