/**
 * A small procedural pencil renderer.
 *
 * Graphite is drawn as alpha on an offscreen layer (always the same colour), then
 * composited through a paper-grain mask so it catches on the paper's tooth like a
 * real pencil. Every operation is deterministic (seeded) and incremental, so a step
 * can be animated item by item or rendered instantly.
 */

export type Pt = [number, number];

export interface Gradient {
  type: 'linear' | 'radial';
  /** Linear: start point. Radial: centre. */
  from: Pt;
  /** Linear only: end point. */
  to?: Pt;
  /** Radial only: distances where v0 and v1 apply. */
  r0?: number;
  r1?: number;
  v0: number;
  v1: number;
}

export type SketchOp =
  | { tool: 'line'; paths: string[]; pressure: number; width?: number }
  | { tool: 'tone'; region: string; exclude?: string; angle: number; value?: number; gradient?: Gradient; spacing?: number }
  | { tool: 'blend'; region: string; radius: number }
  | { tool: 'erase'; paths: string[]; width: number; strength: number };

export type Tool = 'pencil' | 'blend' | 'eraser';

export const UNITS = 400; // lesson viewBox size
const GRAPHITE = 'rgb(34,34,40)';
export const PAPER = '#fbf9f3';

/* ---------------- helpers ---------------- */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

class Rand {
  private next: () => number;
  constructor(seed: string) {
    this.next = mulberry32(hash(seed));
  }
  f() {
    return this.next();
  }
  range(a: number, b: number) {
    return a + (b - a) * this.next();
  }
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function makeCanvas(w: number, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

let measureSvg: SVGSVGElement | null = null;
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Samples an SVG path (split into subpaths) every `step` units. */
export function samplePath(d: string, step = 1.5): Pt[][] {
  if (!measureSvg) {
    measureSvg = document.createElementNS(SVG_NS, 'svg');
    measureSvg.setAttribute('width', '0');
    measureSvg.setAttribute('height', '0');
    measureSvg.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
    document.body.appendChild(measureSvg);
  }
  const out: Pt[][] = [];
  for (const sub of d.split(/(?=M)/).map((s) => s.trim()).filter(Boolean)) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', sub);
    measureSvg.appendChild(p);
    const len = p.getTotalLength();
    const n = Math.max(2, Math.ceil(len / step));
    const pts: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const q = p.getPointAtLength((i / n) * len);
      pts.push([q.x, q.y]);
    }
    measureSvg.removeChild(p);
    out.push(pts);
  }
  return out;
}

function bbox(paths: Pt[][]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const pts of paths)
    for (const [x, y] of pts) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  return { x0, y0, x1, y1 };
}

const hitCtx = (() => {
  let ctx: CanvasRenderingContext2D | null = null;
  return () => (ctx ??= makeCanvas(1).getContext('2d')!);
})();

function valueAt(op: { value?: number; gradient?: Gradient }, x: number, y: number) {
  const g = op.gradient;
  if (!g) return op.value ?? 0.3;
  let t: number;
  if (g.type === 'linear') {
    const [ax, ay] = g.from;
    const [bx, by] = g.to ?? g.from;
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    t = clamp01(((x - ax) * dx + (y - ay) * dy) / len2);
  } else {
    const d = Math.hypot(x - g.from[0], y - g.from[1]);
    const r0 = g.r0 ?? 0, r1 = g.r1 ?? 100;
    t = clamp01((d - r0) / (r1 - r0 || 1));
  }
  return g.v0 + (g.v1 - g.v0) * t;
}

let filterSupport: boolean | null = null;
function supportsFilter() {
  if (filterSupport === null) {
    const ctx = makeCanvas(1).getContext('2d')!;
    filterSupport = 'filter' in ctx && ((ctx.filter = 'blur(2px)'), ctx.filter === 'blur(2px)');
  }
  return filterSupport;
}

/* ---------------- textures (cached per size) ---------------- */

const grainCache = new Map<number, HTMLCanvasElement>();

/** Alpha mask for paper tooth: graphite only fully deposits on the "peaks". */
function grainFor(size: number) {
  const cached = grainCache.get(size);
  if (cached) return cached;
  const r = new Rand('paper-grain');
  const small = makeCanvas(Math.ceil(size / 3));
  const sctx = small.getContext('2d')!;
  const sImg = sctx.createImageData(small.width, small.height);
  for (let i = 0; i < sImg.data.length; i += 4) sImg.data[i + 3] = Math.floor(r.f() * 255);
  sctx.putImageData(sImg, 0, 0);

  const c = makeCanvas(size);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const mid = d[i + 3] / 255;
    const a = clamp01(0.28 + 0.72 * (0.5 * mid + 0.5 * r.f()));
    d[i] = d[i + 1] = d[i + 2] = 0;
    d[i + 3] = Math.round(a * 255);
  }
  ctx.putImageData(img, 0, 0);
  grainCache.set(size, c);
  return c;
}

/* ---------------- runners ---------------- */

export interface Runner {
  tool: Tool;
  /** Base duration in ms at normal speed. */
  duration: number;
  /** Draw everything up to `progress` (0–1). Safe to call repeatedly with increasing values. */
  draw(progress: number): void;
  /** Where the tool is now, in lesson units. */
  cursor: Pt | null;
}

export class PencilEngine {
  readonly size: number;
  readonly scale: number;
  readonly graphite: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private tmp: HTMLCanvasElement;

  constructor(size = 1200) {
    this.size = size;
    this.scale = size / UNITS;
    this.graphite = makeCanvas(size);
    this.g = this.graphite.getContext('2d')!;
    this.tmp = makeCanvas(size);
  }

  reset() {
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.globalCompositeOperation = 'source-over';
    this.g.globalAlpha = 1;
    this.g.clearRect(0, 0, this.size, this.size);
  }

  /** Builds runners for one step's ops. Runners must be drawn in order. */
  compile(ops: SketchOp[], seed: string): Runner[] {
    return ops.map((op, i) => {
      const r = new Rand(`${seed}:${i}`);
      switch (op.tool) {
        case 'line':
          return this.line(op, r);
        case 'tone':
          return this.tone(op, r);
        case 'erase':
          return this.erase(op);
        case 'blend':
          return this.blend(op, r);
      }
    });
  }

  renderInstant(ops: SketchOp[], seed: string) {
    for (const run of this.compile(ops, seed)) run.draw(1);
  }

  /** Paints paper + grain-masked graphite into a visible canvas. */
  composite(target: HTMLCanvasElement) {
    const d = target.getContext('2d')!;
    const { width: w, height: h } = target;
    const grain = grainFor(this.size);
    d.globalCompositeOperation = 'source-over';
    d.globalAlpha = 1;
    d.fillStyle = PAPER;
    d.fillRect(0, 0, w, h);
    // faint paper tooth
    d.globalAlpha = 0.05;
    d.drawImage(grain, 0, 0, w, h);
    d.globalAlpha = 1;

    const t = this.tmp.getContext('2d')!;
    t.globalCompositeOperation = 'source-over';
    t.clearRect(0, 0, this.size, this.size);
    t.drawImage(this.graphite, 0, 0);
    t.globalCompositeOperation = 'destination-in';
    t.drawImage(grain, 0, 0);
    t.globalCompositeOperation = 'source-over';
    d.imageSmoothingQuality = 'high';
    d.drawImage(this.tmp, 0, 0, w, h);
  }

  /* --- line: a pencil line with slight wobble and a faint second pass --- */
  private line(op: Extract<SketchOp, { tool: 'line' }>, r: Rand): Runner {
    const width = op.width ?? 1.2 + op.pressure * 1.3;
    type Seg = { a: Pt; b: Pt; w: number; alpha: number; a2: Pt; b2: Pt };
    const segs: Seg[] = [];
    let length = 0;
    for (const pts of op.paths.flatMap((p) => samplePath(p, 1.4))) {
      let wx = 0, wy = 0, wx2 = r.range(-0.8, 0.8), wy2 = r.range(-0.8, 0.8);
      let prev: Pt | null = null, prev2: Pt | null = null;
      for (const [x, y] of pts) {
        wx = Math.max(-0.5, Math.min(0.5, wx + r.range(-0.15, 0.15)));
        wy = Math.max(-0.5, Math.min(0.5, wy + r.range(-0.15, 0.15)));
        wx2 = Math.max(-1.1, Math.min(1.1, wx2 + r.range(-0.2, 0.2)));
        wy2 = Math.max(-1.1, Math.min(1.1, wy2 + r.range(-0.2, 0.2)));
        const p: Pt = [x + wx, y + wy];
        const p2: Pt = [x + wx2, y + wy2];
        if (prev && prev2) {
          length += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
          segs.push({
            a: prev, b: p, a2: prev2, b2: p2,
            w: width * r.range(0.85, 1.12),
            alpha: clamp01(op.pressure * 0.95 * r.range(0.78, 1.05)),
          });
        }
        prev = p;
        prev2 = p2;
      }
    }
    let drawn = 0;
    const g = this.g, S = this.scale;
    const run: Runner = {
      tool: 'pencil',
      duration: Math.max(500, (length / 230) * 1000),
      cursor: null,
      draw(progress) {
        const upto = Math.floor(clamp01(progress) * segs.length);
        if (upto <= drawn) return;
        g.save();
        g.setTransform(S, 0, 0, S, 0, 0);
        g.strokeStyle = GRAPHITE;
        g.lineCap = 'butt';
        for (let i = drawn; i < upto; i++) {
          const s = segs[i];
          g.globalAlpha = s.alpha;
          g.lineWidth = s.w;
          g.beginPath(); g.moveTo(s.a[0], s.a[1]); g.lineTo(s.b[0], s.b[1]); g.stroke();
          g.globalAlpha = s.alpha * 0.3;
          g.lineWidth = s.w * 0.7;
          g.beginPath(); g.moveTo(s.a2[0], s.a2[1]); g.lineTo(s.b2[0], s.b2[1]); g.stroke();
        }
        g.restore();
        drawn = upto;
        run.cursor = segs[upto - 1].b;
      },
    };
    return run;
  }

  /* --- tone: short, overlapping side-of-the-pencil strokes, clipped to a region --- */
  private tone(op: Extract<SketchOp, { tool: 'tone' }>, r: Rand): Runner {
    const region = new Path2D(op.region);
    const clip = new Path2D();
    clip.addPath(region);
    if (op.exclude) clip.addPath(new Path2D(op.exclude));
    const hit = hitCtx();
    const inside = (x: number, y: number) => hit.isPointInPath(clip, x, y, 'evenodd');

    const box = bbox(samplePath(op.region, 4));
    const maxV = op.gradient ? Math.max(op.gradient.v0, op.gradient.v1) : (op.value ?? 0.3);
    const passes = maxV > 0.65 ? 3 : maxV > 0.35 ? 2 : 1;
    const spacing = op.spacing ?? 2.4;

    type Stroke = { a: Pt; c: Pt; b: Pt; w: number; alpha: number };
    const strokes: Stroke[] = [];
    const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
    const radius = Math.hypot(box.x1 - box.x0, box.y1 - box.y0) / 2 + 4;

    for (let pass = 0; pass < passes; pass++) {
      const ang = ((op.angle + pass * 32) * Math.PI) / 180;
      const ux = Math.cos(ang), uy = Math.sin(ang); // along stroke
      const vx = -uy, vy = ux; // across rows
      const toWorld = (u: number, v: number): Pt => [cx + u * ux + v * vx, cy + u * uy + v * vy];
      let row = 0;
      for (let v = -radius; v <= radius; v += spacing * r.range(0.85, 1.15), row++) {
        const forward = row % 2 === 0;
        let u = -radius + r.range(0, 10);
        const rowStrokes: Stroke[] = [];
        while (u < radius) {
          const L = r.range(12, 30);
          const vv = v + r.range(-0.7, 0.7);
          const bow = r.range(-1.6, 1.6);
          const a = toWorld(u, vv), b = toWorld(u + L, vv + r.range(-0.8, 0.8));
          const c = toWorld(u + L / 2, vv + bow);
          u += L * r.range(0.5, 0.9);
          if (!inside(c[0], c[1]) && !inside(a[0], a[1]) && !inside(b[0], b[1])) continue;
          const val = valueAt(op, c[0], c[1]);
          if (val < 0.015) continue;
          rowStrokes.push({
            a, b, c,
            w: r.range(1.5, 2.5),
            alpha: Math.min(0.85, (val / passes) * 0.95 * r.range(0.7, 1.2)),
          });
        }
        if (!forward) rowStrokes.reverse();
        strokes.push(...rowStrokes);
      }
    }

    let drawn = 0;
    const g = this.g, S = this.scale;
    const run: Runner = {
      tool: 'pencil',
      duration: Math.min(9000, Math.max(1800, (strokes.length / 380) * 1000)),
      cursor: null,
      draw(progress) {
        const upto = Math.floor(clamp01(progress) * strokes.length);
        if (upto <= drawn) return;
        g.save();
        g.setTransform(S, 0, 0, S, 0, 0);
        g.clip(clip, 'evenodd');
        g.strokeStyle = GRAPHITE;
        g.lineCap = 'round';
        for (let i = drawn; i < upto; i++) {
          const s = strokes[i];
          g.globalAlpha = s.alpha;
          g.lineWidth = s.w;
          g.beginPath();
          g.moveTo(s.a[0], s.a[1]);
          g.quadraticCurveTo(s.c[0], s.c[1], s.b[0], s.b[1]);
          g.stroke();
        }
        g.restore();
        drawn = upto;
        run.cursor = strokes[upto - 1].b;
      },
    };
    return run;
  }

  /* --- erase: soft dabs that lift graphite --- */
  private erase(op: Extract<SketchOp, { tool: 'erase' }>): Runner {
    const dabs = op.paths.flatMap((p) => samplePath(p, 1.2)).flat();
    let drawn = 0;
    const g = this.g, S = this.scale;
    const perDab = 1 - Math.pow(1 - op.strength, 1.2 / op.width);
    const run: Runner = {
      tool: 'eraser',
      duration: Math.max(900, dabs.length * 4),
      cursor: null,
      draw(progress) {
        const upto = Math.floor(clamp01(progress) * dabs.length);
        if (upto <= drawn) return;
        g.save();
        g.setTransform(S, 0, 0, S, 0, 0);
        g.globalCompositeOperation = 'destination-out';
        for (let i = drawn; i < upto; i++) {
          const [x, y] = dabs[i];
          const rad = op.width / 2;
          const grad = g.createRadialGradient(x, y, 0, x, y, rad);
          grad.addColorStop(0, `rgba(0,0,0,${perDab})`);
          grad.addColorStop(0.6, `rgba(0,0,0,${perDab * 0.7})`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = grad;
          g.beginPath();
          g.arc(x, y, rad, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
        drawn = upto;
        run.cursor = dabs[upto - 1];
      },
    };
    return run;
  }

  /* --- blend: smudge with a finger/tissue, revealed in small circles --- */
  private blend(op: Extract<SketchOp, { tool: 'blend' }>, r: Rand): Runner {
    const region = new Path2D(op.region);
    const hit = hitCtx();
    const box = bbox(samplePath(op.region, 4));
    const R = op.radius * 2.4;
    const dabs: Pt[] = [];
    let row = 0;
    for (let y = box.y0; y <= box.y1; y += op.radius * 1.5, row++) {
      const xs: number[] = [];
      for (let x = box.x0; x <= box.x1; x += op.radius * 1.3) xs.push(x);
      if (row % 2) xs.reverse();
      for (const x of xs) {
        const p: Pt = [x + r.range(-1.5, 1.5), y + r.range(-1.5, 1.5)];
        if (hit.isPointInPath(region, p[0], p[1]) || hit.isPointInStroke(region, p[0], p[1])) dabs.push(p);
      }
    }

    const size = this.size, S = this.scale, g = this.g;
    let snapshot: HTMLCanvasElement | null = null;
    let blurred: HTMLCanvasElement | null = null;
    let mask: HTMLCanvasElement | null = null;
    let work: HTMLCanvasElement | null = null;
    let drawn = 0;

    const begin = () => {
      snapshot = makeCanvas(size);
      snapshot.getContext('2d')!.drawImage(this.graphite, 0, 0);
      blurred = makeCanvas(size);
      const b = blurred.getContext('2d')!;
      const px = op.radius * S;
      if (supportsFilter()) {
        b.filter = `blur(${px}px)`;
        b.drawImage(snapshot, 0, 0);
        b.filter = 'none';
      } else {
        // Fallback blur: downscale and back up, twice.
        const k = Math.max(2, Math.round(px / 1.5));
        const small = makeCanvas(Math.ceil(size / k));
        const s = small.getContext('2d')!;
        s.imageSmoothingQuality = 'high';
        s.drawImage(snapshot, 0, 0, small.width, small.height);
        b.imageSmoothingQuality = 'high';
        b.drawImage(small, 0, 0, size, size);
      }
      mask = makeCanvas(size);
      work = makeCanvas(size);
    };

    const run: Runner = {
      tool: 'blend',
      duration: Math.max(1800, dabs.length * 9),
      cursor: null,
      draw(progress) {
        const upto = Math.floor(clamp01(progress) * dabs.length);
        if (upto <= drawn) return;
        if (!snapshot) begin();
        const m = mask!.getContext('2d')!;
        m.save();
        m.setTransform(S, 0, 0, S, 0, 0);
        m.clip(region);
        for (let i = drawn; i < upto; i++) {
          const [x, y] = dabs[i];
          const grad = m.createRadialGradient(x, y, 0, x, y, R);
          grad.addColorStop(0, 'rgba(0,0,0,0.75)');
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          m.fillStyle = grad;
          m.beginPath();
          m.arc(x, y, R, 0, Math.PI * 2);
          m.fill();
        }
        m.restore();
        drawn = upto;
        run.cursor = dabs[upto - 1];

        // graphite = snapshot·(1−mask) + blurred·mask
        const w = work!.getContext('2d')!;
        w.globalCompositeOperation = 'source-over';
        w.clearRect(0, 0, size, size);
        w.drawImage(blurred!, 0, 0);
        w.globalCompositeOperation = 'destination-in';
        w.drawImage(mask!, 0, 0);
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, size, size);
        g.drawImage(snapshot!, 0, 0);
        g.globalCompositeOperation = 'destination-out';
        g.drawImage(mask!, 0, 0);
        g.globalCompositeOperation = 'lighter';
        g.drawImage(work!, 0, 0);
        g.restore();
        if (progress >= 1) snapshot = blurred = mask = work = null;
      },
    };
    return run;
  }
}
