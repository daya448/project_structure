import { db, getSettings } from './db';

/**
 * Narration. Parent recordings (per lesson + step) override text-to-speech.
 * On iOS the first utterance must come from a user gesture, so callers should
 * trigger the first speak() from a tap handler.
 */

let currentAudio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;

const hasTTS = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function stopSpeaking() {
  if (hasTTS()) window.speechSynthesis.cancel();
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (currentUrl) {
    URL.revokeObjectURL(currentUrl);
    currentUrl = null;
  }
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!hasTTS()) return Promise.resolve([]);
  const voices = window.speechSynthesis.getVoices();
  if (voices.length) return Promise.resolve(voices);
  return new Promise((resolve) => {
    const done = () => resolve(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1000);
  });
}

/** Best available voice: the parent's pick, else en-AU, then en-GB, then en-US, then any English. */
export async function pickVoice(preferredURI: string | null): Promise<SpeechSynthesisVoice | null> {
  const voices = await loadVoices();
  if (preferredURI) {
    const v = voices.find((v) => v.voiceURI === preferredURI);
    if (v) return v;
  }
  for (const lang of ['en-AU', 'en-GB', 'en-US']) {
    const matches = voices.filter((v) => v.lang.replace('_', '-') === lang);
    if (matches.length) return matches.find((v) => v.localService) ?? matches[0];
  }
  return voices.find((v) => v.lang.startsWith('en')) ?? null;
}

export interface SpeakOptions {
  /** If set, a parent recording for this lesson step is played instead of TTS. */
  recording?: { lessonId: string; stepIndex: number };
}

/** Speaks text (or plays the parent's recording). Resolves when finished or interrupted. */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<void> {
  stopSpeaking();
  const settings = await getSettings();
  if (!settings.voiceOn) return;

  if (opts.recording) {
    const rec = await db.recordings.get([opts.recording.lessonId, opts.recording.stepIndex]);
    if (rec) {
      currentUrl = URL.createObjectURL(rec.audioBlob);
      const audio = new Audio(currentUrl);
      currentAudio = audio;
      return new Promise((resolve) => {
        audio.onended = audio.onerror = audio.onpause = () => resolve();
        audio.play().catch(() => resolve());
      });
    }
  }

  if (!hasTTS()) return;
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = await pickVoice(settings.voiceURI);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'en-AU';
  }
  utterance.rate = settings.voiceRate;
  utterance.pitch = 1.05;
  return new Promise((resolve) => {
    utterance.onend = utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

/** Personalises a line with the child's name, if one is set. */
export function withName(text: string, name: string) {
  return name ? text.replace('{name}', name) : text.replace(/,?\s*\{name\}/, '');
}
