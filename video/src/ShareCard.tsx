import { AbsoluteFill, Img, staticFile } from 'remotion';

import { useFonts } from './theme';

// The link preview for WhatsApp and Instagram (1200x630). Render: npm run share
export function ShareCard() {
  useFonts();
  return (
    <AbsoluteFill style={{ background: '#ffffff', flexDirection: 'row', alignItems: 'center', padding: '0 72px', gap: 40 }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 36 }}>
          <Img src={staticFile('logo-mark.png')} style={{ width: 44 }} />
          <span style={{ font: '500 28px "General Sans"', color: '#163b5e' }}>Campus Connect</span>
        </div>
        <div style={{ font: '600 64px/1.02 Newsreader', color: '#163b5e', letterSpacing: '-0.03em' }}>
          There's a lot happening at SGT. It shouldn't be hard to find.
        </div>
        <div style={{ font: '500 24px/1.4 "General Sans"', color: '#55687b', marginTop: 28 }}>A student-built Android app</div>
      </div>
      <div style={{ width: 300, alignSelf: 'flex-end', marginBottom: -120, padding: 10, borderRadius: 40, background: '#eef3f8' }}>
        <Img src={staticFile('screens/home.jpg')} style={{ width: '100%', borderRadius: 32 }} />
      </div>
    </AbsoluteFill>
  );
}
