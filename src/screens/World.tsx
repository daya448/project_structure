import { Link, Navigate, useParams } from 'react-router-dom';
import { Icon, Stars } from '../components/Icon';
import { LessonDrawing } from '../components/LessonDrawing';
import { TopBar } from '../components/TopBar';
import { useAllProgress } from '../lib/db';
import { getWorld, lessons } from '../lib/lessons';
import { speak } from '../lib/speech';
import './world.css';

const DIFFICULTY_WORD = { 1: 'Easy', 2: 'Medium', 3: 'Tricky' } as const;

export function World() {
  const { worldId } = useParams();
  const world = getWorld(worldId);
  const progress = useAllProgress();
  if (!world) return <Navigate to="/" replace />;

  return (
    <main className={`screen world-${world.id}-bg`}>
      <TopBar title={world.title} />
      <ul className="lesson-grid">
        {world.slots.map((slot, i) => {
          const lesson = lessons[slot.id];
          const prev = world.slots[i - 1];
          // First lesson in every world is always open; the rest unlock in order.
          const unlocked = i === 0 || Boolean(prev && progress[prev.id]);
          const stars = progress[slot.id]?.bestStars ?? 0;
          const difficulty = (
            <span className="difficulty" role="img" aria-label={DIFFICULTY_WORD[slot.difficulty]}>
              {Array.from({ length: 3 }, (_, d) => (
                <Icon key={d} name="pencil" className={d < slot.difficulty ? 'on' : 'off'} />
              ))}
            </span>
          );

          if (!lesson) {
            return (
              <li key={slot.id} className="lesson-card card is-soon" aria-label={`${slot.title}, coming soon`}>
                <div className="lesson-thumb soon-thumb">
                  <span>Soon!</span>
                </div>
                <span className="lesson-title">{slot.title}</span>
                {difficulty}
              </li>
            );
          }

          if (!unlocked) {
            return (
              <li key={slot.id}>
                <button
                  className="lesson-card card is-locked"
                  aria-label={`${slot.title}, locked`}
                  onClick={() => speak(`Finish the ${world.slots[i - 1].title.toLowerCase()} first to open this one!`)}
                >
                  <div className="lesson-thumb">
                    <LessonDrawing lesson={lesson} />
                    <span className="lock-badge">
                      <Icon name="lock" />
                    </span>
                  </div>
                  <span className="lesson-title">{slot.title}</span>
                  {difficulty}
                </button>
              </li>
            );
          }

          return (
            <li key={slot.id}>
              <Link to={`/lesson/${lesson.id}`} className="lesson-card card" aria-label={`${lesson.title}, ${stars} of 3 stars`}>
                <div className="lesson-thumb ruled">
                  <LessonDrawing lesson={lesson} />
                </div>
                <span className="lesson-title">{lesson.title}</span>
                <span className="lesson-meta">
                  <Stars count={stars} label={false} />
                  {difficulty}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
