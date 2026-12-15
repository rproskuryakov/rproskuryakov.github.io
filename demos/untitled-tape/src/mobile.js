import events from '../public/untitled-tape-mobile.events.json';   // written by rec.mjs --mobile
import { registerRoot, demoRoot } from '../../lib/remotion/index.jsx';
import { theme, endCard } from './theme.js';

registerRoot(demoRoot({
  id: 'mobile', layout: 'phone', page: { w: 390, h: 844 },
  video: 'untitled-tape-mobile.mp4', audio: 'untitled-tape-mobile.wav', events, theme,
  endCard: endCard([70, [6, 16], 42, 26, 30, 44]),
}));
