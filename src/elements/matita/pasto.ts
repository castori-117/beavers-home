/* Feed the beaver: careless, machine-made pieces go in, the same pieces come out designed. */
import gsap from 'gsap';
import { Castoro, crumbs } from './castoro';
import { Pile, type Piece } from './pile';
import { shake } from './bosco';

/* the bitten edge of the next section hangs over the last strip */
const FLOOR = 34;

export function pasto(root: HTMLElement, calm: boolean) {
  const stage = root.querySelector<HTMLElement>('.pasto-campo')!;
  const holder = root.querySelector<HTMLElement>('.pasto-castoro')!;
  const status = root.querySelector<HTMLElement>('[data-stato]')!;
  const beaver = new Castoro(holder.querySelector('svg')!);
  const raw = [...root.querySelectorAll<HTMLElement>('.grezzo')];
  const done = new Map(raw.map((el) => [el, root.querySelector<HTMLElement>(`[data-rifatto="${el.dataset.pezzo}"]`)!]));
  const waiting: HTMLElement[] = [];
  let eaten = 0;
  let chewing = false;

  const mouth = () => {
    const box = holder.getBoundingClientRect();
    const host = stage.getBoundingClientRect();
    return { x: box.left - host.left + box.width * 0.1, y: box.top - host.top + box.height * 0.6, r: Math.max(90, box.width * 0.17) };
  };

  const pile = new Pile(stage, {
    upright: true,
    onGrab: () => { if (!chewing) beaver.open(0.35); },
    onMove: (piece, x, y) => {
      if (chewing || !done.has(piece.el)) return;
      const m = mouth();
      beaver.open(Math.max(0.3, Math.min(1, 1.5 - Math.hypot(x - m.x, y - m.y) / (m.r * 2.4))));
    },
    onDrop: (piece, x, y, tapped) => {
      const m = mouth();
      if (done.has(piece.el) && (tapped || Math.hypot(x - m.x, y - m.y) < m.r * 1.25)) {
        serve(piece);
        return;
      }
      if (!chewing) beaver.open(0);
      if (tapped) pile.push(piece, -3, -9, 0.08);
    }
  });

  function serve(piece: Piece) {
    pile.remove(piece);
    piece.el.onpointerdown = null;
    piece.el.classList.add('in-volo');
    waiting.push(piece.el);
    if (!chewing) eat();
  }

  async function eat() {
    const el = waiting.shift();
    if (!el) return;
    chewing = true;
    const m = mouth();
    const ox = el.offsetWidth / 2;
    const oy = el.offsetHeight / 2;
    const now = new DOMMatrix(getComputedStyle(el).transform);
    el.style.transformOrigin = '50% 50%';
    gsap.set(el, { x: now.e, y: now.f, rotation: (Math.atan2(now.b, now.a) * 180) / Math.PI });
    beaver.open(1);
    const time = calm ? 0 : 0.42;
    gsap.to(el, { x: m.x - ox, duration: time, ease: 'power1.in' });
    gsap.to(el, { rotation: '+=50', scale: 0.32, duration: time });
    await gsap.to(el, { y: m.y - oy, duration: time, ease: 'back.in(1.6)' });
    el.hidden = true;
    const colours = (el.dataset.colori || '#7c3aed').split(' ');
    await beaver.chew(calm ? 1 : 5, () => crumbs(stage, m.x + 10, m.y, colours, 6, -1));
    beaver.open(0.9, 0.1);
    const fresh = done.get(el)!;
    fresh.hidden = false;
    const w = fresh.offsetWidth;
    const h = fresh.offsetHeight;
    const piece = pile.addBox(fresh, Math.max(4, m.x - w * 0.8), m.y - h * 0.75, -0.12);
    gsap.fromTo(fresh.firstElementChild, { scale: 0.25 }, { scale: 1, duration: calm ? 0 : 0.35, ease: 'power3.out' });
    const reach = Math.min(1, stage.clientWidth / 1300);
    pile.push(piece, (-9 - Math.random() * 9) * reach, -9 - Math.random() * 4, -0.03);
    eaten++;
    status.textContent = eaten < raw.length ? status.dataset.conta!.replace('{n}', String(eaten)) : status.dataset.fine!;
    gsap.delayedCall(calm ? 0 : 0.22, () => {
      beaver.open(0);
      chewing = false;
      if (waiting.length) eat();
      else if (eaten === raw.length) beaver.slap(() => { pile.jolt(8); shake(root); });
    });
  }

  function frame() {
    const floor = stage.clientHeight - FLOOR;
    pile.bounds(floor, stage.clientWidth < 900 ? 0 : holder.offsetWidth * 0.5);
  }

  let poured = false;
  function pour() {
    if (poured) return;
    poured = true;
    frame();
    const narrow = stage.clientWidth < 900;
    const room = stage.clientWidth - (narrow ? 0 : holder.offsetWidth * 0.62);
    raw.forEach((el, i) => {
      const drop = () => {
        el.classList.add('fuori');
        const x = narrow ? (i % 2 ? room - el.offsetWidth - 8 : 8) : 20 + ((i * 0.37) % 1) * Math.max(40, room - el.offsetWidth - 40);
        pile.addBox(el, x, calm ? stage.clientHeight - FLOOR - el.offsetHeight - 4 - (i > 2 ? 200 : 0) : -el.offsetHeight - 30, (i % 2 ? 1 : -1) * 0.14);
      };
      if (calm) drop(); else gsap.delayedCall(i * 0.22, drop);
      /* keyboard: Enter or Space throws it in */
      el.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        const piece = [...pile.pieces].find((p) => p.el === el);
        if (piece) serve(piece);
      });
    });
  }
  new IntersectionObserver((entries, self) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    self.disconnect();
    pour();
  }, { threshold: 0.35 }).observe(stage);
  holder.addEventListener('click', () => { if (!chewing) beaver.slap(() => { pile.jolt(); shake(root); }); });
  let seen = stage.clientWidth;
  new ResizeObserver(() => {
    if (!poured || stage.clientWidth === seen) return;
    seen = stage.clientWidth;
    frame();
  }).observe(stage);
}
