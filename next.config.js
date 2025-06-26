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
        'viem/account-abstraction': require.resolve('./src/stubs/viem-account-abstraction.ts'),
      };

      // Standard watch options with additional ignored patterns
      config.watchOptions = {
        ...config.watchOptions,
        ignored: [/node_modules/, /.*\/tsconfig\.json$/, /.*\/@toruslabs\/.*\/tsconfig\.json$/],
        aggregateTimeout: 200,
        poll: 500,
      };
    }

    // Suppress specific deprecation warnings and TypeScript config issues
    config.ignoreWarnings = [
      { module: /node_modules\/punycode/ },
      { module: /node_modules\/whatwg-url/ },
      { message: /\[DEP0040\]/ },
      // Ignore Web3Auth/MetaMask SDK warnings
      { module: /node_modules\/@web3auth/ },
      { module: /node_modules\/@metamask/ },
      { module: /node_modules\/@toruslabs/ },
      // Ignore TypeScript config issues in dependencies
      { message: /tsconfig\.json/ },
      { message: /@toruslabs\/config/ },
      { message: /doesn't resolve correctly/ },
      { message: /An issue occurred while parsing a tsconfig\.json file/ },
      { message: /extends.*doesn't resolve correctly/ },
    ];

    // Handle problematic files and modules
    config.module.rules.push(
      {
        test: /node_modules\/undici\/.*\.js$/,
        use: 'null-loader',
      },
      {
        // Ignore ALL tsconfig.json files in node_modules
        test: /node_modules\/.*\/tsconfig\.json$/,
        use: 'null-loader',
      },
      {
        // Ignore specific problematic files
        test: /node_modules\/@toruslabs\/session-manager\/tsconfig\.json$/,
        use: 'null-loader',
      },
      {
        // Ignore Web3Auth dependency tsconfig files
        test: /node_modules\/@web3auth\/.*\/tsconfig\.json$/,
        use: 'null-loader',
      }
    );

    // Client-side fallbacks
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: require.resolve('crypto-browserify'),
        undici: false, // Prevent bundling undici from firebase on client
        // Web3Auth/MetaMask SDK fallbacks
        'cross-fetch': false,
        debug: false,
        'socket.io-client': false,
        eventemitter2: false,
        uuid: false,
      };
    }

    // Handle Web3Auth module resolution issues
    config.resolve.alias = {
      ...config.resolve.alias,
      // Fix MetaMask SDK resolution issues
      '@metamask/sdk': false,
      '@metamask/sdk-analytics': false,
      // Redirect AA imports to stub while AA disabled
      'viem/account-abstraction': require.resolve('./src/stubs/viem-account-abstraction.ts'),
    };

    // Externalize problematic dependencies on client side
    if (!isServer) {
      config.externals = {
        ...config.externals,
        'cross-fetch': 'fetch',
        debug: 'console',
      };
    }

    return config;
  },
  // Enable React strict mode for better development experience
  reactStrictMode: true,
  // Only transpile packages that genuinely need it for browser compatibility
  transpilePackages: [
    '@circle-fin/w3s-pw-web-sdk',
    '@web3auth/base',
    '@web3auth/modal',
    '@web3auth/no-modal',
  ],
};

module.exports = nextConfig;
