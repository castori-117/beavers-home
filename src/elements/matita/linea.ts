/* One pencil line, drawn by the beaver as the page scrolls: a sketch, a loop that runs by itself, the finished thing. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Castoro } from './castoro';
import { GROUND, STOPS, WORLD } from '../../lib/matita';

type P = { x: number; y: number };
const STEP = 5;

const box = (x: number, y: number, w: number, h: number) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];

/* one page drawn without lifting the pencil */
function page(x: number): number[][] {
  const g = GROUND;
  return [
    [x, g], [x, 110], [x + 660, 110], [x + 660, 172], [x, 172], [x, 214], [x + 34, 214],
    ...box(x + 34, 214, 300, 214), [x + 34, 428], [x + 130, 300], [x + 196, 372], [x + 250, 322], [x + 334, 428],
    [x + 372, 428], [x + 372, 226], [x + 610, 226], [x + 610, 262], [x + 372, 262], [x + 372, 304], [x + 560, 304], [x + 560, 326], [x + 372, 326],
    [x + 372, 374], [x + 540, 374], [x + 540, 428], [x + 372, 428], [x + 372, 470],
    [x + 34, 470], [x + 34, 530], [x + 210, 530], [x + 210, 470], [x + 236, 470], [x + 236, 530], [x + 412, 530], [x + 412, 470], [x + 438, 470], [x + 438, 530], [x + 616, 530], [x + 616, 470],
    [x + 660, 470], [x + 660, g]
  ];
}

function rounded(raw: number[][], r: number) {
  const points = raw.filter((p, i) => !i || p[0] !== raw[i - 1][0] || p[1] !== raw[i - 1][1]);
  let d = `M${points[0]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const k = Math.min(r, la / 2, lc / 2);
    d += `L${b[0] + ((a[0] - b[0]) / la) * k} ${b[1] + ((a[1] - b[1]) / la) * k}Q${b[0]} ${b[1]} ${b[0] + ((c[0] - b[0]) / lc) * k} ${b[1] + ((c[1] - b[1]) / lc) * k}`;
  }
  return `${d}L${points.at(-1)}`;
}

function loops(x: number) {
  const g = GROUND;
  const loop = (cx: number, r: number, bottom: number) => {
    const k = r * 0.5523;
    const cy = bottom - r;
    return `C${cx + k} ${bottom} ${cx + r} ${cy + k} ${cx + r} ${cy}S${cx + k} ${cy - r} ${cx} ${cy - r}S${cx - r} ${cy - k} ${cx - r} ${cy}S${cx - k} ${bottom} ${cx} ${bottom}`;
  };
  return `L${x} ${g}C${x + 90} ${g} ${x + 60} 500 ${x + 210} 500${loop(x + 210, 165, 500)}C${x + 330} 500 ${x + 340} 430 ${x + 430} 430${loop(x + 430, 105, 430)}C${x + 520} 430 ${x + 540} 520 ${x + 620} 520${loop(x + 620, 130, 520)}C${x + 700} 520 ${x + 700} ${g} ${x + 760} ${g}`;
}

export function linea(root: HTMLElement, calm: boolean) {
  const view = root.querySelector<HTMLElement>('.linea-vista')!;
  const world = root.querySelector<SVGSVGElement>('.linea-mondo')!;
  const holder = world.querySelector<SVGGElement>('.linea-castoro')!;
  const texts = [...root.querySelectorAll<HTMLElement>('.verbo')];
  const strokes = [...world.querySelectorAll<SVGPathElement>('.riga')];
  const carts = [...world.querySelectorAll<SVGGElement>('.pacco')];
  const pops = [...world.querySelectorAll<SVGGElement>('.monta')];
  const beaver = new Castoro(holder.querySelector('svg')!);

  /* the ideal line, then the same line as a hand would draw it: three times, slightly different */
  const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const first = rounded([[-60, GROUND], [120, GROUND], ...page(STOPS[0].x), [STOPS[0].x + 800, GROUND]], 16);
  const last = rounded([[STOPS[1].x + 860, GROUND], ...page(STOPS[2].x), [STOPS[2].x + 800, GROUND], [WORLD - 160, GROUND]], 16);
  ruler.setAttribute('d', first + loops(STOPS[1].x) + last.replace('M', 'L'));
  const total = ruler.getTotalLength();
  const count = Math.ceil(total / STEP);
  const line: P[] = [];
  for (let i = 0; i <= count; i++) {
    const { x, y } = ruler.getPointAtLength((i / count) * total);
    const s = i * STEP;
    line.push({ x: x + Math.sin(s / 71) * 1.6 + Math.sin(s / 23 + 1) * 0.7, y: y + Math.sin(s / 59 + 2) * 1.8 + Math.sin(s / 19) * 0.6 });
  }
  strokes.forEach((path, v) => {
    path.setAttribute('d', 'M' + line.map((p, i) => `${(p.x + Math.sin(i / 5 + v * 9) * 0.55 + Math.sin(i / 2.3 + v * 4) * 0.35).toFixed(1)} ${(p.y + Math.cos(i / 6 + v * 7) * 0.6 + Math.sin(i / 2.7 + v * 5) * 0.35).toFixed(1)}`).join('L'));
    path.setAttribute('pathLength', '1');
  });
  const firstAt = (x: number) => line.findIndex((p) => p.x >= x) / count;
  const lastAt = (x: number) => (line.length - 1 - [...line].reverse().findIndex((p) => p.x <= x)) / count;
  const zone = STOPS.map((s) => [firstAt(s.x), lastAt(s.x + s.w)]);

  let progress = 0;
  let boil = 0;
  let scale = 1;
  let lean = 0;
  /* mirrored around the pencil tip, so the tip never leaves the line */
  let side = 1;
  let turned = 1;
  const paint = () => {
    strokes.forEach((path, v) => {
      path.style.display = v === boil ? '' : 'none';
      if (v === boil) path.style.strokeDashoffset = String(1 - progress);
    });
  };

  const focusOf = (x: number) => {
    const middles = STOPS.map((s) => s.x + s.w / 2);
    for (let i = 0; i < STOPS.length; i++) {
      const { x: a, w } = STOPS[i];
      if (x < a) {
        const from = i ? STOPS[i - 1].x + STOPS[i - 1].w : -60;
        const start = i ? middles[i - 1] : middles[0] - 160;
        return start + (middles[i] - start) * Math.max(0, Math.min(1, (x - from) / (a - from)));
      }
      if (x <= a + w) return middles[i];
    }
    return middles[2];
  };
  const camera = { x: 0 };
  const steer = gsap.quickTo(camera, 'x', { duration: calm ? 0 : 0.7, ease: 'power2.out', onUpdate: () => shift() });
  const shift = () => {
    const centre = view.clientWidth < 900 ? 0.5 : 0.66;
    world.style.transform = `translate3d(${(view.clientWidth * centre - camera.x * scale).toFixed(1)}px,0,0)`;
  };

  let shown = -1;
  function to(p: number) {
    const before = progress;
    progress = p;
    const i = Math.min(count, Math.round(p * count));
    const here = line[i];
    const ahead = line[Math.min(count, i + 6)];
    const back = line[Math.max(0, i - 6)];
    const dx = ahead.x - back.x;
    const dy = ahead.y - back.y;
    if (Math.abs(dx) > 12) side = dx > 0 ? 1 : -1;
    turned += (side - turned) * 0.45;
    lean += ((Math.abs(dx) < 12 ? Math.sign(dy) * -14 * side : 0) - lean) * 0.25;
    holder.setAttribute('transform', `translate(${here.x.toFixed(1)} ${here.y.toFixed(1)}) rotate(${lean.toFixed(1)}) scale(${turned.toFixed(2)} 1)`);
    if (before !== p) beaver.stride(p * total);
    const stop = here.x < STOPS[0].x + STOPS[0].w + 160 ? 0 : here.x < STOPS[1].x + STOPS[1].w + 160 ? 1 : 2;
    if (stop !== shown) {
      shown = stop;
      texts.forEach((t, n) => t.classList.toggle('qui', n === stop));
    }
    pops.forEach((el) => {
      const [a, b] = zone[2];
      el.classList.toggle('su', p >= a + (b - a) * Number(el.dataset.a));
    });
    root.classList.toggle('gira', p > zone[1][0]);
    steer(focusOf(here.x));
    paint();
  }

  /* the parcels keep going round on their own, only on the stretch already drawn */
  const ride = { t: 0 };
  const turn = () => {
    const [a, b] = zone[1];
    const end = Math.min(progress, b);
    carts.forEach((cart, n) => {
      const f = a + (b - a) * ((ride.t + n / carts.length) % 1);
      const on = f < end;
      cart.style.display = on ? 'inline' : 'none';
      if (!on) return;
      const i = Math.round(f * count);
      const p = line[i];
      const q = line[Math.min(count, i + 3)];
      cart.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${((Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI).toFixed(1)})`);
    });
  };

  const fit = () => {
    const h = view.clientHeight;
    const w = view.clientWidth;
    scale = w < 900 ? Math.min((h * 0.6) / 620, w / 770) : Math.min((h * 0.86) / 640, (w * 0.62) / 760);
    world.style.width = `${WORLD * scale}px`;
    world.style.height = `${660 * scale}px`;
    shift();
  };
  fit();
  new ResizeObserver(fit).observe(view);

  if (calm) {
    root.classList.add('ferma');
    progress = 1;
    to(1);
    ride.t = 0.05;
    turn();
    world.style.transform = 'none';
    return;
  }
  let active = false;
  new IntersectionObserver(([e]) => { active = e.isIntersecting; }).observe(view);
  let tick = 0;
  gsap.ticker.add((_t, delta) => {
    if (!active) return;
    ride.t = (ride.t + delta / 15000) % 1;
    turn();
    tick += delta;
    if (tick > 170) { tick = 0; boil = (boil + 1) % 3; paint(); }
  });
  const state = { p: 0.012 };
  to(state.p);
  gsap.to(state, { p: 1, ease: 'none', onUpdate: () => to(state.p), scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
  ScrollTrigger.refresh();
}
