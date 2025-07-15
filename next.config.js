// Bundle analyzer configuration
// eslint-disable-next-line @typescript-eslint/no-require-imports
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },

  // Performance optimizations
  compiler: {
    // Remove console logs in production
    removeConsole: process.env.NODE_ENV === 'production',
  },

  // Optimize bundle splitting
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons', 'date-fns'],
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
    // EXCLUDE web3auth-examples from bundling
    config.resolve.alias = {
      ...config.resolve.alias,
      // Exclude the entire web3auth-examples directory
      'web3auth-examples': false,
      '@react-native-async-storage/async-storage': false,
    };

    // Exclude web3auth-examples directory from module resolution
    config.externals = config.externals || [];
    config.externals.push(/^web3auth-examples/);

    // Optimize module resolution
    config.resolve.modules = ['node_modules'];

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
        process: 'process/browser',
        // Ignore React Native dependencies that don't work in browser
        '@react-native-async-storage/async-storage': false,
      };

      // Optimize client-side bundle
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: 'all',
          cacheGroups: {
            vendor: {
              test: /[\\/]node_modules[\\/]/,
              name: 'vendors',
              chunks: 'all',
              priority: 10,
            },
            web3auth: {
              test: /[\\/]node_modules[\\/]@web3auth/,
              name: 'web3auth',
              chunks: 'all',
              priority: 20,
            },
            radix: {
              test: /[\\/]node_modules[\\/]@radix-ui/,
              name: 'radix',
              chunks: 'all',
              priority: 15,
            },
          },
        },
      };
    }

    return config;
  },
};

module.exports = withBundleAnalyzer(nextConfig);
