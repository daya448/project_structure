import { isSketch, type Lesson } from '../lib/lessons';
import { SketchThumb } from './PencilStage';

/** Static rendering of a finished lesson drawing (thumbnails, previews). */
export function LessonDrawing({ lesson, className, strokeWidth = 9 }: { lesson: Lesson; className?: string; strokeWidth?: number }) {
  if (isSketch(lesson)) return <SketchThumb lesson={lesson} className={`sketch-thumb ${className ?? ''}`} />;
  return (
    <svg viewBox={lesson.viewBox} className={className} role="img" aria-label={`A drawing of a ${lesson.title.toLowerCase()}`}>
      <g fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        {lesson.steps.map((s, i) => (
          <path key={i} d={s.path} />
        ))}
      </g>
    </svg>
  );
}
