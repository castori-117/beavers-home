import { createTimeline, stagger, svg, utils } from 'animejs';
import { sendForm } from '../lib/forms';

/* The form written as a sentence. Validity, the check marks and the ready button are CSS
   (required, pattern, :valid, :has); the blanks size themselves with field-sizing where it exists.
   This adds our own words on a wrong blank, a measured fallback for the sizing, and the thank-you. */
export class SentenceForm extends HTMLElement {
  static PAD = 0.45;
  controller?: AbortController;
  measure?: CanvasRenderingContext2D | null;

  get form() {
    return this.querySelector('form');
  }

  get fields() {
    return [...this.querySelectorAll<HTMLInputElement>('input[data-error]')];
  }

  connectedCallback() {
    const form = this.form;
    if (!form) return;
    this.controller = new AbortController();
    const { signal } = this.controller;
    form.addEventListener('submit', this.onSubmit, { signal });
    form.addEventListener('input', this.onInput, { signal });
    /* the name given on "What we do" fills the first blank; it stays in the browser until the form is sent */
    const nameField = form.elements.namedItem('name') as HTMLInputElement | null;
    try {
      const known = localStorage.getItem('tb-name');
      if (nameField && !nameField.value && known) nameField.value = known;
    } catch {
      /* storage can be off */
    }
    if (!CSS.supports('field-sizing', 'content')) {
      this.fields.forEach((field) => this.fit(field));
      document.fonts?.ready.then(() => this.fields.forEach((field) => this.fit(field)));
    }
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  /* width of the text in em, in the sentence's own font */
  em(text: string, weight: number, field: HTMLInputElement) {
    this.measure ??= document.createElement('canvas').getContext('2d');
    if (!this.measure) return text.length * 0.56;
    const family = getComputedStyle(field).fontFamily;
    this.measure.font = `${weight} 100px ${family}`;
    return this.measure.measureText(text).width / 100 - 0.03 * text.length;
  }

  fit(field: HTMLInputElement) {
    const width = Math.max(this.em(field.placeholder, 400, field), field.value ? this.em(field.value, 800, field) : 0) + SentenceForm.PAD;
    field.style.width = `${width.toFixed(2)}em`;
  }

  onInput = (event: Event) => {
    const field = event.target as HTMLInputElement;
    if (!CSS.supports('field-sizing', 'content')) this.fit(field);
    if (field.classList.contains('err') && field.checkValidity()) this.showError(null);
  };

  showError(field: HTMLInputElement | null) {
    const message = this.querySelector<HTMLElement>('.errmsg');
    for (const input of this.fields) {
      input.classList.remove('err');
      input.setAttribute('aria-invalid', 'false');
    }
    if (!message) return;
    message.hidden = !field;
    message.textContent = field?.dataset.error || '';
    if (!field) return;
    /* restart the shake */
    void field.offsetWidth;
    field.classList.add('err');
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  }

  onSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    const form = this.form!;
    const wrong = this.fields.find((field) => !field.checkValidity());
    if (wrong) return this.showError(wrong);
    this.showError(null);
    if (!(await sendForm(form))) return;
    const name = (form.elements.namedItem('name') as HTMLInputElement | null)?.value.trim();
    const who = this.querySelector('[data-who]');
    if (who) who.textContent = name || this.dataset.you || '';
    form.hidden = true;
    const thanks = this.querySelector<HTMLElement>('.thanks-box');
    if (!thanks) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      thanks.hidden = false;
      return;
    }
    this.sign(thanks);
  };

  /* the thank-you signs itself: the teeth are drawn like a signature and fill in, the agents' square appears,
     one bite, then the words arrive one by one and the reply line last (Anime.js) */
  sign(thanks: HTMLElement) {
    const lines = svg.createDrawable(thanks.querySelectorAll('.mk-line'));
    const teeth = thanks.querySelectorAll('.mk-t');
    const square = thanks.querySelectorAll('.mk-ai');
    const words = thanks.querySelectorAll('.tw');
    const note = thanks.querySelectorAll('.form-note');
    utils.set(lines, { draw: '0 0' });
    utils.set(thanks.querySelectorAll('.mk-line'), { opacity: 1 });
    utils.set(teeth, { opacity: 0 });
    utils.set(square, { scale: 0 });
    utils.set(words, { opacity: 0, translateY: 10 });
    utils.set(note, { opacity: 0 });
    thanks.hidden = false;
    createTimeline()
      .add(lines, { draw: ['0 0', '0 1'], duration: 650, ease: 'inOutSine', delay: stagger(140) }, 0)
      .add(teeth, { opacity: [0, 1], duration: 260, ease: 'outQuad', delay: stagger(80) }, 640)
      .add(thanks.querySelectorAll('.mk-line'), { opacity: 0, duration: 260, ease: 'outQuad' }, 820)
      .add(square, { scale: [0, 1], duration: 420, ease: 'outBack(1.3)' }, 700)
      .add(teeth, { scaleY: [{ to: 0.72, duration: 120, ease: 'inQuad' }, { to: 1, duration: 170, ease: 'outQuad' }], delay: stagger(40) }, 1080)
      .add(words, { opacity: [0, 1], translateY: [10, 0], duration: 420, ease: 'outQuad', delay: stagger(45) }, 1180)
      .add(note, { opacity: [0, 1], duration: 400, ease: 'outQuad' }, 1180 + words.length * 45 + 250);
  }
}

customElements.get('sentence-form') || customElements.define('sentence-form', SentenceForm);
