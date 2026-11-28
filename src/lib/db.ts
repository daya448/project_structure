import Dexie, { type EntityTable } from 'dexie';
import { useLiveQuery } from 'dexie-react-hooks';

export type Mode = 'paper' | 'screen';
export type Speed = 'slow' | 'normal' | 'fast';
export type AgeBand = '4-5' | '6-7';

export interface Settings {
  id: 'settings';
  childName: string;
  ageBand: AgeBand;
  voiceOn: boolean;
  voiceURI: string | null;
  voiceRate: number;
  aiReview: boolean;
  queueOffline: boolean;
  defaultMode: Mode;
  speed: Speed;
}

export interface Progress {
  lessonId: string;
  bestStars: number;
  attempts: number;
  completedAt: number[];
}

export interface Drawing {
  id?: number;
  lessonId: string | null;
  imageBlob: Blob;
  createdAt: number;
  review?: unknown;
}

export interface Recording {
  lessonId: string;
  stepIndex: number;
  audioBlob: Blob;
}

export interface StickerPlacement {
  stickerId: string;
  shiny: boolean;
  page: string;
  x: number;
  y: number;
}

export interface Letter {
  id?: number;
  weekOf: string;
  text: string;
  read: boolean;
}

export interface QueuedReview {
  drawingId: number;
  createdAt: number;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  childName: '',
  ageBand: '4-5',
  voiceOn: true,
  voiceURI: null,
  voiceRate: 0.9,
  aiReview: false,
  queueOffline: false,
  defaultMode: 'paper',
  speed: 'normal',
};

export const db = new Dexie('doodle-steps') as Dexie & {
  settings: EntityTable<Settings, 'id'>;
  progress: EntityTable<Progress, 'lessonId'>;
  drawings: EntityTable<Drawing, 'id'>;
  recordings: Dexie.Table<Recording, [string, number]>;
  stickers: EntityTable<StickerPlacement, 'stickerId'>;
  letters: EntityTable<Letter, 'id'>;
  reviewQueue: EntityTable<QueuedReview, 'drawingId'>;
};

db.version(1).stores({
  settings: 'id',
  progress: 'lessonId',
  drawings: '++id, lessonId, createdAt',
  recordings: '[lessonId+stepIndex], lessonId',
  stickers: 'stickerId, page',
  letters: '++id, weekOf, read',
  reviewQueue: 'drawingId, createdAt',
});

export async function getSettings(): Promise<Settings> {
  const s = await db.settings.get('settings');
  return { ...DEFAULT_SETTINGS, ...s };
}

export async function updateSettings(patch: Partial<Omit<Settings, 'id'>>) {
  const current = await getSettings();
  await db.settings.put({ ...current, ...patch });
}

/** Live settings with defaults filled in. Returns defaults while loading. */
export function useSettings(): Settings {
  const s = useLiveQuery(() => db.settings.get('settings'), []);
  return { ...DEFAULT_SETTINGS, ...s };
}

export function useAllProgress(): Record<string, Progress> {
  const rows = useLiveQuery(() => db.progress.toArray(), []) ?? [];
  return Object.fromEntries(rows.map((p) => [p.lessonId, p]));
}

export async function recordCompletion(lessonId: string, stars: number) {
  await db.transaction('rw', db.progress, async () => {
    const p = await db.progress.get(lessonId);
    await db.progress.put({
      lessonId,
      bestStars: Math.max(p?.bestStars ?? 0, stars),
      attempts: (p?.attempts ?? 0) + 1,
      completedAt: [...(p?.completedAt ?? []), Date.now()],
    });
  });
}
