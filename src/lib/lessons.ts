export type WorldId = 'animals' | 'things-that-go' | 'garden' | 'yummy-food';

export interface LessonStep {
  path: string;
  say: string;
  keyPart: string;
}

export interface Lesson {
  id: string;
  world: WorldId;
  title: string;
  difficulty: 1 | 2 | 3;
  viewBox: string;
  steps: LessonStep[];
  makeItYours: string;
  checklist: string[];
  tipsBank: string[];
}

export interface World {
  id: WorldId;
  title: string;
  /** Lesson slots in unlock order. Slots without a lesson file are shown as "coming soon". */
  slots: { id: string; title: string; difficulty: 1 | 2 | 3 }[];
}

const modules = import.meta.glob<Lesson>('../lessons/*.json', { eager: true, import: 'default' });

export const lessons: Record<string, Lesson> = {};
for (const [path, lesson] of Object.entries(modules)) {
  if (path.endsWith('lesson.schema.json')) continue;
  lessons[lesson.id] = lesson;
}

export const worlds: World[] = [
  {
    id: 'animals',
    title: 'Animals',
    slots: [
      { id: 'fish', title: 'Fish', difficulty: 1 },
      { id: 'cat', title: 'Cat', difficulty: 2 },
      { id: 'owl', title: 'Owl', difficulty: 3 },
    ],
  },
  {
    id: 'things-that-go',
    title: 'Things That Go',
    slots: [
      { id: 'boat', title: 'Boat', difficulty: 1 },
      { id: 'rocket', title: 'Rocket', difficulty: 2 },
      { id: 'car', title: 'Car', difficulty: 3 },
    ],
  },
  {
    id: 'garden',
    title: 'Garden',
    slots: [
      { id: 'sun', title: 'Sun', difficulty: 1 },
      { id: 'flower', title: 'Flower', difficulty: 2 },
      { id: 'tree-with-birds', title: 'Tree with birds', difficulty: 3 },
    ],
  },
  {
    id: 'yummy-food',
    title: 'Yummy Food',
    slots: [
      { id: 'apple', title: 'Apple', difficulty: 1 },
      { id: 'ice-cream-cone', title: 'Ice-cream cone', difficulty: 2 },
      { id: 'cupcake', title: 'Cupcake', difficulty: 3 },
    ],
  },
];

export const getWorld = (id: string | undefined) => worlds.find((w) => w.id === id);

/** Splits a step path into subpaths (one per absolute "M") so each can animate in turn. */
export function splitSubpaths(d: string): string[] {
  return d
    .split(/(?=M)/)
    .map((s) => s.trim())
    .filter(Boolean);
}
