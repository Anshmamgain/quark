import '../styles/globals.css';
import '@livekit/components-styles';
import type { Metadata, Viewport } from 'next';
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: { default: 'Quark: talk and drive one browser together', template: '%s' },
  description:
    'A video call with one shared browser in the middle. Both of you drive it. Send a link, no sign-up.',
  icons: { icon: { rel: 'icon', url: '/quark/quark.svg', type: 'image/svg+xml' } },
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body data-lk-theme="default">
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: 'rgba(255,255,255,0.72)',
              color: '#0a0a0a',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,.9), 0 12px 40px -12px rgba(0,0,0,.25)',
              backdropFilter: 'blur(20px) saturate(1.8)',
              borderRadius: '999px',
              fontFamily: 'var(--sans)',
              padding: '10px 18px',
            },
          }}
        />
        {children}
      </body>
    </html>
  );
}
