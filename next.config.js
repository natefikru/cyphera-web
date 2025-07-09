/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Add headers to fix Web3Auth popup issues
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'unsafe-none',
          },
        ],
      },
    ];
  },
  // Webpack config optimized for performance
  webpack: (config, { isServer }) => {
    // Fix exports issue by ensuring proper module format
    config.module.rules.push({
      test: /\.m?js$/,
      type: 'javascript/auto',
      resolve: {
        fullySpecified: false,
      },
    });

    if (!isServer) {
      // Simplified fallback configuration
      config.resolve.fallback = {
        ...config.resolve.fallback,
        'process': 'process/browser',
      };
    }

    return config;
  },
};

module.exports = nextConfig;
