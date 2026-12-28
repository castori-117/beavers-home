import gsap from 'gsap';

/* Moves the parts of Castoro.astro. The drawing faces left: dir -1 is as drawn, 1 is mirrored. */
export class Castoro {
  dir = -1;
  private part: Record<string, SVGElement>;
  private steps?: gsap.core.Timeline;

  constructor(readonly svg: SVGSVGElement) {
    const find = (name: string) => svg.querySelector<SVGElement>(`.bv-${name}`)!;
    this.part = Object.fromEntries(['tail', 'far', 'hind', 'front', 'head', 'jaw', 'mouth', 'eye'].map((n) => [n, find(n)]));
    const origin = { tail: '590 290', far: '290 240', hind: '520 290', front: '262 240', head: '265 190', jaw: '225 200', mouth: '225 195', eye: '152 118' };
    for (const [name, svgOrigin] of Object.entries(origin)) gsap.set(this.part[name], { svgOrigin });
    this.blink();
  }
  private blink() {
    gsap.timeline({ onComplete: () => this.blink(), delay: 1.6 + Math.random() * 3.5 })
      .to(this.part.eye, { scaleY: 0.08, duration: 0.07, yoyo: true, repeat: 1 });
  }
  face(dir: number) {
    if (dir === this.dir) return;
    this.dir = dir;
    gsap.to(this.svg, { scaleX: -dir, duration: 0.18, ease: 'power2.out', overwrite: 'auto' });
  }
  walk(on: boolean) {
    this.steps?.kill();
    const { front, far, hind, head } = this.part;
    if (!on) {
      gsap.to([front, far, hind], { rotation: 0, x: 0, duration: 0.15 });
      gsap.to(head, { rotation: 0, duration: 0.2 });
      return;
    }
    this.steps = gsap.timeline({ repeat: -1, yoyo: true, defaults: { duration: 0.13, ease: 'sine.inOut' } })
      .fromTo(front, { rotation: -16 }, { rotation: 18 }, 0)
      .fromTo(far, { rotation: 18 }, { rotation: -16 }, 0)
      .fromTo(hind, { x: 20 }, { x: -24 }, 0)
      .fromTo(head, { rotation: -2 }, { rotation: 3 }, 0);
  }
  /* legs driven by the distance walked, for the scroll scene */
  stride(distance: number) {
    const a = Math.sin(distance / 16);
    gsap.set(this.part.front, { rotation: a * 17 });
    gsap.set(this.part.far, { rotation: -a * 17 });
    gsap.set(this.part.hind, { x: -a * 22 });
  }
  /* 0 closed, 1 wide open */
  open(amount: number, duration = 0.18) {
    gsap.to(this.part.head, { rotation: amount * 13, duration, overwrite: 'auto' });
    gsap.to(this.part.jaw, { rotation: amount * -30, duration, overwrite: 'auto' });
    gsap.to(this.part.mouth, { rotation: amount * -17, scaleY: 1 + amount * 1.3, duration, overwrite: 'auto' });
  }
  chew(times: number, onBite?: () => void) {
    const { head, jaw } = this.part;
    gsap.killTweensOf([head, jaw, this.part.mouth]);
    const tl = gsap.timeline();
    for (let i = 0; i < times; i++) {
      tl.to(head, { rotation: 9, duration: 0.06 }).to(jaw, { rotation: -20, duration: 0.06 }, '<')
        .to(head, { rotation: -5, duration: 0.06, onComplete: onBite }).to(jaw, { rotation: 0, duration: 0.05 }, '<');
    }
    return tl.to(head, { rotation: 0, duration: 0.12 }).set(this.part.mouth, { rotation: 0, scaleY: 1 });
  }
  slap(onHit?: () => void) {
    return gsap.timeline()
      .to(this.part.tail, { rotation: -58, duration: 0.24, ease: 'power2.out' })
      .to(this.part.tail, { rotation: 6, duration: 0.09, ease: 'power3.in', onComplete: onHit })
      .to(this.part.tail, { rotation: 0, duration: 0.3, ease: 'power2.out' });
  }
}

/* wood, plastic or gradient crumbs flying from a point of the host */
export function crumbs(host: HTMLElement, x: number, y: number, colours: string[], count = 7, side = 0) {
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i');
    bit.className = 'crumb';
    const size = 5 + Math.random() * 11;
    bit.style.cssText = `width:${size}px;height:${size * (0.4 + Math.random() * 0.5)}px;background:${colours[i % colours.length]}`;
    host.append(bit);
    const dx = (Math.random() - 0.5 + side * 0.6) * 220;
    const up = 40 + Math.random() * 120;
    gsap.set(bit, { x, y, rotation: Math.random() * 360 });
    gsap.timeline({ onComplete: () => bit.remove() })
      .to(bit, { x: x + dx, rotation: '+=400', duration: 0.8, ease: 'none' }, 0)
      .to(bit, { y: y - up, duration: 0.28, ease: 'power2.out' }, 0)
      .to(bit, { y: y + 60, duration: 0.52, ease: 'power2.in' }, 0.28)
      .to(bit, { opacity: 0, duration: 0.15 }, 0.65);
  }
}
