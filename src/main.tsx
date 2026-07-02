import React from 'react';
import { createRoot } from 'react-dom/client';
import { ConversationCapture } from './capture/ConversationCapture';
import { ShotCapture } from './capture/ShotCapture';
import { TextPlateCapture } from './capture/TextPlateCapture';
import { DirectorBoard } from './DirectorBoard';
import { FONT_STACKS } from './fonts';
import { frameRange, secondsLabel, SHOTS, timecode } from './shotlist';
import './styles.css';

const ShotListManifest = () => (
  <main
    style={{
      background: '#f7f7f5',
      color: '#111',
      fontFamily: FONT_STACKS.sans,
      minHeight: '100vh',
      padding: '48px',
    }}
  >
    <section style={{ maxWidth: 1180, margin: '0 auto' }}>
      <p style={{ color: '#6b6b70', fontSize: 13, letterSpacing: 0, margin: '0 0 12px' }}>
        Generated from src/shotlist.ts
      </p>
      <h1 style={{ fontSize: 42, fontWeight: 400, lineHeight: 1.08, margin: '0 0 28px' }}>
        Demo film shot list
      </h1>
      <div style={{ display: 'grid', gap: 12, marginBottom: 32 }}>
        {SHOTS.map((shot) => (
          <article
            key={shot.id}
            style={{
              background: 'transparent',
              border: '1px solid #c8c8c2',
              borderRadius: 12,
              display: 'grid',
              gap: 10,
              gridTemplateColumns: '64px 220px 1fr',
              padding: '16px 18px',
            }}
          >
            <strong style={{ fontSize: 18, fontWeight: 400 }}>{shot.number}</strong>
            <code style={{ color: '#555', fontSize: 14 }}>{shot.id}</code>
            <div>
              <div style={{ fontSize: 18 }}>{shot.title}</div>
              <div style={{ color: '#6b6b70', fontSize: 14, lineHeight: 1.45, marginTop: 4 }}>
                {frameRange(shot)} / {secondsLabel(shot.durationFrames)} / {shot.targetState}
              </div>
              <div style={{ color: '#8a8a8f', fontSize: 13, marginTop: 4 }}>
                {timecode(shot.startFrame)}
              </div>
            </div>
          </article>
        ))}
      </div>
      <pre
        style={{
          background: '#fff',
          border: '1px solid #d8d8d2',
          borderRadius: 12,
          color: '#111',
          fontSize: 13,
          lineHeight: 1.55,
          overflowX: 'auto',
          padding: 20,
        }}
      >
        {JSON.stringify(SHOTS, null, 2)}
      </pre>
    </section>
  </main>
);

const App = () => {
  if (window.location.pathname.startsWith('/capture/shotlist')) {
    return <ShotListManifest />;
  }

  if (window.location.pathname.startsWith('/capture/conversation')) {
    return <ConversationCapture />;
  }

  if (window.location.pathname.startsWith('/capture/text')) {
    return <TextPlateCapture />;
  }

  if (window.location.pathname.startsWith('/capture/shot')) {
    return <ShotCapture />;
  }

  return <DirectorBoard />;
};

createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
