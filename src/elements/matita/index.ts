import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { bosco } from './bosco';
import { pasto } from './pasto';
import { linea } from './linea';
import { kit } from './kit';
import { muso } from './muso';

gsap.registerPlugin(ScrollTrigger);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const start = (selector: string, run: (root: HTMLElement, calm: boolean) => void) => {
  const root = document.querySelector<HTMLElement>(selector);
  if (root) run(root, calm);
};
start('.bosco', bosco);
start('.pasto', pasto);
start('.linea', linea);
start('.kit', kit);
start('.muso', muso);
