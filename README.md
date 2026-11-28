# Doodle Steps

An ad-free, installable web app that teaches children aged 4–7 to draw with pencil on paper, one stroke at a time. Every step is animated and read aloud. The full product spec is in [DESIGN.md](DESIGN.md).

## Status

Milestones 1–2 of 8 (see DESIGN.md §12) are built:

- **Skeleton:** Vite + React + TypeScript, routing, design tokens (light and dark), Grandstander and Atkinson Hyperlegible fonts, Pip the pencil mascot, Home and World screens, and a PWA manifest and service worker that work offline.
- **Lesson player:** JSON lessons with a schema and `npm run lint:lessons`, stroke-by-stroke animation (new stroke in berry, earlier strokes in grey), narration via the Web Speech API (prefers `en-AU`), Again/Back/Next, three speeds, paper and screen modes (screen mode adds a drawing canvas over a tracing guide that fades with difficulty), the "Make it yours" prompt, and progress saved in IndexedDB so lessons unlock in order.
- **Lessons:** Fish and Cat (Animals) and Sun (Garden). The other nine show as "Soon!".

Not built yet: camera and crop, AI review, stickers, mailbox, free draw, gallery and Parent Corner. Their routes show a placeholder for now. Until photo review exists, finishing a lesson awards 2 stars, which is the offline rule in DESIGN.md §6.6.

## Develop

```sh
npm install
npm run dev          # http://localhost:5173
npm run build        # lints lessons, type-checks, builds to dist/
npm run preview      # serve the production build (service worker active)
npm run lint:lessons # validate src/lessons/*.json
npm run icons        # regenerate PWA PNG icons from public/favicon.svg
```

## Adding a lesson

1. Create `src/lessons/<id>.json` following `src/lessons/lesson.schema.json`. The file name must match `id`.
2. Every path is drawn in a 400×400 viewBox. Use absolute commands only. Each `M` starts a new stroke, and strokes animate one after another.
3. Easy lessons have 3–4 steps, medium 5–7, tricky 8–10.
4. If it fills a new slot, add it to `worlds` in `src/lib/lessons.ts`.
5. Run `npm run lint:lessons`.

## Project layout

```
src/
  components/   Pip, icons, StrokeStage (animation), DrawCanvas, TopBar, MuteButton
  lessons/      lesson JSON + schema
  lib/          db.ts (Dexie), speech.ts (TTS + parent recordings), lessons.ts
  screens/      Home, World, LessonPlayer, ComingSoon
  styles/       tokens.css, global.css
scripts/        lint-lessons.mjs, make-icons.mjs
```
