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

    // Suppress specific deprecation warnings
    config.ignoreWarnings = [
      // Ignore punycode deprecation warning from whatwg-url
      { module: /node_modules\/punycode/ },
      { module: /node_modules\/whatwg-url/ },
      { message: /\[DEP0040\]/ }, // Ignore specific punycode deprecation message
    ];

    return config;
  },
  // Enable React strict mode for better development experience
  reactStrictMode: true,
};

module.exports = nextConfig;
