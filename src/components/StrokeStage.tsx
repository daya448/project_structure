import { useEffect, useRef } from 'react';
import type { LineLesson } from '../lib/lessons';
import { splitSubpaths } from '../lib/lessons';
import type { Speed } from '../lib/db';

/** Drawing speed in viewBox units per second. */
const SPEED: Record<Speed, number> = { slow: 160, normal: 280, fast: 480 };
const MIN_STROKE_MS = 350;
const GAP_MS = 120;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Props {
  lesson: LineLesson;
  /** Index of the step being drawn. Earlier steps are grey; this one animates in berry. */
  step: number;
  speed: Speed;
  /** Bumped to replay the current step's animation. */
  replayKey: number;
  /** Show every step in graphite (final, complete drawing). */
  complete?: boolean;
  /**
   * Screen mode tracing guide: earlier strokes show at this opacity, and the new
   * berry stroke fades down to it after drawing (0 = no guide).
   */
  guideOpacity?: number;
  onAnimationEnd?: () => void;
}

export function StrokeStage({ lesson, step, speed, replayKey, complete, guideOpacity = 1, onAnimationEnd }: Props) {
  const groupRef = useRef<SVGGElement>(null);
  const endRef = useRef(onAnimationEnd);
  endRef.current = onAnimationEnd;

  useEffect(() => {
    const g = groupRef.current;
    if (!g || complete) return;
    const els = Array.from(g.querySelectorAll<SVGPathElement>('path'));
    const animations: Animation[] = [];
    const reduced = prefersReducedMotion();
    let delay = 0;

    for (const el of els) {
      if (reduced) {
        animations.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: 'both' }));
        continue;
      }
      const len = el.getTotalLength();
      const duration = Math.max(MIN_STROKE_MS, (len / SPEED[speed]) * 1000);
      el.style.strokeDasharray = `${len} ${len}`;
      animations.push(
        el.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], {
          duration,
          delay,
          easing: 'ease-in-out',
          fill: 'both',
        }),
      );
      delay += duration + GAP_MS;
    }

    let cancelled = false;
    Promise.all(animations.map((a) => a.finished))
      .then(() => {
        if (cancelled) return;
        if (guideOpacity < 1) {
          g.animate([{ opacity: 1 }, { opacity: guideOpacity }], { duration: 900, delay: 700, fill: 'forwards' });
        }
        endRef.current?.();
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      animations.forEach((a) => a.cancel());
      g.getAnimations().forEach((a) => a.cancel());
    };
  }, [lesson.id, step, replayKey, speed, complete, guideOpacity]);

  const earlier = complete ? lesson.steps : lesson.steps.slice(0, step);
  const current = complete ? null : lesson.steps[step];

  return (
    <svg viewBox={lesson.viewBox} className="stage-svg" aria-hidden="true">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={9}>
        <g stroke={complete ? 'var(--graphite)' : 'var(--stroke-earlier)'} style={{ opacity: complete ? 1 : guideOpacity }}>
          {earlier.map((s, i) => (
            <path key={i} d={s.path} />
          ))}
        </g>
        {current && (
          <g ref={groupRef} stroke="var(--berry)" strokeWidth={11} key={`${step}-${replayKey}`}>
            {splitSubpaths(current.path).map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        )}
      </g>
    </svg>
  );
}
