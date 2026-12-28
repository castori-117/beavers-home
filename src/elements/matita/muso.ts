/* The face at the end: it follows the pointer, and its two teeth are the two ways to write to us. */
import gsap from 'gsap';

export function muso(root: HTMLElement, calm: boolean) {
  const pupils = [...root.querySelectorAll<SVGElement>('.pupilla')];
  const lids = [...root.querySelectorAll<SVGElement>('.occhio')];
  const nose = root.querySelector<HTMLElement>('.muso-naso')!;
  const teeth = [...root.querySelectorAll<HTMLElement>('.dente')];
  if (calm) return;
  const move = pupils.map((p) => ({ x: gsap.quickTo(p, 'x', { duration: 0.25 }), y: gsap.quickTo(p, 'y', { duration: 0.25 }) }));
  addEventListener('pointermove', (event) => {
    const box = root.getBoundingClientRect();
    if (box.top > innerHeight || box.bottom < 0) return;
    lids.forEach((lid, i) => {
      const eye = lid.getBoundingClientRect();
      const a = Math.atan2(event.clientY - eye.top - eye.height / 2, event.clientX - eye.left - eye.width / 2);
      const d = Math.min(26, Math.hypot(event.clientX - eye.left - eye.width / 2, event.clientY - eye.top - eye.height / 2) / 9);
      move[i].x(Math.cos(a) * d);
      move[i].y(Math.sin(a) * d);
    });
  }, { passive: true });
  gsap.set(lids, { transformOrigin: '50% 50%' });
  const blink = () => gsap.timeline({ delay: 1.8 + Math.random() * 3, onComplete: blink }).to(lids, { scaleY: 0.06, duration: 0.08, yoyo: true, repeat: 1 });
  blink();
  nose.addEventListener('click', () => {
    gsap.fromTo(nose, { scale: 0.8 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1.4, 0.3)' });
    gsap.fromTo(teeth, { y: 26 }, { y: 0, duration: 0.6, stagger: 0.06, ease: 'elastic.out(1.4, 0.3)' });
    gsap.timeline().to(lids, { scaleY: 0.06, duration: 0.08 }).to(lids, { scaleY: 1, duration: 0.12 }, 0.35);
  });
}
