import open from './open.js';
import { clips } from './clips.js';
export default function home(main, { calm }) {
  const o = open(main.querySelector('.open'), { calm }), dry = clips(main, calm); return { anchor: o.anchor, stop() { o.stop(); dry(); } };
}
