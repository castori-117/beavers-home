/* The headline is a wood: tap a letter, the beaver gnaws it down, and what falls is a pencil. */
import gsap from 'gsap';
import tronchi from '../../data/tronchi.json';
import { Castoro, crumbs } from './castoro';
import { Pile, type Piece } from './pile';

type Span = [number, number];
interface Tree {
  d: string; w0: number; k: number; path: Path2D;
  x: number; base: number; w: number; h: number;
  cut: number; band: number; top: Span[]; bottom: Span[];
  crown: HTMLElement; stump: HTMLElement;
  state: 'up' | 'queued' | 'down';
  piece?: Piece; block?: Matter.Body;
}

const WOOD = '#f3c998';
const WOOD_2 = '#e0a96f';
/* once down, the letters are coloured pencils */
const PAINT = ['#ff4f00', '#eef1ec', '#ffd84d', '#0c6c8c'];
let painted = 0;
const probe = document.createElement('canvas').getContext('2d')!;
let ids = 0;

/* the stretches of ink crossed by a horizontal line */
function spans(path: Path2D, w: number, y: number): Span[] {
  const out: Span[] = [];
  let from = -1;
  for (let x = 0; x <= w + 4; x += 4) {
    const ink = x <= w && probe.isPointInPath(path, x, y);
    if (ink && from < 0) from = x;
    if (!ink && from >= 0) {
      if (x - from > 24) out.push([from, x - 2]);
      from = -1;
    }
  }
  return out;
}

export function bosco(root: HTMLElement, calm: boolean) {
  const field = root.querySelector<HTMLElement>('.bosco-campo')!;
  const ground = root.querySelector<HTMLElement>('.terra')!;
  const again = root.querySelector<HTMLButtonElement>('[data-ripianta]')!;
  const holder = root.querySelector<HTMLElement>('.bosco-castoro')!;
  const ledge = root.querySelector<HTMLElement>('.ramo')!;
  const beaver = new Castoro(holder.querySelector('svg')!);
  const at = { x: 0, y: 0 };
  let trees: Tree[] = [];
  let queue: Tree[] = [];
  let busy = false;
  let width = 0;
  let size = 260;
  const pile = new Pile(field, { onDrop: (piece, _x, _y, tapped) => { if (tapped) pile.push(piece, (Math.random() - 0.5) * 8, -12, (Math.random() - 0.5) * 0.3); } });

  const place = () => gsap.set(holder, { x: at.x, y: at.y });

  function draw(tree: Tree, t: number) {
    const { w0, d, cut, band, top, bottom } = tree;
    const id = `tr${++ids}`;
    const yT = cut - band * t;
    const yB = cut + band * t;
    const cone = (span: Span, y: number, up: boolean) => {
      const [a, b] = span;
      const mid = (a + b) / 2;
      const waist = ((b - a) / 2) * (1 - t);
      const n = 4;
      const step = (b - a) / n;
      const dip = band * 0.2 * t * (up ? 1 : -1);
      let edge = `M${a} ${y}`;
      for (let i = 0; i < n; i++) edge += `q${step / 2} ${dip * 2} ${step} 0`;
      const lead = 0.3;
      const tip = `M${mid - waist - (mid - waist - a) * lead} ${cut + (y - cut) * lead}L${mid - waist} ${cut}H${mid + waist}L${mid + waist + (b - mid - waist) * lead} ${cut + (y - cut) * lead}Z`;
      return `<path fill="${WOOD}" d="M${a} ${y}L${mid - waist} ${cut}H${mid + waist}L${b} ${y}Z"/>`
        + `<path fill="${WOOD_2}" d="M${mid + (b - mid) * 0.35} ${y}L${mid + waist * 0.6} ${cut}H${mid + waist}L${b} ${y}Z"/>`
        + (up && t > 0.9 ? `<path fill="currentColor" d="${tip}"/>` : '')
        + `<path fill="currentColor" d="${edge}L${b} ${y + (up ? -2 : 2)}H${a}Z"/>`;
    };
    const svg = (clip: string, extra: string) => `<svg viewBox="0 0 ${w0} 1000" preserveAspectRatio="none"><clipPath id="${id}${clip[0]}"><rect x="-50" width="${w0 + 100}" ${clip.slice(1)}/></clipPath>${extra}<path fill="currentColor" d="${d}" clip-path="url(#${id}${clip[0]})"/></svg>`;
    if (!t) {
      tree.crown.innerHTML = `<svg viewBox="0 0 ${w0} 1000" preserveAspectRatio="none"><path fill="currentColor" d="${d}"/></svg>`;
      tree.stump.innerHTML = '';
      return;
    }
    tree.crown.innerHTML = svg(`ay="-50" height="${yT + 50}"`, top.map((s) => cone(s, yT, true)).join(''));
    tree.stump.innerHTML = svg(`by="${yB}" height="${1100 - yB}"`, bottom.map((s) => cone(s, yB, false)).join(''));
  }

  function stand(tree: Tree) {
    tree.state = 'up';
    tree.piece = undefined;
    for (const el of [tree.crown, tree.stump]) {
      el.style.cssText = `width:${tree.w}px;height:${tree.h}px;transform-origin:50% 100%;transform:translate(${tree.x}px,${tree.base - tree.h}px)`;
    }
    draw(tree, 0);
  }

  function layout() {
    width = field.clientWidth;
    /* two rows on phones and on tablets held upright */
    const narrow = width < 720 || (width < 1000 && field.clientHeight > width);
    const floor = field.clientHeight - ground.offsetHeight;
    const side = narrow ? 16 : Math.max(24, width * 0.028);
    size = narrow ? Math.max(172, width * 0.3) : Math.min(330, width * 0.2);
    holder.style.width = `${size}px`;
    const beaverH = size * 0.407;
    for (const tree of trees) { tree.crown.remove(); tree.stump.remove(); if (tree.piece) pile.remove(tree.piece); if (tree.block) pile.unblock(tree.block); }
    trees = []; queue = []; busy = false;
    gsap.killTweensOf(at);

    const words: (typeof tronchi[number])[][] = [[]];
    for (const glyph of tronchi) glyph ? words.at(-1)!.push(glyph) : words.push([]);
    const rows = narrow ? [[words[0], words[1]], [words[2]]] : [words];
    const headroom = floor - (narrow ? 84 : 96);
    const lower = narrow ? headroom * 0.53 : headroom;
    const bases = narrow ? [floor - lower - 10, floor] : [floor];
    ledge.hidden = !narrow;
    if (narrow) ledge.style.transform = `translateY(${bases[0]}px)`;

    rows.forEach((row, r) => {
      const gap = narrow ? 5 : width * 0.0075;
      const space = narrow ? 26 : width * 0.032;
      const letters = row.flat().filter((g) => g !== null);
      const free = width - side * 2 - gap * (letters.length - row.length) - space * (row.length - 1);
      const unit = free / letters.reduce((sum, g) => sum + (g!.w / 1000) * g!.k, 0);
      const tall = Math.min((narrow && r === 0 ? headroom - lower - 14 : lower * (narrow ? 0.94 : 0.93)), unit * 2.15);
      let x = side;
      for (const word of row) {
        for (const g of word) {
          if (!g) continue;
          const w = (g.w / 1000) * g.k * unit;
          const h = g.k * tall;
          const path = new Path2D(g.d);
          const cut = 1000 - ((beaverH * 0.5) / h) * 1000;
          const band = ((beaverH * 0.36) / h) * 1000;
          let top = spans(path, g.w, cut - band);
          let bottom = spans(path, g.w, cut + band);
          if (top.length !== bottom.length) {
            top = [[top[0][0], top.at(-1)![1]]];
            bottom = [[bottom[0][0], bottom.at(-1)![1]]];
          }
          const crown = document.createElement('div');
          const stump = document.createElement('div');
          crown.className = 'tronco';
          stump.className = 'tronco tronco--ceppo';
          const tree: Tree = { d: g.d, w0: g.w, k: g.k, path, x, base: bases[r], w, h, cut, band, top, bottom, crown, stump, state: 'up' };
          for (const el of [crown, stump]) el.addEventListener('click', () => order(tree));
          field.append(stump, crown);
          stand(tree);
          trees.push(tree);
          x += w + gap;
        }
        x += space - gap;
      }
    });
    field.append(holder);
    pile.bounds(floor);
    at.x = narrow ? width - size - 10 : width * 0.44;
    at.y = floor - beaverH;
    place();
    again.disabled = true;
  }

  function order(tree: Tree) {
    if (tree.state !== 'up') return;
    tree.state = 'queued';
    queue.push(tree);
    if (!busy) next();
  }

  async function next() {
    const tree = queue.shift();
    if (!tree) {
      busy = false;
      return;
    }
    busy = true;
    const beaverH = size * 0.407;
    const mouth = size * 0.055;
    const inkL = tree.x + (tree.bottom[0][0] / tree.w0) * tree.w;
    const inkR = tree.x + (tree.bottom.at(-1)![1] / tree.w0) * tree.w;
    /* gnaw from the side he is already on, unless there is no room */
    const middle = at.x + size / 2;
    let side = middle > tree.x + tree.w / 2 ? 1 : -1;
    if (side === 1 && inkR + size > width + size * 0.45) side = -1;
    if (side === -1 && inkL - size < -size * 0.45) side = 1;
    const goal = side === 1 ? inkR - mouth - 4 : inkL - size + mouth + 4;
    const level = tree.base - beaverH;
    const seconds = calm ? 0 : Math.min(1.5, Math.abs(goal - at.x) / (size * 3.2));
    beaver.face(goal > at.x ? 1 : -1);
    beaver.walk(true);
    if (Math.abs(level - at.y) > 4 && !calm) gsap.timeline().to(at, { y: Math.min(level, at.y) - 60, duration: seconds * 0.5 + 0.1, ease: 'power2.out' }).to(at, { y: level, duration: seconds * 0.5 + 0.1, ease: 'power2.in' });
    await gsap.to(at, { x: goal, ...(calm ? { y: level } : {}), duration: seconds + (Math.abs(level - at.y) > 4 ? 0.2 : 0), ease: 'none', onUpdate: place });
    at.y = level; place();
    beaver.walk(false);
    beaver.face(side === 1 ? -1 : 1);
    if (tree.state !== 'queued') return next();
    const bites = 6;
    let n = 0;
    const mx = side === 1 ? inkR : inkL;
    const my = tree.base - beaverH * 0.5;
    await beaver.chew(bites, () => {
      n++;
      draw(tree, n / bites);
      crumbs(field, mx, my, [WOOD, WOOD_2, '#16201c'], 5, side);
      gsap.fromTo(tree.crown, { rotation: side * 0.7 }, { rotation: 0, duration: 0.1 });
    });
    fell(tree, -side);
    if (!queue.length && !calm) await gsap.to({}, { duration: 0.25 });
    next();
  }

  function fell(tree: Tree, dir: number) {
    const sx = tree.w / tree.w0;
    const sy = tree.h / 1000;
    const { top, cut, band } = tree;
    const shape = [{ x: 0, y: 0 }, { x: tree.w, y: 0 }, { x: tree.w, y: (cut - band) * sy }, { x: 0, y: (cut - band) * sy }, ...top.map(([a, b]) => ({ x: ((a + b) / 2) * sx, y: cut * sy }))];
    tree.state = 'down';
    const low = (cut + band) * sy;
    tree.block = pile.block(tree.x + (tree.bottom[0][0] * sx), tree.base - tree.h + low, (tree.bottom.at(-1)![1] - tree.bottom[0][0]) * sx, tree.h - low);
    tree.crown.classList.add('tronco--giu');
    tree.crown.style.color = PAINT[painted++ % PAINT.length];
    tree.piece = pile.add(tree.crown, tree.x, tree.base - tree.h, shape);
    pile.push(tree.piece, dir * 2.2, -3.5, dir * 0.035);
    again.disabled = false;
  }

  /* back up, pencil line first */
  function replant() {
    queue = [];
    const down = trees.filter((t) => t.state === 'down');
    down.forEach((tree, i) => {
      if (tree.piece) {
        const { body, cx, cy } = tree.piece;
        pile.remove(tree.piece);
        gsap.set(tree.crown, { x: body.position.x - cx, y: body.position.y - cy, rotation: ((body.angle * 180) / Math.PI) % 360 });
      }
      if (tree.block) pile.unblock(tree.block);
      tree.block = undefined;
      tree.crown.classList.remove('tronco--giu');
      tree.crown.style.color = '';
      gsap.to(tree.crown, { x: tree.x, y: tree.base - tree.h, rotation: 0, duration: calm ? 0 : 0.7, delay: calm ? 0 : i * 0.05, ease: 'power3.inOut', onComplete: () => { gsap.set(tree.crown, { clearProps: 'all' }); stand(tree); } });
    });
    again.disabled = true;
  }

  function sketch() {
    const tl = gsap.timeline();
    trees.forEach((tree, i) => {
      const outline = document.createElement('div');
      outline.className = 'tronco tronco--segno';
      outline.style.cssText = tree.crown.style.cssText;
      const length = (tree.w + tree.h) * 5;
      outline.innerHTML = `<svg viewBox="0 0 ${tree.w0} 1000" preserveAspectRatio="none"><path d="${tree.d}" vector-effect="non-scaling-stroke" stroke-dasharray="${length}" stroke-dashoffset="${length}"/></svg>`;
      field.append(outline);
      const ink = [tree.crown, tree.stump];
      gsap.set(ink, { clipPath: 'inset(100% -20% 0% -20%)' });
      tl.to(outline.querySelector('path'), { strokeDashoffset: 0, duration: 1.5, ease: 'power1.inOut' }, i * 0.05)
        .to(ink, { clipPath: 'inset(-20% -20% 0% -20%)', duration: 0.5, ease: 'power3.out', clearProps: 'clipPath' }, 0.95 + i * 0.05)
        .add(() => outline.remove(), 1.6 + i * 0.05);
    });
    field.append(holder);
    const home = at.x;
    at.x = width + 40;
    place();
    /* he shows how it works on one letter */
    tl.add(() => {
      if (at.x < width || busy) return;
      const first = trees[trees.length - 2];
      if (trees.every((t) => t.state === 'up')) order(first); else at.x = home;
    }, 1.9);
  }

  again.addEventListener('click', replant);
  root.querySelector('[data-abbatti]')?.addEventListener('click', () => {
    const up = trees.filter((t) => t.state === 'up');
    if (up.length) order(up[Math.floor(Math.random() * up.length)]);
  });
  holder.addEventListener('click', () => { if (!busy) beaver.slap(() => { pile.jolt(); shake(root); }); });

  layout();
  if (!calm) sketch();
  let seen = field.clientWidth;
  let tallness = field.clientHeight;
  new ResizeObserver(() => {
    /* phones change height while the address bar hides: only a real change replants the wood */
    if (field.clientWidth === seen && Math.abs(field.clientHeight - tallness) < 140) return;
    seen = field.clientWidth;
    tallness = field.clientHeight;
    layout();
  }).observe(field);
}

export function shake(el: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.fromTo(el, { y: 7 }, { y: 0, duration: 0.45, ease: 'elastic.out(1.6, 0.25)', clearProps: 'transform' });
}
