/* The landing intro. Whether it runs is decided inline in <head> (no flash).
   Hello, the question, the answer: the sales line leaks, the dam plugs it, then the mark flies into the menu
   and the night lifts on a home that has been loaded underneath the whole time. Anime.js drives it. */
import { animate, createTimeline, stagger, svg, utils } from 'animejs';

type Timeline = ReturnType<typeof createTimeline>;

export class HomeIntro extends HTMLElement {
  static KEY = 'tb-intro';
  static LAND = 2600; // the seal draws itself in the hero while the night lifts

  controller?: AbortController;
  timeline?: Timeline;
  timer?: number;

  get root() {
    return document.documentElement;
  }

  all<T extends Element = SVGElement>(selector: string) {
    return [...this.querySelectorAll<T>(selector)];
  }

  connectedCallback() {
    if (this.root.dataset.intro !== 'run') return;
    this.root.dataset.introOn = '';
    this.controller = new AbortController();
    const { signal } = this.controller;
    const skip = this.querySelector('[data-skip]');
    for (const type of ['click', 'wheel', 'touchstart']) skip?.addEventListener(type, this.finish, { passive: true, signal });
    window.addEventListener('keydown', this.onKey, { signal });
    this.timeline = this.build();
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.timeline?.pause();
    window.clearTimeout(this.timer);
  }

  onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') this.finish();
  };

  build() {
    const mark = this.querySelector<SVGElement>('.intro-mk');
    const teeth = this.all('.intro-mk .mk-t');
    const letters = this.all<HTMLElement>('.intro-l');
    const [down] = svg.createDrawable(this.all('.intro-down'));
    const [up] = svg.createDrawable(this.all('.intro-up'));
    utils.set([down, up], { draw: '0 0' });
    const drop = { opacity: [{ from: 0, to: 1, duration: 80 }, { to: 0, duration: 320, delay: 380 }], translateY: [{ from: 0, to: 90, duration: 780, ease: 'inQuad' }], delay: stagger(160) };
    const show = { opacity: [{ from: 0, to: 1, duration: 120 }] };

    return createTimeline({ onComplete: this.done })
      /* 1 · hello: the mark pops, the letters jump in, one bite */
      .add(this.all('.intro-mk .mk-ai'), { scale: [0, 1], opacity: [0, 1], duration: 420, ease: 'outBack(2)' }, 0)
      .add(teeth, { scaleY: [0, 1], duration: 520, ease: 'outBack(1.6)', delay: stagger(80) }, 180)
      .add(letters, { opacity: [0, 1], translateY: [40, 0], scale: [0.6, 1], duration: 560, ease: 'outBack(1.7)', delay: stagger(70) }, 520)
      .add(teeth, { scaleY: [{ to: 0.62, duration: 120, ease: 'inQuad' }, { to: 1, duration: 170, ease: 'outQuad' }], delay: stagger(30) }, 1180)
      .add(letters, { translateY: [{ to: 6, duration: 110 }, { to: 0, duration: 200, ease: 'outQuad' }], delay: stagger(20) }, 1230)
      /* 2 · the question: the words arrive, the sales line slides down and leaks */
      .add(this.all('.intro-hello'), { opacity: [1, 0], translateY: [0, -30], duration: 380, ease: 'inQuad' }, 1900)
      .add(this.all('.intro-q .intro-w'), { opacity: [0, 1], translateY: [18, 0], duration: 420, ease: 'outQuad', delay: stagger(55) }, 2120)
      .add(this.all('.intro-down'), show, 2300)
      .add(down, { draw: ['0 0', '0 1'], duration: 1100, ease: 'inOutSine' }, 2300)
      .add(this.all('.intro-drop'), drop, 3300)
      .add(this.all('.intro-drop'), drop, 3800)
      /* 3 · the answer: the dam plugs the leak, the line climbs again, "the right place" gets heavier */
      .add(this.all('.intro-q'), { opacity: [1, 0], translateY: [0, -24], duration: 340, ease: 'inQuad' }, 4300)
      .add(this.all('.intro-br1'), { ...show, translateX: [-340, 0], translateY: [-260, 0], rotate: [-38, 0], duration: 640, ease: 'outBack(1.05)' }, 4380)
      .add(this.all('.intro-br2'), { ...show, translateX: [340, 0], translateY: [-240, 0], rotate: [30, 0], duration: 640, ease: 'outBack(1.05)' }, 4580)
      .add(this.all('.intro-br3'), { ...show, translateX: [-60, 0], translateY: [-320, 0], rotate: [-60, 0], duration: 600, ease: 'outBack(1.1)' }, 4780)
      .add(this.all('.intro-a .intro-w'), { opacity: [0, 1], translateY: [18, 0], duration: 420, ease: 'outQuad', delay: stagger(70) }, 4520)
      .add(this.all('.intro-up'), show, 5000)
      .add(up, { draw: ['0 0', '0 1'], duration: 900, ease: 'outCubic' }, 5000)
      .add(this.all('.intro-leafy'), { ...show, scale: [0, 1], duration: 560, ease: 'outBack(1.4)' }, 5150)
      .add(this.all('.intro-leaf'), { rotate: [-18, 0], duration: 500, ease: 'outBack(1.6)', delay: stagger(110) }, 5250)
      .add(this.all('.intro-acc'), { fontWeight: [400, 800], duration: 600, ease: 'outQuad' }, 5250)
      /* 4 · landing: the words go, the mark flies into the menu logo, the night lifts */
      .add(this.all('.intro-txt, .intro-scene'), { opacity: [1, 0], duration: 360, ease: 'inQuad' }, 6250)
      .call(() => this.land(mark), 6400)
      .call(() => {}, 6400 + HomeIntro.LAND);
  }

  /* measured when it starts, so it lands right after a resize too */
  land(mark: SVGElement | null) {
    this.root.dataset.intro = 'land';
    const logo = document.querySelector('.nav-logo .mk');
    if (!mark || !logo) return;
    const a = mark.getBoundingClientRect();
    const b = logo.getBoundingClientRect();
    animate(mark, {
      translateX: b.left + b.width / 2 - (a.left + a.width / 2),
      translateY: b.top + b.height / 2 - (a.top + a.height / 2),
      scale: b.width / a.width,
      duration: 900,
      ease: 'inOutCubic'
    });
    animate(mark, { opacity: [1, 0], duration: 250, delay: 950 });
  }

  finish = () => {
    this.timeline?.pause();
    this.done();
  };

  done = () => {
    this.controller?.abort();
    window.clearTimeout(this.timer);
    delete this.root.dataset.intro;
    delete this.root.dataset.introOn;
    try {
      sessionStorage.setItem(HomeIntro.KEY, '1');
    } catch {
      /* storage can be off: the intro simply plays again */
    }
  };
}

customElements.get('home-intro') || customElements.define('home-intro', HomeIntro);
