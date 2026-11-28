import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ComingSoon } from './screens/ComingSoon';
import { Home } from './screens/Home';
import { LessonPlayer } from './screens/LessonPlayer';
import { World } from './screens/World';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/world/:worldId" element={<World />} />
        <Route path="/lesson/:lessonId" element={<LessonPlayer />} />
        <Route path="/free-draw" element={<ComingSoon title="Free Draw" line="Pip is sharpening the crayons!" />} />
        <Route path="/drawings" element={<ComingSoon title="My Drawings" line="Your drawings will live here soon." />} />
        <Route path="/stickers" element={<ComingSoon title="Sticker Book" line="Stickers are on their way!" />} />
        <Route path="/mailbox" element={<ComingSoon title="Pip's Mailbox" line="Pip is writing you a letter." />} />
        <Route path="/parents" element={<ComingSoon title="Parent Corner" line="Grown-up settings are coming soon." />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
