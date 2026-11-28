import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { MuteButton } from '../components/MuteButton';
import { Pip } from '../components/Pip';
import { WorldArt } from '../components/WorldArt';
import { useSettings } from '../lib/db';
import { worlds } from '../lib/lessons';
import { speak } from '../lib/speech';
import './home.css';

const extras: { to: string; icon: IconName; label: string; say: string }[] = [
  { to: '/free-draw', icon: 'brush', label: 'Draw', say: 'Free draw' },
  { to: '/drawings', icon: 'gallery', label: 'My Drawings', say: 'My drawings' },
  { to: '/stickers', icon: 'sticker', label: 'Stickers', say: 'Sticker book' },
  { to: '/mailbox', icon: 'mail', label: 'Mail', say: "Pip's mailbox" },
];

export function Home() {
  const { childName } = useSettings();
  const greeted = useRef(false);
  const [waving, setWaving] = useState(false);
  const navigate = useNavigate();
  const greeting = childName ? `What shall we draw today, ${childName}?` : 'What shall we draw today?';

  // Greeting is spoken on the first tap (iOS only allows speech from a user gesture).
  const greet = () => {
    if (greeted.current) return;
    greeted.current = true;
    speak(greeting);
  };

  return (
    <main className="screen home" onPointerDownCapture={greet}>
      <header className="topbar">
        <span className="spacer" />
        <MuteButton />
        <button className="btn btn-icon" aria-label="Parent Corner" onClick={() => navigate('/parents')}>
          <Icon name="lock" />
        </button>
      </header>

      <section className="home-hero">
        <button
          className={`pip-button${waving ? ' is-waving' : ''}`}
          aria-label="Say hello to Pip"
          onClick={() => {
            greeted.current = true;
            setWaving(true);
            speak(greeting);
          }}
          onAnimationEnd={() => setWaving(false)}
        >
          <Pip pose="wave" size={150} />
        </button>
        <p className="speech-bubble home-bubble">{greeting}</p>
      </section>

      <nav className="world-grid" aria-label="Worlds">
        {worlds.map((w) => (
          <Link key={w.id} to={`/world/${w.id}`} className={`world-tile card world-${w.id}`} onClick={() => speak(w.title)}>
            <WorldArt world={w.id} />
            <span className="world-title">{w.title}</span>
          </Link>
        ))}
      </nav>

      <nav className="extras" aria-label="More">
        {extras.map((x) => (
          <Link key={x.to} to={x.to} className="btn extra" onClick={() => speak(x.say)}>
            <Icon name={x.icon} />
            <span>{x.label}</span>
          </Link>
        ))}
      </nav>
    </main>
  );
}
