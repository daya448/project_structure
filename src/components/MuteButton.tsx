import { updateSettings, useSettings } from '../lib/db';
import { stopSpeaking } from '../lib/speech';
import { Icon } from './Icon';

/** Global voice on/off. Shown on every screen. */
export function MuteButton() {
  const { voiceOn } = useSettings();
  return (
    <button
      className="btn btn-icon"
      aria-pressed={!voiceOn}
      aria-label={voiceOn ? 'Turn voice off' : 'Turn voice on'}
      onClick={() => {
        if (voiceOn) stopSpeaking();
        updateSettings({ voiceOn: !voiceOn });
      }}
    >
      <Icon name={voiceOn ? 'sound' : 'mute'} />
    </button>
  );
}
