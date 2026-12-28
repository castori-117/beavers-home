/* The sprue: snap off the parts you need, and the mail to us writes itself. */
import gsap from 'gsap';
import { crumbs } from './castoro';
import { Pile } from './pile';

export function kit(root: HTMLElement, calm: boolean) {
  const field = root.querySelector<HTMLElement>('.kit-campo')!;
  const count = root.querySelector<HTMLElement>('[data-scelti]')!;
  const mail = root.querySelector<HTMLAnchorElement>('[data-mail]')!;
  const parts = [...root.querySelectorAll<HTMLButtonElement>('.pezzo')];
  const picked = new Map<HTMLButtonElement, ReturnType<Pile['add']>>();
  const pile = new Pile(field, { onDrop: (piece, _x, _y, tapped) => { if (tapped) pile.push(piece, (Math.random() - 0.5) * 9, -11, (Math.random() - 0.5) * 0.3); } });
  const base = mail.getAttribute('href')!.split('?')[0];

  function tell() {
    const names = parts.filter((p) => picked.has(p)).map((p) => p.dataset.nome!);
    count.textContent = names.length ? names.join(', ') + '.' : count.dataset.vuoto!;
    mail.href = names.length ? `${base}?subject=${encodeURIComponent(mail.dataset.oggetto!)}&body=${encodeURIComponent(`${mail.dataset.corpo}\n\n- ${names.join('\n- ')}\n\n`)}` : base;
  }

  parts.forEach((part) => part.addEventListener('click', () => {
    const already = picked.get(part);
    if (already) {
      pile.remove(already);
      already.el.remove();
      picked.delete(part);
      part.setAttribute('aria-pressed', 'false');
      tell();
      return;
    }
    const art = part.querySelector<SVGSVGElement>('.pezzo-arte')!;
    const from = art.getBoundingClientRect();
    const host = field.getBoundingClientRect();
    const piece = document.createElement('div');
    piece.className = 'staccato';
    piece.setAttribute('aria-hidden', 'true');
    piece.style.width = `${from.width}px`;
    piece.style.height = `${from.height}px`;
    piece.append(art.cloneNode(true));
    field.append(piece);
    const w = from.width;
    const h = from.height;
    const x = from.left - host.left;
    const y = from.top - host.top;
    const body = pile.add(piece, x, y, [{ x: w * 0.2, y: h * 0.04 }, { x: w * 0.8, y: h * 0.04 }, { x: w * 0.97, y: h * 0.3 }, { x: w * 0.97, y: h * 0.75 }, { x: w * 0.78, y: h * 0.96 }, { x: w * 0.22, y: h * 0.96 }, { x: w * 0.03, y: h * 0.75 }, { x: w * 0.03, y: h * 0.3 }]);
    /* the parts pass in front of the frame, so they only meet the floor and each other */
    pile.push(body, (Math.random() - 0.5) * 5, -6, (Math.random() - 0.5) * 0.12);
    if (!calm) {
      crumbs(field, x + w * 0.5, y + 4, ['#79e3ff', '#b6f0ff'], 6);
      gsap.fromTo(part.querySelector('.telaio'), { x: -4 }, { x: 0, duration: 0.5, ease: 'elastic.out(2, 0.2)' });
    }
    picked.set(part, body);
    part.setAttribute('aria-pressed', 'true');
    tell();
  }));

  const frame = () => pile.bounds(field.clientHeight);
  frame();
  new ResizeObserver(frame).observe(field);
  tell();
}
