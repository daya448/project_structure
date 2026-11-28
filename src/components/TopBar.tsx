import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from './Icon';
import { MuteButton } from './MuteButton';

export function TopBar({ title, back = '/', right }: { title?: string; back?: string | null; right?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="topbar">
      {back !== null ? (
        <button className="btn btn-icon" onClick={() => navigate(back)} aria-label="Back">
          <Icon name="back" />
        </button>
      ) : (
        <span style={{ width: 'var(--tap)' }} />
      )}
      {title ? <h1>{title}</h1> : <span className="spacer" />}
      {right}
      <MuteButton />
    </header>
  );
}
