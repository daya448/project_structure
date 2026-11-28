import { useEffect, useRef } from 'react';
import type { Speed } from '../lib/db';
import type { SketchLesson } from '../lib/lessons';
import { PencilEngine, UNITS, type Runner, type Tool } from '../lib/pencil';

const SPEED_FACTOR: Record<Speed, number> = { slow: 1.6, normal: 1, fast: 0.55 };
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const seedFor = (lesson: SketchLesson, i: number) => `${lesson.id}:${i}`;

interface Props {
  lesson: SketchLesson;
  step: number;
  speed: Speed;
  replayKey: number;
  complete?: boolean;
  onAnimationEnd?: () => void;
}

/**
 * Pencil-sketch drawing stage. Earlier steps render instantly; the current step is
 * drawn stroke by stroke with a pencil, finger or eraser following along.
 */
export function PencilStage({ lesson, step, speed, replayKey, complete, onAnimationEnd }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PencilEngine | null>(null);
  const endRef = useRef(onAnimationEnd);
  endRef.current = onAnimationEnd;

  // Keep the visible canvas sized to its box (device pixels, capped for memory).
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ro = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = Math.max(1, Math.min(1400, Math.round(rect.width * dpr)));
      if (canvas.width !== px) {
        canvas.width = canvas.height = px;
        engineRef.current?.composite(canvas);
      }
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const cursor = cursorRef.current!;
    const engine = (engineRef.current ??= new PencilEngine(1200));
    engine.reset();
    const upto = complete ? lesson.steps.length : step;
    for (let i = 0; i < upto; i++) engine.renderInstant(lesson.steps[i].ops, seedFor(lesson, i));

    if (complete) {
      engine.composite(canvas);
      cursor.hidden = true;
      return;
    }

    const runners = engine.compile(lesson.steps[step].ops, seedFor(lesson, step));
    if (prefersReducedMotion()) {
      runners.forEach((r) => r.draw(1));
      engine.composite(canvas);
      canvas.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 400 });
      cursor.hidden = true;
      endRef.current?.();
      return;
    }

    engine.composite(canvas);
    const factor = SPEED_FACTOR[speed];
    let index = 0;
    let started = performance.now();
    let raf = 0;

    const place = (run: Runner) => {
      if (!run.cursor) return;
      cursor.hidden = false;
      cursor.dataset.tool = run.tool satisfies Tool;
      cursor.style.left = `${(run.cursor[0] / UNITS) * 100}%`;
      cursor.style.top = `${(run.cursor[1] / UNITS) * 100}%`;
    };

    const frame = (now: number) => {
      const run = runners[index];
      const progress = Math.min(1, (now - started) / (run.duration * factor));
      run.draw(progress);
      place(run);
      engine.composite(canvas);
      if (progress >= 1) {
        index++;
        started = now + 250; // tiny pause between tools (progress stays at 0 until then)
        if (index >= runners.length) {
          cursor.hidden = true;
          endRef.current?.();
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    cursor.hidden = true;
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [lesson, step, replayKey, speed, complete]);

  return (
    <div className="sketch-sheet">
      <canvas ref={canvasRef} className="sketch-canvas" aria-hidden="true" />
      <div ref={cursorRef} className="sketch-cursor" hidden aria-hidden="true">
        <ToolCursor />
      </div>
    </div>
  );
}

/** All three tool drawings; CSS shows the one matching data-tool. Tip sits at (0,0). */
function ToolCursor() {
  return (
    <>
      <svg className="tool tool-pencil" viewBox="0 0 120 120" width="120" height="120">
        <g transform="rotate(-45 0 120)">
          <path d="M0 120 L10 112 L10 128 Z" fill="#2b2f3a" />
          <path d="M10 112 L28 106 L28 134 L10 128 Z" fill="#f4c995" />
          <rect x="28" y="106" width="70" height="28" fill="#ffc83d" stroke="#2b2f3a" strokeWidth="2" />
          <rect x="98" y="104" width="10" height="32" fill="#b8c4d6" stroke="#2b2f3a" strokeWidth="2" />
          <rect x="108" y="105" width="14" height="30" rx="4" fill="#e8457c" stroke="#2b2f3a" strokeWidth="2" />
        </g>
      </svg>
      <svg className="tool tool-eraser" viewBox="0 0 80 80" width="80" height="80">
        <g transform="rotate(-30 0 80)">
          <rect x="-12" y="52" width="60" height="28" rx="6" fill="#ff8fb4" stroke="#2b2f3a" strokeWidth="2" />
          <rect x="22" y="52" width="26" height="28" rx="4" fill="#3a8dff" stroke="#2b2f3a" strokeWidth="2" />
        </g>
      </svg>
      <svg className="tool tool-blend" viewBox="0 0 80 80" width="80" height="80">
        <path d="M0 80 C-10 60 6 42 22 46 L60 10 C66 4 76 12 70 18 L42 54 C46 70 24 88 0 80 Z" fill="#f6d2b8" stroke="#2b2f3a" strokeWidth="2" />
        <path d="M6 70 C2 62 10 54 18 56" fill="none" stroke="#d9a98a" strokeWidth="2" />
      </svg>
    </>
  );
}

/** Static render of a finished sketch lesson, for thumbnails and previews. */
export function SketchThumb({ lesson, className, upto }: { lesson: SketchLesson; className?: string; upto?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const engine = new PencilEngine(600);
    const n = upto ?? lesson.steps.length;
    for (let i = 0; i < n; i++) engine.renderInstant(lesson.steps[i].ops, seedFor(lesson, i));
    canvas.width = canvas.height = 600;
    engine.composite(canvas);
  }, [lesson, upto]);
  return <canvas ref={ref} className={className} role="img" aria-label={`A pencil sketch of a ${lesson.title.toLowerCase()}`} />;
}
