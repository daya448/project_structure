import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { DrawCanvas, type DrawCanvasHandle } from '../components/DrawCanvas';
import { Icon, Stars } from '../components/Icon';
import { LessonDrawing } from '../components/LessonDrawing';
import { Pip } from '../components/Pip';
import { PencilStage } from '../components/PencilStage';
import { StrokeStage } from '../components/StrokeStage';
import { TopBar } from '../components/TopBar';
import { recordCompletion, updateSettings, useSettings, type Mode, type Speed } from '../lib/db';
import { isSketch, lessons, type Lesson } from '../lib/lessons';
import { speak, stopSpeaking } from '../lib/speech';
import './lesson.css';

type Phase = 'intro' | 'steps' | 'complete' | 'mine' | 'finish';

/** Screen-mode tracing guide fades as lessons get harder (spec 6.3). */
const GUIDE_OPACITY = { 1: 0.6, 2: 0.3, 3: 0 } as const;

/** Offline / no-AI completion reward (spec 6.6) until photo review lands. */
const COMPLETION_STARS = 2;
const CHEERS = [
  'Brilliant work! You followed every step.',
  'Wow, look what you made! Great drawing.',
  'You did it! Your drawing is fantastic.',
  'Super job! Every line was a good try.',
];

export function LessonPlayer() {
  const { lessonId } = useParams();
  const lesson = lessonId ? lessons[lessonId] : undefined;
  if (!lesson) return <Navigate to="/" replace />;
  return <Player key={lesson.id} lesson={lesson} />;
}

function Player({ lesson }: { lesson: Lesson }) {
  const settings = useSettings();
  const [phase, setPhase] = useState<Phase>('intro');
  const [step, setStep] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const [mode, setMode] = useState<Mode | null>(null);
  const [cheer] = useState(() => CHEERS[Math.floor(Math.random() * CHEERS.length)]);
  const canvasRef = useRef<DrawCanvasHandle>(null);
  const sketch = isSketch(lesson);
  // Pencil-sketch lessons are paper-only: shading needs a real pencil.
  const activeMode: Mode = sketch ? 'paper' : (mode ?? settings.defaultMode);
  const total = lesson.steps.length;
  const current = lesson.steps[step];
  const backTo = `/world/${lesson.world}`;
  const title = lesson.title.toLowerCase();
  const article = /^[aeiou]/.test(title) ? 'an' : 'a';

  useEffect(() => () => stopSpeaking(), []);

  const sayStep = useCallback(
    () => speak(lesson.steps[step].say, { recording: { lessonId: lesson.id, stepIndex: step } }),
    [lesson, step],
  );

  // Sketch steps are long, so the instruction is spoken while the step is drawn.
  // Line steps speak after the stroke has animated (onAnimationEnd).
  useEffect(() => {
    if (sketch && phase === 'steps') sayStep();
  }, [sketch, phase, sayStep, replayKey]);

  const goTo = (i: number) => {
    stopSpeaking();
    if (i < 0) return;
    if (i >= total) {
      setPhase('complete');
      speak(`Look! You drew ${article} ${title}!`);
      return;
    }
    setStep(i);
  };

  const again = () => {
    stopSpeaking();
    setReplayKey((k) => k + 1);
  };

  const start = () => {
    // Speaking inside the tap unlocks speech on iOS for the rest of the lesson.
    speak(`Let's draw ${article} ${title}! Get your pencil and paper ready.`);
    setPhase('steps');
  };

  const toMine = () => {
    setPhase('mine');
    speak(`Now make it yours. ${lesson.makeItYours}`);
  };

  const finish = async () => {
    setPhase('finish');
    await recordCompletion(lesson.id, COMPLETION_STARS);
    speak(cheer);
  };

  // Keyboard: arrows move between steps, R replays.
  useEffect(() => {
    if (phase !== 'steps') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea')) return;
      if (e.key === 'ArrowRight') goTo(step + 1);
      else if (e.key === 'ArrowLeft') goTo(step - 1);
      else if (e.key.toLowerCase() === 'r') again();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const setSpeed = (speed: Speed) => updateSettings({ speed });

  if (phase === 'intro') {
    return (
      <main className="screen lesson-intro">
        <TopBar back={backTo} />
        <div className="intro-body">
          <div className="intro-preview card ruled">
            <LessonDrawing lesson={lesson} />
          </div>
          <div className="intro-side">
            <h1 className="intro-title">{lesson.title}</h1>
            <p className="caption">{total} steps</p>
            {sketch ? (
              <p className="caption you-need">You need: a pencil, an eraser and a tissue</p>
            ) : (
              <ModeToggle mode={activeMode} onChange={setMode} />
            )}
            <button className="btn btn-primary btn-big" onClick={start} autoFocus>
              <Icon name="pencil" />
              Let's draw!
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (phase === 'finish') {
    return (
      <main className="screen lesson-finish">
        <TopBar back={backTo} />
        <div className="finish-body">
          <Pip pose="cheer" size={170} className="finish-pip" />
          <div className="finish-stars">
            <Stars count={COMPLETION_STARS} />
          </div>
          <p className="speech-bubble" aria-live="polite">
            {cheer}
          </p>
          <div className="finish-actions">
            <button
              className="btn btn-big"
              onClick={() => {
                setStep(0);
                setReplayKey((k) => k + 1);
                canvasRef.current?.clear();
                start();
              }}
            >
              <Icon name="again" />
              Again
            </button>
            <Link to={backTo} className="btn btn-go btn-big">
              <Icon name="check" />
              Done
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const isSteps = phase === 'steps';
  const showCanvas = activeMode === 'screen' && phase !== 'mine';

  return (
    <main className={`screen lesson-player mode-${activeMode}`}>
      <TopBar back={backTo} title={lesson.title} />
      <div className="player-body">
        <section className={`stage card ${sketch ? 'sketch-stage' : 'ruled'}`} aria-label="Drawing stage">
          {sketch ? (
            <PencilStage lesson={lesson} step={step} speed={settings.speed} replayKey={replayKey} complete={!isSteps} />
          ) : (
            <StrokeStage
              lesson={lesson}
              step={step}
              speed={settings.speed}
              replayKey={replayKey}
              complete={!isSteps}
              guideOpacity={activeMode === 'screen' && isSteps ? GUIDE_OPACITY[lesson.difficulty] : 1}
              onAnimationEnd={isSteps ? sayStep : undefined}
            />
          )}
          {showCanvas && <DrawCanvas ref={canvasRef} className="stage-canvas" size={8} />}
          {showCanvas && (
            <div className="canvas-tools">
              <button className="btn btn-icon" aria-label="Undo" onClick={() => canvasRef.current?.undo()}>
                <Icon name="undo" />
              </button>
              <button className="btn btn-icon" aria-label="Clear" onClick={() => canvasRef.current?.clear()}>
                <Icon name="eraser" />
              </button>
            </div>
          )}
        </section>

        <aside className="panel">
          {isSteps && (
            <>
              <div className="step-count">
                <span>
                  Step {step + 1} of {total}
                </span>
                <ol className="dots" aria-hidden="true">
                  {lesson.steps.map((_, i) => (
                    <li key={i} className={i < step ? 'done' : i === step ? 'now' : ''} />
                  ))}
                </ol>
              </div>
              <p className={`caption step-say${current.say.length > 90 ? ' is-long' : ''}`} aria-live="polite">
                {current.say}
              </p>
              <div className="panel-actions">
                <button className="btn btn-big again" onClick={again} aria-label="Again">
                  <Icon name="again" />
                  Again
                </button>
                <div className="nav-row">
                  <button className="btn btn-big" onClick={() => goTo(step - 1)} disabled={step === 0} aria-label="Back">
                    <Icon name="back" />
                    Back
                  </button>
                  <button className="btn btn-primary btn-big" onClick={() => goTo(step + 1)}>
                    {step === total - 1 ? 'Finish' : 'Next'}
                    <Icon name="next" />
                  </button>
                </div>
              </div>
              <div className="panel-settings">
                <div className="segmented" role="group" aria-label="Drawing speed">
                  {(['slow', 'normal', 'fast'] as const).map((s) => (
                    <button key={s} aria-pressed={settings.speed === s} onClick={() => setSpeed(s)} aria-label={`${s} speed`}>
                      <Icon name={s} />
                    </button>
                  ))}
                </div>
                {!sketch && <ModeToggle mode={activeMode} onChange={setMode} compact />}
              </div>
            </>
          )}

          {phase === 'complete' && (
            <>
              <p className="caption big-caption" aria-live="polite">
                Look! You drew {article} {title}!
              </p>
              <div className="panel-actions">
                <button className="btn btn-big" onClick={() => setPhase('steps')}>
                  <Icon name="back" />
                  Back
                </button>
                <button className="btn btn-primary btn-big" onClick={toMine}>
                  Next
                  <Icon name="next" />
                </button>
              </div>
            </>
          )}

          {phase === 'mine' && (
            <>
              <h2 className="mine-heading">Make it yours!</h2>
              <p className="caption big-caption" aria-live="polite">
                {lesson.makeItYours}
              </p>
              <button className="btn btn-icon again-small" aria-label="Hear it again" onClick={() => speak(lesson.makeItYours)}>
                <Icon name="sound" />
              </button>
              <div className="panel-actions">
                <button className="btn btn-go btn-big" onClick={finish}>
                  <Icon name="check" />I did it!
                </button>
                <button className="btn btn-big" onClick={finish}>
                  Skip
                  <Icon name="skip" />
                </button>
              </div>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}

function ModeToggle({ mode, onChange, compact }: { mode: Mode; onChange: (m: Mode) => void; compact?: boolean }) {
  return (
    <div className="segmented" role="group" aria-label="Draw on">
      <button aria-pressed={mode === 'paper'} onClick={() => onChange('paper')}>
        <Icon name="paper" />
        {compact ? <span className="visually-hidden">Paper</span> : 'Paper'}
      </button>
      <button aria-pressed={mode === 'screen'} onClick={() => onChange('screen')}>
        <Icon name="screen" />
        {compact ? <span className="visually-hidden">Screen</span> : 'Screen'}
      </button>
    </div>
  );
}
