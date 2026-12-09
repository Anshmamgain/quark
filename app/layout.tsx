import '../styles/globals.css';
import '@livekit/components-styles';
import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { Toaster } from 'react-hot-toast';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Quark: talk and drive one browser together', template: '%s' },
  description:
    'A video call with one shared browser in the middle. Both of you drive it. Send a link, no sign-up.',
  icons: { icon: { rel: 'icon', url: '/quark/quark.svg', type: 'image/svg+xml' } },
};

export const viewport: Viewport = {
  themeColor: '#0A0E1A',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={geist.variable}>
      <body data-lk-theme="default">
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: 'rgba(22,27,44,0.82)',
              color: '#EEF1F8',
              border: '1px solid rgba(255,255,255,0.12)',
              backdropFilter: 'blur(20px)',
              borderRadius: '14px',
              fontFamily: 'var(--font-geist)',
            },
          }}
        />
        {children}
      </body>
    </html>
  );
}
