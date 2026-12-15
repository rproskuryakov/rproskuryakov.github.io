import events from '../public/kartuli-phone.events.json';   // written by rec.mjs phone
import { registerRoot, demoRoot } from '../../lib/remotion/index.jsx';
import { theme, endCard } from './theme.js';

registerRoot(demoRoot({
  id: 'phone', layout: 'phone', page: { w: 390, h: 693 },
  video: 'kartuli-phone.mp4', audio: 'kartuli-phone.wav', events, theme,
  endCard: endCard([150, 60, 34, 34]),
}));
