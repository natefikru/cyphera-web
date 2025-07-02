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
  // Remove problematic configurations
  experimental: {
    // Enable stable features
    esmExternals: true,
  },
  // Webpack config to handle React Native module warnings
  webpack: (config, { dev, isServer }) => {
    if (!isServer) {
      // Set fallbacks for React Native modules to false
      config.resolve.fallback = {
        ...config.resolve.fallback,
        '@react-native-async-storage/async-storage': false,
        'react-native': false,
        'react-native-fs': false,
        'react-native-get-random-values': false,
        '@react-native-community/netinfo': false,
      };
    }

    // Filter out React Native module warnings
    config.infrastructureLogging = {
      level: 'error',
    };

    // Use webpack's built-in warning filtering
    config.ignoreWarnings = [
      {
        module: /node_modules\/@metamask\/sdk/,
        message: /Can't resolve '@react-native-async-storage\/async-storage'/,
      },
      {
        module: /node_modules\/@metamask\/sdk/,
        message: /Can't resolve 'react-native'/,
      },
      /Critical dependency: the request of a dependency is an expression/,
    ];

    return config;
  },
};

module.exports = nextConfig;
