import '../styles/globals.css';
import '@livekit/components-styles';
import '@livekit/components-styles/prefabs';
import type { Metadata, Viewport } from 'next';
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: { default: 'Joyride: one shared browser on your video call', template: '%s' },
  description:
    'A video call with one shared browser in the middle. You and your client both drive it. No installs, no sign-up.',
  icons: { icon: { rel: 'icon', url: '/favicon.ico' } },
};

export const viewport: Viewport = {
  themeColor: '#070707',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body data-lk-theme="default">
        <Toaster />
        {children}
      </body>
    </html>
  );
}
