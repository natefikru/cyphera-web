/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Add standalone output configuration
  output: 'standalone',
  webpack: (config, { dev, isServer }) => {
    // Add more detailed webpack configuration for development
    if (dev && !isServer) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: /node_modules/,
        aggregateTimeout: 200,
        poll: 500,
        followSymlinks: true,
      };

      // Add more detailed stats output
      config.stats = {
        ...config.stats,
        colors: true,
        reasons: true,
        errorDetails: true,
      };
    }
    return config;
  },
  // Enable React strict mode for better development experience
  reactStrictMode: true,
};

module.exports = nextConfig;
