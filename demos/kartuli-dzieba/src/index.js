import events from '../public/kartuli-desk.events.json';   // written by rec.mjs desk
import { registerRoot, demoRoot } from '../../lib/remotion/index.jsx';
import { theme, endCard } from './theme.js';

registerRoot(demoRoot({
  id: 'desk', layout: 'desktop', page: { w: 1280, h: 800 },
  video: 'kartuli-desk.mp4', audio: 'kartuli-desk.wav', events, theme,
  endCard: endCard([110, 44, 28, 26]),
}));
