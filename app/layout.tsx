import '../styles/globals.css';
import '@livekit/components-styles';
import type { Metadata, Viewport } from 'next';
import { Toaster } from 'react-hot-toast';

const TITLE = 'Quark: talk and drive one browser together';
const DESCRIPTION = 'Video calls with a shared browser you both drive. No sign-up, no install.';
const OG_IMAGE = {
  url: '/quark/og.png',
  width: 1280,
  height: 640,
  alt: 'Quark: a video call with a shared browser in the middle that both people can drive',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://anshmamgain.com'),
  title: { default: TITLE, template: '%s' },
  description: DESCRIPTION,
  icons: { icon: { rel: 'icon', url: '/quark/quark.svg', type: 'image/svg+xml' } },
  openGraph: {
    type: 'website',
    url: 'https://anshmamgain.com/quark',
    siteName: 'Quark',
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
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
