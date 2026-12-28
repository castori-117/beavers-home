/* A heap of real DOM elements moved by matter-js: they fall, pile up, and can be picked up and thrown. */
import Matter from 'matter-js';

const { Engine, Bodies, Body, Composite, Constraint, Sleeping, Vertices } = Matter;

export interface Piece {
  el: HTMLElement;
  body: Matter.Body;
  cx: number;
  cy: number;
}
const STEP = 1000 / 60;
interface Hooks {
  /* pieces with words on them lean back towards readable */
  upright?: boolean;
  onGrab?: (piece: Piece) => void;
  onMove?: (piece: Piece, x: number, y: number) => void;
  /* true when the scene takes the piece over */
  onDrop?: (piece: Piece, x: number, y: number, tapped: boolean) => boolean | void;
}

export class Pile {
  engine = Engine.create({ enableSleeping: true });
  pieces = new Set<Piece>();
  private walls: Matter.Body[] = [];
  private raf = 0;
  private last = 0;
  private owed = 0;
  private visible = false;

  constructor(readonly host: HTMLElement, private hooks: Hooks = {}) {
    this.engine.gravity.y = 1.25;
    new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible) this.wake();
    }).observe(host);
  }

  /* floor at y, walls at the sides of the host */
  bounds(floor: number, right = 0) {
    Composite.remove(this.engine.world, this.walls);
    const w = this.host.clientWidth;
    const wall = { isStatic: true, friction: 0.9 };
    this.walls = [
      Bodies.rectangle(w / 2, floor + 200, w + 2000, 400, wall),
      Bodies.rectangle(-200, 0, 400, 6000, wall),
      Bodies.rectangle(w - right + 200, 0, 400, 6000, wall)
    ];
    Composite.add(this.engine.world, this.walls);
    for (const piece of this.pieces) {
      if (piece.body.position.x > w - right) Body.setPosition(piece.body, { x: w - right - 60, y: Math.min(piece.body.position.y, floor - 80) });
      Sleeping.set(piece.body, false);
    }
    this.wake();
  }

  block(x: number, y: number, w: number, h: number) {
    const body = Bodies.rectangle(x + w / 2, y + h / 2, w, h, { isStatic: true, friction: 0.8 });
    Composite.add(this.engine.world, body);
    return body;
  }
  unblock(body: Matter.Body) {
    Composite.remove(this.engine.world, body);
  }

  /* x, y: where the element's top left corner is now; shape: convex outline in the element's own pixels */
  add(el: HTMLElement, x: number, y: number, shape: { x: number; y: number }[], angle = 0): Piece {
    const hull = Vertices.hull(shape.map((p) => ({ ...p })) as Matter.Vertex[]);
    const centre = Vertices.centre(hull);
    const body = Body.create({
      vertices: hull, position: { x: centre.x, y: centre.y },
      friction: 0.55, frictionAir: 0.012, restitution: 0.22, density: 0.0012, sleepThreshold: 45
    });
    Body.setPosition(body, { x: x + centre.x, y: y + centre.y });
    Body.setAngle(body, angle);
    const piece: Piece = { el, body, cx: centre.x, cy: centre.y };
    el.style.transformOrigin = `${centre.x}px ${centre.y}px`;
    this.pieces.add(piece);
    Composite.add(this.engine.world, body);
    this.draggable(piece);
    this.paint(piece);
    this.wake();
    return piece;
  }
  addBox(el: HTMLElement, x: number, y: number, angle = 0) {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    return this.add(el, x, y, [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }], angle);
  }
  remove(piece: Piece) {
    Composite.remove(this.engine.world, piece.body);
    this.pieces.delete(piece);
  }
  push(piece: Piece, vx: number, vy: number, spin = 0) {
    Sleeping.set(piece.body, false);
    Body.setVelocity(piece.body, { x: vx, y: vy });
    Body.setAngularVelocity(piece.body, spin);
    this.wake();
  }
  /* the tail slap */
  jolt(force = 11) {
    for (const piece of this.pieces) this.push(piece, (Math.random() - 0.5) * 7, -force * (0.55 + Math.random() * 0.6), (Math.random() - 0.5) * 0.22);
  }

  private straighten() {
    for (const { body } of this.pieces) {
      if (!body.isSleeping) Body.setAngularVelocity(body, body.angularVelocity * 0.965 - Math.sin(body.angle) * 0.0032);
    }
  }
  private paint({ el, body, cx, cy }: Piece) {
    el.style.transform = `translate(${(body.position.x - cx).toFixed(1)}px, ${(body.position.y - cy).toFixed(1)}px) rotate(${body.angle.toFixed(4)}rad)`;
  }
  wake() {
    if (this.raf || !this.visible) return;
    this.last = performance.now();
    const step = (now: number) => {
      this.raf = 0;
      /* whole steps only: a sliver of a step makes matter-js fling things around */
      this.owed = Math.min(this.owed + now - this.last, 50);
      this.last = now;
      while (this.owed >= STEP) {
        if (this.hooks.upright) this.straighten();
        Engine.update(this.engine, STEP);
        this.owed -= STEP;
      }
      let awake = false;
      for (const piece of this.pieces) {
        if (piece.body.isSleeping) continue;
        awake = true;
        this.paint(piece);
      }
      if (this.visible && awake) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  private draggable(piece: Piece) {
    const { el } = piece;
    el.style.touchAction = 'none';
    el.onpointerdown = (down) => {
      if (!this.pieces.has(piece) || down.button) return;
      down.preventDefault();
      try { el.setPointerCapture(down.pointerId); } catch { /* the pointer is already gone */ }
      const at = (event: PointerEvent) => {
        const box = this.host.getBoundingClientRect();
        return { x: event.clientX - box.left, y: event.clientY - box.top };
      };
      const start = at(down);
      let moved = 0;
      Sleeping.set(piece.body, false);
      const dx = start.x - piece.body.position.x;
      const dy = start.y - piece.body.position.y;
      const spring = Constraint.create({ pointA: start, bodyB: piece.body, pointB: { x: dx, y: dy }, stiffness: 0.16, damping: 0.12, length: 0 });
      Composite.add(this.engine.world, spring);
      el.classList.add('is-held');
      this.hooks.onGrab?.(piece);
      this.wake();
      el.onpointermove = (event) => {
        const p = at(event);
        moved = Math.max(moved, Math.hypot(p.x - start.x, p.y - start.y));
        spring.pointA = p;
        Sleeping.set(piece.body, false);
        this.wake();
        this.hooks.onMove?.(piece, p.x, p.y);
      };
      const end = (event: PointerEvent) => {
        el.onpointermove = el.onpointerup = el.onpointercancel = null;
        el.classList.remove('is-held');
        Composite.remove(this.engine.world, spring);
        const p = at(event);
        this.hooks.onDrop?.(piece, p.x, p.y, moved < 7 && event.type === 'pointerup');
      };
      el.onpointerup = end;
      el.onpointercancel = end;
    };
  }
}
