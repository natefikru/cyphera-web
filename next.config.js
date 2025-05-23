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
    if (dev && !isServer) {
      // Ensure only one instance of React
      config.resolve.alias = {
        ...config.resolve.alias,
        react: require.resolve('react'),
        'react-dom': require.resolve('react-dom'),
      };

      // Standard watch options
      config.watchOptions = {
        ...config.watchOptions,
        ignored: /node_modules/,
        aggregateTimeout: 200,
        poll: 500,
      };
    }

    // Suppress specific deprecation warnings (if still needed)
    config.ignoreWarnings = [
      { module: /node_modules\/punycode/ },
      { module: /node_modules\/whatwg-url/ },
      { message: /\[DEP0040\]/ },
    ];

    // Handle undici issues
    config.module.rules.push({
      test: /node_modules\/undici\/.*\.js$/,
      use: 'null-loader',
    });

    // Client-side fallbacks
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: require.resolve('crypto-browserify'),
        undici: false, // Prevent bundling undici from firebase on client
      };
    }

    return config;
  },
  // Enable React strict mode for better development experience
  reactStrictMode: true,
  // Only transpile packages that genuinely need it for browser compatibility
  transpilePackages: ['@circle-fin/w3s-pw-web-sdk'],
};

module.exports = nextConfig;
