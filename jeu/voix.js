/* Le fil à part qui calcule les sons, dans l'ordre demandé, et les rend dès qu'ils sont prêts */
import { fabriquer } from './nature.js';
onmessage = e => { for (const n of e.data) { const l = fabriquer(n); postMessage({ n, l }, l.map(d => d.buffer)); } };
