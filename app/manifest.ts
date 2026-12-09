import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Quark',
    short_name: 'Quark',
    description: 'Talk face to face and drive one shared browser together.',
    start_url: '/quark',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [{ src: '/quark/quark.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
