import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface DrawCanvasHandle {
  clear: () => void;
  undo: () => void;
}

interface Props {
  color?: string;
  size?: number;
  erase?: boolean;
  className?: string;
}

type Stroke = { color: string; size: number; erase: boolean; points: [number, number][] };

/**
 * Pointer-driven drawing canvas. Strokes are stored in normalised (0–1) coordinates
 * so they survive resizes and orientation changes.
 */
export const DrawCanvas = forwardRef<DrawCanvasHandle, Props>(function DrawCanvas(
  { color = 'currentColor', size = 10, erase = false, className },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const active = useRef<Stroke | null>(null);

  const resolveColor = (c: string) => {
    if (c !== 'currentColor' && !c.startsWith('var(')) return c;
    const el = canvasRef.current!;
    if (c === 'currentColor') return getComputedStyle(el).color;
    return getComputedStyle(el).getPropertyValue(c.slice(4, -1)).trim();
  };

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const { width: w, height: h } = canvas;
    ctx.clearRect(0, 0, w, h);
    const scale = w / 400;
    for (const s of strokes.current) {
      ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
      ctx.strokeStyle = resolveColor(s.color);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = s.size * scale * (s.erase ? 3 : 1);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const pts = s.points.map(([x, y]) => [x * w, y * h] as const);
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0][0], pts[0][1], ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  useImperativeHandle(ref, () => ({
    clear: () => {
      strokes.current = [];
      redraw();
    },
    undo: () => {
      strokes.current.pop();
      redraw();
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current!;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      redraw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toPoint = (e: React.PointerEvent): [number, number] => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
  };

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ touchAction: 'none' }}
      aria-label="Drawing area"
      onPointerDown={(e) => {
        if (e.button > 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        active.current = { color, size, erase, points: [toPoint(e)] };
        strokes.current.push(active.current);
        redraw();
      }}
      onPointerMove={(e) => {
        if (!active.current) return;
        const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
        const rect = canvasRef.current!.getBoundingClientRect();
        for (const ev of events) {
          active.current.points.push([(ev.clientX - rect.left) / rect.width, (ev.clientY - rect.top) / rect.height]);
        }
        redraw();
      }}
      onPointerUp={() => (active.current = null)}
      onPointerCancel={() => (active.current = null)}
    />
  );
});
