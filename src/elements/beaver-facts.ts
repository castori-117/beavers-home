/* One beaver fact at a time. All of them are in the HTML (readable by people, search and answer engines).
   "Another one": the mark takes three bites and each one takes a round piece out of the end of the line,
   then the next fact arrives word by word (Anime.js). With reduced motion it simply changes. */
import { animate, createTimeline, stagger, utils } from 'animejs';

export class BeaverFacts extends HTMLElement {
  static BITES = [26, 24, 28];
  static STEP = 320;

  controller?: AbortController;
  busy = false;
  index = 0;

  get facts() {
    return [...this.querySelectorAll<HTMLElement>('.fact-x')];
  }

  connectedCallback() {
    this.controller = new AbortController();
    this.querySelector('[data-next]')?.addEventListener('click', this.next, { signal: this.controller.signal });
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  show(index: number) {
    this.index = index;
    this.facts.forEach((fact, i) => (fact.hidden = i !== index));
  }

  next = () => {
    if (this.busy) return;
    const facts = this.facts;
    const current = facts[this.index];
    const after = (this.index + 1) % facts.length;
    if (!current || matchMedia('(prefers-reduced-motion: reduce)').matches) return this.show(after);
    this.busy = true;
    const teeth = [...this.querySelectorAll('.fact .mk-t')];
    const bites = createTimeline({
      onComplete: () => {
        utils.set(current, { '--b1': '0px', '--b2': '0px', '--b3': '0px', opacity: 1, translateY: 0 });
        this.show(after);
        animate(facts[after].querySelectorAll('.fact-w'), {
          opacity: [0, 1],
          translateY: [10, 0],
          duration: 380,
          ease: 'outQuad',
          delay: stagger(30),
          onComplete: () => {
            this.busy = false;
          }
        });
      }
    });
    BeaverFacts.BITES.forEach((radius, i) => {
      const at = i * BeaverFacts.STEP;
      bites
        .add(teeth, { scaleY: [{ to: 0.68, duration: 110, ease: 'inQuad' }, { to: 1, duration: 140, ease: 'outQuad' }], delay: stagger(30) }, at)
        .add(current, { [`--b${i + 1}`]: ['0px', `${radius}px`], duration: 200, ease: 'outQuad' }, at + 90);
    });
    bites.add(current, { opacity: [1, 0], translateY: [0, -8], duration: 220, ease: 'inQuad' }, BeaverFacts.BITES.length * BeaverFacts.STEP + 80);
  };
}

customElements.get('beaver-facts') || customElements.define('beaver-facts', BeaverFacts);
