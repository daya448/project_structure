import { useEffect } from 'react';
import { Pip } from '../components/Pip';
import { TopBar } from '../components/TopBar';

/** Placeholder for screens arriving in later milestones. */
export function ComingSoon({ title, line }: { title: string; line: string }) {
  useEffect(() => {
    document.title = `${title} · Doodle Steps`;
    return () => {
      document.title = 'Doodle Steps';
    };
  }, [title]);
  return (
    <main className="screen">
      <TopBar title={title} />
      <div style={{ flex: 1, display: 'grid', placeItems: 'center', textAlign: 'center', gap: 16, alignContent: 'center' }}>
        <Pip pose="look" size={150} />
        <p className="speech-bubble" style={{ margin: 0 }}>
          {line}
        </p>
      </div>
    </main>
  );
}
