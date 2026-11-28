/* The lodge cut-away: point at a part (or tap it) and the drawing answers; the visuals are CSS on [data-part].
   Once in view the labels appear, and a beaver swims in through the underwater door (Anime.js): tail going along
   the river bed, a pause at the door, up into the room, a ring on the water, a shake. */
import { animate, createTimeline, svg, utils } from 'animejs';

type Timeline = ReturnType<typeof createTimeline>;
type Animation = ReturnType<typeof animate>;

export class LodgeFigure extends HTMLElement {
  static SWIM_AFTER = 2200;

  controller?: AbortController;
  observer?: IntersectionObserver;
  timers: number[] = [];
  timeline?: Timeline;
  loops: Animation[] = [];

  get labels() {
    return [...this.querySelectorAll<HTMLButtonElement>('[data-part]')].filter((element) => element.tagName === 'BUTTON');
  }

  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    for (const label of this.labels) {
      const pick = () => this.pick(label.dataset.part!);
      const drop = () => this.drop(label.dataset.part!);
      const mouse = (handler: () => void) => (event: PointerEvent) => event.pointerType === 'mouse' && handler();
      label.addEventListener('pointerenter', mouse(pick), { signal });
      label.addEventListener('focus', pick, { signal });
      label.addEventListener('click', pick, { signal });
      label.addEventListener('pointerleave', mouse(drop), { signal });
      label.addEventListener('blur', drop, { signal });
    }
    this.observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      this.observer?.disconnect();
      this.toggleAttribute('data-seen', true);
      this.timers.push(window.setTimeout(() => this.swim(), LodgeFigure.SWIM_AFTER));
    }, { threshold: 0.3 });
    this.observer.observe(this);
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.observer?.disconnect();
    this.timers.forEach((timer) => window.clearTimeout(timer));
    this.timeline?.pause();
    this.loops.forEach((loop) => loop.pause());
  }

  pick(part: string) {
    if (this.dataset.part === part) return;
    this.dataset.part = part;
    for (const label of this.labels) label.setAttribute('aria-pressed', String(label.dataset.part === part));
    if (part === 'door') this.swim();
  }

  drop(part: string) {
    if (this.dataset.part !== part) return;
    delete this.dataset.part;
    for (const label of this.labels) label.setAttribute('aria-pressed', 'false');
  }

  build() {
    const part = (selector: string) => this.querySelector<SVGGraphicsElement>(selector);
    const [move, bob, body, tail, ripple, along, up] = ['.swim-move', '.swim-bob', '.swim-body', '.swim-tail', '.swim-ripple', '.swim-a', '.swim-b'].map(part);
    if (!move || !bob || !body || !tail || !ripple || !along || !up) return;
    const paddle = animate(tail, { rotate: [-16, 16], duration: 260, alternate: true, loop: true, ease: 'inOutSine', autoplay: false });
    const bobbing = animate(bob, { translateY: [-2.5, 2.5], duration: 560, alternate: true, loop: true, ease: 'inOutSine', autoplay: false });
    this.loops = [paddle, bobbing];
    return createTimeline({ autoplay: false, onComplete: () => this.removeAttribute('data-swim') })
      .call(() => { paddle.play(); bobbing.play(); }, 0)
      .add(move, { ...svg.createMotionPath(along), duration: 2300, ease: 'inOutSine' }, 0)
      .call(() => paddle.pause(), 2300)
      .call(() => paddle.play(), 2700)
      .add(move, { ...svg.createMotionPath(up), duration: 1150, ease: 'outQuad' }, 2700)
      .call(() => { paddle.pause(); bobbing.pause(); }, 3850)
      .add(tail, { rotate: 0, duration: 200, ease: 'outQuad' }, 3850)
      .add(ripple, { scale: [0.4, 2.4], opacity: [{ from: 0, to: 0.85, duration: 120 }, { to: 0, duration: 980 }], duration: 1100, ease: 'outQuad' }, 3550)
      .add(body, { rotate: [{ to: -7, duration: 120 }, { to: 6, duration: 120 }, { to: -4, duration: 120 }, { to: 0, duration: 160 }], ease: 'inOutSine' }, 3950)
      .call(() => {}, 5600);
  }

  swim() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.timeline ??= this.build();
    if (!this.timeline) return;
    this.timeline.pause();
    this.loops.forEach((loop) => loop.pause());
    utils.set(this.querySelectorAll('.swim-tail, .swim-body'), { rotate: 0 });
    utils.set(this.querySelectorAll('.swim-bob'), { translateY: 0 });
    utils.set(this.querySelectorAll('.swim-ripple'), { opacity: 0, scale: 0.4 });
    this.toggleAttribute('data-swim', true);
    this.timeline.restart();
  }
}

customElements.get('lodge-figure') || customElements.define('lodge-figure', LodgeFigure);
