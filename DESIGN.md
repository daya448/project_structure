# Doodle Steps — Design Spec

An original, ad-free web app (installable PWA) that teaches children aged 4–7 to draw with pencil on paper. The app shows one stroke at a time, reads each step aloud, then the child photographs their paper drawing and gets warm, specific feedback, stars and a sticker.

All lessons, artwork, characters, stickers, names and copy in this app must be original. Do not copy or imitate the content, branding, characters or visual design of any existing drawing app.

---

## 1. Audience and goals

- **Primary user:** a child of 4–7 (Australian Year 1 level). May not read fluently, so every instruction is spoken and every button is an icon plus a short word.
- **Secondary user:** a parent, who sets up the app, manages voice and AI settings, and reviews progress in a gated Parent Corner.
- **Goals:** build drawing confidence, keep paper as the main medium, make every attempt feel successful, and give one clear tip to improve next time.
- **Non-goals:** social feeds, chat, accounts, ads, in-app purchases, competitive leaderboards, streak pressure.

## 2. Platforms

- Runs in any modern browser: Safari on iPad and iPhone, Chrome/Edge/Firefox on Windows, macOS, ChromeOS, Android.
- Installable as a PWA (Add to Home Screen) and opens full-screen.
- Works offline for lessons, drawing, gallery and stickers. Only the AI review needs a connection; queue the photo and review when back online.
- Layouts:
  - **Tablet landscape (primary):** drawing stage left (~65%), controls and step text right.
  - **Phone portrait:** stage on top, large controls docked at bottom within thumb reach.
  - **Laptop:** same as tablet; recommend paper mode (trackpad drawing is hard for kids).

## 3. Tech stack

- Vite + React + TypeScript.
- Plain CSS with CSS variables (no UI kit), so the visual identity stays distinctive.
- IndexedDB via Dexie for progress, gallery photos, parent voice recordings and settings.
- `vite-plugin-pwa` for service worker and manifest.
- One serverless function (Vercel or Netlify) at `/api/review` that calls the Anthropic Messages API with vision. The API key lives only in a server environment variable (`ANTHROPIC_API_KEY`), never in the browser.
- Model: configurable via `REVIEW_MODEL` env var; default to a fast, low-cost Claude model.
- Web Speech API for narration; MediaRecorder for parent voice recordings.
- No analytics, no third-party trackers.

## 4. Visual identity

### Palette
| Token | Hex | Use |
|---|---|---|
| `--paper` | `#EEF6FF` | App background (pale exercise-book blue) |
| `--rule` | `#C9DDF5` | Faint ruled lines on the drawing stage |
| `--graphite` | `#2B2F3A` | Text, finished strokes |
| `--sunflower` | `#FFC83D` | Primary buttons, stars |
| `--leaf` | `#3DBE7A` | Success, "Done" |
| `--berry` | `#E8457C` | The new stroke being drawn, highlights |
| `--sky` | `#3A8DFF` | Secondary actions, links in Parent Corner |

Dark mode: swap `--paper` to `#1C2230`, `--graphite` to `#EEF2FA`, `--rule` to `#2E3850`; keep crayon accents.

### Type
- **Display and child-facing labels:** Grandstander (Google Fonts), weights 600–800. Fallback: `"Comic Neue", "Chalkboard SE", system-ui, sans-serif`.
- **Parent Corner and longer text:** Atkinson Hyperlegible, 400/700. Fallback: `system-ui, sans-serif`.
- Child-facing text minimum 24px; buttons minimum 64×64px tap targets.

### Mascot
**Pip**, a short, chunky pencil with a pink eraser cap worn like a beanie and two dot eyes. Pip appears on the home screen, cheers on the reward screen, and "signs" the weekly letter. Draw Pip as an original SVG.

### Principles
- The drawing stage is the hero: ruled-paper texture, large, uncluttered.
- One bold moment per lesson: the new stroke animating in berry pink. Everything else is calm.
- Motion only in response to the child (step change, reward). Respect `prefers-reduced-motion`.
- No reading required to navigate. Icons + one word + voice.

## 5. Information architecture

```
Home
├── Worlds (Animals, Things That Go, Garden, Yummy Food)
│   └── Lesson cards (locked/unlocked, stars earned)
│       └── Lesson player
│           ├── Steps (animate → copy on paper → Next)
│           ├── Make it yours (creative prompt)
│           ├── Snap your drawing (camera + crop)
│           ├── Pip's review (stars, praise, tip, voice)
│           └── Sticker reward
├── Free Draw (on-screen canvas)
├── My Drawings (gallery, before/after)
├── Sticker Book
├── Pip's Mailbox (weekly letter)
└── Parent Corner (gated)
```

## 6. Screens

### 6.1 Home
- Pip waving, "What shall we draw today?" spoken on first tap.
- Four world tiles as large illustrated cards. Below: Free Draw, My Drawings, Sticker Book, Mailbox icons.
- Small padlock icon (top-right) opens the Parent Corner gate.

### 6.2 World screen
- Grid of lesson cards: thumbnail of finished drawing, 0–3 stars, difficulty shown as 1–3 pencil icons.
- Lessons unlock in order within a world; first lesson of every world is always open.

### 6.3 Lesson player (core screen)
```
+-----------------------------------+------------------+
|                                   |  Step 3 of 6     |
|   [ruled paper stage]             |  ● ● ● ○ ○ ○     |
|   grey = earlier steps            |                  |
|   berry = new stroke, animating   |  "Add two        |
|                                   |   pointy ears"   |
|                                   |                  |
|                                   |  [🔁 Again]      |
|                                   |  [◀ Back][Next ▶]|
+-----------------------------------+------------------+
```
- On each step: animate the new stroke (stroke-dashoffset), then speak the instruction.
- **Paper mode (default):** child copies the step onto paper, taps Next.
- **Screen mode:** child draws on a canvas layered over a faint tracing guide. Guide opacity drops across difficulty levels (60% → 30% → off).
- Speed setting: slow / normal / fast animation.
- Final step shows the complete drawing, then the "Make it yours" prompt.

### 6.4 Make it yours
- One spoken creative prompt per lesson, e.g. "Give your cat a party hat!" or "Draw where your rocket is flying."
- Tap "I did it!" to continue to the photo step, or "Skip".

### 6.5 Snap your drawing
- Camera via `<input type="file" accept="image/*" capture="environment">` (most reliable on iOS), plus "Choose a photo" fallback.
- Framing tip shown before capture: "Put your paper flat. Fit it in the box."
- After capture: crop screen with draggable corners (4-point), auto-straighten using a perspective transform, then auto-contrast and convert to greyscale.
- Show a side-by-side of the child's drawing and the lesson's reference, plus an optional **overlay slider** that fades the reference over the photo. This is for fun and self-checking only; it never produces a score.
- Never ask the child to photograph themselves. Text on screen: "Just the paper, please!"

### 6.6 Pip's review
- Sends the cropped image + lesson reference + lesson checklist to `/api/review`.
- While waiting (max ~10s): Pip "looking closely" animation.
- Shows and speaks:
  1. **Stars:** 1–3. Never zero.
  2. **One specific praise** ("Your cat's tail is so curly!").
  3. **One tip** for next time, phrased positively ("Next time, try making the ears a bit bigger").
- Buttons: "Try again" (back to step 1) and "Get my sticker".
- If offline or AI review is turned off: give 2 stars for completing, a generic warm message from a local bank of phrases, and queue the review for later if the parent allows.

### 6.7 Sticker reward
- Full-screen moment: a sticker drops in with a short bounce and a cheer sound (one orchestrated animation).
- Stickers are original SVGs, themed per world (e.g. sunglasses snail, waving carrot, sleepy moon, rocket with a scarf).
- 3 stars earns a shiny variant of that sticker.

### 6.8 My Drawings
- Grid of saved photos grouped by lesson.
- Tap a lesson to see all attempts in date order (before/after view).
- Share/download one image via the Web Share API, behind the parent gate.

### 6.9 Sticker Book
- Pages per world with empty outlines for stickers not yet earned. Child can drag earned stickers anywhere on a page.

### 6.10 Pip's Mailbox
- Once a week (or after every 5 completed drawings), Pip "writes" a short letter summarising what the child drew and one thing they got better at.
- Generated from saved review results (local summary first; optional AI-written letter if enabled).
- Delivered the next time the app opens, with an envelope animation, and read aloud.

### 6.11 Free Draw
- Blank ruled canvas, 8 crayon colours, 3 brush sizes, eraser, undo, clear, save to My Drawings.

### 6.12 Parent Corner
- **Gate:** "Hold the button for 3 seconds" plus a simple sum (e.g. 7 + 5). Not a security feature, just a child barrier.
- Settings:
  - Child's first name (optional, used in narration) and age band (4–5 / 6–7), which adjusts tip difficulty.
  - Voice: system voice picker (prefer `en-AU`), rate, on/off.
  - **Record my voice:** per lesson, per step. Play back, re-record, delete. Recordings override TTS for that step.
  - AI review: on/off, and "queue reviews when offline" on/off.
  - Default mode: paper or screen.
  - Export / import progress (JSON + images as a zip) for moving between devices.
  - Reset all progress (with confirm).
- Progress view: lessons done, average stars, most common tip themes over time.

## 7. Lesson content

### 7.1 Launch set (12 original lessons)
| World | Easy (3–4 steps) | Medium (5–7 steps) | Tricky (8–10 steps) |
|---|---|---|---|
| Animals | Fish | Cat | Owl |
| Things That Go | Boat | Rocket | Car |
| Garden | Sun | Flower | Tree with birds |
| Yummy Food | Apple | Ice-cream cone | Cupcake |

All built from simple shapes (circles, ovals, triangles, curves) suitable for 4–7 year olds. Design each one originally.

### 7.2 Lesson data format
Store each lesson as a JSON file in `src/lessons/`:

```json
{
  "id": "cat",
  "world": "animals",
  "title": "Cat",
  "difficulty": 2,
  "viewBox": "0 0 400 400",
  "steps": [
    {
      "path": "M200 140 a70 60 0 1 0 0.1 0",
      "say": "Draw a big round circle for the head.",
      "keyPart": "head"
    },
    {
      "path": "M150 105 L160 60 L185 90 M215 90 L240 60 L250 105",
      "say": "Add two pointy ears on top.",
      "keyPart": "ears"
    }
  ],
  "makeItYours": "Give your cat a party hat!",
  "checklist": ["head", "two ears", "eyes", "whiskers", "body", "tail"],
  "tipsBank": [
    "Try making the head nice and round.",
    "Remember to give your cat a tail."
  ]
}
```
- `path`: SVG path data for that step only; earlier steps are rendered in grey from previous entries.
- `checklist`: what the AI reviewer looks for. Keep it to 4–7 items.
- `tipsBank`: offline fallback tips.
- Write a small validation script (`npm run lint:lessons`) that checks every lesson against a JSON schema.

## 8. AI review

### 8.1 Endpoint
`POST /api/review`
- Request: `{ lessonId, ageBand, childName?, imageBase64 (JPEG, max 1024px long edge) }`
- Server loads the lesson, renders its full reference SVG to PNG, and sends both images plus the checklist to Claude.
- Response (strict JSON):
```json
{
  "stars": 2,
  "partsFound": ["head", "two ears", "eyes", "tail"],
  "partsMissing": ["whiskers"],
  "praise": "Your cat has such a lovely round head!",
  "tip": "Next time, try adding some long whiskers.",
  "isDrawing": true
}
```

### 8.2 Rules for the reviewer prompt
- Role: a kind primary-school art teacher talking to a child aged {ageBand}.
- Judge the drawing against the checklist and overall recognisability, not pixel accuracy. Different size, position, style and extra creative details are good, not errors.
- Stars: 3 = most checklist parts present and recognisable; 2 = some parts present; 1 = a genuine try. Never 0.
- Exactly one praise sentence and one tip sentence, each under 15 words, simple vocabulary, no negatives like "wrong" or "bad".
- If the image isn't a drawing on paper (blank page, a photo of a person, a screen), set `isDrawing: false` and return a friendly "Let's try taking the photo again" message instead of a review.
- Return only JSON. Server validates with a schema and falls back to the local tips bank if parsing fails.

### 8.3 Privacy and safety
- Parent must switch AI review on (off by default) with a short plain-English explanation of what is sent.
- Images go to the review function and on to the Anthropic API only for the review; the function doesn't store them. Saved drawings stay in the device's IndexedDB.
- Strip EXIF metadata (including location) before upload.
- Rate-limit the endpoint (e.g. 30 reviews per device per day) to control cost.

## 9. Voice

- Default: Web Speech API (`speechSynthesis`). Pick the best available `en-AU` voice, fall back to `en-GB`, then `en-US`. Rate 0.9 for young listeners.
- iOS quirk: speech must start from a user gesture, so trigger the first utterance from the "Start" tap.
- Parent recordings (MediaRecorder, `audio/mp4` on Safari, `audio/webm` elsewhere) are stored per `lessonId + stepIndex` and override TTS.
- A global mute button on every screen.

## 10. Accessibility

- All controls reachable by keyboard and switch access; visible focus rings.
- Colour is never the only signal (stars have shapes, locked lessons show a padlock).
- Captions show for every spoken line.
- `prefers-reduced-motion`: stroke appears instantly with a gentle fade; no sticker bounce.

## 11. Data model (IndexedDB)

- `settings`: single record (name, ageBand, voice, aiReview, defaultMode, speed).
- `progress`: `{ lessonId, bestStars, attempts, completedAt[] }`.
- `drawings`: `{ id, lessonId | null, imageBlob, createdAt, review? }`.
- `recordings`: `{ lessonId, stepIndex, audioBlob }`.
- `stickers`: `{ stickerId, shiny, page, x, y }`.
- `letters`: `{ id, weekOf, text, read }`.
- `reviewQueue`: `{ drawingId, createdAt }` for offline reviews.

## 12. Build milestones

1. **Skeleton:** Vite + React + TS, routing, design tokens, fonts, Pip SVG, Home and World screens, PWA manifest.
2. **Lesson player:** JSON lesson format + schema, stroke animation, narration with TTS, paper and screen modes, 3 lessons end to end.
3. **Camera and gallery:** capture, 4-point crop, perspective correction, contrast, overlay slider, My Drawings.
4. **AI review:** serverless function, prompt, JSON validation, offline fallback, queue.
5. **Rewards:** stars, sticker reward moment, Sticker Book, Pip's Mailbox.
6. **Parent Corner:** gate, settings, voice recording, export/import, reset.
7. **Content:** remaining 9 lessons, tips banks, make-it-yours prompts.
8. **Polish:** responsive layouts, dark mode, reduced motion, offline testing, Lighthouse PWA and accessibility audit.

## 13. Acceptance criteria

- A child can complete a lesson from Home to sticker with no reading and no adult help after setup.
- Every step speaks its instruction and can be replayed.
- A photo taken at a slight angle in normal room light gets cropped, straightened and reviewed in under 10 seconds on Wi-Fi.
- The review never returns 0 stars, never uses negative words, and always gives exactly one praise and one tip.
- With AI review off, or offline, the full lesson flow still works.
- No API key appears in client code or network requests from the browser.
- Lighthouse: PWA installable, Accessibility ≥ 95.
- Works on iPad Safari, iPhone Safari, Chrome on Windows and Chrome on Android.

## 14. Later ideas (not v1)

- "Draw the missing part": show a nearly finished drawing and ask the child to add what's missing.
- "Shape starter": the app gives a random shape and the child turns it into anything.
- Auto paper-edge detection with OpenCV.js instead of manual corners.
- Sibling profiles on one device.
- Printable lesson sheets (step-by-step grid as PDF).
- Time-lapse of screen-mode drawings.
