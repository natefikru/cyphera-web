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

    // Exclude undici from being processed by Next.js
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        // Prevent bundling undici from firebase
        undici: false,
      };
    }

    // Add a rule to ignore the private class fields syntax in undici
    config.module.rules.push({
      test: /node_modules\/undici\/.*\.js$/,
      use: 'null-loader',
    });

    // Avoid importing certain modules on the client
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: require.resolve('crypto-browserify'),
      };
    }

    return config;
  },
  // Enable React strict mode for better development experience
  reactStrictMode: true,
  // Transpile the Circle SDK for browser compatibility
  transpilePackages: ['@circle-fin/w3s-pw-web-sdk'],
};

module.exports = nextConfig;
