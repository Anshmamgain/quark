/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  basePath: '/quark',
  // Metadata must render in <head> on every route: browsers only read
  // <link rel="manifest"> from <head>, and the room pages render on demand.
  htmlLimitedBots: /.*/,
  productionBrowserSourceMaps: false,
  output: 'standalone',
  images: {
    formats: ['image/webp'],
  },
  webpack: (config, { buildId, dev, isServer, defaultLoaders, nextRuntime, webpack }) => {
    // Important: return the modified config
    config.module.rules.push({
      test: /\.mjs$/,
      enforce: 'pre',
      use: ['source-map-loader'],
    });

    return config;
  },
};

module.exports = nextConfig;
