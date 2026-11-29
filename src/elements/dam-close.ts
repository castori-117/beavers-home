/* The dam on Why Beavers. Once in view the leak runs for a moment, then three branches land one at a time:
   each one thins the stream, the leaves come last, the dam settles and the last drops fall.
   [data-replay] plays it again. With reduced motion the dam is simply closed. */
import { createTimeline, stagger, utils } from 'animejs';

type Timeline = ReturnType<typeof createTimeline>;

export class DamClose extends HTMLElement {
  static CLOSE_AFTER = 1500;

  controller?: AbortController;
  observer?: IntersectionObserver;
  timeline?: Timeline;
  timer?: number;

  all<T extends Element = SVGElement>(selector: string) {
    return [...this.querySelectorAll<T>(selector)];
  }

  connectedCallback() {
    this.timeline = this.build();
    this.controller = new AbortController();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.timeline.seek(this.timeline.duration);
      return;
    }
    this.reset();
    this.addEventListener('click', this.onClick, { signal: this.controller.signal });
    if (!('IntersectionObserver' in window)) return this.play();
    this.observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      this.observer?.disconnect();
      this.play();
    }, { threshold: Number(this.dataset.threshold || 0.35) });
    this.observer.observe(this);
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.observer?.disconnect();
    window.clearTimeout(this.timer);
    this.timeline?.pause();
  }

  build() {
    const stream = this.all('.stream');
    return createTimeline({ autoplay: false, defaults: { ease: 'outQuart' } })
      .add(this.all('.br1'), { translateX: [-300, 0], translateY: [-230, 0], rotate: [-38, 0], opacity: [0, 1], duration: 780, ease: 'outBack(1.1)' }, 0)
      .add(stream, { scaleX: [1, 0.62], opacity: [1, 0.8], duration: 380 }, 620)
      .add(this.all('.br2'), { translateX: [280, 0], translateY: [-240, 0], rotate: [34, 0], opacity: [0, 1], duration: 740, ease: 'outBack(1.1)' }, 760)
      .add(stream, { scaleX: [0.62, 0.3], opacity: [0.8, 0.5], duration: 380 }, 1360)
      .add(this.all('.br3'), { translateX: [-220, 0], translateY: [-280, 0], rotate: [-22, 0], opacity: [0, 1], duration: 700, ease: 'outBack(1.15)' }, 1500)
      .add(stream, { scaleX: [0.3, 0.08], opacity: [0.5, 0], duration: 420 }, 2050)
      .add(this.all('.leafy'), { scale: [0, 1], opacity: [0, 1], duration: 700, ease: 'outBack(1.3)' }, 2150)
      .add(this.all('.leaf'), { rotate: [-18, 0], duration: 700, ease: 'outBack(1.2)', delay: stagger(120) }, 2250)
      .add(this.all('.plug'), { translateY: [{ to: 3, duration: 140, ease: 'inQuad' }, { to: 0, duration: 380, ease: 'outQuad' }] }, 2100)
      .add(this.all('.dam-drop'), { translateY: [0, 120], opacity: [{ from: 0, to: 0.95, duration: 60 }, { to: 0, duration: 640 }], duration: 700, ease: 'inQuad', delay: stagger(220) }, 2300)
      .add(this.all('.splash'), { opacity: [1, 0], duration: 1100, ease: 'inOutSine' }, 2400);
  }

  /* the leak as it is before the beavers get there */
  reset() {
    utils.set(this.all('.br1'), { translateX: -300, translateY: -230, rotate: -38, opacity: 0 });
    utils.set(this.all('.br2'), { translateX: 280, translateY: -240, rotate: 34, opacity: 0 });
    utils.set(this.all('.br3'), { translateX: -220, translateY: -280, rotate: -22, opacity: 0 });
    utils.set(this.all('.leafy'), { scale: 0, opacity: 0 });
    utils.set(this.all('.leaf'), { rotate: -18 });
    utils.set(this.all('.stream'), { scaleX: 1, opacity: 1 });
    utils.set(this.all('.splash'), { opacity: 1 });
    utils.set(this.all('.dam-drop'), { translateY: 0, opacity: 0 });
    utils.set(this.all('.plug'), { translateY: 0 });
  }

  play(after = DamClose.CLOSE_AFTER) {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.timeline?.restart(), after);
  }

  onClick = (event: Event) => {
    if (!(event.target as Element).closest('[data-replay]')) return;
    this.timeline?.pause();
    this.reset();
    this.play(600);
  };
}

customElements.get('dam-close') || customElements.define('dam-close', DamClose);
